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
  // Pro bono work gets its own badge on the stall instead of "solo project".
  charity?: boolean;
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
      zh: "Skardi 让你的 agent 真正深入团队，了解企业的上下文。前期我负责开源仓库的迭代优化，后期负责付费版的功能完善和体验优化。",
      en: "Skardi lets your agent really know your team's context. Early on I iterated on the open-source repos; later I filled out features and polished the experience of the paid version.",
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
            zh: "简报像流水账，第一反应容易归到提示词没写好，其实是送进模型的数据缺了任务目标。",
            en: "A brief that reads like a log invites blaming the prompt. The data going in simply had no task goal attached.",
          },
          diagram: "daily-brief",
          body: [
            {
              zh: "Skardi Cloud 有个每日简报，每天替用户整理一份工作摘要和待办，但初版写出来就像一天的查询流水账。常规的思路可能是去调提示词优化。我没急着改，先把真正送进模型的输入拆开看，这才发现根因在取数：记下来的零散查询**根本没带上「这是为了完成哪件事」**，模型拿到的是一堆孤立动作，自然看不出它们在服务同一个任务。",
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
      zh: "我根据自己大量和 agent 对话的经验和技术认知，搭的一套个人 AI 系统，让几个 agent 记得住、守规矩、互相把关。",
      en: "A personal AI system I built from lots of hands-on agent conversations and what I know about the tech, so my agents remember, follow the rules, and check each other's work.",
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
        {
          heading: { zh: "模型升级了，哪些经验还值得留？", en: "What survives a model upgrade?" },
          lead: {
            zh: "我现在记一条经验，会先问自己，换个更强的模型，这个判断还成立吗？如果不成立了，我怎么知道？",
            en: "Before I save a lesson, I ask myself whether it would still hold with a stronger model. If it stopped working, how would I know?",
          },
          body: [
            {
              zh: "有两次，定期复盘的任务明明显示成功了，我却没看到结果。翻回去看，才发现 agent 还在等我授权。后来我把提醒挪到了我正在用的对话里，复盘写完、同步好，才记一次成功。",
              en: "Twice, a scheduled review showed up as successful, but I couldn’t find the results. Both times the agent was still waiting for my approval. I moved the reminder into the chat I was using. Now I only mark a review complete once it’s written and synced.",
            },
            {
              zh: "哪天工具能把等我授权的事直接推到眼前，我可能就不需要这条提醒了。但**判断一件事做没做完，得看最后该交的东西有没有交到手**。这条我放进了自己的思维模型库。下次碰到类似的问题，换个工具也用得上。",
              en: "If a tool starts putting pending approvals right in front of me, I may drop that reminder. I’ll keep one question in my library of mental models, though. **Did I actually get what the task was supposed to deliver?** I can ask that no matter which tool I use.",
            },
            {
              zh: "至于专门给某一代模型打的补丁，我会把当时出错的例子一起留下。换模型时，拿掉补丁再试一遍，还得换个没见过的任务试。两边都能稳定做对，就可以把补丁撤了。要是带着它反而做错了，就拿这个新错误去改它。",
              en: "For a workaround tied to one model, I keep the case that exposed the problem. When I switch models, I try the original case and a fresh task without the workaround. If both consistently go well, I can retire it. If the workaround itself causes mistakes, those give me a test case for its replacement.",
            },
          ],
        },
      ],
    },
  },
  {
    slug: "panda-wiki",
    title: "Panda Wiki",
    charity: true,
    image: {
      src: img("panda-wiki-review.webp"),
      caption: {
        zh: "审核台：同一字段的几种说法并排，右边是标出原句的报道原文",
        en: "The review desk: competing claims side by side, with the quoted sentence highlighted in the article on the right",
      },
    },
    role: { zh: "FDE 实践 · 产品和主力开发 · 三人队伍", en: "FDE practice · product and most of the build · team of three" },
    time: same("2026.11 — 2026.12"),
    preview: {
      zh: "在腾讯 AI 向善实战赛里，给公益机构「成都约未来」做的熊猫百科核查工具：AI 从新闻里找熊猫的新消息、逐字段比对，一致的自动更新，冲突的摆出原文交给志愿者拍板。",
      en: "A panda encyclopedia checker I built for the nonprofit Chengdu Yueweilai in Tencent's AI for Good challenge: AI finds panda news, compares it field by field, updates what agrees, and puts conflicting sources in front of volunteers to decide.",
    },
    links: [{ label: { zh: "熊猫百科", en: "Panda wiki" }, href: "https://panda.crystalsay.top/wiki" }],
    detail: [
      {
        heading: { zh: "熊猫百科", en: "The panda wiki" },
        body: [
          {
            zh: "这一页是新小程序定稿后要展示的样子，也是对外公开的部分，上面的链接只能看百科，进不了审核台。库里九百多只大熊猫各有一份详档，谱系号、亲属、现居地、小传和影像都在，还能顺着登记祖籍跳到熊猫县、村和巡护员的页面，这是机构访谈里要的，让熊猫粉丝顺带看到背后的村子。百科只显示人审定过的值，或者两家媒体原文都支持、自动写入的值，还在等人审的新说法不会出现在这里。",
            en: "This is what the new mini program will show once entries are signed off, and it's the public part: the link above opens the wiki only, not the review desk. Each of the 900+ giant pandas has a profile with its studbook number, relatives, home, life story and photos, and you can follow its registered origin to its panda county, village and rangers. The organisation asked for that in the interview, so fans following a panda also find the village behind it. The wiki shows only values a person has approved, or values backed by quotes from two different outlets and written automatically; new claims still waiting for review stay off it.",
          },
        ],
        image: {
          src: img("panda-wiki-encyclopedia.webp"),
          caption: { zh: "熊猫百科的一只熊猫详档", en: "A panda's profile in the wiki" },
        },
      },
      {
        heading: { zh: "看板", en: "The dashboard" },
        body: [
          {
            zh: "这一页给机构管事的人看。积分是捐来的，用一点少一点，百科又是对外的，所以花了多少、每处改动凭什么改，都得看得清。算力一栏统计用量，按默认的便宜模型估一个月要多少积分，对照机构每月 1000 到 2000 积分的拨款，网页上每天还有上限；另外两栏，一栏按权威程度给报道来源分级、留下网页快照，一栏记下每次改了哪只熊猫的哪个字段、是人改的还是自动写入、依据哪篇报道。",
            en: "This page is for the people running the organisation. The credits are donated and run out, and the wiki is public, so they need to see what's been spent and why each change was made. The compute tab tracks usage, estimates a month's credits on the default cheap model against their monthly grant of 1,000 to 2,000 credits, and the site has a daily cap. Of the other two tabs, one grades news sources by authority and keeps snapshots of the pages, and the other logs every change: which panda, which field, whether a person or the automatic rule made it, and which article it rests on.",
          },
        ],
        image: {
          src: img("panda-wiki-dashboard.webp"),
          caption: { zh: "看板：积分预算、来源分级和修改历史", en: "The dashboard: credit budget, source grading and change history" },
        },
      },
    ],
    timeline: {
      heading: { zh: "交付时发现的事", en: "What I found while delivering it" },
      stages: [
        {
          heading: { zh: "AI 只摆证据，不替人写", en: "AI lays out the evidence, people decide" },
          lead: {
            zh: "本来以为让 AI 自动写百科就行，其实搜索摘要也会出错，只能把带原文的证据摆给人判。",
            en: "I assumed AI could just write the entries. Even search snippets get facts wrong, so the tool can only put sourced evidence in front of people.",
          },
          body: [
            {
              zh: "2026 年 11 月底参加腾讯 AI 向善实战赛，我们三人队伍对接的是公益机构「成都约未来」，我负责产品和大部分开发。他们在做「熊猫村」小程序，里面的百科要覆盖 900 多只大熊猫和熊猫县、村，平时只有两位志愿者维护：每只熊猫都要人工全网搜、整理成文字、再审一遍，积压多了根本来不及更新，以前还出过谱系号（大熊猫的身份证号）标错名字的事。",
              en: "In late November 2026 I joined Tencent's AI for Good challenge. Our team of three worked with Chengdu Yueweilai, a nonprofit, and I handled the product and most of the build. They are building a Panda Village mini program whose encyclopedia covers 900+ giant pandas plus the counties and villages they come from, kept up by two volunteers: each panda is searched by hand, written up, then reviewed. With a backlog, updates fall behind, and a studbook number (a panda's ID) has been attached to the wrong name before.",
            },
            {
              zh: "我用真实报道搭第一版原型时就撞上一个坑：搜索工具返回的摘要把和叶的鉴定日期写成了 2026 年，点开原文其实是 2024 年。所以我定了规则，每个字段值都必须附一段报道原文，由程序核对这段原文确实在抓下来的网页里，对不上就不进结果。顺着这套逻辑跑查证测试时，还查出了机构库里一处老错误：福宝和和叶的谱系号都写成了 1238，而 1238 其实是和叶的。",
              en: "Building the first prototype on real news, I hit a trap right away: a search snippet put He Ye's identification date in 2026, while the article said 2024. So every extracted value must carry a quote from the article, and code checks that the quote really is on the saved page; if not, it's dropped. Running that check also turned up an old error in their database: Fu Bao and He Ye both had studbook number 1238, which belongs to He Ye.",
            },
          ],
        },
        {
          heading: { zh: "审核的主角是冲突，不是字段", en: "Review is about conflicts, not fields" },
          lead: {
            zh: "本来以为每个字段都要送人把关，访谈后才知道机构要的是：一致的自动过，只审冲突和大事。",
            en: "I assumed every field needed a human check. The interview showed they wanted matches to pass on their own, and only conflicts and big events reviewed.",
          },
          body: [
            {
              zh: "原方案里，AI 抓出来的每个字段都要送进审核台让人确认。12 月 4 日做需求访谈，机构说得很直接：比对没问题的自动上传，有冲突的再由人确认，人审时发现 AI 弄错了，能直接跟它说让它改。两位志愿者本来就只顾得上热门熊猫，把所有字段堆到他们面前，只是把原来的体力活换了个地方。",
              en: "The original plan sent every field the AI found to a review screen. At the requirements interview on 4 December the organisation was blunt: upload what matches automatically, have a person confirm the conflicts, and when a reviewer spots an AI mistake, let them just tell the AI to fix it. Two volunteers already only keep up with the popular pandas; piling every field on them would just move the grind somewhere else.",
            },
            {
              zh: "访谈完我把审核流程重写了：说法一致、有两家不同媒体原文支持的自动写入，随时能撤回；说法不一的送人审；去世、命名、放归这类大事，以及涉及隐私和精确位置的，一律人审。访谈还冒出两个原方案没想到的需求：新出生和野生熊猫要能自动建条目；熊猫页和它的熊猫县、村页要能互相跳，让熊猫粉丝顺着熊猫关注到背后的村子。",
              en: "After the interview I rewrote the review flow: a claim backed by quotes from two different outlets is written automatically and can be undone; conflicting claims go to a person; deaths, namings, releases into the wild, and anything touching privacy or exact locations always go to a person. The interview also surfaced two needs the plan had missed: new cubs and wild pandas should get entries automatically, and each panda's page should link to its county and village so fans follow the panda to the village behind it.",
            },
          ],
        },
        {
          heading: { zh: "别逐只去搜，从新闻出发", en: "Start from the news, not the list" },
          lead: {
            zh: "本来以为要拿 900 多只熊猫挨个去搜，其实大多数最近没报道，先扫新闻再对库才对。",
            en: "I assumed we'd search all 900+ pandas one by one. Most had no recent news, so reading the news first and then matching the database worked better.",
          },
          body: [
            {
              zh: "最初是照着花名册点名，拿机构库里的熊猫一只只去全网搜。跑起来立刻撞墙：每轮要上万次搜索，搜索站很快开始限流，而且跑完一圈发现，大多数熊猫最近根本没有新报道，请求全打空了。",
              en: "At first we went down the roll call, searching the web for each panda in their database. It hit a wall at once: tens of thousands of searches per round, search sites started rate limiting, and after a full pass most pandas had no recent news at all, so nearly every request came back empty.",
            },
            {
              zh: "我把方向调了个头：先读最近 30 天的熊猫新闻，让模型认出报道里提到了哪只熊猫，再去和机构库比对。对得上的进入逐字段核对，对不上的列为新建条目的候选。这样每轮的花费跟着新闻量走，不跟着库的大小涨，也正好接住了机构要的「自动新建条目」。",
              en: "So I turned it around: read the last 30 days of panda news, have the model work out which pandas each story is about, then match them against the database. Matches go on to field-by-field checks; pandas not in the database become candidates for new entries. Each round now costs as much as the news volume, not the database size, and it also covers the automatic new entries they asked for.",
            },
          ],
        },
        {
          heading: { zh: "AI 感不在配色，在没见过用户", en: "The AI look wasn't about colours" },
          lead: {
            zh: "本来以为换套配色就能去掉界面的 AI 感，其实是没见过真实用户怎么干活。",
            en: "I thought a new colour scheme would fix the AI look. The real problem was that I'd never seen how the actual users work.",
          },
          body: [
            {
              zh: "审核台第一版我自己看着都觉得 AI 感很重，米色底配彩色胶囊标签，像套出来的后台模板。改成黑白衬线的校对台样子，又太素，像一张只有文字的报纸。后来想明白，两版都是在换皮，都是照着赛题和自己的想象画的，我根本没看过两位志愿者平时怎么查资料、怎么拍板、审完又怎么定稿。",
              en: "Even I thought the first review screen looked AI-made: beige background, colourful pill tags, like a template admin panel. A black-and-white serif proofreading look swung too far and read like a text-only newspaper. Then it clicked that both were reskins drawn from the brief and my imagination. I had never seen how the two volunteers look things up, make calls, or sign off on an entry.",
            },
            {
              zh: "于是我读了机构旧版小程序的源码和数据库导出，把审核台的核对项对齐到他们真实的表字段上；配色不再自己调，直接沿用访谈时机构展示的小程序 3.0 设计稿，暖米白底配深森林绿。首页也从「这一轮的报告」改成「待办」，审核人一打开就知道有几件事要处理、从哪一条开始。",
              en: "So I read their old mini program's source code and database export and matched the review items to their real table fields. Instead of picking colours myself, I reused the 3.0 design they showed at the interview: warm off-white with deep forest green. The home page changed from a report on this round to a to-do list, so a reviewer sees right away how many items are waiting and where to start.",
            },
          ],
        },
        {
          heading: { zh: "照着机构的限制去交付", en: "Delivering within their limits" },
          lead: {
            zh: "本来以为做完核查功能就算交付，其实得顺着机构的预算和网络条件把工具接进去。",
            en: "I thought delivery meant finishing the checking features. It meant fitting the tool to their budget and network.",
          },
          body: [
            {
              zh: "机构只能用腾讯公益给的 WorkBuddy（腾讯的 AI agent 工具）积分，不能另买模型接口，所以模型调用全走 WorkBuddy：网页里扫码绑定机构的账号，默认用便宜的模型，每天设积分上限，看板上按月预算把消耗算清楚。机构还希望不依赖某个人的电脑或账号，任意设备打开都能接着审，于是做成在线网站，审核记录存在服务端；志愿者和评委在国内不开代理，就换成国内能直连的域名和香港节点。",
              en: "The organisation can only use WorkBuddy (Tencent's AI agent tool) credits donated by Tencent's charity arm, not a separately paid model API. So every model call goes through WorkBuddy: they link their account by scanning a QR code on the page, a cheap model is the default, there's a daily credit cap, and a dashboard tracks spending against a monthly budget. They also didn't want to depend on any one person's computer or account, and wanted to pick up reviews from any device, so it became a website with review records stored on the server. Volunteers and judges in China don't use a VPN, so it moved to a domain that loads directly there, served from Hong Kong.",
            },
            {
              zh: "我们做的审核台和百科预览，其实就是机构的后台：AI 查来的说法在这里由人定稿。新版小程序还要另做，所以审核结果先导出成一份按字段排好的修改清单，小程序做好后照着接进去。",
              en: "The review desk and encyclopedia preview we built are, in effect, the organisation's back office: claims the AI finds get signed off there by people. The new mini program is still to be built, so review results export as a change list laid out by field, ready to load once the mini program exists.",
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
