import { contactEmail, socialLinks } from "./contact";

// The story page is hidden until its text is rewritten (2026-12-06). Flip to
// true to bring back every link to /story and the page itself.
export const showStory = false;

export type Work = {
  slug: string;
  name: string;
  zh: string;
  en: string;
  links: { label: string; labelEn?: string; href: string }[];
};

export const works: Work[] = [
  {
    slug: "fluentflow",
    name: "FluentFlow",
    zh: "把看长视频课的学习流程交给 agent：转写、写笔记、存进飞书。",
    en: "Hands the work of studying long video courses to an agent: transcript, notes, filed in Feishu.",
    links: [{ label: "GitHub", href: "https://github.com/Userneima/fluentflow-local" }],
  },
  {
    slug: "glimmer",
    name: "Glimmer",
    zh: "我每天在用的日记应用，本地优先，可选云同步。",
    en: "The diary app I use every day. Local first, with optional sync.",
    links: [{ label: "GitHub", href: "https://github.com/Userneima/Glimmer" }],
  },
  {
    slug: "agent-workspace",
    name: "Agent workspace",
    zh: "每天同时用 Claude Code 和 Codex 推进多个项目，规则、skill 和自动检查放在一个仓库里，靠测来决定留下哪些。",
    en: "I run several projects a day across Claude Code and Codex. Rules, skills and checks live in one shared repo, and testing decides which rules stay.",
    links: [],
  },
];

export const contacts: { label: string; labelEn?: string; href: string }[] = [
  { label: "邮箱", labelEn: "Email", href: `mailto:${contactEmail}` },
  ...socialLinks.map((s) => ({
    label: s.label.zh,
    ...(s.label.en !== s.label.zh ? { labelEn: s.label.en } : {}),
    href: s.href,
  })),
];
