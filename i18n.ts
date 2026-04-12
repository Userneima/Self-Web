import { createIntl, createIntlCache } from 'react-intl';

// 定义语言包类型
export type Messages = {
  [key: string]: string;
};

// 英文语言包
export const enMessages: Messages = {
  nav_projects: 'Projects',
  nav_about: 'About',
  nav_contact: 'Contact',
  hero_name: 'Wang Yuchao',
  hero_title1: 'Industrial Design @ ZJU',
  hero_title2: 'AIPM Learner',
  hero_title3: 'Vibe Coder',
  hero_slogan: 'Bridging design thinking with AI innovation · Transforming ideas into intelligent experiences',
  hero_cta: 'View My Work',
  projects_title: 'Featured Projects',
  projects_description: 'Four products shaped by real personal workflows, practical constraints, and repeated iteration with AI tools.',
  projects_overview_hint: 'Start with the quick scan, then click a project or keep scrolling for the deeper build story.',
  projects_detail_title: 'Deeper Build Notes',
  projects_detail_description: 'The sections below focus on the product trigger, the most important product decision, and the core learning from building each one.',
  projects_open_case_label: 'Read Case Study',
  projects_back_to_overview: 'Back to Overview',
  projects_story_label: 'Why It Exists',
  projects_decision_label: 'Key Decision',
  projects_learning_label: 'What I Learned',
  projects_glimmer_title: 'Glimmer',
  projects_glimmer_eyebrow: 'Reflection System',
  projects_glimmer_description: 'A journaling product that brings diary writing, task planning, calendar view, and long-term thought tracking into one place.',
  projects_glimmer_story: 'I wanted journaling to do more than store entries. It needed to manage long-term tasks, recurring thoughts, and the scattered sparks of deeper reflection across multiple days.',
  projects_glimmer_decision: 'Instead of stopping at diary + calendar + tasks, I added the spark and fire metaphor so fragmented ideas could be collected, revisited, and developed over time.',
  projects_glimmer_learning: 'This was my first full end-to-end product loop using AI coding agents, Supabase, GitHub, auth, and Vercel to ship something genuinely usable.',
  projects_glimmer_tags: 'React 18, TypeScript, TipTap, Tailwind CSS, Vite, Supabase',
  projects_redbook_title: 'Redbook to Feishu',
  projects_redbook_description: 'Automatically saves Xiaohongshu (Little Red Book) post links to Feishu Base (multidimensional table). Bypasses Xiaohongshu\'s anti-scraping by manually handling image uploads. Integrates DeepSeek API for accurate product type classification. Maintains a complete history of all uploaded links.',
  projects_redbook_tags: 'Python, Feishu API, DeepSeek API, Web Scraping',
  projects_procollector_title: 'Procollector',
  projects_procollector_eyebrow: 'Capture Workflow',
  projects_procollector_description: 'A browser extension that helps collect product references from platforms like Pinterest, Xiaohongshu, and Taobao, then organize them directly into Feishu.',
  projects_procollector_story: 'I built this for a friend running a plush toy business who needed to gather product references from multiple platforms without manually copying every image, title, price, and source into Feishu.',
  projects_procollector_decision: 'The original web-app approach kept failing against anti-scraping systems and login overlays, so I changed the product form entirely and moved to a browser extension that could use the real loaded page.',
  projects_procollector_learning: 'The shortest path to the real pain point matters more than feature completeness. In commercial tools, solving the core job cheaply and reliably is often the right product choice.',
  projects_procollector_tags: 'Chrome Extension, JavaScript, Manifest V3, DashScope, Feishu API',
  projects_fluentflow_title: 'FluentFlow',
  projects_fluentflow_eyebrow: 'Study Workflow',
  projects_fluentflow_description: 'A local-first tool for turning long video courses and class recordings into structured notes with less manual copying, context switching, and export friction.',
  projects_fluentflow_story: 'I originally handled long video courses by jumping across Jianying, LLMs, and Feishu. It was faster than manual note-taking, but still fragmented and cognitively expensive.',
  projects_fluentflow_decision: 'I turned that manual workflow into one tool: local STT for speed and privacy, prompt-based note generation for different study modes, and direct Feishu export for final capture.',
  projects_fluentflow_learning: 'This was my first product powered by a local model as the core engine, which changed how I think about speed, cost, privacy, and workflow design.',
  projects_fluentflow_tags: 'FastAPI, Python, Local STT, DeepSeek API, Feishu Export',
  projects_verbalab_title: 'VerbaLab',
  projects_verbalab_eyebrow: 'Language Lab',
  projects_verbalab_description: 'An English speaking practice system built around core verbs, sentence training, and stuck-point support for learners who know the language but struggle to use it fluently.',
  projects_verbalab_story: 'I built VerbaLab after noticing that good exam scores did not translate into fluent everyday speaking. The real issue felt less like vocabulary size and more like usable core expression.',
  projects_verbalab_decision: 'So I centered the product on core verbs, sentence production, stuck-point recovery, and feedback loops instead of treating vocabulary learning as an isolated memorization task.',
  projects_verbalab_learning: 'This project sharpened my ability to analyze user pain deeply, think about long-term habit formation, and start designing toward a future commercial loop instead of a short demo.',
  projects_verbalab_tags: 'React 18, TypeScript, Vite, Tailwind CSS, Supabase',
  about_title: 'About Me',
  about_journey: 'My Journey',
  about_bio1: 'I\'m currently studying Industrial Design at Zhejiang University, but my passion lies at the intersection of design, technology, and AI.',
  about_bio2: 'As an AIPM (AI Product Manager) learner, I\'m exploring how to leverage AI to create more intuitive and intelligent user experiences. My background in design gives me a unique perspective on product thinking.',
  about_bio3: 'Vibe Coding is my way of experimenting — rapidly prototyping ideas using AI tools, turning concepts into reality with minimal friction. This portfolio showcases some of those experiments.',
  about_focus: 'Focus',
  about_focus_areas: 'Design Thinking, AI Product Strategy, Rapid Prototyping, User Experience, LLM Applications',
  contact_title: 'Let\'s Connect',
  contact_description: 'Always open to discussing AI, design, and innovative product ideas. Feel free to reach out!',
  contact_email_label: 'Email',
  contact_email: 'wyc1186164839@gmail.com',
  contact_wechat_label: 'WeChat ID',
  contact_phone_label: 'Phone',
  contact_qq_label: 'QQ',
  contact_github: 'GitHub',
  contact_linkedin: 'LinkedIn',
  contact_xiaohongshu: 'Xiaohongshu',
  contact_copyright: '© {{year}} Wang Yuchao. Built with Next.js, Tailwind CSS & Framer Motion.',
  language_en: 'English',
  language_zh: '中文'
};

