// QPay Sandbox API helper
// Merchant бүртгэлтэй болсны дараа QPAY_USERNAME, QPAY_PASSWORD,
// QPAY_INVOICE_CODE-г .env-д оруулна

const QPAY_BASE_URL =
  process.env.QPAY_ENV === "production"
    ? "https://merchant.qpay.mn/v2"
    : "https://sandbox-merchant.qpay.mn/v2";

let cachedToken: { token: string; expiresAt: number } | null = null;

export async function getQPayToken(): Promise<string> {
  // Token кэш шалгах (30 минутын өмнө дуусах бол шинэчлэх)
  if (cachedToken && Date.now() < cachedToken.expiresAt - 30 * 60 * 1000) {
    return cachedToken.token;
  }

  const res = await fetch(`${QPAY_BASE_URL}/auth/token`, {
    method: "POST",
    headers: {
      Authorization:
        "Basic " +
        Buffer.from(
          `${process.env.QPAY_USERNAME}:${process.env.QPAY_PASSWORD}`
        ).toString("base64"),
    },
  });

  if (!res.ok) throw new Error("QPay token авахад алдаа гарлаа");

  const data = await res.json();
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };

  return cachedToken.token;
}

export async function createQPayInvoice(params: {
  orderId: string;
  amount: number;
  description: string;
  callbackUrl: string;
}) {
  const token = await getQPayToken();

  const res = await fetch(`${QPAY_BASE_URL}/invoice`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      invoice_code: process.env.QPAY_INVOICE_CODE,
      sender_invoice_no: params.orderId,
      invoice_receiver_code: "terminal",
      invoice_description: params.description,
      amount: params.amount,
      callback_url: params.callbackUrl,
    }),
  });

  if (!res.ok) throw new Error("QPay invoice үүсгэхэд алдаа гарлаа");
  return res.json();
}

export async function checkQPayPayment(qpayInvoiceId: string) {
  const token = await getQPayToken();

  const res = await fetch(`${QPAY_BASE_URL}/payment/check`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ object_type: "INVOICE", object_id: qpayInvoiceId }),
  });

  if (!res.ok) throw new Error("QPay төлбөр шалгахад алдаа гарлаа");
  return res.json();
}
