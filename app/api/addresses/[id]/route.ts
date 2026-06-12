import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addressFieldsSchema } from "@/lib/checkout-address";
import { z } from "zod";

const updateSchema = addressFieldsSchema.partial().extend({
  isDefault: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const userId = (session.user as any).id;
  const existing = await prisma.address.findFirst({
    where: { id: params.id, userId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Хаяг олдсонгүй" }, { status: 404 });
  }

  const { isDefault, ...fields } = parsed.data;

  if (isDefault === true) {
    await prisma.address.updateMany({
      where: { userId },
      data: { isDefault: false },
    });
  }

  const updated = await prisma.address.update({
    where: { id: params.id },
    data: {
      ...fields,
      ...(isDefault !== undefined ? { isDefault } : {}),
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  const userId = (session.user as any).id;
  const existing = await prisma.address.findFirst({
    where: { id: params.id, userId },
    include: { _count: { select: { orders: true } } },
  });

  if (!existing) {
    return NextResponse.json({ error: "Хаяг олдсонгүй" }, { status: 404 });
  }

  if (existing._count.orders > 0) {
    return NextResponse.json(
      { error: "Энэ хаяг захиалгад ашиглагдсан тул устгах боломжгүй" },
      { status: 400 }
    );
  }

  await prisma.address.delete({ where: { id: params.id } });

  if (existing.isDefault) {
    const nextDefault = await prisma.address.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    if (nextDefault) {
      await prisma.address.update({
        where: { id: nextDefault.id },
        data: { isDefault: true },
      });
    }
  }

  return NextResponse.json({ success: true });
}
