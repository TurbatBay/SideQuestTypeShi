import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkQPayPayment } from "@/lib/qpay";

// QPay callback — QPay энэ URL-д дуудна
export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const orderId = searchParams.get("orderId");

  if (!orderId) {
    return NextResponse.json({ error: "orderId байхгүй" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return NextResponse.json({ error: "Order олдсонгүй" }, { status: 404 });

  // QPay invoice ID авах
  const qpayInvoiceId = order.stripePaymentId?.replace("qpay_", "");
  if (!qpayInvoiceId) return NextResponse.json({ error: "Invoice ID байхгүй" }, { status: 400 });

  try {
    const result = await checkQPayPayment(qpayInvoiceId);
    const isPaid = result.rows?.some((r: any) => r.payment_status === "PAID");

    if (isPaid && order.status === "PENDING") {
      await prisma.order.update({
        where: { id: orderId },
        data: {
          status: "PAID",
          fulfillmentLogs: {
            create: { status: "PROCESSING", message: "QPay төлбөр баталгаажлаа" },
          },
        },
      });
    }

    return NextResponse.json({ success: true, paid: isPaid });
  } catch (err) {
    console.error("QPay check error:", err);
    return NextResponse.json({ error: "Шалгахад алдаа гарлаа" }, { status: 500 });
  }
}

// GET — frontend polling-д ашиглана
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const orderId = searchParams.get("orderId");

  if (!orderId) return NextResponse.json({ error: "orderId байхгүй" }, { status: 400 });

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { status: true },
  });

  return NextResponse.json({ status: order?.status });
}
