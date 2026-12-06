// Excerpts and a slide from the same demo lesson as the editor screenshot.
export const fluentFlowDemo = {
  heading: { zh: "试一下笔记跟随", en: "Try following along with the notes" },
  instruction: {
    zh: "《遗忘曲线与间隔复习》片段。点时间戳，看看这段原话对应哪一节笔记。",
    en: "From a demo lesson on the forgetting curve. Pick a timestamp to see the matching passage in the notes.",
  },
  moments: [
    {
      time: "00:17",
      heading: { zh: "怎么测遗忘", en: "Measuring forgetting" },
      transcript: {
        zh: "隔一段时间再重新背一遍，记下来第二次比第一次省了多少工夫。",
        en: "After some time, memorize it again and record how much effort you saved the second time around.",
      },
      note: {
        zh: "艾宾浩斯用「节省法」测遗忘。重学时省下的工夫越多，说明还记得越多。",
        en: "Ebbinghaus used the savings method. The less effort relearning takes, the more you retained.",
      },
    },
    {
      time: "00:34",
      heading: { zh: "看遗忘曲线", en: "Reading the curve" },
      transcript: {
        zh: "大家看这张图。横轴是隔了多久，纵轴是重新背的时候省下的工夫。",
        en: "Look at this graph. The horizontal axis shows how much time passed. The vertical axis shows the effort saved when memorizing it again.",
      },
      note: {
        zh: "头一天曲线掉得最快，过了头几天就逐渐变平。",
        en: "The curve drops fastest on the first day, then flattens out after the first few days.",
      },
      image: {
        src: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images/fluentflow-forgetting-curve.webp`,
        caption: {
          zh: "课件中的遗忘曲线，重学节省的工夫从 20 分钟后的约 58% 降到 31 天后的约 21%。",
          en: "The lesson slide shows savings falling from about 58% after 20 minutes to 21% after 31 days.",
        },
      },
    },
    {
      time: "01:03",
      heading: { zh: "怎么安排复习", en: "Spacing out reviews" },
      transcript: {
        zh: "同样是复习三次，一种是考试前一晚连着看三遍，另一种是隔开几天各看一遍。",
        en: "You can review three times the evening before an exam, or spread those same three reviews out over several days.",
      },
      note: {
        zh: "复习次数一样，隔开几天复习比集中复习记得更久。这叫间隔效应。",
        en: "With the same number of reviews, spacing them out helps you remember longer. This is the spacing effect.",
      },
    },
  ],
};
