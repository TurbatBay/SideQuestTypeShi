import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import ClearCartOnSuccess from "./ClearCartOnSuccess";

const statusMap: Record<string, { label: string; color: string; icon: string }> = {
  PENDING:    { label: "Хүлээгдэж буй",    color: "bg-yellow-50 text-yellow-700", icon: "⏳" },
  PAID:       { label: "Төлөгдсөн",         color: "bg-blue-50 text-blue-700",     icon: "✅" },
  PROCESSING: { label: "Боловсруулж байна", color: "bg-purple-50 text-purple-700", icon: "⚙️" },
  SHIPPED:    { label: "Илгээгдсэн",        color: "bg-indigo-50 text-indigo-700", icon: "🚚" },
  DELIVERED:  { label: "Хүргэгдсэн",        color: "bg-green-50 text-green-700",   icon: "🎉" },
  CANCELLED:  { label: "Цуцлагдсан",        color: "bg-red-50 text-red-700",       icon: "❌" },
};

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { payment?: string };
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: { items: { include: { product: true } }, address: true },
  });

  if (
    !order ||
    (order.userId !== (session.user as any).id &&
      (session.user as any).role !== "ADMIN")
  ) {
    notFound();
  }

  const st = statusMap[order.status] ?? { label: order.status, color: "bg-gray-50 text-gray-600", icon: "📦" };
  const isQPay = order.stripePaymentId?.startsWith("qpay_");
  const paymentSuccess = searchParams.payment === "success";

  return (
    <div className="max-w-2xl mx-auto">
      {/* Cart цэвэрлэх — client component */}
      <Suspense>
        <ClearCartOnSuccess />
      </Suspense>

      {/* Success header */}
      <div className="text-center mb-8">
        <div className="text-5xl mb-3">{paymentSuccess ? "🎉" : st.icon}</div>
        <h1 className="text-2xl font-semibold text-gray-900">
          {paymentSuccess ? "Захиалга амжилттай!" : "Захиалгын мэдээлэл"}
        </h1>
        <p className="text-sm text-gray-400 mt-1">#{order.id.slice(-8).toUpperCase()}</p>
      </div>

      {/* Status + payment */}
      <div className="bg-white border border-gray-100 rounded-xl p-5 mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-400 mb-1">Захиалгын төлөв</p>
          <span className={`text-sm px-3 py-1 rounded-full font-medium ${st.color}`}>
            {st.label}
          </span>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400 mb-1">Төлбөрийн арга</p>
          <span className="text-sm font-medium text-gray-700">
            {isQPay ? "🔵 QPay" : "💳 Карт (Stripe)"}
          </span>
        </div>
      </div>

      {/* Items */}
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden mb-4">
        <div className="divide-y divide-gray-50">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center gap-3 p-4">
              <div className="w-12 h-12 rounded-lg bg-gray-50 overflow-hidden flex-shrink-0">
                {item.product.imageUrl ? (
                  <img src={item.product.imageUrl} alt={item.product.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xl text-gray-200">📦</div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-700 truncate">{item.product.name}</p>
                <p className="text-xs text-gray-400">{item.quantity}ш × ₮{item.price.toLocaleString()}</p>
              </div>
              <p className="text-sm font-medium text-gray-900">
                ₮{(item.price * item.quantity).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
        <div className="border-t border-gray-100 p-4 flex justify-between">
          <span className="text-sm font-medium text-gray-700">Нийт</span>
          <span className="text-lg font-bold text-gray-900">₮{order.totalAmount.toLocaleString()}</span>
        </div>
      </div>

      {/* Address */}
      <div className="bg-white border border-gray-100 rounded-xl p-5 mb-6">
        <h2 className="text-sm font-medium text-gray-700 mb-3">Хүргэлтийн хаяг</h2>
        <p className="text-sm text-gray-600">{order.address.fullName} · {order.address.phone}</p>
        <p className="text-sm text-gray-500 mt-0.5">
          {order.address.city}, {order.address.district}, {order.address.street}
        </p>
      </div>

      <Link href="/" className="block text-center bg-gray-900 text-white text-sm py-3 rounded-xl hover:bg-gray-700 transition-colors">
        Дэлгүүр рүү буцах
      </Link>
    </div>
  );
}