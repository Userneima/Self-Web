import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Newsreader, Noto_Serif_SC } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";
import { AudioProvider } from "@/lib/audio";
import { LangProvider } from "@/lib/lang";

// Self-hosted at build time by next/font, so visitors in mainland China never
// hit Google Fonts CDN at runtime.
const serifZh = Noto_Serif_SC({
  weight: ["500", "600"],
  preload: false,
  display: "swap",
  variable: "--font-serif-zh",
});

const serifEn = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-serif-en",
});

const sans = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-sans",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "王愉超 · Wang Yuchao",
  description:
    "王愉超，浙大工业设计硕士，做 AI 产品。Wang Yuchao: industrial design master's student at Zhejiang University, building AI products.",
  openGraph: {
    title: "王愉超 · Wang Yuchao",
    description: "浙大工业设计硕士，做 AI 产品。Industrial design master's student at Zhejiang University, building AI products.",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#140e1a" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="zh-CN"
      suppressHydrationWarning
      className={`${serifZh.variable} ${serifEn.variable} ${sans.variable} ${mono.variable}`}
    >
      <head>
        {/* Pick day or night before first paint (same rule as stall3d/timeOfDay.ts:
            stored manual choice, else 06:00-18:00 local is day), so a daytime
            visit doesn't flash the dark night background while React loads. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var m=localStorage.getItem("stall-time-mode");if(m!=="day"&&m!=="night"){var h=new Date().getHours();m=h>=6&&h<18?"day":"night"}document.documentElement.dataset.time=m}catch(e){var h2=new Date().getHours();document.documentElement.dataset.time=h2>=6&&h2<18?"day":"night"}`,
          }}
        />
      </head>
      <body className="antialiased">
        <LangProvider>
          <AudioProvider>{children}</AudioProvider>
        </LangProvider>
      </body>
    </html>
  );
}
