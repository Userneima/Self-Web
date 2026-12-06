import SmoothScroll from "@/components/SmoothScroll";
import Story from "@/components/Story";
import Works from "@/components/Works";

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
