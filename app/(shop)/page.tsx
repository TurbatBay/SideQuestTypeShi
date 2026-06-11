import { prisma } from "@/lib/prisma";
import ProductCard from "@/components/ProductCard";

const LOGO_URL = "https://raw.githubusercontent.com/Khashgerel/Images/refs/heads/main/logo2.png";

export default async function HomePage({
  searchParams,
}: {
  searchParams: { category?: string; search?: string };
}) {
  const where: any = { isActive: true };
  if (searchParams.category) where.category = searchParams.category;
  if (searchParams.search) {
    where.OR = [
      { name: { contains: searchParams.search, mode: "insensitive" } },
      { description: { contains: searchParams.search, mode: "insensitive" } },
    ];
  }

  const [products, categories] = await Promise.all([
    prisma.product.findMany({ where, orderBy: { createdAt: "desc" } }),
    prisma.product.findMany({
      where: { isActive: true, category: { not: null } },
      select: { category: true },
      distinct: ["category"],
    }),
  ]);

  const uniqueCategories = categories.map((c) => c.category).filter(Boolean) as string[];

  return (
    <div>
      {/* Hero */}
      <div className="bg-white rounded-2xl border border-gray-100 p-10 mb-8 text-center">
        <div className="flex justify-center mb-4">
          <img
            src={LOGO_URL}
            alt="SideQuest"
            className="w-16 h-16 rounded-2xl object-cover shadow-sm"
          />
        </div>
        <h1 className="text-3xl font-semibold text-gray-900 mb-2">SideQuest</h1>
        <p className="text-gray-400 text-sm mb-6">
          Amazon-ийн шилдэг бүтээгдэхүүнүүдийг Монголд хүргэлттэй авах
        </p>
        <form method="GET" className="flex gap-2 max-w-md mx-auto">
          <input
            name="search"
            defaultValue={searchParams.search}
            placeholder="Бүтээгдэхүүн хайх..."
            className="flex-1 border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
          />
          <button
            type="submit"
            className="bg-gray-900 text-white text-sm px-5 py-2.5 rounded-lg hover:bg-gray-700 transition-colors"
          >
            Хайх
          </button>
        </form>
      </div>

      {/* Category filter */}
      {uniqueCategories.length > 0 && (
        <div className="flex gap-2 flex-wrap mb-6">
          <a href="/" className={`text-sm px-4 py-1.5 rounded-full border transition-colors ${!searchParams.category ? "bg-gray-900 text-white border-gray-900" : "border-gray-200 text-gray-500 hover:border-gray-400"}`}>
            Бүгд
          </a>
          {uniqueCategories.map((cat) => (
            <a key={cat} href={`/?category=${cat}`} className={`text-sm px-4 py-1.5 rounded-full border transition-colors ${searchParams.category === cat ? "bg-gray-900 text-white border-gray-900" : "border-gray-200 text-gray-500 hover:border-gray-400"}`}>
              {cat}
            </a>
          ))}
        </div>
      )}

      {/* Products grid */}
      {products.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <div className="text-4xl mb-3">📦</div>
          <p>Бүтээгдэхүүн олдсонгүй</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
