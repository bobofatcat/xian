/* Portrait registry for 124 original 2D Chinese Danmei ink-watercolor manhua portraits (12 per sect + 4 special). */
window.XianApp = window.XianApp || {};

(function (app) {
  "use strict";

  app.SECT_PORTRAIT_COUNT = 12;
  app.YOUTH_PORTRAIT_COUNT = 9; // youth_1..8 + youth_disciple

  var PROTAG_LABELS = [
    "清眸", "溫潤", "狐韻", "朗眉",
    "慵懶", "俊逸", "柔雅", "冷艷",
    "瀟灑", "端方", "魅影", "疏朗"
  ];

  // Protagonist belongs to Hehuan Sect (fami 0) and can choose any of the 12 distinct Hehuan faces
  app.PROTAG_PORTRAITS = [];
  for (var i = 1; i <= app.SECT_PORTRAIT_COUNT; i++) {
    app.PROTAG_PORTRAITS.push({
      id: "sect_0_" + i,
      name: PROTAG_LABELS[i - 1] || ("容貌" + i),
      src: "assets/portraits/sect_0_" + i + ".jpg"
    });
  }

  // Build complete portrait map for all 10 sects (120 faces) + 4 special + 8 youth portraits
  app.PORTRAIT_MAP = {
    spirit_sword:   "assets/portraits/spirit_sword.jpg",
    spirit_dragon:  "assets/portraits/spirit_dragon.jpg",
    spirit_phoenix: "assets/portraits/spirit_phoenix.jpg",
    youth_disciple: "assets/portraits/youth_disciple.jpg",
    youth_1:        "assets/portraits/youth_1.jpg",
    youth_2:        "assets/portraits/youth_2.jpg",
    youth_3:        "assets/portraits/youth_3.jpg",
    youth_4:        "assets/portraits/youth_4.jpg",
    youth_5:        "assets/portraits/youth_5.jpg",
    youth_6:        "assets/portraits/youth_6.jpg",
    youth_7:        "assets/portraits/youth_7.jpg",
    youth_8:        "assets/portraits/youth_8.jpg"
  };

  var SECT_IDS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 20];
  for (var s = 0; s < SECT_IDS.length; s++) {
    var fid = SECT_IDS[s];
    for (var n = 1; n <= app.SECT_PORTRAIT_COUNT; n++) {
      var key = "sect_" + fid + "_" + n;
      app.PORTRAIT_MAP[key] = "assets/portraits/" + key + ".jpg";
    }
  }

  // Backward-compatibility mapping for legacy saves
  app.LEGACY_PORTRAIT_FALLBACK = {
    protag_1: "sect_0_1",
    protag_2: "sect_0_2",
    protag_3: "sect_0_3",
    protag_4: "sect_0_4",
    sect_hehuan: "sect_0_1",
    sect_lingxiao: "sect_1_1",
    sect_yaowang: "sect_2_1",
    sect_miaoyin: "sect_3_1",
    sect_wanjian: "sect_4_1",
    sect_xingji: "sect_5_1",
    sect_fozi: "sect_6_1",
    sect_yaoxiu: "sect_7_1",
    sect_shijia: "sect_8_1",
    sect_moyu: "sect_20_1"
  };

  // Subtle ink-paper ambiance variants (default 0 preserves pure watercolor look)
  app.PORTRAIT_VARIANTS = [
    { id: 0, name: "水墨本色", filter: "none" },
    { id: 1, name: "清霜淡彩", filter: "saturate(0.92) brightness(1.03)" },
    { id: 2, name: "暖紙微醺", filter: "sepia(0.08) saturate(1.06)" },
    { id: 3, name: "濃墨映雪", filter: "contrast(1.06) saturate(0.95)" }
  ];

  // Assign a unique least-used face from the matching sect so every sect has 12 distinct faces in the same uniform
  app.pickNpcPortrait = function (fami, specialType, age, world) {
    if (specialType === "sword") return { key: "spirit_sword", variant: 0 };
    if (specialType === "dragon") return { key: "spirit_dragon", variant: 0 };
    if (specialType === "phoenix") return { key: "spirit_phoenix", variant: 0 };

    var targetFami = app.SECTS && app.SECTS[fami] ? fami : 0;
    var counts = {};
    for (var idx = 1; idx <= app.SECT_PORTRAIT_COUNT; idx++) {
      counts["sect_" + targetFami + "_" + idx] = 0;
    }

    if (world) {
      if (world.protagonist && counts[world.protagonist.portraitKey] !== undefined) {
        counts[world.protagonist.portraitKey]++;
      }
      if (world.persons) {
        for (var pid in world.persons) {
          if (!Object.prototype.hasOwnProperty.call(world.persons, pid)) continue;
          var p = world.persons[pid];
          if (p.live && !p.fly && counts[p.portraitKey] !== undefined) {
            counts[p.portraitKey]++;
          }
        }
      }
    }

    var minCount = Infinity;
    for (var k in counts) {
      if (counts[k] < minCount) minCount = counts[k];
    }
    var candidates = [];
    for (var k2 in counts) {
      if (counts[k2] === minCount) candidates.push(k2);
    }

    var chosen = candidates[Math.floor(Math.random() * candidates.length)] || ("sect_" + targetFami + "_1");
    return { key: chosen, variant: 0 };
  };

  // Assign a unique least-used youth portrait for children & adolescent disciples (<15 years old)
  app.pickYouthPortrait = function (world) {
    var keys = ["youth_disciple", "youth_1", "youth_2", "youth_3", "youth_4", "youth_5", "youth_6", "youth_7", "youth_8"];
    var counts = {};
    for (var i = 0; i < keys.length; i++) counts[keys[i]] = 0;
    if (world && world.persons) {
      for (var pid in world.persons) {
        if (!Object.prototype.hasOwnProperty.call(world.persons, pid)) continue;
        var p = world.persons[pid];
        if (p.youthPortraitKey && counts[p.youthPortraitKey] !== undefined) {
          counts[p.youthPortraitKey]++;
        }
      }
    }
    var minC = Infinity;
    for (var k in counts) { if (counts[k] < minC) minC = counts[k]; }
    var cands = [];
    for (var k2 in counts) { if (counts[k2] === minC) cands.push(k2); }
    return cands[Math.floor(Math.random() * cands.length)] || "youth_disciple";
  };

  app.getPortraitSrc = function (person) {
    if (!person) return app.PORTRAIT_MAP.sect_0_1;
    if (person.specialType === "sword") return app.PORTRAIT_MAP.spirit_sword;
    if (person.specialType === "dragon") return app.PORTRAIT_MAP.spirit_dragon;
    if (person.specialType === "phoenix") return app.PORTRAIT_MAP.spirit_phoenix;
    if (!person.isProtagonist && person.age < 15) {
      return app.PORTRAIT_MAP[person.youthPortraitKey] || app.PORTRAIT_MAP.youth_disciple;
    }
    var key = person.portraitKey;
    if (app.PORTRAIT_MAP[key]) return app.PORTRAIT_MAP[key];
    if (app.LEGACY_PORTRAIT_FALLBACK[key]) return app.PORTRAIT_MAP[app.LEGACY_PORTRAIT_FALLBACK[key]];
    return app.PORTRAIT_MAP["sect_" + (person.fami || 0) + "_1"] || app.PORTRAIT_MAP.sect_0_1;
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
