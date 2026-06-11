# AffiliateShop — Setup Guide

## 1. Суулгах

```bash
npm install
```

## 2. Environment variables тохируулах

`.env.local.example` файлыг хуулж `.env.local` үүсгэнэ:

```bash
cp .env.local.example .env.local
```

Дараа нь `.env.local` файл дотор утгуудыг оруулна:

- `DATABASE_URL` — Neon.tech дээр free PostgreSQL database үүсгэж URL-г оруулна
- `NEXTAUTH_SECRET` — Дурын урт нууц үг (`openssl rand -base64 32`)
- Stripe key-үүдийг dashboard.stripe.com-с авна

## 3. Database тохируулах

```bash
# Schema-г database-д push хийх
npm run db:push

# Admin хэрэглэгч + туршилтын бүтээгдэхүүн үүсгэх
npm run db:seed
```

## 4. Ажиллуулах

```bash
npm run dev
```

Браузерт `http://localhost:3000/login` руу ороод:
- Email: `admin@shop.mn`
- Нууц үг: `admin123`

## Хуудсуудын жагсаалт

| URL | Тайлбар |
|-----|---------|
| `/login` | Admin нэвтрэх |
| `/dashboard` | Хянах самбар |
| `/dashboard/products` | Бүтээгдэхүүний жагсаалт |
| `/dashboard/products/new` | Шинэ бүтээгдэхүүн нэмэх |
| `/dashboard/orders` | Захиалгууд (3-р шатанд) |

## Файлын бүтэц

```
my-affiliate-shop/
├── app/
│   ├── (admin)/dashboard/     ← Admin хэсэг
│   │   ├── page.tsx           ← Хянах самбар
│   │   ├── layout.tsx         ← Sidebar layout
│   │   └── products/
│   │       ├── page.tsx       ← Жагсаалт
│   │       └── new/page.tsx   ← Шинэ нэмэх
│   ├── api/
│   │   ├── products/route.ts  ← GET, POST
│   │   └── products/[id]/     ← GET, PATCH, DELETE
│   ├── login/page.tsx         ← Нэвтрэх
│   └── layout.tsx
├── lib/
│   ├── prisma.ts              ← DB client
│   └── auth.ts                ← NextAuth config
├── prisma/
│   ├── schema.prisma          ← Database схем
│   └── seed.ts                ← Анхны өгөгдөл
└── .env.local                 ← API keys (git-д оруулахгүй!)
```

## Дараагийн шат (3-р шат)

- Хэрэглэгчийн вэбсайт (бүтээгдэхүүний жагсаалт)
- Shopping cart (Zustand)
- Хэрэглэгчийн бүртгэл + хаяг
- Checkout хуудас
