import Link from "next/link";
import { contacts, works } from "@/content/story";

export default function Works() {
  return (
    <>
      <section aria-labelledby="works-title" className="relative bg-[#0c0c0c] py-28 md:py-36">
        <div className="mx-auto max-w-5xl px-6 md:px-12">
          <div className="mb-16 flex gap-6 text-sm">
            <Link href="/" className="link-draw text-[#d9a35b]">← 回到摊子 / Back to the stall</Link>
            <Link href="/resume" className="link-draw text-[#d9a35b]">简历 / Resume</Link>
          </div>
          <h2 id="works-title" className="font-serif-zh text-3xl text-[#f2ede4] md:text-4xl">
            我自己做、自己在用的东西
          </h2>
          <p className="mt-3 text-sm text-[#8a847a]">Things I built and still use.</p>
          <ul className="mt-14 divide-y divide-[#26231f] border-y border-[#26231f]">
            {works.map((w) => (
              <li key={w.name} className="group grid gap-3 py-7 md:grid-cols-[200px_1fr_auto] md:items-baseline md:gap-8">
                <h3 className="text-xl font-medium text-[#f2ede4]">{w.name}</h3>
                <div>
                  <p className="text-[15px] leading-relaxed text-[#d6cfc3]">{w.zh}</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#8a847a]">{w.en}</p>
                </div>
                <div className="flex gap-5">
                  {w.links.map((l) => (
                    <a
                      key={l.href}
                      href={l.href}
                      target="_blank"
                      rel="noreferrer"
                      className="link-draw text-sm text-[#d9a35b]"
                    >
                      {l.label} ↗
                    </a>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <footer className="bg-[#0c0c0c] pb-16 pt-10">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-6 md:flex-row md:items-center md:justify-between md:px-12">
          <p className="font-serif-zh text-lg text-[#f2ede4]">想聊聊的话，可以在这些地方找到我。</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-3">
            {contacts.map((c) => (
              <li key={c.href}>
                <a
                  href={c.href}
                  target={c.href.startsWith("mailto:") ? undefined : "_blank"}
                  rel="noreferrer"
                  className="link-draw inline-block py-2 text-sm text-[#cfc8bc] hover:text-[#f2ede4]"
                >
                  {c.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </>
  );
}
