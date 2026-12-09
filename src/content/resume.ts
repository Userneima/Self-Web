// Resume content, in Chinese and English. Facts come from his one-page resume and
// his private profile. Phone number, internal Skardi metrics and unreleased Skardi
// work are left out on purpose: this page is public.

import { assetPath } from "@/lib/asset";
import type { T } from "@/lib/lang";
import { contactEmail } from "./contact";

export type Link = { label: T; href: string };

export type Screenshot = { src: string; caption: T };

export type DetailSection = {
  heading: T;
  // When `lead` is set, the page shows the lead and the diagram,
  // and folds `body` into a collapsed "full story" block.
  lead?: T;
  body: T[];
  image?: Screenshot;
  diagram?: "note-generation" | "glimmer-system" | "daily-brief" | "agent-system" | "onboarding";
};

export type Entry = {
  slug: string; // detail page at /p/<slug>
  title: string;
  role: T;
  time: T;
  preview: T;
  links: Link[];
  detail: DetailSection[];
  timeline?: { heading: T; stages: DetailSection[] };
  // Screenshot shown on the detail page.
  image?: Screenshot;
};

const GITHUB: T = { zh: "GitHub", en: "GitHub" };
const NOW = (start: string): T => ({ zh: `${start} — 至今`, en: `${start} — now` });
const same = (s: string): T => ({ zh: s, en: s });
const img = (file: string) => assetPath(`/images/${file}`);

export const info: { label: T; value: T; href?: string; copyable?: boolean }[] = [
  { label: { zh: "花名", en: "Nickname" }, value: { zh: "章鱼烧", en: "Takoyaki" } },
  { label: { zh: "方向", en: "Focus" }, value: { zh: "AI 产品经理", en: "AI product manager" } },
  { label: { zh: "所在", en: "Based in" }, value: { zh: "杭州", en: "Hangzhou, China" } },
  { label: { zh: "MBTI", en: "MBTI" }, value: same("INTP/INTJ") },
  {
    label: { zh: "邮箱", en: "Email" },
    value: same(contactEmail),
    copyable: true,
  },
];

