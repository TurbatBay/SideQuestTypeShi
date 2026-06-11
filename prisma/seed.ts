import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Admin хэрэглэгч үүсгэх
  const hashedPassword = await bcrypt.hash("admin123", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@shop.mn" },
    update: {},
    create: {
      email: "admin@shop.mn",
      name: "Admin",
      password: hashedPassword,
      role: "ADMIN",
    },
  });

  console.log("✅ Admin хэрэглэгч үүсгэлээ:", admin.email);

  // Туршилтын бүтээгдэхүүн нэмэх
  const product = await prisma.product.upsert({
    where: { id: "seed-product-1" },
    update: {},
    create: {
      id: "seed-product-1",
      name: "Apple AirPods Pro (2nd Gen)",
      description: "Active Noise Cancellation, Adaptive Transparency, MagSafe Charging Case",
      price: 379000,
      comparePrice: 420000,
      affiliateUrl: "https://www.amazon.com/dp/B0CHWRXH8B?tag=yourtag-20",
      imageUrl: "https://m.media-amazon.com/images/I/61f1YfTkTDL._AC_SL1500_.jpg",
      category: "Электроник",
      stock: 10,
      isActive: true,
    },
  });

  console.log("✅ Туршилтын бүтээгдэхүүн нэмлээ:", product.name);
  console.log("\n🔑 Нэвтрэх мэдээлэл:");
  console.log("   Email:    admin@shop.mn");
  console.log("   Нууц үг:  admin123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
