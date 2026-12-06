import type { Metadata } from "next";
import SmoothScroll from "@/components/SmoothScroll";
import Story from "@/components/Story";
import Works from "@/components/Works";

export const metadata: Metadata = {
  title: "我的故事 · 王愉超",
  description: "关于王愉超的成长与做产品的故事。Wang Yuchao's personal story.",
};

export default function StoryPage() {
  return (
    <SmoothScroll>
      <main>
        <Story />
        <Works />
      </main>
    </SmoothScroll>
  );
}
