import { createIntl, createIntlCache, IntlConfig } from 'react-intl';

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
  projects_description: 'A collection of Vibe Coding experiments exploring the intersection of AI, design, and product thinking.',
  projects_diary_app_title: 'Diary App',
  projects_diary_app_description: 'A powerful, beautiful web-based diary application with rich text editing, folder management, and local storage. Features include TipTap editor, tag system, calendar view, multi-format export (Markdown/HTML/PDF/Word), and optional Supabase cloud sync.',
  projects_diary_app_tags: 'React 18, TypeScript, TipTap, Tailwind CSS, Vite, Supabase',
  projects_redbook_title: 'Redbook to Feishu',
  projects_redbook_description: 'Automatically saves Xiaohongshu (Little Red Book) post links to Feishu Base (multidimensional table). Bypasses Xiaohongshu\'s anti-scraping by manually handling image uploads. Integrates DeepSeek API for accurate product type classification. Maintains a complete history of all uploaded links.',
  projects_redbook_tags: 'Python, Feishu API, DeepSeek API, Web Scraping',
  about_title: 'About Me',
  about_journey: 'My Journey',
  about_bio1: 'I\'m currently studying Industrial Design at Zhejiang University, but my passion lies at the intersection of design, technology, and AI.',
  about_bio2: 'As an AIPM (AI Product Manager) learner, I\'m exploring how to leverage AI to create more intuitive and intelligent user experiences. My background in design gives me a unique perspective on product thinking.',
  about_bio3: 'Vibe Coding is my way of experimenting — rapidly prototyping ideas using AI tools, turning concepts into reality with minimal friction. This portfolio showcases some of those experiments.',
  about_focus: 'Focus',
  about_focus_areas: 'Design Thinking, AI Product Strategy, Rapid Prototyping, User Experience, LLM Applications',
  contact_title: 'Let\'s Connect',
  contact_description: 'Always open to discussing AI, design, and innovative product ideas. Feel free to reach out!',
  contact_email: 'wyc1186164839@gmail.com',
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
  projects_description: '一系列 Vibe Coding 实验，探索 AI、设计与产品思维的交叉领域。',
  projects_diary_app_title: '日记应用',
  projects_diary_app_description: '功能强大、美观易用的Web端日记应用，支持富文本编辑、文件夹管理和本地存储。包含 TipTap 编辑器、标签系统、日历视图、多格式导出（Markdown/HTML/PDF/Word）和可选的 Supabase 云同步功能。',
  projects_diary_app_tags: 'React 18, TypeScript, TipTap, Tailwind CSS, Vite, Supabase',
  projects_redbook_title: '小红书转飞书',
  projects_redbook_description: '自动将小红书帖子链接保存到飞书多维表格。通过手动处理图片上传来绕过小红书的反爬机制。集成 DeepSeek API 实现准确的产品类型分类。维护所有上传链接的完整历史记录。',
  projects_redbook_tags: 'Python, 飞书 API, DeepSeek API, 网络爬虫',
  about_title: '关于我',
  about_journey: '我的经历',
  about_bio1: '我目前在浙江大学学习工业设计，但我的热情在于设计、技术和AI的交叉领域。',
  about_bio2: '作为一名 AI产品经理学习者，我正在探索如何利用 AI 创造更直观、更智能的用户体验。我的设计背景为产品思维提供了独特的视角。',
  about_bio3: 'Vibe Coding 是我的实验方式 —— 使用 AI 工具快速原型化想法，以最小的摩擦将概念转化为现实。这个作品集展示了其中一些实验。',
  about_focus: '专注领域',
  about_focus_areas: '设计思维, AI产品策略, 快速原型开发, 用户体验, LLM 应用',
  contact_title: '联系我',
  contact_description: '随时欢迎讨论 AI、设计和创新产品理念。请随时联系我！',
  contact_email: 'wyc1186164839@gmail.com',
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
  
  return createIntl({
    locale,
    messages
  } as IntlConfig<Messages>);
}
