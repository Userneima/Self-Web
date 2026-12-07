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
    zh: "把自己当成一个系统来用 AI 优化：跨多台设备和多个 agent 共用记忆、分层规则、自动护栏与多模型分工，再靠真实长对话评测决定哪些规则留下。",
    en: "Treating my own workflow as a system optimized with AI: shared memory, layered rules, automatic hooks, and multi-model collaboration across machines and agents, with real long-context evals deciding what stays.",
    links: [
      { label: "规则评测指南", labelEn: "Rule Evals Guide", href: "https://github.com/Userneima/agent-rule-evals" },
      { label: "公开 Skills", labelEn: "Public Skills", href: "https://github.com/Userneima/agent-skills" },
      { label: "缓存倒计时工具", labelEn: "Cache Menubar", href: "https://github.com/Userneima/claude-cache-menubar" },
    ],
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
