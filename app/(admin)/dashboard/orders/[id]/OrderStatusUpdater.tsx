"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const STATUSES = [
  { value: "PENDING",    label: "Хүлээгдэж буй" },
  { value: "PAID",       label: "Төлөгдсөн" },
  { value: "PROCESSING", label: "Боловсруулж байна" },
  { value: "SHIPPED",    label: "Илгээгдсэн" },
  { value: "DELIVERED",  label: "Хүргэгдсэн" },
  { value: "CANCELLED",  label: "Цуцлагдсан" },
];

export default function OrderStatusUpdater({
  orderId,
  currentStatus,
  userEmail,
}: {
  orderId: string;
  currentStatus: string;
  userEmail: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const handleUpdate = async () => {
    if (status === currentStatus) return;
    setLoading(true);
    setMsg("");

    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    if (res.ok) {
      setMsg("✓ Амжилттай шинэчлэгдлээ");
      router.refresh();
    } else {
      setMsg("Алдаа гарлаа");
    }
    setLoading(false);
  };

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-5">
      <p className="text-sm font-medium text-gray-700 mb-4">Захиалгын статус өөрчлөх</p>

      <div className="flex items-center gap-3">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="flex-1 border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 bg-white"
        >
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>

        <button
          onClick={handleUpdate}
          disabled={loading || status === currentStatus}
          className="bg-blue-600 text-white text-sm px-5 py-2.5 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium whitespace-nowrap"
        >
          {loading ? "Хадгалж байна..." : "Шинэчлэх"}
        </button>
      </div>

      {msg && (
        <p className={`text-sm mt-2 ${msg.startsWith("✓") ? "text-green-600" : "text-red-500"}`}>
          {msg}
        </p>
      )}

      <p className="text-xs text-gray-400 mt-2">
        Статус өөрчлөгдөхөд <span className="font-medium">{userEmail}</span>-д имэйл мэдэгдэл явуулна
      </p>
    </div>
  );
}
