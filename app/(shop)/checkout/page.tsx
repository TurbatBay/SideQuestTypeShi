"use client";
import { useCartStore } from "@/store/cartStore";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect, Suspense } from "react";
import Link from "next/link";

const BANKS = [
  { name: "Хаан банк",    icon: "🏦", color: "bg-green-50  border-green-200" },
  { name: "Голомт банк",  icon: "🏦", color: "bg-blue-50   border-blue-200"  },
  { name: "Хас банк",     icon: "🏦", color: "bg-purple-50 border-purple-200" },
  { name: "TDB банк",     icon: "🏦", color: "bg-red-50    border-red-200"   },
  { name: "Төрийн банк",  icon: "🏦", color: "bg-yellow-50 border-yellow-200"},
  { name: "Капитрон",     icon: "🏦", color: "bg-orange-50 border-orange-200"},
];

type SavedAddress = {
  id: string;
  fullName: string;
  phone: string;
  street: string;
  district: string;
  city: string;
  isDefault: boolean;
};

function CheckoutContent() {
  const { items, totalPrice, clearCart } = useCartStore();
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [step, setStep] = useState<"address" | "payment">("address");
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "qpay">("qpay");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // QPay QR state
  const [qpayData, setQpayData] = useState<{
    orderId: string;
    qrImage: string;
    qrText: string;
    deeplinks: { name: string; logo: string; link: string }[];
  } | null>(null);
  const [pollInterval, setPollInterval] = useState<NodeJS.Timeout | null>(null);

  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [addressMode, setAddressMode] = useState<"saved" | "new">("new");
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [saveAddress, setSaveAddress] = useState(true);

  const [form, setForm] = useState({
    fullName: "", phone: "", street: "", district: "", city: "Улаанбаатар", notes: "",
  });
  const set = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (status !== "authenticated") return;

    fetch("/api/addresses")
      .then((r) => r.json())
      .then((addresses: SavedAddress[]) => {
        if (!Array.isArray(addresses) || addresses.length === 0) return;

        setSavedAddresses(addresses);
        setAddressMode("saved");
        const defaultAddress =
          addresses.find((a) => a.isDefault) ?? addresses[0];
        setSelectedAddressId(defaultAddress.id);
      })
      .catch(() => {});
  }, [status]);

  // Cancelled төлбөр шалгах
  useEffect(() => {
    if (searchParams.get("payment") === "cancelled") {
      setError("Төлбөр цуцлагдсан. Дахин оролдоно уу.");
    }
  }, []);

  // QPay polling cleanup
  useEffect(() => {
    return () => { if (pollInterval) clearInterval(pollInterval); };
  }, [pollInterval]);

  const startQPayPolling = (orderId: string) => {
    const interval = setInterval(async () => {
      const res = await fetch(`/api/payment/webhook/qpay?orderId=${orderId}`);
      const data = await res.json();
      if (data.status === "PAID") {
        clearInterval(interval);
        clearCart();
        router.push(`/orders/${orderId}?payment=success`);
      }
    }, 3000); // 3 секунд тутамд шалгана
    setPollInterval(interval);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === "address") {
      if (addressMode === "saved" && !selectedAddressId) {
        setError("Хадгалсан хаягаа сонгоно уу");
        return;
      }
      setStep("payment");
      return;
    }

    setLoading(true);
    setError("");

    const payload: Record<string, unknown> = {
      items: items.map((i) => ({ productId: i.id, quantity: i.quantity, price: i.price })),
      totalAmount: totalPrice(),
      notes: form.notes || undefined,
    };

    if (addressMode === "saved" && selectedAddressId) {
      payload.addressId = selectedAddressId;
    } else {
      payload.address = {
        fullName: form.fullName,
        phone: form.phone,
        street: form.street,
        district: form.district,
        city: form.city,
      };
      payload.saveAddress = saveAddress;
    }

    try {
      if (paymentMethod === "stripe") {
        const res = await fetch("/api/payment/stripe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) { setError(data.error || "Алдаа гарлаа"); return; }
        // Stripe URL руу шилжих
        window.location.href = data.url;

      } else {
        const res = await fetch("/api/payment/qpay", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) { setError(data.error || "Алдаа гарлаа"); return; }
        // QPay QR харуулах
        setQpayData(data);
        startQPayPolling(data.orderId);
      }
    } catch {
      setError("Сервертэй холбогдоход алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="text-center py-24">
        <div className="text-5xl mb-4">🛒</div>
        <p className="text-gray-400 mb-4">Сагс хоосон байна</p>
        <Link href="/" className="bg-gray-900 text-white text-sm px-6 py-2.5 rounded-lg">Дэлгүүр рүү буцах</Link>
      </div>
    );
  }

  // QPay QR хуудас
  if (qpayData) {
    return (
      <div className="max-w-md mx-auto text-center">
        <div className="bg-white border border-gray-100 rounded-2xl p-8">
          <div className="text-2xl font-semibold text-gray-900 mb-1">QPay төлбөр</div>
          <p className="text-sm text-gray-400 mb-6">QR скан хийх эсвэл банкаа сонгоно уу</p>

          {/* QR зураг */}
          {qpayData.qrImage && (
            <div className="flex justify-center mb-6">
              <img
                src={`data:image/png;base64,${qpayData.qrImage}`}
                alt="QPay QR"
                className="w-52 h-52 border border-gray-100 rounded-xl"
              />
            </div>
          )}

          <div className="text-2xl font-bold text-gray-900 mb-6">
            ₮{totalPrice().toLocaleString()}
          </div>

          {/* Банкны deeplink-үүд */}
          {qpayData.deeplinks.length > 0 ? (
            <div className="grid grid-cols-3 gap-2 mb-6">
              {qpayData.deeplinks.map((bank) => (
                <a
                  key={bank.name}
                  href={bank.link}
                  className="flex flex-col items-center gap-1.5 p-3 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  {bank.logo ? (
                    <img src={bank.logo} alt={bank.name} className="w-8 h-8 rounded-lg" />
                  ) : (
                    <span className="text-xl">🏦</span>
                  )}
                  <span className="text-xs text-gray-500 text-center leading-tight">{bank.name}</span>
                </a>
              ))}
            </div>
          ) : (
            // Sandbox горимд банкны жишээ харуулах
            <div className="grid grid-cols-3 gap-2 mb-6">
              {BANKS.map((bank) => (
                <div key={bank.name} className={`flex flex-col items-center gap-1.5 p-3 border rounded-xl ${bank.color}`}>
                  <span className="text-xl">{bank.icon}</span>
                  <span className="text-xs text-gray-600 text-center leading-tight">{bank.name}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
            Төлбөр хүлээж байна...
          </div>

          <button
            onClick={() => { if (pollInterval) clearInterval(pollInterval); setQpayData(null); setStep("payment"); }}
            className="mt-4 text-sm text-gray-400 hover:text-gray-600 transition-colors"
          >
            Буцах
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Steps indicator */}
      <div className="flex items-center gap-3 mb-8">
        {["address", "payment"].map((s, i) => (
          <div key={s} className="flex items-center gap-3">
            <div className={`flex items-center gap-2`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${step === s || (s === "address" && step === "payment") ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-400"}`}>
                {s === "address" && step === "payment" ? "✓" : i + 1}
              </div>
              <span className={`text-sm ${step === s ? "font-medium text-gray-900" : "text-gray-400"}`}>
                {s === "address" ? "Хаяг" : "Төлбөр"}
              </span>
            </div>
            {i === 0 && <div className="w-8 h-px bg-gray-200"></div>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Хаяг */}
            {step === "address" && (
              <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
                <h2 className="text-sm font-medium text-gray-700">Хүргэлтийн хаяг</h2>

                {savedAddresses.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setAddressMode("saved")}
                        className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                          addressMode === "saved"
                            ? "bg-blue-50 border-blue-200 text-blue-700"
                            : "border-gray-200 text-gray-500 hover:border-gray-300"
                        }`}
                      >
                        Хадгалсан хаяг
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddressMode("new")}
                        className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                          addressMode === "new"
                            ? "bg-blue-50 border-blue-200 text-blue-700"
                            : "border-gray-200 text-gray-500 hover:border-gray-300"
                        }`}
                      >
                        Шинэ хаяг
                      </button>
                    </div>

                    {addressMode === "saved" && (
                      <div className="space-y-2">
                        {savedAddresses.map((addr) => (
                          <label
                            key={addr.id}
                            className={`flex items-start gap-3 p-3 border rounded-xl cursor-pointer transition-all ${
                              selectedAddressId === addr.id
                                ? "border-blue-400 bg-blue-50/30"
                                : "border-gray-100 hover:border-gray-200"
                            }`}
                          >
                            <input
                              type="radio"
                              name="savedAddress"
                              value={addr.id}
                              checked={selectedAddressId === addr.id}
                              onChange={() => setSelectedAddressId(addr.id)}
                              className="mt-1"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-gray-800">{addr.fullName}</span>
                                {addr.isDefault && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-500">
                                    Үндсэн
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-gray-500 mt-0.5">{addr.phone}</p>
                              <p className="text-xs text-gray-400 mt-0.5">
                                {addr.city}, {addr.district}, {addr.street}
                              </p>
                            </div>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {(addressMode === "new" || savedAddresses.length === 0) && (
                  <>
                    {[
                      { key: "fullName", label: "Овог нэр", placeholder: "Болд Батаа" },
                      { key: "phone",    label: "Утас",      placeholder: "9900 0000" },
                      { key: "street",   label: "Гудамж / хаяг", placeholder: "1-р хороо, 5-р байр" },
                      { key: "district", label: "Дүүрэг / сум",  placeholder: "Сүхбаатар дүүрэг" },
                    ].map(({ key, label, placeholder }) => (
                      <div key={key}>
                        <label className="block text-xs text-gray-500 mb-1.5">{label} *</label>
                        <input
                          required value={(form as any)[key]}
                          onChange={(e) => set(key, e.target.value)}
                          placeholder={placeholder}
                          className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
                        />
                      </div>
                    ))}
                    <div>
                      <label className="block text-xs text-gray-500 mb-1.5">Хот</label>
                      <select value={form.city} onChange={(e) => set("city", e.target.value)}
                        className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 bg-white">
                        <option>Улаанбаатар</option>
                        <option>Дархан</option>
                        <option>Эрдэнэт</option>
                        <option>Бусад аймаг</option>
                      </select>
                    </div>
                    <label className="flex items-center gap-2 text-sm text-gray-600">
                      <input
                        type="checkbox"
                        checked={saveAddress}
                        onChange={(e) => setSaveAddress(e.target.checked)}
                        className="rounded border-gray-300"
                      />
                      Энэ хаягийг дараагийн захиалгад ашиглах
                    </label>
                  </>
                )}
                <div>
                  <label className="block text-xs text-gray-500 mb-1.5">Нэмэлт тайлбар</label>
                  <textarea value={form.notes} onChange={(e) => set("notes", e.target.value)}
                    rows={2} placeholder="Хаалганы код гэх мэт..."
                    className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 resize-none" />
                </div>
              </div>
            )}

            {/* Төлбөр сонгох */}
            {step === "payment" && (
              <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-3">
                <h2 className="text-sm font-medium text-gray-700">Төлбөрийн арга</h2>

                {/* QPay */}
                <label className={`flex items-center gap-4 p-4 border-2 rounded-xl cursor-pointer transition-all ${paymentMethod === "qpay" ? "border-blue-400 bg-blue-50/30" : "border-gray-100 hover:border-gray-200"}`}>
                  <input type="radio" name="payment" value="qpay" checked={paymentMethod === "qpay"}
                    onChange={() => setPaymentMethod("qpay")} className="sr-only" />
                  <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">Q</div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-800">QPay</div>
                    <div className="text-xs text-gray-400 mt-0.5">Монголын бүх банк, QR код</div>
                  </div>
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${paymentMethod === "qpay" ? "border-blue-500" : "border-gray-300"}`}>
                    {paymentMethod === "qpay" && <div className="w-2 h-2 rounded-full bg-blue-500"></div>}
                  </div>
                </label>

                {/* Stripe */}
                <label className={`flex items-center gap-4 p-4 border-2 rounded-xl cursor-pointer transition-all ${paymentMethod === "stripe" ? "border-blue-400 bg-blue-50/30" : "border-gray-100 hover:border-gray-200"}`}>
                  <input type="radio" name="payment" value="stripe" checked={paymentMethod === "stripe"}
                    onChange={() => setPaymentMethod("stripe")} className="sr-only" />
                  <div className="w-10 h-10 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">S</div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-800">Карт (Stripe)</div>
                    <div className="text-xs text-gray-400 mt-0.5">Visa, Mastercard, олон улсын карт</div>
                  </div>
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${paymentMethod === "stripe" ? "border-blue-500" : "border-gray-300"}`}>
                    {paymentMethod === "stripe" && <div className="w-2 h-2 rounded-full bg-blue-500"></div>}
                  </div>
                </label>

                <button type="button" onClick={() => setStep("address")}
                  className="text-sm text-gray-400 hover:text-gray-600 transition-colors">
                  ← Хаяг засах
                </button>
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full bg-blue-600 text-white text-sm py-3 rounded-xl font-medium hover:bg-blue-700 transition-colors disabled:opacity-60">
              {loading ? "Боловсруулж байна..." : step === "address" ? "Үргэлжлүүлэх →" : paymentMethod === "qpay" ? "QPay-р төлөх" : "Картаар төлөх"}
            </button>
          </form>
        </div>

        {/* Order summary */}
        <div>
          <h2 className="text-sm font-medium text-gray-700 mb-3">Захиалга</h2>
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <div className="divide-y divide-gray-50">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-3 p-4">
                  <div className="w-12 h-12 rounded-lg bg-gray-50 overflow-hidden flex-shrink-0">
                    {item.imageUrl
                      ? <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center text-xl text-gray-200">📦</div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700 truncate">{item.name}</p>
                    <p className="text-xs text-gray-400">{item.quantity}ш × ₮{item.price.toLocaleString()}</p>
                  </div>
                  <p className="text-sm font-medium text-gray-900">₮{(item.price * item.quantity).toLocaleString()}</p>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-100 p-4 space-y-2">
              <div className="flex justify-between text-sm text-gray-500">
                <span>Дэд нийт</span>
                <span>₮{totalPrice().toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-500">
                <span>Хүргэлт</span>
                <span className="text-green-600">Amazon хүргэнэ</span>
              </div>
              <div className="flex justify-between font-semibold text-gray-900 pt-2 border-t border-gray-50">
                <span>Нийт</span>
                <span className="text-lg">₮{totalPrice().toLocaleString()}</span>
              </div>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-3 text-center">
            🔒 Таны мэдээлэл аюулгүй хамгаалагдана
          </p>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense>
      <CheckoutContent />
    </Suspense>
  );
}
