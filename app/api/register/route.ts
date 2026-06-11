import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(2, "Нэр хэт богино байна"),
  email: z.string().email("Зөв имэйл оруулна уу"),
  password: z.string().min(6, "Нууц үг 6-аас дээш тэмдэгт байх ёстой"),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { name, email, password } = parsed.data;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return NextResponse.json({ error: "Энэ имэйл бүртгэлтэй байна" }, { status: 409 });

  const hashed = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({ data: { name, email, password: hashed, role: "CUSTOMER" } });

  return NextResponse.json({ id: user.id, email: user.email }, { status: 201 });
}
