# Self-Web 个人网站

- 目的：让点进来的人了解王愉超是一个什么样的人，不只是求职用的简历页。
- 线上：https://yuchao.tech 、https://self-web-omega.vercel.app （Vercel 项目 self-web，`vercel --prod --yes` 部署；部署要他点头）。国内走免备案边缘托管。
- 页面：
  - `/` 章鱼烧摊首屏（`src/components/stall3d/Stall3D.tsx` 3D 场景为主，不支持 WebGL 时回退到 `src/components/Stall.tsx`）：招牌进简历，菜单板可点「简历 / 联系我」，底部提供「拉近到板前」特写视角（双排 10 孔铁板最多放 9 个作品）和「直接看简历」。全局昼夜轻音乐 BGM 与音效默认关闭，由 `src/lib/audio.tsx` 用 Web Audio 现场合成并在切页间保持播放（设 `NEXT_PUBLIC_BGM_URL` 或换入 `public/audio/bgm.mp3` 即可切换音频）。
  - `/resume`（`Resume.tsx`）：照 lawted.tech/resume 的版式；有详情页的条目悬停时鼠标旁弹预览卡，触屏上预览文字直接显示在条目下。
  - `/p/<slug>`：项目和实习详情页。
  - `/story`：第一版的一屏一句滚动故事（`Story.tsx`、`Works.tsx`），文案在 `src/content/story.ts`，文字还要改。
- 简历、项目正文和迭代轴在 `src/content/resume.ts`，段落里的 `**重点**` 显示为划线。FluentFlow 的长录屏笔记原理图、Glimmer 的待办结转图、Skardi 的每日简报对比图和 Agent workspace 的系统运转图分别在 `NoteGenerationDiagram.tsx`、`TaskCarryoverDiagram.tsx`、`DailyBriefDiagram.tsx` 和 `AgentSystemDiagram.tsx`。简历来源是他的一页简历和 `~/Projects/my-ai-memory/USER-详细.md`；手机号和 Skardi 内部评测数字有意不放（页面公开）。
- 首屏定过的事：主题章鱼烧摊（他选）；铁栏门、卷帘铁门这类意象不用（陌生人会读成监狱或关门）；第一版用 2D 矢量画加动画，3D 和拖拽下单留第二版。参考清单在 `~/Projects/my-ai-memory/memory/topics/个人网站-参考-章鱼烧摊.md`。
- 坑：Framer Motion 的 `animate` 会接管元素的 transform，Tailwind 的 `-translate-*` 放在同一个元素上会失效，居中要放外层；嵌套 SVG 组上 `motion.g` 的 animate 没生效，章鱼烧浮起改用 CSS transition。
- 技术：Next.js 静态导出（`output: "export"`），字体用 next/font 自托管，别换成 Google Fonts 外链（国内打不开）。
- 设计参考：lawted.tech，拆解在 `~/Projects/my-ai-memory/memory/topics/个人网站-参考-lawted.md`。只学做法，不照搬代码、文案、素材。
- 验证：`npm run build` 后用 `npx serve out` 看 `out/`（python 的 http.server 扛不住上百个字体分片请求，页面会不 hydrate）。手机宽度用浏览器设备模拟看。
- 中英双语：文案写成 `{zh, en}`，`useLang()` 取当前语言，右上角按钮切换，存在 localStorage 的 `lang`。新加文案两种都写。
- 章鱼烧这个词只留在招牌、铁板上的章鱼烧（作品）和简历个人信息「花名」一处（2026-12-07 把原副标题挪进个人信息）。视觉改动按他说的做，没说清改哪几处先问。
- 作品配图在 `public/images/`，`resume.ts` 的 `image` 同时用于简历预览和详情页，`detail[].image` 用于对应小节。图片地址经 `img()` 加 GitHub Pages 的路径前缀。截图不能露出私人内容：Glimmer 使用本机空实例里的示例日记，FluentFlow 使用演示课的转写与图文笔记，以及示例处理记录中的剪辑报告。Agent workspace 使用代码绘制的 `AgentSystemDiagram.tsx` 系统运转图，不露私有仓库和内部路径。
- 手机上菜单板在屏幕外，「我的故事」「联系我」在底部重复了一份；点击「联系我」打开交互名片弹窗（`ContactCardModal.tsx`，联系方式、微信号及微信/小红书二维码在 `src/content/contact.ts`，访问 `/#contact` 也会直接打开）。触屏点章鱼烧第一下出标签、第二下才进（Chromium 点一下会先触发鼠标进入，所以用单独的 `armed` 记）。
- 还没做：域名 `yuchao.tech`（已接入 EdgeOne Makers 免备案托管，待生效复核）、真机和 Safari 上看一遍、AI 心路历程板块。`.github/workflows/deploy.yml` 是旧的 GitHub Pages 部署，还在跑。
