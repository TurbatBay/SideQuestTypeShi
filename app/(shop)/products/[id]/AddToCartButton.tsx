"use client";
import { useCartStore } from "@/store/cartStore";
import { useState } from "react";

export default function AddToCartButton({ product }: { product: { id: string; name: string; price: number; imageUrl?: string | null; affiliateUrl: string } }) {
  const addItem = useCartStore((s) => s.addItem);
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addItem(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <button onClick={handleAdd} className={`w-full text-sm py-3 rounded-lg font-medium transition-all ${added ? "bg-green-500 text-white" : "bg-gray-900 text-white hover:bg-gray-700"}`}>
      {added ? "✓ Сагсанд нэмэгдлээ!" : "Сагсанд нэмэх"}
    </button>
  );
}
