"use client";
import Link from "next/link";
import { useCart } from "@/store/cart";
import { useSession, signOut } from "next-auth/react";

export default function ShopNavbar() {
  const count = useCart((s) => s.count());
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-100">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="text-base font-semibold text-gray-900">
          AffiliateShop
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm text-gray-500">
          <Link href="/" className="hover:text-gray-900 transition-colors">Нүүр</Link>
          <Link href="/products" className="hover:text-gray-900 transition-colors">Бүтээгдэхүүн</Link>
        </nav>

        <div className="flex items-center gap-3">
          {session ? (
            <>
              <Link href="/orders" className="text-sm text-gray-500 hover:text-gray-900">
                Захиалга
              </Link>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="text-sm text-gray-400 hover:text-gray-600"
              >
                Гарах
              </button>
            </>
          ) : (
            <Link href="/login" className="text-sm text-gray-500 hover:text-gray-900">
              Нэвтрэх
            </Link>
          )}

          <Link
            href="/cart"
            className="relative flex items-center gap-1.5 bg-gray-900 text-white text-sm px-3.5 py-1.5 rounded-lg hover:bg-gray-700 transition-colors"
          >
            <span>🛒</span>
            <span>Сагс</span>
            {count > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-blue-500 text-white text-xs w-4 h-4 rounded-full flex items-center justify-center font-medium">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
