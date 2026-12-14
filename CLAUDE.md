# Self-Web 个人网站

- 目的：让点进来的人了解王愉超是一个什么样的人，不只是简历页。
- 线上：`https://yuchao.tech`、`https://self-web-omega.vercel.app`（部署前必须经他同意；`GITHUB_ACTIONS=true` 时走 `/Self-Web` basePath）。
- 路由（Next.js 静态导出 `output: "export"`，全站字体自托管、零外部字体请求）：
  - `/`：3D 章鱼烧摊首屏（`Stall3D` + Blender `octopus-chef.glb` / `takoyaki-balls.glb` / `guest-notebook.glb`，板前视角可点开双页留言本写字涂鸦，Web Audio 昼夜 BGM，无 WebGL 回退 `StallFallback`）。
  - `/resume`：王愉超的简历。
  - `/p/<slug>`：实习与作品详情页（`skardi`、`fluentflow`、`glimmer`、`agent-workspace`、`panda-wiki`；`charity: true` 的条目在首屏标「公益项目」）。
  - `/play/gacha.html`：首页彩蛋，抖音扭蛋 EDC 卡片的静态拷贝（`scripts/sync-gacha.sh` 从原型目录同步，three 0.160.1 放在 `public/play/vendor/three`，不走 Next 路由）。原型只有中文，英文由本仓库的 `public/play/gacha-i18n.js` 在 `localStorage.lang` 为 `en` 时逐条替换；原型加了新的界面文字，就在那份词表里补英文；扭蛋机模型贴图里的三块中文牌子换成 `models-gacha/gacha-machine-en.jpg`，同步来新模型后跑 `scripts/make-gacha-sign-en.py` 重做。
  - `/story`：王愉超的成长与做产品的故事（3D 深夜长街漫游 + 时间线暖纸阅读页，含悬浮/轻点附注及作品直链）。

## Where things are decided

| 概念 | 唯一权威位置 |
|---|---|
| 静态资源路径前缀（`NEXT_PUBLIC_BASE_PATH`） | `src/lib/asset.ts` |
| 联系邮箱、微信号、二维码、社交链接 | `src/content/contact.ts` |
| 简历条目、教育、技能、项目正文与时间轴 | `src/content/resume.ts` |
| 「我的故事」双语正文、5 幕定稿摘要与附注 | `src/content/story.ts` |
| 「我的故事」3D 分幕空间、各幕在同一世界里的位置、章节交界的推近切换（STORY_FLIGHTS）、氛围色温、镜头关键帧、滚动跳过的童年小故事区间与故事卡对应场景、滚动到场景进度的映射（文字完整显示段占更长滚动） | `src/components/story3d/config.ts` |
| 3D 场景尺寸、配色、作品口味配色与镜头参数；摊位正面作品牌轮播的海报顺序和切换节奏（`worksPosters`，第一张是占位图里那张） | `src/components/stall3d/config.ts` |
| 首页彩蛋：帘子变电子屏的概率、游戏地址、全息丸子位置（`egg`） | `src/components/stall3d/config.ts` |
| 页面字体：中文用 Noto Serif SC / Plus Jakarta Sans，英文模式（`html[data-lang="en"]`）全站换 Literata | `src/app/globals.css` |
| 中英双语状态（`localStorage.lang`）与切换 | `src/lib/lang.tsx` |
| 全局 Web Audio 合成 BGM 与音效 | `src/lib/audio.tsx` |
| 减弱动效监听 | `src/lib/reducedMotion.ts` |
| 首屏导航菜单、铁板槽位与共用头尾/作品浮卡 | `src/components/stall-shared.tsx` |
| 两处留言的提交结果与待审提示 | `src/lib/commentStatus.ts` |
| 留言分流与飞书通知 | `services/comments/index.cjs` 保留 Waline 防刷，普通留言直接公开，反垃圾命中或含多个链接的留言待审。`feishu.cjs` 在保存后通知私有群。独立部署 self-web-comments，先在该目录跑 `node --test *.test.cjs`，不发线上测试留言 |
| 首页留言本双页弹窗、调色板涂鸦与矢量编解码（与 `/story` 共用留言路径） | `src/components/GuestCord.tsx`、`src/lib/guestDoodle.ts` |
| 简历与详情页共用暖纸顶栏外壳 | `src/components/ReadingShell.tsx` |

## 设计约束（Linear / Apple Notes 极简原则）

