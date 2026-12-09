import type { T } from "@/lib/lang";

export type StoryRun =
  | string
  | { text: string; note: string }
  | { text: string; href: string };

export type StorySceneId =
  | "childhood"
  | "hometown"
  | "highschool"
  | "undergrad"
  | "grad";

export type StoryAccessory = {
  id: string;
  label: T;
  tag: T;
  title: T;
  paragraphs: { zh: StoryRun[]; en: StoryRun[] }[];
};

export type StorySection = {
  id: StorySceneId;
  year: T;
  shortLabel: T;
  title: T;
  paragraphs: { zh: StoryRun[]; en: StoryRun[] }[];
  accessories?: StoryAccessory[];
};

export const storyMeta: {
  title: T;
  lead: { zh: StoryRun[]; en: StoryRun[] };
} = {
  title: { zh: "我的故事", en: "My story" },
  lead: {
    zh: ["我叫王愉超，你也可以叫我", { text: "章鱼烧", note: "谐音" }, "。"],
    en: [
      "I'm Wang Yuchao, though you can also call me ",
      { text: "Takoyaki", note: "A pun on my Chinese name" },
      ".",
    ],
  },
};

export const storySections: StorySection[] = [
  {
    id: "childhood",
    year: { zh: "2003–2009", en: "2003–2009" },
    shortLabel: { zh: "石家庄", en: "Shijiazhuang" },
    title: { zh: "石家庄的工业大院", en: "Industrial Courtyard in Shijiazhuang" },
    paragraphs: [
      {
        zh: [
          "故事的开始，是在石家庄租满各色小作坊的工业大院，父母常年在外打工，便把我交给了做布的爷爷奶奶。",
        ],
        en: [
          "My story starts in Shijiazhuang, inside an industrial courtyard packed with all kinds of small workshops. My parents worked away from home year-round, so they left me with my grandparents, who ran a fabric workshop there.",
        ],
      },
      {
        zh: [
          "印象最深刻的就是院子中间的废品回收站，我经常和院里的其他朋友一起在里面淘千奇百怪的东西，说是朋友，但他们大部分都比我大很多，从小学到大学，",
          { text: "唯独没有幼儿园的", note: "我嫌他们都没开智" },
          "。他们教我下象棋、搓泡沫小船……",
        ],
        en: [
          "What stuck with me most was the scrap yard right in the middle of the courtyard. I used to rummage through it with the other kids for all sorts of strange finds. I say kids, though almost all of them were much older than me, from elementary school all the way up to college, with ",
          {
            text: "no kindergarteners at all",
            note: "I felt they hadn't quite woken up to the world yet",
          },
          ". They taught me Chinese chess and how to build little foam boats.",
        ],
      },
      {
        zh: [
          "有次他们去买零食，分了我一包五毛钱叫「肉骨头」的膨化零食，我当时对它的美味惊为天人，但一个幼儿园小孩哪来的钱买，于是我就想到了可以捡瓶子和瓶盖去买，当时我攒了好几天，赚到几块钱吃了个爽。",
        ],
        en: [
          "One day they bought snacks and shared a fifty-cent bag of puffed snacks called \"Meat Bone\" with me. I was blown away by how good it tasted, though a kindergartener obviously had no pocket money. So I figured out I could collect bottles and bottle caps to sell. I saved up for a few days, made a couple of yuan, and feasted.",
        ],
      },
      {
        zh: [
          "在幼儿园也发生过很多趣事，那时我有一个兄弟，他能侧翻从教室这头翻到另一头，还常年像蜡笔小新里面的阿呆一样挂着鼻涕，大冬天还穿得很少，运动完脑袋都会冒热气，印象最深刻的画面就是他单膝跪地抱拳叫我大哥。",
        ],
        en: [
          "Kindergarten had plenty of wild moments too. I had a buddy who could cartwheel from one end of the classroom to the other, wore a permanent runny nose just like Bo-chan from Crayon Shin-chan, and barely dressed for deep winter; steam would literally rise off his head after running around. One image still stands out: him dropping to one knee, cupping his fists, and calling me big brother.",
        ],
      },
      {
        zh: [
          "同时很戏剧性的是，我还有一个「仇人」，是班上一个女同学，当时不知道起了什么争执，她说她要放她家的狼狗过来咬我，我之前去过她家，所以知道她爸养了很多狼狗，一墙高的笼子全是狼狗，当时就在心里默想，长大之后一定要回来报仇，会永远记得这件事，没想到当时小孩的戏言居然真的记到了现在。",
        ],
        en: [
          "On the flip side, I also had a \"rival\", a girl in my class. I don't even remember what started the argument, only that she threatened to sick her family's guard dogs on me. I had been to her house before and seen the wall-high cages stacked with German shepherds her dad kept. Right then I swore to myself I'd grow up and come back for payback, and that I'd remember it forever. Funny enough, a kid's passing vow really did stick all the way to today.",
        ],
      },
      {
        zh: [
          "那段时光算是我人生的一个锚点，时隔多年，种种画面还是非常清晰鲜明。",
        ],
        en: [
          "That stretch of time feels like an anchor in my life; years later, those scenes are still vivid.",
        ],
      },
    ],
    accessories: [
      {
        id: "scrap-friends",
        label: { zh: "废品站与大朋友", en: "Scrap Yard Friends" },
        tag: { zh: "象棋 · 泡沫船", en: "Chess · Boats" },
        title: { zh: "院子中间的废品回收站", en: "Older Friends in the Scrap Yard" },
        paragraphs: [
          {
            zh: [
              "印象最深刻的就是院子中间的废品回收站，我经常和院里的其他朋友一起在里面淘千奇百怪的东西，说是朋友，但他们大部分都比我大很多，从小学到大学，",
              { text: "唯独没有幼儿园的", note: "我嫌他们都没开智" },
              "。他们教我下象棋、搓泡沫小船……",
            ],
            en: [
              "What stuck with me most was the scrap yard right in the middle of the courtyard. I used to rummage through it with the other kids for all sorts of strange finds. I say kids, though almost all of them were much older than me, from elementary school all the way up to college, with ",
              {
                text: "no kindergarteners at all",
                note: "I felt they hadn't quite woken up to the world yet",
              },
              ". They taught me Chinese chess and how to build little foam boats.",
            ],
          },
        ],
      },
      {
        id: "meat-bone",
        label: { zh: "五毛「肉骨头」", en: "\"Meat Bone\" Snack" },
        tag: { zh: "瓶子 · 瓶盖", en: "Bottles & Caps" },
        title: { zh: "五毛钱的「肉骨头」", en: "Fifty-Cent \"Meat Bone\" Snacks" },
        paragraphs: [
          {
            zh: [
              "有次他们去买零食，分了我一包五毛钱叫「肉骨头」的膨化零食，我当时对它的美味惊为天人，但一个幼儿园小孩哪来的钱买，于是我就想到了可以捡瓶子和瓶盖去买，当时我攒了好几天，赚到几块钱吃了个爽。",
            ],
            en: [
              "One day they bought snacks and shared a fifty-cent bag of puffed snacks called \"Meat Bone\" with me. I was blown away by how good it tasted, though a kindergartener obviously had no pocket money. So I figured out I could collect bottles and bottle caps to sell. I saved up for a few days, made a couple of yuan, and feasted.",
            ],
          },
        ],
      },
      {
        id: "kindergarten-buddy",
        label: { zh: "幼儿园的兄弟", en: "My Kindergarten Buddy" },
        tag: { zh: "冬日冒热气", en: "Winter Steam" },
        title: { zh: "单膝抱拳叫我大哥的兄弟", en: "The Buddy Who Called Me Big Brother" },
        paragraphs: [
          {
            zh: [
              "在幼儿园也发生过很多趣事，那时我有一个兄弟，他能侧翻从教室这头翻到另一头，还常年像蜡笔小新里面的阿呆一样挂着鼻涕，大冬天还穿得很少，运动完脑袋都会冒热气，印象最深刻的画面就是他单膝跪地抱拳叫我大哥。",
            ],
            en: [
              "Kindergarten had plenty of wild moments too. I had a buddy who could cartwheel from one end of the classroom to the other, wore a permanent runny nose just like Bo-chan from Crayon Shin-chan, and barely dressed for deep winter; steam would literally rise off his head after running around. One image still stands out: him dropping to one knee, cupping his fists, and calling me big brother.",
            ],
          },
        ],
      },
      {
        id: "kindergarten-rival",
        label: { zh: "「仇人」家的狼狗笼", en: "My Rival's Dogs" },
        tag: { zh: "一墙高狗笼", en: "Guard Dogs" },
        title: { zh: "一墙高笼子的狼狗", en: "Wall-High Guard Dog Cages" },
        paragraphs: [
          {
            zh: [
              "同时很戏剧性的是，我还有一个「仇人」，是班上一个女同学，当时不知道起了什么争执，她说她要放她家的狼狗过来咬我，我之前去过她家，所以知道她爸养了很多狼狗，一墙高的笼子全是狼狗，当时就在心里默想，长大之后一定要回来报仇，会永远记得这件事，没想到当时小孩的戏言居然真的记到了现在。那段时光算是我人生的一个锚点，时隔多年，种种画面还是非常清晰鲜明。",
            ],
            en: [
              "On the flip side, I also had a \"rival\", a girl in my class. I don't even remember what started the argument, only that she threatened to sick her family's guard dogs on me. I had been to her house before and seen the wall-high cages stacked with German shepherds her dad kept. Right then I swore to myself I'd grow up and come back for payback, and that I'd remember it forever. Funny enough, a kid's passing vow really did stick all the way to today. That stretch of time feels like an anchor in my life; years later, those scenes are still vivid.",
            ],
          },
        ],
      },
      {
        id: "water-punishment",
        label: { zh: "奇葩的幼儿园惩罚", en: "A Strange Kindergarten Punishment" },
        tag: { zh: "罚喝水", en: "Water Penalty" },
        title: { zh: "奇葩的幼儿园惩罚", en: "A Strange Kindergarten Punishment" },
        paragraphs: [
          {
            zh: [
              "当时我的幼儿园有一个神奇的制度，就是上课不认真的话下课就罚你喝水。教室后面有几十桶桶装水，一到下课大家就站在后面一杯一杯的喝，很多人甚至喝吐了，但我从来没吐过。我后面也养成了一个不好的习惯，就是吃饭的时候也会喝水，特别容易噎到。",
            ],
            en: [
              "My kindergarten had a bizarre rule: if you didn't pay attention in class, you were made to drink water during the break. Dozens of big water jugs lined the back of the classroom, and as soon as class ended we'd stand back there drinking cup after cup. Plenty of kids drank until they threw up, but I never did. It did leave me with a bad habit, though: I drink water while I eat, which makes me choke easily.",
            ],
          },
        ],
      },
    ],
  },
  {
    id: "hometown",
    year: { zh: "2009–2018", en: "2009–2018" },
    shortLabel: { zh: "温州", en: "Wenzhou" },
    title: { zh: "回到温州，小学初中", en: "Back to Wenzhou: Primary & Middle School" },
    paragraphs: [
      {
        zh: [
          "上小学后我离开了石家庄，回到温州老家村里的学校。小学那几年，照顾我的人前后换了七八次，从退休老师、班主任，到亲戚、邻居，最后才是妈妈回来带我。",
        ],
        en: [
          "When elementary school started, I left Shijiazhuang and went back to a village school in my hometown of Wenzhou. Over those years, the person taking care of me changed seven or eight times: retired teachers, homeroom teachers, relatives, neighbors, until my mom finally came back to look after me.",
        ],
      },
      {
        zh: [
          "因为从小在这么多不同的环境里待过，我适应新地方非常快，带来的坏处也是我对一个地方不会有特别强的依赖。寄人篱下的我也很早懂得察言观色，对别人的想法和情绪建立了一种下意识的敏锐。",
        ],
        en: [
          "Growing up across so many different households made me adapt to new places very quickly, though the downside is that I rarely feel deeply attached to any single place. Living under other people's roofs also taught me early on to read the room, building an almost automatic sensitivity to what people around me are thinking and feeling.",
        ],
      },
      {
        zh: [
          "到了初中，那是我人生中最黑暗的时期，家庭变故叠加学校老师的针对，夜里我常被噩梦惊醒，梦到坠崖、被杀，上课也完全没法清醒，大脑昏昏沉沉，基本都在睡觉，学习成绩也位列末尾。关于当时我的很多记忆都已经缺失掉了，像是大脑开了保护机制，我能想起来的故事甚至没有幼儿园多。",
        ],
        en: [
          "Middle school was the darkest stretch of my life. Family turmoil piled on top of being singled out by a teacher at school. At night I kept waking up from nightmares about falling off cliffs or being killed; during the day I could barely stay awake in class, my head foggy, sleeping through most lessons, sitting near the bottom of the rankings. A lot of my memories from those years are simply gone, as if my brain switched on a defense mechanism. I can remember fewer stories from then than from kindergarten.",
        ],
      },
      {
        zh: [
          "回头看，那个时期彻底改变了我，我从一个非常活泼善于交谈的人变成了非常沉默寡言的人，我急迫地想脱离这个环境，寻求独立。",
        ],
        en: [
          "Looking back, that period changed me completely: I went from someone lively and talkative to someone deeply quiet, desperate to break out of that environment and stand on my own.",
        ],
      },
    ],
  },
  {
    id: "highschool",
    year: { zh: "2018–2021", en: "2018–2021" },
    shortLabel: { zh: "高中", en: "High School" },
    title: { zh: "高中，探索和转折", en: "High School: Exploration & Turning Point" },
    paragraphs: [
      {
        zh: [
          "高中我并没有考上县里最好的高中，但在这里我逐渐找回了自己的状态。从初中延续下来急于独立的念头，让我意识到一定要读好书，于是我放下了从五年级就开始学的素描，转头全心投入文化课。",
        ],
        en: [
          "I didn't test into the top high school in my county, yet that was where I slowly found my footing again. That urgency for independence from middle school made one thing clear: I had to do well academically. So I put down sketching, which I had practiced since fifth grade, and went all in on coursework.",
        ],
      },
      {
        zh: [
          "当时没人教「怎么学习」这件事本身，我就拿自己当实验体摸索，从非常精确地安排自己的时间表、到熬夜学习……很多方法验证没效果我就迅速抛弃，但可惜直到高三才摸索出一套适合自己的方法，最后高考去到了",
          { text: "浙江科技大学", note: "原浙江科技学院" },
          "工业设计专业。",
        ],
        en: [
          "Nobody teaches you how to learn, so I treated myself as a test subject. I tried hyper-precise schedules, staying up late, and plenty of other approaches, dropping anything fast the moment results showed it didn't work. It took until senior year to piece together a study system that truly fit me, and through the college entrance exam I ended up in Industrial Design at ",
          {
            text: "Zhejiang University of Science and Technology",
            note: "Formerly Zhejiang Institute of Science and Technology",
          },
          ".",
        ],
      },
      {
        zh: [
          "这个专业也是我自己选的，我喜欢逻辑性的分析，同时也想着工业设计以后可以求职交互设计，另外我有绘画基础，报这个专业可以利用起来。",
        ],
        en: [
          "I picked the major myself: I enjoy structured analysis, I figured industrial design could lead into interaction design jobs, and my drawing background wouldn't go to waste.",
        ],
      },
      {
        zh: [
          "高中给我留下最重要的东西其实就是这套学习方法和意识，后面也一直助力着我的成长。",
        ],
        en: [
          "The real gift from high school wasn't a test score, it was that habit of questioning and refining how I learn, which kept compounding afterward.",
        ],
      },
    ],
  },
  {
    id: "undergrad",
    year: { zh: "2021–2025", en: "2021–2025" },
    shortLabel: { zh: "大学", en: "Undergrad" },
    title: { zh: "本科，积蓄力量不断成长", en: "Undergrad: Building Strength & Growing" },
    paragraphs: [
      {
        zh: [
          "来到大学，我在大一就定下来一个原则，那就是学习四年后毕业了也不会被淘汰的东西。我第一个想到的就是英语，学好英语对于出国、求职都有帮助，也能帮我直接看全球的英文资料，于是背单词这件事就成了我四年断断续续但一直坚持在做的事情。",
        ],
        en: [
          "Starting freshman year, I set one rule for myself: invest in things that won't be obsolete by the time I graduate four years later. English came to mind first. Strong English helps with going abroad and finding jobs, and lets me read firsthand material from anywhere in the world, so memorizing vocabulary became something I kept coming back to across all four years.",
        ],
      },
      {
        zh: [
          "除此之外我还报名了绘画的线上辅导班，因为我觉得审美的培养是伴随一个人终身的，类似英语也是难以速成的事情，学好画画对我的专业课也有帮助，当时还想着是不是画得好了还能",
          { text: "接单赚钱", note: "后面发现投产比太低" },
          "。",
        ],
        en: [
          "Beyond that, I signed up for online illustration classes, because taste stays with you for life and, like English, can't be crammed overnight. Getting better at drawing also helped my studio courses, and part of me wondered if I could ",
          {
            text: "take commissions",
            note: "Turns out the time-to-return ratio was way too low",
          },
          " once I got good enough.",
        ],
      },
      {
        zh: [
          "直到大三我给六级刷分的时候注意到一个培训营，报名后只要六级过分数线就能奖钱，我感觉稳赚不亏就报名了，领钱的时候才发现这其实是考研机构的营销手段，我们聊了一通，自此考研这件事开始进入了我的认知。",
        ],
        en: [
          "That stayed the plan until junior year, when I was retaking CET-6 for a higher score and spotted a prep camp offering cash rewards if you passed a target mark. It sounded like a no-brainer, so I joined. Only when I went to claim the reward did I realize it was a grad-school prep agency's funnel. We got talking, and graduate school entered my radar for the first time.",
        ],
      },
      {
        zh: [
          "回去后我深入调研了一下，发现基本上所有的工业设计考研都会要求很多理论分析和背诵的部分，我不是很喜欢，但是浙大却独树一帜，注重学生的应用实操和逻辑分析思维，很对我的胃口。",
        ],
        en: [
          "Back in my dorm, I dug through the exam syllabi and noticed nearly every industrial design program demanded heavy theory memorization, which I really dislike. Zhejiang University stood apart, testing practical design application and analytical thinking instead, right up my alley.",
        ],
      },
      {
        zh: [
          "同时就算我考研没上岸其实也不影响我找工作，但更深一层的是我也想看看四年努力之后，我在同龄学生中究竟是一个什么水平，敢考浙大的我相信一定是在自己本校足够优秀的一批人，在辅导班中我还能向已经上岸的学长学姐请教方法，结交这么一群优秀的人本身对我来说就很有吸引力。",
        ],
        en: [
          "Even if I missed the cut, preparing wouldn't derail my job hunt; deeper down, I also wanted to measure where four years of effort put me among peers. Anyone aiming for ZJU was bound to be among the strongest students at their own school, and through the prep program I could learn directly from seniors who had already gotten in. Getting into that circle was magnetic on its own.",
        ],
      },
    ],
  },
  {
    id: "grad",
    year: { zh: "2025–至今", en: "2025–Present" },
    shortLabel: { zh: "研究生", en: "Grad School" },
    title: { zh: "研究生，AI 赋能，成长飞轮", en: "Grad School: AI & the Growth Flywheel" },
    paragraphs: [
      {
        zh: [
          "经历漫长的备考，尽人事听天命，可能当时的天命也站在我这边吧。25 年的考研英语一非常难，很多人总分很高但是被卡在了英语 50 分的单科线，我四年积累的英语没想到在这发力了。同时考研的专业二是手绘，我本科学习的绘画基础也用上了。复试要求的作品集则用上了我课程的项目作业以及毕设，课程上培养的汇报能力也在面试的时候用上了。",
        ],
        en: [
          "After months of grinding, you do everything in your hands and leave the rest to luck, and maybe luck leaned my way that year. The 2025 English I exam was brutal; plenty of high scorers got knocked out by the 50-point minimum cutoff, and the English I had quietly built over four years pulled me ahead. The second major exam was hand sketching, which tapped straight into my drawing practice. For the interview portfolio I used my coursework projects and graduation project, and all those class presentations paid off in the room.",
        ],
      },
      {
        zh: [
          "直到收到录取通知书的那一刻其实我都挺恍惚的，但因为早就想清楚了不同路线各自要怎么走，有一条中心主线一直很明确：相比课程本身，我更看重浙大能给我的平台、见识和周围的人，我在读研的核心也将是实习和自我提升。",
        ],
        en: [
          "When the admission letter arrived it honestly felt surreal, yet because I had mapped out my tracks well beforehand, one north star stayed clear: more than the classes themselves, what I value at ZJU is the platform, the broader perspective, and the people around me. My focus in grad school would be internships and leveling up.",
        ],
      },
      {
        zh: [
          "在研一的第一个寒假，我接触到了 ",
          { text: "agent", note: "指 Claude Code" },
          "，当时是抖音频繁刷到说这个有多强，我就弄了一个给自己写了个",
          { text: "日记软件", href: "/p/glimmer" },
          "。真的造出来的那一刻简直",
          { text: "惊为天人", note: "体验过的应该都懂" },
          "，那种快速的正反馈和想法落地的爽感让我欲罢不能，后来我又把考研以来啃长视频课的流程做成了开源工具 ",
          { text: "FluentFlow", href: "/p/fluentflow" },
          "。",
        ],
        en: [
          "During my first winter break in grad school, I ran into ",
          { text: "an agent", note: "Specifically Claude Code" },
          ". Clips about how capable it was kept showing up on my Douyin feed, so I tried it out and built ",
          { text: "a journaling app", href: "/p/glimmer" },
          " for myself. The moment it actually ran, it ",
          {
            text: "blew my mind",
            note: "Anyone who's felt that first moment knows what I mean",
          },
          ". That immediate feedback loop and seeing an idea turn real hooked me completely. Not long after, I turned my workflow for chewing through long lecture videos into an open-source tool called ",
          { text: "FluentFlow", href: "/p/fluentflow" },
          ".",
        ],
      },
      {
        zh: [
          "对于学习工具我向来是本着大力投资的心态，因为我知道肯定不亏，能给我带来的成长是难以估量的，因此订阅费也从 20 刀一路增长到 200 刀。我也正式进入了人生的快速增长期。",
        ],
        en: [
          "I've always believed in investing heavily in tools that accelerate learning because the compounding return is hard to overstate, so my AI subscriptions climbed from $20 a month all the way to $200. That was when my growth really shifted into high gear.",
        ],
      },
      {
        zh: [
          "寒假回来，我报名了浙大职协，既能够在这里认识更多优秀的人，也能够让我走出寝室出门社交，同时还能获取到最新的求职资讯。我还积极参加各类的 AI 线下活动，比如 WaytoAGI 的线下活动、抖音 AI 创变者挑战赛等等，把自己埋在 AI 的环境里，用他人丈量我的 AI 前沿程度。",
        ],
        en: [
          "Back on campus after winter break, I joined ZJU's career association to get out of the dorm, meet driven peers, and stay close to recruiting news. I also threw myself into offline AI events, from WaytoAGI meetups to the Douyin AI Creator Challenge, surrounding myself with practitioners to benchmark where I stood.",
        ],
      },
      {
        zh: [
          "7 月，我进入了 ",
          { text: "Skardi", href: "/p/skardi" },
          " 开始远程实习，负责开源和开发者方向。我虽然不是科班计算机出身，但我本科学过一点 Python 代码，也有技术的基础认知，我和 AI 一边做一边痛苦地学，但无疑成长也是飞速的，做调研分析、提 PR 写功能、写 skill 测评对照、多任务管理……",
        ],
        en: [
          "In July I started a remote internship at ",
          { text: "Skardi", href: "/p/skardi" },
          ", focusing on open source and developer growth. I don't have a formal CS degree, though I had picked up a bit of Python in college and understood the technical basics. Learning alongside AI while shipping real work was painful at times, yet the growth was undeniable: running user research, opening PRs to ship features, writing skill eval comparisons, juggling parallel tasks.",
        ],
      },
      {
        zh: [
          "同时我也在把自己当做一个产品去观察、拆解、迭代，优化学习方法，制作学习提效工具，搭建并迭代自己的 ",
          { text: "skill 系统与多 Agent 系统", href: "/p/agent-workspace" },
          "。",
        ],
        en: [
          "At the same time, I've been observing, dissecting, and iterating on myself as if I were a product: refining how I study, building personal tools, and evolving ",
          { text: "my own skill and multi-agent setup", href: "/p/agent-workspace" },
          ".",
        ],
      },
      {
        zh: [
          "理性之外我也会和朋友出门娱乐，玩桌游、徒步、聚餐、deep talk……我的 MBTI 是 INTP，这些体验会极大地帮我",
          { text: "补足我的反面", note: "理性之外、偏感性和社交的那一面" },
          "。我不希望自己被标签化，我过去的经历也不会令我标签化，只要我还在独立思考，我就有底气面对如今不断变化的外界。",
        ],
        en: [
          "Outside work and systems, I spend plenty of time out with friends, playing board games, hiking, sharing meals, and having deep talks. My MBTI is INTP, and those moments help ",
          {
            text: "balance out my opposite side",
            note: "The warmer, more social side outside pure analysis",
          },
          ". I don't want to be boxed into a label, and my past won't box me in either. As long as I keep thinking for myself, I have the footing to face whatever changes outside.",
        ],
      },
    ],
  },
];

