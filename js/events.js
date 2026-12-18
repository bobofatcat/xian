/* All-male xianxia event narratives, sect courtship templates, and dual-cultivation scenes. */
window.XianApp = window.XianApp || {};

(function (app) {
  "use strict";

  // Helper to produce clickable highlighted character token for chronicle logs
  app.pLink = function (person) {
    if (!person) return "";
    return "{{P:" + person.id + ":" + person.name + "}}";
  };

  // Sect-specific courtship events when performing act1 ("增進感情")
  app.getSectCourtshipEvent = function (world, protag, npc) {
    var pn = app.pLink(protag);
    var nn = app.pLink(npc);
    var fami = npc.fami;
    var r = Math.random();

    // Sword spirit special courtship
    if (npc.specialType === "sword") {
      var swEvents = [
        { text: pn + "溫養本命劍時，與劍靈" + nn + "心神相印，劍鳴清越，突破機率上升 2%", love: 5, lust: 4, lvupBonus: 2 },
        { text: nn + "垂眸凝視著" + pn + "，低聲請求若有一日主人未能飛升，便在離世前毀掉他，別留他獨對無盡歲月", love: 7, lust: 7 },
        { text: pn + "指尖拂過冰涼劍脊，劍靈" + nn + "化形自後環住" + pn + "的腰身，耳畔呼吸清冽微顫", love: 6, lust: 6 }
      ];
      return swEvents[Math.floor(Math.random() * swEvents.length)];
    }

    // Dragon / Phoenix spirit pet special courtship
    if (npc.specialType === "dragon") {
      var drEvents = [
        { text: nn + "拔下護心處一片溫熱逆鱗贈予" + pn + "，以龍魂起誓生生世世絕不背離", love: 8, lust: 7 },
        { text: nn + "以純粹蒼龍之氣為" + pn + "溫養經脈，令" + pn + "武力盡數恢復", love: 6, lust: 4, fullHeal: true },
        { text: nn + "自靈淵深處為" + pn + "尋來萬年靈髓，令" + pn + "突破機率上升 3%", love: 6, lust: 5, lvupBonus: 3 }
      ];
      return drEvents[Math.floor(Math.random() * drEvents.length)];
    }

    if (npc.specialType === "phoenix") {
      var phEvents = [
        { text: nn + "牽起" + pn + "的手，請" + pn + "煉化一縷本命鳳火，無論歷經幾世輪迴皆可憑火尋蹤", love: 8, lust: 7 },
        { text: nn + "於落霞峰頂為" + pn + "展翼起舞，赤金光華引動天地靈氣，" + pn + "突破機率上升 3%", love: 6, lust: 4, lvupBonus: 3 },
        { text: nn + "將溫熱羽翼輕裹在" + pn + "肩頭，眉眼帶笑地訴說今日在山林間見到的奇花異草", love: 6, lust: 5 }
      ];
      return phEvents[Math.floor(Math.random() * phEvents.length)];
    }

    switch (fami) {
      case 0: { // Hehuan Sect
        var hh = [
          { text: pn + "與同門" + nn + "徹夜品茗閒談，交流修仙界美男榜排位與雙修心得，相處甚歡", love: 5, lust: 3 },
          { text: nn + "向" + pn + "借閱了幾本頗為精妙的雙修秘錄，兩人挨肩品評，氣氛漸趨曖昧", love: 6, lust: 5 },
          { text: nn + "帶" + pn + "前往花燈畫舫同遊，夜色水波裡指尖相觸，令" + nn + "眼底多了幾分眷戀", love: 7, lust: 6 },
          { text: nn + "將一枚新煉的合歡薰香贈予" + pn + "，笑言下次修煉時可點在帳中助興", love: 5, lust: 5 }
        ];
        return hh[Math.floor(Math.random() * hh.length)];
      }
      case 1: { // Lingxiao Sect
        var lx = [
          { text: nn + "執傘踏雨而來，邀" + pn + "收起護體靈氣，在山間細雨中並肩漫步感悟天地靈機", love: 6, lust: 3 },
          { text: nn + "在月圓之夜邀" + pn + "至清幽洞府共酌靈茶，談起當年拜入仙門的舊事", love: 5, lust: 4 },
          { text: nn + "帶" + pn + "登上凌霄山巔，共賞今年綻放的第一枝雪中桃花", love: 6, lust: 5 },
          { text: nn + "指點了" + pn + "幾處心法運轉的細微處，並溫柔地替" + pn + "理順經脈中紊亂的靈氣", love: 7, lust: 4, expGain: 180 },
          { text: nn + "於靈指間變出一朵玉蘭別在" + pn + "衣襟，見" + pn + "輕笑，耳尖微不可察地泛紅", love: 6, lust: 5 }
        ];
        return lx[Math.floor(Math.random() * lx.length)];
      }
      case 2: { // Yaowang Valley
        var yw = [
          { text: pn + "被" + nn + "拉去試吃新煉靈藥，服下後膚色愈發瑩潤清透，靈氣亦上漲少許", love: 5, lust: 3, expGain: 220 },
          { text: nn + "察覺" + pn + "經脈暗藏疲憊，細心熬了藥膳又親自替" + pn + "推宮過血調理氣海", love: 7, lust: 4, fullHeal: true },
          { text: pn + "誤服了" + nn + "的試驗丹藥，渾身酸軟無力，倒在" + nn + "懷裡被他無奈又溫柔地照顧了一整晚", love: 6, lust: 6 },
          { text: nn + "特意為" + pn + "煉製了一瓶潤脈養氣的靈丹，交代早晚服用，切莫貪玩傷身", love: 6, lust: 3, giveDan: 0 }
        ];
        return yw[Math.floor(Math.random() * yw.length)];
      }
      case 3: { // Miaoyin Sect
        var my = [
          { text: nn + "於月下清溪畔為" + pn + "撫琴一曲《鳳求凰》，清音繞梁，滿山飛鳥聞聲停駐", love: 7, lust: 5 },
          { text: nn + "自背後環過雙臂，手把手教導" + pn + "撥動玉琴琴弦，鼻息拂過頸側令人心旌搖曳", love: 6, lust: 6 },
          { text: pn + "靜聽" + nn + "吹奏玉笛，曲中真意直入識海，竟心有所得，突破機率上升 1%", love: 6, lust: 3, lvupBonus: 1 },
          { text: nn + "贈予" + pn + "一枚凝音留影珠，裡面封存著他為" + pn + "獨奏的靜夜琴音", love: 5, lust: 4 }
        ];
        return my[Math.floor(Math.random() * my.length)];
      }
      case 4: { // Wanjian Mountain
        var wj = [
          { text: nn + "拉著" + pn + "在問劍台拆招切磋，收勢時護住" + pn + "手腕，神情雖冷眼底卻藏著關切", love: 5, lust: 4 },
          { text: nn + "竟破例將視若性命的本命飛劍借予" + pn + "掌玩片刻，連同門見了都大為震驚", love: 7, lust: 5 },
          { text: nn + "凝出一道凌厲護身劍氣封入玉符贈予" + pn + "，囑咐遇險時即刻捏碎", love: 6, lust: 4 },
          { text: nn + "御劍載著" + pn + "穿過雲海去看上古劍聖遺址，狂風裡" + pn + "緊抓他腰際衣衫，他悄然放慢了劍速", love: 7, lust: 6 }
        ];
        return wj[Math.floor(Math.random() * wj.length)];
      }
      case 5: { // Xingji Pavilion
        var xj = [
          { text: nn + "今晨起卦得『大吉』，難得放下星盤陪" + pn + "出門逛遍坊市，暗中把可能掃興的人全支開了", love: 6, lust: 4 },
          { text: nn + "凝視星軌許久，輕聲對" + pn + "說兩人的命線早已交纏難分，此生恐怕避無可避", love: 7, lust: 6 },
          { text: nn + "親手繪製了一張上乘辟雷符交到" + pn + "手中，叮囑渡劫時務必隨身攜帶", love: 6, lust: 3, giveDan: 11 },
          { text: pn + "與" + nn + "一同在觀星台守夜看流火劃過天際，他將外袍披在" + pn + "肩上", love: 6, lust: 5 }
        ];
        return xj[Math.floor(Math.random() * xj.length)];
      }
      case 6: { // Dazizai Hall (Buddhist)
        var fz = [
          { text: pn + "屢次登門糾纏，素來心如止水的" + nn + "誦經聲微不可察地亂了一拍，終是未將" + pn + "逐出禪院", love: 4, lust: 3 },
          { text: nn + "親手為" + pn + "做了清淡齋飯，雖全是素菜，但見" + pn + "吃得眉眼彎彎，他眸中亦染上溫柔", love: 5, lust: 3 },
          { text: nn + "帶" + pn + "去古剎後山看滿坡白蓮與桃花，低語紅塵雖苦，遇見" + pn + "卻教他心念難平", love: 6, lust: 5 },
          { text: nn + "本想以靜心佛經勸化" + pn + "，反被" + pn + "欺身逼近按在蒲團邊，佛珠散落一地，眼尾泛起克制的紅潮", love: 7, lust: 8 }
        ];
        return fz[Math.floor(Math.random() * fz.length)];
      }
      case 7: { // Ten Thousand Mountains (Yao)
        var sp = app.YAO_SPECIES[npc.yaoSpecies || 0];
        var yx = [
          { text: pn + "厚著臉皮想摸" + nn + "的" + sp.part + "，起初被他哼聲閃開，最後卻還是紅著臉湊過來任由撫摸", love: 6, lust: 5 },
          { text: "微涼之夜，" + nn + "露出半妖原型，將" + pn + "整個圈進溫暖懷抱與柔軟皮毛之中", love: 7, lust: 6 },
          { text: nn + "直率地低頭蹭著" + pn + "的頸窩，吐息滾燙地低語自己的發情期近了，只想同" + pn + "待在一起", love: 7, lust: 8 },
          { text: nn + "帶" + pn + "翻山越嶺採回罕見靈果，將最甜的一枚直接餵到" + pn + "唇邊", love: 6, lust: 4 }
        ];
        return yx[Math.floor(Math.random() * yx.length)];
      }
      case 8: { // Noble Clan
        var sj = [
          { text: nn + "包下整座雲海畫舫邀" + pn + "賞景品酒，席間笑言已替" + pn + "推掉了長輩安排的家族聯姻", love: 7, lust: 5 },
          { text: nn + "帶" + pn + "去百寶閣挑了數襲極盡華美的雲錦仙袍，眼神溫熱地索要一份親密回禮", love: 6, lust: 6 },
          { text: nn + "向" + pn + "細數各大世家暗地裡的勾連與秘辛，語氣親近得彷彿早已把" + pn + "當作自家人", love: 5, lust: 4 },
          { text: nn + "陪" + pn + "逛遍修仙海鎮夜市，隨手替" + pn + "拍下滿箱奇珍靈食", love: 6, lust: 4 }
        ];
        return sj[Math.floor(Math.random() * sj.length)];
      }
      case 20: { // Demon Realm
        var myu = [
          { text: nn + "帶" + pn + "踏過冥淵河畔，腐螢如星火漫天飛舞，他扣住" + pn + "下顎低笑，說這裡唯有你我二人", love: 7, lust: 7 },
          { text: nn + "領著" + pn + "去魔域深處看無邊無際的赤紅毒花之海，以自身魔氣護住" + pn + "不受分毫侵染", love: 6, lust: 5 },
          { text: nn + "帶" + pn + "潛入某個修仙世家私庫轉了一圈，將最耀眼的寶物全塞進了" + pn + "的儲物戒", love: 6, lust: 5, moneyGain: 350 },
          { text: nn + "在禁地赤泉中將" + pn + "擁入懷中，掌心滾燙，強勢宣告除了他之外無人能碰" + pn + "一根手指", love: 7, lust: 9 }
        ];
        return myu[Math.floor(Math.random() * myu.length)];
      }
      default: {
        return { text: pn + "與" + nn + "品茶論道，並肩共賞山色，彼此情誼漸深", love: 5, lust: 3 };
      }
    }
  };

  // Disciple / child teaching event templates (act5)
  app.getTeachEvent = function (protag, disciple) {
    var pn = app.pLink(protag);
    var dn = app.pLink(disciple);
    var pool = [
      { text: pn + "細心教導" + dn + "修煉心法，對方悟性極佳，靈氣精進不少", love: 5, lust: 2, exp: 320 },
      { text: pn + "在演武場指點" + dn + "練習海潮劍法，一招一式頗具章法", love: 4, lust: 2, exp: 260 },
      { text: pn + "帶著" + dn + "下山逛街買了不少靈點心，" + dn + "吃得雙眼發亮，一路緊緊牽著衣袖不肯鬆開", love: 7, lust: 4, exp: 120 },
      { text: pn + "察覺" + dn + "神色低落，溫言寬慰開導許久；其實" + dn + "暗暗盼著師尊的溫柔能永遠只屬於自己", love: 7, lust: 6, exp: 140 },
      { text: dn + "小心翼翼地問" + pn + "是否永遠都不會離開自己，聽見肯定的答覆後欣喜得整夜難眠", love: 8, lust: 7, exp: 180 },
      { text: pn + "支使" + dn + "幫忙整理珍藏畫冊，" + dn + "翻開幾頁便紅透了耳根，卻仍乖乖收好", love: 6, lust: 5, exp: 100 },
      { text: pn + "考核了" + dn + "近日修為，見其進境神速不禁頷首嘉獎，" + dn + "頓時幹勁十足", love: 5, lust: 2, exp: 380 }
    ];
    return pool[Math.floor(Math.random() * pool.length)];
  };

  // Resolve how an NPC addresses the protagonist (uses custom nickname if set)
  function getProtagCall(npc, protag) {
    if (npc && npc.nicknameForProtag && npc.nicknameForProtag.trim()) {
      return npc.nicknameForProtag.trim();
    }
    return protag ? protag.name : "你";
  }

  // Resolve 5-archetype personalized dialogue accents using custom nickname & unlocked romanceTitle
  app.getArchetypeVoice = function (npc, protag) {
    var arch = "gentle_elder";
    if (npc) {
      if (app.Engine && typeof app.Engine.getRomanceArchetype === "function") {
        arch = app.Engine.getRomanceArchetype(npc);
      } else if (npc.fami === 6) arch = "buddha_vow";
      else if (npc.fami === 4 || (npc.tags && npc.tags.indexOf(13) !== -1)) arch = "sword_cold";
      else if (npc.fami === 20 || (npc.tags && (npc.tags.indexOf(15) !== -1 || npc.tags.indexOf(16) !== -1))) arch = "demon_lord";
      else if (npc.fami === 7 || npc.specialType === "dragon" || npc.specialType === "phoenix") arch = "yao_clingy";
    }
    var call = getProtagCall(npc, protag);
    var titlePrefix = (npc && npc.romanceTitle) ? ("【" + npc.romanceTitle + "】") : "";
    var voices = {
      sword_cold: {
        datePrefix: "他素來清冷自持的眉眼在望見" + call + "時微不可察地放柔了半寸，",
        dateLine: "「" + call + "，我的劍心雖冷，唯獨對你留著餘溫。」",
        pillowLine: "「" + call + "，往後漫長仙途，我手中三尺青鋒與這顆心都只歸你一人。」",
        intimateNote: npc ? (npc.name + "壓低清冷嗓音喚了一聲「" + call + "」，平素高懸霜雪之上的劍修此刻唯獨向你卸下全部鋒芒。") : ""
      },
      buddha_vow: {
        datePrefix: "他指間白玉念珠微頓，清淨雙眸映出" + call + "的身影時泛起一抹克制溫柔，",
        dateLine: "「" + call + "，若傾心於你便是紅塵業障，貧僧甘願再陷萬丈。」",
        pillowLine: "「" + call + "，不求獨登彼岸無情成佛，但求與你長伴人間共渡萬劫。」",
        intimateNote: npc ? (npc.name + "低眉輕喚「" + call + "」，素來守戒清修的眉宇染滿凡塵深情，溫潤吐息間再無半點疏離。") : ""
      },
      demon_lord: {
        datePrefix: "他眼底閃過毫不掩飾的炙熱與佔有欲，修長指節輕勾起" + call + "的衣襟低笑，",
        dateLine: "「" + call + "，這九州萬界誰都別想從本座身邊搶走你半步。」",
        pillowLine: "「" + call + "，記清楚了，只有你這傢伙能讓本座心甘情願俯首稱臣。」",
        intimateNote: npc ? (npc.name + "緊扣著你低啞輕喚「" + call + "」，桀驁魔威盡數收斂成只針對你一人的濃烈偏愛。") : ""
      },
      gentle_elder: {
        datePrefix: "他溫潤眸光裡盛滿縱容與關切，自然而然替" + call + "拂去肩頭微塵，",
        dateLine: "「" + call + "，只要能這般安穩陪在你身旁，世間繁華皆成過眼雲煙。」",
        pillowLine: "「" + call + "，夜色尚早，安心靠在我懷裡歇息，萬事有我替你撐著。」",
        intimateNote: npc ? (npc.name + "眉眼含笑地輕喚「" + call + "」，平日端方溫雅的克制化作細水長流的深沉疼惜。") : ""
      },
      yao_clingy: {
        datePrefix: "他亮晶晶的眼眸滿是赤誠熱烈，毫不遮掩地湊近蹭著" + call + "的肩頭撒嬌，",
        dateLine: "「" + call + "，我整顆心和一身妖靈氣息全都只屬於你，別看別人了！」",
        pillowLine: "「" + call + "，妖族一生只認一個道侶，你這輩子可別想甩開我了！」",
        intimateNote: npc ? (npc.name + "熱烈黏人地連聲喚著「" + call + "」，赤誠直白的眷戀如山間烈陽般灼熱動人。") : ""
      }
    };
    var picked = voices[arch] || voices.gentle_elder;
    return {
      archetype: arch,
      call: call,
      titlePrefix: titlePrefix,
      datePrefix: picked.datePrefix,
      dateLine: picked.dateLine,
      pillowLine: picked.pillowLine,
      intimateNote: (titlePrefix ? titlePrefix + " " : "") + picked.intimateNote
    };
  };

  // Build interactive date / courtship branch event (3 choices affecting love, lust, and drama)
  app.getInteractiveDateEvent = function (world, protag, npc) {
    var pn = protag.name;
    var nn = npc.name;
    var call = getProtagCall(npc, protag);
    var voice = app.getArchetypeVoice(npc, protag);
    var sectName = app.SECTS[npc.fami] ? app.SECTS[npc.fami].name : "仙門";
    var otherLovers = app.Engine.getStarredPersons().filter(function (x) {
      return x.id !== npc.id && x.live && !x.fly && x.love >= 45;
    });
    var pool = [];

    // 1. Hot spring moonlit bath invitation (all sects)
    pool.push({
      title: (voice.titlePrefix ? voice.titlePrefix + " " : "") + "月下靈泉 · 曖昧相邀",
      body: "夜色漸深，後山靈泉霧氣蒸騰。" + nn + "解開外袍繫帶，在白霧氤氳的池畔回眸望著你，" + voice.datePrefix + "語聲低緩帶著試探：「" + call + "，水溫恰好能溫養經脈，可要一同下來泡片刻？」",
      choices: [
        {
          label: "寬衣入水貼近他身側",
          desc: "好感 +6 · 獨佔欲 +8",
          love: 6, lust: 8, exp: 180,
          reply: "你含笑褪下外衫滑入溫熱泉水，故意游到他懷前挨著肩頭。" + nn + "呼吸頓時一沉，大掌隔著水波穩穩扶住你的腰身，貼耳低語：" + voice.dateLine
        },
        {
          label: "坐於池畔替他攏髮擦背",
          desc: "好感 +9 · 獨佔欲 +2",
          love: 9, lust: 2, exp: 120,
          reply: "你蹲在青石池邊，以溫軟靈巾替他拭去肩頭水珠，又細心將散落的長髮挽起。" + nn + "微闔雙眼任你擺布，良久才輕聲歎道：「" + call + "這般體貼，叫人怎能不動心。」"
        },
        {
          label: "掬水輕潑逗他失了從容",
          desc: "好感 +5 · 獨佔欲 +5 · 靈氣微增",
          love: 5, lust: 5, exp: 260,
          reply: "清涼泉水猝不及防潑上他眉梢，" + nn + "先是一怔，旋即眼尾染笑一把拽住你手腕拉入水霧之中。兩人在泉水裡鬧作一團，靈氣隨著笑喘悄然交融。"
        }
      ]
    });

    // 2. Multi-lover jealousy probing when protagonist has other admirers
    if (otherLovers.length > 0) {
      var rival = otherLovers[Math.floor(Math.random() * otherLovers.length)];
      pool.push({
        title: (voice.titlePrefix ? voice.titlePrefix + " " : "") + "試探真心 · 醋海暗湧",
        body: "茶敘將散，窗外落花無聲。" + nn + "忽然按住你斟茶的手腕，指尖微涼，漆黑眼眸直直盯著你低聲發問：「前些日子我聽聞你與" + rival.name + "走得頗近。說實話，在" + call + "心裡，我究竟排在什麼位置？」",
        choices: [
          {
            label: "覆手輕握，溫聲哄他最是特別",
            desc: "好感 +10 · 獨佔欲 +4",
            love: 10, lust: 4, exp: 0,
            reply: "你反手扣住他微緊的指節，軟聲說旁人哪能與他相提並論。" + nn + "聽罷緊繃的唇線終於緩緩鬆開，雖然嘴上哼了一聲說你慣會哄人，卻緊緊回握著低語：" + voice.dateLine
          },
          {
            label: "俯身貼近耳廓，故意撩撥不給準話",
            desc: "好感 +4 · 獨佔欲 +12",
            love: 4, lust: 12, exp: 140,
            reply: "你狡黠輕笑，唇瓣似有若無擦過他發熱的耳尖，輕語道：「你自己猜猜看？」" + nn + "眸色瞬間暗沉如墨，扣在你腰間的力道陡然加重，低啞威脅早晚要讓" + call + "眼裡只裝得下他一人。"
          },
          {
            label: "坦誠相告修仙本重情緣，卻願待他真誠",
            desc: "好感 +7 · 獨佔欲 -4",
            love: 7, lust: -4, exp: 100,
            reply: "你未曾敷衍遮掩，平靜道出自己心意與合歡宗之道。" + nn + "凝視你許久，眼底的戾氣漸漸散作無奈與縱容，輕歎一聲替你理好衣領：「罷了，" + call + "只要肯時常回來見我便好。」"
          }
        ]
      });
    }

    // 3. Sect-specific temptation / bond test
    if (npc.fami === 6 || npc.fami === 4 || npc.fami === 1) {
      pool.push({
        title: (voice.titlePrefix ? voice.titlePrefix + " " : "") + sectName + "清修 · 破戒試探",
        body: "靜室檀香縈繞，" + nn + "正端坐案前打坐調息，神容清冷宛若冰雪。你靜靜走近身畔，" + voice.datePrefix + "發現他握著佛珠或劍柄的指節竟因你的靠近而微微泛白，顯然道心早因" + call + "起了波瀾。",
        choices: [
          {
            label: "指尖滑入他掌心，勾引他放下清規",
            desc: "好感 +6 · 獨佔欲 +11 · 突破機緣 +2%",
            love: 6, lust: 11, exp: 200, lvupBonus: 2,
            reply: "你的指尖慢條斯理穿過他緊扣的手指，輕喚他的名字。" + nn + "猛然睜眼，清冷自持在這一瞬徹底碎裂，反手將你拉進懷中按在膝上，啞聲道：" + voice.dateLine
          },
          {
            label: "悄然坐於對面，陪他靜心共修半日",
            desc: "好感 +9 · 靈氣大增",
            love: 9, lust: 2, exp: 420,
            reply: "你未曾打擾他清修，只安靜坐在對面運轉心法。兩股靈息在靜室內自然呼應，待他收功睜眼看見你安靜守候的模樣，冰霜般的眉眼瞬間化作一池春水。"
          },
          {
            label: "留下貼身香囊便轉身欲走，欲擒故縱",
            desc: "好感 +5 · 獨佔欲 +9",
            love: 5, lust: 9, exp: 120,
            reply: "你將帶著自己氣息的繡囊輕放案頭，轉身剛踏出兩步，便被他自後拉住衣袖。" + nn + "耳根發紅卻目光執拗，低聲留" + call + "今夜莫要離開。"
          }
        ]
      });
    } else if (npc.fami === 20 || npc.fami === 7 || npc.lust >= 65) {
      pool.push({
        title: (voice.titlePrefix ? voice.titlePrefix + " " : "") + "幽室鎖情 · 危險試探",
        body: "外頭雷雨驟作，殿門被狂風吹得緊閉。" + nn + "步步逼近將你困在雕花木柱與他熾熱胸膛之間，" + voice.datePrefix + "笑意危險而痴迷：「" + call + "，外頭雨勢這般大，你今夜打算如何回報我？」",
        choices: [
          {
            label: "抬手環上他脖頸，主動仰頭迎吻",
            desc: "好感 +8 · 獨佔欲 +9 · 靈氣提升",
            love: 8, lust: 9, exp: 240,
            reply: "你非但沒退，反而勾著他頸項輕吻他唇角。" + nn + "喉間溢出一聲低沉愉悅的悶笑，掌心托起你腰臀深吻下來，貼耳低吟：" + voice.dateLine
          },
          {
            label: "輕點他胸口笑言強求無趣，激他溫柔以待",
            desc: "好感 +9 · 獨佔欲 -3",
            love: 9, lust: -3, exp: 140,
            reply: "你指尖抵住他劇烈起伏的胸口，眉眼帶笑地說他溫柔時才最迷人。" + nn + "怔了片刻，眸中暴戾竟奇異地退去幾分，低頭輕蹭" + call + "鬢角低聲妥協。"
          },
          {
            label: "與他眼神對峙寸步不讓，燃起征服勝負欲",
            desc: "好感 +5 · 獨佔欲 +12 · 突破機緣 +2%",
            love: 5, lust: 12, exp: 180, lvupBonus: 2,
            reply: "你毫不示弱地回望他熾烈雙眸，唇畔勾起一抹冷艷弧度。" + nn + "眼底頓時迸出灼熱光彩，低聲讚嘆你這身傲骨最對他的胃口。"
          }
        ]
      });
    } else {
      pool.push({
        title: (voice.titlePrefix ? voice.titlePrefix + " " : "") + "花燈夜市 · 並肩同行",
        body: "修仙坊市適逢千燈佳節，長街流光溢彩、人潮摩肩接踵。" + nn + "自然地替你擋開紛擾人群，" + voice.datePrefix + "駐足於精巧靈飾攤前挑了一支白玉髮簪替你插上鬢間，笑意溫柔地問" + call + "可還喜歡。",
        choices: [
          {
            label: "牽起他的手十指緊扣逛遍長街",
            desc: "好感 +9 · 獨佔欲 +4",
            love: 9, lust: 4, exp: 160,
            reply: "你當著滿街燈火大方扣緊他五指，" + nn + "微愣之下耳廓染紅，隨即嘴角揚起藏不住的笑意，低語道：" + voice.dateLine
          },
          {
            label: "回贈一枚貼身玉佩作為定情信物",
            desc: "好感 +10 · 獨佔欲 +7",
            love: 10, lust: 7, exp: 120,
            reply: "你解下腰間溫熱玉佩繫於他衣帶之上。" + nn + "指腹反覆摩挲著玉佩餘溫，鄭重許諾此物定當貼身珍藏，絕不離身。"
          },
          {
            label: "帶他溜上畫舫屋頂共飲靈釀賞月",
            desc: "好感 +7 · 靈氣大增",
            love: 7, lust: 5, exp: 320,
            reply: "兩人避開喧囂躍上畫舫飛簷，對月共酌百年花釀。夜風微醺間兩人推心置腹，彼此氣機竟在月華下愈發契合。"
          }
        ]
      });
    }

    return pool[Math.floor(Math.random() * pool.length)];
  };

  // Venue atmosphere lookup for selectable venues (used in both 1-on-1 and 3P-6P scenes)
  function getVenueAtmosphere(venueId, isLong) {
    var longMap = {
      boudoir:    "暮色四合，山巔晚風捲著幾片沾露的淺粉落櫻撞上雕花木櫺，發出極輕微的叩響。紅紗寢帳內早已撤去多餘侍奉靈燈，只在拔步床四角點了四盞暖黃琉璃宮燈，燈焰隨微弱氣流輕輕搖晃，將素錦帳幔上的暗紋雲鶴映得浮動如活物。博山爐裡燃著上好龍涎沉香，青白香煙嫋嫋繞過屏風，悄然浸透了錦被與眾人衣袖。案上尚餘未涼的碧螺靈茶，靜得能聽見彼此衣料摩擦時細微的沙沙聲，以及窗外遠處山澗流水的低鳴。夜色愈深，室內的溫度卻彷彿在無聲無息間一點點攀升，連呼吸裡都沾上了令人心悸的溫熱甜氣。",
      spring:     "半山靈泉藏在萬頃翠竹深處，入夜後山霧如輕紗般自谷底漫上來，將整方寬闊白玉溫泉裹得朦朧迷離。月光穿過層層竹葉隙縫灑落水面，碎作滿池浮動的銀鱗。池邊青石上隨意搭著數襲剛解下的仙袍，玉帶與劍穗垂落石階，偶爾有夜露順著竹梢滴入泉水，激起一圈圈極細的漣漪。溫熱泉氣熏得人面頰微紅，四周結界早已張開，隔絕了宗門鐘鼓與紅塵喧囂，水汽氤氳中，彼此目光每每相接便如星火碰著乾柴，原本維持著禮數與分寸的距離，在霧氣繚繞裡悄無聲息地寸寸瓦解。",
      boat:       "雲江之上畫舫泊在蘆花深處，船身隨柔緩江水輕輕晃蕩，雕窗外遠岸萬家燈火化作一串模糊的金紅光點，倒映在深沉江面隨波碎散。寬敞船艙內鋪著厚軟雲錦地毯，矮几上傾倒著半壺尚未飲盡的百年梨花靈釀，清甜酒香混著淡淡檀香在私密艙室裡瀰漫開來。江風隔著重重綾羅帷幔吹進一絲微涼，反倒襯得靠在軟榻邊彼此相貼的體溫滾燙得驚人。每逢船身輕輕一搖，肩臂便無可避免地再度靠攏，壓抑多日的暗流終於在這片搖曳水光裡徹底決堤。",
      sword_hall: "月下劍閣高懸孤峰之巔，四壁皆是白玉浮雕，清冽月華如銀霜般傾瀉入室，將寬大的冷玉榻映得一片朦朧微亮。往日裡足以震懾百里的凌厲劍氣，今夜卻盡數收斂化作溫順柔和的靈氣微風在帳外盤旋。平日一絲不苟的佩劍斜倚在檀木劍架上，劍穗偶爾輕晃，與榻上愈發凌亂熾熱的呼吸形成強烈對比，越是清冷禁慾的環境，越教人血脈僨張、生出徹底褻瀆與擁抱的熾烈衝動。",
      temple:     "古剎後院白蓮燈影輕晃，窗外古松落雪無聲，禪室案上那盞青銅蓮燈透出溫潤柔和的微光。空氣裡縈繞著淡淡檀香與清苦草木氣息，串串玉質佛珠滑落錦榻枕畔發出細碎清響。素來象徵清靜無為、戒律森嚴的方寸禪院，此刻卻被滿室壓抑不住的滾燙喘息與衣帛滑落聲徹底染上凡塵欲色，越是莊嚴之地，越令那份破戒沉淪的禁忌悸動灼燒得人神魂俱顫。",
      star_room:  "星台靜室穹頂懸著緩緩旋轉的周天星盤，細碎星光順著靈陣紋路傾瀉而下，斑駁映照在微汗的鎖骨、眼角與緊貼的肌膚之上。高閣四周唯有夜風拂過銅鈴的極輕清音，彷彿整片浩瀚星空都在靜靜俯瞰著錦褥間這場靈肉交融的秘戲。星輝流轉間，丹田靈海亦隨天機呼應隱隱沸騰，每一聲貼耳低語都在靜謐穹頂下放大得清晰入骨。",
      dungeon:    "禁制重重的秘窟深藏於地底靈脈之中，四壁刻滿流轉幽光的鎖靈符陣，將外界日月交替盡數隔絕。唯獨石壁高處兩盞長明緋燈透出曖昧而沉鬱的暖紅微光，把床榻邊那道細長玉鍊的影子拉得老長。空氣裡飄散著冷冽松木氣息與一絲揮之不去的淡甜薰香，每一次玉鍊隨動作輕碰，都會在寂靜空曠的秘室裡激起清脆冷響，平日高不可攀的威儀與克制在此間被滾燙偏執的慾火焚燒殆盡。"
    };
    var shortMap = {
      boudoir:    "紅紗帳內龍涎沉香嫋嫋升起，窗外落櫻輕叩木櫺，暖黃燭影映在素錦帷幔上，連空氣都沾染了微醺甜意。",
      spring:     "半山靈泉霧氣蒸騰如白紗，月光灑落水面，溫熱水波輕拍肩背，霧色朦朧裡彼此吐息幾乎融成一處。",
      boat:       "雲江畫舫隨波輕晃，窗外萬家燈火倒映江面，船艙內錦褥軟如雲絮，每聲低吟皆隨水波蕩開漣漪。",
      sword_hall: "清冽月華如流水傾瀉進劍閣，平日一絲不苟的仙袍散落玉榻邊，清冷空間裡盡是壓抑許久的熾熱悸動。",
      temple:     "古剎白蓮燈影輕晃，檀香尚未散盡，玉質佛珠滑落枕畔，凡塵戒律在滾燙擁抱間悄然潰散。",
      star_room:  "星台靜室穹頂懸著微光星盤，陣紋流轉映照在汗濕的鎖骨與眼角，四周萬籟俱寂唯餘急促心跳。",
      dungeon:    "禁制密布的石室幽暗深沉，壁上長明緋燈投下曖昧微光，玉鍊輕響間瀰漫著濃烈得令人窒息的獨佔欲。"
    };
    return isLong ? (longMap[venueId] || "") : (shortMap[venueId] || "");
  }

  // Build interactive post-intimacy pillow-talk choices (incorporating archetype voice & custom nickname)
  function buildPillowChoices(topPerson, bottomPerson, didCreampie, brokeRearVirgin) {
    var partner = topPerson.isProtagonist ? bottomPerson : topPerson;
    var protag = topPerson.isProtagonist ? topPerson : bottomPerson;
    var pName = partner.name;
    var call = (partner && partner.nicknameForProtag && partner.nicknameForProtag.trim()) ? (partner.nicknameForProtag.trim() + "，") : "";
    var voice = app.getArchetypeVoice(partner, protag);
    var partnerIsTop = (topPerson.id === partner.id);
    return [
      {
        label: "指尖輕撫他微濕的眉眼，軟聲問他此刻心裡在想什麼",
        desc: "好感 +4 · 溫存安撫",
        love: 4, lust: 1, exp: 80,
        reply: pName + "握住你停在臉頰邊的手指，將掌心貼在自己滾燙唇畔輕吻了一下，眼底滿是褪去克制後的溫柔倦意，低啞道：" + voice.pillowLine
      },
      {
        label: "勾住他頸項輕咬耳垂，笑問下回還要不要更盡興些",
        desc: "獨佔欲 +6 · 默契 +4",
        love: 2, lust: 6, exp: 120, sday: 4,
        reply: pName + (partnerIsTop
          ? "被你這句話撩得呼吸再度一重，原本才平復些許的眸色又暗了下來，掌心重新滑回你微紅的腰胯揉捏片刻，低笑道：「" + call + "剛才還沒哭夠？既這般不知饜足，明夜我可不會再留半分力氣。」"
          : "耳根瞬間透紅，連脖頸都泛起一層薄粉，惱羞成怒地輕推你肩頭卻毫無力道，細聲嘟囔道：「" + call + "你……方才折騰得人骨頭都軟了，還說這種渾話……下回不許再那樣欺負人了。」")
      },
      {
        label: brokeRearVirgin
          ? "緊緊抱住彼此平復微顫，許諾永遠銘記今夜初承之情"
          : (didCreampie ? "掌心覆上微熱小腹，柔聲期盼今夜能否結出兩人血脈" : "依偎著聽他急促心跳，靜靜調息運轉方才交融的靈氣"),
        desc: "好感 +3 · 靈氣額外精進",
        love: 3, lust: 3, exp: 260,
        reply: brokeRearVirgin
          ? pName + "聞言身軀微微一僵，旋即用力回抱住你，額頭抵著你的肩窩久久不語，唯有溫熱吐息與緊扣的十指訴說著此生難忘的悸動。"
          : (didCreampie
            ? pName + "眸光驟然變得極為深沉柔和，寬大溫熱的掌心覆在你的手背上，一同輕撫著尚存滾燙精元的小腹，低語道：「" + call + "若真能有屬於你我的孩子，我必傾盡畢生修為護你們父子周全。」"
            : pName + "含笑收緊懷抱，配合著你的呼吸節奏引導殘餘靈息歸入丹田，靜謐帳中餘韻綿長，令人神思俱醉。")
      }
    ];
  }

  // v16: 3-Pool Independent Non-Repeating Draw Helper (True lovers draw freely without consuming pools!)
  app.drawIntimatePoolItem = function (world, poolName, isTrueLover) {
    var pools = app.INTIMATE_POOLS;
    if (!pools || !pools[poolName] || !pools[poolName].length) return null;
    var list = pools[poolName];
    if (isTrueLover || !world) {
      return list[Math.floor(Math.random() * list.length)];
    }
    if (!world.usedIntimatePools) {
      world.usedIntimatePools = { duetPostures: [], groupFormations: [], playThemes: [] };
    }
    if (!world.usedIntimatePools[poolName]) world.usedIntimatePools[poolName] = [];
    var used = world.usedIntimatePools[poolName];
    var avail = list.filter(function (it) { return used.indexOf(it.id) === -1; });
    if (!avail.length) {
      world.usedIntimatePools[poolName] = [];
      avail = list;
    }
    var picked = avail[Math.floor(Math.random() * avail.length)];
    if (picked) world.usedIntimatePools[poolName].push(picked.id);
    return picked;
  };

  function getPhysiologicalAddons(bottomPerson) {
    var out = { tags: [], texts: [] };
    var phys = app.INTIMATE_POOLS && app.INTIMATE_POOLS.physiologicalPool;
    if (!bottomPerson || !phys) return out;
    // Strictly exclude 30-day postpartum rest period!
    if (bottomPerson.postpartumDays && bottomPerson.postpartumDays > 0) return out;
    if (bottomPerson.pregnant && bottomPerson.pregnant.days >= 90 && phys.pregnancy) {
      out.tags.push(phys.pregnancy.name);
      out.texts.push(phys.pregnancy.text);
    }
    var inLactation = (bottomPerson.pregnant && bottomPerson.pregnant.days >= 210) || (bottomPerson.lactationDays && bottomPerson.lactationDays > 0);
    if (inLactation && phys.lactation) {
      out.tags.push(phys.lactation.name);
      out.texts.push(phys.lactation.text);
    }
    return out;
  }

  // Deep Long-Form Intimate Dual-Cultivation Narrative Composer (>= 3000 Traditional Chinese chars)
  // Follows full progressive structure: atmosphere -> dual psychological monologues -> foreplay & props
  // -> detailed top/bottom penetration (rear hymen / pregnancy / imprisonment / standard) -> climax & ejaculation
  // -> semen flow aftermath -> tender pillow lingering.
  function buildLongIntimateScene(world, topPerson, bottomPerson, didCreampie, becamePregnant, yangGained, expGain, isFirstTime, opts) {
    var brokeRearVirgin = !!opts.brokeRearVirgin;
    var isImprisoned = !!opts.isImprisoned;
    var isLovePoisonRescue = !!opts.isLovePoisonRescue;
    var poisonVictimId = opts.poisonVictimId;
    var isMarried = (topPerson.partnerId === bottomPerson.id && bottomPerson.partnerId === topPerson.id);
    var alreadyPregnant = !!opts.wasAlreadyPregnant;
    var effectiveRate = opts.effectiveRate !== undefined ? opts.effectiveRate : app.PREGNANCY_CHANCE;
    var blockedByTea = !!opts.blockedByTea;
    var style = opts.style || "tender";

    var topName = topPerson.name;
    var botName = bottomPerson.name;
    var sectTop = app.SECTS[topPerson.fami] ? app.SECTS[topPerson.fami].name : "仙門";
    var sectBot = app.SECTS[bottomPerson.fami] ? app.SECTS[bottomPerson.fami].name : "仙門";
    var partner = topPerson.isProtagonist ? bottomPerson : topPerson;
    var fami = partner.fami;
    var partnerIsTop = (topPerson.id === partner.id);
    var tags = partner.tags || [];
    var isProud = tags.indexOf(1) !== -1 || fami === 4 || fami === 6;
    var isWild = fami === 20 || fami === 7 || style === "dominant";

    // Movement 1: Environment & Mood Setup (~500 chars)
    var envPool = [
      "暮色四合，山巔晚風捲著幾片沾露的淺粉落櫻撞上雕花木櫺，發出極輕微的叩響。靜室內早已撤去多餘侍奉靈燈，只在拔步床四角點了四盞暖黃琉璃宮燈，燈焰隨微弱氣流輕輕搖晃，將素錦帳幔上的暗紋雲鶴映得浮動如活物。博山爐裡燃著上好龍涎沉香，青白香煙嫋嫋繞過屏風，悄然浸透了錦被與兩人衣袖。方才對坐論道時案上那兩盞碧螺靈茶如今已漸漸涼透，茶面浮著兩片舒展開來的嫩葉，靜得能聽見彼此衣料摩擦時細微的沙沙聲，以及窗外遠處山澗流水的低鳴。夜色愈深，室內的溫度卻彷彿在無聲無息間一點點攀升，連呼吸裡都沾上了令人心悸的溫熱甜氣。",
      "半山靈泉藏在萬頃翠竹深處，入夜後山霧如輕紗般自谷底漫上來，將整方白玉溫泉裹得朦朧迷離。月光穿過層層竹葉隙縫灑落水面，碎作滿池浮動的銀鱗。池邊青石上隨意搭著兩襲剛解下的仙袍，玉帶與劍穗垂落石階，偶爾有夜露順著竹梢滴入泉水，激起一圈圈極細的漣漪。溫熱泉氣熏得人面頰微紅，四周結界早已張開，隔絕了宗門鐘鼓與紅塵喧囂，天地之間彷彿只剩下池邊這一隅方寸暖閣。水汽氤氳中，彼此目光每每相接便如星火碰著乾柴，原本維持著禮數與分寸的距離，在霧氣繚繞裡悄無聲息地寸寸瓦解。",
      "雲江之上畫舫泊在蘆花深處，船身隨柔緩江水輕輕晃蕩，雕窗外遠岸萬家燈火化作一串模糊的金紅光點，倒映在深沉江面隨波碎散。船艙內鋪著厚軟雲錦地毯，矮几上傾倒著半壺尚未飲盡的百年梨花靈釀，清甜酒香混著淡淡檀香在狹小私密的艙室裡瀰漫開來。江風隔著重重綾羅帷幔吹進一絲微涼，反倒襯得靠在軟榻邊兩人相貼的體溫滾燙得驚人。每逢船身輕輕一搖，肩臂便無可避免地再度靠攏，目光從對方微濕的睫羽緩緩下移至起伏不定的喉結，壓抑多日的暗流終於在這片搖曳水光裡徹底決堤。"
    ];
    var p1 = "";
    var customVenueLong = (opts.venue && opts.venue !== "auto") ? getVenueAtmosphere(opts.venue, true) : "";
    var rScen = opts.rescueScenario || null;
    if (isLovePoisonRescue) {
      var pvObj = (poisonVictimId === topPerson.id) ? topPerson : bottomPerson;
      var causeLabel = rScen ? rScen.causeTag : "秘境奇詭情毒";
      var causePrompt = rScen ? rScen.promptText : "身中奇詭情毒、雙頰泛起異常潮紅，正強撐著最後一絲清明。";
      p1 = "幽深秘境的僻靜岩洞之內，石壁滲著細微寒露，數叢幽藍螢草散發出忽明忽暗的微光，將洞內照得一片朦朧昏沉。洞口早已倉促布下一道隔音結界，把山谷外的獸吼與寒風阻隔在石壁之外，唯餘石筍滴落積水的滴答輕響。寬大的仙袍匆忙鋪在乾燥青石之上權作床褥，空氣裡瀰漫著緊繃而灼人的靈氣波動。" + pvObj.name + "靠在冰冷岩壁邊劇烈喘息，" + causePrompt + "那股霸道至極的" + causeLabel + "正在他經脈裡瘋狂亂竄，額前黑髮早已被滾燙冷汗濕透黏在雙頰上，微敞的衣領間胸膛劇烈起伏，逼得平日裡風度翩翩的男修眼眶泛紅、指節死死摳進石縫，唯有藉合歡心法陰陽交融疏導方能化險為夷。";
    } else if (customVenueLong) {
      p1 = customVenueLong;
    } else if (isImprisoned) {
      p1 = "禁制重重的石室深藏於地底靈脈之中，四壁刻滿流轉幽光的鎖靈符陣，將外界日月交替盡數隔絕。唯獨石壁高處兩盞長明緋燈透出曖昧而沉鬱的暖紅微光，把床榻邊那道細長玉鍊的影子拉得老長。空氣裡飄散著冷冽松木氣息與一絲揮之不去的淡甜薰香，每一次玉鍊隨動作輕碰，都會在寂靜空曠的石室裡激起清脆冷響，像是無時無刻不在提醒著身處此間之人無處可逃。平日裡在仙門眾修眼中高不可攀的威儀與克制，在這方只屬於兩人的秘室裡早已被炙熱而偏執的佔有欲焚燒殆盡，連光線都透著令人脊背發麻的危險氣息。";
    } else if (isMarried) {
      p1 = "洞房之內紅燭高燒，龍鳳喜帳自雕花梁柱垂落至地，案頭兩隻白玉合巹酒盞尚留著方才交杯共飲時的餘香。窗外宗門賓客的喧騰早已遠去，唯餘山風吹過喜燈流蘇的輕響。自今夜起，兩人名正言順結為三界見證的道侶，再無須顧忌宗門長老的目光與世俗流言。燭火暖光灑在錦褥上，將彼此衣領間尚未解開的紅金喜帶映得熠熠生輝。那種光明正大擁有對方的踏實感，混合著久別重逢般的迫切渴望，在靜謐喜慶的夜色裡發酵成一種近乎令人眼眶發熱的滾燙溫情，叫人只想將懷中之人徹徹底底揉進自己骨血之中。";
    } else if (partner.specialType === "sword" || partner.specialType === "dragon" || partner.specialType === "phoenix") {
      var spEnv = partner.specialType === "sword"
        ? "清幽劍閣四面皆是白玉浮雕，本命神劍靜懸於半空陣眼之中，散發著如水銀般清澈溫潤的劍輝，將整座靜室照得宛若月夜霜林。可這股足以震懾群修的凜冽劍氣，此刻卻收盡所有鋒芒，化作溫順柔和的清流纏繞在榻邊。"
        : (partner.specialType === "dragon"
          ? "靈潭水府以夜明靈珠照亮穹頂，湛藍水幕隔絕塵世喧囂，溫潤水光在錦帳上蕩出層層夢幻波紋。蒼龍龍君額際玉角泛著微暖清輝，整座水殿都盈滿了純粹而雄渾的靈韻與令人安心的氣息。"
          : "落霞靈殿暖意融融，幾根赤金鳳羽化作細碎星火在羅帳之外緩緩浮沉，空氣中瀰漫著宛若初陽般溫暖醇厚的靈香。鳳君眸中跳動著灼亮金芒，周身散發的暖意叫人尚未靠近便覺得心口微酥。");
      p1 = spEnv + "這份跨越血契與元神的深層羈絆，讓兩人只需一個眼神便能聽見彼此識海裡洶湧澎湃的心跳。夜色溫柔覆蓋四野，連呼吸交錯間激起的靈力微瀾，都在無聲催促著這場靈肉合一的徹底交融。";
    } else {
      p1 = envPool[Math.floor(Math.random() * envPool.length)];
    }

    // Weave non-repeating romance scene / mood / conditional tags into opening atmosphere
    var poolAccent = [];
    if (opts.poolScene && opts.poolScene.text && !isLovePoisonRescue && (!opts.venue || opts.venue === "auto")) {
      poolAccent.push(opts.poolScene.text);
    }
    if (opts.poolMood && opts.poolMood.text && !isLovePoisonRescue) {
      poolAccent.push(opts.poolMood.text);
    }
    if (opts.poolConditional && opts.poolConditional.text) {
      poolAccent.push(opts.poolConditional.text);
    }
    if (poolAccent.length > 0) {
      p1 = poolAccent.join("") + p1;
    }
    var protagObjLong = topPerson.isProtagonist ? topPerson : (bottomPerson.isProtagonist ? bottomPerson : null);
    if (protagObjLong && partner && !partner.isProtagonist) {
      var archVoiceLong = app.getArchetypeVoice(partner, protagObjLong);
      if (archVoiceLong && archVoiceLong.intimateNote) {
        p1 = p1 + archVoiceLong.intimateNote;
      }
    }

    // v16: Draw non-repeating posture + playstyle + optional artifact + physiological addons + contextTag
    var isTrueLoverPair = (topPerson.partnerId === bottomPerson.id) || topPerson.isConsortOfProtag || bottomPerson.isConsortOfProtag;
    var contextTag = opts.contextTag || (opts.isCauldron ? "cauldron_extract" : (opts.isForcedSacrifice ? "forced_sacrifice" : ((topPerson.masterId === bottomPerson.id || bottomPerson.masterId === topPerson.id) ? "master_taboo" : "")));
    var drawnPosture = opts.duetPosture || app.drawIntimatePoolItem(world, "duetPostures", isTrueLoverPair);
    var drawnPlay = opts.playTheme || app.drawIntimatePoolItem(world, "playThemes", isTrueLoverPair);
    var activeArtifact = opts.artifactId && app.INTIMATE_ARTIFACTS
      ? app.INTIMATE_ARTIFACTS.find(function (a) { return a.id === opts.artifactId; }) : null;
    var physAddons = getPhysiologicalAddons(bottomPerson);

    // Movement 2: Deep Psychological Monologues (>=150 chars each) & Natural Dialogue (~600 chars)
    var topThought = "";
    var botThought = "";
    if (contextTag === "forced_sacrifice") {
      topThought = topName + "居高臨下望著被迫留下承受索取的" + botName + "，眼底翻湧著複雜而灼熱的暗流。他心裡十分明白對方今日肯卸下防備全然受制於大陣死局或親友安危，絕非出於心甘情願；可越是看見" + botName + "咬緊下唇強撐傲骨、眼眶泛紅卻死活不肯低頭求饒的倔強模樣，胸腔裡那股霸道又近乎失控的佔有欲便燒得愈發熾烈，恨不得今夜徹底撕碎對方的冷靜偽裝，讓這副絕色身軀在自己懷裡化作一灘春水。";
      botThought = botName + "背脊緊貼著微涼玉台，雙手在袖側攥得指節發白，羞憤與無力感如潮水般湧上心頭。為了護住牽掛之人或衝破這絕命合歡死陣，如今竟淪落到必須被迫褪去衣袍向" + topName + "敞開身子的地步，滿腔傲氣像被狠狠踩在腳底；偏偏對方逼近時滾燙強勢的氣息與灼人目光太過具有侵略性，叫他既恨得牙癢，身體卻又在緊張與壓迫下不受控制地泛起陣陣發燙戰慄。";
    } else if (contextTag === "cauldron_extract") {
      topThought = topName + "指腹輕撫過" + botName + "小腹上幽幽亮起的合歡鎖靈禁紋，眼底映出深不見底的偏執暗光。將這般昔日高不可攀的仙門俊彥收歸靜室作爐鼎，每一次汲取對方精純元氣都伴隨著令人血脈僨張的掌控快感；望著對方在鎖靈紋催動下漸漸失守的清冷眼眸，他心底既享受著徹底征服的酣暢，又暗自升起一絲連自己都未察覺的著迷與貪戀。";
      botThought = botName + "感受到丹田鎖靈禁紋隨著對方指尖觸碰驟然發燙，一身修為被牢牢壓制得提不起半點力氣，心中湧起鋪天蓋地的屈辱與不甘。堂堂仙修竟淪落暗室供人採補，理智反覆怒吼著絕不可在敵人面前露出半分媚態；然而禁紋催發的炙熱情潮早已順著經脈竄遍全身，只要" + topName + "微涼的指掌滑過腰側，緊繃的身軀便本能地發軟顫抖，叫人羞憤欲絕卻又無處可逃。";
    } else if (contextTag === "master_taboo") {
      topThought = topName + "望著燭影下平日裡與自己以師徒相稱的" + botName + "，向來沉穩如山的呼吸此刻卻亂得一塌糊塗。仙門上下最重尊卑倫常，跨越這道禁忌線便等於親手將多年恪守的體面與清譽拋諸腦後；可日復一日朝夕相處積累下的暗湧愛火早已燒穿了所有顧忌，既然今夜門扉已合、紅燭高燒，便讓所有清規戒律皆隨夜風散去，今夜他們只是彼此最渴望的紅塵愛侶。";
      botThought = botName + "心跳快得彷彿要震碎胸口，指尖發熱地揪住對方衣袖，眼底交織著跨越禮教的羞恥震顫與難以壓抑的深切眷戀。從最初的敬畏景仰到如今的難以自拔，這份藏在靜室點撥與目光交錯間的禁忌心意終於徹底決堤；越是清楚彼此師徒名分不該如此逾矩，此刻在滾燙懷抱裡感受到的刺激與沉淪便愈發令人神魂顛倒。";
    } else if (isLovePoisonRescue) {
      var topIsPoisoned = (poisonVictimId === topPerson.id);
      if (topIsPoisoned) {
        topThought = topName + "腦海早已如一鍋煮沸的烈酒般轟然炸響，理智與道德在奇詭情毒的焚燒下寸寸崩裂。他心底最後一絲清明仍在痛苦掙扎，明知眼前主動留下來以合歡心法相救的" + botName + "是自己的救命恩人，絕不能這般粗暴唐突地褻瀆對方；然而體內竄動的藥火卻像無數條炙熱毒蛇啃噬著每一寸骨髓，只要目光觸及" + botName + "白皙微顫的脖頸與近在咫尺的溫軟唇瓣，所有愧疚與克制便被鋪天蓋地的瘋狂渴念瞬間吞沒，滿心滿眼只剩下將人狠狠壓進懷裡、徹底佔有並貫穿的原始衝動。";
        botThought = botName + "被他滾燙如火的雙臂驟然箍緊腰肢，鼻尖瞬間充斥著對方身上濃烈炙熱的陽剛體息與微甜藥香，心頭不由得猛然一跳。雖是自己決意運轉合歡宗秘法捨身逼毒，但真正直面中了情毒、力道失控得近乎粗暴的" + topName + "時，脊背仍忍不住泛起一陣夾雜著緊張與奇異戰慄的酥麻。瞧見對方眼眶泛紅、在理智邊緣苦苦煎熬卻又本能地依戀著自己體溫的模樣，一絲憐惜與難以言喻的動情悄然壓過了怯意，既然決定相救，今夜便徹底將身子交給他解毒吧。";
      } else {
        topThought = topName + "扶住渾身發軟發燙、不斷往自己懷裡無意識蹭來的" + botName + "，喉結不由自主重重滾動了一下。方才對方還強撐著最後半分清醒咬牙催促自己趕緊逃離秘境，轉眼卻在霸道情毒催動下眼眸水霧瀰漫、雙頰緋紅如醉，平日裡的高傲與自持蕩然無存。他暗自告誡自己此刻乃是為救人性命、以合歡心法疏導化解毒性，絕不可趁人之危太過放肆；偏偏懷中人無力抓住他前襟、滾燙吐息不斷灑在頸側發出的細碎求饒太過致命，體內熱血早已轟然上湧，憐惜與難以遏制的熾烈欲念交織成一團灼熱火焰，叫人再難按捺半分。";
        botThought = botName + "只覺得渾身經脈像被滾水反覆烹煮，四肢百骸又酸又燙、空虛得幾乎要發瘋，連眼前" + topName + "的輪廓都在水霧中變得模糊不清。身為修真界男修，竟落得如此狼狽不堪、在陌生秘境中當著旁人的面動情發軟，羞恥與屈辱像細針一樣扎在殘存的神智上；可身後隱秘處在毒藥催逼下早已被難以忍受的騷癢與濕熱徹底佔據，只要" + topName + "微涼的指尖稍微靠近，理智便立刻潰不成軍，心底只剩一個卑微又迫切的念頭——快些碰我、快些進來把這股焚身毒火徹底熄滅。";
      }
    } else if (isImprisoned) {
      topThought = topName + "指尖慢條斯理摩挲著對方細瘦手腕上的紅痕，心底像有兩股截然相反的野火在瘋狂撕扯。他當然清楚把人困在暗室有多卑劣、多見不得光，也清楚對方眸中閃過的那一絲委屈與倔強像鈍刀一樣割在自己心口；可只要一想到只要鬆開手，" + botName + "就會轉身笑著走向旁人、把這份鮮活與溫熱分給修真界其他修士，他胸腔裡那股陰暗腐蝕的嫉妒便瞬間壓倒了所有道德與理智。就算背負罵名、就算將來遭人怨恨也好，至少在這一刻，這具溫熱身軀只能回應他的觸碰，這雙眼睛只能映出他一個人的模樣。";
      botThought = botName + "靠在微涼的錦枕上，望著上方那張近在咫尺、俊美卻寫滿偏執的臉龐，胸口又急又沉。被禁制鎖住行動的屈辱與無力感明明讓指尖發冷，可當" + topName + "滾燙的掌心覆上自己腰側、指腹近乎虔誠地輕撫過自己微顫的側臉時，心底某個連自己都不敢承認的角落竟詭異地泛起一陣酥麻悸動。這個人明明強硬得霸道，吻落下來時卻帶著孤注一擲的脆弱與恐懼，彷彿生怕稍一鬆手便會失去全世界。抗拒與沉淪在血脈裡激烈碰撞，叫他既氣惱對方如此荒唐，又在滾燙體溫的包裹下漸漸軟了脊背。";
    } else if (fami === 6) {
      topThought = topName + "垂眸看著身前眉眼如畫的" + botName + "，向來平靜無波的識海此刻早已驚濤拍岸。多年青燈古佛、晨鐘暮鼓修來的一身清淨戒律，在此人笑著喚出自己名字的那一刻起便已裂紋遍布。他心裡比誰都明白，紅塵情劫乃修道大忌，越是沉溺便越容易萬劫不復，理智反覆告誡著該及時止步、該守住最後一分清明；然而胸口那股近乎灼燒般的渴望卻比任何佛偈都更真實。如果擁抱這個人便是破戒、便是墮落凡塵，那他寧願捨棄高懸雲端的無垢金身，也要親手嘗一嘗這世間最滾燙的情與慾。";
      botThought = botName + "仰臉迎上他深邃如淵的視線，指尖無意識攥緊了身下微皺的素錦，心跳快得幾乎要衝破喉嚨。平日裡總覺得對方清冷端方、高潔得如山巔白雪，叫人既想親近又怕褻瀆了那份純粹，心底總藏著一分患得患失的忐忑；如今真切感受到對方壓抑到發抖的呼吸與滾燙體溫，那份隱秘的成就感與滿溢而出的愛意頓時淹沒了所有怯意。原來高不可攀的仙門天驕也會為了自己亂了方寸、紅了眼尾，這份只展現給自己一人的失控與脆弱，比任何山盟海誓都更令人神魂顛倒。";
    } else if (alreadyPregnant) {
      topThought = topName + "目光溫柔地落在" + botName + "略顯圓潤的小腹與泛著淡淡疲色卻依舊動人的眉眼上，胸腔裡湧起一股沉甸甸的憐惜與責任感。明知對方懷著彼此骨肉身子沉重，原本只打算安安穩穩陪著說些寬心話便罷，偏偏" + botName + "靠過來時那股柔暖甜香與微微發軟的撒嬌模樣，瞬間勾起了他心底壓抑多日的渴念。他在克制與渴望間反覆拉扯，既怕自己一個沒輕沒重弄傷了懷中人與腹中胎兒，又實在捨不得拒絕對方眼裡流露出的依賴與需求，暗暗起誓今夜定要極盡溫存細膩，將所有力道都化作最綿長的呵護。";
      botThought = botName + "感受到體內日漸清晰的溫熱胎息，雙頰不禁有些發燙，心裡既有初為人父的奇妙柔軟，又藏著幾分難以啟齒的羞赧。有孕之後身子變得格外敏感脆弱，夜裡總覺得空落落的，特別貪戀" + topName + "身上讓人心安的陽剛氣息與寬厚懷抱。雖明知此時行房該當節制，可只要被他溫熱掌心輕覆在小腹上、聽著他低啞溫柔的關切語聲，腰肢深處便忍不住泛起一陣細密空虛的熱意。被這樣珍重疼愛著的感覺太過踏實，叫人甘心卸下所有防備，把自己與腹中小生命都全心交託給眼前這個人。";
    } else {
      topThought = topName + "靜靜凝視著咫尺之外的" + botName + "，喉結極輕地滾動了一下，心中百味雜陳。身為" + sectTop + "修士，這些年在爾虞我詐的修真界裡早已學會收斂鋒芒、凡事留三分餘地，從來不敢輕易將軟肋交到旁人手裡；偏偏遇見" + botName + "之後，所有算計與冷靜全都不攻自破。他既生怕自己太過急切嚇著對方，又難以按捺胸口那股幾乎要滿溢而出的獨佔欲與疼愛，甚至帶著一絲連自己都覺得自私的念頭——想在對方身上留下只屬於自己的氣息與印記，讓往後漫長仙途裡的每一個日夜，對方一閉眼便能想起今夜的熾熱。";
      botThought = botName + "察覺到對方灼熱得幾乎能燙傷肌膚的視線，指尖悄悄蜷縮起來，心緒如春水般層層蕩開。這些日子相處下來，從最初的試探戒備到如今的默契相依，每一個並肩看過的黃昏與交換過的眼神，都在不知不覺間把心防拆得乾乾淨淨。說完全不怕受傷那是自欺欺人，修真界情緣聚散無常，動了真心便等於把要害遞到對方掌中；可當" + topName + "低頭靠近、溫熱吐息拂過耳廓的那一剎那，所有的顧慮與權衡都變得微不足道。他只知道自己此刻渴望對方的體溫、渴望被徹底填滿與擁緊，甘願在這場明知會越陷越深的情劫裡沉淪下去。";
    }

    var preDialogue = "";
    if (contextTag === "forced_sacrifice") {
      preDialogue = topName + "俯身扣住" + botName + "微顫的下顎，嗓音低沉危險：「既已答應留下破局，就別再這般僵硬躲閃——乖乖配合，對你對我都省些苦頭。」" + botName + "眼尾泛紅卻仍硬撐著冷聲回瞪：「少說廢話……你既要合氣，便快些開始，別想我向你低頭求饒！」";
    } else if (contextTag === "cauldron_extract") {
      preDialogue = topName + "輕笑著摩挲" + botName + "發燙的鎖骨與腰間禁紋，低啞開口：「鎖靈紋已然催動，乖乖放開經脈任我採補，或許還能少吃些苦頭。」" + botName + "咬緊泛白的唇瓣，喉間仍忍不住逸出一絲發抖的輕喘：「唔……別拿那隻手碰我……你這卑鄙無恥之徒……」";
    } else if (contextTag === "master_taboo") {
      preDialogue = topName + "貼近" + botName + "泛紅的耳骨低啞呢喃：「靜室大陣已封，今夜外頭無人知曉……莫再喚那些生分稱呼，看著我的眼睛。」" + botName + "雙頰燒得通紅，指尖發軟卻主動攀上對方肩背輕聲回應：「明明不該如此越界……可我早已被你攪得心神大亂，退不回去了……」";
    } else if (isLovePoisonRescue) {
      preDialogue = (poisonVictimId === topPerson.id)
        ? topName + "雙眸赤紅地將" + botName + "壓上鋪在地面的外袍，滾燙額頭抵著對方汗濕的鬢角，嗓音沙啞得近乎破碎：「快走……我快忍不住了……再不走，今夜我真的會弄疼你……唔！」" + botName + "忍著腕間被抓出的紅痕，伸手輕輕捧住他滾燙的臉頰低聲安撫：「別硬撐著傷了元神，我修的是合歡宗心法……這毒我能解，你別壓著了，交給我吧。」"
        : botName + "死死揪住" + topName + "胸口衣襟，眼角滾落一顆灼熱淚珠，聲音抖得不成調：「好熱……裡面像著了火一樣……你別光看著我，求你……快些幫我解毒……」" + topName + "低歎一聲，指腹輕拭去他眼尾淚光，俯身貼近他發燙耳畔啞聲道：「放鬆些，跟著我運轉心法把情毒逼出來，不會有事的。」";
    } else if (brokeRearVirgin) {
      preDialogue = topName + "緩緩俯下身，修長指節輕輕挑起" + botName + "微燙的下顎，聲音壓得低啞溫柔：「待會兒若覺得疼，或者哪裡不舒服，一定要出聲告訴我，別自己忍著。」" + botName + "眼睫輕顫，耳根紅得幾乎能滴出血來，偏又強撐著不肯移開視線，極小聲地回應：「我……我知道了。這是我頭一回把身子交給旁人，你、你輕些便好，別笑話我。」";
    } else if (alreadyPregnant) {
      preDialogue = topName + "將人小心摟進懷裡，唇瓣輕輕蹭過他泛紅的耳尖低語：「今夜我只輕輕疼你，絕不壓著肚子。若是累了，隨時叫停。」" + botName + "反手揪住他胸前衣襟，把微熱的臉頰埋進他頸窩裡軟聲回道：「別說得好像我有多嬌氣……這陣子夜裡總想著你，你抱緊我些便是。」";
    } else if (isWild) {
      preDialogue = topName + "扣住" + botName + "的後頸拉近自己，眼底燃著毫不掩飾的熾熱暗芒，低笑著貼唇呢喃：「躲了這麼些日子，如今落進我手裡，還想裝作若無其事嗎？」" + botName + "被他氣息逼得呼吸微亂，卻仍挑眉回望，聲音裡帶著一絲發顫的倔強：「誰躲著你了？有本事便別光在嘴上逞能。」";
    } else {
      preDialogue = topName + "指腹輕輕擦過" + botName + "微紅的眼尾，語調低沉得像一陣拂過心尖的暖風：「一直在看我做什麼？如今帳裡只有你我二人，何必再端著平日在宗門裡的架子。」" + botName + "聞言唇角微彎，眼底泛起一絲水潤柔光，順勢伸臂環住對方脖頸輕聲回應：「還不是被你盯得心慌……既已關上了門，你便別再這樣不緊不慢地磨人了。」";
    }
    var p2 = topThought + botThought + preDialogue;

    // Movement 3: Undressing, Skin Sensation & Style/Prop Foreplay (~600 chars)
    var styleForeplay = "";
    if (isLovePoisonRescue) {
      styleForeplay = "奇詭情毒發作得又急又猛，岩洞內再容不得平日裡的慢條斯理。" + topName + "呼吸粗重滾燙，幾乎有些急切粗暴地扯開層層礙事的仙袍與中衣繫帶，玉佩與腰帶叮噹滑落青石地面。露出" + botName + "在幽藍螢草微光下白皙發紅、沁滿細密汗珠的精瘦胸膛與柔韌腰肢。熾熱唇舌毫不容情地重重吻了下去，既似安撫又似狂熱掠奪，順著微顫下顎一路吮咬至鎖骨與微凸喉結，在雪白肌膚上留下片片發燙紅痕，再重重含住早已因藥性與動情而硬挺的胸前紅點反覆舔弄吸吮。" + botName + "被這股帶著濃烈藥香與原始狂野的撫慰刺激得脊背劇震，指尖緊緊抓皺了身下鋪墊的外袍，喉間斷續逸出克制不住的急促哭喘：「啊……唔嗯……太重了，那裡好燙……哈啊……快些……」" + topName + "眼底暗火翻湧，探手向下握住他微顫的腰胯，沾著早已因情毒催發而異常濕潤的滑液與合歡靈露，急切卻仍強忍著替他探入兩指來回撐開擴張，只覺內裡軟肉滾燙得驚人，彷彿連指節都要被那股熾熱毒火融化吸緊。";
    } else if (style === "prop_rope") {
      styleForeplay = topName + "自枕畔取出一截柔韌溫潤的赤色捆仙紅繩。那繩索以南海靈蠶絲織就，觸手絲滑微涼，毫不磨損肌膚，卻帶著令人心底發顫的束縛意味。" + topName + "先以深吻封住" + botName + "微啟的唇瓣，舌尖靈活撬開齒關，反覆勾纏吮吸著甘甜津液，趁著對方呼吸漸亂、眼神迷離之際，慢條斯理將赤紅靈繩一圈圈纏上" + botName + "白皙修長的雙腕，再繞過肩背與細瘦腰際打了個精巧活結。猩紅繩索緊貼著如玉雪肌，勒出微微凹陷的嫩肉與清晰的鎖骨線條，更將胸前兩點已然挺立泛紅的茱萸襯得冶艷無比。" + botName + "試著掙動手腕，靈繩卻只輕輕收緊，雙臂被牽制在頭頂錦枕旁的無力感瞬間引爆了難以言喻的羞恥與酥麻，細密汗珠沿著脖頸滑落胸膛，喉間溢出一聲又輕又急的抽氣：「唔……你怎麼還備著這東西……快、快些鬆開，這樣太羞人了……」" + topName + "眸色暗得幾乎發沉，順著紅繩走勢一路低頭親吻舔舐，濡濕的舌尖重重打轉掃過那兩點敏感紅莓，直惹得" + botName + "弓起脊背細細發抖，雙腿無助地併攏又被溫熱膝蓋強硬頂開。";
    } else if (style === "prop_jade") {
      styleForeplay = topName + "自儲物玉匣中取出一枚雕琢得圓潤光滑、以暖陽靈脈溫養多日的溫熱靈玉勢。玉器入手微燙，表面流轉著極淡的溫潤靈光，還透著一股安神活血的清雅幽香。寬大的仙袍滑落肩頭，露出" + botName + "精瘦勻稱的腰身與緊實修長的雙腿。" + topName + "先俯身細細吻遍他汗濕的耳後、頸側與微顫的腰窩，隨後往掌心傾了些許溫滑的合歡凝露，均勻塗抹在玉器與自己修長手指上。指尖先輕輕按上緊閉微縮的後穴口打轉揉壓，待那處柔軟褶皺在溫熱靈液浸潤下微微鬆軟，便將已暖至體溫的靈玉勢緩緩抵上入口，一寸寸極富耐心地推進去。冰潤後漸熱的玉器驟然撐開緊澀內壁，" + botName + "登時渾身一僵，十指緊緊摳進身下錦被，眼角沁出一抹潮紅濕意，忍不住仰頭溢出一聲細軟顫吟：「啊……唔、好涼……不，裡面又突然發熱了……別轉那麼深，腰要軟掉了……」" + topName + "聽著他斷續柔膩的喘息，低笑著用靈力微催玉勢在緊緻甬道裡緩緩抽送旋磨，將裡頭每一寸細嫩軟肉都熨帖得濕滑發軟、水聲滋滋作響，方才抽出暖玉準備親自取代那處滾燙空虛。";
    } else if (style === "prop_incense") {
      styleForeplay = "方才點燃的合歡迷情香此刻已在帳內徹底化開，淡粉色煙霧極輕極柔，隨著每一次深呼吸鑽入四肢百骸。這奇香並不會奪去神智，反倒能把肌膚每一寸感官放大數倍，將平日裡藏在骨子裡的矜持與理智一絲絲融化成滾燙春水。衣帶才剛剛解開，" + botName + "便覺得全身肌膚泛起一層誘人薄粉，連素白錦被磨過大腿內側都激得他微顫不止。" + topName + "同樣呼吸粗重滾燙，眼底湧動著濃得化不開的情潮，寬厚手掌沿著他緊緻微汗的脊背一路向下游走，所過之處彷彿點燃了一串無聲火苗。滾燙唇舌重重落下，從下顎吮吸至鎖骨窩，留下一枚枚殷紅曖昧的吻痕，再一路向下細細舔弄微凸的喉結與敏感乳尖。" + botName + "在迷人甜香與滾燙愛撫的雙重夾擊下徹底失了力氣，眼眸水光瀲灩地迷離半闔，修長手指無力地插進" + topName + "散落的墨髮間輕輕拽著，口中溢出又甜又膩的破碎哼聲：「哈啊……這香好烈，渾身都在發燙……唔、你別光親上面，快些抱緊我……」" + topName + "低啞應了一聲，指尖沾滿濕滑玉露探入他微微張合的幽處，輕易便沒入兩指來回按壓擴張，引得緊緻軟肉主動纏咬上來。";
    } else if (style === "dominant") {
      styleForeplay = topName + "再也按捺不住胸中翻湧的炙熱渴望，大掌直接握住" + botName + "修長的手腕高舉過頭按在錦枕之上，另一手乾脆俐落地扯開他腰間玉帶與中衣繫繩。雪白中衣敞開大片，露出起伏劇烈的精瘦胸膛與在燭光下泛著微光的柔韌腰線。" + topName + "居高臨下地審視著懷中略顯慌亂卻愈發動人的人兒，俯身發動了近乎掠奪般的深吻，溫熱舌尖強勢頂開唇齒，將對方口中微弱的驚呼盡數吞嚥下去，吻得" + botName + "眼角泛紅、唇瓣微腫水亮，連呼吸都幾乎接不上來。待稍稍放開時，銀絲在兩人唇間拉出一道曖昧細線。" + botName + "急促喘息著瞪了他一眼，聲音啞得不成調：「唔……你慢些，差點喘不過氣了……手別捏那麼重……」" + topName + "低沉一笑，滾燙大掌順著他側腰滑至緊實挺翹的臀瓣重重揉捏了一把，旋即沾著溫熱凝露探向身後隱秘穴口，不顧對方羞恥躲閃，穩穩撐開雙腿將兩指一併沒入濕熱緊緻的內壁反覆抽插按揉，刻意挑逗著裡頭最敏感的那處軟肉，直把" + botName + "折騰得腰肢發軟、不斷溢出壓抑不住的細碎哭喘。";
    } else {
      styleForeplay = topName + "動作不急不徐，帶著近乎珍重的溫柔，一根一根解開" + botName + "領口的磐扣與腰間絲帶。層層仙袍滑落榻邊，露出如溫玉般細膩白皙的肩背與流暢精瘦的腰線，暖黃燭影落上肌膚，勾勒出令人移不開眼的柔和輪廓。" + topName + "俯身吻去他額際細汗，唇瓣順著眉骨、鼻尖、微顫的眼瞼一路輕啄下來，最後才溫柔地含住他微涼的唇瓣細細研磨。這吻起初輕柔試探，隨著" + botName + "主動啟唇迎合、修長手臂環上他頸項，漸漸化作纏綿難分的深吻。微帶薄繭的掌心沿著緊緻背脊與腰窩反覆摩挲暖熱，另一手則輕柔揉弄著他胸前漸挺的紅點，引得" + botName + "喉結上下滑動，自鼻息間逸出綿軟清甜的輕吟：「唔……嗯……別這樣慢慢磨，心口癢得厲害……」" + topName + "含笑低聲安撫，倒出溫熱靈露潤澤指尖，耐心探向那處早已因動情而微微發熱的幽口，先是一指輕柔打轉，待內壁漸漸溫軟放鬆、主動吐出濕潤滑液，再添作兩指、三指細細撐開擴張，每一記溫柔按壓都令" + botName + "舒爽得腳趾微微蜷縮。";
    }
    var p3 = styleForeplay +
      (drawnPlay ? ("【玩法點睛 · " + drawnPlay.name + "】" + drawnPlay.text) : "") +
      (activeArtifact ? ("【仙家靈器 · " + activeArtifact.name + "】" + activeArtifact.sceneText) : "");

    // Movement 4: Core Penetration — Top Inserting & Bottom Receiving (Detailed Dual-Perspective, ~700 chars)
    var p4 = "";
    if (brokeRearVirgin) {
      p4 = "擴張漸漸到位，那處緊閉了十數載、從未容人踏足的後穴口已染上一層誘人的淺紅，在燭光下泛著濕潤水光。" + topName + "呼吸早已粗沉灼熱，胯間早已硬脹得滾燙發痛，青筋微凸的性器抵上那處柔嫩微顫的穴口時，兩人皆忍不住齊齊悶哼了一聲。" + topName + "扶住" + botName + "微微發抖的修長雙腿向兩側拉開，俯身緊貼著他劇烈起伏的胸膛，讓彼此心跳嚴絲合縫地貼在一處，隨後屏氣凝神，順著濡濕潤滑的入口緩緩向前擠壓進入。甫一沒入寸許，極致的緊緻與灼熱便像無數張濕軟小嘴死死箍住了他，緊得幾乎令" + topName + "頭皮發麻、額角瞬間冒出一層細汗；而再往前推了半寸，頂端便實實在在抵上了一層薄而緊繃的處男膜阻隔。" + botName + "驟然繃直了整條脊背，十指死死抓進" + topName + "結實的肩背肌理，眼眶瞬間蒙上一層水霧，細碎的抽氣聲發著抖：「啊……等、等一下！抵到了……好脹，裡面撐得好滿……好緊……」" + topName + "心疼得眼底發熱，卻知道此時停下反倒更磨人，便低頭用力吻住他微顫的雙唇，舌尖溫柔纏住他安撫分散心神，同時寬厚掌心穩穩托住他微抬的腰臀，沉腰既穩又堅定地向內一挺。只聽一聲微不可察的細微破開感，緊繃的後穴處男膜應聲而破！滾燙碩大的火熱終於徹底貫穿狹窄甬道、長驅直入最深處。「唔啊——！」" + botName + "在深吻中仰起修長脖頸溢出一聲壓抑卻清晰的痛吟，一陣尖銳刺痛隨即被難以形容的滾燙飽滿與奇異痠麻徹底淹沒，眼角滑落兩顆晶瑩淚珠，幾縷鮮艷的淡紅初血混著透明靈液自緊咬著粗碩莖根的紅腫穴口緩緩溢出，滴落在素白雲錦床單上，暈開一朵觸目驚心卻又妖嬈至極的紅梅。對" + topName + "而言，衝破那層阻礙後被極致高熱與層層軟肉緊緊吸吮包裹的快感簡直銷魂蝕骨，他卻強行忍住立刻衝刺的衝動，一動不動地深埋在體內，反覆輕吻著" + botName + "淚濕的眼角與發燙的臉頰，一遍遍啞聲低哄：「乖，最疼的那一下已經過去了，我不動，等你裡面慢慢適應我……」直到緊繃如弓弦的內壁漸漸化作綿密發軟的痙攣吸吮，" + botName + "微喘著輕點下頭，兩人才正式開始了最初的緩慢磨合。";
    } else if (alreadyPregnant) {
      p4 = "顧念著" + botName + "腹中已孕育著兩人的親生骨肉，" + topName + "動作格外小心翼翼。他扶著" + botName + "在鋪滿軟枕的錦榻上舒舒服服側臥下來，自己從身後緊貼上去，將人嚴嚴實實圈進寬厚溫熱的懷抱，一隻溫熱大掌先繞過腰際輕柔托覆在對方微微隆起的小腹下方，源源不斷渡入溫和安神的靈氣，另一手則輕輕托起" + botName + "上方那條光潔修長的大腿，露出後方因懷孕而愈發豐潤溫軟、早已濕潤微張的隱秘幽處。" + topName + "低頭親吻他汗濕的後頸與微紅的耳垂，隨後將滾燙勃發的硬熱緩緩抵上軟嫩穴口，一點點極具耐心地向前推進。孕期的後穴比平日更加濕暖柔軟，幾乎毫無阻滯便將整根熾熱溫順地吞沒進去，綿密柔軟的內壁層層疊疊地貼合吮吸上來，燙得" + topName + "忍不住發出一聲低沉沙啞的舒爽歎息，連腰腹肌肉都緊繃得發顫。而" + botName + "則清晰感受到那股熟悉又令人安心的熾熱硬物慢條斯理地撐開自己敏感深處，每推進一寸都把裡頭細嫩褶皺熨帖得酥麻發軟，卻又妥帖地避開了壓迫小腹的角度，令他既安心又羞恥得眼波瀲灩，不由自主向後微微迎合著輕哼出聲：「嗯啊……進來得好深……裡面好熱、好漲……你慢些磨，別撞太快，哈啊……」" + topName + "貼在他耳畔啞聲應著，克制著奔湧欲念，以極緩卻極深的節奏小幅度研磨抽送，每一次頂端輕輕擦過裡頭微凸的敏感軟點，都引得" + botName + "渾身過電般輕顫，十指緊緊反扣住覆在自己小腹上的那雙溫熱大手，喉間溢出細軟甜膩、如貓兒撒嬌般的連綿呻吟。";
    } else if (isImprisoned) {
      p4 = "長明緋燈將兩道緊緊糾纏的身影投映在冰冷石壁上。玉鍊輕輕晃動發出的清脆聲響，與室中愈發粗重凌亂的喘息交織成令人心跳失序的節奏。" + topName + "雙手緊箍著" + botName + "纖韌微顫的腰胯，將人穩穩壓在柔軟錦褥之間，熾熱勃脹的性器毫不猶豫抵上已然濡濕發燙的後穴入口，順著對方急促的吐息重重一沉，直直沒入過半。「唔——啊！」" + botName + "猝不及防承受這股幾乎要將人貫穿的熾熱撐脹，修長脊背驟然弓起一道優美弧度，脖頸青筋微現，緊緻濕熱的內壁受驚般劇烈收縮絞緊。這一下絞纏爽得" + topName + "眼底猩紅暗火暴漲，低沉的悶哼自胸腔深處滾出，只覺得緊箍在自己身周的軟肉又燙又咬人，彷彿要把他的魂魄都一併吸進去；他毫不退讓地繼續挺腰向下深壓，直將整根火熱徹底埋進最深處才停頓半息，低頭咬住" + botName + "泛紅的肩頭含糊低語：「嘴上說著不願意，這裡卻咬得這麼緊……你身體可比你誠實多了。」" + botName + "被填得滿滿當當，每一寸細嫩內壁都被粗硬熱燙的形狀緊緊撐開貼合，既酸又漲的強烈異物感很快化作滅頂般的酥麻電流順著尾椎竄上天靈蓋，令他指尖發白地揪緊床單，聲音帶上抑制不住的顫抖哭腔：「哈啊……別、別頂那麼裡面……你這個瘋子……嗯啊……太滿了……」";
    } else {
      p4 = "空氣裡瀰漫著濃郁動人的情慾氣息與微甜汗香。" + topName + "扶住" + botName + "精瘦緊實的腰際，順勢將他兩條修長白皙的長腿曲起分開，搭在自己結實臂彎兩側。滾燙硬脹得幾乎要炸開的慾望抵上早已濕軟微張的粉紅穴口，只是在入口處輕輕磨蹭了兩下，便激得" + botName + "腰肢一軟、喉間溢出一聲細碎喘息。隨著" + topName + "深吸一口氣沉腰向前推進，熾熱粗碩的輪廓緩緩撐開層層柔軟褶皺，一寸一寸穩穩沒入那處緊窄幽熱的秘境之中。" + topName + "瞬間覺得一股難以言喻的極致濕暖將自己密不透風地吞裹起來，柔軟而富有彈性的內壁隨著深入不斷貼合吸咬，每一處細膩摩擦都像有無數電流自下腹直衝腦海，令他忍不住低頭抵住對方額角發出一聲低啞滿足的喟歎；與此同時，" + botName + "雙眸驟然睜大又無力半闔，只覺體內那處空虛許久的幽深所在正被一股滾燙堅硬的實感一點點填滿撐實，火熱的輪廓清晰碾過敏感的內壁軟肉，帶來一陣幾乎教人魂飛魄散的脹滿酸麻，修長十指無意識深陷進" + topName + "汗濕的背肌裡，口中清脆軟膩地喚出對方名字：「啊……唔……全進來了……好燙、好脹……你先停一下讓我喘口氣……嗯啊……」" + topName + "笑著吻住他泛紅的唇角與發燙的耳骨，待兩人緊貼著適應這份極致契合的飽滿，方才微微退出半截，又循著濕滑水聲深深挺入。";
    }

    // Movement 5: Escalating Rhythm, Sweat, Cries & Emotional Intertwining (~720 chars)
    var sectMidFlavor = "";
    if (fami === 6) {
      sectMidFlavor = "平日裡纖塵不染的佛修眉眼此刻徹底染上凡塵欲色，散落枕邊的檀木佛珠隨床榻搖晃滾動發出細微磕碰聲，更添幾分破戒沉淪的禁忌驚艷。";
    } else if (fami === 4) {
      sectMidFlavor = "素來冷峻如孤峰霜雪的劍修此時肩背微濕、喉間喘息凌亂，往昔握劍穩如磐石的修長指節如今只死死攥著對方肩頭，將所有鋒芒都融成滾燙眷戀。";
    } else if (fami === 20) {
      sectMidFlavor = "幽冥魔氣隨極致情潮在指尖悄然翻湧，卻被刻意收束成一縷暖意不敢傷及懷中人半分，那股危險又狂熱的獨佔欲反而把氣氛推向令人心悸的頂點。";
    } else if (fami === 7) {
      sectMidFlavor = "動情至深處，壓抑不住的妖族天性令他耳尖發紅、呼吸愈發滾燙黏人，鼻尖不斷蹭過對方頸窩汲取熟悉氣息，連嗓音裡都染上幾分直白誘人的野性。";
    } else {
      sectMidFlavor = "平日裡在仙門眾人面前維持得一絲不苟的風雅從容，此刻早已被滾燙汗水與交纏的吐息沖刷得乾乾淨淨，唯餘最赤誠炙熱的本心毫無保留地袒露在彼此眼前。";
    }

    var p5 = (drawnPosture ? ("兩人隨即換作「" + drawnPosture.name + "」——" + drawnPosture.desc) : "") +
      (physAddons.texts.length ? physAddons.texts.join("") : "") +
      "起初的試探很快在滾燙體溫與《上善訣》靈息流轉間化作勢不可擋的狂潮。" + sectMidFlavor + topName + "緊扣著" + botName + "微紅的腰胯，每一次抽離都帶出些許亮晶晶的濕滑水光，隨即又對準裡頭最深最軟的那一點重重挺身撞入。清脆曖昧的肌膚拍擊聲與黏膩水聲在寂靜帳內毫無遮掩地迴盪開來，連懸在床頭的玉佩流蘇都跟著晃出細碎輕響。晶瑩汗珠順著" + topName + "凌厲的下顎線一路滾落，砸在" + botName + "起伏劇烈、泛著粉暈的胸膛與鎖骨上，又被滾燙唇舌悉數舔去。" + botName + "早已徹底失去了平日裡在仙門中的從容模樣，修長小腿無力地掛在對方腰側不住輕晃，腳背繃得筆直，整個人宛若怒海中的一葉扁舟，隨著身下兇猛又精準的律動一陣陣向上顛簸。每當" + topName + "故意變換角度、重重磨過內壁深處那塊微凸的敏感軟點，一陣滅頂般的尖銳快感便會炸開在" + botName + "腦海裡，叫他眼角泛紅、淚光閃爍，再也壓抑不住喉間破碎甜膩的叫床聲：「啊……哈啊！那裡……別一直頂那裡……唔嗯……太深了，腰要斷了……慢、慢一點啊……嗯啊啊！」聽到懷中人如此直白動情的哭吟與喚聲，" + topName + "只覺得理智徹底崩斷，滿腔愛意與野性佔有欲全都化作更深沉熾熱的頂弄，低沉粗喘貼在對方耳廓反覆響起：「叫出來……別咬著唇忍著，我就要聽你這樣喚我……只有我能讓你這副模樣，是不是？」" + botName + "被撞得神思俱亂，雙臂死死勾住他汗濕的脖頸，指尖無力地在緊實脊背上劃出一道道淺淡紅痕，在鋪天蓋地的快感與靈氣交融裡哽咽點頭，斷續回應著他的名字，每一次相擁都彷彿要把兩副滾燙靈魂死死焊在一處。";

    // Movement 6: Dual Climax, Ejaculation & Creampie Semen Flow / Withdrawal (~600 chars)
    var p6 = "";
    if (didCreampie) {
      p6 = "隨著丹田靈海沸騰至極點，兩人肌膚相貼處泛起極淡卻耀眼的靈氣微光，快感如層層疊疊的海嘯徹底淹沒了理智。" + topName + "將" + botName + "雙腿折向胸前，大掌一手牢牢按住他劇烈戰慄的細腰，另一手則順著濕滑小腹探下去，恰到好處地握住" + botName + "早已紅腫發燙、頂端不斷滲出清液的前端，隨著身後迅疾而深重的每一次衝撞同步上下套弄。" + botName + "前後兩處敏感要害同時遭受滅頂刺激，整個人如遭雷擊般驟然繃直，修長脖頸無力後仰，雙眸失神泛滿水霧，口中發出一連串高亢而破碎的泣吟：「啊、不行了……要去了……裡面好燙，不要再頂那裡了……啊——哈啊！」話音未落，一陣劇烈到令腳趾蜷緊的顫慄席捲全身，" + botName + "終於率先攀上雲端，滾燙濃白的精液自微顫的前端一股股噴濺而出，灑滿了自己泛紅起伏的小腹、胸口與" + topName + "的指掌，與細密汗水融作一處泛出誘人水光。高潮瞬間，他體內後穴不受控制地瘋狂收縮痙攣，一陣陣緊絞著吮吸內裡碩大炙熱；這股銷魂蝕骨的絞緊徹底擊潰了" + topName + "最後一絲克制！他喉間滾出一聲低沉暗啞的嘶吼，雙眼緊鎖著懷中人迷離失神的絕美臉龐，俯身與他十指緊扣，狠狠挺腰撞至從未觸及過的最幽深盡頭，徹底抵死內裡緊縮的穴心，隨後腰腹劇烈一繃，將積蓄已久、滾燙濃稠的精元毫無保留地一股股盡數噴射進" + botName + "體內深處！熾熱滾燙的白濁猛然沖刷過最敏感的內壁深處，燙得" + botName + "再度弓腰痙攣，泣不成聲地低喚著他的名字，甚至能清晰感覺到小腹深處被一股股濃液徹底灌滿的灼熱脹感。兩人就這樣緊緊相擁著喘息許久，待" + topName + "終於緩緩退身抽出時，一聲輕微曖昧的啵響劃破靜夜，被撐得紅腫微張、尚在無意識輕輕抽搐的後穴口再也兜不住裡頭過於飽滿的滾燙精華，黏稠乳白的精液混合著透明體液" + (brokeRearVirgin ? "與幾縷淡粉初血" : "") + "緩緩自穴口湧流而出，順著光潔泛紅的臀縫與微顫大腿內側蜿蜒滑落，在身下素白雲錦床單上浸出一大片濕熱曖昧的痕跡，連" + botName + "汗濕的腰腹與修長雙腿間都沾滿了交歡後閃爍著微光的白濁與吻痕，滿室盡是靡麗動人的香艷氣息。";
    } else {
      p6 = "隨著丹田靈海沸騰至極點，兩人氣息交錯凌亂，汗水在相貼的胸膛與鎖骨間閃爍著細碎燭光。" + topName + "加快了身下深入淺出的節奏，寬厚掌心既牢牢扶著" + botName + "微微發軟的腰肢，又分出一手繞到身前溫柔而熟練地套弄著對方早已挺立發紅、淚光盈盈的敏感處。雙重快感如浪潮般一波高過一波地拍打而來，" + botName + "雙頰緋紅如醉，纖長睫毛被汗水與淚意黏作一綹綹，口中再也忍不住溢出又脆又軟的破碎叫聲：「唔啊……不行了，好酸、好漲……要到了……快抱緊我……啊——！」伴隨一聲綿長發顫的哭吟，" + botName + "脊背弓起到達極致高潮，溫熱濃白的精液自前端急促噴湧而出，濺落於彼此緊貼的胸腹與雪白鎖骨之上。緊緻後穴在高潮痙攣間瘋狂緊咬收縮，直把" + topName + "夾得額角青筋微跳、呼吸滾燙如火，全身靈氣與欲念皆奔湧至最後臨界點。然而念及今夜不欲令受方意外懷胎，" + topName + "在神魂顛倒的最後剎那仍憑強悍定力咬牙斂息抽身，幾乎在退離紅腫微張穴口的同一瞬間低吼著到達頂峰，數道滾燙濃稠的白濁盡數釋放在" + botName + "平坦汗濕的小腹、微顫的腰窩與雪白腿根之間。溫熱精液順著泛紅的肌膚肌理緩緩流淌滑落，與兩人方才交融的汗水交織出一片香艷狼藉，雖未射入體內深處，那股淋漓盡致的極致歡愉仍令兩人久久渾身微痙、難以平復。";
    }

    // Movement 7: Post-Coital Lingering & Emotional Resonance (~450 chars)
    var p7 = "狂風驟雨般的交融終於漸漸平息，靜室內唯餘燭芯偶爾炸開的輕微劈啪聲，以及錦帳裡此起彼伏、逐漸放緩的綿長呼吸。" + topName + "並未急著抽身下榻，而是先拉過一旁溫軟錦被嚴嚴實實蓋住兩人汗濕的肩背，又以溫熱靈氣將涼透的錦帕烘暖，極具耐心地替癱軟在懷中的" + botName + "仔細擦拭額際細汗、泛紅胸口與腿根殘留的黏膩水漬。每當溫熱帕子輕輕掃過尚且紅腫敏感的腰腿處，" + botName + "都會本能地輕顫一下，把發燙的臉頰更深地埋進對方寬厚胸膛裡，聽著耳畔沉穩有力的心跳聲，只覺得四肢百骸雖酸軟得幾乎提不起力氣，丹田靈脈卻前所未有地飽滿通透，心底更被一種難以言說的圓滿與暖意填得滿滿當當。" + topName + "低頭吻了吻他微濕的髮頂，將這副帶著自己氣息、疲倦而依戀的修長身軀更緊地擁進臂彎。窗外月華如水，靜靜映照著錦帳內十指交扣的兩人，彷彿漫長仙途裡所有風霜劫難，在這一刻都化作了枕邊生生不息的溫柔餘溫。";

    var aftermath = [];
    if (brokeRearVirgin) {
      aftermath.push("【初破處子之身】" + botName + "的後穴處男膜已獻予" + topName + "，白錦留紅，彼此羈絆銘刻心底（好感 +8、獨佔欲 +10，已收錄至情緣記憶冊）！");
    }
    var styleObj = (app.INTIMATE_STYLES || []).find(function (s) { return s.id === style; });
    if (styleObj) {
      aftermath.push("【雙修韻味】本次選用「" + styleObj.name + "」模式（" + styleObj.desc + "）。");
    }
    var poolTagBits = [];
    if (opts.poolScene) poolTagBits.push("景致：" + opts.poolScene.name);
    if (opts.poolMood) poolTagBits.push("情調：" + opts.poolMood.name);
    if (opts.poolConditional) poolTagBits.push("限定觸發：" + opts.poolConditional.name);
    if (drawnPosture) poolTagBits.push("體位：" + drawnPosture.name);
    if (drawnPlay) poolTagBits.push("玩法：" + drawnPlay.name);
    if (activeArtifact) poolTagBits.push("仙家靈器：" + activeArtifact.name);
    if (physAddons.tags.length) poolTagBits.push("生理限定：" + physAddons.tags.join("、"));
    if (poolTagBits.length > 0) {
      aftermath.push("【本場體位與情緣詞條】" + poolTagBits.join(" · "));
    }
    if (rScen && isLovePoisonRescue) {
      aftermath.push("【捨身化險】" + rScen.aftermathNote + "。");
    }
    if (yangGained > 0) {
      aftermath.push("【元陽汲取】此番交融共汲得純粹陽氣 +" + yangGained + " 點，靈台一片清明。");
    }
    if (expGain > 0) {
      aftermath.push("【雙修反哺】靈氣精進 +" + app.formatNum(expGain) + "。");
    }
    if (didCreampie) {
      if (becamePregnant) {
        aftermath.push("【有孕喜訊】滾燙精元與靈脈深度契合，一縷溫熱新生氣息悄然在" + botName + "小腹丹田生根發芽——" + botName + "已身懷有孕（雙親：" + topName + "、" + botName + "，十月後誕子）！");
      } else if (alreadyPregnant) {
        aftermath.push(botName + "本已有孕在身，此番溫柔雙修呵護備至，腹中胎氣愈發安穩。");
      } else if (blockedByTea) {
        aftermath.push("因受方飲用了「避子靈茶」，今夜雖行內射，但並未受孕。");
      } else {
        aftermath.push("今夜雖已深度內射交融，但機緣未至（當前懷孕機率 " + Math.round(effectiveRate * 100) + "%），" + botName + "此次未曾受孕。");
      }
    } else {
      aftermath.push("因選擇體外斂息未行內射，本次不會觸發懷孕。");
    }

    var sceneSubtitle = contextTag === "forced_sacrifice" ? ("被迫捨身 · 絕境合氣" + (brokeRearVirgin ? "（初破處男膜）" : ""))
      : (contextTag === "cauldron_extract" ? ("靜室採補 · 鎖靈汲元" + (brokeRearVirgin ? "（初破處男膜）" : ""))
      : (contextTag === "master_taboo" ? ("師徒禁忌 · 靜室破戒" + (brokeRearVirgin ? "（初破處男膜）" : ""))
      : (isLovePoisonRescue ? ((rScen ? rScen.causeTag : "情毒解毒") + " · 捨身救人" + (brokeRearVirgin ? "（初破處男膜）" : ""))
      : (brokeRearVirgin ? "初破處男膜 · 深度長篇"
      : (alreadyPregnant ? "孕期溫存 · 深度長篇"
      : (isImprisoned ? "禁室囚歡 · 深度長篇"
      : (isMarried ? "道侶洞房 · 深度長篇" : "深度雙修 · 長篇")))))));

    var sceneTags = [];
    if (drawnPosture) sceneTags.push(drawnPosture.name);
    if (drawnPlay) sceneTags.push(drawnPlay.name);
    if (activeArtifact) sceneTags.push(activeArtifact.name);
    if (physAddons.tags.length) sceneTags = sceneTags.concat(physAddons.tags);

    return {
      title: topName + " × " + botName + " · " + sceneSubtitle,
      roleSummary: "攻方：" + topName + "（" + sectTop + "）　受方（承接方）：" + botName + "（" + sectBot + "）" + (styleObj ? "　情趣：" + styleObj.name : "") + (drawnPosture ? "　體位：" + drawnPosture.name : ""),
      paragraphs: [p1, p2, p3, p4, p5, p6, p7],
      results: aftermath,
      tags: sceneTags,
      becamePregnant: becamePregnant,
      brokeRearVirgin: brokeRearVirgin,
      isLongMode: true,
      pillowChoices: buildPillowChoices(topPerson, bottomPerson, didCreampie, brokeRearVirgin)
    };
  }

  // Build rich, multi-scenario, personality-aware intimate dual-cultivation narrative
  // Supports both standard mode and deep 3000+ character literary long mode, plus 5 styles/props.
  app.buildIntimateScene = function (world, topPerson, bottomPerson, didCreampie, becamePregnant, yangGained, expGain, isFirstTime, opts) {
    opts = opts || {};
    if (opts.lengthMode === "long") {
      return buildLongIntimateScene(world, topPerson, bottomPerson, didCreampie, becamePregnant, yangGained, expGain, isFirstTime, opts);
    }

    var brokeRearVirgin = !!opts.brokeRearVirgin;
    var isImprisoned = !!opts.isImprisoned;
    var isLovePoisonRescue = !!opts.isLovePoisonRescue;
    var isMarried = (topPerson.partnerId === bottomPerson.id && bottomPerson.partnerId === topPerson.id);
    var alreadyPregnant = !!opts.wasAlreadyPregnant;
    var effectiveRate = opts.effectiveRate !== undefined ? opts.effectiveRate : app.PREGNANCY_CHANCE;
    var blockedByTea = !!opts.blockedByTea;
    var style = opts.style || "tender";

    var topName = topPerson.name;
    var botName = bottomPerson.name;
    var sectTop = app.SECTS[topPerson.fami] ? app.SECTS[topPerson.fami].name : "仙門";
    var sectBot = app.SECTS[bottomPerson.fami] ? app.SECTS[bottomPerson.fami].name : "仙門";
    var partner = topPerson.isProtagonist ? bottomPerson : topPerson;
    var fami = partner.fami;
    var partnerIsTop = (topPerson.id === partner.id);

    // 7 rotating atmospheric settings + sect-specific defaults
    var rotatingSettings = [
      "紅紗帳內龍涎沉香嫋嫋升起，窗外落櫻隨晚風輕叩雕花木櫺，暖黃燭影將兩道修長交疊的輪廓映在素錦帷幔之上，連空氣都沾染了微醺甜意。",
      "半山靈泉霧氣蒸騰如白紗，月光穿過翠竹林梢灑在水面，細碎水波輕拍著溫熱的肩背，霧色朦朧裡兩人的吐息幾乎融成一處。",
      "清幽竹舍窗紙映著搖曳孤燈，案上尚餘半盞未涼的靈茶，微風拂過竹葉沙沙作響，更襯得錦榻上克制不住的細碎喘息格外清晰。",
      "凌霄高閣之上雲海翻湧，清冽月色如流水傾瀉入室，平日一絲不苟的玉帶仙袍散落榻邊，素白羅帳裡盡是壓抑許久的熾熱悸動。",
      "雲江畫舫隨波輕晃，雕欄外萬家燈火倒映在深藍江面，船艙內錦褥軟如雲絮，每一聲低吟都隨著水聲蕩開陣陣漣漪。",
      "星台靜室穹頂懸著微光星盤，陣紋流轉映照在汗濕的鎖骨與眼角，四周萬籟俱寂，唯餘彼此胸膛緊貼時擂鼓般的心跳。",
      "古剎後院白蓮燈影輕晃，檀香尚未散盡，玉質佛珠滑落枕畔發出細碎清響，凡塵戒律與清心咒訣在滾燙擁抱間悄然潰散。"
    ];
    var atmosphere = "";
    var customVenueShort = (opts.venue && opts.venue !== "auto") ? getVenueAtmosphere(opts.venue, false) : "";
    if (isLovePoisonRescue) {
      var rScenS = opts.rescueScenario || null;
      atmosphere = "秘境僻靜岩洞之內螢草微亮，洞口倉促設下結界。" + (rScenS ? rScenS.causeTag : "奇詭情毒") + "發作得勢不可擋，滾燙氣息混著急促呼吸填滿石室，兩人褪去外袍鋪於青石之上，以合歡心法行緊急解圍之舉。";
    } else if (customVenueShort) {
      atmosphere = customVenueShort;
    } else if (opts.poolScene && opts.poolScene.text) {
      atmosphere = opts.poolScene.text + (opts.poolMood ? opts.poolMood.text : "") + (opts.poolConditional ? opts.poolConditional.text : "");
    } else if (isImprisoned) {
      atmosphere = "禁制密布的石室幽暗深沉，唯有壁上長明靈燈投下曖昧緋光。玉鍊輕碰發出冷冽脆響，空氣中瀰漫著濃烈得幾乎令人窒息的執念與獨佔欲。";
    } else if (partner.specialType === "sword") {
      atmosphere = "月華映滿劍室，本命神劍靜懸半空泛起溫潤清輝。劍靈" + partner.name + "收起鋒芒，清冽如雪的氣息將身前之人溫柔包裹，連冷玉床榻都染上了他的體溫。";
    } else if (partner.specialType === "dragon") {
      atmosphere = "靈潭水府珠光柔和，水幕隔絕了外間一切喧囂。蒼龍龍君" + partner.name + "額際玉角泛著溫潤流光，寬厚溫熱的懷抱將人牢牢圈住，龍威盡數化作繾綣寵溺。";
    } else if (partner.specialType === "phoenix") {
      atmosphere = "落霞靈殿暖意融融，赤金翎羽化作點點流火在紗帳外緩緩飄墜。鳳君" + partner.name + "眸中跳動著熾烈金芒，連指尖觸碰肌膚都帶著令人戰慄的滾燙餘溫。";
    } else if (isMarried) {
      atmosphere = "紅燭高燒映照著案頭合巹酒盞，漫室皆是喜慶溫馨的龍鳳錦帳。成為彼此一生道侶後的每一夜，連相視一笑都透著光明正大的深情與安穩。";
    }
    if (!atmosphere) {
      atmosphere = rotatingSettings[Math.floor(Math.random() * rotatingSettings.length)];
    }
    var protagObjShort = topPerson.isProtagonist ? topPerson : (bottomPerson.isProtagonist ? bottomPerson : null);
    if (protagObjShort && partner && !partner.isProtagonist) {
      var archVoiceShort = app.getArchetypeVoice(partner, protagObjShort);
      if (archVoiceShort && archVoiceShort.intimateNote) {
        atmosphere = atmosphere + archVoiceShort.intimateNote;
      }
    }

    // Trait & sect aware dialogue
    var tags = partner.tags || [];
    var voiceLine = "";
    if (brokeRearVirgin) {
      if (partnerIsTop) {
        voiceLine = tags.indexOf(1) !== -1
          ? "「別緊繃著……既決定把初次交給我，便徹底放鬆，我會盡量輕些。」"
          : "「疼的話就咬住我肩膀……我不會急，等你適應了我再動，乖。」";
      } else {
        voiceLine = tags.indexOf(1) !== -1
          ? "「……慢一點。這是我頭一回……別、別看那裡，專心看著我的眼睛……」"
          : "「唔……好緊，好像抵到那層膜了……你慢些進來，我有點發抖……」";
      }
    } else if (alreadyPregnant) {
      voiceLine = partnerIsTop
        ? "「肚子裡還有我們的孩子，我放慢動作，絕不壓著你，若有一點不舒服立刻說。」"
        : "「小心些……別頂得太重，小腹裡那小傢伙方才好像還輕輕動了一下……唔……」";
    } else if (isImprisoned) {
      voiceLine = partnerIsTop
        ? "「還想逃去哪裡？看著我——這輩子你的身與心，都只能留在這間洞府裡屬於我。」"
        : "「就算關著我……唔、你也別想這麼輕易如願……慢些……」";
    } else if (tags.indexOf(13) !== -1) {
      voiceLine = "「明知修的該是斷情絕愛之道……可只要一碰見你，我連心法都念不齊整了。」";
    } else if (tags.indexOf(10) !== -1) {
      voiceLine = "「你這副模樣實在太勾人了，教人恨不得把世間所有妙法都在你身上試過一遍。」";
    } else {
      var sectVoices = {
        0:  partnerIsTop ? "「方才還笑得那般肆意，如今怎麼眼尾紅成這樣？」" : "「輕些……唔，合歡宗的秘訣被你使出來，倒真教人招架不住……」",
        1:  partnerIsTop ? "「是我失了克制……可懷裡抱著你，清規玉律全都顧不上了。」" : "「唔……莫要一直盯著我看，快些運轉心法……」",
        2:  partnerIsTop ? "「呼吸放緩，我用靈力替你溫潤經脈，待會兒只會覺得舒坦。」" : "「說好只是調理靈脈……你的手怎麼越探越深了……唔啊……」",
        3:  partnerIsTop ? "「你此刻壓著嗓子的顫音，比我彈過的所有仙曲都更動聽。」" : "「別咬耳垂……氣息全被你攪亂了……」",
        4:  partnerIsTop ? "「劍心可斬萬物，唯獨斬不斷你。今夜只需記住我的名字。」" : "「……放肆。既已招惹了我，便不許半途退縮。」",
        5:  partnerIsTop ? "「卦象早已示下今夜宜合歡，天機果然從未有差。」" : "「算盡星軌萬千，偏偏算不準你何時會這樣捉弄我……唔……」",
        6:  partnerIsTop ? "「漫天神佛在前，若抱緊你便算破戒，貧僧甘願墮入這紅塵情劫。」" : "「施主……別這樣磨蹭，佛珠都散了一地……唔……」",
        7:  partnerIsTop ? "「聞見你頸間的氣息便再忍耐不住……乖乖待在我懷裡別亂動。」" : "「哈啊……別光揉我耳尖，再抱緊些……」",
        8:  partnerIsTop ? "「萬千靈寶我都不稀罕，唯獨懷裡這個人，半根頭髮絲都捨不得讓給旁人。」" : "「慢些……錦被都被扯得不成樣子了……」",
        20: partnerIsTop ? "「抖什麼？既敢闖進本座懷裡，今夜便別想輕易下榻。」" : "「哼……膽子倒肥，敢如此壓著本座……唔、再深一點……」"
      };
      voiceLine = sectVoices[fami] || "「別分神……專心感受我的體溫與靈氣。」";
    }

    // Style/prop accent line for standard mode
    var styleLine = "";
    if (style === "prop_rope") styleLine = topName + "以柔韌赤色捆仙紅繩將" + botName + "修長雙腕輕縛於錦枕之上，鮮紅靈絲襯得雪白肌膚愈發令人目眩神迷，每一次掙動都激起陣陣羞恥酥麻。";
    else if (style === "prop_jade") styleLine = topName + "先取出溫熱靈玉勢沾滿凝露探入緊緻幽口緩緩旋磨開拓，將內壁熨帖得濕軟發燙、水聲滋滋後，方才順勢替換成自己滾燙硬熱。";
    else if (style === "prop_incense") styleLine = "帳內燃起合歡迷情香，淡粉甜霧令兩人感官倍增、理智迅速潰散，肌膚輕輕相觸便激起成片薄紅與急促喘息。";
    else if (style === "dominant") styleLine = topName + "強勢扣住" + botName + "雙腕按入錦褥深處，不容分說地掠奪他唇間吐息，指掌在緊緻腰臀上留下點點發燙紅痕。";

    // Paragraph 2: Foreplay & emotional escalation
    var opening = "";
    if (alreadyPregnant) {
      opening = topName + "動作比平日輕柔數倍，將身懷六甲的" + botName + "側身安穩護入懷中，溫熱掌心先是珍重地覆上那處微微隆起的小腹，輸去一縷安神靈氣，隨後才細細吻過他汗濕的鬢角、眉骨與泛紅耳垂。" + botName + "依戀地靠在他胸膛上，修長手指輕揪著他的前襟，在溫存愛撫間逐漸卸下疲憊，喉間溢出細軟甜膩的輕吟。";
    } else if (brokeRearVirgin) {
      opening = "外袍與中衣層層滑落，露出修長白皙的脊背與微微發顫的腰線。知道" + botName + "後穴處男膜尚且完好、乃是初次承歡，" + topName + "屏住呼吸壓抑下翻湧的渴望，俯身以極盡溫柔的深吻安撫他的緊張。" + styleLine + "指尖沾著溫熱靈液耐心地在緊閉的穴口處輕揉打轉，一寸寸將緊澀的軟肉探開溫潤；" + botName + "羞得眼眶泛濕，指節抓緊了身下素白床單，每一聲試探的觸碰都令他喉結輕滾、泛起細密戰慄。";
    } else if (isFirstTime) {
      opening = "衣帶漸鬆，錦袍順著精瘦肩線滑落至腰際。" + topName + "俯身扣住" + botName + "的腰肢，微帶薄繭的掌心沿著緊緻脊背與腰窩反覆摩挲，低頭吻去他眼尾泛起的水光。" + styleLine + botName + "微仰修長脖頸，壓抑多時的悸動在唇齒交纏間徹底決堤，細密汗珠順著鎖骨滑落胸膛，兩股靈氣在肌膚緊貼處悄然匯流。";
    } else {
      opening = "兩人早已熟稔彼此最敏感的所在。" + topName + "將" + botName + "穩穩按進錦褥間，滾燙唇舌從下顎一路流連至鎖骨與胸前紅點，引得" + botName + "低啞喘息著反手環住他的頸項。" + styleLine + "帳內溫度節節攀升，交纏的呼吸與衣帛摩挲聲交織在一處，尚未深入便已令彼此靈海隱隱沸騰。";
    }

    // Paragraph 3: Penetration, Rear Hymen Breaking (if applicable), Dialogue & Mid-Phase
    var midPhase = "";
    if (brokeRearVirgin) {
      midPhase = partner.name + "呼吸微亂，貼在耳畔低啞開口：" + voiceLine + "話音方落，" + topName + "托起" + botName + "微顫的修長雙腿，對準已然濕熱發軟的入口緩緩抵入。推至淺處時忽觸及一層緊繃微阻的處男膜，" + topName + "低吻住他驚顫的唇瓣分散心神，沉腰穩穩一挺——只聽" + botName + "悶哼著仰起脖頸，一陣尖銳卻很快被滾燙填滿感淹沒的痠麻席捲全身，幾縷淡紅初血順著緊緻穴口緩緩滑落，在素白錦褥上暈開一朵妖嬈梅花。兩人緊緊相擁停頓片刻，待緊澀漸化為綿密酥軟，" + topName + "方才順著濡濕內壁開始深淺有致地律動。";
    } else if (alreadyPregnant) {
      midPhase = partner.name + "低喘著在耳畔呢喃：" + voiceLine + topName + "從身後小心環抱住" + botName + "，避開隆起的小腹，緩慢而深沉地滑入那處因孕期而愈發柔軟溫熱的緊緻深處。每一記溫存頂弄都克制著力道卻恰好磨過敏感內壁，激得" + botName + "眼角沁出淚花，斷續溢出壓抑不住的柔膩呻吟，十指與" + topName + "在身前緊緊相扣。";
    } else {
      midPhase = partner.name + "眼波微蕩，貼在耳畔低啞開口：" + voiceLine + "話音未落，唇舌再度糾纏在一處。" + topName + "順勢分開" + botName + "修長雙腿，雙手緊握住他微顫的腰臀，緩緩挺身一寸寸深融而入。熾熱緊緻的層層包覆感瞬間令" + topName + "悶哼出聲，而" + botName + "亦因那股飽滿脹熱的充實感驟然繃直脊背，十指深陷對方肩背肌理，斷續溢出清淺甜軟的喘息與喚聲。";
    }

    // Paragraph 4: Climax, Ejaculation & Creampie / Aftermath
    var climax = "";
    if (didCreampie) {
      climax = "隨著《上善訣》運轉至極致，兩人丹田靈海翻湧如潮。" + topName + "緊扣著" + botName + "的腰胯加快節奏，汗珠沿著下顎滴落在緊貼的胸口，每一次深抵都精準撞開令對方神魂顛倒的敏感深處，引出陣陣再也藏不住的破碎呻吟與急促叫喊。" + botName + "雙眸蒙上迷離水霧、雙頰緋紅如醉，在靈肉合一的極致浪潮裡渾身微痙率先攀上頂點射出白濁。高潮降臨之際，" + topName + "壓低身軀與他十指緊扣，深深頂至最裡端，將滾燙濃稠的精元毫無保留地盡數射入" + botName + "體內深處；純粹靈氣隨之轟然貫通四肢百骸，兩人齊齊溢出一聲綿長顫吟，溫熱白濁伴著餘韻緩緩自紅腫穴口滑出一縷沾滿大腿內側與素白錦被，久久相擁喘息難以平復。";
    } else {
      climax = "隨著心法運轉至深處，兩人呼吸急促交錯，汗水在相貼的肌膚上閃著細碎燭光。" + topName + "細細吻過" + botName + "汗濕的鬢角與發紅眼尾，在層層疊疊的歡愉攀至頂點時強行克制奔湧熱潮，於最後關頭斂息抽身，將滾燙精元盡數釋於" + botName + "汗濕微顫的小腹與腰間，未留在後穴深處。餘韻漫過四肢，兩人相擁在微涼夜風中平復心跳，丹田靈力已然圓潤充盈。";
    }

    // Build structured results summary
    var aftermath = [];
    if (brokeRearVirgin) {
      aftermath.push("【初破處子之身】" + botName + "的後穴處男膜已獻予" + topName + "，白錦留紅，彼此羈絆銘刻心底（好感 +8、獨佔欲 +10，已收錄至情緣記憶冊）！");
    }
    var styleObj2 = (app.INTIMATE_STYLES || []).find(function (s) { return s.id === style; });
    if (styleObj2) {
      aftermath.push("【雙修韻味】本次選用「" + styleObj2.name + "」模式（" + styleObj2.desc + "）。");
    }
    if (yangGained > 0) {
      aftermath.push("【元陽汲取】此番交融共汲得純粹陽氣 +" + yangGained + " 點，靈台一片清明。");
    }
    if (expGain > 0) {
      aftermath.push("【雙修反哺】靈氣精進 +" + app.formatNum(expGain) + "。");
    }
    if (didCreampie) {
      if (becamePregnant) {
        aftermath.push("【有孕喜訊】滾燙精元與靈脈深度契合，一縷溫熱新生氣息悄然在" + botName + "小腹丹田生根發芽——" + botName + "已身懷有孕（雙親：" + topName + "、" + botName + "，十月後誕子）！");
      } else if (alreadyPregnant) {
        aftermath.push(botName + "本已有孕在身，此番溫柔雙修呵護備至，腹中胎氣愈發安穩。");
      } else if (blockedByTea) {
        aftermath.push("因受方飲用了「避子靈茶」，今夜雖行內射，但並未受孕。");
      } else {
        aftermath.push("今夜雖已深度內射交融，但機緣未至（當前懷孕機率 " + Math.round(effectiveRate * 100) + "%），" + botName + "此次未曾受孕。");
      }
    } else {
      aftermath.push("因選擇體外斂息未行內射，本次不會觸發懷孕。");
    }

    var sceneSubtitle = isLovePoisonRescue ? ("情毒解毒 · 捨身救人" + (brokeRearVirgin ? "（初破處男膜）" : ""))
      : (brokeRearVirgin ? "初破處男膜 · 帳中雙修"
      : (alreadyPregnant ? "孕期溫存 · 帳中雙修"
      : (isImprisoned ? "禁室囚歡 · 帳中雙修"
      : (isMarried ? "道侶洞房 · 帳中雙修" : "帳中雙修"))));

    return {
      title: topName + " × " + botName + " · " + sceneSubtitle,
      roleSummary: "攻方：" + topName + "（" + sectTop + "）　受方（承接方）：" + botName + "（" + sectBot + "）" + (styleObj2 ? "　情趣：" + styleObj2.name : ""),
      paragraphs: [atmosphere, opening, midPhase, climax],
      results: aftermath,
      becamePregnant: becamePregnant,
      brokeRearVirgin: brokeRearVirgin,
      isLongMode: false,
      pillowChoices: buildPillowChoices(topPerson, bottomPerson, didCreampie, brokeRearVirgin)
    };
  };

  // Multi-Partner Group Dual Cultivation Narrative Composer (3P, 4P, 5P, 6P)
  // Supports N-tops x 1-bottom, 1-top x N-bottoms, and N-tops x M-bottoms in both long (>=3200 chars) & standard modes.
  app.buildGroupIntimateScene = function (world, tops, bottoms, didCreampie, pregnantResults, brokeRearList, yangGained, expGain, opts) {
    opts = opts || {};
    var totalCount = tops.length + bottoms.length;
    var style = opts.style || "tender";
    var lengthMode = opts.lengthMode || "long";
    var venueId = (opts.venue && opts.venue !== "auto") ? opts.venue : "boudoir";
    var styleObj = (app.INTIMATE_STYLES || []).find(function (s) { return s.id === style; });
    var venueObj = (app.INTIMATE_VENUES || []).find(function (v) { return v.id === venueId; });
    var protag = world.protagonist;

    var topNames = tops.map(function (p) { return p.name; }).join("、");
    var botNames = bottoms.map(function (p) { return p.name; }).join("、");
    var leadTop = tops[0];
    var secTop = tops[1] || tops[0];
    var lastTop = tops[tops.length - 1];
    var leadBot = bottoms[0];
    var secBot = bottoms[1] || bottoms[0];
    var lastBot = bottoms[bottoms.length - 1];

    var modeKind = (tops.length > 1 && bottoms.length === 1) ? "manyTopsOneBot"
      : ((tops.length === 1 && bottoms.length > 1) ? "oneTopManyBots" : "mixedGroup");
    var modeLabel = tops.length + "攻 × " + bottoms.length + "受（" + totalCount + "P合歡）";

    var firstPartner = tops.concat(bottoms).find(function (p) { return !p.isProtagonist; }) || leadTop;
    var callProtag = getProtagCall(firstPartner, protag);
    var callPrefix = (firstPartner && firstPartner.nicknameForProtag && firstPartner.nicknameForProtag.trim()) ? (callProtag + "，") : "";

    // v16: Group 3-Pool Draw (Formation + Playstyle + Artifact + Physiological Addons)
    var allTrueLovers = tops.concat(bottoms).every(function (x) { return x.isProtagonist || x.partnerId === 0 || x.isConsortOfProtag; });
    var drawnFormation = app.drawIntimatePoolItem(world, "groupFormations", allTrueLovers);
    var drawnGroupPlay = app.drawIntimatePoolItem(world, "playThemes", allTrueLovers);
    var groupArtifact = opts.artifactId && app.INTIMATE_ARTIFACTS
      ? app.INTIMATE_ARTIFACTS.find(function (a) { return a.id === opts.artifactId; }) : null;
    var groupPhys = getPhysiologicalAddons(leadBot);

    var aftermath = [];
    aftermath.push("【" + totalCount + "P 合歡共修】攻方：" + topNames + "；受方（承接方）：" + botNames + "。");
    if (styleObj) aftermath.push("【情趣韻味】選用「" + styleObj.name + "」於「" + (venueObj ? venueObj.name : "秘閣") + "」共赴巫山。");
    var gPoolBits = [];
    if (drawnFormation) gPoolBits.push("多人陣型：" + drawnFormation.name);
    if (drawnGroupPlay) gPoolBits.push("玩法：" + drawnGroupPlay.name);
    if (groupArtifact) gPoolBits.push("仙家靈器：" + groupArtifact.name);
    if (groupPhys.tags.length) gPoolBits.push("生理限定：" + groupPhys.tags.join("、"));
    if (gPoolBits.length) aftermath.push("【本場陣型與玩法詞條】" + gPoolBits.join(" · "));
    if (brokeRearList && brokeRearList.length > 0) {
      aftermath.push("【初破處子之身】今夜見證 " + brokeRearList.map(function (b) { return b.bottom.name + "（破身者：" + b.top.name + "）"; }).join("、") + " 後穴處男膜初破留紅！");
    }
    if (yangGained > 0) aftermath.push("【元陽大豐收】此番多人交融共汲取純粹陽氣 +" + yangGained + " 點！");
    if (expGain > 0) aftermath.push("【周天大陣反哺】多人靈息循環共鳴，靈氣大幅精進 +" + app.formatNum(expGain) + "！");
    if (didCreampie) {
      if (pregnantResults && pregnantResults.length > 0) {
        for (var pr = 0; pr < pregnantResults.length; pr++) {
          var item = pregnantResults[pr];
          aftermath.push("【有孕喜訊】" + item.bottom.name + "在今夜連番內射交融中成功受孕（胎兒生父：" + item.top.name + (item.isTwins ? " · 竟隱現雙胎靈息！" : "") + "）！");
        }
      } else {
        aftermath.push("今夜雖已暢快深度內射交融，但機緣未至（每位未避孕受方基準 15% 判定），此番未曾受孕。");
      }
    } else {
      aftermath.push("因選擇體外斂息未行內射，本次不會觸發受孕。");
    }

    var groupPillowChoices = [
      {
        label: "伸臂將身旁氣喘未定的幾位男修一併攬近，逐一輕吻額角安撫",
        desc: "全員好感 +4 · 緩和醋意",
        love: 4, lust: 1, exp: 160,
        reply: "聽著你溫柔低啞的安撫與逐一落下的親吻，原本還帶著些許暗中較勁的幾位男修神色皆軟了下來。" + firstPartner.name + "靠在你肩頭低笑一聲：「" + callPrefix + "也就唯有你，有本事把我們這群人收服得服服帖帖。」"
      },
      {
        label: "指尖輕挑身側之人的下顎，笑問方才眾人齊聚可有誰沒盡興",
        desc: "全員獨佔欲 +6 · 全員默契 +5",
        love: 2, lust: 6, exp: 200, sday: 5,
        reply: "此言一出，方才稍稍降溫的帳內氣氛頓時再度燃起火花。幾道滾燙目光瞬間齊刷刷鎖定在你身上，呼吸聲此起彼落重了起來，紛紛低笑著威脅下次定要讓你再也說不出這般大話。"
      },
      {
        label: "趁眾人靈氣尚在交融共鳴，引導大夥一同閉目運轉《上善訣》",
        desc: "全員好感 +3 · 靈氣額外暴漲",
        love: 3, lust: 2, exp: 420,
        reply: "寬闊錦榻上幾道修長身軀相依相偎，隨著你的引導齊齊吐納運功，殘留的熾熱元陽與靈息化作暖流在彼此經脈間流轉一周，神清氣爽之餘，情分更是密不可分。"
      }
    ];

    // Concise standard mode
    if (lengthMode !== "long") {
      var st1 = getVenueAtmosphere(venueId, false) + "今夜" + totalCount + "位絕色男修齊聚一堂，寬闊錦榻間衣袂層層滑落，呼吸交錯熾熱。";
      var st2 = modeKind === "manyTopsOneBot"
        ? topNames + "將" + leadBot.name + "團團圍在錦褥中央，或俯身深吻堵住唇瓣、或揉捏腰臀敏感紅點，彼此醋意暗湧卻又默契配合，將" + leadBot.name + "撫慰得渾身發軟、淚眼迷離。"
        : (modeKind === "oneTopManyBots"
          ? leadTop.name + "居中而坐，左右懷抱著" + botNames + "，修長指掌游走於數具白皙精瘦的身軀間，吻遍眾人鎖骨與微顫耳垂，引得錦帳內此起彼伏溢滿柔膩輕吟。"
          : "攻方" + topNames + "與受方" + botNames + "在霧氣與燭影間兩兩交纏、彼此換手愛撫，肌膚緊貼處靈氣呼應沸騰，滿室皆是難分難捨的曖昧水聲與急喘。");
      var st3 = (brokeRearList && brokeRearList.length > 0 ? "隨著滾燙硬熱一寸寸破開處子後穴，初紅綻於素白錦褥之上，驚呼與安慰的低語交織。" : "") +
        "眾人順著《上善訣》周天循環由淺入深、輪番貫入與緊密貼合，每一記重頂都精準碾過敏感深處，激出連綿不斷的破碎呻吟與清晰叫床聲。";
      var st4 = didCreampie
        ? "高潮浪潮接連炸開，攻受雙方齊齊仰頸顫慄射精，數股滾燙濃稠的白濁接連灌滿受方後穴深處；事後抽出時，溫熱乳白精液沿著紅腫微張的穴口與泛紅大腿緩緩滑落，沾滿雪白肌膚與雲錦被褥，滿室香艷靡麗。"
        : "快感攀至頂峰時眾人齊齊戰慄釋放，滾燙精液灑滿彼此汗濕的胸腹與腰窩之間，在燭光下閃爍著誘人水光，眾人緊緊相擁平復狂跳的心緒。";
      return {
        title: totalCount + "P 合歡共修 · " + modeLabel,
        roleSummary: "攻方：" + topNames + "　受方：" + botNames + (styleObj ? "　情趣：" + styleObj.name : ""),
        paragraphs: [st1, st2, st3, st4],
        results: aftermath,
        becamePregnant: pregnantResults && pregnantResults.length > 0,
        brokeRearVirgin: brokeRearList && brokeRearList.length > 0,
        isLongMode: false,
        isGroup: true,
        pillowChoices: groupPillowChoices
      };
    }

    // === DEEP LONG-FORM 3P ~ 6P NARRATIVE (>= 3,300 Traditional Chinese characters) ===
    // Movement 1: Venue & Multi-Partner Tension (~520 chars)
    var gp1 = getVenueAtmosphere(venueId, true) +
      "為了容納今夜共赴雲雨的" + totalCount + "位修士，秘閣中央早已鋪開一張極為寬闊的赤金雲錦大榻，四周垂下重重半透明輕紗，連玉案上的雙修合歡陣紋都在幽幽流轉著暖色靈光。平日裡在修真界各自獨當一面、或清冷孤高或桀驁難馴的幾位絕色男修，此刻竟同處一室，彼此間的距離近得連對方呼吸起伏都清晰可聞。酒香、沉香與眾人身上迥異卻同樣令人心旌搖曳的體息交融在一起，空氣彷彿繃緊到極致的琴弦，表面尚維持著最後一絲從容禮數，暗地裡互相打量的目光卻早已暗火四濺、蓄勢待發。";

    // Movement 2: Dual/Group Psychological Monologues (>=180 chars each) & Jealous Banter (~660 chars)
    var gp2 = "";
    if (modeKind === "manyTopsOneBot") {
      gp2 = leadTop.name + "微垂眼睫，指節在袖中悄悄收緊，心緒在嫉妒與熾熱欲念間反覆拉扯。身旁坐著的" + secTop.name + (tops.length > 2 ? "與" + lastTop.name + "等人" : "") + "個個皆是人中龍鳳，要把懷裡最珍視的" + leadBot.name + "與這群情敵一同分享，換作從前的自己定然當場拔劍相向；可每當轉眸看見" + leadBot.name + "眼波流轉、面頰微紅地望向眾人時那副勾魂攝魄的模樣，他胸腔裡那股不服輸的偏執勝負欲反而燒得更旺——既無法將旁人趕出去，那今夜他便要拿出十倍力氣與溫柔，在" + leadBot.name + "身上留下最深最難磨滅的印記，叫懷中人哭喊得最響亮的名字終究屬於自己。而身處眾人視線焦點中心的" + leadBot.name + "心跳早已快如擂鼓，被" + tops.length + "雙滾燙而各懷深情的眼眸牢牢鎖定，羞恥感瞬間自耳尖蔓延至整個胸膛，心裡明明掠過一絲荒唐與忐忑，卻又被那種被萬千寵愛與渴望密不透風包圍的奇妙安全感深深俘獲，呼吸不由自主變得急促滾燙。" +
        secTop.name + "率先打破沉默，唇角勾起一抹似笑非笑的弧度，順勢貼近" + leadBot.name + "身側伸手扣住他細腰，挑釁般望向對面的" + leadTop.name + "：「" + callPrefix + "既決定今夜由我們" + tops.length + "人一同服侍修煉，待會兒可別偏心，也別才過兩輪便求饒哭著喊受不住。」" + leadTop.name + "冷哼一聲毫不退讓，直接欺身從另一側將" + leadBot.name + "的下顎輕輕挑起吻上唇角，啞聲回敬：「誰先把人疼到骨頭發軟，試過便知。」" + leadBot.name + "夾在幾具滾燙胸膛之間被逗得滿臉緋紅，輕推兩人肩頭卻毫無力道，軟聲嗔道：「別光是鬥嘴……燭火都快燒過半截了，你們……慢些來。」";
    } else if (modeKind === "oneTopManyBots") {
      gp2 = leadTop.name + "坐在寬闊軟榻中央，望著圍攏在自己身畔的" + botNames + "，胸口湧起一股既沉重又令人血脈沸騰的悸動。這" + bottoms.length + "位男修每一位都對他傾注了赤誠情意，平日裡或許在各自宗門高冷端方、風華絕代，如今卻為了陪他同修而卸下全部驕傲與心防，眼尾泛紅地等待自己的觸碰。他心底暗暗閃過一絲近乎貪婪的自省，明知一人同時受這許多份深情未免太過奢求，卻又實在捨不得冷落其中任何一人；唯有將滿腔滾燙的疼愛與體力傾注在今夜每一寸相貼之中，讓他們每一個人都切實感受到被珍重、被填滿的狂喜，方才不負這份傾心相付。一旁的" + leadBot.name + "與" + lastBot.name + "眼神交會間同樣百感交集，雖免不了因為身邊還有旁人而泛起幾分酸澀醋意與難以言喻的羞恥，但看到彼此微顫的指尖與同樣發燙的耳根，又生出幾分同病相憐的奇妙默契，反倒愈發迫切地想主動貼近" + leadTop.name + "爭取第一記深吻。" +
        leadBot.name + "抿了抿微乾的唇，主動往" + leadTop.name + "懷裡靠進半寸，修長手指輕輕勾住他腰帶低聲道：「" + callPrefix + "外頭陣法我都已封妥了，今夜便先由我開始替你寬衣，可好？」另一側的" + secBot.name + "見狀不甘示弱，立刻貼上" + leadTop.name + "另一側肩頭，指尖隔著薄衫描摹他鎖骨線條，語聲軟中帶刺：「別光顧著他，我等這一夜也等得心癢許久了。」" + leadTop.name + "低笑著雙臂齊展，將幾位心上人全數攬進滾燙懷抱，溫聲道：「誰都別急，今夜漫長，一個都跑不了。」";
    } else {
      var otherTopNames = tops.slice(1).map(function (p) { return p.name; }).join("、") || secTop.name;
      gp2 = "這場" + totalCount + "人同榻的秘戲才剛拉開序幕，帳內交織的複雜心緒便已如暗流翻湧。" + leadTop.name + "目光沉沉掃過身旁並肩而立的" + otherTopNames + "，又落回面頰泛起薄紅的" + botNames + "身上，心裡既翻騰著難言的佔有欲與一絲暗自較勁的勝負心，又被這股跨越凡俗忌諱、眾人靈肉共鳴的荒唐狂熱深深吸引。他暗忖平日裡在修真界步步為營、算盡機鋒，何曾有過這樣徹底卸下偽裝、與最親密的一群道侶紅塵共醉的時刻；就算明晨醒來仍要面對宗門俗務與各方流言，至少在今夜這重重紗帳裡，唯有滾燙體溫與赤誠欲念才是真實。而" + leadBot.name + "與" + lastBot.name + "相視一眼，皆從對方微微濕潤的眼眸裡讀出了相同的羞怯、脆弱與難以壓抑的期待——明知身邊還有其他同門或道侶在場，理應守住最後一分矜持，可身體尚未真正交融，光是聽著身周幾道截然不同卻同樣粗重灼熱的呼吸聲，脊椎深處便已竄起陣陣細密酥麻，叫人既想掩面躲避，又忍不住主動向滾燙掌心貼靠過去。" +
        leadTop.name + "伸手輕撫過" + leadBot.name + "發燙的耳垂，聲音低沉得像醇厚陳酒：「" + callPrefix + "人雖多了些，但陣中靈氣運轉起來可比平日雙修暢快數倍，待會兒緊跟著我的呼吸便好，別害怕。」" + leadBot.name + "耳尖透紅地輕輕點頭，指尖微微發顫地回握住他手腕，一旁的" + secTop.name + "已笑著將" + secBot.name + "帶入懷中深吻下去，壓抑許久的滿室春潮終於徹底決堤。";
    }

    // Movement 3: Undressing, Overlapping Hands & Style/Prop Group Foreplay (~650 chars)
    var propDesc = "";
    if (style === "prop_rope") {
      propDesc = leadTop.name + "取出一捆泛著艷麗光澤的赤色捆仙紅繩，與身旁同修配合著，將受方白皙修長的雙腕、肩線與細韌腰身層層纏出精巧而冶艷的束縛紋樣。鮮紅靈絲嵌進微熱雪肌，在暖黃燈影下襯得微挺的胸前紅點與劇烈起伏的小腹格外誘人。受方稍一掙動，柔軟靈繩便帶動全身敏感帶泛起一陣難耐的羞恥與戰慄，口中不斷溢出細軟求饒：「唔……這麼多人看著還用紅繩綁著……快些解開，太羞人了……」這副無助又勾人的模樣反倒惹得眾攻方眼底暗火更盛，幾雙滾燙唇舌輪流順著紅繩走勢親吻舔舐，把每一寸裸露肌膚都種滿殷紅吻痕。";
    } else if (style === "prop_jade") {
      propDesc = "錦榻邊玉匣敞開，數枚早已以暖陽靈氣溫熱的圓潤靈玉勢泛著誘人水光。攻方各自倒出清涼後轉熱的合歡玉露均勻抹開，耐心地探向受方緊閉微縮的幽處入口。幾雙大掌同步摩挲著腰窩與大腿內側，指尖與溫熱玉器交替探入緊緻軟肉中緩慢旋磨開拓，水滋滋的曖昧細響在靜室裡交錯迴盪。冰潤忽而發熱的充實脹感逼得受方腳趾緊緊蜷起、脊背弓成優美弧線，眼角泌出晶瑩淚珠斷續驚喘：「啊……裡面在發燙……別轉那麼深，好漲……唔嗯……」直到每一處幽口都被溫潤玉勢熨帖得濕滑發軟、主動吐出瑩亮春液，眾人才抽出玉器準備親自取代。";
    } else if (style === "prop_incense") {
      propDesc = "銅爐內點燃的合歡迷情香此刻已化作一縷縷淡粉色甜霧漫過整張大榻。奇香入肺，將眾人肌膚上每一寸觸感皆放大數倍，平日裡那點矜持與體面在暖香蒸騰下融得乾乾淨淨。衣衫尚未褪盡，受方全身便已泛起一片誘人薄粉，連指尖輕輕劃過側腰都會激得渾身發抖；攻方同樣雙眸泛起迷離水光、呼吸燙得驚人，幾具修長火熱的身軀徹底糾纏在一處，唇舌交錯吮吸、掌心重重揉捏著緊實臀瓣與微硬紅莓，空氣中瀰漫著甜膩到令人頭暈目眩的靡麗氣息。";
    } else if (style === "dominant") {
      propDesc = "外袍與玉帶被毫不留情地層層扯落榻下，攻方們眼底閃動著毫不掩飾的掠奪欲，強勢扣住受方手腕按進厚軟錦褥之間，同時俯身落下密密麻麻的啃咬與深吻。鎖骨、頸側、敏感乳尖與微顫腰腹無一倖免，很快印滿錯落紅痕；幾隻沾滿滑潤凝露的手掌更是毫不客氣地分開修長雙腿，雙指三指齊齊沒入濕熱緊緻的幽深處反覆按壓抽送，直逗得受方呼吸紊亂、淚光盈盈地哽咽發顫，渾身再提不起半分反抗力氣。";
    } else {
      propDesc = "眾人動作帶著近乎溺愛的溫柔，細心替彼此褪下層層繁複的宗門仙袍。雪白肩背、流暢腰線與修長雙腿在燭光與水霧間展露無遺。攻方們既有耐心地以綿長深吻安撫受方的緊張羞怯，又以溫熱掌心反覆揉暖緊緻脊背與大腿內側，同時在耳畔低聲傾訴著壓抑已久的愛意與讚嘆。沾滿溫潤玉露的修長指尖緩緩探入微燙穴口輕柔打轉擴張，每一記體貼入微的按揉都精準撫平了緊澀，將受方溫存得眉眼舒展、喉間逸出宛若小獸般甜軟迷醉的細碎輕哼。";
    }
    var gp3 = "衣帶解落之聲此起彼落，數襲各色仙袍很快在榻邊堆疊成一片凌亂雲霞。" + propDesc +
      (drawnGroupPlay ? ("【玩法點睛 · " + drawnGroupPlay.name + "】" + drawnGroupPlay.text) : "") +
      (groupArtifact ? ("【仙家靈器 · " + groupArtifact.name + "】" + groupArtifact.sceneText) : "") +
      "四面八方傳來的體溫、重疊交錯的呼吸與無所不在的愛撫，徹底瓦解了帳中最後一絲理智防線，令所有人的丹田靈海皆沸騰至臨界邊緣。";

    // Movement 4: Detailed Group Penetration — Top Inserting & Bottom Receiving (~700 chars)
    var virginSnippet = "";
    if (brokeRearList && brokeRearList.length > 0) {
      var vb = brokeRearList[0];
      virginSnippet = "尤為令人屏息的是，" + vb.bottom.name + "的後穴處男膜此前尚且完好無損！" + vb.top.name + "托起他劇烈輕顫的長腿，在身旁眾修炙熱屏息的注視下，對準已然濕熱紅軟的幽口一寸寸緩慢抵入。頂端觸及那層緊繃阻隔時，" + vb.bottom.name + "驟然繃直脊背、十指死死抓緊身旁人的臂膀，眼眶瞬間泛紅濕潤，帶著發顫哭腔低喚：「啊……抵到了，好滿……這麼多人看著，慢一點……唔！」" + vb.top.name + "低頭以深吻溫柔堵住他驚喘的唇，身旁同修亦緊緊握住他微涼的手指低聲安撫，隨即" + vb.top.name + "沉腰穩穩一挺——緊繃處男膜應聲破開，幾縷妖嬈淡紅初血順著緊箍粗碩莖根的紅腫穴口滑落素白雲錦，暈開一朵驚艷紅梅！極致緊熱的層層吸附爽得" + vb.top.name + "悶哼出聲，眾人皆屏住呼吸溫存停頓片刻，待尖銳刺痛徹底化作銷魂酥麻方才開始深淺律動。";
    }

    var gp4 = "";
    if (modeKind === "manyTopsOneBot") {
      gp4 = virginSnippet + leadTop.name + "率先將" + leadBot.name + "雙腿大幅折向胸前，熾熱硬脹得青筋微凸的性器順著濕滑水光一寸寸完全沒入那處緊窄滾燙的幽深之中。極致濕軟而富有彈性的內壁瞬間密不透風地箍緊吸附上來，爽得" + leadTop.name + "喉結劇滾、額角沁出細汗；而" + leadBot.name + "只覺體內被滾燙碩大徹底撐實填滿，尚未緩過神來，另一側的" + secTop.name + "便已俯身貼上他微紅臉頰，含笑將自己同樣灼熱勃發的渴望送到他微張的濕潤唇畔，指腹輕揉著他發燙耳骨低語：「上面也別閒著，好好含住。」" + (tops.length >= 3 ? "身後的" + lastTop.name + "則自側後方緊緊環抱住他不斷輕晃的精瘦腰身，寬大掌心揉弄著胸前濕亮紅點並細細舔吻他汗濕脊背，伺機等候接手下一輪深抵。" : "") + leadBot.name + "前後上下同時被這群絕色男修炙熱包圍，每一寸感官都被徹底填滿占有，剛含糊應承兩聲，身下" + leadTop.name + "已開始大開大合地抽插頂弄，直撞得他眸光渙散、支離破碎地從唇齒間漏出斷續吟叫：「唔嗯……太滿了……裡面好燙……啊、別兩邊一起逗我……哈啊……慢些頂……」過不多時，" + leadTop.name + "意猶未盡地暫退半步，" + secTop.name + "立刻迫不及待地扣住那處已被操開得濕軟紅腫、尚在微張抽搐的穴口，對準軟心重重一沉直貫到底，換了角度更深更重地研磨進去，輪番交替的熾熱衝擊讓" + leadBot.name + "腰肢徹底化成一灘春水。";
    } else if (modeKind === "oneTopManyBots") {
      gp4 = virginSnippet + leadTop.name + "被" + bottoms.length + "具白皙溫熱、早已動情濕軟的修長男軀圍擁在中央，眼底燃起近乎失控的炙熱火花。他先將身側最先按捺不住的" + leadBot.name + "按在錦褥上微微抬高腰臀，扶住滾燙勃發的慾望對準早已濕潤微張的粉嫩後穴緩緩挺身貫入。濕熱緊緻的軟肉一寸寸將他嚴密吞沒，滾燙包裹與層層褶皺的清晰磨擦令" + leadTop.name + "發出一聲低沉沙啞的滿足喟歎；" + leadBot.name + "登時仰起修長脖頸，雙手無助抓緊床單，細軟清脆地叫出聲來：「啊……進來了！好深……裡面撐得好滿，哈啊……你動一動……唔啊！」就在" + leadTop.name + "沉腰大開大合地頂弄得水聲四濺之際，另一側的" + secBot.name + "眼眶微紅地主動靠上來抱住" + leadTop.name + "精壯肩背，主動獻上濕熱深吻並將微顫小腿蹭過他腰側撒嬌乞歡；" + (bottoms.length >= 3 ? "其餘幾位受方亦圍攏在側，彼此指尖輕顫地互相撫慰著胸口與腿根，眼巴巴望著兩人交合處閃爍的水光，口中逸出按捺不住的急促細喘。" : "") + leadTop.name + "低笑著抽出沾滿瑩亮愛液的火熱，轉身將早已被撩撥得渾身發燙的" + secBot.name + "拉進懷裡從後貫入，緊接著依次將" + botNames + "每一個人都深深填滿佔有，每一次換人貫入時緊緻各異的灼熱吸咬皆帶來截然不同的銷魂快感，整張寬闊大榻上連綿起伏著此起彼伏的柔膩哭喘。";
    } else {
      gp4 = virginSnippet + "寬闊大榻上，" + tops.length + "位攻方與" + bottoms.length + "位受方終於徹底合為一體！" + leadTop.name + "分開" + leadBot.name + "修長微顫的雙腿，穩穩扶住纖韌腰胯，將早已硬脹灼燙的渴望順著濕滑穴口一寸寸深深貫入到底；緊挨在身畔的" + secTop.name + "亦同步將" + secBot.name + "自後圈進滾燙懷中，沉腰沒入那處柔嫩溫熱的幽深秘境。" + (totalCount >= 5 ? "其餘同修亦在觸手可及的咫尺間緊密相貼，唇舌交纏與肌膚碰撞聲連成一片，甚至在換氣間隙交換起彼此的手掌、輕吻發燙的耳骨與鎖骨，連空氣裡都浮動著交融後的甜膩暖氣。" : "") + "攻方們清晰感受到被極致緊熱軟肉密密實實纏咬吞吸的銷魂實感，每一次向深處推進都像被濕暖浪潮層層裹挾，爽得脊背發麻、額角青筋微跳、呼吸粗重如火；而受方們則同時承受著被粗碩滾燙之物徹底撐開填滿、直抵最深敏感軟肉的滅頂脹麻，十指深陷身畔人的汗濕肌理，腰腹隨著每一次緩慢抽送泛起細密戰慄，口中接連溢出又脆又軟的破碎泣吟：「啊……唔嗯！好深、太漲了……別同時頂那裡……哈啊……腰要融化了……嗯啊！」彼此相鄰的急促喘息、衣褥摩挲與水滋滋的抽插聲相互催化，攻方們偶爾在視線交會間默契加快律動，令帳內氣氛瞬間攀升至前所未有的灼熱高潮。";
    }

    // Movement 5: Escalating Group Rhythm, Chorus of Moans & Emotional Climax (~620 chars)
    var gp5 = (drawnFormation ? ("眾人隨即變換為「" + drawnFormation.name + "」——" + drawnFormation.desc) : "") +
      (groupPhys.texts.length ? groupPhys.texts.join("") : "") +
      "隨著《上善訣》周天大陣徹底運轉開來，淡金與淺粉交織的靈韻在" + totalCount + "道緊密交纏的修長身影間奔騰不息。攻方們不再克制力道，雙手緊扣著泛紅微顫的腰臀加快了深淺衝刺的節奏，清脆響亮的肉體拍擊聲與黏膩水聲在寂靜秘閣裡交響不斷。晶瑩汗珠沿著凌厲下顎線與微弓脊背大顆大顆滾落，滴在彼此滾燙泛粉的胸膛、鎖骨與平坦小腹上，很快融作一片反光的薄濕。受方們早已被綿密如雨點的精準頂弄撞得神思俱醉、眼眸瀲灩含淚，平日裡的清冷端方與矜持傲骨徹底化作烏有，修長小腿無力地掛在攻方腰側隨著兇猛力道陣陣顛簸，喉間壓抑不住的叫床聲一浪高過一浪、高低錯落宛若絕美春曲：「啊……哈啊！不行了……那個地方被一直磨得好酸……唔啊！別這麼快……要壞掉了……嗯啊啊！」攻方們聽著耳畔如此直白動情的哭吟與急喚，理智徹底崩斷，一邊重重俯身吮吻著他們淚濕的眼角與發燙脖頸，一邊啞聲低喘著反覆逼問：「舒不舒服？記住了，今夜誰讓你這樣哭出來的……叫我的名字！」在鋪天蓋地的感官浪潮與靈氣共鳴中，原本殘存的一絲忌諱與醋意盡數燒成最熾烈純粹的愛欲，每一個相擁與換手都透著令人魂飛魄散的親密默契。";

    // Movement 6: Synchronized Multi-Climax, Ejaculation & Creampie Overflow (~650 chars)
    var gp6 = "";
    if (didCreampie) {
      gp6 = "極致歡愉如決堤山洪般轟然到達最終頂峰！攻方們一手牢牢按住受方不斷戰慄的腰胯狠命深頂敏感軟點，一手同步探至身前握住受方早已紅腫發燙、淚光盈盈的前端急促套弄。前後夾擊之下，" + botNames + "接連如遭雷擊般驟然弓起修長脊背，腳趾緊緊蜷縮，口中迸出一連串高亢發顫的破碎泣喊：「啊——不行了！要去了……裡面好燙……啊哈啊！」劇烈高潮席捲全身，受方們紛紛率先攀上極樂雲端，滾燙濃白的精液自微顫前端一股股急促噴湧而出，濺滿了自己劇烈起伏的雪白胸腹、鎖骨與身旁同修的掌心。高潮痙攣瞬間，濕熱緊緻的後穴不受控制地瘋狂絞緊吸吮，將深埋在內裡的碩大硬熱夾得銷魂蝕骨！這一下致命緊絞徹底點爆了所有攻方壓抑到極限的狂潮！" + topNames + "喉間相繼滾出低沉性感的沙啞嘶吼，緊鎖著懷中人迷離失神、淚眼緋紅的絕美容顏，" + (tops.length > 1 ? "輪番狠狠挺腰頂至最幽深的花心盡頭，接二連三將積蓄已久、滾燙濃稠的熾熱精元毫無保留地一股股盡數噴射進受方體內深處！" : "狠狠挺腰撞入最幽深盡頭，將積蓄已久的滾燙濃稠精元毫無保留地盡數射入受方體內深處！") + "灼熱白濁接連沖刷過敏感內壁，燙得受方連連抽搐哽咽，小腹甚至微微發燙發脹。待最後一位攻方終於依依不捨地緩緩退身抽出時，幾聲曖昧清晰的啵響接連響起，被徹底操開得紅腫微張、尚在無意識微縮抽搐的後穴口再也兜不住過於飽滿的滾燙精華，大量濃稠乳白的精液混合著透明體液" + (brokeRearList && brokeRearList.length > 0 ? "與幾抹艷麗淡紅初血" : "") + "汩汩自穴口湧流而出，順著光潔泛粉的臀縫與微顫大腿內側蜿蜒流淌，在身下素白雲錦大褥上浸出大片濕熱狼藉的痕跡，眾人汗濕的胸腹、腰窩與腿根間遍布交歡後閃爍微光的白濁與吻痕，滿室盡是令人窒息的香艷與靡麗。";
    } else {
      gp6 = "極致歡愉如決堤山洪般攀至最終頂峰！攻方們一邊維持著深重迅疾的節奏反覆碾壓裡頭最敏感的軟肉，一邊伸手探至身前熟練套弄著受方早已發燙微顫、頂端晶瑩滲液的前端。雙重刺激與周圍此起彼伏的喘息聲徹底擊潰了最後防線，" + botNames + "紛紛眼眸迷離、雙頰緋紅如醉，纖長睫毛被汗水與淚意黏作一綹綹，修長脖頸無力後仰，喉間溢出一連串清脆甜軟的高亢泣吟：「唔啊……不行了、好酸好漲……要到了……快抱緊我……啊——！」伴隨劇烈痙攣與腳趾蜷緊，受方們相繼登上極樂巔峰，熱燙濃稠的白濁一股股噴濺於彼此緊貼起伏的胸口、雪白鎖骨與微汗掌心之間。緊緻後穴在高潮裡瘋狂絞緊抽搐，一陣陣濕熱吸吮直把攻方們逼至失控邊緣；然而念及今夜斂息不欲令受方意外懷胎，" + topNames + "在神魂顛倒的最後關頭皆憑驚人定力咬牙及時抽身，幾乎在退離紅腫微張穴口的同一剎那接連低吼釋放，數道滾燙濃稠的精液盡數灑落在受方平坦微顫的小腹、細瘦腰窩、泛紅臀肉與光潔大腿內側之上。溫熱乳白汁液順著泛粉肌膚肌理緩緩流淌滑落，在素白雲錦被褥上留下片片曖昧水痕，與細密汗水交織出一幅極盡香艷動人的絕美畫卷，眾人久久渾身微痙、緊緊相擁著急喘難以平復。";
    }

    // Movement 7: Chaotic Tender Afterglow (~420 chars)
    var gp7 = "狂風驟雨般的" + totalCount + "人合歡終於在滿室氤氳靈光中漸漸歸於平靜，秘閣內唯餘琉璃燈芯輕微的劈啪聲與寬大錦榻上此起彼伏的綿長喘息。攻方們誰也沒急著離榻，反而默契地一同扯過寬大軟被覆住眾人汗濕的肩背，又以靈氣烘熱數張細軟錦帕，輪流細心替癱軟得連手指都抬不起來的受方擦去額際汗珠、泛紅胸口與大腿內側仍在緩緩滴落的黏膩水漬。每當暖帕輕輕擦過尚且發燙敏感的腰腿處，受方都會低哼著輕顫一下，順勢把滾燙的臉頰埋進身旁寬厚胸膛裡，聽著四面八方沉穩有力的心跳與低聲呢喃。雖四肢酸軟無力，眾人丹田內的靈氣卻因這場周天大交融變得前所未有地圓潤澎湃，窗外月華柔和傾瀉，將這張十指交扣、滿室春色與溫情交織的大榻映照得如夢似幻。";

    var gTags = [];
    if (drawnFormation) gTags.push(drawnFormation.name);
    if (drawnGroupPlay) gTags.push(drawnGroupPlay.name);
    if (groupArtifact) gTags.push(groupArtifact.name);
    if (groupPhys.tags.length) gTags = gTags.concat(groupPhys.tags);

    return {
      title: totalCount + "P 合歡共修 · " + modeLabel + "（深度長篇）",
      roleSummary: "攻方：" + topNames + "　受方：" + botNames + (styleObj ? "　情趣：" + styleObj.name : "") + (venueObj ? "　場地：" + venueObj.name : "") + (drawnFormation ? "　陣型：" + drawnFormation.name : ""),
      paragraphs: [gp1, gp2, gp3, gp4, gp5, gp6, gp7],
      results: aftermath,
      tags: gTags,
      becamePregnant: pregnantResults && pregnantResults.length > 0,
      brokeRearVirgin: brokeRearList && brokeRearList.length > 0,
      isLongMode: true,
      isGroup: true,
      pillowChoices: groupPillowChoices
    };
  };
})(window.XianApp);
