import type { T } from "@/lib/lang";

export type SocialId = "xiaohongshu" | "github" | "linkedin";

export type SocialLink = {
  id: SocialId;
  label: T;
  href: string;
};

export const contactEmail = "wyc1186164839@gmail.com";

export const socialLinks: SocialLink[] = [
  {
    id: "xiaohongshu",
    label: { zh: "小红书", en: "Xiaohongshu" },
    href: "https://www.xiaohongshu.com/user/profile/611a5a3f0000000001003361",
  },
  {
    id: "github",
    label: { zh: "GitHub", en: "GitHub" },
    href: "https://github.com/Userneima",
  },
  {
    id: "linkedin",
    label: { zh: "LinkedIn", en: "LinkedIn" },
    href: "https://www.linkedin.com/in/%E6%84%89%E8%B6%85-%E7%8E%8B-0041073a2/",
  },
];

export type ContactProfile = {
  name: T;
  role: T;
  email: string;
  wechatId: string;
  wechatQr: string;
  xiaohongshuQr: string;
  website: string;
};

export const contactProfile: ContactProfile = {
  name: { zh: "王愉超", en: "Wang Yuchao" },
  role: { zh: "AI 产品经理 · 杭州", en: "AI Product Manager · Hangzhou" },
  email: contactEmail,
  wechatId: "Mixwyc",
  wechatQr: "/images/wechat-qr.png",
  xiaohongshuQr: "/images/xiaohongshu-qr.jpg",
  website: "https://yuchao.tech",
};

/** Generate a standards-compliant CRLF vCard 3.0 payload for "Save contact". */
export function buildVCard(): string {
  const github = socialLinks.find((s) => s.id === "github")?.href;
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "FN:王愉超 (Wang Yuchao)",
    "N:王;愉超;;;",
    "NICKNAME:章鱼烧",
    "TITLE:AI Product Manager",
    `EMAIL;TYPE=INTERNET:${contactProfile.email}`,
    ...(contactProfile.wechatId ? [`X-SOCIALPROFILE;TYPE=wechat:${contactProfile.wechatId}`] : []),
    "ADR;TYPE=HOME:;;;Hangzhou;;;China",
    `URL:${contactProfile.website}`,
    ...(github ? [`URL;TYPE=GitHub:${github}`] : []),
    "END:VCARD",
  ];
  return lines.join("\r\n") + "\r\n";
}
