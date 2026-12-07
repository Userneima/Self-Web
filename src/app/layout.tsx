import type { Metadata, Viewport } from "next";
import "@fontsource/noto-serif-sc/500.css";
import "@fontsource/noto-serif-sc/600.css";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "lenis/dist/lenis.css";
import "./globals.css";
import { AudioProvider } from "@/lib/audio";
import { LangProvider } from "@/lib/lang";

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
    <html lang="zh-CN" suppressHydrationWarning>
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
