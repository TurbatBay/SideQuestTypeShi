import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { sendOrderConfirmationEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  let event: any;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("Webhook signature алдаа:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const orderId = session.metadata?.orderId;

    if (!orderId) {
      console.error("orderId metadata байхгүй");
      return NextResponse.json({ error: "No orderId" }, { status: 400 });
    }

    // 1. Order PAID болгох
    const order = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: "PAID",
        stripePaymentId: session.payment_intent,
        fulfillmentLogs: {
          create: { status: "PROCESSING", message: "Stripe төлбөр баталгаажлаа" },
        },
      },
      include: {
        items: { include: { product: true } },
        address: true,
        user: true,
      },
    });

    console.log(`✅ Order ${orderId} PAID болов`);

    // 2. Баталгаажилтын имэйл
    try {
      await sendOrderConfirmationEmail({
        to: order.user.email,
        customerName: order.user.name ?? "Хэрэглэгч",
        orderId: order.id,
        items: order.items.map((i) => ({ name: i.product.name, quantity: i.quantity, price: i.price })),
        totalAmount: order.totalAmount,
        address: order.address,
      });
      console.log(`📧 Имэйл явлаа: ${order.user.email}`);
    } catch (emailErr) {
      console.error("Имэйл алдаа:", emailErr);
    }

    // 3. CJ fulfillment
    try {
      const fulfillRes = await fetch(`${process.env.NEXTAUTH_URL}/api/fulfill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      if (!fulfillRes.ok) {
        console.error("Fulfill алдаа:", await fulfillRes.text());
      } else {
        console.log(`📦 Fulfillment эхэллээ: ${orderId}`);
      }
    } catch (fulfillErr) {
      console.error("Fulfill дуудахад алдаа:", fulfillErr);
    }
  }

  return NextResponse.json({ received: true });
}