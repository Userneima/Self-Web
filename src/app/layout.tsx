import type { Metadata, Viewport } from "next";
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
        {/* Pick day/night and visitor language before first paint (mirroring
            stall3d/timeOfDay.ts and lib/lang.tsx) so daytime visits never flash
            dark and saved English visitors skip the Chinese stall poster. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem("stall-intro"))document.documentElement.dataset.introSeen="1"}catch{};try{var m=localStorage.getItem("stall-time-mode");if(m!=="day"&&m!=="night"){var h=new Date().getHours();m=h>=6&&h<18?"day":"night"}document.documentElement.dataset.time=m;var l=localStorage.getItem("lang");if(l!=="zh"&&l!=="en"){l=(navigator.language||"").toLowerCase().startsWith("zh")?"zh":"en"}document.documentElement.dataset.lang=l}catch(e){var h2=new Date().getHours();document.documentElement.dataset.time=h2>=6&&h2<18?"day":"night";document.documentElement.dataset.lang="zh"}`,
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
