import { contactProfile, socialLinks } from "@/content/contact";
import { assetPath } from "@/lib/asset";
import type { Lang, T } from "@/lib/lang";

const W = 1200;
const H = 680;
const SCALE = 2;

const SERIF = '"Fraunces Variable", "Noto Serif SC", "Songti SC", "STSong", Georgia, serif';
const SANS = '"Plus Jakarta Sans Variable", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
const MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Draws the contact card (name, role, email, WeChat, both QR codes) as a PNG and downloads it. */
export async function downloadContactCardImage(lang: Lang): Promise<void> {
  const pick = (v: T) => v[lang];
  const [logo, wechatQr, xhsQr] = await Promise.all([
    loadImage(assetPath("/images/logo.png")),
    loadImage(assetPath(contactProfile.wechatQr)),
    loadImage(assetPath(contactProfile.xiaohongshuQr)),
  ]);
  await document.fonts.ready;

  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("Canvas 2D unavailable");
  g.scale(SCALE, SCALE);

  g.fillStyle = "#fffdf8";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "#dfd2bc";
  g.lineWidth = 2;
  roundRect(g, 24, 24, W - 48, H - 48, 28);
  g.stroke();
  g.fillStyle = "#c13b2a";
  g.fillRect(24 + 28, 24, 120, 6);

  // Left: identity and contact lines
  const left = 88;
  g.drawImage(logo, left, 92, 84, 84);
  g.fillStyle = "#1c1814";
  g.font = `600 52px ${SERIF}`;
  g.textBaseline = "alphabetic";
  g.fillText(pick(contactProfile.name), left + 108, 142);
  g.fillStyle = "#6d6254";
  g.font = `400 24px ${SANS}`;
  g.fillText(pick(contactProfile.role), left + 110, 178);

  const rows: [string, string][] = [
    [pick({ zh: "邮箱", en: "Email" }), contactProfile.email],
    [pick({ zh: "微信", en: "WeChat" }), contactProfile.wechatId],
    [pick({ zh: "网站", en: "Website" }), contactProfile.website.replace(/^https?:\/\//, "")],
    ["GitHub", (socialLinks.find((s) => s.id === "github")?.href ?? "").replace(/^https?:\/\//, "")],
  ];
  let y = 268;
  for (const [label, value] of rows) {
    g.fillStyle = "#857765";
    g.font = `400 20px ${SANS}`;
    g.fillText(label, left, y);
    g.fillStyle = "#1c1814";
    g.font = `500 26px ${MONO}`;
    g.fillText(value, left, y + 36);
    y += 88;
  }

  // Right: two QR codes with captions
  const qrSize = 196;
  const qrTop = 170;
  const qrs: [HTMLImageElement, string][] = [
    [wechatQr, pick({ zh: "微信", en: "WeChat" })],
    [xhsQr, pick({ zh: "小红书", en: "Xiaohongshu" })],
  ];
  qrs.forEach(([img, label], i) => {
    const x = W - 88 - qrSize * 2 - 36 + i * (qrSize + 36);
    g.fillStyle = "#faf6ee";
    g.strokeStyle = "#ece2d0";
    roundRect(g, x - 14, qrTop - 14, qrSize + 28, qrSize + 72, 18);
    g.fill();
    g.stroke();
    g.fillStyle = "#ffffff";
    g.fillRect(x, qrTop, qrSize, qrSize);
    g.drawImage(img, x + 6, qrTop + 6, qrSize - 12, qrSize - 12);
    g.fillStyle = "#3d342a";
    g.font = `500 22px ${SANS}`;
    g.textAlign = "center";
    g.fillText(label, x + qrSize / 2, qrTop + qrSize + 40);
    g.textAlign = "left";
  });

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("PNG encoding failed");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = pick({ zh: "王愉超-名片.png", en: "Wang-Yuchao-card.png" });
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
