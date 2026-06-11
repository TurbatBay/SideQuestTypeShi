"use client";
import { useEffect } from "react";
import { useCartStore } from "@/store/cartStore";
import { useSearchParams } from "next/navigation";

export default function ClearCartOnSuccess() {
  const clearCart = useCartStore((s) => s.clearCart);
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("payment") === "success") {
      clearCart();
    }
  }, []);

  return null;
}