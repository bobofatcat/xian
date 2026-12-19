/* Portrait registry for 256 original 2D Chinese Danmei ink-watercolor manhua portraits:
 * 8 breathtaking peerless bishounen protagonist portraits + 17 rogue cultivator portraits (incl. 5 repurposed former protag faces) +
 * 10 exclusive protagonist-child portraits + 8 toddler + 8 young kid + 12 teen youth +
 * 170 sect faces (10x17) + 3 special spirits + 8 Immortal Sovereign portraits +
 * 6 Secluded Sect Grand Ancestor portraits + 6 Fated Prodigy & Sect Saint portraits. */
window.XianApp = window.XianApp || {};

(function (app) {
  "use strict";

  app.SECT_PORTRAIT_COUNT = 17;
  app.ROGUE_PORTRAIT_COUNT = 17;
  app.PROTAG_EXCLUSIVE_COUNT = 8;
  app.PROTAG_CHILD_COUNT = 10;
  app.TODDLER_COUNT = 8;
  app.KID_COUNT = 8;
  app.YOUTH_PORTRAIT_COUNT = 12; // youth_1..11 + youth_disciple
  app.IMMORTAL_PORTRAIT_COUNT = 8;
  app.ANCESTOR_PORTRAIT_COUNT = 6;
  app.PRODIGY_PORTRAIT_COUNT = 6;

  app.IMMORTAL_PORTRAITS = [
    { id: "immortal_1", name: "玉霄仙君",   src: "assets/portraits/immortal_1.jpg" },
    { id: "immortal_2", name: "紫微星君",   src: "assets/portraits/immortal_2.jpg" },
    { id: "immortal_3", name: "赤霄劍仙",   src: "assets/portraits/immortal_3.jpg" },
    { id: "immortal_4", name: "青蓮帝君",   src: "assets/portraits/immortal_4.jpg" },
    { id: "immortal_5", name: "瑤華水仙君", src: "assets/portraits/immortal_5.jpg" },
    { id: "immortal_6", name: "曜陽金烏君", src: "assets/portraits/immortal_6.jpg" },
    { id: "immortal_7", name: "玄冥月影君", src: "assets/portraits/immortal_7.jpg" },
    { id: "immortal_8", name: "太初混元帝君", src: "assets/portraits/immortal_8.jpg" }
  ];

  app.ANCESTOR_PORTRAITS = [
    { id: "ancestor_1", name: "鎮山劍尊老祖", src: "assets/portraits/ancestor_1.jpg" },
    { id: "ancestor_2", name: "鎮寺太上高僧", src: "assets/portraits/ancestor_2.jpg" },
    { id: "ancestor_3", name: "花月太上老祖", src: "assets/portraits/ancestor_3.jpg" },
    { id: "ancestor_4", name: "幽冥太上魔祖", src: "assets/portraits/ancestor_4.jpg" },
    { id: "ancestor_5", name: "百草天樞丹祖", src: "assets/portraits/ancestor_5.jpg" },
    { id: "ancestor_6", name: "太古白狐妖祖", src: "assets/portraits/ancestor_6.jpg" }
  ];

  app.PRODIGY_PORTRAITS = [
    { id: "prodigy_1", name: "傲世劍子", src: "assets/portraits/prodigy_1.jpg" },
    { id: "prodigy_2", name: "桃花聖子", src: "assets/portraits/prodigy_2.jpg" },
    { id: "prodigy_3", name: "聖蓮佛子", src: "assets/portraits/prodigy_3.jpg" },
    { id: "prodigy_4", name: "天樞道子", src: "assets/portraits/prodigy_4.jpg" },
    { id: "prodigy_5", name: "緋楓少主", src: "assets/portraits/prodigy_5.jpg" },
    { id: "prodigy_6", name: "彼岸魔子", src: "assets/portraits/prodigy_6.jpg" }
  ];

  var PROTAG_EX_LABELS = [
    "絕世·竹月清君", "傾城·桃華仙姿", "謫仙·銀霜月華", "緋玉·紅梅公子",
    "幽蘭·紫煙美郎", "清荷·碧水仙郎", "墨金·星河公子", "雪櫻·傾世玉君"
  ];
  var PROTAG_SECT_LABELS = [
    "清眸", "溫潤", "狐韻", "朗眉",
    "慵懶", "俊逸", "柔雅", "冷艷",
    "瀟灑", "端方", "魅影", "疏朗",
    "雲韻", "霜華", "清絕", "緋墨", "玉朗"
  ];
  var PCHILD_LABELS = [
    "桃韻公子", "霜劍少君", "竹雅公子", "赤焰驕子", "銀月仙裔",
    "藥香溫君", "玄鳳貴裔", "翠笛風流", "星紋少君", "青龍玉裔"
  ];

  // Start-screen protagonist portraits: ONLY the 5 exclusive peerless male beauty portraits (no sect NPC faces)
  app.PROTAG_PORTRAITS = [];
  for (var pe = 1; pe <= app.PROTAG_EXCLUSIVE_COUNT; pe++) {
    app.PROTAG_PORTRAITS.push({
      id: "protag_" + pe,
      name: PROTAG_EX_LABELS[pe - 1] || ("專屬容貌" + pe),
      src: "assets/portraits/protag_" + pe + ".jpg",
      exclusive: true
    });
  }

  // 16 Atmospheric Scene Banners + 12 Original Xianxia Story CGs (28 total)
  app.SCENE_BANNERS = {
    boudoir:            { id: "boudoir",            name: "紅紗洞房", src: "assets/scenes/scene_boudoir.jpg" },
    hotspring:          { id: "hotspring",          name: "半山靈泉", src: "assets/scenes/scene_hotspring.jpg" },
    bamboo:             { id: "bamboo",             name: "雪夜竹林", src: "assets/scenes/scene_bamboo.jpg" },
    boat:               { id: "boat",               name: "雲江畫舫", src: "assets/scenes/scene_boat.jpg" },
    demon:              { id: "demon",              name: "魔域血殿", src: "assets/scenes/scene_demon.jpg" },
    immortal:           { id: "immortal",           name: "九霄仙宮", src: "assets/scenes/scene_immortal.jpg" },
    frost_realm:        { id: "frost_realm",        name: "玄冰瑤池", src: "assets/scenes/scene_frost_realm.jpg" },
    dragon_ruin:        { id: "dragon_ruin",        name: "龍鳳古墟", src: "assets/scenes/scene_dragon_ruin.jpg" },
    abode_array:        { id: "abode_array",        name: "五行仙陣", src: "assets/scenes/scene_abode_array.jpg" },
    spirit_market:      { id: "spirit_market",      name: "九州仙市", src: "assets/scenes/scene_spirit_market.jpg" },
    herb_valley:        { id: "herb_valley",        name: "萬藥靈谷", src: "assets/scenes/scene_herb_valley.jpg" },
    sword_ruins:        { id: "sword_ruins",        name: "古劍鑄墟", src: "assets/scenes/scene_sword_ruins.jpg" },
    astral_sea:         { id: "astral_sea",         name: "太虛星海", src: "assets/scenes/scene_astral_sea.jpg" },
    chaos_void:         { id: "chaos_void",         name: "太初鴻蒙", src: "assets/scenes/scene_chaos_void.jpg" },
    gazette_pavilion:   { id: "gazette_pavilion",   name: "百曉生天機報閣", src: "assets/scenes/scene_gazette_pavilion.jpg" },
    spirit_bank:        { id: "spirit_bank",        name: "天寶靈莊金闕",   src: "assets/scenes/scene_spirit_bank.jpg" },
    cg_tribulation:        { id: "cg_tribulation",        name: "劇情CG · 九霄雷劫逆天",     src: "assets/scenes/cg_tribulation.jpg",        isStoryCg: true, caption: "凡軀有限，大道無情；舉劍指天斬斷宿命枷鎖，以一己孤勇硬扛九霄紫雷。" },
    cg_lifespan_candle:    { id: "cg_lifespan_candle",    name: "劇情CG · 大限孤燈問壽",     src: "assets/scenes/cg_lifespan_candle.jpg",    isStoryCg: true, caption: "長生燭火漸殘、青絲悄染霜雪；在壽元將盡的靜室裡，每一滴延壽靈露皆是用命搏來的生機。" },
    cg_ambush_scheme:      { id: "cg_ambush_scheme",      name: "劇情CG · 暗林佈陣算計",     src: "assets/scenes/cg_ambush_scheme.jpg",      isStoryCg: true, caption: "資源稀缺的修真暗林，弱肉強食；藏於月下古松暗佈殺陣，坐看強敵火併而漁翁得利。" },
    cg_dao_heart_stairs:   { id: "cg_dao_heart_stairs",   name: "劇情CG · 問心古階求自由",   src: "assets/scenes/cg_dao_heart_stairs.jpg",   isStoryCg: true, caption: "千重石階直指九霄仙門，步步震碎天道與紅塵鎖鏈，只為換取真正的永生與絕對自由。" },
    cg_ancient_skeleton:   { id: "cg_ancient_skeleton",   name: "劇情CG · 坐化古修遺窟",     src: "assets/scenes/cg_ancient_skeleton.jpg",   isStoryCg: true, caption: "千年枯骨猶握半瓶長生靈露，萬千求道者中能登仙門者寥寥無幾，前人遺澤正是後人登天之梯。" },
    cg_blood_contract:     { id: "cg_blood_contract",     name: "劇情CG · 黑市天道血契",     src: "assets/scenes/cg_blood_contract.jpg",     isStoryCg: true, caption: "囊中羞澀而大限逼近，唯有於幽暗黑市按血立誓，以未來因果作抵換取當下破境一線生機。" },
    cg_sect_law_hall:      { id: "cg_sect_law_hall",      name: "劇情CG · 執法堂問審雪冤",   src: "assets/scenes/cg_sect_law_hall.jpg",      isStoryCg: true, caption: "朱柱玄殿高懸戒律金碑，手持留影玉簡當堂揭破栽贓，於宗門刑律交鋒中立威掌權。" },
    cg_scripture_sweeper:  { id: "cg_scripture_sweeper",  name: "劇情CG · 藏經閣掃地老祖",   src: "assets/scenes/cg_scripture_sweeper.jpg",  isStoryCg: true, caption: "萬卷玉簡浮光掠影間，灰袍持帚老者隨口一言竟道破大道玄機，乃深藏不露的鎮宗底蘊。" },
    cg_craft_alchemy_hall: { id: "cg_craft_alchemy_hall", name: "劇情CG · 地火開爐煉丹鑄器", src: "assets/scenes/cg_craft_alchemy_hall.jpg", isStoryCg: true, caption: "引山腹赤金地火入龍紋青銅古鼎，靈草符篆與靈禽虛影交融翻騰，乃一宗後勤命脈所繫。" },
    cg_grand_ancestor_peak:{ id: "cg_grand_ancestor_peak",name: "劇情CG · 鎮宗太上老祖破關", src: "assets/scenes/cg_grand_ancestor_peak.jpg",isStoryCg: true, caption: "萬載封石炸裂、紫金雷霆貫穿雲海，退居幕後閉死關的鎮宗太上老祖現身震懾八荒宵小。" },
    cg_demonic_array:      { id: "cg_demonic_array",      name: "劇情CG · 萬魂陰兵魔道禁陣", src: "assets/scenes/cg_demonic_array.jpg",      isStoryCg: true, caption: "血月當空、黑袍獵獵，高舉九幽萬魂幡催動血紋煞陣，召萬千陰兵鬼影橫掃圍山聯軍。" },
    cg_alliance_realm:     { id: "cg_alliance_realm",     name: "劇情CG · 十宗仙盟聯探太古", src: "assets/scenes/cg_alliance_realm.jpg",     isStoryCg: true, caption: "雲舟列陣、萬道劍虹衝破雲海，十宗仙盟精銳齊赴九天之上的太古星裂爭奪上古傳承。" }
  };

  app.STORY_CG_CATALOG = [
    app.SCENE_BANNERS.cg_tribulation,
    app.SCENE_BANNERS.cg_lifespan_candle,
    app.SCENE_BANNERS.cg_ambush_scheme,
    app.SCENE_BANNERS.cg_dao_heart_stairs,
    app.SCENE_BANNERS.cg_ancient_skeleton,
    app.SCENE_BANNERS.cg_blood_contract,
    app.SCENE_BANNERS.cg_sect_law_hall,
    app.SCENE_BANNERS.cg_scripture_sweeper,
    app.SCENE_BANNERS.cg_craft_alchemy_hall,
    app.SCENE_BANNERS.cg_grand_ancestor_peak,
    app.SCENE_BANNERS.cg_demonic_array,
    app.SCENE_BANNERS.cg_alliance_realm
  ];

  // v64: Full-screen painted Xianxia ambient wallpapers (auto-follows realm/sect or manually selectable in Config)
  app.AMBIENT_BACKGROUNDS = [
    { id: "auto",    name: "隨境化景（自動依勢力／飛升切換）", src: "" },
    { id: "clouds",  name: "雲海仙山 · 水墨青金",             src: "assets/bg/bg_xianxia_clouds.jpg" },
    { id: "hehuan",  name: "合歡月夜 · 緋紅花宮",             src: "assets/bg/bg_hehuan_blossom.jpg" },
    { id: "taixu",   name: "太虛星海 · 九霄紫闕",             src: "assets/bg/bg_taixu_starfield.jpg" },
    { id: "demon",   name: "血淵魔殿 · 緋月煞氣",             src: "assets/scenes/scene_demon.jpg" },
    { id: "minimal", name: "素墨極簡（純暗漸層）",             src: "" }
  ];

  app.resolveAmbientBg = function (world, overrideId) {
    var mode = overrideId || (world && world.config && world.config.bgTheme) || "auto";
    if (mode === "minimal") return { id: "minimal", src: "" };
    var byId = function (k) {
      return app.AMBIENT_BACKGROUNDS.find(function (b) { return b.id === k; }) || app.AMBIENT_BACKGROUNDS[1];
    };
    if (mode !== "auto") return byId(mode);
    if (!world || !world.protagonist) return byId("clouds");
    if (world.inImmortalRealm || world.protagonist.fly) return byId("taixu");
    if (world.protagonist.fami === 20) return byId("demon");
    if (world.protagonist.fami === 0 || world.protagonist.fami === 3) return byId("hehuan");
    return byId("clouds");
  };

  app.getSecretRealmBannerKey = function (realmId) {
    var map = {
      herb_valley: "herb_valley",
      sword_ruins: "sword_ruins",
      flower_market: "boat",
      demon_abyss: "demon",
      astral_sea: "astral_sea",
      frost_lotus_tomb: "frost_realm",
      dragon_phoenix_ruin: "dragon_ruin",
      chaos_void_rift: "chaos_void"
    };
    return map[realmId] || "bamboo";
  };

  app.BEAST_PORTRAITS = {
    beast_fox:    "assets/beasts/beast_fox.jpg",
    beast_turtle: "assets/beasts/beast_turtle.jpg",
    beast_crow:   "assets/beasts/beast_crow.jpg",
    beast_marten: "assets/beasts/beast_marten.jpg",
    beast_crane:  "assets/beasts/beast_crane.jpg",
    beast_qilin:  "assets/beasts/beast_qilin.jpg"
  };

  app.pickSceneBanner = function (venue, opts) {
    opts = opts || {};
    var v = venue || "auto";
    var ctx = opts.contextTag || "";
    if (opts.inImmortalRealm || v === "immortal" || v === "star_tower" || v === "celestial") return app.SCENE_BANNERS.immortal;
    if (v === "star_room" || v === "jade_star_sea") return app.SCENE_BANNERS.astral_sea || app.SCENE_BANNERS.immortal;
    if (v === "frost_realm" || v === "ice_lotus") return app.SCENE_BANNERS.frost_realm;
    if (v === "dragon_ruin") return app.SCENE_BANNERS.dragon_ruin;
    if (v === "abode_array") return app.SCENE_BANNERS.abode_array;
    if (v === "spirit_market") return app.SCENE_BANNERS.spirit_market;
    if (ctx === "cauldron_extract" || ctx === "cauldron_captive" || ctx === "cauldron_np_captive" || ctx === "cauldron_np_extract" || ctx === "forced_sacrifice" || opts.isImprisoned || v === "dungeon" || v === "demon_palace" || v === "demon") return app.SCENE_BANNERS.demon;
    if (v === "spring" || v === "hot_spring" || v === "hotspring" || ctx === "spring_temptation") return app.SCENE_BANNERS.hotspring;
    if (v === "sword_hall") return app.SCENE_BANNERS.sword_ruins || app.SCENE_BANNERS.bamboo;
    if (v === "bamboo_snow" || v === "bamboo" || v === "bamboo_sword" || v === "temple") return app.SCENE_BANNERS.bamboo;
    if (v === "river_boat" || v === "boat" || v === "flower_boat") return app.SCENE_BANNERS.boat;
    if (ctx === "aphrodisiac_mist" || ctx === "aphrodisiac_valley") return app.SCENE_BANNERS.herb_valley || app.SCENE_BANNERS.hotspring;
    if (v === "wedding_bed" || v === "boudoir") return app.SCENE_BANNERS.boudoir;
    if (opts.fami === 20) return app.SCENE_BANNERS.demon;
    if (opts.fami === 3 || opts.fami === 8) return app.SCENE_BANNERS.boat;
    if (opts.fami === 4 || opts.fami === 6 || opts.fami === 1) return app.SCENE_BANNERS.bamboo;
    if (opts.fami === 2 || opts.fami === 7) return app.SCENE_BANNERS.hotspring;
    return app.SCENE_BANNERS.boudoir;
  };

  // 10 Exclusive Protagonist's Grown Child Portraits (Age 15+)
  app.PROTAG_CHILD_PORTRAITS = [];
  for (var pc = 1; pc <= app.PROTAG_CHILD_COUNT; pc++) {
    app.PROTAG_CHILD_PORTRAITS.push({
      id: "pchild_" + pc,
      name: PCHILD_LABELS[pc - 1] || ("愛子容貌" + pc),
      src: "assets/portraits/pchild_" + pc + ".jpg"
    });
  }

  // Complete portrait map (256 JPGs total)
  app.PORTRAIT_MAP = {
    spirit_sword:   "assets/portraits/spirit_sword.jpg",
    spirit_dragon:  "assets/portraits/spirit_dragon.jpg",
    spirit_phoenix: "assets/portraits/spirit_phoenix.jpg",
    youth_disciple: "assets/portraits/youth_disciple.jpg"
  };

  for (var yt = 1; yt <= app.YOUTH_PORTRAIT_COUNT - 1; yt++) {
    app.PORTRAIT_MAP["youth_" + yt] = "assets/portraits/youth_" + yt + ".jpg";
  }
  for (var pe2 = 1; pe2 <= app.PROTAG_EXCLUSIVE_COUNT; pe2++) {
    app.PORTRAIT_MAP["protag_" + pe2] = "assets/portraits/protag_" + pe2 + ".jpg";
  }
  for (var td = 1; td <= app.TODDLER_COUNT; td++) {
    app.PORTRAIT_MAP["toddler_" + td] = "assets/portraits/toddler_" + td + ".jpg";
  }
  for (var kd = 1; kd <= app.KID_COUNT; kd++) {
    app.PORTRAIT_MAP["kid_" + kd] = "assets/portraits/kid_" + kd + ".jpg";
  }
  for (var pc2 = 1; pc2 <= app.PROTAG_CHILD_COUNT; pc2++) {
    app.PORTRAIT_MAP["pchild_" + pc2] = "assets/portraits/pchild_" + pc2 + ".jpg";
  }
  for (var rg = 1; rg <= app.ROGUE_PORTRAIT_COUNT; rg++) {
    app.PORTRAIT_MAP["rogue_" + rg] = "assets/portraits/rogue_" + rg + ".jpg";
  }
  for (var im = 1; im <= app.IMMORTAL_PORTRAIT_COUNT; im++) {
    app.PORTRAIT_MAP["immortal_" + im] = "assets/portraits/immortal_" + im + ".jpg";
  }
  for (var an = 1; an <= app.ANCESTOR_PORTRAIT_COUNT; an++) {
    app.PORTRAIT_MAP["ancestor_" + an] = "assets/portraits/ancestor_" + an + ".jpg";
  }
  for (var pr = 1; pr <= app.PRODIGY_PORTRAIT_COUNT; pr++) {
    app.PORTRAIT_MAP["prodigy_" + pr] = "assets/portraits/prodigy_" + pr + ".jpg";
  }

  var SECT_IDS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 20];
  for (var s = 0; s < SECT_IDS.length; s++) {
    var fid = SECT_IDS[s];
    for (var n = 1; n <= app.SECT_PORTRAIT_COUNT; n++) {
      var key = "sect_" + fid + "_" + n;
      app.PORTRAIT_MAP[key] = "assets/portraits/" + key + ".jpg";
    }
  }

  // Helper returning all portrait keys for a given faction (17 rogue faces for fami=9; pools major sect faces for custom sect fami=100)
  app.getSectPortraitKeys = function (fami) {
    var keys = [];
    if (fami === 9) {
      for (var r = 1; r <= app.ROGUE_PORTRAIT_COUNT; r++) keys.push("rogue_" + r);
      return keys;
    }
    var validSects = [0, 1, 2, 3, 4, 5, 6, 7, 8, 20];
    if (validSects.indexOf(fami) === -1) {
      // v38 fix: custom sect (fami=100) pools existing major-sect faces instead of invalid sect_100_X keys
      var poolSects = [0, 1, 4, 8];
      for (var ps = 0; ps < poolSects.length; ps++) {
        for (var pi = 1; pi <= app.SECT_PORTRAIT_COUNT; pi++) {
          keys.push("sect_" + poolSects[ps] + "_" + pi);
        }
      }
      return keys;
    }
    for (var idx = 1; idx <= app.SECT_PORTRAIT_COUNT; idx++) {
      keys.push("sect_" + fami + "_" + idx);
    }
    return keys;
  };

  // Backward-compatibility mapping for legacy saves
  app.LEGACY_PORTRAIT_FALLBACK = {
    sect_hehuan: "sect_0_1",
    sect_lingxiao: "sect_1_1",
    sect_yaowang: "sect_2_1",
    sect_miaoyin: "sect_3_1",
    sect_wanjian: "sect_4_1",
    sect_xingji: "sect_5_1",
    sect_fozi: "sect_6_1",
    sect_yaoxiu: "sect_7_1",
    sect_shijia: "sect_8_1",
    sect_sanxiu: "rogue_1",
    sect_moyu: "sect_20_1"
  };

  // Subtle ink-paper ambiance variants (default 0 preserves pure watercolor look)
  app.PORTRAIT_VARIANTS = [
    { id: 0, name: "水墨本色", filter: "none" },
    { id: 1, name: "清霜淡彩", filter: "saturate(0.92) brightness(1.03)" },
    { id: 2, name: "暖紙微醺", filter: "sepia(0.08) saturate(1.06)" },
    { id: 3, name: "濃墨映雪", filter: "contrast(1.06) saturate(0.95)" }
  ];

  function pickLeastUsedKey(keys, world, fieldName) {
    var counts = {};
    for (var i = 0; i < keys.length; i++) counts[keys[i]] = 0;
    if (world && world.persons) {
      for (var pid in world.persons) {
        if (!Object.prototype.hasOwnProperty.call(world.persons, pid)) continue;
        var p = world.persons[pid];
        if (p[fieldName] && counts[p[fieldName]] !== undefined) {
          counts[p[fieldName]]++;
        }
      }
    }
    var minC = Infinity;
    for (var k in counts) { if (counts[k] < minC) minC = counts[k]; }
    var cands = [];
    for (var k2 in counts) { if (counts[k2] === minC) cands.push(k2); }
    return cands[Math.floor(Math.random() * cands.length)] || keys[0];
  }

  // Assign a unique least-used face from the matching sect (including 5 rogue faces for fami=9)
  app.pickNpcPortrait = function (fami, specialType, age, world) {
    if (specialType === "sword") return { key: "spirit_sword", variant: 0 };
    if (specialType === "dragon") return { key: "spirit_dragon", variant: 0 };
    if (specialType === "phoenix") return { key: "spirit_phoenix", variant: 0 };

    var targetFami = app.SECTS && app.SECTS[fami] ? fami : 0;
    var keys = app.getSectPortraitKeys(targetFami);
    return { key: pickLeastUsedKey(keys, world, "portraitKey"), variant: 0 };
  };

  // Multi-stage child portraits: Toddler (0-4), Young Kid (5-9), Teen Youth (10-14), and Protagonist's Grown Child (15+)
  app.pickToddlerPortrait = function (world) {
    var keys = [];
    for (var i = 1; i <= app.TODDLER_COUNT; i++) keys.push("toddler_" + i);
    return pickLeastUsedKey(keys, world, "toddlerPortraitKey");
  };

  app.pickKidPortrait = function (world) {
    var keys = [];
    for (var i = 1; i <= app.KID_COUNT; i++) keys.push("kid_" + i);
    return pickLeastUsedKey(keys, world, "kidPortraitKey");
  };

  app.pickYouthPortrait = function (world) {
    var keys = ["youth_disciple"];
    for (var i = 1; i <= app.YOUTH_PORTRAIT_COUNT - 1; i++) keys.push("youth_" + i);
    return pickLeastUsedKey(keys, world, "youthPortraitKey");
  };

  app.pickImmortalPortrait = function (world) {
    var keys = [];
    for (var i = 1; i <= app.IMMORTAL_PORTRAIT_COUNT; i++) keys.push("immortal_" + i);
    return pickLeastUsedKey(keys, world, "immortalPortraitKey");
  };

  // v65: Dedicated Sect Grand Ancestor portrait picker (matched by sect aesthetic, falls back to least-used)
  app.pickAncestorPortrait = function (fami, world) {
    var map = {
      4: "ancestor_1", 1: "ancestor_1",
      6: "ancestor_2",
      0: "ancestor_3", 3: "ancestor_3",
      20: "ancestor_4",
      2: "ancestor_5", 5: "ancestor_5",
      7: "ancestor_6", 8: "ancestor_6"
    };
    if (map[fami] && app.PORTRAIT_MAP[map[fami]]) return map[fami];
    var keys = [];
    for (var i = 1; i <= app.ANCESTOR_PORTRAIT_COUNT; i++) keys.push("ancestor_" + i);
    return pickLeastUsedKey(keys, world, "portraitKey");
  };

  // v65: Dedicated Fated Prodigy & Sect Saint/Daozi portrait picker (matched by sect aesthetic)
  app.pickProdigyPortrait = function (fami, world) {
    var map = {
      4: "prodigy_1", 1: "prodigy_1",
      0: "prodigy_2", 3: "prodigy_2",
      6: "prodigy_3",
      5: "prodigy_4", 2: "prodigy_4",
      7: "prodigy_5", 8: "prodigy_5",
      20: "prodigy_6"
    };
    if (map[fami] && app.PORTRAIT_MAP[map[fami]]) return map[fami];
    var keys = [];
    for (var i = 1; i <= app.PRODIGY_PORTRAIT_COUNT; i++) keys.push("prodigy_" + i);
    return pickLeastUsedKey(keys, world, "portraitKey");
  };

  app.pickProtagChildPortrait = function (world) {
    var keys = [];
    for (var i = 1; i <= app.PROTAG_CHILD_COUNT; i++) keys.push("pchild_" + i);
    return pickLeastUsedKey(keys, world, "protagChildPortraitKey");
  };

  app.getAgeStageLabel = function (age) {
    if (age <= 4) return "幼兒";
    if (age <= 9) return "小童";
    if (age <= 14) return "少年";
    return "成年";
  };

  app.getPortraitSrc = function (person) {
    if (!person) return app.PORTRAIT_MAP.protag_1;
    if (person.customPortrait && typeof person.customPortrait === "string") return person.customPortrait;
    if (person.specialType === "sword") return app.PORTRAIT_MAP.spirit_sword;
    if (person.specialType === "dragon") return app.PORTRAIT_MAP.spirit_dragon;
    if (person.specialType === "phoenix") return app.PORTRAIT_MAP.spirit_phoenix;
    if (person.immortalPortraitKey && person.fly && app.PORTRAIT_MAP[person.immortalPortraitKey]) {
      return app.PORTRAIT_MAP[person.immortalPortraitKey];
    }
    if (!person.isProtagonist) {
      if (person.age <= 4) {
        return app.PORTRAIT_MAP[person.toddlerPortraitKey] || app.PORTRAIT_MAP.toddler_1;
      }
      if (person.age <= 9) {
        return app.PORTRAIT_MAP[person.kidPortraitKey] || app.PORTRAIT_MAP.kid_1;
      }
      if (person.age <= 14) {
        return app.PORTRAIT_MAP[person.youthPortraitKey] || app.PORTRAIT_MAP.youth_disciple;
      }
      // Grown protagonist's child defaults to their exclusive heirloom portrait unless toggled to sect uniform
      if (person.protagChildPortraitKey && !person.useSectUniform && app.PORTRAIT_MAP[person.protagChildPortraitKey]) {
        return app.PORTRAIT_MAP[person.protagChildPortraitKey];
      }
    } else if (person.protagChildPortraitKey && !person.useSectUniform && !person.customAppearancePicked && app.PORTRAIT_MAP[person.protagChildPortraitKey]) {
      // v38 fix: Gen-2+ heir protagonist preserves their exclusive pchild portrait until they explicitly change appearance
      return app.PORTRAIT_MAP[person.protagChildPortraitKey];
    }
    var key = person.portraitKey;
    if (app.PORTRAIT_MAP[key]) return app.PORTRAIT_MAP[key];
    if (app.LEGACY_PORTRAIT_FALLBACK[key]) return app.PORTRAIT_MAP[app.LEGACY_PORTRAIT_FALLBACK[key]];
    if (person.fami === 9) return app.PORTRAIT_MAP.rogue_1 || app.PORTRAIT_MAP.protag_1;
    var safeFami = (person.fami === 100 || !app.PORTRAIT_MAP["sect_" + (person.fami || 0) + "_1"]) ? 0 : (person.fami || 0);
    return app.PORTRAIT_MAP["sect_" + safeFami + "_1"] || app.PORTRAIT_MAP.protag_1;
  };

  app.getPortraitFilter = function (person) {
    if (!person) return "none";
    var base = (app.PORTRAIT_VARIANTS[person.portraitVariant || 0] || app.PORTRAIT_VARIANTS[0]).filter;
    if (!person.live) {
      return "grayscale(88%) brightness(0.75)";
    }
    return base;
  };
})(window.XianApp);
