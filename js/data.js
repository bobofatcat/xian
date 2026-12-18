/* Core xianxia database mirroring Xiulian Shouza 2.74 with all-male & top/bottom/mpreg rules. */
window.XianApp = window.XianApp || {};

(function (app) {
  "use strict";

  // Top / Bottom / Switch roles (all-male world)
  app.ROLES = {
    gong: { id: "gong", name: "攻", label: "主攻", color: "#5FA8D3", desc: "在親密雙修中居於主導之位，可令受方懷孕。" },
    shou: { id: "shou", name: "受", label: "主受", color: "#E07A9A", desc: "在親密雙修中承接元陽，被內射時有 15% 機率懷孕。" },
    hu:   { id: "hu",   name: "互攻", label: "可攻可受", color: "#B794F4", desc: "攻守皆宜，雙修時可依意願選擇主導或承接，承接被內射時有 15% 機率懷孕。" }
  };

  // Exact pregnancy probability on creampie (15% baseline; 45% with fertility incense buff)
  app.PREGNANCY_CHANCE = 0.15;
  app.FERTILITY_BOOST_CHANCE = 0.45;
  // Gestation duration in days (10 months * 30 days = 300 days)
  app.PREGNANCY_DAYS = 300;
  app.MAX_SAVE_SLOTS = 5;

  // Major cultivation realms (0..9) with exponential late-realm difficulty scaling
  app.REALMS = [
    { id: 0, name: "練氣", color: "#C8D6E5", stages: 10, baseAge: 100,   baseAtk: 100,       baseExp: 1200,      baseExp1: 1500,     realmDays: 120,  lvupRate: 58, deathRate: 0,  yangYield: 1,  yangLvupCost: 1 },
    { id: 1, name: "築基", color: "#68D391", stages: 4,  baseAge: 250,   baseAtk: 600,       baseExp: 8000,      baseExp1: 5000,     realmDays: 240,  lvupRate: 44, deathRate: 0,  yangYield: 2,  yangLvupCost: 1 },
    { id: 2, name: "金丹", color: "#4FD1C5", stages: 4,  baseAge: 500,   baseAtk: 3500,      baseExp: 36000,     baseExp1: 16000,    realmDays: 420,  lvupRate: 32, deathRate: 0,  yangYield: 4,  yangLvupCost: 2 },
    { id: 3, name: "元嬰", color: "#63B3ED", stages: 4,  baseAge: 1000,  baseAtk: 18000,     baseExp: 140000,    baseExp1: 48000,    realmDays: 680,  lvupRate: 24, deathRate: 0,  yangYield: 7,  yangLvupCost: 2 },
    { id: 4, name: "出竅", color: "#9F7AEA", stages: 4,  baseAge: 1800,  baseAtk: 80000,     baseExp: 480000,    baseExp1: 130000,   realmDays: 1050, lvupRate: 18, deathRate: 3,  yangYield: 11, yangLvupCost: 3 },
    { id: 5, name: "分神", color: "#D69E2E", stages: 4,  baseAge: 3000,  baseAtk: 320000,    baseExp: 1500000,   baseExp1: 350000,   realmDays: 1550, lvupRate: 13, deathRate: 8,  yangYield: 16, yangLvupCost: 3 },
    { id: 6, name: "合體", color: "#ED8936", stages: 4,  baseAge: 5000,  baseAtk: 1200000,   baseExp: 4500000,   baseExp1: 900000,   realmDays: 2250, lvupRate: 9,  deathRate: 16, yangYield: 22, yangLvupCost: 5 },
    { id: 7, name: "渡劫", color: "#F56565", stages: 4,  baseAge: 8000,  baseAtk: 4500000,   baseExp: 13000000,  baseExp1: 2400000,  realmDays: 3200, lvupRate: 6,  deathRate: 28, yangYield: 30, yangLvupCost: 5 },
    { id: 8, name: "大乘", color: "#F6AD55", stages: 4,  baseAge: 15000, baseAtk: 16000000,  baseExp: 36000000,  baseExp1: 6000000,  realmDays: 4500, lvupRate: 4,  deathRate: 42, yangYield: 45, yangLvupCost: 8 },
    { id: 9, name: "飛升", color: "#FBD38D", stages: 1,  baseAge: 99999, baseAtk: 60000000,  baseExp: 99999999,  baseExp1: 9999999,  realmDays: 9999, lvupRate: 100,deathRate: 0,  yangYield: 60, yangLvupCost: 8 }
  ];

  app.STAGE_NAMES_QI = ["初階", "二階", "三階", "四階", "五階", "六階", "七階", "八階", "九階", "大圓滿"];
  app.STAGE_NAMES_HIGH = ["前期", "中期", "後期", "大圓滿"];

  app.getRealmText = function (levelL, levelS, isPet) {
    if (levelL < 0) return "隕落";
    if (levelL >= 9) return "飛升";
    var realm = app.REALMS[levelL] || app.REALMS[0];
    var stageName = levelL === 0
      ? (app.STAGE_NAMES_QI[levelS] || "大圓滿")
      : (app.STAGE_NAMES_HIGH[levelS] || "大圓滿");
    if (isPet && levelL === 0 && levelS === 0) return "靈獸化形";
    return realm.name + stageName;
  };

  // Spiritual roots (0..7)
  app.LINGGEN_TYPES = [
    { id: 0, name: "變異天靈根", expMult: 2.6,  atkMult: 1.35, elementCount: 1, mutant: true },
    { id: 1, name: "天靈根",     expMult: 2.1,  atkMult: 1.25, elementCount: 1, mutant: false },
    { id: 2, name: "變異靈根",   expMult: 1.7,  atkMult: 1.18, elementCount: 2, mutant: true },
    { id: 3, name: "單靈根",     expMult: 1.45, atkMult: 1.12, elementCount: 1, mutant: false },
    { id: 4, name: "雙靈根",     expMult: 1.15, atkMult: 1.05, elementCount: 2, mutant: false },
    { id: 5, name: "三靈根",     expMult: 0.92, atkMult: 1.00, elementCount: 3, mutant: false },
    { id: 6, name: "四靈根",     expMult: 0.72, atkMult: 0.95, elementCount: 4, mutant: false },
    { id: 7, name: "雜靈根",     expMult: 0.55, atkMult: 0.90, elementCount: 5, mutant: false }
  ];

  app.BASE_ELEMENTS = ["金", "水", "木", "火", "土"];
  app.MUTANT_ELEMENTS = ["冰", "風", "雷"];

  // 10 Sects / Factions mirroring APK fami0..8 + fami20
  app.SECTS = {
    0:  { id: 0,  name: "合歡宗",   type: "法修", yangBonus: 0, act1Days: 14, feelNeed: 25, desc: "以雙修采補之法聞名於世的風流仙宗，門中盡是絕色男修。", jobs: { 0: "弟子", 1: "長老", 3: "宗主" }, portraitKey: "sect_hehuan", accent: "#E07A9A" },
    1:  { id: 1,  name: "凌霄宗",   type: "法修", yangBonus: 2, act1Days: 22, feelNeed: 45, desc: "天下正道領袖，道風清正，門下修士多守禮克己。", jobs: { 0: "弟子", 1: "長老", 2: "峰主", 3: "掌門" }, portraitKey: "sect_lingxiao", accent: "#7CB9E8" },
    2:  { id: 2,  name: "藥王谷",   type: "丹修", yangBonus: 1, act1Days: 18, feelNeed: 35, desc: "精通岐黃丹道之宗，谷中醫修溫潤如玉，卻也常拉人試藥。", jobs: { 0: "弟子", 1: "長老", 3: "谷主" }, portraitKey: "sect_yaowang", accent: "#68D391" },
    3:  { id: 3,  name: "妙音門",   type: "音修", yangBonus: 1, act1Days: 18, feelNeed: 35, desc: "以琴笛音律入道的風雅仙門，一曲可懾心魄亦可牽情絲。", jobs: { 0: "弟子", 1: "長老", 3: "門主" }, portraitKey: "sect_miaoyin", accent: "#B794F4" },
    4:  { id: 4,  name: "萬劍山",   type: "劍修", yangBonus: 3, act1Days: 26, feelNeed: 55, desc: "天下劍修聖地，人皆清冷孤傲，心中唯劍，然一旦動情便至死不渝。", jobs: { 0: "弟子", 1: "長老", 2: "峰主", 3: "掌門", 4: "劍尊" }, portraitKey: "sect_wanjian", accent: "#A0AEC0" },
    5:  { id: 5,  name: "星機閣",   type: "符修", yangBonus: 2, act1Days: 24, feelNeed: 50, desc: "擅長觀星卜卦與符篆陣法，凡事皆依卦象行事，心思莫測。", jobs: { 0: "弟子", 1: "長老", 3: "閣主" }, portraitKey: "sect_xingji", accent: "#63B3ED" },
    6:  { id: 6,  name: "大自在殿", type: "佛修", yangBonus: 5, act1Days: 32, feelNeed: 70, desc: "紅塵清修的古剎佛宗，高僧佛子皆具殊勝金身，破戒元陽尤為珍貴。", jobs: { 0: "弟子", 1: "長老", 3: "住持", 4: "佛子" }, portraitKey: "sect_fozi", accent: "#F6E05E" },
    7:  { id: 7,  name: "十萬大山", type: "妖修", yangBonus: 3, act1Days: 20, feelNeed: 40, desc: "萬妖聚居之靈山，化形妖修直率野性，需心法達30級方可與之雙修。", jobs: { 0: "住民", 1: "長老", 2: "族長", 3: "妖王" }, portraitKey: "sect_yaoxiu", accent: "#4FD1C5", skill0Req: 30 },
    8:  { id: 8,  name: "修仙世家", type: "法修", yangBonus: 1, act1Days: 18, feelNeed: 38, desc: "底蘊深厚的修真望族，府中貴公子出手闊綽、風流倜儻。", jobs: { 0: "子弟", 1: "長老", 2: "家主" }, portraitKey: "sect_shijia", accent: "#F6AD55" },
    20: { id: 20, name: "魔域",     type: "魔修", yangBonus: 4, act1Days: 25, feelNeed: 55, desc: "幽冥血海之畔的魔道疆土，魔修桀驁危險，需心法達60級方可雙修。", jobs: { 0: "魔人", 1: "魔將", 2: "城主", 3: "魔皇" }, portraitKey: "sect_moyu", accent: "#FC8181", skill0Req: 60 }
  };

  app.SECT_LIST = [0, 1, 2, 3, 4, 5, 6, 7, 8, 20];

  // 9 Yao species mirroring APK type70..78
  app.YAO_SPECIES = [
    { id: 0, name: "貓妖", young: "小貓", part: "尾巴" },
    { id: 1, name: "犬妖", young: "小狗", part: "耳朵" },
    { id: 2, name: "狐妖", young: "小狐狸", part: "尾巴" },
    { id: 3, name: "虎妖", young: "小老虎", part: "尾巴" },
    { id: 4, name: "熊妖", young: "小熊", part: "耳朵" },
    { id: 5, name: "豹妖", young: "小豹子", part: "尾巴" },
    { id: 6, name: "兔妖", young: "小兔子", part: "耳朵" },
    { id: 7, name: "蛇妖", young: "小蛇", part: "鱗片" },
    { id: 8, name: "鹿妖", young: "小鹿", part: "鹿角" }
  ];

  // 31 Traits mirroring APK tag0..tag30 (adapted to all-male phrasing)
  app.TAGS = {
    0:  { id: 0,  name: "親切",     desc: "容易發生增進好感的事件", color: "#68D391" },
    1:  { id: 1,  name: "高傲",     desc: "不容易發生增進好感的事件", color: "#CBD5E0" },
    2:  { id: 2,  name: "聰穎",     desc: "修煉速度增加5%", color: "#63B3ED", expMult: 0.05 },
    3:  { id: 3,  name: "強壯",     desc: "武力值增加10%", color: "#F6AD55", atkMult: 0.10 },
    4:  { id: 4,  name: "氣運之子", desc: "容易觸發正面的修煉事件", color: "#F6E05E" },
    5:  { id: 5,  name: "身負龍氣", desc: "渡劫死亡率減少10%", color: "#FBD38D", deathReduce: 10 },
    6:  { id: 6,  name: "天生劍骨", desc: "武力值增加100%", color: "#90CDF4", atkMult: 1.00 },
    7:  { id: 7,  name: "無垢靈體", desc: "修煉速度增加100%", color: "#81E6D9", expMult: 1.00 },
    8:  { id: 8,  name: "伴生異火", desc: "天生的丹修，手裡的丹藥肯定比別人多", color: "#FC8181" },
    9:  { id: 9,  name: "專情",     desc: "好感度隨時間減少的速度較慢", color: "#FBB6CE" },
    10: { id: 10, name: "多情",     desc: "好感度隨時間減少的速度快，可能會同時存在多段親密關係", color: "#F687B3" },
    11: { id: 11, name: "殘疾",     desc: "武力值整體減少10%", color: "#A0AEC0", atkMult: -0.10 },
    12: { id: 12, name: "重生",     desc: "不會觸發任何隨機死亡事件，並有可能在親友遇到隨機死亡事件時拯救他們", color: "#B794F4" },
    13: { id: 13, name: "無情道",   desc: "突破成功率永久增加20%，當感情到達頂點時可能會嘗試斬情證道", color: "#E2E8F0", lvupAdd: 20 },
    14: { id: 14, name: "被退婚",   desc: "曾遭家族退婚，對與他人發展道侶關係頗為戒備心冷", color: "#A0AEC0" },
    15: { id: 15, name: "修魔",     desc: "修煉速度整體增加100%", color: "#E53E3E", expMult: 1.00 },
    16: { id: 16, name: "身懷魔種", desc: "修煉速度增加100%，可能發生墮魔事件", color: "#C53030", expMult: 1.00 },
    17: { id: 17, name: "殺侶證道", desc: "突破機率永久增加10%，可能發生墮魔事件", color: "#9B2C2C", lvupAdd: 10 },
    18: { id: 18, name: "情劫難渡", desc: "突破機率永久增加10%，執念深重易生心魔", color: "#C53030", lvupAdd: 10 },
    19: { id: 19, name: "八面玲瓏", desc: "即使算計了別人也不會輕易令人記仇", color: "#F6AD55" },
    20: { id: 20, name: "龍之主",   desc: "契約神龍化形之主，武力增加100%", color: "#F6E05E", atkMult: 1.00 },
    21: { id: 21, name: "鳳之主",   desc: "契約神鳳化形之主，武力增加100%", color: "#FC8181", atkMult: 1.00 },
    22: { id: 22, name: "蒼龍血脈", desc: "修煉速度增加50%", color: "#4FD1C5", expMult: 0.50 },
    23: { id: 23, name: "赤鳳血脈", desc: "修煉速度增加50%", color: "#F6AD55", expMult: 0.50 },
    24: { id: 24, name: "被奪舍",   desc: "皮囊裡住著的早已不知是哪位上古老怪", color: "#805AD5" },
    25: { id: 25, name: "身負血仇", desc: "修煉特別刻苦，修煉速度增加20%", color: "#E53E3E", expMult: 0.20 },
    26: { id: 26, name: "本命劍",   desc: "煉化了本命神劍，武力值增加100%", color: "#90CDF4", atkMult: 1.00 },
    27: { id: 27, name: "聖蓮化身", desc: "大自在殿佛子秘相，武力值增加100%", color: "#FAF089", atkMult: 1.00 },
    28: { id: 28, name: "真魔之血", desc: "魔皇覺醒血脈，武力值增加100%", color: "#E53E3E", atkMult: 1.00 },
    29: { id: 29, name: "破天劍意", desc: "萬劍山劍尊無上劍意，武力值增加100%", color: "#BEE3F8", atkMult: 1.00 },
    30: { id: 30, name: "魂契",     desc: "穿越生死輪迴，只為再次找到你", color: "#FBB6CE" }
  };

  // Protagonist 3 Sect Skills mirroring APK skill0..2
  app.SKILLS = [
    { id: 0, key: "skill0", name: "上善訣",   category: "心法", desc: "合歡宗核心心法，每升1級增加5%雙修獲得的靈氣；30級解鎖與妖修雙修，60級解鎖與魔修雙修。" },
    { id: 1, key: "skill1", name: "海潮劍法", category: "武功", desc: "合歡宗護身劍法，每升1級增加10%武力值。" },
    { id: 2, key: "skill2", name: "步步生蓮", category: "身法", desc: "合歡宗絕妙身法，每升1級減少1%遊歷所需時間（最高減免60%）。" }
  ];

  // 12 Pills & Talismans mirroring APK dan0..dan11 + 2 legendary offline-earnable pills
  app.DANS = [
    { id: 0,  name: "還春丹",     desc: "恢復總武力值的20%（最低恢復50），可療傷自用或贈人", type: "heal",   targetLv: -1, bonus: 0.2, price: 80 },
    { id: 1,  name: "築基丹",     desc: "增加築基期之前突破成功率 +15%", type: "lvup", targetLv: 0,  bonus: 15, price: 150 },
    { id: 2,  name: "結金散",     desc: "增加金丹期之前突破成功率 +15%", type: "lvup", targetLv: 1,  bonus: 15, price: 320 },
    { id: 3,  name: "成嬰丹",     desc: "增加元嬰期之前突破成功率 +15%", type: "lvup", targetLv: 2,  bonus: 15, price: 650 },
    { id: 4,  name: "逍遙丹",     desc: "增加出竅期之前突破成功率 +15%", type: "lvup", targetLv: 3,  bonus: 15, price: 1200 },
    { id: 5,  name: "再造丹",     desc: "增加分神期之前突破成功率 +15%", type: "lvup", targetLv: 4,  bonus: 15, price: 2200 },
    { id: 6,  name: "破魔丹",     desc: "增加合體期之前突破成功率 +15%", type: "lvup", targetLv: 5,  bonus: 15, price: 4000 },
    { id: 7,  name: "辟劫丹",     desc: "增加渡劫期之前突破成功率 +15%", type: "lvup", targetLv: 6,  bonus: 15, price: 7000 },
    { id: 8,  name: "合道丹",     desc: "增加大乘期之前突破成功率 +15%", type: "lvup", targetLv: 7,  bonus: 15, price: 12000 },
    { id: 9,  name: "通天丹",     desc: "增加大乘期飛升突破成功率 +15%", type: "lvup", targetLv: 8,  bonus: 15, price: 20000 },
    { id: 10, name: "洗髓丹",     desc: "洗掉最末一個靈根，改善資質（單靈根/天靈根不可使用）", type: "wash", targetLv: -1, bonus: 1,  price: 1800 },
    { id: 11, name: "辟雷符",     desc: "臨時減少 2% 渡劫死亡率，可疊加使用", type: "fu",   targetLv: -1, bonus: 2,  price: 500 },
    { id: 12, name: "九轉還魂丹", desc: "起死回生之神丹，可復活任意已隕落之修士或主角", type: "revive", targetLv: -1, bonus: 1, price: 5000, yangPrice: 12 },
    { id: 13, name: "仙靈延壽丹", desc: "增添修士 100 年壽元，亦可令壽元已盡者甦醒", type: "lifespan", targetLv: -1, bonus: 100, price: 3500, yangPrice: 8 },
    { id: 14, name: "安胎靈丹",   desc: "有孕男修服用後縮短 60 日孕期，並提升腹中胎兒靈根資質", type: "prenatal", targetLv: -1, bonus: 60, price: 900 },
    { id: 15, name: "送子靈香",   desc: "焚香後接下來 3 次親密內射，受孕機率由 15% 臨時提升至 45%", type: "fertility", targetLv: -1, bonus: 3, price: 750 },
    { id: 16, name: "避子靈茶",   desc: "飲用後接下來 3 次親密內射暫時免疫受孕（可自用或贈予受方）", type: "contraceptive", targetLv: -1, bonus: 3, price: 420 }
  ];

  // 8 Spiritual Herbs mirroring APK g0..g7
  app.HERBS = [
    { id: 0, name: "月下草",   expGain: 180,     exp1Gain: 300,     price: 40 },
    { id: 1, name: "赤紅靈果", expGain: 550,     exp1Gain: 800,     price: 90 },
    { id: 2, name: "凝露花",   expGain: 1600,    exp1Gain: 2200,    price: 200 },
    { id: 3, name: "混元根",   expGain: 4800,    exp1Gain: 6000,    price: 450 },
    { id: 4, name: "無根玄葉", expGain: 15000,   exp1Gain: 18000,   price: 950 },
    { id: 5, name: "狐哭竹",   expGain: 45000,   exp1Gain: 50000,   price: 2000 },
    { id: 6, name: "煙雲錦芝", expGain: 140000,  exp1Gain: 150000,  price: 4500 },
    { id: 7, name: "七寶靈枝", expGain: 420000,  exp1Gain: 450000,  price: 9500 }
  ];

  // 8 Spiritual Ores / Materials mirroring APK r0..r7 (collect all 8 to forge Natal Sword!)
  app.ORES = [
    { id: 0, name: "青玉",     desc: "鑄造本命劍所需靈材之一", price: 120 },
    { id: 1, name: "銅晶",     desc: "鑄造本命劍所需靈材之一", price: 240 },
    { id: 2, name: "玄鐵",     desc: "鑄造本命劍所需靈材之一", price: 480 },
    { id: 3, name: "黑金",     desc: "鑄造本命劍所需靈材之一", price: 900 },
    { id: 4, name: "曜紅金木", desc: "鑄造本命劍所需靈材之一", price: 1600 },
    { id: 5, name: "凝靈軟石", desc: "鑄造本命劍所需靈材之一", price: 2800 },
    { id: 6, name: "亂紋蒼玉", desc: "鑄造本命劍所需靈材之一", price: 4600 },
    { id: 7, name: "九棱玄晶", desc: "鑄造本命劍所需靈材之一", price: 7500 }
  ];

  // Equipment grades & slots mirroring APK mlevel0..7 & equip0..4 (all-male garments!)
  app.EQUIP_GRADES = [
    { id: 0, name: "荒階", color: "#A0AEC0", mult: 1.0,  price: 120 },
    { id: 1, name: "洪階", color: "#CBD5E0", mult: 1.6,  price: 260 },
    { id: 2, name: "宙階", color: "#68D391", mult: 2.5,  price: 550 },
    { id: 3, name: "宇階", color: "#4FD1C5", mult: 4.0,  price: 1100 },
    { id: 4, name: "黃階", color: "#63B3ED", mult: 6.5,  price: 2200 },
    { id: 5, name: "玄階", color: "#B794F4", mult: 10.0, price: 4500 },
    { id: 6, name: "地階", color: "#F6AD55", mult: 16.0, price: 9000 },
    { id: 7, name: "天階", color: "#F6E05E", mult: 26.0, price: 18000 }
  ];

  app.EQUIP_SLOTS = [
    { id: 0, name: "髮冠", suffixes: ["玉冠", "銀冠", "玄簪", "白玉笄"] },
    { id: 1, name: "衣甲", suffixes: ["仙袍", "玄甲", "雲錦袍", "素雪衣"] },
    { id: 2, name: "佩飾", suffixes: ["玉佩", "靈佩", "玄戒", "暖玉環"] },
    { id: 3, name: "鞋履", suffixes: ["雲靴", "仙履", "踏風靴", "青雲履"] },
    { id: 4, name: "武器", suffixes: ["靈劍", "玄刀", "龍槍", "玉笛", "拂塵", "摺扇"] }
  ];

  app.EQUIP_PREFIXES = [
    "清霜", "玄月", "紫電", "滄海", "凌霄", "青蓮", "孤鴻", "寒玉", "赤霞", "星輝",
    "墨羽", "驚鴻", "太虛", "流雲", "瑤光", "玉衡", "天樞", "紫微", "碧落", "九幽"
  ];

  // Legendary Celestial Artifacts mirroring APK tianti1..9
  app.LEGENDARY_EQUIPS = [
    { name: "仙靈暖玉",   slot: 2, grade: 7, effectType: "expPct",    value: 35 },
    { name: "混元破天劍", slot: 4, grade: 7, effectType: "atkPct",    value: 45 },
    { name: "清心冠",     slot: 0, grade: 7, effectType: "lvupAdd",   value: 12 },
    { name: "萬鸞金衣",   slot: 1, grade: 7, effectType: "atkPct",    value: 35 },
    { name: "乘風仙履",   slot: 3, grade: 7, effectType: "journeyPct",value: 25 },
    { name: "異火靈佩",   slot: 2, grade: 7, effectType: "expPct",    value: 30 },
    { name: "息壤玉環",   slot: 2, grade: 7, effectType: "deathSub",  value: 12 },
    { name: "曦光靈甲",   slot: 1, grade: 7, effectType: "deathSub",  value: 15 },
    { name: "太一劍",     slot: 4, grade: 7, effectType: "atkPct",    value: 50 }
  ];

  app.EFFECT_LABELS = {
    expPct:     { name: "修煉效率加成", suffix: "%" },
    atkPct:     { name: "武力加成",     suffix: "%" },
    lvupAdd:    { name: "突破機率增加", suffix: "%" },
    deathSub:   { name: "渡劫死亡減少", suffix: "%" },
    journeyPct: { name: "探索速度增加", suffix: "%" }
  };

  app.createRandomEquipment = function (gradeHint) {
    var grade = typeof gradeHint === "number"
      ? Math.max(0, Math.min(7, gradeHint))
      : Math.min(7, Math.floor(Math.pow(Math.random(), 2.2) * 8));
    if (grade === 7 && Math.random() < 0.45) {
      var leg = app.LEGENDARY_EQUIPS[Math.floor(Math.random() * app.LEGENDARY_EQUIPS.length)];
      return {
        uid: "eq_" + Date.now() + "_" + Math.floor(Math.random() * 100000),
        name: leg.name,
        slot: leg.slot,
        grade: 7,
        effectType: leg.effectType,
        value: leg.value,
        price: 18000
      };
    }
    var slotObj = app.EQUIP_SLOTS[Math.floor(Math.random() * app.EQUIP_SLOTS.length)];
    var prefix = app.EQUIP_PREFIXES[Math.floor(Math.random() * app.EQUIP_PREFIXES.length)];
    var suffix = slotObj.suffixes[Math.floor(Math.random() * slotObj.suffixes.length)];
    var gradeObj = app.EQUIP_GRADES[grade];
    var effects = ["expPct", "atkPct", "lvupAdd", "deathSub", "journeyPct"];
    var eff = effects[Math.floor(Math.random() * effects.length)];
    var val = eff === "lvupAdd" || eff === "deathSub"
      ? Math.max(1, Math.round(1 + grade * 1.4))
      : Math.max(3, Math.round(3 + grade * 4.5 + Math.random() * 3));
    return {
      uid: "eq_" + Date.now() + "_" + Math.floor(Math.random() * 100000),
      name: prefix + suffix,
      slot: slotObj.id,
      grade: grade,
      effectType: eff,
      value: val,
      price: gradeObj.price
    };
  };

  // Intimate dual-cultivation styles & props
  app.INTIMATE_STYLES = [
    { id: "tender",       name: "溫柔纏綿",     short: "溫柔", desc: "細水長流、唇舌溫存，好感額外 +3" },
    { id: "dominant",     name: "強勢霸道",     short: "強勢", desc: "扣腕壓制、深抵掠奪，獨佔欲額外 +6" },
    { id: "prop_rope",    name: "赤色捆仙紅繩", short: "紅繩", desc: "靈絲縛腕束腰，感官倍增，獨佔欲 +4、好感 +2" },
    { id: "prop_jade",    name: "溫熱靈玉勢",   short: "靈玉", desc: "先以暖玉器探入開拓溫潤，雙修靈氣反哺 +15%" },
    { id: "prop_incense", name: "合歡迷情香",   short: "迷香", desc: "焚起合歡奇香沉淪欲海，雙修默契額外 +6" }
  ];

  // Cave Abode upgrade tiers (Lv.1..5)
  app.ABODE_UPGRADES = {
    spiritVein: {
      name: "聚靈仙脈",
      desc: "引動地脈靈氣凝聚靈石，每日自動產出靈石收益。",
      costs: [0, 600, 1800, 4800, 12000],
      dailyMoney: [8, 24, 65, 160, 380]
    },
    garden: {
      name: "靈藥仙田",
      desc: "洞府後山開闢靈土藥圃，定期自動收成各階靈草供煉丹或服用。",
      costs: [0, 700, 2100, 5500, 14000],
      harvestDays: [12, 9, 7, 5, 4],
      herbMaxIdx: [1, 3, 5, 6, 7],
      harvestQty: [1, 1, 1, 2, 2]
    },
    furnace: {
      name: "九轉丹爐",
      desc: "解鎖高階仙丹自主煉製，並提升煉丹時「雙丹同出」的額外成丹機率。",
      costs: [0, 800, 2400, 6000, 15000],
      bonusYieldChance: [0.05, 0.18, 0.35, 0.55, 0.80]
    }
  };

  // Self-alchemy pill crafting recipes (herbs -> pills)
  app.ALCHEMY_RECIPES = [
    { id: 0,  danId: 0,  minFurnace: 1, money: 0,    herbs: [{ id: 0, qty: 2 }] },
    { id: 1,  danId: 1,  minFurnace: 1, money: 0,    herbs: [{ id: 0, qty: 2 }, { id: 1, qty: 1 }] },
    { id: 2,  danId: 2,  minFurnace: 1, money: 0,    herbs: [{ id: 1, qty: 2 }, { id: 2, qty: 1 }] },
    { id: 3,  danId: 14, minFurnace: 1, money: 100,  herbs: [{ id: 0, qty: 2 }, { id: 2, qty: 1 }] },
    { id: 4,  danId: 15, minFurnace: 1, money: 80,   herbs: [{ id: 1, qty: 2 }, { id: 2, qty: 1 }] },
    { id: 5,  danId: 16, minFurnace: 1, money: 50,   herbs: [{ id: 0, qty: 2 }, { id: 1, qty: 1 }] },
    { id: 6,  danId: 3,  minFurnace: 2, money: 80,   herbs: [{ id: 2, qty: 2 }, { id: 3, qty: 1 }] },
    { id: 7,  danId: 4,  minFurnace: 2, money: 150,  herbs: [{ id: 3, qty: 2 }, { id: 4, qty: 1 }] },
    { id: 8,  danId: 10, minFurnace: 2, money: 200,  herbs: [{ id: 2, qty: 2 }, { id: 3, qty: 2 }] },
    { id: 9,  danId: 5,  minFurnace: 3, money: 300,  herbs: [{ id: 4, qty: 2 }, { id: 5, qty: 1 }] },
    { id: 10, danId: 6,  minFurnace: 3, money: 500,  herbs: [{ id: 5, qty: 2 }, { id: 6, qty: 1 }] },
    { id: 11, danId: 7,  minFurnace: 4, money: 800,  herbs: [{ id: 6, qty: 2 }, { id: 7, qty: 1 }] },
    { id: 12, danId: 8,  minFurnace: 4, money: 1200, herbs: [{ id: 6, qty: 3 }, { id: 7, qty: 2 }] },
    { id: 13, danId: 13, minFurnace: 4, money: 800,  herbs: [{ id: 5, qty: 2 }, { id: 7, qty: 2 }] },
    { id: 14, danId: 9,  minFurnace: 5, money: 2000, herbs: [{ id: 7, qty: 4 }] }
  ];

  // Equipment forging recipes from surplus ores
  app.FORGE_RECIPES = [
    { id: 0, name: "靈玉凡鑄", desc: "消耗青玉與銅晶，鍛造宙階～黃階法寶", ores: [{ id: 0, qty: 1 }, { id: 1, qty: 1 }], money: 180, gradeMin: 2, gradeMax: 4 },
    { id: 1, name: "玄鐵重鍛", desc: "消耗玄鐵與黑金，鍛造宇階～玄階法寶", ores: [{ id: 2, qty: 1 }, { id: 3, qty: 1 }], money: 480, gradeMin: 3, gradeMax: 5 },
    { id: 2, name: "靈木精煉", desc: "消耗曜紅金木與凝靈軟石，鍛造玄階～地階法寶", ores: [{ id: 4, qty: 1 }, { id: 5, qty: 1 }], money: 1200, gradeMin: 5, gradeMax: 6 },
    { id: 3, name: "仙晶神鑄", desc: "消耗亂紋蒼玉與九棱玄晶，鍛造地階～天階絕世法寶", ores: [{ id: 6, qty: 1 }, { id: 7, qty: 1 }], money: 2800, gradeMin: 6, gradeMax: 7 }
  ];

  // Selectable intimate venues
  app.INTIMATE_VENUES = [
    { id: "auto",       name: "隨緣流轉",     desc: "依當下情境自動切換合適景致" },
    { id: "boudoir",    name: "紅紗寢帳",     desc: "暖黃琉璃燈影與龍涎沉香交織的合歡秘閣" },
    { id: "spring",     name: "半山靈泉",     desc: "白霧氤氳、翠竹掩映的溫熱白玉溫泉" },
    { id: "boat",       name: "雲江畫舫",     desc: "隨江水輕晃、窗外萬家燈火倒映的私密船艙" },
    { id: "sword_hall", name: "月下劍閣",     desc: "霜輝滿室、清冽劍氣收斂成溫柔月色的玉床" },
    { id: "temple",     name: "古剎白蓮禪室", desc: "檀香未散、玉珠滑落蒲團畔的破戒禁忌之夜" },
    { id: "star_room",  name: "星台靜室",     desc: "穹頂星盤微光流轉、四下萬籟俱寂的觀星高閣" },
    { id: "dungeon",    name: "禁室秘窟",     desc: "長明緋燈搖曳、鎖靈陣紋映照偏執執念的深室" }
  ];

  // Preset affectionate titles NPCs can call the protagonist (all-male phrasing)
  app.NICKNAME_PRESETS = ["師尊", "夫君", "道君", "小寶", "阿寶", "師兄", "主人", "公子"];

  // 5 Targeted Secret Realms for proactive exploration & realistic realm-tiered encounters
  app.SECRET_REALMS = [
    {
      id: "herb_valley",
      name: "萬藥靈谷",
      minRealm: 0,
      risk: "低",
      costMoney: 40,
      preferredSects: [2, 3, 0],
      focus: "高機率採獲各階靈草，常邂逅藥王谷、妙音門與合歡宗同道",
      color: "#68D391"
    },
    {
      id: "sword_ruins",
      name: "古劍鑄墟",
      minRealm: 0,
      risk: "中",
      costMoney: 80,
      preferredSects: [4, 1, 8],
      focus: "高機率尋獲鑄劍靈材，常邂逅萬劍山、凌霄宗與世家劍修",
      color: "#90CDF4"
    },
    {
      id: "flower_market",
      name: "雲江花街",
      minRealm: 0,
      risk: "低",
      costMoney: 60,
      preferredSects: [0, 8, 3, 5],
      focus: "盛產靈石與風流奇遇（易觸發情毒救人與新面孔邂逅）",
      color: "#F687B3"
    },
    {
      id: "demon_abyss",
      name: "幽冥魔淵",
      minRealm: 1,
      risk: "高",
      costMoney: 180,
      preferredSects: [20, 7, 4],
      focus: "兇險萬分但高機率奪得高階法寶，可結識魔域、妖山強者與大能",
      color: "#FC8181"
    },
    {
      id: "astral_sea",
      name: "太虛星海",
      minRealm: 2,
      risk: "極高",
      costMoney: 300,
      preferredSects: [5, 6, 1, 4],
      focus: "極易尋覓神秘靈蛋、突破頓悟，並有機會結緣星機閣、佛子與高階大能",
      color: "#F6E05E"
    }
  ];

  // 20 Xianxia Romance & Cultivation Achievements (手札成就錄)
  app.ACHIEVEMENTS = [
    { id: "first_dual",    name: "初嘗雲雨",   desc: "完成首次親密雙修",                               reward: { money: 300 },        rewardText: "300 靈石" },
    { id: "first_rear",    name: "白錦留紅",   desc: "初次見證或親歷後穴處男膜初破",                   reward: { yang: 2 },           rewardText: "陽氣 +2" },
    { id: "group_3p",      name: "三人成行",   desc: "發起一次 3 人（3P）以上多人合歡共修",             reward: { yang: 2, money: 500 }, rewardText: "陽氣 +2、500 靈石" },
    { id: "group_6p",      name: "六合極樂",   desc: "發起一次滿編 6 人（6P）帳中極樂共修",             reward: { yang: 5, danId: 15, danQty: 2 }, rewardText: "陽氣 +5、送子靈香 ×2" },
    { id: "first_birth",   name: "初為人父",   desc: "迎來第一名親生男嬰誕生",                         reward: { danId: 14, danQty: 2 }, rewardText: "安胎靈丹 ×2" },
    { id: "twins_birth",   name: "雙生奇緣",   desc: "成功孕育並誕下一對雙胞胎男嬰",                   reward: { yang: 4, money: 1500 }, rewardText: "陽氣 +4、1500 靈石" },
    { id: "five_children", name: "開枝散葉",   desc: "膝下累計擁有 5 名以上親生子嗣",                  reward: { yang: 5 },           rewardText: "陽氣 +5" },
    { id: "three_gen",     name: "三代同堂",   desc: "替成年愛子撮合道侶，或以子嗣繼承衣缽延續世代",   reward: { yang: 4, danId: 13, danQty: 1 }, rewardText: "陽氣 +4、延壽丹 ×1" },
    { id: "first_wedding", name: "執子之手",   desc: "與心愛之人結為正室道侶",                         reward: { money: 800 },        rewardText: "800 靈石" },
    { id: "harem_full",    name: "後宮滿堂",   desc: "同時冊封至少 3 位側君道伴",                      reward: { yang: 4 },           rewardText: "陽氣 +4" },
    { id: "buddha_fall",   name: "佛子破戒",   desc: "與大自在殿男修完成一次親密雙修",                 reward: { yang: 4 },           rewardText: "陽氣 +4" },
    { id: "sword_bend",    name: "劍修折腰",   desc: "與萬劍山男修完成一次親密雙修",                   reward: { yang: 3 },           rewardText: "陽氣 +3" },
    { id: "demon_lover",   name: "魔淵共舞",   desc: "與魔域男修完成一次親密雙修",                     reward: { yang: 5 },           rewardText: "陽氣 +5" },
    { id: "sword_spirit",  name: "劍靈化形",   desc: "鑄成並溫養出本命劍靈",                           reward: { money: 2000 },       rewardText: "2000 靈石" },
    { id: "pet_hatch",     name: "龍鳳呈祥",   desc: "孵化並迎來蒼龍龍君或赤鳳鳳君化形",               reward: { money: 2000 },       rewardText: "2000 靈石" },
    { id: "abode_master",  name: "洞府仙主",   desc: "將任一洞府設施升至 Lv.3 以上",                   reward: { money: 1200 },       rewardText: "1200 靈石" },
    { id: "alchemy_pro",   name: "煉丹宗師",   desc: "於洞府累計自主煉成 10 枚以上丹藥",               reward: { danId: 10, danQty: 2 }, rewardText: "洗髓丹 ×2" },
    { id: "realm_explorer",name: "秘境行者",   desc: "完成 5 次定向秘境歷練或宗門懸賞",                reward: { money: 1000, yang: 2 }, rewardText: "1000 靈石、陽氣 +2" },
    { id: "known_30",      name: "廣結仙緣",   desc: "在修真界累積結識 30 位以上男修",                 reward: { money: 1200 },       rewardText: "1200 靈石" },
    { id: "ascension_win", name: "白日飛升",   desc: "成功渡過重重劫難得證大道飛升上界",               reward: { yang: 10 },          rewardText: "陽氣 +10" }
  ];

  // 10-Sect Affinity Perks (3 tiers based on total love sum across living known members of each sect)
  app.SECT_AFFINITY_PERKS = {
    0:  { name: "合歡宗",   thresholds: [80, 200, 360], perkName: "合歡靈犀", vals: [6, 14, 24],  descFn: function (v) { return "全體雙修靈氣轉化效率額外 +" + v + "%"; } },
    1:  { name: "凌霄宗",   thresholds: [80, 200, 360], perkName: "凌霄清氣", vals: [5, 12, 20],  descFn: function (v) { return "主角每日自然修煉速率 +" + v + "%，突破率額外 +" + Math.round(v / 3) + "%"; } },
    2:  { name: "藥王谷",   thresholds: [80, 200, 360], perkName: "岐黃丹訣", vals: [10, 20, 35], descFn: function (v) { return "洞府煉丹雙丹同出率 +" + v + "%，每季致贈珍稀靈草"; } },
    3:  { name: "妙音門",   thresholds: [80, 200, 360], perkName: "清音駐情", vals: [30, 55, 80], descFn: function (v) { return "熟人好感自然衰減減緩 " + v + "%，拜訪與交流額外加好感"; } },
    4:  { name: "萬劍山",   thresholds: [80, 200, 360], perkName: "劍心淬鋒", vals: [8, 18, 30],  descFn: function (v) { return "主角總武力值永久提升 +" + v + "%"; } },
    5:  { name: "星機閣",   thresholds: [80, 200, 360], perkName: "星軌縮地", vals: [8, 16, 25],  descFn: function (v) { return "外出遊歷所需天數縮短 " + v + "%"; } },
    6:  { name: "大自在殿", thresholds: [80, 200, 360], perkName: "金身護劫", vals: [4, 9, 15],   descFn: function (v) { return "大境界渡劫致死風險永久降低 -" + v + "%"; } },
    7:  { name: "十萬大山", thresholds: [80, 200, 360], perkName: "萬獸靈韻", vals: [20, 45, 80], descFn: function (v) { return "靈蛋孵化與洞府靈田成長速率 +" + v + "%"; } },
    8:  { name: "修仙世家", thresholds: [80, 200, 360], perkName: "仙商金脈", vals: [5, 12, 20],  descFn: function (v) { return "坊市購物享 -" + v + "% 折讓，靈脈日產靈石 +" + (v * 2) + "%"; } },
    20: { name: "魔域",     thresholds: [80, 200, 360], perkName: "魔淵威懾", vals: [15, 30, 45], descFn: function (v) { return "戰鬥襲擊所受反傷減少 " + v + "%，宿敵更容易屈服求和"; } }
  };

  // Multi-pool non-repeating romantic & atmospheric xianxia elements (independently recycled when exhausted)
  app.ROMANCE_POOLS = {
    scenes: [
      { id: "sc_boudoir",  name: "紅紗暖帳",     text: "拔步床四角點著暖黃琉璃燈，龍涎沉香嫋嫋繞過素錦屏風，夜露輕叩雕窗，室內微溫旖旎。" },
      { id: "sc_spring",   name: "翠竹靈泉",     text: "半山白玉溫泉霧氣氤氳，月華透過層層翠竹灑落水面，溫熱水波在兩人肩畔漾開細碎銀光。" },
      { id: "sc_boat",     name: "雲江畫舫",     text: "畫舫泊於蘆花深處隨江波微晃，遠岸燈火映入雕窗，艙內梨花靈釀香氣伴著低緩吐息瀰漫。" },
      { id: "sc_sword",    name: "霜月劍閣",     text: "孤峰劍閣月色如霜，昔日凌厲劍氣收斂成柔和清風，寒玉榻上卻被兩具滾燙身軀暖得發熱。" },
      { id: "sc_temple",   name: "古剎禪房",     text: "白蓮青銅燈在幽靜禪院搖曳微光，檀香清苦與凡塵溫熱交織，玉質念珠靜靜滑落錦褥邊。" },
      { id: "sc_star",     name: "太虛星台",     text: "高閣穹頂周天星盤緩緩流轉，細碎星輝灑落眼睫與鎖骨，萬籟俱寂間唯聞彼此急促心跳。" },
      { id: "sc_rain",     name: "雨夜客棧",     text: "山鎮驟雨敲打青瓦，窗外雷聲陣陣，燭火昏黃的小室裡衣衫半解，唯有彼此體溫最為真實。" },
      { id: "sc_peach",    name: "桃林雲亭",     text: "萬樹桃花隨晚風紛飛如雪，靈陣隔絕塵囂的亭台軟榻上，落英沾染墨髮與衣襟，清甜醉人。" },
      { id: "sc_snow",     name: "雪夜暖爐",     text: "峰頂飛雪壓枝，洞府內炭爐靈火劈啪作響，厚軟狐裘錦被中兩人相擁取暖，呼吸交融。" },
      { id: "sc_bamboo",   name: "竹海茶軒",     text: "無邊翠竹隨山風沙沙低語，茶煙未散的竹軒內玉壺傾倒，清苦茶香染上了曖昧微熱的甜意。" },
      { id: "sc_lotus",    name: "蓮池水榭",     text: "夏夜碧蓮田田、螢火點點掠過水面，水榭垂下重重輕紗，晚風送來陣陣幽蘭與蓮香。" },
      { id: "sc_secret",   name: "靈脈秘室",     text: "地底聚靈玉室靈霧充沛，四壁符紋流轉柔光，純粹靈氣隨兩人氣機牽引形成周天循環。" }
    ],
    moods: [
      { id: "md_tender",   name: "細水長流溫存", text: "不疾不徐地十指緊扣，唇齒間盡是克制又綿長的憐惜與溫柔試探。" },
      { id: "md_tipsy",    name: "花釀微醺傾訴", text: "數盞百年靈釀入喉令眼尾染上薄紅，平日藏在心底的愛意與脆弱隨著低啞呢喃盡數傾瀉。" },
      { id: "md_spar",     name: "切磋擦出火花", text: "方才過招的餘熱尚未散去，掌心抵著胸膛感受劇烈心跳，勝負欲悄然轉化為灼熱牽引。" },
      { id: "md_jealous",  name: "醋海翻湧索愛", text: "因思念與酸意交織而格外黏人，低頭埋進頸窩反覆確認自己在對方心中的獨一無二。" },
      { id: "md_reunion",  name: "久別重逢深擁", text: "闊別多日再度相見，千言萬語化作不容抗拒的緊緊相擁，彷彿要將離別的空缺一次填滿。" },
      { id: "md_heal",     name: "療傷渡氣相貼", text: "以溫潤靈氣沿著經脈寸寸安撫，指腹輕拭微汗眉宇，關切與心疼漸漸點燃深情火苗。" },
      { id: "md_music",    name: "琴笛和鳴訴情", text: "一曲清音未絕便已被拉入懷中，未出口的深情盡數融進貼近耳廓的溫熱吐息裡。" },
      { id: "md_hair",     name: "燈下挽髮描眉", text: "親手替對方解下玉冠梳理長髮，指尖偶爾擦過敏感耳垂，激起一陣難以自抑的輕顫。" },
      { id: "md_umbrella", name: "雨中共傘相依", text: "微涼水氣沾濕肩頭衣料，兩人貼得極近共享一柄油紙靈傘，歸房後便再難抑制滿腔悸動。" },
      { id: "md_scroll",   name: "共參古卷耳語", text: "並肩翻閱雙修古籍卻心神漸亂，目光早已自書頁移至對方微微發熱的耳根與唇角。" }
    ],
    conditional: [
      { id: "cd_honeymoon", name: "道侶蜜月之誓", check: "married",   text: "紅綢喜氣猶在眉梢，正室道侶名分已定，每一聲相喚都帶著明媒正娶的踏實與濃情。" },
      { id: "cd_guest",     name: "洞府小住朝夕", check: "guest",     text: "趁著受邀小住靈峰的難得光陰，拋開宗門繁務朝夕相伴，連晨露暮色都顯得格外偏愛。" },
      { id: "cd_break",     name: "破境慶賀共鳴", check: "highRealm", text: "修為精進後靈海澎湃如潮，兩人氣機呼應之間，天地靈氣自發匯聚為璀璨光暈。" },
      { id: "cd_bloodmoon", name: "紅鸞血月天象", check: "bloodMoon", text: "窗外赤月當空、紅鸞星動，天地靈息染上一層迷離暖緋，令彼此情絲格外熾烈難抑。" },
      { id: "cd_pregnant",  name: "有孕胎息溫護", check: "pregnant",  text: "顧念腹中尚在孕育的新生血脈，動作格外輕柔珍重，掌心時時護著暖腹以溫潤靈氣安撫胎息。" }
    ]
  };

  // Multi-cause Self-Sacrifice Rescue scenarios (cycled without repetition)
  app.RESCUE_SCENARIOS = [
    {
      id: "love_poison",
      title: "秘境奇遇 · 情毒危局",
      causeTag: "上古合歡情毒",
      promptText: "身中奇詭上古情毒、雙頰泛起異常潮紅且神志漸迷，仍拼著最後一絲清明勸你速速離去。",
      aftermathNote: "奇毒終在交融渡氣間盡數化散"
    },
    {
      id: "qi_deviation",
      title: "洞府急變 · 靈力暴走",
      causeTag: "破境走火入魔",
      promptText: "衝擊境界時靈力逆流暴走、經脈熾熱如焚瀕臨爆體，唯有以合歡心法陰陽導引方能平復狂暴靈息！",
      aftermathNote: "狂暴靈流經雙修引導終於重歸平穩丹田"
    },
    {
      id: "ice_toxin",
      title: "寒潭深處 · 極陰冰毒",
      causeTag: "千年玄冰寒毒",
      promptText: "遭秘境玄冰妖獸所傷、極陰寒毒直逼心脈，渾身冷如冰霜瑟瑟發抖，急需貼身渡入熾熱元氣驅散寒毒！",
      aftermathNote: "刺骨玄冰寒毒被滾燙靈息寸寸逼出體外"
    },
    {
      id: "illusion_mist",
      title: "古陣迷霧 · 心魔幻境",
      causeTag: "太古紅塵心魔陣",
      promptText: "誤陷上古紅塵心魔大陣之中，七情翻湧、雙眸染滿迷離霧氣，再不以同源靈息相合喚醒神識恐將永墜心魔！",
      aftermathNote: "心魔霧陣隨兩人靈息圓融瞬間瓦解"
    }
  ];

  // Dynamic Annual World Eras (changes world-wide rhythm every 1-2 years)
  app.WORLD_ERAS = {
    normal:         { id: "normal",         name: "仙界安瀾",     color: "#C8D6E5", desc: "天地靈氣平穩流轉，各宗按部就班修行歷練。" },
    spirit_tide:    { id: "spirit_tide",    name: "百年靈氣潮汐", color: "#68D391", desc: "地脈仙泉大開，全修仙界每日自然修煉速率 +35%！" },
    blood_moon:     { id: "blood_moon",     name: "紅鸞血月天象", color: "#F687B3", desc: "紅鸞星動情絲沸騰，雙修默契增幅 +50%，親密內射受孕機率升至 22%！" },
    flower_banquet: { id: "flower_banquet", name: "合歡花朝盛會", color: "#F6AD55", desc: "十方俊傑齊赴花朝夜宴，結緣與好感增幅大幅提升！" },
    demon_tide:     { id: "demon_tide",     name: "魔潮湧動之年", color: "#FC8181", desc: "魔域異動頻頻，通緝魔修賞格翻倍，正道除魔名望大增！" }
  };

  // 10-Sect Exclusive Grand Festivals (unlocked when sect affinity tier >= 1, or Hehuan default)
  app.SECT_FESTIVALS = {
    0:  { id: 0,  name: "合歡宗 · 月下百花夜宴",   desc: "漫山桃花燈火璀璨，合歡宗廣邀群修共賞夜櫻、交流雙修心法與情緣雅趣。",       rewardTag: "艷名與好感大增",   rewardType: "allure" },
    1:  { id: 1,  name: "凌霄宗 · 正道問心法會",   desc: "凌霄主峰鐘鳴九響，掌門與諸峰長老登壇演道，闡述天人合一與破境心法。",       rewardTag: "靈氣與突破率",     rewardType: "exp" },
    2:  { id: 2,  name: "藥王谷 · 百草煉丹大比",   desc: "藥香瀰漫十里山谷，丹修齊聚開爐比拼火候，勝出者可獲珍稀靈草與丹藥。",       rewardTag: "高階靈草與丹藥",   rewardType: "alchemy" },
    3:  { id: 3,  name: "妙音門 · 霓裳琴笛雅會",   desc: "月夜清溪舟楫相連，琴音笛韻交織繞梁，最易結交各派風雅名士與知音。",         rewardTag: "結緣與好感大增",   rewardType: "social" },
    4:  { id: 4,  name: "萬劍山 · 劍塚開鋒問劍",   desc: "萬柄古劍齊鳴震徹雲霄，劍修登台試劍悟道，並有機會尋得稀世鑄劍靈材。",       rewardTag: "鑄劍靈材與頓悟",   rewardType: "sword" },
    5:  { id: 5,  name: "星機閣 · 周天星盤大典",   desc: "穹頂星陣流轉推演天機，參與觀星者可得辟雷護符與命理啟示。",                 rewardTag: "辟雷符與突破率",   rewardType: "star" },
    6:  { id: 6,  name: "大自在殿 · 白蓮論禪會",   desc: "古剎白蓮盛放、檀香清遠，與高僧佛子對坐論禪可穩固道心、減輕天劫兇險。",     rewardTag: "渡劫護心與清譽",   rewardType: "buddha" },
    7:  { id: 7,  name: "十萬大山 · 萬妖靈山祭",   desc: "萬妖群聚靈潭慶賀化形盛典，靈果佳釀堆山，攜靈蛋或妖修摯友同赴收穫尤豐。",   rewardTag: "靈蛋與高階靈草",   rewardType: "yao" },
    8:  { id: 8,  name: "修仙世家 · 百寶家宴拍賣", desc: "修真望族豪擲千金擺下流水仙宴，私藏秘寶低價流通，賓客皆滿載而歸。",         rewardTag: "靈石與高階法寶",   rewardType: "wealth" },
    20: { id: 20, name: "魔域 · 幽冥血海演武",     desc: "血海赤焰衝天，魔域群雄以武論尊，敢登台亮劍者將奪得戰利仙寶與魔威。",       rewardTag: "高階法寶與陽氣",   rewardType: "demon" }
  };

  // Interactive Dao-Heart philosophical riddles for ancient altar journey encounters
  app.DAO_RIDDLES = [
    {
      q: "古壇金紋浮現問道之題：「紅塵七情與無上大道，孰重孰輕？」",
      opts: [
        { label: "情道本一體，以真情煉心方能見天地本真", lvup: 7, rep: "allure",   note: "古碑綻放暖光，讚你契合有情大道！" },
        { label: "道心如磐石，萬念歸一而不為外物所動",   lvup: 6, rep: "righteous",note: "清冽仙音迴盪，道台賜下澄明靈氣！" },
        { label: "強者即天道，順心而為不拘世俗規條",     lvup: 5, rep: "demonic",  note: "古陣轟鳴共振，體內真元澎湃激盪！" }
      ]
    },
    {
      q: "石壁刻字問心：「若遇絕境天劫將臨，修士最當憑恃何物？」",
      opts: [
        { label: "憑平日千錘百鍊之根基與不屈劍骨",       lvup: 7, rep: "righteous",note: "石壁劍紋亮起，助你淬鍊根基！" },
        { label: "憑生死相託之摯愛道侶並肩護法",         lvup: 6, rep: "allure",   note: "靈光照徹丹田，情絲化作護心蓮華！" },
        { label: "憑萬全籌謀、秘寶靈丹與果斷決心",       lvup: 5, rep: "demonic",  note: "陣眼吐出精純靈流，修為穩步精進！" }
      ]
    },
    {
      q: "青蓮玉座傳來悠遠神念：「修仙千載，所求長生究竟為何？」",
      opts: [
        { label: "求與心愛之人長相廝守、共看山河萬年",   lvup: 7, rep: "allure",   note: "玉座蓮花盛放，賜福情緣與破境機緣！" },
        { label: "求護佑蒼生仙門、名垂修真青史",         lvup: 6, rep: "righteous",note: "清正靈輝灌頂，道心圓融無瑕！" },
        { label: "求超脫輪迴樊籠、登臨絕頂逍遙自在",     lvup: 6, rep: "demonic",  note: "罡風捲起靈潮，突破瓶頸隱隱鬆動！" }
      ]
    }
  ];

  // Format large numbers cleanly
  app.formatNum = function (n) {
    if (n === undefined || n === null || isNaN(n)) return "0";
    var abs = Math.abs(n);
    if (abs >= 100000000) return (n / 100000000).toFixed(2) + "億";
    if (abs >= 100000) return (n / 10000).toFixed(1) + "萬";
    return Math.floor(n).toString();
  };
})(window.XianApp);
