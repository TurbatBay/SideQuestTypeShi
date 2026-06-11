import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createCJOrder } from "@/lib/cjdropshipping";
import { sendOrderConfirmationEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  const { orderId } = await req.json();

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { product: true } },
      address: true,
      user: true,
    },
  });

  if (!order) return NextResponse.json({ error: "Order олдсонгүй" }, { status: 404 });
  if (order.status !== "PAID") return NextResponse.json({ error: "Төлбөр хийгдээгүй" }, { status: 400 });

  // 1. Баталгаажилтын имэйл явуулах
  await sendOrderConfirmationEmail({
    to: order.user.email,
    customerName: order.user.name ?? "Хэрэглэгч",
    orderId: order.id,
    items: order.items.map((i) => ({
      name: i.product.name,
      quantity: i.quantity,
      price: i.price,
    })),
    totalAmount: order.totalAmount,
    address: order.address,
  });

  // 2. CJ Dropshipping-д автомат захиалга
  // cjProductId байгаа бүтээгдэхүүнийг шүүх
  const cjItems = order.items.filter((i) => i.product.cjProductId);
  const manualItems = order.items.filter((i) => !i.product.cjProductId);

  if (cjItems.length > 0) {
    try {
      const cjOrder = await createCJOrder({
        orderId: order.id,
        products: cjItems.map((i) => ({
          productId: i.product.cjProductId!,
          quantity: i.quantity,
        })),
        shipping: {
          receiverName: order.address.fullName,
          receiverPhone: order.address.phone,
          receiverCountry: "MN",
          receiverProvince: order.address.city,
          receiverCity: order.address.district,
          receiverAddress: order.address.street,
        },
      });

      await prisma.order.update({
        where: { id: order.id },
        data: {
          status: "PROCESSING",
          fulfillmentLogs: {
            create: {
              status: "ORDERED",
              externalOrderId: cjOrder?.orderId ?? null,
              message: `CJ захиалга амжилттай: ${cjOrder?.orderId ?? "ID байхгүй"}`,
            },
          },
        },
      });
    } catch (err: any) {
      await prisma.fulfillmentLog.create({
        data: {
          orderId: order.id,
          status: "FAILED",
          message: `CJ алдаа: ${err.message}`,
        },
      });

      // Admin-д alert log
      console.error(`[FULFILLMENT FAILED] Order ${order.id}:`, err.message);
    }
  }

  // CJ-д холбогдоогүй бүтээгдэхүүн байвал admin-д мэдэгдэх
  if (manualItems.length > 0) {
    await prisma.fulfillmentLog.create({
      data: {
        orderId: order.id,
        status: "QUEUED",
        message: `Гараар боловсруулах: ${manualItems.map((i) => i.product.name).join(", ")}`,
      },
    });
  }

  return NextResponse.json({ success: true });
}
