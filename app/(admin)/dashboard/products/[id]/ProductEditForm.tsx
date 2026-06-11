"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const CATEGORIES = [
  "Электроник", "Гэр ахуй", "Хувцас", "Спорт", "Хүүхдийн", "Гоо сайхан", "Ном", "Бусад",
];

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  comparePrice: number | null;
  affiliateUrl: string;
  imageUrl: string | null;
  category: string | null;
  stock: number;
  isActive: boolean;
  cjProductId: string | null;
  cjProductUrl: string | null;
};

export default function ProductEditForm({ product }: { product: Product }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    name: product.name,
    description: product.description ?? "",
    price: String(product.price),
    comparePrice: product.comparePrice ? String(product.comparePrice) : "",
    affiliateUrl: product.affiliateUrl,
    imageUrl: product.imageUrl ?? "",
    category: product.category ?? "",
    stock: String(product.stock),
    isActive: product.isActive,
    cjProductId: product.cjProductId ?? "",
    cjProductUrl: product.cjProductUrl ?? "",
  });

  const set = (field: string, value: any) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    const payload = {
      name: form.name,
      description: form.description || null,
      price: parseFloat(form.price),
      comparePrice: form.comparePrice ? parseFloat(form.comparePrice) : null,
      affiliateUrl: form.affiliateUrl,
      imageUrl: form.imageUrl || null,
      category: form.category || null,
      stock: parseInt(form.stock),
      isActive: form.isActive,
      cjProductId: form.cjProductId || null,
      cjProductUrl: form.cjProductUrl || null,
    };

    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(JSON.stringify(data.error));
        return;
      }

      setSuccess(true);
      router.refresh();
    } catch {
      setError("Алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-2xl">
      <div className="mb-6">
        <button
          onClick={() => router.push("/dashboard/products")}
          className="text-sm text-gray-400 hover:text-gray-600 mb-3 flex items-center gap-1"
        >
          ← Буцах
        </button>
        <h1 className="text-2xl font-semibold text-gray-900">Бүтээгдэхүүн засах</h1>
        <p className="text-sm text-gray-400 mt-1">{product.name}</p>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600">{error}</div>
      )}
      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-100 rounded-lg text-sm text-green-700">
          ✓ Амжилттай хадгалагдлаа!
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Үндсэн мэдээлэл */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-medium text-gray-700">Үндсэн мэдээлэл</h2>

          <div>
            <label className="block text-xs text-gray-500 mb-1.5">Бүтээгдэхүүний нэр *</label>
            <input
              type="text" value={form.name} onChange={(e) => set("name", e.target.value)} required
              className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1.5">Affiliate URL *</label>
            <input
              type="url" value={form.affiliateUrl} onChange={(e) => set("affiliateUrl", e.target.value)} required
              className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1.5">Зургийн URL</label>
            <input
              type="url" value={form.imageUrl} onChange={(e) => set("imageUrl", e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
            />
            {form.imageUrl && (
              <img src={form.imageUrl} alt="preview" className="mt-2 w-16 h-16 object-cover rounded-lg border border-gray-100" />
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1.5">Үнэ (₮) *</label>
              <input
                type="number" value={form.price} onChange={(e) => set("price", e.target.value)} required min="0" step="100"
                className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1.5">Эх үнэ (₮)</label>
              <input
                type="number" value={form.comparePrice} onChange={(e) => set("comparePrice", e.target.value)} min="0" step="100"
                className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1.5">Ангилал</label>
              <select
                value={form.category} onChange={(e) => set("category", e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 bg-white"
              >
                <option value="">Сонгоно уу</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1.5">Нөөц</label>
              <input
                type="number" value={form.stock} onChange={(e) => set("stock", e.target.value)} min="0"
                className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1.5">Тайлбар</label>
            <textarea
              value={form.description} onChange={(e) => set("description", e.target.value)}
              rows={3}
              className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 resize-none"
            />
          </div>
        </div>

        {/* CJ Dropshipping */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium text-gray-700">CJ Dropshipping</h2>
            {form.cjProductId ? (
              <span className="text-xs px-2 py-0.5 rounded-full bg-green-50 text-green-600">✓ Холбогдсон</span>
            ) : (
              <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-50 text-yellow-600">Холбогдоогүй</span>
            )}
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1.5">CJ Product ID</label>
            <input
              type="text" value={form.cjProductId} onChange={(e) => set("cjProductId", e.target.value)}
              placeholder="жнь: CJHK123456MN"
              className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 font-mono"
            />
            <p className="text-xs text-gray-400 mt-1">
              app.cjdropshipping.com → бүтээгдэхүүн → Product ID
            </p>
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1.5">CJ URL (лавлах)</label>
            <input
              type="url" value={form.cjProductUrl} onChange={(e) => set("cjProductUrl", e.target.value)}
              placeholder="https://app.cjdropshipping.com/product/..."
              className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
            />
          </div>

          {!form.cjProductId && (
            <div className="flex items-start gap-2 p-3 bg-yellow-50 border border-yellow-100 rounded-lg">
              <span className="text-yellow-500 mt-0.5">⚠️</span>
              <p className="text-xs text-yellow-700">
                CJ Product ID оруулаагүй тул захиалга ирэхэд гараар боловсруулагдана.
              </p>
            </div>
          )}

          {form.cjProductId && (
            <div className="flex items-start gap-2 p-3 bg-green-50 border border-green-100 rounded-lg">
              <span className="text-green-500 mt-0.5">✓</span>
              <p className="text-xs text-green-700">
                Захиалга ирэхэд CJ-д автоматаар илгээгдэнэ.
              </p>
            </div>
          )}
        </div>

        {/* Идэвхтэй */}
        <div className="flex items-center gap-3">
          <input
            type="checkbox" id="isActive" checked={form.isActive}
            onChange={(e) => set("isActive", e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <label htmlFor="isActive" className="text-sm text-gray-700">
            Идэвхтэй — дэлгүүрт харагдана
          </label>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit" disabled={loading}
            className="bg-blue-600 text-white text-sm px-6 py-2.5 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60 font-medium"
          >
            {loading ? "Хадгалж байна..." : "Хадгалах"}
          </button>
          <button
            type="button" onClick={() => router.push("/dashboard/products")}
            className="text-sm text-gray-500 hover:text-gray-700 px-4 py-2.5"
          >
            Цуцлах
          </button>
        </div>
      </form>
    </div>
  );
}
