import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wang Yuchao | Portfolio",
  description: "Industrial Design @ ZJU / AIPM Learner - Vibe Coding Portfolio",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased min-h-screen bg-background text-primary">
        {children}
      </body>
    </html>
  );
}
