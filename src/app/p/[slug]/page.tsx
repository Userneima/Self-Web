import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EntryDetail from "@/components/EntryDetail";
import { allEntries } from "@/content/resume";

export function generateStaticParams() {
  return allEntries.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const entry = allEntries.find((e) => e.slug === slug);
  return { title: entry ? `${entry.title} · 王愉超` : "王愉超" };
}

export default async function EntryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!allEntries.some((e) => e.slug === slug)) notFound();
  return <EntryDetail slug={slug} />;
}
