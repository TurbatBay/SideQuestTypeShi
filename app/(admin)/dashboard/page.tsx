import { prisma } from "@/lib/prisma";
import Link from "next/link";

async function getStats() {
  const [productCount, activeProducts, orderCount, pendingOrders, recentOrders] =
    await Promise.all([
      prisma.product.count(),
      prisma.product.count({ where: { isActive: true } }),
      prisma.order.count(),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: { user: true, items: true },
      }),
    ]);

  return { productCount, activeProducts, orderCount, pendingOrders, recentOrders };
}

const statusLabels: Record<string, { label: string; color: string }> = {
  PENDING:    { label: "Хүлээгдэж буй", color: "bg-yellow-50 text-yellow-700" },
  PAID:       { label: "Төлөгдсөн",     color: "bg-blue-50 text-blue-700" },
  PROCESSING: { label: "Боловсруулж байна", color: "bg-purple-50 text-purple-700" },
  SHIPPED:    { label: "Илгээгдсэн",   color: "bg-indigo-50 text-indigo-700" },
  DELIVERED:  { label: "Хүргэгдсэн",   color: "bg-green-50 text-green-700" },
  CANCELLED:  { label: "Цуцлагдсан",   color: "bg-red-50 text-red-700" },
};

export default async function DashboardPage() {
  const stats = await getStats();

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">Хянах самбар</h1>
        <p className="text-sm text-gray-500 mt-1">Системийн ерөнхий байдал</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: "Нийт бүтээгдэхүүн", value: stats.productCount, sub: `${stats.activeProducts} идэвхтэй` },
          { label: "Нийт захиалга", value: stats.orderCount, sub: `${stats.pendingOrders} хүлээгдэж буй` },
          { label: "Идэвхтэй", value: stats.activeProducts, sub: "бүтээгдэхүүн" },
          { label: "Шинэ захиалга", value: stats.pendingOrders, sub: "өнөөдөр" },
        ].map((card) => (
          <div key={card.label} className="bg-white border border-gray-100 rounded-xl p-5">
            <div className="text-xs text-gray-400 mb-1">{card.label}</div>
            <div className="text-3xl font-semibold text-gray-900">{card.value}</div>
            <div className="text-xs text-gray-400 mt-1">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <Link
          href="/dashboard/products/new"
          className="bg-blue-600 text-white rounded-xl p-5 hover:bg-blue-700 transition-colors"
        >
          <div className="text-lg mb-1">+</div>
          <div className="font-medium">Бүтээгдэхүүн нэмэх</div>
          <div className="text-blue-200 text-xs mt-0.5">Amazon affiliate link нэмнэ</div>
        </Link>
        <Link
          href="/dashboard/orders"
          className="bg-white border border-gray-100 rounded-xl p-5 hover:bg-gray-50 transition-colors"
        >
          <div className="text-lg mb-1">📋</div>
          <div className="font-medium text-gray-900">Захиалга харах</div>
          <div className="text-gray-400 text-xs mt-0.5">{stats.pendingOrders} хүлээгдэж буй</div>
        </Link>
      </div>

      {/* Recent orders */}
      <div className="bg-white border border-gray-100 rounded-xl">
        <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
          <div className="font-medium text-gray-900">Сүүлийн захиалгууд</div>
          <Link href="/dashboard/orders" className="text-xs text-blue-600 hover:underline">
            Бүгдийг харах →
          </Link>
        </div>
        {stats.recentOrders.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-gray-400">Захиалга байхгүй байна</div>
        ) : (
          <div className="divide-y divide-gray-50">
            {stats.recentOrders.map((order) => (
              <div key={order.id} className="px-6 py-3.5 flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-gray-800">{order.user.name ?? order.user.email}</div>
                  <div className="text-xs text-gray-400">
                    {order.items.length} бүтээгдэхүүн · {new Date(order.createdAt).toLocaleDateString("mn-MN")}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-900">
                    ₮{order.totalAmount.toLocaleString()}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${statusLabels[order.status]?.color}`}>
                    {statusLabels[order.status]?.label}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
