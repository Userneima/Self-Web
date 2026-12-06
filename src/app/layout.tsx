import type { Metadata, Viewport } from "next";
import { Noto_Serif_SC } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";
import { LangProvider } from "@/lib/lang";

// Self-hosted at build time, so visitors in mainland China don't need Google Fonts.
const serifZh = Noto_Serif_SC({
  weight: ["500"],
  preload: false,
  display: "swap",
  variable: "--font-serif-zh",
});

export const metadata: Metadata = {
  title: "王愉超 · 章鱼烧",
  description: "你可以叫我王愉超，也可以叫我章鱼烧。浙大工业设计硕士，做 AI 产品。 Wang Yuchao (Takoyaki): industrial design master's student at Zhejiang University, building AI products.",
  openGraph: {
    title: "王愉超 · 章鱼烧",
    description: "你可以叫我王愉超，也可以叫我章鱼烧。",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#121212" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" className={serifZh.variable}>
      <body className="antialiased">
        <LangProvider>{children}</LangProvider>
      </body>
    </html>
  );
}
