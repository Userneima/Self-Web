// Resume content, in Chinese and English. Facts come from his one-page resume
// (~/00.长期任务/3.工作求职/5.工作经历/2.Skardi/7.简历素材/2026-11-13-一页简历/resume.html)
// and ~/Projects/my-ai-memory/USER-详细.md. Phone number and internal Skardi
// metrics are left out on purpose: this page is public.

import type { T } from "@/lib/lang";

export type Link = { label: T; href: string };

export type Screenshot = { src: string; caption: T };

export type EntryKind = "solo" | "internship";

export const entryKindLabel: Record<EntryKind, T> = {
  solo: { zh: "独立项目", en: "Solo project" },
  internship: { zh: "实习项目", en: "Internship" },
};

export type DetailSection = {
  heading: T;
  body: T[];
  image?: Screenshot;
  diagram?: "note-generation" | "task-carryover" | "daily-brief";
};

export type Entry = {
  slug: string; // detail page at /p/<slug>
  kind: EntryKind;
  title: string;
  role: T;
  time: T;
  preview: T; // one or two sentences shown on hover
  tags: string[];
  links: Link[];
  detail: DetailSection[];
  timeline?: { heading: T; stages: DetailSection[] };
  // Screenshot shown in the resume preview card and on the detail page.
  image?: Screenshot;
};

