"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Order = {
  id: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  address: { fullName: string; city: string; district: string; street: string; phone: string };
  items: { id: string; quantity: number; price: number; product: { name: string; imageUrl?: string | null } }[];
};

type UserProfile = {
  id: string;
  name: string | null;
  email: string;
  createdAt: string;
  orders: Order[];
};

const statusMap: Record<string, { label: string; color: string }> = {
  PENDING:    { label: "Хүлээгдэж буй",    color: "bg-yellow-50 text-yellow-700 border-yellow-100" },
  PAID:       { label: "Төлөгдсөн",         color: "bg-blue-50 text-blue-700 border-blue-100" },
  PROCESSING: { label: "Боловсруулж байна", color: "bg-purple-50 text-purple-700 border-purple-100" },
  SHIPPED:    { label: "Илгээгдсэн",        color: "bg-indigo-50 text-indigo-700 border-indigo-100" },
  DELIVERED:  { label: "Хүргэгдсэн",        color: "bg-green-50 text-green-700 border-green-100" },
  CANCELLED:  { label: "Цуцлагдсан",        color: "bg-red-50 text-red-700 border-red-100" },
};

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"orders" | "settings">("orders");

  // Settings form
  const [name, setName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saveMsg, setSaveMsg] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  // Expanded order
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status]);

  useEffect(() => {
    if (status === "authenticated") {
      fetch("/api/profile")
        .then((r) => r.json())
        .then((data) => {
          setProfile(data);
          setName(data.name ?? "");
          setLoading(false);
        });
    }
  }, [status]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMsg("");
    setSaveError("");

    const body: any = { name };
    if (currentPassword && newPassword) {
      body.currentPassword = currentPassword;
      body.newPassword = newPassword;
    }

    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (res.ok) {
      setSaveMsg("Амжилттай хадгалагдлаа!");
      setCurrentPassword("");
      setNewPassword("");
    } else {
      const data = await res.json();
      setSaveError(typeof data.error === "string" ? data.error : "Алдаа гарлаа");
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-gray-400 text-sm">Уншиж байна...</div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="bg-white border border-gray-100 rounded-2xl p-6 mb-6 flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-blue-50 flex items-center justify-center text-2xl font-semibold text-blue-600">
          {(profile.name ?? profile.email)[0].toUpperCase()}
        </div>
        <div>
          <h1 className="text-lg font-semibold text-gray-900">{profile.name ?? "Хэрэглэгч"}</h1>
          <p className="text-sm text-gray-400">{profile.email}</p>
          <p className="text-xs text-gray-300 mt-0.5">
            {new Date(profile.createdAt).toLocaleDateString("mn-MN")}-с бүртгэлтэй
          </p>
        </div>
        <div className="ml-auto text-right">
          <div className="text-2xl font-bold text-gray-900">{profile.orders.length}</div>
          <div className="text-xs text-gray-400">нийт захиалга</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-5">
        {(["orders", "settings"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`text-sm px-5 py-2 rounded-lg font-medium transition-colors ${
              activeTab === tab
                ? "bg-gray-900 text-white"
                : "bg-white border border-gray-100 text-gray-500 hover:text-gray-800"
            }`}
          >
            {tab === "orders" ? `Захиалгууд (${profile.orders.length})` : "Тохиргоо"}
          </button>
        ))}
      </div>

      {/* Orders tab */}
      {activeTab === "orders" && (
        <div className="space-y-3">
          {profile.orders.length === 0 ? (
            <div className="bg-white border border-gray-100 rounded-xl py-16 text-center">
              <div className="text-4xl mb-3">📦</div>
              <p className="text-gray-500 font-medium mb-1">Захиалга байхгүй байна</p>
              <p className="text-sm text-gray-400 mb-5">Дэлгүүрээс анхны захиалгаа хийгээрэй</p>
              <Link href="/" className="bg-gray-900 text-white text-sm px-6 py-2.5 rounded-lg hover:bg-gray-700 transition-colors">
                Дэлгүүр үзэх
              </Link>
            </div>
          ) : (
            profile.orders.map((order) => {
              const st = statusMap[order.status] ?? { label: order.status, color: "bg-gray-50 text-gray-600 border-gray-100" };
              const isOpen = expandedOrder === order.id;
              return (
                <div key={order.id} className="bg-white border border-gray-100 rounded-xl overflow-hidden">
                  {/* Order header */}
                  <div
                    className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50/50 transition-colors"
                    onClick={() => setExpandedOrder(isOpen ? null : order.id)}
                  >
                    <div className="flex items-center gap-3">
                      <div>
                        <p className="text-sm font-medium text-gray-800">
                          Захиалга #{order.id.slice(-8).toUpperCase()}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {new Date(order.createdAt).toLocaleDateString("mn-MN")} · {order.items.length} бүтээгдэхүүн
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${st.color}`}>
                        {st.label}
                      </span>
                      <span className="text-sm font-semibold text-gray-900">
                        ₮{order.totalAmount.toLocaleString()}
                      </span>
                      <span className={`text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`}>▾</span>
                    </div>
                  </div>

                  {/* Expanded details */}
                  {isOpen && (
                    <div className="border-t border-gray-50">
                      {/* Items */}
                      <div className="divide-y divide-gray-50">
                        {order.items.map((item) => (
                          <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                            <div className="w-10 h-10 rounded-lg bg-gray-50 overflow-hidden flex-shrink-0">
                              {item.product.imageUrl ? (
                                <img src={item.product.imageUrl} alt={item.product.name} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-lg text-gray-200">📦</div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-gray-700 truncate">{item.product.name}</p>
                              <p className="text-xs text-gray-400">{item.quantity}ш × ₮{item.price.toLocaleString()}</p>
                            </div>
                            <p className="text-sm font-medium text-gray-800">
                              ₮{(item.price * item.quantity).toLocaleString()}
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* Address */}
                      <div className="px-4 py-3 bg-gray-50/50 border-t border-gray-50">
                        <p className="text-xs font-medium text-gray-500 mb-1">Хүргэлтийн хаяг</p>
                        <p className="text-xs text-gray-600">
                          {order.address.fullName} · {order.address.phone}
                        </p>
                        <p className="text-xs text-gray-400">
                          {order.address.city}, {order.address.district}, {order.address.street}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Settings tab */}
      {activeTab === "settings" && (
        <form onSubmit={handleSave} className="space-y-4">
          <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-medium text-gray-700">Хувийн мэдээлэл</h2>

            <div>
              <label className="block text-xs text-gray-500 mb-1.5">Нэр</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-1.5">Имэйл</label>
              <input
                value={profile.email}
                disabled
                className="w-full border border-gray-100 rounded-lg px-3.5 py-2.5 text-sm bg-gray-50 text-gray-400 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-medium text-gray-700">Нууц үг солих</h2>
            <p className="text-xs text-gray-400">Нууц үг солихгүй бол хоосон орхино уу</p>

            <div>
              <label className="block text-xs text-gray-500 mb-1.5">Одоогийн нууц үг</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-1.5">Шинэ нууц үг</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="6+ тэмдэгт"
                className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
              />
            </div>
          </div>

          {saveMsg && (
            <div className="p-3 bg-green-50 border border-green-100 rounded-lg text-sm text-green-700">
              ✓ {saveMsg}
            </div>
          )}
          {saveError && (
            <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600">
              {saveError}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-blue-600 text-white text-sm py-2.5 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-60"
          >
            {saving ? "Хадгалж байна..." : "Хадгалах"}
          </button>
        </form>
      )}
    </div>
  );
}
