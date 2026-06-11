import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendOrderStatusEmail } from "@/lib/email";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Зөвшөөрөл байхгүй" }, { status: 401 });
  }

  const { status } = await req.json();

  const validStatuses = ["PENDING", "PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
  if (!validStatuses.includes(status)) {
    return NextResponse.json({ error: "Буруу статус" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: { user: true },
  });

  if (!order) return NextResponse.json({ error: "Order олдсонгүй" }, { status: 404 });

  // Статус шинэчлэх
  await prisma.order.update({
    where: { id: params.id },
    data: {
      status,
      fulfillmentLogs: {
        create: {
          status: status === "SHIPPED" ? "ORDERED" : "PROCESSING",
          message: `Admin статус өөрчиллөө: ${status}`,
        },
      },
    },
  });

  // Хэрэглэгчид имэйл явуулах
  await sendOrderStatusEmail({
    to: order.user.email,
    customerName: order.user.name ?? "Хэрэглэгч",
    orderId: order.id,
    status,
  });

  return NextResponse.json({ success: true });
}
