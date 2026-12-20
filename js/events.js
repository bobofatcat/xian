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
        var hhPeer = (protag && protag.fami === 0) ? "同門" : "合歡宗友人";
        var hh = [
          { text: pn + "與" + hhPeer + nn + "徹夜品茗閒談，交流修仙界美男榜排位與雙修心得，相處甚歡", love: 5, lust: 3 },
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

  // Disciple / child teaching event templates (act5) — strictly non-romantic for minors & protagonist's blood kin!
  app.getTeachEvent = function (protag, disciple) {
    var pn = app.pLink(protag);
    var dn = app.pLink(disciple);
    var isChildOrMinor = !disciple || disciple.age < 16 ||
      (app.Engine && app.Engine.isBloodKin ? app.Engine.isBloodKin(protag, disciple) : (disciple.parents && disciple.parents.indexOf(0) !== -1));
    var innocentPool = [
      { text: pn + "細心教導" + dn + "修煉心法，對方悟性極佳，靈氣精進不少", love: 5, lust: 0, exp: 320 },
      { text: pn + "在演武場指點" + dn + "練習海潮劍法，一招一式頗具章法", love: 4, lust: 0, exp: 260 },
      { text: pn + "帶著" + dn + "下山逛街買了不少靈點心，" + dn + "吃得雙眼發亮，一路滿心歡喜地跟著身旁", love: 7, lust: 0, exp: 120 },
      { text: pn + "考核了" + dn + "近日修為，見其進境神速不禁頷首嘉獎，" + dn + "頓時幹勁十足", love: 5, lust: 0, exp: 380 }
    ];
    if (isChildOrMinor) {
      return innocentPool[Math.floor(Math.random() * innocentPool.length)];
    }
    var pool = innocentPool.concat([
      { text: pn + "察覺" + dn + "神色低落，溫言寬慰開導許久；其實" + dn + "暗暗盼著師尊的溫柔能永遠只屬於自己", love: 7, lust: 6, exp: 140 },
      { text: dn + "小心翼翼地問" + pn + "是否永遠都不會離開自己，聽見肯定的答覆後欣喜得整夜難眠", love: 8, lust: 7, exp: 180 },
      { text: pn + "支使" + dn + "幫忙整理珍藏畫冊，" + dn + "翻開幾頁便紅透了耳根，卻仍乖乖收好", love: 6, lust: 5, exp: 100 }
    ]);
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
      if (app.Engine && typeof app.Engine.getNpcArchetype === "function") {
        arch = app.Engine.getNpcArchetype(npc);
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
      },
      spirit_sword: {
        datePrefix: "他指尖微光流轉出清越劍鳴，眼底倒映著" + call + "的身影帶著本命契印獨有的虔誠，",
        dateLine: "「" + call + "，我自你精血神識化形而生，此生劍鋒所指唯護你一人。」",
        pillowLine: "「" + call + "，劍歸鞘、心歸你，只要你在，我便永不離散。」",
        intimateNote: npc ? (npc.name + "與你靈魂相連地低喚「" + call + "」，凜冽劍意在觸碰你的瞬間盡數化作貼骨溫柔。") : ""
      },
      spirit_dragon: {
        datePrefix: "他俊朗眉目間流露太古真龍的桀驁與專情，修長手臂自然將" + call + "圈進滾燙胸膛，",
        dateLine: "「" + call + "，真龍逆鱗唯你可觸，誰敢傷你分毫我便焚盡九天！」",
        pillowLine: "「" + call + "，我的龍魂與元靈早與你性命相繫，生生世世都別想離開我。」",
        intimateNote: npc ? (npc.name + "滾燙吐息拂過耳畔低喚「" + call + "」，太古龍威盡化作只為你傾覆的偏執守護。") : ""
      },
      spirit_phoenix: {
        datePrefix: "他赤瞳生輝如浴火暖陽，輕挽住" + call + "的手腕指尖帶著令人沉溺的溫熱靈焰，",
        dateLine: "「" + call + "，鳳凰涅槃百世也唯認你這一位心上人，莫要讓我久等。」",
        pillowLine: "「" + call + "，有我涅槃真火溫養你經脈，往後歲月你只管安心依偎在我身側。」",
        intimateNote: npc ? (npc.name + "眸光瀲灩地輕聲喚著「" + call + "」，赤鳳暖焰隨著相擁緩緩渡入你周身經脈。") : ""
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
      return x.id !== npc.id && x.live && !x.fly && x.age >= 16 && x.love >= 45 &&
        !x.isCauldron && !(app.Engine.isNpcAbducted && app.Engine.isNpcAbducted(x)) &&
        !(app.Engine.isMarriedToOther && app.Engine.isMarriedToOther(x)) && !x.blessedMarriage &&
        !(app.Engine.isBloodKin && app.Engine.isBloodKin(protag, x));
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
            reply: "你未曾敷衍遮掩，平靜道出自己心意與" + (protag.fami === 0 ? "合歡宗之道" : "自身修道之念") + "。" + nn + "凝視你許久，眼底的戾氣漸漸散作無奈與縱容，輕歎一聲替你理好衣領：「罷了，" + call + "只要肯時常回來見我便好。」"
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
      dungeon:    "禁制重重的秘窟深藏於地底靈脈之中，四壁刻滿流轉幽光的鎖靈符陣，將外界日月交替盡數隔絕。唯獨石壁高處兩盞長明緋燈透出曖昧而沉鬱的暖紅微光，把床榻邊那道細長玉鍊的影子拉得老長。空氣裡飄散著冷冽松木氣息與一絲揮之不去的淡甜薰香，每一次玉鍊隨動作輕碰，都會在寂靜空曠的秘室裡激起清脆冷響，平日高不可攀的威儀與克制在此間被滾燙偏執的慾火焚燒殆盡。",
      ice_lotus:  "萬年冰蓮泉嵌在極北寒玉谷底，池心那朵晶瑩剔透的九瓣冰蓮吐納著冰涼仙霧，池水卻因地脈火眼滋養而透出溫潤暖意。冰涼霧氣拂過肩頸與發燙耳垂，水下卻緊貼著彼此滾燙得幾乎灼人的身軀，冰火兩重天般的極致觸感順著脊椎一路竄入丹田。每一道靈氣在經脈裡流轉都將殘留濁氣與丹毒滌盪一空，水花隨著喘息與擁吻輕輕拍打白玉池壁，清冽蓮香與濃郁情慾交纏成令人神魂顛倒的溫柔深淵。",
      bamboo_sword: "古劍閣外的萬頃翠竹在夜風裡沙沙作響，青石小亭四面垂著素色輕紗，細碎月光穿過修長竹葉落在兩人半解的衣襟與鎖骨上。夜露帶著草木清冽微涼沾濕髮梢，一旁的古劍在劍鞘中發出低沉溫馴的清鳴，彷彿也感應到主人體內湧動的真元。林間靜得連衣袂摩挲與彼此驟然加重的呼吸聲都清晰可聞，於天地清幽竹海之間卸下世俗束縛，肌膚相貼的滾燙溫度反倒比深閨紅帳更教人心跳如擂鼓。",
      jade_star_sea: "九天瑤池星海懸於雲霄之上，腳下是緩緩流淌的銀河星砂與柔若無骨的七彩仙霞，整片無垠天幕都化作只屬於彼此的寬廣玉榻。星輝如碎銀般落在兩人微汗的胸膛與緊扣的十指之間，仙霧輕輕托起交纏的身軀，彷彿隨時會隨雲浪浮沉於萬里天河。此間沒有凡塵俗務與歲月大限的逼迫，唯有浩瀚星光映照著彼此眼中毫無保留的癡戀與滾燙慾潮，連喘息與愛語都化作星河裡久久不散的纏綿仙音。"
    };
    var shortMap = {
      boudoir:    "紅紗帳內龍涎沉香嫋嫋升起，窗外落櫻輕叩木櫺，暖黃燭影映在素錦帷幔上，連空氣都沾染了微醺甜意。",
      spring:     "半山靈泉霧氣蒸騰如白紗，月光灑落水面，溫熱水波輕拍肩背，霧色朦朧裡彼此吐息幾乎融成一處。",
      boat:       "雲江畫舫隨波輕晃，窗外萬家燈火倒映江面，船艙內錦褥軟如雲絮，每聲低吟皆隨水波蕩開漣漪。",
      sword_hall: "清冽月華如流水傾瀉進劍閣，平日一絲不苟的仙袍散落玉榻邊，清冷空間裡盡是壓抑許久的熾熱悸動。",
      temple:     "古剎白蓮燈影輕晃，檀香尚未散盡，玉質佛珠滑落枕畔，凡塵戒律在滾燙擁抱間悄然潰散。",
      star_room:  "星台靜室穹頂懸著微光星盤，陣紋流轉映照在汗濕的鎖骨與眼角，四周萬籟俱寂唯餘急促心跳。",
      dungeon:    "禁制密布的石室幽暗深沉，壁上長明緋燈投下曖昧微光，玉鍊輕響間瀰漫著濃烈得令人窒息的獨佔欲。",
      ice_lotus:  "萬年冰蓮泉上寒霧繚繞、水下卻滾燙如火，冰火交織的極致觸感隨蓮香滲入肌骨，連濁氣丹毒皆在纏綿間悄然化散。",
      bamboo_sword: "古劍閣外翠竹沙沙作響，夜露微涼沾濕衣襟，素紗亭內滾燙擁吻與林間劍意清風交纏得令人沉醉。",
      jade_star_sea: "九天瑤池星海仙霞漫天，星砂雲霧托起緊貼的身軀，無垠銀河之下唯餘彼此纏綿難分的滾燙呼吸與低吟。"
    };
    return isLong ? (longMap[venueId] || "") : (shortMap[venueId] || "");
  }

  // Build interactive post-intimacy pillow-talk choices (incorporating archetype voice & custom nickname)
  function buildPillowChoices(topPerson, bottomPerson, didCreampie, brokeRearVirgin, wasAlreadyPregnant) {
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
          : (wasAlreadyPregnant
            ? "掌心輕覆溫熱孕腹，柔聲渡入安神靈氣呵護腹中胎兒"
            : (didCreampie ? "掌心覆上微熱小腹，柔聲期盼今夜能否結出兩人血脈" : "依偎著聽他急促心跳，靜靜調息運轉方才交融的靈氣")),
        desc: "好感 +3 · 靈氣額外精進",
        love: 3, lust: 3, exp: 260,
        reply: brokeRearVirgin
          ? pName + "聞言身軀微微一僵，旋即用力回抱住你，額頭抵著你的肩窩久久不語，唯有溫熱吐息與緊扣的十指訴說著此生難忘的悸動。"
          : (wasAlreadyPregnant
            ? pName + "神色溫柔如水，輕輕將滾燙掌心覆在溫熱孕腹上緩緩渡去安神靈氣，低語道：「" + call + "胎息安穩得很，快安心睡一覺吧。」"
            : (didCreampie
              ? pName + "眸光驟然變得極為深沉柔和，寬大溫熱的掌心覆在你的手背上，一同輕撫著尚存滾燙精元的小腹，低語道：「" + call + "若真能有屬於你我的孩子，我必傾盡畢生修為護你們父子周全。」"
              : pName + "含笑收緊懷抱，配合著你的呼吸節奏引導殘餘靈息歸入丹田，靜謐帳中餘韻綿長，令人神思俱醉。"))
      }
    ];
  }

  // v16/v19: 3-Pool Independent Non-Repeating Draw Helper (True lovers draw freely without consuming pools; supports optional filterFn)
  app.drawIntimatePoolItem = function (world, poolName, isTrueLover, filterFn) {
    var pools = app.INTIMATE_POOLS;
    if (!pools || !pools[poolName] || !pools[poolName].length) return null;
    var list = filterFn ? pools[poolName].filter(filterFn) : pools[poolName];
    if (!list.length) list = pools[poolName];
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
      // Clear only items from this filtered subset (or full pool if unfiltered)
      if (filterFn) {
        var subsetIds = list.map(function (it) { return it.id; });
        world.usedIntimatePools[poolName] = used.filter(function (id) { return subsetIds.indexOf(id) === -1; });
      } else {
        world.usedIntimatePools[poolName] = [];
      }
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

  // v23: Comprehensive pregnancy sensory & psychological prose for ALL long scenes (2P & NP, Top OR Bottom OR Both, Early/Mid/Late, Consensual & Cauldron/Captive!)
  function getPregnancyIntimateProfile(tops, bottoms, opts) {
    opts = opts || {};
    var newlyPregIds = opts.newlyPregIds || [];
    var isForced = !!opts.isForcedCaptive;
    var isHighLewd = !!opts.isHighLewd;
    var isGroup = !!opts.isGroup;
    var topList = Array.isArray(tops) ? tops : (tops ? [tops] : []);
    var botList = Array.isArray(bottoms) ? bottoms : (bottoms ? [bottoms] : []);

    var pregBots = botList.filter(function (b) { return b && b.pregnant && newlyPregIds.indexOf(b.id) === -1; });
    var pregTops = topList.filter(function (t) { return t && t.pregnant; });
    if (pregBots.length === 0 && pregTops.length === 0) {
      return { hasAny: false, tags: [], sceneText: "", afterglowBit: "", aftermathNotes: [] };
    }

    var describeStage = function (p) {
      var days = (p.pregnant && p.pregnant.days) || 0;
      var pm = Math.min(10, Math.floor(days / 30) + 1);
      var stage = pm <= 3 ? "early" : (pm <= 7 ? "mid" : "late");
      var twins = !!(p.pregnant && p.pregnant.isTwins && pm >= 5);
      var label = (stage === "early" ? "孕早期" : (stage === "mid" ? "孕中期顯懷" : "孕晚期臨產")) + "·第" + pm + "月" + (twins ? "雙胎" : "");
      return { pm: pm, stage: stage, twins: twins, label: label };
    };

    var tags = [];
    var parts = [];
    var notes = [];
    var afterglowBit = "";
    var leadT = topList[0] || { name: "攻方" };
    var leadB = botList[0] || { name: "受方" };

    if (pregBots.length > 0 && pregTops.length > 0) {
      var pbDual = pregBots[0];
      var ptDual = pregTops[0];
      var sbD = describeStage(pbDual);
      var stD = describeStage(ptDual);
      tags.push("雙方有孕：" + ptDual.name + "、" + pbDual.name);
      parts.push("更教人屏息的是，" + ptDual.name + "（" + stD.label + "）與" + pbDual.name + "（" + sbD.label + "）竟雙雙身懷有孕！兩人刻意改以溫柔側擁相依，彼此微熱發脹的孕腹在錦褥間輕輕相觸卻不敢半分重壓，能清晰感覺到對方小腹傳來的雙重溫熱胎息與急促心跳，羞恥與奇異暖意交織著每一次緩慢深入。");
      notes.push("【雙孕溫存】" + ptDual.name + "（" + stD.label + "）與" + pbDual.name + "（" + sbD.label + "）皆身懷六甲，交融時格外避護胎腹。");
      afterglowBit = "兩人輕輕互撫彼此溫熱孕腹、渡入安神靈氣，靜靜聆聽腹中安穩胎息。";
      return { hasAny: true, tags: tags, sceneText: parts.join(""), afterglowBit: afterglowBit, aftermathNotes: notes };
    }

    if (pregBots.length > 0) {
      var pb = pregBots[0];
      var sb = describeStage(pb);
      var isFatherHere = topList.some(function (t) { return t && pb.pregnant && t.id === pb.pregnant.fatherId; });
      tags.push("受方有孕：" + pb.name + "（" + sb.label + "）");
      if (isForced) {
        if (sb.stage === "early") {
          parts.push("最殘酷的是，" + pb.name + "腹中已悄然懷有" + sb.pm + "月身孕（" + (isFatherHere ? "猶帶舊情胎息" : "尚懷他人骨肉") + "），小腹雖未顯山露水卻格外溫熱敏弱。" + leadT.name + "大掌帶著惡意冷笑覆上他平坦微燙的小腹反覆揉按，刻意利用孕早期異常充血軟燙的敏感體質狠狠欺負；" + pb.name +
            (isHighLewd
              ? "明知腹有胎兒卻擋不住孕期成倍放大的淫蕩酥麻，護著小腹哭喘討歡：「啊哈……裡面剛懷上就好燙好敏感……慢、輕點頂進去別傷到孩子……嗯啊！」"
              : "雙手死死護住微熱小腹、臉色慘白淚聲哀求：「不要這麼狠……我肚子裡已有身孕……求你別傷到孩子……嗚！」"));
        } else if (sb.stage === "mid") {
          parts.push("幽暗燈影下，" + pb.name + "那處懷胎第" + sb.pm + "月" + (sb.twins ? "雙胎" : "") + "、已然圓潤顯懷的雪白孕肚在鎖靈紅紋映照下格外觸目！" + leadT.name + (isGroup ? "等人" : "") + "眸色暗紅如狂，粗糙大掌肆意揉捏他繃得滑嫩溫熱的圓潤孕腹，將人強按成側臥或伏跪姿態避開直接重壓，卻毫無節制地享用孕中期極端濕軟吸咬的充血後穴；" + pb.name +
            (isHighLewd
              ? "眼看圓潤孕肚隨抽插微微晃動，羞恥反化作滅頂春潮，失神哭喘：「啊哈……顯懷的肚子好漲、裡面軟得發癢……輕著肚子用力頂裡面……啊啊！」"
              : "驚恐萬分地雙手緊緊托護住高挺孕腹，淚如雨下地哽咽掙扎：「唔……別壓到孕肚！孩子在裡面動了……住手、別再往深處撞了……嗚啊！」"));
        } else {
          parts.push("更驚心動魄的是，" + pb.name + "已臨第" + sb.pm + "月臨產高孕，高高隆起的沉重孕肚繃得雪白晶亮、胸前脹奶發燙的紅莓亦滲出清甜乳液！" + leadT.name + (isGroup ? "等人" : "") + "既忌憚傷及臨盆胎兒又對這具絕艷孕軀垂涎欲滴，從後方扣住腰臀將孕腹墊於軟枕之上，一手惡劣擠揉溢乳胸膛、下身直搗產前極致軟滑的滾燙幽口；" + pb.name +
            (isHighLewd
              ? "挺著沉甸甸的高隆孕肚被前擠乳汁後頂深處，羞恥快感直衝腦門：「啊哈……臨盆前還被這樣操……奶水都溢出來了……托好肚子再頂深些……啊啊！」"
              : "護著沉重欲墜的臨盆孕腹渾身發抖，哭得幾近窒息：「唔……快要臨產了……求你們放過孩子……別再折磨我了……嗚嗚！」"));
        }
        notes.push("【孕期遭強採】" + pb.name + "身懷「" + sb.label + "」仍遭強行採補，所幸對方避開直接壓腹，腹中胎氣驚險未散。");
        afterglowBit = pb.name + "顧不得滿身狼藉，顫抖著雙手死死護住" + (sb.stage === "early" ? "微熱小腹" : "隆起孕肚") + "探查腹中微弱胎息。";
      } else {
        if (sb.stage === "early") {
          parts.push("因知" + pb.name + "腹中剛結成第" + sb.pm + "月胎息、尚處嬌弱孕早期，" + leadT.name + (isGroup ? "等人" : "") + "動作刻意放得格外輕緩珍重，寬大溫熱的掌心始終輕覆於那處隱隱發燙的平坦小腹渡入溫和安胎靈氣；孕早期格外敏銳溫熱的內壁緊密吸咬著每一寸緩慢研磨，惹得" + pb.name + "眼角泛紅羞軟輕吟：「慢些……肚子裡才剛有身孕，怎麼裡面比平日還燙還軟……哈啊……」");
        } else if (sb.stage === "mid") {
          parts.push("燭光柔和勾勒出" + pb.name + "已然顯懷第" + sb.pm + "月" + (sb.twins ? "雙胎" : "") + "的圓潤雪白孕腹，輕撫上去甚至能感應到一縷活潑微弱的胎動靈光。" + leadT.name + (isGroup ? "等人" : "") + "體貼避開正面壓迫，改由身後或側臥穩穩托住沉暖孕肚緩緩深磨，孕中期異常充血軟嫩的幽深內壁層層緊裹，令" + pb.name + "一手按著溫暖孕腹、一手攀住愛人肩頭羞泣輕喘：「嗯啊……肚子裡的孩子都被你鬧得微微發燙了……輕點頂那裡、好滿好軟……哈啊！」");
        } else {
          parts.push("已屆第" + sb.pm + "月臨產孕晚期的" + pb.name + "孕肚高高隆起如圓月，腰身微痠、胸前茱萸亦因脹奶微微飽滿泛紅。" + leadT.name + (isGroup ? "等人" : "") + "以軟錦墊妥他沉甸甸的孕腹，自後細細擁抱親吻他汗濕頸側，一邊溫柔揉吮溢著甘甜乳液的敏感胸口、一邊在極致鬆軟濕暖的孕晚期後穴中輕重緩急地細膩研磨，哄得" + pb.name + "淚眼朦朧、安心又羞恥地軟聲泣吟：「哈啊……好脹好熱……抱緊我的肚子……輕些、快要受不住了……唔嗯！」");
        }
        notes.push("【孕期專屬溫存】" + pb.name + "正處「" + sb.label + "」，交融時全程護胎渡氣，腹中胎氣安穩溫潤。");
        afterglowBit = leadT.name + "溫柔拭去" + pb.name + "額間細汗，掌心久久貼合於其" + (sb.stage === "early" ? "溫熱小腹" : "圓潤孕腹") + "上緩緩渡氣安胎。";
      }
    } else if (pregTops.length > 0) {
      var pt = pregTops[0];
      var st = describeStage(pt);
      tags.push("攻方有孕：" + pt.name + "（" + st.label + "）");
      if (isForced) {
        parts.push("更令人心驚的是，居高臨下強壓採補的" + pt.name + "自身竟也身懷第" + st.pm + "月身孕（" + st.label + "）！他毫不在意自己" + (st.stage === "early" ? "隱隱發燙的小腹" : "已然隆起的溫熱孕腹") + "，一掌穩護己腹、另一掌狠扣" + leadB.name + "腰肢強令其承接每一記灼熱深頂，帶著孕期格外偏執躁動的佔有欲冷笑低喘：「就算本座有孕在身，照樣能把你操得求饒！」");
        notes.push("【有孕攻方強採】" + pt.name + "身懷「" + st.label + "」仍強勢主導採補，威勢未減半分。");
        afterglowBit = pt.name + "冷眼整理衣袍，指尖漫不經心撫過自己" + (st.stage === "early" ? "微熱小腹" : "溫熱孕腹") + "確認胎氣無虞。";
      } else {
        parts.push("尤為旖旎動人的是，今夜居於主導的" + pt.name + "自身正身懷第" + st.pm + "月身孕（" + st.label + "）！" + (st.stage === "early" ? "小腹內初結的溫熱生機令他體溫比平日更加滾燙渴愛，" : "已然" + (st.stage === "mid" ? "圓潤顯懷" : "高隆沉暖") + "的雪白孕腹隨著相貼輕輕蹭過" + leadB.name + "腰背，") + leadB.name + "察覺愛人孕腹溫熱起伏，心軟得一塌糊塗，主動調整角度半撐腰肢溫柔迎合，免教他太過費力動了胎氣，眼眸含水軟聲低哄：「你還懷著孩子呢……別太使勁，靠著軟枕讓我自己動著伺候你便好……唔嗯！」");
        notes.push("【有孕攻方溫存】" + pt.name + "正值「" + st.label + "」，受方體貼配合避護其孕腹，雙方情意倍增。");
        afterglowBit = leadB.name + "事後連忙反手輕抱住" + pt.name + "汗濕腰身，細心替他輕揉微痠後腰並將溫熱掌心貼上孕腹安胎。";
      }
    }

    return { hasAny: true, tags: tags, sceneText: parts.join(""), afterglowBit: afterglowBit, aftermathNotes: notes };
  }

  // v22: Lewdness-tier (0..4) + Forced-Captive aware bedroom behavior, moans, initiative & climax helper
  // Strict rule: Captive/forced bottoms NEVER invite penetration ("快進來"/"動一動") unless lewdness >= 70!
  function getLewdBedroomProfile(topPerson, bottomPerson, opts) {
    opts = opts || {};
    var bVal = (opts.effBotLewd !== undefined) ? Math.floor(opts.effBotLewd) : Math.floor((bottomPerson && bottomPerson.lewdness) || 0);
    var bDispVal = Math.floor((bottomPerson && bottomPerson.lewdness) || 0);
    var tVal = Math.floor((topPerson && topPerson.lewdness) || 0);
    var bTierObj = app.getLewdnessTier ? app.getLewdnessTier(bVal) : { tier: 0, name: "青澀純情" };
    var bDispTierObj = app.getLewdnessTier ? app.getLewdnessTier(bDispVal) : bTierObj;
    var tTierObj = app.getLewdnessTier ? app.getLewdnessTier(tVal) : { tier: 0, name: "青澀純情" };
    var bt = bTierObj.tier;
    var bName = bottomPerson ? bottomPerson.name : "受方";
    var tName = topPerson ? topPerson.name : "攻方";
    var isForced = !!opts.isForcedCaptive;

    // Captive / Forced Extraction below lewdness 70: reluctant, humiliated, protesting — NEVER begging to be entered!
    if (isForced && bVal < 70) {
      var forcedProfiles = [
        // Tier 0 (0-19): terrified & shocked resistance
        {
          tierName: bDispTierObj.name, bVal: bDispVal, tTierName: tTierObj.name, tVal: tVal,
          foreplayReact: bName + "平日潔身自好、從未受過這等褻瀆，被鎖靈玄鏈死死扣住雙腕動彈不得，驚怒得渾身發抖，只能竭力併攏長腿躲避那雙肆意遊走的滾燙大掌。",
          fingerCry: "「唔……住手！別拿髒手往那裡摸……滾開……嗚！」",
          entryCry: "「啊——好痛、太粗了！退出去……別往裡頭硬頂……嗚嗯！」",
          rhythmReact: bName + "屈辱得眼眶通紅、死命咬緊下唇不肯順從，卻敵不過丹田鎖靈紋源源催發的灼熱藥火，修長身軀在重重貫穿下不受控地劇烈痙攣，淚水順著泛紅眼尾滾落，喉間擠出壓抑又破碎的泣罵：「嗚……住手……別頂那裡……混帳、放開我……嗚啊！」",
          topTease: tName + "看著他滿臉屈辱淚痕卻被鎖靈紋逼得內壁發軟緊咬，眼底掠過殘酷快意低笑：「嘴上罵得再狠有何用？你這身子在禁紋下早誠實得抖個不停了……」",
          climaxCry: "「嗚啊——不要、停下來！身子不聽使喚了……別……啊！」",
          npEntryCry: "「唔……放開！別這麼多人一起碰那裡……退出去……嗚嗯！」",
          npReact: "淪為階下爐鼎的" + bName + "哪曾經歷過這般多人圍獵採補的屈辱折磨，雙腕高懸於鎖鏈間拚命掙動卻徒勞無功，晶瑩淚珠順著緋紅臉頰大顆滑落；儘管內心怒火滔天、齒關咬出血味，鎖靈禁紋催動的生理戰慄卻仍無情沖垮防線，從唇齒間逼出絕望而破碎的泣喘：「嗚……滾開……別一個接一個往裡頭塞……住手、會壞掉的……嗚啊！」"
        },
        // Tier 1 (20-44): angry resistance fighting traitorous heat
        {
          tierName: bDispTierObj.name, bVal: bDispVal, tTierName: tTierObj.name, tVal: tVal,
          foreplayReact: bName + "怒視著步步逼近的強敵，即便鎖靈禁紋已將小腹燒得泛粉發軟，仍咬牙偏過臉去拒絕迎合，雙腿死死繃緊抗拒對方扳開。",
          fingerCry: "「唔嗯……放開我！別在裡面亂摳……滾出去……哈啊！」",
          entryCry: "「啊——太深了……別再往裡頭擠了……快退出去……嗚！」",
          rhythmReact: bName + "滿腔羞憤幾乎焚毀理智，十指死死摳進冰冷玄玉榻沿竭力抵抗體內翻湧的陌生麻意，卻在對方刻意反覆碾磨軟心時徹底卸了力氣，眼尾掛淚地哽咽發顫：「唔……別磨那裡……不許那樣頂……放開……哈啊！」",
          topTease: tName + "扣緊他汗濕發抖的細腰冷笑壓深：「越是掙扎，裡頭咬得越緊……何必再裝什麼仙門清高？」",
          climaxCry: "「唔啊——不行……不要在這種時候……停下……啊！」",
          npEntryCry: "「啊——別兩邊一起壓上來！快退開……不要碰那裡……嗚嗯！」",
          npReact: "身陷鎖靈囚籠的" + bName + "被數名敵修團團圍困，滿心羞恨卻偏偏無力掙斷玄鐵鎖鏈；雖然早非懵懂初哥，可被仇敵這般當作器物輪番採補仍教他如墜冰窖，身體被藥香與禁紋逼出陣陣濕熱戰慄，卻仍倔強偏頭哭喘拒斥：「唔……別同時揉那裡……你們這群無恥之徒……快滾開……嗚嗯！」"
        },
        // Tier 2 (45-69): experienced body trembling against stubborn pride, still refusing to invite!
        {
          tierName: bDispTierObj.name, bVal: bDispVal, tTierName: tTierObj.name, tVal: tVal,
          foreplayReact: bName + "身軀早已諳熟歡愉記憶，指尖剛掃過敏感帶便羞恥地不受控戰慄滲水，可骨子裡的傲氣仍令他冷眼瞪視敵修、咬死牙關絕不主動張腿求歡。",
          fingerCry: "「唔……別用那種下流手法磨那裡……混帳、快把手拿開……哈啊！」",
          entryCry: "「啊——好滿、好燙……別趁人之危頂這麼深……快退開……唔嗯！」",
          rhythmReact: bName + "比誰都清楚體內被精準撞擊的軟處正瘋狂竄起電流般快感，最教他屈辱崩潰的是身體竟在禁紋催化下本能地收縮吸咬，他只能羞憤地抬臂遮住泛紅淚眼，聲音發抖地咬牙低斥：「哈啊……別得意……我才不要順從你……快停下來……唔嗯啊！」",
          topTease: tName + "感受到內壁不自覺的濕熱絞吮，貼著他滾燙耳廓戲謔啞笑：「嘴裡喊著停下，後頭倒比誰都誠實……再多採幾回，看你還嘴不嘴硬！」",
          climaxCry: "「啊——住手！被逼到頂峰了……可惡、不要射進來……啊！」",
          npEntryCry: "「唔嗯……這麼多人別一齊擠進來……快退開……可惡……哈啊！」",
          npReact: "深諳情事的身軀此刻反成最致命的弱點——" + bName + "被數道滾燙身軀前後夾制，每一下精準碾過敏感點的深頂皆激起難以抑止的滅頂痠麻，令他腰腿軟得發顫、連自尊都搖搖欲墜；然而神智尚未徹底沉淪於淫慾，他仍含著滾燙羞淚咬牙抗拒：「哈啊……別拿那種眼神看我……身子只是中了禁紋……快滾出去……唔嗯啊！」"
        }
      ];
      return forcedProfiles[Math.min(bt, 2)];
    }

    // High-lewdness (>= 70) Captive/Forced Extraction: conditioned carnal body completely betrays resistance and shamelessly begs for entry!
    if (isForced && bVal >= 70) {
      if (bt >= 4) {
        return {
          tierName: bDispTierObj.name, bVal: bDispVal, tTierName: tTierObj.name, tVal: tVal,
          foreplayReact: "早已修成極樂媚骨的" + bName + "雖腕鎖玄鐵、明知身陷敵手，偏偏鎖靈禁紋一灼便勾起滿身深入骨髓的淫蕩渴求，幽口瞬間春水四溢，竟無力抗拒地自己挺腰蹭向滾燙大掌。",
          fingerCry: "「啊哈……裡面癢瘋了……手指不夠……快、快點進來把爐鼎插滿……嗯啊！」",
          entryCry: "「啊——哈啊！全頂進來了……好粗好燙……快用力動起來操開我……別停啊！」",
          rhythmReact: "被高階淫蕩本能徹底支配的" + bName + "在玄鐵鎖鏈的清脆晃響中早已忘了羞恥與防備，紅腫濕滑的軟穴貪婪地主動吸絞吞吐，他淚眼迷離地挺起汗濕胸膛放聲浪叫討歡：「啊哈啊——太爽了……身子好淫蕩、就算被鎖著也想要得受不了……再用力往最深處撞爛那一點……快把滾燙白濁全射進來灌滿我……啊啊！」",
          topTease: tName + "爽得喉間滾出低沉嗜血喘笑，狠捏他泛紅臀肉重重深鑿：「不愧是調教透了的極樂媚骨……才剛鎖上床榻，就自己浪叫著求我操進來了！」",
          climaxCry: "「啊哈——要瘋了、被操到高潮了！精液好燙……再多射幾股進來灌滿吧……啊——！」",
          npEntryCry: "「啊哈啊——別光磨外面……快一個個頂進來把這具身子填滿……嗯啊！」",
          npReact: "一身極樂媚骨在鎖靈陣與多人包圍下徹底潰堤失守，" + bName + "雙腕懸吊於玄鏈之上竟不知羞恥地自己大張雙腿迎向眾人，每一寸雪肌泛起妖冶桃紅、幽口春水直淌，神魂顛倒地放聲浪叫求歡：「啊哈啊——好淫蕩、被這麼多根同時頂進去要化掉了！誰也別停、輪流用力操穿我……快把滾燙濃精全射進深處流滿全身吧……啊啊！」"
        };
      }
      return {
        tierName: bDispTierObj.name, bVal: bDispVal, tTierName: tTierObj.name, tVal: tVal,
        foreplayReact: "平日淫蕩值已高的" + bName + "雖遭鎖靈紋制住、起初還欲強撐傲氣，偏偏身軀對情慾早已極度敏銳飢渴，指尖才剛觸及敏感處便雙腿發軟濕透，羞恥地主動扭腰蹭向對方熱源。",
        fingerCry: "「啊……哈啊！別只用手指摳了……裡面空得發癢……快、快點進來吧……唔嗯！」",
        entryCry: "「啊——哈啊！終於進來了……好大好燙……撐得好滿……別停，快動一動……唔嗯！」",
        rhythmReact: "久經情潮浸泡的身軀徹底背叛了殘存理智，" + bName + "白皙長腿竟在鎖鏈輕響中無意識地勾纏上" + tName + "勁腰迎合撞擊，臉頰酡紅、滿口羞恥又放浪地哭喘討歡：「啊哈啊——明明不該這樣……可裡面好癢好爽……用力頂深些！快把滾燙精液全都射進最深處灌滿我……啊啊！」",
        topTease: tName + "看著爐鼎主動纏腰迎合的浪蕩模樣，眸底暗火熊熊低啞嘲弄：「嘴上剛才還裝貞烈，現在反倒自己叫著求我快進來……真真是天生淫骨！」",
        climaxCry: "「啊——不行了、要被操到去了！快射進來……全部灌進最裡頭……哈啊啊！」",
        npEntryCry: "「啊哈……別只圍著摸了……快些頂進來填滿裡面……好癢啊……嗯啊！」",
        npReact: "高淫蕩體質在鎖靈禁紋催化下徹底失去克制，" + bName + "身陷數位攻方包圍卻反被無邊肉慾衝昏神智，泛粉臀瓣竟在玄玉榻上主動起伏吞吐著每一記粗碩深頂，水霧迷離地放聲嬌喚討歡：「啊哈啊——太滿太爽了……明明被綁著卻濕得一塌糊塗……別客氣、輪流用力頂進來把滾燙精液全灌進我體內吧……嗯啊啊！」"
      };
    }

    // Consensual 2P & NP profiles strictly scaled across Tiers 0..4
    var profiles = [
      // Tier 0 (0-19): 青澀純情 — shy, bashful, flustered, never brazenly commands "快進來"/"動一動"
      {
        tierName: bDispTierObj.name, bVal: bDispVal, tTierName: tTierObj.name, tVal: tVal,
        foreplayReact: bName + "初涉雲雨仍顯青澀，被撥弄得雙頰透紅、下意識抬手遮眼輕顫，卻連指縫都泛著羞怯薄粉，咬緊下唇強忍細喘。",
        fingerCry: "「唔……別、別亂摳那裡……太羞人了……好怪又好麻的感覺……嗚！」",
        entryCry: "「嗚啊……全進來了……好緊好漲……先、先別急著動，讓我緩一緩……唔！」",
        rhythmReact: bName + "平日端方又涉世未深，修長雙腿羞澀微顫地掛在對方腰側，死命咬著自己泛紅指節想憋住聲音，卻仍從唇縫漏出又嫩又軟的發抖哭吟：「唔……別、別那樣看那裡……太羞人了……一直頂到奇怪的地方……慢些……嗚嗯！」",
        topTease: tName + "見他這副青澀發抖卻甘願張開承歡的模樣，眼底赤紅啞聲哄問：「害羞什麼？憋著不叫，裡面倒誠實得咬這麼緊……」",
        climaxCry: "「嗚啊——不行、那裡好酸……要、要出來了……太羞人了……啊！」",
        npEntryCry: "「唔……太滿了……這麼多人看著好羞恥……慢、慢些來……嗚嗯！」",
        npReact: "平素清純青澀的" + bName + "哪曾經歷過這般多人圍伺的香艷陣仗，耳根紅得幾乎滴血、身軀羞恥緊繃得直打顫，一邊無力推拒一邊卻在連綿頂弄下潰不成軍，哭腔發軟地斷續哀求：「唔……別這麼多人一起看……好羞恥……慢些頂……嗚嗯！」"
      },
      // Tier 1 (20-44): 漸解風情 — shy warmth, melting soft cries, still tender rather than brazen
      {
        tierName: bDispTierObj.name, bVal: bDispVal, tTierName: tTierObj.name, tVal: tVal,
        foreplayReact: bName + "已漸解修真男伴間的床第風情，雖耳尖泛紅仍含羞反手勾住" + tName + "脖頸，主動微微抬高腰臀迎向溫熱掌心。",
        fingerCry: "「啊……哈啊！手指好燙……裡面軟得發麻……輕些揉那裡……唔嗯！」",
        entryCry: "「嗯啊……進來了……撐得好滿好燙……你、你慢些磨那裡……哈啊！」",
        rhythmReact: bName + "雙頰緋紅、淚光瀲灩，修長小腿無力環住對方精瘦腰身隨著律動起伏，不再一味死忍，喉間逸出一聲聲柔膩甜軟的顫吟：「啊……哈啊！每次頂到那一點就全身發軟……別老逗我……快些抱緊我……唔嗯！」",
        topTease: tName + "聽得心神盪漾，貼著他滾燙耳廓啞聲低笑：「比頭幾回乖多了……現在是不是越發喜歡被我填滿了？」",
        climaxCry: "「啊——不行了！裡面好熱好漲……要去了……快抱緊我……啊哈！」",
        npEntryCry: "「嗯啊……進來了……裡面撐得好滿好燙……你們慢些動……哈啊！」",
        npReact: "漸解風情的" + bName + "在幾雙滾燙大掌間雖仍帶著幾分薄羞，修長雙臂卻已本能地交替勾住攻方脖頸索吻，身軀愈發軟綿濕熱，清脆甜膩的呻吟在帳內高低起伏：「哈啊……別同時揉那裡……腰要軟掉了……再抱緊點……唔嗯啊！」"
      },
      // Tier 2 (45-69): 諳熟情事 — experienced, warmly inviting entry & deep rhythm
      {
        tierName: bDispTierObj.name, bVal: bDispVal, tTierName: tTierObj.name, tVal: tVal,
        foreplayReact: bName + "早已諳熟雙修妙趣，熟練解開對方衣帶並主動分開修長雙腿蹭過滾燙硬熱，眼波流轉間盡是勾人春意。",
        fingerCry: "「啊……哈啊！裡面早就濕軟得發癢了……別光用手逗，進來抱我……唔嗯！」",
        entryCry: "「啊——哈啊！全進去了……好深好燙……撐得好實……動起來抱緊我……唔嗯！」",
        rhythmReact: bName + "熟知體內最銷魂的敏感深處，竟反客為主配合著抽插節奏輕輕擺動細腰迎合吞吐，清脆勾魂的叫床聲毫不掩飾地迴盪帳中：「啊……哈啊！就是那裡……用力頂深些！把裡面撞開……好酸好爽……別停啊……嗯啊啊！」",
        topTease: tName + "被他主動迎合的緊緻吸咬夾得額角青筋微跳，低啞笑罵：「越發懂得勾人了……腰扭得這麼浪，想要我頂多深？」",
        climaxCry: "「啊哈啊——對、就這樣狠狠頂著射進來……要去了……好滿好燙……啊——！」",
        npEntryCry: "「啊——哈啊！全頂進來了……好深好燙……動起來吧……唔嗯！」",
        npReact: "早已諳熟情事的" + bName + "非但不再怯場，反而如魚得水地主動抬腰吞吐迎合每一記深頂，修長手指熟練勾扯身旁攻方衣襟索要深吻，浪軟動聽的叫床聲直教全場血脈僨張：「啊……哈啊！換人進來了……兩邊一起磨得好爽……再用力頂深點……嗯啊啊！」"
      },
      // Tier 3 (70-89): 浪蕩嬌纏 — bold, wrapping legs tight, brazen explicit cries begging for creampie
      {
        tierName: bDispTierObj.name, bVal: bDispVal, tTierName: tTierObj.name, tVal: tVal,
        foreplayReact: bName + "情慾早已修至浪蕩嬌纏之境，才剛被指尖輕揉乳尖與穴口便濕水橫流，雙腿主動大大敞開並含住對方手指吮吸挑逗。",
        fingerCry: "「啊哈……裡面癢死了！別用手指吊胃口……快把熱鐵插進來操我……唔嗯！」",
        entryCry: "「啊——哈啊！好大好硬……全頂進最深處了……別停，快用力動起來……唔嗯！」",
        rhythmReact: bName + "徹底放開所有矜持，白皙長腿死死交疊鎖緊" + tName + "勁腰催促重撞，汗濕嫩臀浪蕩地主動往粗碩熱鐵上狠坐，放聲浪叫討歡：「啊哈啊——好大好硬！用力操我……裡面癢死了、快把濃精全射進最深處灌滿我……啊啊！」",
        topTease: tName + "被這副淫靡浪蕩的模樣徹底燒斷理智，狠揉他泛紅臀瓣喘笑：「小騷貨嘴越發不饒人……今夜定把你小腹灌得滿滿當當！」",
        climaxCry: "「啊——好爽、要被操壞了！快射進來……全部灌進子宮最裡頭……哈啊啊！」",
        npEntryCry: "「啊哈啊——別磨蹭了！快些用力頂進來把裡面操開填滿……嗯啊！」",
        npReact: "本就浪蕩嬌纏的" + bName + "置身數位絕色攻方之間徹底釋放野性，雙腿大大敞開主動晃動泛粉臀瓣吞吐粗碩火熱，一雙水霧瀲灩的眼眸勾魂攝魄地掃過眾人，直白放浪地高聲討歡：「啊哈啊——別客氣、一個個輪流用力頂進來！前面後面都要……快把濃燙精液全都射進我體內灌滿……嗯啊啊！」"
      },
      // Tier 4 (90-100): 極樂媚骨 — utterly carnal, dripping at a touch, ecstatic filthy begging & multi-wave climax
      {
        tierName: bDispTierObj.name, bVal: bDispVal, tTierName: tTierObj.name, tVal: tVal,
        foreplayReact: bName + "一身極樂媚骨早已浸透歡愉記憶，光聽見喘息聲便全身泛起妖冶桃紅、幽口春水直淌，毫無羞恥地自己扳開臀瓣催促插入。",
        fingerCry: "「啊哈……光摸就流滿水了……快把粗硬熱鐵捅進來狠狠操我……等不及了！」",
        entryCry: "「啊哈——全埋進最深處了！好燙好脹……快些狠命撞爛那一點……別停啊！」",
        rhythmReact: bName + "雙眸徹底翻起極樂迷離水霧，紅腫濕滑的軟穴彷彿生出獨立神智般瘋狂吸絞吞吐，他放浪地挺起濕亮胸膛任汗水流淌，滿口香艷淫語浪叫不斷：「哈啊……不行了、好淫蕩的感覺……裡面一張一合咬死你了……再用力撞爛那一點……快把滾燙白濁全射進來……還要、再多灌幾股進來……啊——！」",
        topTease: tName + "爽得頭皮發麻、喉間滾出野獸般低嘶：「天生媚骨的尤物……全身上下每處都這麼會咬人，看我今夜不把你頂到哭暈在榻上！」",
        climaxCry: "「啊哈——要瘋了、又高潮了！精液好燙……再射深一點、全部流滿出來也沒關係……啊——！」",
        npEntryCry: "「啊哈啊——好淫蕩、快全插進來同時填滿吧……還要更深更重……啊啊！」",
        npReact: "修成極樂媚骨的" + bName + "在鋪天蓋地的肉慾包圍中如登仙境，每一寸雪肌都泛起誘人春紅、幽口春水四溢，他竟放浪地反手按住上方攻方腰胯拼命向下坐吞，同時吐出濕熱丁香小舌舔弄身側硬熱，毫無保留地浪叫求歡：「啊哈啊——太爽了……好淫蕩、被這麼多根一起填滿要化掉了！誰也別停、輪流把我操穿……快把滾燙精液全灌進最深處流出來吧……啊啊！」"
      }
    ];
    return profiles[bt] || profiles[0];
  }

  // v22: Deep psychological inner monologue when a virgin and/or unbroken Yuan Yang cultivator is forcibly extracted as a captive cauldron
  function getCaptiveVirginYangPsych(botName, topName, brokeRearVirgin, hadUnbrokenYang, isCaptureMoment, isHighLewd, isNp) {
    if (!brokeRearVirgin && !hadUnbrokenYang) return "";
    var momentLead = isCaptureMoment ? "甫一戰敗落網便遭押進密室鎖上玄鏈，" : "身陷暗室鎖靈禁制之中，";
    if (brokeRearVirgin && hadUnbrokenYang) {
      if (isHighLewd) {
        return momentLead + botName + "心頭仍猛然湧起一陣寒意與苦澀——多年苦守的先天純淨元陽與完好無損的處子之身，竟終究在淪為階下爐鼎的屈辱裡雙雙失守於" + topName + (isNp ? "等強敵" : "") + "之手；可這絲清冷不甘才掠過靈台，早被情慾浸透的身軀竟已可恥地隨著鎖靈紋發熱發軟。";
      }
      return momentLead + botName + "胸口宛若遭萬年冰刃狠狠剖開，刺骨絕望與屈辱瞬間淹沒靈台：自踏入仙途以來苦苦珍藏、本欲留待摯愛良人的先天純淨元陽與清白處子之身，竟要在這暗無天日的囚籠裡、在玄鐵鎖鏈與恥辱淚光下被" + topName + (isNp ? "等強徒" : "") + "生生強奪榨乾！他指尖冰涼發顫，心底一遍遍嘶喊不甘卻連半絲真元都提不起。";
    }
    if (brokeRearVirgin) {
      if (isHighLewd) {
        return momentLead + botName + "雖素來渴求情愛歡愉，然從未真正敞開承接過人的完好後穴處子之身，此刻竟要在鎖鏈束縛下獻予強敵，心緒一時混雜著失落、驚慌與難以自抑的滾燙躁動。";
      }
      return momentLead + botName + "望著居高臨下逼近的" + topName + "，脊背頓時泛起刺骨寒意——自己從未任人碰觸過的清白處子後穴，今日竟要在毫無反抗之力的囚籠裡遭仇敵強行撕裂玷污！屈辱與恐懼絞緊咽喉，熱淚瞬間盈滿泛紅眼眶。";
    }
    // hadUnbrokenYang only
    if (isHighLewd) {
      return momentLead + botName + "清晰察覺丹田內多年溫養未失的先天純淨元陽正隨禁紋劇烈動盪，一旦遭敵修強榨便前功盡棄，心底雖泛起強烈不甘，可酥麻熱流卻已順著小腹迅速蔓延全身。";
    }
    return momentLead + botName + "駭然感應到丹田深處苦修多年的先天純淨元陽正被鎖靈陣瘋狂牽引外洩，那股珍貴根基遭敵人強行掠奪的無力感與羞辱如墜冰淵，令他齒關緊咬、眼底盡是悲憤與寒意。";
  }

  // v22: Dedicated vivid bottom-side bodily & psychological reaction to extreme NP formations (especially gf_double_dragon!)
  function getFormationBottomReaction(drawnFormation, botName, topNames, isForcedCaptive, botLewdVal) {
    if (!drawnFormation) return "";
    var isHighLewd = botLewdVal >= 70;
    if (drawnFormation.id === "gf_double_dragon") {
      var sens = "當兩根同樣滾燙粗碩、青筋跳動的性器並排擠上同一處狹窄後穴入口時，" + botName + "整具身軀瞬間繃緊如拉滿的長弓！原本吞納一根便已緊繃發燙的柔軟褶皺被硬生生撐展至近乎撕裂的極限，兩股截然不同的灼熱輪廓一齊碾開幽口深擠而入，火辣辣的異物脹滿感直衝天靈蓋；每當兩名攻方一進一退或同步重磨，兩根硬熱緊貼著彼此同時刮擦過左右兩側敏感內壁與深處軟心，雙倍的粗脹壓迫與銷魂摩擦令" + botName + "雙腿劇烈抽搐、腳趾死命蜷緊，眼眶瞬間湧出失控熱淚！";
      if (isForcedCaptive && !isHighLewd) {
        return sens + botName + "驚恐得臉色發白、拚命搖頭哭喊掙扎，崩潰地想把身子往後縮卻被死死扣住腰胯動彈不得：「不、不要！一根已經撐不住了，怎麼可能塞進兩根……會裂開的！快退出去一根……好脹好痛、要壞掉了……嗚嗚啊！」";
      }
      if (!isForcedCaptive && !isHighLewd) {
        return sens + botName + "被這等聞所未聞的極致撐脹震得神智發白，十指死死揪緊身旁愛人肩背顫聲驚呼，既害怕撐裂又被雙重刮擦激得尾椎陣陣過電：「唔啊……兩根一齊進來太勉強了……好撐、裡面脹得快炸開了……慢、慢一點動……兩邊同時磨到那裡受不住了……啊哈！」";
      }
      return sens + "短暫的瀕臨撕裂脹痛甫一過去，體內被雙倍粗碩徹底塞滿填實、連一絲空隙都不留的極致充實感瞬間點燃了" + botName + "骨子裡的淫蕩瘋狂！他淚眼迷離地大張雙腿任由紅腫穴口死死箍緊兩根熱鐵，放浪高亢地哭叫討歡：「啊哈啊——兩根一起塞進來了！撐得滿滿當當好爽……裡面被同時磨爛了……別停、一起用力往最深處頂進來吧……啊啊！」";
    }
    if (drawnFormation.id === "gf_spitroast") {
      if (isForcedCaptive && !isHighLewd) {
        return "口腔被前方粗碩硬熱強行撐開塞滿、咽喉酸脹作嘔的同時，後方又遭狠命重撞貫穿，" + botName + "連完整呼救都發不出來，只能被前後夾擊得淚水橫流、從被填滿的唇角溢出支離破碎的「唔唔」窒息嗚咽！";
      }
      if (isHighLewd) {
        return "前口含吞滾燙硬熱、後穴承受深沉重撞的雙重貫穿徹底讓" + botName + "陷入極樂狂喜，他一邊含糊吮吸著嘴裡脹熱、舌尖討好打轉，一邊主動向後頂翹泛粉臀瓣吞吃深頂，銀絲順著微張嘴角滑落胸膛，發出誘人無比的「唔嗯……哈啊」淫靡水聲！";
      }
      return "前口後穴同時被炙熱填滿的衝擊令" + botName + "眼眸濕潤迷離，連呼吸都變得凌亂困難，只能努力放鬆下顎含住前方火熱，同時在後方每一下深頂時從喉間震出又軟又悶的顫吟：「唔嗯……太滿了……喘不過氣了……唔！」";
    }
    if (drawnFormation.id === "gf_fullseal") {
      if (isForcedCaptive && !isHighLewd) {
        return "上下前後所有出口皆被敵修徹底封死占據，" + botName + "陷入無處躲閃、連換氣都由不得自己的窒息絕境，淚水浸濕臉頰、渾身無力軟癱在數雙強勢臂彎裡絕望輕顫！";
      }
      return "渾身上下每一處敏感帶皆同時遭滾燙唇掌與粗硬封鎖佔有，" + botName + "被鋪天蓋地的感官狂潮淹沒得徹底失去思考能力，唯餘急促喘息與一聲聲失神發軟的泣吟在人群中央高低迴盪！";
    }
    if (drawnFormation.id === "gf_relay") {
      if (isForcedCaptive && !isHighLewd) {
        return "才剛遭前一人粗暴撞擊至渾身發抖，紅腫發燙的穴口還未及閉合，下一位敵修便已迫不及待接力頂入深處！這般毫無喘息餘地的連環採補令" + botName + "徹底絕望哭喘：「不要……剛才還沒緩過來……別再換人進來了……嗚！」";
      }
      return "一波未平一波又起的輪番接力讓" + botName + "根本無暇回神，敏感微張的後穴剛記住前人的形狀便又迎來另一股嶄新炙熱撐開深頂，連綿不絕的陌生角度衝擊直教他腰肢軟成春水、哭喘聲一浪高過一浪！";
    }
    if (drawnFormation.id === "gf_triple_dragon") {
      if (isForcedCaptive && !isHighLewd) {
        return "三道滾燙粗碩輪番且雙龍交錯塞滿後穴與微張濕唇，極致撐脹逼得" + botName + "眼角湧出崩潰熱淚、雙腿抖得連站都站不住，只剩從喉間擠出的絕望嗚咽：「唔唔……三個人太勉強了……下面快被撐壞了……停下來……嗚！」";
      }
      return "三名攻方密不透風的極限包圍與交替雙龍深頂徹底點燃了" + botName + "每一寸神經，紅腫微翻的幽口與濡濕唇瓣皆被滾燙硬熱撐滿填實，他失神仰頭、淚眼迷離地浪聲高叫：「啊哈啊——三個一起來太滿了……裡面全被磨軟了……再深一點、別停啊！」";
    }
    if (drawnFormation.id === "gf_train") {
      return "首尾相連的連鎖律動令" + botName + "同時感受著前後兩端交匯的極致酥麻——前方溫熱緊裹的吸吮與後方每一次狠命貫穿交織震盪，直惹得整排相連的汗濕身軀同時痙攣喘息、浪叫此起彼伏！";
    }
    if (drawnFormation.id === "gf_469" || drawnFormation.id === "gf_twin_spitroast") {
      return "兩位受方近在咫尺互相聽見彼此破碎泣吟與水滋滋的抽插聲響，羞恥與同步高潮的狂潮相互催化，" + botName + "泛紅眼尾掛著水光與身畔同伴對視一眼，腰胯便不受控地軟成春水、高聲哭喊著迎向後方連綿深頂！";
    }
    return "";
  }

  // v83: Distinct bedroom temperament, physical habits & dialogue across all 12 cultivation factions
  var SECT_BEDROOM_PROFILES = {
    0: {
      tag: "合歡宗 · 魅骨雙修",
      top: "身為合歡宗修士，{T}舉手投足皆透著渾然天成的風流與勾魂媚意，深諳陰陽交融之道，每一下挺腰進退都帶著恰到好處的溫熱靈韻，一邊貼耳低笑挑逗一邊故意緩慢研磨敏感深處，直教人神魂飄搖。",
      bot: "合歡宗心法早已把{B}一身血脈溫養得極為通透勾人，甫一相貼便熟練運轉陰陽吐納，柔韌細腰自發迎合著每一次深頂起落，內壁更是像懂得吞吐採補般一波波軟熱絞吸，連吐出的嬌喘都沾著勾魂蝕骨的甜膩春意。"
    },
    1: {
      tag: "凌霄宗 · 清貴破戒",
      top: "平日裡在凌霄宗端方清冷、以正道禮法自持的{T}，此刻卻徹底卸下仙門架子，動作看似克制沉穩實則暗藏滾燙佔有欲，每一次深沉頂入都帶著正道靈氣特有的溫醇灼熱，耳根微紅卻死死扣緊懷中人不肯鬆手半寸。",
      bot: "向來在凌霄宗清貴高潔、不染塵埃的{B}，在帳中越想守住正道修士的端方矜持便越是耳尖滴血，雙手緊抓錦褥極力壓抑嗓音，偏生每遭重重頂中深處還是忍不住洩出一聲破碎顫吟，那股清冷神壇被徹底拉入紅塵的極致反差令人血脈沸騰。"
    },
    2: {
      tag: "藥王谷 · 醫道點穴",
      top: "精通歧黃丹道與人體經脈的{T}雙指總帶著一縷清苦草木藥香與溫滑自製靈露，撫過脊背與腰眼時猶如醫者細診般精準拿捏每一處隱秘敏穴，指腹稍一按揉便引得懷中人全身過電般發軟出水，徹底喪失反抗力氣。",
      bot: "久浸百草丹香的{B}肌膚微暖細膩、帶著淡淡甘草與藥花清氣，身為藥王谷修士明明對自身經絡穴位瞭若指掌，偏偏被撫弄到腰尾與深處軟點時還是羞得眼眶泛紅，一邊斷續喘息著低唸「別按那處死穴……會壞掉的……唔啊！」一邊身子徹底軟成春水。"
    },
    3: {
      tag: "妙音門 · 靈韻嬌吟",
      top: "出身妙音門的{T}修長十指靈巧如撫古琴，揉捏挑逗的節奏宛若急弦繁音般輕重緩急錯落有致，時而溫柔漫撥令人心癢難搔，時而驟然疾進直搗軟心，專愛俯身貼著耳畔傾聽懷中人被自己逼出的婉轉哭吟。",
      bot: "妙音門修士{B}天生一副清婉空靈的好嗓子，床第間被頂得失神時溢出的喘息與叫床聲宛如珠落玉盤、婉轉纏綿得直往骨縫裡鑽，體內情動真元甚至會隨著高亢泣吟泛起細密靈韻震顫，震得緊連深處酥麻銷魂、教攻方差點當場繳械。"
    },
    4: {
      tag: "萬劍山 · 孤傲劍骨",
      top: "常年練劍的{T}一身清瘦緊實薄肌、指腹與掌心帶著微微摩挲出火花的劍繭，在床上同樣透著萬劍山劍修特有的凌厲專注與霸道直白，不擅花言巧語，卻憑著驚人腰力與沉穩頻率如出鞘利劍般狠準長驅直入，每一下皆直刺最深軟處。",
      bot: "懷抱孤高劍心的{B}脊背筆直削瘦、連腰腹都透著劍修緊緻流暢的線條，平日裡冷若霜雪絕不低頭，此刻被抵進最深處卻仍倔強咬緊下唇強撐傲骨，直至被反覆頂穿防線才眼角泛紅溢出一聲極力壓抑的沙啞悶哼，這副劍骨軟化的模樣叫人徹底失控。"
    },
    5: {
      tag: "星機閣 · 算盡心防",
      top: "擅卜天機與窺測人心的{T}即便在雲雨之間亦帶著星機閣特有的從容清冷，眼波深邃如星海，彷彿早已算準懷中人每一寸心防與最受不住的敏感弱點，慢條斯理地一步步拆解對方矜持，看著人軟在自己掌心失神哭求。",
      bot: "向來算無遺策、冷靜自持的星機閣修士{B}，唯有在床榻之上徹底失了分寸——明明洞悉對方下一個動作意圖，身體卻偏偏先於理智陣陣戰慄發軟，眼角泛起薄紅與罕見的慌亂羞恥，低喘著呢喃「算盡天機……偏偏算不過你這般折騰……唔！」"
    },
    6: {
      tag: "大自在殿 · 禪心破戒",
      top: "來自大自在殿的{T}周身尚縈繞著一縷清冽檀香，一串圓潤溫熱的紫檀佛珠垂滑在汗濕腕間，平日裡慈悲禁慾的佛門高修此刻卻為情慾徹底破戒，眼尾泛紅、粗重低喘著扣緊懷中人瘋狂沉腰深頂，清淨禪心與滾燙欲火碰撞出令人戰慄的禁忌背德感。",
      bot: "平日裡晨鐘暮鼓、守戒清修的大自在殿修士{B}，此刻素白僧衣半褪露出雪白肩背，腕間佛珠隨劇烈顛簸輕撞發響、甚至滑落泛粉胸膛與緊實腿根，口中欲壓未壓的半聲佛號被猛烈頂撞徹底撞碎成水霧泣喘，這場拉佛子入紅塵的破戒沉淪香艷得教人魂飛魄散。"
    },
    7: {
      tag: "十萬大山 · 妖性熾烈",
      top: "體內流淌上古妖血的{T}體溫遠比常人滾燙如火，滿室散發著令人頭暈目眩的濃郁妖香與野性侵略感，情到深處甚至按捺不住妖族天性，俯身以微尖犬齒輕咬住懷中人汗濕後頸與鎖骨反覆吮吸留下領地印記，動作狂熱兇猛得彷彿要將伴侶徹底吞拆入腹。",
      bot: "來自十萬大山的妖修{B}身軀格外柔韌熾熱，一旦被撩動情潮便難抑血脈裡的野性敏感，額際隱約浮出微顫妖紋、連修長腿根與腰肢都像靈尾般緊緊纏絞住對方精腰不放，眼眸亮得驚人地發出帶著奶啞野氣的急促泣喘，直教人恨不能狠狠欺負到底。"
    },
    8: {
      tag: "修仙世家 · 貴冑墮落",
      top: "自幼養尊處優的修仙世家貴公子{T}骨子裡透著優雅從容與不容置喙的掌控欲，縱然行雲雨之事亦極重情調細節，指尖慢條斯理摩挲著每一寸雪白肌理、在對方耳畔以溫雅卻霸道的語調輕聲調戲，將人疼愛得又羞又軟。",
      bot: "出身顯赫世家、向來錦衣玉食且頗具傲氣的{B}，肌膚細嫩得稍一捏揉便浮起清晰紅印，在帳中既帶著世家少主嬌貴愛逞強的口吻低聲斥嗔，又在被徹底撐滿頂弄時紅著眼尾顯出無助墮落的脆弱媚態，滿身沾滿白濁狼藉的貴公子模樣最是銷魂。"
    },
    9: {
      tag: "散修 · 江湖野氣",
      top: "久歷九州生死風浪的散修{T}毫不拘泥仙門虛禮，愛欲直接滾燙而帶著孤注一擲的江湖野氣，緊緊攬住懷中人汗濕脊背大開大合地肆意貫穿，力道粗獷卻充滿將今宵當作永恆的熾烈珍惜，每一下重撞都直擊靈魂深處。",
      bot: "自由慣了的散修{B}少了仙門高牆下的扭捏作態，在情潮湧上時坦率滾燙得令人驚艷，長腿主動勾上對方腰側緊密貼合，汗濕的指尖深陷對方背肌、嗓音沙啞直白地急促喘叫著要得更深，那股毫無保留的熱烈生機教人愛不釋手。"
    },
    20: {
      tag: "魔域 · 狂肆掠奪",
      top: "身負霸道魔元的魔域強者{T}眼底燃燒著狂妄與病態偏執，熱騰騰的魔氣將帳中空氣烘得危險又靡麗，極愛在雪白鎖骨、腰側與臀瓣咬出深紅牙印，伴隨低沉狂肆的啞笑強勢貫穿最深處，誓要把身下人從身軀到神魂徹底烙上屬於魔域的印記。",
      bot: "魔域出身的{B}本就性情桀驁艷烈，即便身為承接的一方也絲毫不見怯弱，眼波染滿妖冶紅光、修長雙腿緊夾精腰反而挑釁般用力收緊濕熱內壁主動迎撞，一邊咬牙浪笑挑逗一邊被頂得眼角泛淚、在近乎虐戀的劇烈碰撞中攀上失控高潮。"
    },
    100: {
      tag: "自創仙宗 · 同門痴慕",
      top: "身為同出一脈的自創仙宗高修，{T}在帳中交織著敬重與壓抑許久的深沉痴迷，每一記親吻與深頂皆帶著誓死追隨的炙熱忠誠與滾燙私欲，將同宗真氣與愛意毫無保留地傾注進彼此體內。",
      bot: "受同宗道統薰陶的{B}眼底滿是毫不掩飾的仰慕與傾心，私下褪去宗門禮數後愈發乖順黏人，緊緊攀住對方汗濕肩頸、任由同源靈力在相連深處交匯沸騰，每一聲細軟低喚皆透著深情依戀。"
    }
  };

  function getSectBedroomFlavor(topPerson, bottomPerson, isForced, protagForcedTop, effBotLewd) {
    var res = { foreplayBit: "", rhythmBit: "", tags: [], aftermathNotes: [] };
    if (!topPerson || !bottomPerson) return res;
    var tFami = topPerson.fami;
    var bFami = bottomPerson.fami;
    var tProf = SECT_BEDROOM_PROFILES[tFami];
    var bProf = SECT_BEDROOM_PROFILES[bFami];
    var picked = [];
    var partnerSide = topPerson.isProtagonist ? "bot" : (bottomPerson.isProtagonist ? "top" : "both");
    var unwillingBot = !!(isForced && !protagForcedTop && (effBotLewd || 0) < 70);
    var fmtS = function (str) {
      return String(str || "").replace(/\{T\}/g, topPerson.name).replace(/\{B\}/g, bottomPerson.name);
    };
    if (unwillingBot) {
      // Under non-consensual low/mid-lewdness coercion, emphasize the dominant captor's sect style instead of voluntary bottom seduction!
      if (tProf) {
        res.foreplayBit += fmtS(tProf.top);
        res.tags.push(tProf.tag);
        picked.push(topPerson.name + "（" + tProf.tag + "）");
      }
    } else if (partnerSide === "bot" || partnerSide === "both") {
      if (bProf && !(isForced && !protagForcedTop && bFami === 100)) {
        res.rhythmBit += fmtS(bProf.bot);
        res.tags.push(bProf.tag);
        picked.push(bottomPerson.name + "（" + bProf.tag + "）");
      }
      if (tProf && tFami !== bFami && !isForced) {
        res.foreplayBit += fmtS(tProf.top);
        picked.push(topPerson.name + "（" + tProf.tag + "）");
      }
    } else {
      if (tProf) {
        res.foreplayBit += fmtS(tProf.top);
        res.tags.push(tProf.tag);
        picked.push(topPerson.name + "（" + tProf.tag + "）");
      }
      if (bProf && bFami !== tFami && !isForced) {
        res.rhythmBit += fmtS(bProf.bot);
        picked.push(bottomPerson.name + "（" + bProf.tag + "）");
      }
    }
    if (picked.length) {
      res.aftermathNotes.push("【宗門床第風韻】" + picked.join(" × ") + "——不同仙門道統與心性修為於榻間盡顯迥異反差與情調。");
    }
    return res;
  }

  // v40/v83/v84: Build bespoke sensual sensory prose for Carnal Elixirs, Engraved Carnal Marks, Developed Erogenous Zones (4 progressive tiers, coercive-aware!) & Double Climax
  function getCarnalSensoryAddons(topPerson, bottomPerson, opts) {
    opts = opts || {};
    var out = { foreplayBit: "", rhythmBit: "", climaxBit: "", tags: [], aftermathNotes: [] };
    var elix = opts.elixirObj || null;
    if (elix && elix.sceneText) {
      out.foreplayBit += "【合歡秘藥 · " + elix.name + "】" + elix.sceneText;
      out.tags.push("秘藥：" + elix.name);
      out.aftermathNotes.push("【合歡秘藥催動】本場啟用「" + elix.name + "」（" + elix.desc + "）。");
    }

    var bMark = (bottomPerson && bottomPerson.carnalMark && app.CARNAL_MARKS) ? app.CARNAL_MARKS[bottomPerson.carnalMark] : null;
    var tMark = (topPerson && topPerson.carnalMark && app.CARNAL_MARKS) ? app.CARNAL_MARKS[topPerson.carnalMark] : null;
    var activeMark = bMark || tMark;
    var markOwner = bMark ? bottomPerson : (tMark ? topPerson : null);
    if (activeMark && markOwner) {
      var skipMilk = activeMark.autoLactateText && markOwner.postpartumDays > 0;
      if (!skipMilk) {
        out.rhythmBit += markOwner.name + activeMark.sceneBit;
        out.tags.push("靈紋：" + activeMark.name);
        out.aftermathNotes.push("【合歡靈紋共鳴】" + markOwner.name + "小腹「" + activeMark.name + "」隨情潮發熱泛光，大幅放大感官與雙修收益。");
      }
    }

    var ezB = (bottomPerson && bottomPerson.erogenous) ? bottomPerson.erogenous : null;
    var ezT = (topPerson && topPerson.erogenous) ? topPerson.erogenous : null;
    var foreZones = [];
    var rhythmZones = [];
    var activeBonusNotes = [];
    var effLewdCs = opts.effBotLewd !== undefined ? Math.floor(opts.effBotLewd) : Math.floor((bottomPerson && bottomPerson.lewdness) || 0);
    var unwillingSens = !!(opts.isForcedCaptive && !opts.protagForcedTop && effLewdCs < 70);

    if (ezB && ezB.earNeck >= 15) {
      if (ezB.earNeck >= 90) {
        foreZones.push(unwillingSens
          ? ("早已被開發至「聽息動情」極境的耳骨與鎖骨才剛挨近滾燙吐息，" + bottomPerson.name + "縱然咬牙抗拒，身軀卻仍像觸電般背叛意志驟然發軟、羞憤地洩出一聲壓抑嗚咽。")
          : ("早被調教至「聽息動情」極境的耳骨與鎖骨才剛挨近滾燙吐息，" + bottomPerson.name + "便渾身像觸電般驟然發軟、眼波迷離地輕顫嗚咽，光是聽著耳畔低沉喘息便已雙腿發抖險些失神。"));
        out.tags.push("聽息動情");
        activeBonusNotes.push(bottomPerson.name + "耳骨鎖骨 " + ezB.earNeck + "（好感+2/艷名+2）");
      } else if (ezB.earNeck >= 60) {
        foreZones.push(unwillingSens
          ? ("耳骨與鎖骨早已極度敏銳，滾燙唇舌強行啃咬耳垂之際，惹得" + bottomPerson.name + "氣息一亂、難堪地僵住肩背壓下喉間顫音。")
          : ("耳骨與鎖骨處已被開發得格外敏感，滾燙唇舌才輕咬一下耳垂低語，便惹得" + bottomPerson.name + "腰腿一軟、喉間洩出止不住的羞軟細喘。"));
        out.tags.push("敏感耳頸");
        activeBonusNotes.push(bottomPerson.name + "耳骨鎖骨 " + ezB.earNeck + "（好感+1/艷名+1）");
      } else if (ezB.earNeck >= 30) {
        foreZones.push("經過數次開發，" + bottomPerson.name + "泛紅的耳根與鎖骨格外怕熱，才遭灼熱吐息掃過便激起一串細密戰慄。");
        activeBonusNotes.push(bottomPerson.name + "耳骨鎖骨 " + ezB.earNeck + "（艷名+1）");
      }
    }

    if (ezB && ezB.chest >= 15) {
      if (ezB.chest >= 90) {
        foreZones.push(unwillingSens
          ? ("已開發成「雪胸靈乳」的紅腫茱萸過於敏銳，" + topPerson.name + "粗糲指腹才隔著熱汗反覆捻扯，便逼得" + bottomPerson.name + "羞憤弓起胸膛悶哼發抖，酥麻感不受控地自胸口竄向小腹！")
          : ("已開發成「雪胸靈乳」的紅腫茱萸敏感得不可思議，" + topPerson.name + "粗糲指腹才隔著熱汗反覆一捻一扯，" + bottomPerson.name + "便驟然挺高雪白胸膛哭喘連連，酥麻快感竟直接從胸口竄至小腹、逼得身下幽穴跟著大股湧出晶瑩春水！"));
        out.tags.push("雪胸靈乳");
        activeBonusNotes.push(bottomPerson.name + "胸前茱萸 " + ezB.chest + "（好感+2）");
      } else if (ezB.chest >= 60) {
        foreZones.push(unwillingSens
          ? ("胸前高度敏化的紅腫茱萸遭大掌肆意揉捏吮咬，逼得" + bottomPerson.name + "眼眶泛紅、渾身發燙卻怎麼也止不住身軀本能的劇顫。")
          : ("胸前高度敏化的紅腫茱萸僅被掌心輕揉唇舌吮咬，便激得" + bottomPerson.name + "眼眶泛淚失聲驚叫，胸口挺得高高迎合、下身也跟著濕熱發癢。"));
        out.tags.push("敏感胸點");
        activeBonusNotes.push(bottomPerson.name + "胸前茱萸 " + ezB.chest + "（好感+1）");
      } else if (ezB.chest >= 30) {
        foreZones.push("已漸漸敏化的胸前紅點一遭吮咬便迅速腫硬發燙，" + bottomPerson.name + "呼吸陡重、不自覺繃緊胸膛低哼。");
        activeBonusNotes.push(bottomPerson.name + "胸前茱萸 " + ezB.chest + "（好感+1）");
      }
    }

    if (ezB && ezB.rear >= 15) {
      if (ezB.rear >= 90) {
        rhythmZones.push(unwillingSens
          ? (bottomPerson.name + "早經深度開發成「極樂名器」的幽穴竟在此刻背叛了主人的憤恨與抗拒，才一遭滾燙粗碩強勢闖入，層層過於敏銳的軟肉便不受控地自發發熱湧水、緊密吸附絞纏上去，教他眼眶通紅、滿心屈辱卻連半點抗力都使不出！")
          : (bottomPerson.name + "早經無數次雙修深度調教成「極樂名器」的幽穴深處彷彿生出無數靈巧滾燙的軟舌，根本不須多加擴張便自發濕亮微張主動吞含！甫一插入，層層極致敏化的內壁便精準記住" + topPerson.name + "形狀般瘋狂自主絞緊吸吮、春水不斷自紅腫穴口汩汩淌下，直把每次深頂化作滅頂快潮與澎湃靈氣！"));
        out.tags.push("極樂名器");
        activeBonusNotes.push(bottomPerson.name + "幽穴花心 " + ezB.rear + "（雙修+15%/默契+3）");
      } else if (ezB.rear >= 60) {
        rhythmZones.push(unwillingSens
          ? ("歷經開發而過於敏銳的後穴竟在強行貫穿下不受控地湧出滑熱濕液、陣陣痙攣收緊，雖滿腔憤恨抗拒，每一次深頂仍激得" + bottomPerson.name + "腰腹劇顫、羞憤咬唇壓抑著破碎喘息，眼角沁出屈辱水光。")
          : ("歷經反覆開拓而格外敏感濕軟的後穴早已食髓知味，剛被抵入便自動泛熱發軟、湧出大量滑液主動吞咬包裹，每一次深頂抽送都激得" + bottomPerson.name + "腰腹劇顫、羞恥地低喘「被你調教得一碰就濕軟成這樣……哈啊！」"));
        out.tags.push("敏感幽穴");
        activeBonusNotes.push(bottomPerson.name + "幽穴花心 " + ezB.rear + "（雙修+8%/默契+2）");
      } else if (ezB.rear >= 30) {
        rhythmZones.push(unwillingSens
          ? ("經過過往開發的幽穴早已沒了初時的生澀抗阻，遭粗暴撐開後很快在熱汗與滑液中軟化吸纏，教" + bottomPerson.name + "羞惱交加卻無力阻止精氣外流。")
          : ("經過前期數番雙修開發，" + bottomPerson.name + "原本緊澀的後穴已漸敏初綻，在玉露與體熱滋潤下很快變得軟熱貼合、順從地絞住滾燙器物吸收靈氣。"));
        out.tags.push("幽穴初綻");
        activeBonusNotes.push(bottomPerson.name + "幽穴花心 " + ezB.rear + "（雙修+4%/默契+1）");
      }
    }

    if (ezB && ezB.waist >= 30) {
      if (ezB.waist >= 90) {
        rhythmZones.push(unwillingSens
          ? ("修成「折腰媚骨」的纖韌腰眼一遭大掌死死扣住，即便咬牙掙扎仍被按得腰肢軟折、毫無防備地承受每一個刁鑽深頂角度。")
          : ("修成「折腰媚骨」的纖韌腰眼與雪白臀肉一遭大掌扣緊便本能塌腰高翹、柔順貼合每一個刁鑽深頂角度，連劇烈顛簸時也充滿妖嬈韻律。"));
        out.tags.push("折腰媚骨");
        activeBonusNotes.push(bottomPerson.name + "腰眼臀肉 " + ezB.waist + "（多人+12%/獨佔+3）");
      } else if (ezB.waist >= 60) {
        rhythmZones.push(unwillingSens
          ? ("敏感的腰眼與臀肉被滾燙掌心重捏扣緊，逼得" + bottomPerson.name + "脊骨一陣痠軟發顫，連掙扎的力道都驟然洩去大半。")
          : ("敏感的腰眼與臀肉被滾燙掌心重揉握緊便令" + bottomPerson.name + "脊骨發軟、不自覺主動搖腰迎合每一次撞擊。"));
        activeBonusNotes.push(bottomPerson.name + "腰眼臀肉 " + ezB.waist + "（多人+6%/獨佔+1）");
      } else {
        activeBonusNotes.push(bottomPerson.name + "腰眼臀肉 " + ezB.waist + "（多人+3%）");
      }
    }

    if (ezT && ezT.jadeStalk >= 30 && topPerson) {
      if (ezT.jadeStalk >= 90) {
        rhythmZones.push(topPerson.name + "已修成「玄陽御龍」控精極境，青筋畢露的滾燙碩大如臂使指，每一記重頂皆精準刮擦過最銷魂的深處花心，久戰不洩且精氣流轉毫無虛耗，直把懷中人頂得淚眼迷離、欲仙欲死。");
        out.tags.push("玄陽御龍");
        activeBonusNotes.push(topPerson.name + "前陰玉莖 " + ezT.jadeStalk + "（精氣損耗-18%/連射）");
      } else if (ezT.jadeStalk >= 60) {
        rhythmZones.push(topPerson.name + "深諳玄陽控精之道，硬脹灼燙的器物每一次抽插皆能精準碾過內壁最敏感軟肉，耐力驚人直頂得懷中人哭喘求饒。");
        out.tags.push("玄陽控精");
        activeBonusNotes.push(topPerson.name + "前陰玉莖 " + ezT.jadeStalk + "（精氣損耗-10%）");
      } else {
        rhythmZones.push(topPerson.name + "歷經雙修磨練已漸漸掌握深淺控精節奏，抽送進退沉穩有力，靈氣反哺更見流暢。");
        activeBonusNotes.push(topPerson.name + "前陰玉莖 " + ezT.jadeStalk + "（精氣損耗-5%）");
      }
    }

    if (foreZones.length) out.foreplayBit += foreZones.join("");
    if (rhythmZones.length) out.rhythmBit += rhythmZones.join("");

    var doDoubleEjac = !!(elix && elix.doubleEjac) || !!(activeMark && activeMark.doubleClimax) || !!(ezT && ezT.jadeStalk >= 90);
    if (doDoubleEjac && topPerson && bottomPerson) {
      out.climaxBit = "更銷魂的是，首輪滾燙白濁尚未平息，" + topPerson.name + "便扣緊" + bottomPerson.name + "不斷抽搐發抖的細腰再起狂潮狠命頂進最深處，連射第二股更為濃稠灼熱的精元！雙重灌注令" + bottomPerson.name + "徹底翻起失神水霧、小腹微脹發燙，濃白精液如決堤春泉般順著紅腫穴口與光潔大腿內側滴滴答答流淌不絕。";
    }
    if (ezB && ezB.chest >= 90 && bottomPerson) {
      out.climaxBit += "與此同時，" + topPerson.name + "順勢含住早已被開發成「雪胸靈乳」的發燙茱萸猛力吮吸，竟生生逼得" + bottomPerson.name + "在後穴高潮之上再疊一層尖銳銷魂的胸口戰慄高潮！";
    }

    if (activeBonusNotes.length) {
      out.aftermathNotes.push("【雙修開發實效生效】" + activeBonusNotes.join(" · ") + "（身體開發度越高，床第反應愈敏銳且雙修靈氣／好感／精氣增益越強）。");
    }
    if (opts.zoneUpdates && opts.zoneUpdates.length) {
      out.aftermathNotes.push("【敏感帶開發突破】" + opts.zoneUpdates.join("；") + "！");
    }
    return out;
  }

  // Deep Long-Form Intimate Dual-Cultivation Narrative Composer (>= 3000 Traditional Chinese chars)
  // v50 System 4: Heavenly Flame / Myriad Arts as One / Avatar Clone sensory interplay inside intimate narratives
  function getDaoMilestoneSensualAddon(world, topName, botName, isForced, hasProtag) {
    var res = { rhythmBit: "", climaxBit: "", afterglowBit: "", tags: [], aftermathNotes: [], triggeredFlameOrHarmony: false };
    if (!world || !hasProtag || isForced) return res;
    var flB = (app.Engine && app.Engine.getHeavenlyFlameBonuses) ? app.Engine.getHeavenlyFlameBonuses(world) : null;
    if (flB && flB.activeFlame) {
      var fn = flB.activeFlame.name;
      var fid = flB.activeFlame.id;
      res.triggeredFlameOrHarmony = true;
      res.tags.push("異火雙修：" + fn);
      if (fid === "cold_bone_fire") {
        res.rhythmBit += "丹田內溫養的「" + fn + "」隨情潮泛起一縷冰火交織的奇異靈息，寒意貼著發燙脊骨滑過，又在" + topName + "深頂衝撞間驟然化為沸騰熱浪，冷熱交替逼得" + botName + "肌膚起滿細密戰慄、後穴內壁緊得發顫連連絞吮。";
      } else if (fid === "fallen_heart_fire" || fid === "purifying_lotus_fire") {
        res.rhythmBit += "「" + fn + "」無形靈焰自心脈悄然散開，把兩人緊貼的肌膚烘得滑膩滾燙、細汗如珠滾落腰窩，每一記深重研磨都像有無形暖火順著相連深處直燒入神魂，惹得" + botName + "雙眸水霧更濃、吟喘愈發綿軟勾人。";
      } else {
        res.rhythmBit += "隨身煉化的「" + fn + "」在周天靈氣交匯處綻開溫潤火韻，令相貼的胸腹熱得發紅、交合深處愈發濡濕發軟，" + topName + "每每挺入都能感到那層熾熱軟肉如火蓮包覆般急切吸咬。";
      }
      if (flB.fusedTier >= 1) {
        res.climaxBit += "雙火融蓮的璀璨靈光在靈脈盡頭驟然共鳴，將這波交融快感推上更深一層雲端，餘溫久久縈繞於兩人汗濕相貼的四肢百骸。";
      }
      res.aftermathNotes.push("【異火焚情 · " + fn + "】丹田神火與雙修靈息水乳交融，肌膚敏感度與靈氣轉化倍添香艷灼熱。");
    }
    if (world.artsHarmonized) {
      res.triggeredFlameOrHarmony = true;
      res.tags.push("萬法歸一");
      res.climaxBit += "體內已修至圓融之境的「萬法歸一」正邪陰陽真氣在此刻如太極流轉相生，剛烈衝撞與陰柔承納嚴絲合縫，令雙魂在高潮震顫間暢快共鳴。";
      res.aftermathNotes.push("【萬法歸一 · 陰陽圓融】正邪真元自成太極周天，今夜雙修極盡剛柔並濟之美。");
    }
    if (world.avatarClone && world.avatarClone.active && (world.avatarClone.tier || 0) >= 1) {
      res.tags.push("化身護帳");
      res.afterglowBit += "重紗之外，本命身外化身靜立玉階替兩人擋下一切俗務打擾，帳中愛侶得以安心貪戀這份纏綿餘溫，直至微光透窗。";
    }
    if (res.triggeredFlameOrHarmony && world.stats) {
      world.stats.flameDualCount = (world.stats.flameDualCount || 0) + 1;
      if (app.Engine && app.Engine.checkAchievements) app.Engine.checkAchievements();
    }
    return res;
  }

  // Deep sensory literary 2P intimate scene (strictly tuned to 1500-2000 Traditional Chinese chars,
  // ultra-vivid steamy prose: skin heat, sweat, props, clear moans, explicit top/bottom penetration, dual climax & semen overflow)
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
    var tags = partner.tags || [];
    var isWild = fami === 20 || fami === 7 || style === "dominant";

    var isTrueLoverPair = (topPerson.partnerId === bottomPerson.id) || topPerson.isConsortOfProtag || bottomPerson.isConsortOfProtag;
    var contextTag = opts.contextTag || (opts.isCauldron ? "cauldron_extract" : (opts.isForcedSacrifice ? "forced_sacrifice" : ((topPerson.masterId === bottomPerson.id || bottomPerson.masterId === topPerson.id) ? "master_taboo" : "")));
    var effBotLewd = (opts.lewdBefore !== undefined) ? Math.floor(opts.lewdBefore) : Math.floor((bottomPerson && bottomPerson.lewdness) || 0);
    var isForcedCaptive = (contextTag === "cauldron_captive" || contextTag === "cauldron_extract" || contextTag === "forced_sacrifice" || isImprisoned);
    var isHighLewd = effBotLewd >= 70;
    var anyPrePreg2P = alreadyPregnant || !!topPerson.pregnant;
    var drawnPosture = opts.duetPosture || app.drawIntimatePoolItem(world, "duetPostures", isTrueLoverPair, function (it) {
      if (isForcedCaptive && !isHighLewd && ["dp_cowboy", "dp_missionary", "dp_lotus", "dp_revrider", "dp_spring"].indexOf(it.id) !== -1) return false;
      if (anyPrePreg2P && ["dp_prone", "dp_anvil", "dp_wall"].indexOf(it.id) !== -1) return false;
      return true;
    });
    var drawnPlay = opts.playTheme || app.drawIntimatePoolItem(world, "playThemes", isTrueLoverPair);
    var activeArtifact = opts.artifactId && app.INTIMATE_ARTIFACTS
      ? app.INTIMATE_ARTIFACTS.find(function (a) { return a.id === opts.artifactId; }) : null;
    var physAddons = getPhysiologicalAddons(bottomPerson);
    var rScen = opts.rescueScenario || null;
    var isCaptureMoment = !!opts.isCaptureMoment;
    var hadUnbrokenYang = !!opts.hadUnbrokenYang;
    var protagForcedTop = !!opts.protagForcedTop;
    var lewdProf = getLewdBedroomProfile(topPerson, bottomPerson, { effBotLewd: effBotLewd, isForcedCaptive: isForcedCaptive });
    var captiveVirginPsych = (isForcedCaptive && !protagForcedTop) ? getCaptiveVirginYangPsych(botName, topName, brokeRearVirgin, hadUnbrokenYang, isCaptureMoment, isHighLewd, false) : "";
    var newlyPreg2P = (becamePregnant && !alreadyPregnant) ? [bottomPerson.id] : [];
    var pregProf = getPregnancyIntimateProfile([topPerson], [bottomPerson], {
      newlyPregIds: newlyPreg2P,
      isForcedCaptive: isForcedCaptive,
      isHighLewd: isHighLewd,
      isGroup: false
    });
    var protagIn2P = topPerson.isProtagonist ? topPerson : (bottomPerson.isProtagonist ? bottomPerson : null);
    var daoAddon2P = getDaoMilestoneSensualAddon(world, topName, botName, isForcedCaptive, !!protagIn2P);
    var originFlavor = (protagIn2P && protagIn2P.originId && app.getOriginIntimateFlavor)
      ? app.getOriginIntimateFlavor(protagIn2P.originId, protagIn2P.id === topPerson.id) : null;
    var carnalAddons = getCarnalSensoryAddons(topPerson, bottomPerson, Object.assign({}, opts, {
      isForcedCaptive: isForcedCaptive,
      protagForcedTop: protagForcedTop,
      effBotLewd: effBotLewd
    }));
    var sectBedFlavor = getSectBedroomFlavor(topPerson, bottomPerson, isForcedCaptive, protagForcedTop, effBotLewd);

    // Movement 1: Evocative Atmosphere (~135 chars)
    var envPool = [
      "暮色沉落，靜室四角琉璃宮燈將素錦帳幔照得暖紅迷離，龍涎沉香混著兩人漸重的呼吸在帳內緩緩升溫。衣袂摩擦間，彼此視線勾纏如火，連空氣都沾上了令人心口發燙的甜膩濕氣。",
      "翠竹深處白玉靈泉水霧嫋嫋，月光灑落池面碎作萬千銀鱗。青石上凌亂搭著剛褪下的仙袍與玉帶，氤氳熱氣熏得人面頰微紅，隔音結界悄然合攏，天地間只剩池邊急促起伏的灼熱氣息。",
      "雲江畫舫輕晃於蘆花深處，暖黃船燈映照著軟錦大榻與傾倒的半壺百年靈釀。甜烈酒香隨江風在私密艙室裡發酵，每逢船身輕搖，滾燙肩背便貼得更緊，壓抑多日的暗流徹底決堤。"
    ];
    var p1 = "";
    if (contextTag === "drunk_banquet") {
      p1 = "生辰花廳紅燈徹夜長明，紫檀案上傾倒數隻青玉酒壺，甘醇桂花仙釀順著衣襟滲入單薄中衣，薰得整座暖閣酒香與體熱交融。散席後兩人早已微醺失衡，踉蹌跌進垂滿紅紗的軟錦暖榻，雙頰酡紅、眸光瀲灩，連吐出的熱氣都帶著勾魂醉意。";
    } else if (contextTag === "imprisoned_escape_fail" && protagForcedTop) {
      p1 = "剛踏出秘室門檻半步便遭凜冽威壓當場截回，" + botName + "眸底翻湧著危險瘋狂的掠奪欲！冰冷玄玉鎖鏈重新將" + topName + "仰面反鎖在幽暗緋燈下的玄玉大榻，催情靈煙迅速瀰漫滿室，" + botName + "冷笑著褪去自身羅衫翻身跨上對方腰腹，一場毫不留情的強行榨陽懲罰就此展開。";
    } else if (contextTag === "imprisoned_escape_fail") {
      p1 = "剛踏出秘室門檻半步便遭凜冽威壓當場截回，" + topName + "眸底壓抑的瘋狂執念與怒意徹底焚毀理智！冰冷玄玉鎖鏈重新反扣住" + botName + "微顫雙腕將人重重壓回幽暗緋燈下的暖玉大榻，滿室冷冽松香混著危險焦灼的炙熱吐息，一場毫不留情的懲罰索歡就此展開。";
    } else if (contextTag === "jealous_punish") {
      p1 = "深宵紅紗帳內燭火劇烈晃動，隔音靈陣轟然合攏。" + topName + "雙眸泛著深沉醋火與難以遏制的獨佔欲，修長勁腕將" + botName + "牢牢禁錮於拔步床錦柱與滾燙胸膛之間，微涼沉香早被兩人急促交織的炙熱呼吸與衣帶滑落聲徹底掩蓋。";
    } else if (contextTag === "spring_temptation") {
      p1 = "月華灑落半山白玉靈泉，柔白水霧將整座青石池圍得朦朧如夢。被溫熱泉水浸透的素白裡衣緊緊貼合修長精瘦的腰腹肌理，水波隨著兩人步步貼近輕輕拍打岸石，氤氳熱氣熏得眼尾泛起誘人桃粉，每一次呼吸皆沾滿潮濕甜意。";
    } else if (contextTag === "aphrodisiac_mist" || contextTag === "aphrodisiac_valley") {
      p1 = "漫天粉紅合歡春霧滾滾湧入玉室石亭，千年合歡花藥香霸道鑽入肺腑與經脈，將平日裡所有仙門克制瞬間焚成灰燼！兩人額髮汗濕、雙頰染起濃艷酡紅，衣帶才剛鬆開一寸，滾燙發軟的肌膚便如乾柴碰上烈火般緊密相吸。";
    } else if (contextTag === "lactation_care_play") {
      p1 = "暖紅紗帳內炭火溫融，案頭溫水與靈巾散發著淡淡草木清香。" + botName + "單薄中衣前襟被悄悄滲出的清甜乳液浸潤出淡粉濕痕，滿室氤氳著令人血脈僨張的奶香與體溫，溫存照料很快在滾燙掌心游走間化作濃烈難抑的旖旎情潮。";
    } else if (contextTag === "screen_stealth") {
      p1 = "洞府花廳素紗山水屏風之外尚傳來清淺品茶與翻閱玉簡之聲，屏風後方卻已暗潮洶湧、衣帶鬆散！兩人緊抵微涼紫檀立柱，在一步之遙便可能被撞破的極致背德刺激裡屏息貼合，灼熱體溫與壓抑細喘在狹窄陰影間轟然炸開。";
    } else if (contextTag === "hehuan_mirror_ruin") {
      p1 = "上古合歡遺府秘殿四壁鑲滿八面玲瓏陰陽水銀銅鏡，萬年不滅的粉金長明燈將中央白玉圓榻映照得纖毫畢現！古陣緩緩運轉，兩人肌膚上每一寸潮紅、每一滴滑落汗珠與交合細節皆被鏡面四面八方清晰映出，令人羞恥得耳尖發燙卻又欲念沸騰。";
    } else if (contextTag === "spirit_vine_trap") {
      p1 = "秘境幽谷石窟內漫生數道泛著淡紫瑩光的柔韌鎖情妖藤，藤蔓上分泌的溫熱催情花蜜隨靈氣蒸騰成甜膩紫霧！微涼濕滑的靈藤纏繞著腕踝與腰身，滲入肌膚的奇異藥香瞬間引爆體內壓抑火氣，唯有於藤蔓叢中徹底交融洩火方能破除禁制。";
    } else if (contextTag === "honey_trap_scheme") {
      p1 = "幽暗黑市後院的紅紗暖閣燈火搖曳，香爐內暗藏的合歡沉香隨夜風化作無形迷霧。案頭尚放著交易未畢的靈石玉匣，兩人各懷算計卻在咫尺間的灼熱呼吸與衣襟滑落聲中徹底點燃野火，算計與原始情慾交織成一場步步驚心的香艷博弈！";
    } else if (contextTag === "ambush_seduce") {
      p1 = "月下迷霧山谷暗林深處，遠處殺陣火光未歇，僻靜石洞內卻已反客為主、暗流沸騰！方才尚劍拔弩張的冷峻截殺頭目已被合歡魅意徹底亂了心神，丟落佩劍在幽暗苔石鋪就的寬大外袍上步步逼近，險境反殺頃刻化作滾燙失控的荒林交歡。";
    } else if (contextTag === "cauldron_captive" && protagForcedTop && isCaptureMoment) {
      p1 = "戰敗倒地的剎那甚至未及調息，" + botName + "已悍然封死經脈將" + topName + "押入地底幽暗密室！四壁鎖靈血紋驟亮，冰冷玄鐵玉鍊當場扣緊" + topName + "雙腕將他仰面鎖死於玄玉榻上，濃烈催情焚香瞬間逼得他氣血沸騰。身為受方爐鼎主的" + botName + "緩步逼近解開衣帶，妖冶眼眸鎖死榻上獵物，居高臨下翻身跨坐其上，毫不容情的強榨純陽即刻降臨。";
    } else if (contextTag === "cauldron_captive" && protagForcedTop) {
      p1 = "幽暗密室四壁鎖靈符紋流轉猩紅微光，冰涼玄鐵玉鍊將" + topName + "仰面死死扣鎖在玄玉榻畔，每一次掙動都激起清脆冷響。濃稠合歡焚香將他體內陽氣催發得滾燙沸騰，" + botName + "輕笑褪落單衣露出白皙纖腰，徑直跨坐上被束縛的" + topName + "腰腹，準備以自身幽穴強行榨取這具極品純陽爐鼎。";
    } else if (contextTag === "cauldron_captive" && isCaptureMoment) {
      p1 = "戰敗倒地的剎那甚至未及調息，" + topName + "已悍然封死經脈將" + botName + "押入地底幽暗密室！四壁鎖靈血紋驟亮，冰冷玄鐵玉鍊當場扣緊雙腕高鎖於玄玉榻畔，一道妖冶滾燙的爐鼎禁紋隨即烙進小腹，毫不容情的初次強採即刻降臨。";
    } else if (contextTag === "cauldron_captive") {
      p1 = "幽暗密室四壁鎖靈符紋流轉猩紅微光，冰涼玄鐵玉鍊垂落暖玉榻畔，每一次輕扯便激起清脆冷響。空氣裡瀰漫著催情焚香與冷冽木氣，將" + botName + "困於這方無處可逃的私密囚籠，唯餘爐鼎禁紋在肌膚下幽幽發燙。";
    } else if (contextTag === "cauldron_extract") {
      p1 = "洞府靜室陣紋緊閉，緋紅燭火映亮白玉床榻與一旁擺滿靈露、玉器與赤繩的紫檀木案。合歡鎖靈紋在" + botName + "平坦小腹上透出妖冶淡粉光暈，催發著難以遏制的滾燙春潮，整間密室早已被濃郁肉香與靈氣徹底籠罩。";
    } else if (isLovePoisonRescue) {
      var pvObj = (poisonVictimId === topPerson.id) ? topPerson : bottomPerson;
      var causeLabel = rScen ? rScen.causeTag : "秘境奇詭情毒";
      p1 = "僻靜岩洞石壁滲著寒露，幽藍螢草照亮鋪於青石上的寬大仙袍。" + pvObj.name + "中了霸道" + causeLabel + "，額髮被滾燙冷汗濕透黏在緋紅面頰，胸膛劇烈起伏、眼尾泛紅發顫，唯有立刻藉合歡交融疏導毒火方能保命。";
    } else if (opts.venue && opts.venue !== "auto") {
      p1 = getVenueAtmosphere(opts.venue, false) + "暖光與靈氣交織在錦帳之間，令兩人肌膚尚未貼合便已微微發燙，壓抑許久的愛欲在呼吸交錯間驟然點燃。";
    } else if (isImprisoned) {
      p1 = "地底秘室長明緋燈泛著曖昧暖紅，鎖靈玉鍊在寂靜石室裡發出細碎冷響。冷冽松香混著淡甜催情煙氣繞過床帳，將平日在仙門高不可攀的克制焚燒殆盡，空氣緊繃得教人脊背發麻。";
    } else if (isMarried) {
      p1 = "紅燭高燒映亮龍鳳喜帳，合巹酒香尚縈繞於唇齒之間。窗外賓客喧囂遠去，紅金喜帶垂落錦褥，名正言順相擁的踏實與滾燙渴望交織沸騰，叫人只想將懷中道侶徹底揉進骨血。";
    } else {
      p1 = envPool[Math.floor(Math.random() * envPool.length)];
    }

    // Movement 2: Dual Psychological Monologues & Direct Heated Dialogue (~240 chars)
    var p2 = "";
    if (contextTag === "drunk_banquet") {
      p2 = "酒意徹底燒垮了平日裡的克制與禮數。" + topName + "望著懷中醉眼迷離、鎖骨沾著晶瑩酒液的" + botName + "，喉結急促滾動，滿心只想趁著這場芳辰酒醉將心上人徹底揉入懷中細細品嚐；" + botName + "被醇酒薰得腦中發熱發軟，往日矜持煙消雲散，鼻尖縈繞著對方滾燙的酒息與體香，身子先一步軟進了懷抱。" +
        topName + "低頭舔去他唇角殘酒啞笑：「喝得這般醉醺醺的，今夜生辰可別想推開我……」" + botName + "醉紅著眼尾軟聲呢喃：「誰推開你了……酒好熱，快幫我解開衣帶……唔！」";
    } else if ((contextTag === "cauldron_captive" || contextTag === "imprisoned_escape_fail") && protagForcedTop) {
      var topVirginLine = hadUnbrokenYang
        ? (topName + "死死咬牙瞪視跨坐在身前的強敵，心底屈辱與憤恨翻湧如潮：自己苦修多年珍藏的先天純淨元陽，此刻竟被縛於玄玉榻上動彈不得、眼睜睜任這名受方惡徒強行榨取，偏生體內藥霧發作得小腹灼熱發脹，理智與被迫升騰的原始燥熱劇烈撕扯。")
        : (topName + "腕間鎖鏈繃得筆直，胸膛急劇起伏，滿腔不甘與殺意在眼底燃燒，可催情焚香混著敵修刻意貼磨過來的溫軟肌膚，逼得被束縛的下腹不受控制地充血硬挺，這股身不由己被強行榨精的屈辱教他咬破唇角。");
      p2 = botName + "居高臨下跨坐在被鎖鏈束縛的" + topName + "腰間，修長指尖滑過對方緊實汗濕的胸膛與劇烈起伏的腹肌，眼底滿是高傲與貪婪的掠奪快意：將昔日傲骨錚錚的強者反縛於身下，親手催硬對方再用自身後穴一點點榨乾其純陽精元，那股顛倒主從的掌控感令他腰肢發燙、後穴早已濕軟蠢動。" + topVirginLine +
        botName + "俯身咬住他泛紅耳廓嬌慢冷笑：「別瞪得那麼兇呀……鎖靈紋加合歡香，你這底下早就硬得像鐵棍似的，今夜我便親自坐上來，把你的純陽精元一滴不剩全吸進肚子裡！」" +
        topName + "額角青筋微跳、沙啞怒斥：「滾下去……無恥妖修，有本事解開鎖鏈與我堂堂正正一戰……唔！」";
    } else if (contextTag === "cauldron_captive" || contextTag === "cauldron_extract") {
      if (captiveVirginPsych) {
        var preyTaunt = (brokeRearVirgin && hadUnbrokenYang)
          ? "竟還同時守著處子之身與先天純淨元陽……今夜落入我手，正好一併開苞榨乾！"
          : (brokeRearVirgin ? "這副從未承歡的清白處子之身，今夜便由我親手破開享用！" : "這身苦修多年的先天純淨元陽，今夜便盡數歸我所有！");
        p2 = topName + "居高臨下盯著鎖靈紋下滿身泛粉、渾身輕顫的" + botName + "，眼底佔有欲與掠奪快意沸騰，下腹硬脹得幾乎發痛。" + captiveVirginPsych +
          topName + "捏起他汗濕下顎低笑：「" + preyTaunt + "」" +
          (isHighLewd
            ? (botName + "眸光泛起迷離水霧，羞恥顫聲催促：「唔……既逃不掉便別只光說……裡面熱得發癢，快些碰我……哈啊！」")
            : (botName + "雙目通紅死死咬牙低罵：「滾開……別拿髒手碰我……你這無恥強徒！」"));
      } else {
        p2 = topName + "居高臨下盯著鎖靈紋下滿身泛粉、渾身輕顫的" + botName + "，眼底翻湧著近乎失控的佔有與貪婪：將昔日清貴高傲的仙門修士困於榻前採補，看他無處可逃、任憑擺布，那股掌控欲令下腹硬脹發痛。而" + botName +
          (isHighLewd
            ? "明知身陷敵手，可久經情慾浸透的身軀在鎖靈禁紋催化下瞬間濕軟飢渴，羞恥得恨不能立刻被滾燙填滿。"
            : "只覺丹田禁紋灼燙如火，滿腔屈辱與憤恨幾乎燒斷理智，咬死牙關絕不願向強敵低頭求饒。") +
          topName + "捏起他汗濕的下顎低笑：「乖乖躺平受著，今夜要把你這身精元徹底榨乾。」" +
          (isHighLewd
            ? (botName + "眼波流轉、面頰潮紅喘息：「唔……別磨蹭了……裡面空得難受……快點進來吧……哈啊！」")
            : (botName + "眼角泛紅咬牙低斥：「唔……放開我！別碰那裡……無恥之徒！」"));
      }
    } else if (contextTag === "forced_sacrifice") {
      p2 = topName + "看著被迫留下以身破局的" + botName + "，明知對方滿腔不甘，可越見他眼尾發紅仍死撐傲骨的倔強模樣，胸腔裡的霸道渴念便燒得越發熾烈。" +
        (captiveVirginPsych || (botName + "指節摳進身下錦褥，屈辱與緊張交織，卻在對方滾燙氣息逼近時脊背陣陣發麻。")) +
        topName + "扣緊他細腰啞聲低語：「既願留下合氣，便放鬆身子，省得待會兒哭著討饒。」" +
        (isHighLewd
          ? (botName + "雙頰泛紅壓低嗓音軟喘：「少廢話……身子早就熱起來了，快些進來吧……」")
          : (botName + "仰臉瞪他，嗓音微顫：「少廢話……休想羞辱我，滾遠些別亂摸！」"));
    } else if (isLovePoisonRescue) {
      p2 = topName + "感受著懷中人滾燙發抖的體溫與急促藥香，憐惜與難以遏制的原始情慾同時炸開，喉結重重滾動；" + botName + "被毒火燒得眼眸水霧瀰漫、四肢痠軟空虛，羞恥感早被體內翻騰的騷癢沖垮，只剩被徹底貫穿解毒的迫切渴念。" +
        botName + "揪緊對方衣襟泣聲急喘：「好燙……裡面空得難受……求你快替我解毒……唔！」" + topName + "低頭吻去他眼角熱淚啞聲安撫：「忍一下，我這就替你把毒火徹底逼出。」";
    } else if (brokeRearVirgin) {
      p2 = topName + "凝望著身下耳根通紅、從未承歡的" + botName + "，滿腔珍重與近乎沸騰的佔有欲交織，恨不得將這份獨一無二的初夜銘刻入對方骨髓；" + botName + "心跳如雷、指尖微顫，既怯於即將迎來的撕裂脹痛，又在滾燙愛意裡甘願為眼前人徹底敞開自己。" +
        topName + "輕吻他發燙眼瞼低哄：「頭一回若疼便咬我肩頭，我定輕些疼你。」" + botName + "睫毛輕顫、細聲回應：「我……我不怕，你快些抱緊我便是。」";
    } else {
      p2 = topName + "目光灼熱地鎖住咫尺間的" + botName + "，平日裡在" + sectTop + "維持的沉穩冷靜早已土崩瓦解，心底唯餘將懷中絕色徹底佔有、逼出他最動情哭喘的滾燙衝動。" + botName + "被他熾烈視線盯得耳根發燙，心防早被日積月累的深情融化成春水，身體先於理智軟了下來，腰腹深處泛起細密空虛的熱意。" +
        topName + "貼著他滾燙耳骨低啞調笑：「帳門已落，還端著宗門架子做什麼？」" +
        (effBotLewd < 20
          ? (botName + "羞得耳尖滴血，細聲垂眸嘟囔：「別、別拿我打趣了……關上燈火便是。」")
          : (botName + "伸臂勾住他汗濕脖頸，軟聲回嗔：「還用得著你笑話……別光說話，快些抱緊我。」"));
    }

    // Movement 3: Skin Texture, Sliding Sweat, Props/Artifacts & Wet Expansion (~280 chars)
    var propBit = "";
    if (protagForcedTop && isForcedCaptive) {
      propBit = botName + "慢條斯理扯開" + topName + "被鎖鏈牽拉的衣襟，微涼掌心塗滿滑膩合歡玉露，直接握住對方因催情焚香而青筋鼓脹、滾燙如鐵的碩大性器反覆上下套弄刺激，指腹惡劣地反覆刮過敏感冠溝與微滲清液的頂端；同時反手將沾滿靈露的修長手指探入自己身後早已被欲火薰軟的濕熱幽口快速抽插擴張，水聲嘖嘖作響，直挑逗得被反縛仰躺的" + topName + "腰腹驟緊、冷汗沿著鎖骨直淌而下。";
    } else if (style === "prop_rope") {
      propBit = topName + "抽出微涼絲滑的赤紅捆仙繩，一圈圈繞過" + botName + "白皙雙腕與緊實腰身勒出淡淡凹痕，將挺立泛紅的胸前茱萸高高箍挺，" +
        (isForcedCaptive && !isHighLewd
          ? "逼得他屈辱掙動咬牙低斥：「唔……解開這該死的紅繩……放手！」"
          : "直羞得他扭腰輕喘：「唔……綁得太緊了……好羞人……哈啊！」");
    } else if (style === "prop_jade") {
      propBit = topName + "取出浸滿合歡凝露的溫熱靈玉勢，抵住緊窄褶皺緩緩旋入撐開；冰潤轉燙的玉器在濕嫩內壁來回抽磨，逼得" + botName +
        (isForcedCaptive && !isHighLewd
          ? "屈辱繃直脊背、十指死摳床沿驚罵：「唔……住手！別拿這種東西往裡頭塞……滾開！」"
          : "十指摳緊床單驚吟：「啊……玉器好燙、別轉那麼深……裡面全是水了！」");
    } else if (style === "prop_incense") {
      propBit = "合歡迷情香在帳內騰起粉霧，將肌膚每一寸觸感放大數倍；才剛解開玉帶，" + botName + "雪白身軀便泛起誘人桃粉，連指腹輕掃大腿內側都激得他腰肢亂顫、吐息灼熱紊亂。";
    } else if (style === "dominant" || contextTag === "cauldron_captive" || contextTag === "cauldron_extract") {
      propBit = topName + "乾脆扯散他凌亂衣袍，大掌重重揉捏緊實彈嫩的臀肉，將人反手按在錦褥上，滾燙唇舌狠狠咬住鎖骨與硬挺乳尖反覆吸吮拉扯，直舔得" + botName + "胸膛劇烈起伏、細汗淋漓。";
    } else {
      propBit = topName + "緩緩褪去層層仙袍，帶繭溫熱的掌心沿著緊緻脊背與腰窩反覆揉按，熾熱唇舌撬開齒關深吻吮吸，一路向下舔走鎖骨與胸口滑落的鹹甜汗珠，含住泛紅乳尖細細啃咬揉弄。";
    }
    var p3 = propBit + (protagForcedTop && isForcedCaptive ? "" : lewdProf.foreplayReact) + (originFlavor ? originFlavor.text : "") +
      (sectBedFlavor.foreplayBit || "") +
      (carnalAddons.foreplayBit || "") +
      (protagForcedTop && isForcedCaptive
        ? ("滾燙汗珠沿著" + topName + "緊繃的胸肌與腰線滑落玄玉榻面，" + botName + "俯身以濕熱唇舌反覆吮咬他微紅的胸前茱萸，另一手仍不斷攥緊套弄那根灼熱怒張的性器，低笑著挑釁道：「都硬得直跳了還嘴硬……且看你能忍到幾時！」")
        : ("滾燙汗珠沿著" + topName + "鎖骨滴落小腹，" + topName + "塗滿溫滑玉露強行分開修長長腿，指尖探入幽口快速摳弄擴張，水聲滋滋響起，" +
          (isForcedCaptive && !isHighLewd ? ("逼得" + botName + "渾身劇顫、眼尾含淚咬牙驚罵：") : ("惹得" + botName + "腳趾蜷緊逸出細顫呻吟：")) +
          lewdProf.fingerCry)) +
      (activeArtifact ? ("動用仙家靈器「" + activeArtifact.name + "」後，" + activeArtifact.sceneText) : "");

    // Movement 4: Explicit Core Penetration — Concrete Top & Bottom Sensations (~290 chars)
    var p4 = "";
    if (protagForcedTop && isForcedCaptive) {
      p4 = "見身下被鎖的" + topName + "早已硬脹得滾燙發紫、頂端不停泌出晶瑩清液，" + botName + "舔了舔唇角露出一抹妖冶笑意，雙手撐住對方緊繃的寬闊胸膛，抬起纖腰扶正那根青筋猙獰的粗碩慾望，對準自己濕亮紅潤的後穴口毫不猶豫沉腰一坐！" +
        (brokeRearVirgin ? ("初經人事的緊緻處子穴壁瞬間被粗長碩大強勢撐裂破膜，幾縷淡紅初血順著腿根滑落，" + botName + "疼得倒抽涼氣卻眼尾染滿瘋狂快意：「啊——好大……竟這般緊脹，真不愧是極品爐鼎！」") : ("濕熱滑膩的軟肉登時如無數張滾燙吸口般緊密箍緊吞沒，一口氣將整根滾燙粗硬直吃至底，")) +
        botName + "仰起白皙脖頸發出浪蕩綿長的喘吟，緊緻內壁主動運轉合歡採補秘法層層絞緊蠕動，開始居高臨下劇烈上下起伏套弄！被鎖鏈牢牢反縛的" + topName + "避無可避，整根性器被對方濕燙緊窄的深處瘋狂包裹吸吮、每一次沉坐都令頂端重重撞進最軟熱的深肉，既屈辱惱怒又被直衝天靈的滅頂酥麻逼得喉結劇滾、牙關溢出一聲極力壓抑的沙啞低喘：「唔……混帳……快從我身上滾開……哈啊！」";
    } else if (brokeRearVirgin && isForcedCaptive && !isHighLewd) {
      p4 = "見那處從未遭人踏足的粉紅穴口已被強行撐開微濕，" + topName + "眼底閃過狠辣佔有欲，大掌牢牢扳開" + botName + "發抖的雪白臀瓣，將青筋猙獰、滾燙硬脹的性器抵上入口強勢頂入！甫入寸許，極致緊窄的處子肉壁便死命絞緊阻攔，緊得" + topName + "低嘶沁汗；頂端隨即狠狠抵上完好緊繃的處男膜。" + botName + "驚恐得臉色蒼白、死命搖頭哭喊：「不要！太粗了……會裂開的……放開我……嗚！」" + topName + "冷笑按住他掙扎的細腰沉腰狠貫，緊繃處男膜應聲撕裂破開，滾燙碩大長驅直入貫穿最深甬道，幾縷刺目淡紅初血混著滑液染紅身下玄錦！「啊——好痛……混帳、退出去……嗚嗚！」" + botName + "眼淚決堤般滾落，撕裂劇痛與清白失守的悲憤直擊心神；" + topName + "卻爽得悶哼連連，感受著破膜後層層軟肉劇烈收縮緊咬的極致銷魂，毫不停頓地開始深重研磨。";
    } else if (brokeRearVirgin) {
      p4 = "見那處粉紅穴口已被撐開得濕滑水亮，" + topName + "再也忍耐不住，大掌扳開" + botName + "白皙臀瓣，將青筋微凸、滾燙硬脹的性器抵上入口緩緩頂入。甫入寸許，極致緊窄滾燙的肉壁便死死咬裹上來，緊得" + topName + "頭皮發麻、額角沁汗；頂端隨即實實在在抵上緊繃處男膜。" + botName + "驟然繃直脊背、哭腔發抖：「啊！抵到了……太粗太脹了……好緊……唔！」" + topName + "吻住他驚呼沉腰狠挺，緊繃處男膜應聲而破，滾燙碩大長驅直入貫穿幽深甬道，幾縷淡紅初血混著靈液滑落素白床單暈開紅梅。「唔啊——好痛、又好滿！」" + botName + "眼眶滾落熱淚，尖銳刺痛很快被滾燙填滿的滅頂痠麻淹沒；" + topName + "爽得低啞悶哼，感受著破膜後層層軟肉瘋狂吸吮的銷魂緊熱，溫存輕吻片刻待內壁發軟便開始深磨。";
    } else if (alreadyPregnant) {
      p4 = (isForcedCaptive && !isHighLewd
        ? ("即便察覺" + botName + "小腹已有微隆孕弧，" + topName + "仍冷笑著將人按成側臥扣緊腰肢，微避孕腹卻毫不留情地將滾燙粗硬抵上濕軟穴口沉腰貫入！孕期格外充血軟燙的內壁瞬間緊咬吞沒，爽得" + topName + "低沉喘息；" + botName + "又怕傷及腹中胎氣又羞憤欲絕，雙手死死護住小腹淚聲哀泣：「唔……別頂這麼深……會傷到孩子……快退開……嗚！」")
        : ("顧念著" + botName + "微隆的小腹，" + topName + "扶他側臥錦枕，自後貼緊圈入寬厚胸膛，一掌溫柔護住孕腹渡入安神靈氣，另一手抬高他光潔長腿，將滾燙粗硬抵上濕軟穴口緩緩推進。孕期後穴格外滾燙綿軟，層層吸咬著粗碩形狀將他整根吞沒，爽得" + topName + "腰腹緊繃低喘；" + botName + "清晰感受著硬熱一寸寸撐開自己深處，細膩熨帖過每一道敏感褶皺，羞恥又舒爽得尾椎發麻，甜膩哭吟：「嗯啊……全進來了……好熱好漲……慢些磨那裡，哈啊……」"));
    } else {
      p4 = topName + "分開" + botName + "汗濕微顫的修長雙腿架上肩頭，扶著硬脹滾燙、頂端滲液的粗碩慾望，對準紅潤濕亮的後穴口沉腰一挺！滾燙粗硬順著滑液撐開層層褶皺，一寸寸徹底沒入最幽深處。" + topName + "登時發出銷魂悶哼，只覺濕熱緊緻的軟肉像無數張小嘴密不透風箍住自己瘋狂吸吮，每向深處研磨便帶來直衝天靈的極致快感；而" + botName +
        (isForcedCaptive && !isHighLewd
          ? ("屈辱得眼眶濕紅，清晰感受體內被強敵粗大熱燙強行撐實塞滿，青筋稜角反覆刮過柔嫩敏感的內壁軟點，脹滿痠麻逼得十指死死摳緊冰冷床沿，發抖泣斥：" + lewdProf.entryCry)
          : ("雙眸迷離泛起水霧，清晰感受體內空虛被粗大熱燙完全撐實填滿，青筋稜角精準刮過柔嫩敏感的內壁軟點，脹滿痠麻瞬間炸遍全身，十指摳進" + topName + "汗濕背肌，忍不住顫聲叫喊：" + lewdProf.entryCry));
    }

    // Movement 5: Intense Rhythm, Guaranteed Pregnancy Narrative (Top OR Bottom!), Posture/Play & Lewdness-Tier Cries
    // Always prioritize pregProf.sceneText when either side is pregnant so pregnancy detail is NEVER dropped, while keeping 2P cleanly in 1500-2000 chars!
    var preLen = p1.length + p2.length + p3.length + p4.length;
    var pregSceneBit = pregProf.hasAny ? pregProf.sceneText : "";
    var postureLead = (drawnPosture && (!pregProf.hasAny || preLen < 1040)) ? ("兩人隨即轉作「" + drawnPosture.name + "」——" + drawnPosture.desc) : "";
    var playLead = (!pregProf.hasAny && drawnPlay && preLen < 1050) ? ("更兼「" + drawnPlay.name + "」催動，" + drawnPlay.text) : "";
    // v40 fix: Always include active lactation sensory prose when lactation is triggered (never silently drop while showing the tag!)
    var lactOnly = (!pregProf.hasAny && physAddons.texts.length) ? physAddons.texts.join("") : "";
    var p5 = pregSceneBit + (protagForcedTop && isForcedCaptive ? "" : postureLead) + playLead + lactOnly + (sectBedFlavor.rhythmBit || "") + (carnalAddons.rhythmBit || "") + (daoAddon2P.rhythmBit || "") +
      (protagForcedTop && isForcedCaptive
        ? (botName + "雙掌死死按在被鎖鏈反縛的" + topName + "緊繃胸膛上，纖腰大開大合地上下劇烈起伏套弄，每一次狠狠沉坐都將整根青筋怒張的碩大吞進最幽深軟肉，緊熱內壁運轉合歡採補秘法瘋狂吸絞蠕動，啪啪肉體拍擊聲與黏膩噗嗤水聲在幽暗密室中不斷迴盪。滾燙汗珠順著" + botName + "微紅脊背滴落在" + topName + "起伏劇烈的腹肌上，" + botName + "眉眼妖冶潮紅地喘笑挑釁：「哈啊……真夠硬夠燙……再怎麼瞪我也沒用，你這根東西在我裡頭跳得可歡呢，快些把純陽全射進來！」被玄鐵玉鍊鎖死雙腕的" + topName + "避無可避，整根性器遭對方濕熱絞吸得快感如雷霆劈落，既惱怒屈辱又被極致銷魂逼得喉結急促滾動、牙關擠出壓抑沙啞的悶哼。")
        : (topName + "扣緊" + botName + "捏出紅印的細腰大開大合加快抽插。每回抽出半截帶出大片瑩亮濕水，再對準裡頭敏感軟肉狠狠撞進最深，啪啪肉體拍擊聲與黏膩噗嗤水聲在靜室迴盪。滾燙汗珠沿著" + topName + "下顎砸在" + botName + "泛紅濕亮的胸膛上。" + lewdProf.rhythmReact + lewdProf.topTease));

    // Movement 6: Dual Climax, Ejaculation & Semen Spilling Out & Coating Body (~310 chars)
    var p6 = "";
    var climaxOpen = (isForcedCaptive && !isHighLewd) ? "屈辱與禁紋催發的無情快感同時淹沒神智！" : "快感如海嘯吞沒理智！";
    if (protagForcedTop && isForcedCaptive) {
      p6 = "屈辱憤怒與催情焚香逼發的生理狂潮同時衝破臨界點！" + botName + "察覺體內埋得極深的碩大已徹底膨脹滾燙至極限，眼底閃過貪婪狂喜，纖腰驟然加快最後數十記瘋狂沉坐深磨，同時運轉合歡鎖元訣令濕熱內壁如漩渦般發瘋絞緊吸吮！" + botName + "率先被這股深搗軟心的極致脹滿送上雲端，仰起白皙脖頸發出浪蕩高亢的銷魂長吟：「嗯啊——好深、頂到花心了……要去了……哈啊！」伴隨劇烈痙攣，" + botName + "前端滾燙濃白的精液一股股急促噴湧，盡數濺灑在仰躺被縛的" + topName + "汗濕胸膛與緊實腹肌之上！高潮痙攣裡緊窄後穴最後一下致命絞吸，徹底擊潰了" + topName + "苦苦強撐的最後防線——他額角青筋微跳、被迫仰頭低啞悶哼，積蓄已久的滾燙濃稠純陽精元不受控制地一股股盡數噴射進" + botName + "濕熱體內最深處！滾燙白濁猛烈沖刷過敏感內壁，燙得" + botName + "滿足戰慄連連。待" + botName + "心滿意足地緩緩抬腰坐起抽離，啵的一聲清響，紅腫微張的後穴口再也兜不住滿滿純陽精華，大量濃稠乳白精液混著滑膩水液" + (brokeRearVirgin ? "與淡紅初血" : "") + "汩汩湧流而出，順著" + botName + "光潔大腿內側滑落並滴滿" + topName + "泛汗小腹與玄玉錦褥，滿室香艷靡麗。" + (carnalAddons.climaxBit || "") + (daoAddon2P.climaxBit || "");
    } else if (didCreampie) {
      p6 = climaxOpen + topName + "將" + botName + "雙腿折壓向胸口狠命直搗軟心，同時濕滑大掌牢牢握住" + botName + "紅腫發燙、淚光淋漓的前端急促套弄。前後夾擊下，" + botName + "驟然弓起雪白脊背、腳趾死命蜷緊，失神迸出高亢泣喊：" + lewdProf.climaxCry + "劇烈痙攣中，" + botName + "率先攀上頂峰，滾燙濃白的精液自微顫前端一股股急促噴湧，濺滿自己汗濕起伏的小腹、胸口與" + topName + "的掌指！濕熱後穴隨即發瘋般死死絞緊吸吮，徹底點爆" + topName + "最後防線——他低吼著死死按住懷中人狠挺到底，將積蓄已久的滾燙濃稠精元一股股盡數噴射進" + botName + "體內最深處！滾燙白濁猛烈沖刷內壁，燙得" + botName + "哭喘連連。待" + topName + "緩緩抽出，啵的一聲清響，紅腫微張的後穴口再也兜不住滿滿精華，大量濃稠乳白精液混著春水" + (brokeRearVirgin ? "與淡紅初血" : "") + "汩汩湧流而出，順著光潔臀縫與顫抖大腿內側流淌，精液與晶瑩汗水佈滿" + botName + "泛粉胸腹與素白雲錦，滿室香艷靡麗。" + (carnalAddons.climaxBit || "") + (daoAddon2P.climaxBit || "");
    } else {
      p6 = climaxOpen + topName + "沉腰加快最後數十記重撞，同時伸手熟練套弄" + botName + "紅腫微顫的前端。雙重刺激逼得" + botName + "眼角掛滿晶瑩淚珠、脖頸無力後仰，脆軟高亢地泣叫：" + lewdProf.climaxCry + "伴隨劇烈痙攣，" + botName + "滾燙濃白的精液一股股噴濺在兩人相貼的胸口與雪白鎖骨上；高潮緊絞的後穴直把" + topName + "夾得額角青筋微跳。念及今夜斂息不欲受孕，" + topName + "在神魂顛倒之際咬牙抽身，退離紅腫微張穴口的剎那低吼釋放，數道滾燙濃稠白濁盡數澆灑在" + botName + "汗濕微顫的小腹、腰窩、泛粉臀瓣與修長大腿內側上，順著如玉肌膚滑落流淌，將雪白身軀與錦褥染得香艷狼藉。" + (daoAddon2P.climaxBit || "");
    }

    // Movement 7: Intimate Afterglow (~90 chars, pregnancy-aware!)
    var p7 = (protagForcedTop && isForcedCaptive
      ? ("狂潮暫歇，密室唯餘鎖鏈細響與急促喘息。" + (pregProf.hasAny ? pregProf.afterglowBit : (botName + "意猶未盡地拭去腿根滴落的乳白純陽精液、披回羅衫並檢查玄鐵鎖鏈穩固後冷笑離去；被反縛於玄玉榻上的" + topName + "胸腹沾滿狼藉白濁，額髮汗濕、雙拳在鎖鏈下死死攥緊，滿腔屈辱化作他日必報此仇的滔天殺意。")))
      : (isForcedCaptive
        ? ("狂潮暫歇，密室唯餘鎖鏈細響與斷續泣喘。" + (pregProf.hasAny ? pregProf.afterglowBit : (topName + "漫不經心拭去" + botName + "頰畔汗淚、確認禁紋深鎖便拂袖起身；" + botName + "癱軟於佈滿精液水漬的玄錦間，" + (isHighLewd ? "紅腫後穴仍無意識抽搐回味著方才滅頂快感。" : "指節緊握成拳，在滾燙屈辱餘韻裡暗暗積蓄脫困執念。"))))
        : ("狂潮漸息，靜室內唯餘急促喘息與暖燭輕響。" + (pregProf.hasAny ? pregProf.afterglowBit : (topName + "扯過軟被裹住兩人汗濕身軀，輕吻" + botName + "淚濕眼角並拭去腿根仍在滴落的乳白水漬；" + botName + "酥軟埋進滾燙胸膛，靈脈通透，餘韻未散。"))))) + (daoAddon2P.afterglowBit || "");

    var aftermath = [];
    if (pregProf.hasAny && pregProf.aftermathNotes.length) {
      aftermath = aftermath.concat(pregProf.aftermathNotes);
    }
    if (brokeRearVirgin) {
      aftermath.push(protagForcedTop && isForcedCaptive
        ? ("【受主坐破處子身】" + botName + "跨坐強榨" + topName + "純陽之際親手將自身完好處男膜坐破，白錦留紅，甘為汲元而獻初身！")
        : (isForcedCaptive
          ? ("【處子之身遭強破】" + botName + "苦守的後穴處男膜於禁室強採中遭" + topName + "強行破開，白錦留紅，屈辱與印記深烙心神！")
          : ("【初破處子之身】" + botName + "的後穴處男膜已獻予" + topName + "，白錦留紅，彼此羈絆銘刻心底（好感 +8、獨佔欲 +10，已收錄至情緣記憶冊）！")));
    }
    if (isForcedCaptive && hadUnbrokenYang) {
      aftermath.push(protagForcedTop
        ? ("【純淨元陽遭強榨】" + topName + "多年苦修保存的先天純淨元陽在鎖鏈反縛中慘遭" + botName + "跨坐強行榨奪！")
        : ("【純淨元陽遭強奪】" + botName + "多年苦修保存的先天純淨元陽在鎖靈採補中慘遭" + topName + "強行汲走！"));
    }
    var styleObj = (app.INTIMATE_STYLES || []).find(function (s) { return s.id === style; });
    if (styleObj) {
      aftermath.push("【雙修韻味】本次隨機抽選「" + styleObj.name + "」模式（" + styleObj.desc + "）。");
    }
    aftermath.push("【床第情態 · 淫蕩值】" + botName + "當前「" + lewdProf.tierName + "」（" + lewdProf.bVal + "/100" + (opts.lewdGainBot ? "，本次 +" + opts.lewdGainBot : "") + "）；" + topName + "當前「" + lewdProf.tTierName + "」（" + lewdProf.tVal + "/100" + (opts.lewdGainTop ? "，本次 +" + opts.lewdGainTop : "") + "）。");
    if (originFlavor) {
      aftermath.push("【主角出身情韻】「" + originFlavor.tag + "」——出身歷練自然流露於床第互動與反應之中。");
    }
    if (sectBedFlavor.aftermathNotes.length) {
      aftermath = aftermath.concat(sectBedFlavor.aftermathNotes);
    }
    if (carnalAddons.aftermathNotes.length) {
      aftermath = aftermath.concat(carnalAddons.aftermathNotes);
    }
    if (daoAddon2P.aftermathNotes.length) {
      aftermath = aftermath.concat(daoAddon2P.aftermathNotes);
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
        aftermath.push(isForcedCaptive
          ? (botName + "本已有孕在身，此番密室強行採補雖令腹中胎息劇烈震盪，幸未釀成滑胎大禍。")
          : (botName + "本已有孕在身，此番溫柔雙修呵護備至，腹中胎氣愈發安穩。"));
      } else if (blockedByTea) {
        aftermath.push("因受方飲用了「避子靈茶」，今夜雖行內射，但並未受孕。");
      } else {
        aftermath.push("今夜雖已深度內射交融，但機緣未至（當前懷孕機率 " + Math.round(effectiveRate * 100) + "%），" + botName + "此次未曾受孕。");
      }
    } else {
      aftermath.push("因選擇體外斂息未行內射，本次不會觸發懷孕。");
    }

    var rearTag = brokeRearVirgin ? "（初破處男膜）" : "";
    var sceneSubtitle = "";
    if (contextTag === "drunk_banquet") sceneSubtitle = "花廳醉歡 · 良宵沉淪" + rearTag;
    else if (contextTag === "imprisoned_escape_fail") sceneSubtitle = "逃脫失敗 · 帳中懲罰" + rearTag;
    else if (contextTag === "jealous_punish") sceneSubtitle = "醋火索歡 · 帳中懲罰" + rearTag;
    else if (contextTag === "screen_stealth") sceneSubtitle = "屏風偷歡 · 隔帳驚魂" + rearTag;
    else if (contextTag === "hehuan_mirror_ruin") sceneSubtitle = "陰陽鏡試煉 · 上古合歡" + rearTag;
    else if (contextTag === "spirit_vine_trap") sceneSubtitle = "鎖情妖藤 · 秘境纏綿" + rearTag;
    else if (contextTag === "honey_trap_scheme") sceneSubtitle = "紅塵媚局 · 帳中算計" + rearTag;
    else if (contextTag === "ambush_seduce") sceneSubtitle = "荒林反制 · 險中銷魂" + rearTag;
    else if (contextTag === "spring_temptation") sceneSubtitle = "靈泉夜浴 · 濕衣纏綿" + rearTag;
    else if (contextTag === "aphrodisiac_mist" || contextTag === "aphrodisiac_valley") sceneSubtitle = "春霧迷情 · 花香合歡" + rearTag;
    else if (contextTag === "lactation_care_play") sceneSubtitle = "孕乳調教 · 暖帳溫存" + rearTag;
    else if (contextTag === "cauldron_captive" && protagForcedTop) sceneSubtitle = "淪為爐鼎 · 受主跨坐強榨純陽" + rearTag;
    else if (contextTag === "cauldron_captive") sceneSubtitle = "淪為爐鼎 · 禁室強採" + rearTag;
    else if (contextTag === "forced_sacrifice") sceneSubtitle = "被迫捨身 · 絕境合氣" + rearTag;
    else if (contextTag === "cauldron_extract") sceneSubtitle = "靜室採補 · 鎖靈汲元" + rearTag;
    else if (contextTag === "master_taboo") sceneSubtitle = "師徒禁忌 · 靜室破戒" + rearTag;
    else if (isLovePoisonRescue) sceneSubtitle = (rScen ? rScen.causeTag : "情毒解毒") + " · 捨身救人" + rearTag;
    else if (brokeRearVirgin) sceneSubtitle = "初破處男膜 · 香艷長篇";
    else if (alreadyPregnant) sceneSubtitle = "孕期溫存 · 香艷長篇";
    else if (isImprisoned) sceneSubtitle = "禁室囚歡 · 香艷長篇";
    else if (isMarried) sceneSubtitle = "道侶洞房 · 香艷長篇";
    else sceneSubtitle = "深度雙修 · 香艷長篇";

    var sceneTags = [];
    sceneTags.push("床第：" + lewdProf.tierName);
    if (pregProf.hasAny && pregProf.tags.length) sceneTags = sceneTags.concat(pregProf.tags);
    if (originFlavor) sceneTags.push("出身：" + originFlavor.tag);
    if (drawnPosture) sceneTags.push(drawnPosture.name);
    if (drawnPlay) sceneTags.push(drawnPlay.name);
    if (activeArtifact) sceneTags.push((opts.artWasRandom ? "隨機靈器：" : "") + activeArtifact.name);
    if (sectBedFlavor.tags.length) sceneTags = sceneTags.concat(sectBedFlavor.tags);
    if (carnalAddons.tags.length) sceneTags = sceneTags.concat(carnalAddons.tags);
    if (daoAddon2P.tags.length) sceneTags = sceneTags.concat(daoAddon2P.tags);
    if (!pregProf.hasAny && physAddons.tags.length) sceneTags = sceneTags.concat(physAddons.tags);

    return {
      title: topName + " × " + botName + " · " + sceneSubtitle,
      roleSummary: "攻方：" + topName + "（" + sectTop + "）　受方（承接方）：" + botName + "（" + sectBot + "）" + (styleObj ? "　情趣：" + styleObj.name : "") + (drawnPosture ? "　體位：" + drawnPosture.name : ""),
      paragraphs: [p1, p2, p3, p4, p5, p6, p7],
      results: aftermath,
      tags: sceneTags,
      becamePregnant: becamePregnant,
      brokeRearVirgin: brokeRearVirgin,
      isLongMode: true,
      isForcedScene: !!(isForcedCaptive || isImprisoned || contextTag === "forced_sacrifice" || contextTag === "cauldron_extract"),
      pillowChoices: (isForcedCaptive || isImprisoned || contextTag === "forced_sacrifice" || contextTag === "cauldron_extract") ? null : buildPillowChoices(topPerson, bottomPerson, didCreampie, brokeRearVirgin, alreadyPregnant)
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
        var stdForced = isImprisoned || opts.contextTag === "cauldron_captive" || opts.contextTag === "cauldron_extract" || opts.contextTag === "forced_sacrifice";
        aftermath.push(stdForced
          ? (botName + "本已有孕在身，此番強行採補令腹中胎氣起伏不定，幸未動搖根本。")
          : (botName + "本已有孕在身，此番溫柔雙修呵護備至，腹中胎氣愈發安穩。"));
      } else if (blockedByTea) {
        aftermath.push("因受方飲用了「避子靈茶」，今夜雖行內射，但並未受孕。");
      } else {
        aftermath.push("今夜雖已深度內射交融，但機緣未至（當前懷孕機率 " + Math.round(effectiveRate * 100) + "%），" + botName + "此次未曾受孕。");
      }
    } else {
      aftermath.push("因選擇體外斂息未行內射，本次不會觸發懷孕。");
    }

    var stdForcedAll = !!(isImprisoned || opts.contextTag === "cauldron_captive" || opts.contextTag === "cauldron_extract" || opts.contextTag === "forced_sacrifice");
    var stdHasProtag = !!(topPerson.isProtagonist || bottomPerson.isProtagonist);
    var stdDaoAddon = getDaoMilestoneSensualAddon(world, topName, botName, stdForcedAll, stdHasProtag);
    if (stdDaoAddon.rhythmBit) midPhase += stdDaoAddon.rhythmBit;
    if (stdDaoAddon.climaxBit) climax += stdDaoAddon.climaxBit;
    if (stdDaoAddon.aftermathNotes.length) aftermath = aftermath.concat(stdDaoAddon.aftermathNotes);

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
      isForcedScene: !!(isImprisoned || opts.contextTag === "cauldron_captive" || opts.contextTag === "cauldron_extract" || opts.contextTag === "forced_sacrifice"),
      pillowChoices: (isImprisoned || opts.contextTag === "cauldron_captive" || opts.contextTag === "cauldron_extract" || opts.contextTag === "forced_sacrifice") ? null : buildPillowChoices(topPerson, bottomPerson, didCreampie, brokeRearVirgin, alreadyPregnant)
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

    // v16/v19: Group 3-Pool Draw filtered by participant top/bottom composition so formations always match roles!
    var allTrueLovers = tops.concat(bottoms).every(function (x) { return x.isProtagonist || x.partnerId === 0 || x.isConsortOfProtag; });
    var allowedFormationIds = modeKind === "manyTopsOneBot"
      ? ["gf_double_dragon", "gf_spitroast", "gf_relay", "gf_lap_flank", "gf_stack", "gf_circle", "gf_fullseal"].concat(tops.length >= 3 ? ["gf_triple_dragon"] : [])
      : (modeKind === "oneTopManyBots"
        ? ["gf_sidebyside", "gf_emperor", "gf_stack"]
        : ["gf_mirror", "gf_sidebyside", "gf_stack", "gf_relay", "gf_circle", "gf_train", "gf_469"].concat(tops.length >= 4 && bottoms.length >= 2 ? ["gf_twin_spitroast"] : []));
    var newlyPregEarlyIds = (pregnantResults || []).map(function (pr) { return pr && pr.bottom ? pr.bottom.id : -1; });
    var anyBotPrePregnant = bottoms.some(function (b) { return b && b.pregnant && newlyPregEarlyIds.indexOf(b.id) === -1; });
    if (anyBotPrePregnant) {
      allowedFormationIds = allowedFormationIds.filter(function (fid) { return fid !== "gf_stack"; });
    }
    var drawnFormation = null;
    if (opts.forceFormationId && app.INTIMATE_POOLS && app.INTIMATE_POOLS.groupFormations) {
      drawnFormation = app.INTIMATE_POOLS.groupFormations.find(function (it) { return it.id === opts.forceFormationId; }) || null;
    }
    if (!drawnFormation) {
      drawnFormation = app.drawIntimatePoolItem(world, "groupFormations", allTrueLovers, function (it) {
        return allowedFormationIds.indexOf(it.id) !== -1;
      });
    }
    var drawnGroupPlay = app.drawIntimatePoolItem(world, "playThemes", allTrueLovers);
    var groupArtifact = opts.artifactId && app.INTIMATE_ARTIFACTS
      ? app.INTIMATE_ARTIFACTS.find(function (a) { return a.id === opts.artifactId; }) : null;
    var groupPhys = getPhysiologicalAddons(leadBot);

    var aftermath = [];
    aftermath.push("【" + totalCount + "P 合歡共修】攻方：" + topNames + "；受方（承接方）：" + botNames + "。");
    if (styleObj) aftermath.push("【情趣韻味】隨機抽選「" + styleObj.name + "」於「" + (venueObj ? venueObj.name : "秘閣") + "」展開共修。");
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

    // === DEEP LONG-FORM 3P ~ 6P NARRATIVE (>= 3,100 Traditional Chinese characters, supports Cauldron NP & Drunk Banquet NP!) ===
    var gContextTag = opts.contextTag || "";
    var isCauldronNpCaptive = gContextTag === "cauldron_np_captive";
    var isCauldronNpExtract = gContextTag === "cauldron_np_extract";
    var isDrunkBanquetNp = gContextTag === "drunk_banquet_np";
    var isForcedNp = isCauldronNpCaptive || isCauldronNpExtract;
    var protagForcedTopNp = !!opts.protagForcedTop;
    var effBotLewdNp = (opts.lewdBefore !== undefined) ? Math.floor(opts.lewdBefore) : Math.floor((leadBot && leadBot.lewdness) || 0);
    var isHighLewdNp = effBotLewdNp >= 70;
    var isCaptureMomentNp = !!opts.isCaptureMoment;
    var hadUnbrokenYangNp = !!opts.hadUnbrokenYang;
    var brokeAnyRearNp = !!(brokeRearList && brokeRearList.length > 0);
    var gLewdProf = getLewdBedroomProfile(leadTop, leadBot, { effBotLewd: effBotLewdNp, isForcedCaptive: isForcedNp });
    var captiveVirginPsychNp = isForcedNp ? getCaptiveVirginYangPsych(leadBot.name, leadTop.name, brokeAnyRearNp, hadUnbrokenYangNp, isCaptureMomentNp, isHighLewdNp, true) : "";
    var newlyPregNpIds = (pregnantResults || []).map(function (pr) { return pr && pr.bottom ? pr.bottom.id : -1; });
    var pregProfNp = getPregnancyIntimateProfile(tops, bottoms, {
      newlyPregIds: newlyPregNpIds,
      isForcedCaptive: isForcedNp,
      isHighLewd: isHighLewdNp,
      isGroup: true
    });
    var protagIsTopNp = tops.some(function (t) { return t.isProtagonist; });
    var gOriginFlavor = (protag && protag.originId && app.getOriginIntimateFlavor)
      ? app.getOriginIntimateFlavor(protag.originId, protagIsTopNp) : null;
    var gCarnalAddons = getCarnalSensoryAddons(leadTop, leadBot, Object.assign({}, opts, {
      isForcedCaptive: isForcedNp,
      protagForcedTop: protagForcedTopNp,
      effBotLewd: effBotLewdNp
    }));
    var gSectBedFlavor = getSectBedroomFlavor(leadTop, leadBot, isForcedNp, protagForcedTopNp, effBotLewdNp);
    var protagInNp = tops.concat(bottoms).some(function (x) { return x && x.isProtagonist; });
    var gDaoAddon = getDaoMilestoneSensualAddon(world, topNames, botNames, isForcedNp, protagInNp);

    if (pregProfNp.hasAny && pregProfNp.aftermathNotes.length) {
      aftermath = aftermath.concat(pregProfNp.aftermathNotes);
    }
    if (gSectBedFlavor.aftermathNotes.length) {
      aftermath = aftermath.concat(gSectBedFlavor.aftermathNotes);
    }
    if (gCarnalAddons.aftermathNotes.length) {
      aftermath = aftermath.concat(gCarnalAddons.aftermathNotes);
    }
    if (gDaoAddon.aftermathNotes.length) {
      aftermath = aftermath.concat(gDaoAddon.aftermathNotes);
    }

    if (isForcedNp && hadUnbrokenYangNp) {
      aftermath.push(protagForcedTopNp
        ? ("【純淨元陽遭群榨】" + leadTop.name + "多年苦修保存的先天純淨元陽於密室中慘遭" + botNames + "輪番跨坐強行榨奪！")
        : ("【純淨元陽遭強奪】" + leadBot.name + "多年苦修保存的先天純淨元陽於密室多人強採中慘遭榨取！"));
    }
    aftermath.push("【床第情態 · 淫蕩值】" + leadBot.name + "當前「" + gLewdProf.tierName + "」（" + gLewdProf.bVal + "/100" + (opts.lewdGain ? "，本次 +" + opts.lewdGain : "") + "）。");
    if (gOriginFlavor) {
      aftermath.push("【主角出身情韻】「" + gOriginFlavor.tag + "」——主角早年出身氣質於多人交融間流露無遺。");
    }

    // Movement 1: Venue & Multi-Partner Tension (~460 chars)
    var gp1 = isDrunkBanquetNp
      ? ("生辰壽宴直飲至三更天明前夕，寬闊花廳內百盞紅燭火光搖曳，雕花紫檀長案上東倒西歪傾倒著十數隻青玉靈釀壺，甘醇炙熱的百年桂花仙釀灑落席間與眾人微敞的錦袍前襟，蒸騰出令人頭暈目眩的甜膩酒氣。外間雜役早已屏退，隔音靈陣不知何時被誰暗中悄然扣合，今夜留在花廳徹夜同醉的" + totalCount + "位絕色男修皆已面頰酡紅、眸光水霧迷離，往日在各宗維持的端方自持全被烈酒燒成飛灰。" + topNames + "與" + botNames + "跌坐成一團倒上舖滿軟錦狐裘的雕花大榻，酒杯滑落厚毯發出悶響，沾滿酒香的灼熱吐息近在咫尺，肌膚相貼處滾燙得幾乎要燒起火來，一場趁著生辰醉意失控爆發的多人合歡就此拉開香艷序幕。")
      : (isCauldronNpCaptive && protagForcedTopNp
      ? ((isCaptureMomentNp ? ("戰敗落網的那一瞬間尚未回神，" + leadBot.name + "便已悍然封死全身靈脈將" + leadTop.name + "押入地底幽暗密室並當場召來同為受方的邪派同黨" + bottoms.slice(1).map(function (p) { return p.name; }).join("、") + "展開初夜群榨純陽！") : "") +
        "幽暗地底密室四壁刻滿密不透風的鎖靈血紋，隨著陣眼緩緩啟動，暗室驟然流轉起令人窒息的猩紅微光，冰涼沉重的玄鐵玉鍊垂掛於寬闊玄玉榻四周，將" + leadTop.name + "修長有力的雙腕高高反鎖於錦枕兩側，每一次掙動都牽動鎖鍊撞出冷冽刺耳的脆響。石案上早已擺滿各式浸滿玉露的合歡凝膏、赤色靈繩與濃烈催情香丸，濃稠到近乎發甜的迷情焚香混著酒氣、藥霧與炙熱體息在封閉石室裡翻湧蒸騰，霸道地鑽入" + leadTop.name + "肺腑與經脈，逼得他體內純陽氣血滾燙沸騰、下腹不受控制地高高怒張。今夜負責採補的受方擄主" + leadBot.name + "並未打算獨享這具絕佳純陽爐鼎，反而推開石門召來" + bottoms.slice(1).map(function (p) { return p.name; }).join("、") + "一同褪去仙袍步上玄玉榻，數具白皙修長、眼波瀲灩而後穴早已濕軟發燙的絕色身軀很快將被鎖鏈壓制的" + leadTop.name + "團團圍攏，蓄勢待發準備輪番跨坐吞吃、將其先天元陽與精氣徹底榨乾！")
      : (isCauldronNpCaptive
      ? ((isCaptureMomentNp ? ("戰敗落網的那一瞬間尚未回神，" + leadTop.name + "便已封死全身靈脈將" + botNames + "押入地底幽暗密室並當場召來同黨" + tops.slice(1).map(function (p) { return p.name; }).join("、") + "展開初夜群採！") : "") +
        "幽暗地底密室四壁刻滿密不透風的鎖靈血紋，隨著陣眼緩緩啟動，暗室驟然流轉起令人窒息的猩紅微光，冰涼沉重的玄鐵玉鍊垂掛於寬闊玄玉榻四周，將" + botNames + "白皙修長的雙腕高高懸扣在錦枕上方，每一次細微掙動都牽動鎖鍊撞出冷冽刺耳的脆響。今夜負責看押採補的" + leadTop.name + "並未打算獨享這具極品爐鼎，反而推開石門召來了同門強敵" + tops.slice(1).map(function (p) { return p.name; }).join("、") + "一同踏入秘室圍獵共採！石案上早已擺滿各式浸滿玉露的溫熱靈玉勢、赤色捆仙繩與催情香丸，數道高大灼熱、充滿侵略性的身影很快將玄玉榻團團圍攏。濃烈到近乎發甜的迷情焚香混著酒氣、藥香與炙熱體息在封閉空間裡不斷蒸騰翻湧，烙印在" + leadBot.name + "平坦雪白小腹上的合歡鎖靈紋隨之泛起妖冶灼目的桃紅光暈，逼得整副修長身軀尚未真正被觸碰，便已從骨縫深處泛起無可抗拒的潮熱戰慄，連呼吸都燙得發抖凌亂。")
      : (isCauldronNpExtract
        ? ("洞府深處的靜室爐鼎閣四壁聚靈禁制全開，數十盞緋紅琉璃宮燈將中央寬闊的赤金雲錦大榻映照得香艷迷離，四周重重輕紗無風自動，將外間風雪與仙門規矩徹底隔絕。一旁的紫檀木長案上整齊排開溫潤發燙的雙頭靈玉勢、絲滑赤色捆仙紅繩、催情香膏與數瓶清潤合歡凝露，淡粉甜香隨著銅爐青煙在帳內嫋嫋散開，將整間靜室薰得炙熱潮濕。今夜" + topNames + "齊聚於此共採爐鼎，將身烙合歡鎖靈紋、肌膚早被藥氣催得透出誘人桃粉的" + botNames + "團團圍於鬆軟錦褥中央。數道強勢熾熱、毫無遮掩的滾燙目光細細掃過禁紋下劇烈起伏的雪白胸膛與微顫腰線，濃郁肉香與沸騰靈息交織升溫，逼得昔日在各宗端方高冷的絕色男修眼尾泛紅、呼吸急促，徹底退無可退。")
        : (getVenueAtmosphere(venueId, true) +
          "為了容納今夜共赴雲雨的" + totalCount + "位修士，秘閣中央早已鋪開一張極為寬闊的赤金雲錦大榻，四周垂下重重半透明輕紗，連玉案上的雙修合歡陣紋都在幽幽流轉著暖色靈光。平日裡在修真界各自獨當一面、或清冷孤高或桀驁難馴的幾位絕色男修，此刻竟同處一室，彼此間的距離近得連對方呼吸起伏都清晰可聞。酒香、沉香與眾人身上迥異卻同樣令人心旌搖曳的體息交融在一起，空氣彷彿繃緊到極致的琴弦，暗地裡互相打量的目光早已暗火四濺、蓄勢待發。"))));

    // Movement 2: Dual/Group Psychological Monologues (>=180 chars each) & Jealous/Captive/Drunk Banter (~660 chars)
    var gp2 = "";
    if (isDrunkBanquetNp) {
      gp2 = "濃烈仙釀在四肢百骸間化作滾燙春火，平日裡互相暗自較勁、誰都想獨佔一席的眾人，此刻在醉意催化下反而徹底卸下了所有顧忌。" + leadTop.name + "微瞇著泛起水光的鳳眸，望著榻上酒氣微醺、領口大敞露出雪白鎖骨與泛紅胸膛的" + leadBot.name + "，胸中既有生辰為心上人慶賀的滿腔溫柔，更被烈酒勾起難以遏制的熾烈欲火——今夜本就是普天同歡的良宵，既大家皆醉倒在這暖帳花廳裡，倒不如一併趁著酒興把這份炙熱愛意傾注到底！" + leadBot.name + "同樣被仙釀燒得神智飄忽、臉頰滾燙如霞，被數道熟悉而灼熱的懷抱前後夾擁，只覺胸口如擂鼓般狂跳，鼻尖滿是清甜桂花酒香與男修滾燙的體溫，一點兒也提不起推拒的念頭，反而貪戀地主動貼向滾燙胸膛蹭了蹭。" +
        secTop.name + "端起最後半盞殘酒俯身飲了一口，隨即扣住" + leadBot.name + "下顎直接以唇渡酒，甘甜酒液順著唇角與雪白脖頸滑落胸前紅點，啞聲低笑：「壽星喝得雙眼都起霧了……這最後一杯生辰賀酒，大夥兒就留在榻上慢慢餵你。」" + leadTop.name + "笑著扯落對方早已鬆垮的玉帶，順手將身畔眾人一併攏近：「今夜不醉不歸，天明前誰都不許先下榻！」" + leadBot.name + "被酒意與親吻薰得滿身發軟，醉眼朦朧地軟聲嬌嗔：「唔……酒都灑身上了……黏糊糊的……你們別一起灌我……哈啊！」";
    } else if (isCauldronNpCaptive && protagForcedTopNp) {
      gp2 = leadBot.name + "慢條斯理翻身跨上被鎖鏈反縛的" + leadTop.name + "腰際，修長微涼的玉手順著緊實腹肌一路往下滑過對方被催情焚香薰得青筋暴跳、滾燙硬脹的碩大性器，眼底閃爍著妖冶而近乎瘋狂的貪婪光芒：這般精元醇厚、容貌絕美的極品純陽男修單靠一人吸榨哪裡消受得完，唯有喚來" + bottoms.slice(1).map(function (p) { return p.name; }).join("、") + "一同輪番騎乘吞吃，親眼看著昔日傲氣凜然、威震一方的" + leadTop.name + "雙腕高鎖動彈不得，在數名絕色受修的輪番挑逗與濕熱包裹下被迫一次次失守、將珍貴元陽盡數射進他們滾燙緊緻的後穴深處，那股徹底顛倒強弱主從的病態掌控快意教眾人後穴皆濕軟發燙、急不可耐地分泌出晶瑩春水。而仰面受縛的" + leadTop.name + "額角冷汗順著峻逸側臉滑落玄錦，胸膛劇烈起伏，滿腔憤怒、羞辱與不甘幾欲焚毀理智，他明明恨不得立刻震碎鎖鏈將這群妖徒斬於劍下，偏生鎖靈玄紋封死丹田真元，滿室霸道迷情藥霧更逼得他下腹熱血沸騰、硬脹發痛，連自控平息分毫都做不到，只得咬破唇角沙啞怒斥：「一群無恥妖徒……滾下去！休想拿我當榨陽爐鼎！」" +
        secBot.name + "嬌笑著俯身舔去他鎖骨滑落的鹹甜汗珠，纖手故意惡劣揉弄他微紅挺立的胸前茱萸：「都硬得像燒紅的鐵棍似的，還嘴硬什麼呢？」" +
        leadBot.name + "則低笑著扶正滾燙粗碩對準自己早已濕潤微張的後穴緩緩沉坐吞入：「嘴上罵得越兇，底下反倒跳得越急呢……諸位同道別客氣，咱們今夜輪流坐上去，把他這身先天純陽一滴不剩徹底吸乾！」";
    } else if (isCauldronNpCaptive) {
      gp2 = leadTop.name + "慢條斯理俯下身，修長微涼的指尖沿著" + leadBot.name + "平坦小腹上發燙的鎖靈禁紋緩緩畫圈，眼底閃爍著近乎病態而狂熱的興奮：這具精元醇厚、容貌絕美的極品爐鼎單由一人享樂哪裡夠盡興，唯有喚來" + secTop.name + (tops.length > 2 ? "與" + lastTop.name + "等人" : "") + "一同圍攻輪番採補，親眼看著昔日清艷高傲的" + leadBot.name + "被數雙滾燙大手肆意玩弄、在交替貫穿與道具刺激下徹底失守哭喘，那股凌駕於對方身軀與神智之上的掌控快感直燒得下腹硬脹發痛。" +
        (captiveVirginPsychNp || ("而受困於玄鐵玉鍊與鎖靈禁紋之下的" + leadBot.name + (isHighLewdNp
          ? "原還試圖守住幾分仙門體面，卻架不住早已高度敏化的身軀在迷香與鎖靈紋催逼下徹底發熱濕軟，眼眸泛起難以遏制的迷離水霧。"
          : "早已屈辱得眼眶通紅、齒關咬得死緊，心底瘋狂湧起憤怒與抗拒，發誓絕不向這群卑鄙強徒低頭求饒；縱然鎖靈禁紋無情催逼著生理潮熱，他仍竭力併攏雙腿死守最後尊嚴。"))) +
        secTop.name + "低笑著一把扯落" + leadBot.name + "早已凌亂的外袍，粗糙帶繭的大掌毫不客氣地捏起胸前敏感紅點反覆捻轉揉捏：「果然是名不虛傳的極品爐鼎……待會兒我們" + tops.length + "人輪番灌滿你這張小嘴與身下軟穴，看你還能硬撐幾時！」" + leadTop.name + "緊貼他汗濕耳後輕咬耳垂啞笑：「別死死咬著嘴唇不作聲，今夜這密室四壁封得密不透風，你越是哭叫掙扎，大夥兒只會頂得越深。」" +
        (isHighLewdNp
          ? (leadBot.name + "被前後夾揉得眼尾染紅、體內淫潮翻湧難耐，羞恥地從顫抖唇間洩出放浪急喘：「唔啊……別光捏胸口了……裡面好空好癢……你們幾個快一起進來填滿我……哈啊！」")
          : (leadBot.name + "被兩人前後夾揉得渾身劇顫，眼角滾落屈辱淚珠，死命偏頭咬牙泣罵：「唔……放開我……別這麼多人一齊碰那裡……無恥之徒、滾開！」"));
    } else if (modeKind === "manyTopsOneBot") {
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
    if (isCauldronNpCaptive && protagForcedTopNp) {
      propDesc = leadBot.name + "與" + bottoms.slice(1).map(function (p) { return p.name; }).join("、") + "聯手毫不留情地撕開被玄鐵玉鍊高鎖於榻上的" + leadTop.name + "仙袍與中衣，露出線條流暢緊實、被藥熱薰出淡紅的精壯胸腹與修長雙腿。幾雙沾滿溫潤滑膩合歡凝露的微涼玉手肆無忌憚地游走在他汗濕微顫的鎖骨、腹肌與大腿內側，指尖刻意反覆刮搔捻弄他被催情焚香薰得通紅挺立的胸前茱萸，更輪流攥緊他被迫充血硬脹得青筋猙獰、頂端不斷泌出晶瑩清液的滾燙性器反覆急促上下套弄刺激！冰涼靈露混著炙熱體溫發出黏膩細響，" + leadBot.name + "一邊將濕熱軟唇印上他緊繃下顎與喉結重重吮吻種滿殷紅咬痕，一邊與身旁同黨交換妖冶目光，各自反手以沾滿滑膏的修長手指探入自己身後早已被春霧催得濕亮發軟的幽深穴口快速抽插擴張，噗嗤水聲此起彼落。數道炙熱而充滿掠奪意味的貼磨與口舌舔舐從四面八方襲來，直撩撥得雙腕被吊死動彈不得的" + leadTop.name + "脊背驟然繃緊、冷汗沿著太陽穴直淌而下，即便咬緊牙關低聲怒罵，身下那根灼熱碩大卻愈發在藥霧與雙手套弄下硬燙跳動得幾乎發疼！";
    } else if (style === "prop_rope") {
      propDesc = leadTop.name + "取出一捆泛著艷麗光澤的赤色捆仙紅繩，與身旁同修配合著，將受方白皙修長的雙腕、肩線與細韌腰身層層纏出精巧而冶艷的束縛紋樣。鮮紅靈絲嵌進微熱雪肌，在暖黃燈影下襯得微挺的胸前紅點與劇烈起伏的小腹格外誘人。受方稍一掙動，柔軟靈繩便帶動全身敏感帶泛起一陣難耐的羞恥與戰慄，" +
        (isForcedNp && !isHighLewdNp
          ? "咬緊牙關怒聲斥喝：「唔……解開這紅繩……你們休想這樣折辱我！」"
          : "口中不斷溢出細軟求饒：「唔……這麼多人看著還用紅繩綁著……快些解開，太羞人了……」") +
        "這副無助又勾人的模樣反倒惹得眾攻方眼底暗火更盛，幾雙滾燙唇舌輪流順著紅繩走勢親吻舔舐，把每一寸裸露肌膚都種滿殷紅吻痕。";
    } else if (style === "prop_jade") {
      propDesc = "錦榻邊玉匣敞開，數枚早已以暖陽靈氣溫熱的圓潤靈玉勢泛著誘人水光。攻方各自倒出清涼後轉熱的合歡玉露均勻抹開，耐心地探向受方緊閉微縮的幽處入口。幾雙大掌同步摩挲著腰窩與大腿內側，指尖與溫熱玉器交替探入緊緻軟肉中緩慢旋磨開拓，水滋滋的曖昧細響在靜室裡交錯迴盪。冰潤忽而發熱的充實脹感逼得受方腳趾緊緊蜷起、脊背弓成優美弧線，眼角泌出晶瑩淚珠斷續驚喘：" +
        (isForcedNp && !isHighLewdNp
          ? "「唔……住手！別拿這種玉器往裡頭塞……滾出去……嗚！」"
          : "「啊……裡面在發燙……別轉那麼深，好漲……唔嗯……」") +
        "直到每一處幽口都被溫潤玉勢熨帖得濕滑發軟、不斷吐出瑩亮水液，眾人才抽出玉器準備親自取代。";
    } else if (style === "prop_incense") {
      propDesc = "銅爐內點燃的合歡迷情香此刻已化作一縷縷淡粉色甜霧漫過整張大榻。奇香入肺，將眾人肌膚上每一寸觸感皆放大數倍，平日裡那點矜持與體面在暖香蒸騰下融得乾乾淨淨。衣衫尚未褪盡，受方全身便已泛起一片誘人薄粉，連指尖輕輕劃過側腰都會激得渾身發抖；攻方同樣雙眸泛起迷離水光、呼吸燙得驚人，幾具修長火熱的身軀徹底糾纏在一處，唇舌交錯吮吸、掌心重重揉捏著緊實臀瓣與微硬紅莓，空氣中瀰漫著甜膩到令人頭暈目眩的靡麗氣息。";
    } else if (style === "dominant") {
      propDesc = "外袍與玉帶被毫不留情地層層扯落榻下，攻方們眼底閃動著毫不掩飾的掠奪欲，強勢扣住受方手腕按進厚軟錦褥之間，同時俯身落下密密麻麻的啃咬與深吻。鎖骨、頸側、敏感乳尖與微顫腰腹無一倖免，很快印滿錯落紅痕；幾隻沾滿滑潤凝露的手掌更是毫不客氣地分開修長雙腿，雙指三指齊齊沒入濕熱緊緻的幽深處反覆按壓抽送，直逗得受方呼吸紊亂、淚光盈盈地哽咽發顫，渾身再提不起半分反抗力氣。";
    } else {
      propDesc = "眾人動作帶著近乎溺愛的溫柔，細心替彼此褪下層層繁複的宗門仙袍。雪白肩背、流暢腰線與修長雙腿在燭光與水霧間展露無遺。攻方們既有耐心地以綿長深吻安撫受方的緊張羞怯，又以溫熱掌心反覆揉暖緊緻脊背與大腿內側，同時在耳畔低聲傾訴著壓抑已久的愛意與讚嘆。沾滿溫潤玉露的修長指尖緩緩探入微燙穴口輕柔打轉擴張，每一記體貼入微的按揉都精準撫平了緊澀，將受方溫存得眉眼舒展、喉間逸出宛若小獸般甜軟迷醉的細碎輕哼。";
    }
    var gp3 = "衣帶解落之聲此起彼落，數襲各色仙袍很快在榻邊堆疊成一片凌亂雲霞。" + propDesc +
      (gOriginFlavor ? gOriginFlavor.text : "") +
      (gSectBedFlavor.foreplayBit || "") +
      (gCarnalAddons.foreplayBit || "") +
      (drawnGroupPlay ? ("【玩法點睛 · " + drawnGroupPlay.name + "】" + drawnGroupPlay.text) : "") +
      (groupArtifact ? ("【仙家靈器 · " + groupArtifact.name + "】" + groupArtifact.sceneText) : "") +
      "四面八方傳來的體溫、重疊交錯的呼吸與無所不在的愛撫，徹底瓦解了帳中最後一絲理智防線，令所有人的丹田靈海皆沸騰至臨界邊緣。";

    // Movement 4: Detailed Group Penetration — Top Inserting & Bottom Receiving (~700 chars)
    var virginSnippet = "";
    if (brokeRearList && brokeRearList.length > 0) {
      var vb = brokeRearList[0];
      if (isCauldronNpCaptive && protagForcedTopNp) {
        virginSnippet = "更教人血脈僨張的是，" + vb.bottom.name + "的後穴處男膜此前竟尚且完好無損！卻見他眼底毫無怯意，反而妖冶低笑著跨坐上被反縛的" + vb.top.name + "腰腹，扶正對方被藥香催硬的滾燙碩大抵準自己濕潤幽口狠狠沉腰一坐——緊繃處男膜應聲破裂，幾縷艷麗淡紅初血順著紅腫穴口滑落" + vb.top.name + "小腹！" + vb.bottom.name + "疼得倒抽涼氣卻爽得眼尾泛紅浪笑：「啊——竟這般粗硬，破身榨陽的滋味當真銷魂至極！」";
      } else if (isForcedNp && !isHighLewdNp) {
        virginSnippet = "尤為殘酷的是，" + vb.bottom.name + "的後穴處男膜此前竟尚且完好無損！" + vb.top.name + "冷笑著強行扳開他拚命併攏發抖的長腿，在身旁數名同夥炙熱貪婪的圍觀下，對準緊窄幽口狠狠抵入！頂端觸及那層緊繃阻隔時，" + vb.bottom.name + "面色慘白、淚水奪眶而出，拚命扭動著被鐵鏈吊起的手腕絕望哀喊：「不要……求你們住手！別在這麼多人面前……會裂開的……嗚！」" + vb.top.name + "絲毫不顧哭求，強硬扣死他細腰狠力一挺——緊繃處男膜應聲撕裂破開，幾縷刺目淡紅初血順著紅腫穴口滑落玄錦！極致緊熱的處子收縮爽得" + vb.top.name + "仰頸悶哼，身旁眾敵修亦紛紛眼底赤紅、摩拳擦掌等候輪番享用。";
      } else {
        virginSnippet = "尤為令人屏息的是，" + vb.bottom.name + "的後穴處男膜此前尚且完好無損！" + vb.top.name + "托起他劇烈輕顫的長腿，在身旁眾修炙熱屏息的注視下，對準已然濕熱紅軟的幽口一寸寸緩慢抵入。頂端觸及那層緊繃阻隔時，" + vb.bottom.name + "驟然繃直脊背、十指死死抓緊身旁人的臂膀，眼眶瞬間泛紅濕潤，帶著發顫哭腔低喚：「啊……抵到了，好滿……這麼多人看著，慢一點……唔！」" + vb.top.name + "低頭以深吻溫柔堵住他驚喘的唇，身旁同修亦緊緊握住他微涼的手指低聲安撫，隨即" + vb.top.name + "沉腰穩穩一挺——緊繃處男膜應聲破開，幾縷妖嬈淡紅初血順著緊箍粗碩莖根的紅腫穴口滑落素白雲錦，暈開一朵驚艷紅梅！極致緊熱的層層吸附爽得" + vb.top.name + "悶哼出聲，眾人皆屏住呼吸溫存停頓片刻，待尖銳刺痛徹底化作銷魂酥麻方才開始深淺律動。";
      }
    }

    var gp4 = "";
    if (isCauldronNpCaptive && protagForcedTopNp) {
      gp4 = virginSnippet + "寬闊玄玉榻上，被玄鐵鎖鏈高鎖雙腕仰躺的" + leadTop.name + "徹底退無可退，率先迎上" + leadBot.name + "居高臨下扶正莖身、毫不猶豫沉腰坐吞的濕熱後穴！極致緊窄滑軟而滾燙的內壁瞬間如無數張貪婪小嘴密不透風箍緊吞沒整根粗碩，層層敏感褶皺伴隨合歡採補秘法瘋狂蠕動絞緊，直吃得嚴絲合縫，爽得" + leadBot.name + "仰起白皙脖頸發出放浪綿長的銷魂呻吟：「嗯啊——全吃進去了……好燙好粗，簡直像一根燒紅的碩大玉柱死死頂在最深花心裡……哈啊！」一旁的" + secBot.name + (bottoms.length >= 3 ? "與" + lastBot.name : "") + "見狀雙眸水霧瀰漫、面頰泛起冶艷潮紅，迫不及待湊上" + leadTop.name + "汗濕胸膛與發燙耳廓肆意吮吻啃咬，一雙柔軟手掌更順著他劇烈起伏的小腹往下探去，惡劣搓揉著緊繃滾燙的囊袋，口中嬌慢喘笑著催促換班上陣！待" + leadBot.name + "撐著他寬闊胸膛大開大合地上下套弄得水聲四濺、大量晶瑩淫液順著兩人交合處流滿" + leadTop.name + "緊實小腹與腿根，方才意猶未盡地抬腰緩緩抽出半截讓位；" + secBot.name + "立刻迫不及待翻身跨上，扶起沾滿滑膩水光依舊硬挺滾燙的粗碩性器對準自己早已被春霧薰得發軟流水的粉嫩幽口一口坐吞至底，緊緻截然不同的滾燙軟肉隨即瘋狂吸咬纏繞上來，幾人輪番展開毫不留情的強榨純陽，逼得被鎖的" + leadTop.name + "喉間壓抑溢出一聲又一聲充滿屈辱卻難耐酥麻的低啞悶哼！";
    } else if (modeKind === "manyTopsOneBot") {
      gp4 = virginSnippet + leadTop.name + "率先將" + leadBot.name + "雙腿大幅折向胸前，熾熱硬脹得青筋微凸的性器順著濕滑水光一寸寸完全沒入那處緊窄滾燙的幽深之中。極致濕軟而富有彈性的內壁瞬間密不透風地箍緊吸附上來，爽得" + leadTop.name + "喉結劇滾、額角沁出細汗；而" + leadBot.name + "只覺體內被滾燙碩大徹底撐實填滿，尚未緩過神來，另一側的" + secTop.name + "便已俯身貼上他微紅臉頰，含笑將自己同樣灼熱勃發的渴望送到他微張的濕潤唇畔，指腹輕揉著他發燙耳骨低語：「上面也別閒著，好好含住。」" + (tops.length >= 3 ? "身後的" + lastTop.name + "則自側後方緊緊環抱住他不斷輕晃的精瘦腰身，寬大掌心揉弄著胸前濕亮紅點並細細舔吻他汗濕脊背，伺機等候接手下一輪深抵。" : "") + leadBot.name + "前後上下同時被這群絕色男修炙熱包圍，每一寸感官都被徹底填滿占有，身下" + leadTop.name + "已開始大開大合地抽插頂弄，直撞得他眸光渙散、支離破碎地從唇齒間漏出斷續吟叫：" + gLewdProf.npEntryCry + "過不多時，" + leadTop.name + "意猶未盡地暫退半步，" + secTop.name + "立刻迫不及待地扣住那處已被操開得濕軟紅腫、尚在微張抽搐的穴口，對準軟心重重一沉直貫到底，換了角度更深更重地研磨進去，輪番交替的熾熱衝擊讓" + leadBot.name + "腰肢徹底發軟顫抖。";
    } else if (modeKind === "oneTopManyBots") {
      gp4 = virginSnippet + leadTop.name + "被" + bottoms.length + "具白皙溫熱、早已動情濕軟的修長男軀圍擁在中央，眼底燃起近乎失控的炙熱火花。他先將身側的" + leadBot.name + "按在錦褥上微微抬高腰臀，扶住滾燙勃發的慾望對準早已濕潤微張的粉嫩後穴緩緩挺身貫入。濕熱緊緻的軟肉一寸寸將他嚴密吞沒，滾燙包裹與層層褶皺的清晰磨擦令" + leadTop.name + "發出一聲低沉沙啞的滿足喟歎；" + leadBot.name + "登時仰起修長脖頸，雙手無助抓緊床單，細軟清脆地叫出聲來：" + gLewdProf.npEntryCry + "就在" + leadTop.name + "沉腰大開大合地頂弄得水聲四濺之際，另一側的" + secBot.name + "眼眶微紅地貼近" + leadTop.name + "精壯肩背獻上濕熱深吻；" + (bottoms.length >= 3 ? "其餘幾位受方亦圍攏在側，彼此指尖輕顫地互相撫慰著胸口與腿根，望著兩人交合處閃爍的水光逸出急促細喘。" : "") + leadTop.name + "低笑著抽出沾滿瑩亮愛液的火熱，轉身將早已被撩撥得渾身發燙的" + secBot.name + "拉進懷裡從後貫入，緊接著依次將" + botNames + "每一個人都深深填滿佔有，每一次換人貫入時緊緻各異的灼熱吸咬皆帶來截然不同的銷魂快感，整張寬闊大榻上連綿起伏著此起彼伏的柔膩哭喘。";
    } else {
      gp4 = virginSnippet + "寬闊大榻上，" + tops.length + "位攻方與" + bottoms.length + "位受方終於徹底合為一體！" + leadTop.name + "分開" + leadBot.name + "修長微顫的雙腿，穩穩扶住纖韌腰胯，將早已硬脹灼燙的渴望順著濕滑穴口一寸寸深深貫入到底；緊挨在身畔的" + secTop.name + "亦同步將" + secBot.name + "自後圈進滾燙懷中，沉腰沒入那處柔嫩溫熱的幽深秘境。" + (totalCount >= 5 ? "其餘同修亦在觸手可及的咫尺間緊密相貼，唇舌交纏與肌膚碰撞聲連成一片，甚至在換氣間隙交換起彼此的手掌、輕吻發燙的耳骨與鎖骨，連空氣裡都浮動著交融後的甜膩暖氣。" : "") + "攻方們清晰感受到被極致緊熱軟肉密密實實纏咬吞吸的銷魂實感，每一次向深處推進都像被濕暖浪潮層層裹挾，爽得脊背發麻、額角青筋微跳、呼吸粗重如火；而受方們則同時承受著被粗碩滾燙之物徹底撐開填滿、直抵最深敏感軟肉的滅頂脹麻，十指深陷身畔人的汗濕肌理，腰腹隨著每一次抽送泛起細密戰慄，口中接連溢出破碎泣吟：" + gLewdProf.npEntryCry + "彼此相鄰的急促喘息、衣褥摩挲與水滋滋的抽插聲相互催化，攻方們偶爾在視線交會間默契加快律動，令帳內氣氛瞬間攀升至前所未有的灼熱高潮。";
    }

    // Movement 5: Escalating Group Rhythm, Formation-Specific Bottom Reaction (esp. gf_double_dragon!), Guaranteed Pregnancy Narrative & Lewdness-Tier Chorus
    var formationBotReact = (isCauldronNpCaptive && protagForcedTopNp) ? "" : getFormationBottomReaction(drawnFormation, leadBot.name, topNames, isForcedNp, effBotLewdNp);
    var gp5 = ((isCauldronNpCaptive && protagForcedTopNp) ? "" : (drawnFormation ? ("眾人隨即變換為「" + drawnFormation.name + "」——" + drawnFormation.desc) : "")) +
      formationBotReact +
      (pregProfNp.hasAny ? pregProfNp.sceneText : "") +
      (!pregProfNp.hasAny && groupPhys.texts.length ? groupPhys.texts.join("") : "") +
      (gSectBedFlavor.rhythmBit || "") +
      (gCarnalAddons.rhythmBit || "") +
      (isCauldronNpCaptive && protagForcedTopNp
        ? ("隨著鎖靈聚元大陣與催情春霧越燒越烈，" + botNames + "徹底放開了平日顧忌，輪番跨坐在被鎖鏈反縛的" + leadTop.name + "腰腹上瘋狂上下起伏套弄！每次抽離半截便帶出大片拉絲滑液，再重重坐回底端將最深軟肉緊壓在滾燙頂端反覆研磨，清脆啪啪肉體拍擊聲與黏膩水聲在封閉石室內不絕於耳。晶瑩汗珠順著數具白皙修長的腰背大顆滑落，滴遍" + leadTop.name + "緊繃起伏的胸膛與小腹。" + leadBot.name + "與同黨一邊貪婪吸絞著他滾燙硬脹的性器、一邊眉眼潮紅地低笑戲謔：「別再死忍著不射了……我們幾個人輪著伺候你這根純陽，今日非把你渾身精元榨得一乾二淨不可！」被鎖鏈壓制的" + leadTop.name + "胸膛劇烈起伏，理智在滔天怒火與被迫席捲的極致酥麻裡不斷拉扯，牙關緊咬卻仍難掩喉間洩出的粗重低喘。")
        : ("隨著《上善訣》周天大陣徹底運轉開來，淡金與淺粉交織的靈韻在" + totalCount + "道緊密交纏的修長身影間奔騰不息。攻方們不再克制力道，雙手緊扣著泛紅微顫的腰臀加快了深淺衝刺的節奏，清脆響亮的肉體拍擊聲與黏膩水聲在寂靜秘閣裡交響不斷。晶瑩汗珠沿著凌厲下顎線與微弓脊背大顆大顆滾落，滴在彼此滾燙泛粉的胸膛、鎖骨與平坦小腹上，很快融作一片反光的薄濕。" + gLewdProf.npReact +
          (isForcedNp && !isHighLewdNp
            ? "眾敵修聽著耳畔如此絕望發顫的泣罵與壓抑哭喘，眼底掠奪狂熱反而燒得更加失控，一邊毫不留情按緊他無力反抗的腰胯輪番重鑿，一邊低啞戲謔嘲弄：「再怎麼哭罵掙扎也逃不出這座鎖靈密室，乖乖把渾身純元全交出來吧！」"
            : "攻方們聽著耳畔如此直白動情的哭吟與急喚，理智徹底崩斷，一邊重重俯身吮吻著他們淚濕的眼角與發燙脖頸，一邊啞聲低喘著反覆逼問：「舒不舒服？記住了，今夜誰讓你這樣哭出來的……叫我的名字！」在鋪天蓋地的感官浪潮與靈氣共鳴中，每一個相擁與換手都透著令人魂飛魄散的親密默契。")));

    // Movement 6: Synchronized Multi-Climax, Ejaculation & Creampie Overflow (~650 chars)
    var gp6 = "";
    if (isCauldronNpCaptive && protagForcedTopNp) {
      gp6 = "屈辱憤怒與連番濕熱絞吸催發的生理高潮如決堤山洪般轟然到達頂峰！" + botNames + "眼見被反縛榻上的" + leadTop.name + "小腹驟繃、體內碩大滾燙跳動至極限，彼此眼中齊齊燃起掠奪狂喜——" + leadBot.name + "與" + secBot.name + "交替死死坐底狠磨並催動合歡鎖元訣猛烈收縮內壁，同時以濕滑指尖惡劣撥弄他敏感胸點與滾燙囊袋！劇烈刺激下，" + botNames + "接連弓起白皙腰背攀上極樂頂峰，浪蕩破碎的高亢呻吟在密室此起彼伏，幾道滾燙濃白的前端精液接連噴灑在仰躺被鎖的" + leadTop.name + "胸腹與鎖骨之上！緊緻後穴在高潮痙攣裡的瘋狂絞吸，終於徹底擊潰了" + leadTop.name + "苦苦死守的最後防線——他額角青筋暴跳、被玄鐵鎖鏈拉直雙臂低啞嘶吼，積蓄已久的滾燙濃稠純陽精元接連失守爆發，一股股盡數噴射進跨坐其上的" + botNames + "濕熱後穴最深處！滾燙白濁猛烈沖刷過敏感花心，燙得眾受方敵修陣陣痙攣浪叫。待眾人心滿意足地輪番抬腰抽離，啵的曖昧水聲接連響起，幾處紅腫微張的後穴口再也兜不住過於飽滿的滾燙純陽精華，大量濃稠乳白精液混著滑膩水液" + (brokeRearList && brokeRearList.length > 0 ? "與幾抹淡紅初血" : "") + "汩汩湧流而出，順著光潔腿根蜿蜒滴落在" + leadTop.name + "汗濕胸腹與玄錦大榻上，滿室盡是荒唐香艷的狼藉靡麗。" + (gCarnalAddons.climaxBit || "") + (gDaoAddon.rhythmBit || "") + (gDaoAddon.climaxBit || "");
    } else if (didCreampie) {
      gp6 = (isForcedNp && !isHighLewdNp ? "屈辱崩潰與鎖靈禁紋強逼的生理高潮如山洪般轟然到達最終頂峰！" : "極致歡愉如決堤山洪般轟然到達最終頂峰！") + "攻方們一手牢牢按住受方不斷戰慄的腰胯狠命深頂敏感軟點，一手同步探至身前握住受方早已紅腫發燙、淚光盈盈的前端急促套弄。前後夾擊之下，" + botNames + "接連如遭雷擊般驟然弓起修長脊背，腳趾緊緊蜷縮，口中迸出一連串高亢發顫的破碎泣喊：" + gLewdProf.climaxCry + "劇烈高潮席捲全身，受方們紛紛率先攀上極樂雲端，滾燙濃白的精液自微顫前端一股股急促噴湧而出，濺滿了自己劇烈起伏的雪白胸腹、鎖骨與身旁同修的掌心。高潮痙攣瞬間，濕熱緊緻的後穴不受控制地瘋狂絞緊吸吮，將深埋在內裡的碩大硬熱夾得銷魂蝕骨！這一下致命緊絞徹底點爆了所有攻方壓抑到極限的狂潮！" + topNames + "喉間相繼滾出低沉性感的沙啞嘶吼，緊鎖著懷中人迷離失神、淚眼緋紅的絕美容顏，" + (tops.length > 1 ? "輪番狠狠挺腰頂至最幽深的花心盡頭，接二連三將積蓄已久、滾燙濃稠的熾熱精元毫無保留地一股股盡數噴射進受方體內深處！" : "狠狠挺腰撞入最幽深盡頭，將積蓄已久的滾燙濃稠精元毫無保留地盡數射入受方體內深處！") + "灼熱白濁接連沖刷過敏感內壁，燙得受方連連抽搐哽咽，小腹甚至微微發燙發脹。待最後一位攻方終於依依不捨地緩緩退身抽出時，幾聲曖昧清晰的啵響接連響起，被徹底操開得紅腫微張、尚在無意識微縮抽搐的後穴口再也兜不住過於飽滿的滾燙精華，大量濃稠乳白的精液混合著透明體液" + (brokeRearList && brokeRearList.length > 0 ? "與幾抹艷麗淡紅初血" : "") + "汩汩自穴口湧流而出，順著光潔泛粉的臀縫與微顫大腿內側蜿蜒流淌，在身下素白雲錦大褥上浸出大片濕熱狼藉的痕跡，眾人汗濕的胸腹、腰窩與腿根間遍布交歡後閃爍微光的白濁與吻痕，滿室盡是令人窒息的香艷與靡麗。" + (gCarnalAddons.climaxBit || "") + (gDaoAddon.rhythmBit || "") + (gDaoAddon.climaxBit || "");
    } else {
      gp6 = "極致歡愉如決堤山洪般攀至最終頂峰！攻方們一邊維持著深重迅疾的節奏反覆碾壓裡頭最敏感的軟肉，一邊伸手探至身前熟練套弄著受方早已發燙微顫、頂端晶瑩滲液的前端。雙重刺激與周圍此起彼伏的喘息聲徹底擊潰了最後防線，" + botNames + "紛紛眼眸迷離、雙頰緋紅如醉，纖長睫毛被汗水與淚意黏作一綹綹，修長脖頸無力後仰，喉間溢出一連串清脆甜軟的高亢泣吟：" + gLewdProf.climaxCry + "伴隨劇烈痙攣與腳趾蜷緊，受方們相繼登上極樂巔峰，熱燙濃稠的白濁一股股噴濺於彼此緊貼起伏的胸口、雪白鎖骨與微汗掌心之間。緊緻後穴在高潮裡瘋狂絞緊抽搐，一陣陣濕熱吸吮直把攻方們逼至失控邊緣；然而念及今夜斂息不欲令受方意外懷胎，" + topNames + "在神魂顛倒的最後關頭皆憑驚人定力咬牙及時抽身，幾乎在退離紅腫微張穴口的同一剎那接連低吼釋放，數道滾燙濃稠的精液盡數灑落在受方平坦微顫的小腹、細瘦腰窩、泛紅臀肉與光潔大腿內側之上。溫熱乳白汁液順著泛粉肌膚肌理緩緩流淌滑落，在素白雲錦被褥上留下片片曖昧水痕，與細密汗水交織出一幅極盡香艷動人的絕美畫卷，眾人久久渾身微痙、緊緊相擁著急喘難以平復。" + (gDaoAddon.rhythmBit || "") + (gDaoAddon.climaxBit || "");
    }

    // Movement 7: Chaotic Tender or Captive Afterglow (~420 chars, pregnancy-aware!)
    var gp7 = (isCauldronNpCaptive && protagForcedTopNp
      ? ("狂風驟雨般的" + totalCount + "人密室輪番榨陽終於在濃稠藥香與喘息聲中暫告一段落。幽暗石室內唯餘猩紅鎖靈陣紋微弱明滅，與玄玉榻上沉重急促的呼吸。經歷了" + botNames + "數人接連不斷的跨坐吸榨，" + leadTop.name + "早已體內純陽虧空、四肢脫力地被玄鐵鎖鏈吊鎖在佈滿乳白水漬的玄錦之上，緊實胸膛與小腹滿是紅紫吻痕與敵修殘留的精液汗跡。" + leadBot.name + "與幾位同黨滿面春風地整理凌亂羅衫，隨手拭去腿根仍在緩緩滑落的純陽白濁，確認" + leadTop.name + "體內元陽已被汲取大半且鎖鏈穩固後，留下一陣嬌慢冷笑相攜步出密室，只留" + leadTop.name + "在滿室狼藉與滾燙屈辱中死死攥緊雙拳，暗誓他日破籠必讓這群妖徒血債血償。")
      : (isCauldronNpCaptive
      ? ("狂風驟雨般的" + totalCount + "人密室輪番採補終於在濃稠藥香與喘息聲中暫告一段落。幽暗石室內唯餘猩紅鎖靈陣紋微弱明滅，與玄玉榻上急促斷續的泣喘。經歷了" + topNames + "數人接連不斷的深頂與灌注，" + botNames + "早已四肢徹底脫力、如破敗瓊花般癱軟在浸滿乳白水漬的玄錦之上，雪白胸膛與小腹佈滿紅紫交錯的吻痕與逐漸冷卻的濃白精液，紅腫微張的後穴仍在無意識地微微抽搐，一縷縷白濁順著泛粉大腿內側緩緩滑落滴答。" + leadTop.name + "意猶未盡地用指腹抹過他臉頰上的淚水與汗珠，確認其體內純厚元陽已被汲取大半、鎖靈玉鍊依然牢牢鎖緊雙腕，方才與身旁幾位同夥心滿意足地披上外袍，留下一句意味深長的冷笑後緩步退出密室，只留" + leadBot.name + "在滿室狼藉與滾燙餘韻中咬牙積蓄著他日破陣脫逃的執念。")
      : (isCauldronNpExtract
        ? ("靜室爐鼎閣內這場" + totalCount + "人深度共採終於在濃烈合歡迷香與交錯粗喘間緩緩歇止。緋紅琉璃宮燈的光影落在寬闊雲錦大榻上，承受了連番貫穿與內射的" + botNames + "早已被榨得渾身癱軟無力，雪白鎖骨、腰腹與微顫腿根間盡是縱橫吻痕與尚未乾涸的乳白精液，紅腫穴口仍不斷緩緩溢出一縷縷溫熱濁液浸濕錦被，小腹上的鎖靈禁紋隨劇烈呼吸忽明忽滅。" + topNames + "一邊從容運功煉化剛自爐鼎身上汲得的精純靈元，一邊以溫熱靈氣封住靜室門戶並隨手替癱倒榻上的爐鼎攏上一角錦被，既防其元氣過損折壽，亦令其徹底記住這副身軀與神智皆已深陷合歡閣掌控之中，待他日精氣復原再行下一次深度採補。")
        : ("狂風驟雨般的" + totalCount + "人合歡終於在滿室氤氳靈光中漸漸歸於平靜，秘閣內唯餘琉璃燈芯輕微的劈啪聲與寬大錦榻上此起彼伏的綿長喘息。攻方們誰也沒急著離榻，反而默契地一同扯過寬大軟被覆住眾人汗濕的肩背，又以靈氣烘熱數張細軟錦帕，輪流細心替癱軟得連手指都抬不起來的受方擦去額際汗珠、泛紅胸口與大腿內側仍在緩緩滴落的黏膩水漬。每當暖帕輕輕擦過尚且發燙敏感的腰腿處，受方都會低哼著輕顫一下，順勢把滾燙的臉頰埋進身旁寬厚胸膛裡，聽著四面八方沉穩有力的心跳與低聲呢喃。雖四肢酸軟無力，眾人丹田內的靈氣卻因這場周天大交融變得前所未有地圓潤澎湃，窗外月華柔和傾瀉，將這張十指交扣、滿室春色與溫情交織的大榻映照得如夢似幻。")))) +
      (pregProfNp.hasAny && pregProfNp.afterglowBit ? pregProfNp.afterglowBit : "");

    var gTags = [];
    gTags.push("床第：" + gLewdProf.tierName);
    if (pregProfNp.hasAny && pregProfNp.tags.length) gTags = gTags.concat(pregProfNp.tags);
    if (gOriginFlavor) gTags.push("出身：" + gOriginFlavor.tag);
    if (drawnFormation) gTags.push(drawnFormation.name);
    if (drawnGroupPlay) gTags.push(drawnGroupPlay.name);
    if (groupArtifact) gTags.push((opts.artWasRandom ? "隨機靈器：" : "") + groupArtifact.name);
    if (gSectBedFlavor.tags.length) gTags = gTags.concat(gSectBedFlavor.tags);
    if (gCarnalAddons.tags.length) gTags = gTags.concat(gCarnalAddons.tags);
    if (gDaoAddon.tags.length) gTags = gTags.concat(gDaoAddon.tags);
    if (!pregProfNp.hasAny && groupPhys.tags.length) gTags = gTags.concat(groupPhys.tags);

    var gpTitle = "";
    if (isDrunkBanquetNp) gpTitle = "醉酒花廳 · " + totalCount + "P 芳辰同歡（深度長篇）";
    else if (gContextTag === "spring_temptation") gpTitle = "靈泉夜浴 · " + totalCount + "P 濕衣共浴（深度長篇）";
    else if (gContextTag === "aphrodisiac_valley") gpTitle = "合歡花霧 · " + totalCount + "P 迷情群歡（深度長篇）";
    else if (gContextTag === "screen_stealth_3p") gpTitle = "屏風撞破 · " + totalCount + "P 修羅場共歡（深度長篇）";
    else if (gContextTag === "harem_reconcile_3p") gpTitle = "醋海同榻 · " + totalCount + "P 後宮共歡（深度長篇）";
    else if (gContextTag === "bed_ambush_np") gpTitle = "夜襲暖玉榻 · " + totalCount + "P 爭寵合歡（深度長篇）";
    else if (gContextTag === "rival_reconcile_3p") gpTitle = "帳中爭鋒 · " + totalCount + "P 雙修較勁（深度長篇）";
    else if (gContextTag === "harem_night_np") gpTitle = "深宵後宮 · " + totalCount + "P 暖帳同歡（深度長篇）";
    else if (isCauldronNpCaptive && protagForcedTopNp) gpTitle = "淪為爐鼎 · " + totalCount + "P 受主群榨純陽（深度長篇）";
    else if (isCauldronNpCaptive) gpTitle = "淪為爐鼎 · " + totalCount + "P 密室群採（深度長篇）";
    else if (isCauldronNpExtract) gpTitle = "靜室群採 · " + totalCount + "P 爐鼎共修（深度長篇）";
    else gpTitle = totalCount + "P 合歡共修 · " + modeLabel + "（深度長篇）";
    return {
      title: gpTitle,
      roleSummary: "攻方：" + topNames + "　受方：" + botNames + (styleObj ? "　情趣：" + styleObj.name : "") + (venueObj ? "　場地：" + venueObj.name : "") + (drawnFormation ? "　陣型：" + drawnFormation.name : ""),
      paragraphs: [gp1, gp2, gp3, gp4, gp5, gp6, gp7],
      results: aftermath,
      tags: gTags,
      becamePregnant: pregnantResults && pregnantResults.length > 0,
      brokeRearVirgin: brokeRearList && brokeRearList.length > 0,
      isLongMode: true,
      isGroup: true,
      isForcedScene: !!isForcedNp,
      pillowChoices: isForcedNp ? null : groupPillowChoices
    };
  };

  // --- v33/v41/v42: 21 Classic Xianxia Webnovel Trope Journey Events (Indices 44..64) ---
  app.XIANXIA_NOVEL_EVENT_COUNT = 21;

  app.runXianxiaNovelJourneyEvent = function (Engine, evIdx) {
    var w = Engine.world;
    var protag = w && w.protagonist;
    if (!w || !protag || !protag.live) return evIdx;
    var pn = app.pLink(protag);
    var curDay = Engine.getTotalDays(w);
    var clampN = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    var randIntN = function (a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; };
    var pickN = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
    var addExpPct = function (p, pct) {
      var mx = Engine.getMaxExp(p);
      var g = Math.round(mx * pct);
      p.exp = Math.min(mx, (p.exp || 0) + g);
      return g;
    };
    var pickLivingNpc = function (needUnmarried, preferLowRealm) {
      var list = Engine.getAllPersons().filter(function (x) {
        if (!x || x.isProtagonist || !x.live || x.fly || x.age < 16 || x.specialType) return false;
        if (Engine.getSectRank && Engine.getSectRank(x) === 11) return false;
        if (Engine.isNpcAbducted(x) || x.isCauldron || Engine.isPostpartum(x) || Engine.isBloodKin(protag, x)) return false;
        if ((x.enemyIds && x.enemyIds.indexOf(0) !== -1) || (protag.enemyIds && protag.enemyIds.indexOf(x.id) !== -1)) return false;
        if (curDay < (x.resentmentUntilDay || 0)) return false;
        if (needUnmarried && (Engine.isMarriedToOther(x) || x.blessedMarriage)) return false;
        return true;
      });
      if (!list.length) return null;
      if (preferLowRealm) {
        var low = list.filter(function (x) { return x.levelL <= Math.max(2, protag.levelL); });
        if (low.length) return pickN(low);
      }
      // Keep random encounters within realistic realm reach (<= protag.levelL + 2) so low-realm players never randomly befriend high-realm grand elders
      var near = list.filter(function (x) { return x.levelL <= (protag.levelL || 0) + 2; });
      return near.length ? pickN(near) : pickN(list);
    };

    // Event 44: Antique Market Bargain & Face-Slapping Appraisal Wager
    if (evIdx === 44) {
      var rival44 = pickLivingNpc(false, false);
      var rName44 = rival44 ? rival44.name : "傲慢世家子弟";
      Engine.queueModal({
        type: "choices",
        title: "坊市撿漏 · 殘玉古簡藏太古劍訣",
        body: "你在雲江老坊市角落的破舊地攤上瞥見一枚佈滿焦痕的黑鐵玉簡，神識掃過竟隱隱泛起太古劍意。身旁錦衣華服的" + rName44 + "嗤笑出聲，嘲諷你眼力淺薄竟盯上一塊廢鐵。攤主開價 380 靈石，你打算如何應對？",
        choices: [
          {
            label: "不動聲色以 380 靈石低調買下殘玉",
            desc: "75% 機率得太古劍傳（修為 +14% · 突破率 +5% · 高階法寶）｜25% 遇黑心攤主膺品反噬",
            onPick: function () {
              if (w.money < 380) {
                Engine.addLog("【囊中羞澀】" + pn + "摸遍儲物袋不足 380 靈石，只能扼腕與殘玉擦肩而過。", { aboutProtag: true, personIds: [0] });
                return;
              }
              w.money -= 380;
              if (Math.random() < 0.75) {
                addExpPct(protag, 0.14);
                protag.lvupBonus = (protag.lvupBonus || 0) + 5;
                var eq44 = app.createRandomEquipment(clampN(protag.levelL + 1, 2, 7));
                w.equips.push(eq44);
                Engine.addLog("【坊市大漏】" + pn + "回洞府洗去黑垢，殘玉內竟藏太古劍修傳承！修為大進 14%、突破率 +5%，更得" + app.EQUIP_GRADES[eq44.grade].name + "法寶「" + eq44.name + "」！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              } else {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.85));
                Engine.addLog("【打眼吃虧】" + pn + "買回的殘玉竟是黑攤主以劣質雷紋偽造的假貨，啟動時爆出靈霧震傷了氣血！", {
                  aboutProtag: true, highlight: "danger", personIds: [0]
                });
              }
            }
          },
          {
            label: "與 " + rName44 + " 當眾立下 400 靈石鑑寶賭約",
            desc: "須備足 400 靈石 · 勝奪 850 靈石與艷名 +8｜敗則損失 400 靈石",
            onPick: function () {
              if (w.money < 400) {
                Engine.emit("toast", "隨身靈石不足 400，無法立下鑑寶賭約！");
                Engine.addLog("【無資對賭】" + pn + "囊中不足 400 靈石，無奈作罷鑑寶賭約。", { aboutProtag: true, personIds: [0] });
                return;
              }
              var win44 = Math.random() < clampN(0.54 + protag.levelL * 0.05, 0.54, 0.86);
              if (win44) {
                w.money += 850;
                Engine.addReputation("allure", 8);
                Engine.addReputation("righteous", 6);
                Engine.addLog("【坊市打臉名場面】" + pn + "當眾以靈火震開殘玉外殼，萬丈劍霞驚動整條坊市！" + rName44 + "面色鐵青依約奉上賭資，淨賺靈石 +850、艷名 +8！", {
                  aboutProtag: true, highlight: "gold", personIds: rival44 ? [0, rival44.id] : [0]
                });
              } else {
                w.money = Math.max(0, w.money - 400);
                Engine.addLog("【賭約失手】殘玉內靈紋早已散盡，" + pn + "被迫當眾賠付 " + rName44 + " 400 靈石，引得街坊一陣竊語。", {
                  aboutProtag: true, highlight: "danger", personIds: rival44 ? [0, rival44.id] : [0]
                });
              }
            }
          },
          {
            label: "暗運神識窺探攤主來歷，靜觀其變",
            desc: "穩妥無風險：獲器魂石 ×3 · 靈石 +320 · 正道清譽 +6",
            onPick: function () {
              w.spiritDust = (w.spiritDust || 0) + 3;
              w.money += 320;
              Engine.addReputation("righteous", 6);
              Engine.addLog("【明察秋毫】" + pn + "識破攤主暗藏盜墓贓物，順勢檢舉領得坊市賞金 +320 靈石與器魂石 ×3。", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.click(); Engine.emit("tick", w); }
      });
      return 44;
    }

    // Event 45: Broken Engagement Humiliation Reversal ("莫欺少年窮")
    if (evIdx === 45) {
      var genius45 = pickLivingNpc(true, true);
      var gName45 = genius45 ? genius45.name : "寒門散修少年";
      Engine.queueModal({
        type: "choices",
        title: "演武場退婚風波 · 莫欺少年窮",
        body: "青雲城演武場外圍滿看客，只見豪門公子當眾將一紙撕碎的婚書甩在" + gName45 + "腳下，譏諷其出身寒微、靈根平庸配不上世家門楣。" + gName45 + "唇角滲血、雙拳緊攥，眼底燒著不屈的清冽寒光。你正立於人群之中，決定如何出手？",
        choices: [
          {
            label: "踏上演武台為 " + gName45 + " 當眾撐腰駁斥豪門",
            desc: "結識奇才並好感 +32 · 奇才突破率 +10% · 主角清譽 +14",
            onPick: function () {
              Engine.addReputation("righteous", 14);
              Engine.addReputation("allure", 6);
              if (genius45) {
                genius45.known = true;
                var lg45a = Engine.adjustLove(genius45, 22);
                genius45.lvupBonus = (genius45.lvupBonus || 0) + 10;
                genius45.lastContactDay = curDay;
              }
              Engine.addLog("【演武撐腰】" + pn + "挺身立於" + (genius45 ? app.pLink(genius45) : gName45) + "身前，朗聲喝退傲慢豪門！滿座看客無不喝彩，" + gName45 + "望向你的目光滿是熾熱感激（好感 +" + (genius45 ? lg45a : 0) + "、清譽 +14）！", {
                aboutProtag: true, highlight: "gold", personIds: genius45 ? [0, genius45.id] : [0]
              });
            }
          },
          {
            label: "暗中贈予 250 靈石與療傷丹藥，勉其三年雪恥",
            desc: "須備足 250 靈石 · 好感大增 · 對方修為暴漲 35%",
            onPick: function () {
              if (w.money < 250) {
                Engine.emit("toast", "隨身靈石不足 250，無法贈金相助！");
                Engine.addLog("【力有未逮】" + pn + "身上不足 250 靈石，只能在巷口溫言寬慰" + (genius45 ? app.pLink(genius45) : gName45) + "。", { aboutProtag: true, personIds: genius45 ? [0, genius45.id] : [0] });
                return;
              }
              w.money -= 250;
              if (genius45) {
                genius45.known = true;
                var lg45b = Engine.adjustLove(genius45, 20);
                addExpPct(genius45, 0.35);
                genius45.lastContactDay = curDay;
              }
              Engine.addReputation("righteous", 8);
              Engine.addLog("【雪中送炭】散場後，" + pn + "於冷巷中將 250 靈石與秘丹交給" + (genius45 ? app.pLink(genius45) : gName45) + "，他鄭重立誓他日必以十倍相報（好感 +" + (genius45 ? lg45b : 0) + "）！", {
                aboutProtag: true, highlight: "pink", personIds: genius45 ? [0, genius45.id] : [0]
              });
            }
          },
          {
            label: "高調延請這位受辱奇才赴你洞府小住二十日",
            desc: "好感 +24 · 立刻邀至洞府近側小住 · 紅塵艷名 +8",
            onPick: function () {
              Engine.addReputation("allure", 8);
              if (genius45) {
                genius45.known = true;
                Engine.adjustLove(genius45, 24);
                if (!Engine.isAbodePermanentResident(genius45, w) && !Engine.isMarriedToOther(genius45)) {
                  genius45.locFami = Engine.getHomeLocFami(w);
                  genius45.guestUntilDay = Math.max(genius45.guestUntilDay || 0, curDay + 20);
                  genius45.guestVisitCooldownDay = Math.max(genius45.guestVisitCooldownDay || 0, curDay + 110);
                }
                genius45.lastContactDay = curDay;
              }
              Engine.addLog("【招攬奇才】" + pn + "當眾拂袖帶走" + (genius45 ? app.pLink(genius45) : gName45) + "並延請至洞府小住二十日，一時傳為九州風雅美談！", {
                aboutProtag: true, highlight: "pink", personIds: genius45 ? [0, genius45.id] : [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
      });
      return 45;
    }

    // Event 46: Ancient Remnant Soul in Ring Attempts Body Possession
    if (evIdx === 46) {
      Engine.queueModal({
        type: "choices",
        title: "古戒殘魂 · 奪舍反殺奇局",
        body: "你在崩塌古洞撿起一枚刻滿玄紋的血玉古戒，剛滴血認主，識海深處驟然響起蒼老陰笑——一縷大乘期古修殘魂竟撲向你的神庭企圖強行奪舍！危急關頭，你當如何抉擇？",
        choices: [
          {
            label: "以本命道心反客為主，強煉殘魂吞噬千年修為！",
            desc: "高風險高回報：成則修為 +22% · 陽氣 +3 · 突破率 +6%｜敗則心魔 +22 且經脈暗傷 14 日",
            onPick: function () {
              var winRate46 = clampN(0.55 + protag.levelL * 0.04 - (w.heartDemon || 0) / 180, 0.35, 0.88);
              if (Math.random() < winRate46) {
                addExpPct(protag, 0.22);
                w.yang += 3;
                protag.lvupBonus = (protag.lvupBonus || 0) + 6;
                Engine.addLog("【奪舍反殺】" + pn + "於識海凝成道心神劍反噬古修殘魂，盡數煉化其千年真元！修為暴漲 22%、純粹陽氣 +3、突破率 +6%！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              } else {
                w.heartDemon = clampN((w.heartDemon || 0) + 22, 0, 100);
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 14);
                protag.atk = Math.max(1, Math.round(protag.atk * 0.72));
                Engine.addLog("【殘魂反噬】古修殘魂煞氣極猛，" + pn + "雖勉強將其逐出識海，仍遭煞念侵蝕（心魔 +22、暗傷 14 日）！", {
                  aboutProtag: true, highlight: "danger", personIds: [0]
                });
              }
            }
          },
          {
            label: "與殘魂立下血誓契約，換取其太古煉器秘傳",
            desc: "穩妥互利：修為 +12% · 器魂石 +4 · 魔威 +6",
            onPick: function () {
              addExpPct(protag, 0.12);
              w.spiritDust = (w.spiritDust || 0) + 4;
              var pill46 = clampN(protag.levelL + 1, 0, 9);
              w.dans[pill46] = (w.dans[pill46] || 0) + 1;
              Engine.addReputation("demonic", 6);
              Engine.addLog("【古戒老祖】" + pn + "與戒中殘魂達成約定，獲授秘傳與「" + app.DANS[pill46].name + "」一枚、器魂石 +4、修為 +12%！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          },
          {
            label: "引動九天清雷徹底淨化邪魂，只取無垢古戒",
            desc: "正道無險：獲高階法寶 ×1 · 清譽 +10 · 心魔 -8",
            onPick: function () {
              var eq46 = app.createRandomEquipment(clampN(protag.levelL + 1, 2, 7));
              w.equips.push(eq46);
              Engine.addReputation("righteous", 10);
              w.heartDemon = Math.max(0, (w.heartDemon || 0) - 8);
              Engine.addLog("【清雷除煞】" + pn + "以正氣引雷劈散奪舍邪魂，淨化所得古戒化作" + app.EQUIP_GRADES[eq46.grade].name + "法寶「" + eq46.name + "」（清譽 +10）！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
      });
      return 46;
    }

    // Event 47: Post-Auction Bandit Ambush Outside City Gates
    if (evIdx === 47) {
      var bidder47 = pickLivingNpc(false, false);
      var bName47 = bidder47 ? bidder47.name : "黑袍神秘修士";
      Engine.queueModal({
        type: "choices",
        title: "拍賣會後截殺 · 城外十里血影",
        body: "地下拍賣會甫散，方才一擲千金拍下壓軸靈寶的蒙面修士（竟是" + bName47 + "）剛出城十里，便遭四名黑衣劫修佈陣攔殺，眼看險象環生！你隱於林梢，會如何行事？",
        choices: [
          {
            label: "御劍殺入重圍與 " + bName47 + " 並肩血戰突圍",
            desc: "戰勝獲靈石 +750 · 稀有靈草 ×2 · 對方好感 +30 · 清譽 +10｜落敗恐受暗傷",
            onPick: function () {
              if (Math.random() < clampN(0.62 + protag.levelL * 0.04, 0.62, 0.90)) {
                w.money += 750;
                var h47 = clampN(protag.levelL, 1, 7);
                w.herbs[h47] = (w.herbs[h47] || 0) + 2;
                Engine.addReputation("righteous", 10);
                if (bidder47) {
                  bidder47.known = true;
                  bidder47.love = clampN(bidder47.love + 30, 0, 100);
                  bidder47.lastContactDay = curDay;
                }
                Engine.addLog("【十里俠援】" + pn + "與" + (bidder47 ? app.pLink(bidder47) : bName47) + "雙劍聯手擊潰黑衣劫修，分得戰利靈石 +750 與「" + app.HERBS[h47].name + "」×2（好感 +30）！", {
                  aboutProtag: true, highlight: "gold", personIds: bidder47 ? [0, bidder47.id] : [0]
                });
              } else {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.68));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 12);
                if (bidder47) { bidder47.known = true; bidder47.love = clampN(bidder47.love + 16, 0, 100); }
                Engine.addLog("【浴血脫困】劫修人數眾多，" + pn + "拚死掩護" + bName47 + "殺出重圍卻也負傷（暗傷 12 日、對方好感 +16）。", {
                  aboutProtag: true, highlight: "danger", personIds: bidder47 ? [0, bidder47.id] : [0]
                });
              }
            }
          },
          {
            label: "坐觀兩敗俱傷，黃雀在後強奪壓軸靈寶！",
            desc: "黑吃黑暴利：高階法寶 ×1 · 靈石 +900 · 魔威 +14 · 懸賞 +12（結怨風險）",
            onPick: function () {
              var eq47 = app.createRandomEquipment(clampN(protag.levelL + 2, 3, 7));
              w.equips.push(eq47);
              w.money += 900;
              Engine.addReputation("demonic", 14);
              Engine.adjustProtagWanted(12);
              if (bidder47) {
                bidder47.known = true;
                bidder47.love = Math.max(0, bidder47.love - 25);
              }
              Engine.addLog("【黃雀在後】" + pn + "待雙方力竭驟然暴起，奪走壓軸" + app.EQUIP_GRADES[eq47.grade].name + "法寶「" + eq47.name + "」與靈石 +900（魔威 +14）！", {
                aboutProtag: true, highlight: "danger", personIds: bidder47 ? [0, bidder47.id] : [0]
              });
            }
          },
          {
            label: "擲出遁霧符暗中引開追兵，事後茶樓密會",
            desc: "須備 180 靈石 · 穩得對方好感 +22 · 器魂石 +3",
            onPick: function () {
              if (w.money < 180) {
                Engine.emit("toast", "隨身靈石不足 180，無法購置遁霧符引開追兵！");
                Engine.addLog("【囊中羞澀】" + pn + "摸遍儲物袋不足 180 靈石，無奈錯過暗中解圍良機。", { aboutProtag: true, personIds: [0] });
                return;
              }
              w.money -= 180;
              w.spiritDust = (w.spiritDust || 0) + 3;
              var lg47 = 0;
              if (bidder47) {
                bidder47.known = true;
                lg47 = Engine.adjustLove(bidder47, 22);
                bidder47.lastContactDay = curDay;
              }
              Engine.addLog("【暗度陳倉】" + pn + "巧設遁霧引開劫修，" + (bidder47 ? app.pLink(bidder47) : bName47) + "脫險後於茶樓秘贈器魂石 ×3 致謝（好感 +" + (lg47 || 22) + "）！", {
                aboutProtag: true, highlight: "gold", personIds: bidder47 ? [0, bidder47.id] : [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.click(); Engine.emit("tick", w); }
      });
      return 47;
    }

    // Event 48: 10,000-Year Spirit Herb Awakening & Escape
    if (evIdx === 48) {
      Engine.queueModal({
        type: "choices",
        title: "天降異象 · 萬年靈藥化形出逃",
        body: "七彩祥雲突覆山谷，一株生出靈智、足踏霞光的萬年仙藥竟連根拔起飛掠逃竄，後方數名各宗修士正御劍狂追！你恰巧堵在溪谷隘口，如何出手？",
        choices: [
          {
            label: "施展身法搶先設陣硬攔萬年靈藥",
            desc: "成獲極品高階靈草 ×3 與修為 +10%｜失手恐受空間罡風刮傷但仍得中階靈草 ×2",
            onPick: function () {
              if (Math.random() < clampN(0.58 + protag.levelL * 0.05, 0.58, 0.90)) {
                w.herbs[6] = (w.herbs[6] || 0) + 2;
                w.herbs[7] = (w.herbs[7] || 0) + 1;
                addExpPct(protag, 0.10);
                Engine.addLog("【截獲仙藥】" + pn + "搶在群雄之前以封靈陣攔下化形靈藥，收獲「" + app.HERBS[6].name + "」×2、「" + app.HERBS[7].name + "」×1 且修為精進 10%！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              } else {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.82));
                w.herbs[4] = (w.herbs[4] || 0) + 2;
                Engine.addLog("【罡風擦傷】靈藥引動山谷罡風破陣逃遁，" + pn + "雖被氣浪震傷，仍拾得其遺落的「" + app.HERBS[4].name + "」×2。", {
                  aboutProtag: true, highlight: "danger", personIds: [0]
                });
              }
            }
          },
          {
            label: "散發溫和木系靈氣安撫，請靈藥自願褪贈真葉",
            desc: "零風險正道：獲「" + app.HERBS[5].name + "」×2 · 突破率 +4% · 清譽 +8",
            onPick: function () {
              w.herbs[5] = (w.herbs[5] || 0) + 2;
              protag.lvupBonus = (protag.lvupBonus || 0) + 4;
              Engine.addReputation("righteous", 8);
              Engine.addLog("【靈藥感德】化形靈藥感應到" + pn + "並無殺意，歡喜抖落兩片本源真葉（「" + app.HERBS[5].name + "」×2、突破率 +4%）後遁入雲霧！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          },
          {
            label: "暗佈迷霧陣令追兵自相混戰，趁亂撿漏",
            desc: "獲「" + app.HERBS[6].name + "」×1 · 靈石 +620 · 魔威 +10 · 心魔 +6",
            onPick: function () {
              w.herbs[6] = (w.herbs[6] || 0) + 1;
              w.money += 620;
              Engine.addReputation("demonic", 10);
              w.heartDemon = clampN((w.heartDemon || 0) + 6, 0, 100);
              Engine.addLog("【迷霧坐收漁利】" + pn + "暗佈幻陣令追兵陷入亂鬥，從容帶走一截靈藥根莖（「" + app.HERBS[6].name + "」×1）與遺落儲物袋（靈石 +620）。", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
      });
      return 48;
    }

    // Event 49: Falling Into Subterranean Frost-Abyss Cavern Together
    if (evIdx === 49) {
      var pureLock49 = !!(Engine.getDestinyConfig && Engine.getDestinyConfig(w).pureLoveOnly && protag.partnerId !== null);
      var comp49 = pureLock49 ? Engine.getPerson(protag.partnerId) : pickLivingNpc(true, false);
      if (comp49 && (!comp49.live || comp49.fly || comp49.isCauldron || Engine.isNpcAbducted(comp49) || Engine.isPostpartum(comp49))) {
        comp49 = pickLivingNpc(true, false);
      }
      var isPure3rd49 = !!(pureLock49 && (!comp49 || comp49.partnerId !== 0));
      var cName49 = comp49 ? comp49.name : "清冷劍修同道";
      Engine.queueModal({
        type: "choices",
        title: isPure3rd49 ? "秘境寒潭墜落 · 冰窟禦寒共渡" : "秘境寒潭墜落 · 孤洞相擁取暖",
        body: "腳下古道驟然塌陷，你與素來清冷自持的" + cName49 + "一同墜入萬丈玄陰寒潭下的封閉冰洞，周身靈力被極寒封凍，刺骨寒氣步步逼近心脈。幽暗冰窟內唯有彼此急促的呼吸與微弱體溫，你打算怎麼做？",
        choices: [
          isPure3rd49 ? {
            label: "與 " + cName49 + " 背靠背運轉真元生火禦寒，恪守分寸熬過寒夜",
            desc: "純愛守禮：好感 +16 · 清譽 +10 · 突破率 +2%",
            onPick: function () {
              Engine.addReputation("righteous", 10);
              protag.lvupBonus = (protag.lvupBonus || 0) + 2;
              var lg49p = 0;
              if (comp49) {
                comp49.known = true;
                lg49p = Engine.adjustLove(comp49, 16);
                comp49.lastContactDay = curDay;
              }
              Engine.addLog("【寒窟守禮】極寒冰洞中，" + pn + "心念正室恪守分寸，與" + (comp49 ? app.pLink(comp49) : cName49) + "背靠背運氣禦寒至天明，對方敬你君子之風（好感 +" + lg49p + "、清譽 +10）！", {
                aboutProtag: true, highlight: "gold", personIds: comp49 ? [0, comp49.id] : [0]
              });
            }
          } : {
            label: "褪去濕冷外袍與 " + cName49 + " 相擁入懷，以體溫互暖度過寒夜",
            desc: "曖昧升溫：好感 +24 · 獨佔欲 +14 · 默契 +10 · 紅塵艷名 +8",
            onPick: function () {
              Engine.addReputation("allure", 8);
              var lg49a = 0;
              if (comp49) {
                comp49.known = true;
                lg49a = Engine.adjustLove(comp49, 24);
                if (!Engine.isPostpartum(protag) && !Engine.isPostpartum(comp49)) {
                  comp49.lust = clampN((comp49.lust || 0) + 14, 0, 100);
                  comp49.sday = (comp49.sday || 0) + 10;
                }
                comp49.lastContactDay = curDay;
              }
              Engine.addLog("【寒窟相擁】極寒冰洞中，" + pn + "與" + (comp49 ? app.pLink(comp49) : cName49) + "隔著單薄裡衣緊緊相貼取暖，向來冷峻的他耳尖泛紅、吐息滾燙，兩人情愫就此暗生（好感 +" + lg49a + "）！", {
                aboutProtag: true, highlight: "pink", personIds: comp49 ? [0, comp49.id] : [0]
              });
            }
          },
          {
            label: "燃燒精血強破寒冰陣眼，護送對方先行脫險",
            desc: "損耗少許氣血 · 對方極致感動（好感 +32 · 清譽 +12）",
            onPick: function () {
              protag.atk = Math.max(1, Math.round(protag.atk * 0.84));
              Engine.addReputation("righteous", 12);
              var lg49b = 0;
              if (comp49) {
                comp49.known = true;
                lg49b = Engine.adjustLove(comp49, 32);
                comp49.lastContactDay = curDay;
              }
              Engine.addLog("【捨己破冰】" + pn + "以精血引燃陽火轟碎寒窟陣眼，護著" + (comp49 ? app.pLink(comp49) : cName49) + "安全重見天日，對方望著你蒼白臉色眸光顫動不已（好感 +" + lg49b + "）！", {
                aboutProtag: true, highlight: "gold", personIds: comp49 ? [0, comp49.id] : [0]
              });
            }
          },
          {
            label: "合力查探寒潭底古修冰棺，平分太陰靈礦",
            desc: "獲鑄劍靈材 ×2 · 靈石 +520 · 好感 +14",
            onPick: function () {
              var oIdx49 = randIntN(0, 7);
              w.ores[oIdx49] = (w.ores[oIdx49] || 0) + 2;
              w.money += 520;
              var lg49c = 0;
              if (comp49) {
                comp49.known = true;
                lg49c = Engine.adjustLove(comp49, 14);
                comp49.lastContactDay = curDay;
              }
              Engine.checkForgeNatalSword();
              Engine.addLog("【寒潭古棺】兩人聯手開啟潭底冰棺，尋得「" + app.ORES[oIdx49].name + "」×2 與靈石 +520，合作無間（好感 +" + lg49c + "）！", {
                aboutProtag: true, highlight: "gold", personIds: comp49 ? [0, comp49.id] : [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.heart(); Engine.emit("tick", w); }
      });
      return 49;
    }

    // Event 50: Sealed Primordial Demon Sovereign Beneath Forbidden Cliff
    if (evIdx === 50) {
      Engine.queueModal({
        type: "choices",
        title: "禁地魔鎖鬆動 · 鎮魔或締約",
        body: "你誤入荒山古宗遺棄的鎮魔淵，九道漆黑玄鐵鎖鏈劇烈震鳴，裂縫深處傳出被鎮壓千年的魔尊殘念低語，允諾只要奉上一縷精血便傳你無上魔道真經！你將如何處置？",
        choices: [
          {
            label: "傾注純陽真元加固鎮魔古印，以身鎮壓魔淵",
            desc: "天道垂青：修為 +12% · 渡劫保命 +4% · 清譽 +16 · 心魔 -12",
            onPick: function () {
              addExpPct(protag, 0.12);
              protag.fuBonus = (protag.fuBonus || 0) + 4;
              Engine.addReputation("righteous", 16);
              w.heartDemon = Math.max(0, (w.heartDemon || 0) - 12);
              Engine.addLog("【正氣鎮魔】" + pn + "散盡雜念將浩然真元灌入古印，封印重歸穩固，天際降下一道功德金芒（渡劫保命 +4%、心魔 -12）！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          },
          {
            label: "隔著禁制以一縷精血與魔尊交易太古秘法",
            desc: "魔道捷徑：突破率 +7% · 陽氣 +3 · 魔威 +18（損氣血且心魔 +14）",
            onPick: function () {
              protag.atk = Math.max(1, Math.round(protag.atk * 0.85));
              protag.lvupBonus = (protag.lvupBonus || 0) + 7;
              w.yang += 3;
              Engine.addReputation("demonic", 18);
              w.heartDemon = clampN((w.heartDemon || 0) + 14, 0, 100);
              Engine.addLog("【魔淵秘約】魔尊殘念吞下血珠後吐出一篇禁忌口訣，" + pn + "道基猛進（突破率 +7%、陽氣 +3），唯識海多了一絲魔念（心魔 +14）。", {
                aboutProtag: true, highlight: "danger", personIds: [0]
              });
            }
          },
          {
            label: "趁縫隙收取溢散的太古煞靈，煉作器魂石",
            desc: "獲器魂石 +5 · 靈石 +450 · 魔威 +6",
            onPick: function () {
              w.spiritDust = (w.spiritDust || 0) + 5;
              w.money += 450;
              Engine.addReputation("demonic", 6);
              Engine.addLog("【採煞煉器】" + pn + "以陣盤擷取鎮魔淵外洩的精純煞靈，提煉出器魂石 ×5 並尋得古修遺財 +450 靈石！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
      });
      return 50;
    }

    // Event 51: Spirit-Stone Mine Beast Tide Defense
    if (evIdx === 51) {
      var ally51 = pickLivingNpc(false, false);
      var aName51 = ally51 ? ally51.name : "駐礦同道";
      Engine.queueModal({
        type: "choices",
        title: "靈石礦脈妖潮 · 並肩死守隘口",
        body: "地脈震動，上百頭赤瞳妖獸自深層靈礦湧出！衣衫染血的" + aName51 + "正孤身提劍堵住狹窄礦道隘口，身後便是尚未撤離的採礦靈農與成堆原石。千鈞一髮之際，你選擇？",
        choices: [
          {
            label: "躍入隘口與 " + aName51 + " 背靠背死守礦道！",
            desc: "大勝獲靈石 +820 · 宗門貢獻 +40 · 好感 +28 · 清譽 +14｜苦戰或負傷",
            onPick: function () {
              if (Math.random() < clampN(0.64 + protag.levelL * 0.04, 0.64, 0.92)) {
                w.money += 820;
                w.sectContribution = (w.sectContribution || 0) + 40;
                Engine.addReputation("righteous", 14);
                if (ally51) {
                  ally51.known = true;
                  ally51.love = clampN(ally51.love + 28, 0, 100);
                  ally51.lastContactDay = curDay;
                }
                Engine.addLog("【並肩斬妖】" + pn + "與" + (ally51 ? app.pLink(ally51) : aName51) + "浴血死守礦道半個時辰終將妖潮盡數斬退，獲賞靈石 +820、宗門貢獻 +40（生死之交好感 +28）！", {
                  aboutProtag: true, highlight: "gold", personIds: ally51 ? [0, ally51.id] : [0]
                });
              } else {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.68));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 10);
                if (ally51) { ally51.known = true; ally51.love = clampN(ally51.love + 20, 0, 100); }
                Engine.addLog("【血戰礦道】妖王親至令隘口告急，" + pn + "負傷掩護" + aName51 + "撤離（暗傷 10 日、對方好感 +20）。", {
                  aboutProtag: true, highlight: "danger", personIds: ally51 ? [0, ally51.id] : [0]
                });
              }
            }
          },
          {
            label: "耗 200 靈石引爆震天雷封洞，先保眾人性命",
            desc: "須備 200 靈石 · 穩妥護眾：好感 +18 · 鑄劍靈材 ×1 · 清譽 +6",
            onPick: function () {
              if (w.money < 200) {
                Engine.emit("toast", "隨身靈石不足 200，未能湊齊震天雷陣材！");
                Engine.addLog("【雷材不足】" + pn + "囊中不足 200 靈石難以引爆震天雷，只得倉促引眾退避礦口。", { aboutProtag: true, personIds: [0] });
                return;
              }
              w.money -= 200;
              var o51 = randIntN(0, 7);
              w.ores[o51] = (w.ores[o51] || 0) + 1;
              Engine.checkForgeNatalSword();
              Engine.addReputation("righteous", 6);
              var lg51 = 0;
              if (ally51) { ally51.known = true; lg51 = Engine.adjustLove(ally51, 18); }
              Engine.addLog("【雷封礦道】" + pn + "果斷引爆震天雷阻斷妖潮，護著" + aName51 + "撤出並順手拾得「" + app.ORES[o51].name + "」×1（好感 +" + (lg51 || 18) + "）。", {
                aboutProtag: true, highlight: "gold", personIds: ally51 ? [0, ally51.id] : [0]
              });
            }
          },
          {
            label: "趁妖潮吸引守衛，繞道偷採深處裸露靈石脈",
            desc: "發橫財：靈石 +1150 · 鑄劍靈材 ×2 · 魔威 +8（損同道好感）",
            onPick: function () {
              w.money += 1150;
              var o51b = randIntN(0, 7);
              w.ores[o51b] = (w.ores[o51b] || 0) + 2;
              Engine.checkForgeNatalSword();
              Engine.addReputation("demonic", 8);
              if (ally51) ally51.love = Math.max(0, ally51.love - 10);
              Engine.addLog("【火中取栗】" + pn + "趁亂繞道深處橫掃裸露靈脈，滿載靈石 +1150 與「" + app.ORES[o51b].name + "」×2 悄然抽身。", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.click(); Engine.emit("tick", w); }
      });
      return 51;
    }

    // Event 52: Underground Spirit-Ore Gambling Den
    if (evIdx === 52) {
      Engine.queueModal({
        type: "choices",
        title: "黑市賭石大會 · 一刀切出仙胎奇玉",
        body: "地下靈寶閣正舉辦十年一度的賭石盛宴，石台上陳列著三塊來自太古礦區的封靈原石。四周錦衣闊少大肆嘲笑最角落那塊佈滿焦黑裂紋的廢石無人問津，你神識掠過卻察覺其中竟有微弱心跳般的靈光脈動！",
        choices: [
          {
            label: "豪擲 600 靈石切開角落那塊焦黑裂紋廢石！",
            desc: "65% 切出仙胎大漲（靈石 +1600 · 高階法寶 · 鑄劍靈材 · 艷名 +8）｜35% 切垮血虧",
            onPick: function () {
              if (w.money < 600) {
                Engine.addLog("【無資下注】" + pn + "身上不足 600 靈石，只能旁觀他人競逐原石。", { aboutProtag: true, personIds: [0] });
                return;
              }
              w.money -= 600;
              if (Math.random() < 0.65) {
                var o52 = randIntN(0, 7);
                var eq52 = app.createRandomEquipment(clampN(protag.levelL + 2, 3, 7));
                w.ores[o52] = (w.ores[o52] || 0) + 1;
                w.equips.push(eq52);
                w.money += 1600;
                Engine.addReputation("allure", 8);
                Engine.checkForgeNatalSword();
                Engine.addLog("【一刀驚九州】解石刀落，九色霞光衝破閣頂！焦黑廢石內竟封著" + app.EQUIP_GRADES[eq52.grade].name + "法寶「" + eq52.name + "」與「" + app.ORES[o52].name + "」，當場轉售碎玉再入賬 +1600 靈石，滿座闊少啞口無言！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              } else {
                Engine.addLog("【一刀切垮】石皮剖盡卻只見一團枯朽死灰，" + pn + "痛失 600 靈石，引得看客一陣唏噓。", {
                  aboutProtag: true, highlight: "danger", personIds: [0]
                });
              }
            }
          },
          {
            label: "穩妥出價 260 靈石購下青紋溫潤原石",
            desc: "須備足 260 靈石 · 鑄劍靈材 ×1 · 器魂石 +3 · 淨賺靈石 +80",
            onPick: function () {
              if (w.money < 260) {
                Engine.emit("toast", "隨身靈石不足 260，無法標下青紋原石！");
                Engine.addLog("【無資買石】" + pn + "身上不足 260 靈石，只能目送青紋原石落入他人之手。", { aboutProtag: true, personIds: [0] });
                return;
              }
              w.money = w.money - 260 + 340;
              var o52b = randIntN(0, 7);
              w.ores[o52b] = (w.ores[o52b] || 0) + 1;
              w.spiritDust = (w.spiritDust || 0) + 3;
              Engine.checkForgeNatalSword();
              Engine.addLog("【穩中求勝】青紋原石切出精純「" + app.ORES[o52b].name + "」與器魂石 ×3，淨賺 80 靈石！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          },
          {
            label: "動用神識替旁觀客商指點挑石，收取酬金",
            desc: "零成本：靈石 +480 · 修為 +6% · 清譽 +4",
            onPick: function () {
              w.money += 480;
              addExpPct(protag, 0.06);
              Engine.addReputation("righteous", 4);
              Engine.addLog("【點石成金】" + pn + "憑靈敏神識指點三位客商切出靈玉，輕鬆收下 480 靈石謝禮並打磨了神識修為！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
      });
      return 52;
    }

    // Event 53: Nine-Fold Sword-Intent Stele Comprehension
    if (evIdx === 53) {
      Engine.queueModal({
        type: "choices",
        title: "九重問心劍碑 · 劍意共鳴引天象",
        body: "荒嶺之巔矗立著一座萬年劍尊留下的九重問心劍碑，碑面九道劍痕暗含無上鋒芒，周圍數十名修士盤坐多日皆無法引動共鳴。你立於碑前，體內真元忽感一陣清越劍鳴！",
        choices: [
          {
            label: "神魂直面第九重劍痕，強行參悟劍尊遺意！",
            desc: "70% 頓悟（修為 +18% · 突破率 +6% · 本命劍進度大漲）｜30% 劍意反噬暗傷 10 日（仍得修為 +8%）",
            onPick: function () {
              if (Math.random() < 0.70) {
                addExpPct(protag, 0.18);
                protag.lvupBonus = (protag.lvupBonus || 0) + 6;
                if (w.sword && w.sword.forged && w.sword.spiritId === null) {
                  w.sword.exp = Math.min(w.sword.expMax, (w.sword.exp || 0) + 900);
                }
                Engine.addReputation("righteous", 10);
                Engine.addLog("【劍碑引龍吟】" + pn + "一念契合第九重劍痕，百里劍雲翻湧為之共鳴！修為暴漲 18%、突破率 +6%，名震四方！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              } else {
                addExpPct(protag, 0.08);
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 10);
                Engine.addLog("【劍意反噬】第九重劍痕過於凌厲，" + pn + "雖得 8% 修為感悟卻也遭劍氣震傷經脈（暗傷 10 日）。", {
                  aboutProtag: true, highlight: "danger", personIds: [0]
                });
              }
            }
          },
          {
            label: "溫和拓印中層劍紋，贈予同道廣結善緣",
            desc: "穩妥：修為 +10% · 靈石 +420 · 隨機熟人好感 +15",
            onPick: function () {
              addExpPct(protag, 0.10);
              w.money += 420;
              var fr53 = pickLivingNpc(false, false);
              if (fr53) { fr53.known = true; fr53.love = clampN(fr53.love + 15, 0, 100); }
              Engine.addLog("【拓碑贈友】" + pn + "拓印劍紋參悟並贈予" + (fr53 ? app.pLink(fr53) : "萬劍同道") + "，修為進 10% 且獲靈石 +420（好感 +15）！", {
                aboutProtag: true, highlight: "gold", personIds: fr53 ? [0, fr53.id] : [0]
              });
            }
          },
          {
            label: "以紅塵劍意另闢蹊徑，於碑尾揮毫題下風流劍詩",
            desc: "艷名 +14 · 心魔 -8 · 修為 +9%",
            onPick: function () {
              Engine.addReputation("allure", 14);
              w.heartDemon = Math.max(0, (w.heartDemon || 0) - 8);
              addExpPct(protag, 0.09);
              Engine.addLog("【碑尾題詩】" + pn + "以指為劍於碑側刻下驚艷詩句，引得過往修士交口傳誦（紅塵艷名 +14、心魔 -8）！", {
                aboutProtag: true, highlight: "pink", personIds: [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
      });
      return 53;
    }

    // Event 54: Guarding a Tribulation Loose Immortal Against Vultures
    if (evIdx === 54) {
      Engine.queueModal({
        type: "choices",
        title: "雷雲護法 · 散仙渡劫的生死託付",
        body: "紫黑劫雲壓頂，孤峰上一名白髮散仙正引動天劫，暗處卻潛伏著三撥心懷不軌的邪修欲趁其力竭殺人奪寶！老散仙隔空傳音懇請你相助護法，允諾渡劫成功必以秘藏重謝。",
        choices: [
          {
            label: "仗劍獨守山道，正面殺退三撥趁火打劫的邪修！",
            desc: "成獲境界破境丹 ×2 · 渡劫保命 +5% · 靈石 +700 · 清譽 +16｜失手受暗傷仍得保命 +3%",
            onPick: function () {
              if (Math.random() < clampN(0.62 + protag.levelL * 0.04, 0.62, 0.90)) {
                var di54 = clampN(protag.levelL + 1, 0, 9);
                w.dans[di54] = (w.dans[di54] || 0) + 2;
                protag.fuBonus = (protag.fuBonus || 0) + 5;
                w.money += 700;
                Engine.addReputation("righteous", 16);
                Engine.addLog("【雷雲護法大功】" + pn + "力退群邪護佑老散仙安然渡劫，獲贈「" + app.DANS[di54].name + "」×2、渡劫心得（保命 +5%）與靈石 +700！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              } else {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.70));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 10);
                protag.fuBonus = (protag.fuBonus || 0) + 3;
                Engine.addLog("【苦戰護道】" + pn + "負傷硬拖住邪修令散仙勉強渡過天劫，收獲護法謝禮（渡劫保命 +3%、暗傷 10 日）。", {
                  aboutProtag: true, highlight: "danger", personIds: [0]
                });
              }
            }
          },
          {
            label: "耗 300 靈石佈設防禦陣旗並贈丹助其抵禦雷威",
            desc: "須備足 300 靈石 · 渡劫保命 +6% · 修為 +12% · 器魂石 +4 · 清譽 +12",
            onPick: function () {
              if (w.money < 300) {
                Engine.emit("toast", "隨身靈石不足 300，無法佈設防禦陣旗！");
                Engine.addLog("【資財不足】" + pn + "囊中不足 300 靈石未能佈設陣旗，只能遠觀散仙自行硬抗天劫。", { aboutProtag: true, personIds: [0] });
                return;
              }
              w.money -= 300;
              protag.fuBonus = (protag.fuBonus || 0) + 6;
              addExpPct(protag, 0.12);
              w.spiritDust = (w.spiritDust || 0) + 4;
              Engine.addReputation("righteous", 12);
              Engine.addLog("【陣旗護劫】陣旗擋下暗箭，散仙渡劫成功後傾囊傳授渡劫避雷秘訣（保命 +6%、修為 +12%、器魂石 +4）！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          },
          {
            label: "暗中伺機，趁最後一道劫雷劈落時反奪散仙秘寶！",
            desc: "魔道厚利：高階法寶 ×1 · 靈石 +950 · 魔威 +18 · 心魔 +16 · 懸賞 +15",
            onPick: function () {
              var eq54 = app.createRandomEquipment(clampN(protag.levelL + 2, 3, 7));
              w.equips.push(eq54);
              w.money += 950;
              Engine.addReputation("demonic", 18);
              w.heartDemon = clampN((w.heartDemon || 0) + 16, 0, 100);
              Engine.adjustProtagWanted(15);
              Engine.addLog("【劫雷奪寶】" + pn + "趁天雷餘威未散驟然奪走" + app.EQUIP_GRADES[eq54.grade].name + "法寶「" + eq54.name + "」與靈石 +950，凶名遠播（魔威 +18、懸賞 +15）！", {
                aboutProtag: true, highlight: "danger", personIds: [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
      });
      return 54;
    }

    // Event 55: Storming a Forced Political Wedding to Rescue a Beloved Male Cultivator
    if (evIdx === 55) {
      // v88/v92: Never pick protagonist's own spouse/consort, master, Buddhist monk, postpartum or steep-realm elder as forced marriage victim!
      var pureLock55 = !!(Engine.getDestinyConfig && Engine.getDestinyConfig(w).pureLoveOnly && protag.partnerId !== null);
      var groom55PoolAll = Engine.getAllPersons().filter(function (x) {
        if (!x || x.isProtagonist || !x.live || x.fly || x.age < 16 || x.specialType) return false;
        if (Engine.getSectRank && Engine.getSectRank(x) === 11) return false;
        if (x.fami === 6 || x.partnerId !== null || x.isConsortOfProtag || protag.masterId === x.id) return false;
        if (Engine.isNpcAbducted(x) || x.isCauldron || Engine.isPostpartum(x) || Engine.isBloodKin(protag, x) || x.blessedMarriage) return false;
        if ((x.enemyIds && x.enemyIds.indexOf(0) !== -1) || (protag.enemyIds && protag.enemyIds.indexOf(x.id) !== -1)) return false;
        return curDay >= (x.resentmentUntilDay || 0);
      });
      var groom55Near = groom55PoolAll.filter(function (x) { return x.levelL <= (protag.levelL || 0) + 2; });
      var groom55Pool = groom55Near.length ? groom55Near : groom55PoolAll;
      var groom55 = groom55Pool.length ? pickN(groom55Pool) : null;
      var grName55 = groom55 ? groom55.name : "俊秀世家公子";
      var pp55 = Engine.isPostpartum(protag);
      Engine.queueModal({
        type: "choices",
        title: pureLock55 ? "仙門逼婚風波 · 仗劍解圍助脫身" : "仙門逼婚風波 · 御劍闖喜堂搶親",
        body: "十里紅綢漫天飛舞，世家高門正強迫身姿清絕的" + grName55 + "與素未謀面的老祖宗門聯姻！你遠遠望見他被族老禁制困在喜轎前，眼底滿是絕望與不甘，望向天際的眼神彷彿在等誰破空而來！",
        choices: [
          pureLock55 ? {
            label: pp55 ? ("亮出身份名帖喝退族老，仗義護送 " + grName55 + " 重獲自由") : ("御劍破開喜堂禁制，俠義護送 " + grName55 + " 脫險返宗！"),
            desc: "純愛俠義解圍：不牽扯曖昧小住 · 清譽 +18 · 對方感念大恩（好感 +18）",
            onPick: function () {
              if (!pp55) {
                var win55p = Math.random() < clampN(0.65 + protag.levelL * 0.04, 0.65, 0.92);
                if (!win55p) protag.atk = Math.max(1, Math.round(protag.atk * 0.78));
                Engine.adjustProtagWanted(5);
              }
              Engine.addReputation("righteous", 18);
              var lg55p = 0;
              if (groom55) {
                groom55.known = true;
                lg55p = Engine.adjustLove(groom55, 18);
                groom55.lastContactDay = curDay;
              }
              Engine.addLog("【仗義解圍】" + pn + "見不平拔刀相助，破除聯姻禁制並護送" + (groom55 ? app.pLink(groom55) : grName55) + "平安脫險後拱手別過，清譽大增（好感 +" + lg55p + "、清譽 +18）！", {
                aboutProtag: true, highlight: "gold", personIds: groom55 ? [0, groom55.id] : [0]
              });
            }
          } : {
            label: pp55 ? ("亮出身份名帖喝退世家族老，溫言護送 " + grName55 + " 離開喜堂") : ("御劍破空直闖喜堂，當眾牽走 " + grName55 + "！"),
            desc: pp55
              ? "產後靜養期免動武：好感 +22 · 攜回洞府小住 30 日 · 艷名 +12 · 收錄記憶冊"
              : "轟動九州名場面：好感 +22 · 攜回洞府小住 30 日 · 艷名 +16 · 收錄記憶冊（懸賞 +8）",
            onPick: function () {
              if (!pp55) {
                var win55 = Math.random() < clampN(0.65 + protag.levelL * 0.04, 0.65, 0.92);
                if (!win55) protag.atk = Math.max(1, Math.round(protag.atk * 0.76));
                Engine.adjustProtagWanted(8);
              }
              Engine.addReputation("allure", pp55 ? 12 : 16);
              var lg55a = 0;
              if (groom55) {
                groom55.known = true;
                lg55a = Engine.adjustLove(groom55, 22);
                if (!Engine.isAbodePermanentResident(groom55, w) && !Engine.isMarriedToOther(groom55)) {
                  groom55.locFami = Engine.getHomeLocFami(w);
                  groom55.guestUntilDay = Math.max(groom55.guestUntilDay || 0, curDay + 30);
                  groom55.guestVisitCooldownDay = Math.max(groom55.guestVisitCooldownDay || 0, curDay + 120);
                }
                groom55.lastContactDay = curDay;
              }
              Engine.addLog((pp55 ? "【威名解圍】" : "【御劍劫親】") + pn + (pp55 ? "亮出仙門重名震懾族老，從容將" : "劍斬喜堂紅綢、破空將") + (groom55 ? app.pLink(groom55) : grName55) + "帶回洞府小住三十日，滿座仙門目瞪口呆（好感 +" + lg55a + "、艷名 +" + (pp55 ? 12 : 16) + "）！", {
                aboutProtag: true, highlight: "pink", personIds: groom55 ? [0, groom55.id] : [0]
              });
              Engine.addMemory({
                type: "milestone",
                title: "御劍搶親 · 紅綢下帶走" + grName55,
                subtitle: "力破聯姻枷鎖 · 轟動九州仙途",
                paragraphs: ["漫天喜紙紛飛間，你破開世家聯姻枷鎖，在萬眾驚呼中伸手握住" + grName55 + "微涼的手腕將他帶離喜堂。他靠在你肩側回望漸遠的紅綢，眼中壓抑已久的淚意終化作釋然笑意。"],
                results: ["成功解救 " + grName55 + " 並攜回洞府小住 30 日", "好感 +" + lg55a + " · 紅塵艷名 +" + (pp55 ? 12 : 16)],
                personIds: groom55 ? [0, groom55.id] : [0]
              });
            }
          },
          pureLock55 ? {
            label: "耗 240 靈石暗送易容符，助他趁夜脫身遠走",
            desc: "須備足 240 靈石 · 助其自行遠走避禍 · 清譽 +12 · 好感 +16",
            onPick: function () {
              if (w.money < 240) {
                Engine.emit("toast", "隨身靈石不足 240，無法籌購易容符！");
                Engine.addLog("【無符可送】" + pn + "囊中不足 240 靈石未能備妥易容符，錯失暗助脫身之機。", { aboutProtag: true, personIds: groom55 ? [0, groom55.id] : [0] });
                return;
              }
              w.money -= 240;
              Engine.addReputation("righteous", 12);
              var lg55bp = 0;
              if (groom55) {
                groom55.known = true;
                lg55bp = Engine.adjustLove(groom55, 16);
                groom55.lastContactDay = curDay;
              }
              Engine.addLog("【暗贈脫身符】" + pn + "暗送易容符助" + (groom55 ? app.pLink(groom55) : grName55) + "趁夜避過族老遠走他鄉，事了拂衣去（好感 +" + lg55bp + "、清譽 +12）！", {
                aboutProtag: true, highlight: "gold", personIds: groom55 ? [0, groom55.id] : [0]
              });
            }
          } : {
            label: "耗 240 靈石暗送易容符，趁夜帶他悄然私奔",
            desc: "須備足 240 靈石 · 攜回洞府小住 20 日 · 艷名 +10",
            onPick: function () {
              if (w.money < 240) {
                Engine.emit("toast", "隨身靈石不足 240，無法籌購易容符！");
                Engine.addLog("【無符可送】" + pn + "囊中不足 240 靈石未能備妥易容符，錯失暗夜私奔之機。", { aboutProtag: true, personIds: groom55 ? [0, groom55.id] : [0] });
                return;
              }
              w.money -= 240;
              Engine.addReputation("allure", 10);
              var lg55b = 0;
              if (groom55) {
                groom55.known = true;
                lg55b = Engine.adjustLove(groom55, 18);
                if (!Engine.isAbodePermanentResident(groom55, w) && !Engine.isMarriedToOther(groom55)) {
                  groom55.locFami = Engine.getHomeLocFami(w);
                  groom55.guestUntilDay = Math.max(groom55.guestUntilDay || 0, curDay + 20);
                  groom55.guestVisitCooldownDay = Math.max(groom55.guestVisitCooldownDay || 0, curDay + 110);
                }
                groom55.lastContactDay = curDay;
              }
              Engine.addLog("【月夜私奔】" + pn + "暗夜潛入喜閣以易容符替換守衛，悄然帶著" + (groom55 ? app.pLink(groom55) : grName55) + "遠走高飛至洞府避風（好感 +" + lg55b + "）！", {
                aboutProtag: true, highlight: "pink", personIds: groom55 ? [0, groom55.id] : [0]
              });
            }
          },
          {
            label: "豪擲 700 靈石以名望登門談判，堂堂正正替其贖身",
            desc: "須備足 700 靈石 · 正道佳話：好感大增 · 清譽 +14",
            onPick: function () {
              if (w.money < 700) {
                Engine.emit("toast", "隨身靈石不足 700，世家族老冷笑拒不退讓！");
                Engine.addLog("【贖金不足】" + pn + "囊中不足 700 靈石，未能打動世家族老，只得遺憾離去。", { aboutProtag: true, personIds: groom55 ? [0, groom55.id] : [0] });
                return;
              }
              w.money -= 700;
              Engine.addReputation("righteous", 14);
              var lg55c = 0;
              if (groom55) {
                groom55.known = true;
                lg55c = Engine.adjustLove(groom55, 18);
                groom55.lastContactDay = curDay;
              }
              Engine.addLog("【重金贖自由】" + pn + "備下 700 靈石說服族老廢除聯姻，" + (groom55 ? app.pLink(groom55) : grName55) + "重獲自由身並對你傾心感念（好感 +" + lg55c + "、清譽 +14）！", {
                aboutProtag: true, highlight: "gold", personIds: groom55 ? [0, groom55.id] : [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.heart(); Engine.emit("tick", w); }
      });
      return 55;
    }

    // Event 56: Mortal Town Plague Demon & Heaven's Merit Golden Wheel
    if (evIdx === 56) {
      Engine.queueModal({
        type: "choices",
        title: "凡塵妖禍 · 天道功德金輪降世",
        body: "你御劍途經江畔凡人小鎮，見全城籠罩在淒厲黑霧之中，一頭修行數百年的瘟煞妖靈正吞噬百姓生機。城中萬千凡人仰望雲端高呼仙長救命，你將如何處置？",
        choices: [
          {
            label: "耗 220 靈石佈下清靈大陣，斬妖並散藥濟民",
            desc: "須備 220 靈石 · 大功德降身：渡劫保命 +6% · 清譽 +18 · 心魔 -14 · 修為 +10%",
            onPick: function () {
              if (w.money < 220) {
                Engine.emit("toast", "隨身靈石不足 220，無法佈設全城清靈大陣！");
                Engine.addLog("【靈石捉襟】" + pn + "手頭不足 220 靈石難以佈設全城清靈大陣，只得略施靈力驅散街頭殘霧。", { aboutProtag: true, personIds: [0] });
                return;
              }
              w.money -= 220;
              protag.fuBonus = (protag.fuBonus || 0) + 6;
              Engine.addReputation("righteous", 18);
              w.heartDemon = Math.max(0, (w.heartDemon || 0) - 14);
              addExpPct(protag, 0.10);
              Engine.addLog("【天道功德金輪】" + pn + "斬滅瘟煞並灑落甘露解救全城凡人，天際垂落功德金輪護體（渡劫保命 +6%、清譽 +18、心魔 -14）！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          },
          {
            label: "直搗妖窟斬殺妖首，煉化其百年妖丹精氣",
            desc: "獲純粹陽氣 +3 · 修為 +14% · 清譽 +10",
            onPick: function () {
              w.yang += 3;
              addExpPct(protag, 0.14);
              Engine.addReputation("righteous", 10);
              Engine.addLog("【斬妖煉丹】" + pn + "一劍挑落瘟煞妖首，煉化其本源妖丹獲純粹陽氣 +3 與修為 +14%！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          },
          {
            label: "收服殘喘妖靈，逼其交出百年積蓄秘庫",
            desc: "魔道厚財：靈石 +980 · 魔威 +14 · 心魔 +10",
            onPick: function () {
              w.money += 980;
              Engine.addReputation("demonic", 14);
              w.heartDemon = clampN((w.heartDemon || 0) + 10, 0, 100);
              Engine.addLog("【驅妖奪庫】" + pn + "降服瘟煞驅往荒山，順勢接管其數百年搜刮的藏寶（靈石 +980、魔威 +14）。", {
                aboutProtag: true, highlight: "danger", personIds: [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
      });
      return 56;
    }

    // Event 57: Undercover Demonic Spy Exposed in Bamboo Grove
    if (evIdx === 57) {
      var spy57 = pickLivingNpc(false, false);
      var sName57 = spy57 ? spy57.name : "白衣正道執事";
      Engine.queueModal({
        type: "choices",
        title: "竹林密信 · 魔修臥底身分敗露",
        body: "月夜竹林深處，你竟撞見平日溫文爾雅的" + sName57 + "正以魔紋傳訊玉簡向魔域密報仙門佈防！對方察覺你氣息猛然拔劍回首，眉眼間掠過一絲驚慌與決絕。",
        choices: [
          {
            label: "壓下劍鋒聽他道出苦衷，助他銷毀密信暗中洗白",
            desc: "收服死心塌地之盟友：好感 +30 · 清譽 +8 · 心魔 -6",
            onPick: function () {
              Engine.addReputation("righteous", 8);
              w.heartDemon = Math.max(0, (w.heartDemon || 0) - 6);
              if (spy57) {
                spy57.known = true;
                spy57.love = clampN(spy57.love + 30, 0, 100);
                spy57.lastContactDay = curDay;
              }
              Engine.addLog("【網開一面】得知" + sName57 + "乃因族親受脅迫方淪為暗樁，" + pn + "出手焚毀魔紋密信助其脫身，對方感激涕零（好感 +30）！", {
                aboutProtag: true, highlight: "pink", personIds: spy57 ? [0, spy57.id] : [0]
              });
            }
          },
          {
            label: "留存證據迫其臣服效忠，將暗樁化作你專屬耳目",
            desc: "掌控暗線：靈石 +520 · 宗門貢獻 +20 · 好感 +18 · 獨佔欲 +12 · 魔威 +8",
            onPick: function () {
              w.money += 520;
              w.sectContribution = (w.sectContribution || 0) + 20;
              Engine.addReputation("demonic", 8);
              if (spy57) {
                spy57.known = true;
                spy57.love = clampN(spy57.love + 18, 0, 100);
                if (!Engine.isMarriedToOther(spy57) && !spy57.blessedMarriage) {
                  spy57.lust = clampN((spy57.lust || 0) + 12, 0, 100);
                }
                spy57.lastContactDay = curDay;
              }
              Engine.addLog("【反客為主】" + pn + "握住把柄收服" + (spy57 ? app.pLink(spy57) : sName57) + "為暗中耳目，獲其奉上情報靈石 +520 與宗門貢獻 +20！", {
                aboutProtag: true, highlight: "gold", personIds: spy57 ? [0, spy57.id] : [0]
              });
            }
          },
          {
            label: "當場發訊上報執法堂揭發魔探，領取正道重賞",
            desc: "正道大義：靈石 +680 · 宗門貢獻 +45 · 清譽 +16（對方怨恨）",
            onPick: function () {
              w.money += 680;
              w.sectContribution = (w.sectContribution || 0) + 45;
              Engine.addReputation("righteous", 16);
              if (spy57) {
                spy57.known = true;
                spy57.love = Math.max(0, spy57.love - 30);
              }
              Engine.addLog("【大義揭奸】" + pn + "上報執法堂揭穿" + sName57 + "暗樁身分，獲正道嘉獎靈石 +680、宗門貢獻 +45、清譽 +16！", {
                aboutProtag: true, highlight: "gold", personIds: spy57 ? [0, spy57.id] : [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.click(); Engine.emit("tick", w); }
      });
      return 57;
    }

    // Event 58: Aphrodisiac Spring-Mist Illusion Grotto
    if (evIdx === 58) {
      // v66/v70 fix: Enforce strict top/bottom role compatibility, resentment exclusion, & pure-love fidelity in Event 58
      var pureLock58 = !!(Engine.getDestinyConfig && Engine.getDestinyConfig(w).pureLoveOnly && protag.partnerId !== null);
      var compat58Pool = Engine.getAllPersons().filter(function (x) {
        return x && !x.isProtagonist && x.live && !x.fly && x.age >= 16 && !x.specialType &&
          (!Engine.getSectRank || Engine.getSectRank(x) !== 11) &&
          !Engine.isNpcAbducted(x) && !x.isCauldron && !Engine.isBloodKin(protag, x) &&
          !Engine.isMarriedToOther(x) && !x.blessedMarriage && !Engine.isPostpartum(x) &&
          curDay >= (x.resentmentUntilDay || 0) &&
          !(x.enemyIds && x.enemyIds.indexOf(0) !== -1) && !(protag.enemyIds && protag.enemyIds.indexOf(x.id) !== -1) &&
          Engine.evaluatePairRoles(protag, x, false).allowed;
      });
      var sp58 = pureLock58 ? compat58Pool.find(function (x) { return x.id === protag.partnerId; }) : null;
      var trap58 = sp58 || (compat58Pool.length ? pickN(compat58Pool) : pickLivingNpc(true, false));
      var tName58 = trap58 ? trap58.name : "俊雅同道";
      var canSensual58 = !!(trap58 && !Engine.isPostpartum(protag) && !Engine.isPostpartum(trap58) &&
        (!pureLock58 || trap58.id === protag.partnerId) && Engine.evaluatePairRoles(protag, trap58, false).allowed);
      Engine.queueModal({
        type: "choices",
        title: "春霧迷情幻陣 · 破陣或共赴溫存",
        body: "古洞石門轟然合攏，粉紅色的千年合歡春霧自四壁湧出，將你與同來探秘的" + tName58 + "困在狹小玉室內。甜膩異香鑽入四肢百骸，對方雙頰迅速染上濃艷緋紅、呼吸紊亂顫抖，向你投來迷離卻克制的目光……",
        choices: [
          {
            label: canSensual58 ? ("順應春霧迷情，與 " + tName58 + " 相擁雙修化解異香") : ("以純粹靈力隔衣度氣，穩妥替 " + tName58 + " 逼出春霧"),
            desc: canSensual58 ? "觸發捨身雙修長篇／大幅增進修為、好感與床笫默契" : "產後靜養期或攻受不合穩妥度氣：修為 +12% · 好感提升",
            onPick: function () {
              if (canSensual58 && trap58) {
                // v40/v66 fix: Execute full real intimate encounter respecting top/bottom roles & custom pregnancy rate
                trap58.known = true;
                var pairEval58 = Engine.evaluatePairRoles(protag, trap58, false);
                var pos58 = Engine.resolveTopBottom(protag, trap58, pairEval58.forcedTopId);
                var isFirst58 = !trap58.lostYang;
                var botHadYang58 = !pos58.bottom.lostYang;
                var botLewdBefore58 = Math.floor(pos58.bottom.lewdness || 0);
                var wasPreg58 = !!pos58.bottom.pregnant;
                var blockedTea58 = !wasPreg58 && pos58.bottom.contraceptiveBuff > 0;
                var rulePreg58 = (w.worldRules && w.worldRules.pregnancyRate !== undefined) ? w.worldRules.pregnancyRate : app.PREGNANCY_CHANCE;
                var baseRate58 = rulePreg58 <= 0 ? 0 : ((w.worldEra === "blood_moon") ? Math.min(0.85, rulePreg58 + 0.07) : rulePreg58);
                var effRate58 = baseRate58 <= 0 ? 0 : ((pos58.bottom.fertilityBuff > 0 || pos58.top.fertilityBuff > 0) ? Math.max(app.FERTILITY_BOOST_CHANCE, baseRate58) : baseRate58);
                var yang58 = isFirst58 ? Engine.extractYuanYang(protag, trap58) : 0;
                protag.lostYang = true;
                trap58.lostYang = true;
                var broke58 = Engine.breakRearVirginity(pos58.top, pos58.bottom, true);
                if (broke58 && pos58.top.isProtagonist) yang58 += 2;
                var preg58 = Engine.checkCreampiePregnancy(pos58.top, pos58.bottom, true, true);
                var lg58 = Engine.adjustLove(trap58, 18);
                Engine.adjustLust(trap58, 12);
                trap58.sday = (trap58.sday || 0) + 12;
                trap58.lastContactDay = curDay;
                var lGainP58 = Engine.gainLewdness(protag, 7);
                var lGainN58 = Engine.gainLewdness(trap58, 7);
                var exp58 = addExpPct(protag, 0.16);
                Engine.addReputation("allure", 10);
                if (w.stats) {
                  w.stats.dualCount = (w.stats.dualCount || 0) + 1;
                  if (broke58) w.stats.brokeAnyRear = true;
                }
                var resOpt58 = Engine.resolveIntimateOptions({ style: "prop_incense", artifactId: "random", venue: "spring" }, w);
                var zUp58 = Engine.developErogenousZones ? Engine.developErogenousZones(pos58.top, pos58.bottom, { style: "prop_incense", artifactObj: resOpt58.artObj, creampie: true, isGroup: false }) : [];
                var scene58 = app.buildIntimateScene(w, pos58.top, pos58.bottom, true, preg58, yang58, exp58, isFirst58, {
                  brokeRearVirgin: broke58,
                  hadUnbrokenYang: botHadYang58,
                  lewdBefore: botLewdBefore58,
                  wasAlreadyPregnant: wasPreg58,
                  blockedByTea: blockedTea58,
                  effectiveRate: effRate58,
                  style: "prop_incense",
                  styleWasRandom: false,
                  lengthMode: "long",
                  venue: "spring",
                  artifactId: resOpt58.effectiveArtifactId,
                  artWasRandom: resOpt58.artWasRandom,
                  zoneUpdates: zUp58,
                  lewdGainTop: pos58.top.isProtagonist ? lGainP58 : lGainN58,
                  lewdGainBot: pos58.bottom.isProtagonist ? lGainP58 : lGainN58,
                  isLovePoisonRescue: true,
                  contextTag: "aphrodisiac_mist",
                  poisonVictimId: trap58.id,
                  rescueScenario: { causeTag: "千年合歡春霧", aftermathNote: "兩人在氤氳春霧裡深度交融，盡數化散古洞催情異香" }
                });
                scene58.bannerKey = (app.SCENE_BANNERS && app.SCENE_BANNERS.herb_valley) ? "herb_valley" : "hotspring";
                Engine.addLog("【春霧迷情】迷霧玉室之中，" + pn + "與" + app.pLink(trap58) + "在千年合歡春霧裡陰陽交融化散春毒" +
                  (broke58 ? "（初破" + app.pLink(pos58.bottom) + "後穴處男膜）" : "") +
                  (preg58 ? "，且" + app.pLink(pos58.bottom) + "竟因此有孕！" : "（修為 +16%、好感 +" + lg58 + "、默契 +12）！"), {
                  aboutProtag: true, highlight: preg58 ? "pregnant" : "pink", personIds: [0, trap58.id]
                });
                Engine.addMemory({
                  type: broke58 ? "firstRear" : (preg58 ? "pregnant" : "intimate"),
                  title: scene58.title,
                  subtitle: "千年合歡春霧 · " + scene58.roleSummary,
                  paragraphs: scene58.paragraphs,
                  results: scene58.results,
                  tags: scene58.tags || [],
                  bannerKey: scene58.bannerKey,
                  personIds: [0, trap58.id]
                });
                Engine.checkAchievements();
                Engine.emit("openIntimateStory", { partnerId: trap58.id, scene: scene58 });
              } else {
                addExpPct(protag, 0.12);
                if (trap58) { trap58.known = true; trap58.love = clampN(trap58.love + 20, 0, 100); }
                Engine.addLog("【隔衣度氣】" + pn + "守住靈台以清靈真氣幫" + tName58 + "化解春霧藥性，兩人安然出陣（修為 +12%、好感 +20）。", {
                  aboutProtag: true, highlight: "gold", personIds: trap58 ? [0, trap58.id] : [0]
                });
              }
            }
          },
          {
            label: "緊守道心強忍燥熱，以劍氣硬劈陣眼破霧而出",
            desc: "道心澄澈：心魔 -10 · 突破率 +5% · 清譽 +10 · 好感 +16",
            onPick: function () {
              w.heartDemon = Math.max(0, (w.heartDemon || 0) - 10);
              protag.lvupBonus = (protag.lvupBonus || 0) + 5;
              Engine.addReputation("righteous", 10);
              if (trap58) { trap58.known = true; trap58.love = clampN(trap58.love + 16, 0, 100); }
              Engine.addLog("【劍破迷霧】" + pn + "以凜然劍意一劍劈開春霧陣眼，清風吹散曖昧氣息，" + tName58 + "對你定力讚嘆不已（心魔 -10、突破率 +5%）！", {
                aboutProtag: true, highlight: "gold", personIds: trap58 ? [0, trap58.id] : [0]
              });
            }
          },
          {
            label: "反向催動玉瓶收取千年合歡霧露帶回煉丹",
            desc: "獲「" + app.HERBS[5].name + "」×2 · 純粹陽氣 +2 · 艷名 +8",
            onPick: function () {
              w.herbs[5] = (w.herbs[5] || 0) + 2;
              w.yang += 2;
              Engine.addReputation("allure", 8);
              Engine.addLog("【採霧煉香】" + pn + "反手將整室合歡春霧煉作靈露封入玉瓶，獲「" + app.HERBS[5].name + "」×2 與純粹陽氣 +2！", {
                aboutProtag: true, highlight: "pink", personIds: [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.heart(); Engine.emit("tick", w); }
      });
      return 58;
    }

    // Event 59: Primordial Heavenly Dao Scripture Fragment
    if (evIdx === 59) {
      var friend59 = pickLivingNpc(false, false);
      var fName59 = friend59 ? friend59.name : "交好道友";
      Engine.queueModal({
        type: "choices",
        title: "天命奇書 · 殘破天書殘頁現世",
        body: "一道金紫天雷劈開千年古松，松心竟緩緩浮起一頁巴掌大小、閃耀大道金紋的太古天書殘頁！方圓百里靈氣瞬間沸騰，在強敵趕來前你僅有片刻抉擇之機！",
        choices: [
          {
            label: "就地盤膝以神魂強行銘刻整頁天書道紋！",
            desc: "逆天機緣：修為 +25% · 突破率 +8% · 清譽 +8（遭天雷餘威微傷氣血）",
            onPick: function () {
              addExpPct(protag, 0.25);
              protag.lvupBonus = (protag.lvupBonus || 0) + 8;
              protag.atk = Math.max(1, Math.round(protag.atk * 0.85));
              Engine.addReputation("righteous", 8);
              Engine.addLog("【銘刻天書】" + pn + "頂著雷威將整頁太古道紋烙印神魂，境界豁然開朗（修為暴漲 25%、突破率 +8%）！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          },
          {
            label: "以空間玉匣封存天書送往秘拍，換取海量財寶",
            desc: "富可敵國：靈石 +1650 · 器魂石 +5 · 鑄劍靈材 ×1",
            onPick: function () {
              w.money += 1650;
              w.spiritDust = (w.spiritDust || 0) + 5;
              var o59 = randIntN(0, 7);
              w.ores[o59] = (w.ores[o59] || 0) + 1;
              Engine.checkForgeNatalSword();
              Engine.addLog("【天書秘拍】" + pn + "將封存天書殘頁秘密脫手，換得驚天財富靈石 +1650、器魂石 +5 與「" + app.ORES[o59].name + "」！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          },
          {
            label: "急傳玉簡邀 " + fName59 + " 聯手共悟天書，共享大道",
            desc: "雙贏佳話：主角修為 +14% · 突破率 +4% · 對方好感 +25 與修為 +25%",
            onPick: function () {
              addExpPct(protag, 0.14);
              protag.lvupBonus = (protag.lvupBonus || 0) + 4;
              Engine.addReputation("righteous", 12);
              if (friend59) {
                friend59.known = true;
                friend59.love = clampN(friend59.love + 25, 0, 100);
                addExpPct(friend59, 0.25);
                friend59.lastContactDay = curDay;
              }
              Engine.addLog("【共悟天書】" + pn + "與" + (friend59 ? app.pLink(friend59) : fName59) + "並坐古松下共參天書殘頁，彼此道基同進且情誼深種（好感 +25）！", {
                aboutProtag: true, highlight: "gold", personIds: friend59 ? [0, friend59.id] : [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
      });
      return 59;
    }

    // Event 60 (v41): Ancient Hehuan Dual-Cultivation Ruin — Yin-Yang Mirror Trial
    if (evIdx === 60) {
      var pureLock60 = !!(Engine.getDestinyConfig && Engine.getDestinyConfig(w).pureLoveOnly && protag.partnerId !== null);
      var compat60Pool = Engine.getAllPersons().filter(function (x) {
        return x && !x.isProtagonist && x.live && !x.fly && x.age >= 16 && !x.specialType &&
          (!Engine.getSectRank || Engine.getSectRank(x) !== 11) &&
          !Engine.isNpcAbducted(x) && !x.isCauldron && !Engine.isBloodKin(protag, x) &&
          !Engine.isMarriedToOther(x) && !x.blessedMarriage && !Engine.isPostpartum(x) &&
          curDay >= (x.resentmentUntilDay || 0) &&
          !(x.enemyIds && x.enemyIds.indexOf(0) !== -1) && !(protag.enemyIds && protag.enemyIds.indexOf(x.id) !== -1) &&
          Engine.evaluatePairRoles(protag, x, false).allowed;
      });
      var sp60 = pureLock60 ? compat60Pool.find(function (x) { return x.id === protag.partnerId; }) : null;
      var comp60 = sp60 || (compat60Pool.length ? pickN(compat60Pool) : pickLivingNpc(true, false));
      var cName60 = comp60 ? comp60.name : "同探遺府之俊美修士";
      var canDual60 = !!(comp60 && !Engine.isPostpartum(protag) && !Engine.isPostpartum(comp60) &&
        (!pureLock60 || comp60.id === protag.partnerId) && Engine.evaluatePairRoles(protag, comp60, false).allowed);
      Engine.queueModal({
        type: "choices",
        bannerKey: "boudoir",
        title: "上古合歡遺府 · 八面陰陽鏡試煉",
        body: "你與" + cName60 + "誤闖一座沉睡千年的上古合歡大能遺府，殿門轟然閉合！四壁鑲嵌八面通明水銀陰陽銅鏡，中央白玉圓榻亮起雙修破陣古文——欲奪殿中太古傳承法寶，須在八面明鏡全數映照之下完成一場毫不遮掩的陰陽合氣試煉！",
        choices: [
          {
            label: canDual60
              ? ("與 " + cName60 + " 踏上八面明鏡圓榻，完成上古陰陽雙修試煉（長篇香艷）")
              : ("於鏡陣邊緣聯手催動靈力共鳴，以純粹真元開啟古殿"),
            desc: canDual60
              ? "觸發 1500-2000 字+ 陰陽鏡合歡長篇 · 修為 +20% · 突破率 +6% · 高階古寶 · 好感 +28 · 默契 +16"
              : "產後靜養期免逾越 · 修為 +14% · 突破率 +4% · 好感 +20",
            onPick: function () {
              if (canDual60) {
                var pEval60 = Engine.evaluatePairRoles(protag, comp60, false);
                var pos60 = Engine.resolveTopBottom(protag, comp60, pEval60.forcedTopId);
                var isFirst60 = !comp60.lostYang;
                var hadY60 = !pos60.bottom.lostYang;
                var lewdB60 = Math.floor(pos60.bottom.lewdness || 0);
                var wasP60 = !!pos60.bottom.pregnant;
                var bTea60 = !wasP60 && pos60.bottom.contraceptiveBuff > 0;
                var rulePreg60 = (w.worldRules && w.worldRules.pregnancyRate !== undefined) ? w.worldRules.pregnancyRate : app.PREGNANCY_CHANCE;
                var baseR60 = rulePreg60 <= 0 ? 0 : ((w.worldEra === "blood_moon") ? Math.min(0.85, rulePreg60 + 0.07) : rulePreg60);
                var effR60 = baseR60 <= 0 ? 0 : ((pos60.bottom.fertilityBuff > 0 || pos60.top.fertilityBuff > 0) ? Math.max(app.FERTILITY_BOOST_CHANCE, baseR60) : baseR60);
                var yG60 = isFirst60 ? Engine.extractYuanYang(protag, comp60) : 0;
                protag.lostYang = true; comp60.lostYang = true;
                var broke60 = Engine.breakRearVirginity(pos60.top, pos60.bottom, true);
                if (broke60 && pos60.top.isProtagonist) yG60 += 2;
                var preg60 = Engine.checkCreampiePregnancy(pos60.top, pos60.bottom, true, true);
                var expG60 = addExpPct(protag, 0.20);
                protag.lvupBonus = (protag.lvupBonus || 0) + 6;
                var eq60 = app.createRandomEquipment(clampN(protag.levelL + 2, 3, 7));
                w.equips.push(eq60);
                comp60.known = true;
                var lg60 = Engine.adjustLove(comp60, 18);
                Engine.adjustLust(comp60, 12);
                comp60.sday = (comp60.sday || 0) + 16;
                comp60.lastContactDay = curDay;
                var lP60 = Engine.gainLewdness(protag, 9);
                var lN60 = Engine.gainLewdness(comp60, 9);
                var rOpt60 = Engine.resolveIntimateOptions({ style: "prop_jade", artifactId: "random", venue: "boudoir" }, w);
                var zUp60 = Engine.developErogenousZones(pos60.top, pos60.bottom, { style: "prop_jade", artifactObj: rOpt60.artObj, creampie: true, isGroup: false });
                Engine.addReputation("allure", 14);
                if (w.stats) { w.stats.dualCount = (w.stats.dualCount || 0) + 1; if (broke60) w.stats.brokeAnyRear = true; }
                var scene60 = app.buildIntimateScene(w, pos60.top, pos60.bottom, true, preg60, yG60, expG60, isFirst60, {
                  brokeRearVirgin: broke60, hadUnbrokenYang: hadY60, lewdBefore: lewdB60,
                  wasAlreadyPregnant: wasP60, blockedByTea: bTea60, effectiveRate: effR60,
                  style: "prop_jade", styleWasRandom: false, lengthMode: "long", venue: "boudoir",
                  artifactId: rOpt60.effectiveArtifactId, artWasRandom: rOpt60.artWasRandom, zoneUpdates: zUp60,
                  lewdGainTop: pos60.top.isProtagonist ? lP60 : lN60, lewdGainBot: pos60.bottom.isProtagonist ? lP60 : lN60,
                  contextTag: "hehuan_mirror_ruin"
                });
                scene60.bannerKey = "boudoir";
                scene60.results.unshift("【古殿破陣奇寶】獲贈" + app.EQUIP_GRADES[eq60.grade].name + "法寶「" + eq60.name + "」與突破率 +6%！");
                Engine.addLog("【陰陽鏡破陣】上古合歡遺府八面銅鏡映照之下，" + pn + "與" + app.pLink(comp60) + "深度交融破開古陣，獲" + app.EQUIP_GRADES[eq60.grade].name + "法寶「" + eq60.name + "」" + (preg60 ? "，且" + app.pLink(pos60.bottom) + "更於秘殿受孕！" : "（修為 +20%、好感 +" + lg60 + "）！"), {
                  aboutProtag: true, highlight: preg60 ? "pregnant" : "pink", personIds: [0, comp60.id]
                });
                Engine.addMemory({
                  type: broke60 ? "firstRear" : (preg60 ? "pregnant" : "intimate"),
                  title: scene60.title, subtitle: "上古陰陽鏡試煉 · " + scene60.roleSummary,
                  paragraphs: scene60.paragraphs, results: scene60.results, tags: scene60.tags || [], bannerKey: "boudoir",
                  personIds: [0, comp60.id]
                });
                Engine.checkAchievements();
                Engine.emit("openIntimateStory", { partnerId: comp60.id, scene: scene60 });
              } else {
                addExpPct(protag, 0.14);
                protag.lvupBonus = (protag.lvupBonus || 0) + 4;
                if (comp60) { comp60.known = true; Engine.adjustLove(comp60, 14); comp60.lastContactDay = curDay; }
                Engine.addLog("【靈力破鏡】" + pn + "與" + cName60 + "隔空運轉陰陽靈氣共鳴破陣，全身而退（修為 +14%、突破率 +4%）。", {
                  aboutProtag: true, highlight: "gold", personIds: comp60 ? [0, comp60.id] : [0]
                });
              }
            }
          },
          {
            label: "斬斷雜念，以凜然劍意強劈八面陰陽銅鏡破陣而出！",
            desc: "正道清明：心魔 -12 · 正道清譽 +14 · 器魂石 +4 · 修為 +12%",
            onPick: function () {
              w.heartDemon = Math.max(0, (w.heartDemon || 0) - 12);
              Engine.addReputation("righteous", 14);
              w.spiritDust = (w.spiritDust || 0) + 4;
              addExpPct(protag, 0.12);
              if (comp60) { comp60.known = true; comp60.love = clampN(comp60.love + 12, 0, 100); }
              Engine.addLog("【劍碎陰陽鏡】" + pn + "一劍破開千年合歡鏡陣，澄明道心贏得" + cName60 + "欽佩（心魔 -12、清譽 +14、器魂石 +4）！", {
                aboutProtag: true, highlight: "gold", personIds: comp60 ? [0, comp60.id] : [0]
              });
            }
          },
          {
            label: "趁古陣未全封，搜刮陣眼「合歡迷情香」與遺寶靈石撤離",
            desc: "獲「合歡迷情香」×2 · 靈石 +680 · 艷名 +8",
            onPick: function () {
              if (!w.carnalElixirs) w.carnalElixirs = {};
              w.carnalElixirs.hehuan_incense = (w.carnalElixirs.hehuan_incense || 0) + 2;
              w.money += 680;
              Engine.addReputation("allure", 8);
              Engine.addLog("【秘殿拾香】" + pn + "巧奪合歡遺府陣眼靈香與財寶全身而退，獲「合歡迷情香」×2 與靈石 +680！", {
                aboutProtag: true, highlight: "pink", personIds: [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.heart(); Engine.emit("tick", w); }
      });
      return 60;
    }

    // Event 61 (v41): Secret Realm Spirit-Vine Bondage Peril
    if (evIdx === 61) {
      var pureLock61 = !!(Engine.getDestinyConfig && Engine.getDestinyConfig(w).pureLoveOnly && protag.partnerId !== null);
      var compat61Pool = Engine.getAllPersons().filter(function (x) {
        return x && !x.isProtagonist && x.live && !x.fly && x.age >= 16 && !x.specialType &&
          (!Engine.getSectRank || Engine.getSectRank(x) !== 11) &&
          !Engine.isNpcAbducted(x) && !x.isCauldron && !Engine.isBloodKin(protag, x) &&
          !Engine.isMarriedToOther(x) && !x.blessedMarriage && !Engine.isPostpartum(x) &&
          curDay >= (x.resentmentUntilDay || 0) &&
          !(x.enemyIds && x.enemyIds.indexOf(0) !== -1) && !(protag.enemyIds && protag.enemyIds.indexOf(x.id) !== -1) &&
          Engine.evaluatePairRoles(protag, x, false).allowed;
      });
      var sp61 = pureLock61 ? compat61Pool.find(function (x) { return x.id === protag.partnerId; }) : null;
      var comp61 = sp61 || (compat61Pool.length ? pickN(compat61Pool) : pickLivingNpc(true, false));
      var cName61 = comp61 ? comp61.name : "幽谷同行修士";
      var canDual61 = !!(comp61 && !Engine.isPostpartum(protag) && !Engine.isPostpartum(comp61) &&
        (!pureLock61 || comp61.id === protag.partnerId) && Engine.evaluatePairRoles(protag, comp61, false).allowed);
      Engine.queueModal({
        type: "choices",
        bannerKey: (app.SCENE_BANNERS && app.SCENE_BANNERS.herb_valley) ? "herb_valley" : "hotspring",
        title: "秘境危局 · 鎖情妖藤纏身催情陣",
        body: "幽谷靈霧忽濃，數根柔韌光滑、泛著淡紫瑩光的千年「鎖情妖藤」猛然破土纏上腕踝與腰身！藤蔓滲出的溫熱花蜜令氣血瞬間燥熱失控，恰逢同樣誤入谷中的" + cName61 + "飛身趕至你身畔，兩人皆被紫霧燻得眸光迷離、呼吸灼燙！",
        choices: [
          {
            label: canDual61
              ? ("借鎖情妖藤束縛順勢與 " + cName61 + " 交融解毒，以合歡洩盡催情花毒（長篇香艷）")
              : ("與 " + cName61 + " 背靠背運轉清靈真元逼退紫霧脫困"),
            desc: canDual61
              ? "觸發 1500-2000 字+ 靈藤束縛香艷長篇 · 修為 +18% · 「" + app.HERBS[5].name + "」×2 · 好感 +26 · 默契 +14"
              : "產後靜養期清靈化毒 · 修為 +12% · 「" + app.HERBS[5].name + "」×2 · 好感 +16",
            onPick: function () {
              if (canDual61) {
                var pEval61 = Engine.evaluatePairRoles(protag, comp61, false);
                var pos61 = Engine.resolveTopBottom(protag, comp61, pEval61.forcedTopId);
                var isFirst61 = !comp61.lostYang;
                var hadY61 = !pos61.bottom.lostYang;
                var lewdB61 = Math.floor(pos61.bottom.lewdness || 0);
                var wasP61 = !!pos61.bottom.pregnant;
                var bTea61 = !wasP61 && pos61.bottom.contraceptiveBuff > 0;
                var rulePreg61 = (w.worldRules && w.worldRules.pregnancyRate !== undefined) ? w.worldRules.pregnancyRate : app.PREGNANCY_CHANCE;
                var baseR61 = rulePreg61 <= 0 ? 0 : ((w.worldEra === "blood_moon") ? Math.min(0.85, rulePreg61 + 0.07) : rulePreg61);
                var effR61 = baseR61 <= 0 ? 0 : ((pos61.bottom.fertilityBuff > 0 || pos61.top.fertilityBuff > 0) ? Math.max(app.FERTILITY_BOOST_CHANCE, baseR61) : baseR61);
                var yG61 = isFirst61 ? Engine.extractYuanYang(protag, comp61) : 0;
                protag.lostYang = true; comp61.lostYang = true;
                var broke61 = Engine.breakRearVirginity(pos61.top, pos61.bottom, true);
                if (broke61 && pos61.top.isProtagonist) yG61 += 2;
                var preg61 = Engine.checkCreampiePregnancy(pos61.top, pos61.bottom, true, true);
                var expG61 = addExpPct(protag, 0.18);
                w.herbs[5] = (w.herbs[5] || 0) + 2;
                comp61.known = true;
                var lg61 = Engine.adjustLove(comp61, 18);
                Engine.adjustLust(comp61, 12);
                comp61.sday = (comp61.sday || 0) + 14;
                comp61.lastContactDay = curDay;
                var lP61 = Engine.gainLewdness(protag, 9);
                var lN61 = Engine.gainLewdness(comp61, 9);
                var rOpt61 = Engine.resolveIntimateOptions({ style: "prop_rope", artifactId: "random", venue: "spring" }, w);
                var zUp61 = Engine.developErogenousZones(pos61.top, pos61.bottom, { style: "prop_rope", artifactObj: rOpt61.artObj, creampie: true, isGroup: false });
                Engine.addReputation("allure", 12);
                if (w.stats) { w.stats.dualCount = (w.stats.dualCount || 0) + 1; if (broke61) w.stats.brokeAnyRear = true; }
                var scene61 = app.buildIntimateScene(w, pos61.top, pos61.bottom, true, preg61, yG61, expG61, isFirst61, {
                  brokeRearVirgin: broke61, hadUnbrokenYang: hadY61, lewdBefore: lewdB61,
                  wasAlreadyPregnant: wasP61, blockedByTea: bTea61, effectiveRate: effR61,
                  style: "prop_rope", styleWasRandom: false, lengthMode: "long", venue: "spring",
                  artifactId: rOpt61.effectiveArtifactId, artWasRandom: rOpt61.artWasRandom, zoneUpdates: zUp61,
                  lewdGainTop: pos61.top.isProtagonist ? lP61 : lN61, lewdGainBot: pos61.bottom.isProtagonist ? lP61 : lN61,
                  isLovePoisonRescue: true, contextTag: "spirit_vine_trap", poisonVictimId: protag.id,
                  rescueScenario: { causeTag: "鎖情妖藤催情花蜜", aftermathNote: "兩人在柔韌鎖情妖藤纏繞束縛中深度交融化盡花毒，並採得妖藤本源靈草" }
                });
                scene61.bannerKey = (app.SCENE_BANNERS && app.SCENE_BANNERS.herb_valley) ? "herb_valley" : "hotspring";
                Engine.addLog("【鎖情妖藤纏綿】幽谷紫霧裡，" + pn + "與" + app.pLink(comp61) + "在鎖情妖藤纏繞束縛間深度合氣化毒，獲「" + app.HERBS[5].name + "」×2" + (preg61 ? "，且" + app.pLink(pos61.bottom) + "更於谷中意外受孕！" : "（修為 +18%、好感 +" + lg61 + "）！"), {
                  aboutProtag: true, highlight: preg61 ? "pregnant" : "pink", personIds: [0, comp61.id]
                });
                Engine.addMemory({
                  type: broke61 ? "firstRear" : (preg61 ? "pregnant" : "intimate"),
                  title: scene61.title, subtitle: "鎖情妖藤束縛危局 · " + scene61.roleSummary,
                  paragraphs: scene61.paragraphs, results: scene61.results, tags: scene61.tags || [], bannerKey: scene61.bannerKey,
                  personIds: [0, comp61.id]
                });
                Engine.checkAchievements();
                Engine.emit("openIntimateStory", { partnerId: comp61.id, scene: scene61 });
              } else {
                addExpPct(protag, 0.12);
                w.herbs[5] = (w.herbs[5] || 0) + 2;
                if (comp61) { comp61.known = true; Engine.adjustLove(comp61, 14); comp61.lastContactDay = curDay; }
                Engine.addLog("【清氣破藤】" + pn + "與" + cName61 + "並肩運功逼退紫霧斬落妖藤，獲「" + app.HERBS[5].name + "」×2（修為 +12%）。", {
                  aboutProtag: true, highlight: "gold", personIds: comp61 ? [0, comp61.id] : [0]
                });
              }
            }
          },
          {
            label: "強咬舌尖催動真火劍芒，將整片鎖情妖藤連根焚毀！",
            desc: "凌厲破局：正道清譽 +12 · 修為 +14% · 「" + app.HERBS[5].name + "」×1 · 好感 +18",
            onPick: function () {
              Engine.addReputation("righteous", 12);
              addExpPct(protag, 0.14);
              w.herbs[5] = (w.herbs[5] || 0) + 1;
              if (comp61) { comp61.known = true; comp61.love = clampN(comp61.love + 18, 0, 100); }
              Engine.addLog("【烈火焚藤】" + pn + "以真火劍氣一舉焚毀鎖情妖藤，攜" + cName61 + "脫離紫霧（修為 +14%、清譽 +12）！", {
                aboutProtag: true, highlight: "gold", personIds: comp61 ? [0, comp61.id] : [0]
              });
            }
          },
          {
            label: "取出避毒玉瓶反採妖藤溫熱花蜜，煉作合歡凝露帶走",
            desc: "獲「凝露玉脂」×2 · 純粹陽氣 +2 · 艷名 +8",
            onPick: function () {
              if (!w.carnalElixirs) w.carnalElixirs = {};
              w.carnalElixirs.jade_lube = (w.carnalElixirs.jade_lube || 0) + 2;
              w.yang += 2;
              Engine.addReputation("allure", 8);
              Engine.addLog("【採蜜煉脂】" + pn + "收盡千年鎖情妖藤溫潤花蜜煉成「凝露玉脂」×2 與純粹陽氣 +2！", {
                aboutProtag: true, highlight: "pink", personIds: [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.heart(); Engine.emit("tick", w); }
      });
      return 61;
    }

    // Event 62 (v42): Ancient Dead Cultivator's Ruined Cave & Longevity Dew (CG: cg_ancient_skeleton)
    if (evIdx === 62) {
      var rival62 = pickLivingNpc(false, false);
      var rName62 = rival62 ? rival62.name : "眼紅散修";
      Engine.queueModal({
        type: "choices",
        bannerKey: "cg_ancient_skeleton",
        bannerTag: "劇情CG · 坐化古修遺窟",
        title: "大限殘碑 · 坐化古修遺骸奪壽",
        body: "你提燈踏入一處長滿青苔的地下靈晶古窟，映入眼簾的竟是一具盤膝坐化千年的古修枯骨，骨掌中死死攥著半瓶散發碧玉生機的「上古長生露」與一柄古劍！偏生身後傳來急促腳步聲——" + rName62 + "也循著靈氣追進洞窟，目光死死鎖住古修遺骸！",
        choices: [
          {
            label: "先發制人暗襲擊退 " + rName62 + "，獨吞整瓶長生靈露與古劍！",
            desc: "暗林獨狼：壽元 +18 年 · 高階古寶 · 道心 +6 · 魔威 +10（與對方結怨）",
            onPick: function () {
              protag.ageBonus = (protag.ageBonus || 0) + 18;
              var eq62 = app.createRandomEquipment(clampN(protag.levelL + 2, 3, 7));
              w.equips.push(eq62);
              Engine.adjustDaoWill(6);
              Engine.addReputation("demonic", 10);
              if (w.stats) w.stats.cheatDeathCount = (w.stats.cheatDeathCount || 0) + 1;
              if (rival62) {
                rival62.known = true;
                rival62.love = Math.max(0, rival62.love - 25);
                if (!rival62.enemyIds) rival62.enemyIds = [];
                if (rival62.enemyIds.indexOf(0) === -1) rival62.enemyIds.push(0);
              }
              Engine.addLog("【獨吞古修遺澤】" + pn + "先手震飛" + rName62 + "，獨得坐化枯骨所留半瓶長生露（壽元 +18 年）與" + app.EQUIP_GRADES[eq62.grade].name + "古寶「" + eq62.name + "」！", {
                aboutProtag: true, highlight: "gold", personIds: rival62 ? [0, rival62.id] : [0]
              });
              Engine.checkAchievements();
            }
          },
          {
            label: "故意示弱退後半步，引 " + rName62 + " 先去觸碰枯骨暗藏的絕命禁制再漁翁得利！",
            desc: "陰險算計：壽元 +15 年 · 靈石 +750 · 器魂石 +3 · 道心 +6",
            onPick: function () {
              protag.ageBonus = (protag.ageBonus || 0) + 15;
              w.money += 750;
              w.spiritDust = (w.spiritDust || 0) + 3;
              Engine.adjustDaoWill(6);
              if (w.stats) {
                w.stats.schemeWinCount = (w.stats.schemeWinCount || 0) + 1;
                w.stats.cheatDeathCount = (w.stats.cheatDeathCount || 0) + 1;
              }
              if (rival62) { rival62.known = true; rival62.atk = Math.max(1, Math.round(rival62.atk * 0.6)); }
              Engine.addLog("【設局借陣】" + rName62 + "搶先伸手觸發古修殘陣遭震傷吐血，" + pn + "從容收走長生露與遺財（壽元 +15 年、靈石 +750、器魂石 +3）！", {
                aboutProtag: true, highlight: "gold", personIds: rival62 ? [0, rival62.id] : [0]
              });
              Engine.checkAchievements();
            }
          },
          {
            label: "與 " + rName62 + " 平分長生露並共讀古修臨終絕筆，化干戈為同行之誼",
            desc: "共參大道：壽元 +10 年 · 道心 +10 · 修為 +14% · 對方好感 +22",
            onPick: function () {
              protag.ageBonus = (protag.ageBonus || 0) + 10;
              Engine.adjustDaoWill(10);
              addExpPct(protag, 0.14);
              Engine.addReputation("righteous", 8);
              if (rival62) { rival62.known = true; rival62.love = clampN(rival62.love + 22, 0, 100); rival62.lastContactDay = curDay; }
              Engine.addLog("【古窟論壽】" + pn + "與" + (rival62 ? app.pLink(rival62) : rName62) + "平分長生靈露並細讀古修坐化遺訓，感慨凡軀渺小而道心大進（壽元 +10 年、道心 +10、修為 +14%）！", {
                aboutProtag: true, highlight: "gold", personIds: rival62 ? [0, rival62.id] : [0]
              });
              Engine.checkAchievements();
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
      });
      return 62;
    }

    // Event 63 (v42): Shadow Market Ambush & Counter-Scheme ("匹夫無罪，懷璧其罪", CG: cg_ambush_scheme)
    if (evIdx === 63) {
      var pureLock63 = !!(Engine.getDestinyConfig && Engine.getDestinyConfig(w).pureLoveOnly && protag.partnerId !== null);
      // v88: Never cast protagonist's spouse, consort, master, disciple, Rank 11 grand ancestor, Buddhist monk, or close friend (love>=60) as a black-market highwayman!
      var amb63Pool = Engine.getAllPersons().filter(function (x) {
        return x && !x.isProtagonist && x.live && !x.fly && x.age >= 16 && !x.specialType &&
          (!Engine.getSectRank || Engine.getSectRank(x) !== 11) && x.fami !== 6 &&
          x.partnerId !== 0 && !x.isConsortOfProtag && protag.masterId !== x.id && x.masterId !== 0 && (x.love || 0) < 60 &&
          !Engine.isNpcAbducted(x) && !x.isCauldron && !Engine.isBloodKin(protag, x) &&
          !Engine.isMarriedToOther(x) && !x.blessedMarriage && !Engine.isPostpartum(x) &&
          curDay >= (x.resentmentUntilDay || 0) &&
          !(x.enemyIds && x.enemyIds.indexOf(0) !== -1) && !(protag.enemyIds && protag.enemyIds.indexOf(x.id) !== -1) &&
          Engine.evaluatePairRoles(protag, x, false).allowed;
      });
      var amb63Fallback = Engine.getAllPersons().filter(function (x) {
        return x && !x.isProtagonist && x.live && !x.fly && x.age >= 16 && !x.specialType &&
          (!Engine.getSectRank || Engine.getSectRank(x) !== 11) && x.fami !== 6 &&
          x.partnerId !== 0 && !x.isConsortOfProtag && protag.masterId !== x.id && x.masterId !== 0 && (x.love || 0) < 60 &&
          !Engine.isNpcAbducted(x) && !x.isCauldron && !Engine.isBloodKin(protag, x) && !Engine.isMarriedToOther(x);
      });
      var lead63 = amb63Pool.length ? pickN(amb63Pool) : (amb63Fallback.length ? pickN(amb63Fallback) : null);
      var lName63 = lead63 ? lead63.name : "黑市截殺頭目";
      var canSeduce63 = !!(lead63 && !Engine.isPostpartum(protag) && !Engine.isPostpartum(lead63) &&
        (!pureLock63 || lead63.id === protag.partnerId) && Engine.evaluatePairRoles(protag, lead63, false).allowed);
      Engine.queueModal({
        type: "choices",
        bannerKey: "cg_ambush_scheme",
        bannerTag: "劇情CG · 暗林截殺反算計",
        title: "匹夫懷璧 · 月夜峽谷黑吃黑反殺局",
        body: "你剛在地下黑市以低價購得一塊罕見靈玉，出城不到十里便察覺身後三道殺氣尾隨——為首者正是眼神陰鷙而眉目俊美冷峻的「" + lName63 + "」！資源稀缺的修真界從不講道義，對方顯然打算殺人越貨。月色如霜，你早已看清前路地勢：",
        choices: [
          {
            label: "故意放緩遁光將三人引入早先佈下的青銅困殺陣，反客為主黑吃黑！",
            desc: "武力與算計檢定：勝則反奪靈石 +1100 · 高階法寶 · 道心 +8（敗則負傷失血 25%）",
            onPick: function () {
              var win63 = Math.random() < clampN(0.68 + ((w.daoWill || 35) - 35) * 0.004, 0.45, 0.92);
              if (win63) {
                var eq63 = app.createRandomEquipment(clampN(protag.levelL + 1, 2, 7));
                w.money += 1100;
                w.equips.push(eq63);
                Engine.adjustDaoWill(8);
                if (w.stats) w.stats.schemeWinCount = (w.stats.schemeWinCount || 0) + 1;
                Engine.addLog("【暗林反殺奪財】" + pn + "將計就計引截殺隊踏入迷霧殺陣反殺得手，笑納靈石 +1100 與" + app.EQUIP_GRADES[eq63.grade].name + "法寶「" + eq63.name + "」（道心 +8）！", {
                  aboutProtag: true, highlight: "gold", personIds: lead63 ? [0, lead63.id] : [0]
                });
              } else {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.75));
                Engine.addLog("【突圍負傷】截殺散修人多勢眾硬生生劈開殺陣一角，" + pn + "憑遁術殺出重圍卻折損 25% 氣血。", {
                  aboutProtag: true, highlight: "danger", personIds: [0]
                });
              }
              Engine.checkAchievements();
            }
          },
          {
            label: canSeduce63
              ? ("陣起霧湧之際單獨困住 " + lName63 + "，以合歡魅術令其倒戈沉淪（長篇香艷）")
              : ("以迷煙惑敵令其內訌，順手抄走靈石脫身"),
            desc: canSeduce63
              ? "觸發 1500-2000 字+ 荒林反制香艷長篇 · 靈石 +650 · 艷名 +12 · 好感 +24 · 默契 +14"
              : "產後靜養期免逾越 · 靈石 +520 · 道心 +6",
            onPick: function () {
              if (canSeduce63) {
                var pEval63 = Engine.evaluatePairRoles(protag, lead63, false);
                var pos63 = Engine.resolveTopBottom(protag, lead63, pEval63.forcedTopId);
                var isFirst63 = !lead63.lostYang;
                var hadY63 = !pos63.bottom.lostYang;
                var lewdB63 = Math.floor(pos63.bottom.lewdness || 0);
                var wasP63 = !!pos63.bottom.pregnant;
                var bTea63 = !wasP63 && pos63.bottom.contraceptiveBuff > 0;
                var rulePreg63 = (w.worldRules && w.worldRules.pregnancyRate !== undefined) ? w.worldRules.pregnancyRate : app.PREGNANCY_CHANCE;
                var baseR63 = rulePreg63 <= 0 ? 0 : ((w.worldEra === "blood_moon") ? Math.min(0.85, rulePreg63 + 0.07) : rulePreg63);
                var effR63 = baseR63 <= 0 ? 0 : ((pos63.bottom.fertilityBuff > 0 || pos63.top.fertilityBuff > 0) ? Math.max(app.FERTILITY_BOOST_CHANCE, baseR63) : baseR63);
                var yG63 = isFirst63 ? Engine.extractYuanYang(protag, lead63) : 0;
                protag.lostYang = true; lead63.lostYang = true;
                var broke63 = Engine.breakRearVirginity(pos63.top, pos63.bottom, true);
                if (broke63 && pos63.top.isProtagonist) yG63 += 2;
                var preg63 = Engine.checkCreampiePregnancy(pos63.top, pos63.bottom, true, true);
                var expG63 = addExpPct(protag, 0.16);
                w.money += 650;
                lead63.known = true;
                var lg63 = Engine.adjustLove(lead63, 18);
                Engine.adjustLust(lead63, 14);
                lead63.sday = (lead63.sday || 0) + 14;
                lead63.lastContactDay = curDay;
                var lP63 = Engine.gainLewdness(protag, 9);
                var lN63 = Engine.gainLewdness(lead63, 9);
                var rOpt63 = Engine.resolveIntimateOptions({ style: "dominant", artifactId: "random", venue: "bamboo" }, w);
                var zUp63 = Engine.developErogenousZones(pos63.top, pos63.bottom, { style: "dominant", artifactObj: rOpt63.artObj, creampie: true, isGroup: false });
                Engine.addReputation("allure", 12);
                Engine.adjustDaoWill(5);
                if (w.stats) {
                  w.stats.dualCount = (w.stats.dualCount || 0) + 1;
                  w.stats.schemeWinCount = (w.stats.schemeWinCount || 0) + 1;
                  if (broke63) w.stats.brokeAnyRear = true;
                }
                var scene63 = app.buildIntimateScene(w, pos63.top, pos63.bottom, true, preg63, yG63, expG63, isFirst63, {
                  brokeRearVirgin: broke63, hadUnbrokenYang: hadY63, lewdBefore: lewdB63,
                  wasAlreadyPregnant: wasP63, blockedByTea: bTea63, effectiveRate: effR63,
                  style: "dominant", styleWasRandom: false, lengthMode: "long", venue: "bamboo",
                  artifactId: rOpt63.effectiveArtifactId, artWasRandom: rOpt63.artWasRandom, zoneUpdates: zUp63,
                  lewdGainTop: pos63.top.isProtagonist ? lP63 : lN63, lewdGainBot: pos63.bottom.isProtagonist ? lP63 : lN63,
                  contextTag: "ambush_seduce"
                });
                scene63.bannerKey = "bamboo";
                Engine.addLog("【荒林反制銷魂】" + pn + "藉迷霧殺陣孤立截殺頭目" + app.pLink(lead63) + "並以合歡魅術令其徹底反水倒戈，荒林纏綿後笑納靈石 +650" + (preg63 ? "，且竟意外受孕！" : "（好感 +" + lg63 + "）！"), {
                  aboutProtag: true, highlight: preg63 ? "pregnant" : "pink", personIds: [0, lead63.id]
                });
                Engine.addMemory({
                  type: broke63 ? "firstRear" : (preg63 ? "pregnant" : "intimate"),
                  title: scene63.title, subtitle: "暗林截殺反制 · " + scene63.roleSummary,
                  paragraphs: scene63.paragraphs, results: scene63.results, tags: scene63.tags || [], bannerKey: "bamboo",
                  personIds: [0, lead63.id]
                });
                Engine.checkAchievements();
                Engine.emit("openIntimateStory", { partnerId: lead63.id, scene: scene63 });
              } else {
                w.money += 520;
                Engine.adjustDaoWill(6);
                Engine.addLog("【借霧脫險】" + pn + "以迷煙挑動三名散修內訌，順勢抄走 520 靈石全身而退。", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              }
            }
          },
          {
            label: "丟出假儲物袋聲東擊西，憑身法悄然遁走保存實力",
            desc: "老練苟道：零風險 · 修為 +10% · 道心 +5",
            onPick: function () {
              addExpPct(protag, 0.10);
              Engine.adjustDaoWill(5);
              Engine.addLog("【明哲保身】深知孤身不宜戀戰，" + pn + "拋出假靈囊聲東擊西從容脫身，謹慎道心愈穩（修為 +10%、道心 +5）。", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.heart(); Engine.emit("tick", w); }
      });
      return 63;
    }

    // Event 64 (v42): Primordial Dao-Heart Stairs — Mortal Life vs Absolute Freedom (CG: cg_dao_heart_stairs)
    Engine.queueModal({
      type: "choices",
      bannerKey: "cg_dao_heart_stairs",
      bannerTag: "劇情CG · 問心古階求自由",
      title: "問心古道 · 長生久視與絕對自由之拷問",
      body: "雲海豁然開裂，一座不知連向何處的太古問心石階憑空浮現於腳下！每踏上一級，周身皆有血色因果鎖鏈纏繞質問：你這具壽元有限的凡胎，於資源貧瘠的殘酷修真界裡步步算計、百折不回，究竟為的是什麼？",
      choices: [
        {
          label: "拔劍斬碎身後漫天因果鎖鏈，誓以凡軀換取永生與絕對自由！",
          desc: "逆天道心：道心 +18 · 心魔 -20 · 突破率 +8% · 壽元 +12 年（收錄 CG 記憶冊）",
          onPick: function () {
            Engine.adjustDaoWill(18);
            Engine.adjustHeartDemon(-20);
            protag.lvupBonus = (protag.lvupBonus || 0) + 8;
            protag.ageBonus = (protag.ageBonus || 0) + 12;
            Engine.addLog("【問心斬枷】" + pn + "登臨雲海石階斬碎紅塵與天道枷鎖，心志堅如磐石（道心 +18、心魔 -20、突破率 +8%、壽元 +12 年）！", {
              aboutProtag: true, highlight: "gold", personIds: [0]
            });
            Engine.addMemory({
              type: "milestone",
              bannerKey: "cg_dao_heart_stairs",
              title: "問心古階 · 斬枷求長生",
              subtitle: "雲海仙門在前，因果鎖鏈盡斷",
              paragraphs: ["你孤身拾級而上，耳畔無數凡塵誘惑與歲月恐懼化作猩紅鎖鏈死死拖拽衣擺。你回首一笑，青鋒過處鎖鏈寸寸化作漫天飛花星塵——生老病死皆由己定，此生所求唯永生與絕對自由！"],
              results: ["道心 +18 · 心魔 -20", "突破機率 +8% · 壽元 +12 年"],
              personIds: [0]
            });
            Engine.checkAchievements();
          }
        },
        {
          label: "既求長生亦不負身畔紅塵摯愛，攜萬丈情念一同逆天破枷！",
          desc: "有情證道：道心 +12 · 心魔 -14 · 艷名 +10 · 修為 +16% · 已關注摯愛全員好感 +6",
          onPick: function () {
            Engine.adjustDaoWill(12);
            Engine.adjustHeartDemon(-14);
            Engine.addReputation("allure", 10);
            addExpPct(protag, 0.16);
            var stList = Engine.getStarredPersons ? Engine.getStarredPersons() : [];
            for (var si = 0; si < stList.length; si++) {
              var stP = stList[si];
              var isFoeSt = !!(stP && ((stP.enemyIds && stP.enemyIds.indexOf(0) !== -1) || (protag.enemyIds && protag.enemyIds.indexOf(stP.id) !== -1)));
              if (stP && stP.live && Boolean(stP.fly) === Boolean(w.inImmortalRealm) && !stP.isCauldron &&
                  !(Engine.isNpcAbducted && Engine.isNpcAbducted(stP)) && !isFoeSt) {
                stP.love = clampN(stP.love + 6, 0, 100);
              }
            }
            Engine.addLog("【紅塵證道】" + pn + "不棄凡心、不畏天威，於問心石階凝出情道共鳴（道心 +12、心魔 -14、修為 +16%、摯愛好感 +6）！", {
              aboutProtag: true, highlight: "pink", personIds: [0]
            });
            Engine.checkAchievements();
          }
        },
        {
          label: "務實煉化石階湧出的太古本源靈氣，先將眼前實力推上巔峰！",
          desc: "務實進階：修為 +24% · 器魂石 +5 · 道心 +8",
          onPick: function () {
            addExpPct(protag, 0.24);
            w.spiritDust = (w.spiritDust || 0) + 5;
            Engine.adjustDaoWill(8);
            Engine.addLog("【石階採氣】" + pn + "趁太古問心道尚未消散全力吐納本源靈氣，實力暴進（修為 +24%、器魂石 +5、道心 +8）！", {
              aboutProtag: true, highlight: "gold", personIds: [0]
            });
            Engine.checkAchievements();
          }
        }
      ],
      onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
    });
    return 64;
  };
})(window.XianApp);
