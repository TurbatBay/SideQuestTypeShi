import { prisma } from "@/lib/prisma";
import Link from "next/link";

const statusMap: Record<string, { label: string; color: string }> = {
  PENDING:    { label: "Хүлээгдэж буй",    color: "bg-yellow-50 text-yellow-700" },
  PAID:       { label: "Төлөгдсөн",         color: "bg-blue-50 text-blue-700" },
  PROCESSING: { label: "Боловсруулж байна", color: "bg-purple-50 text-purple-700" },
  SHIPPED:    { label: "Илгээгдсэн",        color: "bg-indigo-50 text-indigo-700" },
  DELIVERED:  { label: "Хүргэгдсэн",        color: "bg-green-50 text-green-700" },
  CANCELLED:  { label: "Цуцлагдсан",        color: "bg-red-50 text-red-700" },
};

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: { status?: string };
}) {
  const where: any = {};
  if (searchParams.status) where.status = searchParams.status;

  const orders = await prisma.order.findMany({
    where,
    include: {
      user: true,
      items: { include: { product: true } },
      address: true,
      fulfillmentLogs: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Захиалгууд</h1>
          <p className="text-sm text-gray-400 mt-0.5">{orders.length} захиалга</p>
        </div>
      </div>

      {/* Status filter */}
      <div className="flex gap-2 flex-wrap mb-6">
        {[undefined, "PENDING", "PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"].map((s) => (
          <a
            key={s ?? "ALL"}
            href={s ? `/dashboard/orders?status=${s}` : "/dashboard/orders"}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
              searchParams.status === s || (!searchParams.status && !s)
                ? "bg-gray-900 text-white border-gray-900"
                : "border-gray-200 text-gray-500 hover:border-gray-400"
            }`}
          >
            {s ? statusMap[s]?.label : "Бүгд"}
          </a>
        ))}
      </div>

      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-50">
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-400">Захиалга</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-400">Хэрэглэгч</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-400">Хаяг</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-gray-400">Дүн</th>
              <th className="text-center px-6 py-3 text-xs font-medium text-gray-400">Статус</th>
              <th className="px-6 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-gray-400">
                  Захиалга байхгүй байна
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const st = statusMap[order.status];
                const lastLog = order.fulfillmentLogs[0];
                return (
                  <tr key={order.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-3.5">
                      <div className="font-medium text-gray-800">
                        #{order.id.slice(-8).toUpperCase()}
                      </div>
                      <div className="text-xs text-gray-400 mt-0.5">
                        {new Date(order.createdAt).toLocaleDateString("mn-MN")}
                      </div>
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="text-gray-700">{order.user.name ?? "—"}</div>
                      <div className="text-xs text-gray-400">{order.user.email}</div>
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="text-gray-600 text-xs">
                        {order.address.city}, {order.address.district}
                      </div>
                      <div className="text-gray-400 text-xs">{order.address.phone}</div>
                    </td>
                    <td className="px-6 py-3.5 text-right font-medium text-gray-800">
                      ₮{order.totalAmount.toLocaleString()}
                    </td>
                    <td className="px-6 py-3.5 text-center">
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${st?.color}`}>
                        {st?.label}
                      </span>
                      {lastLog && (
                        <div className="text-xs text-gray-400 mt-1 truncate max-w-[120px] mx-auto">
                          {lastLog.message}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-3.5">
                      <Link
                        href={`/dashboard/orders/${order.id}`}
                        className="text-xs text-blue-600 hover:underline"
                      >
                        Дэлгэрэнгүй
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
