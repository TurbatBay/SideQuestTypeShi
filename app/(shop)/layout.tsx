"use client";
import Link from "next/link";
import { useCartStore } from "@/store/cartStore";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";

const LOGO_URL = "https://raw.githubusercontent.com/Khashgerel/Images/refs/heads/main/logo2.png";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const [cartCount, setCartCount] = useState(0);
  const totalItems = useCartStore((s) => s.totalItems());

  useEffect(() => {
    setCartCount(totalItems);
  }, [totalItems]);

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src={LOGO_URL}
              alt="SideQuest"
              className="w-8 h-8 rounded-lg object-cover"
            />
            <span className="text-base font-semibold text-gray-900">SideQuest</span>
          </Link>

          <div className="flex items-center gap-6">
            <Link href="/" className="text-sm text-gray-500 hover:text-gray-900 transition-colors">
              Бүтээгдэхүүн
            </Link>

            {session ? (
              <>
                <Link href="/profile" className="text-sm text-gray-500 hover:text-gray-900 transition-colors">
                  Профайл
                </Link>
                <button
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
                >
                  Гарах
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="text-sm text-gray-500 hover:text-gray-900 transition-colors">
                  Нэвтрэх
                </Link>
                <Link href="/register" className="text-sm text-gray-500 hover:text-gray-900 transition-colors">
                  Бүртгүүлэх
                </Link>
              </>
            )}

            <Link href="/cart" className="relative flex items-center gap-1.5 bg-gray-900 text-white text-sm px-3.5 py-1.5 rounded-lg hover:bg-gray-700 transition-colors">
              🛒
              <span>Сагс</span>
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-blue-600 text-white text-xs w-4 h-4 rounded-full flex items-center justify-center font-medium">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>

      <footer className="border-t border-gray-100 mt-16 py-8">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={LOGO_URL} alt="SideQuest" className="w-6 h-6 rounded-md object-cover" />
            <span className="text-sm font-medium text-gray-600">SideQuest</span>
          </div>
          <p className="text-sm text-gray-400">© 2025 SideQuest. Бүх эрх хуулиар хамгаалагдсан.</p>
        </div>
      </footer>
    </div>
  );
}
