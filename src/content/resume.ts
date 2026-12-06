// Resume content. Facts come from his one-page resume
// (~/00.长期任务/3.工作求职/5.工作经历/2.Skardi/7.简历素材/2026-11-13-一页简历/resume.html)
// and ~/Projects/my-ai-memory/USER-详细.md. Phone number and internal Skardi
// metrics are left out on purpose: this page is public.

export type Link = { label: string; href: string };

export type Entry = {
  slug: string; // detail page at /p/<slug>
  title: string;
  role: string;
  time: string;
  preview: string; // one or two sentences shown on hover
  tags: string[];
  links: Link[];
  detail: { heading: string; body: string[] }[];
};

export const info = [
  { label: "花名", value: "章鱼烧" },
  { label: "方向", value: "AI 产品经理" },
  { label: "所在", value: "杭州" },
  { label: "邮箱", value: "wyc1186164839@gmail.com", href: "mailto:wyc1186164839@gmail.com" },
];

export const experience: Entry[] = [
  {
    slug: "skardi",
    title: "Skardi",
    role: "产品实习生 · 开源和开发者增长",
    time: "2026.07 — 至今",
    preview: "给 AI Agent 提供一层受管控的数据入口。我负责开源版和开发者方向的产品，偏产品面的东西自己动手实现。",
    tags: ["AI Agent", "开源", "Rust CLI", "效果评估"],
    links: [{ label: "GitHub", href: "https://github.com/SkardiLabs" }],
    detail: [
      {
        heading: "这家公司在做什么",
        body: [
          "Skardi 给 AI Agent 提供一层受管控的数据入口，让它能查企业散在数据库和 Notion、GitHub、Slack 里的资料。开源版负责获客，托管版 Skardi Cloud 面向做 Agent 产品的团队。",
        ],
      },
      {
        heading: "我做了什么",
        body: [
          "每日简报：Cloud 每天替用户写工作摘要和待办，初版只会罗列查询。我查出问题出在取数，不在提示词，用对照实验定下改法，再建了一套标注场景的评测来验收。",
          "定位：整理竞品和参照样本，提出主打省上下文、防 Agent 改坏数据，成为团队对外表述的边界。",
          "分发与上手：把几个插件合成一个，在 Claude Code、Codex 等 Agent 上逐个装一遍验证；看新用户第一次上手的录屏，推动安装脚本顺带配好 skill 和 MCP。",
          "代码：在开源引擎、技能包、控制台等仓库合入了一批 PR，包括 Rust 写的 skardi doctor 命令。",
        ],
      },
    ],
  },
];

export const education = [
  {
    title: "浙江大学",
    role: "人工智能学院 · 工业设计工程 · 硕士",
    sub: "生成式智能设计与数字创意工程项目",
    time: "2025.09 — 2028.06",
  },
  {
    title: "浙江科技大学",
    role: "工业设计 · 本科",
    sub: "专业前 10%，基本一门课做出一个完整的产品项目",
    time: "2021.09 — 2025.06",
  },
];