const GITHUB: T = { zh: "GitHub", en: "GitHub" };
const NOW = (start: string): T => ({ zh: `${start} — 至今`, en: `${start} — now` });
const same = (s: string): T => ({ zh: s, en: s });
const img = (file: string) => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images/${file}`;

export const info: { label: T; value: T; href?: string; copyable?: boolean }[] = [
  { label: { zh: "方向", en: "Focus" }, value: { zh: "AI 产品经理", en: "AI product manager" } },
  { label: { zh: "所在", en: "Based in" }, value: { zh: "杭州", en: "Hangzhou, China" } },
  {
    label: { zh: "邮箱", en: "Email" },
    value: same("wyc1186164839@gmail.com"),
    copyable: true,
  },
];

export const experience: Entry[] = [
  {
    slug: "skardi",
    kind: "internship",
    image: { src: img("skardi.png"), caption: { zh: "Skardi 官网首页", en: "Skardi's homepage" } },
    title: "Skardi",
    role: { zh: "产品实习生 · 开源和开发者增长", en: "Product intern · open source and developer growth" },
    time: NOW("2026.07"),
    preview: {
      zh: "给 AI Agent 提供一层受管控的数据入口。我负责开源版与开发者增长，也深入做过 Cloud 每日简报质量归因和新方向交互样机。",
      en: "A governed data layer for AI agents. I worked on open-source onboarding and developer growth, Cloud daily brief evaluation, and interactive prototypes for a new direction.",
    },
    tags: ["AI Agent", "Open source", "Evals", "Rust CLI"],
    links: [{ label: GITHUB, href: "https://github.com/SkardiLabs" }],
    detail: [
      {
        heading: { zh: "这家公司在做什么", en: "What the company does" },
        body: [
          {
            zh: "Skardi 给 AI Agent 提供一层受管控的数据入口，让它安全查询企业散落在数据库、Notion、GitHub 和 Slack 里的资料。开源版负责让开发者上手，托管版 Skardi Cloud 面向做 Agent 产品的团队。",
            en: "Skardi gives AI agents a governed way into company data spread across databases, Notion, GitHub and Slack. The open-source release brings developers in, while hosted Skardi Cloud serves teams building agent products.",
          },
        ],
      },
    ],
    timeline: {
      heading: { zh: "我在 Skardi 做的三段事", en: "Three threads of work at Skardi" },
      stages: [
        {
          heading: { zh: "先把上手路径和对外定位收窄", en: "Narrowing onboarding and product positioning" },
          body: [
            {
              zh: "入职先把自己当新手按文档从头装一遍，又录制了一段真实新用户首次上手的全程并逐帧复盘。这才发现新用户根本不按文档一步步敲命令，而是**把仓库链接直接丢给 agent**，结果被甩到多条安装路径里无从选择。",
              en: "Early on I installed the tool from scratch like a newcomer, then recorded a first-time user's unscripted setup and reviewed it frame by frame. New users didn't follow the docs step by step—they **dropped the repo link straight into an agent**, which pushed them into choosing between install paths with no context.",
            },
            {
              zh: "据此推动安装脚本一步配齐 CLI、skill 和 MCP，把几个分散的插件合成一个跨宿主插件，并逐个在 Claude Code、Codex 等 agent 上实装验证。对外定位也对照同类开源产品和社区讨论收窄：不硬拼跨源联邦，主打省上下文和防 agent 改坏数据。",
              en: "That led me to merge separate plugins into one cross-host pack, verify installation across Claude Code, Codex and other agents, and push the installer to wire up the CLI, skills and MCP in one pass. Using competitor and community evidence, I also narrowed positioning away from generic cross-source federation toward saving context and preventing agents from breaking data.",
            },
            {
              zh: "中间自己还用 Rust 写过一条 skardi doctor 自检命令，后来引擎移出命令行，又拿不出用户真的需要它的证据，我就自己把改动关了。",
              en: "Along the way I also wrote a skardi doctor command in Rust, then closed my own PR once the query engine moved out of the CLI and there was no user evidence justifying the extra maintenance.",
            },
          ],
        },
        {
          heading: { zh: "把每日简报的问题从改提示词拉回查数据", en: "Tracing Daily Brief quality from prompts back to data" },
          body: [
            {
              zh: "Skardi Cloud 每天替用户生成工作摘要和待办，初版只会罗列流水账一样的查询。第一反应很容易是反复改提示词，但我先拆了送进模型的输入，查出根因在取数层：**零散查询没有附带任务上下文**，模型根本看不出这一串查询是为了完成什么工作。",
              en: "Skardi Cloud writes each user a daily work summary and to-do list, but the early version only listed raw queries. Instead of tuning prompt wording right away, I inspected what actually reached the model and found the root cause upstream: **isolated queries carried no task context**, so the model couldn't tell what work they belonged to.",
            },
            {
              zh: "用同款模型跑了带与不带任务目标的对照实验，把原本准备「新建一张表」的重方案收窄成在现有链路补一个任务字段、按任务归类。为了打通采集，我自己改了开源 Rust 命令行（由 code owner 评审合入）和控制台，再建了一套覆盖中英文的场景评测集，专门拦住中文输出容易凑待办、把未完成写成已完成的问题。",
              en: "A controlled comparison with and without task intent narrowed a heavy new-table proposal down to adding one task field and grouping queries by task. To wire up collection end to end, I shipped the Rust CLI flag (reviewed and merged by the code owner) alongside console changes, then built a bilingual scenario evaluation set to catch Chinese outputs padding tasks or marking unfinished work as done.",
            },
          ],
          diagram: "daily-brief",
        },
        {
          heading: { zh: "用可交互样机去推演还在探索的新方向", en: "Prototyping an exploratory direction before engineering" },
          body: [
            {
              zh: "团队后来开始探索一个新的方向：项目里的目标和决定散落在会议记录、文档和看板里，过几周就没人记得当初为什么这么定、是谁拍的板。正式工程还没定型前，我先做了一版可交互的探索样机，用来和团队对齐画法与信息结构。",
              en: "Later the team began exploring a new problem: goals and decisions scatter across meeting notes, docs and issue boards, so weeks later no one remembers why a call was made or who approved it. Before engineering locked down the design, I built an interactive exploratory prototype to test the layout and information model with the team.",
            },
            {
              zh: "样机把项目、目标和向下延展的决策时间线串成一棵树，每条连线都标明是**原文读到、模型推断还是人工确认**，找不到拍板人或来源的直接标成缺口。它只用于内部评审和推演，不算已上线功能，但帮我们把抽象的产品设想变成了可以当场点开讨论的东西。",
              en: "The prototype connects projects, goals and decision timelines into a tree where every link states whether it was **read from the source, inferred by a model, or confirmed by a person**, flagging missing owners or sources directly as gaps. It stayed an internal exploration rather than a shipped feature, turning an abstract idea into something concrete to critique.",
            },
          ],
        },
      ],
    },
  },
];

export const education: { title: T; role: T; sub: T; time: T }[] = [
  {
    title: { zh: "浙江大学", en: "Zhejiang University" },
    role: {
      zh: "人工智能学院 · 工业设计工程 · 硕士",
      en: "College of AI · Industrial Design Engineering · Master's",
    },
    sub: {
      zh: "生成式智能设计与数字创意工程项目",
      en: "Generative Intelligent Design and Digital Creative Engineering programme",
    },
    time: same("2025.09 — 2028.06"),
  },
  {
    title: { zh: "浙江科技大学", en: "Zhejiang University of Science and Technology" },
    role: { zh: "工业设计 · 本科", en: "Industrial Design · Bachelor's" },
    sub: {
      zh: "专业前 10%，基本一门课做出一个完整的产品项目",
      en: "Top 10% of the major. Nearly every course ended in a complete product project.",
    },
    time: same("2021.09 — 2025.06"),
  },
];

export const projects: Entry[] = [
  {
    slug: "fluentflow",
    kind: "solo",
    image: {
      src: img("fluentflow-editor.webp"),
      caption: {
        zh: "左边是带时间戳的转写，右边是带课件截图的学习笔记。",
        en: "Timestamped transcript on the left, study notes with a slide on the right.",
      },
    },
    title: "FluentFlow",
    role: { zh: "独立开发 · 开源", en: "Solo build · open source" },
    time: NOW("2026.03"),
    preview: {
      zh: "把看长视频课的学习流程交给 agent：剪掉空白、在本机转写纠错、写成笔记、存进飞书。",
      en: "Hands the work of studying long video courses to an agent: cut the silences, transcribe and correct locally, write notes, file them in Feishu.",
    },
    tags: ["Python", "FastAPI", "faster-whisper", "MCP"],
    links: [{ label: GITHUB, href: "https://github.com/Userneima/fluentflow-local" }],
    detail: [
      {
        heading: { zh: "它做什么", en: "What it does" },
        body: [
          {
            zh: "给一条视频链接或本机文件，它剪掉没人说话的空白，在本机转写并纠错，再写成笔记存进飞书。它给 agent 开放了整套工具，全程能在对话里完成。",
            en: "Give it a video link or a local file. It cuts the silent parts, transcribes and corrects on your own machine, then writes notes into Feishu. Every step is exposed as a tool, so an agent can run the whole thing from a chat.",
          },
        ],
      },
    ],
    timeline: {
      heading: { zh: "FluentFlow 是怎么做出来的", en: "How FluentFlow took shape" },
      stages: [
        {
          heading: { zh: "从考研刷长视频说起", en: "Starting from long exam-prep lectures" },
          body: [
            {
              zh: "考研时经常要啃几个小时的长视频课。一开始我边看边写，**反复暂停、手打笔记**，几小时的课拖好几天才能看完；往往笔记终于记好了，前面讲的什么也忘得差不多了，非常低效。",
              en: "While preparing for graduate entrance exams, I constantly had multi-hour lecture videos to get through. At first I took notes while watching, **pausing over and over to type everything out**—a few hours of video stretched across days, and by the time the notes were finished, I had already forgotten the beginning.",
            },
            {
              zh: "后来试着用 AI 写笔记：先把视频导进剪映转录提取字幕，再把字幕发给 AI 整理。可剪映走的是云端转录，大视频光上传就很慢，只为了这一个功能开会员也不值当。搜了一圈替代工具，看到的又大多在做**视频摘要**，会漏掉很多案例和知识点，满足不了深入学习的需求，而且同样得传上云端转录，于是干脆自己搓了一个。",
              en: "Later I tried an AI workflow: send the video to CapCut (Jianying) to extract captions, then feed the transcript to an AI. Because CapCut transcribes in the cloud, uploading large recordings crawled, and paying for a membership just for that wasn't worth it. Existing note tools I found mostly produced **broad summaries** that dropped examples and key details—too shallow for deep study, and still cloud-only—so I built my own.",
            },
          ],
        },
        {
          heading: { zh: "从线上版改到本地版", en: "Moving from the cloud to local processing" },
          body: [
            {
              zh: "最早我想做成线上版，试了一圈才发现，主要成本在**转录和视频存储**。ElevenLabs、阿里云这些转录服务都要付费，录屏越长，转录成本越高。我手上的素材又有很多是本机存的大录屏，放到线上处理，还得先把文件传到服务器，光存这些长视频就要占不少空间。",
              en: "I originally planned to run it in the cloud. In testing, the main costs turned out to be **transcription and video storage**. Services such as ElevenLabs and Alibaba Cloud charged for transcription, and longer recordings cost more. Much of my material was already on my computer as large screen recordings. To process them in the cloud, I'd have to upload those files and pay for the space they took up on a server.",
            },
            {
              zh: "算下来，写笔记反倒没那么贵。我就把转录和视频处理搬回本机，长录屏可以留在原来的地方，也省下了按时长付的转录费。",
              en: "Writing the notes turned out to be the cheaper part. I moved transcription and video processing onto my computer, where the recordings could stay where they were and I could avoid paying for transcription by the minute.",
            },
          ],
        },
        {
          heading: { zh: "整稿直写会漏，改成分段写", en: "Writing in sections to catch what gets missed" },
          body: [
            {
              zh: "一开始，我把整份转录稿直接丢给 agent 写笔记。稿子一长，它就容易顾不过来，写出的笔记会漏掉课程里讲过的知识点。",
              en: "At first, I handed the entire transcript to an agent and asked it to write notes. With long transcripts, it would lose track of parts of the lesson and leave points out.",
            },
            {
              zh: "后来我先从转录稿里提取知识点，列成一份大纲，再把字幕分段交给 agent，逐段写笔记。把各段合成一份完整笔记后，再**拿最初的大纲逐项对照**，检查有没有漏掉的内容。",
              en: "I started by extracting the points covered in the transcript into an outline. Then I split the captions into sections and had the agent write notes for each one. After combining them into a single set of notes, I **checked it against the original outline** to see what was missing.",
            },
          ],
          diagram: "note-generation",
        },
        {
          heading: { zh: "边用边改，补上复习功能", en: "Adding study features through daily use" },
          image: {
            src: img("fluentflow-cut-review.webp"),
            caption: {
              zh: "在处理记录里展开剪辑报告，试听存疑片段，再决定要不要保留。",
              en: "Open the cut report from the history, listen to a flagged clip, and decide whether to keep it.",
            },
          },
          body: [
            {
              zh: "自己用久了，我也陆续补了些功能。看回放时，**笔记会跟着视频进度往下滚**。笔记里拿不准的地方，可以在手机上逐条核对。整理好的笔记可以一键导入飞书。",
              en: "As I kept using it, I added features for the things I did most often. **The notes scroll along with playback.** I can review flagged passages in the notes on my phone and send the finished notes to Feishu in one click.",
            },
            {
              zh: "我自己主要让 agent 操作，朋友的反馈却几乎都落在界面上。于是重整了处理记录页：只看一次的短视频单独收起，AI 剪辑的存疑提醒可以一键全关，学完的课按课程文件夹归档。",
              en: "I mostly drive it through an agent, but nearly all my friends' feedback was about the interface. So I reworked the history page: one-off short videos fold away, the AI edit's warnings can be dismissed in one click, and finished courses file into folders.",
            },
            {
              zh: "也修过表面正常、实际出错的问题：前端的默认参数覆盖了后端调好的模型设置，调参一直没生效；电脑睡眠让一段十几分钟的录音处理了一个多小时。",
              en: "I also fixed bugs that looked fine on the surface: front-end defaults were overriding the tuned model settings, so tuning never took effect; and a sleeping laptop turned a fifteen-minute recording into an hour of processing.",
            },
          ],
        },
      ],
    },
  },
  {
    slug: "glimmer",
    kind: "solo",
    image: {
      src: img("glimmer-diary.webp"),
      caption: { zh: "日记上方是长期在做的事，正文里是今天的记录和待办。图中为示例内容。", en: "Long-term projects sit above the diary. The entry holds the day's writing and checklist. Sample content shown." },
    },
    title: "Glimmer",
    role: { zh: "独立开发", en: "Solo build" },
    time: NOW("2026.01"),
    preview: {
      zh: "我每天在用的日记应用，本地优先，可选云同步。第一次用 agent 写出来的东西。",
      en: "The diary app I use every day. Local first, with optional sync. The first thing I ever built with an agent.",
    },
    tags: ["React", "TypeScript", "Supabase", "Desktop"],
    links: [
      { label: GITHUB, href: "https://github.com/Userneima/Glimmer" },
    ],
    detail: [
      {
        heading: { zh: "它做什么", en: "What it does" },
        body: [
          {
            zh: "日记和个人知识管理应用，本地优先，可选云同步，有网页版和桌面版。我把它当成把个人生活和思考记录下来的一次实践，Apple Watch 全天录音也算它的一部分。",
            en: "A diary and personal knowledge app, local first with optional sync, on the web and desktop. For me it's an experiment in recording my life and thinking; all-day Apple Watch recording is part of it too.",
          },
        ],
      },
    ],
    timeline: {
      heading: { zh: "Glimmer 是怎么长成现在这样的", en: "How Glimmer took shape" },
      stages: [
        {
          heading: { zh: "第一次用 Agent 做了个日记软件", en: "Building my first diary app with an agent" },
          body: [
            {
              zh: "2026 年寒假，我第一次用 agent 自己写了这个日记软件。**快速的正反馈**让我欲罢不能，同时这也是后续一切的起点。",
              en: "During the 2026 winter break, I built this diary app myself with an agent for the first time. **Seeing progress so quickly** hooked me, and this was the starting point for everything I built afterward.",
            },
          ],
        },
        {
          heading: { zh: "把待办放回日记正文", en: "Moving the checklist into the diary" },
          body: [
            {
              zh: "早期做过独立的任务面板，日常用得更顺手的是直接在日记正文里勾选。后来我把面板去掉。打开最新的日记时，Glimmer 会问要不要**把以前没做完的事项挪到今天**。确认后，做完的部分留在原来的日记里，没做完的进这篇的「今日计划」。挪错了也可以撤销。",
              en: "I built a separate task panel early on. In daily use, checking things off inside the diary felt easier, so I removed the panel. When I open the latest entry, Glimmer offers to **carry unfinished items forward**. Once I confirm, completed work stays in the original entry and the rest moves into this entry's plan. I can undo the move.",
            },
          ],
          diagram: "task-carryover",
          image: {
            src: img("glimmer-carryover.webp"),
            caption: { zh: "在示例日记里，昨天未完成的「给河边路线补两张照片」已经挪入今日计划，可以撤销。", en: "In this sample entry, yesterday's unfinished photo task has moved into today's plan and can be undone." },
          },
        },
        {
          heading: { zh: "每篇日记都能看见长期任务的下一步", en: "Seeing what comes next for longer projects" },
          body: [
            {
              zh: "每天的日记只写今天要做的事。持续几周、几个月的事，我放在一篇「长期任务」里。Glimmer 把**每件事的下一步**显示在日记上方，写今天的计划时就能顺手看一眼。",
              en: "The daily entry holds what I plan to do today. I keep work that takes weeks or months in a separate document. Glimmer shows **the next step for each project** above the entry, where I can glance at it while planning the day.",
            },
          ],
        },
      ],
    },
  },
  {
    slug: "agent-workspace",
    kind: "solo",
    title: "Agent workspace",
    role: { zh: "个人 Agent 工作环境 · 自己用 · 也在改", en: "My own agent setup · in daily use · still changing" },
    time: NOW("2026.07"),
    preview: {
      zh: "每天同时用 Claude Code 和 Codex 推进多个项目。规则、skill 和自动检查放在一个仓库里，多台电脑、多个 agent 共用，靠测来决定哪些规则留下。",
      en: "I run several projects a day across Claude Code and Codex. Rules, skills and automatic checks live in one repo shared by every machine and agent, and testing decides which rules stay.",
    },
    tags: ["Claude Code", "Codex", "Evals", "Multi-model"],
    links: [],
    detail: [
      {
        heading: { zh: "它是什么", en: "What it is" },
        body: [
          {
            zh: "我每天同时用 Claude Code 和 Codex 推进好几个项目。agent 跨对话会丢上下文，长对话压缩后会丢结论，这和 Skardi 用户遇到的是同一类问题。我把规则、skill 和自动检查放在一个 git 仓库里，多台电脑、多个 agent 共用。",
            en: "I push several projects forward each day with Claude Code and Codex. Agents lose context between chats and drop conclusions when long chats get compressed, the same kind of problem Skardi's users have. I keep rules, skills and automatic checks in one git repo shared across machines and agents.",
          },
        ],
      },
      {
        heading: { zh: "规则有没有用，靠测", en: "Rules earn their place by testing" },
        body: [
          {
            zh: "我从自己的聊天记录里找出纠正 agent 的地方做错误分析，再把规则要防的事故还原成真实任务，让 agent 带着、不带着这条规则各跑几次，测出没用的就删掉。",
            en: "I mine my own chat history for the moments I corrected an agent and analyse the errors. Then I rebuild the incident a rule is meant to prevent as a real task, run the agent several times with and without the rule, and delete rules that make no difference.",
          },
          {
            zh: "多模型分工也是按测出来的问题调的：Claude 做判断和验收，DeepSeek 执行，Codex 审查，Gemini 起稿。几个模型审同一段改动，找到的问题几乎不重叠，所以审查和执行用不同家的模型。",
            en: "The split between models came from testing too: Claude judges and accepts work, DeepSeek executes, Codex reviews, Gemini drafts. When several models reviewed the same change, the problems they found barely overlapped, so review and execution use models from different vendors.",
          },
        ],
      },
    ],
  },
];

export const skills: T[] = [
  { zh: "AI 效果评估：评测集、对照实验、坏例归因", en: "AI evaluation: eval sets, controlled comparisons, failure analysis" },
  {
    zh: "借 Claude Code、Codex 写代码交付：React + TypeScript、Python + FastAPI、Rust CLI",
    en: "Shipping code with Claude Code and Codex: React + TypeScript, Python + FastAPI, Rust CLI",
  },
  { zh: "SQL 查询", en: "SQL" },
  { zh: "开源协作：PR、issue、代码评审", en: "Open-source collaboration: PRs, issues, code review" },
  { zh: "工业设计：草图、建模、作品集", en: "Industrial design: sketching, modelling, portfolio" },
];

export const allEntries: Entry[] = [...experience, ...projects];
