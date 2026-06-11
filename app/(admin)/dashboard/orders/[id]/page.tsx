import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import OrderStatusUpdater from "./OrderStatusUpdater";

const statusMap: Record<string, { label: string; color: string }> = {
  PENDING:    { label: "Хүлээгдэж буй",    color: "bg-yellow-50 text-yellow-700" },
  PAID:       { label: "Төлөгдсөн",         color: "bg-blue-50 text-blue-700" },
  PROCESSING: { label: "Боловсруулж байна", color: "bg-purple-50 text-purple-700" },
  SHIPPED:    { label: "Илгээгдсэн",        color: "bg-indigo-50 text-indigo-700" },
  DELIVERED:  { label: "Хүргэгдсэн",        color: "bg-green-50 text-green-700" },
  CANCELLED:  { label: "Цуцлагдсан",        color: "bg-red-50 text-red-700" },
};

export default async function AdminOrderDetailPage({ params }: { params: { id: string } }) {
  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: {
      user: true,
      items: { include: { product: true } },
      address: true,
      fulfillmentLogs: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) notFound();

  const st = statusMap[order.status];
  const isQPay = order.stripePaymentId?.startsWith("qpay_");

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <a href="/dashboard/orders" className="text-sm text-gray-400 hover:text-gray-600">← Буцах</a>
        <span className="text-gray-300">/</span>
        <h1 className="text-xl font-semibold text-gray-900">
          Захиалга #{order.id.slice(-8).toUpperCase()}
        </h1>
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${st?.color}`}>
          {st?.label}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {/* Хэрэглэгч */}
        <div className="bg-white border border-gray-100 rounded-xl p-5">
          <p className="text-xs text-gray-400 mb-2 font-medium">ХЭРЭГЛЭГЧ</p>
          <p className="text-sm font-medium text-gray-800">{order.user.name ?? "—"}</p>
          <p className="text-xs text-gray-400 mt-0.5">{order.user.email}</p>
        </div>

        {/* Төлбөр */}
        <div className="bg-white border border-gray-100 rounded-xl p-5">
          <p className="text-xs text-gray-400 mb-2 font-medium">ТӨЛБӨР</p>
          <p className="text-lg font-bold text-gray-900">₮{order.totalAmount.toLocaleString()}</p>
          <p className="text-xs text-gray-400 mt-0.5">{isQPay ? "QPay" : "Stripe карт"}</p>
        </div>

        {/* Огноо */}
        <div className="bg-white border border-gray-100 rounded-xl p-5">
          <p className="text-xs text-gray-400 mb-2 font-medium">ОГНОО</p>
          <p className="text-sm font-medium text-gray-800">
            {new Date(order.createdAt).toLocaleDateString("mn-MN")}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">
            {new Date(order.createdAt).toLocaleTimeString("mn-MN")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        {/* Бүтээгдэхүүн */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-50">
            <p className="text-sm font-medium text-gray-700">Захиалсан бүтээгдэхүүн</p>
          </div>
          <div className="divide-y divide-gray-50">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center gap-3 px-5 py-3">
                <div className="w-10 h-10 rounded-lg bg-gray-50 overflow-hidden flex-shrink-0">
                  {item.product.imageUrl ? (
                    <img src={item.product.imageUrl} alt={item.product.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-lg text-gray-200">📦</div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-700 truncate">{item.product.name}</p>
                  <p className="text-xs text-gray-400">{item.quantity}ш × ₮{item.price.toLocaleString()}</p>
                </div>
                <p className="text-sm font-medium text-gray-800">
                  ₮{(item.price * item.quantity).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Хаяг */}
        <div className="bg-white border border-gray-100 rounded-xl p-5">
          <p className="text-xs text-gray-400 mb-3 font-medium">ХҮРГЭЛТИЙН ХАЯГ</p>
          <p className="text-sm font-medium text-gray-800">{order.address.fullName}</p>
          <p className="text-sm text-gray-500 mt-1">{order.address.phone}</p>
          <p className="text-sm text-gray-500 mt-0.5">{order.address.city}, {order.address.district}</p>
          <p className="text-sm text-gray-500 mt-0.5">{order.address.street}</p>
        </div>
      </div>

      {/* Статус өөрчлөх */}
      <OrderStatusUpdater
        orderId={order.id}
        currentStatus={order.status}
        userEmail={order.user.email}
      />

      {/* Fulfillment logs */}
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden mt-4">
        <div className="px-5 py-3.5 border-b border-gray-50">
          <p className="text-sm font-medium text-gray-700">Fulfillment түүх</p>
        </div>
        {order.fulfillmentLogs.length === 0 ? (
          <p className="text-center py-8 text-sm text-gray-400">Лог байхгүй</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {order.fulfillmentLogs.map((log) => (
              <div key={log.id} className="flex items-start gap-3 px-5 py-3">
                <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                  log.status === "ORDERED" ? "bg-green-400" :
                  log.status === "FAILED" ? "bg-red-400" :
                  log.status === "PROCESSING" ? "bg-blue-400" : "bg-gray-300"
                }`} />
                <div>
                  <p className="text-sm text-gray-700">{log.message ?? log.status}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {new Date(log.createdAt).toLocaleString("mn-MN")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
