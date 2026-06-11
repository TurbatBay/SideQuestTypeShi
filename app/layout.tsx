import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SideQuest",
  description: "Amazon-ийн шилдэг бүтээгдэхүүнүүдийг Монголд хүргэлттэй авах",
  icons: {
    icon: "https://raw.githubusercontent.com/Khashgerel/Images/refs/heads/main/logo2.png",
    apple: "https://raw.githubusercontent.com/Khashgerel/Images/refs/heads/main/logo2.png",
  },
  openGraph: {
    title: "SideQuest",
    description: "Amazon-ийн шилдэг бүтээгдэхүүнүүдийг Монголд хүргэлттэй авах",
    images: ["https://raw.githubusercontent.com/Khashgerel/Images/refs/heads/main/logo2.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mn">
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
