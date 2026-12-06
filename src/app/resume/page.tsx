import type { Metadata } from "next";
import Resume from "@/components/Resume";

export const metadata: Metadata = { title: "简历 · 王愉超" };

export default function ResumePage() {
  return <Resume />;
}
