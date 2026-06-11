"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

const LOGO_URL = "https://raw.githubusercontent.com/Khashgerel/Images/refs/heads/main/logo2.png";

const navItems = [
  { href: "/dashboard",          label: "Хянах самбар", icon: "📊" },
  { href: "/dashboard/products", label: "Бүтээгдэхүүн", icon: "📦" },
  { href: "/dashboard/orders",   label: "Захиалга",      icon: "🛒" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <div className="min-h-screen flex bg-gray-50">
      <aside className="w-60 bg-white border-r border-gray-100 flex flex-col">
        <div className="px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <img src={LOGO_URL} alt="SideQuest" className="w-8 h-8 rounded-lg object-cover" />
            <div>
              <div className="text-sm font-semibold text-gray-900">SideQuest</div>
              <div className="text-xs text-gray-400">Admin панел</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                  active
                    ? "bg-blue-50 text-blue-700 font-medium"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="px-4 py-4 border-t border-gray-100">
          <div className="text-xs text-gray-500 mb-2 truncate">{session?.user?.email}</div>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full text-xs text-gray-400 hover:text-red-500 text-left transition-colors py-1"
          >
            Гарах
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
