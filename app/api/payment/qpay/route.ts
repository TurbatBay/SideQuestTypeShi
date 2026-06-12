import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createQPayInvoice } from "@/lib/qpay";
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

  const callbackUrl = `${process.env.NEXTAUTH_URL}/api/payment/webhook/qpay?orderId=${order.id}`;

  const qpayData = await createQPayInvoice({
    orderId: order.id,
    amount: totalAmount,
    description: `AffiliateShop захиалга #${order.id.slice(-8).toUpperCase()}`,
    callbackUrl,
  });

  await prisma.order.update({
    where: { id: order.id },
    data: { stripePaymentId: `qpay_${qpayData.invoice_id}` },
  });

  return NextResponse.json({
    orderId: order.id,
    qpayInvoiceId: qpayData.invoice_id,
    qrImage: qpayData.qr_image,
    qrText: qpayData.qr_text,
    deeplinks: qpayData.urls ?? [],
  });
}
