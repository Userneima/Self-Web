# Self-Web 个人网站

- 目的：让点进来的人了解王愉超是一个什么样的人，不是简历。首页是一屏一句的滚动故事，后面是自己做的产品和联系方式。
- 线上：https://self-web-omega.vercel.app （Vercel 项目 self-web，`vercel --prod --yes` 部署；部署要他点头）。国内访问稳定性没实测，域名还没买。
- 文案都在 `src/content/story.ts`，改字只改这里。文案来源是 `~/Projects/my-ai-memory/memory/topics/自我认识-一页草稿.md`，以他本人语气为准，起稿照 outbound-writing skill 交网页版 Gemini。
- 代码：`src/components/Story.tsx`（滚动淡入淡出、上下黑边、英文字幕、按章节换底色）、`Works.tsx`、`SmoothScroll.tsx`（Lenis）。Next.js 静态导出（`output: "export"`），字体用 next/font 自托管，别换成 Google Fonts 外链（国内打不开）。
- 设计参考：lawted.tech，拆解在 `~/Projects/my-ai-memory/memory/topics/个人网站-参考-lawted.md`。只学做法，不照搬代码、文案、素材。
- 验证：`npm run build` 后用并发能力够的静态服务器看 `out/`（`npx serve out`；python 的 http.server 扛不住上百个字体分片请求，页面会不 hydrate）。手机宽度用浏览器设备模拟看，Chrome 无头模式窗口最窄只有 500 左右，390 截图不准。
- 还没做：3D 场景、音效、作品配图、域名。`.github/workflows/deploy.yml` 是旧的 GitHub Pages 部署，还在跑。

- 首屏主题（2026-12-05 他定）：章鱼烧摊子，点进去是简历页。简历页照 lawted.tech/resume 的版式，悬停某段弹出预览，点进项目页。滚动故事版暂留，简历页做好后替换首页。
