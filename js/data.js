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

  // Major cultivation realms (0..9) with grounded xianxia progression pacing & late-realm bottleneck scaling (v81)
  app.REALMS = [
    { id: 0, name: "練氣", color: "#C8D6E5", stages: 10, baseAge: 100,   baseAtk: 100,       baseExp: 1800,      baseExp1: 1500,     realmDays: 185,  lvupRate: 50, deathRate: 0,  yangYield: 1,  yangLvupCost: 1 },
    { id: 1, name: "築基", color: "#68D391", stages: 4,  baseAge: 250,   baseAtk: 600,       baseExp: 13500,     baseExp1: 5000,     realmDays: 390,  lvupRate: 36, deathRate: 0,  yangYield: 2,  yangLvupCost: 1 },
    { id: 2, name: "金丹", color: "#4FD1C5", stages: 4,  baseAge: 500,   baseAtk: 3500,      baseExp: 64000,     baseExp1: 16000,    realmDays: 720,  lvupRate: 25, deathRate: 0,  yangYield: 4,  yangLvupCost: 2 },
    { id: 3, name: "元嬰", color: "#63B3ED", stages: 4,  baseAge: 1000,  baseAtk: 18000,     baseExp: 260000,    baseExp1: 48000,    realmDays: 1200, lvupRate: 17, deathRate: 0,  yangYield: 7,  yangLvupCost: 2 },
    { id: 4, name: "出竅", color: "#9F7AEA", stages: 4,  baseAge: 1800,  baseAtk: 80000,     baseExp: 920000,    baseExp1: 130000,   realmDays: 1850, lvupRate: 12, deathRate: 3,  yangYield: 11, yangLvupCost: 3 },
    { id: 5, name: "分神", color: "#D69E2E", stages: 4,  baseAge: 3000,  baseAtk: 320000,    baseExp: 2900000,   baseExp1: 350000,   realmDays: 2700, lvupRate: 8,  deathRate: 8,  yangYield: 16, yangLvupCost: 3 },
    { id: 6, name: "合體", color: "#ED8936", stages: 4,  baseAge: 5000,  baseAtk: 1200000,   baseExp: 8800000,   baseExp1: 900000,   realmDays: 3900, lvupRate: 5,  deathRate: 16, yangYield: 22, yangLvupCost: 5 },
    { id: 7, name: "渡劫", color: "#F56565", stages: 4,  baseAge: 8000,  baseAtk: 4500000,   baseExp: 26000000,  baseExp1: 2400000,  realmDays: 5500, lvupRate: 3,  deathRate: 28, yangYield: 30, yangLvupCost: 5 },
    { id: 8, name: "大乘", color: "#F6AD55", stages: 4,  baseAge: 15000, baseAtk: 16000000,  baseExp: 72000000,  baseExp1: 6000000,  realmDays: 7800, lvupRate: 2,  deathRate: 42, yangYield: 45, yangLvupCost: 8 },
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

  // 10 Sects / Factions mirroring APK fami0..8 + fami20 (complete 0->1->2->3 rank ladders for all formal sects!)
  app.SECTS = {
    0:  { id: 0,  name: "合歡宗",   type: "法修", yangBonus: 0, act1Days: 14, feelNeed: 25, desc: "以雙修采補之法聞名於世的風流仙宗，門中盡是絕色男修。", jobs: { 0: "弟子", 1: "長老", 2: "護法長老", 3: "宗主" }, portraitKey: "sect_hehuan", accent: "#E07A9A" },
    1:  { id: 1,  name: "凌霄宗",   type: "法修", yangBonus: 2, act1Days: 22, feelNeed: 45, desc: "天下正道領袖，道風清正，門下修士多守禮克己。", jobs: { 0: "弟子", 1: "長老", 2: "峰主", 3: "掌門" }, portraitKey: "sect_lingxiao", accent: "#7CB9E8" },
    2:  { id: 2,  name: "藥王谷",   type: "丹修", yangBonus: 1, act1Days: 18, feelNeed: 35, desc: "精通岐黃丹道之宗，谷中醫修溫潤如玉，卻也常拉人試藥。", jobs: { 0: "弟子", 1: "長老", 2: "丹堂首座", 3: "谷主" }, portraitKey: "sect_yaowang", accent: "#68D391" },
    3:  { id: 3,  name: "妙音門",   type: "音修", yangBonus: 1, act1Days: 18, feelNeed: 35, desc: "以琴笛音律入道的風雅仙門，一曲可懾心魄亦可牽情絲。", jobs: { 0: "弟子", 1: "長老", 2: "護法音主", 3: "門主" }, portraitKey: "sect_miaoyin", accent: "#B794F4" },
    4:  { id: 4,  name: "萬劍山",   type: "劍修", yangBonus: 3, act1Days: 26, feelNeed: 55, desc: "天下劍修聖地，人皆清冷孤傲，心中唯劍，然一旦動情便至死不渝。", jobs: { 0: "弟子", 1: "長老", 2: "峰主", 3: "掌門", 4: "劍尊" }, portraitKey: "sect_wanjian", accent: "#A0AEC0" },
    5:  { id: 5,  name: "星機閣",   type: "符修", yangBonus: 2, act1Days: 24, feelNeed: 50, desc: "擅長觀星卜卦與符篆陣法，凡事皆依卦象行事，心思莫測。", jobs: { 0: "弟子", 1: "長老", 2: "首席星官", 3: "閣主" }, portraitKey: "sect_xingji", accent: "#63B3ED" },
    6:  { id: 6,  name: "大自在殿", type: "佛修", yangBonus: 5, act1Days: 32, feelNeed: 70, desc: "紅塵清修的古剎佛宗，高僧佛子皆具殊勝金身，破戒元陽尤為珍貴。", jobs: { 0: "弟子", 1: "長老", 2: "護法首座", 3: "住持", 4: "佛子" }, portraitKey: "sect_fozi", accent: "#F6E05E" },
    7:  { id: 7,  name: "十萬大山", type: "妖修", yangBonus: 3, act1Days: 20, feelNeed: 40, desc: "萬妖聚居之靈山，化形妖修直率野性，需心法達30級方可與之雙修。", jobs: { 0: "住民", 1: "長老", 2: "族長", 3: "妖王" }, portraitKey: "sect_yaoxiu", accent: "#4FD1C5", skill0Req: 30 },
    8:  { id: 8,  name: "修仙世家", type: "法修", yangBonus: 1, act1Days: 18, feelNeed: 38, desc: "底蘊深厚的修真望族，府中貴公子出手闊綽、風流倜儻。", jobs: { 0: "子弟", 1: "長老", 2: "大長老", 3: "家主" }, portraitKey: "sect_shijia", accent: "#F6AD55" },
    9:  { id: 9,  name: "散修",     type: "散修", yangBonus: 1, act1Days: 16, feelNeed: 32, desc: "不隸屬任何仙門的江湖游方修士，行蹤飄忽、見多識廣，其中既有寒門苦修，亦不乏奇遇之輩。", jobs: { 0: "游方散修", 1: "散修客卿", 2: "散修宿老" }, portraitKey: "sect_sanxiu", accent: "#CBD5E0" },
    20: { id: 20, name: "魔域",     type: "魔修", yangBonus: 4, act1Days: 25, feelNeed: 55, desc: "幽冥血海之畔的魔道疆土，魔修桀驁危險，需心法達60級方可雙修。", jobs: { 0: "魔人", 1: "魔將", 2: "城主", 3: "魔皇" }, portraitKey: "sect_moyu", accent: "#FC8181", skill0Req: 60 }
  };

  app.SECT_LIST = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 20];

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

  app.createRandomEquipment = function (gradeHint, opts) {
    opts = opts || {};
    var grade = typeof gradeHint === "number"
      ? Math.max(0, Math.min(7, gradeHint))
      : Math.min(7, Math.floor(Math.pow(Math.random(), 2.2) * 8));
    var eqObj;
    if (grade === 7 && Math.random() < 0.45 && !opts.setId) {
      var leg = app.LEGENDARY_EQUIPS[Math.floor(Math.random() * app.LEGENDARY_EQUIPS.length)];
      eqObj = {
        uid: "eq_" + Date.now() + "_" + Math.floor(Math.random() * 100000),
        name: leg.name,
        slot: leg.slot,
        grade: 7,
        effectType: leg.effectType,
        value: leg.value,
        price: 18000
      };
    } else {
      var slotObj = app.EQUIP_SLOTS[Math.floor(Math.random() * app.EQUIP_SLOTS.length)];
      var prefix = app.EQUIP_PREFIXES[Math.floor(Math.random() * app.EQUIP_PREFIXES.length)];
      var suffix = slotObj.suffixes[Math.floor(Math.random() * slotObj.suffixes.length)];
      var gradeObj = app.EQUIP_GRADES[grade];
      var effects = ["expPct", "atkPct", "lvupAdd", "deathSub", "journeyPct"];
      var eff = effects[Math.floor(Math.random() * effects.length)];
      var val = eff === "lvupAdd" || eff === "deathSub"
        ? Math.max(1, Math.round(1 + grade * 1.4))
        : Math.max(3, Math.round(3 + grade * 4.5 + Math.random() * 3));
      eqObj = {
        uid: "eq_" + Date.now() + "_" + Math.floor(Math.random() * 100000),
        name: prefix + suffix,
        slot: slotObj.id,
        grade: grade,
        effectType: eff,
        value: val,
        price: gradeObj.price
      };
    }
    // v37: Roll Ancient Relic Set Seal on Grade 3+ equipment (or when opts.setId is explicitly requested)
    if (app.ARTIFACT_SETS) {
      var setKeys = Object.keys(app.ARTIFACT_SETS);
      var setRollChance = grade >= 5 ? 0.38 : (grade >= 3 ? 0.22 : 0);
      var chosenSetId = (opts.setId && app.ARTIFACT_SETS[opts.setId])
        ? opts.setId
        : ((setRollChance > 0 && Math.random() < setRollChance) ? setKeys[Math.floor(Math.random() * setKeys.length)] : null);
      if (chosenSetId) {
        var setCfg = app.ARTIFACT_SETS[chosenSetId];
        eqObj.setId = chosenSetId;
        eqObj.setName = setCfg.shortName;
        if (eqObj.name.indexOf("【") === -1) eqObj.name = "【" + setCfg.shortName + "】" + eqObj.name;
      }
    }
    return eqObj;
  };

  // Intimate dual-cultivation styles & props (includes random option resolved at runtime)
  app.INTIMATE_STYLES = [
    { id: "random",       name: "隨機情趣道具", short: "隨機", desc: "由天意隨機抽選本場情趣或助興道具，每次共赴雲雨皆有驚喜" },
    { id: "tender",       name: "溫柔纏綿",     short: "溫柔", desc: "細水長流、唇舌溫存，好感額外 +3" },
    { id: "dominant",     name: "強勢霸道",     short: "強勢", desc: "扣腕壓制、深抵掠奪，獨佔欲額外 +6" },
    { id: "prop_rope",    name: "赤色捆仙紅繩", short: "紅繩", desc: "靈絲縛腕束腰，感官倍增，獨佔欲 +4、好感 +2" },
    { id: "prop_jade",    name: "溫熱靈玉勢",   short: "靈玉", desc: "先以暖玉器探入開拓溫潤，雙修靈氣反哺 +15%" },
    { id: "prop_incense", name: "合歡迷情香",   short: "迷香", desc: "焚起合歡奇香沉淪欲海，雙修默契額外 +6" }
  ];

  // Cave Abode upgrade tiers (v81: 10 facilities x Lv.1..10 with Spirit Dust requirements for Lv.6..10)
  app.ABODE_MAX_LV = 10;
  app.ABODE_UPGRADES = {
    spiritVein: {
      lvKey: "spiritVeinLv",
      name: "聚靈仙脈",
      desc: "引動地脈靈氣凝聚靈石，每日自動產出靈石收益。",
      costs:      [0, 900, 2600, 6800, 16000, 36000, 72000, 135000, 240000, 420000],
      dustCosts:  [0, 0,   0,    0,    0,     2,     4,     7,      12,     18],
      dailyMoney: [8, 22,  56,   130,  290,   580,   1050,  1850,   3100,   5000]
    },
    garden: {
      lvKey: "gardenLv",
      name: "靈藥仙田",
      desc: "洞府後山開闢靈土藥圃，定期自動收成各階靈草供煉丹或服用。",
      costs:       [0, 1000, 2900, 7600, 18000, 40000, 80000, 150000, 260000, 450000],
      dustCosts:   [0, 0,    0,    0,    0,     2,     4,     7,      12,     18],
      harvestDays: [12, 10,  8,    7,    6,     5,     4,     4,      3,      3],
      herbMaxIdx:  [1,  2,   3,    4,    5,     6,     6,     7,      7,      7],
      harvestQty:  [1,  1,   1,    2,    2,     2,     3,     3,      4,      5]
    },
    furnace: {
      lvKey: "furnaceLv",
      name: "九轉丹爐",
      desc: "解鎖高階仙丹自主煉製，並大幅提升煉丹「雙丹同出」機率與成丹品質。",
      costs:            [0, 1100, 3200, 8200, 19500, 42000, 85000, 160000, 280000, 480000],
      dustCosts:        [0, 0,    0,    0,    0,     2,     5,     8,      13,     20],
      bonusYieldChance: [0.05, 0.14, 0.24, 0.36, 0.48, 0.58, 0.68, 0.78, 0.86, 0.94]
    },
    jadeBed: {
      lvKey: "jadeBedLv",
      name: "紅紗暖玉榻",
      desc: "洞府秘閣以千年暖玉雕琢的雙修玉榻，提升雙修靈氣轉化效率與雙方默契累積。",
      costs:        [0, 1050, 3000, 7800, 18500, 40000, 80000, 150000, 265000, 460000],
      dustCosts:    [0, 0,    0,    0,    0,     2,     4,     7,      12,     18],
      dualBonusPct: [0, 8,    16,   25,   35,    46,    58,    72,     88,     105],
      sdayBonus:    [0, 1,    2,    3,    4,     5,     6,     7,      9,      11]
    },
    hotSpring: {
      lvKey: "hotSpringLv",
      name: "白玉靈溫泉池",
      desc: "引山脈地熱靈泉入府，洞府雅宴獲得更多好感，並緩和撞破修羅場時的衝突反傷。",
      costs:            [0, 950, 2800, 7200, 17500, 38000, 76000, 142000, 250000, 430000],
      dustCosts:        [0, 0,   0,    0,    0,     2,     4,     7,      12,     18],
      banquetLoveBonus: [0, 2,   3,    5,    7,     9,     11,    13,     16,     20],
      shurabaMitPct:    [0, 10,  20,   30,   42,    52,    62,    72,     82,     90]
    },
    studyPavilion: {
      lvKey: "studyPavilionLv",
      name: "聚靈藏書亭",
      desc: "匯集九州劍譜丹經的育才靈亭，加速常駐洞府的愛子、愛孫與徒弟每日修煉速率。",
      costs:      [0, 900, 2700, 7000, 17000, 36000, 72000, 136000, 240000, 420000],
      dustCosts:  [0, 0,   0,    0,    0,     2,     4,     7,      12,     18],
      heirExpPct: [0, 20,  40,   65,   90,    120,   155,   195,    240,    300]
    },
    arrayAltar: {
      lvKey: "arrayAltarLv",
      name: "聚靈護山陣壇",
      desc: "刻畫先天八卦的護峰大陣壇台，全面強化主角修煉速度、破境悟性與洞府護山防禦。",
      costs:      [0, 1200, 3500, 9000, 21000, 45000, 90000, 170000, 300000, 520000],
      dustCosts:  [0, 0,    0,    0,    0,     3,     5,     9,      14,     22],
      expPct:     [0, 4,    8,    12,   17,    23,    30,    38,     47,     58],
      lvupAdd:    [0, 1,    2,    3,    4,     6,     8,     10,     13,     16],
      raidDefPct: [0, 4,    8,    12,   16,    22,    28,    35,     42,     50]
    },
    forgeFurnace: {
      lvKey: "forgeFurnaceLv",
      name: "煉器神火爐",
      desc: "引地肺真火鍛鑄法寶的神兵爐台，提升主角法寶戰力底蘊與鍛造通靈生紋機率。",
      costs:         [0, 1150, 3400, 8800, 20500, 44000, 88000, 165000, 290000, 500000],
      dustCosts:     [0, 0,    0,    0,    0,     3,     5,     9,      14,     22],
      atkPct:        [0, 4,    8,    13,   18,    25,    33,    42,     52,     65],
      spiritMarkAdd: [0, 3,    6,    9,    12,    16,    20,    25,     30,     36]
    },
    beastPavilion: {
      lvKey: "beastPavilionLv",
      name: "靈獸靈禽苑",
      desc: "棲息珍禽異獸與契約靈伴的青木靈苑，大幅加速化形靈伴修煉，並於每月自動聚斂器魂石。",
      costs:        [0, 1000, 2900, 7500, 18000, 39000, 78000, 148000, 260000, 450000],
      dustCosts:    [0, 0,    0,    0,    0,     2,     4,     8,      13,     20],
      spiritExpPct: [0, 15,   30,   50,   70,    95,    120,   150,    185,    220],
      monthlyDust:  [0, 0,    1,    1,    2,     2,     3,     4,      5,      7]
    },
    treasuryVault: {
      lvKey: "treasuryVaultLv",
      name: "萬寶藏珍閣",
      desc: "匯聚四海財氣與天材地寶的私庫秘閣，倍增聚靈仙脈每日收益並溫潤後院道侶和諧度。",
      costs:          [0, 1100, 3200, 8400, 19500, 42000, 84000, 158000, 275000, 470000],
      dustCosts:      [0, 0,    0,    0,    0,     2,     4,     8,      13,     20],
      veinBonusPct:   [0, 8,    16,   25,   36,    48,    62,    78,     96,     120],
      monthlyHarmony: [0, 1,    1,    2,    2,     3,     4,     5,      6,      8]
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
    { id: 14, danId: 9,  minFurnace: 5, money: 2000, herbs: [{ id: 7, qty: 4 }] },
    { id: 15, danId: 11, minFurnace: 3, money: 260,  herbs: [{ id: 3, qty: 2 }, { id: 4, qty: 2 }] },
    { id: 16, danId: 12, minFurnace: 5, money: 1600, herbs: [{ id: 6, qty: 3 }, { id: 7, qty: 3 }] }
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
    { id: "dungeon",    name: "禁室秘窟",     desc: "長明緋燈搖曳、鎖靈陣紋映照偏執執念的深室" },
    { id: "ice_lotus",     name: "萬年冰蓮泉",   desc: "【元嬰期解鎖】寒玉冰蓮綻放、冰火肌膚交融（雙修效率 +10% · 順勢清丹毒 -8）", dualBonusPct: 10, detoxAmt: 8, minRealm: 3, unlockHint: "需修至元嬰期以上解鎖" },
    { id: "bamboo_sword",  name: "古劍閣竹林",   desc: "【金丹期或鑄劍解鎖】月夜翠竹沙沙作響、清冽露水與劍意相纏（好感額外 +2 · 道心 +1）", loveAdd: 2, daoWillAdd: 1, minRealm: 2, needSwordOrRealm: true, unlockHint: "需金丹期或已鑄成本命神劍" },
    { id: "jade_star_sea", name: "九天瑤池星海", desc: "【飛升仙域或紅塵道果≥2層解鎖】無垠星海雲霧為榻、仙霞漫天（雙修效率 +18% · 默契大增）", dualBonusPct: 18, sdayBonus: 6, needImmortalOrFruits: true, unlockHint: "需飛升太虛仙域或凝聚紅塵道果 ≥ 2 層" }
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
    },
    {
      id: "frost_lotus_tomb",
      name: "玄冰瑤池秘境",
      minRealm: 1,
      risk: "中高",
      costMoney: 140,
      preferredSects: [1, 2, 6, 3],
      focus: "古修冰宮與溫熱寒泉並存，盛產洗髓與安胎靈丹、高階靈草，攜伴易觸發寒潭溫養雙修",
      color: "#63B3ED"
    },
    {
      id: "dragon_phoenix_ruin",
      name: "龍鳳古墟遺址",
      minRealm: 3,
      risk: "極高",
      costMoney: 420,
      preferredSects: [7, 4, 20, 8],
      focus: "太古真靈與人族劍聖古戰場，可奪天啟靈紋神兵、大量器魂石與靈伴淬體真血",
      color: "#F6AD55"
    },
    {
      id: "chaos_void_rift",
      name: "太初鴻蒙秘境",
      minRealm: 5,
      risk: "絕險",
      costMoney: 680,
      preferredSects: [5, 1, 6, 4, 20],
      focus: "千年一現的煉虛級混沌裂隙！直指渡劫飛昇無上機緣（辟雷符、天階靈紋重寶與上古秘鑰）",
      color: "#D6BCFA"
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
    { id: "ascension_win", name: "白日飛升",   desc: "成功渡過重重劫難得證大道飛升上界",               reward: { yang: 10 },          rewardText: "陽氣 +10" },
    { id: "find_master",   name: "拜入名師",   desc: "成功向修真界高階前輩或長老行禮拜師入門",         reward: { money: 600, yang: 2 }, rewardText: "600 靈石、陽氣 +2" },
    { id: "custom_sect",   name: "開山立派",   desc: "創立屬於自己的仙道宗門並成為開山宗主",           reward: { money: 2500, yang: 4 }, rewardText: "2500 靈石、陽氣 +4" },
    { id: "tower_5",       name: "試煉五重",   desc: "在九霄試煉塔連克前五重守關強敵",                 reward: { money: 1600, yang: 3 }, rewardText: "1600 靈石、陽氣 +3" },
    { id: "tower_9",       name: "登頂九霄",   desc: "徹底攻克九霄試煉塔第九重太虛闕",                 reward: { money: 5000, yang: 8 }, rewardText: "5000 靈石、陽氣 +8" },
    { id: "rescue_hero",   name: "千里救美",   desc: "於 30 日限時急援中成功破陣救出遭擄親友",         reward: { money: 1400, yang: 3 }, rewardText: "1400 靈石、陽氣 +3" },
    { id: "clear_demon",   name: "慧劍斬魔",   desc: "於心魔幻境中憑道心斬滅心魔或淨化魔染",           reward: { money: 900, yang: 2 },  rewardText: "900 靈石、陽氣 +2" },
    { id: "realm_3stage",  name: "秘境探幽",   desc: "完成一次三層互動式秘境探索滿載而歸",             reward: { money: 800, yang: 1 },  rewardText: "800 靈石、陽氣 +1" },
    { id: "steal_lover",   name: "橫刀奪愛",   desc: "成功拆散他人道侶或大鬧婚典搶親得手",             reward: { money: 1200, yang: 4 }, rewardText: "1200 靈石、陽氣 +4" },
    { id: "secret_cabinet",      name: "紅塵秘閣",   desc: "收藏至少 4 款紅塵秘閣仙家情趣靈器",              reward: { money: 1500, yang: 3 }, rewardText: "1500 靈石、陽氣 +3" },
    { id: "tourney_champ",       name: "九州魁首",   desc: "於三輪實戰九州宗門大比連戰奪得冠軍",             reward: { money: 2200, yang: 5 }, rewardText: "2200 靈石、陽氣 +5" },
    { id: "zone_master_1",       name: "靈軀初綻",   desc: "主角任一敏感帶開發達 90 昇華為「極樂名器」",       reward: { money: 1200, elixirId: "hehuan_incense", elixirQty: 2 }, rewardText: "1200 靈石、九轉合歡催情散 ×2" },
    { id: "zone_master_all",     name: "渾身名器",   desc: "主角全部 5 處敏感帶皆開發達 60「敏感濕軟」以上",    reward: { yang: 4, money: 2500 }, rewardText: "陽氣 +4、2500 靈石" },
    { id: "carnal_mark_engrave", name: "小腹仙紋",   desc: "主角於小腹丹田成功烙印任一款「合歡靈紋」",         reward: { money: 1000, elixirId: "jade_lube", elixirQty: 2 }, rewardText: "1000 靈石、冰火潤穴靈膏 ×2" },
    { id: "emperor_mark_crown",  name: "極樂無雙",   desc: "主角成功烙印最高階「極樂無雙仙紋」",              reward: { yang: 5, elixirId: "lock_essence", elixirQty: 2 }, rewardText: "陽氣 +5、鎖精固元仙露 ×2" },
    { id: "secret_cabinet_full", name: "秘閣大藏家", desc: "集齊全部 12 款紅塵秘閣仙家情趣靈器",              reward: { yang: 6, money: 4000 }, rewardText: "陽氣 +6、4000 靈石" },
    { id: "cauldron_tamer",      name: "馴鼎宗師",   desc: "完成至少 3 次靜室爐鼎深度調教課程",               reward: { money: 1800, elixirId: "lactation_dew", elixirQty: 2 }, rewardText: "1800 靈石、靈泉催乳玉露 ×2" },
    { id: "sensual_legend",      name: "紅塵風月客", desc: "累計歷經 3 次紅塵秘閣風月奇遇或後宮偷歡夜事",      reward: { yang: 3, elixirId: "drunk_flower_wine", elixirQty: 2 }, rewardText: "陽氣 +3、百媚醉仙春釀 ×2" },
    { id: "dual_30",             name: "百花叢中過", desc: "累計完成 30 次以上親密雙修或多人合歡共修",         reward: { yang: 5, money: 3000 }, rewardText: "陽氣 +5、3000 靈石" },
    { id: "dao_heart_free",      name: "斬枷自在",   desc: "道心境階踏入最高境界「逆天自在」，初窺絕對自由",    reward: { yang: 3, money: 1800, ageBonus: 25 }, rewardText: "陽氣 +3、1800 靈石、壽元 +25 年" },
    { id: "dark_forest_master",  name: "暗林老狐",   desc: "在資源稀缺的修仙世界成功施展「仙途算計」達 3 次",   reward: { money: 1500, realmKeys: 2, dust: 4 }, rewardText: "1500 靈石、上古秘鑰 ×2、器魂石 +4" },
    { id: "cheat_death_once",    name: "向天奪壽",   desc: "完成燃燒壽元衝關、古窟奪壽或如期償清天道血契",      reward: { money: 1200, danId: 13, danQty: 1 }, rewardText: "1200 靈石、仙靈延壽丹 ×1" },
    { id: "story_cg_collector",  name: "浮世仙途卷", desc: "收錄或鑑賞全部 12 張原創修仙劇情 CG 畫卷",         reward: { yang: 3, money: 1600 }, rewardText: "陽氣 +3、1600 靈石" },
    { id: "sect_sovereign",      name: "登臨宗首",   desc: "憑宗門晉升大典、問劍奪權或開山立派榮登一宗之主大位", reward: { yang: 3, money: 2200 }, rewardText: "陽氣 +3、2200 靈石" },
    { id: "grand_lineage",       name: "薪火相傳",   desc: "完成一次「青出於藍」出師大典，且親手將座下弟子培養出師", reward: { money: 1800, dust: 5 }, rewardText: "1800 靈石、器魂石 +5" },
    { id: "tribunal_arbiter",    name: "執法鐵面",   desc: "身居核心長老或宗主高位，於執法堂親自主持審判達 3 次", reward: { money: 1600, dust: 4 }, rewardText: "1600 靈石、器魂石 +4" },
    { id: "calamity_savior",     name: "護宗砥柱",   desc: "於長生劫難或宗門浩劫中親祭護山大陣浴血護宗力挽狂瀾", reward: { yang: 2, money: 2600 }, rewardText: "陽氣 +2、2600 靈石" },
    { id: "disciple_dynasty",    name: "桃李成林",   desc: "累計遣派座下親傳弟子代師執務或下山歷練達 5 次", reward: { money: 1500, dust: 3 }, rewardText: "1500 靈石、器魂石 +3" },
    { id: "lineage_legacy",      name: "薪火長傳",   desc: "於輪迴繼承中承接先親師門故舊遺澤，延續不朽仙脈", reward: { yang: 2, money: 1800 }, rewardText: "陽氣 +2、1800 靈石" },
    { id: "auction_predator",    name: "懷璧奪寶",   desc: "於拍賣散場護寶反殺或暗林截胡肥羊中全身而退並奪得戰利", reward: { money: 1800, dust: 4 }, rewardText: "1800 靈石、器魂石 +4" },
    { id: "soul_vanquisher",     name: "斬滅奪舍",   desc: "於古修遺府深處力抗上古殘魂奪舍並反噬煉化老怪傳承", reward: { yang: 2, money: 2200, realmKeys: 1 }, rewardText: "陽氣 +2、2200 靈石、上古秘鑰 ×1" },
    { id: "sword_soul_eternal",  name: "人劍合一",   desc: "以神識溫養本命劍靈劍魄至極境 Lv.5，神魂永世相連", reward: { yang: 3, dust: 6 }, rewardText: "陽氣 +3、器魂石 +6" },
    { id: "ally_vanguard",       name: "生死護道",   desc: "召喚道侶、恩師、本命劍靈或門徒千里馳援退敵或代擊仇敵達 2 次", reward: { money: 1600, dust: 3 }, rewardText: "1600 靈石、器魂石 +3" },
    { id: "thunder_forged_body", name: "雷劫淬體",   desc: "於大境界渡劫中引九霄神雷入體淬煉並成功破境，鑄就雷體", reward: { yang: 2, money: 1800 }, rewardText: "陽氣 +2、1800 靈石" },
    { id: "kyushu_tycoon",       name: "九州靈商",   desc: "透過九州商會拋售或仙坊奇珍寄賣累計商道進帳達 8,000 靈石", reward: { money: 2200, dust: 4 }, rewardText: "2200 靈石、器魂石 +4" },
    { id: "patriarch_scripture", name: "開宗道統",   desc: "將自創本命絕學融合宗門絕學或推演至地階以上並刻玉傳授門人", reward: { yang: 2, dust: 5 }, rewardText: "陽氣 +2、器魂石 +5" },
    { id: "immortal_reunion",    name: "仙凡重圓",   desc: "飛升太虛仙域後降下萬丈仙橋接引凡間摯愛或血脈親眷上界團圓", reward: { yang: 3, money: 2500 }, rewardText: "陽氣 +3、2500 靈石" },
    { id: "trust_or_betray",     name: "人心莫測",   desc: "於秘境臨時同盟共斬妖王後，在分寶問心之局親手做出抉擇",     reward: { money: 1500, dust: 3 }, rewardText: "1500 靈石、器魂石 +3" },
    { id: "beast_atavism",       name: "太古返祖",   desc: "為任一契約靈獸淬煉太古返祖血脈並於策略鬥法中喚其施放神通", reward: { yang: 2, dust: 4, money: 1600 }, rewardText: "陽氣 +2、器魂石 +4、1600 靈石" },
    { id: "pill_lightning",       name: "五色丹雷",   desc: "於洞府九轉丹爐引動五色丹雷凝煉極品丹紋累計達 3 次",         reward: { money: 1800, danId: 10, danQty: 2 }, rewardText: "1800 靈石、洗髓丹 ×2" },
    { id: "epistle_network",      name: "飛鴻傳情",   desc: "透過紅塵私信箱親筆回覆各方傳訊玉簡累計達 5 封",             reward: { money: 1200, yang: 2 }, rewardText: "1200 靈石、陽氣 +2" },
    { id: "fate_contender",       name: "截天奪運",   desc: "與當世「氣運之子」正道問劍取勝，或暗中截胡其天命機緣得手",   reward: { money: 2000, dust: 4, realmKeys: 1 }, rewardText: "2000 靈石、器魂石 +4、上古秘鑰 ×1" },
    { id: "artifact_spirit_lord", name: "萬寶生靈",   desc: "將穿戴中且達 +5 通靈生紋之法寶成功點化覺醒「法寶器靈」",     reward: { money: 2200, dust: 6 }, rewardText: "2200 靈石、器魂石 +6" },
    { id: "sect_hegemon_trade",   name: "仙道商脈",   desc: "以宗主身分遣隊遠征奪下九州靈脈，或同時開通 2 條跨宗商路",    reward: { money: 2600, yang: 2 }, rewardText: "2600 靈石、陽氣 +2" },
    { id: "tender_prenatal",      name: "舐犢情深",   desc: "於懷孕期間與伴侶累計完成 2 次以上「溫情伴孕 · 胎教小傳」",   reward: { danId: 14, danQty: 3, money: 1200 }, rewardText: "安胎靈丹 ×3、1200 靈石" },
    { id: "rogue_syndicate",      name: "江湖散盟",   desc: "以散修身分透過「黑市坊會與散盟」接暗榜、以物易物或組隊探廢墟累計達 2 次", reward: { money: 1600, dust: 4, realmKeys: 1 }, rewardText: "1600 靈石、器魂石 +4、上古秘鑰 ×1" },
    { id: "flame_sovereign",      name: "焚天火帝",   desc: "收服九州「天地靈火」並將異火溫養至二階以上，或完成「雙火融合」",         reward: { money: 2400, dust: 5, yang: 2 }, rewardText: "2400 靈石、器魂石 +5、陽氣 +2" },
    { id: "myriad_arts_one",      name: "萬法歸一",   desc: "兼修陰陽正邪對立之宗門絕學並成功調和功法相沖，修成圓融道基",             reward: { money: 2200, danId: 10, danQty: 2 }, rewardText: "2200 靈石、洗髓丹 ×2" },
    { id: "illustrious_heir",     name: "麒麟跨灶",   desc: "為成年愛子覺醒血脈天賦，並使其於九州青年大比揚威或攜侶歸寧團圓",           reward: { money: 1800, yang: 2, dust: 3 }, rewardText: "1800 靈石、陽氣 +2、器魂石 +3" },
    { id: "avatar_three_pure",    name: "一氣化三清", desc: "於元嬰期後凝練「身外化身」，並進階至二階以上或累計派遣化身收穫達 3 次",     reward: { money: 2600, dust: 6, yang: 2 }, rewardText: "2600 靈石、器魂石 +6、陽氣 +2" },
    { id: "spirit_codex_master",  name: "萬物圖錄",   desc: "「九州靈物志」累計收錄異火、神獸、法寶器靈與上古套裝達 8 種以上",           reward: { money: 2400, dust: 5, realmKeys: 1 }, rewardText: "2400 靈石、器魂石 +5、上古秘鑰 ×1" },
    { id: "sect_array_bulwark",   name: "萬世山門",   desc: "將本宗護山大陣加固至 Lv.3 以上，或於護山大陣攻防戰擊退敵宗反奪領土",        reward: { money: 2200, dust: 4, yang: 2 }, rewardText: "2200 靈石、器魂石 +4、陽氣 +2" },
    { id: "flame_dual_ecstasy",   name: "焰火雙修",   desc: "身懷天地異火或「萬法歸一」圓融道基之境，與摯愛完成靈焰陰陽雙修",            reward: { money: 1800, yang: 3 }, rewardText: "1800 靈石、陽氣 +3" },
    { id: "talisman_savant",      name: "神符制勝",   desc: "親手繪製 3 張以上仙家戰符，並於三回合策略鬥法中祭出靈符扭轉戰局",           reward: { money: 1800, dust: 4 }, rewardText: "1800 靈石、器魂石 +4" },
    { id: "salon_maestro",        name: "萬仙名流",   desc: "於洞府主持「萬仙雅集 · 道途特邀私宴」累計達 2 次，廣交九州高修名士",        reward: { money: 2000, yang: 2 }, rewardText: "2000 靈石、陽氣 +2" },
    { id: "sect_wonder_founder",  name: "不朽奇觀",   desc: "於自創仙宗任命滿 3 位護法／傳功長老，或建成任一座「宗門奇觀建築」",          reward: { money: 3200, dust: 6, realmKeys: 1 }, rewardText: "3200 靈石、器魂石 +6、上古秘鑰 ×1" },
    { id: "ancestral_blessing",   name: "香火長明",   desc: "於洞府「家族祖祠」祭拜歷代先祖或開派先師靈位累計達 2 次，承接道韻庇佑",      reward: { money: 1600, dust: 3, danId: 10, danQty: 1 }, rewardText: "1600 靈石、器魂石 +3、洗髓丹 ×1" },
    { id: "ancient_treasure_hunter", name: "太古尋寶王", desc: "集齊 4 片上古殘圖並親赴「太古藏寶圖遺跡」完成尋寶探秘",                   reward: { money: 2400, dust: 5, realmKeys: 1 }, rewardText: "2400 靈石、器魂石 +5、上古秘鑰 ×1" },
    { id: "grand_dao_wedding",       name: "仙侶同心典", desc: "與正室道侶盛大舉辦「仙門張燈盛典」或「九州萬仙共賀」合籍大典",             reward: { money: 2200, yang: 3 }, rewardText: "2200 靈石、陽氣 +3" },
    { id: "divine_sense_eye",        name: "千里神識眼", desc: "修至出竅期以上並施展「元神出竅 · 千里神識掃描」累計達 2 次",               reward: { money: 2000, dust: 4 }, rewardText: "2000 靈石、器魂石 +4" },
    { id: "arena_mastermind",        name: "演武操盤手", desc: "於「九州演武台焦點盤口」精準押中勝方（含暗助操盤）贏得彩金累計達 2 次",     reward: { money: 2500, dust: 4 }, rewardText: "2500 靈石、器魂石 +4" },
    { id: "ghost_market_regular",    name: "九幽常客",   desc: "踏足「九幽鬼市黑拍」購買易容幻形丹、殘卷、迷香或鬼棺賭匣累計達 2 次",       reward: { money: 1800, dust: 4 }, rewardText: "1800 靈石、器魂石 +4" },
    { id: "sect_demon_slayer",       name: "護道伏魔",   desc: "應師門恩師或同門之邀完成「師門聯手除魔」雙人護道任務累計達 2 次",           reward: { money: 2200, dust: 4, yang: 1 }, rewardText: "2200 靈石、器魂石 +4、陽氣 +1" },
    { id: "celestial_peach_host",    name: "蟠桃仙宴",   desc: "飛升太虛仙域後執掌上界仙脈、收服仙獸坐騎或親辦一場「九天蟠桃盛會」",         reward: { money: 3000, yang: 3 }, rewardText: "3000 靈石、陽氣 +3" },
    { id: "immortal_vein_lord",      name: "九天仙主",   desc: "於太虛仙域執掌 2 座以上太古仙脈，或成功收服玉麒麟／五爪金龍仙獸坐騎",        reward: { money: 4000, dust: 8, yang: 3 }, rewardText: "4000 靈石、器魂石 +8、陽氣 +3" },
    { id: "era_calamity_savior",     name: "大世平劫",   desc: "於天地紀元大勢中主動出面「應劫平亂」或乘勢破局累計達 2 次",                reward: { money: 2400, dust: 4, yang: 2 }, rewardText: "2400 靈石、器魂石 +4、陽氣 +2" },
    { id: "auction_shadow_king",     name: "包廂暗戰",   desc: "於地下拍賣行運用「神識窺底」或「靈壓鎮場」掌控競拍暗戰累計達 2 次",        reward: { money: 2000, dust: 4 }, rewardText: "2000 靈石、器魂石 +4" },
    { id: "soul_seizure_slayer",     name: "逆吞殘魂",   desc: "直面上古殘魂奪舍死劫並成功「逆轉吞噬」或「祭陣煉化為太古殘識」累計達 2 次",  reward: { money: 2600, dust: 5, yang: 2 }, rewardText: "2600 靈石、器魂石 +5、陽氣 +2" },
    { id: "karma_fate_weaver",       name: "竊天改命",   desc: "於天機因果壇施展「氣運截胡」或「窺劫續命」推演天機累計達 3 次",            reward: { money: 2200, dust: 4, yang: 1 }, rewardText: "2200 靈石、器魂石 +4、陽氣 +1" },
    { id: "pure_meridian_dao",       name: "無垢金身",   desc: "透過洞府靈泉洗髓或藥王清毒秘法滌淨體內累積丹毒累計達 2 次",                reward: { money: 1800, dust: 3, yang: 1 }, rewardText: "1800 靈石、器魂石 +3、陽氣 +1" },
    { id: "spirit_garden_master",    name: "仙田藥主",   desc: "於洞府「靈藥仙田」自主栽種並親手採收或趁勢變現珍稀靈種累計達 2 次",        reward: { money: 2000, dust: 4 }, rewardText: "2000 靈石、器魂石 +4" },
    { id: "shadow_contract_lord",    name: "九幽雇主",   desc: "透過九幽暗網殺手榜匿名買兇重創或暗殺目標成功累計達 2 次",                  reward: { money: 2400, dust: 4 }, rewardText: "2400 靈石、器魂石 +4" },
    { id: "thunder_forged_blade",    name: "九霄雷劍",   desc: "引九霄劫雷淬鍛本命神劍成功鍍上「九霄雷紋」至少達 Lv.1 以上",              reward: { money: 3000, dust: 6, yang: 2 }, rewardText: "3000 靈石、器魂石 +6、陽氣 +2" },
    { id: "heart_demon_conqueror",   name: "斬魔明心",   desc: "直面「心魔幻境反噬」危機並藉摯愛喚醒或道心硬斬成功破劫累計達 2 次",        reward: { money: 2200, dust: 4, yang: 2 }, rewardText: "2200 靈石、器魂石 +4、陽氣 +2" },
    { id: "planar_caravan_vip",      name: "萬界商尊",   desc: "與巡迴九州的「萬界行商船隊」完成跨界以物易物奇貨交易累計達 3 次",          reward: { money: 2600, dust: 5 }, rewardText: "2600 靈石、器魂石 +5" },
    { id: "ancestral_spirit_bond",   name: "真靈返祖",   desc: "護持已化形之本命劍靈或蒼龍赤鳳神獸渡過「血脈返祖大劫」晉升 Lv.1 以上",      reward: { money: 3200, dust: 6, yang: 3 }, rewardText: "3200 靈石、器魂石 +6、陽氣 +3" },
    { id: "clan_doctrine_founder",   name: "開山立訓",   desc: "於家族祖祠頒立世代傳承「開山家訓」並親行祭祖大禮庇佑全族",                reward: { money: 2400, dust: 4, yang: 1 }, rewardText: "2400 靈石、器魂石 +4、陽氣 +1" },
    { id: "mortal_dao_enlightened",  name: "化凡問道",   desc: "元嬰期以上封修入塵完成「紅塵歷劫 · 化凡問道」凝聚紅塵道果達 2 層以上",      reward: { money: 2800, dust: 5, yang: 2 }, rewardText: "2800 靈石、器魂石 +5、陽氣 +2" },
    { id: "immortal_spirit_reunion", name: "真靈共飛",   desc: "於飛升太虛仙域之際與化形本命劍靈或神獸破界共飛、同享上界長生",            reward: { money: 3600, dust: 8, yang: 3 }, rewardText: "3600 靈石、器魂石 +8、陽氣 +3" },
    { id: "ancestral_tomb_heir",     name: "祖塚傳薪",   desc: "踏入家族祖祠「先祖遺塚試煉」向歷代靈位問劍悟道累計達 2 次",                reward: { money: 2600, dust: 5, yang: 1 }, rewardText: "2600 靈石、器魂石 +5、陽氣 +1" },
    { id: "kyushu_debate_champion",  name: "論道魁首",   desc: "登臨「九州天驕論道大會」力壓群倫摘得魁首，名揚百曉生天驕榜首",            reward: { money: 3500, dust: 6, yang: 2 }, rewardText: "3500 靈石、器魂石 +6、陽氣 +2" }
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
    9:  { name: "散修",     thresholds: [80, 200, 360], perkName: "江湖人脈", vals: [8, 16, 26],  descFn: function (v) { return "遊歷奇遇與坊市收穫靈石額外 +" + v + "%，江湖結緣更加順遂"; } },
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
    demon_tide:     { id: "demon_tide",     name: "魔潮湧動之年", color: "#FC8181", desc: "魔域異動頻頻，通緝魔修賞格翻倍，正道除魔名望大增！" },
    qi_drought:     { id: "qi_drought",     name: "靈氣枯竭之年", color: "#A0AEC0", desc: "天地靈脈暫歇，每日自然修煉速率 -20%、坊市物價 +25%，寄賣奇珍可趁勢溢價！" },
    void_rift:      { id: "void_rift",      name: "古域天裂之年", color: "#D6BCFA", desc: "上古界壁撕裂湧出太古靈潮，自然修煉 +10% 並可親赴天裂鎮壓或奪寶！" }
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
    9:  { id: 9,  name: "散修 · 雲夢黑市百寶集",   desc: "九州游方散修齊聚雲夢無主坊市以物易物，奇草、古玉與法寶魚龍混雜，眼力過人者常能撿漏。", rewardTag: "靈石與奇珍法寶", rewardType: "wealth" },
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

  // Universal Origin Tiers (Good / Medium / Poor) applied to BOTH Protagonist and all NPCs
  app.ORIGIN_TIERS = {
    good:   { id: "good",   name: "上等吉命", short: "上等", color: "#F6DF87", pillCls: "origin-tier-good" },
    medium: { id: "medium", name: "中等凡命", short: "中等", color: "#7CB9E8", pillCls: "origin-tier-mid" },
    poor:   { id: "poor",   name: "下等寒微", short: "寒微", color: "#FC8181", pillCls: "origin-tier-poor" }
  };

  // 28 Diverse Origins across Good (9) / Medium (9) / Poor (10) for both Protagonist (manual or random) and NPCs
  app.PROTAG_ORIGINS = [
    // --- GOOD (上等吉命, 9) ---
    {
      id: "hehuan_heir", tier: "good", name: "合歡秘傳少主", tag: "人脈與艷名",
      desc: "自幼得仙門長老親授情道心法，出身顯赫受盡寵愛。開局靈石 +350、陽氣 +2、艷名 +15、體質「魅骨天成」，並結識同門師兄。",
      npcDesc: "自幼得宗門長老親傳厚愛，門中資歷顯赫、人脈廣闊。",
      constitution: "meigu", expRatePct: 6, bonusMoney: 350, bonusYang: 2, bonusAllure: 15, extraTags: [0, 4]
    },
    {
      id: "pure_vessel", tier: "good", name: "天生玄陰靈胎", tag: "雙修與孕脈",
      desc: "百年難遇的玄陰無垢靈脈，雙修轉化與孕脈天賦冠絕同輩。開局靈石 +180、陽氣 +3、送子靈香 ×1、雙修效率 +15%、體質「玄陰靈體」。",
      npcDesc: "身負罕見玄陰靈胎，元氣極其純粹，雙修收益驚人。",
      constitution: "xuanyin", bonusDualPct: 15, bonusMoney: 180, bonusYang: 3, bonusDan: { 15: 1 }, extraTags: [7, 4]
    },
    {
      id: "sword_orphan", tier: "good", name: "劍道望族少君", tag: "武力與鑄劍",
      desc: "昔年名門劍修望族嫡脈，身負天生劍骨與純陽氣象。開局靈石 +250、鑄劍靈材 ×2、清譽 +15、體質「純陽聖體」，結識萬劍山同道。",
      npcDesc: "名門劍道世族嫡系傳人，筋骨清奇且劍氣淩厲。",
      constitution: "chunyang", atkRatePct: 10, bonusMoney: 250, bonusRighteous: 15, bonusOres: [0, 1], extraSectFriend: 4, extraTags: [6, 4]
    },
    {
      id: "noble_scion", tier: "good", name: "仙商世家貴公子", tag: "富甲與重寶",
      desc: "富可敵國的修真望族嫡子，錦衣玉食珍寶無數。開局靈石 +900、玄階法寶 ×1、突破 +6%、修煉 +8%，並結識修仙世家貴公子。",
      npcDesc: "出身富甲九州的修真望族，隨身法寶精良、出手闊綽。",
      expRatePct: 8, lvupAdd: 6, bonusMoney: 900, bonusLvup: 6, bonusEquipGrade: 4, extraSectFriend: 8, extraTags: [4, 19]
    },
    {
      id: "yao_bloodline", tier: "good", name: "上古神獸血裔", tag: "靈獸與體魄",
      desc: "體內流淌遠古龍鳳神獸血脈，體魄強悍。開局靈石 +250、攜神秘靈蛋（進度 25%）、體質「荒古妖體」，並結識十萬大山妖修。",
      npcDesc: "血脈暗含遠古神獸威壓，氣血沛然且武力出眾。",
      constitution: "yaoti", atkRatePct: 8, bonusMoney: 250, startWithEgg: true, extraSectFriend: 7, extraTags: [3, 4]
    },
    {
      id: "reincarnated_sage", tier: "good", name: "大能轉世道胎", tag: "悟性與重生",
      desc: "保留一縷前世仙尊靈光的轉世奇才，道心清澈無垢。開局靈石 +200、陽氣 +2、突破 +12%、修煉 +12%、體質「青蓮道胎」與「重生」。",
      npcDesc: "據傳乃上古大能轉世重修，道心通透、破境如飲水。",
      constitution: "qinglian", expRatePct: 12, lvupAdd: 12, bonusMoney: 200, bonusYang: 2, bonusLvup: 12, extraTags: [12, 2]
    },
    {
      id: "transmigrated_master", tier: "good", name: "穿書反派師尊魂", tag: "先知與修羅場",
      desc: "攜帶異世記憶穿入修仙長卷的絕美師尊魂，洞悉機緣與紅塵情劫。開局靈石 +420、艷名 +18、修煉 +10%、突破 +8%、築基丹與辟雷符各一、體質「青蓮道胎」。",
      npcDesc: "言行偶露先知洞見，常於絕境前早一步奪得稀世機緣，深不可測。",
      constitution: "qinglian", expRatePct: 10, lvupAdd: 8, bonusMoney: 420, bonusAllure: 18, bonusDan: { 1: 1, 11: 1 }, extraTags: [4, 2]
    },
    {
      id: "fallen_prince", tier: "good", name: "亡國絕世美皇子", tag: "帝王心術 · 艷名",
      desc: "昔日人間帝朝傾城太子，國破後憑絕世容姿與帝王手腕踏足仙門。開局靈石 +650、艷名 +22、清譽 +10、武力 +6%、黃階法寶 ×1，結識妙音門同道。",
      npcDesc: "曾為人間古國皇族貴冑，舉手投足猶帶天家氣度與傲骨風姿。",
      atkRatePct: 6, bonusMoney: 650, bonusAllure: 22, bonusRighteous: 10, bonusEquipGrade: 4, extraSectFriend: 3, extraTags: [1, 19]
    },
    {
      id: "star_prophet", tier: "good", name: "天機星宿轉生子", tag: "觀星護劫",
      desc: "降生之夜紫微星動，天生洞悉氣運吉凶與渡劫天機。開局靈石 +260、突破 +10%、渡劫死率 -8%、清譽 +14、器魂石 +3，結識天機閣同道。",
      npcDesc: "精研星象氣運之道的異稟奇才，每逢凶劫總能逢凶化吉。",
      lvupAdd: 10, deathDelta: -8, bonusMoney: 260, bonusRighteous: 14, bonusDust: 3, extraSectFriend: 5, extraTags: [2, 4]
    },

    // --- MEDIUM (中等凡命, 9) ---
    {
      id: "yaowang_disciple", tier: "medium", name: "藥鄉學徒出身", tag: "丹藥與靈草",
      desc: "曾隨藥王谷外門丹師辨識百草，根基平穩擅長療傷。開局靈石 +150、靈草 ×4、還春丹 ×2、築基丹 ×1，並結識藥王谷醫修。",
      npcDesc: "曾在藥鄉隨醫修學徒辨草煉丹，性情溫和且懂岐黃之術。",
      bonusMoney: 150, bonusHerbs: { 0: 2, 1: 2 }, bonusDan: { 0: 2, 1: 1 }, extraSectFriend: 2, extraTags: [0]
    },
    {
      id: "rogue_lucky", tier: "medium", name: "游方散修帶藝", tag: "江湖與財運",
      desc: "摸爬滾打於江湖黑市的散修，閱歷老練且暗藏私房。開局靈石 +420、突破 +5%、宇階法寶 ×1，並結識一位游方散修。",
      npcDesc: "早年游走九州黑市的散修，見多識廣、處事圓滑。",
      lvupAdd: 5, bonusMoney: 420, bonusLvup: 5, bonusEquipGrade: 2, extraSectFriend: 9, extraTags: [4]
    },
    {
      id: "scholar_noble", tier: "medium", name: "凡俗書香門第", tag: "溫雅與清譽",
      desc: "曾為人間科舉探花郎，偶然踏入仙途，溫雅有禮極易博得好感。開局靈石 +180、清譽 +10、艷名 +6、修煉 +5%。",
      npcDesc: "凡間書香世家出身，舉止溫文爾雅，最重禮數與情義。",
      expRatePct: 5, bonusMoney: 180, bonusRighteous: 10, bonusAllure: 6, extraTags: [0, 2]
    },
    {
      id: "music_minstrel", tier: "medium", name: "紅塵琴師樂修", tag: "風雅與交際",
      desc: "曾流連畫舫酒樓以琴笛謀生，風流雅致善察人心。開局靈石 +160、陽氣 +1、艷名 +12、特質「八面玲瓏」，結識妙音門同道。",
      npcDesc: "昔年紅塵畫舫名伶琴師，音律絕妙、擅長周旋於群修之間。",
      bonusMoney: 160, bonusYang: 1, bonusAllure: 12, extraSectFriend: 3, extraTags: [19]
    },
    {
      id: "merchant_child", tier: "medium", name: "坊市小商之子", tag: "靈石與器魂",
      desc: "自幼在修真坊市耳濡目染，精明幹練、擅長精打細算。開局靈石 +380、還春丹 ×1、器魂石 ×2，無顯赫體質但手頭寬裕。",
      npcDesc: "出身坊市行商之家，精於鑑寶算帳，手頭常有充裕靈石。",
      bonusMoney: 380, bonusDan: { 0: 1 }, bonusDust: 2, extraTags: [19]
    },
    {
      id: "temple_acolyte", tier: "medium", name: "古剎掃地行者", tag: "護劫與靜心",
      desc: "曾於佛門古寺清修數載，道心沉靜卻資材平平。開局靈石 +80、辟雷符 ×1、渡劫死率 -5%、清譽 +12，結識大自在殿同門。",
      npcDesc: "早年曾於古剎聽經修禪，心境澄明淡泊，臨劫不亂。",
      deathDelta: -5, bonusMoney: 80, bonusRighteous: 12, bonusDan: { 11: 1 }, extraSectFriend: 6, extraTags: [9]
    },
    {
      id: "herb_handyman", tier: "medium", name: "靈田卑微雜役弟", tag: "百草通靈",
      desc: "自幼在仙門最外圍照料百草靈田，吃苦耐勞且意外修出草木通靈之感。開局靈石 +160、修煉 +4%、三品階靈草共 7 株、還春丹 ×2，結識藥王谷同道。",
      npcDesc: "早年由靈田雜役一步步熬出頭，深諳靈草習性、性情踏實堅韌。",
      expRatePct: 4, bonusMoney: 160, bonusHerbs: { 0: 3, 1: 2, 2: 2 }, bonusDan: { 0: 2 }, extraSectFriend: 2, extraTags: [0, 9]
    },
    {
      id: "battlefield_scavenger", tier: "medium", name: "古戰場拾荒散修", tag: "煉器與靈材",
      desc: "專在仙魔古戰場邊緣撿拾殘寶遺骸維生的狠角色，眼光毒辣且長於煉器。開局靈石 +320、武力 +5%、器魂石 +4、鑄劍靈材 ×2，結識游方散修。",
      npcDesc: "長年行走於仙魔古戰場拾荒奪寶，處事冷靜果斷、渾身殺伐氣息。",
      atkRatePct: 5, bonusMoney: 320, bonusDust: 4, bonusOres: [2, 3], extraSectFriend: 9, extraTags: [6]
    },
    {
      id: "demon_hostage", tier: "medium", name: "魔域私生質子", tag: "正魔雙棲",
      desc: "正魔兩道皆難容的俊美私生質子，在夾縫中學會左右逢源與雙修制衡。開局靈石 +220、雙修效率 +10%、魔威 +14、艷名 +12，結識魔域修士。",
      npcDesc: "身負魔域血統卻久居正道作質子，心思深沉莫測、善於以情馭人。",
      bonusDualPct: 10, bonusMoney: 220, bonusDemonic: 14, bonusAllure: 12, extraSectFriend: 20, extraTags: [10, 19]
    },

    // --- POOR (下等寒微, 10) ---
    {
      id: "penniless_orphan", tier: "poor", name: "孤苦乞兒出身", tag: "身無分文 · 苦修",
      desc: "自幼流落荒野食不果腹，咬牙求得一線仙緣。開局靈石 -280（囊空如洗）、武力上限 -5%，然刻苦堅毅（特質「身負血仇」修煉 +15%）。",
      npcDesc: "自幼無父無母流落荒村，靠著滿腔狠勁與吃苦硬闖出仙途。",
      expRatePct: 15, atkRatePct: -5, bonusMoney: -280, extraTags: [25]
    },
    {
      id: "disgraced_betrothed", tier: "poor", name: "遭退婚落魄庶子", tag: "恥辱 · 宿敵開局",
      desc: "原為小族不受寵庶子，遭勢利聯姻當眾羞辱退婚。開局靈石 -180、清譽 -10、突破 -5%、特質「被退婚」，且開局即有一名宿敵！",
      npcDesc: "曾遭勢利宗族當眾羞辱退婚，對情愛戒備甚深卻暗藏傲骨。",
      lvupAdd: -5, bonusMoney: -180, bonusRighteous: -10, bonusLvup: -5, startWithEnemy: true, extraTags: [14]
    },
    {
      id: "weak_meridians", tier: "poor", name: "先天經脈淤塞", tag: "體弱 · 極難開局",
      desc: "幼時大病傷及丹田根本，修行進境遠比常人艱難。開局帶經脈暗傷 20 日、武力上限 -12%、修煉速率 -15%，唯有苦熬或藉丹藥雙修逆命。",
      npcDesc: "自幼體弱多病且經脈淤塞，每一重境界都比同輩多費數倍苦功。",
      expRatePct: -15, atkRatePct: -12, startInjuryDays: 20, extraTags: [9]
    },
    {
      id: "debt_slave", tier: "poor", name: "典身還債雜役", tag: "負債 · 舊傷殘疾",
      desc: "曾被黑心坊主壓榨多年，贖身入宗卻背負重債且落下一身舊傷。開局靈石 -320、特質「殘疾」（武力 -10%）、魔威 +5。",
      npcDesc: "早年為還家債賣身作坊市雜役，歷盡世態炎涼、體留舊疾。",
      atkRatePct: -6, bonusMoney: -320, bonusDemonic: 5, extraTags: [11]
    },
    {
      id: "cauldron_escapee", tier: "poor", name: "魔窟逃亡前爐鼎", tag: "失身 · 雙修體質",
      desc: "昔年曾被魔修擄作爐鼎折辱，拚死掙脫禁紋逃入合歡宗求庇。開局處子之身已破、暗傷 15 日、清譽 -15 且結有魔修宿敵，但雙修效率 +12%。",
      npcDesc: "昔年曾誤落魔窟遭強敵折辱，拚死逃生後心防極重卻熟諳合氣之術。",
      bonusDualPct: 12, startBrokenRear: true, startInjuryDays: 15, startWithEnemy: true, bonusRighteous: -15, bonusDemonic: 8, extraTags: [25]
    },
    {
      id: "cursed_blood", tier: "poor", name: "厄運魔種凡胎", tag: "魔種 · 渡劫兇險",
      desc: "體內意外沾染殘缺魔種，常遭正道側目且極易惹禍。開局靈石 -200、清譽 -20、魔威 +15、突破 -8%、渡劫死率 +5%，但帶「身懷魔種」。",
      npcDesc: "生來沾染不祥魔種，屢遭正道排擠，修行迅疾卻心魔深重。",
      lvupAdd: -8, deathDelta: 5, bonusMoney: -200, bonusRighteous: -20, bonusDemonic: 15, bonusLvup: -8, extraTags: [16]
    },
    {
      id: "blind_seer", tier: "poor", name: "盲眼算命天機客", tag: "失明 · 神識通微",
      desc: "雙目失明卻鍛出敏銳神識，昔年靠街頭測字算命維生、常遭惡霸欺凌。開局靈石 -160、武力上限 -8%，但修煉 +8%、渡劫死率 -6%、器魂石 +2。",
      npcDesc: "雙目雖盲卻神識敏銳如鏡，能憑呼吸與靈氣微瀾看穿人心虛實。",
      expRatePct: 8, atkRatePct: -8, deathDelta: -6, bonusMoney: -160, bonusRighteous: 8, bonusDust: 2, extraTags: [9, 2]
    },
    {
      id: "expelled_disciple", tier: "poor", name: "蒙冤被逐宗門棄徒", tag: "棄徒 · 復仇悟性",
      desc: "曾是正道名門外門奇才，遭同門誣陷私通魔道被逐出山門。開局靈石 -240、清譽 -18、魔威 +10 且開局即有仇敵，但刻骨怨志令修煉 +12%、武力 +4%。",
      npcDesc: "昔年蒙冤遭大宗逐出山門的棄徒，性情孤僻桀驁、矢志血洗舊怨。",
      expRatePct: 12, atkRatePct: 4, bonusMoney: -240, bonusRighteous: -18, bonusDemonic: 10, startWithEnemy: true, extraTags: [25, 6]
    },
    {
      id: "tomb_keeper", tier: "poor", name: "古塚守陵孤冷客", tag: "陰煞 · 古墓秘寶",
      desc: "世代看守太古仙陵的孤僻男修，常年與陰煞古碑為伴、少與人言。開局靈石 -180、突破 -4%、魔威 +10，但武力 +6%、陽氣 +1、自帶宇階古墓法寶。",
      npcDesc: "長年獨守太古荒陵的冷峻男修，週身縈繞陰冷靈氣卻藏有古墓秘傳。",
      atkRatePct: 6, lvupAdd: -4, bonusMoney: -180, bonusDemonic: 10, bonusEquipGrade: 3, bonusYang: 1, extraTags: [1, 13]
    },
    {
      id: "poison_tester", tier: "poor", name: "萬毒谷試藥藥人", tag: "百毒淬骨 · 敏體",
      desc: "幼時被邪醫強擄作試毒藥人，歷經百毒淬骨殘留暗傷卻練成奇異敏體。開局帶暗傷 14 日、靈石 -220、武力 -4% 與宿敵，但雙修效率 +14%、攜靈草 ×3。",
      npcDesc: "早年曾淪為毒修試藥之軀，活下來後體質異於常人、血脈暗藏奇香。",
      atkRatePct: -4, bonusDualPct: 14, startInjuryDays: 14, bonusMoney: -220, bonusHerbs: { 2: 2, 3: 1 }, startWithEnemy: true, extraTags: [25]
    }
  ];

  // v21: Origin-specific bedroom behavior & sensual habits for all 18 Protagonist Origins
  app.ORIGIN_INTIMATE_FLAVOR = {
    hehuan_heir: {
      tag: "合歡少主情韻",
      asBot: "身為合歡秘傳少主，他自幼熟諳鎖元吐納之法，連喘息收放皆暗合勾魂韻律，內壁竟似有意無意逐節絞吸令攻方魂飛魄散。",
      asTop: "身為合歡秘傳少主，他指掌挑逗與進出節奏皆深得宗門真傳，每一記研磨都準確戳中懷中人最軟弱的命門。"
    },
    pure_vessel: {
      tag: "玄陰靈胎春湧",
      asBot: "天生玄陰靈胎一動情便如春泉決堤，肌骨自帶清涼玉澤而深處卻滾燙得驚人，盈盈濕液很快浸透身下素錦。",
      asTop: "天生玄陰靈胎氣息清冷卻蘊藏驚人溫熱，靈脈相連間令受方只覺渾身如浸暖玉靈泉般酥軟迷離。"
    },
    sword_orphan: {
      tag: "劍骨清傲折腰",
      asBot: "劍道望族少君平日傲骨錚錚、連腰背都挺得筆直，此刻被頂得眼尾泛紅卻仍死抿唇角不肯輕易示弱，反倒更激起凌虐佔有欲。",
      asTop: "劍修出身的他指腹帶著常年握劍的微糙薄繭，扣緊腰胯時力道沉穩凌厲，每一記貫入皆如長劍直搗要害般乾脆熾烈。"
    },
    noble_scion: {
      tag: "世家貴氣矜嬌",
      asBot: "自幼錦衣玉食的世家貴公子肌膚嬌嫩如凝脂，稍一揉捏便在雪肌上綻出奪目紅印，受委屈似的軟聲嗔罵反而格外嬌媚勾人。",
      asTop: "出身富甲望族的他床第間依舊帶著從容不迫的貴氣與寵溺，極擅以珍稀靈露香膏慢條斯理把玩懷中人。"
    },
    yao_bloodline: {
      tag: "神獸血脈灼熱",
      asBot: "體內上古神獸血脈在情潮裡悄然沸騰，周身體溫燙得驚人，連尾椎與腰窩都異常敏銳，被輕撫一下便拱背低吟發顫。",
      asTop: "神獸血裔體魄強健得近乎野性，滾燙胸膛壓覆下來帶著不容抗拒的熾烈威壓，持久兇猛得直把懷中人撞得淚光漣漪。"
    },
    reincarnated_sage: {
      tag: "轉世仙尊落凡",
      asBot: "大能轉世的道心本該古井無波，此刻高居雲端的清冷神色卻在滾燙肉慾裡寸寸碎裂，紅塵淪陷的反差美得教人窒息。",
      asTop: "大能轉世的他洞悉人體三百六十處靈竅，看似雲淡風輕的愛撫卻總能精準引爆懷中人靈台深處最難忍的顫慄。"
    },
    yaowang_disciple: {
      tag: "藥鄉靈手識穴",
      asBot: "藥鄉出身的他鼻息間縈繞著淡雅草木清香，因熟知周身脈絡反而更清晰感知每一寸貫穿脹麻，羞得耳尖紅透、細顫連連。",
      asTop: "藥鄉學徒出身的他極懂經脈穴位與溫潤藥油開拓之道，柔韌修長的手指總能恰到好處安撫緊澀、將對方揉化作一池春水。"
    },
    rogue_lucky: {
      tag: "江湖散修隨性",
      asBot: "游歷紅塵多年的散修少了幾分迂腐拘謹，床第間大膽直率，察覺快感湧來便毫不客氣反手揪住對方衣領索要更深更重。",
      asTop: "見慣紅塵百態的游方散修手段花樣百出、全無正道束縛，一邊壓低嗓音耳畔調笑一邊變換角度將懷中人逗得哭喘求饒。"
    },
    scholar_noble: {
      tag: "書香斯文敗類",
      asBot: "凡俗書香門第養出的清雅君子平素最重禮數廉恥，衣冠滑落被壓在榻上時羞得眼眶泛紅、連連軟聲唸叨成何體統卻雙腿發軟。",
      asTop: "溫文爾雅的書生一旦在帳中卸下斯文面具，低啞溫柔的嗓音吐出的卻是最露骨撩人的詞句，反倒把對方羞得滿臉滾燙。"
    },
    music_minstrel: {
      tag: "畫舫名伶嬌腰",
      asBot: "昔年紅塵琴師出身的他腰肢柔軟如柳、嗓音清亮婉轉，情動時迸出的每一聲顫吟都宛若絲竹餘音般勾魂攝魄、教人骨酥。",
      asTop: "長於音律的修長指節靈活得驚人，撫過肌膚敏感紅點宛若撥動七弦古琴，輕易便彈奏出懷中人最失魂落魄的破碎樂章。"
    },
    merchant_child: {
      tag: "坊市機巧算心",
      asBot: "精明幹練的坊市少商此刻神思早被快感攪得七零八落，平日算盡錙銖的眼眸蒙滿水霧，只能軟著嗓音討價還價求對方慢些。",
      asTop: "出身商家的他最懂察言觀色與寸止吊胃口，總在懷中人快要攀頂時故意放慢速度，非要逼對方軟聲討好才肯痛快貫穿。"
    },
    temple_acolyte: {
      tag: "古剎破戒禁忌",
      asBot: "曾於古剎清修的行者心底仍藏著破戒羞恥，每一記重頂撞碎清規都讓他罪惡與極樂交織、淚眼婆娑地抓緊枕畔佛珠低泣。",
      asTop: "曾守清規的行者一旦為情破戒便徹底沉淪紅塵，平日越是克制淡泊，此刻帳中掠奪與深吻便越發熾烈偏執得不容喘息。"
    },
    penniless_orphan: {
      tag: "荒野孤兒依戀",
      asBot: "自幼流落荒野缺愛的他格外貪戀相擁時的滾燙體溫，即便被頂得眼淚直流仍死死抱緊對方肩背，生怕一鬆手暖意便會消散。",
      asTop: "苦修熬出頭的他行事帶著一股狠勁與孤注一擲的佔有欲，將懷中人緊緊鎖入胸膛，恨不得把這份得來不易的溫存刻進骨血。"
    },
    disgraced_betrothed: {
      tag: "退婚傲骨反差",
      asBot: "曾遭羞辱退婚的落魄庶子心防極重、最厭被人輕賤，此刻卻因情潮泛紅眼尾、一邊咬牙倔強回瞪一邊腰軟難抑地洩出嬌喘。",
      asTop: "背負舊恥的他一旦動情便燃起極強的征服與證明欲，誓要讓身下絕色在自己懷裡徹底失神沉淪、只記住自己一個人的名字。"
    },
    weak_meridians: {
      tag: "弱脈嬌喘易軟",
      asBot: "先天經脈細弱的他體質格外嬌怯敏感，受不住幾下重撞便氣喘吁吁、眼角泛起楚楚動人的水光，雪肌很快被汗意浸得透亮。",
      asTop: "深知經脈脆弱之處的他動作反而格外細膩綿長，以巧勁循序漸進研磨敏感深處，直把懷中人磨得渾身酥麻無力求饒。"
    },
    debt_slave: {
      tag: "舊奴隱忍逢迎",
      asBot: "早年典身受苦養成的隱忍習慣令他下意識順從討好，每當對方溫柔安撫或重重貫入時，眼底交織著惹人憐惜的脆弱與灼熱依順。",
      asTop: "歷盡世態炎涼的他一旦掌握主導便格外偏執珍惜，手指緊緊扣住懷中人手腕不許逃離，將壓抑多年的渴望傾數釋放。"
    },
    cauldron_escapee: {
      tag: "前鼎敏體沉淪",
      asBot: "昔年曾淪為魔窟爐鼎的身軀早被鎖靈秘法調教得極端敏感，腕骨才剛被扣住便泛起舊日條件反射般的酥麻戰慄，幽口瞬息濕軟迎合。",
      asTop: "從魔窟逃生的他太清楚如何令人失守崩潰，翻身壓制對方時手法熟練而帶著危險張力，每一記深頂皆直擊最難耐的軟心。"
    },
    cursed_blood: {
      tag: "魔種妖冶躁動",
      asBot: "體內殘缺魔種隨情慾升溫隱隱發燙，催發出一股近乎妖冶惑人的熾熱春潮，讓他雙眸泛起勾魂暗紅、呼吸滾燙得灼人肌膚。",
      asTop: "體內魔種沸騰令他帳中氣息充滿危險狂野的侵略感，啃咬鎖骨與深重抽插皆帶著霸道煞氣，逼得懷中人顫抖求歡不已。"
    },
    transmigrated_master: {
      tag: "穿書師尊破防",
      asBot: "素來端著高冷師尊架子、自以為熟知一切劇情的他此刻徹底算漏了懷中熾熱失控，衣襟散落間連耳根都紅得滴血。",
      asTop: "早已洞悉對方軟肋與命運脈絡的他低笑著步步緊逼，指腹摩挲著懷中人戰慄腰線，將所有修羅場變數皆鎖入掌心。"
    },
    fallen_prince: {
      tag: "亡國皇子傲骨",
      asBot: "昔日金枝玉葉的絕世太子平日眉宇自帶凌人貴氣，被壓入錦被深處時眼尾泛紅含淚卻仍咬牙傲然仰頸，風情絕代。",
      asTop: "天生帝王氣魄即使在床第間也分毫不減，不容違逆地執起懷中人下頷深吻，每一記貫入皆如君王巡幸疆土般霸道熾熱。"
    },
    star_prophet: {
      tag: "星宿天機失算",
      asBot: "能推演萬古星軌的天機奇才唯獨算不準今夜情潮洶湧，指尖抓緊雲錦微顫低喘，清冷眉眼徹底融化在滾燙吻意裡。",
      asTop: "洞徹陰陽星律的他以緩急交錯的節奏撩撥身下每一處靈竅，讓懷中人在漫長蓄勢後迎來排山倒海般的崩潰絕頂。"
    },
    herb_handyman: {
      tag: "靈田清芬純樸",
      asBot: "常年沾染山露百草清香的肌膚溫潤微熱，平日樸實堅韌的他動情時格外坦誠赤熱，忍不住雙腿纏腰低泣著喚出對方名字。",
      asTop: "多年靈田勞作鍛出結實修長的腰臂力道，溫厚掌心托緊懷中人臀腿，一記記踏實沉穩地深頂撞得對方軟聲連連。"
    },
    battlefield_scavenger: {
      tag: "古戰拾荒野性",
      asBot: "在古戰場刀尖舐血活下來的精瘦身軀佈滿淡色舊痕，壓在榻上時繃緊的肌理與失守洩出的低啞呻吟形成致命張力。",
      asTop: "歷經生死殺伐的冷硬作風帶到榻上格外直接兇悍，反手扣住懷中人雙腕壓過頭頂，粗礪指腹揉得雪肌一片緋紅。"
    },
    demon_hostage: {
      tag: "魔域質子魅影",
      asBot: "久居異宗夾縫中練就一身察言觀色與撩撥本事，微微偏首露出修長雪頸，半是示弱半是誘哄地勾得攻方徹底失控。",
      asTop: "正魔兩道手段兼收並蓄的他極懂軟硬兼施，時而低語誘哄時而狠頂深磨，將懷中人徹底納入掌控難以自拔。"
    },
    blind_seer: {
      tag: "盲眼感官倍敏",
      asBot: "雙目失明令他的聽覺與觸覺敏銳百倍，呼吸微拂與每一下挺進摩擦都被無限放大，很快渾身泛粉輕顫著哭喘失聲。",
      asTop: "不憑雙眼而憑神識與指尖細細描摹懷中人每一寸起伏曲線，準確無誤地找到最脆弱的深處反覆碾壓，撩人至極。"
    },
    expelled_disciple: {
      tag: "棄徒孤傲熾烈",
      asBot: "蒙冤被逐後孤高戒備的心防唯有在極致歡愉裡寸寸瓦解，緊攥被角忍住不肯求饒的模樣反倒惹得攻方越發狠烈佔有。",
      asTop: "滿腔壓抑的不甘與熾熱愛憎盡數傾注在床第之間，緊擁懷中人反覆深撞，彷彿唯有此刻才能證明世間尚有歸處。"
    },
    tomb_keeper: {
      tag: "守陵冷肌暖融",
      asBot: "長年獨守古陵浸染陰寒的修長身軀微涼如玉，在滾燙交融裡一點點染上鮮活緋紅，冷峻眉眼洩出破碎喘息美得驚心。",
      asTop: "素來冷清寡言的守陵客一動情便如冰川裂火，沉默卻滾燙地將懷中人緊鎖懷裡反覆研磨，直至徹底浸滿自己的氣息。"
    },
    poison_tester: {
      tag: "藥人異香敏感",
      asBot: "百毒淬骨留下的奇異敏體遇熱便自肌理滲出淡淡幽香，只需指尖輕捏便泛起細密電流般的戰慄，穴口瞬息軟化迎合。",
      asTop: "歷經百草奇毒淬鍊的氣息帶著微醺異香，貼耳低喘間令懷中人神魂昏沉酥軟，任由他施為毫無招架之力。"
    }
  };

  app.getOriginIntimateFlavor = function (originId, isTop) {
    if (!originId || !app.ORIGIN_INTIMATE_FLAVOR || !app.ORIGIN_INTIMATE_FLAVOR[originId]) return null;
    var f = app.ORIGIN_INTIMATE_FLAVOR[originId];
    return { tag: f.tag, text: isTop ? f.asTop : f.asBot };
  };

  // Alias so both Protagonist and NPC systems share the exact same universal Origin catalog
  app.ORIGINS = app.PROTAG_ORIGINS;

  app.getOriginById = function (id) {
    if (!id) return null;
    for (var i = 0; i < app.PROTAG_ORIGINS.length; i++) {
      if (app.PROTAG_ORIGINS[i].id === id) return app.PROTAG_ORIGINS[i];
    }
    return null;
  };

  // Weighted realistic origin selector for NPCs (Good / Medium / Poor distributed naturally by sect & rank)
  app.pickOriginForPerson = function (fami, job) {
    var r = Math.random();
    var targetTier;
    if (fami === 8 || (job || 0) >= 2) {
      targetTier = r < 0.55 ? "good" : (r < 0.88 ? "medium" : "poor");
    } else if (fami === 9) {
      targetTier = r < 0.16 ? "good" : (r < 0.56 ? "medium" : "poor");
    } else if (fami === 20) {
      targetTier = r < 0.22 ? "good" : (r < 0.50 ? "medium" : "poor");
    } else {
      targetTier = r < 0.26 ? "good" : (r < 0.68 ? "medium" : "poor");
    }
    var pool = app.PROTAG_ORIGINS.filter(function (o) { return o.tier === targetTier; });
    if (!pool.length) pool = app.PROTAG_ORIGINS;
    return pool[Math.floor(Math.random() * pool.length)];
  };

  // v34: Procedural Rich Character Backstory & Life Episodes Generator (for Protagonist & ALL NPCs!)
  app.generateCharacterBackstory = function (p, originObj) {
    if (!p) return [];
    var sectName = (app.SECTS && app.SECTS[p.fami]) ? app.SECTS[p.fami].name : "九州仙門";
    var seed = Math.abs((p.id || 1) * 9301 + (p.birthMonth || 1) * 49297 + (p.birthDay || 1) * 233);
    var pickS = function (arr, offset) { return arr[(seed + (offset || 0)) % arr.length]; };
    var eps = [];

    if (p.specialType === "sword") {
      return [
        "【本命化形】歷經主角以心血靈氣長年溫養，終在劍鳴沖霄之夜自本命神劍中脫殼生靈。",
        "【神魂相繫】自誕生起便只認主角一人為主，劍意與主人性命交修、榮辱與共。",
        "【劍靈心願】暗自發誓要隨主人斬盡九州強敵，並永遠守護在洞府劍台之畔。"
      ];
    }
    if (p.specialType === "dragon" || p.specialType === "phoenix") {
      var kindNm = p.specialType === "dragon" ? "太古蒼龍" : "九霄赤鳳";
      return [
        "【神蛋破殼】於秘境遺落千年，直至被主角拾回洞府細心溫養方才破殼渡劫化為人形。",
        "【真靈覺醒】體內流淌" + kindNm + "遠古血脈，平素清傲難馴，唯獨對主角百依百順。",
        "【護主執念】最厭見旁人覬覦主角，時常想著早日覺醒三階真靈以震懾十方仙門。"
      ];
    }
    if (p.parents && p.parents.length > 0 && p.isChild) {
      return [
        "【仙門降世】含著靈氣金湯匙降生於仙門洞府，自幼便得雙親悉心庇佑與靈丹滋養。",
        "【啟蒙問道】稚齡之際便展露過人靈性，常在洞府書閣與演武坪間聽講修真典故。",
        "【少年志向】憧憬早日獨當一面外出歷練，為家族與宗門立下赫赫功業。"
      ];
    }

    // Chapter 1: Childhood & Origin Roots
    var og = originObj || (p.originId && app.getOriginById ? app.getOriginById(p.originId) : null);
    if (og) {
      eps.push("【早年身世 · " + og.name + "】" + (p.isProtagonist ? og.desc : (og.npcDesc || og.desc)));
    } else {
      eps.push("【早年身世】生於九州靈脈交匯之地的凡俗山村，幼時因一次機緣覺醒修真靈根。");
    }

    // Chapter 2: Turning Point Entering the Sect
    var entryPool = [
      "年少時曾於暴雨荒山中偶得一卷殘缺古訣，苦熬三載方憑堅毅道心叩開" + sectName + "山門。",
      "十三歲赴仙門測靈大典時引動靈鐘三響，被" + sectName + "執事一眼相中破格收入門牆。",
      "早年歷經家族變故後孤身負劍遠行千里，歷經九死一生終在" + sectName + "覓得安身立命之所。",
      "曾於坊市舊書攤撿漏一枚古修遺留玉簡，順藤摸瓜破開試煉陣法後拜入" + sectName + "修行。",
      "幼時曾蒙" + sectName + "游歷長老出手搭救於妖獸爪下，自此矢志追隨仙道踏入宗門。"
    ];
    eps.push("【入道契機】" + pickS(entryPool, 1));

    // Chapter 3: Recent Experience, Scar or Secret Aspiration (scales with realm/rank/tags)
    var expPool = [];
    if ((p.job || 0) >= 2 || (p.levelL || 0) >= 4) {
      expPool = [
        "早年曾在古修秘境中以一敵三奪得鎮派重寶，自此名揚九州，成為" + sectName + "炙手可熱的高階修士。",
        "歷經數次生死劫難與同門明爭暗鬥方坐穩今日高位，表面從容淡然，實則極少輕易交心。",
        "曾在正魔邊境大戰中獨守隘口三日三夜，雖在肩頭留下一道淡白劍痕，卻也由此領悟無上道意。"
      ];
    } else if (p.fami === 20) {
      expPool = [
        "在魔域弱肉強食的血池試煉裡踩著數十名對手爬出死牢，練就一身殺伐果決與深沉城府。",
        "表面放浪不羈、嗜酒好戰，心底卻始終藏著一樁當年被迫入魔的隱秘舊恨。"
      ];
    } else if (p.fami === 0) {
      expPool = [
        "踏入合歡宗後見慣紅塵男歡女愛與真心錯付，雖深諳撩撥人心之術，骨子裡卻渴望尋得一位真正相知者。",
        "曾因出塵容貌遭外宗狂徒暗中覬覦，靠著凌厲手段反殺脫身，從此明白美貌唯有配以實力方能自保。"
      ];
    } else {
      expPool = [
        "前歲隨同門遠赴荒古秘境採藥，險些折損在千年妖陣之中，歸宗後更發憤苦修以求破境。",
        "曾於雲江畫舫與外宗天驕鬥法惜敗半招，至今仍將那枚斷折的劍穗繫在腰間以作砥礪。",
        "平日醉心煉丹問劍鮮少涉足紅塵紛爭，卻在某次燈會人潮裡暗暗萌生了尋覓道侶共赴長生的念頭。",
        "多年前曾無意救過一名身負重傷的神秘散修，獲贈半張殘破古圖，至今仍在暗中查訪其下落。"
      ];
    }
    eps.push("【修真歷練】" + pickS(expPool, 3));
    return eps;
  };

  // Kyushu 11-Faction interactive map coordinates (0..100 viewport space) & regional specialty goods
  app.SECT_MAP_COORDS = {
    0:  { x: 50, y: 54, region: "桃花靈峰 · 紅塵仙域",  landmark: "千頃桃花林與白玉溫泉靈脈，乃合歡宗根基所在。", specialties: [{ cat: "dan", idx: 15, disc: 0.85 }, { cat: "dan", idx: 16, disc: 0.85 }] },
    1:  { x: 48, y: 19, region: "中州玉京 · 正道盟首",  landmark: "雲海仙階九千級，正道魁首凌霄宗俯瞰九州。",   specialties: [{ cat: "dan", idx: 10, disc: 0.85 }, { cat: "dan", idx: 1, disc: 0.82 }] },
    2:  { x: 22, y: 47, region: "西南翠谷 · 百草丹鄉",  landmark: "十里藥香縈繞山谷，天下丹師求藥問丹之聖地。", specialties: [{ cat: "dan", idx: 0, disc: 0.75 }, { cat: "dan", idx: 14, disc: 0.82 }] },
    3:  { x: 75, y: 42, region: "東海清溪 · 樂律畫舫",  landmark: "碧水畫舫夜夜笙歌，妙音門琴笛雅士雲集於此。", specialties: [{ cat: "herb", idx: 3, disc: 0.82 }, { cat: "dan", idx: 15, disc: 0.88 }] },
    4:  { x: 21, y: 20, region: "西北孤峰 · 萬劍朝宗",  landmark: "霜月劍氣衝破蒼穹，古劍塚常有神兵靈材出世。", specialties: [{ cat: "ore", idx: 0, disc: 0.80 }, { cat: "ore", idx: 3, disc: 0.82 }] },
    5:  { x: 73, y: 18, region: "東北天樞 · 觀星高閣",  landmark: "周天星陣日夜推演天機，星機閣秘製辟雷奇符。", specialties: [{ cat: "dan", idx: 11, disc: 0.80 }, { cat: "dan", idx: 2, disc: 0.85 }] },
    6:  { x: 35, y: 74, region: "南麓白蓮 · 古剎禪庭",  landmark: "鐘聲悠遠白蓮滿池，佛修於此靜修金身抵禦天劫。", specialties: [{ cat: "dan", idx: 11, disc: 0.85 }, { cat: "herb", idx: 5, disc: 0.84 }] },
    7:  { x: 15, y: 79, region: "南疆密林 · 萬妖祖庭",  landmark: "古木參天靈潭遍布，妖修與太古異獸盤踞深山。", specialties: [{ cat: "herb", idx: 4, disc: 0.80 }, { cat: "ore", idx: 5, disc: 0.82 }] },
    8:  { x: 66, y: 72, region: "江南錦城 · 仙商望族",  landmark: "玉樓朱閣商隊絡繹，修仙世家掌握九州靈石命脈。", specialties: [{ cat: "mysteryEquip", idx: 0, disc: 0.82 }, { cat: "dan", idx: 13, disc: 0.88 }] },
    9:  { x: 49, y: 84, region: "雲夢黑市 · 游方散修坊", landmark: "三教九流雲集的無主仙坊，游方散修常於此互通有無、以物易物。", specialties: [{ cat: "dan", idx: 1, disc: 0.84 }, { cat: "ore", idx: 2, disc: 0.82 }] },
    20: { x: 86, y: 80, region: "極東血淵 · 魔道禁土",  landmark: "赤焰黑霧終年不散，魔域黑市暗藏逆天奇珍。",   specialties: [{ cat: "dan", idx: 12, disc: 0.85 }, { cat: "ore", idx: 6, disc: 0.82 }] }
  };

  // Collectible & upgradable Secret Manuals (max Lv.5) wired directly into gameplay math
  app.SECRET_MANUALS = [
    { id: "yinlong", name: "《引龍採陽訣》", maxLv: 5, costMoney: 420, costYang: 1, effectPerLv: 15, desc: "初次汲取男修元陽時，額外獲得 +15%/級 純粹陽氣。" },
    { id: "lianli",  name: "《同心連理陣》", maxLv: 5, costMoney: 380, costYang: 1, effectPerLv: 8,  desc: "每次 2P～6P 雙修後，自動為參與夥伴回補 +8%/級 精氣。" },
    { id: "lingtai", name: "《靈胎蘊玉法》", maxLv: 5, costMoney: 480, costYang: 1, effectPerLv: 12, desc: "孕育血脈子嗣時，大幅提升誕生天靈根與單靈根機率（+12%/級）。" },
    { id: "qiankun", name: "《乾坤匿跡術》", maxLv: 5, costMoney: 360, costYang: 0, effectPerLv: 10, desc: "逃離囚禁成功率 +8%/級，遭宿敵伏擊時所受傷害減免 10%/級。" },
    { id: "jianxin", name: "《太虛劍心訣》", maxLv: 5, costMoney: 500, costYang: 1, effectPerLv: 8,  desc: "淬鍊主角本源劍意，總武力上限永久提升 +8%/級。" },
    { id: "wanhua",  name: "《萬花攝神引》", maxLv: 5, costMoney: 360, costYang: 0, effectPerLv: 10, desc: "拜訪、增進感情與送禮獲得的好感額外加成 +10%/級。" },
    { id: "tianyan", name: "《天衍辟劫篇》", maxLv: 5, costMoney: 520, costYang: 1, effectPerLv: 3,  desc: "大境界突破機率永久 +3%/級，同時天劫致死風險永久 -3%/級。" },
    { id: "juqi",    name: "《聚靈吐納經》", maxLv: 5, costMoney: 400, costYang: 0, effectPerLv: 10, desc: "主角每日自然吐納修煉所得靈氣速率永久提升 +10%/級。" }
  ];

  // Five male-archetype personal romance milestone arcs (triggered at love 40 / 70 / 100)
  app.ROMANCE_MILESTONES = {
    sword_cold: {
      archetypeName: "清冷劍修專線",
      title100: "劍心唯君",
      stages: {
        40: {
          stageTitle: "寒霜初融 · 劍意微偏",
          body: "向來眼高於頂、心若冰霜的{NPC}，竟於暮雪紛飛之夜默默立在你的石階外，手裡握著一柄親手削製的溫玉護身劍符。他耳根藏在領口後微紅，聲線依舊清冷卻放輕了幾分：「順路罷了，拿著防身。」",
          choices: [
            { label: "笑著伸手連玉符帶他冰涼指尖一併握住", desc: "好感 +8 · 獨佔欲 +8", love: 8, lust: 8, lvup: 2, reply: "{NPC}指尖猛地一顫卻沒抽開，垂眸低聲道了句「胡鬧」，眼底冰霜卻徹底融化了一角。" },
            { label: "鄭重繫於腰間，許諾日後常去劍台陪他練劍", desc: "好感 +6 · 突破 +4%", love: 6, lust: 4, lvup: 4, reply: "{NPC}唇角極淡地揚起一絲弧度，輕輕點頭應下與你的劍台之約。" }
          ]
        },
        70: {
          stageTitle: "破冰傾心 · 寧負劍道",
          body: "月色如霜的問劍台邊，{NPC}練劍忽亂了章法。他收劍歸鞘，破天荒一步步逼近將你困在石柱與他懷抱之間，素來平靜的眼眸翻湧著壓抑許久的熾熱：「{PROTAG}，我修劍百年本該心無旁騖，如今劍鋒所指卻盡是你的名字。」",
          choices: [
            { label: "踮腳貼近他唇畔，低聲回應「那便把心交給我」", desc: "好感 +10 · 獨佔欲 +12", love: 10, lust: 12, lvup: 3, reply: "{NPC}呼吸驟亂，再也顧不得清冷自持，扣住你的後頸落下既克制又炙熱的深吻。" },
            { label: "握住他的劍柄溫言安撫，願與他並肩證道", desc: "好感 +9 · 突破 +5%", love: 9, lust: 6, lvup: 5, reply: "{NPC}將額頭抵在你肩窩輕輕歎息，許諾此生手中三尺青鋒只為護你周全。" }
          ]
        },
        100: {
          stageTitle: "終極定情 · 劍心唯君",
          body: "萬劍齊鳴的晨曦之中，{NPC}當著漫天劍影將自己的本命劍穗親手繫上你的手腕。他褪去所有高嶺之花的疏離，目光熾烈而虔誠地凝視你：「縱然前路天劫萬重，有你在側，這無上劍道方算圓滿。」",
          choices: [
            { label: "與他十指緊扣，共許山河萬年不負之約", desc: "解鎖稱號「劍心唯君」· 雙方突破 +8% · 收錄記憶冊", love: 10, lust: 10, lvup: 8, reply: "從此劍氣為聘、歲月為證，清冷劍修的一顆孤傲劍心徹底為你臣服。" }
          ]
        }
      }
    },
    buddha_vow: {
      archetypeName: "禁慾佛子專線",
      title100: "渡厄入塵",
      stages: {
        40: {
          stageTitle: "禪心微瀾 · 念珠初亂",
          body: "古剎白蓮池畔，素來六根清淨的{NPC}正閉目撥動佛珠，卻在你靠近身側的剎那停下指尖。他睜開眼望著你微微笑著的臉龐，喉結微不可察地滾動，輕歎道：「施主屢次擾亂貧僧清修，真是好大的業障。」",
          choices: [
            { label: "輕輕撥開他手裡念珠，笑問佛祖可曾教他躲人", desc: "好感 +8 · 獨佔欲 +9", love: 8, lust: 9, lvup: 2, reply: "{NPC}耳尖泛起克制的紅潮，低念一聲阿彌陀佛，卻始終沒有退開半步。" },
            { label: "陪他在白蓮池旁靜坐聽經，共品一盞清茶", desc: "好感 +6 · 渡劫護心", love: 6, lust: 4, lvup: 4, reply: "檀香嫋嫋間，{NPC}望向你的目光愈發溫柔慈悲，亦悄悄多了一縷紅塵牽掛。" }
          ]
        },
        70: {
          stageTitle: "甘墮紅塵 · 破戒相擁",
          body: "驟雨打落古殿屋簷，燭火搖曳的禪房裡，{NPC}親手摘下頸間戴了數十年的白玉佛珠放進你掌心。他眼尾泛紅、聲線低啞地貼近你耳廓：「萬卷佛經教我斷情絕愛，可唯獨遇見{PROTAG}，我甘願破此清戒。」",
          choices: [
            { label: "將佛珠繞上兩人交握的手腕，回應他的深情", desc: "好感 +10 · 獨佔欲 +12", love: 10, lust: 12, lvup: 3, reply: "白玉念珠在指間微涼相碰，禁慾高僧終於放下重重枷鎖將你緊緊擁入懷中。" },
            { label: "輕拭他眼角水光，柔聲道「紅塵有我陪你共渡」", desc: "好感 +9 · 突破 +5%", love: 9, lust: 7, lvup: 5, reply: "{NPC}閉目將臉埋進你的頸窩，久久不願放開這場他傾盡半生修行換來的溫暖。" }
          ]
        },
        100: {
          stageTitle: "終極定情 · 渡厄入塵",
          body: "晨鐘悠遠，白蓮盛開滿院。{NPC}一襲雪白僧衣在花雨中向你伸出手，眼底再無猶疑掙扎，唯有澄明如鏡的深愛：「不求獨登彼岸成佛，但求與{PROTAG}攜手紅塵，生生世世同修大道。」",
          choices: [
            { label: "牽起他的手，共赴這場萬劫不悔的紅塵之約", desc: "解鎖稱號「渡厄入塵」· 雙方突破 +8% · 收錄記憶冊", love: 10, lust: 10, lvup: 8, reply: "世人皆道佛子不染塵埃，唯有你知曉他藏在衣袖下最滾燙虔誠的一顆凡心。" }
          ]
        }
      }
    },
    demon_lord: {
      archetypeName: "偏執魔尊專線",
      title100: "魔心獨寵",
      stages: {
        40: {
          stageTitle: "魔焰灼目 · 獵物入網",
          body: "赤霧翻湧的山崖上，殺伐果斷的{NPC}忽地從暗影現身，修長指節輕挑起你一縷長髮，暗紅眼眸鎖死你的唇角低笑：「正道那些偽君子配不上你，合歡宗的玉面小郎君，倒不如早些跟本座回魔域。」",
          choices: [
            { label: "不退反進拍開他的手，反笑問他魔域拿得出什麼聘禮", desc: "好感 +9 · 獨佔欲 +10", love: 9, lust: 10, lvup: 2, reply: "{NPC}朗聲大笑，眼底興致更濃，竟當場把一枚稀有魔玉塞進你懷中當作定金。" },
            { label: "神色從容與他對酌一盞魔域烈酒", desc: "好感 +7 · 魔威微增", love: 7, lust: 6, lvup: 3, reply: "{NPC}欣賞你的膽識，望著你飲酒微紅的臉頰，眼神暗得幾乎要將你吞入腹中。" }
          ]
        },
        70: {
          stageTitle: "血海柔情 · 偏執成狂",
          body: "血月當空之夜，一向傲慢狠辣的{NPC}竟為你擋下一道暗算毒箭，肩頭滲血卻渾不在意，反手將你死死扣進懷裡低吼：「{PROTAG}，這天下誰敢動你一根寒毛我便屠他滿門——你也休想逃離我視線半步！」",
          choices: [
            { label: "心疼地替他敷藥包紮，吻住他發燙的唇堵住狠話", desc: "好感 +10 · 獨佔欲 +14", love: 10, lust: 14, lvup: 3, reply: "{NPC}僵了一瞬隨即反客為主加深這個吻，狂躁魔氣在你溫柔安撫下竟徹底溫順下來。" },
            { label: "回抱住他的腰身，輕聲道「我哪兒也不去」", desc: "好感 +9 · 突破 +5%", love: 9, lust: 8, lvup: 5, reply: "不可一世的魔道強者眼底竟浮現一抹脆弱的珍視，收緊雙臂彷彿擁住了全世界。" }
          ]
        },
        100: {
          stageTitle: "終極定情 · 魔心獨寵",
          body: "魔宮高座之上，{NPC}將半壁魔域印信交到你手中，單膝微屈親吻你的指背，低啞笑聲裡帶著不容置疑的寵溺：「世間萬靈皆可負我，唯獨{PROTAG}，是我此生唯一的軟肋與尊主。」",
          choices: [
            { label: "接過印信抬起他的下巴，笑納這份傾世偏愛", desc: "解鎖稱號「魔心獨寵」· 雙方突破 +8% · 收錄記憶冊", love: 10, lust: 10, lvup: 8, reply: "自此魔焰為炬、血海為盟，最狂妄的魔尊心甘情願為你俯首稱臣。" }
          ]
        }
      }
    },
    gentle_elder: {
      archetypeName: "溫潤尊長專線",
      title100: "春風長伴",
      stages: {
        40: {
          stageTitle: "燈下添香 · 溫柔偏愛",
          body: "夜露漸重，素來端方雅正的{NPC}特地提著食盒前來你的洞府，替你將散落桌案的功法卷軸一一理齊，又倒上一杯溫熱靈茶：「修行固然要緊，切莫熬壞身子。往後有什麼難處，隨時來尋我。」",
          choices: [
            { label: "歪頭笑著撒嬌，讓他親手餵一口桂花靈糕", desc: "好感 +8 · 獨佔欲 +7", love: 8, lust: 7, lvup: 2, reply: "{NPC}無奈失笑，眼底寵溺幾乎滿溢，指尖擦過你唇角時微微一頓，耳尖透紅。" },
            { label: "與他促膝長談功法疑難至夜深", desc: "好感 +6 · 突破 +4%", love: 6, lust: 4, lvup: 4, reply: "{NPC}傾囊相授數十年修行心得，溫潤眸光始終未曾自你身上移開。" }
          ]
        },
        70: {
          stageTitle: "克制決堤 · 暗藏執念",
          body: "春雨微醺的花亭裡，向來進退有度的{NPC}破例多飲了幾盞花釀。他忽然握住你欲收回的手腕，眼底罕見流露出一絲壓抑已久的佔有欲：「{PROTAG}，我總想著做個體面人護你長大，可看見別人靠近你，我卻再也裝不出大度了。」",
          choices: [
            { label: "主動坐進他懷中環住脖頸，輕笑「那便別裝了」", desc: "好感 +10 · 獨佔欲 +12", love: 10, lust: 12, lvup: 3, reply: "{NPC}低喚你的名字，多年克制化作綿密滾燙的親吻與緊緊相擁，溫柔底下盡是熾熱愛火。" },
            { label: "十指緊扣向他表明心跡，唯他最是無可替代", desc: "好感 +9 · 突破 +5%", love: 9, lust: 6, lvup: 5, reply: "{NPC}眉宇間最後一絲顧慮煙消雲散，柔聲起誓此後歲月定與你寸步不離。" }
          ]
        },
        100: {
          stageTitle: "終極定情 · 春風長伴",
          body: "漫山桃花紛飛之際，{NPC}親手為你簪上一枝溫玉桃花簪，目光溫潤卻比任何誓言都堅定：「歷盡仙途百載風霜，能與{PROTAG}朝夕相對、共看雲起雲落，便是我畢生所求之大道。」",
          choices: [
            { label: "依偎在他懷裡許下白首長生之諾", desc: "解鎖稱號「春風長伴」· 雙方突破 +8% · 收錄記憶冊", love: 10, lust: 10, lvup: 8, reply: "溫柔如玉的知音從此與你靈犀相通，無論塵世風雨皆為你撐起一片安寧晴空。" }
          ]
        }
      }
    },
    yao_clingy: {
      archetypeName: "赤誠妖君專線",
      title100: "靈獸結契",
      stages: {
        40: {
          stageTitle: "林間獻寶 · 直球親近",
          body: "剛從十萬大山跑回來的{NPC}眼睛亮晶晶地把一整籃剛摘的朱紅靈果塞進你懷裡，頭頂豎起的耳朵微微抖動，理直氣壯地湊近蹭著你肩頭：「這片山林最好吃的果子我都留給{PROTAG}了，你今天只准看我！」",
          choices: [
            { label: "笑著伸手揉揉他毛茸茸的耳尖誇他厲害", desc: "好感 +9 · 獨佔欲 +8", love: 9, lust: 8, lvup: 2, reply: "{NPC}頓時舒服得瞇起眼，整個人順勢貼進你懷中，喉間發出低沉又滿足的呼嚕聲。" },
            { label: "拿過靈果與他一人一半邊吃邊聊山中趣事", desc: "好感 +7 · 靈氣精進", love: 7, lust: 5, lvup: 3, reply: "{NPC}開心得身後尾巴晃個不停，吵著下次要帶你去看大山深處的螢火靈潭。" }
          ]
        },
        70: {
          stageTitle: "血脈共鳴 · 唯你為伴",
          body: "月華如水的靈潭岸邊，{NPC}收起平日孩子氣的嬉笑，金色豎瞳灼熱而專注地凝視著你，將一縷最珍貴的本源妖靈之息渡入你掌心：「妖族一生只認一個伴侶。{PROTAG}，我的血脈和心都已經刻上你的氣味了！」",
          choices: [
            { label: "回應他的炙熱，把臉貼近他心口聽那急促心跳", desc: "好感 +10 · 獨佔欲 +12", love: 10, lust: 12, lvup: 3, reply: "{NPC}雙臂猛地收緊將你整個圈進帶著山野草木清香的滾燙懷抱，細密親吻落下如雨。" },
            { label: "笑著點頭接受妖族伴侶之誓，與他靈氣交融", desc: "好感 +9 · 突破 +5%", love: 9, lust: 7, lvup: 5, reply: "妖靈金光在兩人周身環繞流轉，彼此氣機從此緊緊相繫、靈肉相通。" }
          ]
        },
        100: {
          stageTitle: "終極定情 · 靈獸結契",
          body: "星河垂落的萬妖山巔，{NPC}化出最華美威嚴的妖君本相載你騰雲遨遊九天，落下雲端後又化回俊美青年緊緊抱住你宣告：「從天上到人間，{PROTAG}永遠是我唯一的珍寶！」",
          choices: [
            { label: "笑著與他額頭相抵，結下永恆妖靈心契", desc: "解鎖稱號「靈獸結契」· 雙方突破 +8% · 收錄記憶冊", love: 10, lust: 10, lvup: 8, reply: "赤誠熾烈的愛意跨越人妖界限，這份毫無保留的偏愛將陪你走過漫長仙途。" }
          ]
        }
      }
    },
    spirit_sword: {
      archetypeName: "本命劍靈專線",
      title100: "劍魂相依",
      stages: {
        40: {
          stageTitle: "劍鳴護心 · 器魂初萌",
          body: "夜半風起，本命神劍無風自鳴。化作清冷銀衣青年的{NPC}自寒光中步出，靜靜為你披上外袍，指尖冰涼卻極其珍重地停在你的腕脈上：「{PROTAG}，你的每一次呼吸與心跳都與我劍骨相連。往後傷你者，皆須先問過我手中霜鋒。」",
          choices: [
            { label: "握住他微涼的手指貼近心口，讓劍魂感受你的體溫", desc: "好感 +9 · 獨佔欲 +8 · 突破 +3%", love: 9, lust: 8, lvup: 3, reply: "{NPC}瞳孔微縮，素來鋒利無情的劍靈竟在你掌心裡微微顫抖，低聲應道：「此生此世，劍只為君出鞘。」" },
            { label: "以自身精純真元替他溫養劍魂靈脈", desc: "好感 +7 · 突破 +4%", love: 7, lust: 5, lvup: 4, reply: "淡青劍輝在靜室中流轉如水，{NPC}眉眼間的冷意悄然化為只屬於你的溫柔。" }
          ]
        },
        70: {
          stageTitle: "人劍合一 · 蝕骨眷戀",
          body: "靜室靈霧瀰漫，{NPC}忽然自背後緊緊環住你的腰身，將下巴輕輕抵在你的肩窩。向來寡言克制的劍靈嗓音竟帶著難以壓抑的暗啞與執著：「{PROTAG}，他們都說劍不該生出私心……可每當你與外人親近，我劍心便如遭火灼。你本就是我的主人，只看我一人不好嗎？」",
          choices: [
            { label: "轉身吻上他微涼唇畔，低語「本命之劍無人可替」", desc: "好感 +10 · 獨佔欲 +12 · 突破 +4%", love: 10, lust: 12, lvup: 4, reply: "{NPC}呼吸驟然失控，收緊雙臂將你緊緊鎖在懷中，清冽劍氣瞬間染上炙熱深情。" },
            { label: "輕撫他銀白眉梢，許諾今生必定攜他同登仙途絕頂", desc: "好感 +9 · 突破 +6%", love: 9, lust: 7, lvup: 6, reply: "劍魂與你的元神發出璀璨共鳴，從此生死相依、威勢更勝往昔。" }
          ]
        },
        100: {
          stageTitle: "終極定情 · 劍魂相依",
          body: "萬里星輝映照洞府靈台，{NPC}單膝跪地將一縷與自身劍心相連的本源魂火呈至你眼前，抬眸時眼底盡是此生不移的虔誠與深愛：「身雖化自神鐵，心卻只為{PROTAG}而跳。無論塵世仙域，我願永遠作你的刃，亦作你的伴。」",
          choices: [
            { label: "牽起他十指緊扣，收下這份貫穿萬載的本命誓言", desc: "解鎖稱號「劍魂相依」· 雙方突破 +8% · 收錄記憶冊", love: 10, lust: 10, lvup: 8, reply: "銀輝化作纏繞兩人指間的無形劍契，這柄為你而生的絕世神劍徹底有了歸宿。" }
          ]
        }
      }
    },
    spirit_dragon: {
      archetypeName: "蒼龍龍君專線",
      title100: "真龍護世",
      stages: {
        40: {
          stageTitle: "鱗光初現 · 傲龍護食",
          body: "甫化人形不久的蒼龍龍君{NPC}眉間猶帶一抹淡青龍紋，威嚴俊朗卻總喜歡霸道地把你圈在雲床內側。他隨手把從東海水府尋來的夜明靈珠塞進你懷中，金瞳微瞇：「{PROTAG}既孵化了本君，這九州的珍寶都該先歸你，而你——自然歸本君。」",
          choices: [
            { label: "笑著伸手輕觸他耳畔隱現的溫潤龍角", desc: "好感 +9 · 獨佔欲 +9 · 突破 +3%", love: 9, lust: 9, lvup: 3, reply: "{NPC}渾身猛地一僵，耳根瞬間燒紅，卻硬是沒有躲開，只低哼一聲反手將你按進懷裡。" },
            { label: "欣然收下海淵靈珠並與他共飲百年靈釀", desc: "好感 +7 · 突破 +4%", love: 7, lust: 5, lvup: 4, reply: "龍君見你展顏，眉梢盡是藏不住的得意與溫柔，承諾往後替你鎮守洞府無虞。" }
          ]
        },
        70: {
          stageTitle: "逆鱗為契 · 傲骨俯首",
          body: "雷雲滾動的山巔夜雨裡，{NPC}展開浩蕩龍威替你擋去漫天寒雨，隨後竟親手拉過你的指尖按在自己心口那片最致命的逆鱗上。他金色龍瞳深邃滾燙：「真龍逆鱗觸之即死，唯獨{PROTAG}，我甘願將命門與心魂一併交給你掌管。」",
          choices: [
            { label: "踮腳吻上他滾燙的鎖骨，承諾一生護他逆鱗周全", desc: "好感 +10 · 獨佔欲 +12 · 突破 +4%", love: 10, lust: 12, lvup: 4, reply: "一聲低沉龍吟響徹雲霄，{NPC}將你打橫抱起抵在石壁上深吻，熾熱龍息令夜雨都化作氤氳霧氣。" },
            { label: "以自身精元與龍氣相融，共訂太古龍族伴侶之盟", desc: "好感 +9 · 突破 +6%", love: 9, lust: 8, lvup: 6, reply: "青金龍紋在兩人掌心交相輝映，從此天地劫難亦無法將你們分開。" }
          ]
        },
        100: {
          stageTitle: "終極定情 · 真龍護世",
          body: "九重祥雲翻湧，蒼龍龍君{NPC}化作千丈青龍繞峰盤旋三匝後重歸俊美青年之姿，執起你的手落下一枚溫熱吻痕：「萬族皆尊本君為蒼龍之主，可唯獨在{PROTAG}面前，我甘作你一人的守護之龍，生生世世永不背離。」",
          choices: [
            { label: "與他攜手並立雲端，共證真龍護世之約", desc: "解鎖稱號「真龍護世」· 雙方突破 +8% · 收錄記憶冊", love: 10, lust: 10, lvup: 8, reply: "雲霞漫天化作金紅喜色，太古蒼龍從此只為你一人斂去傲氣、守護終生。" }
          ]
        }
      }
    },
    spirit_phoenix: {
      archetypeName: "赤鳳鳳君專線",
      title100: "鳳凰于飛",
      stages: {
        40: {
          stageTitle: "緋羽暖懷 · 鳳炎生情",
          body: "衣袂流轉赤金流火的鳳君{NPC}眉眼穠麗張揚，正把玩著一枚自己褪下的溫熱鳳羽。見你走進靜室，他眼波流轉笑意瀲灩，親手將那支散發暖意的赤羽別在你髮間：「{PROTAG}身子總畏寒，戴著本君的尾羽，走到哪裡都帶著我的氣息，旁人便不敢輕易覬覦了。」",
          choices: [
            { label: "笑著靠進他散發暖香的懷裡，誇他尾羽最是好看", desc: "好感 +9 · 獨佔欲 +9 · 突破 +3%", love: 9, lust: 9, lvup: 3, reply: "{NPC}眼尾笑意愈發妖冶動人，修長指尖勾起你一縷墨髮輕吻：「小嘴真甜，今晚可不許推開我。」" },
            { label: "以神識溫柔梳理他羽翼間殘留的涅槃靈火", desc: "好感 +7 · 突破 +4%", love: 7, lust: 5, lvup: 4, reply: "赤金火光溫順地纏繞在你指間，鳳君滿眼眷戀地靠在你肩頭低語。" }
          ]
        },
        70: {
          stageTitle: "涅槃同心 · 烈火傾情",
          body: "梧桐夜色裡火樹銀花，{NPC}罕見地收起了平日戲謔風流的笑意，赤金眼眸倒映著你的身影，一字一句炙熱如熔金：「鳳凰歷劫涅槃本該孤傲獨行，直到被{PROTAG}以心血孵出那日，我便知曉——若前路沒有你，縱然長生不滅又有何趣？」",
          choices: [
            { label: "捧住他俊美微燙的臉頰主動深吻，回應他的赤誠烈火", desc: "好感 +10 · 獨佔欲 +12 · 突破 +4%", love: 10, lust: 12, lvup: 4, reply: "{NPC}眸中燃起奪目喜悅，反手扣緊你的腰肢深深回吻，漫天赤羽化作暖雪紛落帳前。" },
            { label: "與他交換一縷元神真火，許諾生死涅槃皆共渡", desc: "好感 +9 · 突破 +6%", love: 9, lust: 8, lvup: 6, reply: "鳳炎與合歡靈息相融相生，兩人修為與心意皆臻圓滿之境。" }
          ]
        },
        100: {
          stageTitle: "終極定情 · 鳳凰于飛",
          body: "百鳥朝鳴的朝霞之中，赤鳳鳳君{NPC}展開絢爛流火羽翼將你溫柔擁入懷中，在漫天金紅霞光裡輕吻你的額頭：「世人歌詠鳳凰于飛，今日起，你我雙羽相依、共翱九霄，縱歷萬劫亦永不相負。」",
          choices: [
            { label: "含笑依偎在他羽翼之下，共譜鳳凰于飛傳奇", desc: "解鎖稱號「鳳凰于飛」· 雙方突破 +8% · 收錄記憶冊", love: 10, lust: 10, lvup: 8, reply: "赤金鳳鳴響徹九州雲海，這場熾烈絢爛的紅塵情緣自此銘刻仙史。" }
          ]
        }
      }
    },
    yaowang_healer: {
      archetypeName: "藥王谷岐黃專線",
      title100: "岐黃鎖心",
      stages: {
        40: {
          stageTitle: "藥香試毒 · 掌心溫脈",
          body: "百草藥廬裡藥煙嫋嫋，藥王谷的{NPC}正垂眸替你診脈，修長冰涼的指尖久久按在你的腕側不肯移開。他從玉瓶倒出一粒清甜溫潤的新煉靈丹抵到你唇邊，眼底帶著醫修特有的溫柔偏執：「這枚培元新丹我親口試過七回毒，唯獨{PROTAG}吃了最合適。」",
          choices: [
            { label: "就著他的指尖含下靈丹，舌尖輕輕擦過他指腹", desc: "好感 +9 · 獨佔欲 +10 · 恢復氣血", love: 9, lust: 10, lvup: 2, reply: "{NPC}耳尖驟紅，呼吸亂了一拍卻並未抽手，反而順勢以拇指輕摩你的唇角低歎：「小壞蛋，故意折騰大夫麼。」" },
            { label: "虛心向他請教藥理丹火，與他並肩分揀靈草", desc: "好感 +7 · 突破 +4%", love: 7, lust: 4, lvup: 4, reply: "滿室草木清香裡，{NPC}望向你的眸光愈發專注溫柔，暗暗決定往後要將最好的靈藥皆留給你。" }
          ]
        },
        70: {
          stageTitle: "以身入藥 · 唯君無解",
          body: "深秋夜雨敲打藥窗，{NPC}親自替你敷完溫熱活血藥膏，忽然雙手撐在你身側將你困在矮榻之間。素來冷靜自持的妙手仙醫眼尾泛紅、嗓音低啞：「天下奇毒百草我皆能配出解藥，偏偏對{PROTAG}動了心這樁病，我越治越沉重……你說該怎麼辦？」",
          choices: [
            { label: "環住他的頸項拉近距離，輕笑「那便用我來當你的藥」", desc: "好感 +10 · 獨佔欲 +13 · 突破 +3%", love: 10, lust: 13, lvup: 3, reply: "{NPC}低笑一聲徹底卸下克制，吻落得細密滾燙，滿身苦澀草藥香瞬間化作纏綿甜意。" },
            { label: "十指相扣輕撫他眉眼，承諾往後相伴不再叫他孤單", desc: "好感 +9 · 突破 +5%", love: 9, lust: 7, lvup: 5, reply: "{NPC}閉目將額頭輕抵在你肩窩，緊繃多日的心弦終於覓得最安穩的歸處。" }
          ]
        },
        100: {
          stageTitle: "終極定情 · 岐黃鎖心",
          body: "漫谷靈芝開花之日，{NPC}將自己煉製九載的本命溫心藥佩繫在你的腰間，眼眸澄澈而炙熱：「醫者能救世間萬靈，卻只願此生私心偏向{PROTAG}一人。從此你的脈息與長生，都交由我親手守護。」",
          choices: [
            { label: "收下溫心藥佩與他相擁，結下岐黃鎖心之誓", desc: "解鎖稱號「岐黃鎖心」· 雙方突破 +8% · 收錄記憶冊", love: 10, lust: 10, lvup: 8, reply: "藥香繞樑不散，妙手仙醫的一顆赤誠醫心從此只為你一人跳動。" }
          ]
        }
      }
    },
    miaoyin_virtuoso: {
      archetypeName: "妙音門雅樂專線",
      title100: "曲斷紅塵",
      stages: {
        40: {
          stageTitle: "清溪孤曲 · 知音初逢",
          body: "雲水畫舫之上晚風輕拂，妙音門的{NPC}懷抱七弦古琴，指尖流瀉出如泉水叮咚的清雅琴音。一曲未終，他忽而抬起瀲灩桃花眼鎖定站在欄邊的你，含笑勾唇：「這曲《相思引》本不外傳，唯獨{PROTAG}來了，我才肯彈給知音聽。」",
          choices: [
            { label: "走上前坐到他身側，邀他手把手教自己撥動琴弦", desc: "好感 +9 · 獨佔欲 +9", love: 9, lust: 9, lvup: 2, reply: "{NPC}自背後將你溫柔圈進懷裡，滾燙吐息就落在你的耳畔，琴音漸漸亂了節拍卻更添旖旎。" },
            { label: "以清冽靈笛相和，與他合奏一曲高山流水", desc: "好感 +7 · 突破 +4%", love: 7, lust: 5, lvup: 4, reply: "琴笛合鳴震落漫天花瓣，{NPC}眼波流轉望著你，心中早已暗自生根。" }
          ]
        },
        70: {
          stageTitle: "餘音勾魂 · 醉臥畫舫",
          body: "月映江心之夜，紗帳隨波微晃。平日風流雅緻、萬花叢中過片葉不沾身的{NPC}竟罕見地卸下從容笑面，修長手指緊緊攥住你的衣帶、眼底泛著水光低語：「我彈過無數情曲惑人耳目，到頭來反倒被{PROTAG}一個眼神勾走了三魂七魄。」",
          choices: [
            { label: "指尖輕挑他下巴笑著回吻，令他只許為自己奏曲", desc: "好感 +10 · 獨佔欲 +12 · 突破 +3%", love: 10, lust: 12, lvup: 3, reply: "{NPC}喉間溢出一聲低軟輕笑，反客為主將你壓進軟墊錦被之間深吻不已。" },
            { label: "溫柔抱緊他輕拍背脊，許諾今生唯他是無可替代的知音", desc: "好感 +9 · 突破 +5%", love: 9, lust: 7, lvup: 5, reply: "江上燈火搖曳，風流琴修眼底浮現前所未有的安穩與虔誠。" }
          ]
        },
        100: {
          stageTitle: "終極定情 · 曲斷紅塵",
          body: "花燈照徹十里長江，{NPC}親手將一縷本命琴絲繫上兩人手腕，笑意明媚而深情：「從今往後，這世間千山萬水、紅塵絲竹，我只為{PROTAG}一人而鳴。有你在側，便是人間絕響。」",
          choices: [
            { label: "與他十指相纏，共譜一世曲斷紅塵之約", desc: "解鎖稱號「曲斷紅塵」· 雙方突破 +8% · 收錄記憶冊", love: 10, lust: 10, lvup: 8, reply: "琴瑟和鳴響徹雲江，最風流雅緻的樂修徹底為你一人封弦定心。" }
          ]
        }
      }
    },
    xingji_seer: {
      archetypeName: "星機閣占星專線",
      title100: "星軌同命",
      stages: {
        40: {
          stageTitle: "紫微動盪 · 命線交纏",
          body: "九重觀星台夜風微涼，星機閣的{NPC}凝視懸浮半空的銀色星盤良久，修長指尖忽然一頓。他轉身將外袍披在剛登台的你肩頭，眸色深沉莫測：「我算出自己今歲有一場避無可避的情劫，起初還不信……直到星軌盡頭映出{PROTAG}的臉。」",
          choices: [
            { label: "笑著湊近他耳畔低問「那這場情劫，閣下敢接麼」", desc: "好感 +9 · 獨佔欲 +9", love: 9, lust: 9, lvup: 3, reply: "{NPC}眼底掠過一絲縱容暗芒，輕握你的手腕按向自己微亂心口：「既已入局，便由不得我退了。」" },
            { label: "陪他共觀星河推演氣運，請教天機奧妙", desc: "好感 +7 · 突破 +5%", love: 7, lust: 4, lvup: 5, reply: "萬千星輝灑落二人肩頭，{NPC}難得卸下防備，將平生最隱秘的卦象與你分享。" }
          ]
        },
        70: {
          stageTitle: "逆天改卦 · 唯戀一人",
          body: "星盤裂開一絲微光，向來信奉天道定數的{NPC}竟當著你的面拂袖震散了原本示警「情深必傷」的卦象！他一把將你扣進帶著清冽雪松氣息的懷抱，嗓音沙啞發顫：「去他的天命孤煞——若星軌要我與{PROTAG}分離，我便親手改寫這方天機！」",
          choices: [
            { label: "迎上他熾熱雙唇深吻，與他一同對抗所謂天命", desc: "好感 +10 · 獨佔欲 +13 · 突破 +4%", love: 10, lust: 13, lvup: 4, reply: "{NPC}呼吸徹底潰散，收緊雙臂將你緊密嵌入懷中，神算無雙的雙眸此刻只映出你一人。" },
            { label: "輕拭他唇邊微滲血絲，溫言勸他珍重元神共渡前路", desc: "好感 +9 · 突破 +6%", love: 9, lust: 8, lvup: 6, reply: "他低歎著將臉埋進你頸窩，生平頭一次慶幸自己沒能算準這場心動。" }
          ]
        },
        100: {
          stageTitle: "終極定情 · 星軌同命",
          body: "銀河垂落星台，{NPC}將半枚刻有雙星並輝紋樣的本命星印放入你掌心，目光堅定如亙古星辰：「縱然三界星海寂滅，我與{PROTAG}的命線已徹底交織成結，生生世世永不相離。」",
          choices: [
            { label: "緊握星印與他額頭相抵，立下星軌同命之誓", desc: "解鎖稱號「星軌同命」· 雙方突破 +8% · 收錄記憶冊", love: 10, lust: 10, lvup: 8, reply: "滿天繁星同時大亮，窺盡天機的星君從此只把你視為唯一命數。" }
          ]
        }
      }
    },
    noble_heir: {
      archetypeName: "修仙世家貴子專線",
      title100: "世家獨寵",
      stages: {
        40: {
          stageTitle: "錦繡千金 · 唯博君笑",
          body: "雲頂仙樓最雅緻的包廂裡，修仙世家貴公子{NPC}隨手推過一隻嵌滿夜明珠的紫檀寶匣，骨節分明的手輕輕替你斟滿百年靈茶。他揚眉含笑、神采張揚卻獨對你細膩溫存：「族老催我相看門當戶對的世家聯姻，被我全推了——這九州之中，唯有{PROTAG}配得上本公子動心。」",
          choices: [
            { label: "勾起唇角接過寶匣，笑問他打算拿什麼留住自己", desc: "好感 +9 · 獨佔欲 +10", love: 9, lust: 10, lvup: 2, reply: "{NPC}眼底燃起灼熱興致，傾身貼近你低笑：「半座商會與我整個人，夠不夠？」" },
            { label: "婉拒厚重財禮，只願與他拋開家世自在對酌", desc: "好感 +8 · 突破 +4%", love: 8, lust: 5, lvup: 4, reply: "{NPC}先是一愣隨即朗聲大笑，眼底珍視更添三分：「難怪全修真界只有你最教我放不下。」" }
          ]
        },
        70: {
          stageTitle: "力排眾議 · 護君周全",
          body: "世家祖祠外燈火通明，{NPC}剛與反對你們往來的幾位族老激烈爭執完畢，衣袖微皺卻一眼望見等在長階下的你。他快步上前將你緊緊擁入懷中，語氣堅定而熾烈：「家主之位我能爭來，仙商財脈我能守住，唯獨{PROTAG}，誰也別想逼我放手！」",
          choices: [
            { label: "輕輕吻去他眉間倦意，回抱住他並肩面對一切", desc: "好感 +10 · 獨佔欲 +12 · 突破 +4%", love: 10, lust: 12, lvup: 4, reply: "{NPC}眼眶微熱，反手托起你的後腦落下珍重深吻，從此無論門第風雨皆擋在你身前。" },
            { label: "握住他的手展露實力，笑言有自己在絕不叫他受委屈", desc: "好感 +9 · 突破 +5%", love: 9, lust: 7, lvup: 5, reply: "{NPC}驕傲又心動地望著你，只覺此生得遇知己伴侶夫復何求。" }
          ]
        },
        100: {
          stageTitle: "終極定情 · 世家獨寵",
          body: "十里紅妝鋪滿仙坊長街，{NPC}當著九州望族賓客之面將家主私印親手交到你掌中，眉目飛揚而深情：「世人皆羨我坐擁萬貫靈石，唯有我自知，能牽住{PROTAG}的手，才是我此生最無價的奇珍。」",
          choices: [
            { label: "笑納私印與他攜手步入花雨，共許一世榮華相守", desc: "解鎖稱號「世家獨寵」· 雙方突破 +8% · 收錄記憶冊", love: 10, lust: 10, lvup: 8, reply: "名門貴公子以滿城盛景為聘，此生所有偏愛與榮耀唯獨傾注於你一人。" }
          ]
        }
      }
    },
    rogue_wanderer: {
      archetypeName: "逍遙散修專線",
      title100: "逍遙共白頭",
      stages: {
        40: {
          stageTitle: "荒野篝火 · 生死分酒",
          body: "古道破廟外大雨滂沱，浪跡九州的散修{NPC}把身上唯一一件乾燥外袍搭在你肩上，自己隨性靠著石柱撥弄篝火，遞來一壺帶著山野果香的烈酒笑道：「我們做散修的沒靠山沒宗門，遇見順眼的人不容易。{PROTAG}，這口酒我敬你。」",
          choices: [
            { label: "湊過去與他同飲一壺，笑說往後你的洞府永遠為他留門", desc: "好感 +9 · 獨佔欲 +9", love: 9, lust: 9, lvup: 3, reply: "{NPC}握著酒壺的手微微一滯，耳尖在火光映照下發紅，低笑著往你身邊靠得更近。" },
            { label: "拿出上好傷藥替他包紮闖蕩秘境留下的舊傷", desc: "好感 +8 · 突破 +4%", love: 8, lust: 5, lvup: 4, reply: "習慣了獨來獨往的散修望著你認真的側臉，心頭堅冰悄然融成滿腔暖流。" }
          ]
        },
        70: {
          stageTitle: "劍擋風霜 · 不願再漂泊",
          body: "殘陽如血的山谷間，{NPC}剛替你斬退幾名攔路劫修，隨手抹去臉頰血漬便轉身緊張檢查你可有受傷。向來灑脫不羈的漢子忽然紅了眼尾、嗓音發緊地扣住你雙肩：「以前我覺得四海為家最自在，可遇見{PROTAG}以後，我只想守在你身旁哪兒也不去了。」",
          choices: [
            { label: "仰起臉吻上他帶著血氣與酒香的唇，緊緊回抱住他", desc: "好感 +10 · 獨佔欲 +12 · 突破 +4%", love: 10, lust: 12, lvup: 4, reply: "{NPC}猛地將你抱起抵在山石邊熱烈深吻，滿腔壓抑的赤誠愛火徹底傾瀉而出。" },
            { label: "替他拂去塵土，柔聲答應以後天涯海角一同去闖", desc: "好感 +9 · 突破 +5%", love: 9, lust: 8, lvup: 5, reply: "{NPC}眼底亮起比星辰還耀眼的光彩，握緊你的手許下生死不棄的江湖誓言。" }
          ]
        },
        100: {
          stageTitle: "終極定情 · 逍遙共白頭",
          body: "山巔朝霧散盡，{NPC}將自己珍藏多年的那枚平安護身玉符掛上你的頸間，笑得比陽光還炙熱真誠：「沒有十大仙門的排場，但我這條命、這把劍和整顆心都歸{PROTAG}。從此紅塵萬里，我們逍遙共白頭。」",
          choices: [
            { label: "握緊玉符靠在他寬厚懷抱裡，共赴逍遙白頭之約", desc: "解鎖稱號「逍遙共白頭」· 雙方突破 +8% · 收錄記憶冊", love: 10, lust: 10, lvup: 8, reply: "天地為證、山河作伴，自由不羈的江湖客甘願為你一人收帆泊岸。" }
          ]
        }
      }
    },
    hehuan_kindred: {
      archetypeName: "合歡同門專線",
      title100: "紅塵雙棲",
      stages: {
        40: {
          stageTitle: "紅紗論情 · 假戲真做",
          body: "桃花紛飛的合歡靈峰涼亭裡，同門師兄弟{NPC}搖著描金摺扇笑得眉眼彎彎，指尖輕勾起你一縷垂落青絲：「咱們合歡宗弟子最講究萬花叢中不動真心，可怎麼偏偏到了{PROTAG}這兒，師兄我連瞧一眼旁人都覺索然無味？」",
          choices: [
            { label: "順勢靠進他懷裡搶過摺扇，挑眉問他敢不敢只守自己", desc: "好感 +9 · 獨佔欲 +10", love: 9, lust: 10, lvup: 2, reply: "{NPC}眼底笑意一收化作深沉滾燙，反手扣緊你的細腰低啞道：「你若點頭，我便敢為你斷了滿山桃花。」" },
            { label: "與他切磋合歡心法運轉法門，彼此靈息共鳴", desc: "好感 +7 · 突破 +4%", love: 7, lust: 5, lvup: 4, reply: "同源靈氣水乳交融，兩人默契更進一步，眼波交會間早已情意暗生。" }
          ]
        },
        70: {
          stageTitle: "情海定錨 · 甘為君痴",
          body: "紅燭微晃的洞府內，平日裡最擅調情說笑的{NPC}此刻竟安靜地從背後緊抱住你，下巴抵著你的肩頭低聲呢喃：「別人都說合歡宗人多情卻無心，唯有{PROTAG}知道，我把唯一一顆真心早早藏進你袖子裡了，你可千萬別弄丟。」",
          choices: [
            { label: "轉身與他十指緊扣深吻，將這份真心牢牢鎖在身邊", desc: "好感 +10 · 獨佔欲 +13 · 突破 +3%", love: 10, lust: 13, lvup: 3, reply: "{NPC}激動得指尖輕顫，熱烈回應你的親吻，漫室桃花香裡唯有兩人急促心跳。" },
            { label: "笑著將定情香囊繫在他腰間，許諾往後同門雙棲共證大道", desc: "好感 +9 · 突破 +5%", love: 9, lust: 7, lvup: 5, reply: "{NPC}珍重撫摸香囊，眼角笑意溫柔得幾乎要溢出來。" }
          ]
        },
        100: {
          stageTitle: "終極定情 · 紅塵雙棲",
          body: "合歡花海盛放如霞，{NPC}牽著你的手並肩立於靈峰之巔，眸中光華璀璨而專一：「歷遍紅塵百態才懂，唯有與{PROTAG}靈肉契合、心心相印，方是合歡大道之極致。此生此世，願為比翼雙棲。」",
          choices: [
            { label: "含笑執手相擁，成就合歡宗紅塵雙棲美談", desc: "解鎖稱號「紅塵雙棲」· 雙方突破 +8% · 收錄記憶冊", love: 10, lust: 10, lvup: 8, reply: "滿峰桃花隨風齊舞，同門情深終成三界艷羨的雙棲仙眷。" }
          ]
        }
      }
    }
  };

  // Multi-ending catalog with permanent cross-reincarnation legacy bonuses
  app.ENDINGS_CATALOG = [
    {
      id: "ascend_pair",
      name: "攜侶雙飛仙眷",
      condDesc: "擁有在世正室道侶（好感 ≥ 95）並突破至合體／渡劫／飛升境",
      legacyDesc: "下世輪迴永久加成：所有熟人好感增幅 +12%",
      bonus: { lovePct: 12 }
    },
    {
      id: "harem_emperor",
      name: "紅塵帝君 · 後宮滿堂",
      condDesc: "同時擁有正室道侶與至少 3 位側君道伴",
      legacyDesc: "下世輪迴永久加成：開局額外獲得純粹陽氣 +2",
      bonus: { startYang: 2 }
    },
    {
      id: "demon_sovereign",
      name: "一代合歡魔主",
      condDesc: "魔道威名達 60 以上，或魔域交好達 Lv.2 且境界達元嬰以上",
      legacyDesc: "下世輪迴永久加成：主角總武力上限 +10%",
      bonus: { atkPct: 10 }
    },
    {
      id: "clan_patriarch",
      name: "百代仙族老祖",
      condDesc: "膝下育有至少 3 名子嗣，或已有第三代愛孫誕生",
      legacyDesc: "下世輪迴永久加成：後代誕生高階靈根機率大幅提升",
      bonus: { heirRootBoost: 1 }
    },
    {
      id: "sect_hegemon",
      name: "萬世仙門宗主",
      condDesc: "登臨合歡宗宗主大位（分神期以上）並頒布過宗主政令",
      legacyDesc: "下世輪迴永久加成：每世開局靈石 +600",
      bonus: { startMoney: 600 }
    },
    {
      id: "lone_immortal",
      name: "無上問道仙尊",
      condDesc: "修為突破至大乘期（含）以上或白日飛升上界",
      legacyDesc: "下世輪迴永久加成：每日修煉靈氣 +10% · 突破率 +4%",
      bonus: { expPct: 10, lvupAdd: 4 }
    },
    {
      id: "custom_sect_lord",
      name: "萬宗共主 · 開山祖師",
      condDesc: "開山創立自訂宗門並將任一宗門設施升至 Lv.3 以上",
      legacyDesc: "下世輪迴永久加成：開局靈石 +800 · 每日靈氣 +6%",
      bonus: { startMoney: 800, expPct: 6 }
    },
    {
      id: "master_taboo",
      name: "欺師證道 · 禁愛相守",
      condDesc: "與曾經拜師之恩師好感達 95 以上並結為正室或側君",
      legacyDesc: "下世輪迴永久加成：好感增幅 +10% · 陽氣 +1",
      bonus: { lovePct: 10, startYang: 1 }
    },
    {
      id: "cauldron_rebel",
      name: "囚籠破天 · 逆命翻盤",
      condDesc: "曾淪為他人爐鼎卻成功破陣脫困，並修成合體期以上",
      legacyDesc: "下世輪迴永久加成：總武力上限 +12%",
      bonus: { atkPct: 12 }
    },
    {
      id: "heart_demon_lord",
      name: "滅世魔尊 · 執念成聖",
      condDesc: "魔道威名達 90 以上或經歷心魔大劫不滅且達分神期",
      legacyDesc: "下世輪迴永久加成：武力 +8% · 開局陽氣 +2",
      bonus: { atkPct: 8, startYang: 2 }
    },
    {
      id: "pure_love_eternal",
      name: "一生一世一雙人",
      condDesc: "在「純愛單線」天命模式或僅結 1 位正室且零側君零爐鼎下修成渡劫／飛升",
      legacyDesc: "下世輪迴永久加成：好感增幅 +15% · 突破率 +5%",
      bonus: { lovePct: 15, lvupAdd: 5 }
    },
    {
      id: "immortal_emperor",
      name: "太虛仙帝 · 掌御仙庭",
      condDesc: "飛升太虛仙域並累積仙功達 600 以上且投效四大仙庭之一",
      legacyDesc: "下世輪迴永久加成：修煉靈氣 +12% · 開局靈石 +500",
      bonus: { expPct: 12, startMoney: 500 }
    }
  ];

  // Tactical 3-round duel moves (including Partner Assist Combo & Secret Ultimate Art)
  app.DUEL_MOVES = [
    { id: "sword_strike",    name: "凌厲劍訣",     beats: "charm_disrupt", desc: "凝聚真元正面猛攻，剋制敵方擾心與蓄勢招式。", once: false },
    { id: "spirit_guard",    name: "護體靈陣",     beats: "sword_strike",  desc: "布陣化解敵方凌厲強攻並反震敵身，順勢回氣。", once: false },
    { id: "charm_disrupt",   name: "合歡擾心",     beats: "spirit_guard",  desc: "以合歡秘音破除龜縮靈陣，擾亂敵人心神大幅降防。", once: false },
    { id: "artifact_burst",  name: "催動本命法寶", beats: null,            desc: "祭出隨身最強法寶爆發高額真實傷害（每戰限用 1 次）。", once: true },
    { id: "ally_combo",      name: "道侶靈伴合擊", beats: null,            desc: "與同行助戰之摯愛或靈伴發動雙人絕殺合擊並大幅減傷（每戰限用 1 次）。", once: true },
    { id: "secret_ultimate", name: "秘技體質絕招", beats: null,            desc: "引動本命劍意、先天體質或高階秘技爆發破陣絕殺（每戰限用 1 次）。", once: true },
    { id: "beast_art",       name: "喚御靈神獸神通", beats: null,          desc: "召喚出陣護法之御靈園神獸釋放專屬太古本命神通（需有出陣靈獸 · 每戰限用 1 次）。", once: true }
  ];

  // Interactive Jade Slip private correspondence templates (6 categories)
  app.JADE_SLIP_TEMPLATES = {
    miss_invite: {
      tag: "思念傳書",
      title: "月下傳音 · 遙寄相思",
      body: "{CALL}見字如晤：近來山中夜露漸濃，案頭靈茶總覺少了幾分昔日並肩對酌的甘甜。不知{CALL}近日修行可還安好？若得片刻閒暇，可願允我赴你洞府小敘幾日？",
      choices: [
        { label: "回訊邀他即刻來洞府小住十四日", desc: "對方動身小住 14 日 · 好感 +6 · 獨佔欲 +4", love: 6, lust: 4, guestArrive: true, reply: "{NPC}收到回簡後欣喜若狂，當即駕起遁光趕往你的洞府前來小住相伴！" },
        { label: "隨簡附上一段修煉心得與綿長思念", desc: "好感 +5 · 雙方靈氣精進", love: 5, lust: 2, exp: 260, targetExp: 420, reply: "{NPC}反覆細讀你的字句，只覺胸口暖流湧動，連帶著靈海也清明暢達了幾分。" },
        { label: "溫言囑咐他專心閉關，改日再聚", desc: "好感 +3 · 突破機率 +2%", love: 3, lust: 0, lvup: 2, reply: "{NPC}雖略感失落，仍乖乖聽從你的叮囑收心靜修，期待破關重逢之日。" }
      ]
    },
    jealous_probe: {
      tag: "暗醋試探",
      title: "語帶酸意 · 問心傳簡",
      body: "{CALL}近來在修真界倒真是名動四方，聽聞不少宗門俊傑頻頻登門拜訪。我雖知合歡宗門風素來灑脫，可每回聽見旁人提起你與他人談笑風生，心頭總難免泛起酸意……在你心裡，可還記得我？",
      choices: [
        { label: "軟聲回信哄他最特別，邀他來洞府獨處", desc: "對方動身小住 14 日 · 好感 +8 · 獨佔欲 +3", love: 8, lust: 3, guestArrive: true, reply: "{NPC}讀罷你滿紙偏愛之語，心頭酸意頓時化為濃甜笑意，迫不及待動身前來尋你！" },
        { label: "笑著回簡打趣他吃醋模樣尤為動人", desc: "好感 +5 · 獨佔欲 +8", love: 5, lust: 8, reply: "{NPC}握著玉簡耳根發燙，既惱你明知故問又愈發難以自拔，暗暗記下這筆帳。" },
        { label: "坦誠回應相交貴在交心，並回贈安神靈茶", desc: "好感 +6 · 獨佔欲 -4", love: 6, lust: -4, reply: "{NPC}見你態度真誠坦蕩，胸中鬱結散去大半，回覆願長伴左右不生無謂猜忌。" }
      ]
    },
    heir_guidance: {
      tag: "門下請益",
      title: "子徒傳訊 · 請教道途",
      body: "{CALL}安好：弟子近日演練心法時於經脈周天處略感滯澀，幾番推演仍難得要領，特地以玉簡傳訊向{CALL}請益指點，盼能早日精進修為替您分憂！",
      choices: [
        { label: "詳解心法關竅回信指點迷津", desc: "好感 +7 · 對方靈氣大增 · 自身教學相長", love: 7, lust: 1, exp: 200, targetExp: 1100, reply: "{NPC}得你細心提點頓時豁然開朗，苦修多日的瓶頸豁然貫通，對你敬愛更深！" },
        { label: "隨玉簡寄去 120 靈石資助其購置靈材", desc: "花費 120 靈石 · 好感 +9 · 對方靈氣精進", moneyCost: 120, love: 9, lust: 2, targetExp: 700, reply: "{NPC}捧著沉甸甸的靈石感動不已，鄭重立誓定當刻苦修行絕不負你的栽培！" },
        { label: "溫言誇獎其勤勉，傳授穩固道心之法", desc: "好感 +6 · 對方突破率 +4%", love: 6, lust: 1, targetLvup: 4, reply: "{NPC}深受鼓舞，道心愈發穩固清明，日後破境之機又多出幾分把握。" }
      ]
    },
    secret_tip: {
      tag: "同道密報",
      title: "坊市奇聞 · 順道贈禮",
      body: "{CALL}展信佳：前幾日我在外遊歷時偶獲一樁修真界秘聞與些許靈石盈餘，第一個便想著分與你共享。宗門事務繁忙，還望你萬事保重，得空定要再聚！",
      choices: [
        { label: "欣然收下靈石謝禮並回贈問候", desc: "靈石 +220 · 好感 +5 · 靈氣微增", love: 5, lust: 1, money: 220, exp: 180, reply: "你收下{NPC}的心意並回寄佳釀一壺，兩人交情愈發醇厚熱絡。" },
        { label: "回贈手錄合歡見聞與風月奇譚", desc: "好感 +8 · 艷名 +3", love: 8, lust: 3, allure: 3, reply: "{NPC}翻閱你親筆所錄的趣聞忍俊不禁，連連傳訊誇你風雅有趣。" },
        { label: "順著密報參悟其中蘊藏的古陣奧義", desc: "好感 +4 · 突破 +3% · 靈氣 +280", love: 4, lust: 0, lvup: 3, exp: 280, reply: "你從{NPC}提供的線索中悟出一縷奇巧靈機，對下一階破境頗有啟發！" }
      ]
    },
    consort_care: {
      tag: "摯愛家書",
      title: "枕畔牽掛 · 紅箋寄語",
      body: "{CALL}親啟：白日裡瞧你總為修煉與宗門諸務奔波，夜深人靜時總忍不住掛念你是否按時調息用膳。無論前路天劫多險、歲月多長，我都會在洞府燈火處一直等你歸來。",
      choices: [
        { label: "回訊約他今夜歸府同席對酌相伴", desc: "對方動身小住 14 日 · 好感 +9 · 獨佔欲 +4", love: 9, lust: 4, guestArrive: true, reply: "{NPC}見訊眉眼盡是藏不住的暖意，立刻放下手頭瑣事趕回洞府陪在你身旁！" },
        { label: "提筆回寫一封綿長情箋傾訴愛意", desc: "好感 +8 · 獨佔欲 +6 · 靈氣 +220", love: 8, lust: 6, exp: 220, reply: "字裡行間的深情教{NPC}反覆摩挲玉簡不忍釋手，彼此心神感應愈發圓融！" },
        { label: "以自身真元溫養一道護身靈印回贈", desc: "好感 +7 · 對方突破 +4% · 清譽 +2", love: 7, lust: 2, targetLvup: 4, righteous: 2, reply: "{NPC}貼身收好這道帶著你氣息的靈印，只覺這漫長仙途格外踏實安暖。" }
      ]
    },
    rival_taunt: {
      tag: "宿敵傳書",
      title: "冷語鋒芒 · 隔空交鋒",
      body: "{PROTAG}：聽聞你近來在九州風頭頗盛，倒叫我有些刮目相看。昔日恩怨我並未忘卻，他日狹路相逢，且看是你合歡秘術更勝一籌，還是我手中鋒芒更利！",
      choices: [
        { label: "毫不示弱霸氣回嗆，震懾對方氣焰", desc: "魔道威名 +4 · 戰意靈氣 +320 · 好感 -4", love: -4, lust: 4, demonic: 4, exp: 320, reply: "你字句凌厲鋒芒畢露，氣得{NPC}暗暗咬牙，卻也對你的膽魄生出幾分忌憚與奇異執念！" },
        { label: "以柔克剛妙語調侃，試探化解前嫌", desc: "好感大幅回暖 +10 · 艷名 +3", love: 10, lust: 3, allure: 3, reply: "見你笑語晏晏竟全無怒意，{NPC}原本滿腔戾氣倒被噎得散去大半，敵意明顯鬆動！" },
        { label: "淡然置之，轉而靜心穩固自身道心", desc: "突破機率 +3% · 清譽 +3", love: 0, lust: 0, lvup: 3, righteous: 3, reply: "你不受半點激將干擾，反借這股外部壓力淬鍊出更澄明堅定的道心。" }
      ]
    },
    secret_confession: {
      tag: "暗戀試探",
      title: "錦書難託 · 含蓄表白",
      body: "{CALL}展信安好：這封玉簡我反覆錄了三次又抹去兩次，生怕唐突失禮。自那日相識以來，每逢夜靜打坐，腦海裡總會浮現你眉眼間的模樣。世間仙途漫長冷寂，不知{CALL}心底……可曾為我留過半寸位置？",
      choices: [
        { label: "回信溫言應允心意，邀他來洞府小住相伴", desc: "對方動身小住 14 日 · 好感 +9 · 獨佔欲 +5", love: 9, lust: 5, guestArrive: true, reply: "{NPC}讀完回簡指尖微顫，滿心雀躍藏也藏不住，當即御劍趕往你的洞府相見！" },
        { label: "含笑回以雙關雅句，留幾分紅塵懸念", desc: "好感 +6 · 獨佔欲 +6 · 艷名 +4", love: 6, lust: 6, allure: 4, reply: "{NPC}捧著你似拒還迎的回訊耳根通紅，心神反被你勾得更緊了。" },
        { label: "誠懇點明此刻一心問道，溫言婉拒情絲", desc: "道心 +4 · 清譽 +4 · 對方好感微降 -4", love: -4, lust: -3, daoWill: 4, righteous: 4, reply: "{NPC}沉默良久，雖難掩悵然，仍回簡讚你道心澄澈，願退守知交之位。" }
      ]
    },
    urgent_loan: {
      tag: "急難借石",
      title: "囊中窘迫 · 傳書救急",
      body: "{CALL}見字萬急：我在外坊市偶遇一件破境急需的靈材，偏巧手頭靈石短缺，一時籌措不及，思來想去也唯有向{CALL}開口週轉 {LOAN_AMT} 靈石。待他日秘境收成必連本帶利奉還，絕不相負！",
      choices: [
        { label: "慷慨解囊，全數借出急用靈石", desc: "借出全額靈石（數月後高機率連本帶利歸還 1.4 倍與奇珍，少數情況恐遇賴帳）· 好感 +10 · 清譽 +4", actionType: "lendFull", love: 10, righteous: 4, reply: "{NPC}收到足額靈石感激涕零，立誓數月內必攜厚禮連本帶利登門奉還！" },
        { label: "酌情相助一半靈石並附修行心得", desc: "借出半額靈石（風險減半）· 好感 +6 · 清譽 +2", actionType: "lendHalf", love: 6, righteous: 2, reply: "{NPC}誠摯致謝，言明雪中送炭之情銘記於心，日後必當回報。" },
        { label: "回簡婉稱近來開銷吃緊，不便外借", desc: "保全靈石 · 對方好感 -5", love: -5, lust: 0, reply: "{NPC}見你婉拒雖略顯尷尬，仍勉強回訊稱明白各有難處，未再相煩。" }
      ]
    },
    faction_poach: {
      tag: "暗信招攬",
      title: "密簡密約 · 重金招攬",
      body: "{PROTAG}道友台鑒：聽聞閣下才情驚艷卻屈居原宗未得盡展長才。敝方願奉上重禮靈石與秘藏線索，只望閣下暗通些許宗門靈脈與巡防動向——良禽擇木而棲，閣下何必為死板規矩白白耗盡壽元？",
      choices: [
        { label: "【暗林反算】假意應承套走前金後反手上報本宗！", desc: "獲利靈石 +380 · 宗門貢獻 +30 · 清譽 +6 · 算計計次（寄信人立結血仇！）", actionType: "poachExpose", love: -35, righteous: 6, reply: "你不動聲色先吞下對方探路前金，隨即連人帶簡上呈執法堂，既賺靈石又立大功，氣得{NPC}咬牙切齒！" },
        { label: "暗中收下重金香火禮，與對方結個私下人情", desc: "靈石 +560 · 對方好感 +8 · 魔威 +6 · 心魔 +4（暗藏風險）", actionType: "poachAccept", love: 8, demonic: 6, heartDemon: 4, reply: "你不動聲色將厚禮收入儲物戒並回贈幾條無關痛癢的舊聞，暗中多了一條見不得光的勢力人脈。" },
        { label: "當場捏碎密簡，嚴詞斥退離間之計", desc: "道心 +5 · 清譽 +6 · 心魔 -4", actionType: "poachReject", love: -8, daoWill: 5, righteous: 6, heartDemon: -4, reply: "你冷笑捏碎玉簡並飛訊斥責對方卑劣行徑，本心愈發澄明無垢。" }
      ]
    },
    midnight_tryst: {
      tag: "月下密約",
      title: "私密傳音 · 邀君夜會",
      body: "{CALL}，今夜山霧正好，後山靈泉畔的雲舫靜僻無人。我溫好了一壺百花靈釀，衣帶早已微鬆，只盼{CALL}拋下白日諸般煩務，今夜單獨來與我抵死纏綿一番……你可敢赴約？",
      choices: [
        { label: "即刻乘風赴約 · 月下靈泉長篇雙修纏綿！", desc: "立即前往赴約並開啟完整雙人香艷長篇親密描寫（不耗日常行動）", actionType: "midnightTryst", love: 4, lust: 4, reply: "你勾唇一笑收起玉簡，乘著月色遁光徑赴雲舫靈泉與{NPC}共度銷魂良宵！" },
        { label: "只約對月品茗清談，點到為止留幾分克制", desc: "好感 +6 · 靈氣 +240 · 道心 +2", love: 6, lust: 2, exp: 240, daoWill: 2, reply: "你赴約只與{NPC}臨水對酌話平生，雖未越雷池，眼波流轉間卻更添幾分動人心弦的餘韻。" },
        { label: "回簡致歉正值閉關關鍵，改夜再敘", desc: "突破機率 +2% · 對方略感失落", love: -2, lust: 1, lvup: 2, reply: "{NPC}捧著溫涼的花釀輕嘆一聲，只得悻悻收起羅帳，愈發盼著下次見面。" }
      ]
    },
    sect_demon_hunt: {
      tag: "師門伏妖",
      title: "急訊傳音 · 聯手下山伏妖護道",
      body: "{CALL}展信安好：宗門外圍赤血峽谷突現一頭吞噬靈脈的千年妖煞，長老堂命我帶隊前去圍剿。思來想去唯有與{CALL}並肩出劍最令我安心，不知可願隨我一同下山伏妖破陣、平分門派雙倍重賞？",
      choices: [
        { label: "立刻御劍同往 · 雙劍合璧伏妖破陣！", desc: "立即開啟「師門聯手除魔」雙人護道事件（雙倍宗門功勳 · 豐厚靈石魂石 · 專屬記憶）", actionType: "jointDemonHunt", love: 5, lust: 2, reply: "你長笑一聲提劍赴約，與{NPC}並肩化作兩道驚鴻直撲赤血峽谷斬妖除魔！" },
        { label: "贈予 200 靈石備妥符丹助其斬妖", desc: "消耗 200 靈石 · 好感 +7 · 宗門貢獻 +60", moneyCost: 200, contrib: 60, love: 7, lust: 1, righteous: 6, reply: "{NPC}接過你托靈鶴送來的助戰靈石與靈符，感動回訊必凱旋歸來與你共飲。" },
        { label: "回簡囑咐對方萬事小心，自己須留府靜修", desc: "好感 +2 · 突破 +1%", love: 2, lust: 0, lvup: 1, reply: "{NPC}頷首回音謝過你的關切，隨後孤身御劍下山伏妖。" }
      ]
    }
  };

  // Two-stage Major Realm Tribulation Ceremony (Stage 1: Nine-Heavens Thunder, Stage 2: Heart-Demon Illusion)
  app.TRIBULATION_STAGE1 = [
    {
      id: "sword_split",
      label: "以劍破雷 · 正面硬撼九霄神雷",
      desc: "突破機率 +12% · 致死風險 +4%",
      rateAdd: 12, deathSub: -4,
      note: "你長嘯一聲引動畢生真元直衝雲霄硬斬劫雷，雷光炸裂氣勢震懾百里！"
    },
    {
      id: "array_guide",
      label: "靈陣引導 · 周天八卦穩妥化劫",
      desc: "突破機率 +6% · 致死風險 -6%",
      rateAdd: 6, deathSub: 6,
      note: "你從容布下周天引雷靈陣，將狂暴紫電層層導入地脈，穩妥保全元神無虞。"
    },
    {
      id: "body_temper",
      label: "借雷淬體 · 險中求勝鍛骨凝脈",
      desc: "突破機率 +15% · 致死風險 +6%",
      rateAdd: 15, deathSub: -6,
      note: "你散去半數護體靈罡以肉身硬受天雷淬鍊，經脈雖劇痛難當卻隱現破繭重生之勢！"
    }
  ];

  app.TRIBULATION_STAGE2 = [
    {
      id: "embrace_love",
      label: "相擁破妄 · 以有情紅塵證無上大道",
      desc: "突破機率 +10% · 致死風險 -5%",
      rateAdd: 10, deathSub: 5,
      note: "你未曾揮劍斬情，反而溫柔握緊幻象中{LOVER}的手——紅塵眷戀本即道途根基，心魔瞬間化為護心白蓮！"
    },
    {
      id: "sever_illusion",
      label: "慧劍斷虛 · 明辨幻境守心如鏡",
      desc: "突破機率 +8% · 致死風險 -8%",
      rateAdd: 8, deathSub: 8,
      note: "你一語喝破眼前不過劫雲幻化之影，真正的{LOVER}尚在塵世等你安然歸去，萬千心魔應聲潰散！"
    },
    {
      id: "absorb_demon",
      label: "吞魔入海 · 霸道煉化七情執念",
      desc: "突破機率 +14% · 致死風險 +2%",
      rateAdd: 14, deathSub: -2,
      note: "你冷笑一聲竟反客為主將翻湧的七情執念與雷威一併吞入丹田煉化，狂暴靈潮直衝破境關隘！"
    }
  ];

  // Upper-Realm Immortal Actions after Ascension (monthly cooldown)
  app.IMMORTAL_ACTIONS = [
    {
      id: "banquet",
      name: "瑤池仙宴",
      desc: "於太虛行宮擺設千年仙釀雅宴，邀已飛升的摯愛道侶共醉。已飛升道侶全員好感 +8、獨佔欲 +5，仙功 +120。",
      merit: 120
    },
    {
      id: "bless_clan",
      name: "降仙光庇佑下界",
      desc: "撥開九重雲霧向下界灑落太虛仙輝，庇佑仍在凡塵的親生子孫與宗門同門修為與突破率大增，仙功 +150。",
      merit: 150
    },
    {
      id: "dao_trial",
      name: "參悟金仙大道",
      desc: "於無垠太虛星海靜坐參悟上界法則，淬鍊不朽仙軀與武力底蘊，仙功 +180。",
      merit: 180
    },
    {
      id: "faction_court",
      name: "仙庭派系角力",
      desc: "介入玉霄天庭、紫微星宮與赤霄劍域三方仙庭議政，拉攏勢力或強硬博弈（有真實失利扣仙功與負傷風險）。",
      merit: 220
    },
    {
      id: "celestial_tribulation",
      name: "渡仙魔大劫",
      desc: "主動引動上界仙魔重劫鍛骨鑄仙格！渡過可大漲仙功與武力上限，失敗將受重創並損失仙功。",
      merit: 320
    },
    {
      id: "reunion_feast",
      name: "飛升重逢大典",
      desc: "為已召引飛升上界的摯愛與愛子舉辦仙宮重逢盛典，大幅增進情緣默契並永久銘記仙冊。",
      merit: 160
    }
  ];

  // Upper-Realm Immortal Court Factions (featured with the 4 Immortal Sovereign portraits)
  app.IMMORTAL_FACTIONS = [
    { id: "yuxiao",  name: "玉霄天庭", leaderTitle: "玉霄仙君", portrait: "immortal_1", accent: "#F6DF87", desc: "執掌上界天規與靈脈分封的正統天宮勢力。" },
    { id: "ziwei",   name: "紫微星宮", leaderTitle: "紫微星君", portrait: "immortal_2", accent: "#B794F4", desc: "推演諸天星軌與因果命數的清貴星仙大派。" },
    { id: "chixiao", name: "赤霄劍域", leaderTitle: "赤霄劍仙", portrait: "immortal_3", accent: "#FC8181", desc: "以殺證道、鎮守仙魔邊境的強橫劍仙聖地。" },
    { id: "qinglian",name: "青蓮仙境", leaderTitle: "青蓮帝君", portrait: "immortal_4", accent: "#68D391", desc: "掌管不死仙丹與生機靈泉的溫潤醫仙仙域。" }
  ];

  // Mortal Avatar descent reunion events (when protagonist sends a mortal clone back to Kyushu)
  app.IMMORTAL_AVATAR_EVENTS = [
    {
      id: "avatar_lover_tea",
      title: "凡塵分身 · 故園桃花重逢",
      body: "你凝聚一縷太虛仙識降臨下界舊居洞府，昔日未及同飛的「{TARGET}」正守在開滿桃花的石桌前擦拭你當年留下的玉佩。察覺熟悉的靈息歸來，他紅了眼眶一把撲進你分身懷中。",
      choices: [
        { label: "渡入一縷仙源替他洗經伐髓，許諾早日接引飛升", desc: "對方靈氣與突破率暴增 · 好感 +15 · 仙功 +100", love: 15, targetLvup: 18, merit: 100, reply: "仙輝流轉間，{TARGET}的瓶頸豁然鬆動，望著你的眼神滿是重燃的期盼與眷戀。" },
        { label: "留宿一夜溫存相伴，留下隨身仙寶護其周全", desc: "對方武力大漲 · 好感 +12 · 獨佔欲 +8 · 仙功 +80", love: 12, lust: 8, targetAtkPct: 20, merit: 80, reply: "月色如水，縱然只是凡塵分身，這一夜相擁仍教{TARGET}珍藏至飛升重逢之日。" }
      ]
    },
    {
      id: "avatar_child_guard",
      title: "凡塵分身 · 暗護後輩破局",
      body: "你的凡塵分身巡遊九州時，正巧遇見後輩親人「{TARGET}」遭下界宵小合圍逼宮！對方氣焰囂張，殊不知九天仙君的化身正冷眼立於雲端。",
      choices: [
        { label: "顯化一縷仙君威壓震懾全場，為親人立威", desc: "宵小潰逃 · {TARGET}突破率 +12% · 仙功 +110", love: 12, targetLvup: 12, merit: 110, reply: "一指劍光橫掃百里，下界群修駭然俯首，從此無人再敢輕慢你的血脈後人。" },
        { label: "暗中傳音指點破陣之法，讓親人親手反殺歷練", desc: "{TARGET}武力 +18% · 好感 +10 · 仙功 +130", love: 10, targetAtkPct: 18, merit: 130, reply: "{TARGET}依你指點一招破敵，抬頭望向散去雲霧中的熟悉背影，心頭湧起無盡自豪。" }
      ]
    },
    {
      id: "avatar_sect_lecture",
      title: "凡塵分身 · 宗門祖師顯聖傳道",
      body: "凡塵分身降臨山門主殿，門下無數弟子激動跪迎仙君法旨。你端坐雲台之上，可擇一仙法賜福下界道統：",
      choices: [
        { label: "灑落太虛靈雨潤澤山門靈脈", desc: "宗門全員靈氣精進 · 仙功 +120 · 下界靈石 +1200", money: 1200, merit: 120, reply: "九天靈雨滋養群峰三日，山門百花齊放、無數門人當場破境！" },
        { label: "與舊日摯友於竹亭對弈品茗敘舊", desc: "{TARGET}好感 +14 · 仙功 +95", love: 14, merit: 95, reply: "一局未終，滿座茶香猶存，縱隔仙凡兩界，舊日情誼分毫不減。" }
      ]
    }
  ];

  // Harem internal dynamics & multi-lover mediation events (affects haremHarmony 0..100)
  app.HAREM_DRAMA_EVENTS = [
    {
      id: "spring_order",
      title: "後宮風雲 · 靈泉侍寢之爭",
      body: "入夜後白玉靈泉水霧嫋嫋，{A}與{B}竟同時提著暖酒來到你的寢閣外，兩人目光在燈籠下交鋒火花四濺。{A}冷笑問誰給的膽子搶在自己前頭，{B}則寸步不讓地望向你等待裁決。",
      choices: [
        { label: "笑著一手牽一個，提議今夜三人同泡靈泉共酌", desc: "後宮和睦 +14 · 雙方好感 +5 · 獨佔欲 +4", harmony: 14, loveA: 5, lustA: 4, loveB: 5, lustB: 4, reply: "見你大方坦蕩又雨露均霑，{A}與{B}相視冷哼一聲卻都紅了耳尖，終是乖乖隨你同入靈泉小酌談笑。" },
        { label: "偏心將{A}先拉進帳中，囑咐{B}明夜再補償", desc: "後宮和睦 -10 · {A}好感 +9 · {B}醋意暴增 +12", harmony: -10, loveA: 9, lustA: 3, loveB: -5, lustB: 12, reply: "{A}眉眼盡是得意溫存地擁住你；門外{B}指節收緊望著紅紗剪影，醋海翻湧暗暗記下了今夜偏心！" },
        { label: "先溫言安撫{B}的委屈，再請{A}大度體諒", desc: "後宮和睦 -6 · {B}好感 +9 · {A}醋意上升 +10", harmony: -6, loveA: -4, lustA: 10, loveB: 9, lustB: 3, reply: "{B}頓時眉開眼笑緊貼你肩頭；{A}雖強裝鎮定退後半步，眼底卻燃起濃烈不甘與佔有欲。" }
      ]
    },
    {
      id: "gift_compare",
      title: "後宮暗流 · 定情信物暗較",
      body: "午後茶亭微風徐來，{A}無意間瞥見你腰間掛著{B}日前相贈的玉佩，神色頓時微沉，不動聲色地把一柄親自祭煉多日的珍奇玉扇放到你手邊，笑意卻未達眼底：「看來我送的東西，遠不及旁人得你歡心。」",
      choices: [
        { label: "把玉佩與玉扇一併佩在身側，稱讚兩位各有千秋", desc: "後宮和睦 +12 · 雙方好感 +6 · 艷名 +4", harmony: 12, loveA: 6, lustA: 2, loveB: 6, lustB: 2, allure: 4, reply: "你左右逢源一番細數兩人心意，直誇得{A}與{B}都壓不住上揚唇角，席間氣氛重新變得其樂融融。" },
        { label: "單獨收好{A}的玉扇並當面輕吻他指尖示愛", desc: "後宮和睦 -8 · {A}好感 +10 · {B}好感 -4 / 獨佔欲 +11", harmony: -8, loveA: 10, lustA: 5, loveB: -4, lustB: 11, reply: "{A}心滿意足地將你攬進懷裡，一旁的{B}卻悄悄攥緊了茶盞，眼底暗火驟燃。" },
        { label: "藉機邀兩人同赴洞府書閣共參雙修古籍", desc: "後宮和睦 +10 · 雙方默契 +6 · 靈氣微增", harmony: 10, loveA: 4, lustA: 3, loveB: 4, lustB: 3, sday: 6, exp: 320, reply: "在你的引導下，{A}與{B}竟就心法細節聊得頗為投契，無形中消弭了不少暗中較勁的火藥味。" }
      ]
    },
    {
      id: "banquet_toast",
      requiresMultipleOfficial: true,
      title: "靈峰夜話 · 正側同席試探",
      body: "洞府花廳華燈初上，{A}主動設下一桌百花仙釀宴請同處靈峰的{B}與你對坐共飲。推杯換盞間兩人言語你來我往暗藏機鋒，都在悄悄試探你往後打算如何安排府中位分與親疏。",
      choices: [
        { label: "舉杯立下同心之誓，許諾府中情誼絕不厚此薄彼", desc: "後宮和睦 +15 · 雙方好感 +6 · 默契 +5", harmony: 15, loveA: 6, lustA: 2, loveB: 6, lustB: 2, sday: 5, reply: "你真誠莊重的表態令兩人徹底卸下心防，{A}與{B}破天荒互敬一盞，笑言今後定同心護你大道周全。" },
        { label: "順勢靠進{B}懷中撒嬌，笑問{A}可會因此吃味", desc: "後宮和睦 -9 · {B}好感 +8 · {A}獨佔欲 +13", harmony: -9, loveA: -3, lustA: 13, loveB: 8, lustB: 5, reply: "你這番故意撩撥頓時讓{A}眸色暗沉如墨，當場起身將你從{B}懷裡橫抱搶回，滿室張力陡升！" },
        { label: "拿出私藏珍稀靈果分贈二人，談笑化解暗潮", desc: "後宮和睦 +10 · 雙方好感 +5 · 清譽 +3", harmony: 10, loveA: 5, lustA: 0, loveB: 5, lustB: 0, righteous: 3, reply: "溫馨融洽的笑語很快蓋過了試探鋒芒，三人推杯換盞至月掛中天方才散席。" }
      ]
    },
    {
      id: "dual_jealousy",
      title: "帳外醋波 · 共修順序爭鋒",
      body: "聽聞你近日靈海飽滿正欲尋找高階伴侶雙修助益破境，{A}與{B}不約而同前來叩門毛遂自薦。兩人一個清冷克制卻寸步不讓，一個熱烈直白緊盯著你的衣帶，顯然誰都想拔得今夜頭籌。",
      choices: [
        { label: "乾脆開闢周天合歡大陣，邀兩人一同留步共修", desc: "立即展開 3P 共修長篇（若體位契合且非產後）· 後宮和睦 +16 · 雙方好感 +7 · 默契 +8", harmony: 16, loveA: 7, lustA: 6, loveB: 7, lustB: 6, sday: 8, triggerHarem3P: true, reply: "{A}與{B}對視片刻，在對你的共同眷戀下終於達成微妙同盟，三人相擁踏入合歡大陣展開徹夜共修！" },
        { label: "安撫二人抽籤決定單雙日排期，明訂洞府規矩", desc: "後宮和睦 +11 · 雙方好感 +5 · 獨佔欲微降", harmony: 11, loveA: 5, lustA: -3, loveB: 5, lustB: -3, reply: "公允分明的排期令兩人再無話可說，反而覺得你治府有方，各自乖乖領命回房準備。" },
        { label: "暗中傳音點名{A}獨留今夜，令{B}先行退下", desc: "後宮和睦 -12 · {A}好感 +10 · {B}好感 -6 / 獨佔欲 +14", harmony: -12, loveA: 10, lustA: 6, loveB: -6, lustB: 14, reply: "{A}喜形於色反手落下靜室禁制；{B}站在月色石階下久久未離，偏執醋意悄然滋長。" }
      ]
    },
    {
      id: "ledger_audit",
      title: "後宮風波 · 庫房禮單查帳",
      body: "掌理洞府日常事務的{A}無意間翻出靈石禮單，發現你上月暗中替{B}購置了數枚稀世靈丹與玉佩，當晚便拿著帳冊倚在門口似笑非笑地望著你，一旁的{B}亦神色緊繃。",
      choices: [
        { label: "大方取出早已備好的雙倍珍禮補贈{A}，笑言人人有份", desc: "花費 220 靈石 · 後宮和睦 +15 · 雙方好感 +7", costMoney: 220, harmony: 15, loveA: 7, lustA: 2, loveB: 7, lustB: 2, reply: "見你早已備妥同等厚禮，{A}眉間寒霜瞬間化作無奈笑意，輕輕點了點你額頭不再計較。" },
        { label: "護著{B}解釋他近日突破急需靈丹，請{A}多體恤大局", desc: "後宮和睦 -8 · {B}好感 +10 · {A}好感 -4 / 獨佔欲 +10", harmony: -8, loveA: -4, lustA: 10, loveB: 10, lustB: 4, reply: "{B}眼眶微熱暗自感動；{A}冷笑合上帳冊，口中應承心裡卻將這筆醋帳記了下來。" },
        { label: "索性將洞府靈石鑰匙交由兩人共同掌管以示坦蕩", desc: "後宮和睦 +12 · 雙方好感 +5 · 清譽 +3", harmony: 12, loveA: 5, lustA: -2, loveB: 5, lustB: -2, righteous: 3, reply: "透明分明的做法令二人皆感備受尊重，反倒結成同盟一同替你打理府中開支。" }
      ]
    },
    {
      id: "public_claim",
      title: "群修盛宴 · 身側主位之爭",
      body: "宗門雅宴高朋滿座，你甫一入席，{A}與{B}便一左一右同時替你斟滿仙釀，兩人衣袖在桌案下暗自較勁，連對座他派修士都瞧出了幾分曖昧火花。",
      choices: [
        { label: "神色自若地左手挽{A}、右手替{B}夾菜，盡顯從容風華", desc: "後宮和睦 +13 · 艷名 +6 · 雙方好感 +6", harmony: 13, loveA: 6, lustA: 3, loveB: 6, lustB: 3, allure: 6, reply: "你坦蕩又溫柔的應對引來滿堂喝采，兩位佳侶亦覺顏面有光、默契相視一笑。" },
        { label: "公開舉杯敬{A}為今夜主賓，讓眾修見證其地位", desc: "後宮和睦 -9 · {A}好感 +11 · {B}好感 -5 / 獨佔欲 +12", harmony: -9, loveA: 11, lustA: 4, loveB: -5, lustB: 12, reply: "{A}意氣風發地執杯與你交飲；{B}垂眸飲盡苦酒，指尖將玉杯捏得微微發白。" },
        { label: "藉口不勝酒力，拉著二人提前離席回洞府獨處", desc: "後宮和睦 +10 · 雙方獨佔欲 +6 · 默契 +6", harmony: 10, loveA: 5, lustA: 6, loveB: 5, lustB: 6, sday: 6, reply: "遠離喧囂人群回到靜謐靈峰，兩人這才卸下心防與你在涼亭下把酒歡談。" }
      ]
    },
    {
      id: "night_intrusion",
      title: "紅帳驚夢 · 醋海失控對峙",
      body: "深夜你正與{A}在寢室低語溫存，窗外靈陣忽被一陣凌厲氣息衝開——醋意積鬱已久的{B}竟夜闖寢閣，雙眸赤紅地盯著床畔二人，嗓音微啞質問你究竟把誓言置於何處！",
      choices: [
        { label: "起身將失控的{B}擁入懷中柔聲安撫，並讓{A}一同解開誤會", desc: "後宮和睦 +12 · 雙方好感 +6 · 心魔 -6", harmony: 12, loveA: 6, lustA: 3, loveB: 7, lustB: -4, heartDemon: -6, reply: "在你溫熱擁抱與耐心寬慰下，{B}緊繃的肩背終於軟化下來，與{A}各退一步握手言和。" },
        { label: "冷聲斥責{B}夜闖無禮，強勢維護今夜規矩", desc: "後宮和睦 -14 · {A}好感 +8 · {B}好感 -10 / 獨佔欲 +16（易生後宮失和！）", harmony: -14, loveA: 8, lustA: 5, loveB: -10, lustB: 16, heartDemon: 5, reply: "{B}臉色慘白轉身掠入夜色，此後數日洞府內氣氛凝重如冰，隱患暗生。" },
        { label: "索性反鎖雕門，笑著要兩人今夜用雙修比個高下", desc: "立即展開 3P 較勁共修長篇（若體位契合且非產後）· 後宮和睦 +14 · 雙方獨佔欲 +9 · 默契 +8 · 靈氣 +360", harmony: 14, loveA: 6, lustA: 9, loveB: 6, lustB: 9, sday: 8, exp: 360, triggerHarem3P: true, reply: "原本劍拔弩張的醋意在滿室旖旎中徹底化作灼熱較勁，三人反鎖雕門在紅紗帳內展開一場酣暢淋漓的徹夜共歡！" }
      ]
    },
    {
      id: "alchemy_favor",
      title: "丹室暗爭 · 護脈靈膳爭寵",
      body: "見你近日修煉勞頓，{A}熬了一盅清火玉蓮羹，{B}則煉了一瓶固元凝神丹，兩人同時送入書閣並緊盯你會先嚐誰的心意。",
      choices: [
        { label: "先喝玉蓮羹再服凝神丹，認真點評兩味缺一不可", desc: "後宮和睦 +13 · 靈氣 +300 · 雙方好感 +6", harmony: 13, loveA: 6, lustA: 2, loveB: 6, lustB: 2, exp: 300, reply: "見你吃得香甜又條理分明地誇讚二人手藝，{A}與{B}甚至開始互相交流起藥膳配方。" },
        { label: "只笑納{B}的凝神丹並邀他留下親自替你護法", desc: "後宮和睦 -8 · {B}好感 +9 · {A}好感 -4 / 獨佔欲 +11", harmony: -8, loveA: -4, lustA: 11, loveB: 9, lustB: 4, reply: "{B}眼底亮起驚喜神采；{A}默默端走漸涼的靈羹，背影透著壓抑的孤寂與不甘。" },
        { label: "將靈膳與丹藥分一半回餵二人，共享片刻清閒", desc: "後宮和睦 +14 · 雙方好感 +7 · 獨佔欲 +4", harmony: 14, loveA: 7, lustA: 4, loveB: 7, lustB: 4, reply: "三人圍坐一案互相投餵打趣，原先緊繃的爭寵頓時化作滿室暖融溫情。" }
      ]
    }
  ];

  // Child developmental upbringing milestones (Ages 3, 8, and 15 Coming-of-Age)
  app.CHILD_MILESTONES = {
    3: {
      stageName: "三歲抓周啟蒙",
      title: "愛子三歲 · 抓周啟蒙儀式",
      body: "歲月如梭，你與{PARENT}所生的愛子「{CHILD}」已滿三歲！洞府廳堂鋪開紅錦抓周席，案上擺著袖珍木劍、丹香玉瓶與紅繩鈴鐺。小傢伙睜著亮晶晶的雙眼爬上錦墊，你與{PARENT}笑著引導他伸出小手……",
      choices: [
        { label: "引導他握住「寒光袖珍木劍」", desc: "賦予詞條「強壯」· 孩子武力根基提升 · 親子好感 +8", tagId: 3, lvup: 4, love: 8, note: "三歲抓周時一把攥緊木劍揮舞不停，眉宇間已顯凌厲英氣！" },
        { label: "引導他抱起「溫潤百草藥瓶」", desc: "賦予詞條「聰穎」· 孩子修煉悟性提升 · 親子好感 +8", tagId: 2, lvup: 4, love: 8, note: "三歲抓周時偏愛清香玉瓶，自幼聰慧過人、記憶超群。" },
        { label: "引導他抓起「合歡紅玉長命鈴」", desc: "賦予詞條「親切」· 孩子人緣魅力出眾 · 親子好感 +10", tagId: 0, lvup: 3, love: 10, note: "三歲抓周時抓著玉鈴咯咯直笑，生得靈秀討喜、人人見愛。" }
      ]
    },
    8: {
      stageName: "八歲開靈定性",
      title: "愛子八歲 · 開靈啟脈之禮",
      body: "轉眼間「{CHILD}」已長成八歲玉雪小童，經脈初通正值開靈定性的黃金時節。{PARENT}專程備好溫脈靈湯，與你一同商議該替孩子側重哪一脈仙途啟蒙：",
      choices: [
        { label: "淬鍊劍骨 · 傳授正統劍道築基心法", desc: "孩子突破率 +8% · 有機率覺醒「天生劍骨」· 靈氣大增", rareTag: 6, lvup: 8, expBonus: 0.45, love: 8, note: "八歲開靈日引動清越劍鳴，劍心初成、根骨非凡！" },
        { label: "溫養靈台 · 聘藥王丹師指點百草靈氣", desc: "孩子突破率 +8% · 有機率覺醒「伴生異火」· 靈氣大增", rareTag: 8, lvup: 8, expBonus: 0.45, love: 8, note: "八歲開靈日靈氣圓融如玉，天生與丹火草木格外親和！" },
        { label: "遊歷開眼 · 帶他見識九州商道與人情世故", desc: "賦予詞條「八面玲瓏」· 贈家庭靈石 +300 · 親子好感 +10", tagId: 19, lvup: 6, money: 300, expBonus: 0.35, love: 10, note: "八歲便能隨雙親從容應對諸宗名士，機敏豁達、八面玲瓏。" }
      ]
    },
    15: {
      stageName: "十五歲及冠成人禮",
      title: "愛子十五歲 · 及冠成人大典",
      body: "少年初長成！你與{PARENT}膝下的「{CHILD}」今日年滿十五，已褪去稚氣出落得玉樹臨風、俊美非凡。洞府內賓客盈門，你親手為愛子束髮加冠，並為他立下成年後的仙途期許：",
      choices: [
        { label: "賜予本命佩劍 · 勉勵其仗劍九州名揚天下", desc: "孩子獲贈高階法寶 · 突破率 +10% · 收錄記憶冊", equipGrade: 3, lvup: 10, love: 12, note: "十五歲及冠禮上接過雙親所賜靈劍，立志以武入道、護佑仙族！" },
        { label: "賜予靈脈秘卷 · 勉勵其潛心大道早日破境", desc: "孩子修為大幅精進 · 賦予詞條「氣運之子」· 收錄記憶冊", tagId: 4, lvup: 12, expBonus: 0.65, love: 12, note: "十五歲及冠禮上獲傳秘卷頓悟大道，氣運加身前途無量！" },
        { label: "溫柔祝福情緣 · 願其此生覓得良人逍遙自在", desc: "賦予詞條「專情」· 雙方好感全滿向陽 · 艷名 +8 · 收錄記憶冊", tagId: 9, lvup: 8, allure: 8, love: 15, note: "十五歲及冠禮上承襲合歡風雅氣度，既重真情亦守本心！" }
      ]
    },
    22: {
      stageName: "二十二歲自立論道",
      title: "愛子二十二歲 · 獨當一面論道夜",
      body: "曾經依偎在膝下的「{CHILD}」如今已年滿二十二，修為日漸精純、眉目英挺成熟。這夜他提著一壺自釀靈酒來到你的竹亭，鄭重向你稟告自己日後的人生志向：",
      choices: [
        { label: "勉勵他遠遊九州闖蕩名號，不必拘泥於羽翼之下", desc: "孩子突破率 +12% · 武力底蘊提升 · 獲得靈石 +500 · 親子好感 +10", lvup: 12, expBonus: 0.55, money: 500, love: 10, note: "二十二歲拜別雙親仗劍遠遊，誓要在修真界闖出屬於自己的赫赫威名！" },
        { label: "邀他留駐山門共扛家業，日後作為仙族支柱", desc: "孩子好感 +15 · 清譽 +10 · 贈玄階靈寶 ×1", equipGrade: 4, lvup: 8, righteous: 10, love: 15, note: "二十二歲許諾永守家族靈峰，與雙親並肩庇護仙門百年香火！" },
        { label: "與他徹夜切磋印證大道，平等論劍忘年交心", desc: "雙方突破率 +6% · 孩子修為大進 · 親子好感 +12", lvup: 10, protagLvup: 6, expBonus: 0.50, love: 12, note: "二十二歲與雙親月下論道徹夜，青出於藍而道心益堅！" }
      ]
    }
  };

  // Independent Adult-Child Life Events (triggered dynamically for protagonist's grown children age >= 16)
  app.CHILD_INDEPENDENT_EVENTS = [
    {
      id: "child_ambush_sos",
      title: "愛子急訊 · 歷練遭圍求援",
      body: "傳訊玉符驟然亮起紅光！你在外歷練的愛子「{CHILD}」在蒼梧山谷偶得靈藥，反遭他派惡修合圍堵截、已受輕傷，正向你發來緊急求援訊號！",
      choices: [
        { label: "立刻御劍親赴山谷救子，霸道斬殺圍攻惡修", desc: "檢定武力（勝則大獲戰利品與愛子敬愛 +14；敗則雙雙負傷損靈石！）", mode: "combat" },
        { label: "急擲 300 靈石託付當地散修前輩出面解圍", desc: "花費 300 靈石 · 愛子平安脫險 · 好感 +8", mode: "pay", costMoney: 300, love: 8 },
        { label: "傳音鼓勵他燃燒秘符自行破陣歷練", desc: "愛子負傷但激發潛能（60% 破繭突破 +10% / 40% 重傷心寒 -10 好感）", mode: "tough" }
      ]
    },
    {
      id: "child_ideal_clash",
      title: "親子論爭 · 道途立場分歧",
      body: "已獨當一面的愛子「{CHILD}」近來在宗門處事上與你意見相左，認為你過於縱情紅塵或手段太過凌厲，今日罕見紅著眼眶與你在書閣據理力爭。",
      choices: [
        { label: "放下長輩身段耐心傾聽，與他坦誠談心化解隔閡", desc: "親子好感 +12 · 雙方突破 +4% · 心魔 -5", mode: "peace", love: 12, lvup: 4, heartDemon: -5 },
        { label: "直言修仙界弱肉強食，以實戰切磋令他明白世道艱險", desc: "愛子武力與突破率 +8% · 親子好感 -4（暗生敬畏）", mode: "spar", love: -4, childLvup: 8 },
        { label: "溫聲表示兒孫自有兒孫福，放手讓他走出自己的大道", desc: "親子好感 +10 · 愛子修為大漲 · 清譽 +6", mode: "free", love: 10, righteous: 6 }
      ]
    },
    {
      id: "child_spoils_tribute",
      title: "愛子孝心 · 秘境凱旋獻寶",
      body: "愛子「{CHILD}」在九州青年論道會中一路過關斬將奪得佳績，凱旋歸府後第一時間雙手奉上贏得的稀世靈石與秘藏法寶，滿眼驕傲地望著你求表揚！",
      choices: [
        { label: "笑著拍他肩頭收下孝心，大擺家宴替他慶功", desc: "獲得靈石 +650 與法寶 ×1 · 愛子好感 +12 · 清譽 +6", mode: "accept", money: 650, love: 12, righteous: 6 },
        { label: "將法寶退還給他防身，並再加贈靈丹勉勵精進", desc: "愛子突破率 +12% · 修為暴漲 · 親子好感 +16", mode: "return", childLvup: 12, love: 16 }
      ]
    },
    {
      id: "child_sweetheart_intro",
      title: "愛子情竇 · 領心上人拜見",
      body: "年少慕艾的愛子「{CHILD}」紅著耳根領回一位氣度不凡的同輩年輕男修「{GUEST}」，拘謹卻堅定地向你稟明兩人傾心相許、懇請你首肯這門仙緣。",
      choices: [
        { label: "欣然賜下祝福紅封，撮合這對少年佳偶", desc: "花費 200 靈石 · 愛子與對方結為道侶 · 好感 +14 · 後宮和睦 +5", mode: "bless", costMoney: 200, love: 14 },
        { label: "考校對方一番人品與修為再作定奪", desc: "結識 {GUEST} · 好感 +8 · 清譽 +4", mode: "test", love: 8, righteous: 4 },
        { label: "嚴詞叮囑修行未成切莫沉溺兒女私情", desc: "愛子專注苦修突破 +8% · 但親子好感 -10", mode: "strict", love: -10, childLvup: 8 }
      ]
    },
    {
      id: "child_sect_bully_faceslap",
      title: "愛子遭欺 · 「敢動我兒？」登門護短",
      body: "愛子「{CHILD}」眼眶微紅地回到洞府，原來外峰一名仗勢欺人的高階師兄竟克扣他的修煉份例，還當眾口出狂言譏諷他無靠山！聽聞此事，你頓時殺意湧動——",
      choices: [
        { label: "親自御劍殺上對方山峰當眾撐腰打臉！", desc: "檢定武力（大勝奪雙倍賠償、愛子好感 +18、清譽 +10）", mode: "combat" },
        { label: "暗賜高階法寶與破境丹，助愛子明日擂台親手雪恥", desc: "耗 280 靈石 · 愛子修為暴漲 35% 與突破率 +12% · 好感 +16", mode: "gift_boost", costMoney: 280, love: 16, childLvup: 12 },
        { label: "勉勵他記住今日屈辱，閉關破境後堂堂正正找回場子", desc: "60% 激發鬥志突破 +10% / 40% 委屈失落好感 -10", mode: "tough" }
      ]
    },
    {
      id: "child_grand_wedding",
      title: "豪門聯姻盛典 · 仙門世家遣使提親",
      body: "十里紅妝、仙樂盈空！名門大派竟遣使前來提親，欲與你風采出眾的愛子「{CHILD}」及世家俊彥「{GUEST}」締結跨宗聯姻盛典，並奉上厚重聘禮！",
      choices: [
        { label: "大開洞府喜宴促成這樁跨宗聯姻盛典！", desc: "耗 200 靈石備嫁妝 · 愛子喜結良緣 · 聲望與後院和睦大漲", mode: "bless", costMoney: 200, love: 16 },
        { label: "婉拒豪門聯姻，言明愛子終身大事唯憑其本心作主", desc: "愛子深受感動（好感 +15 · 清譽 +10）", mode: "free", love: 15, righteous: 10 },
        { label: "藉機宴請來使並考校 {GUEST} 人品修為，收下見面賀禮", desc: "結識 {GUEST} · 靈石 +450 · 愛子好感 +8", mode: "test", money: 450, love: 8, righteous: 4 }
      ]
    },
    {
      id: "child_secret_inheritance",
      title: "愛子奇遇 · 墜崖誤入古修洞府",
      body: "愛子「{CHILD}」外出採藥時失足墜落青苔古崖，卻因禍得福撞破一座塵封千年的古修傳承洞府，急忙傳訊向你請示該如何處置洞中重寶！",
      choices: [
        { label: "命其安心獨享古修傳承，厚積薄發衝擊大境界", desc: "愛子修為暴漲 40% · 突破率 +12% · 親子好感 +16", mode: "return", childLvup: 12, love: 16 },
        { label: "親赴古府助愛子破除深層禁制，父子聯手平分重寶", desc: "獲靈石 +900 與高階法寶 ×1 · 愛子好感 +14", mode: "accept", money: 900, love: 14, righteous: 4 },
        { label: "囑其將多餘上古典籍捐獻宗門藏書閣以揚家族清名", desc: "清譽 +16 · 宗門貢獻 +50 · 愛子好感 +10", mode: "peace", love: 10, righteous: 16, contrib: 50 }
      ]
    },
    {
      id: "child_rival_duel_wager",
      title: "九州青年擂台 · 愛子受邀賭戰天驕",
      body: "九州青年天驕擂台人聲鼎沸，愛子「{CHILD}」受他宗年輕翹楚公開挑戰，賭注乃是一件罕見靈寶與千枚靈石！愛子望向觀禮台上的你，目光熾熱。",
      choices: [
        { label: "臨陣指點絕招並豪押 500 靈石力挺愛子登台必勝！", desc: "72% 奪魁大贏（靈石 +1400 · 愛子突破 +10% · 艷名 +10）｜28% 惜敗失賭資", mode: "wager", love: 14 },
        { label: "耗 260 靈石為愛子備妥護體靈符與療傷秘丹穩中求勝", desc: "愛子突破 +10% · 好感 +14 · 清譽 +6", mode: "pay", costMoney: 260, childLvup: 10, love: 14, righteous: 6 },
        { label: "叮囑點到為止切磋交流，無需計較台下賭注輸贏", desc: "愛子心境沉穩（突破 +8% · 清譽 +8 · 好感 +10）", mode: "peace", childLvup: 8, righteous: 8, love: 10 }
      ]
    }
  ];

  // Portrait Gallery Collection Milestones (out of 237 total portraits)
  app.GALLERY_MILESTONES = [
    { id: "gal_20",  need: 20,  name: "初覽群芳",   rewardText: "靈石 +400",            money: 400,  yang: 0 },
    { id: "gal_50",  need: 50,  name: "九州識俊",   rewardText: "靈石 +900 · 陽氣 +2",   money: 900,  yang: 2 },
    { id: "gal_100", need: 100, name: "紅塵百美圖", rewardText: "靈石 +2000 · 陽氣 +4",  money: 2000, yang: 4 },
    { id: "gal_150", need: 150, name: "十宗盡覽",   rewardText: "靈石 +4000 · 陽氣 +6",  money: 4000, yang: 6 },
    { id: "gal_200", need: 200, name: "名動八荒",   rewardText: "靈石 +6000 · 陽氣 +8",  money: 6000, yang: 8 },
    { id: "gal_205", need: 256, name: "全圖鑑仙主", rewardText: "靈石 +9999 · 陽氣 +12", money: 9999, yang: 12 }
  ];

  // Exclusive Origin Fate Questlines (all 18 origins receive tailored turning-point arcs with real failure stakes)
  app.ORIGIN_FATE_EVENTS = {
    disgraced_betrothed: {
      title: "宿命支線 · 三年之約登門雪恥",
      body: "昔日當眾退婚羞辱你的勢利家族竟派來高階護道強者「{FOE}」與當年退婚書信一同登門，冷笑譏諷你寄身合歡宗不過苟延殘喘。山門內外數十道目光齊聚於你——今日究竟是一劍雪恥，抑或再度蒙羞？",
      winText: "你劍光如虹力壓{FOE}，當眾震碎退婚舊契奪回雙倍聘禮與玄階法寶，昔日恥辱盡數洗刷（清譽 +22、靈石 +900、突破 +8%）！",
      failText: "你不敵對方強大護道者反被震傷吐血，不僅添經脈暗傷 18 日且遭奪去 20% 靈石，羞辱之名傳遍九州！",
      yieldText: "你忍辱吞聲交出 350 靈石息事寧人，雖保住了性命卻道心受挫（清譽 -12）。",
      winMoney: 900, winLvup: 8, winRighteous: 22, winEquip: 4, yieldMoney: 350, riskCauldron: false
    },
    cauldron_escapee: {
      title: "宿命支線 · 舊主尋蹤魔窟索鼎",
      body: "當年將你擄作爐鼎折辱的魔修舊主「{FOE}」竟憑殘留禁紋追查至合歡宗外圍！他陰笑著甩出鎖靈鐵鏈逼你跟回暗室：「逃了這許久，也該乖乖回籠替本座供奉修為了！區區身外靈石本座看不上，今日要的只有你這具爐鼎之身！」",
      winText: "你以如今修為徹底斬斷昔年夢魘，重創{FOE}並奪得其儲物戒重寶，魔窟舊債一筆勾銷（靈石 +1100、陽氣 +2、突破 +8%）！",
      failText: "你拼死反抗卻終究舊傷未癒不敵{FOE}，鎖靈禁紋再度纏身——竟遭舊主生擒押回魔窟重淪爐鼎！",
      yieldText: "你咬牙引爆體內殘留鎖靈紋，以燃血破脈重創自身的慘烈代價硬生生斬斷追蹤秘法，負傷逃回山門（經脈暗傷 22 日、靈氣倒退 16%）。",
      winMoney: 1100, winLvup: 8, winYang: 2, yieldMoney: 0, riskCauldron: true, noBribe: true
    },
    debt_slave: {
      title: "宿命支線 · 黑心坊主登門逼債",
      body: "曾壓榨你多年的黑市坊主「{FOE}」攜帶偽造的賣身利滾利契書殺至山門，口出狂言要你償還 650 靈石或重回黑坊為奴！",
      winText: "你當場揭穿假契並一舉擊潰{FOE}與打手，反而反抄黑坊奪回歷年血汗錢，並治癒了早年落下的舊疾（靈石 +850、清譽 +15、移除殘疾）！",
      failText: "對方招攬的散修護衛兇狠異常，你落敗負傷暗傷 16 日，更被強行搜刮走 30% 靈石！",
      yieldText: "你忍痛籌出 450 靈石徹底買斷賣身死契，從此兩不相欠。",
      winMoney: 850, winLvup: 6, winRighteous: 15, cureTagId: 11, yieldMoney: 450, riskCauldron: false
    },
    weak_meridians: {
      title: "宿命支線 · 洗經伐髓逆命古泉",
      body: "你在古籍中尋得一處傳說能重塑先天淤塞經脈的「太古冰火靈泉」，但泉眼旁盤踞著高階守泉強敵「{FOE}」，且強行淬體稍有不慎便會經脈盡裂！是否賭命一試？",
      winText: "你力克{FOE}並咬牙挺過冰火噬骨之痛，淤塞多年的先天經脈竟徹底貫通重塑（永久清除淤塞、獲青蓮道胎體質、突破 +10%）！",
      failText: "冰火煞氣與敵襲雙重反噬令你險些走火入魔，經脈暗傷暴增至 25 日、修為倒退 12%！",
      yieldText: "你謹慎收集泉邊數株靈草便抽身退去，雖未根治體質卻保得平安（靈石 +220）。",
      winMoney: 300, winLvup: 10, grantConstitution: "qinglian", yieldMoney: -220, riskCauldron: false
    },
    penniless_orphan: {
      title: "宿命支線 · 寒門逆襲百丈問道階",
      body: "荒野孤兒出身的你受邀踏上正道世族不屑一顧的「寒門問道古階」，階頂守關的世家傲慢天驕「{FOE}」冷笑斷言你這等泥腿子絕無登頂資格！",
      winText: "你頂著威壓硬生生踏上百丈高階力壓{FOE}，古碑震鳴賜下海量靈石與高階法寶，寒門威名震動九州（靈石 +1000、清譽 +18、突破 +8%）！",
      failText: "威壓與對方毒招令你自石階滾落重傷，添暗傷 16 日且損失 15% 靈氣！",
      yieldText: "你冷眼記下今日輕蔑，轉身下山潛修積蓄實力（突破 +3%）。",
      winMoney: 1000, winLvup: 8, winRighteous: 18, winEquip: 4, yieldMoney: 0, riskCauldron: false
    },
    cursed_blood: {
      title: "宿命支線 · 魔種反噬正道執法圍剿",
      body: "你體內殘缺魔種突於月圓之夜爆發黑氣，引來正道執法堂強者「{FOE}」率眾封山圍捕，揚言要將你押入鎮魔塔永世封禁！",
      winText: "你於死境中反客為主徹底煉化魔種威能並殺出重圍，魔威暴漲且突破枷鎖（靈石 +800、陽氣 +2、突破 +10%、魔威 +20）！",
      failText: "執法金光將你重重鎮壓！你不但受暗傷 20 日、靈石被罰沒 25%，更有可能落入強敵密室遭封脈囚禁！",
      yieldText: "你耗費 400 靈石購置匿息古符險險瞞天過海逃離包圍。",
      winMoney: 800, winLvup: 10, winYang: 2, winDemonic: 20, yieldMoney: 400, riskCauldron: true
    },
    reincarnated_sage: {
      title: "宿命支線 · 前世仙尊遺敵認出",
      body: "修真界一名隱世古修「{FOE}」竟一眼認出你元神中那一縷前世仙尊氣息！昔年仙魔舊怨重燃，他冷笑邀你於古台了斷前世因果！",
      winText: "你引動前世劍意覺醒記憶碎片，力克古敵並奪回前世遺落的絕世珍寶（靈石 +1200、玄天高寶 ×1、突破 +10%）！",
      failText: "前世修為尚未恢復，你遭古敵重創暗傷 18 日且遺失 20% 靈石！",
      yieldText: "你以星陣秘語點破天機，贈予 350 靈石化解前世舊怨。",
      winMoney: 1200, winLvup: 10, winEquip: 5, yieldMoney: 350, riskCauldron: false
    },
    hehuan_heir: {
      title: "宿命支線 · 合歡少主嫡脈之爭",
      body: "合歡宗內覬覦少主秘傳已久的同輩強敵「{FOE}」串通外峰長老向你發起宗門嫡脈奪位戰，揚言要當眾剝奪你的秘傳玉令與靈峰份例！",
      winText: "你以精絕合歡秘法力挫群議，穩坐秘傳少主之位並獲長老團加賜重寶與艷名（靈石 +950、艷名 +18、突破 +8%）！",
      failText: "對手早有佈陣暗算，你落敗吐血添暗傷 16 日且遭克扣 20% 靈石，在峰內顏面盡失！",
      yieldText: "你主動分讓外峰三成靈脈利益並奉上 350 靈石安撫元老，暫保平安無事。",
      winMoney: 950, winLvup: 8, winAllure: 18, winEquip: 4, yieldMoney: 350, riskCauldron: false
    },
    pure_vessel: {
      title: "宿命支線 · 玄陰靈胎遭魔修圍獵",
      body: "你身負百年難遇「玄陰靈胎」的秘密竟遭走漏！垂涎已久的魔道強者「{FOE}」在山外布下鎖靈紅霧大陣截殺於你，獰笑宣稱要將你生擒回洞府作絕品爐鼎！",
      winText: "你反以玄陰靈息引動紅霧反噬，重創{FOE}並反奪其千年採陽寶瓶（靈石 +1100、陽氣 +3、突破 +8%）！",
      failText: "鎖靈大陣壓得你真元滯澀，終究力竭不敵——竟遭{FOE}生擒押回暗室淪為爐鼎！",
      yieldText: "你咬牙引爆護體玉符並棄置 480 靈石擾亂陣腳，趁隙負傷脫逃（暗傷 10 日）。",
      winMoney: 1100, winLvup: 8, winYang: 3, yieldMoney: 480, riskCauldron: true
    },
    sword_orphan: {
      title: "宿命支線 · 奪回先祖斷劍問道",
      body: "當年趁你劍道望族中落奪走鎮族名劍的強敵「{FOE}」現身古劍墟！他撫劍嘲諷你族劍脈已絕，若想取回祖傳靈劍便須與他於孤峰決一死戰！",
      winText: "你劍氣化龍震飛敵兵，親手奪回望族鎮脈名劍並激發天生劍骨潛能（靈石 +900、高階神兵 ×1、清譽 +20、突破 +9%）！",
      failText: "對方劍勢老辣無比，你虎口崩裂重傷敗退，添暗傷 18 日且遺失 20% 靈石！",
      yieldText: "你冷眼記下劍招破綻，暫付 300 靈石贖回族譜殘頁待來日再報。",
      winMoney: 900, winLvup: 9, winRighteous: 20, winEquip: 5, yieldMoney: 300, riskCauldron: false
    },
    noble_scion: {
      title: "宿命支線 · 仙商望族家主暗戰",
      body: "你出身的修真望族突發財權內鬥！勾結外敵的旁支強者「{FOE}」試圖凍結你的靈石供給並奪取商隊秘鑰，親自帶人截道逼你簽署放棄繼承文書！",
      winText: "你雷霆鎮壓叛逆並清點家族密庫，獨掌九州商路紅利（靈石 +1600、玄階法寶 ×1、清譽 +14）！",
      failText: "旁支暗衛突施冷箭，你負傷突圍添暗傷 15 日，隨身 28% 靈石遭劫掠！",
      yieldText: "你爽快讓出兩成外埠商號並拿出 450 靈石打點族老，換得今後清淨修行。",
      winMoney: 1600, winLvup: 6, winRighteous: 14, winEquip: 4, yieldMoney: 450, riskCauldron: false
    },
    yao_bloodline: {
      title: "宿命支線 · 太古妖庭血脈認祖考驗",
      body: "體內神獸血脈引來十萬大山古妖強者「{FOE}」登門試探！他揚言身具太古血裔卻寄居人族仙門乃辱沒祖靈，要以妖王秘陣考驗你是否配得上神獸血脈！",
      winText: "你激發荒古妖威硬撼妖陣反壓{FOE}，贏得妖庭尊崇並獲賜上古淬體靈材（靈石 +950、器魂石 +6、突破 +9%）！",
      failText: "妖陣煞壓過猛令你血氣翻湧重傷，添經脈暗傷 17 日且修為震盪！",
      yieldText: "你獻出 320 靈石的靈果佳釀以禮相待，雙方握手言和各自罷手。",
      winMoney: 950, winLvup: 9, winDust: 6, yieldMoney: 320, riskCauldron: false
    },
    yaowang_disciple: {
      title: "宿命支線 · 藥鄉古方盜丹追兇",
      body: "昔日偷走你師父半卷絕世丹方並嫁禍於你的叛門惡修「{FOE}」在坊市重現！他手裡正拿著那卷古方準備高價拍賣，被你當場撞破！",
      winText: "你以毒攻毒破去敵陣擒下叛修，奪回完整古丹方與滿袋稀世靈藥（靈石 +820、器魂石 +4、清譽 +16、突破 +7%）！",
      failText: "對方撒出劇毒煙瘴反將你重創，添暗傷 16 日且隨身 20% 靈石遭竊！",
      yieldText: "你出資 280 靈石在黑市悄悄買回抄本，雖未手刃仇人卻保住師門心血。",
      winMoney: 820, winLvup: 7, winRighteous: 16, winDust: 4, yieldMoney: 280, riskCauldron: false
    },
    rogue_lucky: {
      title: "宿命支線 · 雲夢黑市藏寶圖血戰",
      body: "早年你作散修時低價撿漏的殘破地圖竟拼出真跡，引得黑市大盜「{FOE}」率眾攔路搶圖，放話要麼留下藏寶圖與人、要麼今日喋血山林！",
      winText: "你憑多年江湖陰招反設陷阱擊潰黑市盜魁，獨吞古修密庫靈石法寶（靈石 +1150、玄階法寶 ×1、突破 +7%）！",
      failText: "黑市群盜暗器齊發，你浴血遁走添暗傷 16 日且損失 25% 靈石！",
      yieldText: "你機智丟出一張假圖加 300 靈石脫身，保住性命再圖後計。",
      winMoney: 1150, winLvup: 7, winEquip: 4, yieldMoney: 300, riskCauldron: true
    },
    scholar_noble: {
      title: "宿命支線 · 紅塵舊府仙凡恩怨",
      body: "昔年凡俗書香故家遭一名貪婪散修「{FOE}」強佔祖宅龍脈逼索重金！故人千里傳書求援，你是否以仙修之姿歸鄉雪恨？",
      winText: "你袖拂清風一劍鎮壓狂徒，護下故族平安並收獲故土香火功德（靈石 +780、清譽 +22、突破 +8%）！",
      failText: "對方早有邪陣護身，你輕敵負傷添暗傷 15 日且損耗 18% 靈石！",
      yieldText: "你暗中托人奉上 300 靈石替故族買斷平安，低調保全兩方體面。",
      winMoney: 780, winLvup: 8, winRighteous: 22, yieldMoney: 300, riskCauldron: false
    },
    music_minstrel: {
      title: "宿命支線 · 畫舫舊主強索賣身琴契",
      body: "當年你贖身離去的花舫權貴「{FOE}」竟勾結修士找上門來，拿著泛黃舊契硬指你仍是畫舫名伶，企圖強擄你回去夜夜撫琴伴酒！",
      winText: "你以攝神魔音震裂舊契、當眾令狂徒狼狽求饒，反奪對方重寶並艷名大噪（靈石 +900、艷名 +20、陽氣 +1、突破 +7%）！",
      failText: "權貴護衛修為深厚，你不敵被震傷暗傷 16 日，甚至險些落入其私室遭鎖靈囚禁！",
      yieldText: "你果斷拿出 380 靈石當著同道面徹底焚毀舊契，斬斷昔日風塵糾葛。",
      winMoney: 900, winLvup: 7, winAllure: 20, winYang: 1, yieldMoney: 380, riskCauldron: true
    },
    merchant_child: {
      title: "宿命支線 · 商會巨賈惡意吞併對賭",
      body: "修真坊市惡霸商魁「{FOE}」嫉恨你家商鋪口碑，設下仙坊鬥寶賭局逼你迎戰，揚言若敗便要封店抵債！",
      winText: "你憑精準眼力識破贗品並以實力壓服惡霸，反贏得商會半數紅利與重寶（靈石 +1350、器魂石 +5、清譽 +12）！",
      failText: "對方在賭注法器中暗藏毒針機關，你遭算計落敗負傷 14 日並賠光 25% 靈石！",
      yieldText: "你及時收手付清 320 靈石違約銀兩止損，保住了家中根本商脈。",
      winMoney: 1350, winLvup: 6, winRighteous: 12, winDust: 5, yieldMoney: 320, riskCauldron: false
    },
    temple_acolyte: {
      title: "宿命支線 · 古剎失落舍利鎮魔劫",
      body: "你早年掃地清修的古剎忽遭魔修「{FOE}」夜襲搶奪鎮寺佛骨舍利！老住持圓寂前託付的慈悲因緣湧上心頭，你是否挺身護法？",
      winText: "你佛道雙修催動清淨金光降服魔徒，護住古剎並獲高僧遺澤洗滌心魔（靈石 +860、清譽 +24、突破 +9%、心魔大幅淨化）！",
      failText: "魔修煞氣沖天，你捨身護寺反受重創暗傷 18 日，靈石與丹藥損耗不輕！",
      yieldText: "你趁亂帶走古經抄本並捐出 260 靈石重修偏殿，保得性命無虞。",
      winMoney: 860, winLvup: 9, winRighteous: 24, cureHeartDemon: 25, yieldMoney: 260, riskCauldron: false
    },
    transmigrated_master: {
      title: "宿命支線 · 原著天命劇本反噬劫",
      body: "熟知原著情節的你驚覺世界線強行修正——本該在原著裡將你拉下神壇的宿命強敵「{FOE}」竟提前殺至洞府外，冷笑要奪走你的機緣與尊位！",
      winText: "你反手撕碎原著劇本以實力強破殺局，反奪本屬於原著主角的珍稀重寶（靈石 +1200、玄階法寶 ×1、艷名 +16、突破 +9%）！",
      failText: "世界線修正之力過於兇猛，你遭重創暗傷 16 日且遺失 22% 靈石！",
      yieldText: "你熟諳原著破綻，擲出 320 靈石與假情報順利將對方引入他處脫身。",
      winMoney: 1200, winLvup: 9, winAllure: 16, winEquip: 5, yieldMoney: 320, riskCauldron: false
    },
    fallen_prince: {
      title: "宿命支線 · 滅國仇家仙門追殺",
      body: "當年覆滅你人間皇朝的幕後仙門爪牙「{FOE}」竟認出了你這名前朝絕世太子，率眾殺上山道叫囂要斬草除根、奪取傳國龍玉！",
      winText: "你劍展帝王威儀當場重創滅國仇敵，奪回前朝秘藏並聲震九州（靈石 +1350、高階神兵 ×1、清譽 +20、艷名 +12）！",
      failText: "仇敵蓄謀已久，你浴血突圍添暗傷 18 日且損耗 22% 靈石！",
      yieldText: "你以帝王權謀奉上 380 靈石換取他宗庇護，暫避鋒芒以圖來日復仇。",
      winMoney: 1350, winLvup: 8, winRighteous: 20, winAllure: 12, winEquip: 5, yieldMoney: 380, riskCauldron: true
    },
    star_prophet: {
      title: "宿命支線 · 窺破天機招致煞星截殺",
      body: "因你推演出一座未世古仙墓的星軌座標，遭兇名昭著的散修強者「{FOE}」暗中截道，逼你交出星盤與推演口訣！",
      winText: "你借星辰陣紋反噬來敵，奪其儲物袋並悟出紫微避劫秘訣（靈石 +1050、器魂石 +6、突破 +10%）！",
      failText: "敵修煞器擊碎星盤，你遭天機反噬添暗傷 16 日並損失兩成靈石！",
      yieldText: "你順手交出外層星圖並附 280 靈石打發來敵，獨留核心密鑰全身而退。",
      winMoney: 1050, winLvup: 10, winDust: 6, winRighteous: 14, yieldMoney: 280, riskCauldron: false
    },
    herb_handyman: {
      title: "宿命支線 · 靈田古種遭內門惡霸強搶",
      body: "你當年於外門雜役靈田偷偷種出的一株千年變異仙苗終於成熟，卻遭昔日欺凌你的內門強敵「{FOE}」帶人強闖搶苗！",
      winText: "你以如今修為當眾反壓昔日惡霸，收獲千年靈苗與賠償重金，揚眉吐氣（靈石 +920、器魂石 +5、突破 +9%、清譽 +16）！",
      failText: "對方依仗高階法寶壓境，你護苗負傷暗傷 15 日且損財兩成！",
      yieldText: "你機警拔走靈苗主根並丟出 240 靈石息事寧人，暗自留得後手。",
      winMoney: 920, winLvup: 9, winDust: 5, winRighteous: 16, yieldMoney: 240, riskCauldron: false
    },
    battlefield_scavenger: {
      title: "宿命支線 · 古戰場殘兵引來煞修奪寶",
      body: "你昔年自仙魔古戰場撿得的一塊太古神金竟引來兇殘煉器狂人「{FOE}」跨洲尋蹤，冷笑揚言要殺你奪金並將你煉作器魂！",
      winText: "你憑戰場殺伐狠勁反殺奪寶狂徒，順勢將神金鍛成絕世法寶（靈石 +1080、玄階法寶 ×1、器魂石 +6、突破 +8%）！",
      failText: "對方煉器傀儡圍攻極猛，你負傷殺出重圍添暗傷 16 日且失財兩成！",
      yieldText: "你巧妙以贗品神金與 300 靈石誘敵退去，保得性命無損。",
      winMoney: 1080, winLvup: 8, winDust: 6, winEquip: 5, yieldMoney: 300, riskCauldron: false
    },
    demon_hostage: {
      title: "宿命支線 · 魔域王族清算質子舊賬",
      body: "魔域權貴派來使者「{FOE}」於月夜截住你，冷笑稱你既已擺脫質子枷鎖、便該交出身上正道密報或重回魔宮受罰！",
      winText: "你反客為主以凌厲手段震懾魔使，從此真正掙脫質子宿命（靈石 +1100、陽氣 +2、魔威 +16、艷名 +12）！",
      failText: "魔使煞陣凌厲，你落敗受創暗傷 18 日，險些被鎖鏈拖回魔域！",
      yieldText: "你以三寸不爛之舌周旋並奉上 360 靈石打點，雙方暫成暗盟。",
      winMoney: 1100, winLvup: 8, winYang: 2, winDemonic: 16, winAllure: 12, yieldMoney: 360, riskCauldron: true
    },
    blind_seer: {
      title: "宿命支線 · 靈眸重明古藥爭奪戰",
      body: "你終於尋得傳說能令盲眼重見天日、練成太古破妄靈眸的「九葉清瞳蓮」，卻遭貪婪強敵「{FOE}」半道劫殺！",
      winText: "你憑超凡神識破招制敵並服下清瞳仙蓮，從此神目洞幽、洗盡早年武力枷鎖（靈石 +880、突破 +10%、永久解除出身減益）！",
      failText: "靈蓮遭奪且遭暗器重創，添經脈暗傷 16 日並損耗靈石！",
      yieldText: "你冷靜以神識避過殺招，僅採得數片蓮葉離去（靈石 +200）。",
      winMoney: 880, winLvup: 10, winRighteous: 16, cureOriginDebuff: true, yieldMoney: -200, riskCauldron: false
    },
    expelled_disciple: {
      title: "宿命支線 · 昔日誣陷叛徒當眾對質",
      body: "當年陷害你私通魔道、害你慘遭逐出山門的真兇「{FOE}」竟在九州坊市趾高氣揚現身！仇人見面分外眼紅，今日正是血債血償之時！",
      winText: "你當著無數仙門同道之面一劍斬碎仇敵護甲並公佈鐵證，沉冤得雪且奪其全部家當（靈石 +1150、玄階法寶 ×1、清譽 +28、突破 +9%）！",
      failText: "真兇勾結勢力反撲，你浴血敗退添暗傷 18 日且遺失兩成靈石！",
      yieldText: "你按捺殺意記下對方爪牙底細，花費 260 靈石暗中佈網靜待良機。",
      winMoney: 1150, winLvup: 9, winRighteous: 28, winEquip: 4, cureOriginDebuff: true, yieldMoney: 260, riskCauldron: false
    },
    tomb_keeper: {
      title: "宿命支線 · 盜墓梟雄夜闖太古仙陵",
      body: "一夥兇惡盜墓修士由「{FOE}」率領夜闖你世代守護的太古仙陵，試圖炸開主棺奪取仙尊遺骸！",
      winText: "你催動古陵機關聯手鎮殺盜墓賊首，獲仙尊殘靈感激賜下無上傳承與重寶（靈石 +1250、地階古寶 ×1、突破 +10%、解除出身減益）！",
      failText: "盜墓賊陣法兇悍，你護陵負傷暗傷 17 日並失財兩成！",
      yieldText: "你開啟秘道帶走主棺遺寶避開正面衝突（靈石 +250）。",
      winMoney: 1250, winLvup: 10, winEquip: 6, cureOriginDebuff: true, yieldMoney: -250, riskCauldron: false
    },
    poison_tester: {
      title: "宿命支線 · 萬毒邪醫重返收割藥人",
      body: "當年折磨你多年的萬毒谷邪醫「{FOE}」竟循著藥香找上門來，陰森獰笑著稱你如今百毒大成、正適合煉成他夢寐以求的活藥鼎！",
      winText: "你反以百毒敏體吞噬邪醫劇毒並將其徹底擊潰，從此毒體大成、盡祛早年暗傷（靈石 +1050、陽氣 +2、突破 +10%、永久解除出身減益）！",
      failText: "邪醫毒霧籠罩四方，你毒傷發作暗傷 18 日且險些被拖回萬毒谷！",
      yieldText: "你以自煉解毒散破開毒瘴並棄置 320 靈石引開追蹤，驚險脫險。",
      winMoney: 1050, winLvup: 10, winYang: 2, cureOriginDebuff: true, yieldMoney: 320, riskCauldron: true
    },
    default_good: {
      title: "宿命支線 · 顯赫出身招致同輩嫉恨",
      body: "因你出身尊貴、天賦資源令旁人眼紅，暗中嫉恨已久的強敵「{FOE}」竟設局在山外伏擊，意圖奪你隨身傳承重寶與靈脈氣運！",
      winText: "你從容反殺破局，不僅保住家世榮光更反奪對方儲物珍藏（靈石 +950、高階法寶 ×1、清譽 +12）！",
      failText: "伏擊早有準備，你負傷突圍添暗傷 15 日，隨身 22% 靈石慘遭劫掠！",
      yieldText: "你果斷丟出 400 靈石買路脫身，保住了自身根基未損。",
      winMoney: 950, winLvup: 6, winRighteous: 12, winEquip: 4, yieldMoney: 400, riskCauldron: true
    },
    default_medium: {
      title: "宿命支線 · 凡骨逆天奇遇爭鋒",
      body: "憑藉早年歷練積累的眼界，你在山谷密洞中搶先發現一處前人坐化遺跡，卻正好撞上聞風而至的強敵「{FOE}」威逼你交出密藏！",
      winText: "你憑紮實根基與機智佈陣撃退對手，獨吞前人洞府傳承（靈石 +800、器魂石 +5、突破 +8%）！",
      failText: "激戰失利被迫棄寶遁走，身負經脈暗傷 14 日且修為震盪！",
      yieldText: "你順水推舟與對方平分外層靈石，安穩帶回 200 靈石全身而退。",
      winMoney: 800, winLvup: 8, winDust: 5, yieldMoney: -200, riskCauldron: false
    }
  };

  // Advanced Pregnancy Trimester Events (Early / Mid / Late with real prenatal protection stakes)
  app.PREGNANCY_EVENTS = [
    {
      id: "morning_sickness", trimester: 1, title: "孕早期 · 靈氣逆湧孕吐",
      body: "懷胎初成，體內兩股靈氣尚在磨合，{PREG}晨起時忽覺胸口翻湧、頭暈乏力，腹中暖意卻隱隱作響。",
      choices: [
        { label: "以溫潤靈茶調息並讓生父貼身渡氣安撫", desc: "穩固胎氣 · 雙親好感 +8 · 胎兒資質 +1", love: 8, boost: 1, costMoney: 80 },
        { label: "硬撐著繼續打坐修煉不耽誤進度", desc: "可能傷及胎氣（40% 機率令孕期延滯並受暗傷！）", risky: true }
      ]
    },
    {
      id: "spirit_kick", trimester: 2, title: "孕中期 · 胎動靈光共鳴",
      body: "月華灑落軒窗，{PREG}微隆的小腹忽然傳來一陣活潑有力的胎動，甚至激起周遭天地靈氣化作點點光暈圍繞床榻流轉！",
      choices: [
        { label: "牽起生父的手一同覆上小腹引導靈脈灌體", desc: "胎兒靈根與體質遺傳大幅提升 · 雙方好感 +10 · 突破 +3%", love: 10, boost: 2, lvup: 3 },
        { label: "服用一枚安神靈果靜享親子溫馨時光", desc: "穩妥安胎 · 縮短 15 日孕期 · 好感 +6", love: 6, daysAdd: 15 }
      ]
    },
    {
      id: "lover_tonic", trimester: 2, title: "孕中期 · 摯愛深夜親煎安胎靈湯",
      body: "深夜燭影搖紅，生父親自守在丹爐旁慢火熬製了百草安胎靈膳，輕輕吹涼後一匙匙遞到{PREG}唇邊，眼底盡是珍重與柔情。",
      choices: [
        { label: "含笑飲盡靈湯並主動依偎進他懷裡撒嬌", desc: "恢復全部傷勢 · 胎兒資質 +1 · 好感 +10 · 獨佔欲 +6", love: 10, lust: 6, boost: 1, fullHeal: true },
        { label: "與他商議孩子出生後的啟蒙宗門與小名", desc: "後宮和睦 +6 · 雙方好感 +8", love: 8, harmony: 6 }
      ]
    },
    {
      id: "qi_surge", trimester: 3, title: "孕晚期 · 胎息躁動臨盆護持",
      body: "距離瓜熟蒂落已近，腹中血脈靈力過於充沛反而引起經脈脹痛，必須立即穩住胎息以防早產動了根本！",
      choices: [
        { label: "耗費 180 靈石啟動聚靈安胎陣全力穩護", desc: "100% 穩固胎氣 · 胎兒資質 +2 · 縮短 20 日孕期", costMoney: 180, boost: 2, daysAdd: 20 },
        { label: "憑自身體魄硬抗胎息衝擊（保胎檢定！）", desc: "檢定成功可免費省錢並獲靈氣 · 失敗將胎氣受損並添經脈暗傷！", risky: true }
      ]
    }
  ];

  // Innate Dual-Cultivation Constitutions (rare physiques granting combat, dual & cauldron resonance)
  app.CONSTITUTIONS = {
    xuanyin:  { id: "xuanyin",  name: "玄陰靈體", color: "#F687B3", dualPct: 35, yangBonus: 2, twinsPct: 0.12, cauldronYield: 1.45, desc: "天生極陰靈脈，雙修靈氣轉化 +35%、初採元陽 +2、受孕雙胎率大幅提升，最受魔修與大能垂涎。" },
    chunyang: { id: "chunyang", name: "純陽聖體", color: "#F6AD55", dualPct: 25, atkPct: 18,  yangBonus: 3, cauldronYield: 1.35, desc: "體內陽元熾烈如日，武力上限 +18%、雙修效率 +25%，初次採陽額外提供 +3 陽氣。" },
    qinglian: { id: "qinglian", name: "青蓮道胎", color: "#68D391", dualPct: 20, lvupAdd: 8,  yangBonus: 1, cauldronYield: 1.30, desc: "道心澄明如青蓮出塵，突破機率永久 +8%、雙修靈氣 +20%，並能撫平經脈暗傷。" },
    meigu:    { id: "meigu",    name: "魅骨天成", color: "#E07A9A", dualPct: 40, sdayAdd: 6,  yangBonus: 1, cauldronYield: 1.50, desc: "舉手投足皆帶天然情韻，雙修效率 +40%、每次雙修默契額外 +6，極易引動他人偏執佔有欲。" },
    yaoti:    { id: "yaoti",    name: "荒古妖體", color: "#4FD1C5", dualPct: 20, atkPct: 22,  twinsPct: 0.08, cauldronYield: 1.30, desc: "血脈蘊藏太古神獸餘威，武力上限 +22%、體魄極其強健且精氣恢復極快。" }
  };

  // Forced Self-Sacrifice scenarios (coerced / trapped / hostage ransom with real failure stakes)
  app.FORCED_RESCUE_SCENARIOS = [
    {
      id: "hostage_ransom",
      title: "被迫捨身 · 親友淪為人質",
      causeTag: "強敵脅迫以身抵命",
      body: "噩耗驟至！實力強橫的{FOE}（{FOE_SECT} · {FOE_REALM}）竟在山外截獲了與你親近的「{HOSTAGE}」，傳來血書逼你獨自赴約——若不親身留下替{HOSTAGE}抵償一夜並供其雙修汲取，便當場廢去{HOSTAGE}畢生修為！",
      submitNote: "為了保住{HOSTAGE}性命與修為，你咬緊牙關卸下防備，被迫留下任由{FOE}於暗室中強勢索取與導引靈氣。"
    },
    {
      id: "sealed_array",
      title: "被迫捨身 · 上古合歡絕陣",
      causeTag: "上古合歡殺陣封路",
      body: "地宮石門轟然落下！你與同入遺跡的{FOE}（{FOE_SECT} · {FOE_REALM}）竟誤觸上古合歡死陣。陣靈金紋閃爍，四周赤炎不斷收縮，陣碑明刻「若不於半刻內完成陰陽合氣解陣，陣內二人皆將化為灰燼」——對方眼神微暗步步逼近，顯然不惜動武也要逼你配合破陣！",
      submitNote: "赤炎炙烤得衣衫作響，生死存亡之際已無退路，你被迫與{FOE}在陣眼石台上褪衣合氣，以合歡秘法硬生生衝開死陣。"
    },
    {
      id: "trapped_poison",
      title: "被迫捨身 · 強敵毒發封洞",
      causeTag: "高階強敵情毒強留",
      body: "你在密林石窟避雨時，意外撞見身中霸道奇毒、雙眸赤紅理智盡失的{FOE}（{FOE_SECT} · {FOE_REALM}）！他感應到你身上的合歡靈氣，當場揮袖拍下重石封死洞口，渾身滾燙靈壓死死壓住你肩頭，嗓音沙啞危險：「別想逃……留下替我解毒！」",
      submitNote: "洞口巨石紋絲不動，對方修為靈壓如山般壓下，你在無處可逃之下被迫承接其狂暴熾熱的毒火與靈息。"
    }
  ];

  // Nine-Heavens Trial Tower (9 replayable floors matching realms 0..8, real defeat penalties!)
  app.TRIAL_TOWER_FLOORS = [
    { floor: 1, name: "第一重 · 練氣問劍台", realmL: 0, atkScale: 0.95, dust: 3,  money: 300,  equipGrade: 2, trait: "sword_edge",    traitName: "劍鋒試手", traitDesc: "敵攻 +10%；以「護體靈陣」或「金剛護體符」卸力時受到傷害減半", desc: "初階守關劍影，適合剛入門之修士檢驗武力。" },
    { floor: 2, name: "第二重 · 築基青蓮閣", realmL: 1, atkScale: 1.00, dust: 5,  money: 600,  equipGrade: 3, trait: "lotus_regen",   traitName: "青蓮生機", traitDesc: "敵每回合回血 7%；使用「凌厲劍訣」或「破甲天雷符」可斷其生機並增傷 20%", desc: "築基期守關仙修，攻勢穩健靈陣森嚴。" },
    { floor: 3, name: "第三重 · 金丹赤焰殿", realmL: 2, atkScale: 1.05, dust: 7,  money: 1100, equipGrade: 4, trait: "flame_burn",    traitName: "丹火灼脈", traitDesc: "敵攻附帶 12% 丹火灼燒；「護體靈陣」「金剛符」或「御靈神獸」可消火減傷", desc: "金丹期丹火強敵，考驗法寶精煉與破招節奏。" },
    { floor: 4, name: "第四重 · 元嬰星河陣", realmL: 3, atkScale: 1.10, dust: 10, money: 2000, equipGrade: 5, trait: "star_reflect",  traitName: "星河反震", traitDesc: "正面劍訣硬撼將遭反震 18%；以「合歡擾心」或「定魂縛神符」破陣免反震並增傷 22%", desc: "元嬰星宿傀儡，擅長以靈陣反震強攻。" },
    { floor: 5, name: "第五重 · 出竅幽冥淵", realmL: 4, atkScale: 1.15, dust: 14, money: 3400, equipGrade: 5, trait: "demon_leech",   traitName: "魔影噬血", traitDesc: "敵造成傷害的 25% 轉為回血；「破甲天雷符」「道侶合擊」或「絕學」可淨化斷血並增傷 25%", desc: "出竅魔影重重，敗退將遭重創與靈氣震盪。" },
    { floor: 6, name: "第六重 · 分神白蓮堂", realmL: 5, atkScale: 1.20, dust: 18, money: 5500, equipGrade: 6, trait: "vajra_body",    traitName: "金身護體", traitDesc: "常規招式減傷 20%；「破甲天雷符」「本命法寶爆發」或「專屬絕學」可碎金身增傷 35%", desc: "分神金身佛修鎮守，防禦驚人不容輕敵。" },
    { floor: 7, name: "第七重 · 合體萬劍墟", realmL: 6, atkScale: 1.25, dust: 24, money: 8500, equipGrade: 6, trait: "myriad_swords", traitName: "萬劍破甲", traitDesc: "敵劍威 +22%；施展「護體靈陣」或「金剛護體符」可反彈 30% 劍威並重創劍墟", desc: "合體古劍尊殘念，每一劍皆具裂山之威。" },
    { floor: 8, name: "第八重 · 渡劫雷雲巔", realmL: 7, atkScale: 1.30, dust: 32, money: 13000,equipGrade: 7, trait: "thunder_domain",traitName: "九霄劫雷", traitDesc: "雷域壓境敵攻 +20%；已修「雷劫淬體」或鑄成「本命神劍」者可引雷反噬 +25% 傷害", desc: "渡劫大能幻象坐鎮，首通即賜天階絕世仙寶。" },
    { floor: 9, name: "第九重 · 大乘太虛闕", realmL: 8, atkScale: 1.35, dust: 45, money: 22000,equipGrade: 7, trait: "taixu_domain",  traitName: "太虛歸一", traitDesc: "減傷 15% 且每回合回血 6%；完美招式剋制、破甲符、道侶合擊或神獸神通可破域增傷 25%", desc: "九州之巔終極試煉，唯有登峰造極者方可破關！" }
  ];

  // Cave Abode Mountain-Gate Visitor Encounters (mixed opportunities & real traps/raids)
  app.GATE_VISITORS = [
    {
      id: "righteous_inspector",
      title: "山門訪客 · 正道巡察長老登門",
      desc: "一位面色肅穆的正道巡察長老攜執法弟子叩響山門，聲稱近來有失蹤修士氣息流向此峰，要求入府核查你是否私藏爐鼎或違禁魔物。"
    },
    {
      id: "shady_merchant",
      title: "山門訪客 · 神秘黑袍游商",
      desc: "一名遮面的黑市行商於暮色中悄然現身洞府外，掏出一隻封著古老符紙的赤銅玉匣，開價 450 靈石兜售，聲稱內藏上古奇珍（然真偽難辨，恐藏詐局毒機）。"
    },
    {
      id: "wounded_fugitive",
      title: "山門訪客 · 渾身血污的落難修士",
      desc: "一名身受重傷、衣衫染血的年輕男修跌倒在山門石階前苦苦求援，聲稱遭強敵追殺走投無路；救他或得重謝結緣，但也極可能把高階追兵引上自家洞府！"
    },
    {
      id: "blackmarket_cauldron",
      title: "山門訪客 · 魔淵暗使密薦靈鼎",
      desc: "魔域暗使踏霧而至，低聲透露黑市剛捕獲一名身負稀有體質且被種下封印的俊美男修，願以重金轉讓供你收入洞府爐鼎閣（必損正道清譽且易招原宗報復）。"
    },
    {
      id: "old_flame_trouble",
      title: "山門訪客 · 攜殘圖上門的冒險同道",
      desc: "一位相熟同道帶著半張上古秘窟殘圖前來邀你合資探險，言稱裡頭靈石法寶堆積如山，但古陣殺機未滅、稍有差池便會鎩羽負傷。"
    }
  ];

  // Heart-Demon Illusion Trials (triggered when w.heartDemon >= 55 during breakthrough or monthly pulse)
  app.HEART_DEMON_EVENTS = [
    {
      id: "hd_blood_debt",
      title: "心魔幻境 · 血海問罪",
      body: "靜坐入定之間，識海驟然化作無邊血浪！過往曾遭你鎮壓、採補或結仇的無數身影自黑霧中齊聲嘶吼，化作一尊與你容貌一般無二的心魔幻影直逼靈台！",
      choices: [
        { label: "凝聚道心以劍意硬斬幻影，守住本我清明", desc: "檢定道心（勝則心魔 -28、突破 +6%；敗則走火入魔掉 18% 靈氣與暗傷 16 日！）", mode: "resist" },
        { label: "順勢張開魔海吞噬執念，化心魔為魔威助力", desc: "魔威 +14 · 武力震盪微傷 · 心魔 +10（高風險但得靈氣）", mode: "embrace" },
        { label: "默念摯愛姓名或耗費 320 靈石點燃定神沉香護魂", desc: "花費 320 靈石 · 100% 穩妥度劫 · 心魔 -20", mode: "incense", costMoney: 320 }
      ]
    },
    {
      id: "hd_lust_mirage",
      title: "心魔幻境 · 紅塵慾海迷心",
      body: "識海頓生漫天緋霧，所有你曾傾心或親近過的男修幻影皆冷眼轉身離去，只餘心魔在耳畔低笑：「你不過眾人眼中過客，唯有鎖死一切方能永保不失！」",
      choices: [
        { label: "喝破虛妄執念，堅信真情從不靠枷鎖維繫", desc: "檢定道心（勝則心魔 -30、清譽 +10、後宮和睦 +8；敗則道心受創暗傷 14 日！）", mode: "resist" },
        { label: "沉淪於偏執佔有之念，放任心魔引動暴戾靈壓", desc: "魔威 +12 · 靈氣大增 · 心魔 +12 且恐傷及身旁熟人好感", mode: "embrace" },
        { label: "耗費 280 靈石燃起清心白蓮香撫平識海", desc: "花費 280 靈石 · 100% 穩妥淨化 · 心魔 -22", mode: "incense", costMoney: 280 }
      ]
    },
    {
      id: "hd_power_greed",
      title: "心魔幻境 · 登仙崩滅假象",
      body: "九重雷海憑空降臨識海，幻象中你的丹田寸寸碎裂、百年苦修化為烏有，恐懼與不甘化作漆黑魔藤死死纏住元神咽喉！",
      choices: [
        { label: "摒棄對長生的執迷，以平常心迎雷破妄", desc: "檢定道心（勝則心魔 -28、突破 +8%；敗則走火入魔掉 18% 靈氣與暗傷 18 日！）", mode: "resist" },
        { label: "瘋狂抽取周身精血強衝魔藤", desc: "直接損耗 25% 氣血 · 強行壓下心魔 -16 並獲突破 +4%", mode: "blood" },
        { label: "耗費 350 靈石引動洞府清心法陣護持靈台", desc: "花費 350 靈石 · 100% 安然渡過 · 心魔 -24", mode: "incense", costMoney: 350 }
      ]
    }
  ];

  // Multi-Stage Interactive Secret Realm Encounters (3 progressive stages per expedition!)
  app.SECRET_REALM_STAGES = {
    stage1: [
      { title: "外圍古陣 · 靈霧迷關", body: "甫入「{REALM}」，入口處已被一座殘缺上古五行殺陣封鎖，陣紋明滅不定，隱約可見前人遺落的儲物囊與血跡。" },
      { title: "斷碑石橋 · 妖傀守關", body: "踏入「{REALM}」外圍幽谷，一尊殘破青銅妖傀忽自石碑後睜開紅眸，揮舞斷戟阻斷通往深處的唯一石橋！" },
      { title: "毒藤峽谷 · 迷陣交錯", body: "「{REALM}」外層被千年噬靈毒藤覆滿，谷風夾雜微弱迷魂花香，稍有不慎便會誤觸禁制失陷其中。" }
    ],
    stage2: [
      { title: "中殿偏庫 · 同道狹路爭寶", body: "穿過外層來到「{REALM}」中殿藥閣，只見靈光流轉的玉台上擺滿珍材，卻恰好撞見「{RIVAL}」（{RIVAL_SECT}）同樣盯上了眼前機緣！" },
      { title: "古修劍廳 · 傳承石室博弈", body: "「{REALM}」中殿藏著前人坐化劍廳，石案靈光沖天；與此同時「{RIVAL}」（{RIVAL_SECT}）已先一步步入廳中，目光警惕地按住兵器！" },
      { title: "赤霧靈泉 · 詭異禁制暗藏", body: "深入「{REALM}」中殿，一口散發熾熱緋霧的靈泉湧出奇異香氣，連同在此探寶的「{RIVAL}」（{RIVAL_SECT}）亦眉頭緊鎖、眼神微暗！" }
    ],
    stage3: [
      { title: "核心秘藏 · 終極守殿煞禁", body: "終於抵達「{REALM}」最深處的主殿秘庫！紫金光幕後赫然浮現高階法寶與稀世靈珍，但大殿四周赤紅合歡鎖魂霧正劇烈翻湧——貪功冒進若失敗，恐將重傷甚至中伏受制！" },
      { title: "太古祭壇 · 逆天奇珍現世", body: "「{REALM}」核心祭壇緩緩升起一盞星輝玉匣，磅礴靈壓席捲全殿！強行開啟有機會一舉暴富或奪得神兵靈蛋，但也伴隨致命陣法反噬與毒霧危機！" }
    ]
  };

  // Custom Sect Facility Upgrades & Defense Scales (for player-founded sect fami === 100)
  app.CUSTOM_SECT_UPGRADES = {
    array: { name: "護山大陣", costs: [0, 900, 1800, 3200, 5500], defBonus: [100, 180, 290, 440, 650], desc: "大幅強化抵禦外敵犯山攻防戰勝率，並降低失守時庫房損耗。" },
    vein:  { name: "宗門主靈脈", costs: [0, 850, 1700, 3000, 5200], tributeMult: [1.0, 1.35, 1.80, 2.35, 3.0], desc: "提升每月宗門歲貢靈石收益與門下弟子修煉速度。" },
    hall:  { name: "收徒傳功殿", costs: [0, 750, 1500, 2600, 4400], maxDisciples: [6, 10, 15, 22, 30], desc: "擴增本門可招收弟子名額並提高招到高階靈根天驕的機率。" }
  };

  // v16: Xianxia 3-Pool Non-Repeating Intimate System + Physiological Conditional Pool (Pregnancy & Lactation)
  app.INTIMATE_POOLS = {
    duetPostures: [
      { id: "dp_lotus",     name: "仰臥蓮花坐式", desc: "受方面對面跨坐於攻方懷抱大腿上緩緩沉腰吞入，額角相抵、唇舌交纏，每一次上下起伏皆能清晰感受最深處的緊密相嵌。" },
      { id: "dp_doggy",     name: "折腰後入式",   desc: "受方伏跪錦褥高抬雪白腰臀，攻方雙掌緊箍其纖韌腰際自後方長驅直入，撞得前胸蹭過雲錦、叫喊支離破碎。" },
      { id: "dp_spoon",     name: "湯匙側臥貼合式", desc: "兩人相擁側臥於錦被間，攻方自背後將受方嚴實圈進懷中並輕抬其上方長腿自後滑入，貼耳親吻喘息、溫存極深。" },
      { id: "dp_shoulder",  name: "雙腿架肩深抵式", desc: "受方仰臥錦榻，兩條修長白皙的小腿被高高架在攻方寬厚肩頭，角度大開使攻方得以毫無阻礙地直搗最幽深敏感處。" },
      { id: "dp_cowboy",    name: "騎乘主動迎合式", desc: "攻方仰靠軟枕欣賞懷中美色，受方雙手撐在其緊實胸膛上自主挺腰上下吞吐研磨，臉頰緋紅如醉、眼波瀲灩勾魂。" },
      { id: "dp_wall",      name: "倚壁托臀凌空式", desc: "攻方將受方整個抱離地面抵在溫涼白玉屏風之上，雙臂穩托緊實臀肉藉下墜之勢狠狠釘入，懸空失重感令受方死死纏緊對方脖頸。" },
      { id: "dp_bridge",    name: "彩虹拱橋承歡式", desc: "受方於錦枕上反弓起柔韌腰身化作優美弧線，攻方俯身扣住其纖細腰肢順著弧度反覆深頂，每一記皆擦過最致命軟心。" },
      { id: "dp_chair",     name: "太師椅跨坐式", desc: "攻方端坐雕花紅木椅上，受方背對或面對跨坐於膝間隨其節奏沉浮起伏，椅腳輕晃聲與濕熱水聲交織於靜室。" },
      { id: "dp_missionary",name: "十指緊扣貼合式", desc: "兩人胸膛嚴絲合縫緊貼相擁，雙腿緊纏攻方勁腰，每一次深沉推入皆伴隨綿長深吻與滾燙心跳共振。" },
      { id: "dp_drunkboat", name: "醉舟墊臀深磨式", desc: "軟枕高墊於受方腰下令後穴完全綻放仰呈，攻方半壓其身以極具節奏的打轉旋磨直撞內裡酸軟深處。" },
      { id: "dp_prone",     name: "俯臥壓覆深貫式", desc: "受方俯趴於厚實雲錦枕間，攻方自上方將整具滾燙胸背緊壓覆上，緊窄的角度將內壁壓縮得無比咬人、快感直竄天靈。" },
      { id: "dp_revrider",  name: "反向騎乘覽雪式", desc: "受方背對跨坐於攻方腰腹之上緩緩沉落，挺翹雪白臀肉吞吐粗碩的全景盡入眼底，攻方一邊揉捏腰臀一邊自下猛頂。" },
      { id: "dp_desk",      name: "書案壓腰凌歡式", desc: "筆墨卷軸被隨手拂落，受方上半身被按在微涼檀木書案上，攻方緊握其後腰自後方大開大合頂弄得案几輕震。" },
      { id: "dp_spring",    name: "靈泉浮水交融式", desc: "溫熱白玉溫泉水波輕托著兩具泛紅身軀，攻方摟緊受方腰肢借著水流浮力一深一淺地撞入，水花四濺霧氣蒸騰。" },
      { id: "dp_pretzel",   name: "側壓單腿斜插式", desc: "受方半側臥展開單側修長玉腿搭在攻方腰側，奇特的斜切角度令頂端次次精準刮擦過最敏感的微凸軟點。" },
      { id: "dp_anvil",     name: "折身對疊極深式", desc: "受方雙膝大幅折向胸口完全敞開防備，攻方居高臨下凝視對方淚眼迷離的絕美容顏，沉腰一寸不留地徹底貫滿到底。" },
      { id: "dp_trainbox",  name: "懸空托腿凌歡式", desc: "攻方雙臂穿過受方膝彎將整個人穩穩托離地面，受方雙手慌亂攀緊攻方頸項，藉著下墜重力令滾燙碩大深深釘入最幽深花心。" },
      { id: "dp_kneelhug",  name: "跪姿後抱深磨式", desc: "受方跪立於軟錦之上，攻方自背後緊緊環抱住他汗濕的胸膛與腰肢，一邊揉捏胸前紅莓、一邊自後方沉腰緩慢深頂旋磨。" },
      { id: "dp_cross",     name: "玉榻十字交叉式", desc: "兩人於寬闊暖玉榻上呈交錯斜角緊密相嵌，受方單腿搭過攻方勁腰，微側的角度把每一次進出摩擦皆放大得鮮明入骨。" },
      { id: "dp_nelson",    name: "鎖臂折膝深貫式", desc: "攻方雙臂穿過受方腋下扣牢頸後、將雙腿大幅折壓上抬，無處閃躲的完全展開姿態令每一次重撞都直抵靈魂深處。" },
      { id: "dp_swing",     name: "靈絲鞦韆凌空式", desc: "紅紗帳頂垂下兩條柔韌靈絲托起受方修長腰腿，受方隨攻方每一次挺腰深頂在半空輕輕晃蕩，失重與充實交織得淚眼迷離。" },
      { id: "dp_butterfly", name: "蝴蝶展翼床邊式", desc: "受方仰躺於玉榻邊緣、腰臀微懸並大幅敞開雙腿，攻方站立於榻前俯身扶住細腰大開大合長驅直入，撞得白皙臀肉層層泛粉。" },
      { id: "dp_kneelmission", name: "蓮台跪立交融式", desc: "受方仰靠疊高的雲錦軟枕，攻方跪立其間扣緊修長大腿根部俯身重壓，居高臨下看著對方眼尾含淚、嘴唇微張承受每一記深頂。" },
      { id: "dp_matingpress", name: "雙腿纏腰種付式", desc: "受方雙膝被高折至耳畔、腳踝死死纏住攻方汗濕後腰，攻方全身沉壓而下狠狠抵死在最深處傾注滾燙精元，半滴不留地盡數灌滿。" }
    ],
    groupFormations: [
      { id: "gf_double_dragon", name: "雙龍同入後穴陣", desc: "兩位攻方默契配合呈上下交錯姿態，將兩根同樣滾燙粗碩的火熱一併緩緩擠入受方緊緻濕熱的同一處後穴，極致撐脹與雙重摩擦令受方淚灑錦枕、幾欲魂飛魄散。" },
      { id: "gf_spitroast",     name: "前口後穴串燒式", desc: "受方居中伏跪錦褥，後方遭強勢攻方扣緊腰臀深沉後入，同時前方微啟濕潤唇瓣努力含吞另一位攻方滾燙硬熱，前後夾擊令嗚咽與水聲交織不斷。" },
      { id: "gf_relay",         name: "輪番接力深貫陣", desc: "數位攻方圍立錦榻之畔依序接力上陣，前一人方才將濃稠熾熱深埋進幽處，後一人已迫不及待扣住泛紅微張的穴口重重頂入，連綿不絕的狂潮令受方徹底失神。" },
      { id: "gf_sidebyside",    name: "並排俯跪共歡式", desc: "兩位受方肩並肩伏跪於同一張雲錦大榻，修長雪背相挨觸手可及，攻方跪於後方在兩處同樣濕軟滾燙的幽處間交替抽插、引出此起彼伏的合聲泣吟。" },
      { id: "gf_lap_flank",     name: "坐腿懷抱雙伺式", desc: "受方跨坐於一位端坐攻方大腿上吞入火熱上下沉浮，另一位攻方則跪於身側細細舔咬其泛紅耳骨、揉捏乳尖並同步套弄前陰，前後左右無處可逃。" },
      { id: "gf_stack",         name: "疊羅漢交融陣",   desc: "三人上下交疊緊密貼合於軟枕之間，居中之人同時承受下方深嵌與上方滾燙壓覆，肌膚寸寸相磨、汗水順著鎖骨交匯滴落。" },
      { id: "gf_circle",        name: "星環圍伺承歡陣", desc: "受方跪坐於數位攻方圍成的暖玉陣心，輪番抬眸仰首承接溫熱愛撫與含吞，隨後被按倒錦褥承受接連不斷的深抵與內射。" },
      { id: "gf_emperor",       name: "一攻巡幸眾受陣", desc: "主攻者居中而坐，數具白皙精瘦、早已動情濕軟的絕色身軀圍擁身側爭相獻吻乞愛，逐一被抱上懷中填滿貫穿、滿榻春色靡麗。" },
      { id: "gf_mirror",        name: "雙對並排合歡陣", desc: "兩對道侶緊挨著同榻採一致體位同步交融，近到彼此能清晰看見身畔人的迷離眼波與聽見清脆拍擊水聲，羞恥與狂熱雙雙倍增。" },
      { id: "gf_fullseal",      name: "前後封禁極樂陣", desc: "眾攻方前後左右緊緊貼合包圍，雙唇、胸前紅點、腰胯與幽深後穴皆有滾燙唇掌與硬熱同時伺候，將受方徹底推上滅頂雲端。" },
      { id: "gf_triple_dragon", name: "三龍齊聚極限陣", desc: "三名攻方前後左右緊密合圍，輪番與雙龍交錯撐開受方紅腫濕滑的幽深入口與微張濕唇，極限的脹滿與滾燙摩擦讓受方眼眸失焦、哭叫得嗓音徹底沙啞。" },
      { id: "gf_train",         name: "玉榻連鎖首尾陣", desc: "眾人在寬闊赤金大榻上首尾相連排成一列，居中之人既向前深頂懷中愛侶、又同時承受身後攻方源源不斷的滾燙貫穿，雙重浪潮交匯令人魂銷骨軟。" },
      { id: "gf_469",           name: "雙受四六九疊歡陣", desc: "兩位受方頭尾相對上下交疊互相含吮愛撫，後方與上方兩名攻方則同步扣緊兩處高抬泛粉的腰臀狠命貫入，四具滾燙身軀交織成香艷難言的極樂陣圖。" },
      { id: "gf_twin_spitroast",name: "鏡像雙組串燒陣", desc: "兩位受方緊挨並排伏跪在雲錦之上，前方各有一名攻方餵以濕熱深吻與口腔填滿，後方更有兩名攻方同步扣腰深鑿，鏡像對稱的急促拍擊聲與合鳴哭喘響徹秘閣。" }
    ],
    playThemes: [
      { id: "pt_rope",      name: "紅繩縛腕調教",   text: "柔韌赤色靈蠶紅繩在白皙手腕與鎖骨間纏出冶艷紋樣，受方稍一掙動便帶起難耐羞恥與緊繃酥麻。" },
      { id: "pt_jade",      name: "溫玉靈勢開拓",   text: "以暖陽靈脈溫養過的圓潤玉勢先替幽口反覆旋磨擴張，將裡頭每一寸軟肉熨得又濕又燙、水聲滋滋。" },
      { id: "pt_icefire",   name: "冰火靈露雙重刺激", text: "清冽如雪的寒潭露與溫熱滾燙的赤陽蜜交替抹上敏感紅點與幽處，冰火兩重天的極致溫差激得脊背直顫。" },
      { id: "pt_rim",       name: "細舌溫柔愛撫",   text: "攻方罕見放下高傲身段俯身向下，濡濕柔軟的舌尖沿著大腿內側一路吻至微顫幽口周圍細細舔弄打轉，直惹得受方羞哭發抖。" },
      { id: "pt_edging",    name: "寸止忍耐誘哄",   text: "每當受方呼吸急促、眼眶含淚瀕臨頂峰之際，攻方便壞心眼地刻意停住動作輕輕研磨，直逼得懷中人主動軟聲哭著求歡才狠狠貫下。" },
      { id: "pt_nipple",    name: "乳首精細開發",   text: "指腹輕撚兼以滾燙唇舌反覆吮咬胸前早已硬挺發紅的茱萸，每一下輕咬皆與身下深頂同步共振、激起成串甜膩喘息。" },
      { id: "pt_dirtytalk", name: "耳畔低啞情話挑逗", text: "滾燙吐息貼在泛紅耳廓反覆響起，平日端方的嗓音此刻沙啞露骨地細數兩人交合時的每一寸聲響與模樣，羞得受方連頸根皆染滿薄紅。" },
      { id: "pt_mirror",    name: "銅鏡共觀羞恥",   text: "榻畔半面澄澈玄陰銅鏡將兩人緊緊糾纏、泛紅失神的絕美畫面映得纖毫畢現，攻方強迫受方睜開水霧迷離的雙眸親眼看著自己沉淪。" },
      { id: "pt_blindfold", name: "素綢蒙眼聽聲",   text: "一條帶著沉香氣息的半透明白綢輕輕蒙住受方雙眼，視覺剝奪令聽覺與肌膚觸感瞬間放大十倍，每一次突如其來的深吻與撞擊皆引出驚喘。" },
      { id: "pt_overstim",  name: "靈脈共振無盡絕頂", text: "藉合歡秘法源源不絕渡入精純靈氣撫平疲倦，令快感一浪接一浪永不停歇，高潮餘韻未散便再度被推上更高雲端。" },
      { id: "pt_drunk",     name: "仙釀微醺半推半就", text: "案頭百花仙釀餘香未散，微醺酒意染紅雙頰與眼尾，令平日裡的矜持防線融化得一乾二淨，只餘醉意朦朧的甜軟依戀。" },
      { id: "pt_bath",      name: "靈泉水波濡濕纏綿", text: "溫熱泉水浸潤過每一寸白皙肌理，水波隨著深淺律動陣陣拍打岸石，濕滑水光令兩人相貼更加密不透風。" },
      { id: "pt_plugwalk",  name: "暖玉塞穴含忍挑逗", text: "先將一枚圓潤溫熱的聚靈小玉塞緩緩推入緊緻幽口卡住軟心，逼得受方光靠體內輕微收縮便滲出滿腿晶瑩春水，才在羞哭哀求下拔出玉塞狠狠頂進。" },
      { id: "pt_deepthroat",name: "跪姿深喉含吞侍奉", text: "受方眼眶泛濕跪伏於膝前，張開微紅唇瓣努力含住攻方青筋跳動的灼熱反覆吞吐舔弄，喉頭微動與唇角滑落的銀絲直把攻方勾得雙眸赤紅。" },
      { id: "pt_semenmark", name: "滾燙濃精塗身標記", text: "高潮傾瀉後攻方並未急著擦拭，反而指腹沾著濃稠乳白的滾燙精液，慢條斯理抹過受方泛粉胸口、雪白鎖骨與微顫小腹，宣告徹頭徹尾的獨佔印記。" },
      { id: "pt_aphrobath", name: "合歡花露溫浴調情", text: "白玉浴池撒滿碾碎的千年合歡紅瓣與溫熱花露，甘甜催情藥香隨水汽滲進毛孔，兩人隔著粉紅水面緊緊交纏、每次挺進皆激起陣陣溫熱水花。" },
      { id: "pt_gapmoe",    name: "高冷破防淫語反差", text: "平日裡愈是端方冷峻的仙門傲骨，此刻在耳畔反覆追問與敏感點重壓下便崩潰得愈發徹底，斷續吐露出的直白求歡與脆弱淚光教人血脈炸裂。" },
      { id: "pt_squirting", name: "失神潮吹連綿絕頂", text: "攻方死死瞄準內壁最凸起發燙的那處軟點連續猛烈碾磨，逼得受方腰腹劇烈抽搐、清澈滾燙的春潮與白濁同時失控噴湧浸濕大床，徹底攀上魂飛魄散的滅頂巔峰。" }
    ],
    physiologicalPool: {
      pregnancy: {
        id: "phys_preg",
        name: "顯懷孕期溫存護胎",
        text: "此時受方小腹已然顯出柔和圓潤的孕弧，隨著交融升溫，那處懷著骨肉的溫熱孕肚在燭光下更顯柔嫩動人。攻方動作刻意放得既穩又柔，一隻大掌始終珍重護覆於微隆小腹下方源源渡入溫和安胎靈氣，同時避開壓迫角度精準磨過孕期格外充血敏感的濕暖內壁，激得受方一邊安心依戀、一邊因雙重脹滿而溢滿甜軟哭吟。"
      },
      lactation: {
        id: "phys_lact",
        name: "產後哺乳脹奶泌乳",
        text: "適逢臨產脹奶與哺乳靈期，受方精瘦胸膛上那兩點茱萸較平日更加飽滿發燙、隱隱泛著微脹酸意。隨著攻方掌心輕輕揉按與滾燙唇舌重重含吮，細密清甜的溫熱乳汁竟克制不住地自泛紅乳尖溢流而出，順著雪白鎖骨與汗濕胸口滑落！每一下吸吮擠揉皆激起直衝小腹的奇異酥麻，羞得受方十指緊揪錦被、眼角含淚斷續求饒，卻在身下深頂與胸前吸乳的雙重夾擊下徹底融化成一池春水。"
      }
    }
  };

  // v16: Red-Dust Secret Pavilion — 8 Collectible Xianxia Intimate Artifacts (紅塵秘閣仙家靈器)
  app.INTIMATE_ARTIFACTS = [
    { id: "jade_beads",    name: "暖玉連珠",       price: 420,  dualExpPct: 12, sdayBonus: 6,  loveBonus: 2, cauldronObey: 4, twinsAdd: 0,    desc: "南海暖玉串成之靈珠，雙修默契 +6、靈氣轉化 +12%，並融入專屬拉珠抽出感官描寫。", sceneText: "攻方自錦盒中取出溫潤微熱的「暖玉連珠」，一顆顆緩緩埋入濕滑幽處再於動情高潮時逐顆拉出，串串圓潤滾磨逼出令人腿軟的極致戰慄。" },
    { id: "crimson_rope",  name: "南海捆仙紅繩",   price: 480,  dualExpPct: 10, sdayBonus: 5,  loveBonus: 1, cauldronObey: 8, twinsAdd: 0,    desc: "極柔靈蠶絲織就之紅繩，獨佔欲 +8、爐鼎順從度每場額外 +8，觸發專屬束縛描寫。", sceneText: "一截赤色「南海捆仙紅繩」自手腕纏至腰際，紅絲陷進雪白肌理，束縛帶來的羞恥無力感令雙修張力飆升至頂點。" },
    { id: "ice_fire_cup",  name: "合歡冰火玉盞",   price: 560,  dualExpPct: 18, sdayBonus: 6,  loveBonus: 2, cauldronObey: 3, twinsAdd: 0,    desc: "陰陽雙靈露玉盞，雙修靈氣轉化 +18%，於親密長篇融入冰火交替感官細節。", sceneText: "「合歡冰火玉盞」內寒潭靈露與暖陽蜜交替灑落雪白胸腹與幽處，冰涼忽轉滾燙的劇烈溫差惹得受方脊背緊繃、叫聲連連。" },
    { id: "dragon_censer", name: "龍涎催情香爐",   price: 650,  dualExpPct: 14, sdayBonus: 5,  loveBonus: 4, cauldronObey: 5, twinsAdd: 0,    desc: "九轉龍涎靈香爐，每次雙修好感額外 +4、後宮和睦 +3，放大帳內旖旎氛圍。", sceneText: "床頭「龍涎催情香爐」升起淡粉細煙，異香入肺令兩人肌膚敏感度暴增數倍，理智與防備頃刻化作纏綿春水。" },
    { id: "jade_pillow",   name: "溫脈雙修玉枕",   price: 720,  dualExpPct: 16, sdayBonus: 6,  loveBonus: 3, cauldronObey: 2, twinsAdd: 0,    desc: "聚靈暖玉枕，雙修後自動回補參與者 35% 精氣並於孕期額外護持胎氣。", sceneText: "墊於腰際的「溫脈雙修玉枕」源源散發柔和聚靈暖輝，既將角度托至最深最契合處，又溫潤護養經脈令長夜交歡不顯疲態。" },
    { id: "yin_mirror",    name: "玄陰聚靈銅鏡",   price: 800,  dualExpPct: 22, sdayBonus: 7,  loveBonus: 2, cauldronObey: 6, twinsAdd: 0,    desc: "上古靈銅秘鏡，雙修靈氣 +22%、紅塵艷名額外 +4，觸發鏡前共觀羞恥段落。", sceneText: "榻畔「玄陰聚靈銅鏡」流轉幽光，將兩人赤身交疊、眼尾泛紅與交合處水光淋漓的旖旎姿態映得纖毫畢現，倍添難以言喻的羞恥快感。" },
    { id: "spirit_bell",   name: "攝魂雙鈴腳鍊",   price: 620,  dualExpPct: 20, sdayBonus: 8,  loveBonus: 2, cauldronObey: 5, twinsAdd: 0,    desc: "細銀靈鈴踝鍊，3P～6P 多人共修靈氣額外 +20%、默契 +8，隨律動清脆作響。", sceneText: "繫於白皙腳踝的「攝魂雙鈴腳鍊」隨著每次深重頂弄發出清脆急促的叮噹細響，悅耳鈴聲與壓抑不住的哭喘交織成一曲靡麗春音。" },
    { id: "fertility_lamp",name: "麒麟蘊脈宮燈",   price: 900,  dualExpPct: 12, sdayBonus: 4,  loveBonus: 3, cauldronObey: 0, twinsAdd: 0.10, desc: "祥瑞麒麟仙燈，收藏後即常駐洞府，懷孕時誕生雙胞胎機率永久 +10%，並令帳內籠罩暖金祥輝。", sceneText: "案頭「麒麟蘊脈宮燈」映出柔和暖金祥輝，溫潤靈氣隨著深度內射緩緩聚攏小腹丹田，隱隱催生生生不息的血脈靈韻。" },
    { id: "vibrating_jade",name: "震靈暖玉勢",     price: 860,  dualExpPct: 20, sdayBonus: 7,  loveBonus: 2, cauldronObey: 7, twinsAdd: 0,    zoneBoost: "rear", desc: "刻有微頻震靈陣的極品暖玉勢，雙修靈氣 +20%、幽穴敏感帶開發額外 +5，逼出酥麻顫抖高潮。", sceneText: "啟動聚靈陣紋的「震靈暖玉勢」一探入濕軟內壁便傳出細密溫熱震動，貼著敏感軟點嗡嗡震顫，直把受方震得眼眶飆淚、腳趾繃緊連連哭喘。" },
    { id: "nipple_bells",  name: "金絲乳環靈鈴",   price: 780,  dualExpPct: 16, sdayBonus: 6,  loveBonus: 3, cauldronObey: 6, twinsAdd: 0,    zoneBoost: "chest", desc: "輕巧靈金乳夾配微型銀鈴，雙修靈氣 +16%、胸前茱萸開發額外 +8，隨每記頂弄清響牽扯。", sceneText: "精巧「金絲乳環靈鈴」輕輕夾住胸前兩點早已硬挺泛紅的茱萸，每逢下身狠命衝撞，胸口晃動便牽起細碎鈴響與酥癢微痛，惹得受方胸膛高挺喘息不斷。" },
    { id: "dual_jade_dragon", name: "雙頭白玉龍根", price: 980,  dualExpPct: 22, sdayBonus: 10, loveBonus: 2, cauldronObey: 6, twinsAdd: 0,    zoneBoost: "waist", desc: "溫潤白玉雙頭龍勢，3P～6P 靈氣額外 +22%、默契 +10，並強化雙受並排與腰眼開發。", sceneText: "圓潤滾燙的「雙頭白玉龍根」沾滿滑膩凝露交替旋磨開拓，將濕熱緊窄的幽處熨帖得春水橫流、連腰眼皆陣陣發軟抽搐。" },
    { id: "silk_blindfold",name: "幽蘭蒙眼羅紗",   price: 680,  dualExpPct: 14, sdayBonus: 7,  loveBonus: 5, cauldronObey: 4, twinsAdd: 0,    zoneBoost: "earNeck", desc: "薰過合歡幽蘭香的半透明白紗，雙修好感額外 +5、耳骨與鎖骨開發 +8，視覺剝奪放大十倍觸感。", sceneText: "「幽蘭蒙眼羅紗」輕柔覆住受方微濕眼眸，在幽暗微光裡每一次耳畔低喘、舌尖舔吻鎖骨與毫無預兆的深重頂入皆被放大十倍，激得渾身細密戰慄。" }
  ];

  // v40/v83: Erogenous Zone Sensual Development System (5 anatomical zones, 0..100 each, deeply woven into narrative & bonuses from 30+)
  app.EROGENOUS_ZONES = [
    { id: "rear",      name: "幽穴花心", color: "#F687B3", desc: "承受貫穿與開拓累積：達 30 雙修效率 +4%/默契 +1（漸敏濕潤）；達 60 +8%/+2（一碰即軟）；達 90 昇華「極樂名器」（效率 +15%/默契 +3）並於正文觸發自主吸絞與潮水描寫。" },
    { id: "chest",     name: "胸前茱萸", color: "#FBB6CE", desc: "吮咬揉捏與催乳調教累積：達 30 好感 +1（輕撫即挺）；達 60 好感 +1 並觸發揉胸牽動後穴湧水；達 90 昇華「雪胸靈乳」（好感 +2、解鎖單靠玩弄胸口逼出高潮與溢乳描寫）。" },
    { id: "earNeck",   name: "耳骨鎖骨", color: "#B794F4", desc: "貼耳淫語、蒙眼與深吻累積：達 30 紅塵艷名 +1（低語耳紅）；達 60 好感 +1/艷名 +1；達 90 昇華「聽息動情」（好感 +2、艷名 +2，聞喘即腿軟失神）。" },
    { id: "waist",     name: "腰眼臀肉", color: "#F6AD55", desc: "束縛、強勢與多變體位累積：達 30 多人 3P–6P 效率 +3%；達 60 +6%/獨佔 +1（掌扣即塌腰迎合）；達 90 昇華「折腰媚骨」（多人效率 +12%、獨佔欲 +3）。" },
    { id: "jadeStalk", name: "前陰玉莖", color: "#90CDF4", desc: "攻方深頂、口交與控精累積：達 30 精氣損耗 -5%；達 60 損耗 -10%（精準刮磨花心）；達 90 昇華「玄陽御龍」（精氣損耗 -18%、解鎖極致深頂雙重連射濃精絕景）。" }
  ];

  app.getZoneStage = function (val) {
    var v = Math.max(0, Math.min(100, Math.floor(val || 0)));
    if (v >= 90) return { tier: 3, name: "極樂名器", color: "#FC8181" };
    if (v >= 60) return { tier: 2, name: "敏感濕軟", color: "#ED64A6" };
    if (v >= 30) return { tier: 1, name: "漸敏初綻", color: "#FBB6CE" };
    return { tier: 0, name: "未經開發", color: "#A8A095" };
  };

  // v40: Xianxia Carnal Spirit Marks (小腹合歡靈紋／淫紋 — engravable on protagonist or high-bond partners!)
  app.CARNAL_MARKS = {
    lotus_mark: {
      id: "lotus_mark", name: "紅蓮合歡紋", minLewd: 20, price: 380, color: "#F687B3",
      dualPct: 12, groupPct: 0, feelReduce: 0, allureAdd: 2, sdayAdd: 2, zoneRate: 1.35, healPct: 0,
      desc: "小腹丹田浮現淡粉紅蓮靈紋：雙修靈氣 +12%、全敏感帶開發速度 ×1.35、默契 +2，高潮時紅蓮泛起妖冶暖光。",
      sceneBit: "小腹處那朵「紅蓮合歡紋」隨著深重撞擊驟然透出妖冶粉光，陣陣暖流順著丹田直湧敏感深處，逼得腰腹不受控地劇烈輕顫、春水直淌。"
    },
    fox_mark: {
      id: "fox_mark", name: "九尾媚骨靈紋", minLewd: 40, price: 780, color: "#ED64A6",
      dualPct: 10, groupPct: 6, feelReduce: 6, allureAdd: 4, sdayAdd: 4, zoneRate: 1.25, healPct: 0,
      desc: "尾椎至小腹綻放九尾狐影靈紋：雙修靈氣 +10%、所有男修好感雙修門檻 -6、每次雙修艷名 +4、默契 +4！",
      sceneBit: "雪白腰腹間蔓延的「九尾媚骨靈紋」在高熱汗水浸潤下愈發赤艷如活物，散發出令高冷仙修亦徹底失控的勾魂甜香，每一寸相貼皆撩撥得對方雙眸赤紅。"
    },
    milk_mark: {
      id: "milk_mark", name: "靈泉玉露乳紋", minLewd: 55, price: 960, color: "#FBD38D",
      dualPct: 14, groupPct: 4, feelReduce: 2, allureAdd: 3, sdayAdd: 3, zoneRate: 1.30, healPct: 0.20, autoLactateText: true,
      desc: "胸口鎖骨與小腹共鳴玉露靈紋：雙修靈氣 +14%、事後回補 20% 氣血與精氣，並於非產後禁房期解鎖專屬「胸前微溢甘乳」香艷描寫！",
      sceneBit: "胸膛鎖骨下隱隱流轉的「靈泉玉露乳紋」受滾燙唇舌激發，令胸前紅腫發燙的茱萸竟滲出縷縷溫熱清甜的晶瑩乳汁，順著泛粉肌理滑落並被攻方悉數貪婪吮盡，羞恥酥麻直衝天靈！"
    },
    emperor_mark: {
      id: "emperor_mark", name: "極樂無雙仙紋", minLewd: 75, price: 1600, color: "#FC8181",
      dualPct: 24, groupPct: 18, feelReduce: 8, allureAdd: 6, sdayAdd: 6, zoneRate: 1.50, healPct: 0.15, doubleClimax: true,
      desc: "紫金合歡大陣烙印小腹與腰眼：雙修靈氣 +24%、3P–6P 額外 +18%、雙修門檻 -8、敏感開發 ×1.5，高潮觸發「雙重連射噴潮」絕景！",
      sceneBit: "橫貫小腹與纖細腰眼的「極樂無雙仙紋」轟然亮起紫金粉霞，將兩人四肢百骸的每一縷快感盡數串聯倍增，高潮接連不斷湧來、教人連神魂都在無邊極樂中徹底融化！"
    }
  };

  // v40: Craftable & Usable Xianxia Aphrodisiacs & Sensual Elixirs (合歡秘藥)
  app.CARNAL_ELIXIRS = [
    {
      id: "hehuan_incense", name: "九轉合歡催情散", price: 220, minFurnace: 1,
      herbs: [{ id: 0, qty: 2 }, { id: 1, qty: 1 }],
      dualPct: 28, lewdMult: 1.6, loveAdd: 4, lustAdd: 6, sdayAdd: 4, allureAdd: 3, zoneMult: 1.3, drainMult: 1.0,
      desc: "本場雙修靈氣 +28%、淫蕩成長 ×1.6、好感 +4，並大幅激發帳中迷情浪喘與主動纏綿特寫。",
      sceneText: "方才點燃的「九轉合歡催情散」化作濃郁甜暖的粉霧浸透錦帳，藥力一入肺腑便將平日克制燒得灰飛煙滅，兩人雙眸皆染滿迷離春水、肌膚滾燙得一碰便激起劇烈戰慄與失控喘叫。"
    },
    {
      id: "lactation_dew", name: "靈泉催乳玉露", price: 260, minFurnace: 1,
      herbs: [{ id: 2, qty: 2 }, { id: 0, qty: 1 }],
      dualPct: 14, lewdMult: 1.3, loveAdd: 3, lustAdd: 5, sdayAdd: 5, allureAdd: 4, zoneMult: 1.25, drainMult: 1.0,
      triggerLactationDays: 60, focusZone: "chest",
      desc: "受方服下後（非產後禁房期）即刻開啟 60 日「甘乳豐盈」狀態，胸前開發大漲，解鎖平日吸乳、擠奶與高潮噴奶香艷長篇！",
      sceneText: "「靈泉催乳玉露」藥效迅速在受方精瘦胸膛化開，兩點紅潤茱萸轉眼便腫脹發燙得格外敏感挺立；攻方粗熱掌心才剛用力揉擠，清甜溫熱的乳白甘液便自泛紅尖端汩汩溢流而出，唇舌重重含吮拉扯更逼得受方哭喘連連、高潮時甚至失控噴濺出幾縷細密奶水沾濕鎖骨！"
    },
    {
      id: "jade_lube", name: "冰火潤穴靈膏", price: 200, minFurnace: 1,
      herbs: [{ id: 1, qty: 2 }, { id: 2, qty: 1 }],
      dualPct: 12, lewdMult: 1.2, loveAdd: 2, lustAdd: 3, sdayAdd: 12, allureAdd: 2, zoneMult: 2.0, drainMult: 1.0,
      focusZone: "rear",
      desc: "雙修默契 +12、本場敏感帶開發速度 ×2.0、幽穴大幅溫潤開發，長篇融入清涼轉灼熱的濕滑水聲特寫。",
      sceneText: "攻方挑出滿指晶瑩「冰火潤穴靈膏」盡數探進緊緻幽口細細塗抹開拓——初觸如冰雪清涼激得受方腰臀一縮，轉瞬便化作萬千滾燙熱流漫過每一道軟嫩褶皺，滑膩靈液在急促抽插間激出極為淫靡響亮的噗嗤水聲，直教兩人爽得頭皮發麻。"
    },
    {
      id: "lock_essence", name: "鎖精固元仙露", price: 300, minFurnace: 2,
      herbs: [{ id: 3, qty: 2 }, { id: 2, qty: 1 }],
      dualPct: 22, lewdMult: 1.2, loveAdd: 2, lustAdd: 4, sdayAdd: 6, allureAdd: 3, zoneMult: 1.2, drainMult: 0.60,
      focusZone: "jadeStalk", doubleEjac: true,
      desc: "伴侶精氣損耗 -40%、雙修靈氣 +22%、前陰控精開發大增，高潮時觸發「連番兩輪滾燙濃精灌滿溢流」特寫！",
      sceneText: "「鎖精固元仙露」令攻方元陽洶湧沛然、久戰不疲，每一下重頂都既硬又燙得教受方幾乎哭暈過去；攀上絕頂時更連射兩輪灼熱濃精，將受方幽深花心灌得飽脹微凸，抽出後濃稠乳白精液如泉水般久久汩汩淌落大腿與錦褥！"
    },
    {
      id: "drunk_flower_wine", name: "百媚醉仙春釀", price: 280, minFurnace: 2,
      herbs: [{ id: 5, qty: 1 }, { id: 1, qty: 2 }],
      dualPct: 18, lewdMult: 1.4, loveAdd: 5, lustAdd: 8, sdayAdd: 6, allureAdd: 8, zoneMult: 1.35, drainMult: 1.0,
      focusZone: "earNeck",
      desc: "本場艷名 +8、好感 +5、獨佔欲 +8、靈氣 +18%，醉意徹底卸下高冷防線，引出反差極大的軟語浪叫與貼身糾纏！",
      sceneText: "甘烈醇美的「百媚醉仙春釀」才下咽喉，雙頰與眼尾便暈開一片勾魂醉紅；清甜酒液順著唇角與雪白頸項滑落胸膛，被對方滾燙唇舌一路舔舐殆盡，平日再高冷自持的傲骨此刻也全化作醉醺醺的主動討吻與直白浪叫。"
    }
  ];

  // v41: Cave Abode Cauldron Taming / Corruption Stages & 4 Deep Training Courses
  app.CAULDRON_STAGES = [
    { stage: 0, minOb: 0,  name: "傲骨未馴", color: "#FC8181", desc: "滿懷羞憤抗拒，緊咬牙關絕不屈服，若疏於看管極易叛逃。", stageNote: "尚存傲骨的爐鼎眼眶泛紅死命咬緊下唇抗拒，卻在鎖靈禁紋的灼熱催逼下不住發抖。" },
    { stage: 1, minOb: 35, name: "防線動搖", color: "#F6AD55", desc: "身軀逐漸被禁紋與情潮記住快感，嘴硬卻已難以克制喘息與濕軟。", stageNote: "歷經多番調教的身軀早已悄悄背叛理智，嘴上雖仍含淚強撐矜持，內壁卻已誠實得濕軟發燙、主動吸咬。" },
    { stage: 2, minOb: 65, name: "身心沉淪", color: "#F687B3", desc: "已漸習慣靜室調教的極樂節奏，每逢鎖靈紋發熱便羞恥發軟討歡。", stageNote: "身心已近乎沉淪於極樂記憶之中，鎖靈禁紋才剛泛起粉光，他便眼波迷離地微微分開長腿迎合主人的指掌與滾燙佔有。" },
    { stage: 3, minOb: 85, name: "極樂死忠", color: "#ED64A6", desc: "徹頭徹尾沉淪於靜室歡愛，甘願侍奉身側（好感達 70 可由恨轉愛冊封側君）。", stageNote: "徹底馴服沉淪的極品爐鼎雙眸滿是迷醉與癡戀，甚至不再需要鎖鏈壓制便主動攀上主人肩頭，放浪泣喚著求對方更深更重地將自己徹底填滿。" }
  ];

  app.getCauldronStage = function (npc) {
    var ob = Math.floor((npc && npc.cauldronObedience) || 0);
    var list = app.CAULDRON_STAGES;
    for (var i = list.length - 1; i >= 0; i--) {
      if (ob >= list[i].minOb) return list[i];
    }
    return list[0];
  };

  app.CAULDRON_TRAINING_COURSES = [
    {
      id: "rope_suspend", name: "紅繩懸吊 · 靈絲調教", cost: 80, isGroup: false,
      style: "prop_rope", obeyAdd: 18, affAdd: 12, loveAdd: 5, lewdAdd: 10, expPct: 0.17, allureAdd: 5, focusZone: "waist",
      desc: "以赤色靈蠶紅繩將爐鼎懸吊於暖玉榻上反覆挑逗深頂：順從 +18、契合 +12、腰眼／幽穴大幅開發、淫蕩 +10。",
      prelude: "數道柔軟卻絲毫掙不斷的赤色捆仙紅繩自梁柱垂落，將{BOT}修長白皙的雙腕與纖細腰腿精巧懸吊於半空之中，令挺立泛紅的胸膛與毫無防備的幽口全然展露在暖紅燭火之下。{STAGE}"
    },
    {
      id: "mirror_shame", name: "玄陰銅鏡 · 觀身羞辱調教", cost: 100, isGroup: false,
      style: "dominant", obeyAdd: 16, affAdd: 14, loveAdd: 6, lewdAdd: 11, expPct: 0.18, allureAdd: 8, focusZone: "earNeck",
      desc: "將爐鼎押至整面澄澈玄陰大銅鏡前貼耳羞辱並強迫睜眼目睹交合全貌：順從 +16、艷名 +8、耳骨／幽穴開發大增。",
      prelude: "{TOP}扣住{BOT}汗濕下顎，將他整個人反按在一面一人高的澄澈玄陰銅鏡前，強迫那雙水霧迷離的眼眸直視鏡中自己衣衫盡褪、紅腫穴口反覆吞吐粗碩火熱的靡麗全貌，並貼著他滾燙耳骨低啞細數每一聲失控泣吟。{STAGE}"
    },
    {
      id: "milk_harvest", name: "靈泉催乳 · 胸前採乳調教", cost: 150, isGroup: false,
      style: "prop_incense", obeyAdd: 15, affAdd: 15, loveAdd: 7, lewdAdd: 11, expPct: 0.21, allureAdd: 7, focusZone: "chest", triggerLactationDays: 60,
      desc: "以靈泉催乳藥霧令爐鼎開啟 60 日甘乳豐盈期（避開產後禁房期），邊揉擠吸吮靈乳邊深頂採補：順從 +15、修為 +21%、主角精氣回補！",
      prelude: "靜室藥霧嫋嫋化作甘甜催乳靈露浸透肌理，{BOT}精瘦白皙的胸膛漸漸泛起滾燙桃粉，兩點紅潤茱萸飽滿微腫得一捏便滲出清甜乳白甘液。{TOP}一手端著白玉小盞慢條斯理揉擠承接溢流的溫熱靈乳、俯身重重含吮拉扯，下身更抵進濕軟幽口同步深鑿，前後雙重羞恥快感直逼得{BOT}淚如雨下！{STAGE}"
    },
    {
      id: "public_display_np", name: "秘閣示眾 · 多人合歡調教", cost: 200, isGroup: true,
      style: "prop_rope", obeyAdd: 20, affAdd: 16, loveAdd: 5, lewdAdd: 14, expPct: 0.24, allureAdd: 12, focusZone: "rear",
      desc: "召齊靜室其他爐鼎或洞府高好感知己共聚紅紗大榻，展開 3P–6P 示眾輪番調教長篇（3000 字+）：順從 +20、淫蕩 +14、靈氣暴漲！",
      prelude: "靜室紅紗高高挽起，數十盞琉璃宮燈將寬闊赤金大榻照得亮如白晝！{TOP}特意喚來洞府內其他同道與爐鼎圍立榻畔共賞這場示眾調教，在眾目睽睽與數雙滾燙大掌的前後圍伺之下，{BOT}最後一絲清高矜持徹底崩碎於連綿水聲與高亢叫床聲中。{STAGE}"
    }
  ];

  // v41/v43: Progressive Permanent Carnal Cultivation Titles (tuned for gradual slow-burn lewdness curve!)
  app.CARNAL_TITLES = [
    { id: "ct_0", name: "青澀初涉",     minScore: 0,   color: "#90CDF4", dualPct: 0,  allurePct: 0,  feelReduce: 0, desc: "初入紅塵情海，尚在摸索雙修之妙。" },
    { id: "ct_1", name: "紅塵風流客",   minScore: 22,  color: "#FBB6CE", dualPct: 4,  allurePct: 8,  feelReduce: 1, desc: "風流韻事漸傳坊間：雙修效率 +4%、艷名收穫 +8%、雙修門檻 -1。" },
    { id: "ct_2", name: "合歡秘閣主",   minScore: 48,  color: "#F687B3", dualPct: 8,  allurePct: 14, feelReduce: 2, desc: "深諳房中秘術與靈器之妙：雙修效率 +8%、艷名收穫 +14%、雙修門檻 -2。" },
    { id: "ct_3", name: "極樂仙紋尊",   minScore: 85,  color: "#ED64A6", dualPct: 12, allurePct: 20, feelReduce: 3, desc: "靈軀開發近乎圓滿、仙紋耀世：雙修效率 +12%、艷名收穫 +20%、雙修門檻 -3。" },
    { id: "ct_4", name: "萬界魅骨情帝", minScore: 130, color: "#FC8181", dualPct: 18, allurePct: 30, feelReduce: 5, desc: "紅塵大道登峰造極，一顰一笑皆教仙魔俯首：雙修效率 +18%、艷名收穫 +30%、雙修門檻 -5！" }
  ];

  // v42: Dao Heart States (道心境階 — core mortality & spiritual will vs heart demon balance!)
  app.DAO_HEART_STATES = [
    { id: "dh_shattered", name: "道心蒙塵", minNet: -999, color: "#FC8181", expPct: -10, lvupAdd: -8,  deathAdd: 8,  desc: "心魔蝕骨、念頭雜亂：修煉速率 -10%、突破率 -8%、渡劫致死率 +8%（須速淨化心魔或閉關淬煉道心）。" },
    { id: "dh_mortal",    name: "凡心未定", minNet: -15,  color: "#A8A095", expPct: 0,   lvupAdd: 0,   deathAdd: 0,  desc: "猶存凡塵惶惑，於壽元與資源夾縫中掙扎前行（各項無加減成）。" },
    { id: "dh_steady",    name: "守拙求生", minNet: 20,   color: "#90CDF4", expPct: 6,   lvupAdd: 4,   deathAdd: -3, desc: "深諳修真殘酷而穩守本心：修煉速率 +6%、突破率 +4%、渡劫致死率 -3%。" },
    { id: "dh_clear",     name: "明鏡無垢", minNet: 50,   color: "#68D391", expPct: 12,  lvupAdd: 8,   deathAdd: -6, desc: "歷經生死算計而澄澈通明：修煉速率 +12%、突破率 +8%、渡劫致死率 -6%。" },
    { id: "dh_free",      name: "逆天自在", minNet: 80,   color: "#F6DF87", expPct: 20,  lvupAdd: 14,  deathAdd: -12,desc: "斬斷天道鎖鏈、心志如鋼：修煉速率 +20%、突破率 +14%、渡劫致死率 -12%！" }
  ];

  app.getDaoHeartState = function (daoWill, heartDemon) {
    var net = Math.round((daoWill === undefined ? 35 : daoWill) - (heartDemon || 0));
    var list = app.DAO_HEART_STATES || [];
    var picked = list[0];
    for (var i = 0; i < list.length; i++) {
      if (net >= list[i].minNet) picked = list[i];
    }
    return {
      id: picked.id,
      name: picked.name,
      color: picked.color,
      expPct: picked.expPct,
      lvupAdd: picked.lvupAdd,
      deathAdd: picked.deathAdd,
      desc: picked.desc,
      net: net
    };
  };

  // v42: Lifespan Mortality Gambits & Resource Scarcity Survival Actions
  app.LIFESPAN_GAMBITS = [
    {
      id: "burn_origin_break",
      name: "燃燒壽元 · 孤注衝關",
      cgKey: "cg_lifespan_candle",
      costMoney: 0,
      desc: "修為達 80%（或大限剩餘 ≤ 25 年）即可動用！直接燃燒 5 年壽元強行補足靈氣、賦予本次突破率 +20% 孤注衝關（破境即續壽新生，敗則暗傷 20 日再折 8 年壽元）。"
    },
    {
      id: "blood_pact_loan",
      name: "黑市血契 · 天道借貸",
      cgKey: "cg_blood_contract",
      costMoney: 0,
      desc: "資源捉襟見肘時於地下黑市按血立誓，立即借出大量靈石與破境丹藥！須於 2 年（720 日）內償還 1.5 倍本息，違約將遭天道血誓雷劫反噬與黑市追殺！"
    },
    {
      id: "harvest_longevity",
      name: "孤闖坐化窟 · 搏命奪壽",
      cgKey: "cg_ancient_skeleton",
      costMoney: 180,
      desc: "每半年一次（耗 180 靈石）：孤身探入古修坐化秘窟爭奪殘留延壽靈露。70% 奪得壽元 +18～35 年與古寶道心；30% 撞上殘陣或黑吃黑散修受創負傷！"
    },
    {
      id: "meditate_dao_will",
      name: "問心石階 · 斬念煉道心",
      cgKey: "cg_dao_heart_stairs",
      costMoney: 150,
      desc: "每季一次（耗 150 靈石）：直面有限生命與長生孤獨，閉關砥礪道心（道心 +12、心魔 -15、靈氣頓悟 +8%）。"
    }
  ];

  // v42: Cruel Dark-Forest Cultivation Schemes (仙途算計 · 資源稀缺下的智謀博弈，每季一次)
  app.XIANXIA_SCHEMES = [
    {
      id: "borrow_knife",
      name: "借刀殺人 · 禍水東引",
      cgKey: "cg_ambush_scheme",
      costMoney: 160,
      desc: "耗 160 靈石：散播目標懷有重寶的假線報，挑動魔道與他宗強者暗中火併！得手則目標重傷掉半血，你坐收漁利奪取靈石、高階法寶與器魂石（清譽 -8、魔威 +10）；敗露則與目標結血仇！"
    },
    {
      id: "bait_ambush",
      name: "扮豬吃虎 · 暗林殺陣黑吃黑",
      cgKey: "cg_ambush_scheme",
      costMoney: 250,
      desc: "耗 250 靈石：假扮肥羊拋出珍寶誘餌，引貪婪強敵踏入月下殺陣！算計成功可奪取 2.5 倍靈石、法寶，甚至可將戰敗貪徒強押回府為爐鼎；失手則遭老狐狸反噬重傷破財！"
    },
    {
      id: "honey_trap_scheme",
      name: "以身作餌 · 紅塵媚局套秘",
      cgKey: "cg_blood_contract",
      costMoney: 120,
      desc: "耗 120 靈石：鎖定成年未婚修士孤身示弱，以絕色與合歡心法誘其落入暖帳圈套——可於 1500–2000 字香艷長篇間趁機套取上古秘鑰與靈石（若目標修為遠高於己，亦有反遭強壓採補之險！）。"
    },
    {
      id: "hoard_scarcity",
      name: "囤積居奇 · 操控九州商市",
      cgKey: "cg_blood_contract",
      costMoney: 400,
      desc: "耗 400 靈石：聯手黑市行商刻意收緊靈材貨源，強行引爆本月九州商會暴漲牛市（靈草與靈礦賣價飆升 1.45 倍！）並淨收分紅回扣與道心閱歷。"
    }
  ];

  // v16: Starting Destiny Difficulty & Playstyle Challenge Modes (開局天命模式)
  app.DESTINY_MODES = [
    {
      id: "standard", name: "標準仙途", badge: "平衡推薦", color: "#7CB9E8",
      desc: "經典均衡修真世界體驗，情感鋪墊、宗門爭鋒與失敗危機皆維持標準節奏。",
      enemyAtkMult: 1.0, deathAdd: 0, lootMult: 1.0, dualMult: 1.0, haremDramaMult: 1.0
    },
    {
      id: "shura", name: "修羅煉獄", badge: "高難挑戰", color: "#FC8181",
      desc: "敵修武力 +25%、渡劫死率 +8%、更易遭強敵伏擊、搶親與擄作爐鼎；但戰利靈石 +50%、修煉與破境回報更高！",
      enemyAtkMult: 1.25, deathAdd: 8, lootMult: 1.5, dualMult: 1.15, haremDramaMult: 1.25
    },
    {
      id: "pure_love", name: "一生一世", badge: "純愛單線", color: "#F687B3",
      desc: "此世僅可結 1 位正室道侶，禁用側君冊封與爐鼎強擄；換取與正室雙修效率 +60%、道侶助戰合擊威力 ×1.6 與專屬純愛結局！",
      enemyAtkMult: 1.0, deathAdd: -2, lootMult: 1.0, dualMult: 1.6, haremDramaMult: 0.0, pureLoveOnly: true
    },
    {
      id: "harem_bloom", name: "紅塵萬花", badge: "多角修羅場", color: "#F6DF87",
      desc: "3P～6P 多人合歡靈氣 +40%、熟人好感增幅 +15%，但後宮修羅場與醋海風波頻率翻倍、極考驗端水手腕！",
      enemyAtkMult: 1.05, deathAdd: 0, lootMult: 1.1, dualMult: 1.4, haremDramaMult: 1.9
    }
  ];

  // v17: Childhood Enlightenment Tutoring Tracks (Age 3-14 parenting & co-father bonding)
  app.CHILD_TUTOR_TRACKS = [
    { id: "sword",   name: "劍道淬鋒啟蒙", cost: 160, tagId: 5,  constCand: "chunyang", desc: "傳授基礎劍意與體魄鍛鍊，機率領悟「純陽聖體」與「劍骨／武痴」特質，大幅提升成年武力。" },
    { id: "alchemy", name: "岐黃丹道啟蒙", cost: 160, tagId: 6,  constCand: "qinglian", desc: "引導辨識百草與溫脈養氣，機率覺醒「青蓮道胎」並小幅精純先天靈根品階。" },
    { id: "hehuan",  name: "合歡情韻啟蒙", cost: 160, tagId: 4,  constCand: "meigu",    desc: "修習風華儀態與靈犀感應，機率覺醒「魅骨天成」或「玄陰靈體」，雙修天賦冠絕同輩。" },
    { id: "zen",     name: "禪心問道啟蒙", cost: 160, tagId: 7,  constCand: "yaoti",    desc: "靜坐打磨道心與吐納靈氣，提升愛子破境悟性與先天壽元根基。" }
  ];

  // v17: Rare Auction Headline Treasures (Grand Live Auction specials)
  app.AUCTION_RARE_ITEMS = [
    { id: "twin_pill",         name: "雙生子母靈丹",     basePrice: 1200, grade: 6, desc: "服用後下次懷孕 100% 必誕雙胞胎麟兒（且附帶胎兒高階靈根加成 +1）！" },
    { id: "root_spring",       name: "九轉洗髓靈泉",     basePrice: 2200, grade: 7, desc: "飲下後直接將主角先天靈根品階永久向上提升一階（最高達天靈根／變異單靈根）！" },
    { id: "tribulation_lotus", name: "太古渡劫金蓮",     basePrice: 1800, grade: 7, desc: "煉化後永久降低大境界渡劫致死風險 -20%，並立刻增長突破率 +8%！" },
    { id: "peace_jade",        name: "化怨鎖心古玉",     basePrice: 1400, grade: 6, desc: "立時化解與一位在世血仇宿敵的所有怨恨，並將其對你好感重塑為 55 且歸入熟人！" },
    { id: "rare_cauldron_lot", name: "黑市壓軸封印靈體", basePrice: 2000, grade: 7, desc: "拍下後直接將一名身具稀有先天體質的俊美男修收入洞府爐鼎閣（「一生一世」模式改折換海量靈氣與陽氣）。" }
  ];

  // v17: Partner Synergy Combat Ultimates (unlocked via dual intimacy sday 100 / 250 / 500)
  app.PARTNER_SYNERGY_ARTS = {
    sword:   { name: "雙劍破空絕斬",   dmgMult: 1.38, shieldMult: 0.45, healPct: 0.0,  lifesteal: 0.0,  reflect: false, desc: "萬劍山／本命劍靈連攜奧義：無視敵方防禦爆發極致破甲斬擊！" },
    healer:  { name: "青囊回春護脈",   dmgMult: 1.05, shieldMult: 0.40, healPct: 0.28, lifesteal: 0.0,  reflect: false, desc: "藥王谷連攜奧義：瞬間回復主角 28% 戰場氣血並順勢滌除經脈暗傷！" },
    buddha:  { name: "金剛白蓮護體",   dmgMult: 1.12, shieldMult: 0.20, healPct: 0.16, lifesteal: 0.0,  reflect: false, desc: "大自在殿連攜奧義：抵擋本回合 80% 敵方傷害並回復 16% 氣血！" },
    demon:   { name: "血焰焚天噬魂",   dmgMult: 1.32, shieldMult: 0.50, healPct: 0.0,  lifesteal: 0.30, reflect: false, desc: "魔域／龍鳳靈伴連攜奧義：熾烈魔炎重創強敵並將 30% 傷害化作自身氣血！" },
    seer:    { name: "星軌逆轉破招",   dmgMult: 1.24, shieldMult: 0.30, healPct: 0.0,  lifesteal: 0.0,  reflect: true,  desc: "星機閣連攜奧義：窺破天機將敵方半數攻勢直接反彈回其自身！" },
    harmony: { name: "紅塵同心合歡訣", dmgMult: 1.26, shieldMult: 0.38, healPct: 0.12, lifesteal: 0.0,  reflect: false, desc: "合歡／妙音／凌霄／世家／散修連攜奧義：攻守兼備並額外提升雙方好感 +8！" }
  };

  // v23/v74: Rich Xianxia Sect Task Hall Catalog (Handyman chores + Outer/Inner/Core realm-tiered missions!)
  app.SECT_TASK_CATALOG = [
    {
      id: "st_chore_water", name: "靈潭挑水灌溉靈田", tier: "丁級", minRealm: 0, onlyHandyman: true, category: "雜役庶務",
      desc: "晨霧未散，管事催促雜役弟子赴後山靈潭挑運清泉，逐畝澆灌外門藥圃靈苗。",
      safeChoice: { label: "腳踏實地往返挑水澆滿十畝靈田", desc: "100% 穩妥 · 貢獻 +14 · 靈石 · 體魄磨礪靈氣微漲", risk: 0.0 },
      boldChoice: { label: "引氣入體一次挑起四桶寒潭靈水", desc: "貢獻 +22 · 靈草 ×1 · 修為小進（18% 氣力不濟閃腰輕傷）", risk: 0.18 },
      baseMoney: 55, baseContrib: 14, boldContrib: 22, rewardKind: "herb", repType: "righteous"
    },
    {
      id: "st_chore_farm", name: "藥圃種田鋤草除蟲", tier: "丁級", minRealm: 0, onlyHandyman: true, category: "雜役庶務",
      desc: "外門靈田雜草叢生且時有蝕靈蟲啃咬幼苗，雜役房點名派你下田鬆土除害。",
      safeChoice: { label: "細心除草捉蟲並培土施肥", desc: "100% 穩妥 · 貢獻 +14 · 靈石 · 獲一階靈草 ×1", risk: 0.0 },
      boldChoice: { label: "連夜翻墾邊角荒地試種殘餘靈種", desc: "貢獻 +24 · 靈草 ×2（16% 勞累過度微損氣血）", risk: 0.16 },
      baseMoney: 50, baseContrib: 14, boldContrib: 24, rewardKind: "herb", repType: "righteous"
    },
    {
      id: "st_chore_mine", name: "後山寒脈採掘靈礦", tier: "丁級", minRealm: 0, onlyHandyman: true, category: "雜役庶務",
      desc: "器堂急需粗煉靈石礦胚，庶務管事令記名與雜役弟子入後山礦洞輪班開採。",
      safeChoice: { label: "於礦洞淺層按額鑿取粗靈礦", desc: "100% 穩妥 · 貢獻 +16 · 靈石 · 基礎礦材機會", risk: 0.0 },
      boldChoice: { label: "深入寒脈裂隙多掘精純靈礦", desc: "貢獻 +26 · 鑄劍靈材 ×1（22% 落石擦傷）", risk: 0.22 },
      baseMoney: 65, baseContrib: 16, boldContrib: 26, rewardKind: "ore", repType: "righteous"
    },
    {
      id: "st_chore_sweep", name: "山門石階打掃清塵", tier: "丁級", minRealm: 0, onlyHandyman: true, category: "雜役庶務",
      desc: "宗門廣場與傳功閣青石台階積滿落葉，雜役須於卯時前清掃潔淨方可領取微薄工錢。",
      safeChoice: { label: "靜心揮帚掃淨千級青石長階", desc: "100% 穩妥 · 貢獻 +14 · 心魔 -3 · 領悟基礎吐納", risk: 0.0 },
      boldChoice: { label: "打掃傳功閣外廊時留心偷記師兄練氣口訣", desc: "貢獻 +20 · 突破率 +2% · 靈氣增長（15% 遭執事訓斥扣半俸）", risk: 0.15 },
      baseMoney: 48, baseContrib: 14, boldContrib: 20, rewardKind: "calm", repType: "righteous"
    },
    {
      id: "st_patrol", name: "巡山清剿山外邪修", tier: "乙級", minRealm: 0, minRank: 1, category: "巡山鎮邪",
      desc: "近日山門外圍頻現散修劫匪騷擾靈藥田，執事堂命外門以上弟子下山巡查並驅離宵小。",
      safeChoice: { label: "沿途布設預警靈陣驅離宵小", desc: "穩妥完成 · 貢獻 +24 · 靈石 · 清譽 +3", risk: 0.08 },
      boldChoice: { label: "孤身深入峽谷正面剿滅首惡", desc: "高回報（貢獻 +40、額外靈石與鑄劍靈材）· 武力不足恐負輕傷", risk: 0.30 },
      baseMoney: 160, baseContrib: 24, boldContrib: 40, rewardKind: "ore", repType: "righteous"
    },
    {
      id: "st_herb_gather", name: "丹堂靈草採集繳納", tier: "丙級", minRealm: 0, minRank: 1, category: "採藥煉丹",
      desc: "宗門丹堂急需新鮮靈草開爐煉丹，請前往後山藥谷採集或自備藥材上繳。",
      safeChoice: { label: "於外圍藥坡細心採集普通靈草", desc: "100% 穩妥 · 貢獻 +20 · 靈石 · 獲隨機靈草 ×1", risk: 0.0 },
      boldChoice: { label: "攀赴懸崖靈霧處摘取高階珍草", desc: "高回報（貢獻 +34、靈草 ×3）· 25% 機率滑落微傷", risk: 0.25 },
      baseMoney: 130, baseContrib: 20, boldContrib: 34, rewardKind: "herb", repType: "righteous"
    },
    {
      id: "st_guest_host", name: "迎賓閣接待他宗男修使者", tier: "丙級", minRealm: 0, minRank: 1, category: "仙門外交",
      desc: "九州友宗遣派俊雅使者前來拜會論道，長老委派你於迎賓花廳奉茶款待。",
      safeChoice: { label: "備齊靈茶佳釀以禮相待談經論道", desc: "穩妥完成 · 貢獻 +22 · 必結識 1 位他宗男修並漲好感 +10", risk: 0.0 },
      boldChoice: { label: "私下邀赴桃花水閣品酒切磋風月", desc: "貢獻 +32 · 艷名 +6 · 結識男修並大幅提升好感 +16", risk: 0.12 },
      baseMoney: 140, baseContrib: 22, boldContrib: 32, rewardKind: "meet_foreign", repType: "allure"
    },
    {
      id: "st_mentor_junior", name: "傳功閣指點同門師弟", tier: "丙級", minRealm: 0, minRank: 2, category: "師門傳功",
      desc: "新入門的年輕師弟吐納屢遇瓶頸，傳功長老請你前往演武坪示範心法運轉。",
      safeChoice: { label: "循序漸進拆解吐納要訣", desc: "100% 穩妥 · 貢獻 +22 · 自身靈氣微漲 · 結識同門男修", risk: 0.0 },
      boldChoice: { label: "親身對練印證實戰劍勢與合氣法門", desc: "貢獻 +35 · 自身靈氣大增 · 同門好感 +14", risk: 0.10 },
      baseMoney: 120, baseContrib: 22, boldContrib: 35, rewardKind: "meet_sect", repType: "righteous"
    },
    {
      id: "st_incense_trial", name: "合歡秘閣調香驗方", tier: "乙級", minRealm: 0, minRank: 1, category: "本宗秘務", onlySects: [0],
      desc: "秘閣長老研製新款紅塵催靈香，急需熟悉靈脈流轉的弟子協助試藥校準火候。",
      safeChoice: { label: "依古方穩火慢燉校準藥性", desc: "穩妥完成 · 貢獻 +26 · 艷名 +5 · 獲還春丹 ×1", risk: 0.06 },
      boldChoice: { label: "以自身真元催化九轉秘香", desc: "貢獻 +42 · 純粹陽氣 +1 · 艷名 +8（20% 遭香霧嗆傷）", risk: 0.20 },
      baseMoney: 170, baseContrib: 26, boldContrib: 42, rewardKind: "yang_or_dan", repType: "allure"
    },
    {
      id: "st_sect_elixir", name: "秘堂煉製養脈靈膏", tier: "乙級", minRealm: 0, minRank: 1, category: "宗門秘務", excludeSects: [0],
      desc: "堂內長老研製新款養脈凝元靈膏，急需根基穩固的修士協助把控文武火候並校準藥性。",
      safeChoice: { label: "依古方穩火慢煉校準藥性", desc: "穩妥完成 · 貢獻 +26 · 清譽 +3 · 獲還春丹 ×1", risk: 0.06 },
      boldChoice: { label: "以自身真元溫養提純九轉靈膏", desc: "貢獻 +42 · 純粹陽氣 +1 · 清譽 +6（20% 遭丹氣反震）", risk: 0.20 },
      baseMoney: 170, baseContrib: 26, boldContrib: 42, rewardKind: "yang_or_dan", repType: "righteous"
    },
    {
      id: "st_vein_calm", name: "鎮壓後山靈脈異動", tier: "乙級", minRealm: 0, minRank: 1, category: "護山陣務",
      desc: "地底主靈脈忽生躁動，靈氣倒灌恐損及修煉洞府，急須弟子前往陣眼疏導穩固。",
      safeChoice: { label: "協同陣堂同門輪班引導靈流", desc: "穩妥完成 · 貢獻 +28 · 靈石 · 突破率 +2%", risk: 0.08 },
      boldChoice: { label: "獨自坐鎮陣眼硬納狂暴地脈靈氣", desc: "貢獻 +46 · 靈氣暴增 · 突破率 +4%（28% 經脈反震）", risk: 0.28 },
      baseMoney: 190, baseContrib: 28, boldContrib: 46, rewardKind: "lvup", repType: "righteous"
    },
    {
      id: "st_escort_boat", name: "護送雲江宗門靈舟", tier: "乙級", minRealm: 0, minRank: 1, category: "商路護航",
      desc: "宗門商隊滿載丹藥靈石沿雲江北上，傳聞沿途有水寇與魔修窺伺，急需精銳隨船護衛。",
      safeChoice: { label: "嚴守甲板結陣示警震懾水寇", desc: "穩妥完成 · 貢獻 +28 · 豐厚靈石 · 隨機結緣機會", risk: 0.10 },
      boldChoice: { label: "主動設餌誘敵反殺劫舟邪修", desc: "貢獻 +48 · 雙倍戰利靈石 · 器魂石 +2（30% 血戰負傷）", risk: 0.30 },
      baseMoney: 230, baseContrib: 28, boldContrib: 48, rewardKind: "dust", repType: "righteous"
    },
    {
      id: "st_library_copy", name: "藏書閣校勘上古殘卷", tier: "丙級", minRealm: 0, minRank: 1, category: "典籍清修",
      desc: "藏書閣尋獲一批年代久遠的雙修與劍道殘卷，須由心細弟子抄錄整理並校對錯漏。",
      safeChoice: { label: "靜心焚香逐頁抄錄校對", desc: "100% 穩妥 · 貢獻 +20 · 心魔 -6 · 自身靈氣增長", risk: 0.0 },
      boldChoice: { label: "一邊校勘一邊以神識參悟殘卷劍意", desc: "貢獻 +32 · 突破率 +3% · 心魔 -10（15% 神識微耗）", risk: 0.15 },
      baseMoney: 120, baseContrib: 20, boldContrib: 32, rewardKind: "calm", repType: "righteous"
    },
    {
      id: "st_crane_care", name: "靈獸園照料傳訊仙鶴", tier: "丙級", minRealm: 0, minRank: 0, category: "靈園庶務",
      desc: "宗門飛鶴園正值換羽季，幾頭高階青鸞與傳訊靈鶴躁動不安，需弟子以靈草安撫。",
      safeChoice: { label: "以靈泉清露溫和餵養梳理羽翼", desc: "100% 穩妥 · 貢獻 +18 · 靈石 · 獲靈草 ×2", risk: 0.0 },
      boldChoice: { label: "乘高階靈鶴巡視百里山谷並採集雲芝", desc: "貢獻 +30 · 靈草 ×3 · 遊歷經驗 +1（15% 氣流微傷）", risk: 0.15 },
      baseMoney: 130, baseContrib: 18, boldContrib: 30, rewardKind: "herb", repType: "righteous"
    },
    {
      id: "st_ruin_scout", name: "外圍古修秘窟勘探", tier: "甲級", minRealm: 1, minRank: 2, category: "秘窟探險",
      desc: "宗門斥候於群山深處發現一座新裂開的上古洞府外圍，須先遣弟子查探陣法虛實並帶回靈材。",
      safeChoice: { label: "只測繪外圍地形並採集散落靈礦", desc: "較穩妥 · 貢獻 +36 · 靈石 · 獲鑄劍靈材 ×1（同時計入秘境歷練！）", risk: 0.12 },
      boldChoice: { label: "破開偏殿古禁搶奪前人遺寶", desc: "貢獻 +58 · 器魂石 +3 · 機率得法寶（35% 觸發殺陣重傷！）", risk: 0.35 },
      baseMoney: 260, baseContrib: 36, boldContrib: 58, rewardKind: "scout_exp", repType: "righteous"
    },
    {
      id: "st_spy_hunt", name: "暗查魔淵潛伏暗樁", tier: "甲級", minRealm: 1, minRank: 2, category: "執法緝拿", excludeSects: [20],
      desc: "執法堂密報坊市中藏有刺探本宗靈脈與竊擄弟子的魔修暗樁，命精銳暗中揪出斬草除根。",
      safeChoice: { label: "暗中尾隨查清名單回報執法長老", desc: "穩妥 · 貢獻 +38 · 靈石 · 清譽 +8", risk: 0.12 },
      boldChoice: { label: "趁夜單刀直入窩點當場擒殺暗樁", desc: "貢獻 +64 · 器魂石 +3 · 陽氣 +1（36% 遭伏暗傷！）", risk: 0.36 },
      baseMoney: 280, baseContrib: 38, boldContrib: 64, rewardKind: "dust_yang", repType: "righteous"
    },
    {
      id: "st_demon_purge", name: "血淵清剿正道細作", tier: "甲級", minRealm: 1, minRank: 2, category: "魔域鎮壓", onlySects: [20],
      desc: "魔宮密報外圍黑市混入數名窺伺血海靈脈的正道細作，魔將下令精銳速速揪出立威。",
      safeChoice: { label: "設下迷霧魔陣圍捕並押交城主發落", desc: "穩妥 · 貢獻 +38 · 靈石 · 魔威 +8", risk: 0.12 },
      boldChoice: { label: "孤身殺入據點強奪細作隨身仙寶", desc: "貢獻 +64 · 器魂石 +3 · 陽氣 +1（36% 激戰暗傷！）", risk: 0.36 },
      baseMoney: 280, baseContrib: 38, boldContrib: 64, rewardKind: "dust_yang", repType: "demonic"
    },
    {
      id: "st_traitor_bounty", name: "九州追緝叛門盜寶賊", tier: "甲級", minRealm: 2, minRank: 2, category: "高階追緝",
      desc: "一名叛逃散修竊走宗門秘庫法寶逃竄至九州邊陲，宗主懸下甲級重賞令精銳跨州追回。",
      safeChoice: { label: "聯合沿途友宗設網攔截追回秘寶", desc: "穩妥 · 貢獻 +46 · 靈石大獎 · 清譽 +10", risk: 0.14 },
      boldChoice: { label: "千里奔襲獨戰叛徒並反抄其儲物戒", desc: "貢獻 +76 · 高階法寶 ×1 · 豐厚靈石（38% 激戰重創！）", risk: 0.38 },
      baseMoney: 360, baseContrib: 46, boldContrib: 76, rewardKind: "equip", repType: "righteous"
    }
  ];

  // v23: Sect Contribution Treasury Exchange Items (宗門藏寶閣 · 貢獻兌換)
  app.SECT_CONTRIBUTION_SHOP = [
    { id: "sc_heal_dan",  name: "還春療傷靈丹 ×2",   cost: 45,  desc: "立即獲得 2 枚還春丹，快速恢復戰傷與氣血。",              kind: "dan", danId: 0, qty: 2 },
    { id: "sc_tea_inc",   name: "避子靈茶＋送子靈香", cost: 55,  desc: "各獲 1 份，自由掌控親密雙修受孕與避孕節奏。",             kind: "fert_pack" },
    { id: "sc_exp_brew",  name: "九峰聚靈仙液",      cost: 60,  desc: "飲下立即精進當前境界上限 14% 靈氣修為。",                kind: "exp_pct", pct: 0.14 },
    { id: "sc_dust_pack", name: "淬靈器魂石 ×3",     cost: 75,  desc: "獲得 3 顆器魂石，用於洞府法寶精煉強化。",                kind: "dust", qty: 3 },
    { id: "sc_bt_talis",  name: "紫霄破境靈符",      cost: 90,  desc: "立即永久提升本次突破成功率 +6% 並滌除 12 點心魔。",       kind: "lvup", val: 6 },
    { id: "sc_yang_dew",  name: "先天純陽靈露",      cost: 110, desc: "凝鍊純粹陽氣 +1，可用於提升宗門三大神功或延壽。",         kind: "yang", qty: 1 },
    { id: "sc_equip_box", name: "宗門秘庫法寶匣",    cost: 140, desc: "依主角當前境界開啟一件中上階精良法寶收入儲物戒。",        kind: "equip_box" },
    { id: "sc_life_dan",  name: "百年延壽金丹 ×1",   cost: 220, desc: "兌換珍稀延壽丹 1 枚，延年益壽穩固長生道途。",            kind: "dan", danId: 13, qty: 1 }
  ];

  // v23: Sect Rank Promotion Ladder (消耗宗門貢獻與境界晉升宗門職位)
  // v63: Complete 12-Tier Xianxia Sect Hierarchy (0-5 Disciple/Successor Tiers, 6-11 Management/Powerhouse Tiers; all-male strict)
  app.SECT_RANKS = [
    { rank: 0,  group: "disciple", jobTier: 0, name: "雜役／記名弟子", short: "雜役弟子", minRealm: 0, costContrib: 0,   minTasks: 0,  shopDisc: 0,  expPct: 0,  atkPct: 0,  stipendGold: 45,   desc: "資質最差或初入山門，負責挑水、種田、採礦、打掃等庶務，僅能接觸基礎引氣法門。" },
    { rank: 1,  group: "disciple", jobTier: 0, name: "外門弟子",       short: "外門弟子", minRealm: 0, costContrib: 35,  minTasks: 1,  shopDisc: 0,  expPct: 2,  atkPct: 0,  stipendGold: 95,   desc: "具備基本資質，住在外圍山峰，須完成宗門任務換取資源並通過大比考核晉升內門。" },
    { rank: 2,  group: "disciple", jobTier: 0, name: "內門弟子",       short: "內門弟子", minRealm: 1, costContrib: 80,  minTasks: 3,  shopDisc: 5,  expPct: 5,  atkPct: 2,  stipendGold: 180,  desc: "宗門中堅力量，享有獨立洞府與高階功法，可正式拜入各峰長老門下修習真傳。" },
    { rank: 3,  group: "disciple", jobTier: 0, name: "核心／真傳弟子", short: "真傳弟子", minRealm: 2, costContrib: 140, minTasks: 5,  shopDisc: 8,  expPct: 8,  atkPct: 4,  stipendGold: 280,  desc: "天賦頂尖，作為未來長老或宗主儲備培養，宗門資源優先傾斜，門內話語權極高。" },
    { rank: 4,  group: "disciple", jobTier: 1, name: "親傳／關門弟子", short: "親傳弟子", minRealm: 2, costContrib: 210, minTasks: 7,  shopDisc: 13, expPct: 12, atkPct: 6,  stipendGold: 460,  desc: "由宗主、太上長老或峰主一對一親授衣缽，地位超然，高於普通執事與部分外門幹部。" },
    { rank: 5,  group: "disciple", jobTier: 1, name: "聖子／道子／少宗主", short: "道子",   minRealm: 3, costContrib: 300, minTasks: 9,  shopDisc: 16, expPct: 14, atkPct: 7,  stipendGold: 600,  desc: "宗門對外門面與第一順位繼承人，象徵當代最高戰力與氣運，下一步直登堂主／峰主大位。" },
    { rank: 6,  group: "elder",    jobTier: 1, name: "執事／管事",     short: "執事",     minRealm: 1, costContrib: 120, minTasks: 4,  shopDisc: 11, expPct: 9,  atkPct: 4,  stipendGold: 360,  desc: "多由築基或金丹期擔任（可自內門／真傳轉任管理線），負責傳功閣管理、任務發放、坊市巡邏與講道。" },
    { rank: 7,  group: "elder",    jobTier: 2, name: "堂主／殿主／峰主", short: "堂主",   minRealm: 3, costContrib: 380, minTasks: 11, shopDisc: 19, expPct: 16, atkPct: 9,  stipendGold: 840,  desc: "執掌五大專業部門（執法堂、丹堂等）或獨立靈峰的最高首座，握審判與靈脈配額實權。" },
    { rank: 8,  group: "elder",    jobTier: 2, name: "外門長老／客卿長老", short: "客卿長老", minRealm: 3, costContrib: 460, minTasks: 13, shopDisc: 22, expPct: 17, atkPct: 10, stipendGold: 1020, desc: "外門長老統管外門與外事交涉；客卿長老為重金禮聘之強者，享厚俸免雜務，危急方出手。" },
    { rank: 9,  group: "elder",    jobTier: 2, name: "內門長老／大長老", short: "大長老", minRealm: 4, costContrib: 560, minTasks: 15, shopDisc: 25, expPct: 19, atkPct: 12, stipendGold: 1250, desc: "宗門最高決策層成員，大長老權勢僅次宗主，於長老堂中甚至足以彈劾制衡宗主。" },
    { rank: 10, group: "elder",    jobTier: 3, name: "掌門／宗主／教主", short: "宗主",   minRealm: 5, costContrib: 720, minTasks: 18, shopDisc: 28, expPct: 22, atkPct: 14, stipendGold: 1600, desc: "宗門名義與實際最高行政首長，掌護山大陣、鎮宗至寶與十宗外交征伐大權。" },
    { rank: 11, group: "elder",    jobTier: 4, name: "太上長老／老祖", short: "太上老祖", minRealm: 6, costContrib: 960, minTasks: 22, shopDisc: 32, expPct: 25, atkPct: 16, stipendGold: 2150, desc: "退居幕後閉死關的鎮宗底蘊，修為通天、平日不理俗務，乃宗門面臨滅門大劫的終極核武！" }
  ];

  // Sect-flavored title overrides for key ranks (all-male; falls back to SECT_RANKS[rank].short)
  app.SECT_RANK_FLAVOR = {
    0:  { 5: "合歡聖子", 7: "花宮峰主", 10: "合歡宗主", 11: "合歡太上老祖" },
    1:  { 5: "凌霄道子", 7: "主峰峰主", 10: "凌霄掌門", 11: "凌霄太上長老" },
    2:  { 5: "藥王少谷主", 7: "丹藥殿主", 10: "藥王谷主", 11: "百草太上老祖" },
    3:  { 5: "妙音聖子", 7: "律音殿主", 10: "妙音門主", 11: "太上音祖" },
    4:  { 5: "萬劍劍子", 7: "劍峰峰主", 10: "萬劍掌門", 11: "鎮山劍尊老祖" },
    5:  { 5: "星機道子", 7: "觀星殿主", 10: "星機閣主", 11: "天樞太上老祖" },
    6:  { 5: "大自在佛子", 7: "戒律院首座", 10: "大自在住持", 11: "鎮寺太上高僧" },
    7:  { 5: "妖域少主", 7: "萬妖族長", 10: "十萬山妖王", 11: "太古妖祖" },
    8:  { 5: "世家少主", 7: "族堂管事主", 10: "世家家主", 11: "鎮族太上老祖" },
    20: { 5: "魔域聖子", 7: "血煞殿主", 10: "魔域教主", 11: "幽冥魔道老祖" },
    100:{ 5: "本宗少宗主", 7: "分殿堂主", 10: "開山宗主", 11: "開山太上老祖" }
  };

  // v74: Selectable Hall / Peak Leadership Specialties (rank 7+: 堂主／殿主／峰主自選執掌山頭與專業堂殿)
  app.SECT_HALL_PEAKS = {
    law_peak:       { id: "law_peak",       name: "執法堂主",   color: "#FC8181", atkPct: 4, expPct: 0, lvupAdd: 0, alcDouble: 0,    raidDef: 5,  siegeAdd: 4,  desc: "執掌刑律戒律：主角武力 +4%、護陣防禦 +5%、山門攻防 +4%，升堂審判額外降通緝。" },
    dan_peak:       { id: "dan_peak",       name: "丹藥殿主",   color: "#68D391", atkPct: 0, expPct: 4, lvupAdd: 0, alcDouble: 0.06, raidDef: 0,  siegeAdd: 0,  desc: "掌管地火丹殿：煉丹雙倍產出率 +6%、修煉靈氣 +4%，每季丹堂後勤額外減丹毒。" },
    sword_peak:     { id: "sword_peak",     name: "劍峰峰主",   color: "#F6DF87", atkPct: 8, expPct: 0, lvupAdd: 0, alcDouble: 0,    raidDef: 0,  siegeAdd: 5,  desc: "獨領萬丈劍峰：主角武力 +8%、山門攻防勝率 +5%，實戰鬥法威勢大增。" },
    array_peak:     { id: "array_peak",     name: "陣峰峰主",   color: "#90CDF4", atkPct: 0, expPct: 2, lvupAdd: 0, alcDouble: 0,    raidDef: 12, siegeAdd: 8,  desc: "鎮守護山陣峰：洞府護陣防禦 +12%、宗門大陣攻防 +8%、修煉 +2%。" },
    scripture_peak: { id: "scripture_peak", name: "藏經閣首座", color: "#D6BCFA", atkPct: 0, expPct: 8, lvupAdd: 3, alcDouble: 0,    raidDef: 0,  siegeAdd: 0,  desc: "統轄傳功典籍：修煉速率 +8%、破境突破率 +3%，悟道效率冠絕同儕。" }
  };

  // v74: Ten Major Sects & Custom Sect Signature Treasures (only held & usable by incumbent Sect Leader / Grand Ancestor rank >= 10)
  app.SECT_TREASURES = {
    0:   { id: "tr_hehuan",  name: "《紅塵天香寶鏡》", atkPct: 6,  expPct: 6, lvupAdd: 2, dualPct: 12, alcDouble: 0,    stipendPct: 0,  activeDesc: "全宗在世同門好感 +6、凝鍊純粹陽氣 +1、紅塵艷名 +12" },
    1:   { id: "tr_lingxiao",name: "《太虛鎮岳璽》",   atkPct: 8,  expPct: 6, lvupAdd: 3, dualPct: 0,  alcDouble: 0,    stipendPct: 0,  activeDesc: "正道清譽 +12、九州通緝 -18、靈氣精進 +12%" },
    2:   { id: "tr_yaowang", name: "《神農九龍鼎》",   atkPct: 4,  expPct: 6, lvupAdd: 2, dualPct: 0,  alcDouble: 0.08, stipendPct: 0,  activeDesc: "體內丹毒歸零、賜本階靈草 ×4、延年益壽 +20 年" },
    3:   { id: "tr_miaoyin", name: "《九霄霓裳琴》",   atkPct: 6,  expPct: 7, lvupAdd: 2, dualPct: 6,  alcDouble: 0,    stipendPct: 0,  activeDesc: "心魔 -20、道心 +8、靈氣精進 +12%" },
    4:   { id: "tr_wanjian", name: "《太阿斬天劍》",   atkPct: 12, expPct: 4, lvupAdd: 2, dualPct: 0,  alcDouble: 0,    stipendPct: 0,  activeDesc: "下次突破率 +6%、器魂石 +4、劍意震懾降通緝 -10" },
    5:   { id: "tr_xingji",  name: "《周天混元星盤》", atkPct: 5,  expPct: 7, lvupAdd: 5, dualPct: 0,  alcDouble: 0,    stipendPct: 0,  activeDesc: "開啟 60 日天機預警、上古殘圖碎片 +1、靈石 +800" },
    6:   { id: "tr_buddha",  name: "《大日金蓮印》",   atkPct: 7,  expPct: 6, lvupAdd: 4, dualPct: 0,  alcDouble: 0,    stipendPct: 0,  activeDesc: "心魔清零、道心 +10、賜本境破境丹 ×1" },
    7:   { id: "tr_yao",     name: "《萬妖皇幡》",     atkPct: 11, expPct: 5, lvupAdd: 2, dualPct: 0,  alcDouble: 0,    stipendPct: 0,  activeDesc: "靈石 +900、器魂石 +3、魔威 +10、全妖脈士氣大振" },
    8:   { id: "tr_noble",   name: "《玄黃族印》",     atkPct: 6,  expPct: 6, lvupAdd: 2, dualPct: 0,  alcDouble: 0,    stipendPct: 15, activeDesc: "世家商路紅利 +1200 靈石、突破率 +5%、清譽 +8" },
    20:  { id: "tr_demon",   name: "《幽冥鎮獄塔》",   atkPct: 12, expPct: 5, lvupAdd: 2, dualPct: 0,  alcDouble: 0,    stipendPct: 0,  activeDesc: "魔威 +14、純粹陽氣 +1、靈氣精進 +14%" },
    100: { id: "tr_custom",  name: "《開山鎮宗印》",   atkPct: 8,  expPct: 8, lvupAdd: 3, dualPct: 6,  alcDouble: 0.04, stipendPct: 10, activeDesc: "全宗同門好感 +6 與修為精進、靈石 +900、貢獻 +120" }
  };

  // v63: Five Core Functional Sect Departments (宗門五大功能堂殿閣)
  app.SECT_DEPARTMENTS = [
    {
      id: "law_hall",
      name: "執法堂／戒律堂",
      subtitle: "宗門刑律 · 抓捕叛徒與審判違規",
      color: "#FC8181",
      minRank: 0,
      cgKey: "cg_sect_law_hall",
      desc: "宗門內部執法與裁判重地，執掌戒律刑罰。低階弟子常須應對反派執事栽贓或巡山立功；晉升堂主（第 8 階）以上可直接升堂主審違紀大案！"
    },
    {
      id: "scripture_pavilion",
      name: "傳功閣／藏經閣",
      subtitle: "功法玉簡 · 秘術參悟與掃地老祖奇遇",
      color: "#90CDF4",
      minRank: 0,
      cgKey: "cg_scripture_sweeper",
      desc: "收藏宗門無數功法玉簡與失傳秘術，常有深藏不露的「掃地老者（鎮宗太上長老）」隱身其中，每季入閣研讀皆有機會獲高人一句點破瓶頸！"
    },
    {
      id: "affairs_hall",
      name: "庶務殿／任務堂",
      subtitle: "月俸發放 · 庶務委託與貢獻兌換",
      color: "#F6DF87",
      minRank: 0,
      cgKey: "spirit_bank",
      desc: "統籌全宗日常運轉，雜役至太上老祖皆於此依職階領取每月靈石丹藥俸祿，並接取各階宗門任務、以貢獻點兌換藏寶閣珍稀靈物。"
    },
    {
      id: "craft_hall",
      name: "丹堂／器堂／符堂／靈獸園",
      subtitle: "後勤命脈 · 地火丹爐、鑄材與靈獸洗靈",
      color: "#68D391",
      minRank: 1,
      cgKey: "cg_craft_alchemy_hall",
      desc: "宗門經濟與後勤命脈所在（外門弟子以上開放）。每季可擇一借用地火丹爐滌清丹毒、低價申領煉器戰符靈材，或赴靈獸園觀摩洗靈精進修為！"
    },
    {
      id: "external_hall",
      name: "外事堂／暗堂",
      subtitle: "九州貿易 · 情報蒐集、外事交涉與暗查",
      color: "#D6BCFA",
      minRank: 2,
      cgKey: "gazette_pavilion",
      desc: "掌管對外靈商貿易、十宗外交交涉與暗網情報蒐集（內門弟子以上開放）。每季可派辦商路分紅、買通暗堂情報預警，或跨宗斡旋增進友宗親善！"
    }
  ];

  // Backward-compatible promotion list mapped onto the 12-tier sectRank ladder (ranks 1..11)
  app.SECT_RANK_PROMOTIONS = app.SECT_RANKS.slice(1).map(function (r) {
    return {
      targetRank: r.rank,
      targetJob: r.jobTier,
      title: "晉升「" + r.name + "」",
      minRealm: r.minRealm,
      costContrib: r.costContrib,
      minTasks: r.minTasks,
      shopDisc: r.shopDisc,
      stipendNote: r.desc + "（月俸 " + r.stipendGold + " 靈石 · 修煉 +" + r.expPct + "% · 武力 +" + r.atkPct + "% · 藏寶閣 -" + r.shopDisc + "%）"
    };
  });

  // v19/v23: Realm-Tiered Mandatory Breakthrough Quests — EVERY realm includes explicit Expedition/Tower + Sect Task trials!
  app.REALM_QUESTS = {
    0: {
      realmName: "練氣期 · 築基破境試煉",
      tasks: [
        { id: "q0_exp",   title: "完成秘境歷練 1 次（如萬藥靈谷／雲江花街）", metric: "expeditionCount", target: 1, rewardText: "靈石 +200 · 突破率 +5%", reward: { money: 200, lvup: 5 } },
        { id: "q0_stask", title: "完成宗門任務 1 次（宗門任務堂）",           metric: "sectTaskCount",   target: 1, rewardText: "靈石 +180 · 還春丹 ×1",  reward: { money: 180, danId: 0, danQty: 1 } },
        { id: "q0_meet",  title: "結識至少 3 位修士並遊歷 2 次",              metric: "meetAndJourney0", target: 1, rewardText: "靈石 +160 · 陽氣 +1",    reward: { money: 160, yang: 1 } }
      ]
    },
    1: {
      realmName: "築基期 · 金丹破境試煉",
      tasks: [
        { id: "q1_exp",   title: "累計秘境歷練 2 次且通關試煉塔第 1 重", metric: "expAndTower1",  target: 1, rewardText: "靈石 +400 · 突破率 +5%", reward: { money: 400, lvup: 5 } },
        { id: "q1_stask", title: "累計完成宗門任務 3 次",                metric: "sectTaskCount", target: 3, rewardText: "靈石 +360 · 器魂石 ×2",  reward: { money: 360, dust: 2 } },
        { id: "q1_bond",  title: "至少 1 位修士好感達 50 或洞府 Lv.2",   metric: "bondOrAbode1",  target: 1, rewardText: "靈石 +320 · 送子靈香 ×1", reward: { money: 320, danId: 15, danQty: 1 } }
      ]
    },
    2: {
      realmName: "金丹期 · 元嬰破境試煉",
      tasks: [
        { id: "q2_exp",   title: "累計秘境歷練 4 次且通關試煉塔第 2 重", metric: "expAndTower2",  target: 1, rewardText: "靈石 +700 · 突破率 +6%", reward: { money: 700, lvup: 6 } },
        { id: "q2_stask", title: "累計完成宗門任務 5 次",                metric: "sectTaskCount", target: 5, rewardText: "靈石 +620 · 器魂石 ×2",  reward: { money: 620, dust: 2 } },
        { id: "q2_dual",  title: "累計親密雙修達 3 次",                  metric: "dualCount",     target: 3, rewardText: "靈石 +600 · 陽氣 +1",    reward: { money: 600, yang: 1 } }
      ]
    },
    3: {
      realmName: "元嬰期 · 出竅破境試煉",
      tasks: [
        { id: "q3_exp",   title: "累計秘境歷練 6 次且通關試煉塔第 3 重", metric: "expAndTower3",  target: 1, rewardText: "靈石 +1100 · 突破率 +6%", reward: { money: 1100, lvup: 6 } },
        { id: "q3_stask", title: "累計完成宗門任務 7 次",                metric: "sectTaskCount", target: 7, rewardText: "靈石 +1000 · 還春丹 ×2",  reward: { money: 1000, danId: 0, danQty: 2 } },
        { id: "q3_love",  title: "1 位知己好感達 75 且洞府總 Lv.9",      metric: "loveAndAbode3", target: 1, rewardText: "靈石 +950 · 器魂石 ×2",   reward: { money: 950, dust: 2 } }
      ]
    },
    4: {
      realmName: "出竅期 · 分神破境試煉",
      tasks: [
        { id: "q4_exp",   title: "累計秘境歷練 8 次且通關試煉塔第 4 重", metric: "expAndTower4",   target: 1, rewardText: "靈石 +1700 · 突破率 +6%", reward: { money: 1700, lvup: 6 } },
        { id: "q4_stask", title: "完成宗門任務 10 次或晉升宗門職位",     metric: "sectTaskOrJob4", target: 1, rewardText: "靈石 +1500 · 器魂石 ×3",  reward: { money: 1500, dust: 3 } },
        { id: "q4_equip", title: "全身裝備 3 件法寶且結識 10 位修士",    metric: "equipAndKnown4", target: 1, rewardText: "靈石 +1450 · 陽氣 +2",    reward: { money: 1450, yang: 2 } }
      ]
    },
    5: {
      realmName: "分神期 · 合體破境試煉",
      tasks: [
        { id: "q5_exp",   title: "累計秘境歷練 10 次且通關試煉塔第 5 重", metric: "expAndTower5",  target: 1,  rewardText: "靈石 +2500 · 突破率 +6%", reward: { money: 2500, lvup: 6 } },
        { id: "q5_stask", title: "累計完成宗門任務 12 次",                metric: "sectTaskCount", target: 12, rewardText: "靈石 +2300 · 陽氣 +2",    reward: { money: 2300, yang: 2 } },
        { id: "q5_rep",   title: "任一名望達 45 且洞府總 Lv.12",          metric: "repAndAbode5",  target: 1,  rewardText: "靈石 +2400 · 器魂石 ×3",  reward: { money: 2400, dust: 3 } }
      ]
    },
    6: {
      realmName: "合體期 · 渡劫破境試煉",
      tasks: [
        { id: "q6_exp",   title: "累計秘境歷練 12 次且通關試煉塔第 6 重", metric: "expAndTower6",  target: 1,  rewardText: "靈石 +3600 · 突破率 +8%", reward: { money: 3600, lvup: 8 } },
        { id: "q6_stask", title: "累計完成宗門任務 15 次",                metric: "sectTaskCount", target: 15, rewardText: "靈石 +3500 · 延壽丹 ×1",  reward: { money: 3500, danId: 13, danQty: 1 } },
        { id: "q6_hd",    title: "心魔 ≤ 50、無暗傷且雙修 6 次",          metric: "calmAndDual6",  target: 1,  rewardText: "靈石 +3200 · 陽氣 +2",    reward: { money: 3200, yang: 2 } }
      ]
    },
    7: {
      realmName: "渡劫期 · 大乘破境試煉",
      tasks: [
        { id: "q7_exp",   title: "累計秘境歷練 15 次且通關試煉塔第 7 重", metric: "expAndTower7",  target: 1,  rewardText: "靈石 +5200 · 突破率 +8%", reward: { money: 5200, lvup: 8 } },
        { id: "q7_stask", title: "累計完成宗門任務 18 次",                metric: "sectTaskCount", target: 18, rewardText: "靈石 +5000 · 陽氣 +3",    reward: { money: 5000, yang: 3 } },
        { id: "q7_bond",  title: "有道侶／側君／靈伴或好感 90 知己",      metric: "topBond7",      target: 1,  rewardText: "靈石 +4800 · 器魂石 ×4",  reward: { money: 4800, dust: 4 } }
      ]
    },
    8: {
      realmName: "大乘期 · 飛升終極試煉",
      tasks: [
        { id: "q8_exp",   title: "累計秘境歷練 18 次且通關試煉塔第 8 重", metric: "expAndTower8",  target: 1,  rewardText: "靈石 +8000 · 突破率 +10%", reward: { money: 8000, lvup: 10 } },
        { id: "q8_stask", title: "累計完成宗門任務 22 次",                metric: "sectTaskCount", target: 22, rewardText: "靈石 +7800 · 延壽丹 ×1",   reward: { money: 7800, danId: 13, danQty: 1 } },
        { id: "q8_calm",  title: "心魔 < 45、武力逾八成且結識 16 人",     metric: "ascendBody8",   target: 1,  rewardText: "靈石 +8000 · 陽氣 +4",     reward: { money: 8000, yang: 4 } }
      ]
    }
  };

  // Lewdness / Carnal Experience Tiers (0..100, dynamically shapes bedroom behavior, dialogue & dual efficiency)
  app.LEWDNESS_TIERS = [
    { tier: 0, min: 0,  max: 19,  name: "青澀純情", color: "#90CDF4", desc: "初涉情事、極易羞赧發抖，床第間常咬唇忍聲、雙頰薄紅。" },
    { tier: 1, min: 20, max: 44,  name: "漸解風情", color: "#FBB6CE", desc: "初嚐雲雨滋味，會含羞回抱並逸出軟膩細喘，漸漸貪戀溫存。" },
    { tier: 2, min: 45, max: 69,  name: "諳熟情事", color: "#F687B3", desc: "熟稔自身與伴侶敏感處，懂得主動迎合擺腰，叫床動聽且善用助興靈器。" },
    { tier: 3, min: 70, max: 89,  name: "浪蕩嬌纏", color: "#ED64A6", desc: "情慾奔放直白，床第間浪叫討歡、主動勾腰索求深頂與滾燙內射。" },
    { tier: 4, min: 90, max: 100, name: "極樂媚骨", color: "#FC8181", desc: "骨髓深處已烙滿歡愉記憶，一觸即軟春水難抑，放浪淫語渴求連番灌滿與多人共歡。" }
  ];

  app.getLewdnessTier = function (val) {
    var v = Math.max(0, Math.min(100, Math.floor(val || 0)));
    var list = app.LEWDNESS_TIERS;
    for (var i = list.length - 1; i >= 0; i--) {
      if (v >= list[i].min) return list[i];
    }
    return list[0];
  };

  // v30: Sect Inheritance Secret Arts (師門傳承絕學：恩師好感 ≥ 75 親授，主角學會後可再傳予座下親傳弟子並跨世代繼承！)
  app.SECT_INHERITANCE_ARTS = {
    0:  { id: "art_hehuan",  sectId: 0,  name: "《陰陽和合秘錄》", atkPct: 0,  expPct: 0,  lvupAdd: 0, deathSub: 0, dualPct: 12, ultScale: 0.18, ultHeal: 0,    ultLeech: 0,    ultReflect: false, ultGuard: 0,    desc: "合歡宗親傳絕學：雙修效率永久 +12%，鬥法絕招威力強化。" },
    1:  { id: "art_lingxiao",sectId: 1,  name: "《凌霄天罡訣》",   atkPct: 4,  expPct: 0,  lvupAdd: 4, deathSub: 0, dualPct: 0,  ultScale: 0.20, ultHeal: 0,    ultLeech: 0,    ultReflect: false, ultGuard: 0,    desc: "凌霄宗鎮派心法：總武力 +4%、突破率永久 +4%，鬥法天罡破陣。" },
    2:  { id: "art_yaowang", sectId: 2,  name: "《百草回春聖典》", atkPct: 0,  expPct: 10, lvupAdd: 0, deathSub: 0, dualPct: 0,  ultScale: 0.10, ultHeal: 0.16, ultLeech: 0,    ultReflect: false, ultGuard: 0,    desc: "藥王谷不傳丹經：每日吐納靈氣 +10%，鬥法絕招自動回血 16%。" },
    3:  { id: "art_miaoyin", sectId: 3,  name: "《清心攝魂曲》",   atkPct: 0,  expPct: 6,  lvupAdd: 2, deathSub: 0, dualPct: 6,  ultScale: 0.15, ultHeal: 0,    ultLeech: 0,    ultReflect: false, ultGuard: 0,    desc: "妙音宗天籟絕曲：每日靈氣 +6%、雙修效率 +6%、突破 +2%，常保道心清明。" },
    4:  { id: "art_wanjian", sectId: 4,  name: "《太白御劍殘篇》", atkPct: 10, expPct: 0,  lvupAdd: 0, deathSub: 0, dualPct: 0,  ultScale: 0.28, ultHeal: 0,    ultLeech: 0,    ultReflect: false, ultGuard: 0,    desc: "萬劍山無上劍訣：總武力永久 +10%，鬥法絕招爆發凌厲劍罡。" },
    5:  { id: "art_xingji",  sectId: 5,  name: "《周天星斗推演法》", atkPct: 0, expPct: 4, lvupAdd: 3, deathSub: 0, dualPct: 0,  ultScale: 0.15, ultHeal: 0,    ultLeech: 0,    ultReflect: true,  ultGuard: 0,    desc: "星機閣秘傳星訣：突破率 +3%、每日靈氣 +4%，鬥法絕招反震敵方攻勢。" },
    6:  { id: "art_buddha",  sectId: 6,  name: "《大悲金蓮般若印》", atkPct: 0, expPct: 0, lvupAdd: 2, deathSub: 8, dualPct: 0,  ultScale: 0.12, ultHeal: 0.08, ultLeech: 0,    ultReflect: false, ultGuard: 0.30, desc: "大自在堂金蓮秘印：渡劫致死率 -8%、突破 +2%，鬥法絕招額外減傷三成。" },
    7:  { id: "art_beast",   sectId: 7,  name: "《靈契御獸秘法》", atkPct: 6,  expPct: 4,  lvupAdd: 0, deathSub: 0, dualPct: 6,  ultScale: 0.18, ultHeal: 0,    ultLeech: 0,    ultReflect: false, ultGuard: 0,    desc: "靈獸宗秘傳御靈訣：總武力 +6%、每日靈氣 +4%、雙修效率 +6%。" },
    8:  { id: "art_clan",    sectId: 8,  name: "《千機商道聚寶訣》", atkPct: 4, expPct: 6, lvupAdd: 2, deathSub: 0, dualPct: 0,  ultScale: 0.15, ultHeal: 0,    ultLeech: 0,    ultReflect: false, ultGuard: 0,    desc: "修仙世家秘卷：總武力 +4%、每日靈氣 +6%、突破率 +2%。" },
    9:  { id: "art_rogue",   sectId: 9,  name: "《紅塵自在遊仙篇》", atkPct: 4, expPct: 12, lvupAdd: 2, deathSub: 0, dualPct: 0,  ultScale: 0.16, ultHeal: 0,    ultLeech: 0,    ultReflect: false, ultGuard: 0,    desc: "散修宿老獨步絕學：每日吐納靈氣 +12%、武力 +4%、突破率 +2%。" },
    20: { id: "art_demon",   sectId: 20, name: "《血淵吞天魔典》", atkPct: 12, expPct: 0,  lvupAdd: 0, deathSub: 0, dualPct: 0,  ultScale: 0.25, ultHeal: 0,    ultLeech: 0.22, ultReflect: false, ultGuard: 0,    desc: "魔域禁忌真典：總武力永久 +12%，鬥法絕招吞噬 22% 傷害化為自身氣血。" }
  };

  app.getSectInheritanceArt = function (sectId) {
    return app.SECT_INHERITANCE_ARTS[sectId] || app.SECT_INHERITANCE_ARTS[0];
  };

  app.getSectArtById = function (artId) {
    var map = app.SECT_INHERITANCE_ARTS;
    for (var k in map) {
      if (Object.prototype.hasOwnProperty.call(map, k) && map[k].id === artId) return map[k];
    }
    return null;
  };

  // v30: Disciple Cultivation Specialization Tracks (弟子培養路線：劍修主戰 / 丹道輔佐 / 陰陽雙修)
  app.DISCIPLE_TRACKS = {
    sword:   { id: "sword",   name: "劍修主戰", atkPct: 18, expPct: 6,  desc: "專精攻伐劍道：弟子武力上限 +18%，山門防衛、外派斬妖與代師出征宗門大比勝率大增。" },
    alchemy: { id: "alchemy", name: "丹道輔佐", atkPct: 4,  expPct: 10, desc: "精研丹藥符陣：弟子月度孝敬與外派歷練額外獻上珍稀丹藥，靈石回報 +25% 並助師尊療傷。" },
    dual:    { id: "dual",    name: "陰陽雙修", atkPct: 8,  expPct: 22, desc: "參悟陰陽交融：弟子修煉速率 +22%，與師尊切磋或共修時精氣與好感收穫更豐。" }
  };

  // v31: Spirit Companion Evolution Tiers (劍靈／龍君／鳳君 靈紋進階覺醒 一階→三階)
  app.SPIRIT_EVOLUTION_TIERS = {
    1: { tier: 1, label: "一階 · 初化靈身", atkMult: 1.00, exp1Mult: 1.00, nextDust: 4, nextYang: 2, minProtagL: 2 },
    2: { tier: 2, label: "二階 · 靈紋覺醒", atkMult: 1.25, exp1Mult: 1.30, nextDust: 8, nextYang: 4, minProtagL: 3 },
    3: { tier: 3, label: "三階 · 太古真靈", atkMult: 1.55, exp1Mult: 1.60, nextDust: 0, nextYang: 0, minProtagL: 9 }
  };

  app.SPIRIT_APEX_TITLES = {
    sword:   "太虛劍尊",
    dragon:  "九霄祖龍",
    phoenix: "焚天仙鳳"
  };

  // v36: Monthly Secret Realm Celestial Phenomena (秘境天象異變)
  app.REALM_PHENOMENA = [
    { id: "spirit_surge",  name: "靈潮噴發", color: "#68D391", desc: "本月該秘境靈脈翻湧，靈石、靈草與器魂石產出提升 50%，破陣頓悟收益大增！" },
    { id: "ancient_vault", name: "古修遺府現世", color: "#F6DF87", desc: "本月該秘境深處顯露上古傳承暗門，破開第三層後 100% 免費開啟第四層「隱藏密室」！" },
    { id: "blood_moon",    name: "血月煞起", color: "#FC8181", desc: "本月該秘境煞氣略增，但破關法寶極高機率附帶「天啟靈紋（+25%）」且必掉器魂石！" },
    { id: "rose_mist",     name: "紅塵緋霧", color: "#F687B3", desc: "本月該秘境瀰漫暖玉靈霧，攜非血親旅伴同行好感與默契雙倍升溫，隱藏層必開靈泉雙修奇緣！" }
  ];

  // v36: Contested Kyushu High-Tier Spirit Veins (九州高階靈脈爭奪戰)
  app.SPIRIT_VEINS = [
    {
      id: "azure_mine",
      name: "青龍靈玉礦脈",
      ownerSect: 8,
      minRealm: 1,
      guardRealm: 2,
      leaseCost: 1100,
      monthlyDesc: "每月 1 日產出 580 靈石 ＋ 鑄劍靈材 ×1",
      buffDesc: "商會售出溢價 +6% · 穩定供應本命劍與煉器礦材",
      color: "#90CDF4"
    },
    {
      id: "immortal_herb_vein",
      name: "九葉仙芝藥谷脈",
      ownerSect: 2,
      minRealm: 1,
      guardRealm: 2,
      leaseCost: 1100,
      monthlyDesc: "每月 1 日產出當階靈草 ×3 ＋ 還春丹 ×1",
      buffDesc: "洞府丹爐額外成丹暴擊率 +8%",
      color: "#68D391"
    },
    {
      id: "ancient_sword_vein",
      name: "太古劍意靈脈",
      ownerSect: 4,
      minRealm: 2,
      guardRealm: 3,
      leaseCost: 1600,
      monthlyDesc: "每月 1 日產出器魂石 ×4 ＋ 主角突破感悟 +1%",
      buffDesc: "主角與自創仙宗全員武力上限永久 +8%",
      color: "#F6AD55"
    },
    {
      id: "crimson_spring_vein",
      name: "赤霞合歡溫泉脈",
      ownerSect: 0,
      minRealm: 2,
      guardRealm: 3,
      leaseCost: 1500,
      monthlyDesc: "每月 1 日產出純粹陽氣 +2 ＋ 靈石 320",
      buffDesc: "全體雙修修為效率永久 +12%",
      color: "#F687B3"
    }
  ];

  // v36: Self-Created Signature Ultimate Art Paths (本命道統 · 自創絕學推演)
  app.CUSTOM_ART_PATHS = {
    sword: {
      id: "sword",
      name: "劍道殺伐",
      atkPctPerTier: 6,
      expPctPerTier: 2,
      dualPctPerTier: 0,
      deathSubPerTier: 0,
      alchemyCritPerTier: 0,
      ultScaleBase: 0.34,
      ultScalePerTier: 0.08,
      ultHeal: 0,
      ultLeech: 0,
      ultReflect: false,
      ultGuard: 0.08,
      desc: "極致劍氣破軍：每階總武力 +6%、修煉 +2%，鬥法絕招倍率極高。"
    },
    charm: {
      id: "charm",
      name: "合歡魅道",
      atkPctPerTier: 3,
      expPctPerTier: 3,
      dualPctPerTier: 7,
      deathSubPerTier: 0,
      alchemyCritPerTier: 0,
      ultScaleBase: 0.24,
      ultScalePerTier: 0.06,
      ultHeal: 0,
      ultLeech: 0.24,
      ultReflect: false,
      ultGuard: 0.12,
      desc: "陰陽攝心無雙：每階雙修效率 +7%、武力與修煉 +3%，鬥法絕招噬魂吸血 24%。"
    },
    alchemy: {
      id: "alchemy",
      name: "丹靈生生",
      atkPctPerTier: 2,
      expPctPerTier: 6,
      dualPctPerTier: 2,
      deathSubPerTier: 0,
      alchemyCritPerTier: 3,
      ultScaleBase: 0.20,
      ultScalePerTier: 0.05,
      ultHeal: 0.24,
      ultLeech: 0,
      ultReflect: false,
      ultGuard: 0.15,
      desc: "生生不息丹道：每階修煉速率 +6%、煉丹暴擊 +3%，鬥法絕招回血 24% 並滌除暗傷。"
    },
    tribulation: {
      id: "tribulation",
      name: "鎮魔破劫",
      atkPctPerTier: 4,
      expPctPerTier: 3,
      dualPctPerTier: 0,
      deathSubPerTier: 4,
      alchemyCritPerTier: 0,
      ultScaleBase: 0.26,
      ultScalePerTier: 0.06,
      ultHeal: 0.10,
      ultLeech: 0,
      ultReflect: true,
      ultGuard: 0.20,
      desc: "引雷鎮魂護道：每階渡劫死亡率 -4%、武力 +4%，鬥法絕招高減傷並反震敵手。"
    }
  };

  app.CUSTOM_ART_TIERS = ["", "人階自創", "玄階自創", "地階鎮宗", "天階無上", "仙品大道"];

  app.CUSTOM_ART_NAME_PRESETS = [
    "太虛斬情劍訣",
    "青蓮合歡無極經",
    "九霄引雷破妄印",
    "星河逆命歸元功",
    "浮生問心太初劍",
    "紅塵渡厄天元訣"
  ];

  // v36: Dao Partner Exclusive Heart-Tribulation Personal Quests (道侶／摯愛情劫心魔個人支線)
  app.PARTNER_TRIBULATIONS = [
    {
      id: "blood_pursuit",
      title: "情劫支線 · 舊宗血債追殺",
      badgeTitle: "生死同契",
      body: "夜雨傾盆，{NPC}面色蒼白地踉蹌步入你洞府，衣袖染滿殷紅血跡——原來他早年與一夥陰毒散修大能結下死仇，今夜仇家糾眾封鎖山腰，揚言要廢去他的修為將其擒作禁臠！{NPC}咬牙握緊兵器回眸看你，眼中滿是不願連累你的決絕與深藏眷戀。",
      duelLabel: "執劍並肩殺出重圍 · 攜{NPC}聯手血戰宿敵！",
      soulLabel: "引靈陣護脈共鳴 · 與{NPC}以身契合穩住瀕潰真元",
      wealthLabel: "豪擲重金調動暗樁 · 耗 750 靈石與 2 點陽氣徹底擺平追殺"
    },
    {
      id: "heart_backlash",
      title: "情劫支線 · 本命道心心魔反噬",
      badgeTitle: "靈骨共鳴",
      body: "密室燭影搖曳，{NPC}因情根深種、執念過盛，修煉衝關之際竟引動了萬分兇險的「紅塵心魔劫」！他雙目赤紅、周身真元紊亂暴走，滾燙指節死死扣住你的手腕，聲音沙啞顫抖：「{PROTAG}……我識海快撐不住了，你快離我遠些，別被我傷了……」",
      duelLabel: "神識入夢斬魔影 · 與{NPC}本我殘念聯手迎戰心魔化身！",
      soulLabel: "以溫存靈肉撫平魔煞 · 親自相擁雙修替{NPC}疏導紊亂真元",
      wealthLabel: "燃盡清心天香破劫 · 耗 750 靈石與 2 點陽氣布下鎮魂清心陣"
    },
    {
      id: "ancient_gu",
      title: "情劫支線 · 上古情蠱蝕骨之危",
      badgeTitle: "同心破蠱",
      body: "{NPC}自早年秘境歸來後一直暗暗壓抑心口寒痛，直至今日終於瞞你不住——他體內竟潛伏著一隻上古「相思斷魂蠱」，每逢對你動情愈深，蠱蟲便愈發反噬心脈！若不趁今夜月圓拔除，不出數月便會修為盡廢。",
      duelLabel: "強殺蠱主奪母蠱 · 攜{NPC}直搗邪修巢穴以鬥法破局！",
      soulLabel: "以自身真元引渡情蠱 · 透過緊密靈肉交融將蠱毒共擔化去",
      wealthLabel: "重金求購九葉解蠱聖湯 · 耗 750 靈石與 2 點陽氣徹底拔毒"
    },
    {
      id: "past_vow",
      title: "情劫支線 · 前塵道誓斬念重塑",
      badgeTitle: "劍心相映",
      body: "月掛寒松，{NPC}獨坐斷崖久久未語。他輕聲向你吐露埋藏心底多年的隱痛：昔年入門時他曾對天道立下「斷情絕愛、獨行大道」的殘酷道誓，如今滿心皆是你，天道反噬已化作無形雷鎖懸於他眉心，隨時要斬斷他的道基與情緣。",
      duelLabel: "逆天問道戰執法雷傀 · 與{NPC}並肩打碎天道誓鎖！",
      soulLabel: "紅塵印心重立同心誓 · 以滾燙擁吻與交纏令舊誓徹底崩解",
      wealthLabel: "祭出逆命替劫玉簡 · 耗 750 靈石與 2 點陽氣代償天道反噬"
    }
  ];

  // v37: Cave Abode Guardian Array Formation System (洞府護法陣法組合 · 同時啟用 2 座激發合陣共鳴)
  app.ABODE_ARRAYS = {
    five_elements: {
      id: "five_elements",
      name: "五行聚靈陣",
      costMoney: 500,
      costDust: 2,
      color: "#68D391",
      expPct: 15,
      atkPct: 0,
      dualPct: 0,
      lvupAdd: 0,
      deathSub: 0,
      alchemySucc: 0,
      veinBonusPct: 20,
      desc: "吞吐天地五行靈氣：每日修煉靈氣 +15%，洞府靈脈日產靈石 +20%。"
    },
    thunder_ward: {
      id: "thunder_ward",
      name: "九霄斬魔雷陣",
      costMoney: 650,
      costDust: 3,
      color: "#90CDF4",
      expPct: 0,
      atkPct: 10,
      dualPct: 0,
      lvupAdd: 0,
      deathSub: 8,
      alchemySucc: 0,
      raidDefPct: 25,
      desc: "引九霄神雷護山：主角總武力 +10%、渡劫致死率 -8%，並大幅壓制偷襲與爐鼎反叛。"
    },
    heart_mist: {
      id: "heart_mist",
      name: "紅塵鎖情迷陣",
      costMoney: 600,
      costDust: 2,
      color: "#F687B3",
      expPct: 0,
      atkPct: 0,
      dualPct: 16,
      lvupAdd: 0,
      deathSub: 0,
      alchemySucc: 0,
      stealthCaught: 0.60,
      desc: "重重緋霧遮蔽洞天：雙修效率 +16%，撞破修羅場機率驟降 60%，穩固後院與爐鼎順從。"
    },
    soul_clarity: {
      id: "soul_clarity",
      name: "青蓮靜心清魂陣",
      costMoney: 550,
      costDust: 2,
      color: "#F6DF87",
      expPct: 0,
      atkPct: 0,
      dualPct: 0,
      lvupAdd: 5,
      deathSub: 0,
      alchemySucc: 6,
      monthlyHdSub: 5,
      desc: "蓮香入骨清明靈台：突破率 +5%、煉丹成功率 +6%，且每月自動滌除心魔 -5。"
    }
  };

  app.ABODE_ARRAY_COMBOS = {
    "five_elements+thunder_ward": { name: "雷火聚靈大陣", atkPct: 6, expPct: 8, desc: "合陣共鳴：總武力額外 +6%、每日修煉額外 +8%！" },
    "five_elements+heart_mist":   { name: "靈泉歡喜大陣", dualPct: 10, expPct: 8, desc: "合陣共鳴：雙修效率額外 +10%、每日修煉額外 +8%！" },
    "five_elements+soul_clarity": { name: "太極養道大陣", lvupAdd: 4, alchemyDouble: 6, desc: "合陣共鳴：突破率額外 +4%、煉丹雙丹暴擊 +6%！" },
    "heart_mist+thunder_ward":    { name: "鎮魂護嬌大陣", atkPct: 6, dualPct: 8, raidDefPct: 20, desc: "合陣共鳴：武力 +6%、雙修 +8%，並強勢鎮壓山門外患與叛亂！" },
    "soul_clarity+thunder_ward":  { name: "九霄淨世雷陣", deathSub: 6, monthlyHdSub: 3, desc: "合陣共鳴：渡劫死亡率再降 -6%、每月額外滌除心魔 -3！" },
    "heart_mist+soul_clarity":    { name: "紅塵無垢大陣", dualPct: 10, monthlyHarmony: 3, desc: "合陣共鳴：雙修效率額外 +10%、後宮和睦度每月自動 +3！" }
  };

  // v37: Ancient Relic 3-Piece Artifact Sets (上古法寶套裝羈絆 2件／3件)
  app.ARTIFACT_SETS = {
    qinglian: {
      id: "qinglian",
      shortName: "青蓮",
      name: "青蓮淨世套裝",
      color: "#68D391",
      p2: { expPct: 15, lvupAdd: 4 },
      p3: { expPct: 26, lvupAdd: 8, deathSub: 12, duelHealPct: 0.08 },
      desc2: "2件：修煉 +15% · 突破 +4%",
      desc3: "3件：修煉 +26% · 突破 +8% · 渡劫死亡 -12% · 鬥法每合青蓮回氣 8%"
    },
    taixu_sword: {
      id: "taixu_sword",
      shortName: "太虛劍尊",
      name: "太虛劍尊套裝",
      color: "#90CDF4",
      p2: { atkPct: 16 },
      p3: { atkPct: 30, duelDmgPct: 15 },
      desc2: "2件：總武力 +16%",
      desc3: "3件：總武力 +30% · 策略鬥法所有劍招與絕學傷害 +15%"
    },
    hongchen: {
      id: "hongchen",
      shortName: "紅塵合歡",
      name: "紅塵合歡套裝",
      color: "#F687B3",
      p2: { dualPct: 20 },
      p3: { dualPct: 42, groupDualBonus: 15 },
      desc2: "2件：雙修效率 +20%",
      desc3: "3件：雙修效率 +42% · 多人共修額外收益 +15%"
    },
    longfeng: {
      id: "longfeng",
      shortName: "太古龍鳳",
      name: "太古龍鳳套裝",
      color: "#F6AD55",
      p2: { atkPct: 12, expPct: 12 },
      p3: { atkPct: 22, expPct: 22, realmCoreAdd: 0.10 },
      desc2: "2件：武力 +12% · 修煉 +12%",
      desc3: "3件：武力 +22% · 修煉 +22% · 秘境核心破禁成功率 +10%"
    }
  };

  // v37: Post-Ascension Upper-Realm Nine-Heavens Secret Realms (太虛仙域 · 九重天仙境探秘)
  app.IMMORTAL_REALMS = [
    {
      id: "jade_pool_ruin",
      name: "瑤池太古仙墟",
      costMerit: 80,
      color: "#68D391",
      preferredSet: "qinglian",
      desc: "上古瑤池崩裂遺跡，仙霧繚繞間藏有青蓮天階仙寶、純粹陽氣與淬煉仙體之太乙玉露！"
    },
    {
      id: "star_river_vault",
      name: "九天星河劍庫",
      costMerit: 120,
      color: "#90CDF4",
      preferredSet: "taixu_sword",
      desc: "群仙劍塚懸浮於無垠星河！可與鎮庫古劍仙尊三合問劍，奪得天階通靈套裝重寶與海量仙功！"
    },
    {
      id: "primordial_chaos_sea",
      name: "混沌鴻蒙仙海",
      costMerit: 160,
      color: "#D6BCFA",
      preferredSet: "longfeng",
      desc: "九重天最深處的鴻蒙本源海！可攜上界仙侶共修不朽仙緣，或凝練傳承仙印大幅福澤凡塵血脈！"
    }
  ];

  // v38/v47: Cave Abode Spirit Beast Taming Park (6 Spirit Beasts with Bloodline Atavism & Tactical Duel Combat Skills)
  app.SPIRIT_BEASTS = [
    {
      id: "fox",
      name: "九尾靈狐",
      atavismTitle: "九尾天狐真血",
      portraitKey: "beast_fox",
      color: "#F687B3",
      costMoney: 680,
      minRealm: 0,
      baseDualPct: 14, perLvDualPct: 6,
      combatSkill: { kind: "fox_charm", name: "九尾惑心幻陣", desc: "幻霧攝魂重擊敵方並令敵本回合攻勢驟減 65%" },
      monthlyLoot: "每月初出巡採集紅塵奇珍，有機率帶回送子靈香或靈石 +240",
      desc: "通靈雪狐擅魅惑紅塵：雙修效率 +14%（每階 +6%），常伴洞府提升後宮和睦與艷名。"
    },
    {
      id: "turtle",
      name: "玄武鎮海龜",
      atavismTitle: "太古玄武神甲",
      portraitKey: "beast_turtle",
      color: "#68D391",
      costMoney: 720,
      minRealm: 0,
      baseAtkPct: 6, perLvAtkPct: 4,
      baseDeathSub: 6, perLvDeathSub: 3,
      combatSkill: { kind: "turtle_aegis", name: "玄武玄甲鎮世", desc: "玄甲護體減免 80% 敵襲、反震六成真傷並回復 12% 氣血" },
      monthlyLoot: "每月初凝結玄武甘露，自動產出還春丹 ×1 與器魂石 ×1",
      desc: "上古護山玄龜：主角總武力 +6%（每階 +4%）、渡劫致死率 -6%（每階 -3%），穩固山門。"
    },
    {
      id: "crow",
      name: "三足太陽金烏",
      atavismTitle: "扶桑十日金烏",
      portraitKey: "beast_crow",
      color: "#F6AD55",
      costMoney: 880,
      minRealm: 1,
      baseAtkPct: 8, perLvAtkPct: 4,
      baseAlcDouble: 10, perLvAlcDouble: 4,
      combatSkill: { kind: "crow_inferno", name: "太陽真火焚天", desc: "降下焚天金焰貫穿敵防造成高額爆發真傷並削弱反擊" },
      monthlyLoot: "每月初引太陽真火淬丹，產出當階靈草 ×2 與純粹陽氣 +1",
      desc: "焚天金烏真火助煉丹：煉丹雙丹暴擊 +10%（每階 +4%）、總武力 +8%（每階 +4%）。"
    },
    {
      id: "marten",
      name: "尋寶紫金貂",
      atavismTitle: "吞寶紫金天貂",
      portraitKey: "beast_marten",
      color: "#D6BCFA",
      costMoney: 620,
      minRealm: 0,
      baseSellPct: 6, perLvSellPct: 3,
      combatSkill: { kind: "marten_plunder", name: "紫金破空掠寶", desc: "迅影暴擊對手同時當場自其儲物戒奪走一筆靈石" },
      monthlyLoot: "每月初鑽穴尋寶，必帶回靈石 +320×階位 與 器魂石 +2×階位",
      desc: "天生嗅財奇獸：九州商會售出溢價 +6%（每階 +3%），每月穩定尋回海量靈石與器魂石。"
    },
    {
      id: "crane",
      name: "霜翼仙鶴",
      atavismTitle: "九霄太清仙鶴",
      portraitKey: "beast_crane",
      color: "#90CDF4",
      costMoney: 700,
      minRealm: 0,
      baseExpPct: 10, perLvExpPct: 5,
      baseLvupAdd: 3, perLvLvupAdd: 2,
      combatSkill: { kind: "crane_grace", name: "霜翼仙露淨世", desc: "凌霄灑落仙露回復 28% 氣血、滌除經脈暗傷並寒羽破敵" },
      monthlyLoot: "每月初凌霄採露，贈主角突破感悟 +1% 與當階靈草 ×2",
      desc: "仙山靈鶴導引清氣：每日修煉靈氣 +10%（每階 +5%）、突破機率 +3%（每階 +2%）。"
    },
    {
      id: "qilin",
      name: "赤炎祥瑞麒麟",
      atavismTitle: "鴻蒙焚天瑞麟",
      portraitKey: "beast_qilin",
      color: "#FC8181",
      costMoney: 1100,
      minRealm: 2,
      baseAtkPct: 6, perLvAtkPct: 3,
      baseExpPct: 6, perLvExpPct: 3,
      baseRealmCore: 0.06, perLvRealmCore: 0.03,
      monthlyHdSub: 3,
      combatSkill: { kind: "qilin_wrath", name: "赤炎麒麟踏虛", desc: "瑞獸焚天踏碎虛空造成極致爆發、護體減傷並回血 14%" },
      monthlyLoot: "每月初踏雲尋瑞，有機率帶回「上古秘鑰」×1 或高階鑄劍靈材，並滌除心魔 -3",
      desc: "萬獸瑞主（金丹期解鎖）：秘境核心成功率 +6%（每階 +3%）、武力與修煉雙升並鎮壓心魔。"
    }
  ];

  // v38: Kyushu Dao-Path Grandmaster Title Certifications (九州多元道途宗師認證)
  app.DAO_CERTIFICATIONS = {
    alchemy: {
      id: "alchemy",
      name: "丹道宗師途",
      color: "#68D391",
      tiers: [
        { lv: 1, title: "靈丹妙手", needText: "洞府累計煉丹 ≥ 5 枚",  rewardMoney: 500,  alcDouble: 6,  expPct: 5  },
        { lv: 2, title: "九轉丹宗", needText: "洞府累計煉丹 ≥ 20 枚", rewardMoney: 1500, alcDouble: 12, expPct: 10 },
        { lv: 3, title: "一代丹聖", needText: "洞府累計煉丹 ≥ 50 枚", rewardMoney: 3500, alcDouble: 20, expPct: 18 }
      ]
    },
    forge: {
      id: "forge",
      name: "天工器師途",
      color: "#90CDF4",
      tiers: [
        { lv: 1, title: "鑄器巧匠", needText: "累計鑄器 ≥ 2 或 靈紋法寶 ≥ 1", rewardMoney: 500,  atkPct: 5  },
        { lv: 2, title: "煉器宗師", needText: "累計鑄器 ≥ 6 或 靈紋法寶 ≥ 3", rewardMoney: 1600, atkPct: 12 },
        { lv: 3, title: "神兵天工", needText: "累計鑄器 ≥ 12 或 靈紋法寶 ≥ 5", rewardMoney: 3800, atkPct: 20 }
      ]
    },
    merchant: {
      id: "merchant",
      name: "九州商聖途",
      color: "#F6DF87",
      tiers: [
        { lv: 1, title: "坊市大賈", needText: "持有靈石 ≥ 3,000",               rewardMoney: 600,  sellPct: 5,  veinPct: 15 },
        { lv: 2, title: "靈脈豪商", needText: "持有靈石 ≥ 15,000 或 執掌靈脈 ≥ 1", rewardMoney: 1800, sellPct: 10, veinPct: 30 },
        { lv: 3, title: "九州首富", needText: "持有靈石 ≥ 50,000 或 執掌靈脈 ≥ 3", rewardMoney: 4200, sellPct: 18, veinPct: 50 }
      ]
    },
    romance: {
      id: "romance",
      name: "合歡情聖途",
      color: "#F687B3",
      tiers: [
        { lv: 1, title: "紅塵知音", needText: "累計雙修 ≥ 3 次且紅心知己 ≥ 2 人",    rewardMoney: 500,  dualPct: 10 },
        { lv: 2, title: "傾城花主", needText: "累計雙修 ≥ 12 次且冊立側君或情劫圓滿", rewardMoney: 1500, dualPct: 22 },
        { lv: 3, title: "萬花情聖", needText: "累計雙修 ≥ 25 次且正室側君合計 ≥ 2",  rewardMoney: 3500, dualPct: 36 }
      ]
    }
  };

  // v38: Custom Sect Three-Hall Dispatch Definitions (自創宗門三堂外派執事)
  app.CUSTOM_SECT_HALLS = {
    tradeHall: { id: "tradeHall", name: "商貿外堂", color: "#F6DF87", desc: "每名派駐長老／弟子每月 1 日上繳 420 靈石，並有機率採購鑄劍靈材。" },
    scoutHall: { id: "scoutHall", name: "探秘暗堂", color: "#90CDF4", desc: "每名派駐成員每月尋獲器魂石 +2，高機率發掘高階法寶或「上古秘鑰」！ " },
    craftHall: { id: "craftHall", name: "丹器內堂", color: "#68D391", desc: "每名派駐成員每月煉製當階靈草 ×2 與還春丹／破境丹藥供宗主調用。" }
  };

  // v39: Multi-Run Reincarnation Talent Tree (多周目輪迴道果天賦樹 · 跨存檔自由洗點)
  app.REINCARNATION_TALENTS = [
    {
      id: "dao_qi",
      name: "太初靈氣脈",
      maxLv: 3,
      color: "#68D391",
      expPctPerLv: 12,
      desc: "每級永久提升主角每日修煉靈氣 +12%（即時於當世與來世生效）。"
    },
    {
      id: "sword_bone",
      name: "劍骨天成",
      maxLv: 3,
      color: "#90CDF4",
      atkPctPerLv: 10,
      desc: "每級永久提升主角總武力上限 +10%（鬥法、秘境與奪脈全面受惠）。"
    },
    {
      id: "peach_fate",
      name: "百世桃花緣",
      maxLv: 3,
      color: "#F687B3",
      dualPctPerLv: 12,
      startYangPerLv: 2,
      desc: "每級雙修效率永久 +12%，新開輪迴初始額外獲贈純粹陽氣 +2。"
    },
    {
      id: "wealth_star",
      name: "聚寶福星",
      maxLv: 3,
      color: "#F6DF87",
      sellPctPerLv: 4,
      startMoneyPerLv: 1200,
      desc: "每級九州商會售出溢價 +4%，新開輪迴開局自帶 1200 靈石本金。"
    },
    {
      id: "trib_shield",
      name: "渡劫護道心",
      maxLv: 3,
      color: "#F6AD55",
      lvupAddPerLv: 3,
      deathSubPerLv: 4,
      desc: "每級永久突破率 +3%、渡劫致死率 -4%，護航衝刺飛昇。"
    },
    {
      id: "relic_heir",
      name: "古寶秘鑰傳承",
      maxLv: 3,
      color: "#D6BCFA",
      realmCorePerLv: 0.04,
      startKeysPerLv: 1,
      startDustPerLv: 3,
      desc: "每級秘境核心破禁成功率 +4%，新開輪迴開局自帶上古秘鑰 +1 與器魂石 +3。"
    }
  ];

  // v39: Kyushu Great-Era Ancient Forbidden Domain Crisis Scenarios (九州大勢 · 上古禁地限時現世)
  app.ANCIENT_DOMAIN_CRISES = [
    {
      id: "god_sword_abyss",
      name: "太古神魔葬劍淵",
      bannerKey: "sword_ruins",
      preferredSet: "taixu_sword",
      body: "九天裂雷！九州大勢激盪竟震開了塵封十萬年的「太古神魔葬劍淵」，萬道劍氣破土而出直沖雲霄！十宗強者與魔域魔將皆蜂擁而至，主殿更封存著太古劍尊遺留的通靈套裝重寶！"
    },
    {
      id: "nine_nether_tower",
      name: "九幽玄火鎮仙塔",
      bannerKey: "chaos_void",
      preferredSet: "longfeng",
      body: "地脈震顫，一座通體漆黑流轉紫金鴻蒙火紋的「九幽玄火鎮仙塔」自虛空降臨九州！塔中既有致命玄火大陣，也藏著足以改寫宗門氣運的上古秘鑰與龍鳳通靈重器！"
    },
    {
      id: "red_dust_mausoleum",
      name: "萬古紅塵仙帝陵",
      bannerKey: "frost_realm",
      preferredSet: "hongchen",
      body: "緋色靈霞覆蓋千里！傳說中以情證道的上古仙帝行宮「萬古紅塵仙帝陵」於玄冰瑤池深處重現人間，唯道心契合之摯愛攜手方能以陰陽真元開啟最深處的情緣秘殿！"
    }
  ];

  // v48 System 1: World Fated Prodigies / Chosen-One Rivals (當世氣運之子 · 天命對手)
  app.FATED_PRODIGY_ARCHETYPES = {
    rebirth_sword: {
      id: "rebirth_sword",
      title: "劍尊轉世",
      color: "#90CDF4",
      preferredSects: [4, 1],
      rumorVerb: "於古劍冢斬殺守陣妖王奪得上古劍訣殘卷",
      desc: "身懷前世劍道記憶的冷峻天驕，破境如破竹、同階劍鋒銳不可當。"
    },
    ancient_alchemy: {
      id: "ancient_alchemy",
      title: "丹帝重修",
      color: "#68D391",
      preferredSects: [2, 8],
      rumorVerb: "在萬藥谷深處採獲千年奇藥並煉出五色丹紋極品仙丹",
      desc: "識海藏有上古丹經的儒雅奇才，財富與靈藥源源不絕，各大宗門爭相拉攏。"
    },
    star_emperor: {
      id: "star_emperor",
      title: "紫微帝命",
      color: "#F6DF87",
      preferredSects: [5, 6, 3],
      rumorVerb: "夜觀星軌算中秘境開合先機，捷足先登捲走星辰古寶",
      desc: "天生紫微星命、氣運加身的絕世俊傑，逢凶化吉、所到之處奇緣自來。"
    },
    abyss_heir: {
      id: "abyss_heir",
      title: "魔尊遺脈",
      color: "#FC8181",
      preferredSects: [20, 0, 7],
      rumorVerb: "於幽冥血裂谷生吞太古異獸精血，魔威震動方圓千里",
      desc: "覺醒上古魔神血脈的桀驁妖孽，行事殺伐果決，與正道天驕針鋒相對。"
    }
  };

  // v48 System 2: Awakened Artifact Spirits for +5 Spirit-Marked Worn Artifacts (法寶器靈覺醒)
  app.ARTIFACT_SPIRITS = {
    crimson_blade: {
      id: "crimson_blade",
      name: "赤霄劍靈",
      color: "#FC8181",
      duelDmgPct: 14,
      duelTrueDmg: 0.08,
      desc: "策略鬥法全招傷害 +14%，每回合額外附帶敵方最大氣血 8% 之赤霄穿刺劍芒。"
    },
    jade_lotus: {
      id: "jade_lotus",
      name: "青蓮寶靈",
      color: "#68D391",
      duelHealPct: 0.07,
      duelGuardPct: 10,
      desc: "策略鬥法每回合自動回復 7% 最大氣血，並常駐減免 10% 敵方傷害。"
    },
    void_mirror: {
      id: "void_mirror",
      name: "太虛鏡靈",
      color: "#D6BCFA",
      duelReflectPct: 0.18,
      lvupAdd: 3,
      desc: "策略鬥法自動反震敵方 18% 攻擊傷害，且常駐提升主角突破機率 +3%。"
    },
    gold_cauldron: {
      id: "gold_cauldron",
      name: "九轉鼎靈",
      color: "#F6AD55",
      alcDouble: 8,
      duelGuardPct: 12,
      desc: "洞府煉丹雙丹率 +8%，策略鬥法受擊減傷 12% 並穩固真元。"
    },
    star_compass: {
      id: "star_compass",
      name: "星衍盤靈",
      color: "#90CDF4",
      expPct: 10,
      duelCounterPct: 18,
      desc: "每日自然修煉靈氣 +10%，策略鬥法招式相剋時傷害額外 +18%。"
    },
    peach_bell: {
      id: "peach_bell",
      name: "合歡鈴靈",
      color: "#F687B3",
      dualPct: 12,
      duelRound1Debuff: 20,
      desc: "全體雙修靈氣轉化效率 +12%，策略鬥法首回合攝魂干擾令敵傷害 -20%。"
    }
  };

  // v48 System 3: Cross-Sect Trade Route Monthly Cargo Specialties (跨宗靈石商路特產收益)
  app.SECT_TRADE_SPECIALTIES = {
    0:  { gold: 380, bonusDesc: "靈石 +380 · 有機率進貢純粹陽氣 +1", kind: "yang" },
    1:  { gold: 420, bonusDesc: "靈石 +420 · 突破感悟 +1%", kind: "lvup" },
    2:  { gold: 340, bonusDesc: "靈石 +340 · 當階靈草 ×2 · 還春丹 ×1", kind: "herb" },
    3:  { gold: 390, bonusDesc: "靈石 +390 · 心魔淨化 -2 · 後院和諧 +2", kind: "harmony" },
    4:  { gold: 360, bonusDesc: "靈石 +360 · 鑄劍靈材 ×1 · 器魂石 +1", kind: "ore" },
    5:  { gold: 380, bonusDesc: "靈石 +380 · 器魂石 +2（有機率獲上古秘鑰）", kind: "dust" },
    6:  { gold: 370, bonusDesc: "靈石 +370 · 滌除心魔 -4 · 護劫辟雷 +1%", kind: "buddha" },
    7:  { gold: 350, bonusDesc: "靈石 +350 · 當階靈草 ×2 · 器魂石 +1", kind: "beast_mat" },
    8:  { gold: 540, bonusDesc: "靈石 +540（世家金脈暴利商道）", kind: "gold_heavy" },
    20: { gold: 480, bonusDesc: "靈石 +480 · 器魂石 +2（黑市血脈貨源）", kind: "demon_cargo" }
  };

  // v49 System 2: Kyushu Heavenly Flames Registry (九州天地異火榜 · 收服、溫養與雙火融合)
  app.HEAVENLY_FLAMES = [
    {
      id: "azure_lotus_fire",
      rank: 6,
      name: "青蓮地心火",
      color: "#68D391",
      minRealm: 1,
      huntCost: 600,
      baseRate: 0.64,
      expPct: 6, perLvExpPct: 3,
      atkPct: 4, perLvAtkPct: 2,
      alcDouble: 8, perLvAlcDouble: 4,
      lvupAdd: 0, perLvLvupAdd: 0,
      deathSub: 0, perLvDeathSub: 0,
      dualPct: 0, perLvDualPct: 0,
      monthlyHdSub: 1,
      duelProcName: "青蓮焚星焰",
      duelProcBonus: 0.14,
      originPlace: "十萬大山火山地脈深淵",
      desc: "生於大地火脈十萬載之青蓮神火：大幅提升洞府煉丹雙丹率與日常吐納，入門即可嘗試收服。"
    },
    {
      id: "cold_bone_fire",
      rank: 5,
      name: "骨靈冷火",
      color: "#90CDF4",
      minRealm: 2,
      huntCost: 1100,
      baseRate: 0.56,
      expPct: 4, perLvExpPct: 2,
      atkPct: 8, perLvAtkPct: 3,
      alcDouble: 12, perLvAlcDouble: 5,
      lvupAdd: 2, perLvLvupAdd: 1,
      deathSub: 0, perLvDeathSub: 0,
      dualPct: 0, perLvDualPct: 0,
      monthlyHdSub: 2,
      duelProcName: "玄冰骨焰裂",
      duelProcBonus: 0.18,
      originPlace: "星機極北寒潭幽骨崖",
      desc: "極寒與極熱並存之森白異火：煉丹雙丹率與破境悟性齊飛，鬥法中可冰封並焚灼敵方真元。"
    },
    {
      id: "fallen_heart_fire",
      rank: 4,
      name: "隕落心炎",
      color: "#F6AD55",
      minRealm: 2,
      huntCost: 1350,
      baseRate: 0.52,
      expPct: 12, perLvExpPct: 5,
      atkPct: 5, perLvAtkPct: 2,
      alcDouble: 6, perLvAlcDouble: 3,
      lvupAdd: 1, perLvLvupAdd: 1,
      deathSub: 0, perLvDeathSub: 0,
      dualPct: 8, perLvDualPct: 3,
      monthlyHdSub: 3,
      duelProcName: "心火煉魂燒",
      duelProcBonus: 0.16,
      originPlace: "太虛古塔鎮火地宮",
      desc: "號稱修煉外掛之無形心火：日夜自體內自動淬煉靈氣與雙修效率，並持續焚除雜念心魔。"
    },
    {
      id: "three_thousand_star_fire",
      rank: 3,
      name: "三千焱炎火",
      color: "#D6BCFA",
      minRealm: 3,
      huntCost: 2200,
      baseRate: 0.46,
      expPct: 9, perLvExpPct: 4,
      atkPct: 11, perLvAtkPct: 4,
      alcDouble: 8, perLvAlcDouble: 3,
      lvupAdd: 2, perLvLvupAdd: 1,
      deathSub: 4, perLvDeathSub: 2,
      dualPct: 0, perLvDualPct: 0,
      monthlyHdSub: 2,
      duelProcName: "星海焱雷墜",
      duelProcBonus: 0.22,
      originPlace: "星海秘境紫微碎星帶",
      desc: "成形於域外星辰之紫黑星火：賦予強橫護體星芒以減免渡劫致死風險，戰力與靈氣兼備。"
    },
    {
      id: "purifying_lotus_fire",
      rank: 2,
      name: "淨蓮妖火",
      color: "#F687B3",
      minRealm: 4,
      huntCost: 3400,
      baseRate: 0.40,
      expPct: 10, perLvExpPct: 4,
      atkPct: 14, perLvAtkPct: 5,
      alcDouble: 16, perLvAlcDouble: 6,
      lvupAdd: 3, perLvLvupAdd: 1,
      deathSub: 3, perLvDeathSub: 1,
      dualPct: 12, perLvDualPct: 4,
      monthlyHdSub: 4,
      duelProcName: "淨蓮夢魘焚",
      duelProcBonus: 0.26,
      originPlace: "古修紅塵妖蓮殘界",
      desc: "淨化世間萬物之乳白妖蓮神火：極致強化煉丹、雙修與鬥法爆發，每月大幅滌淨心魔。"
    },
    {
      id: "void_devour_fire",
      rank: 1,
      name: "虛無吞炎",
      color: "#FC8181",
      minRealm: 5,
      huntCost: 5200,
      baseRate: 0.34,
      expPct: 15, perLvExpPct: 5,
      atkPct: 18, perLvAtkPct: 6,
      alcDouble: 12, perLvAlcDouble: 4,
      lvupAdd: 4, perLvLvupAdd: 2,
      deathSub: 6, perLvDeathSub: 2,
      dualPct: 6, perLvDualPct: 2,
      monthlyHdSub: 4,
      duelProcName: "虛無黑炎噬",
      duelProcBonus: 0.30,
      originPlace: "太古虛空裂縫盡頭",
      desc: "九州異火榜首之太古黑炎：吞天噬地、無物不焚，為化神渡劫衝擊飛昇之至高神火。"
    }
  ];

  // v49 System 3: Sect Inheritance Art Polarity Matrix (宗門傳承絕學陰陽正邪屬性 · 功法相沖與萬法歸一)
  app.SECT_ART_POLARITIES = {
    art_lingxiao: { polarity: "yang_order", label: "玄門正陽" },
    art_yaowang:  { polarity: "yang_order", label: "玄門正陽" },
    art_wanjian:  { polarity: "yang_order", label: "剛烈正劍" },
    art_xingji:   { polarity: "yang_order", label: "清正星軌" },
    art_buddha:   { polarity: "yang_order", label: "佛門大悲" },
    art_hehuan:   { polarity: "yin_chaos",  label: "合歡陰柔" },
    art_miaoyin:  { polarity: "yin_chaos",  label: "紅塵惑音" },
    art_beast:    { polarity: "yin_chaos",  label: "蠻荒煞契" },
    art_demon:    { polarity: "yin_chaos",  label: "血淵魔道" },
    art_clan:     { polarity: "neutral",    label: "中正世家" },
    art_rogue:    { polarity: "neutral",    label: "自在無拘" }
  };

  // v49 System 4: Adult Heir Awakened Bloodline Talents (成年愛子血脈天賦覺醒)
  app.HEIR_TALENTS = {
    sword_prodigy: {
      id: "sword_prodigy",
      name: "天生劍胎",
      color: "#90CDF4",
      atkPct: 20,
      expPct: 8,
      tourneyAdd: 14,
      desc: "愛子覺醒無雙劍骨：武力上限永久 +20%，九州青年大比勝算大增。"
    },
    alchemy_sage: {
      id: "alchemy_sage",
      name: "藥靈道體",
      color: "#68D391",
      atkPct: 6,
      expPct: 16,
      tourneyAdd: 8,
      desc: "愛子天生親和百草丹火：修煉靈氣 +16%，歸寧探親時必獻珍稀丹藥與高階靈草。"
    },
    jade_charm: {
      id: "jade_charm",
      name: "絕世靈姿",
      color: "#F687B3",
      atkPct: 10,
      expPct: 14,
      tourneyAdd: 10,
      desc: "愛子承繼風華絕代之貌：容貌悟性出眾，極受各大宗門青年俊傑仰慕。"
    },
    star_oracle: {
      id: "star_oracle",
      name: "紫微星眸",
      color: "#F6DF87",
      atkPct: 12,
      expPct: 18,
      tourneyAdd: 12,
      desc: "愛子目蘊星圖推演天機：破境敏捷、修煉 +18%，歸寧常帶回器魂石與秘境線索。"
    },
    dragon_blood: {
      id: "dragon_blood",
      name: "太古龍魄",
      color: "#FC8181",
      atkPct: 24,
      expPct: 12,
      tourneyAdd: 16,
      desc: "愛子血脈返祖蘊含真龍威壓：武力 +24% 且在大比面對氣運之子時氣勢不落半分。"
    }
  };

  // v50 System 1: Second Soul Avatar / One Qi Three Purities (本命身外化身 · 一氣化三清)
  app.AVATAR_TIERS = {
    1: { tier: 1, name: "一階 · 分神初成",   minRealm: 3, money: 1800, dust: 6,  yang: 2, expPct: 12, atkPct: 8,  duelDmgPct: 0.08, duelGuardPct: 5,  forageGold: 380 },
    2: { tier: 2, name: "二階 · 金身傀儡",   minRealm: 5, money: 3800, dust: 12, yang: 4, expPct: 20, atkPct: 14, duelDmgPct: 0.14, duelGuardPct: 8,  forageGold: 680 },
    3: { tier: 3, name: "三階 · 一氣化三清", minRealm: 7, money: 7500, dust: 20, yang: 6, expPct: 30, atkPct: 22, duelDmgPct: 0.22, duelGuardPct: 12, forageGold: 1120 }
  };

  app.AVATAR_TASKS = [
    { id: "cultivate",  name: "閉關代修吐納", color: "#68D391", desc: "化身留駐靈脈代本體吐納：常駐每日靈氣大幅提升，每月初額外反哺突破感悟 +1%。" },
    { id: "forage",     name: "四海遊歷尋寶", color: "#F6DF87", desc: "化身獨自踏遍九州秘境：每月初帶回高額靈石、器魂石與靈草，高機率尋獲上古秘鑰。" },
    { id: "vein_guard", name: "鎮守靈脈護法", color: "#90CDF4", desc: "化身坐鎮山門與靈脈：常駐總武力大幅強化，大幅提高護山大陣攻防勝率並增益靈脈收益。" },
    { id: "companion",  name: "分身伴侶巡情", color: "#F687B3", desc: "化身代本體傳信問候散落各宗之摯愛：每月維繫多方情誼、提升後院和諧並滌淨心魔。" }
  ];

  // v50 System 2: Kyushu Spirit Codex Milestones (九州靈物志 · 全圖鑑里程碑加成)
  app.SPIRIT_CODEX_MILESTONES = [
    { tier: 1, need: 4,  title: "初窺靈物",     color: "#90CDF4", atkPct: 4,  expPct: 4,  lvupAdd: 0, deathSub: 0, dualPct: 0,  desc: "總武力 +4% · 每日靈氣 +4%" },
    { tier: 2, need: 8,  title: "博覽九州",     color: "#68D391", atkPct: 8,  expPct: 8,  lvupAdd: 2, deathSub: 0, dualPct: 0,  desc: "總武力 +8% · 每日靈氣 +8% · 突破 +2%" },
    { tier: 3, need: 14, title: "奇珍宗師",     color: "#F6DF87", atkPct: 14, expPct: 14, lvupAdd: 3, deathSub: 0, dualPct: 8,  desc: "總武力 +14% · 每日靈氣 +14% · 突破 +3% · 雙修 +8%" },
    { tier: 4, need: 20, title: "萬物圖錄之主", color: "#F687B3", atkPct: 22, expPct: 20, lvupAdd: 5, deathSub: 4, dualPct: 14, desc: "總武力 +22% · 每日靈氣 +20% · 突破 +5% · 渡劫致死 -4% · 雙修 +14%" }
  ];

  // v50 System 3: Initial Kyushu Sect Territory Map (九州宗門領土靈脈版圖初始分配)
  app.SECT_TERRITORY_INIT = {
    0: 3, 1: 4, 2: 3, 3: 3, 4: 4, 5: 3, 6: 3, 7: 3, 8: 3, 20: 4
  };

  // v51 System 1: Craftable Tactical Duel Talismans (仙家戰符繪製與鬥法靈符消耗)
  app.TALISMANS = [
    {
      id: "break_armor",
      name: "破甲天雷符",
      color: "#FC8181",
      costMoney: 180,
      costDust: 1,
      needHerb: true,
      desc: "鬥法中祭出：召喚九霄破甲雷轟擊敵手，造成 1.95 倍無視防禦雷傷並打斷敵勢（我方受擊 -35%）。"
    },
    {
      id: "vajra_shield",
      name: "金剛不壞符",
      color: "#F6DF87",
      costMoney: 160,
      costDust: 1,
      needHerb: true,
      desc: "鬥法中祭出：展開佛門金剛光罩抵消本合 75% 敵方傷害，同時回復 22% 最大氣血並反震敵手。"
    },
    {
      id: "soul_bind",
      name: "攝魂定身符",
      color: "#D6BCFA",
      costMoney: 200,
      costDust: 1,
      needHerb: true,
      desc: "鬥法中祭出：以神識符文定住敵修三息，令對方本合攻勢徹底落空（我方 0 損傷）並造成 1.30 倍神識創傷。"
    },
    {
      id: "void_escape",
      name: "太虛血遁符",
      color: "#90CDF4",
      costMoney: 240,
      costDust: 2,
      needHerb: false,
      desc: "鬥法中祭出：撕裂虛空即刻保命血遁退場！免除戰敗暗傷、被擄與扣財懲罰，危局保命奇符。"
    }
  ];

  // v51 System 2: Kyushu Dao-Path Grand Salons (萬仙雅集 · 道途特邀私宴)
  app.DAO_SALONS = [
    {
      id: "sword_tea",
      name: "論劍聽雪茶會",
      color: "#90CDF4",
      costMoney: 450,
      targetSects: [4, 1, 5],
      desc: "專邀萬劍山、凌霄宗與當世天驕同品靈茶論劍：結識未曾謀面之高階劍修、全場好感提升、獲鑄劍靈材與修為感悟。"
    },
    {
      id: "alchemy_banquet",
      name: "丹道品茶評藥會",
      color: "#68D391",
      costMoney: 450,
      targetSects: [2, 5, 6],
      desc: "廣邀藥王谷、星機閣與大自在殿高人品評奇草丹經：結識高修丹師、獲高階靈草 ×2 與突破感悟 +3%。"
    },
    {
      id: "merchant_auction",
      name: "九州商聖私人密拍",
      color: "#F6DF87",
      costMoney: 450,
      targetSects: [8, 9, 0],
      desc: "邀世家大賈與四海名流共赴私密珍寶會：結識隱世宿老，並獲贈器魂石 +3 與高機率收購「上古秘鑰」或靈紋法寶！"
    },
    {
      id: "romance_pavilion",
      name: "紅塵絲竹風月雅集",
      color: "#F687B3",
      costMoney: 450,
      targetSects: [0, 3, 7, 20],
      desc: "邀合歡宗、妙音門與各方風華絕代之未婚俊傑聽曲飲釀：好感與心動雙升、後院和諧 +6，有機率賓客主動請求留府小住！"
    }
  ];

  // v51 System 3: Custom Sect Supreme Officers & Sect Wonders (自創仙宗護法長老與宗門奇觀)
  app.SECT_OFFICER_SEATS = {
    leftGuard:  { id: "leftGuard",  name: "左護法",     color: "#FC8181", atkPct: 6,  siegeAdd: 12, desc: "宗主總武力永久 +6% · 護山大陣攻防勝率 +12%" },
    rightGuard: { id: "rightGuard", name: "右護法",     color: "#90CDF4", expPct: 6,  campAdd: 15,  desc: "宗主每日修煉靈氣 +6% · 遠征奪脈戰力 +15%" },
    teachElder: { id: "teachElder", name: "傳功大長老", color: "#68D391", lvupAdd: 3, heirExpPct: 18, desc: "宗主突破率 +3% · 全洞府子孫與弟子修煉速度 +18%" }
  };

  app.SECT_WONDERS = [
    {
      id: "sword_monument",
      name: "萬古問劍碑",
      color: "#90CDF4",
      minTerr: 2,
      costMoney: 1800,
      costDust: 6,
      atkPct: 8,
      monthlyDust: 2,
      desc: "需本宗版圖 ≥ 2 脈：全宗與宗主總武力永久 +8%，每月初自劍碑聚靈產出器魂石 +2。"
    },
    {
      id: "alchemy_pagoda",
      name: "九重天丹閣",
      color: "#68D391",
      minTerr: 3,
      costMoney: 2400,
      costDust: 8,
      alcDouble: 10,
      monthlyHerbs: 2,
      desc: "需本宗版圖 ≥ 3 脈：洞府煉丹雙丹率永久 +10%，每月初丹閣進貢當階靈草 ×2。"
    },
    {
      id: "celestial_bridge",
      name: "通天飛仙台",
      color: "#F6DF87",
      minTerr: 4,
      costMoney: 3600,
      costDust: 12,
      lvupAdd: 4,
      deathSub: 6,
      desc: "需本宗版圖 ≥ 4 脈：宗主突破率永久 +4%、大境界渡劫致死率 -6%，助本宗代代飛升。"
    }
  ];

  // v52 System 2: Grand Dao-Partner Wedding Ceremony Scales (本命道侶合籍大典規格)
  app.WEDDING_SCALES = [
    {
      id: "quiet_abode",
      name: "清幽洞府雙修儀",
      color: "#F687B3",
      costMoney: 0,
      desc: "不擾俗世，於自家靈峰洞府焚香結契：後院和諧 +6、雙方突破感悟 +4%、收錄溫馨合籍記憶。"
    },
    {
      id: "sect_grand",
      name: "仙門張燈盛典",
      color: "#F6DF87",
      costMoney: 600,
      desc: "本宗與交好摯友齊聚賀喜：廣收門人紅封賀禮、破境丹藥與器魂石，若席間有偏執愛慕者更可能引爆搶親插曲！"
    },
    {
      id: "kyushu_banquet",
      name: "九州萬仙共賀大典",
      color: "#90CDF4",
      costMoney: 1800,
      desc: "遍發請柬邀全九州交好宗門遣使觀禮：狂攬十宗重金賀禮、上古秘鑰、純粹陽氣 +3 與通靈靈紋法寶，全九州好友好感齊升！"
    }
  ];

  // v52 System 3: Out-of-Body Divine Sense Scan Modes (元神出竅 · 千里神識掃描)
  app.DIVINE_SCAN_MODES = [
    {
      id: "sense_danger",
      name: "千里預警 · 窺破陰謀",
      color: "#FC8181",
      costMoney: 200,
      desc: "以元神神識覆蓋千里山河：開啟 90 日神識預警庇佑防範暗算、滌淨心魔 -5、道心意志 +3。"
    },
    {
      id: "sense_treasure",
      name: "靈眼探寶 · 鎖定奇珍",
      color: "#F6DF87",
      costMoney: 200,
      desc: "穿透地脈禁制鎖定荒野遺寶：必得「上古殘圖碎片」×1、器魂石 +3 與散落靈石 +400！"
    },
    {
      id: "sense_rescue",
      name: "萬里鎖魂 · 追蹤故人",
      color: "#90CDF4",
      costMoney: 200,
      desc: "若有故人遭擄受困，即時鎖定密室坐標令營救／脫逃機率暴增；若舉世太平則神識結識一位未知高階大能並提升好感！"
    }
  ];

  // v53 System 1: Nine-Nether Ghost Market Black-Market Goods (九幽鬼市黑拍禁藥奇寶)
  app.GHOST_MARKET_ITEMS = [
    {
      id: "disguise_pill",
      name: "易容幻形丹",
      color: "#90CDF4",
      costMoney: 420,
      desc: "九幽易容奇丹：即刻洗去九州通緝度 -35，並開啟 90 日「幻形隱匿」免遭九州通緝伏擊！"
    },
    {
      id: "nether_scroll",
      name: "九幽殘卷秘錄",
      color: "#D6BCFA",
      costMoney: 560,
      desc: "暗市密傳殘篇：必得「上古殘圖碎片」×1、「破甲天雷符」×2 與修為感悟 +12%（略增心魔 +2）。"
    },
    {
      id: "ghost_incense",
      name: "九幽魅骨合歡香",
      color: "#F687B3",
      costMoney: 520,
      desc: "秘閣禁香：汲得純粹陽氣 +2、隨機合歡秘藥 ×1、艷名聲望 +8，令雙修更添銷魂。"
    },
    {
      id: "ghost_coffin",
      name: "無名鬼棺賭匣",
      color: "#F6DF87",
      costMoney: 680,
      desc: "開棺賭運：80% 爆出高階靈紋法寶、上古秘鑰 ×2 或器魂石 +8；20% 觸發鬼煞反噬（心魔 +6、暗傷 6 日）。"
    }
  ];

  // v53 System 3: Immortal Realm Celestial Veins & Mythic Mounts (太虛仙域 · 上界仙脈與仙獸坐騎)
  app.IMMORTAL_VEINS = [
    {
      id: "jade_cloud_vein",
      name: "瑤池白雲仙脈",
      color: "#68D391",
      costMerit: 260,
      monthlyMerit: 80,
      expPct: 12,
      atkPct: 0,
      monthlyYang: 1,
      desc: "每月初匯聚仙功 +80、純粹陽氣 +1，且常駐提升每日修煉靈氣 +12%。"
    },
    {
      id: "astral_river_vein",
      name: "紫微星河靈脈",
      color: "#90CDF4",
      costMerit: 420,
      monthlyMerit: 130,
      expPct: 0,
      atkPct: 14,
      monthlyYang: 1,
      desc: "每月初匯聚仙功 +130、純粹陽氣 +1，且常駐提升總武力上限 +14%。"
    },
    {
      id: "chaos_origin_vein",
      name: "鴻蒙太初祖脈",
      color: "#F6DF87",
      costMerit: 680,
      monthlyMerit: 200,
      expPct: 15,
      atkPct: 16,
      monthlyYang: 2,
      desc: "上界至高祖脈：每月初仙功 +200、陽氣 +2，常駐武力 +16%、靈氣 +15%！"
    }
  ];

  app.IMMORTAL_MOUNTS = [
    {
      id: "azure_luan",
      name: "九天青鸞",
      color: "#68D391",
      costMerit: 220,
      costDust: 6,
      atkPct: 15,
      dualPct: 12,
      desc: "仙家瑞禽坐騎：總武力永久 +15%、仙域與凡塵雙修效率 +12%。"
    },
    {
      id: "white_qilin",
      name: "踏雲玉麒麟",
      color: "#90CDF4",
      costMerit: 380,
      costDust: 10,
      atkPct: 22,
      dualPct: 8,
      desc: "太古祥瑞坐騎：總武力永久 +22%、雙修 +8%，每月自動滌淨心魔 -5。"
    },
    {
      id: "golden_dragon",
      name: "五爪金龍",
      color: "#F6DF87",
      costMerit: 600,
      costDust: 16,
      atkPct: 32,
      dualPct: 15,
      desc: "九天帝王龍駕：總武力永久 +32%、雙修 +15%，威震四大仙庭！"
    }
  ];

  // v54 System 3: Ancient Remnant Soul Seizure Adversaries (上古殘魂奪舍死劫)
  app.SOUL_SEIZURE_SPIRITS = [
    {
      id: "blood_sea_elder",
      title: "血海魔尊殘魂",
      color: "#FC8181",
      powerBias: 1.08,
      intro: "一枚沾染乾涸魔血的太古骨戒陡然炸裂，一縷猩紅殘魂化作獰笑老魔虛影直衝你眉心泥丸宮：「好一副天生修道肉身！待本尊奪舍重活一世，必再掌血海！」"
    },
    {
      id: "taixu_sword_remnant",
      title: "太古劍尊殘念",
      color: "#90CDF4",
      powerBias: 1.00,
      intro: "斷劍秘匣中一道凌厲無匹的青鋒魂影驟然甦醒，化作白髮古劍修撲入你識海：「小輩根骨清奇，借你軀殼與靈根一用，他日吾必為你名揚九州！」"
    },
    {
      id: "nether_alchemy_sage",
      title: "九幽丹聖殘魂",
      color: "#D6BCFA",
      powerBias: 0.94,
      intro: "古丹爐底浮出一縷幽紫丹火化作枯槁魂靈，順著靈氣經脈逆湧識海：「區區晚輩也敢窺伺老夫藥鼎？正好以你神魂作引，成全老夫奪舍重生！」"
    }
  ];

  // v54 System 4: Heavenly Karma Deduction Modes (天機因果推演壇)
  app.KARMA_MODES = [
    {
      id: "snatch_fortune",
      name: "截胡氣運機緣",
      color: "#F6DF87",
      costMoney: 260,
      desc: "推算當世氣運之子即將墜崖或探洞拾得的秘寶坐標，搶先一步設局暗算或無聲偷天換日！"
    },
    {
      id: "divine_lifespan",
      name: "窺劫改命續壽",
      color: "#68D391",
      costMoney: 260,
      desc: "以天機盤推演紅塵劫數：提早化解 1 名仇敵暗算隱患、庇護摯愛，並換取延壽 +4 年與突破率 +5%！"
    }
  ];

  // v55 System 2: Abode Spirit Garden Active Planting Seeds (洞府靈藥仙田自主靈種)
  app.GARDEN_SEEDS = [
    {
      id: "azure_lotus_seed",
      name: "青蓮凝氣種",
      color: "#68D391",
      minGardenLv: 1,
      costMoney: 160,
      growDays: 30,
      sellGold: 420,
      desc: "30 日熟成：自採獲當前高階靈草 ×3 與靈氣 +8%；或趁坊市高價變現（靈氣枯竭年再 +40% 暴利）！"
    },
    {
      id: "pure_detox_seed",
      name: "九葉清毒芝",
      color: "#90CDF4",
      minGardenLv: 1,
      costMoney: 220,
      growDays: 30,
      sellGold: 540,
      desc: "30 日熟成：自採立清體內丹毒 -40、獲靈草 ×2 與器魂石 +2；亦適合枯竭年高價出售！"
    },
    {
      id: "dragon_blood_seed",
      name: "龍血破境果",
      color: "#F687B3",
      minGardenLv: 2,
      costMoney: 360,
      growDays: 45,
      sellGold: 860,
      desc: "需仙田 Lv.2 · 45 日熟成：自採獲本境突破丹 ×1、修為 +12% 與純粹陽氣 +1！"
    },
    {
      id: "immortal_peach_seed",
      name: "赤霞長生桃核",
      color: "#F6DF87",
      minGardenLv: 3,
      costMoney: 520,
      growDays: 60,
      sellGold: 1350,
      desc: "需仙田 Lv.3 · 60 日熟成：自採延壽 +8 年、器魂石 +4 與高階靈草 ×3；變現可得巨額靈石！"
    }
  ];

  // v55 System 3: Nine-Nether Shadow Assassin Tiers (暗網殺手榜 · 匿名買兇)
  app.ASSASSIN_TIERS = [
    {
      id: "silver_blade",
      name: "銀牌暗殺者 · 血影截傷",
      color: "#90CDF4",
      costMoney: 500,
      costDust: 0,
      lethal: false,
      desc: "耗 500 靈石：匿蹤重創目標（武力銳減、暗傷 20 日並掠回儲物靈石）；失手則 35% 敗露增通緝 +25 並結血仇。"
    },
    {
      id: "gold_reaper",
      name: "金牌絕殺老怪 · 一劍封喉",
      color: "#FC8181",
      costMoney: 1300,
      costDust: 3,
      lethal: true,
      desc: "耗 1300 靈石＋器魂石 ×3（或破甲符 ×1）：極高勝率當場暗殺目標伏誅並繳回其法寶靈石；極低機率敗露遭通緝 +40！"
    }
  ];

  // v56 System 2: Planar Caravan Barter Deals (萬界行商船隊 · 以物易物奇貨集)
  app.CARAVAN_DEALS = [
    {
      id: "ores_to_map",
      name: "靈材易殘圖秘匣",
      color: "#F6DF87",
      costDesc: "任意鑄劍靈材 ×3",
      desc: "將儲物戒中多餘鑄劍靈材折換「上古殘圖碎片」×1 與「器魂石」×3！"
    },
    {
      id: "herbs_to_yang",
      name: "百草凝陽清毒露",
      color: "#68D391",
      costDesc: "任意靈草 ×5",
      desc: "以 5 株靈草向行商丹師煉換「純粹陽氣」+2，並即刻滌淨體內丹毒 -25！"
    },
    {
      id: "equip_to_talisman",
      name: "閒寶換天階戰符箱",
      color: "#90CDF4",
      costDesc: "宇階以上閒置法寶 ×1",
      desc: "以 1 件未穿戴之宇階以上法寶換取「破甲天雷符」×2、「鎖魂陣符」×2 與「上古秘鑰」×1！"
    },
    {
      id: "dust_to_revive",
      name: "器魂換九轉還魂丹",
      color: "#F687B3",
      costDesc: "器魂石 ×8 ＋ 600 靈石",
      desc: "向行商秘閣定向換取稀世「九轉還魂丹」×1，救命回魂備無一失！"
    }
  ];

  // v56 System 4: Ancestral Clan Doctrines (家族祖祠 · 世代傳承開山家訓)
  app.CLAN_DOCTRINES = {
    sword_clan: {
      id: "sword_clan",
      name: "尚武劍脈家訓",
      color: "#90CDF4",
      atkPct: 10,
      tourneyAdd: 8,
      desc: "「劍出斷紅塵，以武鎮長生」：主角與全體血脈子嗣總武力永久 +10%，愛子大比勝率 +8%！"
    },
    alchemy_clan: {
      id: "alchemy_clan",
      name: "岐黃丹道家訓",
      color: "#68D391",
      alcDoublePct: 12,
      toxDecayAdd: 0.5,
      desc: "「懸壺煉九轉，百毒不侵身」：煉丹雙丹同出率永久 +12%，每日丹毒自然代謝翻倍加速！"
    },
    romance_clan: {
      id: "romance_clan",
      name: "紅塵合歡家訓",
      color: "#F687B3",
      dualPct: 15,
      harmonyAdd: 3,
      desc: "「情絲化大道，多子振宗門」：雙修靈氣轉化效率永久 +15%，每月初後院和諧自動 +3！"
    },
    merchant_clan: {
      id: "merchant_clan",
      name: "聚寶靈商家訓",
      color: "#F6DF87",
      shopDiscPct: 8,
      veinGoldPct: 20,
      desc: "「靈脈通九州，財侶法地兼」：全坊市採購再享 -8% 折讓，洞府聚靈仙脈日產靈石 +20%！"
    }
  };

  // v59 System 1: Tianbao Spirit Bank Era Futures (天寶靈莊 · 紀元商行期貨標的)
  app.SPIRIT_BANK_FUTURES = [
    {
      id: "dan_guild",
      name: "百草丹行期貨",
      color: "#68D391",
      bullEras: ["qi_drought", "spirit_tide"],
      bearEras: ["demon_tide"],
      bullHint: "靈氣枯竭／靈氣潮汐",
      bearHint: "魔潮湧動",
      desc: "看準【靈氣枯竭】或【百年靈氣潮汐】買入百草丹行期票，次月結算暴賺 +45%～+70%；遇【魔潮湧動】商道受阻則恐損 -18%～-28%！"
    },
    {
      id: "sword_forge",
      name: "萬劍兵閣期貨",
      color: "#90CDF4",
      bullEras: ["demon_tide", "void_rift"],
      bearEras: ["flower_banquet"],
      bullHint: "魔潮湧動／古域天裂",
      bearHint: "合歡花朝盛會",
      desc: "看準【魔潮湧動】或【古域天裂】押注軍資神兵期票，次月結算暴賺 +48%～+75%；若逢【花朝盛會】刀劍滯銷則恐承壓 -18%～-28%！"
    },
    {
      id: "silk_pavilion",
      name: "紅塵珍寶閣期貨",
      color: "#F687B3",
      bullEras: ["flower_banquet", "blood_moon"],
      bearEras: ["qi_drought"],
      bullHint: "花朝盛會／紅鸞血月",
      bearHint: "靈氣枯竭",
      desc: "看準【合歡花朝盛會】或【紅鸞血月】加倉紅塵奇珍期票，次月結算暴賺 +45%～+72%；若遇【靈氣枯竭】市氣緊縮則恐虧 -20%～-32%！"
    }
  ];

  // v59 System 2: Inter-Sect Alliance Joint Expedition Realms (跨宗聯盟 · 聯手共探太古界)
  app.ALLIANCE_REALMS = [
    {
      id: "primordial_palace",
      name: "太古仙墟 · 鎮魔主殿",
      color: "#F6DF87",
      desc: "聯手盟宗強者合陣直破上古殿禁，必獲高階靈紋法寶、上古殘圖與宗門貢獻！"
    },
    {
      id: "abyss_vein",
      name: "九淵玄冥古礦脈",
      color: "#90CDF4",
      desc: "與盟宗分路包抄清剿礦煞，收繳海量靈石、器魂石與稀世鑄劍靈材！"
    },
    {
      id: "astral_archive",
      name: "星河太古傳承殿",
      color: "#D6BCFA",
      desc: "共參星斗古碑殘文，大幅淬鍊修為靈氣、破境悟性並增進盟宗領隊生死交情！"
    }
  ];

  // v60 System 1: Demonic Cultivation Forbidden Arts (魔道秘法 · 血祭陰兵與圍剿突圍)
  app.DEMONIC_ARTS = [
    {
      id: "soul_banner",
      name: "血祭萬魂幡 · 陰兵護道陣",
      color: "#FC8181",
      costMoney: 350,
      desc: "耗 350 靈石（心魔 +8、通緝 +12）：煉成或升階「萬魂陰兵陣」（最高 Lv.3），每階永久提升主角總武力 +4% 並於策略鬥法附帶 +8% 陰兵噬魂增傷！"
    },
    {
      id: "blood_temper",
      name: "煞魂血煉 · 魔紋灌寶",
      color: "#D6BCFA",
      costMoney: 400,
      costDust: 2,
      desc: "耗 400 靈石＋器魂石 ×2（心魔 +6）：引九幽血煞強煉隨身法寶直接精煉 +1；若隨身法寶皆已 +5 則強制催生「九幽血煞紋（+25%）」！"
    },
    {
      id: "break_siege",
      name: "誘敵圍山 · 反殺正道聯盟",
      color: "#F6AD55",
      costMoney: 260,
      desc: "耗 260 靈石（通緝 +15）：故意放出假行蹤誘使凌霄、萬劍、金剛等正道執法強者合圍，藉地利展開三路反殺、生擒高階爐鼎或反抄正道靈庫！"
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
