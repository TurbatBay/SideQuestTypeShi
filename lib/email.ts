import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

interface OrderEmailParams {
  to: string;
  customerName: string;
  orderId: string;
  items: { name: string; quantity: number; price: number }[];
  totalAmount: number;
  address: { fullName: string; city: string; district: string; street: string; phone: string };
}

export async function sendOrderConfirmationEmail(params: OrderEmailParams) {
  const { to, customerName, orderId, items, totalAmount, address } = params;

  const itemsHtml = items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:14px;color:#374151">${item.name}</td>
        <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:14px;color:#374151;text-align:center">${item.quantity}ш</td>
        <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:14px;color:#374151;text-align:right">₮${(item.price * item.quantity).toLocaleString()}</td>
      </tr>`
    )
    .join("");

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f9fafb;margin:0;padding:0">
  <div style="max-width:560px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
    
    <div style="background:#1f2937;padding:28px 32px">
      <h1 style="color:#fff;font-size:20px;margin:0;font-weight:600">AffiliateShop</h1>
    </div>

    <div style="padding:32px">
      <h2 style="font-size:18px;color:#111827;margin:0 0 8px">Захиалга баталгаажлаа! 🎉</h2>
      <p style="font-size:14px;color:#6b7280;margin:0 0 24px">Сайн байна уу, ${customerName}! Таны захиалгыг хүлээн авлаа.</p>

      <div style="background:#f9fafb;border-radius:8px;padding:16px;margin-bottom:24px">
        <p style="font-size:12px;color:#9ca3af;margin:0 0 4px">Захиалгын дугаар</p>
        <p style="font-size:16px;font-weight:600;color:#111827;margin:0">#${orderId.slice(-8).toUpperCase()}</p>
      </div>

      <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
        <thead>
          <tr>
            <th style="text-align:left;font-size:12px;color:#9ca3af;font-weight:500;padding-bottom:8px">Бүтээгдэхүүн</th>
            <th style="text-align:center;font-size:12px;color:#9ca3af;font-weight:500;padding-bottom:8px">Тоо</th>
            <th style="text-align:right;font-size:12px;color:#9ca3af;font-weight:500;padding-bottom:8px">Үнэ</th>
          </tr>
        </thead>
        <tbody>${itemsHtml}</tbody>
      </table>

      <div style="display:flex;justify-content:space-between;padding:12px 0;border-top:2px solid #111827">
        <span style="font-size:15px;font-weight:600;color:#111827">Нийт дүн</span>
        <span style="font-size:15px;font-weight:700;color:#111827">₮${totalAmount.toLocaleString()}</span>
      </div>

      <div style="background:#f9fafb;border-radius:8px;padding:16px;margin-top:24px">
        <p style="font-size:12px;color:#9ca3af;margin:0 0 8px;font-weight:500">ХҮРГЭЛТИЙН ХАЯГ</p>
        <p style="font-size:14px;color:#374151;margin:0">${address.fullName} · ${address.phone}</p>
        <p style="font-size:14px;color:#6b7280;margin:4px 0 0">${address.city}, ${address.district}, ${address.street}</p>
      </div>

      <p style="font-size:13px;color:#9ca3af;margin:24px 0 0;text-align:center">
        Захиалгатай холбоотой асуулт байвал бидэнтэй холбогдоно уу.
      </p>
    </div>

  </div>
</body>
</html>`;

  try {
    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL ?? "AffiliateShop <noreply@affiliateshop.mn>",
      to,
      subject: `Захиалга баталгаажлаа — #${orderId.slice(-8).toUpperCase()}`,
      html,
    });
  } catch (err) {
    console.error("Email илгээхэд алдаа:", err);
  }
}

export async function sendOrderStatusEmail(params: {
  to: string;
  customerName: string;
  orderId: string;
  status: string;
}) {
  const statusLabels: Record<string, { label: string; icon: string; desc: string }> = {
    PROCESSING: { label: "Боловсруулж байна",  icon: "⚙️", desc: "Таны захиалгыг бэлтгэж байна." },
    SHIPPED:    { label: "Илгээгдсэн",         icon: "🚚", desc: "Таны захиалга илгээгдлээ. Удахгүй хүрнэ!" },
    DELIVERED:  { label: "Хүргэгдсэн",         icon: "🎉", desc: "Таны захиалга хүргэгдлээ. Баярлалаа!" },
    CANCELLED:  { label: "Цуцлагдсан",         icon: "❌", desc: "Таны захиалга цуцлагдлаа." },
  };

  const st = statusLabels[params.status];
  if (!st) return;

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f9fafb;margin:0;padding:0">
  <div style="max-width:560px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
    <div style="background:#1f2937;padding:28px 32px">
      <h1 style="color:#fff;font-size:20px;margin:0;font-weight:600">AffiliateShop</h1>
    </div>
    <div style="padding:32px;text-align:center">
      <div style="font-size:48px;margin-bottom:16px">${st.icon}</div>
      <h2 style="font-size:20px;color:#111827;margin:0 0 8px">Захиалгын статус шинэчлэгдлээ</h2>
      <p style="font-size:14px;color:#6b7280;margin:0 0 24px">${st.desc}</p>
      <div style="background:#f9fafb;border-radius:8px;padding:16px;margin-bottom:24px;display:inline-block">
        <p style="font-size:12px;color:#9ca3af;margin:0 0 4px">Захиалгын дугаар</p>
        <p style="font-size:16px;font-weight:600;color:#111827;margin:0 0 8px">#${params.orderId.slice(-8).toUpperCase()}</p>
        <span style="background:#dbeafe;color:#1d4ed8;font-size:13px;font-weight:500;padding:4px 12px;border-radius:20px">${st.label}</span>
      </div>
    </div>
  </div>
</body>
</html>`;

  try {
    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL ?? "AffiliateShop <noreply@affiliateshop.mn>",
      to: params.to,
      subject: `Захиалга ${st.label} — #${params.orderId.slice(-8).toUpperCase()}`,
      html,
    });
  } catch (err) {
    console.error("Status email алдаа:", err);
  }
}
