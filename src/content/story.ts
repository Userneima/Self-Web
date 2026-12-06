// The "about me" story, one line per screen. Wording comes from the self-portrait
// draft in ~/Projects/my-ai-memory/memory/topics/自我认识-一页草稿.md (v6, 2026-12-05).
// Edit the text here; the page renders whatever is in this file.

export type Line = { zh: string; en: string };

export type Chapter = {
  id: string;
  label: string; // shown in the top bar
  labelEn: string;
  bg: string; // background colour while this chapter is on screen
  glow: string; // subtle radial atmosphere tint behind the grain
  lines: Line[];
};

export const chapters: Chapter[] = [
  {
    id: "hello",
    label: "你好",
    labelEn: "Hello",
    bg: "#121214",
    glow: "rgba(217, 163, 91, 0.08)",
    lines: [
      { zh: "你可以叫我王愉超，也可以叫我章鱼烧。", en: "You can call me Wang Yuchao, or Takoyaki." },
      { zh: "2003 年，我出生在浙江温州的农村。", en: "I was born in 2003, in a village in Wenzhou, Zhejiang." },
      { zh: "现在在浙大读工业设计硕士。", en: "Now I'm doing a master's in industrial design at Zhejiang University." },
    ],
  },
  {
    id: "childhood",
    label: "童年",
    labelEn: "Childhood",
    bg: "#261d14",
    glow: "rgba(235, 166, 86, 0.14)",
    lines: [
      { zh: "小时候父母在外打工。", en: "My parents worked away from home when I was little." },
      { zh: "我跟着爷爷奶奶、老师和邻居，辗转在不同的环境里长大。", en: "I grew up moving between grandparents, teachers and neighbours." },
      { zh: "但整体来说，我的童年是快乐的。", en: "Still, my childhood was a happy one." },
      { zh: "它像我人生的一个锚点。", en: "It works like an anchor in my life." },
      { zh: "不是说遇到痛苦，就想起童年，然后开心、坚持，", en: "Not something I recall to cheer myself up when things hurt," },
      { zh: "而是它作为性格底色，成为了我的一部分。", en: "but the base colour of who I am." },
      { zh: "因为换过很多环境，我适应新环境很快，也很早就习惯了自己解决问题。", en: "Moving around taught me to settle in fast, and to solve problems on my own." },
      { zh: "我对别人的想法和情绪也比较敏感，可能也是这些经历带来的。", en: "It probably also made me sensitive to what other people think and feel." },
    ],
  },
  {
    id: "middle-school",
    label: "初中",
    labelEn: "Middle school",
    bg: "#111317",
    glow: "rgba(130, 146, 178, 0.08)",
    lines: [
      { zh: "初中那几年，家里和学校两头都很难。", en: "In middle school, things were hard at home and at school." },
      { zh: "那是我最痛苦的一段时间。", en: "It was the most painful stretch of my life." },
      { zh: "我不否认那些痛苦，它们也是组成我现在的一部分。", en: "I don't deny that pain. It is part of who I am now." },
      { zh: "但我已经从里面走出来了。", en: "But I have walked out of it." },
    ],
  },
  {
    id: "high-school",
    label: "高中",
    labelEn: "High school",
    bg: "#151e29",
    glow: "rgba(116, 162, 214, 0.11)",
    lines: [
      { zh: "上高中以后，我意识到一定要好好读书，改变自己的命运。", en: "In high school I realised studying was how I'd change my life." },
      { zh: "没人教我怎么学，我就自己试了很多学习方法，用实践去检验。", en: "Nobody taught me how to study, so I tried method after method and tested them." },
      { zh: "后来发现熬夜根本不科学，睡眠和运动对大脑更重要。", en: "Staying up late turned out to be useless. Sleep and exercise mattered more." },
      { zh: "说实话，我高三才开悟，有点晚。", en: "Honestly, it only clicked in my final year. A bit late." },
      { zh: "但英语从初中很差，变成了我的强项。", en: "But English went from my worst subject to my strongest." },
    ],
  },
  {
    id: "university",
    label: "大学",
    labelEn: "University",
    bg: "#19221b",
    glow: "rgba(124, 186, 138, 0.11)",
    lines: [
      { zh: "我不喜欢背诵，更喜欢用逻辑分析去处理事情。", en: "I don't like memorising. I'd rather reason things through." },
      { zh: "工业设计是我自己选的，我喜欢画画，也喜欢做设计和逻辑分析。", en: "I chose industrial design myself: I like drawing, designing and working things out." },
      { zh: "考研没人帮我规划，我就自己去查每所学校考什么。", en: "No one planned grad school for me, so I looked up what every school tested." },
      { zh: "浙大考 Arduino、设计方法和设计理论，注重逻辑，我很喜欢。", en: "Zhejiang tested Arduino, design methods and theory. Logic, not memory. I liked that." },
      { zh: "一份课程作业，既当毕设，又当复试作品，还能拿去求职。一鱼多吃。", en: "One course project served as my thesis, my interview portfolio and my job portfolio." },
      { zh: "最后我以总成绩第二考进了浙大。", en: "I got in, ranked second overall." },
    ],
  },
  {
    id: "ai",
    label: "现在",
    labelEn: "Now",
    bg: "#0e1c22",
    glow: "rgba(96, 188, 206, 0.12)",
    lines: [
      { zh: "以前我想法很多，执行一直跟不上。", en: "I always had more ideas than I could build." },
      { zh: "2026 年寒假，我第一次用 agent 自己写了一个日记软件。", en: "In the winter break of 2026, I built my own diary app with an AI agent." },
      { zh: "那种快速的正反馈，让我欲罢不能。", en: "The fast feedback loop hooked me." },
      { zh: "现在每天重复的事，能交给 agent 的就交。", en: "Now anything I repeat every day goes to an agent if it can." },
      { zh: "找不到合适的工具，就自己做，改到自己愿意天天用为止。", en: "If the right tool doesn't exist, I make it, and keep fixing it until I want to use it daily." },
    ],
  },
  {
    id: "end",
    label: "",
    labelEn: "",
    bg: "#0c0c0d",
    glow: "rgba(217, 163, 91, 0.08)",
    lines: [
      { zh: "你生活的每一个阶段，都需要一个不同的你。", en: "Every stage of your life needs a different you." },
    ],
  },
];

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
  { label: "邮箱", labelEn: "Email", href: "mailto:wyc1186164839@gmail.com" },
  { label: "GitHub", href: "https://github.com/Userneima" },
  { label: "小红书", labelEn: "Xiaohongshu", href: "https://www.xiaohongshu.com/user/profile/611a5a3f0000000001003361" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/%E6%84%89%E8%B6%85-%E7%8E%8B-0041073a2/" },
];
