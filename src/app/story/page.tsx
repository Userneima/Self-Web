import type { Metadata } from "next";
import GoHome from "@/components/GoHome";

export const metadata: Metadata = { title: "王愉超", robots: { index: false } };

export default function StoryPage() {
  return <GoHome />;
}
