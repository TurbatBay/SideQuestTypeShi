const CJ_BASE_URL = "https://developers.cjdropshipping.com/api2.0/v1";

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getCJToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt - 5 * 60 * 1000) {
    return cachedToken.token;
  }

  const res = await fetch(`${CJ_BASE_URL}/authentication/getAccessToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: process.env.CJ_EMAIL,
      password: process.env.CJ_API_KEY,
    }),
  });

  const data = await res.json();
  if (!data.result) throw new Error("CJ token авахад алдаа: " + data.message);

  cachedToken = {
    token: data.data.accessToken,
    expiresAt: Date.now() + data.data.accessTokenExpiryDate,
  };

  return cachedToken.token;
}

// Бүтээгдэхүүний вариант авах (Product ID-р)
export async function getCJProductVariants(productId: string) {
  const token = await getCJToken();

  const res = await fetch(
    `${CJ_BASE_URL}/product/variant/query?pid=${productId}`,
    { headers: { "CJ-Access-Token": token } }
  );

  const data = await res.json();
  if (!data.result) throw new Error("CJ variant авахад алдаа: " + data.message);
  return data.data;
}

export interface CJOrderProduct {
  productId: string;   // CJ Product ID
  quantity: number;
  vid?: string;        // Variant ID (байхгүй бол эхний variant ашиглана)
}

export interface CJShippingAddress {
  receiverName: string;
  receiverPhone: string;
  receiverCountry: string;
  receiverProvince: string;
  receiverCity: string;
  receiverAddress: string;
  receiverZip?: string;
}

// Захиалга үүсгэх
export async function createCJOrder(params: {
  orderId: string;
  products: CJOrderProduct[];
  shipping: CJShippingAddress;
}) {
  const token = await getCJToken();

  // Variant ID байхгүй бол бүтээгдэхүүн бүрийн эхний variant авна
  const resolvedProducts = await Promise.all(
    params.products.map(async (p) => {
      if (p.vid) return { vid: p.vid, quantity: p.quantity };

      const variants = await getCJProductVariants(p.productId);
      if (!variants?.length) throw new Error(`Product ${p.productId}-д variant олдсонгүй`);
      return { vid: variants[0].vid, quantity: p.quantity };
    })
  );

  const res = await fetch(`${CJ_BASE_URL}/shopping/order/createOrder`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "CJ-Access-Token": token,
    },
    body: JSON.stringify({
      orderNumber: params.orderId,
      shippingCountry: params.shipping.receiverCountry,
      shippingProvince: params.shipping.receiverProvince,
      shippingCity: params.shipping.receiverCity,
      shippingAddress: params.shipping.receiverAddress,
      shippingCustomerName: params.shipping.receiverName,
      shippingPhone: params.shipping.receiverPhone,
      shippingZip: params.shipping.receiverZip ?? "00000",
      logisticName: "CJPacket",
      products: resolvedProducts,
    }),
  });

  const data = await res.json();
  if (!data.result) throw new Error("CJ захиалга үүсгэхэд алдаа: " + data.message);
  return data.data;
}

// Захиалгын tracking шалгах
export async function getCJOrderTracking(cjOrderId: string) {
  const token = await getCJToken();

  const res = await fetch(
    `${CJ_BASE_URL}/shopping/order/getOrderDetail?orderId=${cjOrderId}`,
    { headers: { "CJ-Access-Token": token } }
  );

  const data = await res.json();
  if (!data.result) throw new Error("CJ tracking авахад алдаа");
  return data.data;
}
