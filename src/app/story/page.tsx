import type { Metadata } from "next";
import Story from "@/components/Story";

export const metadata: Metadata = {
  title: "我的故事 · 王愉超",
  description: "关于王愉超的成长与做产品的故事。Wang Yuchao's personal story.",
};

export default function StoryPage() {
  return <Story />;
}
