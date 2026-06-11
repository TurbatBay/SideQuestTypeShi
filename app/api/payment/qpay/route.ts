import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createQPayInvoice } from "@/lib/qpay";
import { z } from "zod";

const schema = z.object({
  address: z.object({
    fullName: z.string().min(1),
    phone: z.string().min(1),
    street: z.string().min(1),
    district: z.string().min(1),
    city: z.string().min(1),
  }),
  items: z.array(
    z.object({
      productId: z.string(),
      quantity: z.number().int().positive(),
      price: z.number().positive(),
    })
  ),
  totalAmount: z.number().positive(),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { address, items, totalAmount, notes } = parsed.data;
  const userId = (session.user as any).id;

  // Address хадгалах
  const savedAddress = await prisma.address.create({
    data: { userId, ...address, isDefault: false },
  });

  // Order үүсгэх
  const order = await prisma.order.create({
    data: {
      userId,
      addressId: savedAddress.id,
      totalAmount,
      notes,
      status: "PENDING",
      items: {
        create: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
        })),
      },
      fulfillmentLogs: { create: { status: "QUEUED" } },
    },
  });

  // QPay invoice үүсгэх
  const callbackUrl = `${process.env.NEXTAUTH_URL}/api/payment/webhook/qpay?orderId=${order.id}`;

  const qpayData = await createQPayInvoice({
    orderId: order.id,
    amount: totalAmount,
    description: `AffiliateShop захиалга #${order.id.slice(-8).toUpperCase()}`,
    callbackUrl,
  });

  // QPay invoice ID-г order-д хадгалах
  await prisma.order.update({
    where: { id: order.id },
    data: { stripePaymentId: `qpay_${qpayData.invoice_id}` },
  });

  return NextResponse.json({
    orderId: order.id,
    qpayInvoiceId: qpayData.invoice_id,
    qrImage: qpayData.qr_image,       // base64 QR зураг
    qrText: qpayData.qr_text,         // QR текст
    deeplinks: qpayData.urls ?? [],   // банкны app deeplink-үүд
  });
}
