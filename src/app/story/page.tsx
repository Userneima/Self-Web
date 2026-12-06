import type { Metadata } from "next";
import GoHome from "@/components/GoHome";
import SmoothScroll from "@/components/SmoothScroll";
import Story from "@/components/Story";
import Works from "@/components/Works";
import { showStory } from "@/content/story";

export const metadata: Metadata = showStory
  ? {
      title: "我的故事 · 王愉超",
      description: "关于王愉超的成长与做产品的故事。Wang Yuchao's personal story.",
    }
  : { title: "王愉超", robots: { index: false } };

export default function StoryPage() {
  // Hidden while the text is being rewritten: nothing of the story ships in
  // the page, and anyone with the old link lands back on the stall.
  if (!showStory) return <GoHome />;
  return (
    <SmoothScroll>
      <main>
        <Story />
        <Works />
      </main>
    </SmoothScroll>
  );
}
