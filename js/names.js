/* Approved character name pool strictly adhering to user rules. */
window.XianApp = window.XianApp || {};

(function (app) {
  "use strict";

  // Default protagonist name
  app.PROTAGONIST_DEFAULT_NAME = "徐寶寶";

  // Exhaustive approved NPC name pool (deduplicated)
  var RAW_NAMES = [
    "星期日", "貊澤", "桑博", "彥卿", "傑帕德", "瓦爾特", "文思晏", "陌雲", "梵", "阿古達木",
    "封子羽", "宣連隱", "驚墨", "陵", "安如是", "雲無羈", "星河", "了了", "景元", "羅剎",
    "刃", "丹恆", "飲月", "銀枝", "拉帝奧", "加拉赫", "砂金", "波提歐", "椒丘", "重雲",
    "凱亞", "行秋", "班尼特", "雷澤", "托馬", "五郎", "鹿野院平藏", "卡維", "菲米尼", "嘉明",
    "賽索斯", "歐洛倫", "溫迪", "達達利亞", "鍾離", "阿貝多", "魈", "楓原萬葉", "荒瀧一鬥", "提納裡",
    "流浪者", "艾爾海森", "林尼", "萊歐斯利", "基尼奇", "白術", "那刻夏", "白厄", "萬敵", "伊法",
    "塔利雅", "白藏主", "不見岳", "弈", "青坊主", "封陽君", "申屠子夜", "瀧", "銀時", "月讀",
    "尋香行", "須佐", "阿修羅", "帝釋天", "鬼童丸", "大岳丸", "八岐", "鬼切", "山風", "玉藻前",
    "神啟荒", "茨木童", "酒吞", "一目連", "萊卡恩", "淺羽悠真", "雨果", "比利", "安東", "萊特",
    "本", "賽斯", "潘引壺", "沈星回", "黎深", "祁煜", "秦徹", "夏以晝", "那維萊特", "神裡綾人",
    "迪盧克", "菲林斯", "杜林", "柏木真斗", "法爾伽", "般若", "葉洛亞", "洛恩", "仇遠", "忌炎",
    "相里要", "布蘭特", "陸赫斯", "莫特斐", "凌陽", "淵武", "秋水", "卡卡羅", "李澤言", "許墨",
    "約書亞", "卡西烏斯", "阿加特", "亞蘭", "萊恩哈特", "基爾巴特", "雷克多", "羅伊德", "蘭迪", "亞雷克斯",
    "蓋伊", "亞里歐斯", "迪塔", "瓦魯多", "瓦奇", "黎恩", "馬奇亞斯", "尤西斯", "蓋烏斯", "克洛",
    "奈特哈爾", "亞修", "庫爾特", "奧利維爾", "賽德利克", "盧法斯", "穆拉", "范恩", "凱文", "曹李",
    "蓋魯格", "馬克邦", "布盧布蘭", "克勞德", "巴雷特", "凱特", "文森特", "希德", "札克斯", "賽菲羅斯",
    "路法斯", "雷諾", "巴夫雷亞", "巴修", "拉薩", "霍普", "諾艾爾", "周棋洛", "白起", "凌肖",
    "艾因", "路辰", "羅夏", "司嵐", "葉瑄", "夏彥", "左然", "莫弈", "陸景和", "不死途",
    "季元啟", "花忱", "玉澤", "宣望鈞", "文司宥", "淩晏如", "宣望舒", "步夜", "傅融", "劉辯",
    "袁基", "左慈", "季元鴻", "洛昂", "肖揚", "李爾里德", "宙", "羅德爾", "黑鷲", "秦衣",
    "魔羊", "墨丘利", "莫笛", "夜駭", "安格芒特", "喬萬尼", "馬爾克斯", "談幽幽", "梅戈希爾", "亞利歐斯",
    "提姆卡", "月森蓮", "土浦梁太郎", "志水桂一", "火原和樹", "柚木梓馬", "金澤紘人", "王崎信武", "加地葵", "吉羅曉彥",
    "衛藤桐也", "源賴久", "森村天真", "伊乃里", "流山詩紋", "藤原鷹通", "橘友雅", "永泉", "安倍泰明", "亞克拉姆",
    "塞弗爾", "多季史", "源賴忠", "伊里", "藤原幸鷹", "源泉水", "平勝真", "彰紋", "安倍泰繼", "和仁",
    "有川將臣", "源九郎義經", "希諾耶", "武藏坊辨慶", "有川讓", "梶原景時", "平敦盛", "利茲凡", "銀", "藤原泰衡",
    "風早", "阿修溫", "薩薩齊", "那岐", "布都彥", "柊", "遠夜", "葛城忍人", "桐生舜", "宇田聰",
    "小松劍", "歐內斯特", "奄美", "有馬一", "達利烏斯", "片霧秋兵", "魯鐸哈涅", "本條政虎", "萩尾九段", "裡谷村雨",
    "佐佐木大和", "阿國", "天野五月", "鬼崎拓磨", "狐邑祐一", "鴉取真弘", "大蛇卓", "犬戒慎司", "狗谷遼", "茲拜",
    "重森晶", "壬生克彥", "壬生小太郎", "天野亮司", "高千穗陸", "賀茂保典", "御子柴圭", "凱特爾", "凜", "紫劉輝",
    "茈靜蘭", "李絳攸", "藍楸瑛", "紅邵可", "鄭悠舜", "碧珀明", "黃奇人", "景柚梨", "茶朔洵", "茶克洵",
    "杜影月", "浪燕青", "藍龍蓮", "伊佐那社", "夜刀神狗朗", "周防尊", "草薙出雲", "十束多多良", "伏見猿比古", "宗像禮司",
    "犬塚信乃", "犬川莊介", "犬飼現八", "犬田小文吾", "犬阪毛野", "犬山道節", "犬村大角", "犬江仁", "里見莉芳", "尾崎要",
    "洛克昂", "阿雷路亞", "剎那", "提耶利亞", "雷瑟", "里西典達爾", "葛拉漢", "黑子哲也", "火神大我", "黃瀨涼太",
    "綠間真太郎", "青峰大輝", "紫原敦", "冰室辰也", "赤司征十郎", "方立人", "寅之助", "路瑪帝", "尤金", "卡爾",
    "澤田綱吉", "獄寺隼人", "山本武", "藍波", "笹川了平", "雲雀恭彌", "六道骸", "哈克奧羅", "貝納威", "亞羅溫",
    "亞薩爾", "塔利艾辛", "伊藤啓太", "遠藤和希", "丹羽哲也", "西園寺郁", "中島英明", "七條臣", "黑鋼", "法伊",
    "蘇芳", "孫白", "悠", "季夏", "弦亞", "翟鶴", "葛城拓人", "笹森遼太", "煌", "希洛",
    "迪歐", "特洛瓦", "卡特爾", "張五飛", "米利亞爾特", "傑克斯", "特列斯", "佐伯克哉", "御堂孝典", "本多憲二",
    "片桐稔", "五十嵐太一", "須原秋紀", "麥可", "加百列", "塞西爾", "尼爾", "萊奧尼德", "奧古斯特", "天現寺橋憐",
    "四谷", "上大崎優", "目黒將人", "遠野梓", "橘陽司", "藤堂莊一郎", "霧生禮司", "瑠夏", "宇賀神劍", "劉漸",
    "成步堂龍一", "御劍怜侍", "矢張政志", "王泥喜法介", "牙琉霧人", "牙琉響也", "成步堂龍之介", "亞雙義一真", "夏洛克", "巴洛克"
  ];

  // Deduplicate while preserving order
  var seen = {};
  app.NAME_POOL = [];
  for (var i = 0; i < RAW_NAMES.length; i++) {
    var n = RAW_NAMES[i];
    if (!seen[n]) {
      seen[n] = true;
      app.NAME_POOL.push(n);
    }
  }

  // Allocate an unused name from NAME_POOL given current world state
  app.allocateName = function (world, preferredList) {
    var used = {};
    var usedAlive = {};
    if (world && world.persons) {
      for (var id in world.persons) {
        if (!Object.prototype.hasOwnProperty.call(world.persons, id)) continue;
        var p = world.persons[id];
        used[p.name] = true;
        if (p.live && !p.fly) {
          usedAlive[p.name] = true;
        }
      }
    }
    if (world && world.protagonist) {
      used[world.protagonist.name] = true;
      usedAlive[world.protagonist.name] = true;
    }

    // Try preferred names first if provided
    if (preferredList && preferredList.length) {
      var prefAvail = [];
      for (var k = 0; k < preferredList.length; k++) {
        if (seen[preferredList[k]] && !used[preferredList[k]]) {
          prefAvail.push(preferredList[k]);
        }
      }
      if (prefAvail.length > 0) {
        return prefAvail[Math.floor(Math.random() * prefAvail.length)];
      }
    }

    // Pick completely unused name
    var unused = [];
    for (var j = 0; j < app.NAME_POOL.length; j++) {
      if (!used[app.NAME_POOL[j]]) {
        unused.push(app.NAME_POOL[j]);
      }
    }
    if (unused.length > 0) {
      return unused[Math.floor(Math.random() * unused.length)];
    }

    // Fallback: recycle names of deceased/ascended characters so no living duplicates exist
    var deadPool = [];
    for (var m = 0; m < app.NAME_POOL.length; m++) {
      if (!usedAlive[app.NAME_POOL[m]]) {
        deadPool.push(app.NAME_POOL[m]);
      }
    }
    if (deadPool.length > 0) {
      return deadPool[Math.floor(Math.random() * deadPool.length)];
    }

    // Ultimate fallback still strictly from NAME_POOL
    return app.NAME_POOL[Math.floor(Math.random() * app.NAME_POOL.length)];
  };

  // Get candidate unused names for player naming choices (e.g. newborn child, sword spirit, spirit pet)
  app.getAvailableNames = function (world, count) {
    var used = {};
    if (world && world.persons) {
      for (var id in world.persons) {
        if (Object.prototype.hasOwnProperty.call(world.persons, id)) {
          used[world.persons[id].name] = true;
        }
      }
    }
    var pool = [];
    for (var i = 0; i < app.NAME_POOL.length; i++) {
      if (!used[app.NAME_POOL[i]]) {
        pool.push(app.NAME_POOL[i]);
      }
    }
    if (pool.length === 0) {
      pool = app.NAME_POOL.slice();
    }
    // Shuffle copy
    for (var j = pool.length - 1; j > 0; j--) {
      var r = Math.floor(Math.random() * (j + 1));
      var tmp = pool[j];
      pool[j] = pool[r];
      pool[r] = tmp;
    }
    return count ? pool.slice(0, count) : pool;
  };
})(window.XianApp);