/** Text of the floating childhood cards in the 3D courtyard (scene placement lives in story3d/config.ts). */
export const floatingMemoryCopy: Record<string, { stamp: T; title: T; body: { zh: StoryRun[]; en: StoryRun[] } }> = {
  fabrics: {
    stamp: {
      zh: "01 · 爷爷奶奶的做布作坊",
      en: "01 · The Fabric Workshop",
    },
    title: {
      zh: "租满小作坊的大院",
      en: "A Courtyard Packed With Workshops",
    },
    body: {
      zh: ["故事的开始，是在石家庄租满各色小作坊的工业大院，父母常年在外打工，便把我交给了做布的爷爷奶奶带。"],
      en: [
        "My story starts in Shijiazhuang, inside an industrial courtyard packed with all kinds of small workshops. My parents worked away from home year-round, so they left me to be raised by my grandparents, who made fabric there.",
      ],
    },
  },
  chess: {
    stamp: {
      zh: "02 · 院里的大朋友",
      en: "02 · Older Friends in the Yard",
    },
    title: {
      zh: "大院里面的玩伴",
      en: "Playmates in the Courtyard",
    },
    body: {
      zh: ["他们大部分年龄都比我大很多，范围从小学到大学。他们教我下象棋"],
      en: [
        "Most of them were much older than me, anywhere from elementary school to college. They taught me Chinese chess.",
      ],
    },
  },
  boat: {
    stamp: {
      zh: "03 · 钻进小门寻宝",
      en: "03 · Through the Small Gate",
    },
    title: {
      zh: "废品回收站与泡沫小船",
      en: "Foam Boats From the Scrap Yard",
    },
    body: {
      zh: ["印象最深刻的就是院子中间的废品回收站，我经常和院里的其他朋友一起在里面淘千奇百怪的东西，搓泡沫小船……"],
      en: [
        "What stuck with me most was the scrap yard right in the middle of the courtyard. I used to rummage through it with the other kids for all sorts of strange finds and build little foam boats.",
      ],
    },
  },
  snack: {
    stamp: {
      zh: "04 · 捡瓶子和瓶盖",
      en: "04 · Bottles & Crown Caps",
    },
    title: {
      zh: "五毛钱一包的「肉骨头」",
      en: "Fifty-Cent \"Meat Bone\" Snacks",
    },
    body: {
      zh: ["有次他们分了我一包五毛钱叫「肉骨头」的膨化零食，但一个幼儿园小孩哪来的钱买，我就想到了捡瓶子和瓶盖去买，攒了好几天赚到几块钱吃了个爽。"],
      en: [
        "One day they shared a fifty-cent bag of puffed snacks called \"Meat Bone\", though a kindergartener had no pocket money. So I collected bottles and bottle caps to sell, saved up for a few days, made a couple of yuan, and feasted.",
      ],
    },
  },
  kindergarten: {
    stamp: {
      zh: "05 · 幼儿园的兄弟",
      en: "05 · My Kindergarten Buddy",
    },
    title: {
      zh: "冒热气的兄弟",
      en: "A Steaming Buddy",
    },
    body: {
      zh: ["我的兄弟大冬天穿得很少，运动完脑袋都会冒热气，单膝跪地抱拳叫我大哥。"],
      en: [
        "My buddy barely dressed for deep winter, so steam rose off his head after running around, and he would drop to one knee, fists together, and call me big brother.",
      ],
    },
  },
  dogs: {
    stamp: {
      zh: "06 · 幼儿园的「仇人」",
      en: "06 · My Childhood Rival",
    },
    title: {
      zh: "「仇人」家的狼狗笼",
      en: "My Rival's Guard Dogs",
    },
    body: {
      zh: ["「仇人」说要放她家一墙高笼子的狼狗咬我，当年发誓长大回来报仇的话居然记到了现在。"],
      en: [
        "My rival threatened to loose her dad's wall-high cages of guard dogs on me, and the revenge I swore back then has stuck with me to this day.",
      ],
    },
  },
  water: {
    stamp: {
      zh: "07 · 幼儿园的罚喝水",
      en: "07 · The Water Penalty",
    },
    title: {
      zh: "奇葩的幼儿园惩罚",
      en: "A Strange Kindergarten Punishment",
    },
    body: {
      zh: ["上课不认真，下课就罚你喝水。教室后面有几十桶桶装水，很多人喝吐了，但我从来没吐过。"],
      en: [
        "Slack off in class and you were made to drink water at the break. Dozens of water jugs lined the back of the room; plenty of kids threw up, but I never did.",
      ],
    },
  },
};
