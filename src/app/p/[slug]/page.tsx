import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
  const entry = allEntries.find((e) => e.slug === slug);
  if (!entry) notFound();

  return (
    <div className="min-h-screen bg-[#fdfcf9] text-[#111]">
      <header className="px-6 py-5 md:px-10">
        <Link href="/resume" className="link-draw text-sm text-[#666] hover:text-[#111]">
          ← 回到简历
        </Link>
      </header>
      <main className="mx-auto max-w-[680px] px-6 pb-28 pt-6 md:pt-10">
        <p className="text-sm text-[#888]">
          {entry.role} · {entry.time}
        </p>
        <h1 className="mt-2 font-serif-zh text-[38px] leading-tight">{entry.title}</h1>
        <p className="mt-5 text-[17px] leading-relaxed text-[#444]">{entry.preview}</p>
        <div className="mt-5 flex flex-wrap gap-1.5">
          {entry.tags.map((t) => (
            <span key={t} className="rounded-full bg-[#f4efe6] px-2.5 py-0.5 text-xs text-[#8a5a22]">
              {t}
            </span>
          ))}
        </div>
        {entry.links.length > 0 && (
          <div className="mt-6 flex gap-6">
            {entry.links.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="link-draw text-[15px] text-[#c0782e]">
                {l.label} ↗
              </a>
            ))}
          </div>
        )}
        {entry.detail.map((d) => (
          <section key={d.heading} className="mt-14">
            <h2 className="font-serif-zh text-[24px]">{d.heading}</h2>
            {d.body.map((p, i) => (
              <p key={i} className="mt-4 text-[16px] leading-[1.85] text-[#333]">
                {p}
              </p>
            ))}
          </section>
        ))}
      </main>
    </div>
  );
}
