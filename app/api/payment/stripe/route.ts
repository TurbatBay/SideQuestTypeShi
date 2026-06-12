import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import {
  addressFieldsSchema,
  resolveCheckoutAddress,
} from "@/lib/checkout-address";
import { z } from "zod";

const schema = z
  .object({
    addressId: z.string().optional(),
    address: addressFieldsSchema.optional(),
    saveAddress: z.boolean().optional(),
    items: z.array(
      z.object({
        productId: z.string(),
        quantity: z.number().int().positive(),
        price: z.number().positive(),
      })
    ),
    totalAmount: z.number().positive(),
    notes: z.string().optional(),
  })
  .refine((data) => data.addressId || data.address, {
    message: "Хаяг эсвэл хадгалсан хаягийн ID шаардлагатай",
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

  const { addressId, address, saveAddress, items, totalAmount, notes } =
    parsed.data;
  const userId = (session.user as any).id;

  const products = await prisma.product.findMany({
    where: { id: { in: items.map((i) => i.productId) } },
    select: { id: true, name: true },
  });
  const productMap = Object.fromEntries(products.map((p) => [p.id, p.name]));

  let savedAddress;
  try {
    savedAddress = await resolveCheckoutAddress(userId, {
      addressId,
      address,
      saveAddress,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Хаягийн алдаа" },
      { status: 400 }
    );
  }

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

  const stripeSession = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    mode: "payment",
    line_items: items.map((item) => ({
      price_data: {
        currency: "usd",
        product_data: {
          name: productMap[item.productId] ?? "Бүтээгдэхүүн",
        },
        unit_amount: Math.round((item.price / 3500) * 100),
      },
      quantity: item.quantity,
    })),
    metadata: {
      orderId: order.id,
      userId,
    },
    success_url: `${process.env.NEXTAUTH_URL}/orders/${order.id}?payment=success`,
    cancel_url: `${process.env.NEXTAUTH_URL}/checkout?payment=cancelled`,
  });

  return NextResponse.json({
    sessionId: stripeSession.id,
    url: stripeSession.url,
    orderId: order.id,
  });
}
