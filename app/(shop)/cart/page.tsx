"use client";
import { useCartStore } from "@/store/cartStore";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function CartPage() {
  const { items, removeItem, updateQuantity, totalPrice, clearCart } = useCartStore();
  const router = useRouter();

  if (items.length === 0) {
    return (
      <div className="text-center py-24">
        <div className="text-5xl mb-4">🛒</div>
        <h2 className="text-lg font-medium text-gray-700 mb-2">Сагс хоосон байна</h2>
        <p className="text-sm text-gray-400 mb-6">Бүтээгдэхүүн нэмээрэй</p>
        <Link href="/" className="bg-gray-900 text-white text-sm px-6 py-2.5 rounded-lg hover:bg-gray-700 transition-colors">
          Дэлгүүр рүү буцах
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Сагс</h1>
        <button onClick={clearCart} className="text-sm text-red-400 hover:text-red-600 transition-colors">
          Цэвэрлэх
        </button>
      </div>

      <div className="space-y-3 mb-6">
        {items.map((item) => (
          <div key={item.id} className="bg-white border border-gray-100 rounded-xl p-4 flex items-center gap-4">
            <div className="w-16 h-16 rounded-lg bg-gray-50 overflow-hidden flex-shrink-0">
              {item.imageUrl ? (
                <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-2xl text-gray-200">📦</div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-medium text-gray-800 truncate">{item.name}</h3>
              <p className="text-sm text-gray-900 font-semibold mt-0.5">₮{item.price.toLocaleString()}</p>
            </div>

            <div className="flex items-center gap-2">
              <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="w-7 h-7 rounded-full border border-gray-200 text-sm flex items-center justify-center hover:bg-gray-50 transition-colors">-</button>
              <span className="text-sm font-medium w-6 text-center">{item.quantity}</span>
              <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="w-7 h-7 rounded-full border border-gray-200 text-sm flex items-center justify-center hover:bg-gray-50 transition-colors">+</button>
            </div>

            <div className="text-right">
              <p className="text-sm font-semibold text-gray-900">₮{(item.price * item.quantity).toLocaleString()}</p>
              <button onClick={() => removeItem(item.id)} className="text-xs text-red-400 hover:text-red-600 transition-colors mt-1">Устгах</button>
            </div>
          </div>
        ))}
      </div>

      {/* Summary */}
      <div className="bg-white border border-gray-100 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-gray-500">Нийт ({items.reduce((s, i) => s + i.quantity, 0)} бүтээгдэхүүн)</span>
          <span className="text-xl font-bold text-gray-900">₮{totalPrice().toLocaleString()}</span>
        </div>
        <button
          onClick={() => router.push("/checkout")}
          className="w-full bg-blue-600 text-white text-sm py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
        >
          Захиалах →
        </button>
        <Link href="/" className="block text-center text-sm text-gray-400 hover:text-gray-600 mt-3 transition-colors">
          Дэлгүүр рүү буцах
        </Link>
      </div>
    </div>
  );
}
