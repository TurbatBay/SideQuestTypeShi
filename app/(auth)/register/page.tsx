"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(typeof data.error === "string" ? data.error : "Бүртгэл амжилтгүй болсон");
      setLoading(false);
      return;
    }

    // Auto login
    await signIn("credentials", { email: form.email, password: form.password, redirect: false });
    router.push("/");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white border border-gray-100 rounded-2xl p-8 w-full max-w-sm">
        <div className="mb-7">
          <div className="text-xl font-semibold text-gray-900">Бүртгүүлэх</div>
          <div className="text-sm text-gray-400 mt-1">Шинэ бүртгэл үүсгэх</div>
        </div>

        {error && <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Нэр</label>
            <input required value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Болд" className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Имэйл</label>
            <input required type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="bold@example.com" className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Нууц үг</label>
            <input required type="password" value={form.password} onChange={(e) => set("password", e.target.value)} placeholder="6+ тэмдэгт" className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400" />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white text-sm py-2.5 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60 font-medium">
            {loading ? "Бүртгэж байна..." : "Бүртгүүлэх"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-400 mt-5">
          Бүртгэлтэй юу?{" "}
          <Link href="/login" className="text-blue-600 hover:underline">Нэвтрэх</Link>
        </p>
      </div>
    </div>
  );
}