- **不写废话**：界面上不放标语、操作提示、数字编号、冗余分类/技术标签或重复链接；需要提示的地方直接改布局或控件本身，让页面一眼自明。
- **不堆装饰**：不引入重型第三方动画库（无 `framer-motion` / `lenis` / `react-intl` / `motion/` 组件），不叠双层边框或噪点遮罩。
- **单一数据源**：邮箱、路径前缀、口味映射、文案均只在一处维护，不跨文件复制。
- **中英双语**：所有对客文案使用 `{ zh, en }`，新改内容两侧同步。
- **双语要测切换**：改字体、招牌、画在画布上的字这类随语言变的东西，除了直接用英文打开，还要先中文打开再点 EN 切过去看一次（2026-12-10 招牌字体只在切换后退回衬线字，直接英文打开测不出来）。
- **不公开私人信息**：不放手机号、Skardi 内部评测数字、真实用户隐私截图或私有仓库路径；`docs/` 与 `private/` 不入库。

## 访客路径

- 首页同一标签页首次显示「王愉超 / 章鱼烧」，点击跳过或自动淡出，摊位同步加载。弱网下在 React 接管前也要能跳过。名字、花名和菜单共用招牌字库。
- 「看看作品」进入板前。项目名直接到详情，触屏点丸子仍先看浮卡。浏览器返回和详情页「回到摊子」都要回到离开时的视角。菜单「留言」和桌面笔记本打开同一个留言本，简历保留底部和招牌入口。
- 故事开头能选成长短片或直接读故事。直读跳过镜头平滑过渡，检查没有下载第三至第五幕模型。正常观看时提前一幕加载下一间房，减弱动效时直接显示文字。
- 对比原版和新版时，先在相同手机视口、同网速、冷缓存下核对首屏等待，再实际点开作品、留言和文字故事。按访客体验决定取舍。

## 首屏加载（手机首次打开）

- three.js / R3F 只能在 `stall3d/Scene` 动态加载的那一包里：`Stall3D.tsx` 及首屏外壳只用 `import type` 引 three，纯数值函数放 `stall3d/config.ts`。
- 首页用内联 `dynamic(() => import("./Scene"))` 让 Next 在导出的 HTML 里预加载场景脚本。WebGL 仍在浏览器里启动。首屏只等章鱼和丸子，其他摆件单独加载。
- `src/app/models/[file]/route.ts` 在构建时给 `src/components/stall3d/models.ts` 列出的模型生成 gzip 副本，保留原 GLB 供浏览器回退。构建后跑 `npm run verify` 核对解压内容和体积。验收用冷缓存对比同一网速下占位图下载完成和开始淡出的时间，画布节点出现时可能还没有画面。
- BGM 在访客第一次点按之前不创建 `Audio`、不请求音乐文件（`src/lib/audio.tsx`），否则会和 3D 模型抢手机带宽。
- BGM 用 AAC `.m4a`（72kbps、44.1kHz、faststart），换曲时从原始文件转：`ffmpeg -i <原始> -vn -c:a aac_at -aac_at_mode cvbr -b:a 72k -ar 44100 -movflags +faststart public/audio/<名>.m4a`。
- Blender 导出的 GLB 提交前跑 `scripts/compress-models.sh`（meshopt 压缩）。
- 招牌毛笔字只含用到的字：改中文招牌文字后跑 `scripts/subset-sign-font.sh "<全部招牌汉字>"`。
- 首屏占位图 `src/components/stall3d/posters/*.webp` 是 3D 场景加载前先显示的截图：改了首屏里看得见的东西（构图、镜头、招牌、菜单板、摊位部件）就重拍昼夜 × 手机电脑四张，否则加载完会看到东西突然冒出来或跳位（2026-12-10 菜单板挪位后没重拍，手机首屏先显示没有菜单的旧图）。拍法：临时副本里去掉 `CelestialBody`（月亮太阳位置随时间变，不进占位图），`egg.screenChance` 设 0（占位图里是布帘，电子屏是随机彩蛋），`worksPosters.holdSec` 设很大（作品牌停在第一张，不轮播），中文模式，只露出 canvas，手机 370×800、电脑 1120×700 按 2 倍像素截，再 `cwebp -q 72 -resize` 成 540×1168 和 1280×800。

## 验证命令

改动完成后按顺序跑通：

```sh
npx tsc --noEmit --incremental false
npm run lint
npm run build
npm run verify
```

静态导出后用 `npx serve out` 验证 `out/`（勿用 `python -m http.server`，字体请求并发会卡住 hydration）。