// 中文语言包
export const zhMessages: Messages = {
  nav_projects: '项目',
  nav_about: '关于我',
  nav_contact: '联系方式',
  hero_name: '王愉超',
  hero_title1: '浙江大学 工业设计',
  hero_title2: 'AI产品经理学习者',
  hero_title3: 'Vibe 开发者',
  hero_slogan: '融合设计思维与AI创新 · 将创意转化为智能体验',
  hero_cta: '查看我的作品',
  projects_title: '精选项目',
  projects_description: '四个从真实个人工作流、现实限制与反复迭代中长出来的产品实验。',
  projects_overview_hint: '先快速看一眼四个项目，再点击卡片或继续往下滚动，查看更深入的构建过程。',
  projects_detail_title: '深入介绍',
  projects_detail_description: '下面重点展开每个项目的触发点、最关键的产品决策，以及在构建过程中得到的核心收获。',
  projects_open_case_label: '查看项目拆解',
  projects_back_to_overview: '回到项目概览',
  projects_story_label: '为什么做',
  projects_decision_label: '关键决策',
  projects_learning_label: '核心收获',
  projects_glimmer_title: 'Glimmer',
  projects_glimmer_eyebrow: '反思系统',
  projects_glimmer_description: '一个把日记撰写、任务规划、日历查看和长期想法整理放进同一空间里的产品。',
  projects_glimmer_story: '我希望日记不只是存放当天记录，而是能一起管理长期任务、跨天思考，以及那些分散在多个日期里的深层想法。',
  projects_glimmer_decision: '所以我没有停留在日记、任务、日历三件套，而是加入了“火花 / 火堆”的机制，让零散思考可以被主动收集、回看和延展。',
  projects_glimmer_learning: '这是我第一次把 AI 编码工具、Supabase、GitHub、账号系统和 Vercel 部署完整串起来，做成一个真正可用的产品。',
  projects_glimmer_tags: 'React 18, TypeScript, TipTap, Tailwind CSS, Vite, Supabase',
  projects_redbook_title: '小红书转飞书',
  projects_redbook_description: '自动将小红书帖子链接保存到飞书多维表格。通过手动处理图片上传来绕过小红书的反爬机制。集成 DeepSeek API 实现准确的产品类型分类。维护所有上传链接的完整历史记录。',
  projects_redbook_tags: 'Python, 飞书 API, DeepSeek API, 网络爬虫',
  projects_procollector_title: 'Procollector',
  projects_procollector_eyebrow: '采集工作流',
  projects_procollector_description: '一个帮助用户从 Pinterest、小红书、淘宝等平台采集素材，并直接整理进飞书的浏览器插件。',
  projects_procollector_story: '这个产品最初是为一位做毛绒玩具创业的朋友而做，他需要跨多个平台收集产品素材，并把图片、价格、来源等信息录入飞书。',
  projects_procollector_decision: '原本我尝试做网页应用，但一直被反爬、登录弹窗和链接解析卡住，最后主动把产品形态切换成浏览器插件，直接基于真实页面完成截图和信息提取。',
  projects_procollector_learning: '我更明确地意识到，真实商业场景下最重要的不是功能堆叠，而是用成本更低、路径更短的方式先解决真正的痛点。',
  projects_procollector_tags: 'Chrome 插件, JavaScript, Manifest V3, DashScope, 飞书 API',
  projects_fluentflow_title: 'FluentFlow',
  projects_fluentflow_eyebrow: '学习工作流',
  projects_fluentflow_description: '一个本地优先的工具，用来把长视频课程和课堂录音更快地整理成结构化笔记，减少来回切换和手动复制。',
  projects_fluentflow_story: '考研和读研期间，我一直在处理大量长视频课程与课堂录音，原先跨剪映、大模型和飞书的流程虽然比手写笔记快，但还是过于割裂。',
  projects_fluentflow_decision: '于是我把这个多平台流程收拢进一个工具里，用本地 STT 提高速度和隐私性，再配合提示词生成笔记并一键写入飞书文档。',
  projects_fluentflow_learning: '这是我第一次把本地模型作为产品核心能力来使用，也让我更深刻地理解了效率工具的价值在于减少切换和认知中断。',
  projects_fluentflow_tags: 'FastAPI, Python, 本地转录, DeepSeek API, 飞书导出',
  projects_verbalab_title: 'VerbaLab',
  projects_verbalab_eyebrow: '语言实验室',
  projects_verbalab_description: '一个围绕核心动词、主动造句和卡壳辅助构建的英语口语训练系统，面向那些“学了很多却还是说不出来”的学习者。',
  projects_verbalab_story: '我做这个产品，是因为自己虽然考试分数不低，却依旧很难把日常常见场景流畅表达出来，于是开始重新思考问题到底出在哪里。',
  projects_verbalab_decision: '最后我把重点放在核心动词、主动造句、卡壳修正与反馈闭环上，而不是把英语学习继续拆成孤立的背词和刷题系统。',
  projects_verbalab_learning: '这个项目让我对用户痛点、长期使用路径和未来商业化闭环的思考都更深入，也更像一个需要长期打磨的产品方向。',
  projects_verbalab_tags: 'React 18, TypeScript, Vite, Tailwind CSS, Supabase',
  about_title: '关于我',
  about_journey: '我的经历',
  about_bio1: '我目前在浙江大学学习工业设计，但我的热情在于设计、技术和AI的交叉领域。',
  about_bio2: '作为一名 AI产品经理学习者，我正在探索如何利用 AI 创造更直观、更智能的用户体验。我的设计背景为产品思维提供了独特的视角。',
  about_bio3: 'Vibe Coding 是我的实验方式 —— 使用 AI 工具快速原型化想法，以最小的摩擦将概念转化为现实。这个作品集展示了其中一些实验。',
  about_focus: '专注领域',
  about_focus_areas: '设计思维, AI产品策略, 快速原型开发, 用户体验, LLM 应用',
  contact_title: '联系我',
  contact_description: '随时欢迎讨论 AI、设计和创新产品理念。请随时联系我！',
  contact_email_label: '邮箱',
  contact_email: 'wyc1186164839@gmail.com',
  contact_wechat_label: '微信号',
  contact_phone_label: '电话',
  contact_qq_label: 'QQ',
  contact_github: 'GitHub',
  contact_linkedin: '领英',
  contact_xiaohongshu: '小红书',
  contact_copyright: '© {{year}} 王愉超。使用 Next.js、Tailwind CSS 和 Framer Motion 构建。',
  language_en: 'English',
  language_zh: '中文'
};

// 支持的语言
export const supportedLocales = ['en', 'zh-CN'] as const;
export type Locale = (typeof supportedLocales)[number];

// 获取默认语言
export function getDefaultLocale(): Locale {
  if (typeof window !== 'undefined') {
    const savedLocale = localStorage.getItem('language') as Locale;
    if (savedLocale && supportedLocales.includes(savedLocale)) {
      return savedLocale;
    }
  }
  return 'en';
}

// 创建 Intl 实例
export function createIntlInstance(locale: Locale) {
  const cache = createIntlCache();
  const messages = locale === 'zh-CN' ? zhMessages : enMessages;
  
  return createIntl(
    {
      locale,
      messages,
    },
    cache
  );
}
