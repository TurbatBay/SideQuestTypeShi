import { prisma } from "@/lib/prisma";
import Link from "next/link";
import ProductActions from "./ProductActions";

export default async function ProductsPage() {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Бүтээгдэхүүн</h1>
          <p className="text-sm text-gray-400 mt-0.5">{products.length} бүтээгдэхүүн</p>
        </div>
        <Link
          href="/dashboard/products/new"
          className="bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          + Шинэ бүтээгдэхүүн
        </Link>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-50">
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-400">Бүтээгдэхүүн</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-400">Ангилал</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-gray-400">Үнэ</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-gray-400">Нөөц</th>
              <th className="text-center px-6 py-3 text-xs font-medium text-gray-400">Төлөв</th>
              <th className="px-6 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {products.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-gray-400">
                  Бүтээгдэхүүн байхгүй байна.{" "}
                  <Link href="/dashboard/products/new" className="text-blue-600 hover:underline">
                    Нэмэх
                  </Link>
                </td>
              </tr>
            ) : (
              products.map((product) => (
                <tr key={product.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-10 h-10 rounded-lg object-cover bg-gray-100"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-gray-300 text-lg">
                          📦
                        </div>
                      )}
                      <div>
                        <div className="font-medium text-gray-800">{product.name}</div>
                        <a
                          href={product.affiliateUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-500 hover:underline truncate max-w-xs block"
                        >
                          Amazon link ↗
                        </a>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-gray-500">{product.category ?? "—"}</td>
                  <td className="px-6 py-3.5 text-right">
                    <div className="font-medium text-gray-800">₮{product.price.toLocaleString()}</div>
                    {product.comparePrice && (
                      <div className="text-xs text-gray-400 line-through">
                        ₮{product.comparePrice.toLocaleString()}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-3.5 text-right text-gray-500">{product.stock}</td>
                  <td className="px-6 py-3.5 text-center">
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full ${
                        product.isActive
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      {product.isActive ? "Идэвхтэй" : "Идэвхгүй"}
                    </span>
                  </td>
                  <td className="px-6 py-3.5">
                    <ProductActions productId={product.id} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