export const projects: Entry[] = [
  {
    slug: "fluentflow",
    title: "FluentFlow",
    role: "独立开发 · 开源",
    time: "2026.03 — 至今",
    preview: "把看长视频课的学习流程交给 agent：剪掉空白、在本机转写纠错、写成笔记、存进飞书。",
    tags: ["Python", "FastAPI", "faster-whisper", "MCP"],
    links: [{ label: "GitHub", href: "https://github.com/Userneima/fluentflow" }],
    detail: [
      {
        heading: "它做什么",
        body: [
          "给一条视频链接或本机文件，它剪掉没人说话的空白，在本机转写并纠错，再写成笔记存进飞书。它给 agent 开放了整套工具，全程能在对话里完成。",
        ],
      },
      {
        heading: "为什么做",
        body: [
          "我看长视频课很多，转写、记笔记、归档每次都要重复做一遍，就干脆做成工具交给 agent。",
        ],
      },
      {
        heading: "按真实用户调方向",
        body: [
          "我自己主要让 agent 操作，朋友的反馈却几乎都落在界面上。于是重整了处理记录页：只看一次的短视频单独收起，AI 剪辑的存疑提醒可以一键全关，学完的课按课程文件夹归档。",
          "也修过表面正常、实际出错的问题：前端的默认参数覆盖了后端调好的模型设置，调参一直没生效；电脑睡眠让一段十几分钟的录音处理了一个多小时。",
        ],
      },
    ],
  },
  {
    slug: "glimmer",
    title: "Glimmer",
    role: "独立开发",
    time: "2026.01 — 至今",
    preview: "我每天在用的日记应用，本地优先，可选云同步。第一次用 agent 写出来的东西。",
    tags: ["React", "TypeScript", "Supabase", "桌面版"],
    links: [
      { label: "打开", href: "https://glimmer-diary.vercel.app/" },
      { label: "GitHub", href: "https://github.com/Userneima/Glimmer" },
    ],
    detail: [
      {
        heading: "它做什么",
        body: [
          "日记和个人知识管理应用，本地优先，可选云同步，有网页版和桌面版。我把它当成把个人生活和思考记录下来的一次实践，Apple Watch 全天录音也算它的一部分。",
        ],
      },
      {
        heading: "为什么做",
        body: [
          "2026 年寒假，我第一次用 agent 自己写了这个日记软件。那种很快就能看到结果的感觉让我欲罢不能，后来做的东西都是从这里开始的。",
        ],
      },
    ],
  },
  {
    slug: "verbalab",
    title: "VerbaLab",
    role: "独立开发",
    time: "2026.03",
    preview: "练英语表达：造句、AI 反馈、攒成自己的语料，再拿来复习。",
    tags: ["React", "TypeScript", "Supabase", "Azure Speech"],
    links: [
      { label: "打开", href: "https://verbalab-elis.vercel.app/" },
      { label: "GitHub", href: "https://github.com/Userneima/VerbaLab" },
    ],
    detail: [
      {
        heading: "它做什么",
        body: [
          "先自己造句，AI 给反馈，改好的句子攒成自己的语料，之后拿来复习。口语部分用 Azure Speech 做发音评测。",
        ],
      },
    ],
  },
  {
    slug: "procollector",
    title: "Procollector",
    role: "独立开发",
    time: "2026.03",
    preview: "Chrome 插件：截图采集设计素材，视觉模型认出内容，确认后存进飞书多维表。",
    tags: ["Chrome 扩展", "视觉模型", "飞书"],
    links: [{ label: "GitHub", href: "https://github.com/Userneima/Procollector" }],
    detail: [
      {
        heading: "它做什么",
        body: [
          "在任意网页上截一张图，视觉模型认出这是什么、该打什么标签，我确认一下，它就存进飞书多维表，攒成自己的素材库。",
        ],
      },
    ],
  },
  {
    slug: "agent-workspace",
    title: "个人 Agent 工作环境",
    role: "自己用 · 也在改",
    time: "2026.07 — 至今",
    preview: "每天同时用 Claude Code 和 Codex 推进多个项目。规则、skill 和自动检查放在一个仓库里，多台电脑、多个 agent 共用，靠测来决定哪些规则留下。",
    tags: ["Claude Code", "Codex", "评测", "多模型分工"],
    links: [],
    detail: [
      {
        heading: "它是什么",
        body: [
          "我每天同时用 Claude Code 和 Codex 推进好几个项目。agent 跨对话会丢上下文，长对话压缩后会丢结论，这和 Skardi 用户遇到的是同一类问题。我把规则、skill 和自动检查放在一个 git 仓库里，多台电脑、多个 agent 共用。",
        ],
      },
      {
        heading: "规则有没有用，靠测",
        body: [
          "我从自己的聊天记录里找出纠正 agent 的地方做错误分析，再把规则要防的事故还原成真实任务，让 agent 带着、不带着这条规则各跑几次，测出没用的就删掉。",
          "多模型分工也是按测出来的问题调的：Claude 做判断和验收，DeepSeek 执行，Codex 审查，Gemini 起稿。几个模型审同一段改动，找到的问题几乎不重叠，所以审查和执行用不同家的模型。",
        ],
      },
    ],
  },
];

export const skills = [
  "AI 效果评估：评测集、对照实验、坏例归因",
  "借 Claude Code、Codex 写代码交付：React + TypeScript、Python + FastAPI、Rust CLI",
  "SQL 查询",
  "开源协作：PR、issue、代码评审",
  "工业设计：草图、建模、作品集",
];

export const allEntries: Entry[] = [...experience, ...projects];