export const experience: Entry[] = [
  {
    slug: "skardi",
    image: { src: img("skardi.png"), caption: { zh: "Skardi 官网首页", en: "Skardi's homepage" } },
    title: "Skardi",
    role: { zh: "产品实习生 · 开源和开发者增长", en: "Product intern · open source and developer growth" },
    time: NOW("2026.07"),
    preview: {
      zh: "Claude Code 这类写代码的 agent 不知道你的需求、讨论和数据，每次都得你复制粘贴。Skardi 让它自己去查，只读、留记录，不会改坏数据。",
      en: "Coding agents like Claude Code don't know your requirements, discussions or data, so you keep pasting them in. Skardi lets the agent look things up itself: read-only, logged, and unable to break your data.",
    },
    links: [{ label: GITHUB, href: "https://github.com/SkardiLabs" }],
    detail: [],
    timeline: {
      heading: { zh: "我在 Skardi 查出来的事", en: "What I found at Skardi" },
      stages: [
        {
          heading: { zh: "新用户不是人，是 agent", en: "The new user isn't a person, it's an agent" },
          lead: {
            zh: "大家以为新用户会照着文档敲命令，其实他们直接把仓库链接丢给 agent 去装。",
            en: "We assumed newcomers would follow the docs. They actually hand the repo link to an agent and let it install.",
          },
          diagram: "onboarding",
          body: [
            {
              zh: "刚入职时，我先把自己当纯新手，照着文档从头装了一遍，然后又录下一位真实新用户第一次安装的完整过程，一帧一帧回看。结果挺意外的，他根本没按文档一步步敲命令，而是**直接把仓库链接丢给自己的 agent**，让 agent 去装。",
              en: "When I joined, I installed Skardi from scratch like a newcomer, then recorded a real new user's first install and went through it frame by frame. It surprised me: he didn't follow the docs at all. He **dropped the repo link straight into his agent** and let it do the install.",
            },
            {
              zh: "顺着这个画面往下看，问题就清楚了。当时文档里同时摆着好几条安装路径：命令行工具、skill（写给 agent 看的操作说明）、MCP（让 agent 调用外部工具的接口），还有几个分开的插件。别说刚接触的开发者，agent 读完也不知道该走哪条。我当时就想，既然真正在装软件的是 agent，安装就得按它的习惯来改。",
              en: "From there the problem was obvious. The docs offered several install paths at once: the CLI, skills (instructions written for agents), MCP (the interface agents use to call outside tools) and a few separate plugins. A newcomer couldn't tell which to take, and neither could the agent. Since the agent was the one doing the install, I figured the install had to be redesigned around it.",
            },
            {
              zh: "后来我推动安装脚本一步配齐命令行工具、skill 和 MCP，把几个插件合成一个通用插件，并在 Claude Code、Codex 等 agent 上逐个实装验证。我又对照同类开源产品和社区讨论，把对外定位收窄：不硬拼跨数据库的复杂联合查询，直接讲最实际的两个好处，帮 agent 省上下文，防止它把数据改坏。",
              en: "I pushed for an installer that sets up the CLI, skills and MCP in one pass, merged the plugins into one that works across hosts, and verified the install on Claude Code, Codex and other agents. Comparing similar open-source products and community threads, I also narrowed the positioning: instead of competing on complex cross-database queries, lead with the two practical wins, saving the agent's context and keeping it from breaking data.",
            },
          ],
        },
        {
          heading: { zh: "模型不笨，是看不到", en: "The model wasn't dumb, it couldn't see" },
          lead: {
            zh: "大家以为简报像流水账是提示词没写好，其实是送进模型的数据缺了任务目标。",
            en: "Everyone blamed the prompt for a brief that read like a log. The data going in simply had no task goal attached.",
          },
          diagram: "daily-brief",
          body: [
            {
              zh: "Skardi Cloud 有个每日简报，每天替用户整理一份工作摘要和待办，但初版写出来就像一天的查询流水账。大家的第一反应都是去调提示词。我没急着改，先把真正送进模型的输入拆开看，这才发现根因在取数：记下来的零散查询**根本没带上「这是为了完成哪件事」**，模型拿到的是一堆孤立动作，自然看不出它们在服务同一个任务。",
              en: "Skardi Cloud writes each user a daily summary and to-do list, but the first version read like a log of the day's queries. The instinct was to tweak the prompt. I first took apart what actually reached the model and found the cause upstream: the recorded queries **carried nothing about what they were for**, so the model saw isolated actions and couldn't tell they served one task.",
            },
            {
              zh: "为了验证，我用同一个模型做了两组对照，一组带任务目标，一组不带，对比下来很清楚，模型缺的不是推理能力，是任务上下文。拿着这个结果，我把原本准备「新建一张表」的重方案收窄成在现有链路里补一个任务字段、按任务归类。",
              en: "To check, I ran the same model with and without the task goal. The comparison made it clear the model lacked context, not reasoning. With that result, I narrowed a plan to build a new table down to adding one task field to the existing pipeline and grouping queries by task.",
            },
            {
              zh: "为了把任务信息从源头采上来，我自己改了开源的 Rust 命令行（由代码负责人评审合入）和控制台。另外建了一套中英文场景评测集，专门拦住中文输出里常见的两个问题：为了显得勤快硬凑待办，以及把做到一半的事写成已经做完。",
              en: "To capture the task at the source, I changed the open-source Rust CLI (reviewed and merged by the code owner) and the console myself. I also built a bilingual scenario eval set aimed at two problems common in Chinese output: padding the to-do list, and reporting half-done work as finished.",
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
      zh: "处理交给 agent，学习留在界面上：在对话里给它一条视频链接或本机文件，它剪掉空白、在本机转写纠错、写成笔记存进飞书；看回放时，笔记跟着视频进度滚动。",
      en: "The agent does the processing, the interface is for studying: give it a video link or local file in chat and it trims silence, transcribes and corrects locally, writes notes and saves them to Feishu. During playback, the notes scroll along with the video.",
    },
    links: [{ label: GITHUB, href: "https://github.com/Userneima/fluentflow-local" }],
    detail: [],
    timeline: {
      heading: { zh: "做 FluentFlow 时发现的事", en: "What I found building FluentFlow" },
      stages: [
        {
          heading: { zh: "视频摘要不是笔记", en: "A video summary isn't a set of notes" },
          lead: {
            zh: "本来以为拿 AI 总结视频就够了，其实摘要会漏掉案例和知识点，没法拿来学。",
            en: "I thought an AI summary of the video would do. Summaries drop the examples and details, so you can't study from them.",
          },
          body: [
            {
              zh: "考研那会儿经常要啃几个小时的长视频课，最开始我都是边看边记，讲快了就暂停，手动把重点敲下来。结果几小时的课硬生生拖了好几天才看完，等笔记终于整理好，前面讲的内容也忘得差不多了。",
              en: "Preparing for grad school exams, I kept working through lectures that ran for hours. At first I took notes as I watched, pausing whenever it went too fast and typing out the key points. A few hours of video dragged on for days, and by the time the notes were done I had mostly forgotten the beginning.",
            },
            {
              zh: "后来我试着用 AI 帮忙，先把视频导进剪映提取字幕，再把字幕发给 AI 整理。但剪映走的是云端转录，大视频光上传就要等很久，单独为这个功能开会员也挺不值当的。我又搜了一圈替代工具，发现大多在做**视频摘要**，几句话概括完事，课里的具体案例和知识点全漏掉了，根本没法用来学习，而且同样要把视频传上云端。想来想去，干脆自己做一个。",
              en: "Then I tried AI: import the video into CapCut to pull captions, then hand the captions to an AI to tidy up. CapCut transcribes in the cloud, so big videos took forever just to upload, and paying for a membership for that one feature wasn't worth it. The alternatives I found were mostly doing **video summaries**, a few lines that skip the concrete examples and points you need to study, and they also needed the video in the cloud. So I built my own.",
            },
          ],
        },
        {
          heading: { zh: "写笔记不贵，转录和存视频才贵", en: "Notes are cheap; transcription and storage aren't" },
          lead: {
            zh: "本来以为调 AI 写笔记最花钱，其实转录和存视频才是大头。",
            en: "I assumed the AI writing the notes would cost the most. Transcription and video storage were the real expense.",
          },
          body: [
            {
              zh: "最早我想做成线上版，试了一圈才发现，真正花钱的不是调大模型写笔记，而是**转录和视频存储**。ElevenLabs、阿里云这些转录服务都要按量付费，录屏越长，转录就越贵。",
              en: "I first planned a hosted version. After trying things out, I found the money wasn't going to the model writing notes but to **transcription and video storage**. Transcription services like ElevenLabs and Alibaba Cloud charge by usage, and the longer the recording, the higher the bill.",
            },
            {
              zh: "再加上我手上很多素材是存在本机的大录屏，走线上流程，光把文件传到服务器就要折腾半天，存在云端还要占不少空间。算了一笔账，写笔记反倒没那么贵，于是我把转录和视频处理全搬回本机，大录屏留在原地不动，也省下了按时长付的转录费。",
              en: "On top of that, much of my material was large screen recordings stored locally. A hosted flow meant uploading them first and paying to store long videos. Doing the math, writing the notes was the cheap part, so I moved transcription and video processing onto my own machine: recordings stay where they are, and there's no per-minute transcription fee.",
            },
          ],
        },
        {
          heading: { zh: "AI 写笔记，最怕悄悄漏掉", en: "The real risk is what AI quietly leaves out" },
          lead: {
            zh: "本来以为整份稿子丢给 agent 就行，其实稿子一长它会悄悄漏掉知识点，还看不出来。",
            en: "I thought handing the whole transcript to an agent was enough. On long transcripts it quietly drops points, and you can't tell from the notes.",
          },
          body: [
            {
              zh: "一开始的做法很直接，把整份转录稿丢给 agent 让它整理成笔记。用下来很快发现问题：课一长、稿子字数一多，agent 就顾不过来，写出来的笔记会把讲过的知识点悄悄吞掉。最麻烦的是，单看这份挺顺的笔记，根本看不出哪里漏了。",
              en: "At first I simply gave the agent the whole transcript and asked for notes. The problem showed up fast: once a lecture ran long, the agent couldn't keep track and quietly dropped points that had been covered. Worse, the notes read smoothly, so nothing told you something was missing.",
            },
            {
              zh: "后来我把写笔记拆成几步：先让 agent 从转录稿里把知识点提取出来，列成一份大纲，再把字幕切成一段一段交给它逐段写。所有段落合成完整笔记后，再**拿最初那份大纲逐项对照**，专门检查有没有漏掉的内容。",
              en: "So I split the job into steps. The agent first extracts every point from the transcript into an outline, then writes notes section by section from the captions. Once the sections are combined, I **check the result against the original outline** item by item to catch anything missing.",
            },
          ],
          diagram: "note-generation",
        },
        {
          heading: { zh: "处理交给 agent，学习离不开界面", en: "Let the agent process; studying needs a screen" },
          image: {
            src: img("fluentflow-cut-review.webp"),
            caption: {
              zh: "在处理记录里展开剪辑报告，试听存疑片段，再决定要不要保留。",
              en: "Open the cut report from the history, listen to a flagged clip, and decide whether to keep it.",
            },
          },
          lead: {
            zh: "本来以为全在对话里处理就够了，其实看课读笔记离不开界面。",
            en: "I thought everything could happen in chat. Reading notes alongside the lecture needs a proper interface.",
          },
          body: [
            {
              zh: "平时处理视频这一步，我基本全在对话里让 agent 跑完。但真正开始学的时候，还是要对着视频读笔记，所以界面少不了：看回放时，**笔记会跟着视频进度往下滚**；笔记里拿不准的地方，可以在手机上逐条核对；整理好的笔记一键导入飞书。",
              en: "For processing, I mostly let the agent run everything from a chat. But when it's time to study, I read the notes against the video, so the interface matters: during playback **the notes scroll along with the video**, uncertain passages can be checked one by one on my phone, and finished notes go to Feishu in one click.",
            },
            {
              zh: "后来朋友也用了起来，他们的反馈几乎全落在界面上。顺着这些反馈，我把处理记录页重新理了一遍：只看一次的短视频单独收起，AI 剪辑的存疑提醒可以一键全关，学完的课按课程文件夹归档。",
              en: "When friends started using it, nearly all their feedback was about the interface. Following it, I reworked the processing history page: one-off short clips fold away, the AI edit's doubtful-cut reminders can be turned off in one go, and finished courses are filed by course folder.",
            },
            {
              zh: "用的过程中也踩过表面正常、实际一直在出错的坑：前端的默认参数覆盖了后端调好的模型设置，调了半天参数一直没生效；还有一次电脑中途进了睡眠，一段十几分钟的录音硬是处理了一个多小时。",
              en: "I also hit bugs that looked fine but weren't: front-end defaults overrode the model settings tuned on the back end, so my tuning never took effect; and once the computer went to sleep mid-run, turning a recording of a dozen-odd minutes into an hour-plus job.",
            },
          ],
        },
      ],
    },
  },
  {
    slug: "glimmer",
    image: {
      src: img("glimmer-diary.webp"),
      caption: { zh: "日记上方是长期在做的事，正文里是今天的记录和待办。图中为示例内容。", en: "Long-term projects sit above the diary. The entry holds the day's writing and checklist. Sample content shown." },
    },
    title: "Glimmer",
    role: { zh: "独立开发", en: "Solo build" },
    time: NOW("2026.01"),
    preview: {
      zh: "我每天在用的日记应用，本地优先、可选云同步，有网页版和桌面版，也是我第一次用 agent 做出来的东西。在我的个人数字化系统里，它是放日记和待办的地方。",
      en: "The diary app I use every day: local first with optional sync, on the web and desktop, and the first thing I ever built with an agent. In my personal digital system, it's where my diary and to-dos live.",
    },
    links: [
      { label: GITHUB, href: "https://github.com/Userneima/Glimmer" },
    ],
    detail: [],
    timeline: {
      heading: { zh: "做 Glimmer 时发现的事", en: "What I found building Glimmer" },
      stages: [
        {
          heading: { zh: "做软件没我想的那么远", en: "Building software was closer than I thought" },
          lead: {
            zh: "本来以为做软件得先学会写代码，其实把想要什么说清楚，agent 就能做出来。",
            en: "I assumed building software meant learning to code first. It turned out that if I explained clearly what I wanted, an agent could build it.",
          },
          body: [
            {
              zh: "2026 年寒假，我刚上研一，在抖音上频繁刷到有人说 Claude Code 这类 agent 有多强。我当时就好奇，干脆自己弄了一个，想顺手给自己写个每天能用的日记软件。",
              en: "In the 2026 winter break, my first year of grad school, my Douyin feed kept showing clips about how capable agents like Claude Code were. I got curious, set one up, and decided to write myself a diary app I could use every day.",
            },
            {
              zh: "东西真的造出来的那一刻，我简直惊为天人。只要把想要什么说清楚，agent 很快就能改出来，那种**快速的正反馈**和想法落地的爽感让我欲罢不能。Glimmer 就这样做出来了，它也是我后来做的所有东西的起点。",
              en: "The moment it actually worked, it blew my mind. As long as I described what I wanted, the agent changed it quickly, and that **fast feedback** and the thrill of seeing an idea become real hooked me. That's how Glimmer came about, and it's where everything I built afterward started.",
            },
          ],
        },
        {
          heading: { zh: "待办放在日记里最顺手", en: "The checklist belongs in the diary" },
          lead: {
            zh: "本来以为待办该有个单独的任务面板，其实直接在日记正文里勾最顺手。",
            en: "I thought tasks needed their own panel. Checking them off right inside the diary turned out to be easiest.",
          },
          body: [
            {
              zh: "早期做 Glimmer 的时候，我专门做过一个独立的任务面板。但自己每天用下来，更顺手的还是直接在日记正文里记、在正文里勾，后来我就干脆把面板去掉了。",
              en: "Early on I built a separate task panel. Using Glimmer every day, though, writing and checking things off inside the diary itself felt easier, so I removed the panel.",
            },
            {
              zh: "把待办全部放回正文后，每天打开最新一篇日记时，Glimmer 会先问我要不要**把以前没做完的事项挪到今天**。确认之后，已经做完的部分留在原来那篇日记里，没做完的放进这篇的「今日计划」，要是手滑挪错了，也可以撤销。",
              en: "With tasks back in the entries, when I open the latest one Glimmer asks whether to **carry unfinished items forward to today**. Once I confirm, completed work stays in the original entry and the rest goes into today's plan. If I move something by mistake, I can undo it.",
            },
          ],
          image: {
            src: img("glimmer-carryover.webp"),
            caption: { zh: "在示例日记里，昨天未完成的「给河边路线补两张照片」已经挪入今日计划，可以撤销。", en: "In this sample entry, yesterday's unfinished photo task has moved into today's plan and can be undone." },
          },
        },
        {
          heading: { zh: "长期的事要摆在眼前", en: "Long-term work has to stay in sight" },
          lead: {
            zh: "本来以为日记只写当天要做的就够了，其实要做几周几个月的事会被淹掉。",
            en: "I thought a diary only needed today's plan. Work that takes weeks or months gets buried that way.",
          },
          body: [
            {
              zh: "每天的日记只适合写今天要做的事，那些得持续几周甚至几个月的事情，放在每天的日记里很容易被淹掉。后来我就单独建了一篇「长期任务」，专门放这类周期长的事情。",
              en: "A daily entry suits what I plan to do today. Things that run for weeks or months easily get buried there, so I keep them in a separate document of long-term projects.",
            },
            {
              zh: "为了让这些事一直摆在眼前，我让 Glimmer 把**每件长期任务的下一步**直接显示在日记上方，每次写今天的计划时，顺手就能看一眼。",
              en: "To keep them in sight, Glimmer shows **the next step for each long-term project** right above the entry, so I can glance at it whenever I plan the day.",
            },
          ],
        },
        {
          heading: { zh: "接下来：把进展和录音接进日记", en: "Next: feeding progress and recordings into the diary" },
          lead: {
            zh: "我想让日记不再只靠自己回忆，而是能结合平时做事的进展和生活录音来写。",
            en: "I want the diary to stop relying on memory alone and draw on how my work is going and what I record day to day.",
          },
          body: [
            {
              zh: "现在日记里写什么，还是全靠我自己想起来什么写什么。接下来我打算往里面接两块东西。第一块来自我的毕设，我正在做一个工具，把我和 agent 开过的每一次对话按事情归成一条条线，能看出**哪件事在推进、每件事还差什么**，做好之后我打算把它接进 Glimmer，用来管我同时在推进的好几件事。",
              en: "Right now, what goes into the diary depends entirely on what I happen to remember. I plan to connect two things. The first comes from my thesis: I'm building a tool that groups every conversation I've had with an agent into threads by topic, so I can see **which things are moving and what each still needs**. Once it's ready, I plan to connect it to Glimmer to manage the several things I'm pushing forward at once.",
            },
            {
              zh: "第二块是生活里的录音。我打算买一个飞书录音豆，采集生活里的录音，交给我自己做的 FluentFlow 去分析，整理成生活里的参考材料，再让 AI 拿这些材料**补充我写日记时没注意到的视角**。在我的个人数字化系统里，日记本来就是中枢，把这些接进来以后，写日记就不用只靠我自己回忆了。",
              en: "The second is everyday recordings. I plan to get a Feishu recorder, capture recordings from daily life, and have FluentFlow, which I built, analyze them into reference notes. AI can then use those notes to **add angles I missed when writing the diary**. The diary is already the hub of my personal digital system; with these connected, writing it won't rely on memory alone.",
            },
          ],
          diagram: "glimmer-system",
        },
      ],
    },
  },
  {
    slug: "agent-workspace",
    title: "Agent workspace",
    role: { zh: "个人 Agent 工作环境 · 自己用 · 也在改", en: "My own agent setup · in daily use · still changing" },
    time: NOW("2026.07"),
    preview: {
      zh: "我每天同时开好几个 agent 干活，换个对话它就忘了项目做到哪，规则写长了不看，几个对话还会互相弄没对方的改动。这是我为此给自己搭的工作环境，让它们记得住、守规矩、互相把关。",
      en: "I run several agents at once every day. A new chat forgets where a project stands, long rules get ignored, and parallel chats wipe out each other's changes. This is the setup I built so they remember, follow the rules, and check each other's work.",
    },
    links: [
      { label: { zh: "规则评测指南", en: "Rule Evals Guide" }, href: "https://github.com/Userneima/agent-rule-evals" },
      { label: { zh: "公开 Skills", en: "Public Skills" }, href: "https://github.com/Userneima/agent-skills" },
      { label: { zh: "缓存倒计时工具", en: "Cache Menubar" }, href: "https://github.com/Userneima/claude-cache-menubar" },
    ],
    detail: [],
    timeline: {
      heading: { zh: "搭这套环境时发现的事", en: "What I found building this setup" },
      stages: [
        {
          heading: { zh: "换个对话，就得从头交代", en: "Every new chat starts from zero" },
          lead: {
            zh: "本来以为 agent 会记住我，其实换个对话或换台电脑，它就从零开始。",
            en: "I assumed agents would remember me. Switch chats or machines, and they start from zero.",
          },
          body: [
            {
              zh: "刚开始在 Mac 和 Windows 之间切着用 Claude Code、Codex 和 Antigravity，最烦的就是每开一个新对话，都得重新交代一遍我是谁、手头有哪些项目、刚定了什么。它们各存各的记忆，互不相通，对话一长被自动压缩，前面刚定下的结论也经常跟着丢了。",
              en: "Switching between Claude Code, Codex, and Antigravity on a Mac and a Windows machine, the most annoying part was re-explaining in every new chat who I am, what projects I have, and what we just decided. Each agent keeps its own memory, and when a long chat gets compacted, fresh decisions often vanish with it.",
            },
            {
              zh: "所以我把个人档案、项目清单、定下的决定和每件事做到哪一步，全写成普通文本文件放进一个私有仓库，每台电脑自动同步。现在开新对话时，程序会自动把当前项目的进度和上次对话的收尾放进去；对话快被压缩之前，会先提醒 agent 把刚定下的结论写进文件。**压缩只压掉中间过程，结论留在文件里。**",
              en: "So I wrote my profile, project list, decisions, and where each task stands into plain text files in a private repo that syncs to every machine. A new chat now starts with the current project's progress and the end of the last chat loaded automatically, and before a chat gets compacted, the agent is reminded to write down what was just decided. **Compaction only drops the back-and-forth; conclusions stay in files.**",
            },
          ],
        },
        {
          heading: { zh: "规则写得越全，越没人看", en: "The longer the rules, the less they're read" },
          lead: {
            zh: "本来以为规则写得越全越好，其实文件越长，agent 越容易忽略。",
            en: "I thought more complete rules were better. The longer the file got, the more agents ignored it.",
          },
          body: [
            {
              zh: "早期每踩一次坑，我就往总规则里补几行，觉得写得越细它越不会犯错。结果文件越滚越长，每次对话都白白占掉一大块地方，agent 反而越来越容易忽略里面的规矩。",
              en: "Early on, every time something went wrong I added a few lines to my main rules file, thinking more detail meant fewer mistakes. The file kept growing, took up space in every chat, and agents ignored it more and more.",
            },
            {
              zh: "后来我改成**一份正本、按需加载**：总规则只留到哪都成立的原则，改代码、改界面、做交付这些专门的规矩，碰到对应文件时才读进去，同一份正本同步给几家 agent 用。常用的做事流程拆成一个个 skill（写好的操作说明），分成每次都带着、只在某个项目里用、只在我手动叫时才用三档；其中中文写作、文章配图、录屏整理成笔记这几个通用的，去掉私人信息后开源在了 GitHub。",
              en: "I switched to **one master copy, loaded on demand**: the main rules keep only principles that hold everywhere, while rules for code, UI, and delivery load only when the agent touches matching files, and the same copy syncs to every agent I use. Repeatable workflows became skills (written-out procedures) in three tiers: always loaded, project-only, and manual-only. The general ones for Chinese writing, article figures, and turning recordings into notes are open-sourced on GitHub with personal details removed.",
            },
          ],
        },
        {
          heading: { zh: "对话一长，靠自觉的会漏", en: "In long chats, good intentions slip" },
          lead: {
            zh: "本来以为写进规则它就会照做，其实对话一长，靠自觉的规矩迟早会漏。",
            en: "I thought writing a rule down meant it would be followed. In long chats, anything left to the agent's discipline eventually slips.",
          },
          body: [
            {
              zh: "规则理顺之后我又发现，skill 写得再清楚，也只是给 agent 看的文字建议，对话一拉长它就容易漏掉。所以凡是出过事、又能用程序判断的规矩，我都改成了在固定时机自动跑的 hook（到点自动触发的检查脚本），该拦的拦住，该提醒的提醒。",
              en: "Once the rules were sorted out, I noticed that however clear a skill is, it's still written advice, and in a long chat the agent drops it. So every rule that had failed before and could be checked by code became a hook (a script that runs automatically at a fixed moment), blocking or warning as needed.",
            },
            {
              zh: "比如几个对话共用一个文件夹时，拦住会把别人的改动一起提交或清掉的 git 命令；要停进程、删或挪文件之前，先查有没有录音、渲染正在跑；它说「做完了」之前，先查它是不是真跑过检查、**改了界面有没有看过改前改后的对比图**；一件事开的子 agent 到了上限就停下，免得把额度烧光。",
              en: "For example: when several chats share a folder, it blocks git commands that would commit or wipe out another chat's changes; before stopping a process or deleting or moving files, it checks whether a recording or render is still running; before the agent says it's done, it checks that tests really ran and that **UI changes were compared before and after**; and once one task has opened its limit of sub-agents, it stops so quota doesn't burn out.",
            },
          ],
        },
        {
          heading: { zh: "不同模型挑出的毛病不重样", en: "Different models catch different bugs" },
          lead: {
            zh: "本来以为找最强的模型审一遍就够了，其实不同厂商的模型挑出的问题几乎不重叠。",
            en: "I thought one review by the strongest model was enough. Models from different vendors find almost entirely different problems.",
          },
          body: [
            {
              zh: "我按「要不要品味和判断」来分活，不按大小分：定方案、写核心代码和最终验收留给最强的模型，成功标准能写死的机械活和读大文件交给便宜又快的模型，要发出去的文字交给写得更像人话的模型起稿。",
              en: "I split work by whether it needs taste and judgment, not by size: planning, core code, and final acceptance stay with the strongest model; mechanical work with clear pass criteria and reading large files go to cheap, fast models; outgoing text is drafted by the model that sounds most natural.",
            },
            {
              zh: "交付前的代码审查，我会**故意换一家厂商的模型来审**。之前拿同一段改动让几家模型各查一遍，它们揪出来的真问题几乎不重叠。我自己的仓库在交付推送时，还会自动把上次交付以来的全部改动过一遍，把涉及权限、数据去向、密钥和删除的改动单独列出来，我不用逐行读代码也能把关。",
              en: "Before shipping, I **deliberately have a model from another vendor review the code**. When I had several models review the same change, the real problems they found barely overlapped. My own repos also review every change since the last delivery when I push, listing anything touching permissions, where data goes, secrets, or deletion separately, so I can sign off without reading every line.",
            },
          ],
        },
        {
          heading: { zh: "规则管不管用，短题测不出", en: "Short tests can't tell if a rule works" },
          lead: {
            zh: "本来以为几道短题就能测出规则有没有用，其实要接上真实的长对话才露馅。",
            en: "I thought a few short tests could show whether a rule works. Problems only surfaced once I attached real long conversations.",
          },
          body: [
            {
              zh: "规则特别容易只加不删。我把每条规则分成三类：过时就改的事实、看 agent 会不会照做的偏好、专门纠正模型当下毛病的补丁（模型变强后可能就用不上了），并给总规则定了**只减不增**：想加一条，就得先合并或删掉差不多长的内容。为了弄清补丁还有没有用，我自己花钱搭了一套评测（开源叫 agent-rule-evals），从我真实纠正过 agent 的聊天记录里出题，带规则和不带规则各跑一遍，只看它实际做了什么来判分。",
              en: "Rules tend to pile up and never get removed. I sorted each one into facts (fix when outdated), preferences (check whether agents follow them), and patches (workarounds for a model's current habits that a stronger model may not need), and put a **no-growth limit** on the main rules: adding one means merging or removing about as much. To find out which patches still matter, I paid for and built an eval suite (open-sourced as agent-rule-evals) that turns real moments where I corrected an agent into test cases, runs each with and without the rule, and scores only what the agent actually did.",
            },
            {
              zh: "跑完才发现短小干净的题根本测不出差别：19 道补丁短题里，弱一点的模型不带规则也做对了 18 道。把真实工作对话里几万到十万 token（模型读的文字长度单位）的前文接上去，长对话里哪些规则守不住才露出来。平时我也会定期统计每个 skill 用了几次、我又纠正了几次，回放旧对话看检查脚本有没有误拦，没用的直接下线。",
              en: "Short, clean tests showed almost no difference: across 19 short patch cases, a weaker model got 18 right without the rule. Only after prepending tens of thousands to a hundred thousand tokens from real work chats did it show which rules break down in long conversations. I also regularly count how often each skill is used and how often I still correct the agent, and replay old chats to check hooks for false alarms, retiring whatever stops helping.",
            },
          ],
        },
      ],
    },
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
