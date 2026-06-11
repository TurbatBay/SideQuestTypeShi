"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ProductActions({ productId }: { productId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!confirm("Энэ бүтээгдэхүүнийг устгах уу?")) return;
    setLoading(true);
    try {
      await fetch(`/api/products/${productId}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2 justify-end">
      <a
        href={`/dashboard/products/${productId}`}
        className="text-xs text-blue-600 hover:underline"
      >
        Засах
      </a>
      <button
        onClick={handleDelete}
        disabled={loading}
        className="text-xs text-red-400 hover:text-red-600 transition-colors disabled:opacity-50"
      >
        Устгах
      </button>
    </div>
  );
}
