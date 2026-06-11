"use client";
import { useCartStore } from "@/store/cartStore";
import Link from "next/link";
import { useState } from "react";

interface Product {
  id: string;
  name: string;
  price: number;
  comparePrice?: number | null;
  imageUrl?: string | null;
  affiliateUrl: string;
  category?: string | null;
}

export default function ProductCard({ product }: { product: Product }) {
  const addItem = useCartStore((s) => s.addItem);
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addItem({ id: product.id, name: product.name, price: product.price, imageUrl: product.imageUrl, affiliateUrl: product.affiliateUrl });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const discount = product.comparePrice ? Math.round((1 - product.price / product.comparePrice) * 100) : null;

  return (
    <div className="bg-white border border-gray-100 rounded-xl overflow-hidden hover:shadow-md transition-shadow group">
      <Link href={`/products/${product.id}`}>
        <div className="aspect-square bg-gray-50 relative overflow-hidden">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-4xl text-gray-200">📦</div>
          )}
          {discount && (
            <span className="absolute top-2 left-2 bg-red-500 text-white text-xs px-2 py-0.5 rounded-full font-medium">-{discount}%</span>
          )}
        </div>
      </Link>
      <div className="p-3">
        <Link href={`/products/${product.id}`}>
          <h3 className="text-sm font-medium text-gray-800 line-clamp-2 mb-1.5 hover:text-blue-600 transition-colors">{product.name}</h3>
        </Link>
        <div className="flex items-baseline gap-1.5 mb-3">
          <span className="text-base font-semibold text-gray-900">₮{product.price.toLocaleString()}</span>
          {product.comparePrice && <span className="text-xs text-gray-400 line-through">₮{product.comparePrice.toLocaleString()}</span>}
        </div>
        <button onClick={handleAdd} className={`w-full text-sm py-2 rounded-lg font-medium transition-all ${added ? "bg-green-500 text-white" : "bg-gray-900 text-white hover:bg-gray-700"}`}>
          {added ? "✓ Нэмэгдлээ" : "Сагсанд нэмэх"}
        </button>
      </div>
    </div>
  );
}
