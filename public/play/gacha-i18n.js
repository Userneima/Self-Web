// English for the gacha game (a copy of the Douyin gacha EDC prototype, which stays
// Chinese). scripts/sync-gacha.sh loads this into public/play/gacha.html; it only
// runs when the site is in English (same rule as src/lib/lang.tsx: the saved choice,
// else English unless the browser language is Chinese). It swaps every
// Chinese text node and label for its English line here, including text the game
// writes later, so the prototype itself needs no changes. When the prototype gains
// new on-screen text, add its line below; anything missing simply stays Chinese.
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem("lang");
  } catch (e) {}
  var en = saved === "en" || (saved !== "zh" && !(navigator.language || "").toLowerCase().startsWith("zh"));
  if (!en) return;
  document.documentElement.lang = "en";

  // The machine's three signs (拧一下 / 出蛋啦 / 再来一次) are painted into the model's
  // texture; the page calls this hook once the model is in, and the English copy of
  // the texture (scripts/make-gacha-sign-en.py) replaces the Chinese one.
  var signs = new Image();
  signs.src = "./models-gacha/gacha-machine-en.jpg";
  window.gachaMachineLoaded = function (GM) {
    var swap = function () {
      GM.mats.forEach(function (m) {
        if (m.map) {
          m.map.image = signs;
          m.map.needsUpdate = true;
        }
      });
    };
    if (signs.complete && signs.naturalWidth) swap();
    else signs.addEventListener("load", swap, { once: true });
  };
  // English names run longer than the Chinese ones: let collection labels take two lines
  // instead of cutting them off.
  var css = document.createElement("style");
  css.textContent =
    "#dexGrid button b,#dexGrid button span{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:1.2}" +
    // The back link sits over the collection title (the Chinese title is fully under it);
    // the longer English title would peek out, so hide it the same way.
    "#dexPanel h2{visibility:hidden}";
  document.head.appendChild(css);

  var EN = {
    "扭蛋 EDC 原型 v3": "Gacha EDC",
    "点一下试玩": "Tap to play",
    "点任意一件直接试玩": "Tap any piece to play it",
    "回到小摊": "Stall",
    "图鉴": "Collection",
    "全部": "All",
    "返回": "Back",
    "上一件": "Previous",
    "下一件": "Next",
    "上一页": "Previous page",
    "下一页": "Next page",
    "再摸一件": "Draw another",
    "复位": "Reset",
    "继续拨": "Keep going",
    "转": "Spin",
    "咚": "Thunk",
    "横推": "Slide sideways",
    "竖推": "Slide up",
    "转着推": "Twist and push",
    "推牌以外": "Beyond sliders",
    "横着推竖着推随你所愿": "Slide it either way you like",
    "做对应的产品模型拓展图鉴": "More pieces will join the collection",
    "外形待做": "Shape coming soon",
    "光骨架": "Bare frame",
    "光骨架 · 照实物的外形还没做": "Bare frame · real-world shape not built yet",
    "只留和玩法有关的结构": "Only the parts that make it play",

    // Family and mechanism words, when the game shows them one at a time
    "推牌": "Slider",
    "旋钮": "Knob",
    "按键": "Button",
    "转子": "Rotor",
    "转盘": "Wheel",
    "转臂": "Arm",
    "三段磁吸": "Three magnetic steps",
    "无限位": "No stops",
    "单向棘轮": "One-way ratchet",
    "磁力段落": "Magnetic detents",
    "转环": "Spinner",
    "杠杆": "Lever",
    "骰子滚筒": "Dice drum",
    "双层轮盘": "Two-layer roulette",
    "磁力转币": "Magnetic coin",
    "翻面": "Flip over",
    "变形": "Transforming",

    // Rarity
    "普通": "Common",
    "稀有": "Rare",
    "传说": "Legendary",

    // Wear levels (PAT_NAME)
    "新品": "Brand new",
    "初盘": "Broken in",
    "包浆": "Patina",
    "盘满": "Fully worn",
    "盘满了！它是你的了": "Fully worn! It's yours now",
    "· 记过": "· saved",

    // Taps
    "点一下，一格一格咔": "Tap to click one notch at a time",
    "点一下，拧一格": "Tap to twist one notch",
    "点一下，拧它": "Tap to twist it",
    "点一下，拨它转": "Tap to flick it round",
    "点一下，按它": "Tap to press it",
    "点一下，换一种推法": "Tap to try another way to slide",
    "点一下，推它": "Tap to slide it",
    "点一下，摇骰子": "Tap to roll the dice",
    "点一下，甩一把": "Tap to flip it",
    "点一下，转一格": "Tap to turn one notch",
    "点一下，转起来": "Tap to spin it",
    "甲张开了": "The plates opened",
    "再快一点，甲会张开": "A bit faster and the plates open",
    "推到头了，再推往回走": "That's the end, push again to come back",

    // Families
    "推牌 · 三段磁吸": "Slider · three magnetic steps",
    "推牌 · 无限位": "Slider · no stops",
    "推牌 · 珠槽段落": "Slider · bead detents",
    "推牌 · 磁吸回弹": "Slider · magnetic spring-back",
    "指环": "Ring",
    "指环 · 单向棘轮": "Ring · one-way ratchet",
    "指环 · 磁力段落": "Ring · magnetic detents",
    "指环 · 转环": "Ring · spinner",
    "旋钮 · 磁力段落": "Knob · magnetic detents",
    "按键 · 杠杆": "Button · lever",
    "转子 · 骰子滚筒": "Rotor · dice drum",
    "转盘 · 双层轮盘": "Wheel · two-layer roulette",
    "转臂 · 单向棘轮": "Arm · one-way ratchet",
    "转臂 · 磁力转币": "Arm · magnetic coin",
    "甩牌 · 翻面": "Flipper · flip over",
    "陀螺 · 变形": "Top · transforming",
    "啪啪币": "Haptic coin",
    "轮盘": "Roulette",
    "骰子": "Dice",
    "陀螺": "Top",
    "甩牌": "Flipper",

    // Piece names
    "变形陀螺": "Transforming top",
    "古铜斜纹": "Bronze twill",
    "多巴胺夹心": "Dopamine sandwich",
    "多巴胺撞色": "Dopamine colour-block",
    "大满贯": "Jackpot",
    "大马士革斜纹": "Damascus twill",
    "大马士革棘轮戒": "Damascus ratchet ring",
    "嘉年华轮盘": "Carnival wheel",
    "全钛同心": "All-titanium rings",
    "无限位双板": "No-stop twin plates",
    "橘色刻度": "Orange scale",
    "烟灰透明": "Smoke clear",
    "烧钛同心": "Flamed titanium rings",
    "烧钛虹彩": "Flamed titanium rainbow",
    "珠槽段落": "Bead detents",
    "琥珀卵石": "Amber pebble",
    "琥珀珠槽": "Amber bead track",
    "电报夹": "Telegraph key",
    "白珠方阵": "White bead grid",
    "矮框": "Low frame",
    "高框": "Tall frame",
    "磁吸回弹": "Magnetic spring-back",
    "紫铜段落指环": "Copper detent ring",
    "贝壳啪啪币": "Shell haptic coin",
    "不锈钢啪啪币": "Steel haptic coin",
    "钢框红芯": "Steel frame, red core",
    "钢框蓝芯": "Steel frame, blue core",
    "铜卵石": "Brass pebble",
    "银条": "Silver bar",
    "银黑音叉": "Silver-black tuning fork",
    "锆黑沙纹": "Black zirconium sand",
    "锆黑磁吸": "Black zirconium magnetic",
    "青玉铜章": "Jade with brass seal",
    "黄铜棘轮币": "Brass ratchet coin",
    "黑桃 Q": "Queen of spades",
    "黑盘棘轮": "Black disc ratchet",
    "黑锆框面": "Black zirconium frame",
    "钛三角旋钮": "Titanium triangle knob",

    // Materials
    "PEI 工程塑料 · 琥珀色半透明 · 大圆角": "PEI plastic · translucent amber · big rounded corners",
    "Tripo 生成 · Blender 去 logo 减面": "Generated in Tripo · logo removed and simplified in Blender",
    "不锈钢 · 紫铜环": "Stainless steel · copper ring",
    "不锈钢 · 细长胶囊 · 端头拉丝": "Stainless steel · slim capsule · brushed ends",
    "不锈钢底 + 铝蓝上层 · 切角 · 音叉钢条": "Steel base + blue aluminium top · chamfered · tuning-fork bar",
    "不锈钢框 · 红色铝面板 · 音叉钢条": "Steel frame · red aluminium face · tuning-fork bar",
    "亮银上层满布圆珠 · 黑色底层": "Bright silver top covered in beads · black base",
    "亮黑框 · 古铜面板 · 斜向细纹": "Gloss black frame · bronze face · fine diagonal lines",
    "亮黑框 · 浅银面板 · 扑克牌面": "Gloss black frame · light silver face · playing card",
    "喷砂不锈钢 · 黄铜": "Bead-blasted steel · brass",
    "大马士革上层 + 锆中底 · 小圆角 · 斜向防滑纹": "Damascus top + zirconium middle and base · small radius · diagonal grip",
    "大马士革钢 · 中圈转": "Damascus steel · middle ring spins",
    "拉丝银上层 · 亮黑底层 · 音叉钢条": "Brushed silver top · gloss black base · tuning-fork bar",
    "枪灰 · 金边": "Gunmetal · gold edge",
    "烧钛上层 + 锆底 · 长六角 · 音叉钢条": "Flamed titanium top + zirconium base · long hexagon · tuning-fork bar",
    "琥珀色透明 · 大圆角鼓面 · 刻线": "Clear amber · domed big-radius face · engraved lines",
    "白铜 · 黄铜": "Nickel silver · brass",
    "紫铜 · 外圈转": "Copper · outer ring spins",
    "透明 PC 全身 · 圆角 · 不开窗，透出珠槽": "Clear PC all over · rounded · no window, the bead track shows through",
    "钛 + 烧钛上层 · 切角轮廓 · 同心环": "Titanium + flamed titanium top · chamfered outline · concentric rings",
    "钛 · 切角轮廓 · 横向凸筋 + 黄铜珠": "Titanium · chamfered outline · cross ribs + brass bead",
    "钛 · 圆角 · 同心环 + 音叉钢条": "Titanium · rounded · concentric rings + tuning-fork bar",
    "钛 · 抛光按钮": "Titanium · polished button",
    "钛 · 横纹拇指位": "Titanium · ribbed thumb rest",
    "铝 · 天蓝 + 黄铜中层 · 胶囊轮廓 · 拇指圆坑阵": "Aluminium · sky blue + brass middle · capsule outline · thumb dimples",
    "铝 · 橘 · 收腰轮廓 · 窗边刻度": "Aluminium · orange · waisted outline · scale by the window",
    "铝 · 粉 + 薄荷 · 长六角 · 凸台拇指位": "Aluminium · pink + mint · long hexagon · raised thumb rest",
    "锆 · 烧黑 · 圆角 · 整面沙纹浮雕": "Zirconium · blackened · rounded · sand-relief face",
    "锆合金 · 亮黑抛光 · 喷砂面板": "Zirconium alloy · gloss black · bead-blasted face",
    "锆合金 · 鲍鱼贝壳": "Zirconium alloy · abalone shell",
    "锆合金烧黑 · 双层小圆角 · 素面": "Blackened zirconium · two layers, small radius · plain face",
    "青玉色哑光上层 · 米白底层 · 中间铜章": "Matte jade top · off-white base · brass seal in the middle",
    "黄铜 · 双层": "Brass · two layers",
    "黄铜上层 + 钛底 · 胶囊 · 鼓起的卵石面": "Brass top + titanium base · capsule · domed pebble face",
    "黑色哑光 · 双层圆盘": "Matte black · two-layer disc",

    // Structure and feel
    "2 层：各 4.4 mm": "2 layers: 4.4 mm each",
    "2 层：底 4.0 / 上 4.4 mm": "2 layers: base 4.0 / top 4.4 mm",
    "2 层：底 4.2 / 上 4.0 mm": "2 layers: base 4.2 / top 4.0 mm",
    "3 层：底 3.4 / 中 3.0 / 上 4.0 mm": "3 layers: base 3.4 / middle 3.0 / top 4.0 mm",
    "2×4 磁铁 × 2 板": "2×4 magnets × 2 plates",
    "三段伸缩": "Three-stage slide",
    "上层开窗看珠子（透明壳可不开）": "A window in the top shows the bead (a clear shell needs none)",
    "两颗导滑珠走槽，槽尾即限位": "Two guide beads run in a slot; the slot's end is the stop",
    "中层 6 磁铁（双排）": "6 magnets in the middle layer (two rows)",
    "中间钢条音叉": "Tuning-fork steel bar in the middle",
    "到头即限位": "Stops at the end",
    "双排磁铁（藏在两层之间）": "Two rows of magnets (hidden between the layers)",
    "无限位，可拆开": "No stops, comes apart",
    "无限分段 · 没有起点终点": "Endless steps · no start or end",
    "有完整流程 · 4 个停位": "Full travel · 4 stops",
    "有完整流程 · 一推走到头，中间 11 下": "Full travel · one push to the end, 11 clicks on the way",
    "有完整流程 · 合上 / 推开两个位": "Full travel · two positions, closed / open",
    "柱子限位在中层中缝": "A post stops in the middle layer's slot",
    "珠槽 12 坑（11 段）": "Bead track, 12 dimples (11 steps)",
    "每步 9.5 mm（横）/ 12 mm（竖）": "9.5 mm per step (sideways) / 12 mm (up)",
    "行程 20 mm（他 2026-11-26 要推得更远）": "20 mm of travel",
    "行程 20 mm（实物 7 mm，他定加长），过冲约 1.5 mm，推到头自己弹回": "20 mm of travel, about 1.5 mm of overshoot, springs back on its own at the end",
    "行程 8 + 8 + 5 mm": "Travel 8 + 8 + 5 mm",
    "长 44 宽 26 mm": "44 × 26 mm",
    "长 44 宽 27 mm": "44 × 27 mm",
    "长 44 宽 28 mm": "44 × 28 mm",
    "长 46 宽 28 mm": "46 × 28 mm",
    "视频 06:05–06:37 · 杂牌三段式 / 原版背靠背": "Video 06:05–06:37 · generic three-stage / original back-to-back",
    "视频 06:39–07:05 · YEDC 机械猪": "Video 06:39–07:05 · YEDC mechanical pig",
    "视频 07:05–07:33 · YEDC 星球猪": "Video 07:05–07:33 · YEDC planet pig",
    "视频 07:47–08:20 · 矩阵 音域": "Video 07:47–08:20 · Matrix Range",
    "一个方向「嗒嗒嗒」": "One way, tick-tick-tick",
    "一个方向「嗒嗒嗒」很密": "One way, a dense tick-tick-tick",
    "一推到头，一路「哒哒哒」小而密": "One push to the end, small quick clicks all the way",
    "三片等大的板叠在一起。拇指推最上层：先是上层滑出一段，再推中": "Three equal plates stacked. Push the top one with your thumb: the top slides out a step, then the middle",
    "三颗骰子像老虎机一样转，三颗一样就是大满贯": "Three dice spin like a slot machine; three of a kind is the jackpot",
    "两块一样大的板，面对面各嵌 2×4 磁铁，没有限位。每推一下错开一": "Two equal plates, each with 2×4 magnets facing the other, no stops. Each push shifts them one",
    "两层。上层带一颗钢珠，底层上有一排小坑。推一下上层走完整个行": "Two layers. The top carries a steel bead, the base has a row of dimples. One push runs the top along the whole",
    "两层。双排磁铁 + 两颗导滑珠 + 限位。推到头会往前冲一点（果冻感": "Two layers. Two rows of magnets + two guide beads + a stop. At the end it lunges a little (a jelly feel",
    "外圈一格一格转，「咔」地吸住": "The outer ring turns notch by notch and snaps in with a click",
    "扭一格「啪」一声，六格一圈": "Each notch snaps; six notches a turn",
    "拇指推上层": "Thumb pushes the top",
    "拧一格「咔」地吸住": "Twist one notch and it clicks in",
    "按下去「嗒」一声，很脆": "Press it for a crisp tick",
    "推一下一段，「叮」一声": "One step per push, with a ding",
    "推一下一段，音叉余音长": "One step per push, the tuning fork rings on",
    "推一下出一段，三段到头，每段「啪」一声": "Each push slides one step, three to the end, each with a snap",
    "推到头「咚」地一冲，自己弹回来再「咚」一声": "It thunks at the end and springs back with another thunk",
    "推开「咔」，自己吸回来": "Click it open and it pulls itself back",
    "每推一步「叮」地吸住": "Every step dings into place",
    "每推一步，钢条嗡一声": "Every step, the steel bar hums",
    "没有尽头，每推一步「啪」地吸住": "No end, every step snaps into place",
    "甩一下转很久，两颗珠子在轨道里跑，慢下来掉进格子": "One flick spins it for ages; two beads race round the track and drop into slots as it slows",
    "转快了八片叶子甩开，慢下来自己收回": "Spin it fast and eight blades swing out; they fold back as it slows",

    // Angle tool
    "左转": "Turn left",
    "右转": "Turn right",
    "压低": "Lower",
    "抬高": "Raise",
    "拉近": "Closer",
    "拉远": "Farther",
    "记下这个角度": "Save this angle",
    "调好角度，点下面记下": "Set the angle, then save it below",
    "还没记过": "Not saved yet",
    "这件记过了，再记会覆盖": "Already saved; saving again replaces it",
    "已复制这行": "Line copied",
    "复制不了：在框里全选复制": "Can't copy: select all in the box and copy",
    "会裁": "Will crop",
  };

  var RULES = [
    [/^(\d+)\/(\d+) 下到「(.+)」$/, function (m) { return m[1] + "/" + m[2] + " to “" + (EN[m[3]] || m[3]) + "”"; }],
    [/^✦ 盘满 · 已盘 (\d+) 下$/, function (m) { return "✦ Fully worn · " + m[1] + " plays"; }],
    [/^(✦\s*)?盘出「(.+)」了$/, function (m) { return (m[1] || "") + "Reached “" + (EN[m[2]] || m[2]) + "”"; }],
    // the mode button's own label (already English by then, or not yet) after 点一下，
    [/^点一下，(.+)$/, function (m) { var e = EN[m[1]] || m[1]; return "Tap to " + e.charAt(0).toLowerCase() + e.slice(1); }],
    [/^已复制 (\d+) 件$/, function (m) { return "Copied " + m[1]; }],
    [/^第 (\d+) 段$/, function (m) { return "Step " + m[1]; }],
    [/^第 (\d+) 下$/, function (m) { return "Play " + m[1]; }],
  ];
  var HAN = /[一-龥]/;

  function tr(s) {
    if (!s || !HAN.test(s)) return null;
    var t = s.trim();
    var out = EN[t];
    if (out === undefined) {
      for (var i = 0; i < RULES.length && out === undefined; i++) {
        var m = t.match(RULES[i][0]);
        if (m) out = RULES[i][1](m);
      }
    }
    if (out === undefined) {
      // Labels the game joins with " · " (family · mechanism, the first two material parts),
      // and wear badges like "✦包浆": translate piece by piece.
      var parts = t.split(/(\s*·\s*|✦)/), ok = true;
      for (var p = 0; p < parts.length; p++) {
        if (!HAN.test(parts[p])) continue;
        var e = EN[parts[p].trim()];
        if (e === undefined) { ok = false; break; }
        parts[p] = parts[p].replace(parts[p].trim(), e);
      }
      if (ok && parts.length > 1) out = parts.join("");
    }
    if (out === undefined) return null;
    return s.replace(t, out);
  }

  var ATTRS = ["title", "aria-label", "placeholder", "alt"];
  function walk(root) {
    if (root.nodeType === 3) {
      var v = tr(root.nodeValue);
      if (v !== null) root.nodeValue = v;
      return;
    }
    if (root.nodeType !== 1 || root.tagName === "SCRIPT" || root.tagName === "STYLE") return;
    for (var a = 0; a < ATTRS.length; a++) {
      var val = root.getAttribute(ATTRS[a]);
      var tv = tr(val);
      if (tv !== null) root.setAttribute(ATTRS[a], tv);
    }
    for (var c = root.firstChild; c; c = c.nextSibling) walk(c);
  }

  function start() {
    var title = tr(document.title);
    if (title !== null) document.title = title;
    walk(document.body);
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var r = list[i];
        if (r.type === "characterData") walk(r.target);
        else if (r.type === "attributes") walk(r.target);
        else for (var j = 0; j < r.addedNodes.length; j++) walk(r.addedNodes[j]);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
