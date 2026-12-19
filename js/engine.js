/* Core simulation engine for Xianxia All-Male Cultivation RPG (offline edition). */
window.XianApp = window.XianApp || {};

(function (app) {
  "use strict";

  var SAVE_KEY = "xian_allmale_save_v1";
  var BACKUP_KEY = "xian_allmale_backup_v1";
  var SLOT_PREFIX = "xian_allmale_slot_";
  var SLOT_META_KEY = "xian_allmale_slots_meta_v1";
  var LEGACY_KEY = "xian_allmale_legacy_v1";
  var GALLERY_KEY = "xian_gallery_seen_v11";
  var PAST_LIFE_KEY = "xian_past_life_v11";

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function generateLinggen(biasGood) {
    var r = Math.random();
    if (biasGood) r *= 0.65;
    var typeId;
    if (r < 0.04) typeId = 0;      // Mutant Heaven
    else if (r < 0.11) typeId = 1; // Heaven
    else if (r < 0.22) typeId = 2; // Mutant
    else if (r < 0.36) typeId = 3; // Single
    else if (r < 0.58) typeId = 4; // Double
    else if (r < 0.78) typeId = 5; // Triple
    else if (r < 0.91) typeId = 6; // Quad
    else typeId = 7;               // Five/Mixed

    var info = app.LINGGEN_TYPES[typeId];
    var elems = [];
    if (info.mutant) {
      elems.push(pick(app.MUTANT_ELEMENTS));
      if (info.elementCount > 1) {
        elems.push(pick(app.BASE_ELEMENTS));
      }
    } else {
      var shuffled = app.BASE_ELEMENTS.slice().sort(function () { return Math.random() - 0.5; });
      elems = shuffled.slice(0, info.elementCount);
    }
    return { typeId: typeId, elements: elems };
  }

  function pickRandomRole() {
    var r = Math.random();
    if (r < 0.44) return "gong";
    if (r < 0.86) return "shou";
    return "hu";
  }

  function createPerson(world, opts) {
    opts = opts || {};
    var id = opts.isProtagonist ? 0 : world.nextPersonId++;
    var fami = opts.fami !== undefined ? opts.fami : pick(app.SECT_LIST);
    var lg = opts.linggen || generateLinggen(opts.biasGood || false);
    var levelL = opts.levelL !== undefined ? opts.levelL : 0;
    var levelS = opts.levelS !== undefined ? opts.levelS : 0;
    var age = opts.age !== undefined ? opts.age : (16 + levelL * 18 + randInt(0, 15));
    var portrait = opts.portraitKey
      ? { key: opts.portraitKey, variant: opts.portraitVariant || 0 }
      : app.pickNpcPortrait(fami, opts.specialType, age, world);

    var tags = opts.tags ? opts.tags.slice() : [];
    var originObj = null;
    var originId = "";
    if (opts.originId !== undefined) {
      originId = opts.originId;
      originObj = app.getOriginById ? app.getOriginById(originId) : null;
    } else if (opts.isProtagonist) {
      originId = (world && world.originId) || "hehuan_heir";
      originObj = app.getOriginById ? app.getOriginById(originId) : null;
    } else if (!opts.specialType && app.pickOriginForPerson) {
      originObj = app.pickOriginForPerson(fami, opts.job || 0);
      originId = originObj ? originObj.id : "";
    }

    if (!opts.isProtagonist && tags.length === 0) {
      // Assign 1-2 personality / talent traits
      var commonPool = [0, 1, 2, 3, 4, 9, 10, 19, 25];
      tags.push(pick(commonPool));
      if (Math.random() < 0.28) {
        var rarePool = [2, 3, 4, 5, 6, 7, 8, 12, 13, 14, 16];
        var t2 = pick(rarePool);
        if (tags.indexOf(t2) === -1) tags.push(t2);
      }
    }
    if (!opts.isProtagonist && originObj && originObj.extraTags && originObj.extraTags.length) {
      var oTag = originObj.extraTags[0];
      if (tags.indexOf(oTag) === -1 && tags.length < 3) tags.push(oTag);
    }

    var p = {
      id: id,
      isProtagonist: !!opts.isProtagonist,
      name: opts.name || app.allocateName(world),
      role: opts.role || pickRandomRole(), // gong | shou | hu
      fami: fami,
      job: opts.job !== undefined ? opts.job : 0,
      yaoSpecies: fami === 7 ? (opts.yaoSpecies !== undefined ? opts.yaoSpecies : randInt(0, 8)) : -1,
      specialType: opts.specialType || null, // null | 'sword' | 'dragon' | 'phoenix'
      portraitKey: portrait.key,
      portraitVariant: portrait.variant,
      toddlerPortraitKey: app.pickToddlerPortrait ? app.pickToddlerPortrait(world) : "toddler_1",
      kidPortraitKey: app.pickKidPortrait ? app.pickKidPortrait(world) : "kid_1",
      youthPortraitKey: app.pickYouthPortrait ? app.pickYouthPortrait(world) : "youth_disciple",
      protagChildPortraitKey: opts.protagChildPortraitKey || null,
      useSectUniform: false,
      age: age,
      ageBonus: 0,
      birthMonth: opts.birthMonth || randInt(1, 12),
      birthDay: opts.birthDay || randInt(1, 30),
      linggen: lg.typeId,
      lgElements: lg.elements,
      levelL: levelL,
      levelS: levelS,
      exp: opts.exp !== undefined ? opts.exp : 0,
      exp1: 0,
      atk: 0,
      lvupBonus: 0,
      fuBonus: 0,
      tags: tags,
      live: true,
      fly: false,
      missing: false,
      known: !!opts.known,
      starred: !!opts.starred,
      love: opts.love !== undefined ? opts.love : 0,
      lust: opts.lust !== undefined ? opts.lust : 0,
      sday: 0, // dual cultivation tacit understanding
      lostYang: !!opts.lostYang,
      rearVirgin: opts.rearVirgin !== undefined ? !!opts.rearVirgin : (!opts.isProtagonist && originObj && originObj.startBrokenRear ? false : true),
      originId: originId,
      firstRearBreakerId: null,
      firstRearBreakerName: null,
      fertilityBuff: 0,
      contraceptiveBuff: 0,
      lastContactDay: 0,
      lastVisitMonth: -99,
      partnerId: null,
      concubineIds: [],
      isConsortOfProtag: false,
      masterId: opts.masterId !== undefined ? opts.masterId : null,
      parents: opts.parents ? opts.parents.slice() : [],
      discipleIds: [],
      childrenIds: [],
      enemyIds: [],
      pregnant: null, // null or { fatherId, fatherName, days, totalDays }
      equipped: [null, null, null, null, null],
      history: [],
      pendantStage: 0,
      amnesia: false,
      amnesiaOldLove: 0,
      savedAsBeast: false,
      nicknameForProtag: "",
      memoNote: "",
      lastPrenatalMonth: -99,
      locFami: fami,
      guestUntilDay: 0,
      wantedBounty: (fami === 20 && !opts.isProtagonist && Math.random() < 0.35) ? (400 * (levelL + 1)) : 0,
      postpartumDays: 0,
      lastSparMonth: -99,
      milestonesDone: {},
      romanceTitle: "",
      childMilestonesDone: {},
      constitution: opts.constitution !== undefined ? opts.constitution : (function () {
        if (opts.isProtagonist) return "";
        if (originObj && originObj.constitution && Math.random() < 0.45) return originObj.constitution;
        if (Math.random() >= 0.22) return "";
        var cKeys = Object.keys(app.CONSTITUTIONS || {});
        return cKeys.length ? pick(cKeys) : "";
      })(),
      isCauldron: false,
      cauldronObedience: 0,
      cauldronAffinity: 0,
      cauldronOrigin: "",
      meridianInjuryDays: 0,
      spiritRestDays: 0,
      abductedBy: null,
      lewdness: opts.lewdness !== undefined ? clamp(opts.lewdness, 0, 100) : (function () {
        if (opts.isProtagonist) return 0;
        if (opts.age !== undefined && opts.age < 16) return 0;
        var baseL = (opts.rearVirgin === false || opts.lostYang === true) ? randInt(16, 38) : randInt(0, 7);
        if (opts.fami === 0) baseL += randInt(6, 14);
        if (opts.tags && opts.tags.indexOf(10) !== -1) baseL += 10; // 多情
        if (opts.tags && opts.tags.indexOf(13) !== -1) baseL = Math.max(0, baseL - 8); // 無情
        return clamp(baseL, 0, 65);
      })()
    };

    // Wealthy NPC origins may start with a matching personal equipment piece
    if (!opts.isProtagonist && originObj && originObj.bonusEquipGrade && Math.random() < 0.6) {
      var npcEq = app.createRandomEquipment(clamp(originObj.bonusEquipGrade - 1, 1, 5));
      p.equipped[npcEq.slot] = npcEq;
    }

    // v34: Procedural Character Backstory & Life Episodes
    p.lifeEpisodes = (opts.lifeEpisodes && opts.lifeEpisodes.length)
      ? opts.lifeEpisodes.slice()
      : (app.generateCharacterBackstory ? app.generateCharacterBackstory(p, originObj) : []);

    // Initialize derived full pools
    p.exp1 = app.Engine.getMaxExp1(p, world);
    p.atk = app.Engine.getMaxAtk(p, world);
    return p;
  }

  var Engine = {
    world: null,
    listeners: [],
    timer: null,
    paused: false,
    modalPaused: false,
    uiPaused: false,

    onUpdate: function (fn) {
      this.listeners.push(fn);
    },

    emit: function (eventType, payload) {
      for (var i = 0; i < this.listeners.length; i++) {
        this.listeners[i](eventType, payload);
      }
    },

    // --- Derived Stat Formulas ---

    getLinggenText: function (p) {
      var info = app.LINGGEN_TYPES[p.linggen] || app.LINGGEN_TYPES[7];
      return (p.lgElements ? p.lgElements.join("") : "") + info.name;
    },

    // Safely upgrade a person's spiritual root tier (down toward 0) while keeping lgElements valid
    upgradeSpiritualRoot: function (p, minTier) {
      if (!p) return false;
      var floorTier = minTier !== undefined ? minTier : 0;
      if ((p.linggen === undefined ? 7 : p.linggen) <= floorTier) return false;
      p.linggen--;
      var lgInfo = app.LINGGEN_TYPES[p.linggen];
      if (!lgInfo) return true;
      var curElems = Array.isArray(p.lgElements) ? p.lgElements.slice() : [];
      if (lgInfo.mutant) {
        var hasMutant = curElems.some(function (el) { return app.MUTANT_ELEMENTS.indexOf(el) !== -1; });
        var mutEl = hasMutant ? curElems.find(function (el) { return app.MUTANT_ELEMENTS.indexOf(el) !== -1; }) : pick(app.MUTANT_ELEMENTS);
        if (lgInfo.elementCount === 1) {
          p.lgElements = [mutEl];
        } else {
          var baseEl = curElems.find(function (el) { return app.BASE_ELEMENTS.indexOf(el) !== -1; }) || pick(app.BASE_ELEMENTS);
          p.lgElements = [mutEl, baseEl];
        }
      } else {
        var bases = curElems.filter(function (el) { return app.BASE_ELEMENTS.indexOf(el) !== -1; });
        while (bases.length < lgInfo.elementCount) {
          var poolB = app.BASE_ELEMENTS.filter(function (el) { return bases.indexOf(el) === -1; });
          bases.push(poolB.length ? pick(poolB) : pick(app.BASE_ELEMENTS));
        }
        p.lgElements = bases.slice(0, lgInfo.elementCount);
      }
      return true;
    },

    getSectJobText: function (p) {
      if (p.specialType === "sword") return "本命劍靈";
      if (p.specialType === "dragon") return "契約龍君";
      if (p.specialType === "phoenix") return "契約鳳君";
      if (p.fami === 100 && this.world && this.world.customSectName) {
        var cJobs = { 0: "門下弟子", 1: "護法長老", 2: "副宗主", 3: "開山宗主" };
        return this.world.customSectName + (cJobs[p.job] || "門下弟子");
      }
      var sect = app.SECTS[p.fami] || app.SECTS[0];
      var jobName = sect.jobs[p.job] || sect.jobs[0];
      return jobName.indexOf(sect.name) !== -1 ? jobName : (sect.name + jobName);
    },

    getCultTypeText: function (p) {
      if (p.specialType === "sword") return "劍靈";
      if (p.specialType === "dragon") return "神龍化形";
      if (p.specialType === "phoenix") return "神鳳化形";
      if (p.fami === 7 && p.yaoSpecies >= 0) {
        return "妖修 · " + app.YAO_SPECIES[p.yaoSpecies].name;
      }
      var sect = app.SECTS[p.fami];
      return sect ? sect.type : "法修";
    },

    getEquipEffectiveVal: function (eq) {
      if (!eq) return 0;
      var rLv = eq.refineLv || 0;
      var baseV = rLv <= 0 ? eq.value : Math.max(eq.value + rLv, Math.round(eq.value * (1 + rLv * 0.20)));
      if (eq.spiritMark) {
        return Math.max(baseV + 2, Math.round(baseV * 1.25));
      }
      return baseV;
    },

    getEquipBonus: function (p, effectType) {
      var sum = 0;
      if (!p || !p.equipped) return 0;
      for (var i = 0; i < p.equipped.length; i++) {
        var eq = p.equipped[i];
        if (eq && eq.effectType === effectType) {
          sum += this.getEquipEffectiveVal(eq);
        }
      }
      return sum;
    },

    // v32: Equipment Grade Set Resonance across all 5 worn artifact slots
    getEquipResonance: function (p) {
      var out = {
        tier: 0,
        name: "尚未激活共鳴",
        count: 0,
        atkPct: 0,
        expPct: 0,
        lvupAdd: 0,
        dualPct: 0,
        nextHint: "穿戴 2 件宙階以上法寶即可激活「兩儀宙階法器共鳴」"
      };
      if (!p || !p.equipped) return out;
      var eqMap = p.equipped;
      var keys = Object.keys(eqMap);
      var g2 = 0, g3 = 0, g4 = 0, g5 = 0;
      for (var i = 0; i < keys.length; i++) {
        var eq = eqMap[keys[i]];
        if (!eq) continue;
        if (eq.grade >= 2) g2++;
        if (eq.grade >= 3) g3++;
        if (eq.grade >= 4) g4++;
        if (eq.grade >= 5) g5++;
      }
      if (g5 >= 5) {
        return { tier: 4, name: "五氣朝元仙裝共鳴", count: g5, atkPct: 22, expPct: 14, lvupAdd: 6, dualPct: 16, nextHint: "已臻五件玄階以上圓滿共鳴" };
      }
      if (g4 >= 4) {
        return { tier: 3, name: "四象黃玄寶裝共鳴", count: g4, atkPct: 15, expPct: 10, lvupAdd: 4, dualPct: 10, nextHint: "集齊 5 件玄階以上法寶可升階「五氣朝元仙裝共鳴」" };
      }
      if (g3 >= 3) {
        return { tier: 2, name: "三才宇階靈器共鳴", count: g3, atkPct: 9, expPct: 6, lvupAdd: 2, dualPct: 5, nextHint: "集齊 4 件黃階以上法寶可升階「四象黃玄寶裝共鳴」" };
      }
      if (g2 >= 2) {
        return { tier: 1, name: "兩儀宙階法器共鳴", count: g2, atkPct: 4, expPct: 3, lvupAdd: 1, dualPct: 0, nextHint: "集齊 3 件宇階以上法寶可升階「三才宇階靈器共鳴」" };
      }
      return out;
    },

    getManualLevel: function (manualId, world) {
      var w = world || this.world;
      return (w && w.manuals && w.manuals[manualId]) ? w.manuals[manualId] : 0;
    },

    getUnlockedEndings: function () {
      try {
        var raw = localStorage.getItem(LEGACY_KEY);
        if (raw) return JSON.parse(raw) || {};
      } catch (e) {}
      return {};
    },

    saveUnlockedEndings: function (map) {
      try { localStorage.setItem(LEGACY_KEY, JSON.stringify(map || {})); } catch (e) {}
    },

    getLegacyBonuses: function () {
      var unlocked = this.getUnlockedEndings();
      var out = { lovePct: 0, startYang: 0, atkPct: 0, heirRootBoost: 0, startMoney: 0, expPct: 0, lvupAdd: 0 };
      var cat = app.ENDINGS_CATALOG || [];
      for (var i = 0; i < cat.length; i++) {
        if (unlocked[cat[i].id] && cat[i].bonus) {
          var b = cat[i].bonus;
          for (var k in b) {
            if (Object.prototype.hasOwnProperty.call(b, k) && out[k] !== undefined) out[k] += b[k];
          }
        }
      }
      return out;
    },

    getTagStat: function (p, prop) {
      var sum = 0;
      if (!p || !p.tags) return 0;
      for (var i = 0; i < p.tags.length; i++) {
        var t = app.TAGS[p.tags[i]];
        if (t && t[prop]) sum += t[prop];
      }
      return sum;
    },

    getMaxAge: function (p) {
      var realm = app.REALMS[clamp(p.levelL, 0, 9)];
      var scale = (this.world && this.world.worldRules && this.world.worldRules.lifespanScale) ? this.world.worldRules.lifespanScale : 1.0;
      return Math.max(30, Math.round(realm.baseAge * scale)) + (p.ageBonus || 0);
    },

    getMaxExp: function (p) {
      var realm = app.REALMS[clamp(p.levelL, 0, 9)];
      var stageScale = p.levelL === 0 ? (1 + p.levelS * 0.18) : (1 + p.levelS * 0.45);
      return Math.round(realm.baseExp * stageScale);
    },

    getMaxExp1: function (p) {
      var realm = app.REALMS[clamp(p.levelL, 0, 9)];
      var spTier = (p.specialType && app.SPIRIT_EVOLUTION_TIERS) ? (app.SPIRIT_EVOLUTION_TIERS[p.spiritTier || 1] || app.SPIRIT_EVOLUTION_TIERS[1]) : null;
      var spMult = spTier ? spTier.exp1Mult : 1;
      return Math.round(realm.baseExp1 * (1 + p.levelS * 0.15) * spMult);
    },

    // --- 10-Sect Affinity Perks, 3D Reputation & Non-Repeating Romance Pools ---

    getSectAffinity: function (sectId, world) {
      var w = world || this.world;
      var cfg = app.SECT_AFFINITY_PERKS && app.SECT_AFFINITY_PERKS[sectId];
      if (!w || !cfg) {
        return { sectId: sectId, sectName: "", totalLove: 0, friendCount: 0, tier: 0, val: 0, perkName: "", perkDesc: "", nextThreshold: 80 };
      }
      var totalLove = 0;
      var friendCount = 0;
      for (var k in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
        var p = w.persons[k];
        if (!p.live || p.fly || !p.known || p.fami !== sectId || p.specialType || p.isCauldron) continue;
        if (p.enemyIds && p.enemyIds.indexOf(0) !== -1) continue;
        if (p.love > 0) {
          totalLove += Math.floor(p.love);
          if (p.love >= 30) friendCount++;
        }
      }
      var tier = 0;
      for (var t = 0; t < cfg.thresholds.length; t++) {
        if (totalLove >= cfg.thresholds[t]) tier = t + 1;
      }
      var val = tier > 0 ? cfg.vals[tier - 1] : 0;
      var nextTh = tier < cfg.thresholds.length ? cfg.thresholds[tier] : null;
      return {
        sectId: sectId,
        sectName: cfg.name,
        totalLove: totalLove,
        friendCount: friendCount,
        tier: tier,
        val: val,
        perkName: cfg.perkName,
        perkDesc: tier > 0 ? cfg.descFn(val) : ("累積好感達 " + cfg.thresholds[0] + " 解鎖：" + cfg.descFn(cfg.vals[0])),
        nextThreshold: nextTh
      };
    },

    getSectPerkVal: function (sectId, world) {
      return this.getSectAffinity(sectId, world).val || 0;
    },

    getAllSectAffinities: function () {
      var out = [];
      for (var i = 0; i < app.SECT_LIST.length; i++) {
        out.push(this.getSectAffinity(app.SECT_LIST[i]));
      }
      return out;
    },

    addReputation: function (kind, delta) {
      var w = this.world;
      if (!w) return;
      if (!w.reputation) w.reputation = { righteous: 0, demonic: 0, allure: 0 };
      if (w.reputation[kind] === undefined) w.reputation[kind] = 0;
      w.reputation[kind] = clamp(w.reputation[kind] + delta, 0, 200);
    },

    drawFromPool: function (poolKey, list) {
      if (!list || !list.length) return null;
      var w = this.world;
      if (!w) return pick(list);
      if (!w.usedPools) w.usedPools = { scene: [], mood: [], rescue: [] };
      if (!w.usedPools[poolKey]) w.usedPools[poolKey] = [];
      var used = w.usedPools[poolKey];
      var avail = list.filter(function (item) { return used.indexOf(item.id) === -1; });
      if (avail.length === 0) {
        // Independent reset when this single pool is exhausted
        w.usedPools[poolKey] = [];
        used = w.usedPools[poolKey];
        avail = list.slice();
      }
      var chosen = pick(avail);
      used.push(chosen.id);
      return chosen;
    },

    pickConditionalRomanceTag: function (protag, npc) {
      var w = this.world;
      if (!w || !app.ROMANCE_POOLS || !app.ROMANCE_POOLS.conditional) return null;
      var curDay = this.getTotalDays(w);
      var cands = app.ROMANCE_POOLS.conditional.filter(function (c) {
        if (c.check === "married") return protag.partnerId === npc.id && npc.partnerId === 0;
        if (c.check === "guest") return npc.guestUntilDay && npc.guestUntilDay >= curDay;
        if (c.check === "highRealm") return protag.levelL >= 2;
        if (c.check === "bloodMoon") return w.worldEra === "blood_moon";
        if (c.check === "pregnant") return !!(protag.pregnant || npc.pregnant);
        return false;
      });
      return cands.length > 0 ? pick(cands) : null;
    },

    isLatePregnant: function (p) {
      return !!(p && p.pregnant && p.pregnant.days >= 210);
    },

    isPostpartum: function (p) {
      return !!(p && (p.postpartumDays || 0) > 0);
    },

    getDailyExp: function (p) {
      var realm = app.REALMS[clamp(p.levelL, 0, 9)];
      var lg = app.LINGGEN_TYPES[p.linggen] || app.LINGGEN_TYPES[7];
      var base = realm.baseExp / (realm.realmDays || 160);
      var tagMult = 1 + this.getTagStat(p, "expMult");
      var resExpPct = this.getEquipResonance(p).expPct || 0;
      var equipMult = 1 + (this.getEquipBonus(p, "expPct") + resExpPct) / 100;
      var sectMult = p.isProtagonist ? (1 + this.getSectPerkVal(1) / 100) : 1; // Lingxiao Sect affinity bonus
      var manualMult = p.isProtagonist ? (1 + this.getManualLevel("juqi") * 0.10 + this.getLegacyBonuses().expPct / 100) : 1;
      var eraMult = (this.world && this.world.worldEra === "spirit_tide") ? 1.35 : 1;
      // Study Pavilion abode bonus for protagonist's children, grandchildren & disciples residing at abode
      var studyMult = 1;
      if (!p.isProtagonist && this.world && this.world.abode && app.ABODE_UPGRADES && app.ABODE_UPGRADES.studyPavilion) {
        var spLv = clamp((this.world.abode.studyPavilionLv || 1) - 1, 0, 4);
        var spPct = app.ABODE_UPGRADES.studyPavilion.heirExpPct[spLv] || 0;
        if (spPct > 0 && this.getPersonLocation(p, this.world) === this.getHomeLocFami(this.world)) {
          var isFamilyOrDisc = (p.masterId === 0) || (p.parents && p.parents.indexOf(0) !== -1);
          if (!isFamilyOrDisc && p.parents && this.world.protagonist && this.world.protagonist.childrenIds) {
            var cids = this.world.protagonist.childrenIds;
            for (var gi = 0; gi < p.parents.length; gi++) {
              if (cids.indexOf(p.parents[gi]) !== -1) { isFamilyOrDisc = true; break; }
            }
          }
          if (isFamilyOrDisc) studyMult = 1 + spPct / 100;
        }
      }
      var rogueVeinMult = (p.isProtagonist && this.world && p.fami === 9 && (this.world.rogueVeinLv || 0) > 0) ? (1 + this.world.rogueVeinLv * 0.08) : 1;
      var artTrackB = this.getSectArtsBonus(p, this.world);
      var artExpMult = 1 + (artTrackB.expPct || 0) / 100;
      var injuryMult = (p.meridianInjuryDays && p.meridianInjuryDays > 0) ? 0.5 : 1;
      var origE = p.originId && app.getOriginById ? app.getOriginById(p.originId) : null;
      var origExpPct = (origE && origE.expRatePct) ? origE.expRatePct : 0;
      if (p.originDebuffCured && origExpPct < 0) origExpPct = 0;
      var origExpMult = origExpPct ? Math.max(0.5, 1 + origExpPct / 100) : 1;
      return Math.max(2, base * lg.expMult * tagMult * equipMult * sectMult * manualMult * eraMult * studyMult * rogueVeinMult * artExpMult * injuryMult * origExpMult);
    },

    getYangLvupCost: function (p) {
      var target = p || (this.world && this.world.protagonist);
      if (!target) return 1;
      var realm = app.REALMS[clamp(target.levelL, 0, 9)] || app.REALMS[0];
      return realm.yangLvupCost || 1;
    },

    getMaxAtk: function (p, world) {
      var w = world || this.world;
      var realm = app.REALMS[clamp(p.levelL, 0, 9)];
      var lg = app.LINGGEN_TYPES[p.linggen] || app.LINGGEN_TYPES[7];
      var stageScale = p.levelL === 0 ? (1 + p.levelS * 0.10) : (1 + p.levelS * 0.25);
      var tagMult = 1 + this.getTagStat(p, "atkMult");
      var resAtkPct = this.getEquipResonance(p).atkPct || 0;
      var equipMult = 1 + (this.getEquipBonus(p, "atkPct") + resAtkPct) / 100;
      var skillMult = 1;
      var swordMult = 1;
      if (p.isProtagonist && w) {
        skillMult = 1 + (w.skills.skill1 - 1) * 0.10;
        if (w.sword.spiritId !== null) swordMult = 3;
        else if (w.sword.forged) swordMult = 2;
        if (w.sword && w.sword.forged && (w.sword.temperLv || 0) > 0) {
          swordMult *= (1 + (w.sword.temperLv || 0) * 0.05);
        }
        if (w.inImmortalRealm && (w.immortalBodyLv || 0) > 0) {
          swordMult *= (1 + (w.immortalBodyLv || 0) * 0.04);
        }
        swordMult *= (1 + this.getSectPerkVal(4, w) / 100); // Wanjian Mountain sword-intent affinity bonus
        swordMult *= (1 + this.getManualLevel("jianxin", w) * 0.08 + this.getLegacyBonuses().atkPct / 100);
      }
      var constObjAtk = p.constitution && app.CONSTITUTIONS && app.CONSTITUTIONS[p.constitution];
      var constAtkMult = (constObjAtk && constObjAtk.atkPct) ? (1 + constObjAtk.atkPct / 100) : 1;
      var origA = p.originId && app.getOriginById ? app.getOriginById(p.originId) : null;
      var origAtkPct = (origA && origA.atkRatePct) ? origA.atkRatePct : 0;
      if (p.originDebuffCured && origAtkPct < 0) origAtkPct = 0;
      var origAtkMult = origAtkPct ? Math.max(0.5, 1 + origAtkPct / 100) : 1;
      var artTrackA = this.getSectArtsBonus(p, w);
      var artAtkMult = 1 + (artTrackA.atkPct || 0) / 100;
      var spEvoMult = (p.specialType && app.SPIRIT_EVOLUTION_TIERS && app.SPIRIT_EVOLUTION_TIERS[p.spiritTier || 1])
        ? app.SPIRIT_EVOLUTION_TIERS[p.spiritTier || 1].atkMult : 1;
      var cauldronSupMult = (p.isProtagonist && w && w.cauldronMasterId !== null) ? 0.82 : 1;
      return Math.max(10, Math.round(realm.baseAtk * stageScale * lg.atkMult * Math.max(0.3, tagMult) * equipMult * skillMult * swordMult * constAtkMult * origAtkMult * artAtkMult * spEvoMult * cauldronSupMult));
    },

    getBreakthroughRate: function (p) {
      var realm = app.REALMS[clamp(p.levelL, 0, 9)];
      var base = realm.lvupRate;
      var isMajor = (p.levelL === 0 && p.levelS >= 9) || (p.levelL > 0 && p.levelS >= 3);
      if (!isMajor) base += Math.max(6, 26 - p.levelL * 3); // Minor stages become much harder in late realms
      var sectLvAdd = p.isProtagonist ? Math.round(this.getSectPerkVal(1) / 3) : 0; // Lingxiao Sect bonus
      var manualLvAdd = p.isProtagonist ? (this.getManualLevel("tianyan") * 3 + this.getLegacyBonuses().lvupAdd) : 0;
      var constLvAdd = (p.constitution && app.CONSTITUTIONS && app.CONSTITUTIONS[p.constitution] && app.CONSTITUTIONS[p.constitution].lvupAdd) || 0;
      var origL = p.originId && app.getOriginById ? app.getOriginById(p.originId) : null;
      var origLvAdd = (origL && origL.lvupAdd) ? origL.lvupAdd : 0;
      if (p.originDebuffCured && origLvAdd < 0) origLvAdd = 0;
      var artLvAdd = this.getSectArtsBonus(p, this.world).lvupAdd || 0;
      var resLvAdd = this.getEquipResonance(p).lvupAdd || 0;
      var total = base + (p.lvupBonus || 0) + sectLvAdd + manualLvAdd + constLvAdd + origLvAdd + artLvAdd + resLvAdd + this.getTagStat(p, "lvupAdd") + this.getEquipBonus(p, "lvupAdd");
      return clamp(Math.round(total * 10) / 10, 1, 100);
    },

    getDestinyConfig: function (world) {
      var w = world || this.world;
      var id = (w && w.destinyMode) || "standard";
      var list = app.DESTINY_MODES || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) return list[i];
      }
      return { id: "standard", name: "標準仙途", enemyAtkMult: 1.0, deathAdd: 0, lootMult: 1.0, dualMult: 1.0, haremDramaMult: 1.0, pureLoveOnly: false };
    },

    getDeathRate: function (p) {
      var isMajor = (p.levelL === 0 && p.levelS >= 9) || (p.levelL > 0 && p.levelS >= 3);
      if (!isMajor || p.levelL < 4) return 0; // Tribulation death risk begins at Out-of-Body (出竅)
      var realm = app.REALMS[clamp(p.levelL, 0, 9)];
      var buddhistSub = p.isProtagonist ? (this.getSectPerkVal(6) + this.getManualLevel("tianyan") * 3) : 0; // Dazizai Hall & Tianyan manual
      var origD = p.originId && app.getOriginById ? app.getOriginById(p.originId) : null;
      var origDeathDelta = (origD && origD.deathDelta) ? origD.deathDelta : 0;
      if (p.originDebuffCured && origDeathDelta > 0) origDeathDelta = 0;
      var destinyDelta = p.isProtagonist ? (this.getDestinyConfig().deathAdd || 0) : 0;
      var artDeathSub = this.getSectArtsBonus(p, this.world).deathSub || 0;
      var rate = realm.deathRate + origDeathDelta + destinyDelta - (p.fuBonus || 0) - buddhistSub - artDeathSub - this.getTagStat(p, "deathReduce") - this.getEquipBonus(p, "deathSub");
      return clamp(Math.round(rate * 10) / 10, 0, 95);
    },

    getFeelThreshold: function (npc) {
      if (npc.specialType) return 20;
      var sect = app.SECTS[npc.fami] || app.SECTS[0];
      var base = sect.feelNeed;
      if (npc.tags.indexOf(0) !== -1) base -= 10; // 親切
      if (npc.tags.indexOf(1) !== -1) base += 12; // 高傲
      if (npc.tags.indexOf(10) !== -1) base -= 12; // 多情
      if (npc.tags.indexOf(14) !== -1) base += 15; // 被退婚
      // 3D Reputation modifiers
      var rep = this.world && this.world.reputation;
      if (rep) {
        if ([1, 2, 3, 4, 5, 6].indexOf(npc.fami) !== -1) base -= Math.min(15, Math.floor((rep.righteous || 0) / 10));
        if (npc.fami === 7 || npc.fami === 20) base -= Math.min(15, Math.floor((rep.demonic || 0) / 10));
        base -= Math.min(8, Math.floor((rep.allure || 0) / 20));
      }
      if (npc.partnerId === 0) base = 0;
      return clamp(base, 12, 85);
    },

    getHeartStage: function (npc) {
      var threshold = this.getFeelThreshold(npc);
      if (npc.love >= threshold) return { stage: "red", label: "情深可雙修", color: "#FF7B8E" };
      if (npc.love >= Math.floor(threshold * 0.5)) return { stage: "orange", label: "友愛傾心", color: "#F6AD55" };
      return { stage: "gray", label: "初識相交", color: "#A8A095" };
    },

    getDualEfficiency: function (protag, npc, world) {
      var w = world || this.world;
      var skillBonus = (w.skills.skill0 - 1) * 5;
      var partnerBonus = (npc.partnerId === protag.id) ? 35 : (npc.isConsortOfProtag ? 20 : 0);
      var tacitBonus = Math.min(180, Math.floor((npc.sday || 0) / 2));
      var realmFactor = 1;
      if (npc.levelL > protag.levelL) {
        realmFactor = 1 + (npc.levelL - protag.levelL) * 0.25;
      } else if (npc.levelL < protag.levelL - 1) {
        // Diminishing returns when dual cultivating with much lower-realm partners in late game
        realmFactor = Math.max(0.25, 1 - (protag.levelL - npc.levelL - 1) * 0.25);
      }
      var roleBonus = this.areRolesNaturalPair(protag.role, npc.role) ? 15 : 0;
      var hehuanPerk = this.getSectPerkVal(0, w); // Hehuan Sect affinity bonus
      var pOrigD = protag.originId && app.getOriginById ? app.getOriginById(protag.originId) : null;
      var nOrigD = npc.originId && app.getOriginById ? app.getOriginById(npc.originId) : null;
      var originBonus = ((pOrigD && pOrigD.bonusDualPct) || 0) + ((nOrigD && nOrigD.bonusDualPct) || 0);
      var jadeBedBonus = (w && w.abode && app.ABODE_UPGRADES && app.ABODE_UPGRADES.jadeBed)
        ? (app.ABODE_UPGRADES.jadeBed.dualBonusPct[clamp((w.abode.jadeBedLv || 1) - 1, 0, 4)] || 0) : 0;
      var pConst = protag.constitution && app.CONSTITUTIONS && app.CONSTITUTIONS[protag.constitution];
      var nConst = npc.constitution && app.CONSTITUTIONS && app.CONSTITUTIONS[npc.constitution];
      var constDualBonus = ((pConst && pConst.dualPct) || 0) + ((nConst && nConst.dualPct) || 0);
      var cauldronBonus = 0;
      if (npc.isCauldron) {
        var cYield = (nConst && nConst.cauldronYield) || 1;
        cauldronBonus = Math.round((40 + (npc.cauldronAffinity || 30) * 0.8) * cYield);
      }
      var lewdBonus = Math.round(((protag.lewdness || 0) + (npc.lewdness || 0)) * 0.15);
      var artDualB = (this.getSectArtsBonus(protag, w).dualPct || 0) + ((npc.discipleTrack === "dual") ? 20 : 0);
      var resDualB = (this.getEquipResonance(protag).dualPct || 0) + Math.round((this.getEquipResonance(npc).dualPct || 0) * 0.5);
      return Math.round((100 + skillBonus + partnerBonus + tacitBonus + roleBonus + hehuanPerk + originBonus + jadeBedBonus + constDualBonus + cauldronBonus + lewdBonus + artDualB + resDualB) * realmFactor);
    },

    // v20: Increment carnal experience / lewdness (0..100) and report tier upgrades cleanly
    gainLewdness: function (person, amount) {
      if (!person || !amount) return 0;
      var before = clamp(Math.floor(person.lewdness || 0), 0, 100);
      var after = clamp(before + Math.round(amount), 0, 100);
      person.lewdness = after;
      return after - before;
    },

    // v20/v22: Always resolve random intimate style, venue & booster prop/artifact cleanly for 2P & NP
    resolveIntimateOptions: function (opts, w) {
      opts = opts || {};
      var concreteStyles = ["tender", "dominant", "prop_rope", "prop_jade", "prop_incense"];
      var style = (opts.style !== undefined && opts.style !== "") ? opts.style : "random";
      var styleWasRandom = false;
      if (style === "random" || concreteStyles.indexOf(style) === -1) {
        var pref = (w && w.config && w.config.narrativePref) || "balanced";
        if (pref === "romantic") {
          style = Math.random() < 0.65 ? "tender" : pick(concreteStyles);
        } else if (pref === "intense") {
          style = Math.random() < 0.65 ? "dominant" : pick(concreteStyles);
        } else if (pref === "prop_play") {
          style = Math.random() < 0.75 ? pick(["prop_rope", "prop_jade", "prop_incense"]) : pick(concreteStyles);
        } else {
          style = pick(concreteStyles);
        }
        styleWasRandom = true;
      }

      var reqArtId = (opts.artifactId !== undefined && opts.artifactId !== "") ? opts.artifactId : "random";
      var ownedIds = (w && w.intimateArtifacts) || [];
      var artObj = null;
      var flavorArtObj = null;
      var artWasRandom = false;
      if (reqArtId === "random") {
        artWasRandom = true;
        if (ownedIds.length > 0) {
          var pickedOwnedId = pick(ownedIds);
          artObj = (app.INTIMATE_ARTIFACTS || []).find(function (a) { return a.id === pickedOwnedId; }) || null;
        } else if (app.INTIMATE_ARTIFACTS && app.INTIMATE_ARTIFACTS.length > 0) {
          flavorArtObj = pick(app.INTIMATE_ARTIFACTS);
        }
      } else if (reqArtId && ownedIds.indexOf(reqArtId) !== -1) {
        artObj = (app.INTIMATE_ARTIFACTS || []).find(function (a) { return a.id === reqArtId; }) || null;
      }

      var venue = opts.venue || "auto";
      if (venue === "random") {
        venue = pick(["boudoir", "spring", "boat", "sword_hall", "temple", "star_room", "dungeon"]);
      }

      return {
        style: style,
        styleWasRandom: styleWasRandom,
        artObj: artObj,
        flavorArtObj: flavorArtObj,
        artWasRandom: artWasRandom,
        effectiveArtifactId: artObj ? artObj.id : (flavorArtObj ? flavorArtObj.id : ""),
        venue: venue
      };
    },

    areRolesNaturalPair: function (roleA, roleB) {
      if (roleA === "hu" || roleB === "hu") return true;
      return (roleA === "gong" && roleB === "shou") || (roleA === "shou" && roleB === "gong");
    },

    // Strict Top/Bottom role compatibility & locking rules
    evaluatePairRoles: function (a, b, isImprisonedCaptorB) {
      if (!a || !b) return { allowed: false, canSwitch: false, forcedTopId: null, mode: "invalid", reason: "無效角色。" };
      if (isImprisonedCaptorB) {
        return {
          allowed: true, canSwitch: false, forcedTopId: b.id, mode: "imprisoned",
          reason: "囚禁強佔：由 " + b.name + " 居於主導攻位。"
        };
      }
      var ra = a.role, rb = b.role;
      if (ra === "gong" && rb === "shou") {
        return { allowed: true, canSwitch: false, forcedTopId: a.id, mode: "natural", reason: "依雙方攻受定位自然契合：" + a.name + "（主攻）× " + b.name + "（主受）。" };
      }
      if (ra === "shou" && rb === "gong") {
        return { allowed: true, canSwitch: false, forcedTopId: b.id, mode: "natural", reason: "依雙方攻受定位自然契合：" + b.name + "（主攻）× " + a.name + "（主受）。" };
      }
      if (ra === "gong" && rb === "hu") {
        return { allowed: true, canSwitch: false, forcedTopId: a.id, mode: "natural", reason: a.name + "為主攻定位，本次固定由其主導、" + b.name + "（互攻）順意承接。" };
      }
      if (ra === "hu" && rb === "gong") {
        return { allowed: true, canSwitch: false, forcedTopId: b.id, mode: "natural", reason: b.name + "為主攻定位，本次固定由其主導、" + a.name + "（互攻）順意承接。" };
      }
      if (ra === "shou" && rb === "hu") {
        return { allowed: true, canSwitch: false, forcedTopId: b.id, mode: "natural", reason: a.name + "為主受定位，本次固定由 " + b.name + "（互攻）主導、" + a.name + "承接。" };
      }
      if (ra === "hu" && rb === "shou") {
        return { allowed: true, canSwitch: false, forcedTopId: a.id, mode: "natural", reason: b.name + "為主受定位，本次固定由 " + a.name + "（互攻）主導、" + b.name + "承接。" };
      }
      if (ra === "hu" && rb === "hu") {
        return { allowed: true, canSwitch: true, forcedTopId: null, mode: "switch", reason: "雙方皆為「互攻」，可依心意自由選擇本次誰為攻、誰為受。" };
      }
      var npcObj = a.isProtagonist ? b : a;
      if (ra === "gong" && rb === "gong") {
        if (a.atk >= b.atk * 1.3) {
          return { allowed: true, canSwitch: false, forcedTopId: a.id, mode: "overpower", reason: "雙攻壓制：" + a.name + "武力遠勝對手（達 1.3 倍以上），強勢壓制 " + b.name + " 居於主導之位！" };
        }
        if (b.atk >= a.atk * 1.3) {
          return { allowed: true, canSwitch: false, forcedTopId: b.id, mode: "overpower", reason: "雙攻壓制：" + b.name + "武力遠勝對手（達 1.3 倍以上），強勢壓制 " + a.name + " 居於主導之位！" };
        }
        if (npcObj.love >= 95) {
          return { allowed: true, canSwitch: true, forcedTopId: null, mode: "compromise", reason: "為愛讓步：" + npcObj.name + "好感已達 95 以上，願為摯愛破例退讓上下，本次可任選體位。" };
        }
        return {
          allowed: false, canSwitch: false, forcedTopId: null, mode: "conflict_gong",
          reason: "雙攻相撞：雙方皆為「主攻」定位，彼此不願屈居人下！須有一方武力壓制對手（達 1.3 倍以上）、令對方好感達 95 為愛破例，或邀附近「受／互攻」男修展開 3P 以上合歡。"
        };
      }
      if (ra === "shou" && rb === "shou") {
        if (npcObj.love >= 95) {
          return { allowed: true, canSwitch: true, forcedTopId: null, mode: "compromise", reason: "為愛反攻：" + npcObj.name + "好感已達 95 以上，情深難抑願破例反攻主導，本次可任選體位。" };
        }
        return {
          allowed: false, canSwitch: false, forcedTopId: null, mode: "conflict_shou",
          reason: "雙受相逢：雙方皆為「主受」定位，雙修難以分出上下！可邀附近一位「攻／互攻」男修展開 3P 以上合歡，或待對方好感達 95 觸發為愛破例反攻。"
        };
      }
      return { allowed: true, canSwitch: true, forcedTopId: null, mode: "switch", reason: "" };
    },

    resolveTopBottom: function (a, b, chosenTopId) {
      var evalRes = this.evaluatePairRoles(a, b, false);
      if (evalRes.forcedTopId === a.id) return { top: a, bottom: b };
      if (evalRes.forcedTopId === b.id) return { top: b, bottom: a };
      if (chosenTopId === a.id) return { top: a, bottom: b };
      if (chosenTopId === b.id) return { top: b, bottom: a };
      if (a.role === "gong" && b.role !== "gong") return { top: a, bottom: b };
      if (b.role === "gong" && a.role !== "gong") return { top: b, bottom: a };
      if (a.role === "shou" && b.role !== "shou") return { top: b, bottom: a };
      if (b.role === "shou" && a.role !== "shou") return { top: a, bottom: b };
      return Math.random() < 0.5 ? { top: a, bottom: b } : { top: b, bottom: a };
    },

    // --- Location, Residence, Marriage & Proximity Helpers ---

    isMarriedToOther: function (p) {
      return !!(p && !p.isProtagonist && p.partnerId !== null && p.partnerId !== undefined && p.partnerId !== 0);
    },

    isNpcAbducted: function (p) {
      return !!(p && !p.isProtagonist && p.abductedBy !== null && p.abductedBy !== undefined);
    },

    // Unified blood-kin check (parent-child in either direction, or shared biological parent for siblings across generations)
    isBloodKin: function (a, b) {
      if (!a || !b || a.id === b.id) return false;
      var pa = a.parents || [];
      var pb = b.parents || [];
      if (pb.indexOf(a.id) !== -1 || pa.indexOf(b.id) !== -1) return true;
      for (var i = 0; i < pa.length; i++) {
        if (pa[i] !== null && pa[i] !== undefined && pb.indexOf(pa[i]) !== -1) return true;
      }
      return false;
    },

    hasOfficialHarem: function (world) {
      var w = world || this.world;
      var protag = w && w.protagonist;
      if (!w || !protag) return false;
      if (protag.partnerId !== null && protag.partnerId !== undefined) {
        var sp = this.getPerson(protag.partnerId);
        if (sp && sp.live && (!sp.fly || w.inImmortalRealm)) return true;
      }
      var cIds = protag.concubineIds || [];
      for (var i = 0; i < cIds.length; i++) {
        var c = this.getPerson(cIds[i]);
        if (c && c.live && (!c.fly || w.inImmortalRealm)) return true;
      }
      return false;
    },

    getOfficialHaremCount: function (world) {
      var w = world || this.world;
      var protag = w && w.protagonist;
      if (!w || !protag) return 0;
      var cnt = 0;
      if (protag.partnerId !== null && protag.partnerId !== undefined) {
        var sp = this.getPerson(protag.partnerId);
        if (sp && sp.live && (!sp.fly || w.inImmortalRealm)) cnt++;
      }
      var cIds = protag.concubineIds || [];
      for (var i = 0; i < cIds.length; i++) {
        var c = this.getPerson(cIds[i]);
        if (c && c.live && (!c.fly || w.inImmortalRealm)) cnt++;
      }
      return cnt;
    },

    // Strict permanent Cave Abode residents: spouse, consorts, cauldrons, spirit companions, disciples, unmarried children
    isAbodePermanentResident: function (p, world) {
      var w = world || this.world;
      if (!p || !w || p.isProtagonist) return false;
      if (this.isNpcAbducted(p)) return false;
      if (p.partnerId === 0) return true;
      if (p.isConsortOfProtag && !this.isMarriedToOther(p)) return true;
      if (p.isCauldron) return true;
      if (p.specialType) return true;
      if (p.masterId === 0 && !this.isMarriedToOther(p)) return true;
      if (p.parents && p.parents.indexOf(0) !== -1 && !this.isMarriedToOther(p)) return true;
      return false;
    },

    // Temporary Cave Abode guest stay (expires strictly after guestUntilDay; never permanent and never married-to-other)
    isAbodeGuest: function (p, world) {
      var w = world || this.world;
      if (!p || !w || p.isProtagonist) return false;
      if (this.isNpcAbducted(p)) return false;
      if (this.isAbodePermanentResident(p, w)) return false;
      if (this.isMarriedToOther(p)) return false;
      return !!(p.guestUntilDay && p.guestUntilDay >= this.getTotalDays(w));
    },

    // Consummate an NPC x NPC Dao-partner marriage so virginity & Yuan Yang match their roles accurately
    consummateNpcMarriage: function (a, b) {
      if (!a || !b || a.isProtagonist || b.isProtagonist) return;
      a.lostYang = true;
      b.lostYang = true;
      a.guestUntilDay = 0;
      b.guestUntilDay = 0;
      if (a.isConsortOfProtag) a.isConsortOfProtag = false;
      if (b.isConsortOfProtag) b.isConsortOfProtag = false;
      if (a.role === "hu" && b.role === "hu") {
        if (a.rearVirgin) { a.rearVirgin = false; a.firstRearBreakerId = b.id; a.firstRearBreakerName = b.name; }
        if (b.rearVirgin) { b.rearVirgin = false; b.firstRearBreakerId = a.id; b.firstRearBreakerName = a.name; }
      } else if (a.role === "shou" || b.role === "shou") {
        if (a.role === "shou" && a.rearVirgin) { a.rearVirgin = false; a.firstRearBreakerId = b.id; a.firstRearBreakerName = b.name; }
        if (b.role === "shou" && b.rearVirgin) { b.rearVirgin = false; b.firstRearBreakerId = a.id; b.firstRearBreakerName = a.name; }
      } else if (a.role === "hu" && b.role === "gong") {
        if (a.rearVirgin) { a.rearVirgin = false; a.firstRearBreakerId = b.id; a.firstRearBreakerName = b.name; }
      } else if (b.role === "hu" && a.role === "gong") {
        if (b.rearVirgin) { b.rearVirgin = false; b.firstRearBreakerId = a.id; b.firstRearBreakerName = a.name; }
      } else {
        var posC = this.resolveTopBottom(a, b);
        if (posC && posC.bottom && posC.bottom.rearVirgin) {
          posC.bottom.rearVirgin = false;
          posC.bottom.firstRearBreakerId = posC.top.id;
          posC.bottom.firstRearBreakerName = posC.top.name;
        }
      }
    },

    // Unified liberty check: true whenever protagonist is locked as a cauldron or imprisoned by an obsessive NPC
    isProtagRestricted: function (world) {
      var w = world || this.world;
      if (!w) return false;
      return w.cauldronMasterId !== null || w.imprisonedBy !== null;
    },

    getProtagRestrictedMsg: function (verb, world) {
      var w = world || this.world;
      var actionTxt = verb || "執行此項行動";
      if (w && w.cauldronMasterId !== null) {
        return "你正被鎖靈紋囚作爐鼎，暫無法" + actionTxt + "，請先於警訊欄設法脫困！";
      }
      return "你正被囚禁於密室之中，暫無法" + actionTxt + "！";
    },

    // Master-Disciple unified helpers: active mortal disciples, fellow disciples, acceptance odds & exit cleanup
    getSectArtsBonus: function (person, world) {
      var res = { atkPct: 0, expPct: 0, lvupAdd: 0, deathSub: 0, dualPct: 0 };
      if (!person || !app.getSectArtById) return res;
      var w = world || this.world;
      var artIds = person.isProtagonist ? ((w && w.learnedSectArts) || []) : (person.learnedArts || []);
      for (var i = 0; i < artIds.length; i++) {
        var art = app.getSectArtById(artIds[i]);
        if (!art) continue;
        res.atkPct += art.atkPct || 0;
        res.expPct += art.expPct || 0;
        res.lvupAdd += art.lvupAdd || 0;
        res.deathSub += art.deathSub || 0;
        res.dualPct += art.dualPct || 0;
      }
      if (!person.isProtagonist && person.discipleTrack && app.DISCIPLE_TRACKS && app.DISCIPLE_TRACKS[person.discipleTrack]) {
        var tr = app.DISCIPLE_TRACKS[person.discipleTrack];
        res.atkPct += tr.atkPct || 0;
        res.expPct += tr.expPct || 0;
      }
      // v33: Custom Sect Founder Signature Art applies to founder & all custom sect members (fami === 100)
      if (w && w.customSectName && w.customSect && w.customSect.signatureArtId && person.fami === 100 && this.CUSTOM_SECT_SIGNATURE_ARTS) {
        var csArt = this.CUSTOM_SECT_SIGNATURE_ARTS[w.customSect.signatureArtId];
        if (csArt) {
          res.atkPct += csArt.atkPct || 0;
          res.expPct += csArt.expPct || 0;
          res.lvupAdd += csArt.lvupAdd || 0;
          res.deathSub += csArt.deathSub || 0;
          res.dualPct += csArt.dualPct || 0;
        }
      }
      return res;
    },

    getActiveDisciples: function (person, world) {
      var w = world || this.world;
      if (!w || !person) return [];
      var ids = person.discipleIds || [];
      var seen = {};
      var out = [];
      for (var i = 0; i < ids.length; i++) {
        var did = ids[i];
        if (seen[did]) continue;
        seen[did] = true;
        var d = this.getPerson(did);
        if (d && d.live && !d.fly && d.masterId === person.id && !d.isCauldron) {
          out.push(d);
        }
      }
      return out;
    },

    getMasterFellowDisciples: function (person, world) {
      var w = world || this.world;
      if (!w || !person || person.masterId === null || person.masterId === undefined) return [];
      var mst = this.getPerson(person.masterId);
      if (!mst) return [];
      return this.getActiveDisciples(mst, w).filter(function (d) { return d.id !== person.id; });
    },

    getApprenticeChance: function (npc, world) {
      var w = world || this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !npc) return 0;
      var orig = app.getOriginById ? app.getOriginById(protag.originId || w.originId) : null;
      var origMod = orig ? (orig.tier === "good" ? 0.18 : (orig.tier === "poor" ? -0.14 : 0)) : 0;
      var lgMod = protag.linggen <= 2 ? 0.20 : (protag.linggen <= 4 ? 0.08 : -0.10);
      var sectMod = (npc.fami === protag.fami) ? 0.16 : 0;
      return clamp(0.32 + ((npc.love || 0) / 100) * 0.40 + origMod + lgMod + sectMod, 0.15, 0.96);
    },

    cleanupMasterDiscipleOnExit: function (person, reasonTag) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !person || person.isProtagonist) return;
      // 1. If exiting person was protagonist's current master, free protag.masterId so protagonist is never softlocked!
      if (protag.masterId === person.id) {
        protag.masterId = null;
        if (person.discipleIds) person.discipleIds = person.discipleIds.filter(function (id) { return id !== 0; });
        var mReason = reasonTag === "ascend" ? "已破界飛升上界" : (reasonTag === "cauldron" ? "已遭鎖靈收作爐鼎" : "已仙逝離塵");
        this.addLog("【師徒緣盡】恩師" + app.pLink(person) + mReason + "，師徒名分銘記於心，你自此不再受門下束縛。", {
          aboutProtag: true, highlight: reasonTag === "ascend" ? "gold" : "danger", personIds: [0, person.id]
        });
      }
      // 2. If exiting person was protagonist's disciple, immediately release the disciple slot
      if (person.masterId === 0 || (protag.discipleIds && protag.discipleIds.indexOf(person.id) !== -1)) {
        protag.discipleIds = (protag.discipleIds || []).filter(function (id) { return id !== person.id; });
        if (person.masterId === 0) person.masterId = null;
      }
      // 3. Clean NPC-to-NPC master-disciple pointers on death/ascension/cauldron
      if (person.masterId !== null && person.masterId !== undefined) {
        var oldM = this.getPerson(person.masterId);
        if (oldM && oldM.discipleIds) {
          oldM.discipleIds = oldM.discipleIds.filter(function (id) { return id !== person.id; });
        }
        person.masterId = null;
      }
      if (person.discipleIds && person.discipleIds.length) {
        for (var i = 0; i < person.discipleIds.length; i++) {
          var subD = this.getPerson(person.discipleIds[i]);
          if (subD && !subD.isProtagonist && subD.masterId === person.id) subD.masterId = null;
        }
        person.discipleIds = [];
      }
    },

    syncAbodeResidentsLocation: function (world) {
      var w = world || this.world;
      if (!w || !w.protagonist) return;
      var homeLoc = this.getHomeLocFami(w);
      var all = this.getAllPersons();
      for (var i = 0; i < all.length; i++) {
        var x = all[i];
        if (x.isProtagonist || !x.live || x.fly || this.isNpcAbducted(x)) continue;
        if (x.isCauldron || this.isAbodePermanentResident(x, w)) {
          x.locFami = homeLoc;
        }
      }
    },

    // Keep dynamic Custom Sect (id 100) cleanly synced with active world across New Game / Load / Import
    syncCustomSectRegistry: function (world) {
      var w = world || this.world;
      if (w && w.customSectName) {
        var sName = w.customSectName;
        app.SECTS[100] = {
          id: 100, name: sName, type: "自創仙宗", yangBonus: 2, act1Days: 14, feelNeed: 25,
          desc: "由主角親手開山創立的九州新興仙門。",
          jobs: { 0: "門下弟子", 1: "護法長老", 2: "副宗主", 3: "開山宗主" },
          portraitKey: "sect_hehuan", accent: "#F6DF87"
        };
        if (app.SECT_MAP_COORDS) {
          app.SECT_MAP_COORDS[100] = {
            x: 50, y: 36, region: sName + "主峰 · 自創仙門",
            landmark: "由你親手開闢的護山大陣與主峰靈脈所在，九州新銳道統。",
            specialties: [{ cat: "dan", idx: 14, disc: 0.78 }, { cat: "ore", idx: 1, disc: 0.80 }]
          };
        }
      } else {
        if (app.SECTS && app.SECTS[100]) delete app.SECTS[100];
        if (app.SECT_MAP_COORDS && app.SECT_MAP_COORDS[100]) delete app.SECT_MAP_COORDS[100];
      }
    },

    // Protagonist's home sect coordinate (Cave Abode moves with protagonist upon sect transfer / custom sect founding)
    getHomeLocFami: function (world) {
      var w = world || this.world;
      var protag = w && w.protagonist;
      if (!protag) return 0;
      if (protag.fami === 100 && w.customSectName && app.SECTS[100]) return 100;
      if (app.SECTS[protag.fami]) return protag.fami;
      return 0;
    },

    getProtagSectName: function (world) {
      var w = world || this.world;
      var protag = w && w.protagonist;
      if (!protag) return "合歡宗";
      if (protag.fami === 100 && w.customSectName) return w.customSectName;
      if (protag.fami === 9) return "散修洞府";
      return (app.SECTS[protag.fami] && app.SECTS[protag.fami].name) || "本宗";
    },

    getPersonLocation: function (p, world) {
      var w = world || this.world;
      if (!p || !w) return 0;
      if (p.isProtagonist) {
        if (w.cauldronMasterId !== null) {
          var cm = this.getPerson(w.cauldronMasterId);
          if (cm && cm.live) return cm.locFami !== undefined ? cm.locFami : cm.fami;
        }
        if (w.imprisonedBy !== null) {
          var cap = this.getPerson(w.imprisonedBy);
          if (cap && cap.live) return cap.locFami !== undefined ? cap.locFami : cap.fami;
        }
        return p.locFami !== undefined ? p.locFami : this.getHomeLocFami(w);
      }
      if (p.specialType) {
        return this.getPersonLocation(w.protagonist, w);
      }
      if (this.isNpcAbducted(p)) {
        var capLoc = this.getPerson(p.abductedBy);
        return (capLoc && capLoc.live) ? (capLoc.locFami !== undefined ? capLoc.locFami : capLoc.fami) : p.fami;
      }
      if (this.isAbodePermanentResident(p, w) || this.isAbodeGuest(p, w)) return this.getHomeLocFami(w);
      return p.locFami !== undefined ? p.locFami : p.fami;
    },

    getLocationName: function (locFami) {
      if (locFami === 0) return "合歡宗境內";
      if (locFami === 100 && this.world && this.world.customSectName) return this.world.customSectName + "境內";
      if (locFami === 9) return "雲夢散修坊";
      var sect = app.SECTS[locFami];
      return sect ? sect.name : "修真界遊歷中";
    },

    getNearbyIntimatePartners: function (primaryNpcId) {
      var w = this.world;
      var primary = this.getPerson(primaryNpcId);
      if (!w || !primary) return { sceneLoc: 0, sceneLocName: this.getLocationName(0), nearby: [], distantCount: 0 };
      var sceneLoc = this.getPersonLocation(primary, w);
      var nearby = [];
      var distantCount = 0;
      var all = this.getAllPersons();
      for (var i = 0; i < all.length; i++) {
        var x = all[i];
        if (x.isProtagonist || x.id === primary.id || !x.live || x.fly || !x.known || x.age < 16) continue;
        if (this.isNpcAbducted(x) || this.isPostpartum(x)) continue;
        if (x.exp1 < 15) continue;
        var sect = app.SECTS[x.fami];
        if (sect && sect.skill0Req && w.skills.skill0 < sect.skill0Req && !x.specialType) continue;
        if (x.love < this.getFeelThreshold(x) && w.imprisonedBy !== x.id && !x.isCauldron) continue;
        var xLoc = this.getPersonLocation(x, w);
        if (xLoc === sceneLoc || !!x.specialType) {
          nearby.push(x);
        } else {
          distantCount++;
        }
      }
      nearby.sort(function (u, v) { return v.love - u.love; });
      return {
        sceneLoc: sceneLoc,
        sceneLocName: this.getLocationName(sceneLoc),
        nearby: nearby,
        distantCount: distantCount
      };
    },

    inviteToAbode: function (npcId) {
      var w = this.world;
      var protag = w.protagonist;
      var npc = this.getPerson(npcId);
      if (!npc || !npc.live || npc.fly || npc.isProtagonist) return false;
      if (!npc.known) {
        this.emit("toast", "尚未與對方正式結識，無從飛鴿傳書。");
        return false;
      }
      if (npc.age < 16) {
        this.emit("toast", "對方尚未成年。");
        return false;
      }
      if (w.imprisonedBy !== null || w.cauldronMasterId !== null) {
        this.emit("toast", w.cauldronMasterId !== null ? "你正淪為他人爐鼎受制於人，無法傳書邀客！" : "正遭囚禁中，無法傳書邀客至洞府！");
        return false;
      }
      if (this.isNpcAbducted(npc)) {
        var abCapI = this.getPerson(npc.abductedBy);
        this.emit("toast", npc.name + " 正遭 " + (abCapI ? abCapI.name : "強敵") + " 擄走囚禁採補中，須先破陣營救方可重逢！");
        return false;
      }
      if (this.isAbodePermanentResident(npc, w)) {
        this.emit("toast", npc.name + " 目前已常駐主角洞府，無需另行邀約小住。");
        return false;
      }
      if (this.isAbodeGuest(npc, w)) {
        this.emit("toast", npc.name + " 目前已在洞府小住中，無需重複邀約。");
        return false;
      }
      if (this.isMarriedToOther(npc)) {
        this.emit("toast", npc.name + " 已與他人結為道侶，不便留宿你的洞府小住。");
        return false;
      }
      if (npc.enemyIds && npc.enemyIds.indexOf(0) !== -1) {
        this.emit("toast", npc.name + " 與你有仇怨在身，冷然拒收了你的傳書！");
        return false;
      }
      if (npc.love < 50) {
        this.emit("toast", "邀至洞府小住需對方好感達 50 以上（目前 " + Math.floor(npc.love) + "）。");
        return false;
      }
      var curDay = this.getTotalDays(w);
      npc.guestUntilDay = curDay + 29;
      npc.lastContactDay = curDay;
      npc.love = clamp(npc.love + 3, 0, 100);
      this.addLog(
        "【飛鴿邀客 · 洞府小住】" + app.pLink(protag) + "飛鴿傳書相邀，" + app.pLink(npc) + "欣然御劍前來" + this.getProtagSectName(w) + "洞府小住三十日，期間可就近朝夕相伴或共修！",
        { aboutProtag: true, highlight: "pink", personIds: [0, npc.id] }
      );
      app.Audio.chime();
      this.emit("toast", "已邀 " + npc.name + " 前來洞府小住 30 日，現在已身處附近可隨時共修！");
      this.emit("tick", w);
      return true;
    },

    addMutualEnemy: function (a, b) {
      if (!a || !b || a.id === b.id) return;
      if (!a.enemyIds) a.enemyIds = [];
      if (!b.enemyIds) b.enemyIds = [];
      if (a.enemyIds.indexOf(b.id) === -1) a.enemyIds.push(b.id);
      if (b.enemyIds.indexOf(a.id) === -1) b.enemyIds.push(a.id);
    },

    removeMutualEnemy: function (a, b) {
      if (!a || !b) return;
      if (a.enemyIds) a.enemyIds = a.enemyIds.filter(function (id) { return id !== b.id; });
      if (b.enemyIds) b.enemyIds = b.enemyIds.filter(function (id) { return id !== a.id; });
    },

    getJourneyDays: function (world) {
      var w = world || this.world;
      var protag = w.protagonist;
      var base = 18 + Math.min(45, w.journeyCount * 1.4);
      var skillReduce = Math.min(0.60, (w.skills.skill2 - 1) * 0.01);
      var equipReduce = Math.min(0.25, this.getEquipBonus(protag, "journeyPct") / 100);
      var xingjiReduce = this.getSectPerkVal(5, w) / 100; // Xingji Pavilion stargazing shortcut
      return Math.max(5, Math.round(base * Math.max(0.22, 1 - skillReduce - equipReduce - xingjiReduce)));
    },

    getDateStr: function (w) {
      var world = w || this.world;
      return "第" + world.year + "年" + world.month + "月" + world.day + "日";
    },

    getTotalDays: function (w) {
      var world = w || this.world;
      return ((world.year - 1) * 360) + ((world.month - 1) * 30) + world.day;
    },

    // --- Chronicle Logging ---

    addLog: function (text, opts) {
      opts = opts || {};
      var w = this.world;
      var entry = {
        id: w.nextLogId++,
        date: this.getDateStr(w),
        year: w.year,
        text: text,
        aboutProtag: !!opts.aboutProtag,
        isBirthday: !!opts.isBirthday,
        highlight: opts.highlight || null, // 'gold' | 'pink' | 'danger' | 'pregnant'
        personIds: opts.personIds ? opts.personIds.slice() : []
      };
      w.logs.unshift(entry);
      if (w.logs.length > 600) w.logs.length = 600;

      if (opts.personIds && opts.personIds.length) {
        for (var i = 0; i < opts.personIds.length; i++) {
          var p = this.getPerson(opts.personIds[i]);
          if (p) {
            p.history.unshift({ date: entry.date, text: text });
            if (p.history.length > 120) p.history.length = 120;
          }
        }
      }
      return entry;
    },

    getPerson: function (id) {
      if (!this.world) return null;
      if (id === 0) return this.world.protagonist;
      return this.world.persons[id] || null;
    },

    getAllPersons: function () {
      if (!this.world) return [];
      var list = [this.world.protagonist];
      for (var k in this.world.persons) {
        if (Object.prototype.hasOwnProperty.call(this.world.persons, k)) {
          list.push(this.world.persons[k]);
        }
      }
      return list;
    },

    getStarredPersons: function () {
      var list = [];
      if (!this.world) return list;
      for (var k in this.world.persons) {
        if (!Object.prototype.hasOwnProperty.call(this.world.persons, k)) continue;
        var p = this.world.persons[k];
        if (p.starred) list.push(p);
      }
      list.sort(function (a, b) {
        if (a.specialType && !b.specialType) return -1;
        if (!a.specialType && b.specialType) return 1;
        return b.love - a.love;
      });
      return list;
    },

    // --- World Creation ---

    createNewWorld: function (setup) {
      setup = setup || {};
      var world = {
        version: "1.0",
        year: 1,
        month: 1,
        day: 1,
        nextPersonId: 1,
        nextLogId: 1,
        reincarnation: setup.reincarnation || 1,
        generation: setup.generation || 1,
        gameEnded: false,
        protagonist: null,
        persons: {},
        skills: { skill0: 1, skill1: 1, skill2: 1 },
        yang: 3,
        money: 400,
        journeyCount: 0,
        // 17 pill slots matching app.DANS (includes 3 fertility/prenatal items)
        dans: [3, 2, 1, 0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 1, 1, 1, 1],
        herbs: [2, 1, 0, 0, 0, 0, 0, 0],
        ores: [1, 1, 0, 0, 0, 0, 0, 0],
        equips: [],
        abode: {
          spiritVeinLv: 1,
          gardenLv: 1,
          furnaceLv: 1,
          jadeBedLv: 1,
          hotSpringLv: 1,
          studyPavilionLv: 1,
          gardenDays: 0,
          lastHarvestText: "靈田初闢，靜待首批靈草成熟",
          totalCrafted: 0,
          totalForged: 0,
          autoHarvest: false,
          autoStipend: false,
          autoHealDan: false,
          preferredHerbIdx: -1
        },
        jadeSlips: [],
        nextSlipId: 1,
        inImmortalRealm: false,
        immortalMerit: 0,
        immortalBodyLv: 0,
        immortalEmperorTitle: "",
        lastImmortalActionMonth: -99,
        lastImmortalDuelMonth: -99,
        lastMortalAvatarMonth: -99,
        lastEmperorTrialYear: 0,
        lastHeirBlessMonth: -99,
        lastSeasonalGatherKey: "",
        lastCompanionTravelMonth: -99,
        storyArcs: {
          immortalPalace: { stage: 0, done: false, allyId: null },
          remnantSoul: { stage: 0, done: false, spiritNpcId: null }
        },
        lastWorldGrandEventMonth: -99,
        haremHarmony: 50,
        lastHaremDramaMonth: -99,
        lastBirthdayYear: 0,
        lastRankingCeremonyYear: 0,
        pastLifeClaimed: false,
        galleryClaimed: {},
        cauldronMasterId: null,
        cauldronCaptivityDays: 0,
        cauldronVigilance: 0,
        towerFloorCleared: 0,
        lastTowerMonth: -99,
        pendingVisitor: null,
        lastVisitorMonth: -99,
        originFateDone: false,
        customSectName: "",
        customSectElders: [],
        lastCustomTributeMonth: -99,
        expelledFromHehuan: false,
        activeRescues: [],
        nextRescueId: 1,
        reputation: { righteous: 0, demonic: 0, allure: 0 },
        heartDemon: 0,
        protagWanted: 0,
        customSect: { arrayLv: 1, veinLv: 1, hallLv: 1, discipleIds: [], lastRecruitMonth: -99, lastTourneyYear: -99, lastRaidYear: -99, signatureArtId: "" },
        immortalFaction: "yuxiao",
        lastMasterActionMonth: -99,
        lastHeartDemonMonth: -99,
        lastWantedAmbushMonth: -99,
        lastAdultChildEventMonth: -99,
        worldEra: "normal",
        destinyMode: setup.destinyMode || "standard",
        worldRules: {
          pregnancyRate: (setup.worldRules && setup.worldRules.pregnancyRate !== undefined) ? setup.worldRules.pregnancyRate : 0.15,
          eventFreq: (setup.worldRules && setup.worldRules.eventFreq !== undefined) ? setup.worldRules.eventFreq : 1.0,
          allowProtagCauldron: (setup.worldRules && setup.worldRules.allowProtagCauldron !== undefined) ? !!setup.worldRules.allowProtagCauldron : true,
          lifespanScale: (setup.worldRules && setup.worldRules.lifespanScale !== undefined) ? setup.worldRules.lifespanScale : 1.0
        },
        intimateArtifacts: [],
        activeArtifactId: "",
        usedIntimatePools: { duetPostures: [], groupFormations: [], playThemes: [] },
        tournamentRun: null,
        formerMasterIds: [],
        graduatedMasterIds: [],
        learnedSectArts: [],
        lastMasterTeaMonth: -99,
        lastMasterMediateHalfYear: -99,
        lastFellowActMonth: -99,
        rogueVeinLv: 0,
        lastRogueBmMonth: -99,
        lastRogueVeinSeason: -99,
        lastRoguePatronMonth: -99,
        lastSectFestHalfYear: -99,
        inheritedFoeIds: [],
        lastLegacyFoeYear: -99,
        slotNote: "",
        wasEverCauldron: false,
        exLoverIds: [],
        lastExLoverMonth: -99,
        guaranteedTwinBuff: 0,
        originId: setup.originId || "hehuan_heir",
        spiritDust: 2,
        manuals: {},
        gazettes: [],
        unreadGazette: false,
        lastBatchGreetMonth: -99,
        issuedDecreeCount: 0,
        lastWarYear: 0,
        usedPools: { scene: [], mood: [], rescue: [] },
        lastBanquetMonth: -99,
        lastStipendMonth: -99,
        lastLectureQuarter: -99,
        lastDecreeYear: -99,
        lastIntroQuarter: -99,
        sectDiplomacy: [
          { id: "dip_init_1", sectA: 1, sectB: 4, type: "alliance", title: "凌霄宗與萬劍山締結正道伐魔同盟", sinceYear: 1 },
          { id: "dip_init_2", sectA: 2, sectB: 8, type: "trade",    title: "藥王谷與修仙世家共築百草靈商之路", sinceYear: 1 },
          { id: "dip_init_3", sectA: 4, sectB: 20,type: "conflict", title: "萬劍山與魔域在斷魂嶺爆發邊境劍火", sinceYear: 1 }
        ],
        bounties: [],
        sectContribution: 0,
        sectTasks: [],
        sectTaskRefreshMonth: -99,
        sectTaskManualRefreshMonth: -99,
        cauldronNextEscapeDay: 0,
        cauldronNextEndureDay: 0,
        cauldronNextRansomDay: 0,
        cauldronNextRescueDay: 0,
        stats: {
          dualCount: 0,
          groupCount: 0,
          maxGroupSize: 0,
          expeditionCount: 0,
          bountyCount: 0,
          sectTaskCount: 0,
          twinsCount: 0,
          matchmakeCount: 0,
          buddhaDual: false,
          swordDual: false,
          demonDual: false,
          brokeAnyRear: false,
          rescueWinCount: 0,
          heartDemonCleared: 0,
          realm3StageWin: 0,
          stealLoverCount: 0,
          tourneyChampCount: 0
        },
        achievements: {},
        sword: { forged: false, exp: 0, expMax: 18000, spiritId: null, temperLv: 0 },
        egg: { owned: false, species: null, exp: 0, expMax: 14000, petId: null },
        imprisonedBy: null,
        action: { type: "journey", targetId: null, progress: 0, maxProgress: 18, topId: null, creampie: true },
        logs: [],
        memories: [],
        nextMemoryId: 1,
        activeSlot: setup.activeSlot || 1,
        pendingModals: [],
        config: {
          speed: 1,         // 0=fast, 1=normal, 2=slow, 3=very slow, -1=super fast
          autoSaveYears: 5, // 1, 5, 30, 100
          filterLogs: false,
          autoSelect: false,
          maxStarred: 10,
          intimateLength: "long",
          storyFontSize: "md",
          lastVenue: "auto",
          lastStyle: "tender",
          petals: true,
          readingTheme: "dark",
          music: true,
          sfx: true,
          volume: 0.75,
          savedSquadIds: [],
          autoPauseMinorEvents: true,
          notifyOnSlip: true,
          uiFontSize: "lg",
          narrativePref: "balanced"
        },
        soulBondCarryName: setup.soulBondCarryName || null
      };

      this.world = world;

      // Resolve Protagonist origin (supports explicit choice or "random" blind-draw across all 18 Good/Medium/Poor origins)
      var resolvedOriginId = setup.originId || "hehuan_heir";
      if (resolvedOriginId === "random" && app.PROTAG_ORIGINS && app.PROTAG_ORIGINS.length) {
        resolvedOriginId = pick(app.PROTAG_ORIGINS).id;
      }
      var originObj = (app.getOriginById && app.getOriginById(resolvedOriginId)) || (app.PROTAG_ORIGINS && app.PROTAG_ORIGINS[0]);
      world.originId = originObj ? originObj.id : "hehuan_heir";

      var starterTags = originObj && originObj.tier === "poor" ? [] : (originObj && originObj.tier === "medium" ? [0] : [0, 4]);

      // Create Protagonist
      var protag = createPerson(world, {
        isProtagonist: true,
        name: (setup.name || app.PROTAGONIST_DEFAULT_NAME).trim() || app.PROTAGONIST_DEFAULT_NAME,
        role: setup.role || "shou",
        fami: 0,
        job: 0,
        originId: world.originId,
        age: setup.age || 18,
        birthMonth: setup.birthMonth || 5,
        birthDay: setup.birthDay || 18,
        linggen: setup.linggen || generateLinggen(true),
        portraitKey: setup.portraitKey || "protag_1",
        portraitVariant: setup.portraitVariant || 0,
        levelL: 0,
        levelS: 0,
        known: true,
        tags: starterTags
      });
      world.protagonist = protag;

      // Give 1 starter equipment (poor origins get basic grade 0 instead of grade 1)
      var starterEquip = app.createRandomEquipment(originObj && originObj.tier === "poor" ? 0 : 1);
      protag.equipped[starterEquip.slot] = starterEquip;

      // Apply selected Origin Background (Good / Medium / Poor) & Cross-Reincarnation Legacy Bonuses
      if (originObj) {
        if (originObj.constitution) protag.constitution = originObj.constitution;
        if (originObj.bonusMoney) world.money = Math.max(20, world.money + originObj.bonusMoney);
        if (originObj.bonusYang) world.yang = Math.max(0, world.yang + originObj.bonusYang);
        if (originObj.bonusDust) world.spiritDust = (world.spiritDust || 0) + originObj.bonusDust;
        if (originObj.bonusAllure) world.reputation.allure = Math.max(0, world.reputation.allure + originObj.bonusAllure);
        if (originObj.bonusRighteous) world.reputation.righteous = Math.max(0, world.reputation.righteous + originObj.bonusRighteous);
        if (originObj.bonusDemonic) world.reputation.demonic = Math.max(0, world.reputation.demonic + originObj.bonusDemonic);
        if (originObj.id === "cursed_blood") world.heartDemon = 18;
        if (originObj.startBrokenRear) protag.rearVirgin = false;
        if (originObj.id === "cauldron_escapee") protag.lewdness = 22;
        else if (originObj.id === "hehuan_heir") protag.lewdness = 12;
        else if (originObj.id === "music_minstrel") protag.lewdness = 10;
        else if (originObj.id === "rogue_lucky") protag.lewdness = 8;
        if (originObj.startInjuryDays) protag.meridianInjuryDays = originObj.startInjuryDays;
        if (originObj.bonusOres) {
          for (var bo = 0; bo < originObj.bonusOres.length; bo++) world.ores[originObj.bonusOres[bo]]++;
        }
        if (originObj.bonusHerbs) {
          for (var hk in originObj.bonusHerbs) {
            if (Object.prototype.hasOwnProperty.call(originObj.bonusHerbs, hk)) world.herbs[hk] = (world.herbs[hk] || 0) + originObj.bonusHerbs[hk];
          }
        }
        if (originObj.bonusDan) {
          for (var dk in originObj.bonusDan) {
            if (Object.prototype.hasOwnProperty.call(originObj.bonusDan, dk)) world.dans[dk] = (world.dans[dk] || 0) + originObj.bonusDan[dk];
          }
        }
        if (originObj.bonusEquipGrade) {
          world.equips.push(app.createRandomEquipment(originObj.bonusEquipGrade));
        }
        if (originObj.startWithEgg) {
          world.egg.owned = true;
          world.egg.species = Math.random() < 0.5 ? "dragon" : "phoenix";
          world.egg.exp = Math.round(world.egg.expMax * 0.25);
        }
        if (originObj.extraTags) {
          for (var ti = 0; ti < originObj.extraTags.length; ti++) {
            if (protag.tags.indexOf(originObj.extraTags[ti]) === -1) protag.tags.push(originObj.extraTags[ti]);
          }
        }
      }
      var legBonus = this.getLegacyBonuses();
      if (legBonus.startMoney) world.money += legBonus.startMoney;
      if (legBonus.startYang) world.yang += legBonus.startYang;

      protag.atk = this.getMaxAtk(protag, world);

      // Populate all 11 factions (10 Major Sects + Rogue Cultivators) with male cultivators from NAME_POOL
      this.populateInitialWorld(world, protag);

      // Origin extra sect acquaintance or starting rival enemy
      if (originObj && originObj.extraSectFriend !== undefined) {
        var origFriend = this.pickEncounterCandidate(world, [originObj.extraSectFriend], false);
        if (origFriend) {
          origFriend.known = true;
          origFriend.love = clamp(origFriend.love + 25, 0, 100);
        }
      }
      if (originObj && originObj.startWithEnemy) {
        var enemySectPool = originObj.id === "cauldron_escapee" ? [20] : [8, 1, 4, 9];
        var origFoe = this.pickEncounterCandidate(world, enemySectPool, false);
        if (origFoe) {
          origFoe.known = true;
          origFoe.love = 0;
          this.addMutualEnemy(protag, origFoe);
        }
      }

      // Opening tutorial mentor in Hehuan Sect (matching APK eventt00)
      var mentorRole = protag.role === "gong" ? "shou" : (protag.role === "shou" ? "gong" : "hu");
      var seniorBro = createPerson(world, {
        fami: 0,
        job: 0,
        role: mentorRole,
        age: 23,
        levelL: 1,
        levelS: 1,
        biasGood: true,
        known: true,
        starred: true,
        love: 18,
        tags: [0, 9]
      });
      world.persons[seniorBro.id] = seniorBro;

      // Also introduce a second intriguing sect acquaintance (known, not yet starred)
      var rivalAcq = createPerson(world, {
        fami: 1,
        job: 0,
        role: mentorRole,
        age: 24,
        levelL: 1,
        levelS: 2,
        biasGood: true,
        known: true,
        starred: false,
        love: 10,
        tags: [1, 6]
      });
      world.persons[rivalAcq.id] = rivalAcq;

      // If reincarnating with a Soul Bond lover, create them right away!
      if (world.soulBondCarryName) {
        var bonded = createPerson(world, {
          name: world.soulBondCarryName,
          fami: pick([1, 4, 6, 20]),
          job: 1,
          role: mentorRole,
          age: 26,
          levelL: 2,
          levelS: 1,
          biasGood: true,
          known: true,
          starred: true,
          love: 65,
          lust: 45,
          tags: [9, 30] // 專情, 魂契
        });
        world.persons[bonded.id] = bonded;
        this.addLog(app.pLink(bonded) + "憑藉前世刻在元神上的魂契穿越輪迴找到了" + app.pLink(protag) + "，眼眶微紅地克制表達了心悅之情。", {
          aboutProtag: true,
          highlight: "pink",
          personIds: [0, bonded.id]
        });
      }

      var origTierObj = (originObj && app.ORIGIN_TIERS && app.ORIGIN_TIERS[originObj.tier]) || null;
      var origLabelTxt = originObj ? ("以「" + (origTierObj ? origTierObj.short + " · " : "") + originObj.name + "」之身") : "";
      this.addLog(app.pLink(protag) + origLabelTxt + "拜入合歡宗，開啟了屬於自己的修仙與情緣手札。", {
        aboutProtag: true,
        highlight: (originObj && originObj.tier === "poor") ? "danger" : "gold",
        personIds: [0]
      });
      this.addLog(app.pLink(protag) + "在宗門裡認識了負責引領修行的師兄" + app.pLink(seniorBro) + "。點擊黃色人名可查看個人資訊並選擇關注，在中央介面與之增進感情或親密雙修。", {
        aboutProtag: true,
        personIds: [0, seniorBro.id]
      });

      world.action.maxProgress = this.getJourneyDays(world);
      this.syncCustomSectRegistry(world);
      this.refreshMonthlyBounties();
      this.refreshMonthlySectTasks(false);
      this.compileMonthlyGazette(true);
      this.generateJadeSlip(seniorBro, "miss_invite", true);
      this.syncSeenPortraits(world);
      this.paused = false;
      this.modalPaused = false;
      this.uiPaused = false;
      this.saveGame(true);
      this.emit("worldInit", world);
      return world;
    },

    populateInitialWorld: function (world, protag) {
      var sectIds = app.SECT_LIST;
      for (var i = 0; i < sectIds.length; i++) {
        var fid = sectIds[i];
        var sect = app.SECTS[fid];

        // 1. Sect Leader (all formal sects use job=3; Rogue Cultivators use job=2 散修宿老)
        var leaderJob = (fid === 9) ? 2 : 3;
        var leaderTags = [4, 2];
        if (fid === 20) leaderTags.push(28, 15); // 魔皇: 真魔之血, 修魔
        var leader = createPerson(world, {
          fami: fid,
          job: leaderJob,
          levelL: randInt(5, 7),
          levelS: randInt(1, 3),
          age: randInt(260, 620),
          biasGood: true,
          tags: leaderTags
        });
        world.persons[leader.id] = leader;

        // 2. Special Iconic Titles: 劍尊(4), 佛子(6)
        if (fid === 4) {
          var swordLord = createPerson(world, {
            fami: 4, job: 4, levelL: randInt(5, 6), levelS: randInt(1, 3),
            age: randInt(120, 320), biasGood: true, tags: [6, 29, 13] // 天生劍骨, 破天劍意, 無情道
          });
          world.persons[swordLord.id] = swordLord;
        }
        if (fid === 6) {
          var buddhaSon = createPerson(world, {
            fami: 6, job: 4, levelL: randInt(4, 6), levelS: randInt(1, 3),
            age: randInt(80, 220), biasGood: true, tags: [7, 27, 9] // 無垢靈體, 聖蓮化身, 專情
          });
          world.persons[buddhaSon.id] = buddhaSon;
        }

        // 3. 2 Elders / Peak Masters (never duplicate leaderJob!)
        for (var e = 0; e < 2; e++) {
          var elderJob = (sect.jobs[2] && leaderJob !== 2 && e === 0) ? 2 : 1;
          var elder = createPerson(world, {
            fami: fid,
            job: elderJob,
            levelL: randInt(3, 5),
            levelS: randInt(0, 3),
            age: randInt(90, 340),
            biasGood: true
          });
          world.persons[elder.id] = elder;
        }

        // 4. 7 Disciples / Members across low-mid realms (so every sect starts with >= 10 unique faces!)
        var discCount = (fid === 4 || fid === 6) ? 6 : 7;
        for (var d = 0; d < discCount; d++) {
          var lvl = d < 3 ? 0 : (d < 5 ? 1 : randInt(2, 3));
          var disc = createPerson(world, {
            fami: fid,
            job: 0,
            levelL: lvl,
            levelS: lvl === 0 ? randInt(1, 8) : randInt(0, 3),
            age: randInt(17, 58) + lvl * 15,
            biasGood: d >= discCount - 2
          });
          if (fid === 20 && disc.tags.indexOf(15) === -1) disc.tags.push(15);
          world.persons[disc.id] = disc;
        }
      }

      // Seed a few existing master-disciple & Dao-partner relationships in the world
      var npcs = [];
      for (var k in world.persons) {
        if (Object.prototype.hasOwnProperty.call(world.persons, k)) npcs.push(world.persons[k]);
      }
      for (var m = 0; m < npcs.length; m++) {
        var cur = npcs[m];
        if (cur.job === 0 && cur.fami !== 9 && !cur.masterId && Math.random() < 0.35) {
          var elders = npcs.filter(function (x) { return x.fami === cur.fami && x.job >= 1 && x.levelL > cur.levelL; });
          if (elders.length > 0) {
            var mst = pick(elders);
            cur.masterId = mst.id;
            mst.discipleIds.push(cur.id);
          }
        }
      }
      // Seed 3 initial Dao-partner male couples (exclude Buddhist sect & master-disciple pairs)
      for (var c = 0; c < 3; c++) {
        var singles = npcs.filter(function (x) { return !x.partnerId && x.fami !== 6; });
        if (singles.length >= 2) {
          var p1 = pick(singles);
          var compatibles = singles.filter(function (x) {
            return x.id !== p1.id && x.masterId !== p1.id && p1.masterId !== x.id && this.areRolesNaturalPair(p1.role, x.role);
          }.bind(this));
          if (compatibles.length > 0) {
            var p2 = pick(compatibles);
            p1.partnerId = p2.id;
            p2.partnerId = p1.id;
            this.consummateNpcMarriage(p1, p2);
          }
        }
      }
      // Seed 2 initial NPC rivalries & ensure at least 3 wanted demons exist on Day 1
      var demonList = npcs.filter(function (x) { return x.fami === 20; });
      for (var di = 0; di < Math.min(3, demonList.length); di++) {
        if (!demonList[di].wantedBounty) {
          demonList[di].wantedBounty = 450 * (demonList[di].levelL + 1);
        }
      }
      for (var fe = 0; fe < 2; fe++) {
        var r1 = pick(npcs);
        var r2 = pick(npcs);
        if (r1 && r2 && r1.id !== r2.id && r1.partnerId !== r2.id && r1.masterId !== r2.id) {
          this.addMutualEnemy(r1, r2);
        }
      }
    },

    // --- Real-Time Simulation Ticker ---

    startLoop: function () {
      this.stopLoop();
      var self = this;
      var intervals = { "-1": 45, 0: 120, 1: 320, 2: 700, 3: 1400 };
      var ms = intervals[this.world ? this.world.config.speed : 1] || 320;
      this.timer = setInterval(function () {
        if (!self.world || self.paused || self.modalPaused || self.uiPaused || self.world.gameEnded) return;
        self.tickDay();
        self.emit("tick", self.world);
      }, ms);
    },

    stopLoop: function () {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    },

    setSpeed: function (speed) {
      if (!this.world) return;
      this.world.config.speed = speed;
      this.startLoop();
      this.emit("configChanged", this.world);
    },

    togglePause: function () {
      this.paused = !this.paused;
      this.emit("pauseChanged", this.paused);
    },

    advanceDays: function (days) {
      if (!this.world || this.world.gameEnded) return;
      for (var i = 0; i < days; i++) {
        if (this.modalPaused || this.uiPaused || this.world.gameEnded) break;
        this.tickDay();
      }
      this.emit("tick", this.world);
    },

    // --- Core Daily Tick ---

    tickDay: function () {
      var w = this.world;
      var protag = w.protagonist;
      if (!protag.live || (protag.fly && !w.inImmortalRealm)) return;

      // Advance calendar (30 days/month, 12 months/year)
      w.day++;
      var newMonth = false;
      var newYear = false;
      if (w.day > 30) {
        w.day = 1;
        w.month++;
        newMonth = true;
        if (w.month > 12) {
          w.month = 1;
          w.year++;
          newYear = true;
        }
      }

      var totalDays = this.getTotalDays(w);

      // 1. Protagonist passive cultivation & birthday & lifespan
      this.tickPersonPassive(protag, totalDays, newYear);
      if (!protag.live) return;

      // Forced healing check (<30% maxAtk) & v32 Spirit-Child auto-heal with Rejuvenation Pill
      var protagMaxAtk = this.getMaxAtk(protag, w);
      if (w.abode && w.abode.autoHealDan && (w.abode.furnaceLv || 1) >= 2 && (w.dans[0] || 0) > 0 && !this.isProtagRestricted(w)) {
        if (protag.atk < protagMaxAtk * 0.45 || (protag.meridianInjuryDays || 0) > 0) {
          w.dans[0]--;
          var hadInjAuto = (protag.meridianInjuryDays || 0) > 0;
          protag.atk = protagMaxAtk;
          protag.meridianInjuryDays = 0;
          this.addLog("【靈童奉丹】洞府靈童見" + app.pLink(protag) + (hadInjAuto ? "身負經脈暗傷" : "氣血垂危") + "，及時奉上「還春丹」一枚，武力盡復且暗傷全消（剩餘 " + w.dans[0] + " 枚）！", {
            aboutProtag: true, highlight: "gold", personIds: [0]
          });
        }
      }
      if (protag.atk < protagMaxAtk * 0.3 && w.action.type !== "heal" && !w.imprisonedBy && w.cauldronMasterId === null) {
        w.action = { type: "heal", targetId: null, progress: 0, maxProgress: 100, topId: null, creampie: true };
        this.addLog(app.pLink(protag) + "傷勢過重，被迫進入養傷狀態。", { aboutProtag: true, highlight: "danger", personIds: [0] });
      }

      // 2. Protagonist current action progress (or Captive Cauldron periodic extraction!)
      if (w.cauldronMasterId !== null) {
        this.tickProtagAsCauldron(totalDays);
      } else {
        this.tickProtagAction(totalDays);
      }
      // Every 10 days: obedient Cave Abode cauldrons passively refine qi for protagonist
      if (totalDays % 10 === 0 && w.cauldronMasterId === null) {
        this.tickCauldronPassiveYield();
      }

      // 3. Pregnancy ticks, Urgent 30-day NPC Rescue countdowns & Abducted Captivity Extraction ticks
      this.tickPregnancies();
      this.tickActiveRescues();
      this.tickAbductedNpcs();

      // 3b. Cave Abode daily spirit vein & spirit garden production
      this.tickAbode();

      // 4. All NPCs daily passive updates & autonomous world simulation
      var npcIds = Object.keys(w.persons);
      for (var i = 0; i < npcIds.length; i++) {
        var npc = w.persons[npcIds[i]];
        if (!npc.live) continue;
        if (npc.fly) {
          // Ascended immortals gently recover energy in Taixu Immortal Domain
          if (w.inImmortalRealm) {
            var immMaxE1 = this.getMaxExp1(npc);
            npc.exp1 = Math.min(immMaxE1, (npc.exp1 || 0) + Math.max(10, Math.round(immMaxE1 * 0.12)));
          }
          continue;
        }
        this.tickPersonPassive(npc, totalDays, newYear);

        // Affection & lust decay for known NPCs (mitigated by Miaoyin Sect affinity)
        if (npc.known && w.action.targetId !== npc.id) {
          var gap = totalDays - (npc.lastContactDay || 0);
          if (gap > 90 && npc.love > 0 && npc.love < 100 && !npc.specialType) {
            var decayRate = 0.03 * (1 - this.getSectPerkVal(3, w) / 100);
            if (npc.tags.indexOf(9) !== -1) decayRate *= 0.45; // 專情
            if (npc.tags.indexOf(10) !== -1) decayRate *= 1.8; // 多情
            npc.love = Math.max(0, npc.love - decayRate);
          }
          if (gap > 60 && npc.lust > 0) {
            npc.lust = Math.max(0, npc.lust - 0.04);
          }
        }
      }

      // 5. Autonomous living world events (active daily relationship evolution even when player is idle!)
      if (Math.random() < 0.85 && !this.modalPaused) {
        this.runAutonomousWorldEvent();
      }
      if (Math.random() < 0.45 && !this.modalPaused) {
        this.runAutonomousWorldEvent();
      }
      // Monthly NPC-NPC intimacy & marriage & birth dynamics + monthly bounty board refresh
      if (newMonth) {
        this.runMonthlyWorldDynamics();
        this.refreshMonthlyBounties();
        this.refreshMonthlySectTasks(false);
        this.tickNpcCauldronEcosystem(false);
        this.checkSectExpulsion(false);
        if (!w.originFateDone && (w.year >= 2 || protag.levelL >= 1) && w.cauldronMasterId === null && w.imprisonedBy === null && !this.modalPaused && Math.random() < 0.25) {
          this.triggerOriginFateEvent(false);
        }
        // Yaowang Valley quarterly sect-affinity herb gift (Months 3, 6, 9, 12)
        if (w.month % 3 === 0) {
          var ywAff = this.getSectAffinity(2, w);
          if (ywAff.tier >= 1) {
            var qh = clamp(protag.levelL, 0, 7);
            w.herbs[qh] = (w.herbs[qh] || 0) + ywAff.tier;
            this.addLog("【藥王谷交好回饋】藥王谷同道感念交情，按季遣靈鶴致贈「" + app.HERBS[qh].name + "」×" + ywAff.tier + "！", {
              aboutProtag: true, highlight: "gold", personIds: [0]
            });
          }
        }
      }

      // Annual Dynamic World Era shift (Year 2+)
      if (newYear) {
        this.rollAnnualWorldEra();
      }

      // Scheduled World Events: Sect Festivals (M4 & M10 D15), Sect Tournament (every 3 years, M6 D15), Grand Auction (every 2 years, M11 D15)
      if ((w.month === 4 || w.month === 10) && w.day === 15 && !this.isProtagRestricted(w) && !this.isPostpartum(protag)) {
        this.triggerSectFestival();
      }
      if (w.month === 6 && w.day === 15 && w.year % 3 === 0 && !this.isProtagRestricted(w) && !this.isPostpartum(protag)) {
        this.triggerSectTournament();
      }
      if (w.month === 8 && w.day === 15 && w.year % 5 === 0 && !this.isProtagRestricted(w)) {
        this.triggerKyushuRankingCeremony(false);
      }
      if (w.month === 11 && w.day === 15 && w.year % 2 === 0 && !this.isProtagRestricted(w)) {
        this.triggerGrandAuction();
      }
      if (w.month === 9 && w.day === 15 && w.year % 8 === 0 && !this.isProtagRestricted(w) && !this.isPostpartum(protag)) {
        this.triggerRighteousDemonWar();
      }

      // 6. Auto-save check
      if (newYear && w.year % (w.config.autoSaveYears || 5) === 0) {
        this.saveGame(true);
      }
    },

    tickPersonPassive: function (p, totalDays, newYear) {
      var w = this.world;

      // Birthday check
      if (w.month === p.birthMonth && w.day === p.birthDay) {
        p.age++;
        this.handleBirthday(p);
      }

      // Lifespan expiration check
      var maxAge = this.getMaxAge(p);
      if (p.age >= maxAge && p.levelL < 9) {
        this.handleLifespanEnd(p);
        return;
      }

      // Postpartum 30-day rest protection countdown & gentle restoration
      if (p.meridianInjuryDays && p.meridianInjuryDays > 0) {
        p.meridianInjuryDays--;
        if (p.meridianInjuryDays === 0 && p.isProtagonist) {
          this.addLog("【暗傷痊癒】" + app.pLink(p) + "經脈暗傷已徹底平復，修煉速度恢復如常！", { aboutProtag: true, highlight: "gold", personIds: [0] });
        }
      }
      if (p.postpartumDays && p.postpartumDays > 0) {
        p.postpartumDays--;
        var ppMaxAtk = this.getMaxAtk(p, w);
        p.atk = Math.min(ppMaxAtk, p.atk + Math.max(2, ppMaxAtk / 60));
        if (p.postpartumDays === 0 && (p.isProtagonist || p.starred || p.partnerId === 0)) {
          this.addLog("【產後靜養期滿】" + app.pLink(p) + "產後三十日溫補調養圓滿結束，元氣盡復，可重新恢復雙修與外出歷練！", {
            aboutProtag: true, highlight: "gold", personIds: [p.id]
          });
        }
      } else if (p.lactationDays && p.lactationDays > 0) {
        p.lactationDays--;
      }
      if (p.spiritRestDays && p.spiritRestDays > 0) {
        p.spiritRestDays--;
        if (p.spiritRestDays === 0) {
          p.atk = this.getMaxAtk(p, w);
          this.addLog("【靈伴復甦】" + app.pLink(p) + "自本源休養中甦醒重凝靈身，滿載戰意回到你身旁！", {
            aboutProtag: true, highlight: "gold", personIds: [0, p.id]
          });
        }
      }

      // Expire temporary Cave Abode guest stay cleanly when guestUntilDay passes
      if (!p.isProtagonist && p.guestUntilDay && totalDays > p.guestUntilDay) {
        p.guestUntilDay = 0;
        var homeLocExp = this.getHomeLocFami(w);
        if (!this.isAbodePermanentResident(p, w) && p.locFami === homeLocExp && p.fami !== homeLocExp) {
          p.locFami = p.fami;
        }
        if (p.known && p.live && !p.fly && !this.isAbodePermanentResident(p, w)) {
          this.addLog("【小住期滿】" + app.pLink(p) + "在洞府小住期滿，向你拱手辭別返回原宗。", {
            aboutProtag: true, personIds: [0, p.id]
          });
        }
      }

      // Exp & Exp1 recovery
      var maxExp = this.getMaxExp(p);
      if (p.exp < maxExp) {
        p.exp = Math.min(maxExp, p.exp + this.getDailyExp(p));
      }
      var maxExp1 = this.getMaxExp1(p);
      if (p.exp1 < maxExp1) {
        var rec = maxExp1 / 180;
        if (p.tags.indexOf(3) !== -1) rec *= 1.3; // 強壯
        p.exp1 = Math.min(maxExp1, p.exp1 + rec);
      }
      // Gentle natural atk recovery for NPCs
      if (!p.isProtagonist) {
        var maxAtk = this.getMaxAtk(p, w);
        if (p.atk < maxAtk) {
          p.atk = Math.min(maxAtk, p.atk + Math.max(1, maxAtk / 900));
        }
        // NPCs auto-attempt breakthrough when exp full
        if (p.exp >= maxExp && p.levelL < 9 && Math.random() < 0.08) {
          this.attemptBreakthrough(p);
        }
      }
    },

    handleBirthday: function (p) {
      var w = this.world;
      var protag = w.protagonist;
      if (p.isProtagonist) {
        if (this.isProtagRestricted(w)) return;
        // Annual Protagonist Birthday Celebration (interactive gift & exclusive birthday night choice)
        if (w.year > (w.lastBirthdayYear || 0) && !this.modalPaused) {
          var triggeredParty = this.triggerProtagBirthday();
          if (triggeredParty) return;
        }
        // Fallback lightweight gift log when no high-love guests yet (exclude abducted, cauldrons & resentful NPCs)
        var curDayB = this.getTotalDays(w);
        var starred = this.getStarredPersons().filter(function (x) {
          return x.live && !x.fly && x.love >= 45 && !this.isNpcAbducted(x) && !x.isCauldron && curDayB >= (x.resentmentUntilDay || 0);
        }.bind(this));
        if (starred.length > 0) {
          var giver = pick(starred);
          var giftType = randInt(0, 2);
          var giftName = "";
          if (giftType === 0) {
            var dIdx = Math.min(9, protag.levelL + 1);
            w.dans[dIdx]++;
            giftName = app.DANS[dIdx].name;
          } else if (giftType === 1) {
            var hIdx = clamp(protag.levelL, 0, 7);
            w.herbs[hIdx]++;
            giftName = app.HERBS[hIdx].name;
          } else {
            var oIdx = randInt(0, 7);
            w.ores[oIdx]++;
            giftName = app.ORES[oIdx].name;
          }
          giver.love = clamp(giver.love + 2, 0, 100);
          var giverMsg = this.isMarriedToOther(giver)
            ? ("已婚故交" + app.pLink(giver) + "與道侶商議後，遣靈鶴致贈「" + giftName + "」賀你生辰安康。")
            : (app.pLink(giver) + "記得" + app.pLink(protag) + "的生辰，特地將「" + giftName + "」作為生日禮物獻上。");
          this.addLog(giverMsg, {
            aboutProtag: true,
            isBirthday: true,
            personIds: [0, giver.id]
          });
        }
      } else if (p.starred && p.love >= 35 && !this.isProtagRestricted(w) && !this.isNpcAbducted(p) && !p.isCauldron && Math.random() < 0.6) {
        p.love = clamp(p.love + 3, 0, 100);
        var bNote = this.isMarriedToOther(p)
          ? (app.pLink(protag) + "遣鶴致贈生辰賀禮予故交" + app.pLink(p) + "，" + app.pLink(p) + "與道侶欣然致謝。")
          : (app.pLink(protag) + "為" + app.pLink(p) + "慶賀生辰，" + app.pLink(p) + "眉眼柔和，心中暖洋洋的。");
        this.addLog(bNote, {
          aboutProtag: true,
          isBirthday: true,
          personIds: [0, p.id]
        });
      }

      // Child Growth Milestones: Age 3 (抓周), Age 5 (Kid), Age 6 (Sect), Age 8 (開靈), Age 10 (Teen), Age 15 (Adult & 及冠)
      if (!p.isProtagonist && p.live && !p.fly && p.parents && p.parents.indexOf(0) !== -1) {
        if (p.age === 3) {
          this.triggerChildMilestone(p, 3);
        } else if (p.age === 5) {
          this.addLog("【愛子成長 · 幼兒入小童】愛子" + app.pLink(p) + "年滿五歲，褪去繈褓稚態換上小童仙袍，愈發靈動乖巧！", {
            aboutProtag: true, highlight: "gold", personIds: [0, p.id]
          });
        } else if (p.age === 6) {
          this.queueModal({
            type: "sectPicker",
            title: "愛子六歲測靈 · 拜師典禮",
            body: "愛子「" + p.name + "」（" + app.ROLES[p.role].name + " · 資質：" + this.getLinggenText(p) + "）已年滿六歲，靈脈初開！\n請為愛子擇一仙門拜師學藝（十五歲成年後將解鎖主角愛子專屬容貌，亦可隨時切換為所選宗門仙袍）：",
            targetPersonId: p.id
          });
        } else if (p.age === 8) {
          this.triggerChildMilestone(p, 8);
        } else if (p.age === 10) {
          this.addLog("【愛子成長 · 小童入少年】愛子" + app.pLink(p) + "年滿十歲，身量抽條換上少年容貌，舉手投足已有翩翩仙資！", {
            aboutProtag: true, highlight: "gold", personIds: [0, p.id]
          });
        } else if (p.age === 15) {
          p.exp = Math.min(this.getMaxExp(p), p.exp + 500);
          p.lvupBonus += 6;
          p.atk = this.getMaxAtk(p, w);
          var cSect = app.SECTS[p.fami] ? app.SECTS[p.fami].name : "合歡宗";
          this.addLog(
            "【冠禮成年】愛子" + app.pLink(p) + "年滿十五歲行加冠大禮，解鎖主角愛子專屬成年立繪（亦可於其個人資訊頁切換為" + cSect + "仙袍或自選愛子容貌），修為與突破機緣皆獲增幅！",
            { aboutProtag: true, highlight: "gold", personIds: [0, p.id] }
          );
          this.triggerChildMilestone(p, 15);
          app.Audio.chime();
        } else if (p.age === 22) {
          this.triggerChildMilestone(p, 22);
        }
        this.syncSeenPortraits(w);
      }
    },

    enrollChildInSect: function (childId, sectId) {
      var w = this.world;
      var child = this.getPerson(childId);
      if (!child || !app.SECTS[sectId]) return;
      child.fami = sectId;
      child.locFami = sectId;
      child.portraitKey = app.pickNpcPortrait(sectId, null, 20, w).key;
      child.exp = Math.min(this.getMaxExp(child), child.exp + 220);
      child.lvupBonus += 5;
      var sectName = app.SECTS[sectId].name;
      this.addLog(
        "【六歲拜師】" + app.pLink(w.protagonist) + "於測靈大典上將愛子" + app.pLink(child) + "送入「" + sectName + "」拜師修行，靈氣與根基大進！",
        { aboutProtag: true, highlight: "gold", personIds: [0, child.id] }
      );
      this.addMemory({
        type: "milestone",
        title: "六歲測靈 · " + child.name + "拜入" + sectName,
        subtitle: "靈根：" + this.getLinggenText(child) + " · 拜入" + sectName,
        paragraphs: ["六歲測靈之日，靈石綻放出耀眼光華。你審慎考量後，決定讓愛子" + child.name + "拜入" + sectName + "門下修習大道。待十五歲加冠成年之時，他便將身披" + sectName + "服飾行走修真界。"],
        results: ["歸屬宗門變更為：" + sectName, "突破機率 +5% · 靈氣 +220"],
        personIds: [0, child.id]
      });
      app.Audio.chime();
    },

    // --- Multi-Generation Heir Succession (子嗣繼承衣缽) ---

    getEligibleHeirs: function () {
      var w = this.world;
      if (!w || !w.protagonist) return [];
      var ids = w.protagonist.childrenIds || [];
      var out = [];
      for (var i = 0; i < ids.length; i++) {
        var c = this.getPerson(ids[i]);
        if (c && c.live && !c.fly && c.age >= 15 && !c.isCauldron && !this.isNpcAbducted(c)) out.push(c);
      }
      return out;
    },

    inheritAsChild: function (childId) {
      var w = this.world;
      var oldProtag = w.protagonist;
      var heir = this.getPerson(childId);
      if (!heir || !heir.live || heir.fly || heir.age < 15 || heir.isCauldron || this.isNpcAbducted(heir)) {
        this.emit("toast", "該子嗣尚未成年、正遭囚禁或無法繼承衣缽（需在世、自由之身且年滿 15 歲）。");
        return false;
      }

      var oldId = w.nextPersonId++;
      var heirOldId = heir.id;
      function remap(id) {
        if (id === 0) return oldId;
        if (id === heirOldId) return 0;
        return id;
      }
      function remapArr(arr) {
        if (!arr || !arr.length) return [];
        return arr.map(remap);
      }
      function remapTextLinks(txt) {
        if (!txt) return txt;
        return txt.replace(/\{\{P:(\d+):([^}]+)\}\}/g, function (_, idStr, nm) {
          return "{{P:" + remap(parseInt(idStr, 10)) + ":" + nm + "}}";
        });
      }

      // Collect all persons once before swapping map entries
      var allPersons = [oldProtag];
      for (var k in w.persons) {
        if (Object.prototype.hasOwnProperty.call(w.persons, k)) allPersons.push(w.persons[k]);
      }

      // Apply exact bijective ID remap across all person objects
      for (var i = 0; i < allPersons.length; i++) {
        var p = allPersons[i];
        p.id = remap(p.id);
        if (p.partnerId !== null && p.partnerId !== undefined) p.partnerId = remap(p.partnerId);
        if (p.masterId !== null && p.masterId !== undefined) p.masterId = remap(p.masterId);
        p.parents = remapArr(p.parents);
        p.discipleIds = remapArr(p.discipleIds);
        p.childrenIds = remapArr(p.childrenIds);
        p.enemyIds = remapArr(p.enemyIds);
        p.concubineIds = remapArr(p.concubineIds);
        if (p.firstRearBreakerId !== null && p.firstRearBreakerId !== undefined) {
          p.firstRearBreakerId = remap(p.firstRearBreakerId);
        }
        if (p.abductedBy !== null && p.abductedBy !== undefined) {
          p.abductedBy = remap(p.abductedBy);
        }
        if (p.pregnant && p.pregnant.fatherId !== undefined) {
          p.pregnant.fatherId = remap(p.pregnant.fatherId);
        }
        p.isConsortOfProtag = false;
        p.starred = false;
        if (p.history) {
          for (var hi = 0; hi < p.history.length; hi++) {
            p.history[hi].text = remapTextLinks(p.history[hi].text);
          }
        }
      }

      // Remap logs, memories, rescues, jade slips & world pointers
      for (var li = 0; li < w.logs.length; li++) {
        w.logs[li].text = remapTextLinks(w.logs[li].text);
        if (w.logs[li].personIds) w.logs[li].personIds = remapArr(w.logs[li].personIds);
      }
      for (var mi = 0; mi < (w.memories || []).length; mi++) {
        w.memories[mi].personIds = remapArr(w.memories[mi].personIds);
      }
      if (w.activeRescues && w.activeRescues.length) {
        for (var ri = 0; ri < w.activeRescues.length; ri++) {
          w.activeRescues[ri].victimId = remap(w.activeRescues[ri].victimId);
          w.activeRescues[ri].captorId = remap(w.activeRescues[ri].captorId);
        }
        w.activeRescues = w.activeRescues.filter(function (r) { return r.victimId !== 0; });
      }
      if (w.jadeSlips && w.jadeSlips.length) {
        w.jadeSlips = w.jadeSlips.filter(function (sl) { return sl && sl.senderId !== heirOldId; });
        for (var si = 0; si < w.jadeSlips.length; si++) {
          if (w.jadeSlips[si].senderId !== undefined) w.jadeSlips[si].senderId = remap(w.jadeSlips[si].senderId);
        }
      }
      if (w.sword.spiritId !== null) w.sword.spiritId = remap(w.sword.spiritId);
      if (w.egg.petId !== null) w.egg.petId = remap(w.egg.petId);
      if (w.customSectElders && w.customSectElders.length) {
        w.customSectElders = remapArr(w.customSectElders).filter(function (id) { return id !== 0; });
      }
      if (w.customSect && w.customSect.discipleIds && w.customSect.discipleIds.length) {
        w.customSect.discipleIds = remapArr(w.customSect.discipleIds).filter(function (id) { return id !== 0; });
      }

      // Update map & protagonist slot
      delete w.persons[heirOldId];
      oldProtag.isProtagonist = false;
      oldProtag.concubineIds = [];
      oldProtag.known = true;
      oldProtag.starred = true;
      oldProtag.love = 95;
      w.persons[oldId] = oldProtag;

      heir.isProtagonist = true;
      heir.known = true;
      heir.starred = false;
      heir.abductedBy = null;
      heir.longTermCaptive = false;
      heir.isCauldron = false;
      heir.concubineIds = [];
      w.protagonist = heir;
      w.inImmortalRealm = false;
      w.exLoverIds = [];
      w.formerMasterIds = [];
      w.graduatedMasterIds = [];
      w.cauldronVigilance = 0;
      w.originFateDone = true;
      w.lastLegacyFoeYear = w.year;
      // Preserve up to 3 living mortal enemies of the previous generation for Gen-2+ vendetta encounters
      w.inheritedFoeIds = (oldProtag.enemyIds || []).filter(function (fid) {
        var fe = this.getPerson(fid);
        return fe && !fe.isProtagonist && fe.live && !fe.fly && !this.isBloodKin(heir, fe) && fe.partnerId !== 0;
      }.bind(this)).slice(0, 3);
      if (heir.originId) w.originId = heir.originId;

      // Also star heir's other parent & partner (if any) for immediate family continuity
      for (var pi = 0; pi < heir.parents.length; pi++) {
        var par = this.getPerson(heir.parents[pi]);
        if (par && !par.isProtagonist) {
          par.known = true;
          par.starred = true;
          par.love = Math.max(par.love || 0, 85);
        }
      }
      if (heir.partnerId !== null) {
        var hp = this.getPerson(heir.partnerId);
        if (hp) { hp.known = true; hp.starred = true; }
      }

      w.generation = (w.generation || 1) + 1;
      w.gameEnded = false;
      w.imprisonedBy = null;
      w.cauldronMasterId = null;
      if (oldProtag.fami === 100 && heir.fami === 100) {
        heir.job = 3;
        oldProtag.job = 1;
      }
      heir.locFami = this.getHomeLocFami(w);
      this.syncAbodeResidentsLocation(w);
      if (heir.fami !== oldProtag.fami) {
        w.sectTaskRefreshMonth = -99;
        this.refreshMonthlySectTasks(false);
      }
      w.action = { type: "journey", targetId: null, progress: 0, maxProgress: this.getJourneyDays(w), topId: null, creampie: true };
      heir.atk = this.getMaxAtk(heir, w);

      this.addLog(
        "【薪火相傳 · 第 " + w.generation + " 代】" + app.pLink(heir) + "承接先親" + app.pLink(oldProtag) + "衣缽與洞府基業，以新任主角之身在同方修真大界續寫家族傳奇！",
        { aboutProtag: true, highlight: "gold", personIds: [0, oldId] }
      );
      this.addMemory({
        type: "milestone",
        title: "薪火相傳 · 第 " + w.generation + " 代主角 " + heir.name,
        subtitle: "承襲 " + oldProtag.name + " 之衣缽與仙界脈絡",
        paragraphs: ["歲月流轉，血脈生生不息。" + heir.name + "正式接掌洞府、靈脈與儲物寶庫，承繼父親" + oldProtag.name + "留下的仙門人脈與無上功法，開啟第 " + w.generation + " 代的全新修仙手札。"],
        results: ["保留全部現存修士、家族族譜、洞府等級與道具庫存", "世代推進至：第 " + w.generation + " 代"],
        personIds: [0, oldId]
      });

      var heirTitleTag = oldProtag.fly
        ? "飛升仙尊之子"
        : (oldProtag.job >= 3 || w.customSectName ? "仙門少主" : (oldProtag.fami === 9 ? "傳奇散修後裔" : "修仙世家少主"));
      var legacyFoeHint = w.inheritedFoeIds.length > 0
        ? ("\n此外，先親昔日結下的 " + w.inheritedFoeIds.length + " 位宿敵仍存於世，日後行走江湖須防舊仇尋蹤！")
        : "";
      this.queueModal({
        type: "choices",
        title: "薪火相傳 · " + heirTitleTag + "「" + heir.name + "」登基開篇",
        body: "你以「" + heirTitleTag + "」身分正式接掌洞府靈脈，踏上第 " + w.generation + " 代修仙征途。" + legacyFoeHint + "\n請抉擇你接掌基業後的首要開局方針：",
        choices: [
          {
            label: "清點先親寶庫 · 啟封傳家資源",
            desc: "立即獲得 1200 靈石、器魂石 +4、高階破境丹藥 ×2，資源充沛穩健起手",
            onPick: function () {
              w.money += 1200;
              w.spiritDust = (w.spiritDust || 0) + 4;
              var dIdx = clamp(heir.levelL + 2, 2, 9);
              w.dans[dIdx] = (w.dans[dIdx] || 0) + 2;
              Engine.addLog("【少主開篇 · 啟封寶庫】" + app.pLink(heir) + "清點先親遺澤，獲靈石 +1200、器魂石 +4 與「" + app.DANS[dIdx].name + "」×2！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          },
          {
            label: "參悟血脈遺卷 · 潛心錘鍊道骨",
            desc: "獲得 35% 當前境界靈氣、突破率 +10%、法寶鍛造一件",
            onPick: function () {
              var gExp = Math.round(Engine.getMaxExp(heir) * 0.35);
              heir.exp = Math.min(Engine.getMaxExp(heir), heir.exp + gExp);
              heir.lvupBonus += 10;
              var hEq = app.createRandomEquipment(clamp(heir.levelL + 1, 2, 6));
              w.equips.push(hEq);
              Engine.addLog("【少主開篇 · 血脈覺醒】" + app.pLink(heir) + "閉關參悟先親道卷，靈氣 +" + app.formatNum(gExp) + "、突破率 +10% 並獲「" + hEq.name + "」！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          },
          {
            label: "拜會前代故交 · 廣結仙門人脈",
            desc: "結識 3 位先親舊識或同門俊彥並提升初始好感 +25，正道清譽 +15",
            onPick: function () {
              var oldFriends = Engine.getAllPersons().filter(function (x) {
                return !x.isProtagonist && x.live && !x.fly && !Engine.isBloodKin(heir, x) && x.id !== oldId && !x.isCauldron && (x.enemyIds || []).indexOf(oldId) === -1;
              }).sort(function (a, b) { return (b.love || 0) - (a.love || 0); }).slice(0, 3);
              var namesF = [];
              for (var fi = 0; fi < oldFriends.length; fi++) {
                oldFriends[fi].known = true;
                oldFriends[fi].love = clamp((oldFriends[fi].love || 20) + 25, 25, 100);
                namesF.push(app.pLink(oldFriends[fi]));
              }
              Engine.addReputation("righteous", 15);
              Engine.addLog("【少主開篇 · 承繼人脈】" + app.pLink(heir) + "攜先親信物拜會故舊" + (namesF.length ? ("（" + namesF.join("、") + "）") : "") + "，大受禮遇且正道清譽 +15！", {
                aboutProtag: true, highlight: "pink", personIds: [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
      });

      app.Audio.chime();
      this.saveGame(true);
      this.emit("worldInit", w);
      return true;
    },

    handleLifespanEnd: function (p) {
      var w = this.world;
      if (p.isProtagonist) {
        p.live = false;
        this.addLog(app.pLink(p) + "壽元已盡，陷入沉眠。", { aboutProtag: true, highlight: "danger", personIds: [0] });
        if (w.dans[13] > 0) {
          this.queueModal({
            type: "confirm",
            title: "壽元已盡",
            body: "主角" + p.name + "壽元將盡！是否消耗 1 枚「仙靈延壽丹」增添 100 年壽元？（持有：" + w.dans[13] + " 枚）\n選否則時間停滯，可前往設定重新開啟輪迴。",
            yesText: "服用仙靈延壽丹",
            noText: "順應天命",
            onYes: function () {
              w.dans[13]--;
              p.live = true;
              p.ageBonus += 100;
              Engine.addLog(app.pLink(p) + "服下仙靈延壽丹，生機重燃，壽元增添百年！", { aboutProtag: true, highlight: "gold", personIds: [0] });
            },
            onNo: function () {
              w.gameEnded = true;
            }
          });
        } else {
          w.gameEnded = true;
          var heirsEnd = this.getEligibleHeirs();
          this.queueModal({
            type: heirsEnd.length > 0 ? "confirm" : "alert",
            title: "壽元已盡 · 輪迴終點",
            body: p.name + "大限已至，壽終正寢。" + (heirsEnd.length > 0
              ? "\n膝下已有成年愛子「" + heirsEnd[0].name + "」（" + heirsEnd[0].age + "歲），是否立刻由愛子繼承衣缽、保留整個修仙世界續寫下一代傳奇？"
              : "你可以在設定頁面重新開啟新的修仙輪迴，若有魂契之人，來世仍會尋你而來。"),
            yesText: "由 " + (heirsEnd[0] ? heirsEnd[0].name : "愛子") + " 繼承衣缽",
            noText: "暫停此世",
            onYes: function () {
              if (heirsEnd.length > 0) Engine.inheritAsChild(heirsEnd[0].id);
            }
          });
        }
      } else {
        p.live = false;
        p.abductedBy = null;
        p.longTermCaptive = false;
        if (w.activeRescues) w.activeRescues = w.activeRescues.filter(function (r) { return r.victimId !== p.id && r.captorId !== p.id; });
        if (w.imprisonedBy === p.id || w.cauldronMasterId === p.id) {
          w.imprisonedBy = null;
          w.cauldronMasterId = null;
          w.cauldronVigilance = 0;
          this.setAction("journey");
          this.addLog("【鎖陣崩解】囚禁你的" + app.pLink(p) + "壽元耗盡坐化，密室禁制隨之瓦解，" + app.pLink(w.protagonist) + "重獲自由！", {
            aboutProtag: true, highlight: "gold", personIds: [0, p.id]
          });
        }
        if (p.known) {
          this.addLog(app.pLink(p) + "壽元已盡，安然坐化。（可在個人資訊頁以仙靈延壽丹喚醒）", {
            aboutProtag: p.starred || p.partnerId === 0,
            highlight: p.starred ? "danger" : null,
            personIds: [p.id]
          });
        }
        this.cleanupMasterDiscipleOnExit(p, "death");
        this.handleSectSuccession(p);
      }
    },

    // --- Protagonist Actions ---

    setAction: function (type, targetId, extra) {
      var w = this.world;
      var protag = w.protagonist;
      if (!protag.live || w.gameEnded) return false;

      // Captive cauldron lock check
      if (w.cauldronMasterId !== null) {
        var cmCap = this.getPerson(w.cauldronMasterId);
        if (!cmCap || !cmCap.live || cmCap.fly) {
          w.cauldronMasterId = null;
        } else if (type !== "heal" && type !== "act3" && type !== "idle") {
          this.emit("toast", "你正被 " + cmCap.name + " 種下禁紋囚作爐鼎，無法自由外出，請於上方警訊欄尋求脫身之法！");
          return false;
        }
      }

      // Imprisonment lock check
      if (w.imprisonedBy !== null) {
        var captor = this.getPerson(w.imprisonedBy);
        if (!captor || !captor.live || captor.fly) {
          w.imprisonedBy = null;
        } else if (type !== "act4" && !(type === "act2" && targetId === captor.id)) {
          this.emit("toast", "你正被 " + captor.name + " 囚禁在洞府中，只能選擇「試圖逃離」或與之雙修周旋！");
          return false;
        }
      }

      // Forced healing check
      var maxAtk = this.getMaxAtk(protag, w);
      if (protag.atk < maxAtk * 0.3 && type !== "heal") {
        this.emit("toast", "重傷未癒（武力低於 30%），必須先完成養傷或服用還春丹！");
        return false;
      }

      // Leaving a high-lust (>95) stronger NPC may trigger imprisonment! (Exclude abducted, cauldrons, blood kin & postpartum protag)
      if (w.action.targetId && w.action.targetId !== targetId && !this.isProtagRestricted(w) && !this.isPostpartum(protag)) {
        var prevNpc = this.getPerson(w.action.targetId);
        if (prevNpc && prevNpc.live && !prevNpc.fly && prevNpc.lust >= 100 && prevNpc.atk > protag.atk &&
            !prevNpc.specialType && !prevNpc.isCauldron && !this.isNpcAbducted(prevNpc) && !this.isBloodKin(protag, prevNpc)) {
          if (Math.random() < 0.55) {
            this.triggerImprisonment(prevNpc);
            return false;
          }
        }
      }

      if (type === "sword") {
        if (!w.sword.forged) {
          this.emit("toast", "尚未鑄造本命劍，需集齊全部 8 種靈材！");
          return false;
        }
        if (w.sword.spiritId !== null) {
          this.emit("toast", "本命劍靈已然誕生，可直接在人物欄與劍靈互動！");
          return false;
        }
      }

      if (type === "egg") {
        if (!w.egg.owned) {
          this.emit("toast", "尚未獲得神秘靈蛋，請多進行遊歷探索秘境！");
          return false;
        }
        if (w.egg.petId !== null) {
          this.emit("toast", "靈獸已化形相伴，可直接於人物欄與之互動！");
          return false;
        }
      }

      var target = targetId ? this.getPerson(targetId) : null;
      if ((type === "act1" || type === "act2" || type === "act5") && (!target || !target.live || target.fly)) {
        this.emit("toast", "此人目前無法進行互動。");
        return false;
      }
      if ((type === "act1" || type === "act2" || type === "act5") && !target.known && w.imprisonedBy !== target.id) {
        this.emit("toast", "你與 " + target.name + " 素昧平生，尚無緣相識，請透過遊歷或秘境探索結緣！");
        return false;
      }
      if ((type === "act1" || type === "act2" || type === "act5") && this.isNpcAbducted(target)) {
        var abCapA = this.getPerson(target.abductedBy);
        this.emit("toast", target.name + " 正遭 " + (abCapA ? abCapA.name : "強敵") + " 囚禁採補，無法如常互動，請先前往破陣營救！");
        return false;
      }

      if (type === "act5") {
        var isOwnChild = target.parents && target.parents.indexOf(0) !== -1;
        if (target.masterId !== 0 && !isOwnChild) {
          this.emit("toast", target.name + " 並非你的座下親傳弟子或子嗣，無法安排師門教導！");
          return false;
        }
        if (target.isCauldron) {
          this.emit("toast", target.name + " 目前身陷爐鼎，無法安排日常教導！");
          return false;
        }
        if (target.masterId === 0 && !isOwnChild && target.levelL >= protag.levelL) {
          this.emit("toast", target.name + " 修為已追平於你、青出於藍！請前往其人物詳情主持「出師大典」或改行友好切磋。");
          return false;
        }
      }

      if (type === "act2") {
        if (target.age < 16 || this.isBloodKin(protag, target)) {
          this.emit("toast", "不可與未成年人或血脈至親進行親密雙修！");
          return false;
        }
        if (target.isCauldron) {
          this.emit("toast", target.name + " 為洞府爐鼎，請前往洞府爐鼎閣進行採補！");
          return false;
        }
        // Postpartum 30-day rest protection check
        if (this.isPostpartum(protag)) {
          this.emit("toast", "你正處於產後靜養保護期（尚餘 " + protag.postpartumDays + " 日），須安心溫補調養，暫不可雙修！");
          return false;
        }
        if (this.isPostpartum(target)) {
          this.emit("toast", target.name + " 正處於產後靜養保護期（尚餘 " + target.postpartumDays + " 日），須安心溫補調養，暫不可雙修！");
          return false;
        }
        // Check dual cultivation requirements
        var sect = app.SECTS[target.fami];
        if (sect && sect.skill0Req && w.skills.skill0 < sect.skill0Req && !target.specialType) {
          this.emit("toast", "需將心法《上善訣》提升至 " + sect.skill0Req + " 級，方可與" + sect.name + "（" + sect.type + "）一起修煉！");
          return false;
        }
        var threshold = this.getFeelThreshold(target);
        if (target.love < threshold && w.imprisonedBy !== target.id) {
          this.emit("toast", target.name + "對你的好感尚未達標（需達 " + threshold + "，當前 " + Math.floor(target.love) + "），婉拒了雙修邀約。");
          return false;
        }
        if (target.exp1 < 15) {
          this.emit("toast", target.name + "的精氣暫已枯竭，待其休養恢復後再行雙修吧。");
          return false;
        }
        var actRoleEval = this.evaluatePairRoles(protag, target, w.imprisonedBy === target.id);
        if (!actRoleEval.allowed) {
          this.emit("toast", actRoleEval.reason);
          return false;
        }
        if (actRoleEval.forcedTopId !== null) {
          extra = extra || {};
          extra.topId = actRoleEval.forcedTopId;
        }
      }

      var maxP = 18;
      if (type === "journey") maxP = this.getJourneyDays(w);
      else if (type === "act1") maxP = (app.SECTS[target.fami] ? app.SECTS[target.fami].act1Days : 18);
      else if (type === "act2") maxP = 15; // 15 days per full intimate dual-cultivation round
      else if (type === "act4") maxP = 20;
      else if (type === "act5") maxP = 14;

      w.action = {
        type: type,
        targetId: targetId || null,
        progress: 0,
        maxProgress: maxP,
        topId: extra && extra.topId !== undefined ? extra.topId : (target ? this.resolveTopBottom(protag, target).top.id : null),
        creampie: extra && extra.creampie !== undefined ? !!extra.creampie : true
      };

      this.emit("actionChanged", w);
      return true;
    },

    // Manual "探索" button speeds up journey immediately
    manualExploreBoost: function () {
      var w = this.world;
      if (!w || !w.protagonist.live || w.gameEnded) return;
      if (w.imprisonedBy !== null || w.cauldronMasterId !== null) {
        this.emit("toast", w.cauldronMasterId !== null ? "正遭禁紋囚為爐鼎，無法外出探索！" : "正遭囚禁中，無法外出探索！");
        return;
      }
      if (w.action.type !== "journey") {
        var ok = this.setAction("journey");
        if (!ok) return;
      }
      w.action.progress += Math.max(2, Math.ceil(w.action.maxProgress * 0.22));
      if (w.action.progress >= w.action.maxProgress) {
        w.action.progress = 0;
        this.completeJourney();
      }
      this.emit("tick", w);
    },

    tickProtagAction: function (totalDays) {
      var w = this.world;
      var protag = w.protagonist;
      var act = w.action;

      if (act.type === "journey") {
        act.progress++;
        if (act.progress >= act.maxProgress) {
          act.progress = 0;
          this.completeJourney();
        }
      } else if (act.type === "heal") {
        var maxAtk = this.getMaxAtk(protag, w);
        var healPerDay = Math.max(2, maxAtk / 45);
        protag.atk = Math.min(maxAtk, protag.atk + healPerDay);
        act.progress = Math.floor((protag.atk / maxAtk) * 100);
        if (protag.atk >= maxAtk) {
          this.addLog(app.pLink(protag) + "傷勢盡復，武力恢復如初。", { aboutProtag: true, personIds: [0] });
          this.setAction("journey");
        }
      } else if (act.type === "sword") {
        var drain = Math.min(protag.exp, Math.max(25, this.getDailyExp(protag) * 1.6));
        if (drain <= 1) {
          this.addLog("丹田餘裕靈氣不足，暫停溫養本命劍，轉為遊歷。", { aboutProtag: true });
          this.setAction("journey");
          return;
        }
        protag.exp -= drain;
        w.sword.exp += drain;
        if (w.sword.exp >= w.sword.expMax) {
          this.awakenSwordSpirit();
        }
      } else if (act.type === "egg") {
        var yaoBoost = 1 + this.getSectPerkVal(7, w) / 100; // Ten Thousand Mountains affinity speeds up egg hatching
        var edrain = Math.min(protag.exp, Math.max(25, this.getDailyExp(protag) * 1.6));
        if (edrain <= 1) {
          this.addLog("丹田餘裕靈氣不足，暫停照料靈蛋，轉為遊歷。", { aboutProtag: true });
          this.setAction("journey");
          return;
        }
        protag.exp -= edrain;
        w.egg.exp += edrain * yaoBoost;
        if (w.egg.exp >= w.egg.expMax) {
          this.hatchSpiritPet();
        }
      } else if (act.type === "act1") {
        var npc = this.getPerson(act.targetId);
        if (!npc || !npc.live || npc.fly || this.isNpcAbducted(npc) || npc.isCauldron) {
          this.setAction("journey");
          return;
        }
        npc.lastContactDay = totalDays;
        act.progress++;
        if (act.progress >= act.maxProgress) {
          act.progress = 0;
          this.completeCourtship(npc);
        }
      } else if (act.type === "act2") {
        var partner = this.getPerson(act.targetId);
        if (!partner || !partner.live || partner.fly || this.isNpcAbducted(partner) || partner.isCauldron ||
            this.isPostpartum(protag) || this.isPostpartum(partner) || this.isBloodKin(protag, partner)) {
          this.setAction(w.imprisonedBy !== null ? "act4" : (w.cauldronMasterId !== null ? "act3" : "journey"));
          return;
        }
        if (partner.exp1 < 8) {
          this.addLog(app.pLink(partner) + "的精氣已近枯竭，兩人溫存片刻後暫停了雙修。", { aboutProtag: true, personIds: [0, partner.id] });
          this.setAction(w.imprisonedBy !== null ? "act4" : (w.cauldronMasterId !== null ? "act3" : "journey"));
          return;
        }
        partner.lastContactDay = totalDays;
        // Daily dual cultivation conversion: partner's exp1 -> double exp for both!
        var eff = this.getDualEfficiency(protag, partner, w) / 100;
        var baseDrain = Math.min(partner.exp1, Math.max(12, this.getMaxExp1(partner) * 0.018));
        partner.exp1 = Math.max(0, partner.exp1 - baseDrain);
        var expGain = baseDrain * 2 * eff;
        protag.exp = Math.min(this.getMaxExp(protag), protag.exp + expGain);
        partner.exp = Math.min(this.getMaxExp(partner), partner.exp + expGain * 0.85);
        partner.sday = (partner.sday || 0) + 1;
        partner.love = clamp(partner.love + 0.25, 0, 100);
        partner.lust = clamp(partner.lust + 0.35, 0, 100);

        // First-time Yuan Yang extraction & unconditional lostYang sync
        if (!partner.lostYang) {
          this.extractYuanYang(protag, partner);
        }
        protag.lostYang = true;
        partner.lostYang = true;

        // Every 15 days = 1 full intimate session -> rear hymen + 15% creampie pregnancy + drama!
        act.progress++;
        if (act.progress >= act.maxProgress) {
          act.progress = 0;
          var pos = this.resolveTopBottom(protag, partner, act.topId);
          this.breakRearVirginity(pos.top, pos.bottom, false);
          this.checkCreampiePregnancy(pos.top, pos.bottom, act.creampie, false);
          this.gainLewdness(protag, 2);
          this.gainLewdness(partner, 2);
          this.checkDualCultivationCaught(partner);
          this.checkSpiritJealousy(partner);
          // Chance of proposing marriage if love >= 80 & unmarried, role-compatible, free & not on proposal cooldown
          if (partner.love >= 80 && partner.partnerId === null && protag.partnerId === null && !partner.blessedMarriage &&
              !this.isProtagRestricted(w) && !partner.isCauldron && !this.isBloodKin(protag, partner) &&
              this.areRolesNaturalPair(protag.role, partner.role) &&
              totalDays >= (partner.proposalCooldownDay || 0) && Math.random() < 0.22) {
            this.triggerProposal(partner);
          }
          // Check soul bond engraving at max love
          if (partner.love >= 100 && partner.tags.indexOf(30) === -1 && Math.random() < 0.12) {
            partner.tags.push(30);
            this.addLog("雙修尾聲，" + app.pLink(partner) + "輕咬" + app.pLink(protag) + "唇畔，以心頭血在元神刻下魂契，許諾縱經輪迴亦必再相逢。", {
              aboutProtag: true, highlight: "pink", personIds: [0, partner.id]
            });
          }
        }
      } else if (act.type === "act4") {
        // Attempt to escape soft imprisonment (captor also automatically forces extraction every 6 days!)
        var captor = this.getPerson(w.imprisonedBy);
        if (!captor || !captor.live || captor.fly) {
          w.imprisonedBy = null;
          w.imprisonedDays = 0;
          this.setAction("journey");
          return;
        }
        w.imprisonedDays = (w.imprisonedDays || 0) + 1;
        if (w.imprisonedDays % 6 === 0 && !this.isPostpartum(protag)) {
          this.runCaptiveProtagExtraction(captor, "imprisoned", false);
        }
        act.progress++;
        if (act.progress >= act.maxProgress) {
          act.progress = 0;
          this.resolveEscapeAttempt(captor);
        }
      } else if (act.type === "act5") {
        var disc = this.getPerson(act.targetId);
        if (!disc || !disc.live || disc.fly || this.isNpcAbducted(disc) || disc.isCauldron) {
          this.setAction("journey");
          return;
        }
        disc.lastContactDay = totalDays;
        act.progress++;
        if (act.progress >= act.maxProgress) {
          act.progress = 0;
          this.completeTeaching(disc);
        }
      }
    },

    // --- Romance Memory Album ---

    addMemory: function (entry) {
      var w = this.world;
      if (!w) return;
      if (!w.memories) w.memories = [];
      w.memories.unshift({
        id: w.nextMemoryId ? w.nextMemoryId++ : (w.memories.length + 1),
        date: this.getDateStr(w),
        type: entry.type || "intimate",
        title: entry.title || "情緣記事",
        subtitle: entry.subtitle || "",
        paragraphs: entry.paragraphs || [],
        results: entry.results || [],
        tags: entry.tags || [],
        bannerKey: entry.bannerKey || "",
        starred: !!entry.starred,
        bookmarkTag: entry.bookmarkTag || "",
        personIds: entry.personIds || []
      });
      if (w.memories.length > 100) w.memories.length = 100;
    },

    MEMORY_BOOKMARK_PRESETS: ["初夜名場面", "摯愛獨寵", "多人盛宴", "師門高甜", "修羅張力"],

    setMemoryBookmark: function (memId, tag) {
      var w = this.world;
      if (!w || !w.memories) return false;
      var m = w.memories.find(function (x) { return x.id === memId; });
      if (!m) return false;
      var clean = String(tag || "").trim().slice(0, 12);
      m.bookmarkTag = clean;
      app.Audio.click();
      this.emit("toast", clean ? ("已將此篇歸入書籤「" + clean + "」！") : "已清除此篇自訂書籤分類。");
      this.emit("tick", w);
      return true;
    },

    toggleMemoryStar: function (memId) {
      var w = this.world;
      if (!w || !w.memories) return false;
      var m = w.memories.find(function (x) { return x.id === memId; });
      if (!m) return false;
      m.starred = !m.starred;
      app.Audio.click();
      this.emit("toast", m.starred ? "已加入「星標珍藏」！" : "已取消記憶星標。");
      this.emit("tick", w);
      return m.starred;
    },

    // --- Rear Virginity (後穴處男膜) System ---

    breakRearVirginity: function (top, bottom, silentLog) {
      if (!top || !bottom || !bottom.rearVirgin) return false;
      bottom.rearVirgin = false;
      bottom.firstRearBreakerId = top.id;
      bottom.firstRearBreakerName = top.name;

      var w = this.world;
      if (top.isProtagonist || bottom.isProtagonist) {
        var npc = top.isProtagonist ? bottom : top;
        npc.love = clamp(npc.love + 8, 0, 100);
        npc.lust = clamp(npc.lust + 10, 0, 100);
        if (top.isProtagonist) {
          w.yang += 2; // Bonus pure essence when taking an NPC's rear virginity
        }
        if (!silentLog) {
          this.addLog(
            "【初破後穴處男膜】" + app.pLink(bottom) + "初次承歡，將完好的後穴處男膜獻予" + app.pLink(top) + "，白錦留紅，情絲深結！",
            { aboutProtag: true, highlight: "pink", personIds: [top.id, bottom.id] }
          );
        }
      }
      return true;
    },

    // --- Shuraba: Caught Dual Cultivating & Jealous Spirit/Beast ---

    checkDualCultivationCaught: function (partner) {
      var w = this.world;
      var protag = w.protagonist;
      if (this.isProtagRestricted(w) || Math.random() >= 0.18) return;
      var curDayC = this.getTotalDays(w);
      var rivals = this.getStarredPersons().filter(function (x) {
        return x.id !== partner.id && x.live && !x.fly && x.age >= 16 && x.love >= 55 && !x.specialType &&
          !this.isBloodKin(protag, x) && !this.isNpcAbducted(x) && !x.isCauldron &&
          !this.isMarriedToOther(x) && !x.blessedMarriage &&
          curDayC >= (x.resentmentUntilDay || 0);
      }.bind(this));
      if (rivals.length === 0) return;
      var visitor = pick(rivals);
      var vn = app.pLink(visitor), pn = app.pLink(protag), bn = app.pLink(partner);

      if (visitor.tags.indexOf(10) !== -1) {
        // Playful multi-lover (多情)
        visitor.love = clamp(visitor.love + 3, 0, 100);
        this.addLog(vn + "前來拜訪，卻正好撞見" + pn + "與" + bn + "衣衫不整地雙修；他眸光一轉，笑盈盈地問下次修煉能否算他一個。", {
          aboutProtag: true, highlight: "pink", personIds: [0, partner.id, visitor.id]
        });
      } else if (visitor.lust >= 70) {
        // High possessiveness -> jealous duel (mitigated by Abode Hot Spring Pool)
        visitor.lust = clamp(visitor.lust + 12, 0, 100);
        var hsMit = (w.abode && app.ABODE_UPGRADES && app.ABODE_UPGRADES.hotSpring)
          ? (app.ABODE_UPGRADES.hotSpring.shurabaMitPct[clamp((w.abode.hotSpringLv || 1) - 1, 0, 4)] || 0) : 0;
        var dmgFactor = 0.14 * (1 - hsMit / 100);
        var d1 = Math.round(this.getMaxAtk(visitor, w) * dmgFactor);
        var d2 = Math.round(this.getMaxAtk(partner, w) * dmgFactor);
        visitor.atk = Math.max(1, visitor.atk - d1);
        partner.atk = Math.max(1, partner.atk - d2);
        this.addLog("【修羅場】" + vn + "登門拜訪竟撞破" + pn + "與" + bn + "帳中纏綿，當場醋火焚心拔劍相向，兩人纏鬥數十合皆負了傷" + (hsMit > 0 ? "（幸賴洞府靈溫泉陣緩衝，傷勢減輕 " + hsMit + "%）" : "") + "！", {
          aboutProtag: true, highlight: "danger", personIds: [0, partner.id, visitor.id]
        });
      } else {
        // Embarrassed retreat
        visitor.love = Math.max(0, visitor.love - 4);
        visitor.lust = clamp(visitor.lust + 8, 0, 100);
        this.addLog(vn + "前來探望，意外撞見" + pn + "正與" + bn + "一起雙修，耳根泛紅、神色複雜地羞窘轉身離去。", {
          aboutProtag: true, highlight: "danger", personIds: [0, partner.id, visitor.id]
        });
      }
    },

    checkSpiritJealousy: function (rival) {
      var w = this.world;
      if (rival.specialType || Math.random() >= 0.16) return;
      var totalDays = this.getTotalDays(w);
      var spirits = [];
      if (w.sword.spiritId !== null) spirits.push(this.getPerson(w.sword.spiritId));
      if (w.egg.petId !== null) spirits.push(this.getPerson(w.egg.petId));
      spirits = spirits.filter(function (s) { return s && s.live && !s.fly && (totalDays - (s.lastContactDay || 0) > 40); });
      if (spirits.length === 0) return;

      var sp = pick(spirits);
      rival.atk = Math.max(1, Math.round(rival.atk * 0.82));
      sp.lust = clamp(sp.lust + 10, 0, 100);
      this.addLog("【靈伴吃醋】" + app.pLink(sp) + "對主人久不理會自己卻頻頻與" + app.pLink(rival) + "親近妒火中燒，暗中設陣教訓了" + app.pLink(rival) + "一頓！", {
        aboutProtag: true, highlight: "danger", personIds: [0, sp.id, rival.id]
      });
    },

    // --- Intimate Dual Cultivation (Immediate Interactive Scene) ---

    performImmediateIntimacy: function (npcId, chosenTopId, creampie, opts) {
      opts = opts || {};
      var w = this.world;
      var protag = w.protagonist;
      var npc = this.getPerson(npcId);
      if (!npc || !npc.live || (npc.fly && !w.inImmortalRealm)) return null;
      if (w.cauldronMasterId !== null) {
        this.emit("toast", "你正被鎖靈紋囚作爐鼎，無法自主發起雙修，僅能被動承受強行採補或設法脫困！");
        return null;
      }
      if (w.imprisonedBy !== null && w.imprisonedBy !== npc.id) {
        this.emit("toast", "你正被囚禁於密室中，無法與他人雙修，僅能與囚禁者周旋或設法逃離！");
        return null;
      }
      if (this.isPostpartum(protag)) {
        this.emit("toast", "你正處於產後靜養保護期（尚餘 " + protag.postpartumDays + " 日），暫不可進行親密雙修！");
        return null;
      }
      if (this.isPostpartum(npc)) {
        this.emit("toast", npc.name + " 正處於產後靜養保護期（尚餘 " + npc.postpartumDays + " 日），須溫補休養暫不可雙修！");
        return null;
      }
      if (!npc.known && w.imprisonedBy !== npc.id) {
        this.emit("toast", "你與 " + npc.name + " 素昧平生，尚無緣相識，請透過遊歷或秘境探索結緣！");
        return null;
      }
      if (this.isNpcAbducted(npc)) {
        var abCapD = this.getPerson(npc.abductedBy);
        this.emit("toast", npc.name + " 正遭 " + (abCapD ? abCapD.name : "強敵") + " 擄走囚禁採補中，須先破陣營救方可雙修！");
        return null;
      }
      if (npc.age < 16 || this.isBloodKin(protag, npc)) {
        this.emit("toast", "不可與未成年人或血脈至親進行親密雙修！");
        return null;
      }

      var sect = app.SECTS[npc.fami];
      if (sect && sect.skill0Req && w.skills.skill0 < sect.skill0Req && !npc.specialType) {
        this.emit("toast", "心法《上善訣》需達 " + sect.skill0Req + " 級方可與" + sect.name + "男修雙修！");
        return null;
      }
      var threshold = this.getFeelThreshold(npc);
      if (npc.love < threshold && w.imprisonedBy !== npc.id && !npc.isCauldron) {
        this.emit("toast", npc.name + "對你的好感尚未達標（需 " + threshold + "，當前 " + Math.floor(npc.love) + "）。");
        return null;
      }
      if (npc.exp1 < 15) {
        this.emit("toast", npc.name + "精氣尚未恢復，請稍作歇息後再親密雙修。");
        return null;
      }

      var roleEval = this.evaluatePairRoles(protag, npc, w.imprisonedBy === npc.id);
      if (!roleEval.allowed) {
        this.emit("toast", roleEval.reason);
        return null;
      }
      var effectiveTopId = roleEval.forcedTopId !== null ? roleEval.forcedTopId : chosenTopId;

      var resolvedOpt = this.resolveIntimateOptions(opts, w);
      var style = resolvedOpt.style;
      var lengthMode = opts.lengthMode || (w.config && w.config.intimateLength) || "long";

      var pos = this.resolveTopBottom(protag, npc, effectiveTopId);
      var isFirstTime = !npc.lostYang;
      var botHadYang = !pos.bottom.lostYang;
      var botLewdBefore = Math.floor(pos.bottom.lewdness || 0);
      var wasAlreadyPregnant = !!pos.bottom.pregnant;
      var yangGained = 0;
      if (isFirstTime) {
        yangGained = this.extractYuanYang(protag, npc);
      }
      protag.lostYang = true;
      npc.lostYang = true;

      // Check and break rear virginity (後穴處男膜) if unbroken!
      var brokeRearVirgin = this.breakRearVirginity(pos.top, pos.bottom, true);
      if (brokeRearVirgin && pos.top.isProtagonist) {
        yangGained += 2;
      }

      var dCfg = this.getDestinyConfig(w);
      var artObj = resolvedOpt.artObj;
      var propLewdExtra = (style !== "tender" ? 2 : 0) + (resolvedOpt.effectiveArtifactId ? 2 : 0) + (brokeRearVirgin ? 2 : 0);
      var protagLewdGain = this.gainLewdness(protag, 5 + propLewdExtra);
      var npcLewdGain = this.gainLewdness(npc, 5 + propLewdExtra);

      var eff = this.getDualEfficiency(protag, npc, w) / 100;
      if (style === "prop_jade") eff *= 1.15;
      if (dCfg.pureLoveOnly && npc.partnerId === 0) eff *= (dCfg.dualMult || 1.6);
      else if (w.destinyMode === "shura") eff *= (dCfg.dualMult || 1.15);
      if (artObj && artObj.dualExpPct) eff *= (1 + artObj.dualExpPct / 100);

      var drain = Math.min(npc.exp1, Math.max(40, this.getMaxExp1(npc) * 0.22));
      npc.exp1 = Math.max(0, npc.exp1 - drain);
      if (artObj && artObj.id === "jade_pillow") {
        npc.exp1 = Math.min(this.getMaxExp1(npc), npc.exp1 + Math.round(this.getMaxExp1(npc) * 0.35));
        if (pos.bottom.pregnant) pos.bottom.pregnant.prenatalBoost = (pos.bottom.pregnant.prenatalBoost || 0) + 1;
      }
      var expGain = Math.round(drain * 2 * eff);
      protag.exp = Math.min(this.getMaxExp(protag), protag.exp + expGain);
      npc.exp = Math.min(this.getMaxExp(npc), npc.exp + Math.round(expGain * 0.85));

      var jadeSday = (w.abode && app.ABODE_UPGRADES && app.ABODE_UPGRADES.jadeBed)
        ? (app.ABODE_UPGRADES.jadeBed.sdayBonus[clamp((w.abode.jadeBedLv || 1) - 1, 0, 4)] || 0) : 0;
      var sdayAdd = 10 + jadeSday + (style === "prop_incense" ? 6 : 0) + (artObj ? (artObj.sdayBonus || 0) : 0);
      if (w.worldEra === "blood_moon") sdayAdd = Math.round(sdayAdd * 1.5);
      var loveAdd = 4 + (style === "tender" ? 3 : (style === "prop_rope" ? 2 : 0)) + (w.worldEra === "flower_banquet" ? 2 : 0) + (artObj ? (artObj.loveBonus || 0) : 0);
      if (w.destinyMode === "harem_bloom") loveAdd = Math.round(loveAdd * 1.15);
      var lustAdd = 6 + (style === "dominant" ? 6 : (style === "prop_rope" ? 4 : (style === "prop_incense" ? 3 : 0))) + (artObj && artObj.id === "crimson_rope" ? 8 : 0);
      npc.sday = (npc.sday || 0) + sdayAdd;
      npc.love = clamp(npc.love + loveAdd, 0, 100);
      npc.lust = clamp(npc.lust + lustAdd, 0, 100);
      npc.lastContactDay = this.getTotalDays(w);
      if (artObj && artObj.id === "dragon_censer") w.haremHarmony = clamp((w.haremHarmony || 50) + 3, 0, 100);
      if (artObj && artObj.id === "yin_mirror") this.addReputation("allure", 4);
      if (npc.isCauldron && artObj && artObj.cauldronObey) {
        npc.cauldronObedience = clamp((npc.cauldronObedience || 0) + artObj.cauldronObey, 0, 100);
      }
      this.addReputation("allure", 3);

      // Draw non-repeating romance atmosphere/mood + conditional status bonus tag
      var poolScene = this.drawFromPool("scene", app.ROMANCE_POOLS ? app.ROMANCE_POOLS.scenes : []);
      var poolMood = this.drawFromPool("mood", app.ROMANCE_POOLS ? app.ROMANCE_POOLS.moods : []);
      var poolConditional = this.pickConditionalRomanceTag(protag, npc);

      // Snapshot fertility/tea buffs before rolling pregnancy
      var blockedByTea = creampie && !wasAlreadyPregnant && pos.bottom.contraceptiveBuff > 0;
      var basePregRate = (w.worldEra === "blood_moon") ? 0.22 : app.PREGNANCY_CHANCE;
      var effectiveRate = (pos.bottom.fertilityBuff > 0 || pos.top.fertilityBuff > 0)
        ? app.FERTILITY_BOOST_CHANCE : basePregRate;

      // Exact 15% pregnancy roll (22% during Blood Moon era, 45% with fertility incense, 0% with contraceptive tea)
      var becamePregnant = this.checkCreampiePregnancy(pos.top, pos.bottom, creampie, true);
      var resolvedCtx = opts.contextTag || (npc.isCauldron ? "cauldron_extract" : ((protag.masterId === npc.id || npc.masterId === 0) ? "master_taboo" : ""));

      var scene = app.buildIntimateScene(w, pos.top, pos.bottom, creampie, becamePregnant, yangGained, expGain, isFirstTime, {
        brokeRearVirgin: brokeRearVirgin,
        hadUnbrokenYang: botHadYang,
        lewdBefore: botLewdBefore,
        isImprisoned: w.imprisonedBy === npc.id,
        wasAlreadyPregnant: wasAlreadyPregnant,
        effectiveRate: effectiveRate,
        blockedByTea: blockedByTea,
        style: style,
        styleWasRandom: resolvedOpt.styleWasRandom,
        lengthMode: lengthMode,
        venue: resolvedOpt.venue,
        artifactId: resolvedOpt.effectiveArtifactId,
        artWasRandom: resolvedOpt.artWasRandom,
        lewdGainTop: pos.top.isProtagonist ? protagLewdGain : npcLewdGain,
        lewdGainBot: pos.bottom.isProtagonist ? protagLewdGain : npcLewdGain,
        contextTag: resolvedCtx,
        isTrueLover: !!(npc.partnerId === 0 || npc.isConsortOfProtag),
        poolScene: poolScene,
        poolMood: poolMood,
        poolConditional: poolConditional
      });

      if (w.stats) {
        w.stats.dualCount = (w.stats.dualCount || 0) + 1;
        if (brokeRearVirgin) w.stats.brokeAnyRear = true;
        if (npc.fami === 6) w.stats.buddhaDual = true;
        if (npc.fami === 4) w.stats.swordDual = true;
        if (npc.fami === 20) w.stats.demonDual = true;
      }

      this.addLog(
        app.pLink(pos.top) + "（攻）與" + app.pLink(pos.bottom) + "（受）共赴巫山親密雙修" +
        (artObj ? "（攜靈器「" + artObj.name + "」）" : "") +
        (brokeRearVirgin ? "，初破" + app.pLink(pos.bottom) + "後穴處男膜" : "") +
        (creampie ? "並深度內射交融" : "") + "，雙方修為精進" +
        (becamePregnant ? "，" + app.pLink(pos.bottom) + "因此身懷有孕！" : "。"),
        { aboutProtag: true, highlight: becamePregnant ? "pregnant" : "pink", personIds: [pos.top.id, pos.bottom.id] }
      );

      // Save memorable intimate encounter into the Romance Memory Album
      var bObj2P = app.pickSceneBanner ? app.pickSceneBanner(opts.venue || "auto", { fami: npc.fami, contextTag: resolvedCtx, isImprisoned: w.imprisonedBy === npc.id, inImmortalRealm: w.inImmortalRealm }) : null;
      if (bObj2P) scene.bannerKey = bObj2P.id;
      this.addMemory({
        type: brokeRearVirgin ? "firstRear" : (becamePregnant ? "pregnant" : "intimate"),
        title: scene.title,
        subtitle: scene.roleSummary,
        paragraphs: scene.paragraphs,
        results: scene.results,
        tags: scene.tags || [],
        bannerKey: bObj2P ? bObj2P.id : "boudoir",
        personIds: [pos.top.id, pos.bottom.id]
      });

      var lianliLv = this.getManualLevel("lianli", w);
      if (lianliLv > 0) {
        npc.exp1 = Math.min(this.getMaxExp1(npc), npc.exp1 + Math.round(this.getMaxExp1(npc) * 0.08 * lianliLv));
      }
      this.checkRomanceMilestones(npc);
      this.checkDualCultivationCaught(npc);
      this.checkSpiritJealousy(npc);
      this.checkAchievements();

      app.Audio.heart();
      this.emit("tick", w);
      return scene;
    },

    // Multi-Partner Group Dual Cultivation (3P ~ 6P; delegates 2P cleanly to performImmediateIntimacy)
    performGroupIntimacy: function (partnerIds, topIds, bottomIds, creampie, opts) {
      opts = opts || {};
      var w = this.world;
      var protag = w.protagonist;
      if (!partnerIds || partnerIds.length === 0) return null;
      if (partnerIds.length > 5) partnerIds = partnerIds.slice(0, 5); // Max 6P (protag + 5 partners)

      if (partnerIds.length === 1) {
        var soloTopId = (topIds && topIds.length) ? topIds[0] : undefined;
        return this.performImmediateIntimacy(partnerIds[0], soloTopId, creampie, opts);
      }

      var partners = [];
      if (w.cauldronMasterId !== null) {
        this.emit("toast", "你正被鎖靈紋囚作爐鼎，無法自主邀約多人共修！");
        return null;
      }
      if (w.imprisonedBy !== null) {
        this.emit("toast", "你正被囚禁於密室之中，無法自主邀約多人共修！");
        return null;
      }
      if (this.isPostpartum(protag)) {
        this.emit("toast", "你正處於產後靜養保護期（尚餘 " + protag.postpartumDays + " 日），暫不可參與多人共修！");
        return null;
      }
      for (var i = 0; i < partnerIds.length; i++) {
        var p = this.getPerson(partnerIds[i]);
        if (!p || !p.live || (p.fly && !w.inImmortalRealm) || p.isProtagonist) {
          this.emit("toast", "所選同修夥伴中有人無法參與雙修。");
          return null;
        }
        if (this.isNpcAbducted(p)) {
          this.emit("toast", p.name + " 正遭擄走囚禁採補中，須先破陣營救方可共修！");
          return null;
        }
        if (p.isCauldron) {
          this.emit("toast", p.name + " 為靜室爐鼎，請前往洞府爐鼎閣進行多人群採！");
          return null;
        }
        if (this.isPostpartum(p)) {
          this.emit("toast", p.name + " 正處於產後靜養保護期（尚餘 " + p.postpartumDays + " 日），暫不可參與共修！");
          return null;
        }
        if (!p.known && w.imprisonedBy !== p.id) {
          this.emit("toast", "你與 " + p.name + " 素昧平生，無法邀約共修！");
          return null;
        }
        if (p.age < 16 || this.isBloodKin(protag, p)) {
          this.emit("toast", p.name + " 尚未成年或為血脈至親，無法參與雙修。");
          return null;
        }
        var sect = app.SECTS[p.fami];
        if (sect && sect.skill0Req && w.skills.skill0 < sect.skill0Req && !p.specialType) {
          this.emit("toast", "心法《上善訣》需達 " + sect.skill0Req + " 級方可與" + sect.name + "男修共修！");
          return null;
        }
        var th = this.getFeelThreshold(p);
        if (p.love < th && w.imprisonedBy !== p.id) {
          this.emit("toast", p.name + " 好感尚未達標（需 " + th + "，當前 " + Math.floor(p.love) + "）。");
          return null;
        }
        if (p.exp1 < 15) {
          this.emit("toast", p.name + " 精氣暫已枯竭，請先待其休養恢復。");
          return null;
        }
        partners.push(p);
      }

      var sceneLoc = this.getPersonLocation(partners[0], w);
      for (var pi = 1; pi < partners.length; pi++) {
        var extraPartner = partners[pi];
        var epLoc = this.getPersonLocation(extraPartner, w);
        if (epLoc !== sceneLoc && !extraPartner.specialType) {
          this.emit("toast", extraPartner.name + " 目前身處「" + this.getLocationName(epLoc) + "」，並不在「" + this.getLocationName(sceneLoc) + "」附近！請先至其資訊頁飛鴿邀至洞府小住或冊封側君同居靈峰。");
          return null;
        }
      }

      var allIds = [0].concat(partnerIds);
      var tops = (topIds || []).map(function (id) { return this.getPerson(id); }.bind(this)).filter(Boolean);
      var bottoms = (bottomIds || []).map(function (id) { return this.getPerson(id); }.bind(this)).filter(Boolean);
      // Enforce strict top/bottom assignments in multi-partner sessions: pure gong=top, pure shou=bottom, hu=switchable
      var allMembers = [protag].concat(partners);
      for (var rm = 0; rm < allMembers.length; rm++) {
        var mem = allMembers[rm];
        var inTop = tops.some(function (t) { return t.id === mem.id; });
        var inBot = bottoms.some(function (b) { return b.id === mem.id; });
        if (mem.role === "gong" && !inTop) {
          this.emit("toast", mem.name + " 為「主攻」定位，多人合歡中固定為攻方！");
          return null;
        }
        if (mem.role === "shou" && !inBot) {
          this.emit("toast", mem.name + " 為「主受」定位，多人合歡中固定為受方！");
          return null;
        }
      }
      if (tops.length === 0 || bottoms.length === 0) {
        this.emit("toast", "多人合歡至少需同時包含 1 位攻方與 1 位受方！");
        return null;
      }

      var resolvedOptG = this.resolveIntimateOptions(opts, w);
      var style = resolvedOptG.style;
      var lengthMode = opts.lengthMode || (w.config && w.config.intimateLength) || "long";
      var venue = resolvedOptG.venue;
      var totalCount = allIds.length;
      var dCfgG = this.getDestinyConfig(w);
      var artObjG = resolvedOptG.artObj;
      var leadBotLewdBefore = bottoms[0] ? Math.floor(bottoms[0].lewdness || 0) : 0;
      var leadBotHadYang = bottoms[0] ? !bottoms[0].lostYang : false;
      var npLewdStep = 8 + Math.min(4, partners.length) + (style !== "tender" ? 2 : 0) + (resolvedOptG.effectiveArtifactId ? 2 : 0);
      var protagNpLewdGain = this.gainLewdness(protag, npLewdStep);
      for (var gl = 0; gl < partners.length; gl++) {
        this.gainLewdness(partners[gl], npLewdStep);
      }
      var harmonyBonus = (w.haremHarmony || 50) >= 70 ? 0.25 : 0;
      var destinyGroupBonus = (w.destinyMode === "harem_bloom") ? 0.40 : (w.destinyMode === "shura" ? 0.15 : 0);
      var artGroupBonus = artObjG ? ((artObjG.dualExpPct || 0) / 100 + (artObjG.id === "spirit_bell" ? 0.20 : 0)) : 0;
      var synergyMult = 1 + (partners.length - 1) * 0.14 + (style === "prop_jade" ? 0.15 : 0) + harmonyBonus + destinyGroupBonus + artGroupBonus;

      var yangGained = 0;
      var totalExpGain = 0;
      var jadeSdayG = (w.abode && app.ABODE_UPGRADES && app.ABODE_UPGRADES.jadeBed)
        ? (app.ABODE_UPGRADES.jadeBed.sdayBonus[clamp((w.abode.jadeBedLv || 1) - 1, 0, 4)] || 0) : 0;
      var harmonySday = (w.haremHarmony || 50) >= 70 ? 5 : 0;
      var sdayAdd = 10 + jadeSdayG + harmonySday + (style === "prop_incense" ? 6 : 0) + (artObjG ? (artObjG.sdayBonus || 0) : 0);
      if (w.worldEra === "blood_moon") sdayAdd = Math.round(sdayAdd * 1.5);
      var loveAdd = 4 + (style === "tender" ? 3 : (style === "prop_rope" ? 2 : 0)) + (w.worldEra === "flower_banquet" ? 2 : 0) + (artObjG ? (artObjG.loveBonus || 0) : 0);
      if (w.destinyMode === "harem_bloom") loveAdd = Math.round(loveAdd * 1.15);
      var lustAdd = 7 + (style === "dominant" ? 6 : (style === "prop_rope" ? 4 : (style === "prop_incense" ? 3 : 0))) + (artObjG && artObjG.id === "crimson_rope" ? 8 : 0);
      if (artObjG && artObjG.id === "dragon_censer") w.haremHarmony = clamp((w.haremHarmony || 50) + 3, 0, 100);
      if (artObjG && artObjG.id === "yin_mirror") this.addReputation("allure", 4);
      this.addReputation("allure", 5);

      var lianliLvG = this.getManualLevel("lianli", w);
      protag.lostYang = true;
      for (var k = 0; k < partners.length; k++) {
        var np = partners[k];
        if (!np.lostYang) yangGained += this.extractYuanYang(protag, np);
        np.lostYang = true;
        var eff = (this.getDualEfficiency(protag, np, w) / 100) * synergyMult;
        var drain = Math.min(np.exp1, Math.max(35, this.getMaxExp1(np) * 0.20));
        np.exp1 = Math.max(0, np.exp1 - drain);
        if (lianliLvG > 0) {
          np.exp1 = Math.min(this.getMaxExp1(np), np.exp1 + Math.round(this.getMaxExp1(np) * 0.08 * lianliLvG));
        }
        if (artObjG && artObjG.id === "jade_pillow") {
          np.exp1 = Math.min(this.getMaxExp1(np), np.exp1 + Math.round(this.getMaxExp1(np) * 0.35));
        }
        var gain = Math.round(drain * 1.65 * eff);
        totalExpGain += gain;
        np.exp = Math.min(this.getMaxExp(np), np.exp + Math.round(gain * 0.85));
        np.sday = (np.sday || 0) + sdayAdd;
        np.love = clamp(np.love + loveAdd, 0, 100);
        np.lust = clamp(np.lust + lustAdd, 0, 100);
        np.lastContactDay = this.getTotalDays(w);
        this.checkRomanceMilestones(np);
        if (w.stats) {
          if (np.fami === 6) w.stats.buddhaDual = true;
          if (np.fami === 4) w.stats.swordDual = true;
          if (np.fami === 20) w.stats.demonDual = true;
        }
      }
      protag.exp = Math.min(this.getMaxExp(protag), protag.exp + totalExpGain);

      // Break rear virginity on any unbroken bottom
      var brokeRearList = [];
      for (var bi = 0; bi < bottoms.length; bi++) {
        var bot = bottoms[bi];
        var breaker = tops[bi % tops.length];
        if (this.breakRearVirginity(breaker, bot, true)) {
          brokeRearList.push({ top: breaker, bottom: bot });
          if (breaker.isProtagonist) yangGained += 2;
          if (w.stats) w.stats.brokeAnyRear = true;
        }
      }

      // Exact 15% baseline creampie pregnancy check for each receiving bottom (with attributed biological father)
      var pregnantResults = [];
      if (creampie) {
        for (var bj = 0; bj < bottoms.length; bj++) {
          var recBot = bottoms[bj];
          if (recBot.pregnant) continue;
          var fatherCand = pick(tops);
          if (this.checkCreampiePregnancy(fatherCand, recBot, true, true)) {
            pregnantResults.push({
              top: fatherCand,
              bottom: recBot,
              isTwins: !!(recBot.pregnant && recBot.pregnant.isTwins)
            });
          }
        }
      }

      var scene = app.buildGroupIntimateScene(w, tops, bottoms, creampie, pregnantResults, brokeRearList, yangGained, totalExpGain, {
        style: style,
        styleWasRandom: resolvedOptG.styleWasRandom,
        lengthMode: lengthMode,
        venue: venue,
        artifactId: resolvedOptG.effectiveArtifactId,
        artWasRandom: resolvedOptG.artWasRandom,
        lewdBefore: leadBotLewdBefore,
        hadUnbrokenYang: leadBotHadYang,
        lewdGain: protagNpLewdGain,
        isTrueLover: partners.every(function (x) { return x.partnerId === 0 || x.isConsortOfProtag; })
      });

      if (w.stats) {
        w.stats.dualCount = (w.stats.dualCount || 0) + 1;
        w.stats.groupCount = (w.stats.groupCount || 0) + 1;
        w.stats.maxGroupSize = Math.max(w.stats.maxGroupSize || 0, totalCount);
      }

      var topLinks = tops.map(function (x) { return app.pLink(x); }).join("、");
      var botLinks = bottoms.map(function (x) { return app.pLink(x); }).join("、");
      this.addLog(
        "【" + totalCount + "P合歡共修】攻方（" + topLinks + "）與受方（" + botLinks + "）同榻交融" +
        (artObjG ? "（攜靈器「" + artObjG.name + "」）" : "") +
        (brokeRearList.length ? "，初破" + brokeRearList.map(function (b) { return app.pLink(b.bottom); }).join("、") + "後穴處男膜" : "") +
        (creampie ? "並深度內射" : "") + "，周天靈氣暴漲" +
        (pregnantResults.length ? "，" + pregnantResults.map(function (pr) { return app.pLink(pr.bottom) + "（生父" + app.pLink(pr.top) + "）"; }).join("、") + "因此身懷有孕！" : "！"),
        { aboutProtag: true, highlight: pregnantResults.length ? "pregnant" : "pink", personIds: allIds }
      );

      var bObjGP = app.pickSceneBanner ? app.pickSceneBanner(venue, { fami: partners[0].fami, inImmortalRealm: w.inImmortalRealm }) : null;
      if (bObjGP) scene.bannerKey = bObjGP.id;
      this.addMemory({
        type: brokeRearList.length ? "firstRear" : (pregnantResults.length ? "pregnant" : "intimate"),
        title: scene.title,
        subtitle: scene.roleSummary,
        paragraphs: scene.paragraphs,
        results: scene.results,
        tags: scene.tags || [],
        bannerKey: bObjGP ? bObjGP.id : "boudoir",
        personIds: allIds
      });

      this.checkAchievements();
      app.Audio.heart();
      this.emit("tick", w);
      return scene;
    },

    applyGroupPillowChoice: function (partnerIds, choice) {
      var w = this.world;
      if (!partnerIds || !choice) return;
      for (var i = 0; i < partnerIds.length; i++) {
        var npc = this.getPerson(partnerIds[i]);
        if (!npc) continue;
        if (choice.love) npc.love = clamp(npc.love + choice.love, 0, 100);
        if (choice.lust) npc.lust = clamp(npc.lust + choice.lust, 0, 100);
        if (choice.sday) npc.sday = (npc.sday || 0) + choice.sday;
      }
      if (choice.exp) w.protagonist.exp = Math.min(this.getMaxExp(w.protagonist), w.protagonist.exp + choice.exp);
      this.addLog("【枕邊私語】" + app.pLink(w.protagonist) + "於多人共修後溫存安撫眾人，帳中情意更深。", {
        aboutProtag: true, highlight: "pink", personIds: [0].concat(partnerIds)
      });
      app.Audio.click();
      this.emit("tick", w);
    },

    applyPillowChoice: function (npcId, choice) {
      var w = this.world;
      var npc = this.getPerson(npcId);
      if (!npc || !choice) return;
      if (choice.love) npc.love = clamp(npc.love + choice.love, 0, 100);
      if (choice.lust) npc.lust = clamp(npc.lust + choice.lust, 0, 100);
      if (choice.sday) npc.sday = (npc.sday || 0) + choice.sday;
      if (choice.exp) w.protagonist.exp = Math.min(this.getMaxExp(w.protagonist), w.protagonist.exp + choice.exp);
      this.addLog("【枕邊私語】" + app.pLink(w.protagonist) + "與" + app.pLink(npc) + "事後溫存相依，情意更深。", {
        aboutProtag: true, highlight: "pink", personIds: [0, npc.id]
      });
      app.Audio.click();
      this.emit("tick", w);
    },

    extractYuanYang: function (protag, npc) {
      if (protag) protag.lostYang = true;
      if (!npc || npc.lostYang) return 0;
      npc.lostYang = true;
      var realm = app.REALMS[clamp(npc.levelL, 0, 9)];
      var sect = app.SECTS[npc.fami] || app.SECTS[0];
      var gain = realm.yangYield + (sect.yangBonus || 0);
      if (npc.specialType === "sword") gain += 6;
      if (npc.specialType === "dragon" || npc.specialType === "phoenix") gain += 8;
      var nConstY = npc.constitution && app.CONSTITUTIONS && app.CONSTITUTIONS[npc.constitution];
      if (nConstY && nConstY.yangBonus) gain += nConstY.yangBonus;
      var yinlongLv = this.getManualLevel("yinlong", this.world);
      if (yinlongLv > 0) gain = Math.round(gain * (1 + yinlongLv * 0.15));
      this.world.yang += gain;
      this.addLog(app.pLink(protag) + "與保有元陽的" + app.pLink(npc) + "初次交融雙修，汲得 " + gain + " 點純粹陽氣！", {
        aboutProtag: true, highlight: "gold", personIds: [0, npc.id]
      });
      return gain;
    },

    // Exact 15% pregnancy chance on creampie for receiving party (被內射方)
    // Honors optional contraceptive tea (0%) and fertility incense (45%) buffs
    checkCreampiePregnancy: function (top, bottom, didCreampie, silentLog) {
      if (!didCreampie) return false;
      if (!top || !bottom || !top.live || !bottom.live) return false;
      if (bottom.pregnant) return false;
      if (this.isPostpartum(bottom)) return false;
      if (bottom.age < 16) return false;

      if (bottom.contraceptiveBuff > 0) {
        bottom.contraceptiveBuff--;
        return false;
      }

      var customPreg = (this.world && this.world.worldRules && this.world.worldRules.pregnancyRate !== undefined)
        ? this.world.worldRules.pregnancyRate : app.PREGNANCY_CHANCE;
      if (customPreg <= 0) return false;
      var chance = (this.world && this.world.worldRules && this.world.worldRules.pregnancyRate !== undefined)
        ? customPreg : ((this.world && this.world.worldEra === "blood_moon") ? 0.22 : app.PREGNANCY_CHANCE);
      if (this.world && this.world.worldEra === "blood_moon" && customPreg > 0) chance = Math.min(0.85, chance + 0.07);
      if (bottom.fertilityBuff > 0) {
        bottom.fertilityBuff--;
        chance = Math.max(app.FERTILITY_BOOST_CHANCE, Math.min(0.85, chance * 2));
      } else if (top.fertilityBuff > 0) {
        top.fertilityBuff--;
        chance = Math.max(app.FERTILITY_BOOST_CHANCE, Math.min(0.85, chance * 2));
      }

      if (Math.random() < chance) {
        var topC = top.constitution && app.CONSTITUTIONS && app.CONSTITUTIONS[top.constitution];
        var botC = bottom.constitution && app.CONSTITUTIONS && app.CONSTITUTIONS[bottom.constitution];
        var constTwin = ((topC && topC.twinsPct) || 0) + ((botC && botC.twinsPct) || 0);
        var lampTwin = (this.world && this.world.activeArtifactId === "fertility_lamp" && this.world.intimateArtifacts && this.world.intimateArtifacts.indexOf("fertility_lamp") !== -1) ? 0.10 : 0;
        var twinRate = 0.12 + ((top.linggen <= 1 || bottom.linggen <= 1) ? 0.04 : 0) + constTwin + lampTwin;
        var forcedTwins = !!(this.world && (this.world.guaranteedTwinBuff || 0) > 0 && (top.isProtagonist || bottom.isProtagonist));
        if (forcedTwins) this.world.guaranteedTwinBuff--;
        var isTwins = forcedTwins || (Math.random() < twinRate);
        bottom.pregnant = {
          fatherId: top.id,
          fatherName: top.name,
          days: 0,
          totalDays: app.PREGNANCY_DAYS,
          prenatalBoost: forcedTwins ? 1 : 0,
          isTwins: isTwins,
          careCount: 0
        };
        if (!silentLog) {
          this.addLog(
            "【有孕喜訊】" + app.pLink(top) + "與" + app.pLink(bottom) + "親密內射交融後，" + app.pLink(bottom) + "丹田處孕育出新生靈息，身懷有孕！",
            { aboutProtag: top.isProtagonist || bottom.isProtagonist, highlight: "pregnant", personIds: [top.id, bottom.id] }
          );
        }
        if (top.isProtagonist || bottom.isProtagonist) {
          app.Audio.chime();
          this.emit("toast", "喜訊！" + bottom.name + "已懷上" + top.name + "的孩子（十月後誕子）！");
        }
        return true;
      }
      return false;
    },

    tickPregnancies: function () {
      var all = this.getAllPersons();
      for (var i = 0; i < all.length; i++) {
        var bearer = all[i];
        if (!bearer.live || bearer.fly || !bearer.pregnant) continue;
        bearer.pregnant.days++;
        var father = this.getPerson(bearer.pregnant.fatherId);
        var isProtagRelated = bearer.isProtagonist || (father && father.isProtagonist);

        // Month 2 (day 60): Multi-lover "Whose child is it?" pregnancy jealousy Shuraba! (Strictly exclude blood kin, abducted, cauldrons & married-to-others)
        if (bearer.pregnant.days === 60 && bearer.isProtagonist && !this.isProtagRestricted(this.world)) {
          var otherLovers = this.getStarredPersons().filter(function (x) {
            return x.id !== bearer.pregnant.fatherId && x.live && !x.fly && x.age >= 16 && x.love >= 65 &&
              !x.specialType && !this.isNpcAbducted(x) && !x.isCauldron &&
              !this.isMarriedToOther(x) && !x.blessedMarriage &&
              !this.isBloodKin(bearer, x);
          }.bind(this));
          if (otherLovers.length > 0) {
            var suspect = pick(otherLovers);
            if (suspect.tags.indexOf(9) !== -1 || suspect.love >= 90) {
              suspect.love = clamp(suspect.love + 3, 0, 100);
              this.addLog(
                "【有孕修羅場】" + app.pLink(suspect) + "察覺" + app.pLink(bearer) + "脈象有喜，神色複雜地沉默良久，終究輕歎一聲握住你的手，低語無論生父是誰都願陪你一同撫養此子。",
                { aboutProtag: true, highlight: "pink", personIds: [0, suspect.id] }
              );
            } else {
              suspect.lust = clamp(suspect.lust + 15, 0, 100);
              this.addLog(
                "【有孕修羅場】" + app.pLink(suspect) + "得知" + app.pLink(bearer) + "身懷有孕卻另有生父，醋意翻湧冷笑質問腹中骨肉究竟是誰的種，眼底獨佔欲驟然暴漲！",
                { aboutProtag: true, highlight: "danger", personIds: [0, suspect.id] }
              );
            }
          }
        }

        // Interactive pregnancy trimester events (early / mid / late)
        if (bearer.pregnant.days === 75 && isProtagRelated && !this.modalPaused) {
          this.triggerPregnancyEvent(bearer, 1);
        }
        if (bearer.pregnant.days === 165 && isProtagRelated && !this.modalPaused) {
          this.triggerPregnancyEvent(bearer, 2);
        }
        if (bearer.pregnant.days === 255 && isProtagRelated && !this.modalPaused) {
          this.triggerPregnancyEvent(bearer, 3);
        }
        // Month 3 (day 90): Morning sickness & father checks pulse
        var partnerCo = bearer.isProtagonist ? father : this.world.protagonist;
        var canCareSide = partnerCo && partnerCo.live && !partnerCo.fly &&
          !this.isProtagRestricted(this.world) && !this.isNpcAbducted(bearer) && !bearer.isCauldron &&
          !this.isNpcAbducted(partnerCo) && !partnerCo.isCauldron;
        if (bearer.pregnant.days === 90 && isProtagRelated && canCareSide) {
          this.addLog(
            app.pLink(bearer) + "有孕已滿三月，偶感孕吐倦怠，" + app.pLink(partnerCo) + "親自替其把脈梳理靈息，並熬製溫潤靈粥照料。",
            { aboutProtag: true, highlight: "pregnant", personIds: [bearer.id, partnerCo.id] }
          );
        }

        // Month 5 (day 150): Twins pulse discovery! (雙脈並跳)
        if (bearer.pregnant.days === 150 && bearer.pregnant.isTwins && isProtagRelated) {
          var co5 = canCareSide ? partnerCo : null;
          this.addLog(
            "【雙脈並跳 · 雙生麟兒】懷胎五月把脈之時，竟探得" + app.pLink(bearer) + "腹中靈息一分為二、雙脈齊鳴——原來懷的竟是一對罕見的雙胞胎男嬰！" + (co5 ? app.pLink(co5) + "聞訊激動得眼眶泛熱。" : ""),
            { aboutProtag: true, highlight: "pregnant", personIds: [bearer.id].concat(co5 ? [co5.id] : []) }
          );
          app.Audio.chime();
        }

        // Month 6 (day 180): First fetal movement (胎動初現)
        if (bearer.pregnant.days === 180 && isProtagRelated && canCareSide) {
          var npcBond6 = bearer.isProtagonist ? partnerCo : bearer;
          if (npcBond6 && !npcBond6.isProtagonist) npcBond6.love = clamp(npcBond6.love + 4, 0, 100);
          this.addLog(
            "【胎動初現】" + app.pLink(bearer) + "懷胎六月小腹微隆，忽感腹中傳來輕微胎動，" + app.pLink(partnerCo) + "伏在暖腹前靜靜傾聽，向來沉穩的眉眼瞬間柔和如水。",
            { aboutProtag: true, highlight: "pregnant", personIds: [bearer.id, partnerCo.id] }
          );
        }

        // Month 8 (day 240): Preparing baby talisman & cradle
        if (bearer.pregnant.days === 240 && isProtagRelated && canCareSide) {
          this.addLog(
            app.pLink(bearer) + "臨盆將近，" + app.pLink(partnerCo) + "早已親手備妥軟玉護身鎖與靈絲襁褓，寸步不離守在院中待產。",
            { aboutProtag: true, highlight: "pregnant", personIds: [bearer.id, partnerCo.id] }
          );
        }

        if (bearer.pregnant.days >= bearer.pregnant.totalDays) {
          this.completeChildbirth(bearer);
        }
      }
    },

    completeChildbirth: function (bearer) {
      var w = this.world;
      var preg = bearer.pregnant;
      bearer.pregnant = null;
      var father = this.getPerson(preg.fatherId);
      var babyCount = preg.isTwins ? 2 : 1;
      var isProtagParent = bearer.isProtagonist || (father && father.isProtagonist);
      var maxStar = (w.config && w.config.maxStarred) || 10;
      var babies = [];

      for (var bIdx = 0; bIdx < babyCount; bIdx++) {
        // Inherit better spiritual root chance & prenatal pill boost & Lingtai manual / legacy bloodline boost
        var bestLg = father ? Math.min(bearer.linggen, father.linggen) : bearer.linggen;
        var lingtaiLv = isProtagParent ? this.getManualLevel("lingtai", w) : 0;
        var legRoot = isProtagParent ? (this.getLegacyBonuses().heirRootBoost || 0) : 0;
        var childLg = generateLinggen(bestLg <= 2 || (preg.prenatalBoost || 0) > 0 || lingtaiLv > 0 || legRoot > 0);
        if (childLg.typeId > bestLg + 1) {
          childLg.typeId = Math.max(0, bestLg + 1);
        }
        var totalRootShift = (preg.prenatalBoost || 0) + (lingtaiLv > 0 && Math.random() < lingtaiLv * 0.16 ? 1 : 0) + (legRoot > 0 && Math.random() < 0.35 ? 1 : 0);
        if (totalRootShift > 0) {
          childLg.typeId = Math.max(0, childLg.typeId - totalRootShift);
          var lgInfo = app.LINGGEN_TYPES[childLg.typeId];
          if (lgInfo.mutant && app.MUTANT_ELEMENTS.indexOf(childLg.elements[0]) === -1) {
            childLg.elements = [pick(app.MUTANT_ELEMENTS)];
          } else {
            childLg.elements = childLg.elements.slice(0, lgInfo.elementCount);
          }
        }

        var inheritedTags = [];
        var inheritCandidates = [4, 5, 6, 7, 22, 23];
        var parentTags = (bearer.tags || []).concat(father ? (father.tags || []) : []);
        for (var i = 0; i < inheritCandidates.length; i++) {
          if (parentTags.indexOf(inheritCandidates[i]) !== -1 && Math.random() < 0.45) {
            inheritedTags.push(inheritCandidates[i]);
          }
        }
        if (bearer.specialType === "dragon" || (father && father.specialType === "dragon")) {
          if (inheritedTags.indexOf(22) === -1) inheritedTags.push(22);
        }
        if (bearer.specialType === "phoenix" || (father && father.specialType === "phoenix")) {
          if (inheritedTags.indexOf(23) === -1) inheritedTags.push(23);
        }

        // Inherit Innate Dual-Cultivation Constitution & Family Origin from parents!
        var inheritedConst = "";
        var pConsts = [];
        if (bearer.constitution) pConsts.push(bearer.constitution);
        if (father && father.constitution) pConsts.push(father.constitution);
        if (pConsts.length > 0 && Math.random() < (0.55 + Math.min(0.25, (preg.prenatalBoost || 0) * 0.08))) {
          inheritedConst = pick(pConsts);
        } else if ((preg.prenatalBoost || 0) >= 2 && Math.random() < 0.22) {
          var allCK = Object.keys(app.CONSTITUTIONS || {});
          if (allCK.length) inheritedConst = pick(allCK);
        }
        var childOriginId = isProtagParent
          ? (w.protagonist.job >= 3 || w.customSectName ? "hehuan_heir" : (w.protagonist.fami === 9 ? "rogue_lucky" : (inheritedConst === "xuanyin" ? "pure_vessel" : "noble_scion")))
          : undefined;

        var child = createPerson(w, {
          fami: isProtagParent ? (w.protagonist.fami === 100 ? 100 : 0) : bearer.fami,
          job: 0,
          age: 0,
          birthMonth: w.month,
          birthDay: w.day,
          levelL: 0,
          levelS: 0,
          linggen: childLg,
          constitution: inheritedConst,
          originId: childOriginId,
          tags: inheritedTags.length ? inheritedTags : undefined,
          known: isProtagParent || bearer.known || (father && father.known),
          starred: isProtagParent && this.getStarredPersons().length < maxStar,
          love: isProtagParent ? 55 : 0,
          parents: father ? [father.id, bearer.id] : [bearer.id],
          protagChildPortraitKey: isProtagParent && app.pickProtagChildPortrait ? app.pickProtagChildPortrait(w) : null
        });

        w.persons[child.id] = child;
        bearer.childrenIds.push(child.id);
        if (father) father.childrenIds.push(child.id);
        babies.push(child);
      }

      // Enter mandatory 30-day postpartum rest & recovery protection, followed by 150-day lactation phase
      bearer.postpartumDays = 30;
      bearer.lactationDays = 150;
      if (isProtagParent) {
        this.addLog("【產後靜養 30 日】" + app.pLink(bearer) + "初產消耗甚鉅，自動進入 30 日產後靜養保護期，期間暫緩雙修與劇烈爭鬥以利元氣恢復。", {
          aboutProtag: true, highlight: "pregnant", personIds: [bearer.id]
        });
      }

      var fatherLink = father ? app.pLink(father) : preg.fatherName;
      var babyLinks = babies.map(function (c) { return app.pLink(c) + "（" + this.getLinggenText(c) + "）"; }.bind(this)).join(" 與 ");
      var personLogIds = [bearer.id].concat(babies.map(function (c) { return c.id; })).concat(father ? [father.id] : []);
      this.addLog(
        (babyCount === 2 ? "【喜誕雙生麟兒】" : "【誕下麟兒】") + app.pLink(bearer) + "十月懷胎期滿，平安誕下" + (babyCount === 2 ? "一對雙胞胎男嬰" : "一名男嬰") + "，取名" + babyLinks +
        "（雙親：" + fatherLink + "、" + app.pLink(bearer) + "）！",
        { aboutProtag: isProtagParent, highlight: "pregnant", personIds: personLogIds }
      );

      if (isProtagParent) {
        if (babyCount === 2 && w.stats) w.stats.twinsCount = (w.stats.twinsCount || 0) + 1;
        this.addMemory({
          type: "birth",
          title: (babyCount === 2 ? "雙生麟兒 · " : "喜得麟兒 · ") + babies.map(function (c) { return c.name; }).join(" & ") + "誕生",
          subtitle: "雙親：" + preg.fatherName + " × " + bearer.name + (babyCount === 2 ? " · 雙胞胎男嬰" : ""),
          paragraphs: [
            "十月懷胎一朝瓜熟蒂落，" + (babyCount === 2 ? "兩聲清亮啼哭接連迴盪在洞府之中，" + bearer.name + "竟平安誕下一對眉目如畫的雙生男嬰！" : "一聲清亮啼哭迴盪在洞府之中，" + bearer.name + "平安誕下了一名眉清目秀的男嬰。") +
            "天地靈氣聚攏而來，兩位生父望著繈褓中粉雕玉琢的新生命，只覺萬般辛勞盡數化作無盡溫情。"
          ],
          results: babies.map(function (c, idx) {
            return (babyCount === 2 ? (idx === 0 ? "兄長 " : "幼弟 ") : "愛子 ") + c.name + " · 資質：" + this.getLinggenText(c) + " · 定位：" + app.ROLES[c.role].name;
          }.bind(this)),
          personIds: personLogIds
        });

        app.Audio.chime();
        for (var q = 0; q < babies.length; q++) {
          var bb = babies[q];
          var choices = app.getAvailableNames(w, 6);
          if (choices.indexOf(bb.name) === -1) choices[0] = bb.name;
          this.queueModal({
            type: "namePicker",
            title: (babyCount === 2 ? ("雙生麟兒（" + (q === 0 ? "長兄" : "幼弟") + "）· 賜名") : "喜得麟兒 · 賜名"),
            body: bearer.name + "平安誕下你與" + (bearer.isProtagonist ? preg.fatherName : bearer.name) + "的" + (babyCount === 2 ? (q === 0 ? "雙生兄長" : "雙生幼弟") : "男嬰") + "！\n資質：" + this.getLinggenText(bb) + " · 定位：" + app.ROLES[bb.role].name + "\n請從名冊中為愛子擇一佳名：",
            choices: choices,
            targetPersonId: bb.id
          });
        }
        this.checkAchievements();
      }
    },

    // Prenatal Care Interaction (once per month on pregnant protagonist or known pregnant NPC)
    carePregnant: function (personId) {
      var w = this.world;
      var protag = w.protagonist;
      var target = this.getPerson(personId);
      if (!target || !target.live || !target.pregnant) {
        this.emit("toast", "對方目前未有身孕。");
        return false;
      }
      if (!target.isProtagonist && !target.known) {
        this.emit("toast", "尚未結識對方。");
        return false;
      }
      if (!target.isProtagonist && this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("外出替他人安胎調理", w));
        return false;
      }
      if (!target.isProtagonist && this.isNpcAbducted(target)) {
        this.emit("toast", target.name + " 正遭強敵擄走囚禁，請先破陣營救方可安胎照料！");
        return false;
      }
      var curMonth = w.year * 12 + w.month;
      if (target.lastPrenatalMonth === curMonth) {
        this.emit("toast", "本月已為 " + target.name + " 進行過安胎調理，待下月再來溫存吧。");
        return false;
      }
      target.lastPrenatalMonth = curMonth;
      target.pregnant.days = Math.min(target.pregnant.totalDays - 1, target.pregnant.days + 10);
      target.pregnant.careCount = (target.pregnant.careCount || 0) + 1;
      var boostMsg = "";
      if (target.pregnant.careCount % 2 === 0 && (target.pregnant.prenatalBoost || 0) < 2) {
        target.pregnant.prenatalBoost = (target.pregnant.prenatalBoost || 0) + 1;
        boostMsg = "，腹中胎兒先天靈根資質更上一層！";
      }
      if (target.isProtagonist) {
        var father = this.getPerson(target.pregnant.fatherId);
        var fatherPresent = father && father.live && !father.fly && !this.isNpcAbducted(father) && !father.isCauldron &&
          (!this.isProtagRestricted(w) || father.id === w.cauldronMasterId || father.id === w.imprisonedBy);
        if (fatherPresent) {
          father.love = clamp(father.love + 5, 0, 100);
          this.addLog("【孕中溫存】" + app.pLink(father) + "輕擁著有孕的" + app.pLink(protag) + "，掌心緩緩摩挲暖腹渡入溫和靈氣，兩人傾聽著胎息安然相依（孕期縮短 10 日" + boostMsg + "）。", {
            aboutProtag: true, highlight: "pregnant", personIds: [0, father.id]
          });
        } else {
          this.addLog("【安胎調理】" + app.pLink(protag) + "靜心引氣溫養丹田胎息，腹中胎兒愈發安穩（孕期縮短 10 日" + boostMsg + "）。", {
            aboutProtag: true, highlight: "pregnant", personIds: [0]
          });
        }
      } else {
        target.love = clamp(target.love + 6, 0, 100);
        this.addLog("【撫腹安胎】" + app.pLink(protag) + "輕柔環抱著懷胎的" + app.pLink(target) + "替他揉散腰酸並渡入安神靈氣，" + app.pLink(target) + "眉眼含笑地靠進你懷裡（好感 +6、孕期縮短 10 日" + boostMsg + "）。", {
          aboutProtag: true, highlight: "pregnant", personIds: [0, target.id]
        });
      }
      app.Audio.heart();
      this.emit("toast", "安胎調理完成！孕期縮短 10 日" + boostMsg);
      this.emit("tick", w);
      return true;
    },

    // Postpartum warm recovery care during 30-day postpartum rest period (5-day cooldown prevents instant zero-day/infinite-love exploit)
    carePostpartum: function (personId) {
      var w = this.world;
      var protag = w.protagonist;
      var target = this.getPerson(personId);
      if (!target || !target.live || !this.isPostpartum(target)) {
        this.emit("toast", "對方目前未處於產後靜養期。");
        return false;
      }
      if (!target.isProtagonist && this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("外出照料產後伴侶", w));
        return false;
      }
      if (!target.isProtagonist && this.isNpcAbducted(target)) {
        this.emit("toast", target.name + " 正遭強敵擄走囚禁，請先破陣營救方可溫補照料！");
        return false;
      }
      var nowDayPP = this.getTotalDays(w);
      if (target.lastPostpartumCareDay && nowDayPP < target.lastPostpartumCareDay + 5) {
        var waitPP = (target.lastPostpartumCareDay + 5) - nowDayPP;
        this.emit("toast", "溫補須循序漸進，請於 " + waitPP + " 日後再為 " + target.name + " 燉製溫補靈膳！");
        return false;
      }
      target.lastPostpartumCareDay = nowDayPP;
      target.postpartumDays = Math.max(0, target.postpartumDays - 5);
      target.atk = this.getMaxAtk(target, w);
      target.exp1 = this.getMaxExp1(target);
      if (!target.isProtagonist) {
        target.love = clamp(target.love + 6, 0, 100);
        this.addLog("【產後溫補照料】" + app.pLink(protag) + "親手燉製溫補靈膳照料產後的" + app.pLink(target) + "並一同哄睡新生愛子（好感 +6、靜養期縮短 5 日）。", {
          aboutProtag: true, highlight: "pregnant", personIds: [0, target.id]
        });
      } else {
        this.addLog("【產後溫補】" + app.pLink(protag) + "靜心服用溫補靈湯調理產後元氣，精神煥發（靜養期縮短 5 日）。", {
          aboutProtag: true, highlight: "pregnant", personIds: [0]
        });
      }
      app.Audio.chime();
      this.emit("toast", "溫補照料完成！靜養期縮短 5 日（尚餘 " + target.postpartumDays + " 日）。");
      this.emit("tick", w);
      return true;
    },

    // Customize grown protagonist's child appearance (pick among 10 exclusive pchild portraits or toggle sect uniform)
    updateChildPortrait: function (childId, portraitKey, useSectUniform) {
      var w = this.world;
      var child = this.getPerson(childId);
      if (!child || !child.parents || child.parents.indexOf(0) === -1) return false;
      if (portraitKey && app.PORTRAIT_MAP[portraitKey]) {
        child.protagChildPortraitKey = portraitKey;
        child.useSectUniform = false;
      }
      if (typeof useSectUniform === "boolean") {
        child.useSectUniform = useSectUniform;
      }
      this.saveGame(true);
      this.emit("toast", "已更新愛子「" + child.name + "」的成年容貌設定！");
      this.emit("tick", w);
      return true;
    },

    // Cave Abode Guest Hall: strictly list permanent residents (spouse/consort/cauldron/spirit/disciple/unmarried child) and active temporary guests
    getAbodeResidents: function () {
      var w = this.world;
      if (!w) return [];
      var curDay = this.getTotalDays(w);
      var list = [];
      var all = this.getAllPersons();
      for (var i = 0; i < all.length; i++) {
        var p = all[i];
        if (p.isProtagonist || !p.live || p.fly || !p.known) continue;
        var isPerm = this.isAbodePermanentResident(p, w);
        var isGuest = !isPerm && this.isAbodeGuest(p, w);
        if (!isPerm && !isGuest) continue;
        var tag = "";
        if (p.partnerId === 0) tag = "正室道侶（常駐）";
        else if (p.isConsortOfProtag) tag = "側君道伴（常駐）";
        else if (p.isCauldron) tag = "靜室爐鼎（順從 " + (p.cauldronObedience || 0) + "）";
        else if (p.specialType) tag = "隨身靈伴（常駐）";
        else if (p.masterId === 0) tag = "親傳弟子（常駐）";
        else if (p.parents && p.parents.indexOf(0) !== -1) tag = (p.age < 15 ? "年幼愛子（常駐）" : "未婚愛子（常駐）");
        else tag = "受邀小住（餘 " + (p.guestUntilDay - curDay + 1) + " 日）";
        list.push({ person: p, stayLabel: tag, isPermanent: isPerm });
      }
      list.sort(function (a, b) {
        if (a.isPermanent !== b.isPermanent) return a.isPermanent ? -1 : 1;
        return b.person.love - a.person.love;
      });
      return list;
    },

    // Monthly Abode Hot-Spring Banquet with all current Cave Abode residents & guests
    hostAbodeBanquet: function () {
      var w = this.world;
      var protag = w.protagonist;
      if (w.imprisonedBy !== null || w.cauldronMasterId !== null) {
        this.emit("toast", w.cauldronMasterId !== null ? "身陷他人爐鼎靜室，無法回洞府設宴！" : "正遭囚禁中，無法在洞府設宴！");
        return false;
      }
      var curMonth = w.year * 12 + w.month;
      if (w.lastBanquetMonth === curMonth) {
        this.emit("toast", "本月已舉辦過靈峰溫泉夜宴，待下月再聚吧！");
        return false;
      }
      var residents = this.getAbodeResidents().filter(function (r) { return r.person.age >= 16 && !r.person.isCauldron && (r.person.enemyIds || []).indexOf(0) === -1; });
      if (residents.length === 0) {
        this.emit("toast", "洞府內目前暫無成年居客，請先「飛鴿邀至洞府小住」或冊封側君！");
        return false;
      }
      var cost = 120;
      if (w.money < cost) {
        this.emit("toast", "靈石不足（籌備溫泉靈釀夜宴需 120 靈石）！");
        return false;
      }
      w.money -= cost;
      w.lastBanquetMonth = curMonth;
      var curDay = this.getTotalDays(w);
      var names = [];
      var pids = [0];
      var slice = residents.slice(0, 12);
      var hsLoveBonus = (w.abode && app.ABODE_UPGRADES && app.ABODE_UPGRADES.hotSpring)
        ? (app.ABODE_UPGRADES.hotSpring.banquetLoveBonus[clamp((w.abode.hotSpringLv || 1) - 1, 0, 4)] || 0) : 0;
      var banquetLove = 6 + hsLoveBonus;
      for (var i = 0; i < slice.length; i++) {
        var gp = slice[i].person;
        gp.love = clamp(gp.love + banquetLove, 0, 100);
        if (!this.isBloodKin(protag, gp) && !this.isMarriedToOther(gp) && !gp.blessedMarriage) {
          gp.sday = (gp.sday || 0) + 4;
        }
        gp.exp1 = Math.min(this.getMaxExp1(gp), gp.exp1 + Math.round(this.getMaxExp1(gp) * 0.2));
        gp.lastContactDay = curDay;
        names.push(app.pLink(gp));
        pids.push(gp.id);
      }
      var expAdd = Math.round(this.getMaxExp(protag) * 0.08);
      protag.exp = Math.min(this.getMaxExp(protag), protag.exp + expAdd);
      this.addReputation("allure", 5);
      this.addLog(
        "【靈峰溫泉夜宴】" + app.pLink(protag) + "在" + this.getProtagSectName(w) + "洞府設下百花靈釀夜宴，與同處靈峰的" + names.join("、") + "共飲泡湯談笑至深夜（在場全員好感 +" + banquetLove + "、默契 +4、精氣恢復、艷名 +5）！",
        { aboutProtag: true, highlight: "pink", personIds: pids }
      );
      app.Audio.chime();
      this.emit("toast", "靈峰夜宴圓滿舉行！在場 " + slice.length + " 位居客好感 +" + banquetLove + "、默契 +4！");
      this.emit("tick", w);
      return true;
    },

    // v33: Four-Season Cave Abode Gathering (春賞花 / 夏碧荷 / 秋賞月 / 冬踏雪)
    hostSeasonalGathering: function () {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("籌辦洞府四季雅集", w));
        return false;
      }
      var sIdx = Math.floor((w.month - 1) / 3);
      var sKey = w.year + "_" + sIdx;
      if (w.lastSeasonalGatherKey === sKey) {
        this.emit("toast", "本季洞府雅集已圓滿舉行，待換季之時再邀賓客共賞！");
        return false;
      }
      var cost = 220;
      if (w.money < cost) {
        this.emit("toast", "籌備四季雅集靈釀茶點需 220 靈石！");
        return false;
      }
      var seasons = [
        { name: "春櫻踏青賞花雅集", scene: "落櫻紛飛、靈溪潺潺，案上新沏春露靈茶香氣四溢" },
        { name: "夏荷浮瓜避暑雅集", scene: "百畝碧荷微風送涼，冰鎮靈果與荷葉仙釀沁人心脾" },
        { name: "秋桂賞月詩酒雅集", scene: "金桂飄香、明月如盤，琉璃花燈在靈峰亭台間長明" },
        { name: "冬雪紅泥圍爐雅集", scene: "漫天飛雪覆滿青松，暖閣內炭火溫酒與琴聲交織" }
      ];
      var sCfg = seasons[clamp(sIdx, 0, 3)];
      var guests = this.getAllPersons().filter(function (x) {
        if (!x || x.isProtagonist || !x.live || x.fly || !x.known || x.age < 16) return false;
        if (this.isNpcAbducted(x) || x.isCauldron) return false;
        if ((x.enemyIds && x.enemyIds.indexOf(0) !== -1) || (protag.enemyIds && protag.enemyIds.indexOf(x.id) !== -1)) return false;
        return x.partnerId === 0 || x.isConsortOfProtag || x.love >= 40 || this.isBloodKin(protag, x);
      }.bind(this));
      if (!guests.length) {
        this.emit("toast", "目前尚無交好熟人可赴四季雅集，請先多結交仙門同道！");
        return false;
      }
      guests.sort(function (a, b) {
        return ((b.partnerId === 0 ? 80 : 0) + (b.isConsortOfProtag ? 40 : 0) + b.love) -
               ((a.partnerId === 0 ? 80 : 0) + (a.isConsortOfProtag ? 40 : 0) + a.love);
      });
      var attending = guests.slice(0, 6);
      var favLover = attending.find(function (x) {
        return !this.isBloodKin(protag, x) && !this.isMarriedToOther(x) && !x.blessedMarriage && !this.isPostpartum(x);
      }.bind(this)) || null;

      w.money -= cost;
      w.lastSeasonalGatherKey = sKey;
      var curDay = this.getTotalDays(w);
      var guestNames = attending.map(function (g) { return g.name; }).join("、");
      this.queueModal({
        type: "choices",
        title: "洞府四季雅集 · " + sCfg.name,
        body: sCfg.scene + "。\n你廣發靈帖邀請了" + guestNames + "齊聚靈峰共度佳節。席間賓主盡歡，你打算如何引領今次雅集高潮？",
        choices: [
          {
            label: "烹茶論劍、詩酒問道，與眾賓客切磋大道心得",
            desc: "主角修為 +10% · 清譽 +8 · 在場賓客全員好感 +8",
            act: "dao"
          },
          {
            label: "曲水流觴投壺行令，舉杯同歡化解平日隔閡",
            desc: "紅塵艷名 +10 · 後院和諧 +10 · 在場賓客全員好感 +10",
            act: "harmony"
          },
          {
            label: favLover ? ("宴半與「" + favLover.name + "」移步花影深處私語共賞四時景致") : "獨坐亭畔靜賞四時流轉，涵養無垢道心",
            desc: favLover ? ("與 " + favLover.name + " 好感 +16 · 默契 +8 · 收錄四季記憶冊") : "心魔 -12 · 突破率 +4%",
            act: "private"
          }
        ],
        onChoice: function (ch) {
          var act = ch && ch.act;
          if (act === "dao") {
            protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.10));
            Engine.addReputation("righteous", 8);
            for (var i = 0; i < attending.length; i++) {
              attending[i].love = clamp(attending[i].love + 8, 0, 100);
              attending[i].lastContactDay = curDay;
            }
            Engine.addLog("【" + sCfg.name + "】" + app.pLink(protag) + "與" + guestNames + "論道品茗，靈台豁然開朗（修為 +10%、清譽 +8、賓客好感 +8）！", {
              aboutProtag: true, highlight: "gold", personIds: [0].concat(attending.map(function (x) { return x.id; }))
            });
          } else if (act === "harmony") {
            Engine.addReputation("allure", 10);
            w.haremHarmony = clamp((w.haremHarmony || 50) + 10, 0, 100);
            for (var j = 0; j < attending.length; j++) {
              attending[j].love = clamp(attending[j].love + 10, 0, 100);
              attending[j].lastContactDay = curDay;
            }
            Engine.addLog("【" + sCfg.name + "】曲水流觴歡笑不斷，眾人推杯換盞冰釋前嫌（後院和諧 +10、艷名 +10、賓客好感 +10）！", {
              aboutProtag: true, highlight: "pink", personIds: [0].concat(attending.map(function (x) { return x.id; }))
            });
          } else if (favLover) {
            favLover.love = clamp(favLover.love + 16, 0, 100);
            if (!Engine.isPostpartum(protag)) favLover.sday = (favLover.sday || 0) + 8;
            favLover.lastContactDay = curDay;
            for (var k = 0; k < attending.length; k++) {
              if (attending[k].id !== favLover.id) attending[k].love = clamp(attending[k].love + 4, 0, 100);
            }
            Engine.addLog("【" + sCfg.name + " · 幽處私語】" + app.pLink(protag) + "與" + app.pLink(favLover) + "在景致最美處並肩私語良久，情意愈發綿密（好感 +16、默契 +8）！", {
              aboutProtag: true, highlight: "pink", personIds: [0, favLover.id]
            });
            Engine.addMemory({
              type: "milestone",
              title: sCfg.name + " · 與" + favLover.name + "共賞佳景",
              subtitle: "四時輪轉 · 唯願身畔常有君",
              paragraphs: [sCfg.scene + "。你悄悄牽起" + favLover.name + "避開喧鬧酒席，兩人並肩倚欄輕酌，聽他柔聲細數與你相識以來的點滴，只覺仙途漫漫亦不再孤寂。"],
              results: ["舉辦 " + sCfg.name, favLover.name + " 好感 +16 · 雙修默契 +8"],
              personIds: [0, favLover.id]
            });
          } else {
            w.heartDemon = Math.max(0, (w.heartDemon || 0) - 12);
            protag.lvupBonus = (protag.lvupBonus || 0) + 4;
            Engine.addLog("【" + sCfg.name + "】獨坐靜賞四時景致，心境澄明（心魔 -12、突破率 +4%）。", { aboutProtag: true, highlight: "gold", personIds: [0] });
          }
          app.Audio.chime();
          Engine.emit("tick", w);
        }
      });
      return true;
    },

    // v33: Scenic Duo Outing with Spouse / Consort / Close Companion (攜道侶雙人同遊仙山坊市)
    travelWithCompanion: function (npcId, destSectId) {
      var w = this.world;
      var protag = w && w.protagonist;
      var npc = this.getPerson(npcId);
      if (!w || !protag || !npc || !npc.live || npc.fly || npc.age < 16) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("攜伴同遊九州名山", w));
        return false;
      }
      if (this.isNpcAbducted(npc) || npc.isCauldron || this.isBloodKin(protag, npc) || this.isMarriedToOther(npc) || npc.blessedMarriage) {
        this.emit("toast", "該對象目前無法作為雙人浪漫同遊旅伴！");
        return false;
      }
      if ((npc.enemyIds && npc.enemyIds.indexOf(0) !== -1) || (protag.enemyIds && protag.enemyIds.indexOf(npc.id) !== -1)) {
        this.emit("toast", npc.name + " 與你結有宿仇，不會與你同遊！");
        return false;
      }
      if (npc.partnerId !== 0 && !npc.isConsortOfProtag && npc.love < 55) {
        this.emit("toast", "需與 " + npc.name + " 好感達 55 以上（或已結正室／側君）方可相約雙人遠遊！");
        return false;
      }
      var curM = w.year * 12 + w.month;
      if (w.lastCompanionTravelMonth === curM) {
        this.emit("toast", "本月已攜心上人遠遊過一回，待下月再啟新程吧！");
        return false;
      }
      var cost = 180;
      if (w.money < cost) {
        this.emit("toast", "雙人同遊仙山坊市需備旅資 180 靈石！");
        return false;
      }
      var fid = (destSectId !== undefined && app.SECTS[destSectId]) ? parseInt(destSectId, 10) : pick(app.SECT_LIST.filter(function (s) { return s !== 9; }));
      var sectObj = app.SECTS[fid] || app.SECTS[0];
      var mapInfo = (app.SECT_MAP_COORDS && app.SECT_MAP_COORDS[fid]) || { region: sectObj.name + "仙山勝景", landmark: "雲海霞光映照的仙門坊市" };
      w.money -= cost;
      w.lastCompanionTravelMonth = curM;
      var curDay = this.getTotalDays(w);

      this.queueModal({
        type: "choices",
        title: "雙人仙途同遊 · 攜" + npc.name + "共赴" + sectObj.name,
        body: "你與" + npc.name + "並肩御劍飛抵「" + mapInfo.region + "」。" + mapInfo.landmark + "街市繁華熱鬧，沿途不少修士頻頻回首驚嘆你們二人璧人般的出塵氣度，引得" + npc.name + "眼中微生醋意卻又嘴角含笑。這趟雙人同遊，你想帶他去哪裡？",
        choices: [
          {
            label: "漫步夜市燈橋並親手挑選一對同心靈玉佩",
            desc: "高甜升溫：好感 +20 · 獨佔欲 +8 · 默契 +8 · 收錄同遊記憶冊",
            act: "jade"
          },
          {
            label: "於雲海茶樓對弈論道，順勢結識當地宗門風物",
            desc: "主角修為 +10% · 好感 +14 · 該宗門交情小幅提升 · 清譽 +6",
            act: "tea"
          },
          {
            label: "刻意逗弄他吃醋的模樣，在眾目睽睽下牽手漫遊坊市",
            desc: "修羅高張力：好感 +16 · 獨佔欲 +15 · 紅塵艷名 +12",
            act: "tease"
          }
        ],
        onChoice: function (ch) {
          var act = ch && ch.act;
          npc.lastContactDay = curDay;
          if (act === "jade") {
            npc.love = clamp(npc.love + 20, 0, 100);
            if (!Engine.isPostpartum(protag) && !Engine.isPostpartum(npc)) {
              npc.lust = clamp((npc.lust || 0) + 8, 0, 100);
              npc.sday = (npc.sday || 0) + 8;
            }
            Engine.addReputation("allure", 6);
            Engine.addLog("【雙人同遊 · 同心玉佩】" + app.pLink(protag) + "與" + app.pLink(npc) + "同遊" + sectObj.name + "夜市燈橋並互贈同心玉佩，甜蜜羨煞旁人（好感 +20、默契 +8）！", {
              aboutProtag: true, highlight: "pink", personIds: [0, npc.id]
            });
            Engine.addMemory({
              type: "milestone",
              title: "仙山雙人行 · 與" + npc.name + "同遊" + sectObj.name,
              subtitle: mapInfo.region + " · 燈火闌珊互許同心",
              paragraphs: ["漫天燈籠倒映在溪水中，你將溫潤的同心靈玉佩親手繫在" + npc.name + "腰間。他低頭看了一眼玉佩，隨後反手將你拉近身側，在如織人潮裡低聲笑言今生只願與你踏遍九州每寸山河。"],
              results: ["同遊 " + mapInfo.region, npc.name + " 好感 +20 · 獨佔欲 +8 · 默契 +8"],
              personIds: [0, npc.id]
            });
          } else if (act === "tea") {
            protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.10));
            npc.love = clamp(npc.love + 14, 0, 100);
            Engine.addReputation("righteous", 6);
            var localFriends = Engine.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && !x.fly && x.known && x.fami === fid && !(x.enemyIds && x.enemyIds.indexOf(0) !== -1); }).slice(0, 2);
            for (var li = 0; li < localFriends.length; li++) localFriends[li].love = clamp(localFriends[li].love + 4, 0, 100);
            Engine.addLog("【雙人同遊 · 雲樓對弈】" + app.pLink(protag) + "與" + app.pLink(npc) + "在" + sectObj.name + "雲海茶樓對弈論道，修為 +10%、好感 +14！", {
              aboutProtag: true, highlight: "gold", personIds: [0, npc.id]
            });
          } else {
            npc.love = clamp(npc.love + 16, 0, 100);
            if (!Engine.isPostpartum(protag) && !Engine.isPostpartum(npc)) {
              npc.lust = clamp((npc.lust || 0) + 15, 0, 100);
            }
            Engine.addReputation("allure", 12);
            Engine.addLog("【雙人同遊 · 醋意宣示】面對沿途傾慕目光，" + app.pLink(npc) + "緊緊十指扣住" + app.pLink(protag) + "於坊市宣示主權，兩人一路甜中帶醋（好感 +16、獨佔欲 +15、艷名 +12）！", {
              aboutProtag: true, highlight: "pink", personIds: [0, npc.id]
            });
          }
          app.Audio.heart();
          Engine.emit("tick", w);
        }
      });
      return true;
    },

    // Monthly Friendly Sparring (以武會友: no enmity, increases love & breakthrough epiphany)
    sparWithNpc: function (npcId) {
      var w = this.world;
      var protag = w.protagonist;
      var npc = this.getPerson(npcId);
      if (!npc || !npc.live || npc.fly || !npc.known || npc.age < 16) return false;
      if (w.imprisonedBy !== null || w.cauldronMasterId !== null) {
        this.emit("toast", w.cauldronMasterId !== null ? "正受禁紋所困淪為爐鼎，無法相約切磋！" : "正遭囚禁中，無法相約切磋！");
        return false;
      }
      if (this.isPostpartum(protag) || this.isPostpartum(npc)) {
        this.emit("toast", "一方正處於產後靜養期，暫不宜動武切磋！");
        return false;
      }
      if (this.isNpcAbducted(npc) || npc.isCauldron) {
        this.emit("toast", npc.name + " 目前身陷囚禁或爐鼎之中，無法相約演武切磋！");
        return false;
      }
      if (npc.enemyIds && npc.enemyIds.indexOf(0) !== -1) {
        this.emit("toast", npc.name + " 與你有宿仇在身，拒絕進行友好切磋！");
        return false;
      }
      var curMonth = w.year * 12 + w.month;
      if (npc.lastSparMonth === curMonth) {
        this.emit("toast", "本月已與 " + npc.name + " 切磋過武藝，待下月再約吧。");
        return false;
      }
      npc.lastSparMonth = curMonth;
      npc.lastContactDay = this.getTotalDays(w);
      protag.atk = Math.max(1, Math.round(protag.atk * 0.92));
      var won = protag.atk >= npc.atk * 0.95;
      var btAdd = won ? 2 : 3; // Fighting stronger cultivator gives greater epiphany
      var swordExtra = this.getSectAffinity(4, w).tier >= 2 ? 1 : 0;
      protag.lvupBonus += (btAdd + swordExtra);
      var expGain = Math.round(this.getMaxExp(protag) * 0.06);
      protag.exp = Math.min(this.getMaxExp(protag), protag.exp + expGain);
      var loveGain = 4 + this.getSectAffinity(3, w).tier;
      npc.love = clamp(npc.love + loveGain, 0, 100);
      this.addReputation("righteous", 2);
      this.addLog(
        "【以武會友 · 友好切磋】" + app.pLink(protag) + "與" + app.pLink(npc) + "在演武台點到為止切磋數十合，" +
        (won ? "你技高一籌收劍致意" : "對方劍勢精妙令你受益匪淺") + "，雙方相視一笑（好感 +" + loveGain + "、突破率 +" + (btAdd + swordExtra) + "%、清譽 +2）。",
        { aboutProtag: true, highlight: "gold", personIds: [0, npc.id] }
      );
      app.Audio.chime();
      this.emit("toast", "切磋圓滿！突破率 +" + (btAdd + swordExtra) + "% · " + npc.name + " 好感 +" + loveGain);
      this.emit("tick", w);
      return true;
    },

    // Proactive Disciple Recruitment (Foundation Realm+ can recruit eligible known lower-realm male cultivators)
    recruitDisciple: function (npcId) {
      var w = this.world;
      var protag = w.protagonist;
      var npc = this.getPerson(npcId);
      if (!npc || !npc.live || npc.fly || !npc.known || npc.isProtagonist) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("開山收徒", w));
        return false;
      }
      if (this.isNpcAbducted(npc) || npc.isCauldron) {
        this.emit("toast", npc.name + " 目前身陷囚禁或爐鼎之中，無法行拜師之禮！");
        return false;
      }
      if (protag.levelL < 1) {
        this.emit("toast", "需達築基期以上境界，方可開山主動收徒！");
        return false;
      }
      var activeDiscs = this.getActiveDisciples(protag, w);
      if (activeDiscs.length >= 4) {
        this.emit("toast", "座下在世入室弟子名額已滿（上限 4 位；可於弟子詳情主持出師大典以騰出名額）。");
        return false;
      }
      if (npc.masterId !== null) {
        this.emit("toast", npc.name + " 已有師承在身，無法再拜入你門下。");
        return false;
      }
      if (npc.job >= 2) {
        this.emit("toast", npc.name + " 身居他派高階職銜（" + this.getSectJobText(npc) + "），豈會降尊屈就拜你為師！");
        return false;
      }
      if (this.getActiveDisciples(npc, w).length > 0) {
        this.emit("toast", npc.name + " 自身門下已有在世弟子，輩分不合，無法再收為徒。");
        return false;
      }
      if (this.isMarriedToOther(npc)) {
        this.emit("toast", npc.name + " 已與他人結為道侶成家立業，不宜收作常駐入室弟子！");
        return false;
      }
      if (npc.levelL >= protag.levelL) {
        this.emit("toast", "欲收為徒須對方境界低於你（對方 " + app.REALMS[npc.levelL].name + "，你為 " + app.REALMS[protag.levelL].name + "）。");
        return false;
      }
      if (npc.partnerId === 0 || npc.isConsortOfProtag || npc.specialType || npc.id === protag.masterId || this.isBloodKin(protag, npc)) {
        this.emit("toast", "對方身份不宜再行拜師之禮。");
        return false;
      }
      if (npc.enemyIds && npc.enemyIds.indexOf(0) !== -1) {
        this.emit("toast", "宿敵怎會甘心拜入你座下！");
        return false;
      }
      if (npc.love < 40) {
        this.emit("toast", "主動收徒須對方好感達 40 以上（當前 " + Math.floor(npc.love) + "）。");
        return false;
      }
      var oldSectTxt = (npc.fami !== protag.fami && app.SECTS[npc.fami]) ? ("辭別" + app.SECTS[npc.fami].name + "轉入" + this.getProtagSectName(w) + "，") : "";
      npc.masterId = 0;
      npc.fami = protag.fami;
      npc.job = 0;
      npc.locFami = this.getHomeLocFami(w);
      if (!protag.discipleIds) protag.discipleIds = [];
      if (protag.discipleIds.indexOf(npc.id) === -1) protag.discipleIds.push(npc.id);
      if (protag.fami === 100 && w.customSect) {
        if (!w.customSect.discipleIds) w.customSect.discipleIds = [];
        if (w.customSect.discipleIds.indexOf(npc.id) === -1) w.customSect.discipleIds.push(npc.id);
      }
      npc.love = clamp(npc.love + 12, 0, 100);
      npc.starred = npc.starred || this.getStarredPersons().length < ((w.config && w.config.maxStarred) || 10);
      this.addReputation("righteous", 5);
      this.addLog("【廣開山門 · 主動收徒】" + app.pLink(protag) + "惜才愛才，正式將" + app.pLink(npc) + "收入座下成為親傳弟子，" + oldSectTxt + "從此同住" + this.getProtagSectName(w) + "朝夕指點修行！", {
        aboutProtag: true, highlight: "gold", personIds: [0, npc.id]
      });
      this.addMemory({
        type: "milestone",
        title: "收徒大典 · " + npc.name + "拜入座下",
        subtitle: "師徒緣起 · 薪火相傳",
        paragraphs: ["見" + npc.name + "資質不俗且與自己投緣，你正式設壇收其為入室弟子。" + npc.name + "恭敬奉上拜師靈茶，抬眸望向你時眼底藏著敬仰與難以言喻的依戀。"],
        results: [npc.name + " 成為主角親傳弟子並常駐洞府", "好感 +12 · 正道清譽 +5"],
        personIds: [0, npc.id]
      });
      app.Audio.chime();
      this.emit("toast", "收徒成功！" + npc.name + " 已正式拜入你座下！");
      this.emit("tick", w);
      return true;
    },

    // Eligible high-love guardians who can shield protagonist during major breakthroughs (護法渡劫)
    getEligibleGuardians: function () {
      var w = this.world;
      if (!w || !w.protagonist) return [];
      var protag = w.protagonist;
      return this.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.known && x.love >= 65 &&
          !this.isNpcAbducted(x) && !x.isCauldron && !this.isPostpartum(x) &&
          (x.levelL >= Math.max(0, protag.levelL - 1) || !!x.specialType) &&
          (!x.enemyIds || x.enemyIds.indexOf(0) === -1);
      }.bind(this)).sort(function (a, b) { return (b.levelL * 100 + b.love) - (a.levelL * 100 + a.love); });
    },

    // Annual Dynamic World Era transitions (Year 2+)
    rollAnnualWorldEra: function () {
      var w = this.world;
      var protag = w.protagonist;
      var keys = ["normal", "spirit_tide", "blood_moon", "flower_banquet", "demon_tide"];
      var nextEra = pick(keys);
      w.worldEra = nextEra;
      var eraObj = app.WORLD_ERAS[nextEra];
      if (!eraObj) return;

      this.addLog("【修真界大勢 · " + eraObj.name + "】第 " + w.year + " 年天象更迭：" + eraObj.desc, {
        aboutProtag: true, highlight: nextEra === "demon_tide" ? "danger" : (nextEra === "blood_moon" ? "pink" : "gold"), personIds: [0]
      });

      if (nextEra === "demon_tide") {
        // Boost bounties on demon cultivators & offer Sect Defense Battle
        var demons = this.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && !x.fly && x.fami === 20; });
        for (var i = 0; i < Math.min(4, demons.length); i++) {
          demons[i].wantedBounty = Math.max(demons[i].wantedBounty || 0, 800 * (demons[i].levelL + 1));
        }
        if (!this.isProtagRestricted(w) && !this.isLatePregnant(protag) && !this.isPostpartum(protag)) {
          this.queueModal({
            type: "choices",
            title: "天下大勢 · 魔潮攻山保衛戰",
            body: "幽冥魔潮驟起，大片魔煞正逼近仙門外圍防線！各宗發出聯軍召集令，是否出劍迎擊魔潮立功領賞？",
            choices: [
              {
                label: "御劍迎擊魔潮先鋒（高回報）",
                desc: "獲得高階法寶一件、陽氣 +2、突破率 +4%、正道清譽 +20（微損武力）",
                onPick: function () {
                  var eq = app.createRandomEquipment(clamp(protag.levelL + 2, 2, 7));
                  w.equips.push(eq);
                  w.yang += 2;
                  protag.lvupBonus += 4;
                  protag.atk = Math.max(1, Math.round(protag.atk * 0.85));
                  Engine.addReputation("righteous", 20);
                  Engine.addLog("【魔潮建功】" + app.pLink(protag) + "在魔潮攻山之戰中斬魔無數，奪得" + app.EQUIP_GRADES[eq.grade].name + "法寶「" + eq.name + "」、陽氣 +2、突破 +4%，正道清譽大振！", {
                    aboutProtag: true, highlight: "gold", personIds: [0]
                  });
                }
              },
              {
                label: "留守" + this.getProtagSectName(w) + "護山大陣支援後方",
                desc: "無損傷 · 獲得靈石補給與靈氣小幅精進",
                onPick: function () {
                  var g = 250 * (protag.levelL + 1);
                  w.money += g;
                  protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.08));
                  Engine.addLog("【守陣有功】" + app.pLink(protag) + "鎮守護山大陣穩固後方，獲宗門賞賜 " + g + " 靈石。", {
                    aboutProtag: true, personIds: [0]
                  });
                }
              }
            ],
            onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); }
          });
        }
      } else if (nextEra === "flower_banquet" && !this.isProtagRestricted(w)) {
        var curDay = this.getTotalDays(w);
        var homeLocFB = this.getHomeLocFami(w);
        this.queueModal({
          type: "confirm",
          title: "天下大勢 · 九州花朝盛會",
          body: "百年一遇的九州花朝夜宴於仙門主峰盛大開啟！十方俊傑紛紛遞帖赴宴。\n是否盛裝出席花朝盛會？（可邀最多 5 位他宗紅心男修順道留宿洞府小住 15 日，並結識新男修與提升艷名！）",
          yesText: "盛裝赴宴",
          noText: "靜修閉門",
          onYes: function () {
            var farLovers = Engine.getAllPersons().filter(function (x) {
              return !x.isProtagonist && x.live && !x.fly && x.known && x.age >= 16 && x.love >= 45 &&
                !Engine.isNpcAbducted(x) && !x.isCauldron && !Engine.isMarriedToOther(x) && !x.blessedMarriage &&
                !Engine.isBloodKin(protag, x) && !Engine.isAbodePermanentResident(x, w) &&
                Engine.getPersonLocation(x, w) !== homeLocFB;
            }).sort(function (a, b) { return b.love - a.love; }).slice(0, 5);
            for (var fi = 0; fi < farLovers.length; fi++) {
              farLovers[fi].guestUntilDay = Math.max(farLovers[fi].guestUntilDay || 0, curDay + 14);
              farLovers[fi].love = clamp(farLovers[fi].love + 6, 0, 100);
            }
            var newAcq = Engine.pickEncounterCandidate(w, null, true);
            var newMsg = "";
            if (newAcq) {
              newAcq.known = true;
              newAcq.love = clamp(newAcq.love + 18, 0, 100);
              if (!Engine.isMarriedToOther(newAcq) && !Engine.isNpcAbducted(newAcq) && !newAcq.isCauldron && !Engine.isAbodePermanentResident(newAcq, w)) {
                newAcq.guestUntilDay = curDay + 14;
              }
              newMsg = "並於花燈下邂逅了" + app.pLink(newAcq) + "（" + Engine.getSectJobText(newAcq) + "）";
            }
            Engine.addReputation("allure", 10);
            Engine.addLog("【花朝夜宴】" + app.pLink(protag) + "風姿絕代出席合歡花朝盛會，" + (farLovers.length ? farLovers.map(function (x) { return app.pLink(x); }).join("、") + "趁興留宿洞府小住十五日，" : "") + (newMsg || "席間歡聲笑語艷名遠播") + "！", {
              aboutProtag: true, highlight: "pink", personIds: [0].concat(farLovers.map(function (x) { return x.id; }))
            });
            app.Audio.chime();
          },
          onNo: function () {
            protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.1));
            Engine.addLog(app.pLink(protag) + "在花朝之夜獨守靜室吐納靈氣，道心澄澈。", { aboutProtag: true, personIds: [0] });
          }
        });
      }
    },

    // Matchmake Protagonist's Adult Child (age >= 16) with a known unmarried adult male NPC -> spawns grandchildren!
    matchmakeChild: function (childId, spouseNpcId) {
      var w = this.world;
      var protag = w.protagonist;
      var child = this.getPerson(childId);
      var spouse = this.getPerson(spouseNpcId);
      if (!child || !spouse || !child.live || !spouse.live || child.fly || spouse.fly) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("主持愛子聯姻", w));
        return false;
      }
      if (this.isNpcAbducted(child) || child.isCauldron) {
        this.emit("toast", child.name + " 目前身陷囚禁或爐鼎之中，無法主持聯姻！");
        return false;
      }
      if (this.isNpcAbducted(spouse) || spouse.isCauldron || spouse.specialType) {
        this.emit("toast", spouse.name + " 狀態或身份不適宜主持宗門聯姻！");
        return false;
      }
      if (spouse.id === child.id || this.isBloodKin(child, spouse)) {
        this.emit("toast", "不可撮合血脈至親（生父或手足）結為道侶！");
        return false;
      }
      if (!this.areRolesNaturalPair(child.role, spouse.role)) {
        this.emit("toast", "雙方攻受定位相斥，難以結成道侶！");
        return false;
      }
      if (!child.parents || child.parents.indexOf(0) === -1) {
        this.emit("toast", "僅可為主角親生子嗣主持撮合道侶。");
        return false;
      }
      if (child.age < 16 || spouse.age < 16) {
        this.emit("toast", "雙方皆須年滿 16 歲方可結契道侶。");
        return false;
      }
      if (!spouse.known) {
        this.emit("toast", "僅可自已結識的修真界單身男修中為愛子擇偶！");
        return false;
      }
      if (child.partnerId !== null || spouse.partnerId !== null || spouse.isConsortOfProtag) {
        this.emit("toast", "雙方目前皆須為無道侶、非側君之身。");
        return false;
      }
      child.partnerId = spouse.id;
      spouse.partnerId = child.id;
      this.consummateNpcMarriage(child, spouse);
      child.lvupBonus += 8;
      spouse.lvupBonus += 8;
      spouse.love = clamp(spouse.love + 12, 0, 100);
      // Sect alliance marriage bonus: lifts sect affinity & co-father joy!
      var sectPeers = this.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.id !== spouse.id && x.live && !x.fly && x.known && x.fami === spouse.fami;
      }).slice(0, 2);
      for (var spI = 0; spI < sectPeers.length; spI++) {
        sectPeers[spI].love = clamp(sectPeers[spI].love + 10, 0, 100);
      }
      var otherParentIdM = (child.parents || []).find(function (pid) { return pid !== 0; });
      var coParentM = otherParentIdM !== undefined ? this.getPerson(otherParentIdM) : null;
      if (coParentM && coParentM.live) {
        coParentM.love = clamp(coParentM.love + 6, 0, 100);
        w.haremHarmony = clamp((w.haremHarmony || 50) + 4, 0, 100);
      }
      var spSectName = app.SECTS[spouse.fami] ? app.SECTS[spouse.fami].name : "仙門";
      if (w.stats) w.stats.matchmakeCount = (w.stats.matchmakeCount || 0) + 1;

      this.addLog(
        "【宗門聯姻 · 佳偶天成】在" + app.pLink(protag) + "的主持下，愛子" + app.pLink(child) + "與" + spSectName + "的" + app.pLink(spouse) + "締結良緣！兩家聯姻令" + spSectName + "好感大增，今後將自行孕育第三代天驕愛孫。",
        { aboutProtag: true, highlight: "gold", personIds: [0, child.id, spouse.id] }
      );
      this.addMemory({
        type: "milestone",
        title: "宗門聯姻 · " + child.name + " × " + spouse.name,
        subtitle: "與" + spSectName + "結親 · 開枝散葉",
        paragraphs: ["見愛子" + child.name + "已然長成，你親自與" + spSectName + "締結良緣，撮合他與" + spouse.name + "結為道侶。紅綢喜燈下雙雙拜別尊親，兩家聯姻不僅深化了宗門情誼，更為第三代血脈奠定深厚根基。"],
        results: [child.name + " 與 " + spouse.name + " 結為道侶（雙方突破 +8%）", spSectName + "宗門交好度上升 · 日後將自然孕育孫輩"],
        personIds: [0, child.id, spouse.id]
      });
      this.checkAchievements();
      app.Audio.chime();
      this.emit("toast", "宗門聯姻大成！愛子 " + child.name + " 與 " + spSectName + " 的 " + spouse.name + " 喜結道侶！");
      this.emit("tick", w);
      return true;
    },

    // v17: Childhood Enlightenment Tutoring (Age 3-14 parenting + co-father warm interaction)
    tutorChild: function (childId, trackId) {
      var w = this.world;
      var protag = w && w.protagonist;
      var child = this.getPerson(childId);
      if (!w || !protag || !child || !child.live || child.fly) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("親授愛子啟蒙課業", w));
        return false;
      }
      if (!child.parents || child.parents.indexOf(0) === -1) {
        this.emit("toast", "僅可替主角親生年幼愛子安排啟蒙課業！");
        return false;
      }
      if (child.age < 3 || child.age > 14) {
        this.emit("toast", "啟蒙課業適用於 3～14 歲成長期愛子（目前 " + child.age + " 歲）！");
        return false;
      }
      if (child.lastTutorYear === w.year) {
        this.emit("toast", child.name + " 本年度已完成啟蒙修習，待明年再悉心教導吧！");
        return false;
      }
      var track = (app.CHILD_TUTOR_TRACKS || []).find(function (t) { return t.id === trackId; });
      if (!track) return false;
      if (w.money < track.cost) {
        this.emit("toast", "籌備啟蒙教材與靈藥需 " + track.cost + " 靈石！");
        return false;
      }
      w.money -= track.cost;
      child.lastTutorYear = w.year;
      child.love = clamp(child.love + 10, 0, 100);
      child.exp = Math.min(this.getMaxExp(child), child.exp + Math.round(this.getMaxExp(child) * 0.35));
      child.lvupBonus = (child.lvupBonus || 0) + 5;
      var extras = [];
      if (track.tagId && child.tags.indexOf(track.tagId) === -1 && Math.random() < 0.60) {
        child.tags.push(track.tagId);
        extras.push("領悟特質「" + app.TAGS[track.tagId].name + "」");
      }
      if (!child.constitution && track.constCand && Math.random() < 0.42) {
        child.constitution = track.constCand;
        var cObj = app.CONSTITUTIONS && app.CONSTITUTIONS[track.constCand];
        if (cObj) extras.push("覺醒先天體質「" + cObj.name + "」");
      }
      if (child.linggen > 1 && Math.random() < 0.25) {
        if (this.upgradeSpiritualRoot(child, 1)) {
          extras.push("靈根蛻變為「" + this.getLinggenText(child) + "」");
        }
      }
      child.atk = this.getMaxAtk(child, w);
      // Warm co-father participation (only if co-father is free and not abducted/cauldron)
      var coPid = (child.parents || []).find(function (pid) { return pid !== 0; });
      var coP = coPid !== undefined ? this.getPerson(coPid) : null;
      var coMsg = "";
      if (coP && coP.live && !coP.fly && !this.isNpcAbducted(coP) && !coP.isCauldron && (!coP.enemyIds || coP.enemyIds.indexOf(0) === -1)) {
        coP.love = clamp(coP.love + 6, 0, 100);
        w.haremHarmony = clamp((w.haremHarmony || 50) + 4, 0, 100);
        coMsg = "，另一位生父" + app.pLink(coP) + "亦欣然同席指點，一家三口其樂融融（好感 +6、後宮和睦 +4）";
      }
      this.addLog(
        "【育兒啟蒙 · " + track.name + "】" + app.pLink(protag) + "親自替愛子" + app.pLink(child) + "安排「" + track.name + "」" +
        (extras.length ? "，愛子悟性驚人竟" + extras.join("、") : "，根基大為精進") + coMsg + "！",
        { aboutProtag: true, highlight: "gold", personIds: coP ? [0, child.id, coP.id] : [0, child.id] }
      );
      app.Audio.chime();
      this.emit("toast", child.name + " 完成「" + track.name + "」" + (extras.length ? "：" + extras.join("、") : "，資質精進") + "！");
      this.emit("tick", w);
      return true;
    },

    // --- Realistic Realm-Tiered Discovery & Targeted Secret Realm Expeditions ---

    pickEncounterCandidate: function (world, preferredSects, allowHighTierBoost) {
      var protag = world.protagonist;
      var tier1 = []; // Peers & junior/normal elders within +2 realms
      var tier2 = []; // Mid-high elders (+3 realms or job 2)
      var tier3 = []; // Sect leaders, Sword Lord, Buddha Son, Demon Emperor, or >+3 realms

      for (var k in world.persons) {
        if (!Object.prototype.hasOwnProperty.call(world.persons, k)) continue;
        var p = world.persons[k];
        if (!p.live || p.fly || p.known || p.age < 16 || p.isCauldron || this.isNpcAbducted(p)) continue;
        if (p.job >= 3 || p.levelL > protag.levelL + 3) {
          tier3.push(p);
        } else if (p.job === 2 || p.levelL > protag.levelL + 2) {
          tier2.push(p);
        } else {
          tier1.push(p);
        }
      }

      // Compute realistic encounter odds scaled by protagonist realm & secret realm prestige
      var pLv = protag.levelL;
      var w3 = pLv === 0 ? 0.01 : (pLv === 1 ? 0.04 : (pLv === 2 ? 0.14 : 0.30));
      var w2 = pLv === 0 ? 0.05 : (pLv === 1 ? 0.16 : (pLv === 2 ? 0.28 : 0.30));
      if (allowHighTierBoost) {
        w3 = Math.min(0.55, w3 + 0.16);
        w2 = Math.min(0.35, w2 + 0.10);
      }

      var r = Math.random();
      var chosenPool = tier1;
      if (r < w3 && tier3.length > 0) chosenPool = tier3;
      else if (r < w3 + w2 && tier2.length > 0) chosenPool = tier2;
      else if (tier1.length > 0) chosenPool = tier1;
      else if (tier2.length > 0) chosenPool = tier2;
      else if (tier3.length > 0) chosenPool = tier3;
      else return null;

      if (preferredSects && preferredSects.length > 0 && Math.random() < 0.78) {
        var matched = chosenPool.filter(function (x) { return preferredSects.indexOf(x.fami) !== -1; });
        if (matched.length > 0) chosenPool = matched;
      }
      return pick(chosenPool);
    },

    // Targeted 5 Secret Realms Exploration (with optional known companion co-op!)
    exploreSecretRealm: function (realmId, companionId) {
      var w = this.world;
      var protag = w.protagonist;
      if (!protag.live || w.gameEnded) return null;
      if (w.imprisonedBy !== null || w.cauldronMasterId !== null) {
        this.emit("toast", w.cauldronMasterId !== null ? "你正淪為他人洞府爐鼎，無法前往秘境歷練！" : "你正遭囚禁中，無法前往秘境歷練！");
        return null;
      }
      if (protag.atk < this.getMaxAtk(protag, w) * 0.3) {
        this.emit("toast", "重傷未癒，請先療傷後再出發歷練！");
        return null;
      }
      if (this.isPostpartum(protag)) {
        this.emit("toast", "你正處於產後靜養保護期（尚餘 " + protag.postpartumDays + " 日），暫不可外出遠行歷練！");
        return null;
      }
      var realm = (app.SECRET_REALMS || []).find(function (x) { return x.id === realmId; });
      if (!realm) return null;
      if (this.isLatePregnant(protag) && (realmId === "demon_abyss" || realmId === "astral_sea")) {
        this.emit("toast", "身懷孕晚期臨盆將近，為保胎兒平安暫不可踏入極險秘境！");
        return null;
      }
      if (protag.levelL < realm.minRealm) {
        this.emit("toast", "進入「" + realm.name + "」需達 " + app.REALMS[realm.minRealm].name + " 期以上境界！");
        return null;
      }
      if (w.money < realm.costMoney) {
        this.emit("toast", "靈石不足（籌備傳送與符籙需 " + realm.costMoney + " 靈石）！");
        return null;
      }

      var comp = (companionId && companionId > 0) ? this.getPerson(companionId) : null;
      if (comp && (!comp.live || comp.fly || !comp.known || comp.age < 16 || comp.isCauldron || this.isNpcAbducted(comp) || this.isPostpartum(comp))) comp = null;

      w.money -= realm.costMoney;
      var pn = app.pLink(protag);
      var compNote = "";
      if (comp) {
        comp.love = clamp(comp.love + 4, 0, 100);
        comp.lust = clamp(comp.lust + 3, 0, 100);
        comp.lastContactDay = this.getTotalDays(w);
        compNote = "與同行旅伴" + app.pLink(comp) + "並肩";
      }

      var highBoost = (realmId === "demon_abyss" || realmId === "astral_sea");
      var summaryLines = [];
      var logIds = [0].concat(comp ? [comp.id] : []);

      // Real hazard / trap failure risk in high-danger secret realms (no guaranteed profit!)
      var trapChance = realmId === "demon_abyss" ? 0.34 : (realmId === "astral_sea" ? 0.30 : (realmId === "sword_ruins" ? 0.16 : 0.06));
      if (comp && comp.atk >= protag.atk) trapChance *= 0.65;
      if (Math.random() < trapChance) {
        var trapDmg = Math.round(this.getMaxAtk(protag, w) * (highBoost ? 0.34 : 0.20));
        var lostExp = Math.round(this.getMaxExp(protag) * (highBoost ? 0.10 : 0.05));
        var lostGoldE = Math.min(w.money, Math.round(realm.costMoney * 0.8 + w.money * 0.08));
        protag.atk = Math.max(1, protag.atk - trapDmg);
        protag.exp = Math.max(0, protag.exp - lostExp);
        w.money = Math.max(0, w.money - lostGoldE);
        protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, highBoost ? 18 : 10);
        summaryLines.push("【秘境遇險慘敗】誤觸上古殺陣與高階異獸伏擊，狼狽突圍一無所獲！");
        summaryLines.push("損失靈石 -" + lostGoldE + " · 靈氣震盪 -" + app.formatNum(lostExp) + " · 經脈暗傷 " + protag.meridianInjuryDays + " 日");
        this.addLog("【秘境折戟】" + pn + compNote + "闖入「" + realm.name + "」竟誤陷殺陣慘敗逃竄，身負經脈暗傷且遺失 " + lostGoldE + " 靈石！", {
          aboutProtag: true, highlight: "danger", personIds: logIds
        });
        // Extreme danger in Demon Abyss: 25% chance a stronger demon cultivator captures protagonist as cauldron!
        if (realmId === "demon_abyss" && !comp && Math.random() < 0.25) {
          var demonCaptor = this.pickEncounterCandidate(w, [20], true);
          if (demonCaptor && demonCaptor.live && !demonCaptor.fly) {
            demonCaptor.known = true;
            this.captureProtagAsCauldron(demonCaptor, "闖入幽冥魔淵失利遭魔修強者生擒");
            summaryLines.push("雪上加霜：重傷之際竟遭魔修 " + demonCaptor.name + " 生擒擄回洞府淪為爐鼎！");
          }
        }
        app.Audio.alert();
        this.emit("tick", w);
        return { realm: realm, realmName: realm.name, lines: summaryLines, companionName: comp ? comp.name : null, failed: true };
      }

      // Guaranteed realistic realm-flavored encounter roll (48% chance to meet a new matching cultivator!)
      if (Math.random() < 0.48) {
        var met = this.pickEncounterCandidate(w, realm.preferredSects, highBoost);
        if (met) {
          met.known = true;
          met.lastContactDay = this.getTotalDays(w);
          met.love = clamp(met.love + randInt(8, 18), 0, 100);
          logIds.push(met.id);
          summaryLines.push("結識新男修：" + met.name + "（" + this.getSectJobText(met) + " · " + app.getRealmText(met.levelL, met.levelS) + " · " + app.ROLES[met.role].name + "）");
          this.addLog(
            "【秘境結緣】" + pn + compNote + "深入「" + realm.name + "」歷練時，機緣巧合結識了" + app.pLink(met) + "（" + this.getSectJobText(met) + " · " + app.ROLES[met.role].name + "）！",
            { aboutProtag: true, highlight: "pink", personIds: logIds }
          );
        }
      }

      // Targeted realm loot & events
      if (realmId === "herb_valley") {
        var h1 = clamp(protag.levelL + randInt(0, 1), 0, 7);
        var hQty = randInt(2, 3);
        w.herbs[h1] = (w.herbs[h1] || 0) + hQty;
        summaryLines.push("採獲靈草：「" + app.HERBS[h1].name + "」×" + hQty);
      } else if (realmId === "sword_ruins") {
        var miss = [];
        for (var oi = 0; oi < 8; oi++) { if (w.ores[oi] === 0) miss.push(oi); }
        var oPick = miss.length > 0 && Math.random() < 0.78 ? pick(miss) : randInt(0, 7);
        w.ores[oPick] = (w.ores[oPick] || 0) + 1;
        summaryLines.push("尋得鑄劍靈材：「" + app.ORES[oPick].name + "」×1");
        this.checkForgeNatalSword();
      } else if (realmId === "flower_market") {
        var rogueBonus = 1 + this.getSectPerkVal(9, w) / 100;
        var goldWin = Math.round(randInt(160, 380) * (protag.levelL + 1) * rogueBonus);
        w.money += goldWin;
        summaryLines.push("坊市奇遇獲利：+" + goldWin + " 靈石");
        if (Math.random() < 0.32) {
          var vp = this.pickEncounterCandidate(w, realm.preferredSects, false);
          if (vp) {
            vp.known = true;
            vp.love = clamp(vp.love + 16, 0, 100);
            summaryLines.push("於畫舫解圍結緣：" + vp.name + "（好感 +16）");
          }
        }
      } else if (realmId === "demon_abyss") {
        var eq = app.createRandomEquipment(clamp(protag.levelL + randInt(1, 2), 2, 7));
        w.equips.push(eq);
        var riskDmg = Math.round(this.getMaxAtk(protag, w) * (comp ? 0.08 : 0.18));
        protag.atk = Math.max(1, protag.atk - riskDmg);
        summaryLines.push("奪得" + app.EQUIP_GRADES[eq.grade].name + "法寶：「" + eq.name + "」");
        if (comp) summaryLines.push("同行旅伴 " + comp.name + " 替你擋下大半魔氣侵襲（好感 +4）");
      } else if (realmId === "astral_sea") {
        if (!w.egg.owned && Math.random() < 0.35) {
          w.egg.owned = true;
          w.egg.species = Math.random() < 0.5 ? "dragon" : "phoenix";
          w.egg.exp = 0;
          summaryLines.push("驚世奇緣：於星海古壇拾得一枚「神秘靈蛋」！");
        } else {
          protag.lvupBonus += 4;
          var expStar = Math.round(this.getMaxExp(protag) * 0.12);
          protag.exp = Math.min(this.getMaxExp(protag), protag.exp + expStar);
          summaryLines.push("觀星頓悟：靈氣 +" + app.formatNum(expStar) + "，突破機率 +4%");
        }
      }

      if (comp && realmId !== "demon_abyss") {
        summaryLines.push("與 " + comp.name + " 並肩同行默契升溫（好感 +4、獨佔欲 +3）");
      }
      if (w.stats) w.stats.expeditionCount = (w.stats.expeditionCount || 0) + 1;

      this.addLog("【秘境歷練 · " + realm.name + "】" + pn + compNote + "完成探索：" + summaryLines.join("；") + "。", {
        aboutProtag: true, highlight: "gold", personIds: logIds
      });

      // Advance 5 calendar days gracefully
      for (var d = 0; d < 5; d++) {
        if (this.modalPaused || w.gameEnded) break;
        this.tickDay();
      }
      this.checkAchievements();
      app.Audio.chime();
      this.emit("tick", w);
      return { realm: realm, companion: comp, lines: summaryLines };
    },

    // 3-Stage Interactive Secret Realm Exploration (外圍破陣 -> 中殿爭寶 -> 核心秘藏)
    startInteractiveSecretRealm: function (realmId, companionId) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || w.gameEnded) return false;
      if (w.imprisonedBy !== null || w.cauldronMasterId !== null) {
        this.emit("toast", w.cauldronMasterId !== null ? "你正淪為他人洞府爐鼎，無法前往秘境歷練！" : "你正遭囚禁中，無法前往秘境歷練！");
        return false;
      }
      if (protag.atk < this.getMaxAtk(protag, w) * 0.3) {
        this.emit("toast", "重傷未癒，請先療傷後再出發歷練！");
        return false;
      }
      if (this.isPostpartum(protag)) {
        this.emit("toast", "你正處於產後靜養保護期（尚餘 " + protag.postpartumDays + " 日），暫不可外出遠行歷練！");
        return false;
      }
      var realm = (app.SECRET_REALMS || []).find(function (x) { return x.id === realmId; });
      if (!realm) return false;
      if (this.isLatePregnant(protag) && (realmId === "demon_abyss" || realmId === "astral_sea")) {
        this.emit("toast", "身懷孕晚期臨盆將近，為保胎兒平安暫不可踏入極險秘境！");
        return false;
      }
      if (protag.levelL < realm.minRealm) {
        this.emit("toast", "進入「" + realm.name + "」需達 " + app.REALMS[realm.minRealm].name + " 期以上境界！");
        return false;
      }
      if (w.money < realm.costMoney) {
        this.emit("toast", "靈石不足（籌備傳送與符籙需 " + realm.costMoney + " 靈石）！");
        return false;
      }

      var comp = (companionId && companionId > 0) ? this.getPerson(companionId) : null;
      if (comp && (!comp.live || comp.fly || !comp.known || comp.age < 16 || comp.isCauldron || this.isNpcAbducted(comp) || this.isPostpartum(comp))) comp = null;

      w.money -= realm.costMoney;
      if (comp) {
        comp.love = clamp(comp.love + 4, 0, 100);
        comp.lust = clamp((comp.lust || 0) + 3, 0, 100);
        comp.lastContactDay = this.getTotalDays(w);
      }

      var highRisk = (realmId === "demon_abyss" || realmId === "astral_sea");
      var run = {
        realm: realm,
        comp: comp,
        lines: [],
        moneyGain: 0,
        dustGain: 0,
        personIds: [0].concat(comp ? [comp.id] : [])
      };

      var finalizeRun = function (aborted, note) {
        if (note) run.lines.push(note);
        if (run.moneyGain > 0) w.money += run.moneyGain;
        if (run.dustGain > 0) w.spiritDust = (w.spiritDust || 0) + run.dustGain;
        if (w.stats) w.stats.expeditionCount = (w.stats.expeditionCount || 0) + 1;
        var pn = app.pLink(protag);
        var compTxt = comp ? ("與" + app.pLink(comp) + "同行") : "";
        Engine.addLog(
          "【三層秘境歷練 · " + realm.name + "】" + pn + compTxt + (aborted ? "中途撤退：" : "完成探索：") +
          (run.lines.length ? run.lines.join("；") : "平安歸來") + "。",
          { aboutProtag: true, highlight: aborted ? "danger" : "gold", personIds: run.personIds }
        );
        for (var dd = 0; dd < 5; dd++) {
          if (Engine.modalPaused || w.gameEnded) break;
          Engine.tickDay();
        }
        Engine.checkAchievements();
        Engine.emit("tick", w);
      };

      var grantRealmSignatureLoot = function () {
        if (realmId === "herb_valley") {
          var h1 = clamp(protag.levelL + randInt(0, 1), 0, 7);
          var qty = randInt(2, 4);
          w.herbs[h1] = (w.herbs[h1] || 0) + qty;
          run.lines.push("採獲秘庫靈草「" + app.HERBS[h1].name + "」×" + qty);
        } else if (realmId === "sword_ruins") {
          var miss = [];
          for (var oi = 0; oi < 8; oi++) { if (w.ores[oi] === 0) miss.push(oi); }
          var oPick = miss.length > 0 && Math.random() < 0.85 ? pick(miss) : randInt(0, 7);
          w.ores[oPick] = (w.ores[oPick] || 0) + 1;
          run.lines.push("尋得上古鑄劍靈材「" + app.ORES[oPick].name + "」×1");
          Engine.checkForgeNatalSword();
        } else if (realmId === "flower_market") {
          var gWin = Math.round(randInt(280, 520) * (protag.levelL + 1) * (1 + Engine.getSectPerkVal(9, w) / 100));
          run.moneyGain += gWin;
          run.dustGain += 2;
          run.lines.push("收穫秘市奇珍靈石 +" + gWin + "、器魂石 +2");
        } else if (realmId === "demon_abyss") {
          var eq = app.createRandomEquipment(clamp(protag.levelL + randInt(1, 2), 3, 7));
          w.equips.push(eq);
          run.dustGain += 3;
          run.lines.push("奪得" + app.EQUIP_GRADES[eq.grade].name + "法寶「" + eq.name + "」與器魂石 +3");
        } else {
          if (!w.egg.owned && Math.random() < 0.45) {
            w.egg.owned = true;
            w.egg.species = Math.random() < 0.5 ? "dragon" : "phoenix";
            w.egg.exp = 0;
            run.lines.push("於核心祭壇拾獲「神秘靈蛋」！");
          } else {
            protag.lvupBonus += 6;
            var eGain = Math.round(Engine.getMaxExp(protag) * 0.16);
            protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + eGain);
            run.lines.push("核心星輝頓悟：靈氣 +" + app.formatNum(eGain) + "、突破率 +6%");
          }
        }
      };

      var openStage3 = function () {
        var s3 = pick((app.SECRET_REALM_STAGES && app.SECRET_REALM_STAGES.stage3) || [{ title: "核心秘藏", body: "你已抵達「{REALM}」核心秘庫。" }]);
        var coreSuccess = clamp((highRisk ? 0.56 : 0.72) + (comp ? 0.14 : 0) + (protag.constitution ? 0.06 : 0), 0.35, 0.92);
        Engine.queueModal({
          type: "choices",
          title: "【第三層 / 3】" + s3.title + " · " + realm.name,
          body: s3.body.replace(/\{REALM\}/g, realm.name) + "\n\n目前已累計戰利：" + (run.lines.length ? run.lines.join("、") : "尚無") + "\n（強奪核心秘藏成功率約 " + Math.round(coreSuccess * 100) + "%）",
          choices: [
            {
              label: "強破核心煞禁 · 奪取鎮殿終極秘寶！",
              desc: "成功可得本秘境最高重寶與大量靈石 · 失敗將受陣法反噬重傷，且有 30% 觸發毒霧被迫捨身／魔淵遭擒！",
              onPick: function () {
                if (Math.random() < coreSuccess) {
                  grantRealmSignatureLoot();
                  run.moneyGain += Math.round(140 * (protag.levelL + 1));
                  if (w.stats) w.stats.realm3StageWin = (w.stats.realm3StageWin || 0) + 1;
                  app.Audio.chime();
                  finalizeRun(false, "成功破開核心秘藏滿載而歸");
                } else {
                  protag.atk = Math.max(1, Math.round(protag.atk * 0.58));
                  protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, highRisk ? 18 : 12);
                  run.moneyGain = Math.round(run.moneyGain * 0.4);
                  if (protag.pregnant) Engine.checkPrenatalRisk(protag, "秘境核心古陣反噬");
                  app.Audio.alert();
                  finalizeRun(true, "核心煞禁反噬重傷（暗傷 " + protag.meridianInjuryDays + " 日），前兩層戰利損毀過半");
                  if (Math.random() < 0.32 && !comp) {
                    if (realmId === "demon_abyss" && Math.random() < 0.50) {
                      var cap = Engine.pickEncounterCandidate(w, [20], true);
                      if (cap && cap.live && !cap.fly && !cap.isCauldron && !Engine.isNpcAbducted(cap) && !Engine.isBloodKin(protag, cap)) {
                        cap.known = true;
                        Engine.captureProtagAsCauldron(cap, "幽冥魔淵核心秘藏失利遭魔修生擒");
                      }
                    } else if (Engine.triggerForcedSelfSacrifice) {
                      Engine.triggerForcedSelfSacrifice();
                    }
                  }
                }
              }
            },
            {
              label: "見好就收 · 帶著前兩層戰利品平安撤出秘境",
              desc: "100% 穩妥保全當前所有收穫與自身氣血",
              onPick: function () {
                app.Audio.chime();
                finalizeRun(false, "審時度勢見好就收，平安攜寶返回");
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); }
        });
      };

      var openStage2 = function () {
        var rival = Engine.pickEncounterCandidate(w, realm.preferredSects, highRisk);
        var s2 = pick((app.SECRET_REALM_STAGES && app.SECRET_REALM_STAGES.stage2) || [{ title: "中殿爭鋒", body: "你於「{REALM}」中殿遇見「{RIVAL}」。" }]);
        var rName = rival ? rival.name : "神秘修士";
        var rSect = rival ? Engine.getSectJobText(rival) : "游方散修";
        var body2 = s2.body.replace(/\{REALM\}/g, realm.name).replace(/\{RIVAL\}/g, rName).replace(/\{RIVAL_SECT\}/g, rSect);
        var fightPct = rival ? Math.round(clamp(0.28 + ((protag.atk + (comp ? comp.atk * 0.45 : 0)) / Math.max(1, rival.atk)) * 0.46, 0.16, 0.90) * 100) : 70;

        Engine.queueModal({
          type: "choices",
          title: "【第二層 / 3】" + s2.title + " · " + realm.name,
          body: body2 + (rival ? ("\n（對方武力：" + app.formatNum(rival.atk) + " · 境界：" + app.getRealmText(rival.levelL, rival.levelS) + " · 定位：" + app.ROLES[rival.role].name + "）") : ""),
          choices: [
            {
              label: "友善結交 · 提議聯手破殿平分機緣",
              desc: "結識對方並提升好感 +14 · 穩獲中殿一半靈石與器魂石，續進第三層",
              onPick: function () {
                if (rival) {
                  rival.known = true;
                  rival.love = clamp(rival.love + 14, 0, 100);
                  rival.lastContactDay = Engine.getTotalDays(w);
                  run.personIds.push(rival.id);
                  run.lines.push("中殿結識" + rival.name + "（好感 +14）");
                }
                run.moneyGain += Math.round(120 * (protag.levelL + 1));
                run.dustGain += 1;
                openStage3();
              }
            },
            {
              label: "強硬出手搶奪 · 獨吞中殿偏庫寶藏！",
              desc: "武力勝率約 " + fightPct + "% · 勝則獨吞雙倍靈石與器魂石但結仇 · 敗則重傷被搶迫返！",
              onPick: function () {
                if (rival) rival.known = true;
                if (Math.random() * 100 < fightPct) {
                  run.moneyGain += Math.round(280 * (protag.levelL + 1));
                  run.dustGain += 3;
                  if (rival) {
                    rival.atk = Math.max(1, Math.round(rival.atk * 0.50));
                    Engine.addMutualEnemy(protag, rival);
                    run.personIds.push(rival.id);
                  }
                  Engine.addReputation("demonic", 6);
                  Engine.adjustHeartDemon(4);
                  run.lines.push("中殿強壓" + rName + "獨吞偏庫（靈石大增）");
                  openStage3();
                } else {
                  protag.atk = Math.max(1, Math.round(protag.atk * 0.55));
                  protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 14);
                  if (rival) { Engine.addMutualEnemy(protag, rival); run.personIds.push(rival.id); }
                  run.moneyGain = 0;
                  app.Audio.alert();
                  finalizeRun(true, "中殿搶寶反遭" + rName + "重創逼退，空手而歸並添暗傷 14 日");
                }
              }
            },
            {
              label: "低調繞行 · 暗中穿過側廊直抵核心秘藏",
              desc: "避免衝突直接前往第三層核心秘庫",
              onPick: function () {
                run.lines.push("低調繞過中殿爭端直抵核心");
                openStage3();
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); }
        });
      };

      var s1 = pick((app.SECRET_REALM_STAGES && app.SECRET_REALM_STAGES.stage1) || [{ title: "外圍古陣", body: "你踏入「{REALM}」外圍古陣。" }]);
      var forcePct = Math.round(clamp((highRisk ? 0.62 : 0.78) + (comp ? 0.12 : 0), 0.40, 0.94) * 100);
      var witPct = Math.round(clamp(0.68 + (protag.linggen <= 2 ? 0.14 : 0) + (Engine.getManualLevel("tianyan", w) * 0.04), 0.45, 0.94) * 100);

      this.queueModal({
        type: "choices",
        title: "【第一層 / 3】" + s1.title + " · " + realm.name,
        body: s1.body.replace(/\{REALM\}/g, realm.name) + (comp ? ("\n（同行旅伴：" + comp.name + " 與你並肩護法，大幅提高探索勝算）") : ""),
        choices: [
          {
            label: "以劍力硬破外陣 · 順手搜刮前人遺囊",
            desc: "成功率約 " + forcePct + "% · 成功得靈石與氣勢增益 · 失敗則遭陣傷並被迫撤退",
            onPick: function () {
              if (Math.random() * 100 < forcePct) {
                var g1 = Math.round(130 * (protag.levelL + 1));
                run.moneyGain += g1;
                run.lines.push("外陣力破拾得靈石 +" + g1);
                openStage2();
              } else {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.70));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 10);
                app.Audio.alert();
                finalizeRun(true, "外圍殺陣硬闖失利遭煞氣震傷，被迫退回山門");
              }
            }
          },
          {
            label: "運轉神識推演陣眼 · 巧解禁制入殿",
            desc: "成功率約 " + witPct + "%（高靈根與秘典加成）· 成功加靈氣並安然進入中殿",
            onPick: function () {
              if (Math.random() * 100 < witPct) {
                var e1 = Math.round(Engine.getMaxExp(protag) * 0.06);
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + e1);
                run.dustGain += 1;
                run.lines.push("巧解外陣悟得靈氣 +" + app.formatNum(e1));
                openStage2();
              } else {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.78));
                run.lines.push("推演陣眼小挫受了輕傷，仍強行衝入中殿");
                openStage2();
              }
            }
          },
          {
            label: "小心繞開主陣 · 保全狀態潛入中殿",
            desc: "100% 無傷通過外層，不貪外圍遺囊直接深入第二層",
            onPick: function () {
              run.lines.push("穩健潛行繞過外層殺陣");
              openStage2();
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); }
      });
      return true;
    },

    // Monthly Sect Bounty Board (3 contracts refreshed on day 1 of each month)
    refreshMonthlyBounties: function () {
      var w = this.world;
      if (!w || !w.protagonist) return;
      var lv = w.protagonist.levelL;
      var hIdx = clamp(lv, 0, 5);
      var reqHerbQty = 2;
      var reqAtk = Math.round(this.getMaxAtk(w.protagonist, w) * 0.72);
      var oreReward = randInt(0, 7);
      w.bounties = [
        {
          id: "b_herb",
          title: "丹堂徵收靈草",
          desc: "上繳「" + app.HERBS[hIdx].name + "」×" + reqHerbQty + " 供宗門煉丹",
          kind: "herb",
          herbId: hIdx,
          herbQty: reqHerbQty,
          rewardMoney: 260 * (lv + 1),
          rewardYang: 0,
          rewardOre: -1,
          rewardText: (260 * (lv + 1)) + " 靈石",
          done: false
        },
        {
          id: "b_demon",
          title: "巡山除妖懸賞",
          desc: "武力達 " + app.formatNum(reqAtk) + " 以上即可接下清剿山外邪修委託",
          kind: "combat",
          reqAtk: reqAtk,
          rewardMoney: 340 * (lv + 1),
          rewardYang: 0,
          rewardOre: oreReward,
          rewardText: (340 * (lv + 1)) + " 靈石 + 靈材「" + app.ORES[oreReward].name + "」",
          done: false
        },
        {
          id: "b_escort",
          title: "護送仙門靈舟",
          desc: "代宗門護航至雲江坊市，並有機會順道結識途經男修",
          kind: "escort",
          reqAtk: Math.round(reqAtk * 0.6),
          rewardMoney: 220 * (lv + 1),
          rewardYang: 1,
          rewardOre: -1,
          rewardText: (220 * (lv + 1)) + " 靈石 + 陽氣 +1 + 隨機結緣機會",
          done: false
        }
      ];
    },

    completeBounty: function (idx) {
      var w = this.world;
      var protag = w.protagonist;
      var b = w.bounties && w.bounties[idx];
      if (!b || b.done) return false;
      if (w.imprisonedBy !== null || w.cauldronMasterId !== null) {
        this.emit("toast", w.cauldronMasterId !== null ? "淪為爐鼎受困期間無法承接宗門懸賞！" : "遭囚禁中無法承接宗門懸賞！");
        return false;
      }
      if (b.kind === "herb") {
        if ((w.herbs[b.herbId] || 0) < b.herbQty) {
          this.emit("toast", "「" + app.HERBS[b.herbId].name + "」不足（需 " + b.herbQty + " 株）！");
          return false;
        }
        w.herbs[b.herbId] -= b.herbQty;
      } else {
        if (protag.atk < b.reqAtk) {
          this.emit("toast", "目前武力未達委託門檻（需 " + app.formatNum(b.reqAtk) + "）！");
          return false;
        }
        protag.atk = Math.max(1, Math.round(protag.atk * 0.92));
      }

      b.done = true;
      w.money += b.rewardMoney || 0;
      if (b.rewardYang) w.yang += b.rewardYang;
      if (b.rewardOre >= 0) {
        w.ores[b.rewardOre]++;
        this.checkForgeNatalSword();
      }
      var metMsg = "";
      if (b.kind === "escort" && Math.random() < 0.55) {
        var met = this.pickEncounterCandidate(w, null, false);
        if (met) {
          met.known = true;
          met.love = clamp(met.love + 10, 0, 100);
          metMsg = "，途中順道結識了" + app.pLink(met) + "！";
        }
      }
      if (w.stats) {
        w.stats.bountyCount = (w.stats.bountyCount || 0) + 1;
        w.stats.sectTaskCount = (w.stats.sectTaskCount || 0) + 1;
      }
      w.sectContribution = (w.sectContribution || 0) + 15;
      this.addLog("【宗門懸賞完成】" + app.pLink(protag) + "完成「" + b.title + "」，領取報酬（" + b.rewardText + " · 宗門貢獻 +15）" + (metMsg || "。"), {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      this.checkAchievements();
      app.Audio.chime();
      this.emit("toast", "懸賞完成！獲得 " + b.rewardText + " · 貢獻 +15");
      this.emit("tick", w);
      return true;
    },

    // --- v23: Full Sect Task Hall, Contribution Treasury & Sect Rank Promotion ---

    refreshMonthlySectTasks: function (isManual) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !app.SECT_TASK_CATALOG) return false;
      var curM = w.year * 12 + w.month;
      if (isManual) {
        if (w.sectTaskManualRefreshMonth === curM) {
          if (w.money < 80) {
            this.emit("toast", "本月免費刷新次數已用罄，額外重刷宗門任務榜需 80 靈石！");
            return false;
          }
          w.money -= 80;
        }
        w.sectTaskManualRefreshMonth = curM;
      } else {
        if (w.sectTaskRefreshMonth === curM && w.sectTasks && w.sectTasks.length > 0) return false;
        w.sectTaskRefreshMonth = curM;
      }

      var lv = protag.levelL || 0;
      var pFami = protag.fami;
      var eligible = app.SECT_TASK_CATALOG.filter(function (t) {
        if ((t.minRealm || 0) > lv) return false;
        if (t.onlySects && t.onlySects.indexOf(pFami) === -1) return false;
        if (t.excludeSects && t.excludeSects.indexOf(pFami) !== -1) return false;
        return true;
      });
      if (eligible.length < 5) {
        eligible = app.SECT_TASK_CATALOG.filter(function (t) {
          if (t.onlySects && t.onlySects.indexOf(pFami) === -1) return false;
          if (t.excludeSects && t.excludeSects.indexOf(pFami) !== -1) return false;
          return true;
        });
      }
      var shuffled = eligible.slice().sort(function () { return Math.random() - 0.5; });
      var chosen = shuffled.slice(0, 5);
      w.sectTasks = chosen.map(function (tpl, idx) {
        var mult = lv + 1;
        return {
          uid: "st_" + curM + "_" + idx + "_" + tpl.id,
          id: tpl.id,
          name: tpl.name,
          tier: tpl.tier,
          category: tpl.category,
          desc: tpl.desc,
          safeChoice: tpl.safeChoice,
          boldChoice: tpl.boldChoice,
          moneySafe: Math.round(tpl.baseMoney * mult),
          moneyBold: Math.round(tpl.baseMoney * mult * 1.65),
          contribSafe: tpl.baseContrib + lv * 4,
          contribBold: tpl.boldContrib + lv * 7,
          rewardKind: tpl.rewardKind,
          repType: tpl.repType,
          done: false,
          failed: false
        };
      });
      if (isManual) {
        app.Audio.click();
        this.emit("toast", "宗門任務堂已刷新 5 項最新公務委託！");
        this.emit("tick", w);
      }
      return true;
    },

    startSectTask: function (taskIdx) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live) return false;
      if (w.imprisonedBy !== null || w.cauldronMasterId !== null) {
        this.emit("toast", w.cauldronMasterId !== null ? "淪為爐鼎受困期間無法領取宗門任務！" : "遭囚禁期間無法外出執行宗門任務！");
        return false;
      }
      var task = w.sectTasks && w.sectTasks[taskIdx];
      if (!task || task.done) {
        this.emit("toast", "該宗門任務已完成或已失效！");
        return false;
      }
      var sectName = protag.fami === 9 ? "九州江湖" : ((app.SECTS[protag.fami] && app.SECTS[protag.fami].name) || "本宗");
      var maxAtk = this.getMaxAtk(protag, w);
      var atkRatio = protag.atk / Math.max(1, maxAtk);
      var boldSuccPct = Math.round(clamp((1 - (task.boldChoice.risk || 0.25)) + (atkRatio >= 0.85 ? 0.12 : -0.10), 0.35, 0.94) * 100);

      this.queueModal({
        type: "choices",
        title: sectName + (protag.fami === 9 ? "委託 · 【" : "任務 · 【") + task.tier + "】" + task.name,
        body: "【" + task.category + "】" + task.desc + "\n穩妥報酬：靈石 +" + task.moneySafe + " · 宗門貢獻 +" + task.contribSafe +
          "\n冒險報酬：靈石 +" + task.moneyBold + " · 宗門貢獻 +" + task.contribBold + "（當前戰力估算成功率約 " + boldSuccPct + "%）",
        choices: [
          {
            label: "【穩妥行事】" + task.safeChoice.label,
            desc: task.safeChoice.desc,
            mode: "safe"
          },
          {
            label: "【險中求勝】" + task.boldChoice.label,
            desc: task.boldChoice.desc + "（估算勝率 " + boldSuccPct + "%）",
            mode: "bold"
          }
        ],
        onChoice: function (picked) {
          if (!picked) return;
          Engine.resolveSectTask(taskIdx, picked.mode);
        }
      });
      return true;
    },

    resolveSectTask: function (taskIdx, mode) {
      var w = this.world;
      var protag = w && w.protagonist;
      var task = w && w.sectTasks && w.sectTasks[taskIdx];
      if (!w || !protag || !task || task.done) return false;

      var isBold = (mode === "bold");
      var maxAtk = this.getMaxAtk(protag, w);
      var atkRatio = protag.atk / Math.max(1, maxAtk);
      var baseRisk = isBold ? (task.boldChoice.risk || 0.25) : (task.safeChoice.risk || 0);
      var adjRisk = baseRisk <= 0 ? 0 : clamp(baseRisk - (atkRatio >= 0.85 ? 0.12 : -0.10), 0.04, 0.65);
      var succeeded = Math.random() >= adjRisk;

      task.done = true;
      var pn = app.pLink(protag);
      var sectName = protag.fami === 9 ? "九州江湖" : ((app.SECTS[protag.fami] && app.SECTS[protag.fami].name) || "本宗");

      if (!succeeded) {
        task.failed = true;
        var lostAtk = Math.round(protag.atk * (isBold ? 0.22 : 0.10));
        protag.atk = Math.max(1, protag.atk - lostAtk);
        if (isBold) protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 8);
        var pityContrib = Math.max(6, Math.round(task.contribSafe * 0.35));
        w.sectContribution = (w.sectContribution || 0) + pityContrib;
        this.addLog("【宗門任務受挫】" + pn + "執行" + sectName + "「" + task.name + "」時遇險失利，負傷耗損氣血（仍獲辛苦貢獻 +" + pityContrib + "）。", {
          aboutProtag: true, highlight: "danger", personIds: [0]
        });
        app.Audio.alert();
        this.emit("toast", "任務遇險受挫！負傷撤回，僅得慰問貢獻 +" + pityContrib);
        this.emit("tick", w);
        return false;
      }

      var moneyGain = isBold ? task.moneyBold : task.moneySafe;
      var contribGain = isBold ? task.contribBold : task.contribSafe;
      var expGain = Math.round(this.getMaxExp(protag) * (isBold ? 0.08 : 0.045));
      w.money += moneyGain;
      w.sectContribution = (w.sectContribution || 0) + contribGain;
      protag.exp = Math.min(this.getMaxExp(protag), protag.exp + expGain);
      if (task.repType) this.addReputation(task.repType, isBold ? 6 : 3);
      if (w.stats) w.stats.sectTaskCount = (w.stats.sectTaskCount || 0) + 1;

      var extras = ["靈石 +" + moneyGain, "宗門貢獻 +" + contribGain, "靈氣 +" + app.formatNum(expGain)];
      var extraPersonIds = [0];

      if (task.rewardKind === "ore") {
        var oIdx = randInt(0, 7);
        w.ores[oIdx] = (w.ores[oIdx] || 0) + 1;
        this.checkForgeNatalSword();
        extras.push("靈材「" + app.ORES[oIdx].name + "」×1");
      } else if (task.rewardKind === "herb") {
        var hIdx = clamp(protag.levelL + (isBold ? 1 : 0), 0, 7);
        var hQty = isBold ? 3 : 2;
        w.herbs[hIdx] = (w.herbs[hIdx] || 0) + hQty;
        extras.push("靈草「" + app.HERBS[hIdx].name + "」×" + hQty);
        if (isBold) w.journeyCount = (w.journeyCount || 0) + 1;
      } else if (task.rewardKind === "meet_foreign" || task.rewardKind === "meet_sect") {
        var preferFami = task.rewardKind === "meet_sect" ? [protag.fami] : null;
        var metNpc = this.pickEncounterCandidate(w, preferFami, false);
        if (metNpc) {
          metNpc.known = true;
          metNpc.love = clamp(metNpc.love + (isBold ? 15 : 10), 0, 100);
          extraPersonIds.push(metNpc.id);
          extras.push("結識「" + metNpc.name + "」（好感 +" + (isBold ? 15 : 10) + "）");
        }
      } else if (task.rewardKind === "yang_or_dan") {
        if (isBold) { w.yang += 1; extras.push("純粹陽氣 +1"); }
        else { w.dans[0] = (w.dans[0] || 0) + 1; extras.push("還春丹 ×1"); }
      } else if (task.rewardKind === "lvup") {
        var lvAdd = isBold ? 4 : 2;
        protag.lvupBonus = (protag.lvupBonus || 0) + lvAdd;
        extras.push("突破率 +" + lvAdd + "%");
      } else if (task.rewardKind === "dust") {
        var dQty = isBold ? 2 : 1;
        w.spiritDust = (w.spiritDust || 0) + dQty;
        extras.push("器魂石 ×" + dQty);
      } else if (task.rewardKind === "calm") {
        this.adjustHeartDemon(isBold ? -10 : -6);
        if (isBold) { protag.lvupBonus = (protag.lvupBonus || 0) + 3; extras.push("突破率 +3%"); }
        extras.push("心魔 -" + (isBold ? 10 : 6));
      } else if (task.rewardKind === "scout_exp") {
        if (w.stats) w.stats.expeditionCount = (w.stats.expeditionCount || 0) + 1;
        extras.push("計入秘境歷練 +1");
        if (isBold) {
          w.spiritDust = (w.spiritDust || 0) + 3;
          extras.push("器魂石 ×3");
          if (Math.random() < 0.45) {
            var eqS = app.createRandomEquipment(clamp(protag.levelL + 1, 1, 6));
            w.equips.push(eqS);
            extras.push("法寶「" + eqS.name + "」");
          }
        } else {
          var oS = randInt(0, 7);
          w.ores[oS] = (w.ores[oS] || 0) + 1;
          this.checkForgeNatalSword();
          extras.push("靈材「" + app.ORES[oS].name + "」×1");
        }
      } else if (task.rewardKind === "dust_yang") {
        if (isBold) {
          w.spiritDust = (w.spiritDust || 0) + 3;
          w.yang += 1;
          extras.push("器魂石 ×3", "純粹陽氣 +1");
        }
      } else if (task.rewardKind === "equip" && isBold) {
        var eqB = app.createRandomEquipment(clamp(protag.levelL + 1, 2, 7));
        w.equips.push(eqB);
        extras.push("高階法寶「" + eqB.name + "」");
      }

      this.addLog("【宗門任務圓滿】" + pn + "完成" + sectName + "「" + task.name + "」，獲賞：" + extras.join("、") + "！", {
        aboutProtag: true, highlight: "gold", personIds: extraPersonIds
      });
      this.checkAchievements();
      app.Audio.chime();
      this.emit("toast", "宗門任務完成！貢獻 +" + contribGain + " · 靈石 +" + moneyGain);
      this.emit("tick", w);
      return true;
    },

    redeemSectReward: function (itemId) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !app.SECT_CONTRIBUTION_SHOP) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("兌換宗門藏寶閣珍品", w));
        return false;
      }
      var item = app.SECT_CONTRIBUTION_SHOP.find(function (x) { return x.id === itemId; });
      if (!item) return false;
      if ((w.sectContribution || 0) < item.cost) {
        this.emit("toast", "宗門貢獻不足（需 " + item.cost + " 點，目前 " + (w.sectContribution || 0) + " 點）！");
        return false;
      }
      w.sectContribution -= item.cost;
      var detail = item.name;
      if (item.kind === "dan") {
        w.dans[item.danId] = (w.dans[item.danId] || 0) + (item.qty || 1);
      } else if (item.kind === "fert_pack") {
        w.dans[15] = (w.dans[15] || 0) + 1;
        w.dans[16] = (w.dans[16] || 0) + 1;
      } else if (item.kind === "exp_pct") {
        var addE = Math.round(this.getMaxExp(protag) * (item.pct || 0.14));
        protag.exp = Math.min(this.getMaxExp(protag), protag.exp + addE);
        detail = item.name + "（靈氣 +" + app.formatNum(addE) + "）";
      } else if (item.kind === "dust") {
        w.spiritDust = (w.spiritDust || 0) + (item.qty || 3);
      } else if (item.kind === "lvup") {
        protag.lvupBonus = (protag.lvupBonus || 0) + (item.val || 6);
        this.adjustHeartDemon(-12);
      } else if (item.kind === "yang") {
        w.yang += (item.qty || 1);
      } else if (item.kind === "equip_box") {
        var eqR = app.createRandomEquipment(clamp(protag.levelL + 2, 2, 7));
        w.equips.push(eqR);
        detail = "開出「" + eqR.name + "」(" + app.EQUIP_GRADES[eqR.grade].name + ")";
      }
      this.addLog("【宗門藏寶閣兌換】" + app.pLink(protag) + "消耗 " + item.cost + " 宗門貢獻，兌得：" + detail + "！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", "兌換成功！" + detail);
      this.emit("tick", w);
      return true;
    },

    promoteSectRank: function () {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !app.SECT_RANK_PROMOTIONS) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("辦理宗門職位晉升", w));
        return false;
      }
      if (protag.fami === 9) {
        this.emit("toast", "散修無宗門職銜可晉升，請先於洞府宗門堂拜入正統宗門或開山立派！");
        return false;
      }
      var curJob = protag.job || 0;
      var nextPromo = app.SECT_RANK_PROMOTIONS.find(function (p) { return p.targetJob === curJob + 1; });
      if (!nextPromo) {
        this.emit("toast", "你已登臨宗門最高職位，威震山門！");
        return false;
      }
      var tasksDone = (w.stats && w.stats.sectTaskCount) || 0;
      if (protag.levelL < nextPromo.minRealm) {
        this.emit("toast", "晉升「" + nextPromo.title + "」需先修至" + app.REALMS[nextPromo.minRealm].name + "期以上！");
        return false;
      }
      if (tasksDone < nextPromo.minTasks) {
        this.emit("toast", "累計宗門任務尚不足（需 " + nextPromo.minTasks + " 次，目前 " + tasksDone + " 次）！");
        return false;
      }
      if ((w.sectContribution || 0) < nextPromo.costContrib) {
        this.emit("toast", "宗門貢獻不足（需 " + nextPromo.costContrib + " 點，目前 " + (w.sectContribution || 0) + " 點）！");
        return false;
      }
      w.sectContribution -= nextPromo.costContrib;
      protag.job = nextPromo.targetJob;
      protag.lvupBonus = (protag.lvupBonus || 0) + 5;
      this.addReputation("righteous", 10);
      var newTitle = this.getSectJobText(protag);
      var retireMsg = "";
      // When protagonist ascends to Sect Leader (job=3) in an existing sect, retire the previous living NPC leader gracefully to job=2 so there are never two leaders!
      if (protag.job === 3 && protag.fami !== 100) {
        var oldLeaders = this.getAllPersons().filter(function (x) {
          return !x.isProtagonist && x.live && !x.fly && x.fami === protag.fami && x.job === 3;
        });
        for (var ol = 0; ol < oldLeaders.length; ol++) {
          oldLeaders[ol].job = 2;
          oldLeaders[ol].love = clamp((oldLeaders[ol].love || 0) + 6, 0, 100);
          retireMsg = "，原任宗首" + app.pLink(oldLeaders[ol]) + "欣然退居太上護法並傳下掌門玉印";
        }
      }
      this.addLog("【宗門晉升大典】" + app.pLink(protag) + "憑赫赫宗門功勳正式晉升為「" + newTitle + "」" + retireMsg + "（突破率 +5%、清譽 +10）！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      this.evaluateAndUnlockEndings();
      app.Audio.chime();
      this.emit("toast", "恭喜榮升「" + newTitle + "」！每月俸祿與威望大漲！");
      this.emit("tick", w);
      return true;
    },

    // --- Custom Nickname, Memo Note & Protagonist Appearance ---

    setNpcCustomMeta: function (npcId, nickname, memo) {
      var npc = this.getPerson(npcId);
      if (!npc || npc.isProtagonist || !npc.known) return false;
      npc.nicknameForProtag = String(nickname || "").trim().slice(0, 8);
      npc.memoNote = String(memo || "").trim().slice(0, 24);
      this.saveGame(true);
      this.emit("toast", "已儲存對 " + npc.name + " 的專屬愛稱與備忘標籤！");
      this.emit("tick", this.world);
      return true;
    },

    updateProtagAppearance: function (portraitKey, portraitVariant) {
      var w = this.world;
      if (!w || !w.protagonist) return false;
      if (portraitKey && app.PORTRAIT_MAP[portraitKey]) w.protagonist.portraitKey = portraitKey;
      if (typeof portraitVariant === "number") w.protagonist.portraitVariant = clamp(portraitVariant, 0, 3);
      this.saveGame(true);
      this.emit("toast", "已更換主角容貌氣韻與水墨光影！");
      this.emit("tick", w);
      return true;
    },

    // --- Xianxia Achievements System (仙途成就手札) ---

    checkAchievements: function () {
      var w = this.world;
      if (!w || !w.protagonist) return;
      if (!w.achievements) w.achievements = {};
      if (!w.stats) w.stats = {};
      var p = w.protagonist;
      var st = w.stats;
      var knownCount = this.getAllPersons().filter(function (x) { return !x.isProtagonist && x.known; }).length;
      var ab = w.abode || {};

      var conds = {
        first_dual:     (st.dualCount || 0) >= 1,
        first_rear:     !!st.brokeAnyRear,
        group_3p:       (st.maxGroupSize || 0) >= 3,
        group_6p:       (st.maxGroupSize || 0) >= 6,
        first_birth:    (p.childrenIds || []).length >= 1,
        twins_birth:    (st.twinsCount || 0) >= 1,
        five_children:  (p.childrenIds || []).length >= 5,
        three_gen:      (st.matchmakeCount || 0) >= 1 || (w.generation || 1) >= 2,
        first_wedding:  p.partnerId !== null,
        harem_full:     (p.concubineIds || []).length >= 3,
        buddha_fall:    !!st.buddhaDual,
        sword_bend:     !!st.swordDual,
        demon_lover:    !!st.demonDual,
        sword_spirit:   w.sword && w.sword.spiritId !== null,
        pet_hatch:      w.egg && w.egg.petId !== null,
        abode_master:   (ab.spiritVeinLv || 1) >= 3 || (ab.gardenLv || 1) >= 3 || (ab.furnaceLv || 1) >= 3 ||
                        (ab.jadeBedLv || 1) >= 3 || (ab.hotSpringLv || 1) >= 3 || (ab.studyPavilionLv || 1) >= 3,
        alchemy_pro:    (ab.totalCrafted || 0) >= 10,
        realm_explorer: ((st.expeditionCount || 0) + (st.bountyCount || 0)) >= 5,
        known_30:       knownCount >= 30,
        ascension_win:  !!p.fly,
        find_master:    (p.masterId !== null && p.masterId !== undefined) || ((w.formerMasterIds || []).length > 0),
        custom_sect:    !!(w.customSectName && w.customSectName.length > 0),
        tower_5:        (w.towerFloorCleared || 0) >= 5,
        tower_9:        (w.towerFloorCleared || 0) >= 9,
        rescue_hero:    (st.rescueWinCount || 0) >= 1,
        clear_demon:    (st.heartDemonCleared || 0) >= 1,
        realm_3stage:   (st.realm3StageWin || 0) >= 1,
        steal_lover:    (st.stealLoverCount || 0) >= 1,
        secret_cabinet: (w.intimateArtifacts || []).length >= 4,
        tourney_champ:  (st.tourneyChampCount || 0) >= 1
      };

      var newly = [];
      for (var i = 0; i < (app.ACHIEVEMENTS || []).length; i++) {
        var ach = app.ACHIEVEMENTS[i];
        if (!w.achievements[ach.id] && conds[ach.id]) {
          w.achievements[ach.id] = { unlockedAt: this.getDateStr(w), claimed: false };
          newly.push(ach);
        }
      }
      if (newly.length > 0) {
        this.emit("toast", "解鎖成就「" + newly[0].name + "」！可至記憶冊 → 成就手札領取獎勵！");
        app.Audio.chime();
      }
    },

    claimAchievement: function (achId) {
      var w = this.world;
      if (!w || !w.achievements || !w.achievements[achId] || w.achievements[achId].claimed) return false;
      var ach = (app.ACHIEVEMENTS || []).find(function (a) { return a.id === achId; });
      if (!ach) return false;
      w.achievements[achId].claimed = true;
      var rw = ach.reward || {};
      if (rw.money) w.money += rw.money;
      if (rw.yang) w.yang += rw.yang;
      if (rw.danId !== undefined) w.dans[rw.danId] = (w.dans[rw.danId] || 0) + (rw.danQty || 1);
      app.Audio.chime();
      this.emit("toast", "已領取成就「" + ach.name + "」獎勵：" + ach.rewardText + "！");
      this.emit("tick", w);
      return true;
    },

    // --- Journey Events (18 Rich Xianxia Encounters & Interactive Choices) ---

    completeJourney: function (forceEventIdx) {
      var w = this.world;
      var protag = w.protagonist;
      w.journeyCount++;
      w.action.maxProgress = this.getJourneyDays(w);

      var pn = app.pLink(protag);
      var curDay = this.getTotalDays(w);
      var evIdx = forceEventIdx;
      if (typeof evIdx !== "number") {
        // Weighted selection across 60 distinct xianxia journey events (incl. 16 webnovel tropes 44..59)
        var weights = [
          16, // 0: Meet new cultivator (realm-tiered)
          3,  // 1: Spirit Egg / ancient spirit spring
          6,  // 2: Mining natal sword ore
          6,  // 3: Rare herb gathering
          6,  // 4: Ancient pill cache / town artifact bargain
          6,  // 5: Self-sacrifice rescue (multi-cause, 50/50 random top/bottom)
          3,  // 6: Orphan disciple rescue
          3,  // 7: Baby yao beast repayment
          5,  // 8: Ancient Ruin 3-Door Riddle (choices)
          5,  // 9: Secret Realm Treasure Dispute (choices)
          4,  // 10: Black-Market Peddler (choices)
          4,  // 11: Teahouse Cultivation Gossip
          4,  // 12: Hidden Wild Hot Spring
          4,  // 13: Demon/Bandit Ambush (choices)
          3,  // 14: Heart-Mirror Ancient Stele Trial (choices)
          4,  // 15: Coincidental Stroll with Known Acquaintance
          4,  // 16: Sect Elder Dao Lecture
          4,  // 17: Wanted Demon / Enemy Trail Discovery (choices -> Ambush!)
          5,  // 18: Yao Market Raw-Stone Gambling (choices)
          4,  // 19: Mortal Lantern Festival Incognito Bigshot (choices)
          4,  // 20: Framed Wanted Fugitive Plea (choices)
          4,  // 21: Ancient Sword-Immortal Spirit Remnant (choices)
          4,  // 22: Meteor Star-Iron Scramble (choices)
          4,  // 23: Two-Sect Spirit Mine Clash (choices -> boost sect affinity!)
          4,  // 24: Broken Ancient Teleporter Array (choices)
          4,  // 25: Cloud River Boat Poetry & Qin Gathering (choices)
          3,  // 26: Mirror of Past Lives (deepens fated romance)
          4,  // 27: Primordial Spirit-Beast Hidden Valley (choices)
          4,  // 28: Ancient Dao Altar Philosophical Riddle (choices)
          4,  // 29: Reversed Heroic Rescue (beloved swoops in to save protagonist!)
          4,  // 30: Aerial Spirit-Ship Tea Gathering & Diplomacy Rumors
          4,  // 31: Forgotten Ancient Mist Herb Terrace
          4,  // 32: Spirit-Market Secret Auction Intercept (choices)
          4,  // 33: Ancient Dual-Cultivation Grotto Stele (choices)
          4,  // 34: Ghost-Market Mystery Pill Box (choices)
          4,  // 35: Sect Spirit-Ship Ambush Assistance (choices)
          4,  // 36: Snowy Night Ruined Temple Warmth (choices)
          4,  // 37: Ancient Sword Tomb Trial (choices)
          4,  // 38: Red-Dust Chess Pavilion Wager (choices)
          4,  // 39: Demon Sovereign Midnight Banquet Probe (choices)
          4,  // 40: Venom-Marsh Rescue & Tangled Fate (choices)
          4,  // 41: Falling Starlight Marrow Cleansing (choices)
          4,  // 42: Yao King Mountain Patrol Tribute (choices)
          4,  // 43: Cloud-Mist Pavilion Lost Scroll (choices)
          5,  // 44: Antique Market Bargain & Face-Slapping Appraisal Wager (v33)
          5,  // 45: Broken Engagement Humiliation Reversal (v33)
          5,  // 46: Ancient Ring Remnant Soul Possession Counter-Kill (v33)
          5,  // 47: Post-Auction Bandit Ambush Outside City Gates (v33)
          5,  // 48: 10,000-Year Spirit Herb Awakening & Escape (v33)
          5,  // 49: Subterranean Frost-Abyss Cavern Forced Proximity (v33)
          5,  // 50: Sealed Primordial Demon Sovereign Beneath Forbidden Cliff (v33)
          5,  // 51: Spirit-Stone Mine Beast Tide Defense (v33)
          5,  // 52: Underground Spirit-Ore Gambling Den (v33)
          5,  // 53: Nine-Fold Sword-Intent Stele Comprehension (v33)
          5,  // 54: Guarding a Tribulation Loose Immortal (v33)
          5,  // 55: Storming a Forced Political Wedding (v33)
          5,  // 56: Mortal Town Plague Demon & Heaven's Merit Golden Wheel (v33)
          5,  // 57: Undercover Demonic Spy Exposed in Bamboo Grove (v33)
          5,  // 58: Aphrodisiac Spring-Mist Illusion Grotto (v33)
          5   // 59: Primordial Heavenly Dao Scripture Fragment (v33)
        ];
        var totalW = 0;
        for (var wi = 0; wi < weights.length; wi++) totalW += weights[wi];
        var rollW = Math.random() * totalW;
        var accW = 0;
        evIdx = 0;
        for (var wj = 0; wj < weights.length; wj++) {
          accW += weights[wj];
          if (rollW < accW) { evIdx = wj; break; }
        }
        // Avoid rolling the exact same journey event index twice in a row
        if (evIdx === w.lastJourneyEvIdx) {
          evIdx = (evIdx + 1) % weights.length;
        }
      }
      w.lastJourneyEvIdx = evIdx;

      // Event 0: Meet new NPC (realm-tiered)
      if (evIdx === 0) {
        var met = this.pickEncounterCandidate(w, null, false);
        if (!met) {
          met = createPerson(w, { fami: pick(app.SECT_LIST), levelL: clamp(protag.levelL + randInt(-1, 2), 0, 7) });
          w.persons[met.id] = met;
        }
        met.known = true;
        met.lastContactDay = curDay;
        met.love = clamp(met.love + randInt(5, 16), 0, 100);
        var places = [
          "在遊歷山川時結識了",
          "在秘境古道旁偶遇了",
          "在執行宗門任務時結識了",
          "在雲江坊市茶樓結識了",
          "在宗門藏書閣偶遇了",
          "在山巔觀劍坪邂逅了",
          "在飛舟渡口避雨時結識了",
          "在月夜花船旁結識了"
        ];
        this.addLog(pn + pick(places) + app.pLink(met) + "（" + this.getSectJobText(met) + " · " + app.ROLES[met.role].name + "）。", {
          aboutProtag: true, personIds: [0, met.id]
        });
        this.checkAchievements();
        return 0;
      }

      // Event 1: Find Spirit Egg (or Ancient Spirit Vein Epiphany if already owned)
      if (evIdx === 1) {
        if (!w.egg.owned) {
          w.egg.owned = true;
          w.egg.species = Math.random() < 0.5 ? "dragon" : "phoenix";
          w.egg.exp = 0;
          this.addLog(pn + "在秘境深處撿到了一枚花紋神秘、散發微溫的靈蛋！可在左側切換為「照料靈蛋」進行孵化。", {
            aboutProtag: true, highlight: "gold", personIds: [0]
          });
          app.Audio.chime();
        } else {
          var veinExp = Math.round(this.getMaxExp(protag) * 0.11);
          protag.exp = Math.min(this.getMaxExp(protag), protag.exp + veinExp);
          w.money += randInt(120, 260) * (protag.levelL + 1);
          this.addLog(pn + "循著靈獸氣息尋得一處無主靈脈眼，靜坐汲取天地靈氣 +" + app.formatNum(veinExp) + "，並順手採集了些許靈石。", {
            aboutProtag: true, highlight: "gold", personIds: [0]
          });
        }
        return 1;
      }

      // Event 2: Natal Sword Ore Mining
      if (evIdx === 2) {
        var missingOres = [];
        for (var o = 0; o < 8; o++) { if (w.ores[o] === 0) missingOres.push(o); }
        var oIdx = missingOres.length > 0 && Math.random() < 0.72 ? pick(missingOres) : randInt(0, 7);
        w.ores[oIdx]++;
        w.money += randInt(40, 120) * (protag.levelL + 1);
        this.addLog(pn + "在古劍嶺殘破礦坑中發掘出珍稀鑄劍靈材「" + app.ORES[oIdx].name + "」。", { aboutProtag: true, personIds: [0] });
        this.checkForgeNatalSword();
        return 2;
      }

      // Event 3: Rare Herb Gathering
      if (evIdx === 3) {
        var hIdx = clamp(protag.levelL + randInt(-1, 1), 0, 7);
        var hQty = Math.random() < 0.35 ? 2 : 1;
        w.herbs[hIdx] += hQty;
        w.money += randInt(40, 120) * (protag.levelL + 1);
        this.addLog(pn + "於雲霧峭壁靈潭邊採獲珍稀靈草「" + app.HERBS[hIdx].name + "」×" + hQty + "。", { aboutProtag: true, personIds: [0] });
        return 3;
      }

      // Event 4: Ancient Pill Cache or Town Artifact Bargain
      if (evIdx === 4) {
        if (Math.random() < 0.55) {
          var dPool = [0, clamp(protag.levelL + 1, 1, 9), 10, 11, 14];
          var dIdx = pick(dPool);
          w.dans[dIdx]++;
          this.addLog(pn + "偶入上古丹修遺府，於玉匣中尋得「" + app.DANS[dIdx].name + "」一枚。", { aboutProtag: true, highlight: "gold", personIds: [0] });
        } else {
          var eq = app.createRandomEquipment(clamp(protag.levelL + randInt(0, 1), 0, 7));
          w.equips.push(eq);
          this.addLog(pn + "在海鎮坊市慧眼識珠，自舊攤拾漏購得" + app.EQUIP_GRADES[eq.grade].name + "法寶「" + eq.name + "」！", { aboutProtag: true, highlight: "gold", personIds: [0] });
        }
        w.money += randInt(50, 140) * (protag.levelL + 1);
        return 4;
      }

      // Event 5: Voluntary OR Forced Self-Sacrifice Event (50/50 split!)
      if (evIdx === 5) {
        if (Math.random() < 0.5) {
          this.triggerForcedSelfSacrifice();
          return 5;
        }
        var candidates = [];
        var allowRareBigshot = Math.random() < 0.08;
        for (var pk in w.persons) {
          if (!Object.prototype.hasOwnProperty.call(w.persons, pk)) continue;
          var cand = w.persons[pk];
          if (!cand.live || cand.fly || cand.age < 16 || cand.isCauldron || this.isNpcAbducted(cand) || this.isPostpartum(cand) || this.isBloodKin(protag, cand)) continue;
          if (cand.known || cand.levelL <= protag.levelL + 2 || allowRareBigshot) {
            candidates.push(cand);
          }
        }
        if (candidates.length > 0) {
          this.triggerLovePoisonRescue(pick(candidates));
          return 5;
        }
        evIdx = 11;
      }

      // Event 6: Rescue Orphan Disciple
      if (evIdx === 6) {
        if (this.getActiveDisciples(protag, w).length < 4) {
          var orphan = createPerson(w, {
            fami: protag.fami, job: 0, age: randInt(11, 15), levelL: 0, levelS: 0, biasGood: true, known: true
          });
          this.queueModal({
            type: "confirm",
            title: "遊歷收徒",
            body: "你在遭異獸襲擊的村莊救下了一名清秀少年「" + orphan.name + "」（" + orphan.age + "歲 · " + this.getLinggenText(orphan) + " · " + app.ROLES[orphan.role].name + "），他叩首欲拜你為師，是否收其入座下？",
            yesText: "收為弟子",
            noText: "婉言謝絕",
            onYes: function () {
              orphan.masterId = 0;
              orphan.locFami = Engine.getHomeLocFami(w);
              orphan.love = 40;
              orphan.starred = Engine.getStarredPersons().length < ((w.config && w.config.maxStarred) || 10);
              w.persons[orphan.id] = orphan;
              protag.discipleIds.push(orphan.id);
              Engine.addLog(pn + "在異獸肆虐的村莊救下孤兒" + app.pLink(orphan) + "並收為入室弟子，帶回" + Engine.getProtagSectName(w) + "悉心教導。", {
                aboutProtag: true, highlight: "gold", personIds: [0, orphan.id]
              });
            },
            onNo: function () {
              Engine.addLog(pn + "救下村莊孤兒後給予些許靈石安頓，未曾收徒。", { aboutProtag: true, personIds: [0] });
            }
          });
        } else {
          var meritGold = randInt(150, 320) * (protag.levelL + 1);
          w.money += meritGold;
          protag.lvupBonus += 3;
          this.addLog(pn + "行俠仗義擊退侵擾山村的邪獸，村民籌集靈石 +" + meritGold + " 叩謝，心境通達突破率 +3%。", {
            aboutProtag: true, highlight: "gold", personIds: [0]
          });
        }
        return 6;
      }

      // Event 7: Baby Yao Beast Repayment
      if (evIdx === 7) {
        var spIdx = randInt(0, 8);
        var sp = app.YAO_SPECIES[spIdx];
        var beastNpc = createPerson(w, {
          fami: 7, job: 0, yaoSpecies: spIdx, age: randInt(16, 20),
          levelL: clamp(protag.levelL, 0, 3), known: true, love: 50, lust: 20, tags: [0, 9]
        });
        beastNpc.savedAsBeast = true;
        beastNpc.guestUntilDay = curDay + 19;
        w.persons[beastNpc.id] = beastNpc;
        this.addLog(pn + "昔日在山林中順手救治過的一隻" + sp.young + "終於成功化形，名為" + app.pLink(beastNpc) + "，滿懷激動地尋上" + this.getProtagSectName(w) + "洞府小住二十日報答救命之恩！", {
          aboutProtag: true, highlight: "pink", personIds: [0, beastNpc.id]
        });
        return 7;
      }

      // Event 8: Ancient Ruin 3-Door Riddle (Interactive Choices)
      if (evIdx === 8) {
        this.queueModal({
          type: "choices",
          title: "上古秘宮 · 三門抉擇",
          body: "你在密林深處發現一座剛開啟的上古洞府殘宮，眼前並立三道泛著靈光的石門，陣法隨時會再度合攏，你決定推開哪一道門？",
          choices: [
            {
              label: "推開「丹霞左門」探尋煉丹室",
              desc: "必定獲贈 2 枚實戰／突破靈丹",
              onPick: function () {
                var d1 = clamp(protag.levelL + 1, 1, 9);
                var d2 = pick([0, 10, 11, 14]);
                w.dans[d1]++; w.dans[d2]++;
                Engine.addLog("【上古秘宮】" + pn + "推開丹霞左門，自古丹架取走「" + app.DANS[d1].name + "」與「" + app.DANS[d2].name + "」各一枚！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              }
            },
            {
              label: "推開「悟道中門」瞻仰殘碑",
              desc: "突破機率 +6% · 靈氣大幅精進",
              onPick: function () {
                var eGain = Math.round(Engine.getMaxExp(protag) * 0.14);
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + eGain);
                protag.lvupBonus += 6;
                Engine.addLog("【上古秘宮】" + pn + "於悟道中門參詳殘破道紋，頓覺茅塞頓開，靈氣 +" + app.formatNum(eGain) + "、突破機率 +6%！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              }
            },
            {
              label: "推開「藏兵右門」強取古寶",
              desc: "獲得高階法寶一件（須硬抗劍陣微損武力）",
              onPick: function () {
                var eqR = app.createRandomEquipment(clamp(protag.levelL + randInt(1, 2), 2, 7));
                w.equips.push(eqR);
                protag.atk = Math.max(1, Math.round(protag.atk * 0.88));
                Engine.addLog("【上古秘宮】" + pn + "硬抗藏兵閣殘餘劍氣，成功奪出" + app.EQUIP_GRADES[eqR.grade].name + "法寶「" + eqR.name + "」！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); }
        });
        return 8;
      }

      // Event 9: Secret Realm Treasure Dispute (Interactive Choices)
      if (evIdx === 9) {
        var victimCand = this.pickEncounterCandidate(w, [1, 2, 3, 4, 5, 6, 8], false);
        var villainCand = this.pickEncounterCandidate(w, [20, 7], false);
        if (victimCand && villainCand && victimCand.id !== villainCand.id) {
          this.queueModal({
            type: "choices",
            title: "荒嶺紛爭 · 路見圍攻",
            body: "前方峽谷靈光迸濺，只見" + this.getSectJobText(victimCand) + "「" + victimCand.name + "」（" + app.ROLES[victimCand.role].name + "）剛尋獲一株寶藥，卻被" + this.getSectJobText(villainCand) + "「" + villainCand.name + "」截道強搶！你打算如何處置？",
            choices: [
              {
                label: "拔劍相助「" + victimCand.name + "」擊退惡徒",
                desc: "結識對方並大幅提升好感 +22 · 獲贈謝禮 · 與惡徒結仇",
                onPick: function () {
                  victimCand.known = true;
                  victimCand.love = clamp(victimCand.love + 22, 0, 100);
                  victimCand.lastContactDay = curDay;
                  villainCand.known = true;
                  villainCand.atk = Math.max(1, Math.round(villainCand.atk * 0.65));
                  Engine.addMutualEnemy(protag, villainCand);
                  var thankGold = 180 * (protag.levelL + 1);
                  w.money += thankGold;
                  protag.atk = Math.max(1, Math.round(protag.atk * 0.90));
                  Engine.addLog("【仗義援手】" + pn + "出手替" + app.pLink(victimCand) + "擊退劫道的" + app.pLink(villainCand) + "，" + app.pLink(victimCand) + "感激萬分送上 " + thankGold + " 靈石謝禮（好感 +22），" + app.pLink(villainCand) + "則咬牙記恨離去！", {
                    aboutProtag: true, highlight: "pink", personIds: [0, victimCand.id, villainCand.id]
                  });
                }
              },
              {
                label: "趁兩人兩敗俱傷，出手捲走靈草與儲物袋",
                desc: "奪得靈石與高階靈草 · 與兩人雙雙結仇",
                onPick: function () {
                  victimCand.known = true; villainCand.known = true;
                  Engine.addMutualEnemy(protag, victimCand);
                  Engine.addMutualEnemy(protag, villainCand);
                  var stealGold = 280 * (protag.levelL + 1);
                  var stealHerb = clamp(protag.levelL + 1, 0, 7);
                  w.money += stealGold;
                  w.herbs[stealHerb] += 2;
                  Engine.addLog("【鷸蚌相爭】" + pn + "趁" + app.pLink(victimCand) + "與" + app.pLink(villainCand) + "纏鬥力竭之際橫插一手，掠走 " + stealGold + " 靈石與「" + app.HERBS[stealHerb].name + "」×2，從此遭兩人視作宿敵！", {
                    aboutProtag: true, highlight: "danger", personIds: [0, victimCand.id, villainCand.id]
                  });
                }
              },
              {
                label: "斂息旁觀鬥法身姿，悄然退去",
                desc: "觀戰領悟突破率 +3% · 不沾是非",
                onPick: function () {
                  protag.lvupBonus += 3;
                  Engine.addLog(pn + "隱於山石之後靜觀兩名修士鬥法，對靈力運轉頗有所得（突破機率 +3%），隨後悄然離去。", {
                    aboutProtag: true, personIds: [0]
                  });
                }
              }
            ],
            onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.click(); }
          });
          return 9;
        }
        evIdx = 11;
      }

      // Event 10: Black-Market Mysterious Peddler (Interactive Choices)
      if (evIdx === 10) {
        var missO = [];
        for (var oi2 = 0; oi2 < 8; oi2++) { if (w.ores[oi2] === 0) missO.push(oi2); }
        var pedOre = missO.length > 0 ? pick(missO) : randInt(0, 7);
        var pedDan = Math.random() < 0.5 ? 10 : 15; // 洗髓丹 or 送子靈香
        var oreCost = Math.round(app.ORES[pedOre].price * 0.55);
        var danCost = Math.round(app.DANS[pedDan].price * 0.55);
        this.queueModal({
          type: "choices",
          title: "暗巷黑市 · 雲遊奇商",
          body: "你在偏僻坊市暗巷遇見一名戴著青銅面具的雲遊散商，他攤開靈布壓低聲音道：「道友有緣，這幾件稀罕物今日一律五五折出手！」（你目前持有：" + app.formatNum(w.money) + " 靈石）",
          choices: [
            {
              label: "特惠購入「" + app.DANS[pedDan].name + "」（" + danCost + " 靈石）",
              desc: app.DANS[pedDan].desc,
              onPick: function () {
                if (w.money < danCost) { Engine.emit("toast", "靈石不足，遺憾錯過這樁買賣！"); return; }
                w.money -= danCost; w.dans[pedDan]++;
                Engine.addLog("【黑市奇貨】" + pn + "以特惠價 " + danCost + " 靈石從雲遊奇商手中購得「" + app.DANS[pedDan].name + "」！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              }
            },
            {
              label: "特惠購入鑄劍靈材「" + app.ORES[pedOre].name + "」（" + oreCost + " 靈石）",
              desc: "集齊八種靈材可鑄造本命神劍",
              onPick: function () {
                if (w.money < oreCost) { Engine.emit("toast", "靈石不足，未能成交。"); return; }
                w.money -= oreCost; w.ores[pedOre]++;
                Engine.addLog("【黑市奇貨】" + pn + "花費 " + oreCost + " 靈石向奇商買下「" + app.ORES[pedOre].name + "」。", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
                Engine.checkForgeNatalSword();
              }
            },
            {
              label: "不買靈物，請他飲茶打探仙門秘聞",
              desc: "免費獲得靈氣與突破感悟 +2%",
              onPick: function () {
                protag.lvupBonus += 2;
                var expT = Math.round(Engine.getMaxExp(protag) * 0.06);
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + expT);
                Engine.addLog(pn + "與黑市奇商對坐品茶，聽得諸多秘境異聞，心有所感（靈氣 +" + app.formatNum(expT) + "、突破 +2%）。", {
                  aboutProtag: true, personIds: [0]
                });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.click(); }
        });
        return 10;
      }

      // Event 11: Teahouse Cultivation Gossip & Inspiration
      if (evIdx === 11) {
        var expG = Math.round(this.getMaxExp(protag) * 0.08);
        protag.exp = Math.min(this.getMaxExp(protag), protag.exp + expG);
        protag.lvupBonus += 3;
        var wantedList = this.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && !x.fly && x.wantedBounty > 0; });
        var gossipMsg = "";
        if (wantedList.length > 0 && Math.random() < 0.55) {
          var wd = pick(wantedList);
          wd.known = true;
          gossipMsg = "席間眾修熱議魔修" + app.pLink(wd) + "遭正氣盟懸賞 " + wd.wantedBounty + " 靈石通緝的秘辛（已掌握其行蹤）";
        } else {
          gossipMsg = "眾散修高談闊論各派功法流變與近期秘境異象";
        }
        this.addLog("【茶樓奇聞】" + pn + "在雲江仙鎮茶樓小憩，" + gossipMsg + "，聽罷靈台清明，靈氣 +" + app.formatNum(expG) + "、突破率 +3%。", {
          aboutProtag: true, personIds: [0]
        });
        return 11;
      }

      // Event 12: Hidden Wild Hot Spring (Healing + chance to bump into known NPC soaking!)
      if (evIdx === 12) {
        protag.atk = this.getMaxAtk(protag, w);
        var expSp = Math.round(this.getMaxExp(protag) * 0.09);
        protag.exp = Math.min(this.getMaxExp(protag), protag.exp + expSp);
        var knownAdults = this.getAllPersons().filter(function (x) {
          return !x.isProtagonist && x.live && !x.fly && x.known && x.age >= 16 &&
            !this.isNpcAbducted(x) && !x.isCauldron && !this.isBloodKin(protag, x) &&
            x.enemyIds.indexOf(0) === -1 && !this.isMarriedToOther(x) && !x.blessedMarriage;
        }.bind(this));
        if (knownAdults.length > 0 && Math.random() < 0.50) {
          var soakNpc = pick(knownAdults);
          soakNpc.love = clamp(soakNpc.love + 7, 0, 100);
          soakNpc.lust = clamp(soakNpc.lust + 6, 0, 100);
          soakNpc.lastContactDay = curDay;
          this.addLog("【霧泉偶遇】" + pn + "於深山尋得一泓暖熱靈泉褪衣浸泡，霧氣散開竟發現" + app.pLink(soakNpc) + "亦在泉石彼端沐浴！兩人四目相對耳根皆紅，於溫潤泉水中倚石閒談良久（武力全復、好感 +7、獨佔欲 +6）。", {
            aboutProtag: true, highlight: "pink", personIds: [0, soakNpc.id]
          });
        } else {
          this.addLog("【靈泉沐浴】" + pn + "在深谷尋得一處天然溫熱靈泉，浸泡半日後傷勢盡癒、武力全復，靈氣 +" + app.formatNum(expSp) + "。", {
            aboutProtag: true, highlight: "gold", personIds: [0]
          });
        }
        return 12;
      }

      // Event 13: Demon / Bandit Ambush (Interactive Choices)
      if (evIdx === 13) {
        var reqPower = Math.round(this.getMaxAtk(protag, w) * 0.78);
        var toll = Math.min(w.money, 140 * (protag.levelL + 1));
        this.queueModal({
          type: "choices",
          title: "幽谷攔路 · 劫修伏擊",
          body: "行至斷魂谷口，數名蒙面黑衣劫修突然祭出法陣合圍而來，陰笑著命你交出儲物戒！你的當前武力為 " + app.formatNum(protag.atk) + "（估計敵首實力約 " + app.formatNum(reqPower) + "），你決定如何應對？",
          choices: [
            {
              label: "祭劍正面死戰反殺劫修",
              desc: "勝則盡奪財寶法寶並獲 +5% 實戰頓悟；弱於敵則易負傷",
              onPick: function () {
                if (protag.atk >= reqPower || Math.random() < 0.35) {
                  var winG = randInt(200, 420) * (protag.levelL + 1);
                  var eqB = app.createRandomEquipment(clamp(protag.levelL + 1, 1, 7));
                  w.money += winG; w.equips.push(eqB);
                  protag.lvupBonus += 5;
                  protag.atk = Math.max(1, Math.round(protag.atk * 0.85));
                  Engine.addLog("【反殺劫修】" + pn + "劍光縱橫破陣斬殺攔路劫修，繳獲 " + winG + " 靈石與法寶「" + eqB.name + "」，生死搏殺間頓悟突破率 +5%！", {
                    aboutProtag: true, highlight: "gold", personIds: [0]
                  });
                } else {
                  protag.atk = Math.max(1, Math.round(protag.atk * 0.65));
                  Engine.addLog("【血戰脫身】" + pn + "與蒙面劫修力戰數十合終究勢寡，強行殺出一條血路負傷脫身。", {
                    aboutProtag: true, highlight: "danger", personIds: [0]
                  });
                }
              }
            },
            {
              label: "催動身法《步步生蓮》甩開合圍",
              desc: "身法等級越高越易全身而退",
              onPick: function () {
                var escRate = Math.min(0.95, 0.45 + w.skills.skill2 * 0.04);
                if (Math.random() < escRate) {
                  Engine.addLog(pn + "腳踏蓮華步法如青煙般掠出陣圍，輕鬆甩脫劫修追擊，毫髮無損！", { aboutProtag: true, personIds: [0] });
                } else {
                  protag.atk = Math.max(1, Math.round(protag.atk * 0.82));
                  Engine.addLog(pn + "施展身法脫逃時擦中陣法流光，略受輕傷後順利甩開敵人。", { aboutProtag: true, personIds: [0] });
                }
              }
            },
            {
              label: "拋出 " + toll + " 靈石破財消災",
              desc: "免於流血衝突，保全身體無恙",
              onPick: function () {
                w.money = Math.max(0, w.money - toll);
                Engine.addLog(pn + "權衡利弊拋出一袋靈石（-" + toll + "）引開劫修視線，安然離去。", { aboutProtag: true, personIds: [0] });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.click(); }
        });
        return 13;
      }

      // Event 14: Heart-Mirror Ancient Stele Trial (Interactive Choices)
      if (evIdx === 14) {
        this.queueModal({
          type: "choices",
          title: "問心古碑 · 紅塵試煉",
          body: "山崖古亭中矗立著一面上古「問心玉鏡」，鏡面映照出萬丈紅塵與大道雲階。你靜立鏡前，選擇以何種道心回應古碑拷問？",
          choices: [
            {
              label: "斬斷雜念、堅守無上大道本心",
              desc: "突破機率永久增幅 +7%",
              onPick: function () {
                protag.lvupBonus += 7;
                Engine.addLog("【問心古碑】" + pn + "在問心鏡前眸光湛然不移，道心愈發澄澈，突破機率上升 7%！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              }
            },
            {
              label: "笑納七情六慾，以情入道修合歡真意",
              desc: "陽氣 +1 · 靈氣大增",
              onPick: function () {
                w.yang += 1;
                var expH = Math.round(Engine.getMaxExp(protag) * 0.12);
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + expH);
                Engine.addLog("【以情入道】" + pn + "坦然面對心底愛慾情思，反契" + (protag.fami === 0 ? "合歡宗無上大道" : "陰陽情緣大道") + "，陽氣 +1、靈氣 +" + app.formatNum(expH) + "！", {
                  aboutProtag: true, highlight: "pink", personIds: [0]
                });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); }
        });
        return 14;
      }

      // Event 15: Coincidental Stroll & Gift from Known Acquaintance
      if (evIdx === 15) {
        var friends = this.getAllPersons().filter(function (x) {
          return !x.isProtagonist && x.live && !x.fly && x.known && x.enemyIds.indexOf(0) === -1;
        });
        if (friends.length > 0) {
          var fr = pick(friends);
          fr.love = clamp(fr.love + 6, 0, 100);
          fr.lastContactDay = curDay;
          var hGift = clamp(protag.levelL, 0, 7);
          w.herbs[hGift]++;
          this.addLog("【他鄉遇故知】" + pn + "在靈城花街巧遇同來採買的" + app.pLink(fr) + "，兩人並肩賞燈小酌半日，臨別前" + app.pLink(fr) + "還笑著將一株「" + app.HERBS[hGift].name + "」塞入你袖中（好感 +6）。", {
            aboutProtag: true, highlight: "pink", personIds: [0, fr.id]
          });
          return 15;
        }
        // Fallback: small coin & exp find
        w.money += 120 * (protag.levelL + 1);
        this.addLog(pn + "在靈市閒逛淘換些許靈石與丹方殘頁，滿載而歸。", { aboutProtag: true, personIds: [0] });
        return 15;
      }

      // Event 16: Sect Elder Dao Lecture
      if (evIdx === 16) {
        var expL = Math.round(this.getMaxExp(protag) * 0.10);
        protag.exp = Math.min(this.getMaxExp(protag), protag.exp + expL);
        var extraMet = "";
        var logP = [0];
        if (Math.random() < 0.45) {
          var peer = this.pickEncounterCandidate(w, [1, 2, 3, 4, 5, 6], false);
          if (peer) {
            peer.known = true;
            peer.love = clamp(peer.love + 10, 0, 100);
            peer.lastContactDay = curDay;
            logP.push(peer.id);
            extraMet = "，課後還與鄰座聽講的" + app.pLink(peer) + "（" + this.getSectJobText(peer) + "）切磋論道結為故交";
          }
        }
        this.addLog("【名宿論道】" + pn + "恰逢正道大能開壇講道，盤膝傾聽三日靈氣大漲 +" + app.formatNum(expL) + extraMet + "！", {
          aboutProtag: true, highlight: "gold", personIds: logP
        });
        return 16;
      }

      // Event 17: Discover Wanted Demon or Existing Enemy Hideout (Bridges Journey -> Combat!)
      if (evIdx === 17) {
        var targets = this.getAllPersons().filter(function (x) {
          return !x.isProtagonist && x.live && !x.fly && (x.wantedBounty > 0 || x.enemyIds.indexOf(0) !== -1);
        });
        if (targets.length === 0) {
          var demons = this.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && !x.fly && x.fami === 20; });
          if (demons.length > 0) {
            var newW = pick(demons);
            newW.wantedBounty = 500 * (newW.levelL + 1);
            targets.push(newW);
          }
        }
        if (targets.length > 0) {
          var foe = pick(targets);
          foe.known = true;
          var bountyInfo = foe.wantedBounty > 0 ? ("正氣盟通緝賞格：" + foe.wantedBounty + " 靈石 + 陽氣 +2") : "宿敵狹路相逢";
          this.queueModal({
            type: "choices",
            title: "追蹤線索 · 鎖定強敵行蹤",
            body: "你在荒山洞窟外發現了「" + foe.name + "」（" + this.getSectJobText(foe) + " · " + app.getRealmText(foe.levelL, foe.levelS) + " · 武力 " + app.formatNum(foe.atk) + "）的落腳處！\n" + bountyInfo + "（你當前武力：" + app.formatNum(protag.atk) + "）",
            choices: [
              {
                label: "趁其不備立即現身突襲！",
                desc: "立即展開決鬥，勝者可處決奪寶、領取懸賞或強壓索歡",
                onPick: function () { Engine.attackNpc(foe.id); }
              },
              {
                label: "暗中標記其洞府座標，日後再伺機襲擊",
                desc: "已掌握對方行蹤（加入已結識名錄），可隨時於人物頁發動襲擊",
                onPick: function () {
                  Engine.addLog("【鎖定行蹤】" + pn + "探明" + app.pLink(foe) + "藏身之所後按兵不動，記下行蹤留待實力完備時再行襲擊。", {
                    aboutProtag: true, personIds: [0, foe.id]
                  });
                }
              }
            ],
            onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); }
          });
          return 17;
        }
        protag.lvupBonus += 4;
        this.addLog(pn + "行萬里路觀遍山河雲海，心境大為開闊，突破機率上升 4%！", { aboutProtag: true, highlight: "gold", personIds: [0] });
        return 17;
      }

      // Event 18: Yao Market Raw-Stone Gambling (賭石切原石)
      if (evIdx === 18) {
        this.queueModal({
          type: "choices",
          title: "妖市奇攤 · 靈礦賭石",
          body: "幽暗妖市石坊前擺著三塊靈氣隱隱浮動的未切原石，老攤主笑言「一刀窮一刀富，仙緣自辨」（你目前持有：" + app.formatNum(w.money) + " 靈石）：",
          choices: [
            {
              label: "買下「青皮靈石原礦」（120 靈石）",
              desc: "穩健小博：高機率切出鑄劍靈材或靈草",
              onPick: function () {
                if (w.money < 120) { Engine.emit("toast", "靈石不足！"); return; }
                w.money -= 120;
                if (Math.random() < 0.72) {
                  var oi = randInt(0, 7); w.ores[oi]++;
                  Engine.addLog("【賭石出寶】" + pn + "切開青皮原礦，內裡赫然藏著一塊晶瑩「" + app.ORES[oi].name + "」！", { aboutProtag: true, highlight: "gold", personIds: [0] });
                  Engine.checkForgeNatalSword();
                } else {
                  Engine.addLog("【賭石切垮】" + pn + "切開原礦只見尋常頑石，笑著拍去塵土離去。", { aboutProtag: true, personIds: [0] });
                }
              }
            },
            {
              label: "豪賭「玄紋古玉原石」（420 靈石）",
              desc: "有機會切出高階法寶、洗髓丹或巨額靈石！",
              onPick: function () {
                if (w.money < 420) { Engine.emit("toast", "靈石不足！"); return; }
                w.money -= 420;
                var rr = Math.random();
                if (rr < 0.48) {
                  var eq = app.createRandomEquipment(clamp(protag.levelL + 2, 3, 7)); w.equips.push(eq);
                  Engine.addLog("【賭石暴漲】玄紋原石一刀下去金光沖天，" + pn + "竟切出上古" + app.EQUIP_GRADES[eq.grade].name + "法寶「" + eq.name + "」！", { aboutProtag: true, highlight: "gold", personIds: [0] });
                } else if (rr < 0.78) {
                  w.dans[10]++; w.money += 680;
                  Engine.addLog("【賭石出珍】" + pn + "自古玉石心中開出玉瓶一枚（洗髓丹 ×1）並售出碎玉回籠 680 靈石！", { aboutProtag: true, highlight: "gold", personIds: [0] });
                } else {
                  Engine.addLog("【賭石失利】這塊玄紋原石外秀中空，" + pn + "權當買個樂趣瀟灑離場。", { aboutProtag: true, personIds: [0] });
                }
              }
            },
            {
              label: "僅駐足觀摩辨石手法，不動錢袋",
              desc: "增長眼力 · 靈氣小幅精進",
              onPick: function () {
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.05));
                Engine.addLog(pn + "在妖市石坊旁觀辨靈切石半日，心神頗為愉悅。", { aboutProtag: true, personIds: [0] });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.click(); }
        });
        return 18;
      }

      // Event 19: Mortal Lantern Festival Incognito Bigshot
      if (evIdx === 19) {
        var bigshot = this.pickEncounterCandidate(w, [1, 4, 5, 6, 8], true);
        if (bigshot) {
          this.queueModal({
            type: "choices",
            title: "紅塵燈會 · 微服奇遇",
            body: "凡間古鎮元宵花燈如海，你在河畔茶攤偶遇一名收斂氣息、氣度清貴如仙的男子「" + bigshot.name + "」（實為" + this.getSectJobText(bigshot) + " · " + app.ROLES[bigshot.role].name + "），他正負手望著滿河祈福蓮燈出神。",
            choices: [
              {
                label: "笑遞一盞祈福花燈，與之對詩論紅塵",
                desc: "結識大能 · 好感 +20 · 清譽 +5",
                onPick: function () {
                  bigshot.known = true; bigshot.love = clamp(bigshot.love + 20, 0, 100); bigshot.lastContactDay = curDay;
                  Engine.addReputation("righteous", 5);
                  Engine.addLog("【紅塵結緣】" + pn + "於凡間元宵燈會與微服歷練的" + app.pLink(bigshot) + "共放河燈對詩暢談，令其大為傾心（好感 +20）！", { aboutProtag: true, highlight: "pink", personIds: [0, bigshot.id] });
                }
              },
              {
                label: "邀他入酒樓共飲桂花釀看煙火",
                desc: "結識大能 · 好感 +16 · 艷名 +4 · 靈氣精進",
                onPick: function () {
                  bigshot.known = true; bigshot.love = clamp(bigshot.love + 16, 0, 100); bigshot.lust = clamp(bigshot.lust + 6, 0, 100); bigshot.lastContactDay = curDay;
                  protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.08));
                  Engine.addReputation("allure", 4);
                  Engine.addLog("【微服同醉】" + pn + "與微服出遊的" + app.pLink(bigshot) + "共賞煙火微醺而談，兩人心防大開（好感 +16）！", { aboutProtag: true, highlight: "pink", personIds: [0, bigshot.id] });
                }
              },
              {
                label: "靜立身側共觀河燈不破其身分",
                desc: "結識大能 · 好感 +14 · 突破率 +4%",
                onPick: function () {
                  bigshot.known = true; bigshot.love = clamp(bigshot.love + 14, 0, 100); bigshot.lastContactDay = curDay;
                  protag.lvupBonus += 4;
                  Engine.addLog("【心照不宣】" + pn + "未點破" + app.pLink(bigshot) + "身分只靜伴觀燈，臨別獲其指點一句道訣（好感 +14、突破 +4%）！", { aboutProtag: true, highlight: "gold", personIds: [0, bigshot.id] });
                }
              }
            ],
            onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); }
          });
          return 19;
        }
        evIdx = 30;
      }

      // Event 20: Framed Wanted Fugitive Plea
      if (evIdx === 20) {
        var fug = this.pickEncounterCandidate(w, [1, 3, 4, 5, 8, 20], false);
        if (fug) {
          var fakeBounty = 380 * (protag.levelL + 1);
          this.queueModal({
            type: "choices",
            title: "雨夜破廟 · 冤案逃修",
            body: "驟雨之中，身負輕傷的" + this.getSectJobText(fug) + "「" + fug.name + "」（" + app.ROLES[fug.role].name + "）闖入破廟，神色焦急地向你證實自己乃遭奸人構陷而背上 " + fakeBounty + " 靈石通緝令，懇請你幫他藏身避過追兵！",
            choices: [
              {
                label: "仗義庇護，帶回自己" + this.getProtagSectName(w) + "洞府小住避禍 20 日",
                desc: "結識對方 · 好感 +25 · 直接小住洞府 20 日 · 清譽 +6",
                onPick: function () {
                  fug.known = true; fug.wantedBounty = 0; fug.love = clamp(fug.love + 25, 0, 100);
                  if (!Engine.isMarriedToOther(fug) && !Engine.isAbodePermanentResident(fug, w)) {
                    fug.guestUntilDay = curDay + 19;
                  }
                  fug.lastContactDay = curDay;
                  Engine.addReputation("righteous", 6);
                  Engine.addLog("【雪中送炭】" + pn + "查明冤情後毅然庇護" + app.pLink(fug) + "並帶回洞府小住二十日避禍，對方感激涕零（好感 +25）！", { aboutProtag: true, highlight: "pink", personIds: [0, fug.id] });
                }
              },
              {
                label: "贈與易容符與 80 靈石助其遠遁",
                desc: "結識對方 · 好感 +15 · 消耗 80 靈石",
                onPick: function () {
                  w.money = Math.max(0, w.money - 80);
                  fug.known = true; fug.love = clamp(fug.love + 15, 0, 100); fug.lastContactDay = curDay;
                  Engine.addLog(pn + "暗中塞給" + app.pLink(fug) + "盤纏與易容符助其甩開追兵，對方銘記恩情（好感 +15）。", { aboutProtag: true, personIds: [0, fug.id] });
                }
              },
              {
                label: "冷眼將其縛交執法堂領取賞金",
                desc: "獲得 " + fakeBounty + " 靈石 · 魔威 +8 · 雙方結仇",
                onPick: function () {
                  w.money += fakeBounty; fug.known = true; Engine.addMutualEnemy(protag, fug);
                  Engine.addReputation("demonic", 8);
                  Engine.addLog("【無情領賞】" + pn + "將逃修" + app.pLink(fug) + "押交領賞 " + fakeBounty + " 靈石，" + app.pLink(fug) + "恨意入骨發誓來日必報！", { aboutProtag: true, highlight: "danger", personIds: [0, fug.id] });
                }
              }
            ],
            onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.click(); }
          });
          return 20;
        }
        evIdx = 31;
      }

      // Event 21: Ancient Sword-Immortal Spirit Remnant
      if (evIdx === 21) {
        this.queueModal({
          type: "choices",
          title: "古劍殘碑 · 劍仙遺澤",
          body: "斷崖松林裡插著半截靈光未滅的上古仙劍，一縷劍仙殘魂浮現半空，含笑賜你一場機緣，你選擇：",
          choices: [
            {
              label: "靜心參悟仙劍殘留劍意",
              desc: "突破機率 +6% · 靈氣大幅提升",
              onPick: function () {
                protag.lvupBonus += 6;
                var eg = Math.round(Engine.getMaxExp(protag) * 0.12);
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + eg);
                Engine.addLog("【劍仙遺澤】" + pn + "參悟古碑殘留劍意，靈台劍氣長鳴，突破率 +6%、靈氣 +" + app.formatNum(eg) + "！", { aboutProtag: true, highlight: "gold", personIds: [0] });
              }
            },
            {
              label: "採集劍台周圍蘊育的稀缺鑄劍靈材",
              desc: "優先獲得尚未齊備的本命劍靈材 ×1",
              onPick: function () {
                var miss = []; for (var o = 0; o < 8; o++) if (w.ores[o] === 0) miss.push(o);
                var pickO = miss.length ? pick(miss) : randInt(0, 7);
                w.ores[pickO]++;
                Engine.addLog("【劍台採鐵】" + pn + "自古劍台下挖出稀珍鑄劍靈材「" + app.ORES[pickO].name + "」一份！", { aboutProtag: true, highlight: "gold", personIds: [0] });
                Engine.checkForgeNatalSword();
              }
            },
            {
              label: "焚香超度劍仙殘魂歸入輪迴",
              desc: "正道清譽 +10 · 獲贈當境突破靈丹 ×1",
              onPick: function () {
                var d = clamp(protag.levelL + 1, 1, 9); w.dans[d]++;
                Engine.addReputation("righteous", 10);
                Engine.addLog("【超度殘魂】" + pn + "恭敬超度劍仙殘魂，殘魂微笑化光而去，留下一枚「" + app.DANS[d].name + "」（清譽 +10）！", { aboutProtag: true, highlight: "gold", personIds: [0] });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); }
        });
        return 21;
      }

      // Event 22: Meteor Star-Iron Scramble
      if (evIdx === 22) {
        var ally = pick(this.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && !x.fly && x.known && x.age >= 16 && (x.enemyIds || []).indexOf(0) === -1; }));
        var choices22 = [
          {
            label: "孤身御劍衝鋒硬搶天外星鐵",
            desc: "獲得稀缺鑄劍靈材與高階法寶（略耗武力）",
            onPick: function () {
              var oi = randInt(4, 7); w.ores[oi]++;
              var eq = app.createRandomEquipment(clamp(protag.levelL + 1, 2, 7)); w.equips.push(eq);
              protag.atk = Math.max(1, Math.round(protag.atk * 0.88));
              Engine.addLog("【隕星奪寶】" + pn + "於眾修混戰中強奪天外靈材「" + app.ORES[oi].name + "」與法寶「" + eq.name + "」！", { aboutProtag: true, highlight: "gold", personIds: [0] });
              Engine.checkForgeNatalSword();
            }
          },
          {
            label: "退守外圍順手撿拾墜落靈石與星屑靈草",
            desc: "零損傷 · 穩獲靈石與靈草",
            onPick: function () {
              var g = 220 * (protag.levelL + 1); w.money += g;
              var h = clamp(protag.levelL + 1, 0, 7); w.herbs[h]++;
              Engine.addLog("【星隕拾遺】" + pn + "避開鋒芒於隕坑外圍拾得 " + g + " 靈石與「" + app.HERBS[h].name + "」。", { aboutProtag: true, personIds: [0] });
            }
          }
        ];
        if (ally) {
          choices22.unshift({
            label: "傳訊邀熟人「" + ally.name + "」聯手包抄奪寶",
            desc: "無損奪得靈材與法寶 · 與 " + ally.name + " 好感 +10！",
            onPick: function () {
              var oi = randInt(4, 7); w.ores[oi]++;
              var eq = app.createRandomEquipment(clamp(protag.levelL + 1, 2, 7)); w.equips.push(eq);
              ally.love = clamp(ally.love + 10, 0, 100); ally.lastContactDay = curDay;
              Engine.addLog("【攜手奪星】" + pn + "與" + app.pLink(ally) + "並肩合擊奪得天外「" + app.ORES[oi].name + "」與法寶「" + eq.name + "」，默契大增（好感 +10）！", { aboutProtag: true, highlight: "pink", personIds: [0, ally.id] });
              Engine.checkForgeNatalSword();
            }
          });
        }
        this.queueModal({
          type: "choices",
          title: "天降異象 · 隕星搶寶",
          body: "一道絢爛流火撕裂長空墜入荒原，內蘊天外星鐵與古寶靈光，四方修士正紛紛御劍蜂擁而至！",
          choices: choices22,
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); }
        });
        return 22;
      }

      // Event 23: Two-Sect Spirit Mine Clash (Directly boosts chosen sect's affinity!)
      if (evIdx === 23) {
        var sPool = [1, 2, 3, 4, 5, 6, 7, 8, 20].sort(function () { return Math.random() - 0.5; });
        var sA = sPool[0], sB = sPool[1];
        function helpSect(sid) {
          var divGold = 260 * (protag.levelL + 1);
          w.money += divGold;
          var members = Engine.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && !x.fly && x.fami === sid; });
          var knownM = members.filter(function (x) { return x.known; });
          for (var i = 0; i < knownM.length; i++) knownM[i].love = clamp(knownM[i].love + 8, 0, 100);
          var newM = members.find(function (x) { return !x.known; });
          if (newM) { newM.known = true; newM.love = clamp(newM.love + 20, 0, 100); }
          Engine.addLog("【靈礦援手】" + pn + "出手協助「" + app.SECTS[sid].name + "」奪下上品靈石礦脈，獲贈分紅 " + divGold + " 靈石，該宗已結識同道全體好感 +8" + (newM ? "，並結識領隊" + app.pLink(newM) : "") + "！", {
            aboutProtag: true, highlight: "gold", personIds: newM ? [0, newM.id] : [0]
          });
        }
        this.queueModal({
          type: "choices",
          title: "靈礦之爭 · 仙門角力",
          body: "群山交界處新現一座上品靈石礦脈，「" + app.SECTS[sA].name + "」與「" + app.SECTS[sB].name + "」的弟子正在礦口劍拔弩張，雙方皆向途經的你遞出橄欖枝：",
          choices: [
            { label: "出手相助「" + app.SECTS[sA].name + "」奪礦", desc: "大幅提升" + app.SECTS[sA].name + "交好度 · 結識該宗領隊 · 獲靈石分紅", onPick: function () { helpSect(sA); } },
            { label: "出手相助「" + app.SECTS[sB].name + "」奪礦", desc: "大幅提升" + app.SECTS[sB].name + "交好度 · 結識該宗領隊 · 獲靈石分紅", onPick: function () { helpSect(sB); } },
            { label: "兩不相幫，趁機於側脈採些散落靈石離去", desc: "穩獲靈石，不沾宗門紛爭", onPick: function () { var g = 160 * (protag.levelL + 1); w.money += g; Engine.addLog(pn + "保持中立，於礦脈外緣順手採得 " + g + " 靈石後從容離去。", { aboutProtag: true, personIds: [0] }); } }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); }
        });
        return 23;
      }

      // Event 24: Broken Ancient Teleporter Array
      if (evIdx === 24) {
        this.queueModal({
          type: "choices",
          title: "荒原古陣 · 殘破傳送陣",
          body: "你在廢棄古殿深處發現一座靈紋斑駁的上古傳送陣，陣眼仍閃爍著微弱空間波動，你決定：",
          choices: [
            {
              label: "注入靈力冒險啟動傳送陣！",
              desc: "70% 闖入無主仙府奪得法寶與靈丹；30% 遭空間亂流輕傷",
              onPick: function () {
                if (Math.random() < 0.72) {
                  var eq = app.createRandomEquipment(clamp(protag.levelL + 2, 2, 7)); w.equips.push(eq);
                  var d = clamp(protag.levelL + 1, 1, 9); w.dans[d]++;
                  Engine.addLog("【仙府奇遇】古陣光華一閃將" + pn + "送入無主上古洞府，順利帶出" + app.EQUIP_GRADES[eq.grade].name + "法寶「" + eq.name + "」與「" + app.DANS[d].name + "」！", { aboutProtag: true, highlight: "gold", personIds: [0] });
                } else {
                  protag.atk = Math.max(1, Math.round(protag.atk * 0.80));
                  Engine.addLog("【空間亂流】殘陣中途靈光一抖，" + pn + "被空間餘波震傷後跌落山谷，幸未傷及根本。", { aboutProtag: true, highlight: "danger", personIds: [0] });
                }
              }
            },
            {
              label: "靜心臨摹並修補殘缺陣紋",
              desc: "突破率 +4% · 靈氣提升 · 星機閣同道好感上升",
              onPick: function () {
                protag.lvupBonus += 4;
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.09));
                var xjs = Engine.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && x.known && x.fami === 5; });
                for (var i = 0; i < xjs.length; i++) xjs[i].love = clamp(xjs[i].love + 6, 0, 100);
                Engine.addLog("【參詳古陣】" + pn + "修補古陣陣紋頗有所悟，突破率 +4%，並將陣圖抄本寄予星機閣同道大獲讚賞！", { aboutProtag: true, highlight: "gold", personIds: [0] });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.click(); }
        });
        return 24;
      }

      // Event 25: Cloud River Boat Poetry & Qin Gathering
      if (evIdx === 25) {
        this.queueModal({
          type: "choices",
          title: "雲江畫舫 · 琴詩雅集",
          body: "雲江之上百艘花船點亮琉璃燈，妙音門與世家俊傑正舉辦風雅琴詩盛會，江面歌聲笑語不絕於耳：",
          choices: [
            {
              label: "登船撫琴一曲驚艷滿座",
              desc: "艷名 +8 · 結識傾心風雅男修（好感 +18）",
              onPick: function () {
                Engine.addReputation("allure", 8);
                var cand = Engine.pickEncounterCandidate(w, [3, 8, 0], false);
                if (cand) {
                  cand.known = true; cand.love = clamp(cand.love + 18, 0, 100); cand.lastContactDay = curDay;
                  Engine.addLog("【一曲傾城】" + pn + "於雲江畫舫撫琴驚艷全場，引得" + app.pLink(cand) + "（" + Engine.getSectJobText(cand) + "）主動獻茶結交（好感 +18、艷名 +8）！", { aboutProtag: true, highlight: "pink", personIds: [0, cand.id] });
                } else {
                  w.money += 300;
                  Engine.addLog("【一曲傾城】" + pn + "於雲江畫舫一曲贏得滿堂彩與 300 靈石賞花紅（艷名 +8）。", { aboutProtag: true, highlight: "pink", personIds: [0] });
                }
              }
            },
            {
              label: "即興題詩奪下今宵詩魁彩頭",
              desc: "獲得 360 靈石 + 靈丹 ×1 · 清譽 +5",
              onPick: function () {
                var prize = 360 * (protag.levelL + 1); w.money += prize;
                w.dans[15]++;
                Engine.addReputation("righteous", 5);
                Engine.addLog("【畫舫奪魁】" + pn + "落筆成詩摘得雲江雅集頭籌，贏得 " + prize + " 靈石與「送子靈香」一盒！", { aboutProtag: true, highlight: "gold", personIds: [0] });
              }
            },
            {
              label: "臨水獨酌感悟江風明月",
              desc: "靈氣精進 · 突破率 +3%",
              onPick: function () {
                protag.lvupBonus += 3;
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.08));
                Engine.addLog(pn + "在畫舫船頭靜對江月小酌，道心通明（突破 +3%）。", { aboutProtag: true, personIds: [0] });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); }
        });
        return 25;
      }

      // Event 26: Mirror of Past Lives (前世鏡窺宿世因緣)
      if (evIdx === 26) {
        var fatedPool = this.getAllPersons().filter(function (x) {
          return !x.isProtagonist && x.live && !x.fly && x.known && x.age >= 16 && x.love >= 30 &&
            !this.isNpcAbducted(x) && !x.isCauldron && !this.isBloodKin(protag, x) &&
            !this.isMarriedToOther(x) && !x.blessedMarriage;
        }.bind(this));
        var fated = fatedPool.length ? pick(fatedPool) : this.pickEncounterCandidate(w, null, false);
        if (fated) {
          fated.known = true;
          fated.love = clamp(fated.love + 12, 0, 100);
          fated.lust = clamp(fated.lust + 8, 0, 100);
          fated.lastContactDay = curDay;
          this.addLog("【前世鏡 · 宿世因緣】" + pn + "在古寺廢墟拾得一面殘破「前世鏡」，鏡光流轉間竟映出你與" + app.pLink(fated) + "前世紅線相牽、並肩共度風雪的模糊剪影，冥冥之中彼此情絲驟然加深（好感 +12、獨佔欲 +8）！", {
            aboutProtag: true, highlight: "pink", personIds: [0, fated.id]
          });
          this.addMemory({
            type: "illusion",
            title: "前世鏡緣 · " + protag.name + " × " + fated.name,
            subtitle: "三生石畔，宿世紅線再現",
            paragraphs: ["殘破古鏡忽然映出一抹如夢似幻的宿世光影——漫天大雪的古廊下，" + fated.name + "曾將自己的披風緊緊裹在你肩頭，眼底盛滿了跨越輪迴亦不曾褪色的深情。鏡面隨即化作點點星塵消散，唯留心頭一股莫名溫熱的悸動久久未息。"],
            results: [fated.name + " 好感 +12 · 獨佔欲 +8"],
            personIds: [0, fated.id]
          });
          app.Audio.chime();
        }
        return 26;
      }

      // Event 27: Primordial Spirit-Beast Hidden Valley
      if (evIdx === 27) {
        this.queueModal({
          type: "choices",
          title: "秘谷深潭 · 受傷太古靈獸",
          body: "山霧散開，一頭通體雪白的太古靈鹿正倒在潭邊喘息，不遠處亦有一名十萬大山妖修聞聲趕來戒備望著你：",
          choices: [
            {
              label: "取出靈藥溫柔為靈鹿療傷",
              desc: "獲贈萬年靈乳（靈氣暴漲 · 加速靈蛋孵化 · 十萬大山交好）",
              onPick: function () {
                var eg = Math.round(Engine.getMaxExp(protag) * 0.14);
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + eg);
                if (w.egg.owned && w.egg.petId === null) w.egg.exp = Math.min(w.egg.expMax, w.egg.exp + 2600);
                var yaos = Engine.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && x.known && x.fami === 7; });
                for (var i = 0; i < yaos.length; i++) yaos[i].love = clamp(yaos[i].love + 6, 0, 100);
                Engine.addLog("【靈獸贈乳】" + pn + "細心救治受傷靈鹿，靈鹿歡鳴引你飲下潭心萬年靈乳，靈氣 +" + app.formatNum(eg) + "（靈蛋溫養亦大進）！", { aboutProtag: true, highlight: "gold", personIds: [0] });
              }
            },
            {
              label: "主動退後示好，與趕來護獸的妖修結交",
              desc: "結識十萬大山妖修（好感 +18）並獲贈高階靈草",
              onPick: function () {
                var yao = Engine.pickEncounterCandidate(w, [7], false);
                var h = clamp(protag.levelL + 1, 0, 7); w.herbs[h]++;
                if (yao) {
                  yao.known = true; yao.love = clamp(yao.love + 18, 0, 100); yao.lastContactDay = curDay;
                  Engine.addLog("【萬山結緣】" + pn + "主動收斂靈壓示好，與十萬大山" + app.pLink(yao) + "一同安撫靈獸並結為好友（好感 +18、獲「" + app.HERBS[h].name + "」）！", { aboutProtag: true, highlight: "pink", personIds: [0, yao.id] });
                } else {
                  Engine.addLog(pn + "在秘谷與妖修友好告別，獲贈一株「" + app.HERBS[h].name + "」。", { aboutProtag: true, personIds: [0] });
                }
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); }
        });
        return 27;
      }

      // Event 28: Ancient Dao Altar Philosophical Riddle
      if (evIdx === 28) {
        var rid = pick(app.DAO_RIDDLES || []);
        if (rid) {
          this.queueModal({
            type: "choices",
            title: "太古道壇 · 問心辯經",
            body: rid.q,
            choices: rid.opts.map(function (o) {
              return {
                label: o.label,
                desc: "突破機率 +" + o.lvup + "% · 靈氣提升 · 聲望增長",
                onPick: function () {
                  protag.lvupBonus += o.lvup;
                  var eg = Math.round(Engine.getMaxExp(protag) * 0.11);
                  protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + eg);
                  Engine.addReputation(o.rep, 6);
                  Engine.addLog("【道壇問心】" + pn + "於古壇道出心中真意——" + o.note + "（突破 +" + o.lvup + "%、靈氣 +" + app.formatNum(eg) + "）", { aboutProtag: true, highlight: "gold", personIds: [0] });
                }
              };
            }),
            onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); }
          });
          return 28;
        }
        return 28;
      }

      // Event 29: Ambush in Perilous Valley (Real defeat & capture risk if no strong hero arrives!)
      if (evIdx === 29) {
        var ambushPower = Math.round(this.getMaxAtk(protag, w) * (1.1 + Math.random() * 0.55));
        var heroes = this.getAllPersons().filter(function (x) {
          return !x.isProtagonist && x.live && !x.fly && x.known && x.age >= 16 && x.love >= 55 &&
            !this.isNpcAbducted(x) && !x.isCauldron && !this.isPostpartum(x) &&
            !(x.spiritRestDays && x.spiritRestDays > 0) && (x.enemyIds || []).indexOf(0) === -1;
        }.bind(this)).sort(function (a, b) { return (b.atk + b.love * 50) - (a.atk + a.love * 50); });
        if (heroes.length > 0 && heroes[0].atk >= ambushPower * 0.85 && Math.random() < 0.65) {
          var hero = heroes[0];
          hero.love = clamp(hero.love + 12, 0, 100);
          hero.lust = clamp(hero.lust + 8, 0, 100);
          hero.lastContactDay = curDay;
          var lootG = 220 * (protag.levelL + 1);
          w.money += lootG;
          this.addLog("【飛劍救主】" + pn + "在險地突遭數名邪修與異獸合圍陷入死局，千鈞一髮之際一道驚鴻劍光破空而至——" + app.pLink(hero) + "踏劍從天而降將你一把護入懷中，反手斬退強敵並替你檢視傷勢（好感 +12、獨佔欲 +8、繳獲 " + lootG + " 靈石）！", {
            aboutProtag: true, highlight: "pink", personIds: [0, hero.id]
          });
          this.addMemory({
            type: "milestone",
            title: "飛劍救主 · " + hero.name + "破空護駕",
            subtitle: "危難見真情，生死相護",
            paragraphs: ["山谷殺氣四合、退路盡斷的瞬間，" + hero.name + "不顧靈力損耗千里禦劍趕至，一擊震飛所有圍敵。塵埃落定後他緊扣你的肩頭確認你毫髮無損，微顫的指尖與緊張目光令你心頭一熱。"],
            results: [hero.name + " 好感 +12 · 獨佔欲 +8", "繳獲戰利品 +" + lootG + " 靈石"],
            personIds: [0, hero.id]
          });
          app.Audio.heart();
        } else {
          // Real failure: protagonist gets overpowered, robbed, injured, or captured as a cauldron!
          var robGold = Math.round(w.money * 0.22);
          w.money = Math.max(0, w.money - robGold);
          protag.atk = Math.max(1, Math.round(protag.atk * 0.55));
          protag.exp = Math.max(0, protag.exp - Math.round(this.getMaxExp(protag) * 0.12));
          protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 18);
          var lostEqTxt = "";
          if (w.equips.length > 0 && Math.random() < 0.45) {
            var stolenEq = w.equips.pop();
            lostEqTxt = "並被奪走隨身法寶「" + stolenEq.name + "」";
          }
          var hostCaptor = this.pickEncounterCandidate(w, [20, 4, 8], true);
          if (hostCaptor && hostCaptor.live && !hostCaptor.fly && !this.isBloodKin(protag, hostCaptor) &&
              !this.isPostpartum(protag) && !this.isLatePregnant(protag) && hostCaptor.atk > protag.atk && Math.random() < 0.35) {
            hostCaptor.known = true;
            this.captureProtagAsCauldron(hostCaptor, "於幽谷遭圍攻力竭不敵被擄作爐鼎");
          } else {
            this.addLog("【絕境慘敗】" + pn + "在幽谷遭高階邪修合圍且孤立無援，拼死突圍卻仍遭重創、身負經脈暗傷 18 日，並被劫去 " + robGold + " 靈石" + lostEqTxt + "！", {
              aboutProtag: true, highlight: "danger", personIds: [0]
            });
            app.Audio.alert();
          }
        }
        return 29;
      }

      // Event 30: Aerial Spirit-Ship Tea Gathering & Diplomacy Rumors
      if (evIdx === 30) {
        var shipPeer = this.pickEncounterCandidate(w, null, false);
        var dipTxt = (w.sectDiplomacy && w.sectDiplomacy.length) ? ("席間眾修熱議「" + pick(w.sectDiplomacy).title + "」之局勢") : "眾修暢談天下十宗軼事";
        if (shipPeer) {
          shipPeer.known = true; shipPeer.love = clamp(shipPeer.love + 12, 0, 100); shipPeer.lastContactDay = curDay;
          this.addLog("【雲海靈舟】" + pn + "搭乘跨州靈舟遠遊，" + dipTxt + "，並於甲板品茗時與" + app.pLink(shipPeer) + "（" + this.getSectJobText(shipPeer) + "）相談甚歡結為好友（好感 +12）！", {
            aboutProtag: true, highlight: "pink", personIds: [0, shipPeer.id]
          });
        } else {
          protag.exp = Math.min(this.getMaxExp(protag), protag.exp + Math.round(this.getMaxExp(protag) * 0.08));
          this.addLog("【雲海靈舟】" + pn + "乘舟觀雲海日出，" + dipTxt + "，胸襟開闊靈氣精進。", { aboutProtag: true, personIds: [0] });
        }
        return 30;
      }

      // Event 31: Forgotten Ancient Mist Herb Terrace
      if (evIdx === 31) {
        var hTop = clamp(protag.levelL + 1, 1, 7);
        var hQty2 = randInt(2, 3);
        w.herbs[hTop] = (w.herbs[hTop] || 0) + hQty2;
        var bonusDanMsg = "";
        if (Math.random() < 0.45) {
          var bd = Math.random() < 0.5 ? 10 : 14;
          w.dans[bd]++;
          bonusDanMsg = "，並於石龕拾得「" + app.DANS[bd].name + "」一枚";
        }
        this.addLog("【古藥圃遺跡】" + pn + "破開山谷殘陣誤入上古廢棄藥圃，採獲「" + app.HERBS[hTop].name + "」×" + hQty2 + bonusDanMsg + "！", {
          aboutProtag: true, highlight: "gold", personIds: [0]
        });
        return 31;
      }

      // Event 32: Spirit-Market Secret Auction Intercept
      if (evIdx === 32) {
        var bidCost = 180 * (protag.levelL + 1);
        this.queueModal({
          type: "choices",
          title: "仙市暗拍 · 截胡秘寶",
          body: "坊市暗樓正秘密拍賣一匣來歷神秘的古修玉匣，場中已有數名世家公子舉牌叫價，你決定：",
          choices: [
            {
              label: "豪擲 " + bidCost + " 靈石強勢截胡拍下玉匣",
              desc: "獲得高階法寶或 2 枚淬靈仙塵（靈石不足則改得見聞）",
              onPick: function () {
                if (w.money < bidCost) { Engine.emit("toast", "靈石不足，遺憾與秘寶擦肩而過！"); return; }
                w.money -= bidCost;
                var eq32 = app.createRandomEquipment(clamp(protag.levelL + 2, 2, 7));
                w.equips.push(eq32);
                w.spiritDust = (w.spiritDust || 0) + 1;
                Engine.addLog("【暗拍奪寶】" + pn + "一擲千金（-" + bidCost + " 靈石）自暗市拍下" + app.EQUIP_GRADES[eq32.grade].name + "法寶「" + eq32.name + "」與淬靈仙塵！", { aboutProtag: true, highlight: "gold", personIds: [0] });
              }
            },
            {
              label: "暗中結識競拍的世家貴公子順水賣個人情",
              desc: "免費結識修仙世家男修（好感 +18）並獲贈 160 靈石回禮",
              onPick: function () {
                var nob = Engine.pickEncounterCandidate(w, [8, 3], false);
                w.money += 160;
                if (nob) {
                  nob.known = true; nob.love = clamp(nob.love + 18, 0, 100); nob.lastContactDay = curDay;
                  Engine.addLog("【暗市結緣】" + pn + "主動讓拍賣個人情予" + app.pLink(nob) + "，對方欣喜奉上謝禮並與你結為好友（好感 +18）！", { aboutProtag: true, highlight: "pink", personIds: [0, nob.id] });
                }
              }
            },
            {
              label: "向正氣盟執事密報暗樓私售贓物",
              desc: "清譽 +10 · 獲賞銀 " + (140 * (protag.levelL + 1)) + " 靈石",
              onPick: function () {
                var rew32 = 140 * (protag.levelL + 1);
                w.money += rew32;
                Engine.addReputation("righteous", 10);
                Engine.addLog("【舉報暗樓】" + pn + "暗中通報仙市執法隊查封黑市，獲清譽 +10 與賞金 " + rew32 + " 靈石。", { aboutProtag: true, highlight: "gold", personIds: [0] });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); }
        });
        return 32;
      }

      // Event 33: Ancient Dual-Cultivation Grotto Stele
      if (evIdx === 33) {
        var dualPeer = this.getAllPersons().find(function (x) {
          return !x.isProtagonist && x.live && !x.fly && x.known && x.age >= 16 && x.love >= 45 &&
            !this.isMarriedToOther(x) && !x.blessedMarriage && !this.isNpcAbducted(x) &&
            !x.isCauldron && !this.isBloodKin(protag, x);
        }.bind(this));
        this.queueModal({
          type: "choices",
          title: "上古合歡秘洞 · 雙修石刻",
          body: "你在赤霞崖底發現一座前輩合歡大能留下的雙修秘洞，石壁刻滿陰陽周天圖譜，靈霧氤氳引人浮想聯翩：",
          choices: [
            {
              label: dualPeer ? ("飛訊邀「" + dualPeer.name + "」同來參悟合歡壁畫") : "獨自閉目領悟石壁合歡真意",
              desc: dualPeer ? ("雙方默契 +12 · 好感 +10 · 艷名 +6 · 靈氣大增") : ("靈氣大增 · 突破率 +5% · 艷名 +6"),
              onPick: function () {
                var eg33 = Math.round(Engine.getMaxExp(protag) * 0.13);
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + eg33);
                Engine.addReputation("allure", 6);
                if (dualPeer) {
                  dualPeer.love = clamp(dualPeer.love + 10, 0, 100);
                  dualPeer.sday = (dualPeer.sday || 0) + 12;
                  Engine.addLog("【秘洞共參】" + pn + "邀" + app.pLink(dualPeer) + "於秘洞並肩參詳上古雙修壁畫，耳熱心跳間默契大進（好感 +10、默契 +12）！", { aboutProtag: true, highlight: "pink", personIds: [0, dualPeer.id] });
                } else {
                  protag.lvupBonus += 5;
                  Engine.addLog("【合歡石刻】" + pn + "獨參上古陰陽石刻大有所悟，突破率 +5%、靈氣 +" + app.formatNum(eg33) + "！", { aboutProtag: true, highlight: "pink", personIds: [0] });
                }
              }
            },
            {
              label: "取走石案上封存的「送子靈香」與淬靈仙塵",
              desc: "穩獲送子靈香 ×1 與淬靈仙塵 ×1",
              onPick: function () {
                w.dans[15] = (w.dans[15] || 0) + 1;
                w.spiritDust = (w.spiritDust || 0) + 1;
                Engine.addLog("【秘洞採珍】" + pn + "收走古修留下的「送子靈香」與「淬靈仙塵」各一份。", { aboutProtag: true, highlight: "gold", personIds: [0] });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.heart(); }
        });
        return 33;
      }

      // Event 34: Ghost-Market Mystery Pill Box
      if (evIdx === 34) {
        var boxCost = 150;
        this.queueModal({
          type: "choices",
          title: "幽冥鬼市 · 盲匣奇丹",
          body: "子夜鬼市霧氣森森，一名斗笠老叟守著三只封泥漆盒，沙啞叫賣：「一百五十靈石挑一匣，裡頭或藏延壽仙丹，亦可能封著蝕脈殘毒！」",
          choices: [
            {
              label: "付 150 靈石試手氣開啟漆匣！",
              desc: "72% 開出稀有靈丹／陽氣；28% 誤觸殘毒添輕傷 8 日",
              onPick: function () {
                if (w.money < boxCost) { Engine.emit("toast", "靈石不足，未能開匣。"); return; }
                w.money -= boxCost;
                var roll34 = Math.random();
                if (roll34 < 0.25) {
                  w.dans[13]++;
                  Engine.addLog("【鬼市神運】" + pn + "開匣竟得稀世「仙靈延壽丹」一枚，血賺百倍！", { aboutProtag: true, highlight: "gold", personIds: [0] });
                } else if (roll34 < 0.72) {
                  w.yang += 2; w.dans[10]++;
                  Engine.addLog("【鬼市拾珍】" + pn + "自盲匣開出凝陽靈珠與「洗髓靈丹」，陽氣 +2！", { aboutProtag: true, highlight: "gold", personIds: [0] });
                } else {
                  protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 8);
                  Engine.addLog("【鬼市觸毒】盲匣驟噴一縷陰寒殘毒，" + pn + "急運靈氣逼毒仍染經脈暗傷 8 日！", { aboutProtag: true, highlight: "danger", personIds: [0] });
                }
              }
            },
            {
              label: "識破伎倆轉身離去，順道購些靈草",
              desc: "穩妥獲高階靈草 ×2",
              onPick: function () {
                var h34 = clamp(protag.levelL, 0, 7);
                w.herbs[h34] = (w.herbs[h34] || 0) + 2;
                Engine.addLog(pn + "在鬼市避開盲匣陷阱，順手低價收購「" + app.HERBS[h34].name + "」×2。", { aboutProtag: true, personIds: [0] });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.click(); }
        });
        return 34;
      }

      // Event 35: Sect Spirit-Ship Ambush Assistance
      if (evIdx === 35) {
        var shipHero = this.pickEncounterCandidate(w, [1, 2, 4, 5, 8], false);
        this.queueModal({
          type: "choices",
          title: "雲海遇襲 · 援護仙宗飛舟",
          body: "一艘仙門飛舟在雲層遭群妖劫掠、護陣搖搖欲墜！" + (shipHero ? ("舟首領隊正是「" + shipHero.name + "」（" + this.getSectJobText(shipHero) + "）！") : ""),
          choices: [
            {
              label: "御劍殺入妖群援護飛舟突圍",
              desc: "結識該宗俊彥（好感 +22）· 清譽 +10 · 靈石厚謝",
              onPick: function () {
                var g35 = 240 * (protag.levelL + 1);
                w.money += g35;
                Engine.addReputation("righteous", 10);
                if (shipHero) {
                  shipHero.known = true; shipHero.love = clamp(shipHero.love + 22, 0, 100); shipHero.lastContactDay = curDay;
                  Engine.addLog("【飛舟救急】" + pn + "挺身斬退雲海群妖救下飛舟，" + app.pLink(shipHero) + "感佩萬分奉上 " + g35 + " 靈石厚謝（好感 +22、清譽 +10）！", { aboutProtag: true, highlight: "pink", personIds: [0, shipHero.id] });
                } else {
                  Engine.addLog("【飛舟救急】" + pn + "擊退雲海妖群護下飛舟，獲謝禮 " + g35 + " 靈石與清譽 +10！", { aboutProtag: true, highlight: "gold", personIds: [0] });
                }
              }
            },
            {
              label: "趁亂截殺落單妖首獨吞妖丹靈財",
              desc: "魔威 +6 · 靈氣大增 · 靈石 +" + (320 * (protag.levelL + 1)),
              onPick: function () {
                var g35b = 320 * (protag.levelL + 1);
                w.money += g35b;
                Engine.addReputation("demonic", 6);
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.10));
                Engine.addLog("【亂中取利】" + pn + "截殺落單妖首煉化妖丹，獲靈石 " + g35b + " 與沛然靈氣。", { aboutProtag: true, highlight: "gold", personIds: [0] });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); }
        });
        return 35;
      }

      // Event 36: Snowy Night Ruined Temple Warmth
      if (evIdx === 36) {
        var snowGuest = this.pickEncounterCandidate(w, null, false);
        if (snowGuest && !this.isMarriedToOther(snowGuest)) {
          snowGuest.known = true;
          this.queueModal({
            type: "choices",
            title: "風雪破廟 · 圍爐共暖",
            body: "鵝毛大雪封山，你在山神破廟生起篝火避寒，衣衫盡濕的「" + snowGuest.name + "」（" + this.getSectJobText(snowGuest) + " · " + app.ROLES[snowGuest.role].name + "）亦推門入廟避雪，凍得唇色微白。",
            choices: [
              {
                label: "遞上溫熱靈釀並肩烤火、以合歡暖息替他驅寒",
                desc: snowGuest.name + "好感 +18 · 獨佔欲 +8 · 邀其回洞府小住 15 日",
                onPick: function () {
                  snowGuest.love = clamp(snowGuest.love + 18, 0, 100);
                  snowGuest.lust = clamp((snowGuest.lust || 0) + 8, 0, 100);
                  snowGuest.lastContactDay = curDay;
                  if (!Engine.isMarriedToOther(snowGuest) && !Engine.isAbodePermanentResident(snowGuest, w)) snowGuest.guestUntilDay = Math.max(snowGuest.guestUntilDay || 0, curDay + 14);
                  Engine.addLog("【雪夜共暖】" + pn + "在風雪破廟以體溫與靈釀替" + app.pLink(snowGuest) + "驅寒，曖昧火花驟燃，雪停後對方欣然隨你回峰小住十五日（好感 +18）！", { aboutProtag: true, highlight: "pink", personIds: [0, snowGuest.id] });
                }
              },
              {
                label: "分出一半乾柴與避寒丹，保持君子之禮對坐談道",
                desc: "好感 +10 · 突破率 +4% · 清譽 +5",
                onPick: function () {
                  snowGuest.love = clamp(snowGuest.love + 10, 0, 100);
                  protag.lvupBonus += 4;
                  Engine.addReputation("righteous", 5);
                  Engine.addLog("【雪夜論道】" + pn + "與" + app.pLink(snowGuest) + "在古廟圍爐徹夜論道，情誼漸深且突破率 +4%。", { aboutProtag: true, highlight: "gold", personIds: [0, snowGuest.id] });
                }
              }
            ],
            onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.heart(); }
          });
        } else {
          protag.lvupBonus += 3;
          this.addLog("【風雪悟道】" + pn + "於暴雪古廟獨對孤燈靜修一夜，靈台澄明，突破率 +3%。", { aboutProtag: true, personIds: [0] });
        }
        return 36;
      }

      // Event 37: Ancient Sword Tomb Trial
      if (evIdx === 37) {
        this.queueModal({
          type: "choices",
          title: "上古劍塚 · 殘劍試鋒",
          body: "千百柄歷代名劍斜插在赤紅劍塚山巔，凜冽劍意逼人肺腑，一柄無主古劍正向你發出陣陣錚鳴：",
          choices: [
            {
              label: "硬頂萬劍威壓上前拔出殘劍領悟劍意",
              desc: "75% 突破率 +6% 並獲鑄劍靈材 ×1；25% 遭劍氣反震輕傷",
              onPick: function () {
                if (Math.random() < 0.75) {
                  var o37 = randInt(0, 7); w.ores[o37]++;
                  protag.lvupBonus += 6;
                  Engine.addLog("【劍塚試鋒】" + pn + "頂住上古劍威悟得凌厲鋒芒，突破率 +6% 並拾獲「" + app.ORES[o37].name + "」！", { aboutProtag: true, highlight: "gold", personIds: [0] });
                  Engine.checkForgeNatalSword();
                } else {
                  protag.atk = Math.max(1, Math.round(protag.atk * 0.80));
                  Engine.addLog("【劍意反噬】上古劍壓過於酷烈，" + pn + "強行拔劍遭劍氣震傷虎口，遺憾退下。", { aboutProtag: true, highlight: "danger", personIds: [0] });
                }
              }
            },
            {
              label: "與一旁觀劍的萬劍山劍修拱手請教",
              desc: "結識萬劍山高潔男修（好感 +16）· 靈氣精進",
              onPick: function () {
                var sw = Engine.pickEncounterCandidate(w, [4], false);
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.09));
                if (sw) {
                  sw.known = true; sw.love = clamp(sw.love + 16, 0, 100); sw.lastContactDay = curDay;
                  Engine.addLog("【劍塚結緣】" + pn + "虛心請教萬劍山" + app.pLink(sw) + "劍道要旨，獲對方破例點撥（好感 +16）！", { aboutProtag: true, highlight: "pink", personIds: [0, sw.id] });
                }
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); }
        });
        return 37;
      }

      // Event 38: Red-Dust Chess Pavilion Wager
      if (evIdx === 38) {
        var chessGold = 280 * (protag.levelL + 1);
        this.addReputation("allure", 5);
        w.money += chessGold;
        protag.lvupBonus += 3;
        this.addLog("【花樓手談】" + pn + "在雲江雅閣以一招妙手逆轉殘局贏得滿座彩頭 " + chessGold + " 靈石，風雅之名遠揚（艷名 +5、突破率 +3%）！", {
          aboutProtag: true, highlight: "gold", personIds: [0]
        });
        return 38;
      }

      // Event 39: Demon Sovereign Midnight Banquet Probe
      if (evIdx === 39) {
        var demHost = this.pickEncounterCandidate(w, [20], false);
        this.queueModal({
          type: "choices",
          title: "魔域密宴 · 紅燭試探",
          body: "血月懸空，魔域支脈大殿竟遞來黑金請柬邀你赴宴，席間魔氣翻湧、殺機與旖旎交織：",
          choices: [
            {
              label: "從容赴宴以合歡風華周旋魔道強者",
              desc: "結識魔域男修（好感 +18）· 魔威 +8 · 艷名 +8 · 陽氣 +1",
              onPick: function () {
                w.yang += 1;
                Engine.addReputation("demonic", 8);
                Engine.addReputation("allure", 8);
                if (demHost) {
                  demHost.known = true; demHost.love = clamp(demHost.love + 18, 0, 100); demHost.lust = clamp((demHost.lust || 0) + 10, 0, 100);
                  Engine.addLog("【魔宴驚艷】" + pn + "於魔域血宴談笑自若，引得魔修" + app.pLink(demHost) + "刮目相看暗生覬覦（好感 +18、陽氣 +1）！", { aboutProtag: true, highlight: "pink", personIds: [0, demHost.id] });
                }
              }
            },
            {
              label: "婉拒魔宴並順手將線報轉交凌霄正道",
              desc: "清譽 +10 · 凌霄宗好感上升 · 獲靈石賞賜",
              onPick: function () {
                var g39 = 220 * (protag.levelL + 1); w.money += g39;
                Engine.addReputation("righteous", 10);
                var lx = Engine.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && x.known && x.fami === 1; });
                for (var i = 0; i < lx.length; i++) lx[i].love = clamp(lx[i].love + 6, 0, 100);
                Engine.addLog("【拒魔明志】" + pn + "婉拒魔域請柬並將異動密報凌霄宗，獲清譽 +10 與 " + g39 + " 靈石賞賜。", { aboutProtag: true, highlight: "gold", personIds: [0] });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.click(); }
        });
        return 39;
      }

      // Event 40: Venom-Marsh Rescue & Tangled Fate
      if (evIdx === 40) {
        var marshNpc = this.pickEncounterCandidate(w, [2, 4, 6, 8], false);
        if (marshNpc) {
          marshNpc.known = true;
          marshNpc.love = clamp(marshNpc.love + 16, 0, 100);
          marshNpc.lastContactDay = curDay;
          var h40 = clamp(protag.levelL + 1, 0, 7);
          w.herbs[h40] = (w.herbs[h40] || 0) + 2;
          this.addLog("【毒沼援手】" + pn + "在瘴氣密林拉起陷入毒沼的" + app.pLink(marshNpc) + "並替其敷藥解瘴，對方耳根泛紅連連致謝，贈你「" + app.HERBS[h40].name + "」×2（好感 +16）！", {
            aboutProtag: true, highlight: "pink", personIds: [0, marshNpc.id]
          });
        } else {
          w.dans[0]++;
          this.addLog("【毒沼尋藥】" + pn + "於毒沼邊緣尋獲解毒奇草煉成「還春丹」一枚。", { aboutProtag: true, personIds: [0] });
        }
        return 40;
      }

      // Event 41: Falling Starlight Marrow Cleansing
      if (evIdx === 41) {
        var exp41 = Math.round(this.getMaxExp(protag) * 0.16);
        protag.exp = Math.min(this.getMaxExp(protag), protag.exp + exp41);
        protag.lvupBonus += 4;
        if (protag.meridianInjuryDays > 0) protag.meridianInjuryDays = 0;
        this.addLog("【星輝洗髓】今夜紫微星雨傾瀉山巔，" + pn + "盤坐接引漫天星華洗滌經脈，靈氣暴漲 +" + app.formatNum(exp41) + "、突破率 +4%，體內暗傷亦盡數平復！", {
          aboutProtag: true, highlight: "gold", personIds: [0]
        });
        app.Audio.chime();
        return 41;
      }

      // Event 42: Yao King Mountain Patrol Tribute
      if (evIdx === 42) {
        var yaoLord = this.pickEncounterCandidate(w, [7], false);
        this.queueModal({
          type: "choices",
          title: "萬山巡境 · 妖修攔道",
          body: "行經十萬大山界碑，一名氣勢悍野的俊美妖修帶著靈獸攔路，挑眉笑問你帶了何種過路禮：",
          choices: [
            {
              label: "笑贈一壺靈釀並以合歡魅意與之談笑",
              desc: "結識十萬大山妖修（好感 +18）· 艷名 +6 · 獲贈靈草",
              onPick: function () {
                Engine.addReputation("allure", 6);
                var hy = clamp(protag.levelL, 0, 7); w.herbs[hy]++;
                if (yaoLord) {
                  yaoLord.known = true; yaoLord.love = clamp(yaoLord.love + 18, 0, 100); yaoLord.lust = clamp((yaoLord.lust || 0) + 8, 0, 100);
                  Engine.addLog("【妖山結緣】" + pn + "巧笑以靈酒款待妖修" + app.pLink(yaoLord) + "，直逗得對方耳尖發紅大方回贈靈草（好感 +18）！", { aboutProtag: true, highlight: "pink", personIds: [0, yaoLord.id] });
                }
              }
            },
            {
              label: "催動劍意亮明實力震懾放行",
              desc: "免費通關並獲實戰感悟（突破率 +4% · 清譽 +4）",
              onPick: function () {
                protag.lvupBonus += 4; Engine.addReputation("righteous", 4);
                Engine.addLog("【鋒芒過境】" + pn + "氣勢全開令攔路妖修忌憚讓道，道心愈發果決（突破率 +4%）。", { aboutProtag: true, highlight: "gold", personIds: [0] });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.click(); }
        });
        return 42;
      }

      // Events 44..59: 16 Classic Xianxia Webnovel Trope Interactive Events (js/events.js)
      if (evIdx >= 44 && evIdx <= 59 && app.runXianxiaNovelJourneyEvent) {
        return app.runXianxiaNovelJourneyEvent(this, evIdx);
      }

      // Event 43: Cloud-Mist Pavilion Lost Scroll
      var eq43 = app.createRandomEquipment(clamp(protag.levelL + 1, 1, 7));
      w.equips.push(eq43);
      w.spiritDust = (w.spiritDust || 0) + 2;
      this.addLog("【雲閣遺卷】" + pn + "在懸崖雲霧深處發現無主古亭，拾得" + app.EQUIP_GRADES[eq43.grade].name + "法寶「" + eq43.name + "」與「淬靈仙塵」×2！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      return 43;
    },

    // Multi-Cause Self-Sacrifice Rescue Event with non-repeating scenarios, 50/50 random Top/Bottom & full intimate scene modal
    triggerLovePoisonRescue: function (victim) {
      var w = this.world;
      var protag = w.protagonist;
      if (!victim || !victim.live || victim.fly || victim.age < 16) return;
      if (this.isProtagRestricted(w) || this.isNpcAbducted(victim) || victim.isCauldron || this.isBloodKin(protag, victim) || victim.blessedMarriage) return;
      if ((victim.enemyIds && victim.enemyIds.indexOf(0) !== -1) || (protag.enemyIds && protag.enemyIds.indexOf(victim.id) !== -1)) return;
      if (this.isPostpartum(protag) || this.isPostpartum(victim)) return;
      victim.known = true;
      var pn = app.pLink(protag);
      var scenario = this.drawFromPool("rescue", app.RESCUE_SCENARIOS || []) || {
        id: "love_poison", title: "秘境奇遇 · 情毒危局", causeTag: "秘境奇詭情毒",
        promptText: "身中奇詭情毒、面色潮紅奄奄一息，仍拼著最後一絲清明勸你快走。", aftermathNote: "奇毒終在交融間盡數化散"
      };
      var rulePregRateR = (w.worldRules && w.worldRules.pregnancyRate !== undefined) ? w.worldRules.pregnancyRate : app.PREGNANCY_CHANCE;
      var dispPregPctR = Math.round((w.worldEra === "blood_moon" && rulePregRateR > 0 ? Math.min(0.85, rulePregRateR + 0.07) : rulePregRateR) * 100);
      this.queueModal({
        type: "confirm",
        title: scenario.title,
        body: "你在秘境深處遇見了" + this.getSectJobText(victim) + "「" + victim.name + "」（" + app.ROLES[victim.role].name + "），他" + scenario.promptText + "\n是否以" + (protag.fami === 0 ? "合歡宗心法" : "陰陽雙修心法") + "捨身為他雙修化險？（危急迷亂間攻受將隨機決定" + (dispPregPctR > 0 ? ("，且內射交融時受方有 " + dispPregPctR + "% 機率懷孕") : "") + "）",
        yesText: "捨身雙修相救",
        noText: "猶豫離開",
        onYes: function () {
          // Pure 50/50 random top/bottom during chaotic self-sacrifice rescue
          var pos = Math.random() < 0.5
            ? { top: protag, bottom: victim }
            : { top: victim, bottom: protag };
          var isFirst = !victim.lostYang;
          var botHadYangR = !pos.bottom.lostYang;
          var botLewdBeforeR = Math.floor(pos.bottom.lewdness || 0);
          var wasPreg = !!pos.bottom.pregnant;
          var yangGain = 0;
          if (isFirst) yangGain = Engine.extractYuanYang(protag, victim);
          protag.lostYang = true;
          victim.lostYang = true;

          victim.love = clamp(victim.love + 28, 0, 100);
          victim.lust = clamp(victim.lust + 18, 0, 100);
          victim.sday = (victim.sday || 0) + 12;
          victim.lastContactDay = Engine.getTotalDays(w);

          var brokeV = Engine.breakRearVirginity(pos.top, pos.bottom, true);
          if (brokeV && pos.top.isProtagonist) yangGain += 2;

          var blockedTea = !wasPreg && pos.bottom.contraceptiveBuff > 0;
          var baseRuleR = (w.worldRules && w.worldRules.pregnancyRate !== undefined) ? w.worldRules.pregnancyRate : app.PREGNANCY_CHANCE;
          var baseRateR = (w.worldEra === "blood_moon" && baseRuleR > 0) ? Math.min(0.85, baseRuleR + 0.07) : baseRuleR;
          var effRate = (baseRuleR > 0 && (pos.bottom.fertilityBuff > 0 || pos.top.fertilityBuff > 0))
            ? Math.max(app.FERTILITY_BOOST_CHANCE, baseRateR) : baseRateR;
          var preg = Engine.checkCreampiePregnancy(pos.top, pos.bottom, true, true);
          var gain = Math.round(Engine.getMaxExp(protag) * 0.14);
          protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + gain);
          Engine.addReputation("righteous", 5);
          Engine.addReputation("allure", 4);
          var lGainResP = Engine.gainLewdness(protag, 6);
          var lGainResV = Engine.gainLewdness(victim, 6);

          if (w.stats) {
            w.stats.dualCount = (w.stats.dualCount || 0) + 1;
            if (brokeV) w.stats.brokeAnyRear = true;
            if (victim.fami === 6) w.stats.buddhaDual = true;
            if (victim.fami === 4) w.stats.swordDual = true;
            if (victim.fami === 20) w.stats.demonDual = true;
          }

          var scene = app.buildIntimateScene(w, pos.top, pos.bottom, true, preg, yangGain, gain, isFirst, {
            brokeRearVirgin: brokeV,
            hadUnbrokenYang: botHadYangR,
            lewdBefore: botLewdBeforeR,
            wasAlreadyPregnant: wasPreg,
            effectiveRate: effRate,
            blockedByTea: blockedTea,
            style: "prop_incense",
            lengthMode: (w.config && w.config.intimateLength) || "long",
            lewdGainTop: pos.top.isProtagonist ? lGainResP : lGainResV,
            lewdGainBot: pos.bottom.isProtagonist ? lGainResP : lGainResV,
            isLovePoisonRescue: true,
            poisonVictimId: victim.id,
            rescueScenario: scenario
          });

          // Sect & personality flavored post-rescue reaction branch (now includes real toxin backlash & hostile/prideful turn!)
          var reactMsg = "";
          var backlashMsg = "";
          if (victim.levelL > protag.levelL && Math.random() < 0.45) {
            protag.atk = Math.max(1, Math.round(protag.atk * 0.78));
            protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 14);
            backlashMsg = "（因對方境界過高，殘毒反噬令你受了經脈暗傷 14 日！）";
          }
          var isHarsh = (victim.fami === 20 || victim.tags.indexOf(1) !== -1 || victim.tags.indexOf(13) !== -1);
          if (isHarsh && Math.random() < 0.35) {
            victim.love = Math.max(0, victim.love - 24);
            Engine.addMutualEnemy(protag, victim);
            reactMsg = "，不料對方清醒後惱羞成怒，斥你趁人之危並冷臉記恨拂袖而去" + backlashMsg;
          } else if (victim.fami === 4 || victim.fami === 6 || victim.tags.indexOf(1) !== -1) {
            reactMsg = "，事後對方耳根通紅羞窘不已，留下隨身玉佩便御風離去，心底卻再難忘懷你的恩情" + backlashMsg;
          } else if (victim.fami === 8 || victim.fami === 1) {
            w.money += 250 * (protag.levelL + 1);
            reactMsg = "，事後對方神色鄭重奉上靈石謝禮並許諾必將對今夜之事負責" + backlashMsg;
          } else if (!Engine.isMarriedToOther(victim) && !Engine.isAbodePermanentResident(victim, w)) {
            victim.guestUntilDay = Math.max(victim.guestUntilDay || 0, Engine.getTotalDays(w) + 14);
            reactMsg = "，事後對方對你情根深種，索性隨你返回" + Engine.getProtagSectName(w) + "洞府小住十五日" + backlashMsg;
          } else {
            reactMsg = "，事後對方神色複雜地拱手致謝，留下隨身丹藥便匆匆御劍歸宗" + backlashMsg;
          }

          Engine.addLog(
            "【" + scenario.causeTag + " · 捨身相救】" + pn + "捨身以雙修心法助" + app.pLink(victim) + "度過危局（隨機體位：" + app.pLink(pos.top) + "為攻、" + app.pLink(pos.bottom) + "為受）" +
            (brokeV ? "，初破" + app.pLink(pos.bottom) + "後穴處男膜" : "") + reactMsg +
            (preg ? "，且" + app.pLink(pos.bottom) + "因此身懷有孕！" : "。"),
            { aboutProtag: true, highlight: preg ? "pregnant" : "pink", personIds: [0, victim.id] }
          );

          Engine.addMemory({
            type: brokeV ? "firstRear" : (preg ? "pregnant" : "intimate"),
            title: scene.title,
            subtitle: scene.roleSummary,
            paragraphs: scene.paragraphs,
            results: scene.results,
            personIds: [pos.top.id, pos.bottom.id]
          });

          Engine.checkAchievements();
          app.Audio.heart();
          Engine.emit("openIntimateStory", { partnerId: victim.id, scene: scene });
        },
        onNo: function () {
          Engine.addLog(pn + "猶豫片刻後選擇離開，留下" + app.pLink(victim) + "獨自咬牙運功硬抗" + scenario.causeTag + "。", {
            aboutProtag: true, personIds: [0, victim.id]
          });
        }
      });
    },

    checkForgeNatalSword: function () {
      var w = this.world;
      if (w.sword.forged) return false;
      for (var i = 0; i < 8; i++) {
        if (w.ores[i] < 1) return false;
      }
      for (var j = 0; j < 8; j++) w.ores[j]--;
      w.sword.forged = true;
      w.sword.exp = 0;
      if (w.protagonist.tags.indexOf(26) === -1) w.protagonist.tags.push(26);
      w.protagonist.atk = this.getMaxAtk(w.protagonist, w);
      this.addLog("鑄造本命劍的八種靈材已然集齊！" + app.pLink(w.protagonist) + "當機立斷閉關煉化出本命神劍，武力倍增！可在左側切換「溫養本命劍」孕育劍靈。", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      return true;
    },

    // v32: Feed spare artifact (grade >= 2) into Natal Sword to raise permanent sword temperLv (0..5)
    feedEquipToNatalSword: function (equipIdx) {
      var w = this.world;
      if (!w || !w.protagonist) return false;
      var protag = w.protagonist;
      if (!w.sword || !w.sword.forged) {
        this.emit("toast", "尚未鑄成本命神劍，請先集齊八大靈材煉劍！");
        return false;
      }
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("以法寶吞噬溫養本命神劍", w));
        return false;
      }
      var curT = w.sword.temperLv || 0;
      if (curT >= 5) {
        this.emit("toast", "本命神劍已淬鋒至極境 Lv.5，威能冠絕九州！");
        return false;
      }
      var eq = w.equips[equipIdx];
      if (!eq) return false;
      if (eq.grade < 2) {
        this.emit("toast", "法寶品階過低，需「" + app.EQUIP_GRADES[2].name + "」以上法寶方可吞噬溫養本命神劍！");
        return false;
      }
      var oldMaxS = Math.max(1, this.getMaxAtk(protag, w));
      var ratioS = clamp((protag.atk || oldMaxS) / oldMaxS, 0, 1);
      w.equips.splice(equipIdx, 1);
      w.sword.temperLv = curT + 1;
      var newMaxS = this.getMaxAtk(protag, w);
      protag.atk = ratioS >= 0.999 ? newMaxS : clamp(Math.round(newMaxS * ratioS), 1, newMaxS);

      var extraMsg = "";
      if (w.sword.spiritId !== null) {
        var sp = this.getPerson(w.sword.spiritId);
        if (sp && sp.live) {
          var spMaxE = this.getMaxExp(sp);
          sp.exp = Math.min(spMaxE, (sp.exp || 0) + Math.round(spMaxE * 0.2));
          sp.love = clamp(sp.love + 8, 0, 100);
          sp.atk = this.getMaxAtk(sp, w);
          extraMsg = "，劍靈" + sp.name + "靈氣精進 20% 且好感 +8";
        }
      } else {
        var expAddS = 450 + eq.grade * 180;
        w.sword.exp = Math.min(w.sword.expMax, (w.sword.exp || 0) + expAddS);
        extraMsg = "，劍靈孕育進度 +" + expAddS;
      }
      this.addLog("【吞寶溫劍】" + app.pLink(protag) + "以" + app.EQUIP_GRADES[eq.grade].name + "法寶「" + eq.name + "」投入劍爐溫養本命神劍，神劍淬鋒躍升至 Lv." + w.sword.temperLv + "（神劍武力倍率再 +5%）" + extraMsg + "！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", "本命神劍吞噬「" + eq.name + "」，淬鋒升至 Lv." + w.sword.temperLv + "！");
      this.emit("tick", w);
      return w.sword.temperLv;
    },

    awakenSwordSpirit: function () {
      var w = this.world;
      var protag = w.protagonist;
      var role = protag.role === "gong" ? "shou" : (protag.role === "shou" ? "gong" : "hu");
      var spirit = createPerson(w, {
        fami: 4,
        job: 0,
        specialType: "sword",
        role: role,
        age: 18,
        levelL: Math.max(2, protag.levelL),
        levelS: 2,
        biasGood: true,
        known: true,
        starred: true,
        love: 75,
        lust: 55,
        tags: [6, 9, 29]
      });
      spirit.spiritTier = 1;
      spirit.locFami = this.getHomeLocFami(w);
      w.persons[spirit.id] = spirit;
      w.sword.spiritId = spirit.id;
      protag.atk = this.getMaxAtk(protag, w);
      this.addLog("【劍靈誕生】經長年以靈氣溫養，本命神劍終生靈智，化形為絕世美男劍靈" + app.pLink(spirit) + "（武力提升至 3 倍）！", {
        aboutProtag: true, highlight: "gold", personIds: [0, spirit.id]
      });
      this.addMemory({
        type: "milestone",
        title: "本命劍靈化形 · " + spirit.name,
        subtitle: "一劍通靈 · 永世相伴",
        paragraphs: ["長鳴劍嘯響徹靈峰，本命神劍於萬道劍霞中脫殼化形。絕世清俊的劍靈" + spirit.name + "單膝叩拜在你身前，眉眼間盡是與你神魂相連的赤誠與眷戀。"],
        results: ["劍靈 " + spirit.name + " 誕生並常駐洞府（主角總武力 ×3）", "可於劍靈詳情頁進階靈紋覺醒與派遣巡遊尋寶"],
        personIds: [0, spirit.id]
      });
      app.Audio.chime();
      this.setAction("journey");
    },

    hatchSpiritPet: function () {
      var w = this.world;
      var protag = w.protagonist;
      var sp = w.egg.species || "dragon";
      var role = protag.role === "gong" ? "shou" : (protag.role === "shou" ? "gong" : "hu");
      var pet = createPerson(w, {
        fami: 7,
        job: 0,
        specialType: sp,
        role: role,
        age: 18,
        levelL: Math.max(2, protag.levelL),
        levelS: 2,
        biasGood: true,
        known: true,
        starred: true,
        love: 80,
        lust: 60,
        tags: sp === "dragon" ? [5, 22, 9] : [4, 23, 9]
      });
      pet.spiritTier = 1;
      pet.locFami = this.getHomeLocFami(w);
      w.persons[pet.id] = pet;
      w.egg.petId = pet.id;
      var masterTag = sp === "dragon" ? 20 : 21; // 龍之主 / 鳳之主
      if (protag.tags.indexOf(masterTag) === -1) protag.tags.push(masterTag);
      protag.atk = this.getMaxAtk(protag, w);
      var title = sp === "dragon" ? "蒼龍龍君" : "赤鳳鳳君";
      this.addLog("【神獸化形】溫養許久的神秘靈蛋破殼而出並歷劫化形，成為對你依戀至深的" + title + app.pLink(pet) + "！", {
        aboutProtag: true, highlight: "gold", personIds: [0, pet.id]
      });
      this.addMemory({
        type: "milestone",
        title: "神獸化形 · " + title + " " + pet.name,
        subtitle: "太古血脈 · 忠心相守",
        paragraphs: ["靈卵寸寸裂開，伴隨漫天祥雲與龍吟鳳噦，俊美非凡的" + title + pet.name + "歷劫化形而出，親暱喚你為主，自此不離不棄常伴洞府左右。"],
        results: [title + " " + pet.name + " 化形常駐洞府", "可於其詳情頁進階靈紋覺醒與派遣破界巡遊"],
        personIds: [0, pet.id]
      });
      app.Audio.chime();
      this.setAction("journey");
    },

    // --- Courtship, Teaching, Visit, Gift, Attack, Divorce, Imprisonment ---

    completeCourtship: function (npc) {
      var w = this.world;
      var protag = w.protagonist;
      var ev = app.getSectCourtshipEvent(w, protag, npc);

      // High-pride NPCs occasionally stay aloof
      if (npc.tags.indexOf(1) !== -1 && npc.love < 25 && Math.random() < 0.22) {
        this.addLog(app.pLink(protag) + "試著與高傲的" + app.pLink(npc) + "增進感情，對方卻神色淡漠不為所動。", {
          aboutProtag: true, personIds: [0, npc.id]
        });
        return;
      }

      var isPlatonicKinOrMinor = npc.age < 16 || this.isBloodKin(protag, npc);
      var mult = npc.tags.indexOf(0) !== -1 ? 1.3 : 1.0;
      var loveBoostMult = 1 + this.getManualLevel("wanhua", w) * 0.10 + this.getLegacyBonuses().lovePct / 100;
      var miaoyinBonus = this.getSectAffinity(3, w).tier; // Miaoyin Sect affinity bonus
      var eraLoveAdd = (w.worldEra === "flower_banquet") ? 2 : 0;
      npc.love = clamp(npc.love + Math.round(ev.love * mult * loveBoostMult) + miaoyinBonus + eraLoveAdd, 0, 100);
      if (!isPlatonicKinOrMinor) {
        npc.lust = clamp(npc.lust + Math.round(ev.lust * (npc.love > 50 ? 1.2 : 0.7)), 0, 100);
      }

      if (ev.lvupBonus) protag.lvupBonus += ev.lvupBonus;
      if (ev.expGain) protag.exp = Math.min(this.getMaxExp(protag), protag.exp + ev.expGain);
      if (ev.fullHeal) protag.atk = this.getMaxAtk(protag, w);
      if (ev.giveDan !== undefined) w.dans[ev.giveDan]++;
      if (ev.moneyGain) w.money += ev.moneyGain;

      this.addLog(ev.text + "。", { aboutProtag: true, personIds: [0, npc.id] });
      if (!isPlatonicKinOrMinor) this.checkSpiritJealousy(npc);

      // Interactive date / courtship branch event (~30% chance when love >= 30; strictly non-kin adults!)
      if (!isPlatonicKinOrMinor && !this.isMarriedToOther(npc) && !npc.blessedMarriage && npc.love >= 30 && Math.random() < 0.30 && app.getInteractiveDateEvent) {
        this.triggerInteractiveDate(npc);
      }

      // Ancient Illusion Lifetime Event (幻境共度一生, iconic for Buddhist / Sword / High-pride NPCs; strictly non-kin adults!)
      if (!isPlatonicKinOrMinor && !this.isMarriedToOther(npc) && !npc.blessedMarriage && !npc.hadIllusionLifetime && npc.love >= 48 && (npc.fami === 4 || npc.fami === 6 || npc.tags.indexOf(1) !== -1) && Math.random() < 0.16) {
        npc.hadIllusionLifetime = true;
        npc.love = clamp(npc.love + 18, 0, 100);
        npc.lust = clamp(npc.lust + 16, 0, 100);
        var illuText = app.pLink(protag) + "與" + app.pLink(npc) + "誤墜上古心魔幻境，在幻夢中以凡人之身攜手相伴共度白頭一生；幻境破滅剎那仿若大夢初醒，" + app.pLink(npc) + "眼眶微紅，再難壓抑心底深情！";
        this.addLog("【幻境白頭】" + illuText, { aboutProtag: true, highlight: "pink", personIds: [0, npc.id] });
        this.addMemory({
          type: "illusion",
          title: "幻境白頭 · " + protag.name + " × " + npc.name,
          subtitle: "大夢一場，情根深種",
          paragraphs: ["在失落秘境的古陣幻夢中，兩人褪去仙門身段與戒律束縛，於江南小院並肩看過無數春夏秋冬。及至夢醒重返仙途，" + npc.name + "指尖猶存著幻境裡牽手白頭的溫度，望向你的目光從此多了一份再也藏不住的炙熱執念。"],
          results: ["好感 +18 · 獨佔欲 +16"],
          personIds: [0, npc.id]
        });
      }

      // Ruthless Dao (無情道) breakthrough check at 100 love (strictly non-kin adults)
      if (!isPlatonicKinOrMinor && npc.love >= 100 && npc.tags.indexOf(13) !== -1) {
        npc.tags = npc.tags.filter(function (t) { return t !== 13; });
        if (Math.random() < 0.5) {
          npc.love = 15;
          npc.lust = 0;
          npc.lvupBonus += 40;
          this.addLog(app.pLink(npc) + "對" + app.pLink(protag) + "的感情到達極致，卻於此刻大徹大悟、捨去情絲得證無情道！", {
            aboutProtag: true, highlight: "danger", personIds: [0, npc.id]
          });
        } else {
          npc.levelL = Math.max(0, npc.levelL - 1);
          npc.atk = this.getMaxAtk(npc, w);
          npc.lust = clamp(npc.lust + 30, 0, 100);
          this.addLog(app.pLink(npc) + "本欲斬情證道，卻無論如何放不下對" + app.pLink(protag) + "的刻骨愛意，道心破碎跌落一境，從此只願為情沉淪。", {
            aboutProtag: true, highlight: "pink", personIds: [0, npc.id]
          });
        }
      }

      // Proposal check if high love (respect cooldown, role compatibility, non-kin adult, freedom & exclude married-to-other NPCs)
      var curDayC = this.getTotalDays(w);
      if (!isPlatonicKinOrMinor && npc.love >= 82 && npc.partnerId === null && protag.partnerId === null &&
          !npc.blessedMarriage && !npc.isCauldron && !this.isNpcAbducted(npc) && !this.isProtagRestricted(w) &&
          this.areRolesNaturalPair(protag.role, npc.role) &&
          curDayC >= (npc.proposalCooldownDay || 0) && Math.random() < 0.25) {
        this.triggerProposal(npc);
      }

      // Acquaintance spontaneously introduces a fellow sect member (~30% chance when love >= 75)
      if (npc.love >= 75 && Math.random() < 0.30) {
        this.triggerAcquaintanceIntro(npc);
      }
      this.checkRomanceMilestones(npc);
    },

    completeTeaching: function (disc) {
      var w = this.world;
      var protag = w.protagonist;
      var ev = app.getTeachEvent(protag, disc);
      var isKinOrMinor = disc.age < 16 || this.isBloodKin(protag, disc);
      disc.love = clamp(disc.love + ev.love, 0, 100);
      if (!isKinOrMinor && ev.lust) disc.lust = clamp(disc.lust + ev.lust, 0, 100);
      disc.exp = Math.min(this.getMaxExp(disc), disc.exp + ev.exp);
      this.addLog(ev.text + "。", { aboutProtag: true, personIds: [0, disc.id] });

      // Grown non-kin disciple asks to dual cultivate with master (respect role pair, freedom, postpartum & rejection cooldown!)
      var curDayT = this.getTotalDays(w);
      if (!isKinOrMinor && disc.age >= 18 && disc.love >= 75 && !this.isProtagRestricted(w) &&
          !this.isNpcAbducted(disc) && !disc.isCauldron && !this.isMarriedToOther(disc) && !disc.blessedMarriage &&
          !this.isPostpartum(protag) && !this.isPostpartum(disc) && this.areRolesNaturalPair(protag.role, disc.role) &&
          curDayT >= (disc.dualAskCooldownDay || 0) && Math.random() < 0.2) {
        this.queueModal({
          type: "confirm",
          dedupKey: "disc_dual_" + disc.id,
          rejectCooldownDays: 240,
          title: "弟子傾心",
          body: "已長成翩翩公子的弟子「" + disc.name + "」（" + app.ROLES[disc.role].name + "）眼眸灼熱，滿心期待地詢問是否可以與師尊一起雙修。是否同意？",
          yesText: "欣然允諾",
          noText: "嚴詞拒絕",
          onYes: function () {
            disc.love = clamp(disc.love + 10, 0, 100);
            disc.lust = clamp(disc.lust + 12, 0, 100);
            Engine.addLog("弟子" + app.pLink(disc) + "懇求與師尊" + app.pLink(protag) + "雙修，得到了肯定的答覆，欣喜若狂。", {
              aboutProtag: true, highlight: "pink", personIds: [0, disc.id]
            });
            Engine.setAction("act2", disc.id);
          },
          onNo: function () {
            disc.dualAskCooldownDay = Engine.getTotalDays(w) + 240;
            disc.love = clamp(disc.love - 5, 0, 100);
            disc.lust = clamp(disc.lust + 15, 0, 100);
            Engine.addLog("弟子" + app.pLink(disc) + "懇求與師尊雙修，卻遭冷酷拒絕，眼底翻湧起難言執念。", {
              aboutProtag: true, personIds: [0, disc.id]
            });
          }
        });
      }
    },

    visitPerson: function (npcId) {
      var w = this.world;
      var protag = w.protagonist;
      var npc = this.getPerson(npcId);
      if (!npc || !npc.live || npc.fly) return;
      if (!npc.known) {
        this.emit("toast", "你與 " + npc.name + " 素昧平生，尚無緣登門拜訪，請先透過遊歷或秘境探索結識！");
        return;
      }
      if (this.isNpcAbducted(npc)) {
        var abCapV = this.getPerson(npc.abductedBy);
        this.emit("toast", npc.name + " 已被 " + (abCapV ? abCapV.name : "強敵") + " 擄走關押採補，不在原本居所，請先前往營救！");
        return;
      }
      if (w.imprisonedBy !== null || w.cauldronMasterId !== null) {
        this.emit("toast", w.cauldronMasterId !== null ? "正淪為他人爐鼎，無法自由外出拜訪！" : "正被囚禁中，無法外出拜訪！");
        return;
      }
      var curMonthIdx = w.year * 12 + w.month;
      if (npc.lastVisitMonth === curMonthIdx) {
        this.emit("toast", "本月已拜訪過 " + npc.name + "，待下月再登門吧。");
        return;
      }
      npc.lastVisitMonth = curMonthIdx;
      npc.lastContactDay = this.getTotalDays(w);

      // Check if enemies
      if (npc.enemyIds.indexOf(0) !== -1) {
        if (Math.random() < 0.35) {
          npc.enemyIds = npc.enemyIds.filter(function (id) { return id !== 0; });
          this.addLog(app.pLink(protag) + "登門致意，" + app.pLink(npc) + "思量良久，決定放下過往仇怨。", {
            aboutProtag: true, personIds: [0, npc.id]
          });
        } else {
          this.addLog(app.pLink(protag) + "前去拜訪" + app.pLink(npc) + "，卻被對方冷臉拒之門外。", {
            aboutProtag: true, personIds: [0, npc.id]
          });
        }
        this.emit("tick", w);
        return;
      }

      var baseVisitGain = randInt(3, 8) + this.getSectAffinity(3, w).tier + (w.worldEra === "flower_banquet" ? 2 : 0);
      var origReact = this.getOriginReaction ? this.getOriginReaction(protag, npc) : { loveDelta: 0, lustDelta: 0, note: "" };
      var gain = Math.max(1, Math.round((baseVisitGain + origReact.loveDelta) * (1 + this.getManualLevel("wanhua", w) * 0.10 + this.getLegacyBonuses().lovePct / 100)));
      npc.love = clamp(npc.love + gain, 0, 100);
      if (origReact.lustDelta) npc.lust = clamp(npc.lust + origReact.lustDelta, 0, 100);
      var texts = [
        "帶著新焙靈茶前來拜訪，兩人清談一日，情誼漸增",
        "登門拜會，暢飲靈酒一夜，相談甚歡",
        "前往拜訪，切磋交流功法心得，收穫頗豐",
        "帶去城中特產點心探望，彼此相視而笑"
      ];
      this.addLog(app.pLink(protag) + pick(texts) + (origReact.note ? "，" + origReact.note : "") + "（" + app.pLink(npc) + " 好感 +" + gain + "）。", {
        aboutProtag: true, personIds: [0, npc.id]
      });

      // Interactive date branch on visit (~25% chance when love >= 35)
      if (npc.love >= 35 && Math.random() < 0.25 && app.getInteractiveDateEvent) {
        this.triggerInteractiveDate(npc);
      }

      // Acquaintance Introduces Fellow Sect Member (~35% chance when love >= 75!)
      if (npc.love >= 75 && Math.random() < 0.35) {
        this.triggerAcquaintanceIntro(npc);
      }
      this.checkRomanceMilestones(npc);

      // Shuraba drama: bump into another starred lover!
      var others = this.getStarredPersons().filter(function (x) { return x.id !== npc.id && x.live && !x.fly && x.love >= 60; });
      if (others.length > 0 && npc.love >= 60 && Math.random() < 0.18) {
        var rival = pick(others);
        if (rival.lust >= 65) {
          var dmg1 = Math.round(this.getMaxAtk(npc, w) * 0.12);
          var dmg2 = Math.round(this.getMaxAtk(rival, w) * 0.12);
          npc.atk = Math.max(1, npc.atk - dmg1);
          rival.atk = Math.max(1, rival.atk - dmg2);
          this.addLog(app.pLink(rival) + "恰巧撞見" + app.pLink(protag) + "與" + app.pLink(npc) + "相聚，醋意大發拔劍交手，兩人皆掛了彩！", {
            aboutProtag: true, highlight: "danger", personIds: [0, npc.id, rival.id]
          });
        }
      }
      app.Audio.click();
      this.emit("tick", w);
    },

    triggerInteractiveDate: function (npc) {
      var w = this.world;
      var protag = w.protagonist;
      var ev = app.getInteractiveDateEvent(w, protag, npc);
      if (!ev) return;
      this.queueModal({
        type: "choices",
        title: ev.title + " · " + npc.name,
        body: ev.body,
        choices: ev.choices,
        onChoice: function (ch) {
          if (!ch) return;
          if (ch.love) npc.love = clamp(npc.love + ch.love, 0, 100);
          if (ch.lust) npc.lust = clamp(npc.lust + ch.lust, 0, 100);
          if (ch.exp) protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + ch.exp);
          if (ch.lvupBonus) protag.lvupBonus += ch.lvupBonus;
          Engine.addLog("【心動抉擇】" + ch.reply, {
            aboutProtag: true, highlight: "pink", personIds: [0, npc.id]
          });
          Engine.emit("toast", npc.name + "好感 " + (ch.love >= 0 ? "+" + ch.love : ch.love) + " · 獨佔欲 " + (ch.lust >= 0 ? "+" + ch.lust : ch.lust));
          app.Audio.heart();
        }
      });
    },

    // --- Proactive Marriage Proposal & Harem Consort Title System ---

    proposeMarriageToNpc: function (npcId) {
      var w = this.world;
      var protag = w.protagonist;
      var npc = this.getPerson(npcId);
      if (!npc || !npc.live || npc.fly) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("登門求婚結契", w));
        return false;
      }
      if (!npc.known) {
        this.emit("toast", "尚未與對方正式結識，無法求婚。");
        return false;
      }
      if (this.isNpcAbducted(npc) || npc.isCauldron) {
        this.emit("toast", npc.name + " 目前身陷囚禁或爐鼎之中，須先重獲自由方可結契道侶！");
        return false;
      }
      if (this.isBloodKin(protag, npc)) {
        this.emit("toast", "血脈至親不可結為道侶！");
        return false;
      }
      if (npc.age < 16) {
        this.emit("toast", "對方尚未成年，無法結為道侶。");
        return false;
      }
      if (!this.areRolesNaturalPair(protag.role, npc.role)) {
        this.emit("toast", "你與 " + npc.name + " 同為" + (protag.role === "gong" ? "純攻" : "純受") + "定位，難以結為道侶！");
        return false;
      }
      if (protag.partnerId !== null) {
        this.emit("toast", "你已有正室道侶！可為心儀之人冊封「側君道伴」名分，或先解除原道侶契約。");
        return false;
      }
      if (npc.partnerId !== null) {
        this.emit("toast", npc.name + "已有道侶在身，無法結契。");
        return false;
      }
      if (npc.love < 85) {
        this.emit("toast", "主動求婚需對方好感達 85 以上（目前 " + Math.floor(npc.love) + "）。");
        return false;
      }

      var wasConsort = !!npc.isConsortOfProtag;
      if (wasConsort) {
        npc.isConsortOfProtag = false;
        protag.concubineIds = (protag.concubineIds || []).filter(function (id) { return id !== npc.id; });
      }
      protag.partnerId = npc.id;
      npc.partnerId = 0;
      npc.love = 100;
      npc.lvupBonus += 10;
      protag.lvupBonus += 10;

      var verb = wasConsort ? "冊立扶正為正室道侶" : "主動求婚並盛大結為正室道侶";
      this.addLog(
        "【主動求婚 · 道侶大典】" + app.pLink(protag) + "捧出定情靈玉向" + app.pLink(npc) + verb + "，" + this.getProtagSectName(w) + "張燈結綵，雙雙突破機率上升 10%！",
        { aboutProtag: true, highlight: "pink", personIds: [0, npc.id] }
      );
      this.addMemory({
        type: "wedding",
        title: (wasConsort ? "側君扶正 · " : "主動求婚 · ") + protag.name + " × " + npc.name,
        subtitle: "兩心同契，執手仙途",
        paragraphs: [protag.name + "在滿山桃花見證下親手將定情玉佩繫於" + npc.name + "腰間，誠摯求結一生道侶。" + npc.name + "眼眶微紅卻笑意璀璨，緊緊握住你的手許下此生不負之誓，兩人雙雙突破機率大增。"],
        results: ["雙方突破機率 +10%", "雙修效率永久 +35%"],
        personIds: [0, npc.id]
      });
      app.Audio.chime();
      this.checkAchievements();
      this.emit("toast", "求婚成功！已與 " + npc.name + " 結為正室道侶！");
      this.emit("tick", w);
      return true;
    },

    bestowConsort: function (npcId) {
      var w = this.world;
      var protag = w.protagonist;
      var npc = this.getPerson(npcId);
      if (!npc || !npc.live || npc.fly) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("冊封側君道伴", w));
        return false;
      }
      if (this.getDestinyConfig(w).pureLoveOnly) {
        this.emit("toast", "「一生一世」純愛單線天命模式下，此世僅守正室一人，不可冊封側君！");
        return false;
      }
      if (!npc.known) {
        this.emit("toast", "尚未與對方正式結識，無法冊封側君。");
        return false;
      }
      if (this.isNpcAbducted(npc) || npc.isCauldron) {
        this.emit("toast", npc.name + " 目前身陷囚禁或爐鼎之中，須先重獲自由方可冊封側君！");
        return false;
      }
      if (this.isBloodKin(protag, npc)) {
        this.emit("toast", "血脈至親不可冊封為側君！");
        return false;
      }
      if (!protag.concubineIds) protag.concubineIds = [];
      if (npc.age < 16) {
        this.emit("toast", "對方尚未成年，無法冊封側君。");
        return false;
      }
      if (!this.areRolesNaturalPair(protag.role, npc.role)) {
        this.emit("toast", "你與 " + npc.name + " 同為" + (protag.role === "gong" ? "純攻" : "純受") + "定位，無法冊封側君！");
        return false;
      }
      if (npc.partnerId === 0) {
        this.emit("toast", npc.name + "已是你的正室道侶。");
        return false;
      }
      if (npc.partnerId !== null) {
        this.emit("toast", npc.name + "已有其他道侶，無法冊封為側君。");
        return false;
      }
      if (npc.isConsortOfProtag) {
        this.emit("toast", npc.name + "已是你的側君道伴。");
        return false;
      }
      if (npc.love < 75) {
        this.emit("toast", "冊封側君道伴需好感達 75 以上（目前 " + Math.floor(npc.love) + "）。");
        return false;
      }
      if (protag.concubineIds.length >= 6) {
        this.emit("toast", "洞府後宮側君名額已滿（上限 6 位）。");
        return false;
      }

      npc.isConsortOfProtag = true;
      protag.concubineIds.push(npc.id);
      npc.love = clamp(npc.love + 8, 0, 100);
      npc.lust = clamp(npc.lust + 6, 0, 100);
      npc.starred = true;

      this.addLog(
        "【冊封側君】" + app.pLink(protag) + "賜予" + app.pLink(npc) + "「側君道伴」名分與洞府玉牌，自此同居靈峰相伴修行（雙修效率 +20%）！",
        { aboutProtag: true, highlight: "pink", personIds: [0, npc.id] }
      );
      this.addMemory({
        type: "wedding",
        title: "冊封側君 · " + npc.name,
        subtitle: "後宮納君 · 同居靈峰",
        paragraphs: ["你親手將刻有" + this.getProtagSectName(w) + "暗紋的側君玉牌遞入" + npc.name + "掌中。" + npc.name + "指腹輕撫溫熱玉面，眼底流露出既矜持又掩飾不住的歡喜，輕聲應下從此伴你左右、不問風塵。"],
        results: ["獲得「側君道伴」名分", "好感 +8 · 獨佔欲 +6 · 雙修效率永久 +20%"],
        personIds: [0, npc.id]
      });
      app.Audio.chime();
      this.checkAchievements();
      this.emit("toast", "已將 " + npc.name + " 冊封為側君道伴！");
      this.emit("tick", w);
      return true;
    },

    revokeConsort: function (npcId) {
      var w = this.world;
      var protag = w.protagonist;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("收回側君名分", w));
        return false;
      }
      var npc = this.getPerson(npcId);
      if (!npc || !npc.isConsortOfProtag) return false;
      npc.isConsortOfProtag = false;
      protag.concubineIds = (protag.concubineIds || []).filter(function (id) { return id !== npc.id; });
      if (!w.exLoverIds) w.exLoverIds = [];
      if (w.exLoverIds.indexOf(npc.id) === -1) w.exLoverIds.push(npc.id);
      npc.love = Math.max(10, npc.love - 22);
      npc.lust = clamp(npc.lust + 12, 0, 100);
      if (!this.isAbodePermanentResident(npc, w) && !this.isNpcAbducted(npc) && !npc.isCauldron) {
        npc.locFami = npc.fami;
        npc.visitUntilDay = 0;
      }
      this.addLog(app.pLink(protag) + "收回了" + app.pLink(npc) + "的側君道伴名分，" + app.pLink(npc) + "黯然神傷，收拾行裝返回原宗，眼底暗潮湧動。", {
        aboutProtag: true, highlight: "danger", personIds: [0, npc.id]
      });
      this.emit("toast", "已解除 " + npc.name + " 的側君名分。");
      this.emit("tick", w);
      return true;
    },

    // --- Cave Abode Spirit Vein, Garden, Self-Alchemy & Equipment Forging ---

    tickAbode: function () {
      var w = this.world;
      if (!w || !w.abode) return;
      var ab = w.abode;
      var veinCfg = app.ABODE_UPGRADES.spiritVein;
      var gCfg = app.ABODE_UPGRADES.garden;

      var shijiaMult = 1 + (this.getSectPerkVal(8, w) * 2) / 100; // Noble Clan spirit vein gold multiplier
      var dailyGold = Math.round((veinCfg.dailyMoney[clamp((ab.spiritVeinLv || 1) - 1, 0, 4)] || 8) * shijiaMult);
      w.money += dailyGold;

      var gIdx = clamp((ab.gardenLv || 1) - 1, 0, 4);
      var yaoStep = (1 + this.getSectPerkVal(7, w) / 100) * (ab.autoHarvest && (ab.gardenLv || 1) >= 2 ? 1.25 : 1); // Ten Thousand Mountains + Spirit-Child auto-steward
      ab.gardenDays = (ab.gardenDays || 0) + yaoStep;
      if (ab.gardenDays >= gCfg.harvestDays[gIdx]) {
        ab.gardenDays = 0;
        var maxHerb = gCfg.herbMaxIdx[gIdx];
        var minHerb = Math.max(0, maxHerb - 2);
        var qty = gCfg.harvestQty[gIdx] + (ab.autoHarvest && (ab.gardenLv || 1) >= 2 ? 1 : 0);
        var pickedIdx = randInt(minHerb, maxHerb);
        if (ab.autoHarvest && (ab.gardenLv || 1) >= 2 && ab.preferredHerbIdx !== undefined && ab.preferredHerbIdx >= 0 && ab.preferredHerbIdx <= maxHerb) {
          pickedIdx = ab.preferredHerbIdx;
        }
        w.herbs[pickedIdx] = (w.herbs[pickedIdx] || 0) + qty;
        var herbName = app.HERBS[pickedIdx].name;
        ab.lastHarvestText = this.getDateStr(w) + " 收成「" + herbName + "」×" + qty;
        if (pickedIdx >= 3) {
          this.addLog("【洞府靈田】靈藥仙田成熟，自動收成高階靈草「" + herbName + "」×" + qty + "！", {
            aboutProtag: true, personIds: [0]
          });
        }
      }
    },

    upgradeAbode: function (part) {
      var w = this.world;
      if (!w || !w.abode) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("擴建洞府設施", w));
        return false;
      }
      var keyMap = {
        spiritVein: "spiritVeinLv",
        garden: "gardenLv",
        furnace: "furnaceLv",
        jadeBed: "jadeBedLv",
        hotSpring: "hotSpringLv",
        studyPavilion: "studyPavilionLv"
      };
      var lvKey = keyMap[part];
      var cfg = app.ABODE_UPGRADES[part];
      if (!lvKey || !cfg) return false;
      var curLv = w.abode[lvKey] || 1;
      if (curLv >= 5) {
        this.emit("toast", cfg.name + "已升至最高 Lv.5！");
        return false;
      }
      var cost = cfg.costs[curLv];
      if (w.money < cost) {
        this.emit("toast", "靈石不足（升級需 " + cost + " 靈石）。");
        return false;
      }
      w.money -= cost;
      w.abode[lvKey] = curLv + 1;
      this.addLog("【洞府擴建】耗費 " + cost + " 靈石將洞府「" + cfg.name + "」升級至 Lv." + (curLv + 1) + "！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.checkAchievements();
      this.emit("toast", cfg.name + "已升級至 Lv." + (curLv + 1) + "！");
      this.emit("tick", w);
      return true;
    },

    getAlchemyStats: function (world) {
      var w = world || this.world;
      if (!w) return { rankName: "初入丹道", totalCrafted: 0, profSucc: 0, alcDiscCnt: 0, hasYwArt: false, ywPct: 0, bonusYieldPct: 5, baseSuccBonus: 0 };
      var fLv = (w.abode && w.abode.furnaceLv) || 1;
      var total = (w.abode && w.abode.totalCrafted) || 0;
      var rankName = total >= 60 ? "一代丹聖" : (total >= 30 ? "煉丹宗師" : (total >= 10 ? "丹道良師" : "初入丹道"));
      var profSucc = Math.min(0.12, Math.floor(total / 10) * 0.02);
      var alcDiscCnt = this.getActiveDisciples(w.protagonist, w).filter(function (d) { return d.discipleTrack === "alchemy"; }).length;
      var hasYwArt = (w.learnedSectArts || []).indexOf("art_yaowang") !== -1;
      var ywPct = this.getSectPerkVal(2, w);
      var baseDouble = (app.ABODE_UPGRADES && app.ABODE_UPGRADES.furnace.bonusYieldChance[clamp(fLv - 1, 0, 4)]) || 0.05;
      var doubleChance = Math.min(0.95, baseDouble + ywPct / 100 + alcDiscCnt * 0.10 + (hasYwArt ? 0.12 : 0));
      var extraSucc = profSucc + alcDiscCnt * 0.08 + (hasYwArt ? 0.10 : 0) + (ywPct / 100) * 0.45;
      return {
        rankName: rankName,
        totalCrafted: total,
        profSucc: Math.round(profSucc * 100),
        alcDiscCnt: alcDiscCnt,
        hasYwArt: hasYwArt,
        ywPct: ywPct,
        doubleChance: doubleChance,
        extraSucc: extraSucc
      };
    },

    craftAlchemyPill: function (recipeId, times) {
      var w = this.world;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("於洞府開爐煉丹", w));
        return 0;
      }
      var rec = app.ALCHEMY_RECIPES.find(function (r) { return r.id === recipeId; });
      if (!rec) return 0;
      var fLv = (w.abode && w.abode.furnaceLv) || 1;
      if (fLv < rec.minFurnace) {
        this.emit("toast", "需要將九轉丹爐升至 Lv." + rec.minFurnace + " 方可煉製此丹！");
        return 0;
      }
      var count = Math.max(1, times || 1);
      var alcSt = this.getAlchemyStats(w);
      var bonusChance = alcSt.doubleChance;
      // Real alchemy failure / furnace explosion risk (mitigated by furnace Lv, proficiency, Yaowang art & alchemy disciples!)
      var successRate = clamp(0.84 + (fLv - rec.minFurnace) * 0.05 + alcSt.extraSucc - (rec.minFurnace - 1) * 0.05, 0.58, 0.98);
      var crafted = 0;
      var bonusCount = 0;
      var thunderCount = 0;
      var failCount = 0;
      var danThunderChance = (fLv >= 2 || rec.minFurnace >= 2) ? clamp(0.10 + fLv * 0.03 + (alcSt.profSucc || 0) * 0.005, 0.10, 0.34) : 0;
      for (var t = 0; t < count; t++) {
        if (w.money < rec.money) break;
        var ok = true;
        for (var i = 0; i < rec.herbs.length; i++) {
          if ((w.herbs[rec.herbs[i].id] || 0) < rec.herbs[i].qty) { ok = false; break; }
        }
        if (!ok) break;
        w.money -= rec.money;
        for (var j = 0; j < rec.herbs.length; j++) {
          w.herbs[rec.herbs[j].id] -= rec.herbs[j].qty;
        }
        if (Math.random() < successRate) {
          w.dans[rec.danId] = (w.dans[rec.danId] || 0) + 1;
          crafted++;
          if (Math.random() < bonusChance) {
            w.dans[rec.danId]++;
            crafted++;
            bonusCount++;
          }
          // v34: Five-Color Pill Tribulation Lightning -> Supreme Pill-Vein Proc!
          if (danThunderChance > 0 && Math.random() < danThunderChance) {
            w.dans[rec.danId]++;
            crafted++;
            thunderCount++;
          }
        } else {
          failCount++;
          w.protagonist.atk = Math.max(1, Math.round(w.protagonist.atk * 0.94));
        }
      }
      if (crafted === 0 && failCount === 0) {
        this.emit("toast", "靈草或靈石不足，無法開爐煉丹！");
        return 0;
      }
      w.abode.totalCrafted = (w.abode.totalCrafted || 0) + crafted;
      var danName = app.DANS[rec.danId].name;
      if (crafted === 0 && failCount > 0) {
        this.addLog("【炸爐失敗】開爐煉製「" + danName + "」火候失控導致炸爐 " + failCount + " 次，靈草全毀且遭丹火灼傷！", {
          aboutProtag: true, highlight: "danger", personIds: [0]
        });
        app.Audio.alert();
        this.emit("toast", "火候失控炸爐！消耗材料盡毀且受輕微丹火反噬！");
        this.emit("tick", w);
        return 0;
      }
      if (thunderCount > 0) {
        w.protagonist.lvupBonus = (w.protagonist.lvupBonus || 0) + Math.min(6, thunderCount * 2);
        this.addReputation("righteous", Math.min(12, thunderCount * 4));
        if (w.stats) w.stats.danThunderCount = (w.stats.danThunderCount || 0) + thunderCount;
        this.addLog("【五色丹雷 · 極品丹紋】洞府丹爐上空凝聚五色丹劫雷霞！「" + danName + "」成丹凝紋（額外多成 " + thunderCount + " 枚、突破悟性 +" + Math.min(6, thunderCount * 2) + "%）！", {
          aboutProtag: true, highlight: "gold", personIds: [0]
        });
      }
      this.addLog(
        "【丹爐出丹】於洞府開爐煉成「" + danName + "」×" + crafted + (bonusCount > 0 ? "（雙丹同出 +" + bonusCount + " 枚）" : "") + (thunderCount > 0 ? "（引動五色丹雷 +" + thunderCount + " 枚）" : "") + (failCount > 0 ? "（期間炸爐毀丹 " + failCount + " 次）" : "。"),
        { aboutProtag: true, highlight: (bonusCount > 0 || thunderCount > 0) ? "gold" : null, personIds: [0] }
      );
      app.Audio.chime();
      this.checkAchievements();
      this.emit("toast", "煉成「" + danName + "」×" + crafted + (thunderCount > 0 ? "（五色丹雷成紋！）" : (failCount > 0 ? "（炸爐 " + failCount + " 次）" : (bonusCount > 0 ? "（雙丹同出！）" : "！"))));
      this.emit("tick", w);
      return crafted;
    },

    forgeAbodeEquip: function (forgeId) {
      var w = this.world;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("於洞府鍛造法寶", w));
        return null;
      }
      var rec = app.FORGE_RECIPES.find(function (r) { return r.id === forgeId; });
      if (!rec) return null;
      if (w.money < rec.money) {
        this.emit("toast", "靈石不足（需 " + rec.money + " 靈石）！");
        return null;
      }
      for (var i = 0; i < rec.ores.length; i++) {
        if ((w.ores[rec.ores[i].id] || 0) < rec.ores[i].qty) {
          this.emit("toast", "鑄器靈材不足（缺少「" + app.ORES[rec.ores[i].id].name + "」）！");
          return null;
        }
      }
      w.money -= rec.money;
      for (var j = 0; j < rec.ores.length; j++) {
        w.ores[rec.ores[j].id] -= rec.ores[j].qty;
      }
      // Real forging failure chance (scales with furnaceLv & recipe tier)
      var fLvF = (w.abode && w.abode.furnaceLv) || 1;
      var forgeSuccess = clamp(0.76 + (fLvF - 1) * 0.05 - forgeId * 0.04, 0.58, 0.96);
      if (Math.random() >= forgeSuccess) {
        w.spiritDust = (w.spiritDust || 0) + 1;
        this.addLog("【鑄器失敗】以「" + rec.name + "」鍛造法寶時靈紋崩裂，靈材盡毀僅餘器魂石 ×1！", {
          aboutProtag: true, highlight: "danger", personIds: [0]
        });
        app.Audio.alert();
        this.emit("toast", "鍛造失敗化為殘渣！僅回收器魂石 ×1！");
        this.emit("tick", w);
        return null;
      }
      var grade = randInt(rec.gradeMin, rec.gradeMax);
      var eq = app.createRandomEquipment(grade);
      // v34: Spirit-Marked Artifact Awakening (法寶通靈生紋 -> +25% permanent stat multiplier!)
      var spiritMarkChance = grade >= 3 ? clamp(0.18 + fLvF * 0.05, 0.18, 0.45) : 0.08;
      if (Math.random() < spiritMarkChance) {
        var markNames = ["紫電龍紋", "青蓮道紋", "星河劍紋", "鳳炎古紋", "太虛靈紋"];
        eq.spiritMark = true;
        eq.spiritMarkName = pick(markNames);
        this.addReputation("allure", 4);
        if (w.stats) w.stats.spiritMarkCount = (w.stats.spiritMarkCount || 0) + 1;
      }
      w.equips.push(eq);
      w.abode.totalForged = (w.abode.totalForged || 0) + 1;
      var grName = app.EQUIP_GRADES[eq.grade].name;
      if (eq.spiritMark) {
        this.addLog("【法寶通靈生紋！】工坊劍鳴震天，" + grName + "法寶「" + eq.name + "」竟天生「" + eq.spiritMarkName + "」通靈道韻（詞條威力永久 +25%）！", {
          aboutProtag: true, highlight: "gold", personIds: [0]
        });
        this.emit("toast", "鍛造大吉！「" + eq.name + "」通靈生紋「" + eq.spiritMarkName + "」（威力 +25%）！");
      } else {
        this.addLog("【洞府鑄器】於工坊鍛造出" + grName + "法寶「" + eq.name + "」，已存入儲物戒！", {
          aboutProtag: true, highlight: "gold", personIds: [0]
        });
        this.emit("toast", "鍛造成功！獲得" + grName + "法寶「" + eq.name + "」！");
      }
      app.Audio.chime();
      this.emit("tick", w);
      return eq;
    },

    giftItemToNpc: function (npcId, category, itemIdx, qty) {
      var w = this.world;
      var protag = w.protagonist;
      var npc = this.getPerson(npcId);
      if (!npc || !npc.live || npc.fly) return;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("贈禮往來", w));
        return;
      }
      if (this.isNpcAbducted(npc)) {
        this.emit("toast", npc.name + " 正遭強敵擄走囚禁，靈鶴無法寄達，請先營救！");
        return;
      }
      if (!npc.known) {
        this.emit("toast", "你與 " + npc.name + " 素昧平生，無法直接送禮，請先透過遊歷探索結識！");
        return;
      }

      var times = Math.max(1, Math.min(5, qty || 1));
      if (category === "herb" || category === "ore") {
        var invArr = category === "herb" ? w.herbs : w.ores;
        var avail = invArr[itemIdx] || 0;
        if (avail <= 0) return;
        var sendN = Math.min(times, avail);
        invArr[itemIdx] -= sendN;
        npc.lastContactDay = this.getTotalDays(w);
        if (category === "herb") {
          var hb = app.HERBS[itemIdx];
          npc.exp = Math.min(this.getMaxExp(npc), npc.exp + hb.expGain * sendN);
          npc.exp1 = Math.min(this.getMaxExp1(npc), npc.exp1 + hb.exp1Gain * sendN);
          var hLoveBatch = (4 + itemIdx) * sendN;
          npc.love = clamp(npc.love + hLoveBatch, 0, 100);
          this.addLog(app.pLink(protag) + "贈予" + app.pLink(npc) + "「" + hb.name + "」×" + sendN + "，其靈氣與精氣大幅恢復，好感上升！", { aboutProtag: true, personIds: [0, npc.id] });
        } else {
          var oreObj = app.ORES[itemIdx];
          var oLoveBatch = ((npc.fami === 4 ? 11 : 6) + Math.floor(itemIdx / 2)) * sendN;
          npc.love = clamp(npc.love + oLoveBatch, 0, 100);
          this.addLog(app.pLink(protag) + "贈予" + app.pLink(npc) + "鑄劍靈材「" + oreObj.name + "」×" + sendN + "，對方欣喜收下，好感大增！", { aboutProtag: true, personIds: [0, npc.id] });
        }
        app.Audio.chime();
        this.emit("tick", w);
        return;
      }

      var pn = app.pLink(protag);
      var nn = app.pLink(npc);
      npc.lastContactDay = this.getTotalDays(w);

      if (category === "dan") {
        if (w.dans[itemIdx] <= 0) return;
        var dan = app.DANS[itemIdx];
        w.dans[itemIdx]--;
        if (dan.type === "heal") {
          var maxA = this.getMaxAtk(npc, w);
          npc.atk = Math.min(maxA, npc.atk + Math.max(50, Math.round(maxA * 0.35)));
          npc.love = clamp(npc.love + 8, 0, 100);
          this.addLog(pn + "以還春丹替" + nn + "療傷，對方感激萬分，好感上升！", { aboutProtag: true, personIds: [0, npc.id] });
        } else if (dan.type === "lvup") {
          npc.lvupBonus += dan.bonus;
          npc.love = clamp(npc.love + 12, 0, 100);
          this.addLog(pn + "贈予" + nn + "一枚" + dan.name + "助其提升突破機率，對方深受觸動，好感大幅增加！", { aboutProtag: true, highlight: "gold", personIds: [0, npc.id] });
        } else if (dan.type === "wash") {
          if (npc.linggen > 3) {
            this.upgradeSpiritualRoot(npc, 3);
            npc.love = clamp(npc.love + 16, 0, 100);
            this.addLog(pn + "贈予" + nn + "洗髓丹，令其蛻變為「" + this.getLinggenText(npc) + "」，感激涕零！", { aboutProtag: true, highlight: "gold", personIds: [0, npc.id] });
          } else {
            npc.love = clamp(npc.love + 6, 0, 100);
            this.addLog(pn + "贈予" + nn + "洗髓丹，雖其靈根本已純粹，仍珍重收下。", { aboutProtag: true, personIds: [0, npc.id] });
          }
        } else if (dan.type === "fu") {
          npc.fuBonus += dan.bonus;
          npc.love = clamp(npc.love + 9, 0, 100);
          this.addLog(pn + "贈予" + nn + "辟雷符減低渡劫兇險，好感增加。", { aboutProtag: true, personIds: [0, npc.id] });
        } else if (dan.type === "lifespan") {
          npc.ageBonus += 100;
          npc.love = clamp(npc.love + 25, 0, 100);
          this.addLog(pn + "贈予" + nn + "珍貴無比的仙靈延壽丹，令其壽元增添百年，對你死心塌地！", { aboutProtag: true, highlight: "gold", personIds: [0, npc.id] });
        } else if (dan.type === "prenatal") {
          if (npc.pregnant) {
            npc.pregnant.days = Math.min(npc.pregnant.totalDays - 1, npc.pregnant.days + 60);
            npc.pregnant.prenatalBoost = (npc.pregnant.prenatalBoost || 0) + 1;
            npc.love = clamp(npc.love + 18, 0, 100);
            this.addLog(pn + "將安胎靈丹送予有孕在身的" + nn + "，縮短孕期 60 日且腹中胎兒靈根資質大為精進！", { aboutProtag: true, highlight: "pregnant", personIds: [0, npc.id] });
          } else {
            npc.love = clamp(npc.love + 8, 0, 100);
            this.addLog(pn + "贈予" + nn + "一枚安胎靈丹，對方耳根微熱地笑納留待日後之用。", { aboutProtag: true, personIds: [0, npc.id] });
          }
        } else if (dan.type === "fertility") {
          npc.fertilityBuff = (npc.fertilityBuff || 0) + dan.bonus;
          npc.love = clamp(npc.love + 10, 0, 100);
          this.addLog(pn + "贈予" + nn + "送子靈香，接下來 3 次親密內射受孕機率提升至 45%！", { aboutProtag: true, highlight: "pink", personIds: [0, npc.id] });
        } else if (dan.type === "contraceptive") {
          npc.contraceptiveBuff = (npc.contraceptiveBuff || 0) + dan.bonus;
          npc.love = clamp(npc.love + 6, 0, 100);
          this.addLog(pn + "贈予" + nn + "避子靈茶，對方接下來 3 次親密內射暫不會受孕。", { aboutProtag: true, personIds: [0, npc.id] });
        } else {
          npc.love = clamp(npc.love + 15, 0, 100);
          this.addLog(pn + "將" + dan.name + "贈予" + nn + "，對方喜不自勝。", { aboutProtag: true, personIds: [0, npc.id] });
        }
      } else if (category === "herb") {
        if (w.herbs[itemIdx] <= 0) return;
        var herb = app.HERBS[itemIdx];
        w.herbs[itemIdx]--;
        npc.exp = Math.min(this.getMaxExp(npc), npc.exp + herb.expGain);
        npc.exp1 = Math.min(this.getMaxExp1(npc), npc.exp1 + herb.exp1Gain);
        var hLove = 4 + itemIdx;
        npc.love = clamp(npc.love + hLove, 0, 100);
        this.addLog(pn + "贈予" + nn + "「" + herb.name + "」，其靈氣與精氣皆獲恢復，好感上升！", { aboutProtag: true, personIds: [0, npc.id] });
      } else if (category === "ore") {
        if (w.ores[itemIdx] <= 0) return;
        var ore = app.ORES[itemIdx];
        w.ores[itemIdx]--;
        var oLove = (npc.fami === 4 ? 11 : 6) + Math.floor(itemIdx / 2);
        npc.love = clamp(npc.love + oLove, 0, 100);
        this.addLog(pn + "贈予" + nn + "鑄劍靈材「" + ore.name + "」，正是其溫養飛劍所需，好感上升！", { aboutProtag: true, personIds: [0, npc.id] });
      } else if (category === "equip") {
        var eq = w.equips[itemIdx];
        if (!eq) return;
        w.equips.splice(itemIdx, 1);
        if (!npc.equipped) npc.equipped = {};
        npc.equipped[eq.slot] = eq;
        npc.atk = this.getMaxAtk(npc, w);
        var eLove = 5 + eq.grade * 3;
        npc.love = clamp(npc.love + eLove, 0, 100);
        this.addLog(pn + "將" + app.EQUIP_GRADES[eq.grade].name + "法寶「" + eq.name + "」贈予" + nn + "，對方愛不釋手，好感大增！", { aboutProtag: true, highlight: "gold", personIds: [0, npc.id] });
      }
      app.Audio.chime();
      this.emit("tick", w);
    },

    attackNpc: function (npcId) {
      var w = this.world;
      var protag = w.protagonist;
      var npc = this.getPerson(npcId);
      if (!npc || !npc.live || npc.fly) return false;
      if (!npc.known) {
        this.emit("toast", "你尚不知曉 " + npc.name + " 行蹤，無從出手襲擊。");
        return false;
      }
      if (w.cauldronMasterId !== null) {
        this.emit("toast", "你正遭禁紋制住淪為爐鼎，請於爐鼎警訊欄選擇「強行破陣逃離」或尋求脫困！");
        return false;
      }
      if (w.imprisonedBy !== null && w.imprisonedBy !== npc.id) {
        this.emit("toast", "你正遭囚禁中，無法外出襲擊他人！");
        return false;
      }
      if (this.isPostpartum(protag)) {
        this.emit("toast", "你正處於產後靜養保護期（尚餘 " + protag.postpartumDays + " 日），暫不宜動武襲擊！");
        return false;
      }
      if (this.isNpcAbducted(npc) || npc.isCauldron) {
        this.emit("toast", npc.name + " 目前身陷囚禁或爐鼎之中，無法行登門襲擊奪寶！");
        return false;
      }
      if (protag.atk < npc.atk * 0.85) {
        this.emit("toast", "對方武力遠勝於你（敵 " + app.formatNum(npc.atk) + " vs 我 " + app.formatNum(protag.atk) + "），貿然出手必遭重創，當徐徐圖之！");
        return false;
      }

      var pn = app.pLink(protag);
      var nn = app.pLink(npc);
      var overwhelming = protag.atk >= npc.atk * 1.35;
      var closeFight = npc.atk >= protag.atk * 0.55;
      var demonMit = 1 - this.getSectPerkVal(20, w) / 100; // Demon Realm affinity mitigates combat rebound damage
      var selfDmg = Math.round(npc.atk * (overwhelming ? 0.14 : 0.28) * demonMit);
      protag.atk = Math.max(1, protag.atk - selfDmg);

      // Underdog fight (0.85x..1.0x) has a 45% victory chance; >= 1.0x wins cleanly
      var won = (protag.atk + selfDmg >= npc.atk) ? true : (Math.random() < 0.45);
      if (!won) {
        npc.atk = Math.max(1, Math.round(npc.atk * 0.55));
        this.addMutualEnemy(protag, npc);
        npc.love = Math.max(0, npc.love - 35);
        protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 15);
        var lostGoldF = Math.round(w.money * 0.15);
        w.money = Math.max(0, w.money - lostGoldF);
        // Real risk: losing to a stronger/demonic/obsessive non-kin enemy can get protagonist captured as their Cauldron!
        if ((npc.fami === 20 || npc.lust >= 50 || npc.levelL >= protag.levelL) && !protag.fly &&
            npc.age >= 16 && !npc.specialType && !this.isBloodKin(protag, npc) && Math.random() < 0.45) {
          this.captureProtagAsCauldron(npc, "主動突襲失利反遭鎮壓擒獲");
          return false;
        }
        this.addLog("【襲擊慘敗】" + pn + "突襲" + nn + "反遭對方狠辣重創，不僅身負經脈暗傷 15 日（修煉速率減半），更在狼狽遁走時遺落 " + lostGoldF + " 靈石，從此結下死仇！", {
          aboutProtag: true, highlight: "danger", personIds: [0, npc.id]
        });
        app.Audio.alert();
        this.emit("tick", w);
        return false;
      }

      // Victory! Award Wanted Demon Bounty & Combat Epiphany immediately, then open Winner's Verdict modal!
      var preNotes = [];
      if (npc.wantedBounty > 0 || npc.fami === 20) {
        var bGold = npc.wantedBounty > 0 ? npc.wantedBounty : (300 * (npc.levelL + 1));
        if (w.worldEra === "demon_tide") bGold = Math.round(bGold * 1.5);
        w.money += bGold;
        w.yang += 2;
        npc.wantedBounty = 0;
        this.addReputation("righteous", 15);
        preNotes.push("誅魔領賞：+" + bGold + " 靈石、陽氣 +2、清譽 +15");
        // Righteous known cultivators appreciate demon slaying!
        var allP = this.getAllPersons();
        for (var ri = 0; ri < allP.length; ri++) {
          var rp = allP[ri];
          if (!rp.isProtagonist && rp.live && rp.known && (rp.fami === 1 || rp.fami === 4 || rp.fami === 6) && rp.id !== npc.id) {
            rp.love = clamp(rp.love + 4, 0, 100);
          }
        }
      } else {
        this.addReputation("demonic", 12);
        preNotes.push("強勢奪寶：魔威 +12");
      }
      if (closeFight) {
        protag.lvupBonus += 4;
        preNotes.push("強敵死戰頓悟：突破機率 +4%");
      }

      var verdictChoices = [
        {
          label: "斬草除根 · 盡奪其寶庫法寶",
          desc: "當場斬殺對方，掠奪大量靈石、高階法寶與稀缺靈材／丹藥（可能引其親友結仇，亦會令受其欺凌之人感激）",
          onPick: function () {
            npc.live = false;
            npc.atk = 0;
            npc.abductedBy = null;
            npc.longTermCaptive = false;
            npc.isCauldron = false;
            if (w.activeRescues) w.activeRescues = w.activeRescues.filter(function (r) { return r.victimId !== npc.id && r.captorId !== npc.id; });
            if (w.imprisonedBy === npc.id) {
              w.imprisonedBy = null;
              Engine.setAction("journey");
            }
            Engine.cleanupMasterDiscipleOnExit(npc, "death");
            var heavyGold = randInt(240, 520) * (npc.levelL + 1);
            var lootEq = app.createRandomEquipment(clamp(npc.levelL + 1, 1, 7));
            w.money += heavyGold;
            w.equips.push(lootEq);
            var extraItemTxt = "";
            var missOres = [];
            for (var oi = 0; oi < 8; oi++) { if (w.ores[oi] === 0) missOres.push(oi); }
            if (missOres.length > 0 && Math.random() < 0.6) {
              var mo = pick(missOres);
              w.ores[mo]++;
              extraItemTxt = "與靈材「" + app.ORES[mo].name + "」";
              Engine.checkForgeNatalSword();
            } else {
              var dLoot = clamp(npc.levelL + 1, 1, 9);
              w.dans[dLoot]++;
              extraItemTxt = "與「" + app.DANS[dLoot].name + "」";
            }
            // Check avenging loved ones & npc's relatives swearing blood-feud
            var avenged = [];
            var avengers = [];
            var everybody = Engine.getAllPersons();
            for (var ai = 0; ai < everybody.length; ai++) {
              var ep = everybody[ai];
              if (ep.isProtagonist || !ep.live || ep.fly || ep.id === npc.id) continue;
              if (ep.known && ep.enemyIds && ep.enemyIds.indexOf(npc.id) !== -1) {
                ep.love = clamp(ep.love + 15, 0, 100);
                avenged.push(ep.name);
              }
              if (ep.partnerId === npc.id || ep.masterId === npc.id || (ep.discipleIds && ep.discipleIds.indexOf(npc.id) !== -1)) {
                ep.known = true;
                Engine.addMutualEnemy(protag, ep);
                avengers.push(ep.name);
              }
            }
            Engine.addLog(
              "【斬草除根】" + pn + "力克並當場斬殺了" + nn + "，搜括 " + heavyGold + " 靈石、" + app.EQUIP_GRADES[lootEq.grade].name + "法寶「" + lootEq.name + "」" + extraItemTxt +
              (preNotes.length ? "（" + preNotes.join("；") + "）" : "") +
              (avenged.length ? "；為" + avenged.join("、") + "報仇雪恨令其感激倍增" : "") +
              (avengers.length ? "；其親友" + avengers.join("、") + "聞訊發誓必報血仇！" : "！"),
              { aboutProtag: true, highlight: "gold", personIds: [0, npc.id] }
            );
            Engine.handleSectSuccession(npc);
          }
        },
        {
          label: "廢其修為 · 掠奪儲物戒後放歸",
          desc: "令其修為跌落一階並重傷，奪取靈石與法寶，雙方結成宿敵（日後可能尋仇或登門求和）",
          onPick: function () {
            npc.atk = Math.max(1, Math.round(npc.atk * 0.14));
            if (npc.levelS > 0) npc.levelS--;
            else if (npc.levelL > 0) { npc.levelL--; npc.levelS = npc.levelL === 0 ? 7 : 2; }
            npc.exp = 0;
            var lootG = randInt(150, 340) * (npc.levelL + 1);
            var lootEq2 = app.createRandomEquipment(clamp(npc.levelL, 0, 7));
            w.money += lootG;
            w.equips.push(lootEq2);
            Engine.addMutualEnemy(protag, npc);
            npc.love = Math.max(0, npc.love - 45);
            Engine.addLog(
              "【廢修奪寶】" + pn + "擊潰" + nn + "並震散其一階修為，奪走 " + lootG + " 靈石與法寶「" + lootEq2.name + "」後放其狼狽遁走" +
              (preNotes.length ? "（" + preNotes.join("；") + "）" : "") + "，兩人結下深仇！",
              { aboutProtag: true, highlight: "danger", personIds: [0, npc.id] }
            );
          }
        }
      ];

      if (npc.age >= 16 && !this.isBloodKin(protag, npc)) {
        if (!this.isPostpartum(npc)) {
          verdictChoices.push({
            label: "合歡秘術 · 封禁靈力強採元陽",
            desc: "以合歡鎖靈術制住敗敵汲取大量靈氣與陽氣（若尚未失元陽則全額採得），大幅激起對方獨佔執念",
            onPick: function () {
              npc.atk = Math.max(1, Math.round(npc.atk * 0.25));
              var yGain = !npc.lostYang ? Engine.extractYuanYang(protag, npc) : 0;
              w.yang += 1;
              var drainExp = Math.round(Engine.getMaxExp(protag) * 0.14);
              protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + drainExp);
              npc.lust = clamp(npc.lust + 25, 0, 100);
              npc.love = Math.max(0, npc.love - 12);
              if (npc.lust < 80) Engine.addMutualEnemy(protag, npc);
              Engine.addLog(
                "【合歡鎖靈 · 強採元陽】" + pn + "以合歡秘術鎮壓敗陣的" + nn + "，自其丹田強行汲取靈氣 +" + app.formatNum(drainExp) + " 與陽氣 +" + (yGain + 1) +
                (preNotes.length ? "（" + preNotes.join("；") + "）" : "") + "；" + nn + "羞憤難當卻眼尾潮紅，對你的執念驟然暴漲（獨佔欲 +25）！",
                { aboutProtag: true, highlight: "pink", personIds: [0, npc.id] }
              );
            }
          });
        }
        if (!npc.isCauldron && npc.partnerId !== 0 && !npc.specialType && this.getCauldrons().length < this.getMaxCauldrons()) {
          verdictChoices.push({
            label: "種下禁紋 · 強擄為洞府爐鼎",
            desc: "將敗敵鎖入靜室爐鼎閣供日後汲取（魔威 +18、清譽 -12 · 初期順從度低，須防叛逃與原宗劫獄！）",
            onPick: function () {
              Engine.captureAsCauldron(npc.id, "captured");
            }
          });
        }
      }

      this.queueModal({
        type: "choices",
        title: "激戰告捷 · 勝者裁決",
        body: "你以凌厲劍勢將「" + npc.name + "」（" + this.getSectJobText(npc) + " · " + app.getRealmText(npc.levelL, npc.levelS) + "）壓制在地、令其再無反手之力！" +
          (preNotes.length ? "\n【戰果附加】" + preNotes.join(" · ") : "") + "\n請裁決如何處置手下敗將：",
        choices: verdictChoices,
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
      });

      app.Audio.alert();
      this.emit("tick", w);
      return true;
    },

    triggerImprisonment: function (captor) {
      var w = this.world;
      var protag = w.protagonist;
      w.imprisonedBy = captor.id;
      w.action = { type: "act4", targetId: captor.id, progress: 0, maxProgress: 20, topId: captor.id, creampie: true };
      this.addLog(
        "【心魔囚禁】" + app.pLink(captor) + "見" + app.pLink(protag) + "欲離他而去，獨佔欲徹底失控，竟憑高絕武力將" + app.pLink(protag) + "帶回自己洞府囚禁起來！",
        { aboutProtag: true, highlight: "danger", personIds: [0, captor.id] }
      );
      app.Audio.alert();
      this.emit("toast", "警告：你被高獨佔欲的 " + captor.name + " 囚禁了！");
      this.emit("tick", w);
    },

    resolveEscapeAttempt: function (captor) {
      var w = this.world;
      var protag = w.protagonist;
      var pn = app.pLink(protag);
      var cn = app.pLink(captor);

      // Check if a loving free friend attempts rescue (REAL clash against captor — rescue can FAIL!)
      var rescuers = this.getStarredPersons().filter(function (x) {
        return x.id !== captor.id && x.live && !x.fly && x.love >= 75 &&
          !this.isNpcAbducted(x) && !x.isCauldron && !this.isPostpartum(x) &&
          !(x.spiritRestDays && x.spiritRestDays > 0);
      }.bind(this)).sort(function (a, b) { return b.atk - a.atk; });
      if (rescuers.length > 0 && Math.random() < 0.42) {
        var hero = rescuers[0];
        var rescueWins = hero.atk * (0.85 + Math.random() * 0.30) >= captor.atk;
        if (rescueWins) {
          w.imprisonedBy = null;
          captor.atk = Math.max(1, Math.round(captor.atk * 0.4));
          captor.lust = Math.max(30, captor.lust - 35);
          this.addLog(app.pLink(hero) + "打上洞府苦戰擊退" + cn + "，將" + pn + "從囚禁中強勢救出！", {
            aboutProtag: true, highlight: "gold", personIds: [0, hero.id, captor.id]
          });
          this.setAction("journey");
          return;
        } else {
          hero.atk = Math.max(1, Math.round(hero.atk * 0.35));
          captor.lust = clamp(captor.lust + 12, 0, 100);
          this.addLog("【營救失敗】" + app.pLink(hero) + "殺上洞府欲救出" + pn + "，卻不敵實力強橫的" + cn + "，重傷吐血敗退而去！", {
            aboutProtag: true, highlight: "danger", personIds: [0, hero.id, captor.id]
          });
          app.Audio.alert();
          return;
        }
      }

      var chance = clamp((protag.atk >= captor.atk ? 0.85 : 0.38) + this.getManualLevel("qiankun", w) * 0.08, 0.1, 0.98);
      if (Math.random() < chance) {
        w.imprisonedBy = null;
        captor.lust = Math.max(40, captor.lust - 30);
        if (protag.partnerId === captor.id) {
          protag.partnerId = null;
          captor.partnerId = null;
          this.addLog(pn + "無法接受道侶的囚禁，虛與委蛇尋得破綻逃出生天，並斬斷了道侶契約！", {
            aboutProtag: true, highlight: "gold", personIds: [0, captor.id]
          });
        } else {
          this.addLog(pn + "暗中糊弄過軟筋散，趁" + cn + "鬆懈之際成功逃出洞府！", {
            aboutProtag: true, highlight: "gold", personIds: [0, captor.id]
          });
        }
        this.setAction("journey");
      } else {
        // Failed escape: captor enforces intimacy (breaks rear hymen if unbroken & obeys exact 15% pregnancy rule!)
        var pos = this.resolveTopBottom(protag, captor, captor.id);
        var brokeV2 = this.breakRearVirginity(pos.top, pos.bottom, true);
        var preg = this.checkCreampiePregnancy(pos.top, pos.bottom, true, true);
        this.addLog(
          pn + "試圖從" + cn + "的囚禁中逃脫卻遭察覺攔回，被押回錦帳中一夜索歡" +
          (brokeV2 ? "，後穴處男膜亦遭強行奪去" : "") +
          (preg ? "，" + app.pLink(pos.bottom) + "因此意外身懷有孕！" : "。"),
          { aboutProtag: true, highlight: preg ? "pregnant" : "danger", personIds: [0, captor.id] }
        );
      }
    },

    triggerProposal: function (npc) {
      var w = this.world;
      var protag = w.protagonist;
      var curDay = this.getTotalDays(w);
      if (this.isProtagRestricted(w)) return;
      if (!npc || !npc.live || npc.fly || npc.age < 16 || this.isNpcAbducted(npc) || npc.isCauldron) return;
      if (npc.parents && npc.parents.indexOf(0) !== -1) return;
      if (!this.areRolesNaturalPair(protag.role, npc.role)) return;
      if (protag.partnerId !== null || npc.partnerId !== null || npc.blessedMarriage) return;
      if (curDay < (npc.proposalCooldownDay || 0)) return;
      this.queueModal({
        type: "confirm",
        dedupKey: "proposal_" + npc.id,
        rejectCooldownDays: 360,
        title: "結為道侶之約",
        body: this.getSectJobText(npc) + "「" + npc.name + "」凝望著你，情意難抑地奉上定情信物，鄭重請求與你結為一生道侶。\n是否答應與其舉行道侶大典？",
        yesText: "欣然結契",
        noText: "暫且婉拒",
        onYes: function () {
          // Re-verify live eligibility at accept time (in case state changed while modal sat queued)
          if (!npc || !npc.live || npc.fly || npc.age < 16 || Engine.isBloodKin(protag, npc) ||
              Engine.isNpcAbducted(npc) || npc.isCauldron || protag.partnerId !== null || npc.partnerId !== null ||
              !Engine.areRolesNaturalPair(protag.role, npc.role)) {
            Engine.emit("toast", "雙方當前狀態已不符結契條件，此樁婚約未能成行。");
            return;
          }
          // Promote cleanly if already a Consort so NPC never holds both Spouse & Consort status
          if (npc.isConsortOfProtag) {
            npc.isConsortOfProtag = false;
            protag.concubineIds = (protag.concubineIds || []).filter(function (id) { return id !== npc.id; });
          }
          protag.partnerId = npc.id;
          npc.partnerId = 0;
          npc.love = 100;
          npc.lvupBonus += 10;
          protag.lvupBonus += 10;
          Engine.addLog(
            "【道侶大典】" + app.pLink(protag) + "與" + app.pLink(npc) + "結為道侶，" + Engine.getProtagSectName(w) + "張燈結綵，雙雙突破機率上升 10%！",
            { aboutProtag: true, highlight: "pink", personIds: [0, npc.id] }
          );
          Engine.addMemory({
            type: "wedding",
            title: "道侶大典 · " + protag.name + " × " + npc.name,
            subtitle: "兩心同契，執手仙途",
            paragraphs: ["紅綢遍掛靈峰，十方仙門賓客齊聚。" + protag.name + "與" + npc.name + "於天地靈光見證下結下道侶契約，雙雙突破機率永久增幅，從此仙途相守。"],
            results: ["雙方突破機率 +10%", "雙修效率永久 +35%"],
            personIds: [0, npc.id]
          });
          // Jealous admirers watch from afar (strictly exclude married-to-others, blood kin, minors, abducted & cauldrons!)
          var admirers = Engine.getStarredPersons().filter(function (x) {
            return x.id !== npc.id && x.live && !x.fly && x.age >= 16 && x.love >= 70 &&
              !Engine.isBloodKin(protag, x) && !Engine.isNpcAbducted(x) && !x.isCauldron &&
              !Engine.isMarriedToOther(x) && !x.blessedMarriage;
          });
          if (admirers.length > 0) {
            var sad = pick(admirers);
            sad.lust = clamp(sad.lust + 18, 0, 100);
            Engine.addLog("有人看到" + app.pLink(sad) + "孤身立於遠處，紅著眼眶默默望著" + app.pLink(protag) + "盛大的道侶大典，久久未曾離去。", {
              aboutProtag: true, personIds: [0, sad.id]
            });
          }
          app.Audio.chime();
        },
        onNo: function () {
          npc.proposalCooldownDay = Engine.getTotalDays(w) + 360;
          npc.lvupBonus = Math.max(-20, npc.lvupBonus - 5);
          npc.lust = clamp(npc.lust + 15, 0, 100);
          Engine.addLog(app.pLink(npc) + "向" + app.pLink(protag) + "求結道侶卻遭婉拒，眼底暗潮洶湧，突破率微降（一年內不再重提求契）。", {
            aboutProtag: true, personIds: [0, npc.id]
          });
        }
      });
    },

    requestDivorce: function (npcId) {
      var w = this.world;
      var protag = w.protagonist;
      var npc = this.getPerson(npcId);
      if (!npc || protag.partnerId !== npc.id) return;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("解除道侶契約", w));
        return;
      }

      if (npc.lust >= 90 && npc.atk > protag.atk) {
        this.addLog(app.pLink(npc) + "一口拒絕了解除道侶契約的提議，道侶竟想離開自己這件事令他神色驟然陰沉下來。", {
          aboutProtag: true, highlight: "danger", personIds: [0, npc.id]
        });
        this.triggerImprisonment(npc);
        return;
      }

      protag.partnerId = null;
      npc.partnerId = null;
      if (!w.exLoverIds) w.exLoverIds = [];
      if (w.exLoverIds.indexOf(npc.id) === -1) w.exLoverIds.push(npc.id);
      protag.exp = Math.round(protag.exp * 0.8);
      npc.exp = Math.round(npc.exp * 0.8);
      npc.love = Math.max(10, npc.love - 35);
      this.addLog(app.pLink(npc) + "縱然百般不捨，仍點頭同意與" + app.pLink(protag) + "解除道侶契約，反噬令兩人皆損耗了兩成靈氣。", {
        aboutProtag: true, highlight: "danger", personIds: [0, npc.id]
      });
      this.emit("tick", w);
    },

    // --- Breakthrough, Yang Upgrades, Items, Revive/Lifespan, Offline Shop ---

    // Two-stage Major Realm Tribulation Ceremony (Nine-Heavens Thunder + Heart-Demon Illusion)
    startMajorTribulation: function (guardianId) {
      var w = this.world;
      var p = w && w.protagonist;
      if (!p || !p.live || p.levelL >= 9) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("引動九霄渡劫儀式", w));
        return false;
      }
      var maxExp = this.getMaxExp(p);
      if (p.exp < maxExp) {
        this.emit("toast", "修為靈氣尚未圓滿，暫不可啟動大境界渡劫儀式！");
        return false;
      }
      var isMajor = (p.levelL === 0 && p.levelS >= 9) || (p.levelL > 0 && p.levelS >= 3);
      if (!isMajor) {
        return this.attemptBreakthrough(p, guardianId);
      }
      var qCheckT = this.getRealmQuestStatus(p.levelL);
      if (!qCheckT.allDone) {
        var missT = qCheckT.tasks.find(function (x) { return !x.done; });
        this.emit("toast", "大境界破關前須先完成「" + qCheckT.realmName + "」（尚缺：" + (missT ? missT.title : "必做試煉") + "）！");
        return false;
      }
      var nextRealm = app.REALMS[clamp(p.levelL + 1, 0, 9)];
      var targetRealmName = nextRealm ? nextRealm.name : "飛升";
      // Pick highest-love known companion for Stage 2 Heart-Demon illusion
      var lovers = [];
      for (var k in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
        var np = w.persons[k];
        if (np.known && np.age >= 16 && !this.isBloodKin(p, np) && np.love >= 20) lovers.push(np);
      }
      lovers.sort(function (a, b) {
        var sa = (a.partnerId === 0 ? 50 : 0) + a.love;
        var sb = (b.partnerId === 0 ? 50 : 0) + b.love;
        return sb - sa;
      });
      var lover = lovers[0] || null;
      var loverName = lover ? lover.name : "昔日心上人";

      var s1List = app.TRIBULATION_STAGE1 || [];
      var s2List = app.TRIBULATION_STAGE2 || [];
      this.queueModal({
        type: "choices",
        title: "大境界渡劫 · 第一重：九霄天雷考驗",
        body: "蒼穹劫雲壓頂，紫電翻騰如龍！你正準備衝擊「" + targetRealmName + "」大境界（基礎成功率 " + this.getBreakthroughRate(p) + "%，致死風險 " + this.getDeathRate(p) + "%）。第一道九霄神雷轟然劈落，你決定如何應劫？",
        choices: s1List.map(function (c, i1) { return { label: c.label, desc: c.desc, idx: i1 }; }),
        onChoice: function (picked1) {
          var idx1 = typeof picked1 === "number" ? picked1 : (picked1 && picked1.idx !== undefined ? picked1.idx : 0);
          var c1 = s1List[idx1] || s1List[0];
          Engine.queueModal({
            type: "choices",
            title: "大境界渡劫 · 第二重：紅塵心魔幻象",
            body: c1.note + "\n\n天雷方歇，濃郁心魔黑霧悄然湧入識海——幻霧之中，「" + loverName + "」眼眶微紅地向你伸出手，柔聲央求你放棄這孤獨殘酷的長生大道，永遠留在幻境與他朝夕相守。面對這道直擊道心的紅塵心魔，你將如何破局？",
            choices: s2List.map(function (c, i2) { return { label: c.label, desc: c.desc, idx: i2 }; }),
            onChoice: function (picked2) {
              var idx2 = typeof picked2 === "number" ? picked2 : (picked2 && picked2.idx !== undefined ? picked2.idx : 0);
              var c2 = s2List[idx2] || s2List[0];
              var c2Note = c2.note.replace(/\{LOVER\}/g, loverName);
              Engine.attemptBreakthrough(p, guardianId, {
                rateAdd: (c1.rateAdd || 0) + (c2.rateAdd || 0),
                deathSub: (c1.deathSub || 0) + (c2.deathSub || 0),
                fromCeremony: true,
                stage1Note: c1.note,
                stage2Note: c2Note,
                loverName: loverName,
                loverId: lover ? lover.id : null
              });
            }
          });
        }
      });
      return true;
    },

    // --- v19 Realm-Tiered Mandatory Breakthrough Quests (境界必做破境試煉) ---

    getRealmQuestStatus: function (levelL) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag) return { realmName: "", tasks: [], allDone: true, doneCount: 0, totalCount: 0 };
      var lv = levelL !== undefined ? levelL : protag.levelL;
      var cfg = app.REALM_QUESTS && app.REALM_QUESTS[lv];
      if (!cfg) return { realmName: "仙途圓滿", tasks: [], allDone: true, doneCount: 0, totalCount: 0 };
      if (!w.claimedRealmQuests) w.claimedRealmQuests = {};

      var allNpcs = this.getAllPersons().filter(function (x) { return !x.isProtagonist; });
      var knownNpcs = allNpcs.filter(function (x) { return x.known; });
      var knownCount = knownNpcs.length;
      var maxLove = 0;
      var closeBonds = 0;
      for (var i = 0; i < knownNpcs.length; i++) {
        var lvVal = knownNpcs[i].love || 0;
        if (lvVal > maxLove) maxLove = lvVal;
        if (lvVal >= 80 && !this.isMarriedToOther(knownNpcs[i])) closeBonds++;
      }
      var maxSkill = Math.max((w.skills && w.skills.skill0) || 1, (w.skills && w.skills.skill1) || 1, (w.skills && w.skills.skill2) || 1);
      var ab = w.abode || {};
      var maxAbodeLv = Math.max(ab.spiritVeinLv || 1, ab.gardenLv || 1, ab.furnaceLv || 1, ab.jadeBedLv || 1, ab.hotSpringLv || 1, ab.studyPavilionLv || 1);
      var abodeTotalLv = (ab.spiritVeinLv || 1) + (ab.gardenLv || 1) + (ab.furnaceLv || 1) + (ab.jadeBedLv || 1) + (ab.hotSpringLv || 1) + (ab.studyPavilionLv || 1);
      var oreKinds = 0;
      for (var o = 0; o < 8; o++) { if ((w.ores && w.ores[o]) > 0) oreKinds++; }
      var equippedCount = 0;
      if (protag.equipped) {
        for (var ek in protag.equipped) { if (protag.equipped[ek]) equippedCount++; }
      }
      var bestSectTier = 0;
      if (this.getSectAffinity && app.SECT_LIST) {
        for (var si = 0; si < app.SECT_LIST.length; si++) {
          var st = this.getSectAffinity(app.SECT_LIST[si], w);
          if (st && st.tier > bestSectTier) bestSectTier = st.tier;
        }
      }
      var rep = w.reputation || {};
      var maxRep = Math.max(rep.righteous || 0, rep.demonic || 0, rep.allure || 0);
      var maxAtk = this.getMaxAtk(protag, w);

      var isRogueProtag = (protag.fami === 9);
      var evalMetric = function (m, target) {
        var expCnt = (w.stats && w.stats.expeditionCount) || 0;
        var stCnt = (w.stats && w.stats.sectTaskCount) || 0;
        var btyCnt = (w.stats && w.stats.bountyCount) || 0;
        // Rogue cultivators (fami === 9) cannot accept Sect Tasks, so Kyushu Monthly Bounties count toward the same breakthrough trial!
        var effTaskCnt = isRogueProtag ? (stCnt + btyCnt) : stCnt;
        var tFloor = w.towerFloorCleared || 0;
        var dCnt = (w.stats && w.stats.dualCount) || 0;
        if (m === "expeditionCount") return { cur: expCnt, target: target, done: expCnt >= target };
        if (m === "sectTaskCount") return { cur: effTaskCnt, target: target, done: effTaskCnt >= target };
        if (m === "dualCount") return { cur: dCnt, target: target, done: dCnt >= target };
        if (m === "meetAndJourney0") { var okM0 = knownCount >= 3 && (w.journeyCount || 0) >= 2; return { cur: okM0 ? 1 : 0, target: 1, done: okM0 }; }
        if (m === "expAndTower1") { var okET1 = expCnt >= 2 && tFloor >= 1; return { cur: okET1 ? 1 : 0, target: 1, done: okET1 }; }
        if (m === "bondOrAbode1") { var okBA1 = maxLove >= 50 || maxAbodeLv >= 2; return { cur: okBA1 ? 1 : 0, target: 1, done: okBA1 }; }
        if (m === "expAndTower2") { var okET2 = expCnt >= 4 && tFloor >= 2; return { cur: okET2 ? 1 : 0, target: 1, done: okET2 }; }
        if (m === "expAndTower3") { var okET3 = expCnt >= 6 && tFloor >= 3; return { cur: okET3 ? 1 : 0, target: 1, done: okET3 }; }
        if (m === "loveAndAbode3") { var okLA3 = maxLove >= 75 && abodeTotalLv >= 9; return { cur: okLA3 ? 1 : 0, target: 1, done: okLA3 }; }
        if (m === "expAndTower4") { var okET4 = expCnt >= 8 && tFloor >= 4; return { cur: okET4 ? 1 : 0, target: 1, done: okET4 }; }
        if (m === "sectTaskOrJob4") { var okSJ4 = effTaskCnt >= 10 || (protag.job || 0) >= 1; return { cur: okSJ4 ? 1 : 0, target: 1, done: okSJ4 }; }
        if (m === "equipAndKnown4") { var okEK4 = equippedCount >= 3 && knownCount >= 10; return { cur: okEK4 ? 1 : 0, target: 1, done: okEK4 }; }
        if (m === "expAndTower5") { var okET5 = expCnt >= 10 && tFloor >= 5; return { cur: okET5 ? 1 : 0, target: 1, done: okET5 }; }
        if (m === "repAndAbode5") { var okRA5 = maxRep >= 45 && abodeTotalLv >= 12; return { cur: okRA5 ? 1 : 0, target: 1, done: okRA5 }; }
        if (m === "expAndTower6") { var okET6 = expCnt >= 12 && tFloor >= 6; return { cur: okET6 ? 1 : 0, target: 1, done: okET6 }; }
        if (m === "calmAndDual6") { var okCD6 = (w.heartDemon || 0) <= 50 && !(protag.meridianInjuryDays > 0) && dCnt >= 6; return { cur: okCD6 ? 1 : 0, target: 1, done: okCD6 }; }
        if (m === "expAndTower7") { var okET7 = expCnt >= 15 && tFloor >= 7; return { cur: okET7 ? 1 : 0, target: 1, done: okET7 }; }
        if (m === "topBond7") { var okB7 = protag.partnerId !== null || (protag.concubineIds || []).length >= 1 || (w.sword && w.sword.spiritId !== null) || (w.egg && w.egg.petId !== null) || maxLove >= 90; return { cur: okB7 ? 1 : 0, target: 1, done: okB7 }; }
        if (m === "expAndTower8") { var okET8 = expCnt >= 18 && tFloor >= 8; return { cur: okET8 ? 1 : 0, target: 1, done: okET8 }; }
        if (m === "ascendBody8") { var ok8 = (w.heartDemon || 0) < 45 && protag.atk >= maxAtk * 0.8 && knownCount >= 16; return { cur: ok8 ? 1 : 0, target: 1, done: ok8 }; }
        return { cur: 0, target: target, done: false };
      };

      var doneCount = 0;
      var tasks = cfg.tasks.map(function (t) {
        var st = evalMetric(t.metric, t.target);
        var claimed = !!w.claimedRealmQuests[t.id];
        if (st.done || claimed) doneCount++;
        var dispTitle = t.title;
        if (isRogueProtag && (t.metric === "sectTaskCount" || t.metric === "sectTaskOrJob4")) {
          dispTitle = dispTitle.replace("宗門任務堂", "歷練→懸賞板").replace("宗門任務", "九州懸賞／宗門任務");
        }
        return {
          id: t.id,
          title: dispTitle,
          cur: Math.min(st.cur, st.target),
          target: st.target,
          done: st.done || claimed,
          claimed: claimed,
          rewardText: t.rewardText,
          reward: t.reward
        };
      });
      return {
        realmName: cfg.realmName,
        tasks: tasks,
        doneCount: doneCount,
        totalCount: tasks.length,
        allDone: doneCount >= tasks.length
      };
    },

    claimRealmQuestReward: function (questId) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag) return false;
      if (!w.claimedRealmQuests) w.claimedRealmQuests = {};
      if (w.claimedRealmQuests[questId]) return false;
      var st = this.getRealmQuestStatus(protag.levelL);
      var t = st.tasks.find(function (x) { return x.id === questId; });
      if (!t || !t.done) {
        this.emit("toast", "該項境界試煉尚未達成，請繼續努力！");
        return false;
      }
      w.claimedRealmQuests[questId] = true;
      var rw = t.reward || {};
      if (rw.money) w.money += rw.money;
      if (rw.yang) w.yang += rw.yang;
      if (rw.lvup) protag.lvupBonus = (protag.lvupBonus || 0) + rw.lvup;
      if (rw.dust) w.spiritDust = (w.spiritDust || 0) + rw.dust;
      if (rw.danId !== undefined) w.dans[rw.danId] = (w.dans[rw.danId] || 0) + (rw.danQty || 1);
      this.addLog("【境界試煉達成】" + app.pLink(protag) + "完成「" + t.title + "」，領取試煉賞賜：" + t.rewardText + "！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", "試煉達成！獲得：" + t.rewardText);
      this.emit("tick", w);
      return true;
    },

    attemptBreakthrough: function (p, guardianId, extraMods) {
      var w = this.world;
      var maxExp = this.getMaxExp(p);
      if (p.exp < maxExp || p.levelL >= 9 || !p.live) return false;

      var isMajor = (p.levelL === 0 && p.levelS >= 9) || (p.levelL > 0 && p.levelS >= 3);
      if (p.isProtagonist && isMajor) {
        if (this.isProtagRestricted(w)) {
          this.emit("toast", this.getProtagRestrictedMsg("衝擊大境界渡劫破關", w));
          return false;
        }
        var qStatus = this.getRealmQuestStatus(p.levelL);
        if (!qStatus.allDone) {
          var firstTodo = qStatus.tasks.find(function (x) { return !x.done; });
          this.emit("toast", "大境界破關前須先完成「" + qStatus.realmName + "」（尚缺：" + (firstTodo ? firstTodo.title : "必做試煉") + "）！");
          return false;
        }
      }
      var rate = this.getBreakthroughRate(p);
      var deathRate = this.getDeathRate(p);
      var guardian = null;
      if (p.isProtagonist && guardianId) {
        var gCand = this.getPerson(guardianId);
        if (gCand && gCand.live && !gCand.fly && gCand.known && gCand.love >= 65 &&
            !this.isNpcAbducted(gCand) && !gCand.isCauldron && !this.isPostpartum(gCand) &&
            (gCand.levelL >= Math.max(0, p.levelL - 1) || gCand.specialType)) {
          guardian = gCand;
          var gRateBonus = (guardian.levelL > p.levelL) ? 18 : 12;
          rate = clamp(rate + gRateBonus, 1, 100);
          deathRate = Math.round(deathRate * 0.5 * 10) / 10;
        }
      }
      if (extraMods) {
        if (extraMods.rateAdd) rate = clamp(rate + extraMods.rateAdd, 1, 100);
        if (extraMods.deathSub) deathRate = clamp(Math.round((deathRate - extraMods.deathSub) * 10) / 10, 0, 95);
      }
      var success = Math.random() * 100 < rate;

      if (success) {
        p.exp = 0;
        p.lvupBonus = 0;
        p.fuBonus = 0;
        if (isMajor) {
          p.levelL++;
          p.levelS = 0;
        } else {
          p.levelS++;
        }
        p.atk = this.getMaxAtk(p, w);
        p.exp1 = this.getMaxExp1(p);
        if (guardian) {
          guardian.love = clamp(guardian.love + 8, 0, 100);
          this.addLog("【護法渡劫成功】" + app.pLink(guardian) + "親自撐開護體法陣替" + app.pLink(p) + "擋去大半劫雷，助你圓滿踏入「" + app.getRealmText(p.levelL, p.levelS) + "」（好感 +8）！", {
            aboutProtag: true, highlight: "pink", personIds: [0, guardian.id]
          });
          this.addMemory({
            type: "milestone",
            title: "並肩渡劫 · " + guardian.name + "護法破境",
            subtitle: "攜手破關踏入「" + app.getRealmText(p.levelL, p.levelS) + "」",
            paragraphs: ["九霄雷雲翻滾壓頂之際，" + guardian.name + "毫不猶豫立於你的陣眼之外，以一身深厚靈力撐開璀璨劍幕替你分擔天威。劫雲散盡、金光垂落，你成功踏入「" + app.getRealmText(p.levelL, p.levelS) + "」，回首望見他衣衫微焦卻溫柔微笑的眉眼，只覺仙途漫漫唯此人最值託付。"],
            results: ["在 " + guardian.name + " 護法下圓滿破境", "雙方情誼更深（好感 +8）"],
            personIds: [0, guardian.id]
          });
        }

        if (extraMods && extraMods.fromCeremony && p.isProtagonist) {
          this.addLog("【九霄渡劫圓滿】" + extraMods.stage2Note + " " + app.pLink(p) + "在雷劫與心魔雙重考驗中破繭而出，踏入「" + app.getRealmText(p.levelL, p.levelS) + "」！", {
            aboutProtag: true, highlight: "gold", personIds: extraMods.loverId ? [0, extraMods.loverId] : [0]
          });
          this.addMemory({
            type: "milestone",
            title: "九霄渡劫 · 破妄踏入" + app.getRealmText(p.levelL, p.levelS),
            subtitle: "歷經天雷淬鍊與紅塵心魔（" + extraMods.loverName + "幻影）雙重考驗",
            paragraphs: [extraMods.stage1Note, extraMods.stage2Note, "劫雲盡散，萬丈祥雲自九天垂落！你穩住翻騰丹田，成功踏入「" + app.getRealmText(p.levelL, p.levelS) + "」，仙途再登新高。"],
            results: ["渡劫成功率修正：" + (extraMods.rateAdd >= 0 ? "+" : "") + extraMods.rateAdd + "%", "成功踏入「" + app.getRealmText(p.levelL, p.levelS) + "」"],
            personIds: extraMods.loverId ? [0, extraMods.loverId] : [0]
          });
        }

        // Protagonist seniority / rank unlock hint (formal sects promote via Sect Task Hall contributions; rogues advance seniority 0->1->2 naturally, never job=3)
        if (p.isProtagonist) {
          if (p.fami === 9) {
            if (p.levelL >= 2 && p.job < 1) p.job = 1;
            if (p.levelL >= 5 && p.job < 2) p.job = 2;
          } else if (isMajor && app.SECT_RANK_PROMOTIONS) {
            var unlockP = app.SECT_RANK_PROMOTIONS.find(function (pr) { return pr.targetJob === (p.job || 0) + 1 && p.levelL >= pr.minRealm; });
            if (unlockP) {
              this.addLog("【宗門晉升資格開啟】" + app.pLink(p) + "境界已達「" + unlockP.title + "」門檻，可前往「宗門任務堂 → 職位晉升」以貢獻點榮升職銜！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
            }
          }
          this.evaluateAndUnlockEndings();
        }

        if (p.levelL >= 9) {
          p.fly = true;
          if (p.isProtagonist) {
            w.gameEnded = true;
            this.checkAchievements();
            this.savePastLifeRelic();
            this.addLog("【飛升上界】" + app.pLink(p) + "得證大道，白日飛升！", { aboutProtag: true, highlight: "gold", personIds: [0] });
            app.Audio.chime();
            var heirsAsc = this.getEligibleHeirs();
            var ascChoices = [
              { act: "immortal", label: "踏入「太虛仙域」· 續寫上界不朽傳奇", desc: "開啟上界行宮，與飛升道侶重逢雙修、接引下界摯愛並賜福凡塵血脈！" }
            ];
            if (heirsAsc.length > 0) {
              ascChoices.push({
                act: "inherit",
                label: "由成年愛子「" + heirsAsc[0].name + "」繼承下界衣缽",
                desc: "在下界續寫第 " + ((w.generation || 1) + 1) + " 代仙族傳奇"
              });
            }
            ascChoices.push({ act: "stay", label: "暫停時光 · 靜覽此世手札與族譜", desc: "自由翻閱記憶冊、成就與歷代履歷，隨時可重啟輪迴" });
            this.queueModal({
              type: "choices",
              title: "證道飛升 · 仙門大開",
              body: "恭喜 " + p.name + " 歷經紅塵萬千情緣與九重劫難，終於得證無上大道、引動九天仙光白日飛升！\n此刻上界「太虛仙域」已為你敞開仙門，請抉擇你的終盤仙途去向：",
              choices: ascChoices,
              onChoice: function (picked) {
                var act = (picked && picked.act) ? picked.act : (picked === 0 ? "immortal" : (heirsAsc.length > 0 && picked === 1 ? "inherit" : "stay"));
                if (act === "immortal") {
                  Engine.enterImmortalRealm();
                } else if (act === "inherit" && heirsAsc.length > 0) {
                  Engine.inheritAsChild(heirsAsc[0].id);
                } else {
                  w.gameEnded = true;
                }
              }
            });
          } else {
            // High-love free NPC might suppress realm to stay with protagonist!
            if (p.love >= 90 && !this.isNpcAbducted(p) && !p.isCauldron && Math.random() < 0.45) {
              p.fly = false;
              p.levelL = 8;
              p.levelS = 3;
              p.exp = Math.round(this.getMaxExp(p) * 0.5);
              this.addLog(app.pLink(p) + "本已可引動接引金光飛升，但貪戀與" + app.pLink(w.protagonist) + "相伴的歲月，竟強行壓制修為留在下界！", {
                aboutProtag: true, highlight: "pink", personIds: [0, p.id]
              });
            } else {
              p.abductedBy = null;
              p.longTermCaptive = false;
              p.isCauldron = false;
              if (w.activeRescues) w.activeRescues = w.activeRescues.filter(function (r) { return r.victimId !== p.id && r.captorId !== p.id; });
              if (this.resolveAbductionSlips) this.resolveAbductionSlips(p.id, "【破界飛升 · 已結案】" + p.name + "已引動接引仙光飛升上界，脫離凡塵危困。");
              this.addLog(app.pLink(p) + "引動仙界金光，成功飛升上界！", {
                aboutProtag: p.starred || p.partnerId === 0, highlight: "gold", personIds: [p.id]
              });
              // Ascended master leaves behind a blessing legacy for close acquaintances / master / disciples
              var isCloseAsc = p.love >= 60 || p.masterId === 0 ||
                (p.discipleIds && p.discipleIds.indexOf(0) !== -1) ||
                p.partnerId === 0 || p.isConsortOfProtag ||
                (p.parents && p.parents.indexOf(0) !== -1);
              if (isCloseAsc) {
                var legGold = 1200;
                var legEq = app.createRandomEquipment(clamp(w.protagonist.levelL + 2, 4, 7));
                w.money += legGold;
                w.equips.push(legEq);
                w.protagonist.lvupBonus += 8;
                this.addLog(
                  "【大能飛升遺澤】" + app.pLink(p) + "羽化飛升前感念與" + app.pLink(w.protagonist) +
                  "塵世深情，隔空傳下飛升仙光與隨身遺寶：獲得 " + legGold + " 靈石、" +
                  app.EQUIP_GRADES[legEq.grade].name + "法寶「" + legEq.name + "」且突破率 +8%！",
                  { aboutProtag: true, highlight: "gold", personIds: [0, p.id] }
                );
                this.addMemory({
                  type: "milestone",
                  title: "飛升遺澤 · " + p.name + "羽化賜福",
                  subtitle: "仙凡雖隔，舊情長存",
                  paragraphs: ["九霄仙門大開，接引金光漫天垂落。" + p.name + "踏雲回首望了你最後一眼，袖袍輕拂將一道凝鍊畢生感悟的仙光與隨身法寶「" + legEq.name + "」留贈予你，期許來日上界重逢。"],
                  results: ["靈石 +" + legGold, "獲贈法寶「" + legEq.name + "」", "突破機率 +8%"],
                  personIds: [0, p.id]
                });
                app.Audio.chime();
              }
              this.cleanupMasterDiscipleOnExit(p, "ascend");
              this.handleSectSuccession(p);
            }
          }
        } else if (p.isProtagonist || p.starred || isMajor) {
          this.addLog(app.pLink(p) + "靈台清明，成功突破至「" + app.getRealmText(p.levelL, p.levelS) + "」！", {
            aboutProtag: p.isProtagonist || p.starred, highlight: p.isProtagonist ? "gold" : null, personIds: [p.id]
          });
          if (p.isProtagonist) app.Audio.chime();
        }
        this.emit("tick", w);
        return true;
      } else {
        // Breakthrough failed (heavier penalty on major realm bottlenecks)
        p.exp = Math.round(maxExp * (isMajor ? 0.25 : 0.40));
        p.atk = Math.max(1, Math.round(p.atk * (isMajor ? 0.55 : 0.72)));
        if (isMajor && deathRate > 0 && Math.random() * 100 < deathRate) {
          // Tribulation lethal hit! Check if high-love friend shields them!
          var savior = null;
          if (p.isProtagonist) {
            var lovers = this.getStarredPersons().filter(function (x) { return x.live && !x.fly && x.love >= 95 && x.levelL >= p.levelL - 1; });
            if (lovers.length > 0 && Math.random() < 0.5) savior = pick(lovers);
          }
          if (savior) {
            savior.atk = Math.max(1, Math.round(savior.atk * 0.2));
            this.addLog(app.pLink(p) + "渡劫險遭雷劈魂散，關鍵時刻" + app.pLink(savior) + "飛身擋在身前，以一身修為硬生生替其扛下天劫！", {
              aboutProtag: true, highlight: "pink", personIds: [0, savior.id]
            });
            return false;
          }
          if (p.tags.indexOf(12) !== -1) { // 重生 trait prevents random death
            this.addLog(app.pLink(p) + "渡劫失敗險些身隕，幸憑宿世記憶保住一命，重傷退場。", { aboutProtag: p.isProtagonist, personIds: [p.id] });
            return false;
          }
          p.live = false;
          this.addLog(app.pLink(p) + "渡劫失敗，天雷落下，不幸隕落……", {
            aboutProtag: p.isProtagonist || p.starred, highlight: "danger", personIds: [p.id]
          });
          if (p.isProtagonist) {
            if (w.dans[12] > 0) {
              this.queueModal({
                type: "confirm",
                title: "渡劫隕落",
                body: "你在天劫中不幸隕落！是否立即消耗 1 枚「九轉還魂丹」起死回生？（持有：" + w.dans[12] + " 枚）",
                yesText: "服用九轉還魂丹復活",
                noText: "接受結局",
                onYes: function () {
                  w.dans[12]--;
                  p.live = true;
                  p.atk = Engine.getMaxAtk(p, w);
                  Engine.addLog(app.pLink(p) + "服下九轉還魂丹，於劫灰中重塑金身復活！", { aboutProtag: true, highlight: "gold", personIds: [0] });
                },
                onNo: function () { w.gameEnded = true; }
              });
            } else {
              w.gameEnded = true;
            }
          } else {
            this.handleSectSuccession(p);
          }
        } else {
          if (p.isProtagonist) {
            this.addLog(app.pLink(p) + "突破「" + app.getRealmText(p.levelL, p.levelS) + "」失敗，氣血翻湧受了些輕傷。", {
              aboutProtag: true, highlight: "danger", personIds: [0]
            });
            app.Audio.alert();
          }
        }
        this.emit("tick", w);
        return false;
      }
    },

    useYang: function (kind) {
      var w = this.world;
      var protag = w.protagonist;
      if (kind === "lvup") {
        if (this.getBreakthroughRate(protag) >= 100) {
          this.emit("toast", "突破機率已達 100%，無需再提升。");
          return false;
        }
        var lvCost = this.getYangLvupCost(protag);
        if (w.yang < lvCost) {
          this.emit("toast", "境界越高破境越難！當前提升突破率需消耗 " + lvCost + " 點陽氣（目前持有 " + w.yang + " 點）。");
          return false;
        }
        w.yang -= lvCost;
        protag.lvupBonus += 5;
        this.emit("toast", "消耗 " + lvCost + " 點陽氣，突破機率 +5%！");
      } else {
        if (w.yang < 1) {
          this.emit("toast", "未持有足夠的陽氣！可透過與尚未破身的男修雙修獲取元陽。");
          return false;
        }
        if (kind === "age") {
          w.yang--;
          protag.ageBonus += 100;
          this.emit("toast", "消耗 1 點陽氣，壽元增加 100 年！");
        } else if (kind === "skill0" || kind === "skill1" || kind === "skill2") {
          if (w.skills[kind] >= 99) {
            this.emit("toast", "該功法已修至滿級 99 級！");
            return false;
          }
          w.yang--;
          w.skills[kind]++;
          if (kind === "skill1") protag.atk = this.getMaxAtk(protag, w);
          var skObj = app.SKILLS[kind === "skill0" ? 0 : (kind === "skill1" ? 1 : 2)];
          this.emit("toast", "消耗 1 點陽氣，《" + skObj.name + "》升至 Lv." + w.skills[kind] + "！");
        }
      }
      app.Audio.chime();
      this.emit("tick", w);
      return true;
    },

    useItemSelf: function (category, idx) {
      var w = this.world;
      var protag = w.protagonist;
      if (category === "dan") {
        if (w.dans[idx] <= 0) return;
        var dan = app.DANS[idx];
        if (dan.type === "heal") {
          var maxA = this.getMaxAtk(protag, w);
          if (protag.atk >= maxA && !(protag.meridianInjuryDays > 0)) { this.emit("toast", "武力已滿且無暗傷，無需服用還春丹。"); return; }
          w.dans[idx]--;
          protag.atk = Math.min(maxA, protag.atk + Math.max(50, Math.round(maxA * 0.25)));
          var curedM = protag.meridianInjuryDays > 0;
          protag.meridianInjuryDays = 0;
          this.emit("toast", curedM ? "服用還春丹，傷勢恢復且經脈暗傷痊癒！" : "服用還春丹，傷勢恢復！");
        } else if (dan.type === "lvup") {
          if (protag.levelL > dan.targetLv) { this.emit("toast", "此丹僅適用於 " + app.REALMS[dan.targetLv].name + " 期及之前。"); return; }
          if (this.getBreakthroughRate(protag) >= 100) { this.emit("toast", "突破機率已滿，無需服藥。"); return; }
          w.dans[idx]--;
          protag.lvupBonus += dan.bonus;
          this.emit("toast", "服用" + dan.name + "，突破機率 +" + dan.bonus + "%！");
        } else if (dan.type === "wash") {
          if (protag.linggen <= 3) { this.emit("toast", "已是單靈根或天靈根，無需洗髓。"); return; }
          w.dans[idx]--;
          protag.linggen--;
          if (protag.lgElements.length > 1) protag.lgElements.pop();
          this.addLog(app.pLink(protag) + "服用洗髓丹伐毛洗髓，蛻變為「" + this.getLinggenText(protag) + "」！", { aboutProtag: true, highlight: "gold", personIds: [0] });
        } else if (dan.type === "fu") {
          if (this.getDeathRate(protag) <= 0) { this.emit("toast", "目前無渡劫死亡風險，可留待渡劫時使用。"); return; }
          w.dans[idx]--;
          protag.fuBonus += dan.bonus;
          this.emit("toast", "啟用辟雷符，渡劫死亡率 -" + dan.bonus + "%！");
        } else if (dan.type === "lifespan") {
          w.dans[idx]--;
          protag.ageBonus += 100;
          this.emit("toast", "服用仙靈延壽丹，壽元 +100 年！");
        } else if (dan.type === "prenatal") {
          if (!protag.pregnant) { this.emit("toast", "目前未有身孕，可留待懷孕時服用或贈予有孕道侶。"); return; }
          w.dans[idx]--;
          protag.pregnant.days = Math.min(protag.pregnant.totalDays - 1, protag.pregnant.days + 60);
          protag.pregnant.prenatalBoost = (protag.pregnant.prenatalBoost || 0) + 1;
          this.emit("toast", "服用安胎靈丹，孕期縮短 60 日且胎兒靈根資質大幅提升！");
        } else if (dan.type === "fertility") {
          w.dans[idx]--;
          protag.fertilityBuff = (protag.fertilityBuff || 0) + dan.bonus;
          this.emit("toast", "點燃送子靈香！接下來 3 次親密內射受孕率提升至 45%！");
        } else if (dan.type === "contraceptive") {
          if (protag.pregnant) { this.emit("toast", "你目前已有身孕在身，無需再飲用避子靈茶。"); return; }
          w.dans[idx]--;
          protag.contraceptiveBuff = (protag.contraceptiveBuff || 0) + dan.bonus;
          this.emit("toast", "飲下避子靈茶！接下來 3 次被內射暫不受孕。");
        } else {
          this.emit("toast", "九轉還魂丹請在隕落人物的個人資訊頁面使用。");
          return;
        }
      } else if (category === "herb") {
        if (w.herbs[idx] <= 0) return;
        var maxExpH = this.getMaxExp(protag);
        if (protag.exp >= maxExpH) { this.emit("toast", "當前境界靈氣已圓滿，請先突破再服用靈草以免浪費。"); return; }
        var herb = app.HERBS[idx];
        w.herbs[idx]--;
        protag.exp = Math.min(maxExpH, protag.exp + herb.expGain);
        this.emit("toast", "服用「" + herb.name + "」，獲得靈氣 +" + app.formatNum(herb.expGain) + "！");
      } else if (category === "equip") {
        var eq = w.equips[idx];
        if (!eq) return;
        var oldMaxEq = Math.max(1, this.getMaxAtk(protag, w));
        var atkRatioEq = clamp((protag.atk || oldMaxEq) / oldMaxEq, 0, 1);
        var old = protag.equipped[eq.slot];
        w.equips.splice(idx, 1);
        if (old) w.equips.push(old);
        protag.equipped[eq.slot] = eq;
        var newMaxEq = this.getMaxAtk(protag, w);
        protag.atk = atkRatioEq >= 0.999 ? newMaxEq : clamp(Math.round(newMaxEq * atkRatioEq), 1, newMaxEq);
        this.emit("toast", "已穿戴法寶「" + eq.name + "」！") ;
      }
      app.Audio.chime();
      this.emit("tick", w);
    },

    unequipSelf: function (slot) {
      var w = this.world;
      var eq = w.protagonist.equipped[slot];
      if (!eq) return;
      var oldMaxU = Math.max(1, this.getMaxAtk(w.protagonist, w));
      var atkRatioU = clamp((w.protagonist.atk || oldMaxU) / oldMaxU, 0, 1);
      w.protagonist.equipped[slot] = null;
      w.equips.push(eq);
      var newMaxU = this.getMaxAtk(w.protagonist, w);
      w.protagonist.atk = atkRatioU >= 0.999 ? newMaxU : clamp(Math.round(newMaxU * atkRatioU), 1, newMaxU);
      this.emit("tick", w);
    },

    sellEquip: function (idx) {
      var w = this.world;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("前往坊市變賣法寶", w));
        return;
      }
      var eq = w.equips[idx];
      if (!eq) return;
      var val = Math.round(eq.price * 0.6);
      w.equips.splice(idx, 1);
      w.money += val;
      this.emit("toast", "以 " + val + " 靈石售出「" + eq.name + "」。");
      this.emit("tick", w);
    },

    reviveOrExtendNpc: function (npcId, kind) {
      var w = this.world;
      var npc = this.getPerson(npcId);
      if (!npc) return;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("外出施丹救人延壽", w));
        return;
      }
      if (kind === "revive") {
        if (npc.live) { this.emit("toast", npc.name + " 尚在人世，無需服用九轉還魂丹。"); return; }
        if (w.dans[12] <= 0) { this.emit("toast", "未持有九轉還魂丹，可前往離線商店兌換。"); return; }
        w.dans[12]--;
        npc.live = true;
        npc.abductedBy = null;
        npc.longTermCaptive = false;
        npc.isCauldron = false;
        npc.cauldronOwnerId = null;
        if (!this.isAbodePermanentResident(npc, w)) npc.locFami = npc.fami;
        if (npc.age >= this.getMaxAge(npc)) npc.ageBonus += 50;
        npc.atk = this.getMaxAtk(npc, w);
        npc.love = clamp(npc.love + 35, 0, 100);
        this.addLog(app.pLink(w.protagonist) + "以九轉還魂丹將" + app.pLink(npc) + "自鬼門關喚回，" + app.pLink(npc) + "睜眼看見你的剎那淚濕眼眶，緊緊將你擁入懷中。", {
          aboutProtag: true, highlight: "gold", personIds: [0, npc.id]
        });
      } else if (kind === "lifespan") {
        if (this.isNpcAbducted(npc)) { this.emit("toast", npc.name + " 正遭擄走囚禁，請先破陣營救方可賜藥！"); return; }
        if (w.dans[13] <= 0) { this.emit("toast", "未持有仙靈延壽丹，可前往離線商店兌換。"); return; }
        w.dans[13]--;
        npc.ageBonus += 100;
        if (!npc.live) {
          npc.live = true;
          npc.atk = this.getMaxAtk(npc, w);
        }
        npc.love = clamp(npc.love + 25, 0, 100);
        this.addLog(app.pLink(w.protagonist) + "賜予" + app.pLink(npc) + "仙靈延壽丹，為其增添百年壽元！", {
          aboutProtag: true, highlight: "gold", personIds: [0, npc.id]
        });
      }
      app.Audio.chime();
      this.emit("tick", w);
    },

    getShopPrice: function (basePrice) {
      var disc = this.getSectPerkVal(8) / 100; // Noble Clan affinity shop discount
      return Math.max(1, Math.round(basePrice * (1 - disc)));
    },

    buyFromShop: function (category, idx, useYang) {
      var w = this.world;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("前往坊市採購丹藥靈材", w));
        return;
      }
      if (category === "dan") {
        var dan = app.DANS[idx];
        var dPrice = this.getShopPrice(dan.price);
        if (useYang && dan.yangPrice) {
          if (w.yang < dan.yangPrice) { this.emit("toast", "陽氣不足！"); return; }
          w.yang -= dan.yangPrice;
        } else {
          if (w.money < dPrice) { this.emit("toast", "靈石不足（折後需 " + dPrice + " 靈石）！"); return; }
          w.money -= dPrice;
        }
        w.dans[idx]++;
        this.emit("toast", "成功購入「" + dan.name + "」！");
      } else if (category === "herb") {
        var herb = app.HERBS[idx];
        var hPrice = this.getShopPrice(herb.price);
        if (w.money < hPrice) { this.emit("toast", "靈石不足！"); return; }
        w.money -= hPrice;
        w.herbs[idx]++;
        this.emit("toast", "成功購入「" + herb.name + "」！");
      } else if (category === "ore") {
        var ore = app.ORES[idx];
        var oPrice = this.getShopPrice(ore.price);
        if (w.money < oPrice) { this.emit("toast", "靈石不足！"); return; }
        w.money -= oPrice;
        w.ores[idx]++;
        this.emit("toast", "成功購入「" + ore.name + "」！");
        this.checkForgeNatalSword();
      } else if (category === "mysteryEquip") {
        var cost = this.getShopPrice(800);
        if (w.money < cost) { this.emit("toast", "靈石不足（折後需 " + cost + " 靈石）！"); return; }
        w.money -= cost;
        var eq = app.createRandomEquipment(clamp(w.protagonist.levelL + randInt(0, 2), 1, 7));
        w.equips.push(eq);
        this.emit("toast", "拍得" + app.EQUIP_GRADES[eq.grade].name + "法寶「" + eq.name + "」！");
      }
      app.Audio.click();
      this.emit("tick", w);
    },

    toggleStar: function (npcId) {
      var npc = this.getPerson(npcId);
      if (!npc || npc.isProtagonist) return;
      if (!npc.known) {
        this.emit("toast", "你與 " + npc.name + " 素昧平生，無法直接關注！請透過遊歷或前往秘境探索結識對方。");
        return;
      }
      var maxStar = (this.world.config && this.world.config.maxStarred) || 10;
      if (!npc.starred) {
        if (this.getStarredPersons().length >= maxStar) {
          this.emit("toast", "關注人數不能超過 " + maxStar + " 人（可至設定頁面擴充上限）。");
          return;
        }
        npc.starred = true;
      } else {
        npc.starred = false;
      }
      this.emit("tick", this.world);
    },

    // --- Scheduled Major World Events: Sect Tournament & Grand Auction ---

    startTournamentChain: function (rivalIds) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("登台參與天下宗門大比", w));
        return false;
      }
      if (this.isPostpartum(protag)) {
        this.emit("toast", "產後靜養保護期內暫不宜登台參加三輪死戰！");
        return false;
      }
      var ids = (rivalIds || []).filter(Boolean);
      if (ids.length === 0) {
        var pool = this.getAllPersons().filter(function (x) {
          return !x.isProtagonist && x.live && !x.fly && x.age >= 18 && !x.specialType &&
            !this.isNpcAbducted(x) && !x.isCauldron && Math.abs(x.levelL - protag.levelL) <= 1;
        }.bind(this));
        if (pool.length < 3) {
          pool = this.getAllPersons().filter(function (x) {
            return !x.isProtagonist && x.live && !x.fly && x.age >= 16 && !x.specialType &&
              !this.isNpcAbducted(x) && !x.isCauldron;
          }.bind(this));
        }
        pool.sort(function (a, b) { return a.atk - b.atk; });
        if (pool.length >= 3) {
          ids = [pool[0].id, pool[Math.floor(pool.length / 2)].id, pool[pool.length - 1].id];
        } else if (pool.length > 0) {
          ids = pool.map(function (x) { return x.id; });
        }
      }
      if (!ids.length) {
        this.emit("toast", "目前沒有合適的大比對手！");
        return false;
      }
      w.tournamentRun = { stage: 1, maxStage: ids.length, rivalIds: ids, totalPrize: 0 };
      var firstRival = this.getPerson(ids[0]);
      if (firstRival) {
        firstRival.known = true;
        this.startTacticalDuel(firstRival.id, "tournament");
      }
      return true;
    },

    triggerSectTournament: function () {
      var w = this.world;
      var protag = w.protagonist;
      if (!w || !protag || !protag.live || protag.fly || this.isProtagRestricted(w) || this.isPostpartum(protag)) return false;
      var rivalPool = this.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.age >= 18 && !x.specialType &&
          !this.isNpcAbducted(x) && !x.isCauldron && !this.isBloodKin(protag, x) && Math.abs(x.levelL - protag.levelL) <= 1;
      }.bind(this));
      if (rivalPool.length < 3) {
        rivalPool = this.getAllPersons().filter(function (x) {
          return !x.isProtagonist && x.live && !x.fly && x.age >= 16 && !x.specialType &&
            !this.isNpcAbducted(x) && !x.isCauldron && !this.isBloodKin(protag, x);
        }.bind(this));
      }
      rivalPool.sort(function (a, b) { return a.atk - b.atk; });
      var tRivals = [];
      if (rivalPool.length >= 3) {
        tRivals = [rivalPool[0], rivalPool[Math.floor(rivalPool.length / 2)], rivalPool[rivalPool.length - 1]];
      } else {
        tRivals = rivalPool.slice(0, 3);
      }
      var stageNames = tRivals.map(function (r, idx) {
        var lbl = idx === 0 ? "初賽" : (idx === 1 ? "半決賽" : "總決賽");
        return lbl + "「" + r.name + "」（" + this.getSectJobText(r) + "）";
      }.bind(this)).join(" → ");
      var activeDiscsT = this.getActiveDisciples(protag, w).filter(function (d) { return d.levelL >= 1; })
        .sort(function (a, b) { return b.atk - a.atk; });
      var champDisc = activeDiscsT.length ? activeDiscsT[0] : null;
      var tourneyChoices = [
        {
          label: "親自登台展開三輪連戰（初賽 → 半決賽 → 決賽）！",
          desc: "每勝一輪立即領獎並小幅回氣，連克三強奪得九州魁首（總獎翻倍 +10% 突破率 + 成就）",
          onPick: function () {
            Engine.startTournamentChain(tRivals.map(function (r) { return r.id; }));
          }
        },
        {
          label: "一鍵快速決賽結算",
          desc: "依雙方實力直接演武決出勝負",
          onPick: function () {
            var tier = protag.levelL;
            var score = Math.random() + (protag.atk / Math.max(1, Engine.getMaxAtk(protag, w))) * 0.4;
            if (score > 0.72) {
              var prize = Math.round(450 * (tier + 1) * (Engine.getDestinyConfig(w).lootMult || 1));
              var eq = app.createRandomEquipment(clamp(tier + 2, 2, 7));
              w.money += prize; w.equips.push(eq); protag.lvupBonus += 8;
              Engine.addLog("【宗門大比奪魁】" + app.pLink(protag) + "於會武台上力壓群雄驚艷四座，贏得 " + prize + " 靈石、" + app.EQUIP_GRADES[eq.grade].name + "法寶「" + eq.name + "」且突破率上升 8%！", { aboutProtag: true, highlight: "gold", personIds: [0] });
              var admirer = Engine.pickEncounterCandidate(w, null, true);
              if (admirer && !Engine.isBloodKin(protag, admirer) && !admirer.isCauldron && !Engine.isNpcAbducted(admirer)) {
                admirer.known = true; admirer.love = clamp(admirer.love + 18, 0, 100);
                Engine.addLog("【聞名結交】大比之後，久聞英名的" + app.pLink(admirer) + "（" + Engine.getSectJobText(admirer) + "）主動前來祝賀結交！", { aboutProtag: true, highlight: "pink", personIds: [0, admirer.id] });
              }
              app.Audio.chime();
            } else {
              var lostStake = Math.min(w.money, 150 * (tier + 1));
              w.money = Math.max(0, w.money - lostStake);
              protag.atk = Math.max(1, Math.round(protag.atk * 0.58));
              protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 12);
              Engine.addReputation("righteous", -6);
              Engine.addLog("【宗門大比落敗】" + app.pLink(protag) + "於會武台上技不如人慘敗退場，不僅押注 " + lostStake + " 靈石盡墨、身負經脈暗傷 12 日，聲譽亦受折損。", { aboutProtag: true, highlight: "danger", personIds: [0] });
            }
          }
        }
      ];
      if (champDisc) {
        var trBonus = champDisc.discipleTrack === "sword" ? 0.16 : 0;
        var artBonusD = ((champDisc.learnedArts || []).length) * 0.08;
        var dWinPct = Math.round(clamp(0.42 + (champDisc.levelL - protag.levelL) * 0.12 + trBonus + artBonusD, 0.25, 0.90) * 100);
        tourneyChoices.push({
          label: "遣座下高徒「" + champDisc.name + "」代師出征揚威！（勝率約 " + dWinPct + "%）",
          desc: "由親傳弟子（" + app.getRealmText(champDisc.levelL, champDisc.levelS) + (champDisc.discipleTrack && app.DISCIPLE_TRACKS[champDisc.discipleTrack] ? " · " + app.DISCIPLE_TRACKS[champDisc.discipleTrack].name : "") + "）代表師門登台：勝則名揚九州獲海量靈石清譽並助高徒修為暴漲！",
          onPick: function () {
            if (Math.random() * 100 < dWinPct) {
              var dPrize = Math.round(520 * (champDisc.levelL + 1));
              w.money += dPrize;
              champDisc.exp = Math.min(Engine.getMaxExp(champDisc), (champDisc.exp || 0) + Math.round(Engine.getMaxExp(champDisc) * 0.45));
              champDisc.lvupBonus = (champDisc.lvupBonus || 0) + 12;
              champDisc.love = clamp((champDisc.love || 0) + 16, 0, 100);
              protag.lvupBonus += 6;
              Engine.addReputation("righteous", 22);
              Engine.addLog("【高徒代師奪魁】" + app.pLink(champDisc) + "奉師尊" + app.pLink(protag) + "之命登台大展神威，連挑群英摘得大比桂冠！師門贏得 " + dPrize + " 靈石、主角突破 +6%、清譽 +22，高徒靈氣大進（好感 +16）！", {
                aboutProtag: true, highlight: "gold", personIds: [0, champDisc.id]
              });
              app.Audio.chime();
            } else {
              champDisc.atk = Math.max(1, Math.round(champDisc.atk * 0.65));
              champDisc.love = clamp((champDisc.love || 0) + 6, 0, 100);
              Engine.addLog("【代師出征惜敗】高徒" + app.pLink(champDisc) + "於大比擂台奮戰至力竭惜敗退場，歸來跪請師尊責罰，經你溫言撫慰後反更添奮發之志（好感 +6）。", {
                aboutProtag: true, highlight: "danger", personIds: [0, champDisc.id]
              });
              app.Audio.alert();
            }
          }
        });
      }
      tourneyChoices.push({
        label: "台下靜觀天下天驕切磋",
        desc: "免去戰損，安穩收穫靈氣精進",
        onPick: function () {
          protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.08));
          Engine.addLog(app.pLink(protag) + "在台下靜觀天下天驕切磋，頗有心得，靈氣小幅精進。", { aboutProtag: true, personIds: [0] });
        }
      });
      this.queueModal({
        type: "choices",
        title: "天下宗門大比 · 三輪實戰演武",
        body: "三年一度的修仙界宗門會武於凌霄廣場盛大開啟！各宗俊傑雲集，連戰三輪奪冠將贏得巨額靈石、高階法寶與「九州魁首」榮耀。\n主角當前武力：" + app.formatNum(protag.atk) + (stageNames ? "\n本屆賽程：" + stageNames : "") + "\n請選擇應戰方式：",
        choices: tourneyChoices,
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
      });
      return true;
    },

    triggerGrandAuction: function () {
      return this.startLiveAuction();
    },

    // --- 10-Sect Exclusive Festivals, Inter-Sect Diplomacy, Acquaintance Intros, Sect Authority & Heir Adventures ---

    triggerSectFestival: function (forceSectId) {
      var w = this.world;
      var protag = w.protagonist;
      if (!w || !protag || !protag.live || protag.fly) return null;

      var fid = (forceSectId !== undefined && forceSectId !== null) ? forceSectId : null;
      if (fid === null) {
        var eligible = [];
        if (app.SECT_FESTIVALS && app.SECT_FESTIVALS[protag.fami]) eligible.push(protag.fami);
        for (var si = 0; si < app.SECT_LIST.length; si++) {
          var sId = app.SECT_LIST[si];
          if (eligible.indexOf(sId) === -1 && this.getSectAffinity(sId, w).tier >= 1) {
            eligible.push(sId);
          }
        }
        if (eligible.length === 0) eligible.push(w.expelledFromHehuan ? 9 : 0);
        fid = pick(eligible);
      }

      var fest = app.SECT_FESTIVALS && app.SECT_FESTIVALS[fid];
      if (!fest) return null;
      var sectName = app.SECTS[fid] ? app.SECTS[fid].name : "仙門";
      var pn = app.pLink(protag);
      var curDay = this.getTotalDays(w);

      this.queueModal({
        type: "choices",
        title: "宗門盛會 · " + fest.name,
        body: "時逢良辰，你收到來自「" + sectName + "」的燙金請柬！\n" + fest.desc + "\n你決定如何參與這場難得的仙門盛會：",
        choices: [
          {
            label: "登台參與盛會核心試煉奪魁（" + fest.rewardTag + "）",
            desc: "依自身境界與氣運爭鋒奪魁（若實力不濟落敗將損耗靈石與聲譽）",
            onPick: function () {
              var resLines = [];
              var tier = protag.levelL;
              var festWinRate = clamp(0.54 + tier * 0.05 + (protag.atk / Math.max(1, Engine.getMaxAtk(protag, w))) * 0.16, 0.42, 0.88);
              if (Math.random() >= festWinRate) {
                var fLoss = Math.min(w.money, 140 * (tier + 1));
                w.money = Math.max(0, w.money - fLoss);
                protag.atk = Math.max(1, Math.round(protag.atk * 0.78));
                Engine.addReputation("righteous", -5);
                Engine.addLog("【盛會試煉折戟】" + pn + "於「" + fest.name + "」登台比拼卻失手落敗，白損籌備靈石 " + fLoss + "、清譽 -5 並掛了輕傷。", {
                  aboutProtag: true, highlight: "danger", personIds: [0]
                });
                app.Audio.alert();
                return;
              }
              if (fest.rewardType === "allure") {
                var gA = 250 * (tier + 1);
                w.money += gA; w.dans[15]++; protag.lvupBonus += 4;
                Engine.addReputation("allure", 10);
                resLines.push("靈石 +" + gA + "、送子靈香 ×1、突破 +4%、艷名 +10");
              } else if (fest.rewardType === "exp") {
                var eg = Math.round(Engine.getMaxExp(protag) * 0.18);
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + eg);
                protag.lvupBonus += 6;
                Engine.addReputation("righteous", 6);
                resLines.push("靈氣 +" + app.formatNum(eg) + "、突破 +6%、清譽 +6");
              } else if (fest.rewardType === "alchemy") {
                var hI = clamp(tier + 1, 0, 7);
                var dI = clamp(tier + 1, 1, 9);
                w.herbs[hI] = (w.herbs[hI] || 0) + 2;
                w.dans[dI]++;
                resLines.push("獲「" + app.HERBS[hI].name + "」×2 與「" + app.DANS[dI].name + "」×1");
              } else if (fest.rewardType === "social") {
                var gS = 220 * (tier + 1);
                w.money += gS;
                Engine.addReputation("allure", 6);
                var introSoc = Engine.pickEncounterCandidate(w, [fid, 8, 0], false);
                if (introSoc) {
                  introSoc.known = true; introSoc.love = clamp(introSoc.love + 20, 0, 100); introSoc.lastContactDay = curDay;
                  resLines.push("結識風雅知音 " + introSoc.name + "（好感 +20）· 靈石 +" + gS);
                } else {
                  resLines.push("靈石 +" + gS + " · 艷名 +6");
                }
              } else if (fest.rewardType === "sword") {
                var missO = [];
                for (var oi = 0; oi < 8; oi++) { if (w.ores[oi] === 0) missO.push(oi); }
                var pickO = missO.length ? pick(missO) : randInt(0, 7);
                w.ores[pickO]++; protag.lvupBonus += 5;
                Engine.addReputation("righteous", 6);
                Engine.checkForgeNatalSword();
                resLines.push("獲鑄劍靈材「" + app.ORES[pickO].name + "」· 突破 +5%");
              } else if (fest.rewardType === "star") {
                w.dans[11] += 2; protag.lvupBonus += 6;
                resLines.push("獲「辟雷符」×2 · 突破 +6%");
              } else if (fest.rewardType === "buddha") {
                protag.fuBonus += 10; protag.lvupBonus += 4;
                Engine.addReputation("righteous", 10);
                resLines.push("渡劫死亡率永久降低 -10% · 突破 +4% · 清譽 +10");
              } else if (fest.rewardType === "yao") {
                var hY = clamp(tier + 1, 0, 7);
                w.herbs[hY] = (w.herbs[hY] || 0) + 2;
                if (w.egg.owned && w.egg.petId === null) w.egg.exp = Math.min(w.egg.expMax, w.egg.exp + 3000);
                resLines.push("獲「" + app.HERBS[hY].name + "」×2（若有靈蛋則孵化進度大增）");
              } else if (fest.rewardType === "wealth") {
                var gW = 520 * (tier + 1);
                var eqW = app.createRandomEquipment(clamp(tier + 1, 2, 7));
                w.money += gW; w.equips.push(eqW);
                resLines.push("靈石 +" + gW + " · " + app.EQUIP_GRADES[eqW.grade].name + "法寶「" + eqW.name + "」");
              } else {
                var eqD = app.createRandomEquipment(clamp(tier + 1, 2, 7));
                w.yang += 2; w.equips.push(eqD);
                Engine.addReputation("demonic", 10);
                resLines.push("陽氣 +2 · " + app.EQUIP_GRADES[eqD.grade].name + "法寶「" + eqD.name + "」· 魔威 +10");
              }
              var friends = Engine.getAllPersons().filter(function (x) {
                return !x.isProtagonist && x.live && !x.fly && x.known && x.fami === fid && !Engine.isNpcAbducted(x) && !x.isCauldron;
              });
              for (var fi = 0; fi < friends.length; fi++) friends[fi].love = clamp(friends[fi].love + 6, 0, 100);
              Engine.addLog("【宗門盛會奪魁 · " + fest.name + "】" + pn + "於盛會試煉技驚四座：" + resLines.join("；") + "，並令" + sectName + "熟人好感皆增！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
              Engine.addMemory({
                type: "milestone",
                title: "盛會風華 · " + fest.name,
                subtitle: "受邀共赴" + sectName + "盛典並摘得魁首",
                paragraphs: [fest.desc + "你於席間展現不凡氣度與深厚根基，贏得滿堂喝采與" + sectName + "諸多同道的青睞敬重。"],
                results: resLines,
                personIds: [0]
              });
            }
          },
          {
            label: "藉盛會與熟人敘舊並結交該宗新友",
            desc: "熟人好感 +8 · 順勢結識 1 位尚未謀面的該宗修士（好感 +18）",
            onPick: function () {
              var knownF = Engine.getAllPersons().filter(function (x) {
                return !x.isProtagonist && x.live && !x.fly && x.known && x.fami === fid && !Engine.isNpcAbducted(x) && !x.isCauldron;
              });
              for (var ki = 0; ki < Math.min(2, knownF.length); ki++) knownF[ki].love = clamp(knownF[ki].love + 8, 0, 100);
              var newcomer = Engine.pickEncounterCandidate(w, [fid], false);
              if (newcomer) {
                newcomer.known = true;
                newcomer.love = clamp(newcomer.love + 18, 0, 100);
                newcomer.lastContactDay = curDay;
                Engine.addLog("【盛會結緣 · " + fest.name + "】" + pn + "於宴席間與" + sectName + "故交敘舊，並順利結識了" + app.pLink(newcomer) + "（" + Engine.getSectJobText(newcomer) + "，好感 +18）！", {
                  aboutProtag: true, highlight: "pink", personIds: [0, newcomer.id]
                });
              } else {
                var extraM = 200 * (protag.levelL + 1);
                w.money += extraM;
                Engine.addLog("【盛會敘舊 · " + fest.name + "】" + pn + "與" + sectName + "諸多好友把酒言歡（熟人好感 +8），並獲贈 " + extraM + " 靈石謝禮。", {
                  aboutProtag: true, highlight: "pink", personIds: [0]
                });
              }
            }
          },
          {
            label: "靜坐觀禮並領取盛會伴手禮",
            desc: "安穩收穫靈石、靈氣與突破率 +3%",
            onPick: function () {
              var gGift = 180 * (protag.levelL + 1);
              var eg2 = Math.round(Engine.getMaxExp(protag) * 0.08);
              w.money += gGift;
              protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + eg2);
              protag.lvupBonus += 3;
              Engine.addLog("【觀禮盛會 · " + fest.name + "】" + pn + "靜心觀禮感悟頗豐，收下伴手禮 " + gGift + " 靈石，靈氣 +" + app.formatNum(eg2) + "、突破率 +3%。", {
                aboutProtag: true, personIds: [0]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
      });
      return fest;
    },

    evolveSectDiplomacy: function () {
      var w = this.world;
      if (!w) return null;
      if (!w.sectDiplomacy) w.sectDiplomacy = [];
      // Formal inter-sect diplomacy excludes unorganized wandering rogues (fami === 9) and includes player's custom sect (100) if founded
      var dipSects = app.SECT_LIST.filter(function (id) { return id !== 9; });
      if (w.customSectName && app.SECTS[100]) dipSects.push(100);
      var sA = pick(dipSects);
      var others = dipSects.filter(function (id) { return id !== sA; });
      var sB = pick(others);
      var nameA = app.SECTS[sA].name;
      var nameB = app.SECTS[sB].name;

      var hasDemon = (sA === 20 || sB === 20);
      var roll = Math.random();
      var type = hasDemon
        ? (roll < 0.65 ? "conflict" : (roll < 0.85 ? "trade" : "alliance"))
        : (roll < 0.45 ? "alliance" : (roll < 0.80 ? "trade" : "conflict"));

      var title = "";
      if (type === "alliance") {
        title = pick([
          nameA + "與" + nameB + "正式締結護道同盟，互通秘境情報",
          nameA + "與" + nameB + "簽訂聯防盟約，互派長老駐峰交流"
        ]);
      } else if (type === "trade") {
        title = pick([
          nameA + "與" + nameB + "簽立靈脈商約，共開坊市貨路",
          nameA + "與" + nameB + "達成丹藥靈材互市協議，往來繁盛"
        ]);
      } else {
        title = pick([
          nameA + "與" + nameB + "因古靈礦歸屬生隙，邊境劍拔弩張",
          nameA + "與" + nameB + "於山脈交界摩擦升級，雙方長老對峙"
        ]);
      }

      // Replace any older entry between the same pair so diplomacy stays crisp and readable
      w.sectDiplomacy = w.sectDiplomacy.filter(function (d) {
        return !((d.sectA === sA && d.sectB === sB) || (d.sectA === sB && d.sectB === sA));
      });
      var entry = {
        id: "dip_" + w.year + "_" + w.month + "_" + sA + "_" + sB,
        sectA: sA,
        sectB: sB,
        type: type,
        title: title,
        sinceYear: w.year
      };
      w.sectDiplomacy.unshift(entry);
      if (w.sectDiplomacy.length > 6) w.sectDiplomacy.length = 6;

      var pFamiDip = w.protagonist ? w.protagonist.fami : 0;
      this.addLog("【仙門外交】" + title + "。", {
        aboutProtag: (sA === pFamiDip || sB === pFamiDip),
        highlight: type === "conflict" ? "danger" : "gold",
        personIds: []
      });
      return entry;
    },

    findIntroCandidate: function (npc) {
      var w = this.world;
      var protag = w.protagonist;
      if (!npc) return null;

      // Priority 1: Direct master, disciples, or Dao partner of this NPC
      var directIds = [];
      if (npc.masterId && npc.masterId !== 0) directIds.push(npc.masterId);
      if (npc.partnerId && npc.partnerId !== 0) directIds.push(npc.partnerId);
      if (npc.discipleIds && npc.discipleIds.length) {
        for (var i = 0; i < npc.discipleIds.length; i++) directIds.push(npc.discipleIds[i]);
      }
      for (var d = 0; d < directIds.length; d++) {
        var dp = this.getPerson(directIds[d]);
        if (dp && !dp.isProtagonist && dp.live && !dp.fly && !dp.known && !dp.specialType && dp.age >= 16) {
          var rel = (dp.id === npc.masterId) ? "恩師" : (dp.id === npc.partnerId ? "道侶" : "座下親傳");
          return { person: dp, relLabel: rel };
        }
      }

      // Priority 2: Unknown living adult same-sect fellow members
      var sameSect = this.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.id !== npc.id && x.live && !x.fly && !x.known &&
          !x.specialType && x.age >= 16 && x.fami === npc.fami;
      });
      if (sameSect.length === 0) return null;
      var nearRealm = sameSect.filter(function (x) { return x.levelL <= protag.levelL + 3; });
      var chosen = nearRealm.length ? pick(nearRealm) : pick(sameSect);
      return { person: chosen, relLabel: "同門師友" };
    },

    triggerAcquaintanceIntro: function (npc) {
      var w = this.world;
      var protag = w.protagonist;
      if (!npc || !npc.live || npc.fly || npc.specialType) return null;
      var found = this.findIntroCandidate(npc);
      if (!found || !found.person) return null;

      var cand = found.person;
      var initLove = randInt(15, 26);
      cand.known = true;
      cand.love = clamp((cand.love || 0) + initLove, 0, 100);
      cand.lastContactDay = this.getTotalDays(w);

      this.addLog(
        "【摯友引薦】" + app.pLink(npc) + "見與" + app.pLink(protag) + "相交莫逆，主動將其" + found.relLabel +
        app.pLink(cand) + "（" + this.getSectJobText(cand) + "）引薦予你結識（初始好感 +" + initLove + "）！",
        { aboutProtag: true, highlight: "pink", personIds: [0, npc.id, cand.id] }
      );
      return cand;
    },

    requestSectIntro: function (npcId) {
      var w = this.world;
      var npc = this.getPerson(npcId);
      if (!npc || !npc.known || !npc.live || npc.fly || npc.specialType) return null;
      if ((npc.enemyIds && npc.enemyIds.indexOf(0) !== -1) || npc.love < 75) {
        this.emit("toast", "需與對方好感達 75 以上且非仇敵，方可請其引薦同門人脈！");
        return null;
      }
      var curQ = w.year * 4 + Math.floor((w.month - 1) / 3);
      if (w.lastIntroQuarter === curQ) {
        this.emit("toast", "本季已請摯友引薦過同門人脈，待下季再托人牽線吧！");
        return null;
      }
      var newcomer = this.triggerAcquaintanceIntro(npc);
      if (!newcomer) {
        this.emit("toast", npc.name + " 所在宗門的在世同門你已全數結識，無需再勞煩引薦！");
        return null;
      }
      w.lastIntroQuarter = curQ;
      app.Audio.chime();
      this.emit("toast", "經 " + npc.name + " 熱心牽線，你順利結識了「" + newcomer.name + "」（" + this.getSectJobText(newcomer) + "）！");
      this.emit("tick", w);
      return newcomer;
    },

    // --- Protagonist Hehuan Sect Hall Authority (Stipend, Lecture, Sect Leader Decrees) ---

    claimSectStipend: function () {
      var w = this.world;
      var protag = w.protagonist;
      if (!w || !protag || !protag.live) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("前往宗門大殿領取俸祿", w));
        return false;
      }
      if (protag.fami === 9) {
        this.emit("toast", "散修自由自在並無宗門月俸可領，請先拜入宗門或自立山門！");
        return false;
      }
      var sectName = (app.SECTS[protag.fami] && app.SECTS[protag.fami].name) || "本宗";
      var curM = w.year * 12 + w.month;
      if (w.lastStipendMonth === curM) {
        this.emit("toast", "本月" + sectName + "俸祿已領取，待下月初再來宗門大殿領取。");
        return false;
      }
      w.lastStipendMonth = curM;
      var rewardTxt = "";
      if (protag.job >= 3) {
        var dIdx = clamp(protag.levelL + 1, 1, 9);
        w.money += 1200;
        w.dans[dIdx]++;
        w.yang += 1;
        rewardTxt = "宗主供奉 1200 靈石、「" + app.DANS[dIdx].name + "」×1、純粹陽氣 +1";
      } else if (protag.job === 2) {
        var hIdx2 = clamp(protag.levelL + 1, 0, 7);
        w.money += 780;
        w.herbs[hIdx2] = (w.herbs[hIdx2] || 0) + 2;
        w.spiritDust = (w.spiritDust || 0) + 1;
        w.dans[0]++;
        rewardTxt = "核心長老歲俸 780 靈石、「" + app.HERBS[hIdx2].name + "」×2、器魂石 ×1、「還春丹」×1";
      } else if (protag.job >= 1) {
        var hIdx = clamp(protag.levelL, 0, 7);
        w.money += 450;
        w.herbs[hIdx]++;
        w.dans[0]++;
        rewardTxt = "長老俸祿 450 靈石、「" + app.HERBS[hIdx].name + "」×1、「還春丹」×1";
      } else {
        w.money += 120;
        rewardTxt = "內門弟子月俸 120 靈石";
      }
      this.addLog("【宗門俸祿】" + app.pLink(protag) + "前往" + sectName + "大殿領取本月" + rewardTxt + "。", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", "已領取" + rewardTxt + "！");
      this.emit("tick", w);
      return true;
    },

    holdSectLecture: function () {
      var w = this.world;
      var protag = w.protagonist;
      if (!w || !protag || !protag.live) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("於宗門大殿開壇講道", w));
        return false;
      }
      if (protag.fami === 9) {
        this.emit("toast", "散修並無所屬宗門大殿，須先拜入宗門或開山立派方可開壇講道！");
        return false;
      }
      var sectName = (app.SECTS[protag.fami] && app.SECTS[protag.fami].name) || "本宗";
      if (protag.job < 1) {
        this.emit("toast", "需晉升「" + sectName + "長老」以上職銜方可在宗門大殿開壇講道！");
        return false;
      }
      var curQ = w.year * 4 + Math.floor((w.month - 1) / 3);
      if (w.lastLectureQuarter === curQ) {
        this.emit("toast", "本季已在" + sectName + "大殿開壇講道一次，請待下季再聚眾演法。");
        return false;
      }
      w.lastLectureQuarter = curQ;
      var attendees = this.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.fami === protag.fami && !this.isNpcAbducted(x) && !x.isCauldron;
      }.bind(this));
      for (var i = 0; i < attendees.length; i++) {
        var a = attendees[i];
        a.love = clamp(a.love + 6, 0, 100);
        a.exp = Math.min(this.getMaxExp(a), a.exp + Math.round(this.getMaxExp(a) * 0.08));
      }
      var selfExp = Math.round(this.getMaxExp(protag) * 0.10);
      protag.exp = Math.min(this.getMaxExp(protag), protag.exp + selfExp);
      protag.lvupBonus += 2;
      this.addReputation("righteous", 6);
      this.addReputation("allure", 6);
      this.addLog("【" + sectName + "開壇講道】" + app.pLink(protag) + "以" + this.getSectJobText(protag) + "之尊登壇闡述雙修與大道玄機，座下 " + attendees.length + " 位同門好感 +6、修為大進，自身亦得靈氣 +" + app.formatNum(selfExp) + "、突破率 +2%！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", "開壇講道圓滿成功！" + sectName + "同門好感 +6，自身靈氣與聲望大增！");
      this.emit("tick", w);
      return true;
    },

    issueSectDecree: function (kind, targetSectId) {
      var w = this.world;
      var protag = w.protagonist;
      if (!w || !protag || !protag.live) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("頒布宗主政令", w));
        return false;
      }
      if (protag.fami === 9) {
        this.emit("toast", "散修無一宗之主權柄，請先拜入宗門晉升宗主或自立山門！");
        return false;
      }
      var mySectId = protag.fami;
      var mySectName = (app.SECTS[mySectId] && app.SECTS[mySectId].name) || "本宗";
      if (protag.job < 3) {
        this.emit("toast", "需登臨「" + mySectName + "宗主」大位方可頒布宗主政令！");
        return false;
      }
      if (w.lastDecreeYear === w.year) {
        this.emit("toast", "今年已頒布過一次宗主政令，請待來年再號令仙門。");
        return false;
      }
      if (!w.sectDiplomacy) w.sectDiplomacy = [];

      if (kind === "alliance") {
        var fid = parseInt(targetSectId, 10);
        if (isNaN(fid) || fid === mySectId || fid === 9 || !app.SECTS[fid]) {
          this.emit("toast", "請選擇欲締結盟約之其他正式宗門！");
          return false;
        }
        var sName = app.SECTS[fid].name;
        w.lastDecreeYear = w.year;
        w.issuedDecreeCount = (w.issuedDecreeCount || 0) + 1;
        w.sectDiplomacy = w.sectDiplomacy.filter(function (d) {
          return !((d.sectA === mySectId && d.sectB === fid) || (d.sectA === fid && d.sectB === mySectId));
        });
        w.sectDiplomacy.unshift({
          id: "dip_decree_ally_" + w.year + "_" + fid,
          sectA: mySectId, sectB: fid, type: "alliance",
          title: mySectName + "宗主親簽玉簡，與" + sName + "正式締結仙門盟約",
          sinceYear: w.year
        });
        if (w.sectDiplomacy.length > 6) w.sectDiplomacy.length = 6;
        var members = this.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && !x.fly && x.fami === fid; });
        var boosted = 0;
        for (var i = 0; i < members.length; i++) {
          if (members[i].known) {
            members[i].love = clamp(members[i].love + 10, 0, 100);
            boosted++;
          }
        }
        var envoy = this.pickEncounterCandidate(w, [fid], false);
        var envoyTxt = "";
        if (envoy) {
          envoy.known = true;
          envoy.love = clamp(envoy.love + 20, 0, 100);
          envoyTxt = "，並順勢結識特使" + app.pLink(envoy);
        }
        this.addReputation("righteous", 12);
        this.addLog("【宗主政令 · 仙門結盟】" + app.pLink(protag) + "以" + mySectName + "宗主身份致書" + sName + "締結正式盟約，該宗 " + boosted + " 位已結識同道好感 +10" + envoyTxt + "（正道清譽 +12）！", {
          aboutProtag: true, highlight: "gold", personIds: envoy ? [0, envoy.id] : [0]
        });
        this.addMemory({
          type: "milestone",
          title: "宗主盟約 · " + mySectName + " × " + sName,
          subtitle: "一紙宗主政令，改寫仙門格局",
          paragraphs: ["你端坐" + mySectName + "大殿親蓋宗主大印，派遣金羽靈鶴向" + sName + "送去盟書。不日對方回禮應允，兩宗自此互通靈脈秘境，十方修真界皆矚目於你。"],
          results: ["寫入仙門外交局勢：" + mySectName + " × " + sName + " 同盟", sName + " 熟人好感 +10 · 正道清譽 +12"],
          personIds: [0]
        });
        app.Audio.chime();
        this.evaluateAndUnlockEndings();
        this.emit("toast", "政令生效！已與「" + sName + "」正式締結仙門盟約！");
        this.emit("tick", w);
        return true;
      }

      if (kind === "crusade") {
        w.lastDecreeYear = w.year;
        w.issuedDecreeCount = (w.issuedDecreeCount || 0) + 1;
        var enemySectId = (mySectId === 20) ? 1 : 20;
        var enemySectName = app.SECTS[enemySectId] ? app.SECTS[enemySectId].name : "魔域";
        w.sectDiplomacy = w.sectDiplomacy.filter(function (d) {
          return !((d.sectA === mySectId && d.sectB === enemySectId) || (d.sectA === enemySectId && d.sectB === mySectId));
        });
        w.sectDiplomacy.unshift({
          id: "dip_decree_crusade_" + w.year,
          sectA: mySectId, sectB: enemySectId, type: "conflict",
          title: mySectId === 20
            ? (mySectName + "魔皇頒布血海征伐令，向" + enemySectName + "正道聯軍宣戰")
            : (mySectName + "宗主號召正道向魔域頒布聯合討伐令"),
          sinceYear: w.year
        });
        if (w.sectDiplomacy.length > 6) w.sectDiplomacy.length = 6;
        var targets = this.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && !x.fly && x.fami === enemySectId; });
        var revealed = 0;
        for (var j = 0; j < targets.length; j++) {
          var dm = targets[j];
          if (enemySectId === 20) {
            dm.wantedBounty = dm.wantedBounty > 0 ? Math.round(dm.wantedBounty * 1.5) : (500 * (dm.levelL + 1));
          }
          if (!dm.known && revealed < 2) {
            dm.known = true;
            revealed++;
          }
        }
        if (mySectId === 20) {
          this.addReputation("demonic", 14);
          this.addLog("【魔皇政令 · 血海征伐】" + app.pLink(protag) + "高舉魔皇令牌號令血淵諸部進犯" + enemySectName + "，探明 " + revealed + " 名正道強者行蹤（魔威 +14）！", {
            aboutProtag: true, highlight: "danger", personIds: [0]
          });
          this.emit("toast", "血海征伐令已頒布！魔威大漲並探明多名正道強者蹤跡！");
        } else {
          this.addReputation("righteous", 12);
          this.addLog("【宗主政令 · 聯合討伐】" + app.pLink(protag) + "高舉" + mySectName + "宗主令牌號召正道討伐魔域！天下魔修通緝賞格飆升 50%，並探明 " + revealed + " 名魔修藏身蹤跡（正道清譽 +12）！", {
            aboutProtag: true, highlight: "danger", personIds: [0]
          });
          this.emit("toast", "聯合討伐令已頒布！魔修通緝賞格大幅提升並暴露多名魔修行蹤！");
        }
        app.Audio.chime();
        this.evaluateAndUnlockEndings();
        this.emit("tick", w);
        return true;
      }
      return false;
    },

    // --- Independent Cultivation Adventures of Protagonist's Children & Grandchildren ---

    runFamilyHeirEvents: function (forceKind) {
      var w = this.world;
      var protag = w.protagonist;
      if (!w || !protag || !protag.live || protag.fly) return null;

      var childIds = protag.childrenIds || [];
      var heirEntries = [];
      for (var i = 0; i < childIds.length; i++) {
        var c = this.getPerson(childIds[i]);
        if (c && c.live && !c.fly && !this.isNpcAbducted(c) && !c.isCauldron) {
          if (c.age >= 10) heirEntries.push({ person: c, relLabel: "愛子" });
          var gIds = c.childrenIds || [];
          for (var g = 0; g < gIds.length; g++) {
            var gc = this.getPerson(gIds[g]);
            if (gc && gc.live && !gc.fly && !this.isNpcAbducted(gc) && !gc.isCauldron && gc.age >= 10) {
              heirEntries.push({ person: gc, relLabel: "愛孫" });
            }
          }
        }
      }
      if (heirEntries.length === 0) return null;

      var picked = pick(heirEntries);
      var heir = picked.person;
      var relLabel = picked.relLabel;
      var kind = forceKind || (Math.random() < 0.40 ? "gift" : (Math.random() < 0.65 ? "bully" : "fame"));

      if (kind === "bully") {
        var bullyPool = this.getAllPersons().filter(function (x) {
          return !x.isProtagonist && x.id !== heir.id && x.live && !x.fly && x.age >= 18 &&
            !x.specialType && !x.isCauldron && !this.isNpcAbducted(x) &&
            x.partnerId !== 0 && !x.isConsortOfProtag && x.partnerId !== heir.id &&
            !this.isBloodKin(protag, x) && !this.isBloodKin(heir, x);
        }.bind(this));
        if (bullyPool.length > 0 && (forceKind === "bully" || (!this.modalPaused && !this.isProtagRestricted(w)))) {
          var bully = pick(bullyPool);
          this.queueModal({
            type: "choices",
            title: relLabel + "受委屈 · 請父做主",
            body: relLabel + "「" + heir.name + "」（" + heir.age + "歲 · " + this.getSectJobText(heir) + "）飛鴿傳書訴苦：在外歷練時遭" + this.getSectJobText(bully) + "「" + bully.name + "」仗勢欺壓並奪去剛採的靈草，含淚向你請示該如何是好！",
            choices: [
              {
                label: "親自御劍上門護短撐腰，替孩子討回公道！",
                desc: "重創欺凌者並結仇 · " + relLabel + "好感 +15、突破 +6% · 魔威 +4",
                onPick: function () {
                  bully.known = true;
                  bully.atk = Math.max(1, Math.round(bully.atk * 0.45));
                  Engine.addMutualEnemy(protag, bully);
                  heir.love = clamp(heir.love + 15, 0, 100);
                  heir.lvupBonus += 6;
                  Engine.addReputation("demonic", 4);
                  Engine.addLog("【護短撐腰】" + app.pLink(protag) + "聞訊親自殺上門重創" + app.pLink(bully) + "並逼其奉還靈草，" + relLabel + app.pLink(heir) + "感動萬分（好感 +15、突破 +6%）！", {
                    aboutProtag: true, highlight: "pink", personIds: [0, heir.id, bully.id]
                  });
                }
              },
              {
                label: "賜予心法訣竅與靈石，勉勵孩子自立反擊",
                desc: relLabel + "靈氣暴漲、突破 +10%、好感 +10",
                onPick: function () {
                  var hMax = Engine.getMaxExp(heir);
                  heir.exp = Math.min(hMax, heir.exp + Math.round(hMax * 0.25));
                  heir.lvupBonus += 10;
                  heir.love = clamp(heir.love + 10, 0, 100);
                  Engine.addLog("【慈父勉勵】" + app.pLink(protag) + "親筆回信指點破敵心法，" + relLabel + app.pLink(heir) + "發憤苦修突破在望（靈氣大增、突破 +10%、好感 +10）！", {
                    aboutProtag: true, highlight: "gold", personIds: [0, heir.id]
                  });
                }
              },
              {
                label: "致信對方長輩以德調解、化干戈為玉帛",
                desc: "正道清譽 +8 · " + relLabel + "好感 +5",
                onPick: function () {
                  Engine.addReputation("righteous", 8);
                  heir.love = clamp(heir.love + 5, 0, 100);
                  Engine.addLog("【以德化怨】" + app.pLink(protag) + "修書與" + app.pLink(bully) + "宗門長老講明原委妥善調解，贏得修真界讚譽（清譽 +8、" + relLabel + "好感 +5）。", {
                    aboutProtag: true, highlight: "gold", personIds: [0, heir.id, bully.id]
                  });
                }
              }
            ],
            onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
          });
          return { kind: "bully", heirId: heir.id, bullyId: bully.id };
        }
        kind = "fame";
      }

      if (kind === "gift") {
        var gMoney = 160 * (heir.levelL + 1);
        w.money += gMoney;
        var extraGiftTxt = "";
        var missOres = [];
        for (var oi = 0; oi < 8; oi++) { if (w.ores[oi] === 0) missOres.push(oi); }
        if (missOres.length > 0 && Math.random() < 0.35) {
          var mo = pick(missOres);
          w.ores[mo]++;
          extraGiftTxt = "與稀缺靈材「" + app.ORES[mo].name + "」";
          this.checkForgeNatalSword();
        } else {
          var hIdx = clamp(heir.levelL, 0, 7);
          w.herbs[hIdx]++;
          extraGiftTxt = "與靈草「" + app.HERBS[hIdx].name + "」";
        }
        heir.love = clamp(heir.love + 5, 0, 100);
        this.addLog("【" + relLabel + "孝親獻寶】" + relLabel + app.pLink(heir) + "在外遊歷有所斬獲，特遣靈鶴寄回 " + gMoney + " 靈石" + extraGiftTxt + "孝敬雙親（好感 +5）！", {
          aboutProtag: true, highlight: "gold", personIds: [0, heir.id]
        });
        return { kind: "gift", heirId: heir.id };
      }

      // Default: "fame" (子嗣揚名修真界)
      var hMax2 = this.getMaxExp(heir);
      heir.exp = Math.min(hMax2, heir.exp + Math.round(hMax2 * 0.22));
      heir.lvupBonus += 8;
      this.addReputation("righteous", 4);
      var hSectName = app.SECTS[heir.fami] ? app.SECTS[heir.fami].name : "宗門";
      this.addLog("【" + relLabel + "揚名】" + relLabel + app.pLink(heir) + "在" + hSectName + "會武小比中一舉奪魁，十方同道皆讚「虎父無犬子」（" + relLabel + "突破 +8%、正道清譽 +4）！", {
        aboutProtag: true, highlight: "gold", personIds: [0, heir.id]
      });
      return { kind: "fame", heirId: heir.id };
    },

    // --- v9 Systems: Kyushu Travel, Secret Manuals, Equip Refine, Monthly Gazette, Romance Milestones, Tactical Duel, War, Live Auction, Legacy Endings ---

    travelToSect: function (sectId) {
      var w = this.world;
      var protag = w.protagonist;
      if (!w || !protag || !protag.live || protag.fly) return null;
      if (w.imprisonedBy !== null || w.cauldronMasterId !== null) {
        this.emit("toast", w.cauldronMasterId !== null ? "正淪為他人洞府爐鼎，無法御劍遠行九州！" : "正遭囚禁中，無法御劍遠行九州！");
        return null;
      }
      if (this.isPostpartum(protag)) {
        this.emit("toast", "產後靜養保護期內（尚餘 " + protag.postpartumDays + " 日），須安心休養不可御劍遠行！");
        return null;
      }
      var fid = parseInt(sectId, 10);
      if (!app.SECTS[fid]) return null;
      if ((protag.locFami || 0) === fid) {
        this.emit("toast", "你目前正身處「" + this.getLocationName(fid) + "」。");
        return { sectId: fid, encountered: null, stayed: true };
      }

      // Advance 3 calendar days for sword-flight travel without breaking open sheet modals
      for (var d = 0; d < 3; d++) {
        w.day++;
        if (w.day > 30) { w.day = 1; w.month++; if (w.month > 12) { w.month = 1; w.year++; } }
      }
      protag.locFami = fid;
      var sectName = app.SECTS[fid].name;
      var mapInfo = app.SECT_MAP_COORDS && app.SECT_MAP_COORDS[fid];
      var encountered = null;
      if (Math.random() < 0.65) {
        var cand = this.pickEncounterCandidate(w, [fid], false);
        if (cand) {
          cand.known = true;
          cand.love = clamp((cand.love || 0) + 12, 0, 100);
          cand.lastContactDay = this.getTotalDays(w);
          encountered = cand;
        }
      }
      this.addLog(
        "【九州親行 · 抵達" + sectName + "】" + app.pLink(protag) + "御劍行三日抵達" + (mapInfo ? mapInfo.region : sectName) +
        (encountered ? "，甫入山門便偶遇" + app.pLink(encountered) + "（" + this.getSectJobText(encountered) + "，好感 +12）！" : "，現可就近拜訪當地熟人、逛特色坊市或展開共修！"),
        { aboutProtag: true, highlight: encountered ? "pink" : "gold", personIds: encountered ? [0, encountered.id] : [0] }
      );
      app.Audio.chime();
      this.emit("toast", "已御劍抵達「" + sectName + "」！" + (encountered ? "並結識當地修士 " + encountered.name + "！" : ""));
      this.emit("tick", w);
      return { sectId: fid, encountered: encountered };
    },

    buyLocalSpecialty: function (sectId, specIdx) {
      var w = this.world;
      var protag = w.protagonist;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("逛當地坊市採買特產", w));
        return false;
      }
      var fid = parseInt(sectId, 10);
      if ((protag.locFami || 0) !== fid) {
        this.emit("toast", "請先御劍親赴該宗門，方可購買當地特產坊市貨品！");
        return false;
      }
      var cfg = app.SECT_MAP_COORDS && app.SECT_MAP_COORDS[fid];
      if (!cfg || !cfg.specialties || !cfg.specialties[specIdx]) return false;
      var sp = cfg.specialties[specIdx];
      var basePrice = 800;
      var label = "";
      if (sp.cat === "dan") { basePrice = app.DANS[sp.idx].price; label = app.DANS[sp.idx].name; }
      else if (sp.cat === "herb") { basePrice = app.HERBS[sp.idx].price; label = app.HERBS[sp.idx].name; }
      else if (sp.cat === "ore") { basePrice = app.ORES[sp.idx].price; label = app.ORES[sp.idx].name; }
      else if (sp.cat === "mysteryEquip") { basePrice = 800; label = "當地盲拍法寶"; }

      var price = Math.max(10, Math.round(this.getShopPrice(basePrice) * (sp.disc || 0.85)));
      if (w.money < price) {
        this.emit("toast", "靈石不足（特產折後需 " + price + " 靈石）！");
        return false;
      }
      w.money -= price;
      if (sp.cat === "dan") w.dans[sp.idx]++;
      else if (sp.cat === "herb") w.herbs[sp.idx]++;
      else if (sp.cat === "ore") { w.ores[sp.idx]++; this.checkForgeNatalSword(); }
      else if (sp.cat === "mysteryEquip") {
        var eq = app.createRandomEquipment(clamp(protag.levelL + randInt(1, 2), 2, 7));
        w.equips.push(eq);
        label = app.EQUIP_GRADES[eq.grade].name + "法寶「" + eq.name + "」";
      }
      app.Audio.chime();
      this.emit("toast", "於" + app.SECTS[fid].name + "特色坊市以特惠價 " + price + " 靈石購入「" + label + "」！");
      this.emit("tick", w);
      return true;
    },

    unlockOrUpgradeManual: function (manualId) {
      var w = this.world;
      var protag = w.protagonist;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("於洞府書閣參悟秘技", w));
        return 0;
      }
      var cfg = (app.SECRET_MANUALS || []).find(function (m) { return m.id === manualId; });
      if (!cfg || !w) return 0;
      if (!w.manuals) w.manuals = {};
      var curLv = w.manuals[manualId] || 0;
      if (curLv >= cfg.maxLv) {
        this.emit("toast", cfg.name + "已參悟至圓滿 Lv." + cfg.maxLv + "！");
        return 0;
      }
      var goldNeed = cfg.costMoney * (curLv + 1);
      var yangNeed = cfg.costYang || 0;
      if (w.money < goldNeed) {
        this.emit("toast", "靈石不足（研習需 " + goldNeed + " 靈石）！");
        return 0;
      }
      if (w.yang < yangNeed) {
        this.emit("toast", "陽氣不足（研習需 " + yangNeed + " 點陽氣）！");
        return 0;
      }
      w.money -= goldNeed;
      w.yang -= yangNeed;
      w.manuals[manualId] = curLv + 1;
      protag.atk = this.getMaxAtk(protag, w);
      this.addLog("【秘技精研】" + app.pLink(protag) + "於洞府書閣參悟" + cfg.name + "至 Lv." + (curLv + 1) + "，實力與底蘊大進！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", cfg.name + "已精進至 Lv." + (curLv + 1) + "！");
      this.emit("tick", w);
      return curLv + 1;
    },

    salvageEquip: function (equipIdx) {
      var w = this.world;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("於洞府熔煉法寶", w));
        return 0;
      }
      var eq = w.equips[equipIdx];
      if (!eq) return 0;
      var dustGain = (eq.grade + 1) * 2;
      w.equips.splice(equipIdx, 1);
      w.spiritDust = (w.spiritDust || 0) + dustGain;
      app.Audio.click();
      this.emit("toast", "已熔煉「" + eq.name + "」，提煉出「器魂石」×" + dustGain + "！");
      this.emit("tick", w);
      return dustGain;
    },

    refineEquipped: function (slotId) {
      var w = this.world;
      var protag = w.protagonist;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("於洞府精煉法寶", w));
        return false;
      }
      var eq = protag.equipped && protag.equipped[slotId];
      if (!eq) {
        this.emit("toast", "該部位尚未穿戴法寶！");
        return false;
      }
      var curRef = eq.refineLv || 0;
      if (curRef >= 5) {
        this.emit("toast", "「" + eq.name + "」已精煉至極境 +5！");
        return false;
      }
      var dustNeed = (curRef + 1) * 2;
      var goldNeed = (curRef + 1) * 250;
      if ((w.spiritDust || 0) < dustNeed) {
        this.emit("toast", "器魂石不足（需 " + dustNeed + " 顆，可熔煉多餘法寶取得）！");
        return false;
      }
      if (w.money < goldNeed) {
        this.emit("toast", "靈石不足（精煉需 " + goldNeed + " 靈石）！");
        return false;
      }
      var oldMaxR = Math.max(1, this.getMaxAtk(protag, w));
      var atkRatioR = clamp((protag.atk || oldMaxR) / oldMaxR, 0, 1);
      w.spiritDust -= dustNeed;
      w.money -= goldNeed;
      eq.refineLv = curRef + 1;
      var awokeMarkR = false;
      if (!eq.spiritMark && (eq.refineLv === 3 || eq.refineLv === 5) && Math.random() < 0.35) {
        eq.spiritMark = true;
        eq.spiritMarkName = pick(["紫電龍紋", "青蓮道紋", "星河劍紋", "鳳炎古紋", "太虛靈紋"]);
        awokeMarkR = true;
        if (w.stats) w.stats.spiritMarkCount = (w.stats.spiritMarkCount || 0) + 1;
      }
      var newMaxR = this.getMaxAtk(protag, w);
      protag.atk = atkRatioR >= 0.999 ? newMaxR : clamp(Math.round(newMaxR * atkRatioR), 1, newMaxR);
      this.addLog("【法寶精煉】" + app.pLink(protag) + "耗費器魂石將隨身法寶「" + eq.name + "」精煉至 +" + eq.refineLv + (awokeMarkR ? ("，更於雷火淬鍊間覺醒通靈「" + eq.spiritMarkName + "」（詞條再 +25%）！") : "，詞條威力暴增！"), {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", awokeMarkR ? ("「" + eq.name + "」精煉 +" + eq.refineLv + " 並通靈生紋「" + eq.spiritMarkName + "」！") : ("「" + eq.name + "」成功精煉至 +" + eq.refineLv + "！"));
      this.emit("tick", w);
      return true;
    },

    compileMonthlyGazette: function (isOpening) {
      var w = this.world;
      if (!w) return null;
      if (!w.gazettes) w.gazettes = [];
      var recent = (w.logs || []).slice(0, 45);
      var romanceLines = [];
      var sectLines = [];
      for (var i = 0; i < recent.length; i++) {
        var txt = recent[i].text.replace(/\{\{P:\d+:([^}]+)\}\}/g, "$1");
        if (txt.indexOf("道侶") !== -1 || txt.indexOf("誕下") !== -1 || txt.indexOf("麟兒") !== -1 || txt.indexOf("爭愛") !== -1 || txt.indexOf("定情") !== -1) {
          if (romanceLines.length < 4) romanceLines.push(txt);
        } else if (txt.indexOf("大世風雲") !== -1 || txt.indexOf("叛宗") !== -1 || txt.indexOf("古寶") !== -1 || txt.indexOf("除魔") !== -1 || txt.indexOf("大戰") !== -1 || txt.indexOf("飛升") !== -1 || txt.indexOf("政令") !== -1 || txt.indexOf("盛會") !== -1) {
          if (sectLines.length < 4) sectLines.push(txt);
        }
      }
      var alive = this.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && !x.fly; });
      var wanted = alive.filter(function (x) { return x.wantedBounty > 0; }).sort(function (a, b) { return b.wantedBounty - a.wantedBounty; });
      var topWanted = wanted.length ? (wanted[0].name + "（" + this.getSectJobText(wanted[0]) + " · 賞格 " + wanted[0].wantedBounty + " 靈石）") : "本月暫無高額通緝魔修";
      var eraObj = (app.WORLD_ERAS && app.WORLD_ERAS[w.worldEra]) || { name: "仙界安瀾", desc: "天下靈氣平和流轉。" };
      var nextNotice = "下期看點：";
      if (w.month === 3 || w.month === 9) nextNotice += "下月十五日將迎來半年一度「十大宗門專屬盛會」，請備妥丹藥禮金赴宴！";
      else if (w.month === 10 && w.year % 2 === 0) nextNotice += "下月十五日「地下珍寶現場拍賣行」盛大開槌，請備足靈石！";
      else if (w.month === 5 && w.year % 3 === 0) nextNotice += "下月十五日「天下宗門大比」即將鳴鑼開戰！";
      else nextNotice += "九州十宗風雲暗湧，可由頂部「九州圖」御劍親訪各宗奇遇與特色坊市。";

      var headline = sectLines.length ? sectLines[0] : (romanceLines.length ? romanceLines[0] : ("天象「" + eraObj.name + "」籠罩九州，十方修真界風雲漸起！"));
      var issueObj = {
        issue: w.gazettes.length + 1,
        date: "第 " + w.year + " 年 " + w.month + " 月刊",
        eraName: eraObj.name,
        headline: headline,
        romanceLines: romanceLines.length ? romanceLines : ["本月九州情緣暗生，各大仙門靜候新佳話。"],
        sectLines: sectLines.length ? sectLines : ["十宗按部就班修行演武，秘境異寶頻現。"],
        dipLines: (w.sectDiplomacy || []).slice(0, 4).map(function (d) { return d.title; }),
        wantedTop: topWanted,
        nextNotice: nextNotice
      };
      w.gazettes.unshift(issueObj);
      if (w.gazettes.length > 24) w.gazettes.length = 24;
      w.unreadGazette = !isOpening;
      if (!isOpening) this.emit("tick", w);
      return issueObj;
    },

    markGazetteRead: function () {
      if (this.world) this.world.unreadGazette = false;
    },

    // --- All 14 Faction & Spirit Personal Romance Milestone Arcs (Love 40 / 70 / 100) ---

    getNpcArchetype: function (npc) {
      if (!npc) return "gentle_elder";
      if (npc.specialType === "sword") return "spirit_sword";
      if (npc.specialType === "dragon") return "spirit_dragon";
      if (npc.specialType === "phoenix") return "spirit_phoenix";
      if (npc.fami === 4 || (npc.tags && npc.tags.indexOf(13) !== -1)) return "sword_cold";
      if (npc.fami === 6) return "buddha_vow";
      if (npc.fami === 20) return "demon_lord";
      if (npc.fami === 7) return "yao_clingy";
      if (npc.fami === 2) return "yaowang_healer";
      if (npc.fami === 3) return "miaoyin_virtuoso";
      if (npc.fami === 5) return "xingji_seer";
      if (npc.fami === 8) return "noble_heir";
      if (npc.fami === 9) return "rogue_wanderer";
      if (npc.fami === 0) return "hehuan_kindred";
      return "gentle_elder";
    },

    checkRomanceMilestones: function (npc, forceStage) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !npc || npc.isProtagonist || !npc.known || !npc.live || npc.fly || npc.age < 16 || this.isBloodKin(protag, npc)) return null;
      if (npc.enemyIds && npc.enemyIds.indexOf(0) !== -1) return null;
      if (!forceStage && (this.isMarriedToOther(npc) || npc.blessedMarriage || this.isNpcAbducted(npc) || npc.isCauldron)) return null;
      if (!forceStage && (this.modalPaused || this.isProtagRestricted(w))) return null;
      if (!npc.milestonesDone) npc.milestonesDone = {};

      var stages = forceStage ? [forceStage] : [40, 70, 100];
      var hitStage = null;
      for (var i = 0; i < stages.length; i++) {
        var st = stages[i];
        if (!npc.milestonesDone[st] && (forceStage === st || npc.love >= st)) {
          hitStage = st;
          break;
        }
      }
      if (!hitStage) return null;

      var archKey = this.getNpcArchetype(npc);
      var arc = app.ROMANCE_MILESTONES && app.ROMANCE_MILESTONES[archKey];
      if (!arc || !arc.stages[hitStage]) return null;
      var stObj = arc.stages[hitStage];
      npc.milestonesDone[hitStage] = true;

      function fmt(str) {
        return str.replace(/\{NPC\}/g, npc.name).replace(/\{PROTAG\}/g, protag.name);
      }

      this.queueModal({
        type: "choices",
        title: "【" + arc.archetypeName + " · 好感 " + hitStage + "】" + stObj.stageTitle,
        body: fmt(stObj.body),
        choices: stObj.choices.map(function (c) {
          return {
            label: fmt(c.label),
            desc: fmt(c.desc),
            love: c.love || 0,
            lust: c.lust || 0,
            lvup: c.lvup || 0,
            reply: fmt(c.reply)
          };
        }),
        onChoice: function (ch) {
          if (!ch) return;
          npc.love = clamp(npc.love + ch.love, 0, 100);
          npc.lust = clamp(npc.lust + ch.lust, 0, 100);
          if (ch.lvup) { protag.lvupBonus += ch.lvup; npc.lvupBonus += ch.lvup; }
          if (hitStage === 100) {
            npc.romanceTitle = arc.title100;
            Engine.addMemory({
              type: "milestone",
              title: "專線定情 · " + npc.name + "「" + arc.title100 + "」",
              subtitle: arc.archetypeName + "圓滿 · " + stObj.stageTitle,
              paragraphs: [fmt(stObj.body), ch.reply],
              results: ["解鎖專屬定情稱號：「" + arc.title100 + "」", "雙方突破機率 +" + ch.lvup + "%"],
              personIds: [0, npc.id]
            });
          }
          Engine.addLog("【專線情緣 · " + stObj.stageTitle + "】" + ch.reply, {
            aboutProtag: true, highlight: "pink", personIds: [0, npc.id]
          });
          app.Audio.heart();
          Engine.emit("tick", w);
        }
      });
      return { archetype: archKey, stage: hitStage };
    },

    // --- 3-Round Interactive Tactical Duel (Combat & Tournament Finals) ---

    activeDuel: null,

    getEligibleDuelAllies: function (enemyId, duelContext) {
      var w = this.world;
      if (!w || !w.protagonist) return [];
      var pLoc = this.getPersonLocation(w.protagonist, w);
      var isImmCtx = duelContext === "immortal" || !!w.inImmortalRealm;
      return this.getAllPersons().filter(function (x) {
        if (x.isProtagonist || x.id === enemyId || !x.live || !x.known || x.isCauldron || x.abductedBy || this.isPostpartum(x)) return false;
        if (isImmCtx ? !x.fly : x.fly) return false;
        if (x.enemyIds && x.enemyIds.indexOf(0) !== -1) return false;
        if (x.spiritRestDays && x.spiritRestDays > 0) return false;
        if (x.age < 15 && !x.specialType) return false;
        var isClose = x.partnerId === 0 || x.isConsortOfProtag || x.masterId === 0 || !!x.specialType || x.love >= 65 || (x.parents && x.parents.indexOf(0) !== -1);
        if (!isClose) return false;
        if (isImmCtx) return true;
        var xLoc = this.getPersonLocation(x, w);
        return xLoc === pLoc || !!x.specialType || x.partnerId === 0 || x.isConsortOfProtag || x.masterId === 0;
      }.bind(this)).sort(function (a, b) { return b.atk - a.atk; });
    },

    setDuelAlly: function (allyId) {
      var d = this.activeDuel;
      if (!d || d.finished || d.round > 1 || d.usedAlly) return false;
      d.allyId = allyId ? parseInt(allyId, 10) : null;
      this.emit("duelUpdated", d);
      return true;
    },

    startTacticalDuel: function (enemyId, context, allyId) {
      var w = this.world;
      var protag = w.protagonist;
      var enemy = this.getPerson(enemyId);
      if (!enemy || !enemy.live || (enemy.fly && context !== "immortal")) return null;
      if (context !== "immortal" && this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("主動向他人發起鬥法", w));
        return null;
      }
      if ((context === "attack" || !context) && (this.isNpcAbducted(enemy) || enemy.isCauldron)) {
        this.emit("toast", enemy.name + " 目前身陷囚禁或爐鼎之中，無法直接登門約戰！");
        return null;
      }
      if (this.isPostpartum(protag)) {
        this.emit("toast", "產後靜養保護期內暫不可動武鬥法！");
        return null;
      }
      var eligAllies = this.getEligibleDuelAllies(enemy.id, context || "attack");
      var pickedAllyId = allyId !== undefined ? allyId : (eligAllies.length ? eligAllies[0].id : null);
      var pMaxHp = Math.max(120, Math.round(protag.atk * 1.4));
      var eMaxHp = Math.max(120, Math.round(enemy.atk * 1.4));
      var intents = ["sword_strike", "spirit_guard", "charm_disrupt"];
      this.activeDuel = {
        enemyId: enemy.id,
        enemyName: enemy.name,
        allyId: pickedAllyId,
        context: context || "attack",
        round: 1,
        maxRounds: 3,
        pHp: pMaxHp,
        pMaxHp: pMaxHp,
        eHp: eMaxHp,
        eMaxHp: eMaxHp,
        enemyIntent: pick(intents),
        usedArtifact: false,
        usedAlly: false,
        usedUltimate: false,
        log: ["戰鼓鳴響！" + protag.name + "（武力 " + app.formatNum(protag.atk) + "）與" + enemy.name + "（武力 " + app.formatNum(enemy.atk) + "）展開三回合仙家鬥法！"],
        finished: false,
        won: false
      };
      this.emit("openDuel", this.activeDuel);
      return this.activeDuel;
    },

    getPartnerSynergyInfo: function (ally) {
      if (!ally) return null;
      var sday = ally.sday || 0;
      // v33: Dedicated Spirit Companion Resonance Ultimates (active immediately from Tier 1!)
      if (ally.specialType === "sword" || ally.specialType === "dragon" || ally.specialType === "phoenix") {
        var spT = clamp(ally.spiritTier || 1, 1, 3);
        var spScale = spT === 3 ? 1.40 : (spT === 2 ? 1.22 : 1.08);
        if (ally.specialType === "sword") {
          return {
            key: "sword", tier: spT, sday: sday, scale: spScale,
            art: { name: "萬劍歸宗 · 本命同心劍域", dmgMult: 1.48 + spT * 0.12, shieldMult: 0.36, healPct: 0, lifesteal: 0, reflect: true }
          };
        }
        if (ally.specialType === "dragon") {
          return {
            key: "dragon", tier: spT, sday: sday, scale: spScale,
            art: { name: "太古蒼龍威 · 龍吟震魂破", dmgMult: 1.56 + spT * 0.14, shieldMult: 0.32, healPct: 0, lifesteal: 0.24, reflect: false }
          };
        }
        return {
          key: "phoenix", tier: spT, sday: sday, scale: spScale,
          art: { name: "赤鳳涅槃炎 · 浴火雙生翼", dmgMult: 1.40 + spT * 0.12, shieldMult: 0.34, healPct: 0.26, lifesteal: 0, reflect: false }
        };
      }
      var tier = sday >= 500 ? 3 : (sday >= 250 ? 2 : (sday >= 100 ? 1 : 0));
      var key = "harmony";
      if (ally.fami === 4) key = "sword";
      else if (ally.fami === 2) key = "healer";
      else if (ally.fami === 6) key = "buddha";
      else if (ally.fami === 20) key = "demon";
      else if (ally.fami === 5) key = "seer";
      var art = (app.PARTNER_SYNERGY_ARTS && app.PARTNER_SYNERGY_ARTS[key]) || { name: "紅塵同心合歡訣", dmgMult: 1.25, shieldMult: 0.4, healPct: 0.1, lifesteal: 0, reflect: false };
      return { key: key, tier: tier, sday: sday, art: art, scale: tier === 3 ? 1.35 : (tier === 2 ? 1.20 : (tier === 1 ? 1.08 : 1.0)) };
    },

    playDuelRound: function (moveId) {
      var d = this.activeDuel;
      if (!d || d.finished) return d;
      var w = this.world;
      var protag = w.protagonist;
      var enemy = this.getPerson(d.enemyId);
      if (!enemy) { d.finished = true; return d; }

      var moveCfg = (app.DUEL_MOVES || []).find(function (m) { return m.id === moveId; }) || app.DUEL_MOVES[0];
      if (moveId === "artifact_burst" && d.usedArtifact) {
        this.emit("toast", "本戰已催動過本命法寶！");
        return d;
      }
      if (moveId === "ally_combo" && d.usedAlly) {
        this.emit("toast", "本戰已發動過道侶／靈伴合擊！");
        return d;
      }
      if (moveId === "secret_ultimate" && d.usedUltimate) {
        this.emit("toast", "本戰已施展過秘技體質絕招！");
        return d;
      }

      var eMove = d.enemyIntent;
      var eCfg = (app.DUEL_MOVES || []).find(function (m) { return m.id === eMove; }) || app.DUEL_MOVES[0];
      var dCfgDuel = this.getDestinyConfig(w);
      var basePDmg = Math.max(25, Math.round(protag.atk * 0.42));
      var baseEDmg = Math.max(20, Math.round(enemy.atk * 0.36 * (dCfgDuel.enemyAtkMult || 1.0)));
      var pDmg = basePDmg;
      var eDmg = baseEDmg;
      var note = "";

      if (moveId === "artifact_burst") {
        d.usedArtifact = true;
        pDmg = Math.round(basePDmg * 1.75);
        eDmg = Math.round(baseEDmg * 0.75);
        note = "你祭出隨身最強法寶迸發璀璨靈威，無視防禦重創對手！";
      } else if (moveId === "ally_combo") {
        d.usedAlly = true;
        var ally = d.allyId ? this.getPerson(d.allyId) : null;
        var isImmDuel = d.context === "immortal" || !!w.inImmortalRealm;
        if (!ally || !ally.live || (isImmDuel ? !ally.fly : ally.fly) || (ally.spiritRestDays && ally.spiritRestDays > 0)) {
          var fallbackA = this.getEligibleDuelAllies(enemy.id, d.context);
          ally = fallbackA.length ? fallbackA[0] : null;
          d.allyId = ally ? ally.id : null;
        }
        if (ally) {
          var syn = this.getPartnerSynergyInfo(ally);
          ally.love = clamp(ally.love + (syn && syn.key === "harmony" ? 8 : 5), 0, 100);
          var pureMult = (dCfgDuel.pureLoveOnly && ally.partnerId === 0) ? 1.6 : 1.0;
          if (syn && syn.tier >= 1) {
            var sArt = syn.art;
            pDmg = Math.round((basePDmg * 1.42 + ally.atk * 0.42) * pureMult * (sArt.dmgMult || 1.2) * syn.scale);
            eDmg = Math.round(baseEDmg * (sArt.shieldMult || 0.42));
            var synExtra = [];
            if (sArt.healPct > 0) {
              var shHp = Math.round(d.pMaxHp * sArt.healPct * syn.scale);
              d.pHp = Math.min(d.pMaxHp, d.pHp + shHp);
              synExtra.push("回血 +" + app.formatNum(shHp));
              if ((syn.key === "healer" || syn.key === "phoenix") && protag.meridianInjuryDays > 0) {
                protag.meridianInjuryDays = 0;
                synExtra.push("滌除經脈暗傷");
              }
            }
            if (sArt.lifesteal > 0) {
              var lsHp = Math.round(pDmg * sArt.lifesteal);
              d.pHp = Math.min(d.pMaxHp, d.pHp + lsHp);
              synExtra.push("血焰吸魂 +" + app.formatNum(lsHp));
            }
            if (sArt.reflect) {
              var refDmg = Math.round(baseEDmg * 0.55 * syn.scale);
              pDmg += refDmg;
              synExtra.push("星軌反彈 +" + app.formatNum(refDmg));
            }
            note = ally.name + "激發【默契 " + syn.tier + " 階奧義 · " + sArt.name + "】與你靈肉共振連攜出擊" + (pureMult > 1 ? "（純愛 ×1.6！）" : "") + (synExtra.length ? "（" + synExtra.join(" · ") + "）" : "") + "！";
          } else {
            pDmg = Math.round((basePDmg * 1.42 + ally.atk * 0.40) * pureMult);
            eDmg = Math.round(baseEDmg * 0.48);
            note = ally.name + "瞬息掠至你身側雙劍合璧" + (pureMult > 1 ? "（一生一世純愛合擊威力 ×1.6！）" : "") + "，同時替你擋下大半反震劍氣（" + ally.name + "好感 +5 · 默契達 100 可解鎖宗門奧義）！";
          }
        } else {
          pDmg = Math.round(basePDmg * 1.35);
          note = "你獨自凝聚" + this.getProtagSectName(w) + "本源真元借天地靈氣發動合擊一劍！";
        }
      } else if (moveId === "secret_ultimate") {
        d.usedUltimate = true;
        var ultName = (protag.fami === 0 ? "合歡無極秘術" : (this.getProtagSectName(w) + "無極秘術"));
        var ultScale = 1.65;
        var ultExtras = [];
        var learnedList = w.learnedSectArts || [];
        var activeSectArt = learnedList.length > 0 && app.getSectArtById ? app.getSectArtById(learnedList[learnedList.length - 1]) : null;
        if (activeSectArt) {
          ultName = "師門秘傳 · " + activeSectArt.name;
          ultScale += activeSectArt.ultScale || 0.18;
        } else if (w.sword && w.sword.forged) { ultName = "太虛本命破空斬"; ultScale += 0.25; }
        else if (protag.constitution === "chunyang") { ultName = "純陽焚天破妄掌"; ultScale += 0.22; }
        else if (protag.constitution === "xuanyin") { ultName = "玄陰攝魂鎖靈陣"; ultScale += 0.20; }
        else if (protag.constitution === "yaoti") { ultName = "荒古太初裂天爪"; ultScale += 0.25; }
        else if (protag.constitution === "qinglian") { ultName = "青蓮淨世鎮魔印"; ultScale += 0.18; }
        else if (protag.constitution === "meigu") { ultName = "魅骨攝心絕響"; ultScale += 0.18; }
        var jxLv = this.getManualLevel("jianxin", w);
        ultScale += jxLv * 0.08;
        pDmg = Math.round(basePDmg * ultScale);
        eDmg = Math.round(baseEDmg * (activeSectArt && activeSectArt.ultGuard ? Math.max(0.30, 0.65 - activeSectArt.ultGuard) : 0.65));
        if (activeSectArt && activeSectArt.ultHeal > 0) {
          var uHeal = Math.round(d.pMaxHp * activeSectArt.ultHeal);
          d.pHp = Math.min(d.pMaxHp, d.pHp + uHeal);
          ultExtras.push("回血 +" + app.formatNum(uHeal));
        }
        if (activeSectArt && activeSectArt.ultLeech > 0) {
          var uLeech = Math.round(pDmg * activeSectArt.ultLeech);
          d.pHp = Math.min(d.pMaxHp, d.pHp + uLeech);
          ultExtras.push("噬魂吸氣 +" + app.formatNum(uLeech));
        }
        if (activeSectArt && activeSectArt.ultReflect) {
          var uRef = Math.round(baseEDmg * 0.28);
          pDmg += uRef;
          ultExtras.push("星斗反震 +" + app.formatNum(uRef));
        }
        note = "你傾力引動專屬絕學「" + ultName + "」，璀璨靈罡撕裂長空重創敵首" + (ultExtras.length ? "（" + ultExtras.join(" · ") + "）" : "") + "！";
      } else if (moveCfg.beats === eMove) {
        pDmg = Math.round(basePDmg * 1.55);
        eDmg = Math.round(baseEDmg * 0.50);
        note = "招式完美剋制對方「" + eCfg.name + "」，順勢壓制對手！";
      } else if (eCfg.beats === moveId) {
        pDmg = Math.round(basePDmg * 0.65);
        eDmg = Math.round(baseEDmg * 1.35);
        note = "遭對方「" + eCfg.name + "」看破先機，承受了較重反擊！";
      } else {
        note = "雙方各施絕學正面硬撼，靈氣餘波震盪四野！";
      }

      if (moveId === "spirit_guard") {
        var healHp = Math.round(d.pMaxHp * 0.14);
        d.pHp = Math.min(d.pMaxHp, d.pHp + healHp);
        eDmg = Math.round(eDmg * 0.6);
      }

      d.eHp = Math.max(0, d.eHp - pDmg);
      d.pHp = Math.max(0, d.pHp - eDmg);
      d.log.push("【第 " + d.round + " 合】你使出「" + moveCfg.name + "」對陣「" + eCfg.name + "」：" + note + "（敵 -" + app.formatNum(pDmg) + " / 我 -" + app.formatNum(eDmg) + "）");

      if (d.eHp <= 0 || d.pHp <= 0 || d.round >= d.maxRounds) {
        d.finished = true;
        var pRatio = d.pHp / d.pMaxHp;
        var eRatio = d.eHp / d.eMaxHp;
        d.won = (d.eHp <= 0) || (d.pHp > 0 && pRatio >= eRatio);
        this.resolveDuelOutcome(d);
      } else {
        d.round++;
        d.enemyIntent = pick(["sword_strike", "spirit_guard", "charm_disrupt"]);
      }
      app.Audio.click();
      this.emit("duelUpdated", d);
      return d;
    },

    autoResolveDuel: function () {
      var d = this.activeDuel;
      if (!d || d.finished) return d;
      var counterMap = { sword_strike: "spirit_guard", spirit_guard: "charm_disrupt", charm_disrupt: "sword_strike" };
      while (d && !d.finished) {
        var pickMove = !d.usedArtifact ? "artifact_burst" : (counterMap[d.enemyIntent] || "sword_strike");
        this.playDuelRound(pickMove);
      }
      return d;
    },

    resolveDuelOutcome: function (d) {
      var w = this.world;
      var protag = w.protagonist;
      var enemy = this.getPerson(d.enemyId);
      if (!enemy) return;
      var hpPctLeft = clamp(d.pHp / Math.max(1, d.pMaxHp), 0.25, 1);
      protag.atk = Math.max(1, Math.round(protag.atk * (0.65 + hpPctLeft * 0.35)));

      if (d.won) {
        d.log.push("【鬥法告捷】你以精妙招式力克「" + enemy.name + "」，大獲全勝！");
        if (d.context === "tournament") {
          var tier = protag.levelL;
          var lootM = (this.getDestinyConfig(w).lootMult || 1);
          var tr = w.tournamentRun;
          if (tr && tr.stage < tr.maxStage) {
            var stageLabel = tr.stage === 1 ? "初賽" : "半決賽";
            var nextLabel = tr.stage === 1 ? "半決賽" : "總決賽";
            var subPrize = Math.round(220 * (tier + 1) * lootM);
            w.money += subPrize;
            tr.totalPrize = (tr.totalPrize || 0) + subPrize;
            protag.atk = Math.min(this.getMaxAtk(protag, w), protag.atk + Math.round(this.getMaxAtk(protag, w) * 0.30));
            this.addLog("【宗門大比" + stageLabel + "勝出】" + app.pLink(protag) + "擊敗" + app.pLink(enemy) + "晉級" + nextLabel + "，暫獲賞金 " + subPrize + " 靈石並運功回氣三成！", {
              aboutProtag: true, highlight: "gold", personIds: [0, enemy.id]
            });
            tr.stage++;
            var nextRivalId = tr.rivalIds[tr.stage - 1];
            var nextRival = this.getPerson(nextRivalId);
            if (nextRival && nextRival.live) {
              nextRival.known = true;
              this.queueModal({
                type: "choices",
                title: "宗門大比 · 晉級" + nextLabel + "！",
                body: "恭喜你力克「" + enemy.name + "」通過" + stageLabel + "（已得賞金 " + tr.totalPrize + " 靈石）！\n" + nextLabel + "對手已登台：「" + nextRival.name + "」（" + this.getSectJobText(nextRival) + " · 武力 " + app.formatNum(nextRival.atk) + "）。\n你當前已回氣至武力 " + app.formatNum(protag.atk) + "，是否繼續迎戰？",
                choices: [
                  {
                    label: "乘勝追擊 · 立即登台迎戰" + nextLabel + "對手「" + nextRival.name + "」！",
                    desc: "挺進下一輪角逐九州魁首終極法寶與成就！",
                    onPick: function () { Engine.startTacticalDuel(nextRival.id, "tournament"); }
                  },
                  {
                    label: "見好就收 · 保全元氣退出本屆後續比試",
                    desc: "保留已贏得的 " + tr.totalPrize + " 靈石並安全退場",
                    onPick: function () {
                      w.tournamentRun = null;
                      Engine.addLog("【見好就收】" + app.pLink(protag) + "止步" + nextLabel + "前主動退賽，安然帶走 " + tr.totalPrize + " 靈石。", { aboutProtag: true, personIds: [0] });
                    }
                  }
                ],
                onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); }
              });
            } else {
              w.tournamentRun = null;
            }
          } else {
            w.tournamentRun = null;
            var prize = Math.round(620 * (tier + 1) * lootM);
            var eq = app.createRandomEquipment(clamp(tier + 2, 2, 7));
            w.money += prize; w.equips.push(eq); protag.lvupBonus += 10;
            if (w.stats) w.stats.tourneyChampCount = (w.stats.tourneyChampCount || 0) + 1;
            this.addLog("【九州宗門大比 · 連戰奪魁】" + app.pLink(protag) + "於總決賽力挫" + app.pLink(enemy) + "奪得九州魁首！贏得 " + prize + " 靈石、" + app.EQUIP_GRADES[eq.grade].name + "法寶「" + eq.name + "」且突破率 +10%！", {
              aboutProtag: true, highlight: "gold", personIds: [0, enemy.id]
            });
            this.addMemory({
              type: "milestone",
              title: "九州魁首 · 宗門大比奪冠",
              subtitle: "力壓群雄擊敗" + enemy.name + "奪得「" + eq.name + "」",
              paragraphs: ["凌霄廣場萬修矚目之下，你歷經初賽、半決賽與總決賽重重血戰，終以一記精妙仙法壓服決賽強敵" + enemy.name + "，榮登本屆九州宗門大比魁首之位，聲名響徹十大仙門。"],
              results: ["九州宗門大比總冠軍（靈石 +" + prize + " · 突破 +10%）", "獲頒" + app.EQUIP_GRADES[eq.grade].name + "法寶「" + eq.name + "」"],
              personIds: [0, enemy.id]
            });
            var admirerT = this.pickEncounterCandidate(w, null, true);
            if (admirerT) {
              admirerT.known = true; admirerT.love = clamp(admirerT.love + 18, 0, 100);
              this.addLog("【聞名結交】大比封冠後，仰慕你風采的" + app.pLink(admirerT) + "（" + this.getSectJobText(admirerT) + "）主動上台祝賀結緣！", { aboutProtag: true, highlight: "pink", personIds: [0, admirerT.id] });
            }
            this.checkAchievements();
          }
        } else if (d.context === "tower") {
          var fl = (app.TRIAL_TOWER_FLOORS || []).find(function (f) { return f.floor === d.towerFloor; });
          if (fl) {
            var isFirstClear = (w.towerFloorCleared || 0) < fl.floor;
            if (isFirstClear) w.towerFloorCleared = fl.floor;
            var tMoney = isFirstClear ? fl.money : Math.round(fl.money * 0.35);
            var tDust = isFirstClear ? fl.dust : Math.max(1, Math.floor(fl.dust * 0.3));
            w.money += tMoney;
            w.spiritDust = (w.spiritDust || 0) + tDust;
            var tEqMsg = "";
            if (isFirstClear) {
              var tEq = app.createRandomEquipment(fl.equipGrade);
              w.equips.push(tEq);
              tEqMsg = "與首通法寶「" + tEq.name + "」";
            }
            this.addLog("【九霄試煉塔破關】" + app.pLink(protag) + "成功攻克「" + fl.name + "」，獲靈石 +" + tMoney + "、器魂石 +" + tDust + tEqMsg + "！", {
              aboutProtag: true, highlight: "gold", personIds: [0]
            });
          }
        } else if (d.context === "immortal") {
          var celEq = app.createRandomEquipment(7);
          w.equips.push(celEq);
          w.immortalMerit = (w.immortalMerit || 0) + 250;
          w.yang += 3;
          enemy.love = clamp((enemy.love || 20) + 12, 0, 100);
          this.addLog("【太虛論道奪魁】" + app.pLink(protag) + "於九天星台力克上界仙尊" + app.pLink(enemy) + "，贏得天階仙寶「" + celEq.name + "」、仙功 +250、純粹陽氣 +3！", {
            aboutProtag: true, highlight: "gold", personIds: [0, enemy.id]
          });
          this.addMemory({
            type: "milestone",
            title: "太虛論道 · 力克仙尊" + enemy.name,
            subtitle: "上界星台切磋贏得「" + celEq.name + "」",
            paragraphs: ["九天仙霞漫捲，你與上界仙尊" + enemy.name + "於星台交鋒三合，終以妙法力壓群倫。" + enemy.name + "慨然讚嘆你風華絕世，拱手贈予天階仙寶「" + celEq.name + "」以結仙緣。"],
            results: ["獲贈天階法寶「" + celEq.name + "」", "太虛仙功 +250 · 純粹陽氣 +3"],
            personIds: [0, enemy.id]
          });
        } else {
          // Reuse full Winner's Verdict flow by temporarily letting protagonist win cleanly
          var origAtk = protag.atk;
          var origEnemyAtk = enemy.atk;
          protag.atk = Math.max(origAtk, origEnemyAtk + 10);
          this.attackNpc(enemy.id);
          protag.atk = origAtk;
        }
      } else {
        d.log.push("【鬥法惜敗】「" + enemy.name + "」技高一籌，你穩住氣息先行退避！");
        if (d.context === "immortal") {
          w.immortalMerit = (w.immortalMerit || 0) + 60;
          this.addLog("【太虛論道切磋】" + app.pLink(protag) + "與上界仙尊" + app.pLink(enemy) + "切磋三合雖稍遜半招，仍悟得上界妙理，仙功 +60！", {
            aboutProtag: true, highlight: "gold", personIds: [0, enemy.id]
          });
        } else if (d.context === "tower") {
          w.lastTowerMonth = w.year * 12 + w.month;
          var tExpLoss = Math.round(this.getMaxExp(protag) * 0.10);
          protag.exp = Math.max(0, protag.exp - tExpLoss);
          protag.atk = Math.max(1, Math.round(protag.atk * 0.55));
          protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 12);
          this.addLog("【試煉塔敗退】" + app.pLink(protag) + "闖蕩九霄試煉塔第 " + (d.towerFloor || 1) + " 重慘遭守關傀儡擊潰，靈氣倒退 -" + app.formatNum(tExpLoss) + "、經脈暗傷 12 日且本月禁入試煉塔！", {
            aboutProtag: true, highlight: "danger", personIds: [0]
          });
        } else {
          if (d.context === "tournament") {
            w.tournamentRun = null;
            var tStake = Math.min(w.money, 140 * (protag.levelL + 1));
            w.money = Math.max(0, w.money - tStake);
            protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 10);
            this.addReputation("righteous", -5);
            this.addLog("【宗門大比折戟】" + app.pLink(protag) + "於會武台上不敵" + app.pLink(enemy) + "惜敗出局，損失賽事押注 " + tStake + " 靈石並添經脈暗傷 10 日。", {
              aboutProtag: true, highlight: "danger", personIds: [0, enemy.id]
            });
          } else {
            this.addMutualEnemy(protag, enemy);
            enemy.love = Math.max(0, enemy.love - 25);
            // Real partner-assist consequence on defeat: ally wounded or even abducted!
            if (d.usedAlly && d.allyId) {
              var aFail = this.getPerson(d.allyId);
              if (aFail && aFail.live) {
                aFail.atk = Math.max(1, Math.round(aFail.atk * 0.45));
                aFail.meridianInjuryDays = Math.max(aFail.meridianInjuryDays || 0, 15);
                if (aFail.specialType) {
                  aFail.spiritRestDays = 35;
                  this.addLog("【靈伴重創護主】" + app.pLink(aFail) + "為掩護你撤離遭" + app.pLink(enemy) + "重創，被迫退回本源休養 35 日！", {
                    aboutProtag: true, highlight: "danger", personIds: [0, aFail.id, enemy.id]
                  });
                } else if ((enemy.fami === 20 || enemy.lust >= 55) && Math.random() < 0.35) {
                  this.createRescueMission(aFail, enemy, "助戰落敗為掩護主角反遭強敵擄走");
                } else {
                  this.addLog("【伴侶同受重創】助戰的" + app.pLink(aFail) + "在敗退中替你硬受餘波，身負經脈暗傷 15 日！", {
                    aboutProtag: true, highlight: "danger", personIds: [0, aFail.id]
                  });
                }
              }
            }
            if (protag.pregnant) this.checkPrenatalRisk(protag, "三回合策略鬥法慘敗受震");
            if (!protag.fly && enemy.age >= 16 && !enemy.specialType && !this.isBloodKin(protag, enemy) &&
                (enemy.fami === 20 || enemy.lust >= 55 || enemy.levelL >= protag.levelL) && Math.random() < 0.42) {
              this.captureProtagAsCauldron(enemy, "三回合策略鬥法敗北遭敵修生擒");
            }
          }
          this.addLog("【鬥法惜敗】" + app.pLink(protag) + "與" + app.pLink(enemy) + "交鋒三合稍遜一籌，退回療傷整頓。", {
            aboutProtag: true, highlight: "danger", personIds: [0, enemy.id]
          });
        }
      }
      this.emit("tick", w);
    },

    // --- Every-8-Year Grand Righteous-Demon War (正魔大戰) ---

    triggerRighteousDemonWar: function () {
      var w = this.world;
      var protag = w.protagonist;
      if (!w || !protag || !protag.live || protag.fly) return null;
      w.lastWarYear = w.year;
      var pn = app.pLink(protag);
      var mySectName = this.getProtagSectName(w);
      var isDemonFami = protag.fami === 20;
      var myDipId = (protag.fami !== 9 && app.SECTS[protag.fami]) ? protag.fami : 0;

      this.queueModal({
        type: "choices",
        title: "九州浩劫 · 正魔大戰爆發",
        body: "血霧遮蔽天穹！魔域大軍傾巢而出進犯中州，凌霄宗與萬劍山吹響正道聚賢號角，十宗戰火全面點燃。\n身處風暴眼的你，決定在這場生死未卜的曠世大戰中採取何種立場（戰場兇險，實力不足恐遭重創甚至被擒！）：",
        choices: [
          {
            label: isDemonFami ? "反戈暗助正道守界退魔" : ("高舉" + mySectName + "旗幟助正道守界除魔"),
            desc: "勝則獲正道重賞與清譽 +25 · 敗則重傷掉修為甚至遭魔將生擒為爐鼎！",
            onPick: function () {
              var winRate = clamp(0.42 + protag.levelL * 0.07 + (protag.atk / Math.max(1, Engine.getMaxAtk(protag, w))) * 0.16, 0.38, 0.86);
              if (Math.random() < winRate) {
                Engine.addReputation("righteous", 25);
                var eq = app.createRandomEquipment(clamp(protag.levelL + 2, 4, 7));
                w.equips.push(eq);
                var prize = 600 * (protag.levelL + 1);
                w.money += prize;
                protag.lvupBonus += 8;
                var allies = Engine.getAllPersons().filter(function (x) {
                  return !x.isProtagonist && x.live && !x.fly && x.known && !Engine.isNpcAbducted(x) && !x.isCauldron && (x.fami === 1 || x.fami === 4 || x.fami === 6);
                });
                for (var i = 0; i < allies.length; i++) allies[i].love = clamp(allies[i].love + 12, 0, 100);
                if (myDipId !== 1 && myDipId !== 20) {
                  w.sectDiplomacy = (w.sectDiplomacy || []).filter(function (d) {
                    return !((d.sectA === myDipId && d.sectB === 1) || (d.sectA === 1 && d.sectB === myDipId));
                  });
                  w.sectDiplomacy.unshift({ id: "dip_war_r_" + w.year, sectA: myDipId, sectB: 1, type: "alliance", title: "正魔大戰功成，" + mySectName + "與凌霄正道結為生死盟友", sinceYear: w.year });
                  if (w.sectDiplomacy.length > 6) w.sectDiplomacy.length = 6;
                }
                Engine.addLog("【正魔大戰 · 正道功臣】" + pn + "於正魔大戰力斬魔將立下赫赫戰功，獲贈 " + prize + " 靈石、" + app.EQUIP_GRADES[eq.grade].name + "法寶「" + eq.name + "」且突破 +8%！", { aboutProtag: true, highlight: "gold", personIds: [0] });
                Engine.addMemory({ type: "milestone", title: "正魔大戰 · 護界立功", subtitle: "第 " + w.year + " 年正魔浩劫", paragraphs: ["十宗血戰三日三夜，你率眾馳援正道防線擊潰魔潮，贏得九州正道一致敬仰與豐厚戰功賞賜。"], results: ["正道清譽 +25 · 突破 +8%", "獲法寶「" + eq.name + "」與 " + prize + " 靈石"], personIds: [0] });
              } else {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.45));
                protag.exp = Math.max(0, protag.exp - Math.round(Engine.getMaxExp(protag) * 0.15));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 22);
                var demCap = Engine.pickEncounterCandidate(w, [20], true);
                if (demCap && demCap.live && !demCap.fly && !demCap.isCauldron && !Engine.isNpcAbducted(demCap) && !Engine.isBloodKin(protag, demCap) && Math.random() < 0.42) {
                  demCap.known = true;
                  Engine.captureProtagAsCauldron(demCap, "正魔大戰正面敗北遭魔域強者生擒");
                } else {
                  Engine.addLog("【正魔大戰 · 戰敗重創】" + pn + "馳援前線反被魔潮包圍擊潰，修為震盪倒退 15%、經脈暗傷 22 日，九死一生撤回山門！", { aboutProtag: true, highlight: "danger", personIds: [0] });
                }
              }
            }
          },
          {
            label: "趁戰亂暗中潛入戰場古遺跡奪寶",
            desc: "成則奪巨額靈石、器魂石與秘技 · 敗則誤觸古殺陣空手而歸且損財重傷！",
            onPick: function () {
              var lootRate = clamp(0.50 + Engine.getManualLevel("qiankun", w) * 0.08 + protag.levelL * 0.04, 0.45, 0.88);
              if (Math.random() < lootRate) {
                var gLoot = 950 * (protag.levelL + 1);
                w.money += gLoot;
                w.spiritDust = (w.spiritDust || 0) + 6;
                var mList = (app.SECRET_MANUALS || []).filter(function (m) { return (w.manuals[m.id] || 0) < m.maxLv; });
                var gainedM = "";
                if (mList.length > 0) {
                  var pickedM = pick(mList);
                  w.manuals[pickedM.id] = (w.manuals[pickedM.id] || 0) + 1;
                  gainedM = "與上古秘技" + pickedM.name;
                }
                Engine.addLog("【正魔大戰 · 亂中奪寶】" + pn + "趁正魔雙方激戰不休暗入廢墟，滿載 " + gLoot + " 靈石、器魂石 ×6 " + gainedM + " 悄然抽身！", { aboutProtag: true, highlight: "gold", personIds: [0] });
              } else {
                var lostW = Math.round(w.money * 0.18);
                w.money = Math.max(0, w.money - lostW);
                protag.atk = Math.max(1, Math.round(protag.atk * 0.60));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 16);
                Engine.addLog("【古陣反噬】" + pn + "潛入戰場遺跡卻誤觸殘留誅仙殺陣，非但一無所獲，更折損 " + lostW + " 靈石並身負暗傷 16 日！", { aboutProtag: true, highlight: "danger", personIds: [0] });
              }
            }
          },
          {
            label: isDemonFami ? "率魔域諸部鐵蹄直搗正道寶庫" : "與魔域暗通款曲，聯手掠奪名門寶庫",
            desc: "成則獲魔威 +25、陽氣 +4 與高階丹藥 · 敗則遭正道長老圍堵重創損譽！",
            onPick: function () {
              var raidRate = clamp(0.46 + protag.levelL * 0.06, 0.42, 0.84);
              if (Math.random() < raidRate) {
                Engine.addReputation("demonic", 25);
                w.yang += 4;
                var dLoot = clamp(protag.levelL + 2, 2, 9);
                w.dans[dLoot] += 2;
                var demons = Engine.getAllPersons().filter(function (x) {
                  return !x.isProtagonist && x.live && !x.fly && x.known && !Engine.isNpcAbducted(x) && !x.isCauldron && x.fami === 20;
                });
                for (var i = 0; i < demons.length; i++) demons[i].love = clamp(demons[i].love + 15, 0, 100);
                if (myDipId !== 20) {
                  w.sectDiplomacy = (w.sectDiplomacy || []).filter(function (d) {
                    return !((d.sectA === myDipId && d.sectB === 20) || (d.sectA === 20 && d.sectB === myDipId));
                  });
                  w.sectDiplomacy.unshift({ id: "dip_war_d_" + w.year, sectA: myDipId, sectB: 20, type: "alliance", title: mySectName + "於正魔大戰與魔域暗結血盟，威震天下", sinceYear: w.year });
                  if (w.sectDiplomacy.length > 6) w.sectDiplomacy.length = 6;
                }
                Engine.addLog("【正魔大戰 · 魔道稱尊】" + pn + "攜手魔域強者突襲靈脈庫房，奪得純粹陽氣 +4 與「" + app.DANS[dLoot].name + "」×2，魔威震懾九州！", { aboutProtag: true, highlight: "danger", personIds: [0] });
              } else {
                Engine.addReputation("righteous", -20);
                protag.atk = Math.max(1, Math.round(protag.atk * 0.48));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 20);
                var rCap = Engine.pickEncounterCandidate(w, [1, 4], true);
                if (rCap && rCap.live && !rCap.fly && Math.random() < 0.35) {
                  rCap.known = true;
                  Engine.captureProtagAsCauldron(rCap, "勾結魔域襲擊寶庫失手遭正道強者擒押");
                } else {
                  Engine.addLog("【劫庫敗露】" + pn + "勾結魔域暗襲寶庫行跡敗露，遭正道護陣重創逃遁，清譽大跌 -20 且身負暗傷 20 日！", { aboutProtag: true, highlight: "danger", personIds: [0] });
                }
              }
            }
          }
        ],
        onChoice: function (ch) {
          if (ch && ch.onPick) ch.onPick();
          Engine.evaluateAndUnlockEndings();
          app.Audio.chime();
          Engine.emit("tick", w);
        }
      });
      return true;
    },

    // --- Multi-Round Live Bidding Auction (即時喊價拍賣行) ---

    activeAuction: null,

    startLiveAuction: function () {
      var w = this.world;
      var protag = w.protagonist;
      if (!w || !protag || !protag.live || this.isProtagRestricted(w)) return null;

      // Pick 3 named NPC rival bidders (prioritizing at least 1 known wealthy lover if available; exclude abducted & cauldrons!)
      var knownRich = this.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.known && x.love >= 70 && !x.specialType && !x.isCauldron && !this.isNpcAbducted(x);
      }.bind(this)).sort(function (a, b) { return b.love - a.love; });
      var bidderPool = this.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.age >= 18 && !x.specialType && !x.isCauldron && !this.isNpcAbducted(x) &&
          (x.fami === 8 || x.fami === 4 || x.fami === 1 || x.fami === 20 || x.job >= 1);
      }.bind(this));
      var rivals = [];
      if (knownRich.length > 0) {
        rivals.push(knownRich[0]);
        bidderPool = bidderPool.filter(function (x) { return x.id !== knownRich[0].id; });
      }
      for (var i = 0; rivals.length < 3 && bidderPool.length > 0; i++) {
        var idx = Math.floor(Math.random() * bidderPool.length);
        rivals.push(bidderPool.splice(idx, 1)[0]);
      }

      // Build 4 exciting auction lots: High-tier Equip, Secret Manual, Rare Pill + v17 Rare Headline Special!
      var eqLot = app.createRandomEquipment(clamp(protag.levelL + 2, 4, 7));
      var manAvail = (app.SECRET_MANUALS || []).filter(function (m) { return (w.manuals[m.id] || 0) < m.maxLv; });
      var manLot = manAvail.length ? pick(manAvail) : app.SECRET_MANUALS[0];
      var danIdx = Math.random() < 0.5 ? 12 : 13;
      var rarePool = (app.AUCTION_RARE_ITEMS || []).filter(function (ri) {
        if (ri.id === "rare_cauldron_lot" && this.getDestinyConfig(w).pureLoveOnly) return false;
        return true;
      }.bind(this));
      var rarePick = rarePool.length ? pick(rarePool) : null;

      var lots = [
        {
          id: "lot_eq", kind: "equip", eq: eqLot,
          name: app.EQUIP_GRADES[eqLot.grade].name + "法寶「" + eqLot.name + "」",
          desc: app.EQUIP_SLOTS[eqLot.slot].name + " · " + app.EFFECT_LABELS[eqLot.effectType].name + " +" + eqLot.value + app.EFFECT_LABELS[eqLot.effectType].suffix,
          basePrice: 800 + protag.levelL * 300,
          currentBid: 800 + protag.levelL * 300,
          maxRivalBid: Math.round((800 + protag.levelL * 300) * 1.65),
          highestBidderId: null,
          highestBidderName: "底價待拍",
          sold: false
        },
        {
          id: "lot_man", kind: "manual", manualId: manLot.id,
          name: "上古殘卷 " + manLot.name,
          desc: "拍得後立即習得／精進一級：" + manLot.desc,
          basePrice: 650 + protag.levelL * 220,
          currentBid: 650 + protag.levelL * 220,
          maxRivalBid: Math.round((650 + protag.levelL * 220) * 1.55),
          highestBidderId: null,
          highestBidderName: "底價待拍",
          sold: false
        },
        {
          id: "lot_dan", kind: "dan", danIdx: danIdx,
          name: "奇丹「" + app.DANS[danIdx].name + "」",
          desc: app.DANS[danIdx].desc,
          basePrice: 1200,
          currentBid: 1200,
          maxRivalBid: 2100,
          highestBidderId: null,
          highestBidderName: "底價待拍",
          sold: false
        }
      ];
      if (rarePick) {
        lots.push({
          id: "lot_rare", kind: "rare", rareId: rarePick.id,
          name: "【壓軸絕品】" + rarePick.name,
          desc: rarePick.desc,
          basePrice: rarePick.basePrice,
          currentBid: rarePick.basePrice,
          maxRivalBid: Math.round(rarePick.basePrice * 1.75),
          highestBidderId: null,
          highestBidderName: "底價待拍",
          sold: false
        });
      }

      this.activeAuction = {
        lotIndex: 0,
        lots: lots,
        rivalIds: rivals.map(function (r) { return r.id; }),
        log: ["地下拍賣行紅燈高掛，今宵共計 " + lots.length + " 件奇珍異寶輪番登場！場內雲集各方富豪與熟識大能。"],
        finished: false
      };
      this.emit("openAuction", this.activeAuction);
      return this.activeAuction;
    },

    bidAuction: function (stepPct) {
      var auc = this.activeAuction;
      if (!auc || auc.finished) return auc;
      var w = this.world;
      var protag = w.protagonist;
      var lot = auc.lots[auc.lotIndex];
      if (!lot || lot.sold) return auc;

      var nextPrice = lot.highestBidderId === null
        ? lot.basePrice
        : Math.round(lot.currentBid * (1 + (stepPct || 0.12)));
      if (w.money < nextPrice) {
        this.emit("toast", "靈石不足（本次出價需 " + nextPrice + " 靈石，持有 " + app.formatNum(w.money) + "）！");
        return auc;
      }

      lot.currentBid = nextPrice;
      lot.highestBidderId = 0;
      lot.highestBidderName = protag.name;
      auc.log.push("你舉牌喊價 " + nextPrice + " 靈石競標「" + lot.name + "」！") ;

      // Check rival NPC reaction (including Rich Devoted Non-Kin Lover Stepping In to Pay For You!)
      var rivals = auc.rivalIds.map(function (id) { return this.getPerson(id); }.bind(this)).filter(Boolean);
      var richLover = rivals.find(function (r) {
        return r.known && r.love >= 80 && !this.isBloodKin(protag, r) && (!r.enemyIds || r.enemyIds.indexOf(0) === -1);
      }.bind(this));
      var responder = rivals.length ? pick(rivals) : null;
      if (richLover && Math.random() < 0.36) {
        richLover.love = clamp(richLover.love + 8, 0, 100);
        richLover.lust = clamp((richLover.lust || 0) + 6, 0, 100);
        auc.log.push("【摯愛豪擲買單！】貴賓包廂內的" + richLover.name + "（" + this.getSectJobText(richLover) + "）含笑揚聲：「這件「" + lot.name + "」，我替" + protag.name + "全數包下了！」全場無不羨煞（你零花費免費獲寶，對方好感 +8）！");
        this.finalizeAuctionLot(true, richLover);
      } else if (responder && responder.known && responder.love >= 75) {
        auc.log.push("【熟人讓價】包廂內的" + responder.name + "（" + this.getSectJobText(responder) + "）見是你出價，微笑收牌道：「既然" + protag.name + "心儀此物，在下便成人之美！」");
        this.finalizeAuctionLot(true, null);
      } else if (responder && nextPrice < lot.maxRivalBid && Math.random() < 0.62) {
        var rBid = Math.min(lot.maxRivalBid, Math.round(nextPrice * 1.15));
        lot.currentBid = rBid;
        lot.highestBidderId = responder.id;
        lot.highestBidderName = responder.name;
        auc.log.push(responder.name + "（" + this.getSectJobText(responder) + "）加價至 " + rBid + " 靈石勢在必得！");
      } else {
        auc.log.push("全場無人再敢跟價——拍賣師落槌成交！");
        this.finalizeAuctionLot(true, null);
      }
      app.Audio.click();
      this.emit("auctionUpdated", auc);
      return auc;
    },

    passAuctionLot: function () {
      var auc = this.activeAuction;
      if (!auc || auc.finished) return auc;
      var lot = auc.lots[auc.lotIndex];
      if (lot && !lot.sold) {
        auc.log.push("你放棄競拍「" + lot.name + "」，該珍品由其他貴賓拍走。");
        this.finalizeAuctionLot(false, null);
      }
      this.emit("auctionUpdated", auc);
      return auc;
    },

    finalizeAuctionLot: function (playerWon, giftedByNpc) {
      var auc = this.activeAuction;
      var w = this.world;
      var protag = w.protagonist;
      var lot = auc.lots[auc.lotIndex];
      lot.sold = true;
      var paid = giftedByNpc ? 0 : lot.currentBid;
      if (playerWon && lot.highestBidderId === 0 && (giftedByNpc || w.money >= lot.currentBid)) {
        if (!giftedByNpc) w.money -= lot.currentBid;
        var extraEffectTxt = "";
        if (lot.kind === "equip") {
          w.equips.push(lot.eq);
        } else if (lot.kind === "dan") {
          w.dans[lot.danIdx]++;
        } else if (lot.kind === "manual") {
          if (!w.manuals) w.manuals = {};
          w.manuals[lot.manualId] = Math.min(5, (w.manuals[lot.manualId] || 0) + 1);
          protag.atk = this.getMaxAtk(protag, w);
        } else if (lot.kind === "rare") {
          if (lot.rareId === "twin_pill") {
            w.guaranteedTwinBuff = (w.guaranteedTwinBuff || 0) + 1;
            extraEffectTxt = "（下次懷孕 100% 必誕雙胞胎麟兒！）";
          } else if (lot.rareId === "root_spring") {
            if (protag.linggen > 0) {
              this.upgradeSpiritualRoot(protag, 0);
              protag.atk = this.getMaxAtk(protag, w);
              extraEffectTxt = "（主角靈根蛻變為「" + this.getLinggenText(protag) + "」！）";
            } else {
              protag.lvupBonus += 15;
              extraEffectTxt = "（主角已達極品靈根，轉為突破機率 +15%！）";
            }
          } else if (lot.rareId === "tribulation_lotus") {
            protag.fuBonus = (protag.fuBonus || 0) + 20;
            protag.lvupBonus += 8;
            extraEffectTxt = "（渡劫致死率永久 -20% · 突破率 +8%！）";
          } else if (lot.rareId === "peace_jade") {
            var foes = this.getAllPersons().filter(function (x) {
              return !x.isProtagonist && x.live && !x.fly && x.enemyIds && x.enemyIds.indexOf(0) !== -1;
            }).sort(function (a, b) { return b.atk - a.atk; });
            if (foes.length > 0) {
              var pac = foes[0];
              this.removeMutualEnemy(protag, pac);
              pac.known = true;
              pac.starred = true;
              pac.love = 55;
              extraEffectTxt = "（已徹底化解與強敵「" + pac.name + "」的血仇並化敵為友，好感重塑為 55！）";
            } else {
              w.yang += 2;
              protag.lvupBonus += 10;
              extraEffectTxt = "（當前無血仇宿敵，古玉靈氣轉為陽氣 +2、突破 +10%！）";
            }
          } else if (lot.rareId === "rare_cauldron_lot") {
            if (this.getDestinyConfig(w).pureLoveOnly) {
              w.yang += 4;
              protag.exp = Math.min(this.getMaxExp(protag), protag.exp + Math.round(this.getMaxExp(protag) * 0.35));
              extraEffectTxt = "（純愛模式折換靈氣 +35%、陽氣 +4！）";
            } else {
              var bmCands = this.getAllPersons().filter(function (x) {
                return !x.isProtagonist && x.live && !x.fly && !x.isCauldron && !this.isNpcAbducted(x) &&
                  x.partnerId !== 0 && !x.isConsortOfProtag && x.masterId !== 0 && protag.masterId !== x.id &&
                  !this.isBloodKin(protag, x) && !x.specialType && x.age >= 18;
              }.bind(this));
              var rareBody = bmCands.find(function (x) { return !!x.constitution; }) || (bmCands.length ? pick(bmCands) : null);
              if (rareBody) {
                if (!rareBody.constitution) rareBody.constitution = pick(Object.keys(app.CONSTITUTIONS || { xuanyin: 1 }));
                this.captureAsCauldron(rareBody.id, "blackmarket");
                extraEffectTxt = "（已將稀有體質「" + rareBody.name + "」收入洞府爐鼎閣！）";
              }
            }
          }
        }
        this.addLog(
          (giftedByNpc ? ("【拍賣贈寶】" + app.pLink(giftedByNpc) + "豪擲重金替" + app.pLink(protag) + "拍下並贈予「" + lot.name + "」") : ("【拍賣落槌】" + app.pLink(protag) + "以 " + paid + " 靈石力壓群豪拍得「" + lot.name + "」")) + extraEffectTxt,
          { aboutProtag: true, highlight: giftedByNpc ? "pink" : "gold", personIds: giftedByNpc ? [0, giftedByNpc.id] : [0] }
        );
        app.Audio.chime();
        if (!giftedByNpc && lot.currentBid >= 800 && Math.random() < 0.38) {
          auc.ambushLot = lot;
        }
      }
      if (auc.lotIndex < auc.lots.length - 1) {
        auc.lotIndex++;
        auc.log.push("—— 下一件拍品登場：「" + auc.lots[auc.lotIndex].name + "」（起拍 " + auc.lots[auc.lotIndex].basePrice + " 靈石）——");
      } else {
        auc.finished = true;
        auc.log.push("今宵地下拍賣會圓滿落幕！");
        if (auc.ambushLot) {
          this.triggerAuctionAmbush(auc.ambushLot);
        }
      }
      this.emit("tick", w);
    },

    // --- Multi-Ending Legacy Evaluation (多結局輪迴圖鑑) ---

    evaluateAndUnlockEndings: function () {
      var w = this.world;
      var p = w && w.protagonist;
      if (!w || !p) return [];
      var unlocked = this.getUnlockedEndings();
      var newly = [];
      var partner = p.partnerId !== null ? this.getPerson(p.partnerId) : null;
      var livingChildren = (p.childrenIds || []).map(function (id) { return this.getPerson(id); }.bind(this)).filter(Boolean);
      var hasGrandchild = livingChildren.some(function (c) { return c.childrenIds && c.childrenIds.length > 0; });

      var cs = w.customSect || {};
      var hasCustomLv3 = !!w.customSectName && ((cs.arrayLv || 1) >= 3 || (cs.veinLv || 1) >= 3 || (cs.hallLv || 1) >= 3);
      var masterIds = (w.formerMasterIds || []).slice();
      if (p.masterId !== null && p.masterId !== undefined && masterIds.indexOf(p.masterId) === -1) masterIds.push(p.masterId);
      var hasMasterTaboo = masterIds.some(function (mid) {
        var mObj = this.getPerson(mid);
        return !!(mObj && mObj.live && mObj.love >= 95 && (mObj.partnerId === 0 || mObj.isConsortOfProtag));
      }.bind(this));
      var cauldronsNow = this.getCauldrons ? this.getCauldrons().length : 0;

      var checks = {
        ascend_pair: !!(partner && partner.live && partner.love >= 95 && (p.levelL >= 6 || p.fly)),
        harem_emperor: !!(partner && (p.concubineIds || []).length >= 3),
        demon_sovereign: !!((w.reputation && w.reputation.demonic >= 60) || (this.getSectAffinity(20, w).tier >= 2 && p.levelL >= 3)),
        clan_patriarch: (livingChildren.length >= 3 || hasGrandchild),
        sect_hegemon: (p.job >= 3 && (w.issuedDecreeCount || 0) >= 1),
        lone_immortal: (p.levelL >= 8 || p.fly),
        custom_sect_lord: hasCustomLv3,
        master_taboo: hasMasterTaboo,
        cauldron_rebel: !!(w.wasEverCauldron && w.cauldronMasterId === null && p.levelL >= 6),
        heart_demon_lord: !!(((w.reputation && w.reputation.demonic >= 90) || (w.stats && (w.stats.heartDemonCleared || 0) >= 2)) && p.levelL >= 5),
        pure_love_eternal: !!(partner && partner.live && (p.concubineIds || []).length === 0 && cauldronsNow === 0 && (w.destinyMode === "pure_love" || p.levelL >= 7 || p.fly) && (p.levelL >= 7 || p.fly)),
        immortal_emperor: !!(w.inImmortalRealm && (w.immortalMerit || 0) >= 600 && !!w.immortalFaction)
      };

      var cat = app.ENDINGS_CATALOG || [];
      for (var i = 0; i < cat.length; i++) {
        var e = cat[i];
        if (checks[e.id] && !unlocked[e.id]) {
          unlocked[e.id] = { unlockedAt: this.getDateStr(w), protagName: p.name };
          newly.push(e);
          this.addLog("【解鎖仙途結局 · " + e.name + "】恭喜達成里程碑結局「" + e.name + "」！已永久載入輪迴圖鑑（" + e.legacyDesc + "）！", {
            aboutProtag: true, highlight: "gold", personIds: [0]
          });
        }
      }
      if (newly.length > 0) {
        this.saveUnlockedEndings(unlocked);
        this.emit("toast", "解鎖新輪迴結局：「" + newly[0].name + "」（已永久生效下世加成）！");
      }
      return newly;
    },

    // --- QoL: Monthly One-Click Batch Greeting & Navigation Red-Dot Badges ---

    batchGreetStarred: function () {
      var w = this.world;
      var protag = w.protagonist;
      if (!w || !protag || !protag.live) return 0;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("統一傳信問候他人", w));
        return 0;
      }
      var curM = w.year * 12 + w.month;
      if (w.lastBatchGreetMonth === curM) {
        this.emit("toast", "本月已向全體關注人物群發過靈鶴問候，待下月再敘情誼吧！");
        return 0;
      }
      var curDayG = this.getTotalDays(w);
      var starred = this.getStarredPersons().filter(function (x) {
        return x.live && !x.fly && x.known && !this.isNpcAbducted(x) && !x.isCauldron &&
          curDayG >= (x.resentmentUntilDay || 0) && (!x.enemyIds || x.enemyIds.indexOf(0) === -1);
      }.bind(this));
      if (starred.length === 0) {
        this.emit("toast", "目前沒有可問候的在世關注人物。");
        return 0;
      }
      w.lastBatchGreetMonth = curM;
      var curDay = this.getTotalDays(w);
      var boostMult = 1 + this.getManualLevel("wanhua", w) * 0.10 + this.getLegacyBonuses().lovePct / 100;
      var gain = Math.max(3, Math.round(3 * boostMult));
      for (var i = 0; i < starred.length; i++) {
        starred[i].love = clamp(starred[i].love + gain, 0, 100);
        starred[i].lastContactDay = curDay;
      }
      this.addLog("【飛鶴齊問】" + app.pLink(protag) + "向全體 " + starred.length + " 位關注知己寄去溫言問候與靈茶禮盒（全員好感 +" + gain + "）！", {
        aboutProtag: true, highlight: "pink", personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", "已一鍵問候 " + starred.length + " 位關注人物（全員好感 +" + gain + "）！");
      this.emit("tick", w);
      return starred.length;
    },

    getNotificationBadges: function () {
      var w = this.world;
      if (!w || !w.protagonist) return { abode: false, gazette: false, slips: false };
      var curM = w.year * 12 + w.month;
      var curQ = w.year * 4 + Math.floor((w.month - 1) / 3);
      var restricted = this.isProtagRestricted(w);
      var inFormalSect = w.protagonist.fami !== 9;
      var canStipend = !restricted && inFormalSect && w.lastStipendMonth !== curM;
      var canLecture = !restricted && inFormalSect && w.protagonist.job >= 1 && w.lastLectureQuarter !== curQ;
      var canDecree = !restricted && inFormalSect && w.protagonist.job >= 3 && w.lastDecreeYear !== w.year;
      var canCustomT = !restricted && !!(w.customSectName && w.protagonist.fami === 100 && w.lastCustomTributeMonth !== curM);
      var showSlipDot = (!w.config || w.config.notifyOnSlip !== false) && this.getUnreadSlipCount() > 0;
      return {
        abode: canStipend || canLecture || canDecree || canCustomT || (!restricted && !!w.pendingVisitor),
        gazette: !!w.unreadGazette,
        slips: showSlipDot
      };
    },

    // --- Interactive Jade Slip Private Correspondence Inbox ---

    getUnreadSlipCount: function () {
      var w = this.world;
      if (!w || !w.jadeSlips) return 0;
      var c = 0;
      for (var i = 0; i < w.jadeSlips.length; i++) {
        if (!w.jadeSlips[i].replied) c++;
      }
      return c;
    },

    generateJadeSlip: function (forceSender, forceCategory, silentLog) {
      var w = this.world;
      if (!w || !w.protagonist) return null;
      var protag = w.protagonist;
      if (!w.jadeSlips) w.jadeSlips = [];
      var sender = forceSender || null;
      if (!sender) {
        var cands = [];
        var curDaySlip = this.getTotalDays(w);
        for (var k in w.persons) {
          if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
          var np = w.persons[k];
          if (!np.live || !np.known || np.age < 15 || this.isNpcAbducted(np) || np.isCauldron) continue;
          if (curDaySlip < (np.resentmentUntilDay || 0)) continue;
          if (np.fly && !w.inImmortalRealm) continue;
          // Prefer starred, lovers, disciples, children, or notable rivals
          if (np.starred || np.partnerId === 0 || np.isConsortOfProtag || np.masterId === 0 ||
              (np.parents && np.parents.indexOf(0) !== -1) || np.love >= 20 || np.love <= -10) {
            cands.push(np);
          }
        }
        if (cands.length === 0) return null;
        sender = pick(cands);
      }

      var cat = forceCategory || null;
      if (!cat) {
        var isKinSender = this.isBloodKin(protag, sender);
        var isChildOrDisc = (sender.masterId === 0) || isKinSender;
        var isSpouseOrConsort = !isKinSender && ((sender.partnerId === 0) || sender.isConsortOfProtag || !!sender.pregnant);
        var marriedOther = this.isMarriedToOther(sender) || !!sender.blessedMarriage;
        var otherLoversCnt = this.getStarredPersons().filter(function (x) {
          return x.id !== sender.id && x.live && x.love >= 45 && !this.isMarriedToOther(x) && !this.isBloodKin(protag, x);
        }.bind(this)).length;
        if (sender.love <= -10) cat = "rival_taunt";
        else if (marriedOther) cat = "secret_tip";
        else if (isKinSender) cat = Math.random() < 0.7 ? "heir_guidance" : "secret_tip";
        else if (isChildOrDisc && Math.random() < 0.7) cat = "heir_guidance";
        else if (isSpouseOrConsort && Math.random() < 0.65) cat = "consort_care";
        else if (sender.love >= 45 && otherLoversCnt >= 1 && Math.random() < 0.45) cat = "jealous_probe";
        else if (sender.love >= 30 && Math.random() < 0.6) cat = "miss_invite";
        else cat = "secret_tip";
      }

      var tpl = app.JADE_SLIP_TEMPLATES && app.JADE_SLIP_TEMPLATES[cat];
      if (!tpl) return null;
      var call = (sender.nicknameForProtag && sender.nicknameForProtag.trim()) ? sender.nicknameForProtag.trim() : protag.name;
      var fmt = function (str) {
        return String(str || "")
          .replace(/\{NPC\}/g, sender.name)
          .replace(/\{PROTAG\}/g, protag.name)
          .replace(/\{CALL\}/g, call);
      };
      var slip = {
        id: w.nextSlipId++,
        senderId: sender.id,
        senderName: sender.name,
        category: cat,
        tag: tpl.tag,
        title: (sender.romanceTitle ? "【" + sender.romanceTitle + "】" : "") + tpl.title,
        body: fmt(tpl.body),
        year: w.year,
        month: w.month,
        day: w.day,
        replied: false,
        chosenIdx: -1,
        replyText: ""
      };
      w.jadeSlips.unshift(slip);
      if (w.jadeSlips.length > 30) w.jadeSlips.length = 30;
      if (!silentLog) {
        this.addLog("【傳訊玉簡】收到" + app.pLink(sender) + "飛傳而來的「" + tpl.tag + "」（點擊頂部「玉簡」可親筆回覆）。", {
          aboutProtag: true, highlight: cat === "rival_taunt" ? "danger" : "pink", personIds: [0, sender.id]
        });
        this.emit("newSlip", slip);
      }
      return slip;
    },

    // v21: Automatically resolve urgent rescue blood-letter slips when captivity ends (rescued / escaped / deceased)
    resolveAbductionSlips: function (victimId, statusText) {
      var w = this.world;
      if (!w || !w.jadeSlips || victimId === null || victimId === undefined) return 0;
      var resolved = 0;
      for (var i = 0; i < w.jadeSlips.length; i++) {
        var sl = w.jadeSlips[i];
        if (sl && !sl.replied && sl.category === "urgent_rescue" && sl.senderId === victimId) {
          sl.replied = true;
          sl.replyText = statusText || "【事件已結案】該名修士已非遭擄受困狀態，此封血書已自動歸檔。";
          resolved++;
        }
      }
      return resolved;
    },

    // v21: Explicitly archive/mark read any single unread slip or all stale/unread slips so inbox never jams
    dismissJadeSlip: function (slipId) {
      var w = this.world;
      if (!w || !w.jadeSlips) return false;
      for (var i = 0; i < w.jadeSlips.length; i++) {
        if (w.jadeSlips[i].id === slipId) {
          if (!w.jadeSlips[i].replied) {
            w.jadeSlips[i].replied = true;
            w.jadeSlips[i].replyText = "【已閱歸檔】你收起這封玉簡，未再另行回訊。";
          }
          this.emit("tick", w);
          return true;
        }
      }
      return false;
    },

    dismissAllUnreadSlips: function () {
      var w = this.world;
      if (!w || !w.jadeSlips) return 0;
      var cnt = 0;
      for (var i = 0; i < w.jadeSlips.length; i++) {
        if (!w.jadeSlips[i].replied) {
          w.jadeSlips[i].replied = true;
          w.jadeSlips[i].replyText = "【已閱歸檔】已統一標記為已閱。";
          cnt++;
        }
      }
      if (cnt > 0) this.emit("tick", w);
      return cnt;
    },

    replyJadeSlip: function (slipId, choiceIdx) {
      var w = this.world;
      if (!w || !w.jadeSlips) return { ok: false, msg: "玉簡不存在。" };
      var slip = null;
      for (var i = 0; i < w.jadeSlips.length; i++) {
        if (w.jadeSlips[i].id === slipId) { slip = w.jadeSlips[i]; break; }
      }
      if (!slip || slip.replied) return { ok: false, msg: "此封玉簡已回覆過。" };
      var protag = w.protagonist;
      var npc = this.getPerson(slip.senderId);
      // If this is an urgent rescue slip whose sender is no longer abducted or dead, archive it gracefully!
      if (slip.category === "urgent_rescue" && (!npc || !npc.live || !this.isNpcAbducted(npc))) {
        slip.replied = true;
        slip.replyText = (!npc || !npc.live)
          ? "【已結案歸檔】該名修士已不在人世，此封血書已歸檔。"
          : "【已結案歸檔】" + npc.name + "目前已經脫困重獲自由，無須再行營救。";
        this.emit("toast", slip.replyText);
        this.emit("tick", w);
        return { ok: true, reply: slip.replyText };
      }
      // Archive normal slips gracefully when sender is already deceased (no cost charged!)
      if (!npc || !npc.live) {
        slip.replied = true;
        slip.replyText = "【已歸檔】寄信人已不在人世，此封舊簡已珍藏歸檔。";
        this.emit("toast", slip.replyText);
        this.emit("tick", w);
        return { ok: true, reply: slip.replyText };
      }
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("飛訊回覆傳音玉簡", w));
        return { ok: false, msg: "身陷受困狀態" };
      }
      var tpl = app.JADE_SLIP_TEMPLATES && app.JADE_SLIP_TEMPLATES[slip.category];
      var choiceList = (slip.choices && slip.choices.length) ? slip.choices : (tpl && tpl.choices ? tpl.choices : null);
      if (!choiceList || !choiceList[choiceIdx]) return { ok: false, msg: "無效的回覆選項。" };
      var ch = choiceList[choiceIdx];
      if (ch.actionType === "rescueNow" && this.isPostpartum(protag)) {
        this.emit("toast", "產後靜養保護期內暫不可動武強闖敵巢營救，請待靜養期滿或改選他策！");
        return { ok: false, msg: "產後靜養期" };
      }
      if (ch.moneyCost && w.money < ch.moneyCost) {
        this.emit("toast", "靈石不足（隨簡資助需 " + ch.moneyCost + " 靈石）！");
        return { ok: false, msg: "靈石不足" };
      }
      if (ch.moneyCost) w.money -= ch.moneyCost;
      if (ch.money) w.money += ch.money;
      if (ch.exp) protag.exp = Math.min(this.getMaxExp(protag), protag.exp + ch.exp);
      if (ch.lvup) protag.lvupBonus = (protag.lvupBonus || 0) + ch.lvup;
      if (ch.allure) this.addReputation("allure", ch.allure);
      if (ch.righteous) this.addReputation("righteous", ch.righteous);
      if (ch.demonic) this.addReputation("demonic", ch.demonic);

      // Handle special urgent rescue blood-letter actions directly from Jade Slip!
      var rescueTriggered = false;
      if (ch.actionType === "sectPressure" && npc && npc.live) {
        npc.sectRescueBoost = Math.min(0.65, (npc.sectRescueBoost || 0) + 0.30);
        this.addReputation("righteous", 5);
      } else if (ch.actionType === "smuggleEscape" && npc && npc.live) {
        npc.escapeBoost = Math.min(0.65, (npc.escapeBoost || 0) + 0.32);
      } else if (ch.actionType === "rescueNow") {
        rescueTriggered = true;
      }

      var curDay = this.getTotalDays(w);
      if (npc && npc.live) {
        if (ch.love) {
          var lMult = (ch.love > 0) ? (1 + this.getManualLevel("wanhua", w) * 0.10 + this.getLegacyBonuses().lovePct / 100) : 1;
          npc.love = clamp(npc.love + Math.round(ch.love * lMult), -100, 100);
        }
        if (ch.lust && npc.age >= 16 && !this.isBloodKin(protag, npc)) npc.lust = clamp((npc.lust || 0) + ch.lust, 0, 100);
        if (ch.targetExp) npc.exp = Math.min(this.getMaxExp(npc), npc.exp + ch.targetExp);
        if (ch.targetLvup) npc.lvupBonus = (npc.lvupBonus || 0) + ch.targetLvup;
        if (ch.guestArrive && !npc.fly && !this.isMarriedToOther(npc) && !this.isNpcAbducted(npc) &&
            !npc.isCauldron && !this.isAbodePermanentResident(npc, w) && (!npc.enemyIds || npc.enemyIds.indexOf(0) === -1)) {
          npc.guestUntilDay = Math.max(npc.guestUntilDay || 0, curDay + 14);
        }
        npc.lastContactDay = curDay;
        if (ch.love > 0) this.checkRomanceMilestones(npc);
      }

      var call = (npc && npc.nicknameForProtag && npc.nicknameForProtag.trim()) ? npc.nicknameForProtag.trim() : protag.name;
      var replyStr = String(ch.reply || "")
        .replace(/\{NPC\}/g, slip.senderName)
        .replace(/\{PROTAG\}/g, protag.name)
        .replace(/\{CALL\}/g, call);
      slip.replied = true;
      slip.chosenIdx = choiceIdx;
      slip.replyText = replyStr;

      this.addLog("【回覆玉簡】" + app.pLink(protag) + "回覆了" + (npc ? app.pLink(npc) : slip.senderName) + "的傳訊：「" + ch.label + "」——" + replyStr, {
        aboutProtag: true, highlight: slip.category === "urgent_rescue" ? "danger" : "pink", personIds: npc ? [0, npc.id] : [0]
      });
      app.Audio.chime();
      this.emit("toast", "已飛訊回覆 " + slip.senderName + "！");
      if (rescueTriggered) {
        if (slip.missionId && (w.activeRescues || []).some(function (r) { return r.id === slip.missionId; })) {
          this.attemptRescueNpc(slip.missionId);
        } else if (npc && this.isNpcAbducted(npc)) {
          this.rescueLongTermCaptive(npc.id);
        }
      }
      this.emit("tick", w);
      return { ok: true, reply: replyStr };
    },

    // --- Post-Ascension Upper Realm: Taixu Immortal Domain (太虛仙域) ---

    enterImmortalRealm: function () {
      var w = this.world;
      if (!w || !w.protagonist) return false;
      var protag = w.protagonist;
      protag.levelL = 9;
      protag.levelS = 0;
      protag.fly = true;
      w.inImmortalRealm = true;
      w.gameEnded = false;
      w.imprisonedBy = null;
      w.cauldronMasterId = null;
      w.cauldronVigilance = 0;
      w.immortalMerit = (w.immortalMerit || 0) + 100;
      if (protag.job >= 2 && protag.fami !== 100) this.handleSectSuccession(protag);

      // Auto-ascend deeply devoted Dao Partner if alive & love >= 95
      var partnerNote = "";
      if (protag.partnerId !== null) {
        var dp = this.getPerson(protag.partnerId);
        if (dp && dp.live && !dp.fly && dp.love >= 95) {
          dp.fly = true;
          dp.abductedBy = null;
          dp.longTermCaptive = false;
          dp.isCauldron = false;
          if (w.activeRescues) w.activeRescues = w.activeRescues.filter(function (r) { return r.victimId !== dp.id && r.captorId !== dp.id; });
          if (this.resolveAbductionSlips) this.resolveAbductionSlips(dp.id, "【道契共飛 · 已結案】" + dp.name + "感應道契仙光隨你共赴太虛仙域，脫離凡塵危困。");
          this.cleanupMasterDiscipleOnExit(dp, "ascend");
          this.handleSectSuccession(dp);
          dp.levelL = 9;
          dp.levelS = 0;
          dp.exp1 = this.getMaxExp1(dp);
          dp.atk = this.getMaxAtk(dp, w);
          partnerNote = "正室道侶" + app.pLink(dp) + "感應道契仙光，與你十指緊扣共赴太虛仙域！";
        }
      }

      this.addLog("【踏入太虛仙域】" + app.pLink(protag) + "駕馭九天仙霞步入上界「太虛仙域」，開啟不朽仙君新篇！" + partnerNote + "（點擊頂部「仙域」可召見飛升道侶、接引下界摯愛或降仙光庇佑宗族！）", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      this.addMemory({
        type: "milestone",
        title: "太虛仙域 · 步入上界行宮",
        subtitle: "白日飛升後不朽仙途再續新章",
        paragraphs: ["九重天門於雲海之上轟然敞開，萬丈仙輝垂落凡塵。你一步踏入傳說中的「太虛仙域」，星河垂幕、瑤池生霧，過往飛升的故人皆在上界靜候重逢，而凡塵摯愛與宗族子孫亦可憑你的無上仙力接引賜福。"],
        results: ["開啟「太虛仙域」終盤行宮系統", "初始仙功 +100"],
        personIds: [0]
      });
      this.evaluateAndUnlockEndings();
      this.checkAchievements();
      this.savePastLifeRelic();
      app.Audio.chime();
      this.emit("toast", "已踏入上界「太虛仙域」！可從頂部導覽開啟仙域行宮！");
      this.emit("tick", w);
      return true;
    },

    // --- v11 Advanced Systems: Harem Drama, Child Milestones, Birthday Party, Immortal Expansion, Past-Life Relic, 205 Gallery & Novel Export ---

    getHaremCandidates: function () {
      var w = this.world;
      if (!w) return [];
      var curDayH = this.getTotalDays(w);
      var out = [];
      for (var k in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
        var np = w.persons[k];
        if (!np.live || !np.known || np.age < 16) continue;
        if (np.fly && !w.inImmortalRealm) continue;
        if (this.isMarriedToOther(np) || np.blessedMarriage) continue;
        if (this.isNpcAbducted(np) || np.isCauldron) continue;
        if (this.isBloodKin(w.protagonist, np)) continue;
        if (np.enemyIds && np.enemyIds.indexOf(0) !== -1) continue;
        if (curDayH < (np.resentmentUntilDay || 0)) continue;
        if (np.partnerId === 0 || np.isConsortOfProtag || np.love >= 65) out.push(np);
      }
      out.sort(function (a, b) {
        var sa = (a.partnerId === 0 ? 60 : 0) + (a.isConsortOfProtag ? 30 : 0) + a.love;
        var sb = (b.partnerId === 0 ? 60 : 0) + (b.isConsortOfProtag ? 30 : 0) + b.love;
        return sb - sa;
      });
      return out;
    },

    triggerHaremDrama: function (manualTrigger) {
      var w = this.world;
      if (!w || !w.protagonist || this.isProtagRestricted(w)) {
        if (manualTrigger && w && this.isProtagRestricted(w)) {
          this.emit("toast", this.getProtagRestrictedMsg("召開洞府後宮調停", w));
        }
        return false;
      }
      var curM = w.year * 12 + w.month;
      if (w.lastHaremDramaMonth === curM) {
        if (manualTrigger) this.emit("toast", "本月已於後宮調停過一次，待下月再聚茶敘吧！");
        return false;
      }
      // Require at least one official Dao Partner or Consort before triggering harem rank/consort drama!
      if (!this.hasOfficialHarem(w)) {
        if (manualTrigger) this.emit("toast", "須先結立正室道侶或冊封側君道伴後，方可開啟洞府後宮調停！");
        return false;
      }
      var cands = this.getHaremCandidates();
      if (cands.length < 2) {
        if (manualTrigger) this.emit("toast", "需至少有 2 位正室、側君或未婚高好感（≥65）心上人方可召開後宮調停！");
        return false;
      }
      w.lastHaremDramaMonth = curM;
      var a = cands[0];
      var rest = cands.slice(1);
      var b = pick(rest);
      var offCnt = this.getOfficialHaremCount(w);
      var evPool = (app.HAREM_DRAMA_EVENTS || []).filter(function (e) {
        return !e.requiresMultipleOfficial || offCnt >= 2;
      });
      var ev = pick(evPool.length ? evPool : (app.HAREM_DRAMA_EVENTS || []));
      if (!ev) return false;

      var fmt = function (s) { return String(s || "").replace(/\{A\}/g, a.name).replace(/\{B\}/g, b.name); };
      this.queueModal({
        type: "choices",
        title: ev.title,
        body: fmt(ev.body) + "\n\n（當前洞府後宮和睦度：" + Math.round(w.haremHarmony || 50) + " / 100 · 達 70 解鎖「後宮和睦」3P–6P 共修效率 +25% 加成）",
        choices: ev.choices.map(function (c, i) {
          return { label: fmt(c.label), desc: fmt(c.desc), idx: i };
        }),
        onChoice: function (picked) {
          var idx = typeof picked === "number" ? picked : (picked && picked.idx !== undefined ? picked.idx : 0);
          var c = ev.choices[idx] || ev.choices[0];
          w.haremHarmony = clamp((w.haremHarmony || 50) + (c.harmony || 0), 0, 100);
          if (c.costMoney) w.money = Math.max(0, w.money - c.costMoney);
          if (c.heartDemon && Engine.adjustHeartDemon) Engine.adjustHeartDemon(c.heartDemon);
          if (c.loveA) a.love = clamp(a.love + c.loveA, 0, 100);
          if (c.lustA) a.lust = clamp((a.lust || 0) + c.lustA, 0, 100);
          if (c.loveB) b.love = clamp(b.love + c.loveB, 0, 100);
          if (c.lustB) b.lust = clamp((b.lust || 0) + c.lustB, 0, 100);
          if (c.sday) { a.sday = (a.sday || 0) + c.sday; b.sday = (b.sday || 0) + c.sday; }
          if (c.exp) w.protagonist.exp = Math.min(Engine.getMaxExp(w.protagonist), w.protagonist.exp + c.exp);
          if (c.allure) Engine.addReputation("allure", c.allure);
          if (c.righteous) Engine.addReputation("righteous", c.righteous);
          var rep = fmt(c.reply);
          Engine.addLog("【後宮調停】" + rep + "（後宮和睦度：" + Math.round(w.haremHarmony) + "/100" + (w.haremHarmony >= 70 ? " · 後宮和睦加成生效中" : "") + "）", {
            aboutProtag: true, highlight: (c.harmony || 0) >= 0 ? "pink" : "danger", personIds: [0, a.id, b.id]
          });
          Engine.emit("toast", "後宮和睦度更新為 " + Math.round(w.haremHarmony) + "/100！");
          Engine.emit("tick", w);
        }
      });
      return true;
    },

    triggerChildMilestone: function (child, ageStage) {
      var w = this.world;
      if (!child || !w || !app.CHILD_MILESTONES || !app.CHILD_MILESTONES[ageStage]) return false;
      if (!child.childMilestonesDone) child.childMilestonesDone = {};
      if (child.childMilestonesDone[ageStage]) return false;
      child.childMilestonesDone[ageStage] = true;

      var cfg = app.CHILD_MILESTONES[ageStage];
      var otherParentId = (child.parents || []).find(function (pid) { return pid !== 0; });
      var otherParent = otherParentId !== undefined ? this.getPerson(otherParentId) : null;
      var parentName = otherParent ? otherParent.name : "道侶";
      var fmt = function (s) {
        return String(s || "").replace(/\{CHILD\}/g, child.name).replace(/\{PARENT\}/g, parentName);
      };

      this.queueModal({
        type: "choices",
        title: cfg.title,
        body: fmt(cfg.body),
        choices: cfg.choices.map(function (c, i) { return { label: c.label, desc: c.desc, idx: i }; }),
        onChoice: function (picked) {
          var idx = typeof picked === "number" ? picked : (picked && picked.idx !== undefined ? picked.idx : 0);
          var ch = cfg.choices[idx] || cfg.choices[0];
          if (ch.tagId !== undefined && child.tags.indexOf(ch.tagId) === -1) child.tags.push(ch.tagId);
          if (ch.rareTag !== undefined && Math.random() < 0.45 && child.tags.indexOf(ch.rareTag) === -1) child.tags.push(ch.rareTag);
          if (ch.lvup) child.lvupBonus = (child.lvupBonus || 0) + ch.lvup;
          if (ch.love) child.love = clamp(child.love + ch.love, 0, 100);
          if (ch.expBonus) child.exp = Math.min(Engine.getMaxExp(child), child.exp + Math.round(Engine.getMaxExp(child) * ch.expBonus));
          if (ch.money) w.money += ch.money;
          if (ch.allure) Engine.addReputation("allure", ch.allure);
          if (ch.righteous) Engine.addReputation("righteous", ch.righteous);
          if (ch.protagLvup) w.protagonist.lvupBonus = (w.protagonist.lvupBonus || 0) + ch.protagLvup;
          if (ch.equipGrade !== undefined) {
            var giftEq = app.createRandomEquipment(ch.equipGrade);
            child.equipped[giftEq.slot] = giftEq;
          }
          child.atk = Engine.getMaxAtk(child, w);
          Engine.addLog("【" + cfg.stageName + "】愛子" + app.pLink(child) + "：" + ch.note, {
            aboutProtag: true, highlight: "gold", personIds: otherParent ? [0, child.id, otherParent.id] : [0, child.id]
          });
          if (ageStage === 15 || ageStage === 22) {
            var cSect = app.SECTS[child.fami] ? app.SECTS[child.fami].name : "合歡宗";
            Engine.addMemory({
              type: "milestone",
              title: (ageStage === 15 ? "及冠成人禮 · " + child.name + "長成" : "二十二歲自立論道 · " + child.name),
              subtitle: cSect + "青年修士 · " + Engine.getLinggenText(child),
              paragraphs: [
                ageStage === 15
                  ? "光陰似箭，昔日繈褓中的孩童如今歷經三歲抓周、六歲拜師、八歲開靈與少年苦修，終在十五歲及冠之年長成玉樹臨風的翩翩公子。"
                  : "轉眼間愛子已年滿二十二歲，修為精進、風姿成熟，月下竹亭與你平等論道、各自許下仙途宏願。",
                ch.note
              ],
              results: [
                ageStage === 15 ? "完成十五歲及冠成人禮培養" : "完成二十二歲自立論道成長里程碑",
                "突破機率 +" + (ch.lvup || 0) + "% · 親子好感 +" + (ch.love || 0),
                ageStage === 15 ? "現已具備繼承衣缽資格（可於設定切換由愛子續寫仙途）" : "愛子日後將於九州自主闖蕩並觸發獨立奇遇"
              ],
              personIds: otherParent ? [0, child.id, otherParent.id] : [0, child.id]
            });
          }
          app.Audio.chime();
          Engine.emit("tick", w);
        }
      });
      return true;
    },

    triggerProtagBirthday: function () {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!protag || !protag.live || this.isProtagRestricted(w)) return false;
      var guests = [];
      var curDayB = this.getTotalDays(w);
      for (var k in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
        var np = w.persons[k];
        if (!np.live || !np.known || this.isNpcAbducted(np) || np.isCauldron) continue;
        if (curDayB < (np.resentmentUntilDay || 0)) continue;
        if ((np.enemyIds && np.enemyIds.indexOf(0) !== -1) || (protag.enemyIds && protag.enemyIds.indexOf(np.id) !== -1)) continue;
        if (np.fly && !w.inImmortalRealm) continue;
        if (np.partnerId === 0 || np.isConsortOfProtag || this.isBloodKin(protag, np) || np.love >= 35) {
          guests.push(np);
        }
      }
      if (guests.length === 0) return false;
      guests.sort(function (a, b) {
        var sa = (a.partnerId === 0 ? 100 : 0) + (a.isConsortOfProtag ? 50 : 0) + a.love;
        var sb = (b.partnerId === 0 ? 100 : 0) + (b.isConsortOfProtag ? 50 : 0) + b.love;
        return sb - sa;
      });
      var topGuests = guests.slice(0, 5);
      w.lastBirthdayYear = w.year;

      var giftSummary = [];
      var moneyTotal = 0;
      for (var i = 0; i < topGuests.length; i++) {
        var g = topGuests[i];
        g.love = clamp(g.love + 3, 0, 100);
        var gTag = this.isMarriedToOther(g) ? (g.name + "（已婚故交 · 攜道侶致賀）") : g.name;
        if (i % 3 === 0) {
          var amt = 160 + g.levelL * 90;
          moneyTotal += amt;
          giftSummary.push(gTag + "奉上賀壽靈石 " + amt);
        } else if (i % 3 === 1) {
          var di = clamp(protag.levelL + 1, 0, 9);
          w.dans[di] = (w.dans[di] || 0) + 1;
          giftSummary.push(gTag + "獻上珍藏「" + app.DANS[di].name + "」");
        } else {
          w.spiritDust = (w.spiritDust || 0) + 1;
          giftSummary.push(gTag + "敬贈「淬靈仙塵」×1");
        }
      }
      if (moneyTotal > 0) w.money += moneyTotal;

      // Strictly exclude NPCs married to others (especially blessed marriages), blood kin, and postpartum companions from romantic birthday-night choices!
      var nightEligible = topGuests.filter(function (x) {
        if (x.age < 16) return false;
        if (this.isMarriedToOther(x) || x.blessedMarriage) return false;
        if (this.isBloodKin(protag, x)) return false;
        if (this.isPostpartum(x)) return false;
        return true;
      }.bind(this));
      var protagPostpartum = this.isPostpartum(protag);
      var nightChoices = nightEligible.slice(0, 4).map(function (g) {
        return {
          label: protagPostpartum
            ? ("宴後邀「" + g.name + "」於燭下促膝清談共度生辰靜夜")
            : ("宴後與「" + g.name + "」單獨共度生辰良宵"),
          desc: protagPostpartum
            ? "好感 +8 · 產後靜養期溫情相守 · 收錄生辰記憶冊"
            : "好感 +10 · 獨佔欲 +6 · 雙修默契 +8 · 收錄生辰記憶冊",
          gid: g.id
        };
      });
      var canDrunkIntimate = nightEligible.length > 0 && !protagPostpartum;
      nightChoices.push({
        label: "與眾位親友同醉花廳至天明",
        desc: canDrunkIntimate
          ? "在場賓客全員好感 +5 · 艷名 +6 · 酒酣耳熱後觸發「醉酒花廳親密長篇」（依在場適齡心上人自動展開 2P 或 NP 合歡）"
          : "在場賓客全員好感 +5 · 艷名 +6 · 推杯換盞談笑同歡至天明",
        gid: null
      });

      this.addLog("【主角生辰賀壽】今日乃" + app.pLink(protag) + " " + protag.age + " 歲芳辰！" + giftSummary.join("；") + "！", {
        aboutProtag: true, isBirthday: true, highlight: "gold", personIds: [0].concat(topGuests.map(function (x) { return x.id; }))
      });
      this.queueModal({
        type: "choices",
        dedupKey: "birthday_" + w.year,
        bypassCooldown: true,
        title: "洞府壽宴 · " + protag.name + " " + protag.age + " 歲生辰慶典",
        body: "紅燈高掛、仙釀飄香！今日是你 " + protag.age + " 歲生辰，眾位心上人、親眷與仙門故交齊聚洞府為你賀壽：\n· " + giftSummary.join("\n· ") + "\n\n酒過三巡夜色微醺，今夜生辰你打算如何度過？",
        choices: nightChoices,
        onChoice: function (ch) {
          if (ch && ch.gid) {
            var fav = Engine.getPerson(ch.gid);
            if (fav && fav.live) {
              var allowIntimateNight = !Engine.isPostpartum(protag) && !Engine.isPostpartum(fav);
              var voice = app.getArchetypeVoice ? app.getArchetypeVoice(fav, protag) : null;
              var line = (voice && voice.dateLine) ? voice.dateLine : "「願歲歲年年，今夜身畔都有我相伴。」";
              if (allowIntimateNight) {
                fav.love = clamp(fav.love + 10, 0, 100);
                fav.lust = clamp((fav.lust || 0) + 6, 0, 100);
                fav.sday = (fav.sday || 0) + 8;
                Engine.addLog("【生辰良宵】壽宴散後，" + app.pLink(protag) + "與" + app.pLink(fav) + "在月下紅紗帳中獨酌相擁，共度難忘芳辰之夜（好感 +10、默契 +8）！", {
                  aboutProtag: true, isBirthday: true, highlight: "pink", personIds: [0, fav.id]
                });
                Engine.addMemory({
                  type: "milestone",
                  title: "生辰良宵 · 與" + fav.name + "共度芳辰",
                  subtitle: protag.age + " 歲生辰之夜 · 洞府燈火長明",
                  paragraphs: [
                    "萬家燈火漸熄，你婉拒旁人挽留，獨自牽著" + fav.name + "步入暖帳深處。他眉眼含笑地輕撫你的臉頰，貼近耳畔低聲獻上生辰祝願：" + line
                  ],
                  results: ["與 " + fav.name + " 共度專屬生辰之夜", "好感 +10 · 獨佔欲 +6 · 雙修默契 +8"],
                  personIds: [0, fav.id]
                });
              } else {
                fav.love = clamp(fav.love + 8, 0, 100);
                Engine.addLog("【生辰靜夜】壽宴散後，" + app.pLink(fav) + "體恤產後靜養之身，只備溫茶暖衾與" + app.pLink(protag) + "促膝清談共度芳辰（好感 +8）！", {
                  aboutProtag: true, isBirthday: true, highlight: "gold", personIds: [0, fav.id]
                });
                Engine.addMemory({
                  type: "milestone",
                  title: "生辰靜夜 · 與" + fav.name + "燭下清談",
                  subtitle: protag.age + " 歲生辰之夜 · 產後靜養溫情相守",
                  paragraphs: [
                    "夜露漸深，" + fav.name + "細心為你披上暖袍、斟上溫熱安神靈茶，顧念產後調養而不逾越半分，只輕執你的手於燈下緩聲祝禱：" + line
                  ],
                  results: ["與 " + fav.name + " 溫情相守生辰靜夜", "好感 +8 · 守護產後休養"],
                  personIds: [0, fav.id]
                });
              }
            }
          } else {
            for (var j = 0; j < topGuests.length; j++) {
              topGuests[j].love = clamp(topGuests[j].love + 5, 0, 100);
            }
            Engine.addReputation("allure", 6);
            protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.08));
            Engine.addLog("【生辰同歡】" + app.pLink(protag) + "與洞府群英徹夜歡飲共賀生辰，賓客全員好感 +5！", {
              aboutProtag: true, isBirthday: true, highlight: "gold", personIds: [0]
            });
            // v20: Trigger Drunk Hall Intimate Scene (2P or 3P-6P NP!) with eligible adult romantic companions!
            Engine.triggerDrunkBanquetIntimacy(nightEligible);
          }
          app.Audio.chime();
          Engine.emit("tick", w);
        }
      });
      return true;
    },

    // v20: Drunk Hall Intimate Narrative triggered when celebrating until dawn with companions!
    triggerDrunkBanquetIntimacy: function (eligibleGuests) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || this.isPostpartum(protag)) return null;
      var pool = (eligibleGuests || []).filter(function (x) {
        return x && x.live && (!x.fly || w.inImmortalRealm) && x.age >= 16 && !this.isMarriedToOther(x) && !x.blessedMarriage &&
          !this.isNpcAbducted(x) && !x.isCauldron && !this.isPostpartum(x) && !this.isBloodKin(protag, x) &&
          !(x.enemyIds && x.enemyIds.indexOf(0) !== -1) && !(protag.enemyIds && protag.enemyIds.indexOf(x.id) !== -1);
      }.bind(this));
      if (!pool.length) return null;

      // Try to form a valid NP group (3P-6P) if >= 2 eligible companions are present; otherwise fall back to 2P
      var dCfg = this.getDestinyConfig(w);
      var picked = dCfg.pureLoveOnly ? pool.slice(0, 1) : pool.slice(0, 5);
      var tops = [];
      var bottoms = [];
      if (picked.length >= 2) {
        var allMembers = [protag].concat(picked);
        for (var i = 0; i < allMembers.length; i++) {
          var m = allMembers[i];
          if (m.role === "gong") tops.push(m);
          else if (m.role === "shou") bottoms.push(m);
        }
        // Assign switchable "hu" members so both tops and bottoms are populated
        for (var j = 0; j < allMembers.length; j++) {
          var hm = allMembers[j];
          if (hm.role !== "hu") continue;
          if (tops.length === 0) tops.push(hm);
          else if (bottoms.length === 0) bottoms.push(hm);
          else if (tops.length <= bottoms.length) tops.push(hm);
          else bottoms.push(hm);
        }
        // If all pure same-role with no hu, gracefully fall back to a compatible 2P pair if available
        if (tops.length === 0 || bottoms.length === 0) {
          picked = pool.filter(function (x) { return this.evaluatePairRoles(protag, x, false).allowed; }.bind(this)).slice(0, 1);
          tops = []; bottoms = [];
        }
      }

      if (picked.length >= 2 && tops.length >= 1 && bottoms.length >= 1) {
        var yangG = 0;
        var totalExp = 0;
        protag.lostYang = true;
        var lGainNp = this.gainLewdness(protag, 10);
        for (var k = 0; k < picked.length; k++) {
          var np = picked[k];
          if (!np.lostYang) yangG += this.extractYuanYang(protag, np);
          np.lostYang = true;
          np.sday = (np.sday || 0) + 12;
          np.lust = clamp((np.lust || 0) + 9, 0, 100);
          np.lastContactDay = this.getTotalDays(w);
          this.gainLewdness(np, 10);
          totalExp += Math.round(this.getMaxExp(protag) * 0.06);
        }
        protag.exp = Math.min(this.getMaxExp(protag), protag.exp + totalExp);
        var brokeList = [];
        var pregRes = [];
        for (var bi = 0; bi < bottoms.length; bi++) {
          var bObj = bottoms[bi];
          var leadT = tops[bi % tops.length];
          if (this.breakRearVirginity(leadT, bObj, true)) {
            brokeList.push({ top: leadT, bottom: bObj });
            if (leadT.isProtagonist) yangG += 2;
          }
          if (!bObj.pregnant) {
            var dadCand = pick(tops);
            if (this.checkCreampiePregnancy(dadCand, bObj, true, true)) {
              pregRes.push({ top: dadCand, bottom: bObj, isTwins: !!(bObj.pregnant && bObj.pregnant.isTwins) });
            }
          }
        }
        if (w.stats) {
          w.stats.dualCount = (w.stats.dualCount || 0) + 1;
          w.stats.groupCount = (w.stats.groupCount || 0) + 1;
          w.stats.maxGroupSize = Math.max(w.stats.maxGroupSize || 0, picked.length + 1);
          if (brokeList.length) w.stats.brokeAnyRear = true;
        }
        var resOpt = this.resolveIntimateOptions({ style: "random", artifactId: w.activeArtifactId || "", venue: "boudoir" }, w);
        var sceneNp = app.buildGroupIntimateScene(w, tops, bottoms, true, pregRes, brokeList, yangG, totalExp, {
          style: resOpt.style,
          styleWasRandom: true,
          lengthMode: "long",
          venue: "boudoir",
          artifactId: resOpt.effectiveArtifactId,
          lewdGain: lGainNp,
          contextTag: "drunk_banquet_np",
          isTrueLover: true
        });
        sceneNp.bannerKey = "boudoir";
        var pNames = picked.map(function (x) { return app.pLink(x); }).join("、");
        this.addLog(
          "【醉酒花廳 · " + (picked.length + 1) + "P 迷離合歡】生辰壽宴酒酣耳熱，" + app.pLink(protag) + "與" + pNames + "在暖燭花廳醉意失控、褪衣共赴巫山至天明" +
          (brokeList.length ? "（初破處男膜）" : "") + (pregRes.length ? "，且竟於微醺狂歡間喜結胎緣！" : "！"),
          { aboutProtag: true, isBirthday: true, highlight: pregRes.length ? "pregnant" : "pink", personIds: [0].concat(picked.map(function (x) { return x.id; })) }
        );
        this.addMemory({
          type: brokeList.length ? "firstRear" : (pregRes.length ? "pregnant" : "intimate"),
          title: sceneNp.title,
          subtitle: protag.age + " 歲生辰花廳醉歡 · " + sceneNp.roleSummary,
          paragraphs: sceneNp.paragraphs,
          results: sceneNp.results,
          tags: sceneNp.tags || [],
          bannerKey: "boudoir",
          personIds: [0].concat(picked.map(function (x) { return x.id; }))
        });
        this.checkAchievements();
        this.emit("openIntimateStory", { partnerId: picked.map(function (x) { return x.id; }), scene: sceneNp });
        return sceneNp;
      }

      // 2P Drunk Banquet Intimate Scene
      var soloCand = picked.find(function (x) { return this.evaluatePairRoles(protag, x, false).allowed; }.bind(this));
      if (!soloCand) return null;
      var pairEval = this.evaluatePairRoles(protag, soloCand, false);
      var chosenTopId = pairEval.forcedTopId !== null ? pairEval.forcedTopId : (protag.role === "gong" ? 0 : (soloCand.role === "gong" ? soloCand.id : pick([0, soloCand.id])));
      var pos = this.resolveTopBottom(protag, soloCand, chosenTopId);
      var isFirst2 = !soloCand.lostYang;
      var wasPreg2 = !!pos.bottom.pregnant;
      var yangG2 = isFirst2 ? this.extractYuanYang(protag, soloCand) : 0;
      protag.lostYang = true;
      soloCand.lostYang = true;
      var broke2 = this.breakRearVirginity(pos.top, pos.bottom, true);
      if (broke2 && pos.top.isProtagonist) yangG2 += 2;
      var preg2 = this.checkCreampiePregnancy(pos.top, pos.bottom, true, true);
      var expGain2 = Math.round(this.getMaxExp(protag) * 0.08);
      protag.exp = Math.min(this.getMaxExp(protag), protag.exp + expGain2);
      soloCand.sday = (soloCand.sday || 0) + 10;
      soloCand.lust = clamp((soloCand.lust || 0) + 8, 0, 100);
      soloCand.lastContactDay = this.getTotalDays(w);
      var lGainP2 = this.gainLewdness(protag, 7);
      var lGainN2 = this.gainLewdness(soloCand, 7);
      if (w.stats) {
        w.stats.dualCount = (w.stats.dualCount || 0) + 1;
        if (broke2) w.stats.brokeAnyRear = true;
      }
      var resOpt2 = this.resolveIntimateOptions({ style: "random", artifactId: "random", venue: "boudoir" }, w);
      var scene2 = app.buildIntimateScene(w, pos.top, pos.bottom, true, preg2, yangG2, expGain2, isFirst2, {
        brokeRearVirgin: broke2,
        wasAlreadyPregnant: wasPreg2,
        style: resOpt2.style,
        styleWasRandom: true,
        lengthMode: "long",
        venue: "boudoir",
        artifactId: resOpt2.effectiveArtifactId,
        lewdGainTop: pos.top.isProtagonist ? lGainP2 : lGainN2,
        lewdGainBot: pos.bottom.isProtagonist ? lGainP2 : lGainN2,
        contextTag: "drunk_banquet",
        isTrueLover: true
      });
      scene2.bannerKey = "boudoir";
      this.addLog(
        "【醉酒花廳 · 良宵沉淪】壽宴飲至夜深，酒意上頭的" + app.pLink(protag) + "與" + app.pLink(soloCand) + "趁著醉醺醺的曖昧氣氛倒進花廳錦榻纏綿至天明" +
        (broke2 ? "（初破後穴處男膜）" : "") + (preg2 ? "，且" + app.pLink(pos.bottom) + "竟因此有孕！" : "！"),
        { aboutProtag: true, isBirthday: true, highlight: preg2 ? "pregnant" : "pink", personIds: [0, soloCand.id] }
      );
      this.addMemory({
        type: broke2 ? "firstRear" : (preg2 ? "pregnant" : "intimate"),
        title: scene2.title,
        subtitle: protag.age + " 歲生辰花廳醉歡 · " + scene2.roleSummary,
        paragraphs: scene2.paragraphs,
        results: scene2.results,
        tags: scene2.tags || [],
        bannerKey: "boudoir",
        personIds: [0, soloCand.id]
      });
      this.checkAchievements();
      this.emit("openIntimateStory", { partnerId: soloCand.id, scene: scene2 });
      return scene2;
    },

    challengeImmortalElder: function () {
      var w = this.world;
      if (!w || !w.inImmortalRealm) return null;
      var curM = w.year * 12 + w.month;
      if (w.lastImmortalDuelMonth === curM) {
        this.emit("toast", "本月已登太虛星台論道切磋過，待下月再戰仙尊！");
        return null;
      }
      w.lastImmortalDuelMonth = curM;
      // Pick an eligible non-kin/non-consort/non-spirit ascended NPC or instantiate a roaming Immortal Elder strictly from NAME_POOL
      var elderPool = [];
      for (var k in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
        var p = w.persons[k];
        if (p.live && p.fly && p.partnerId !== 0 && !p.isConsortOfProtag && !p.specialType && p.masterId !== 0 && !this.isBloodKin(w.protagonist, p)) {
          elderPool.push(p);
        }
      }
      var elder = elderPool.length ? pick(elderPool) : null;
      if (!elder) {
        elder = createPerson(w, {
          fami: pick([1, 4, 5, 6, 20]),
          job: 3,
          age: randInt(1200, 3800),
          levelL: 9,
          levelS: 0,
          biasGood: true,
          known: true,
          love: 25,
          tags: [4, 29]
        });
        elder.fly = true;
        elder.immortalPortraitKey = app.pickImmortalPortrait ? app.pickImmortalPortrait(w) : "immortal_1";
        elder.atk = Math.round(w.protagonist.atk * (0.85 + Math.random() * 0.25));
        w.persons[elder.id] = elder;
        this.syncSeenPortraits(w);
      } else if (!elder.immortalPortraitKey && app.pickImmortalPortrait) {
        elder.immortalPortraitKey = app.pickImmortalPortrait(w);
        this.syncSeenPortraits(w);
      }
      return this.startTacticalDuel(elder.id, "immortal");
    },

    setImmortalFaction: function (facId) {
      var w = this.world;
      if (!w || !w.inImmortalRealm || !app.IMMORTAL_FACTIONS) return false;
      var fac = app.IMMORTAL_FACTIONS.find(function (f) { return f.id === facId; });
      if (!fac) return false;
      w.immortalFaction = fac.id;
      this.syncSeenPortraits(w);
      this.addLog("【仙庭歸屬】" + app.pLink(w.protagonist) + "於太虛仙域正式投效「" + fac.name + "」（" + fac.leaderTitle + "麾下），結識上界諸仙並收錄仙君畫卷！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", "已加入上界仙域勢力「" + fac.name + "」！圖鑑同步收錄「" + fac.leaderTitle + "」立繪！");
      this.emit("tick", w);
      return true;
    },

    sendMortalAvatar: function () {
      var w = this.world;
      if (!w || !w.inImmortalRealm) return false;
      var curM = w.year * 12 + w.month;
      if (w.lastMortalAvatarMonth === curM) {
        this.emit("toast", "本月已凝聚過下凡分身，待下月再探凡塵故人吧！");
        return false;
      }
      w.lastMortalAvatarMonth = curM;
      var protag = w.protagonist;
      var cids = protag.childrenIds || [];
      var target = null;
      var mortalChild = null;
      var mortalLover = null;
      for (var k in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
        var p = w.persons[k];
        if (!p.live || p.fly || this.isNpcAbducted(p) || p.isCauldron) continue;
        if ((p.enemyIds && p.enemyIds.indexOf(0) !== -1) || (protag.enemyIds && protag.enemyIds.indexOf(p.id) !== -1)) continue;
        if (p.parents && p.parents.indexOf(0) !== -1 && (!mortalChild || p.age > mortalChild.age)) mortalChild = p;
        else if (p.known && p.love >= 45 && !this.isBloodKin(protag, p) && !this.isMarriedToOther(p) && !p.blessedMarriage && (!mortalLover || p.love > mortalLover.love)) {
          mortalLover = p;
        }
      }
      var evPool = app.IMMORTAL_AVATAR_EVENTS || [];
      var ev = mortalLover && Math.random() < 0.50 ? evPool[0] : (mortalChild && Math.random() < 0.65 ? evPool[1] : (evPool[2] || evPool[0]));
      target = (ev && ev.id === "avatar_child_guard" && mortalChild) ? mortalChild : (mortalLover || mortalChild || this.getAllPersons().find(function (x) { return !x.isProtagonist && x.live && !x.fly && x.known; }));
      var tName = target ? target.name : "昔年故人";
      if (!ev) {
        w.immortalMerit = (w.immortalMerit || 0) + 100;
        this.emit("tick", w);
        return true;
      }
      var fmt = function (s) { return String(s || "").replace(/\{TARGET\}/g, tName); };
      this.queueModal({
        type: "choices",
        title: ev.title,
        body: fmt(ev.body),
        choices: ev.choices.map(function (c, i) { return { label: fmt(c.label), desc: fmt(c.desc), cfg: c, idx: i }; }),
        onChoice: function (picked) {
          var c = picked && picked.cfg;
          if (!c) return;
          w.immortalMerit = (w.immortalMerit || 0) + (c.merit || 100);
          if (c.money) w.money += c.money;
          if (target && target.live) {
            if (c.love) target.love = clamp(target.love + c.love, 0, 100);
            if (c.lust && !Engine.isBloodKin(protag, target) && !Engine.isMarriedToOther(target) && !target.blessedMarriage) {
              target.lust = clamp((target.lust || 0) + c.lust, 0, 100);
            }
            if (c.targetLvup) target.lvupBonus = (target.lvupBonus || 0) + c.targetLvup;
            if (c.targetAtkPct) target.atk = Math.round(target.atk * (1 + c.targetAtkPct / 100));
            target.exp = Math.min(Engine.getMaxExp(target), target.exp + Math.round(Engine.getMaxExp(target) * 0.22));
          }
          Engine.addLog("【" + ev.title + "】" + fmt(c.reply) + "（仙功 +" + (c.merit || 100) + "）", {
            aboutProtag: true, highlight: "pink", personIds: target ? [0, target.id] : [0]
          });
          app.Audio.chime();
          Engine.emit("toast", "凡塵分身探親圓滿歸來！仙功 +" + (c.merit || 100) + "！");
          Engine.emit("tick", w);
        }
      });
      return true;
    },

    // Adult-Child Independent World Events (愛子成長獨立事件：求援、論爭、獻寶、領心上人拜見)
    triggerAdultChildEvent: function (force) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || protag.fly) return false;
      var curM = w.year * 12 + w.month;
      if (!force && (w.lastAdultChildEventMonth === curM || this.modalPaused || w.cauldronMasterId !== null || w.imprisonedBy !== null)) return false;
      var adults = (protag.childrenIds || []).map(function (id) { return Engine.getPerson(id); })
        .filter(function (c) { return c && c.live && !c.fly && c.age >= 16 && !c.abductedBy && !c.isCauldron; });
      if (!adults.length) return false;
      w.lastAdultChildEventMonth = curM;

      var child = pick(adults);
      var ev = pick(app.CHILD_INDEPENDENT_EVENTS || []);
      if (!ev) return false;
      var guest = null;
      if (ev.id === "child_sweetheart_intro" || ev.id === "child_grand_wedding") {
        if (child.partnerId !== null) {
          ev = app.CHILD_INDEPENDENT_EVENTS[0];
        } else {
          var gPool = this.getAllPersons().filter(function (x) {
            return !x.isProtagonist && x.id !== child.id && x.live && !x.fly && !x.specialType &&
              !x.isCauldron && !Engine.isNpcAbducted(x) && x.partnerId === null && !x.isConsortOfProtag &&
              x.age >= 16 && x.age <= 60 && !Engine.isBloodKin(child, x) && !Engine.isBloodKin(protag, x) &&
              !(x.enemyIds && x.enemyIds.indexOf(0) !== -1) && Engine.areRolesNaturalPair(child.role, x.role);
          });
          guest = gPool.length ? pick(gPool) : null;
          if (!guest) ev = app.CHILD_INDEPENDENT_EVENTS[0];
        }
      }
      var gName = guest ? guest.name : "同門俊彥";
      var fmt = function (s) { return String(s || "").replace(/\{CHILD\}/g, child.name).replace(/\{GUEST\}/g, gName); };

      var protagPpC = this.isPostpartum(protag);
      this.queueModal({
        type: "choices",
        title: ev.title + " · " + child.name,
        body: fmt(ev.body),
        choices: ev.choices.map(function (c, i) {
          var lbl = fmt(c.label);
          if (protagPpC && c.mode === "combat") lbl = "產後不便動武，急遣洞府護法星夜馳援救子";
          return { label: lbl, desc: fmt(c.desc), cfg: c, idx: i };
        }),
        onChoice: function (picked) {
          var c = picked && picked.cfg;
          if (!c) return;
          if (c.mode === "combat") {
            var win = Math.random() < clamp(0.45 + (protag.levelL - child.levelL) * 0.08, 0.35, 0.88);
            if (win) {
              var loot = 420 * (protag.levelL + 1);
              w.money += loot;
              child.love = clamp(child.love + 14, 0, 100);
              child.lvupBonus += 6;
              Engine.addLog("【千里護子大捷】" + (protagPpC ? "洞府護法奉你之命馳援山谷" : (app.pLink(protag) + "親赴山谷")) + "斬殺圍攻惡修救下愛子" + app.pLink(child) + "，奪獲戰利靈石 +" + loot + "（愛子好感 +14）！", {
                aboutProtag: true, highlight: "gold", personIds: [0, child.id]
              });
              app.Audio.chime();
            } else {
              var lost = Math.round(w.money * 0.14);
              w.money = Math.max(0, w.money - lost);
              if (!protagPpC) {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.65));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 12);
              }
              child.atk = Math.max(1, Math.round(child.atk * 0.55));
              Engine.addLog("【護子激戰負傷】埋伏惡修實力超乎預料，雖拚死掩護愛子" + app.pLink(child) + "殺出重圍卻仍負傷並遺失 " + lost + " 靈石！", {
                aboutProtag: true, highlight: "danger", personIds: [0, child.id]
              });
              app.Audio.alert();
            }
          } else if (c.mode === "tough") {
            if (Math.random() < 0.60) {
              child.lvupBonus += 10;
              child.exp = Math.min(Engine.getMaxExp(child), child.exp + Math.round(Engine.getMaxExp(child) * 0.25));
              Engine.addLog("【愛子破繭】愛子" + app.pLink(child) + "在絕境中依你鼓勵爆發潛能殺出包圍，修為精進且突破率 +10%！", {
                aboutProtag: true, highlight: "gold", personIds: [0, child.id]
              });
            } else {
              child.atk = Math.max(1, Math.round(child.atk * 0.40));
              child.love = Math.max(0, child.love - 10);
              Engine.addLog("【愛子重傷心寒】愛子" + app.pLink(child) + "孤立無援慘遭重創勉強爬回洞府，望向你的眼神多了幾分委屈與疏離（好感 -10）！", {
                aboutProtag: true, highlight: "danger", personIds: [0, child.id]
              });
              app.Audio.alert();
            }
          } else if (c.mode === "bless" && guest && child.partnerId === null && guest.partnerId === null) {
            var payB = Math.min(w.money, c.costMoney || 200);
            w.money -= payB;
            guest.known = true;
            child.partnerId = guest.id;
            guest.partnerId = child.id;
            if (!Engine.isPostpartum(child) && !Engine.isPostpartum(guest)) Engine.consummateNpcMarriage(child, guest);
            child.love = clamp(child.love + 14, 0, 100);
            w.haremHarmony = clamp((w.haremHarmony || 50) + 5, 0, 100);
            if (w.stats) w.stats.matchmakeCount = (w.stats.matchmakeCount || 0) + 1;
            if (ev.id === "child_grand_wedding") {
              Engine.addReputation("righteous", 12);
              Engine.addReputation("allure", 8);
              Engine.addMemory({
                type: "wedding",
                title: "豪門聯姻盛典 · 愛子" + child.name + "大婚",
                subtitle: "與" + guest.name + "跨宗締結百年好合",
                paragraphs: ["十里紅妝映照仙山，你親自主持愛子" + child.name + "與名門俊彥" + guest.name + "的聯姻盛典，九州各大宗門紛遣使賀喜，家族聲勢如日中天。"],
                results: ["愛子 " + child.name + " 與 " + guest.name + " 正式締結跨宗仙緣", "清譽 +12 · 艷名 +8 · 後院和諧 +5"],
                personIds: [0, child.id, guest.id]
              });
            }
            Engine.addLog("【愛子喜結仙緣】你欣然首肯並賜下紅封，愛子" + app.pLink(child) + "與心上人" + app.pLink(guest) + "正式結為少年道侶！", {
              aboutProtag: true, highlight: "pink", personIds: [0, child.id, guest.id]
            });
            app.Audio.heart();
          } else if (c.mode === "wager") {
            if (w.money < 500) {
              Engine.addLog("【靈石不足】未能湊足 500 靈石下注，愛子" + app.pLink(child) + "仍奮力登台切磋了一番（突破率 +6%）。", { aboutProtag: true, personIds: [0, child.id] });
              child.lvupBonus += 6;
            } else {
              w.money -= 500;
              if (Math.random() < 0.72) {
                w.money += 1400;
                child.lvupBonus += 10;
                child.love = clamp(child.love + 14, 0, 100);
                Engine.addReputation("allure", 10);
                Engine.addLog("【青年擂台大勝】愛子" + app.pLink(child) + "依你臨陣指點一舉奪魁！你押注大賺靈石 +1400、艷名 +10（愛子突破率 +10%）！", {
                  aboutProtag: true, highlight: "gold", personIds: [0, child.id]
                });
                app.Audio.chime();
              } else {
                child.lvupBonus += 5;
                child.love = clamp(child.love + 6, 0, 100);
                Engine.addLog("【擂台惜敗】愛子" + app.pLink(child) + "鏖戰百招惜敗半招，損失 500 靈石賭資，然實戰感悟仍增（突破率 +5%）。", {
                  aboutProtag: true, highlight: "danger", personIds: [0, child.id]
                });
              }
            }
          } else if (c.mode === "gift_boost") {
            var payGb = Math.min(w.money, c.costMoney || 280);
            w.money -= payGb;
            child.exp = Math.min(Engine.getMaxExp(child), child.exp + Math.round(Engine.getMaxExp(child) * 0.35));
            child.lvupBonus += (c.childLvup || 12);
            child.love = clamp(child.love + (c.love || 16), 0, 100);
            Engine.addLog("【暗授秘寶雪恥】你暗賜丹寶助愛子" + app.pLink(child) + "次日於演武台一戰雪恥，修為大進 35%、突破率 +12%（好感 +16）！", {
              aboutProtag: true, highlight: "gold", personIds: [0, child.id]
            });
            app.Audio.chime();
          } else {
            if (c.costMoney) w.money = Math.max(0, w.money - c.costMoney);
            if (c.money) w.money += c.money;
            if (c.contrib) w.sectContribution = (w.sectContribution || 0) + c.contrib;
            if (c.mode === "accept") w.equips.push(app.createRandomEquipment(clamp(child.levelL + 1, 2, 6)));
            if (c.mode === "return") child.exp = Math.min(Engine.getMaxExp(child), child.exp + Math.round(Engine.getMaxExp(child) * 0.35));
            if (c.mode === "test" && guest) guest.known = true;
            if (c.love) child.love = clamp(child.love + c.love, 0, 100);
            if (c.lvup) { protag.lvupBonus += c.lvup; child.lvupBonus += c.lvup; }
            if (c.childLvup) child.lvupBonus += c.childLvup;
            if (c.righteous) Engine.addReputation("righteous", c.righteous);
            if (c.heartDemon) Engine.adjustHeartDemon(c.heartDemon);
            Engine.addLog("【" + ev.title + "】你與愛子" + app.pLink(child) + "妥善處置此事（愛子好感 " + ((c.love || 0) >= 0 ? "+" : "") + (c.love || 0) + "）。", {
              aboutProtag: true, highlight: (c.love || 0) < 0 ? "danger" : "gold", personIds: guest ? [0, child.id, guest.id] : [0, child.id]
            });
            app.Audio.chime();
          }
          Engine.emit("tick", w);
        }
      });
      return true;
    },

    // Past-Life Cave Abode Relic (persisted across reincarnations in localStorage)
    savePastLifeRelic: function () {
      var w = this.world;
      if (!w || !w.protagonist) return;
      var p = w.protagonist;
      var bestEq = null;
      var eqMap = p.equipped || [];
      var eqKeys = Object.keys(eqMap);
      for (var i = 0; i < eqKeys.length; i++) {
        var eq = eqMap[eqKeys[i]];
        if (eq && (!bestEq || eq.grade > bestEq.grade)) bestEq = eq;
      }
      var relic = {
        protagName: p.name,
        reincarnation: w.reincarnation || 1,
        realm: app.getRealmText(p.levelL, p.levelS),
        moneyBonus: clamp(Math.round((w.money || 400) * 0.25), 350, 3500),
        equipGrade: bestEq ? clamp(bestEq.grade, 3, 7) : 4,
        equipName: bestEq ? bestEq.name : "前世殘影仙佩",
        year: w.year
      };
      try { localStorage.setItem(PAST_LIFE_KEY, JSON.stringify(relic)); } catch (e) {}
    },

    getPastLifeRelic: function () {
      try {
        var raw = localStorage.getItem(PAST_LIFE_KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) {}
      return null;
    },

    claimPastLifeRelic: function () {
      var w = this.world;
      if (!w || w.pastLifeClaimed) {
        this.emit("toast", "此世已領取過前世洞府遺藏！");
        return false;
      }
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("開啟前世洞府遺藏", w));
        return false;
      }
      var relic = this.getPastLifeRelic();
      if (!relic) {
        this.emit("toast", "尚未留存前世飛升或輪迴遺澤，完成一世飛升或重啟輪迴後將自動封存！");
        return false;
      }
      w.pastLifeClaimed = true;
      var eq = app.createRandomEquipment(relic.equipGrade || 4);
      w.money += (relic.moneyBonus || 600);
      w.yang += 2;
      w.equips.push(eq);
      this.addLog("【前世洞府遺藏】" + app.pLink(w.protagonist) + "循著冥冥魂印在靈峰深處尋獲第 " + relic.reincarnation + " 世「" + relic.protagName + "（" + relic.realm + "）」遺留的古舊洞府秘藏：獲靈石 +" + relic.moneyBonus + "、陽氣 +2、" + app.EQUIP_GRADES[eq.grade].name + "法寶「" + eq.name + "」！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      this.addMemory({
        type: "milestone",
        title: "輪迴遺澤 · 尋獲前世洞府秘藏",
        subtitle: "承接第 " + relic.reincarnation + " 世「" + relic.protagName + "」之遺贈",
        paragraphs: ["你在後山古壁前忽覺心神震顫，指尖靈氣竟自然解開了一座塵封百年的古老洞府禁制。石案上靜放著前世修為臻至「" + relic.realm + "」的「" + relic.protagName + "」留給來世有緣人的靈石與秘寶「" + eq.name + "」，恍若隔世重逢。"],
        results: ["靈石 +" + relic.moneyBonus, "純粹陽氣 +2", "獲法寶「" + eq.name + "」"],
        personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", "已開啟前世洞府遺藏！獲得靈石 +" + relic.moneyBonus + " 與高階法寶！");
      this.emit("tick", w);
      return true;
    },

    // Persistent 205-Portrait Red-Dust Gallery Collection
    getSeenPortraits: function () {
      try {
        var raw = localStorage.getItem(GALLERY_KEY);
        if (raw) return JSON.parse(raw) || {};
      } catch (e) {}
      return {};
    },

    saveSeenPortraits: function (map) {
      try { localStorage.setItem(GALLERY_KEY, JSON.stringify(map || {})); } catch (e) {}
    },

    syncSeenPortraits: function (world) {
      var w = world || this.world;
      if (!w || !w.protagonist) return this.getSeenPortraits();
      var seen = this.getSeenPortraits();
      var changed = false;
      var mark = function (key) {
        if (key && app.PORTRAIT_MAP && app.PORTRAIT_MAP[key] && !seen[key]) {
          seen[key] = true;
          changed = true;
        }
      };
      mark(w.protagonist.portraitKey);
      if (w.inImmortalRealm && app.IMMORTAL_FACTIONS) {
        var curFac = app.IMMORTAL_FACTIONS.find(function (f) { return f.id === (w.immortalFaction || "yuxiao"); });
        if (curFac) mark(curFac.portrait);
      }
      for (var k in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
        var p = w.persons[k];
        if (!p.known) continue;
        if (p.immortalPortraitKey && p.fly) mark(p.immortalPortraitKey);
        if (p.specialType === "sword") mark("spirit_sword");
        else if (p.specialType === "dragon") mark("spirit_dragon");
        else if (p.specialType === "phoenix") mark("spirit_phoenix");
        else {
          if (p.age <= 4) mark(p.toddlerPortraitKey);
          else if (p.age <= 9) mark(p.kidPortraitKey);
          else if (p.age <= 14) mark(p.youthPortraitKey);
          else {
            if (p.protagChildPortraitKey) mark(p.protagChildPortraitKey);
            mark(p.portraitKey);
          }
        }
      }
      if (changed) this.saveSeenPortraits(seen);
      return seen;
    },

    getGalleryStats: function () {
      var seen = this.syncSeenPortraits(this.world);
      var allKeys = Object.keys(app.PORTRAIT_MAP || {});
      var collected = 0;
      for (var i = 0; i < allKeys.length; i++) {
        if (seen[allKeys[i]]) collected++;
      }
      return { seen: seen, collected: collected, total: allKeys.length };
    },

    claimGalleryMilestone: function (msId) {
      var w = this.world;
      if (!w) return false;
      if (!w.galleryClaimed) w.galleryClaimed = {};
      if (w.galleryClaimed[msId]) return false;
      var ms = (app.GALLERY_MILESTONES || []).find(function (m) { return m.id === msId; });
      if (!ms) return false;
      var st = this.getGalleryStats();
      if (st.collected < ms.need) {
        this.emit("toast", "已收錄畫卷尚未達 " + ms.need + " 張（目前 " + st.collected + " 張）！");
        return false;
      }
      w.galleryClaimed[msId] = true;
      if (ms.money) w.money += ms.money;
      if (ms.yang) w.yang += ms.yang;
      this.addLog("【畫卷圖鑑獎勵】達成「" + ms.name + "」（收錄 " + ms.need + " 張立繪），領取獎勵：" + ms.rewardText + "！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", "已領取圖鑑獎勵「" + ms.name + "」：" + ms.rewardText + "！");
      this.emit("tick", w);
      return true;
    },

    // Full-Life Chaptered Novel Exporter ('.txt' or standalone offline readable '.html')
    buildFullNovelExport: function (format) {
      var w = this.world;
      if (!w || !w.protagonist) return "";
      var p = w.protagonist;
      var roleName = (app.ROLES[p.role] && app.ROLES[p.role].label) || "主受";
      var originObj = (app.PROTAG_ORIGINS || []).find(function (o) { return o.id === w.originId; });
      var lovers = [];
      var children = [];
      for (var k in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
        var np = w.persons[k];
        if (!np.known) continue;
        if (np.partnerId === 0 || np.isConsortOfProtag || np.love >= 60) lovers.push(np);
        if (np.parents && np.parents.indexOf(0) !== -1) children.push(np);
      }
      lovers.sort(function (a, b) { return b.love - a.love; });

      var stripTokens = function (s) {
        return String(s || "").replace(/\{\{P:\d+:([^}]+)\}\}/g, "$1");
      };

      var chapters = [];
      chapters.push({
        heading: "序章 · 浮生仙途小傳",
        paras: [
          "主角：" + p.name + "（第 " + (w.reincarnation || 1) + " 世 · 第 " + (w.generation || 1) + " 代）",
          "定位：" + roleName + " ｜ 出身：" + (originObj ? originObj.name : "合歡傳人") + " ｜ 靈根：" + this.getLinggenText(p),
          "當前修為：" + app.getRealmText(p.levelL, p.levelS) + "（" + p.age + " 歲） ｜ 職銜：" + this.getSectJobText(p) + (w.inImmortalRealm ? " · 已登太虛仙域" : ""),
          "名望：清譽 " + (w.reputation.righteous || 0) + " · 魔威 " + (w.reputation.demonic || 0) + " · 艷名 " + (w.reputation.allure || 0) + " ｜ 後宮和睦度：" + Math.round(w.haremHarmony || 50) + "/100"
        ]
      });

      chapters.push({
        heading: "第一卷 · 紅塵知己錄（共 " + lovers.length + " 位）",
        paras: lovers.length === 0 ? ["此世尚未留下深厚情緣知己。"] : lovers.map(function (lv, idx) {
          var rel = lv.partnerId === 0 ? "正室道侶" : (lv.isConsortOfProtag ? "側君道伴" : "紅塵知音");
          return (idx + 1) + ". " + lv.name + "【" + rel + (lv.romanceTitle ? " · " + lv.romanceTitle : "") + "】——" +
            Engine.getSectJobText(lv) + " · " + app.getRealmText(lv.levelL, lv.levelS) + " · 好感 " + Math.floor(lv.love) +
            (lv.nicknameForProtag ? " · 喚主角為「" + lv.nicknameForProtag + "」" : "") +
            (lv.fly ? "（已飛升上界）" : (!lv.live ? "（已隕落）" : ""));
        })
      });

      chapters.push({
        heading: "第二卷 · 仙族血脈譜（親生愛子 " + children.length + " 位）",
        paras: children.length === 0 ? ["膝下暫無親生子嗣。"] : children.map(function (ch, idx) {
          var opId = (ch.parents || []).find(function (x) { return x !== 0; });
          var op = opId !== undefined ? Engine.getPerson(opId) : null;
          return (idx + 1) + ". " + ch.name + "（" + ch.age + "歲 · " + app.getRealmText(ch.levelL, ch.levelS) + " · " + Engine.getLinggenText(ch) + "）——" +
            Engine.getSectJobText(ch) + " · 另一位生父：" + (op ? op.name : "—");
        })
      });

      var mems = (w.memories || []).slice().reverse();
      for (var mi = 0; mi < mems.length; mi++) {
        var m = mems[mi];
        chapters.push({
          heading: "第 " + (mi + 1) + " 回 · " + m.title + "（" + m.date + "）",
          paras: (m.subtitle ? ["【" + m.subtitle + "】"] : []).concat(m.paragraphs || []).concat(m.results && m.results.length ? ["結語：" + m.results.join("；")] : [])
        });
      }

      var keyLogs = (w.logs || []).filter(function (l) { return l.aboutProtag; }).slice(0, 60).reverse();
      chapters.push({
        heading: "終章 · 仙途大事紀年錄",
        paras: keyLogs.map(function (l) { return "[" + l.date + "] " + stripTokens(l.text); })
      });

      if (format === "html") {
        var escH = function (s) {
          return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        };
        var bodyHtml = chapters.map(function (ch) {
          return "<section><h2>" + escH(ch.heading) + "</h2>" +
            ch.paras.map(function (pr) { return "<p>" + escH(pr) + "</p>"; }).join("") +
          "</section>";
        }).join("\n");
        return '<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="UTF-8"><title>修煉手札全本 · ' + escH(p.name) + '</title>' +
          '<style>body{background:#f5ecd8;color:#2b2118;font-family:"Noto Serif TC","Microsoft JhengHei",serif;max-width:820px;margin:0 auto;padding:36px 24px;line-height:1.95;}' +
          'h1{text-align:center;color:#7a4b1d;border-bottom:2px double #c9a76a;padding-bottom:14px;letter-spacing:6px;}' +
          'h2{color:#8c3b55;margin-top:34px;border-left:4px solid #c9a76a;padding-left:12px;}' +
          'p{text-indent:2em;margin:10px 0;}</style></head><body>' +
          '<h1>修煉手札 · ' + escH(p.name) + ' 浮生全傳</h1>' + bodyHtml + '</body></html>';
      }

      var lines = ["《修煉手札 · " + p.name + " 浮生全傳》", "==========================================", ""];
      for (var ci = 0; ci < chapters.length; ci++) {
        lines.push("【" + chapters[ci].heading + "】");
        lines.push("");
        for (var pi = 0; pi < chapters[ci].paras.length; pi++) {
          lines.push("　　" + chapters[ci].paras[pi]);
        }
        lines.push("\n------------------------------------------\n");
      }
      return lines.join("\n");
    },

    // =========================================================================
    // v12 HIGH-STAKES SYSTEMS: BIDIRECTIONAL CAULDRONS, FORCED SELF-SACRIFICE,
    // REAL FAILURE CONSEQUENCES, TRIAL TOWER, GATE VISITORS & BULK QOL
    // =========================================================================

    getMaxCauldrons: function () {
      var w = this.world;
      var jbLv = (w && w.abode && w.abode.jadeBedLv) || 1;
      return Math.min(5, 2 + Math.floor(jbLv / 2));
    },

    getCauldrons: function () {
      var w = this.world;
      if (!w || !w.persons) return [];
      var out = [];
      for (var k in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
        var p = w.persons[k];
        if (p.live && !p.fly && p.isCauldron) out.push(p);
      }
      return out;
    },

    // Capture defeated enemy or purchase blackmarket captive as Cave Abode Cauldron (NEVER voluntary lover!)
    captureAsCauldron: function (npcId, originType) {
      var w = this.world;
      var protag = w && w.protagonist;
      var npc = this.getPerson(npcId);
      if (!npc || !npc.live || npc.fly || npc.isProtagonist || npc.isCauldron) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("押回洞府收為爐鼎", w));
        return false;
      }
      if (this.isNpcAbducted(npc)) {
        this.emit("toast", npc.name + " 目前已遭他人擄走囚禁，無法重複收為爐鼎！");
        return false;
      }
      if (this.getDestinyConfig(w).pureLoveOnly) {
        this.emit("toast", "「一生一世」純愛單線天命模式下，此世嚴禁強擄他人作爐鼎！");
        return false;
      }
      if (npc.age < 16 || this.isBloodKin(protag, npc)) {
        this.emit("toast", "未成年人與血脈至親嚴禁收為爐鼎！");
        return false;
      }
      if (npc.partnerId === 0 || npc.specialType) {
        this.emit("toast", "正室道侶與本命靈伴不可收為爐鼎！");
        return false;
      }
      if (this.getCauldrons().length >= this.getMaxCauldrons()) {
        this.emit("toast", "洞府靜室爐鼎閣名額已滿（升級「紅紗暖玉榻」可擴充上限）！");
        return false;
      }
      npc.known = true;
      npc.starred = true;
      npc.isCauldron = true;
      npc.isConsortOfProtag = false;
      var cIdx = (protag.concubineIds || []).indexOf(npc.id);
      if (cIdx !== -1) protag.concubineIds.splice(cIdx, 1);
      this.cleanupMasterDiscipleOnExit(npc, "cauldron");
      npc.cauldronOrigin = originType || "captured";
      npc.cauldronObedience = originType === "blackmarket" ? randInt(15, 30) : randInt(8, 22);
      npc.cauldronAffinity = randInt(25, 45);
      npc.locFami = this.getHomeLocFami(w);
      npc.atk = Math.max(1, Math.round(npc.atk * 0.4));
      npc.love = Math.max(0, npc.love - (originType === "blackmarket" ? 15 : 40));
      if (originType !== "blackmarket") this.addMutualEnemy(protag, npc);
      this.addReputation("demonic", 18);
      this.addReputation("righteous", -12);
      if (this.adjustHeartDemon) this.adjustHeartDemon(10);
      if (this.adjustProtagWanted) this.adjustProtagWanted(originType === "blackmarket" ? 8 : 16);

      var constObj = npc.constitution && app.CONSTITUTIONS && app.CONSTITUTIONS[npc.constitution];
      this.addLog(
        "【收歸爐鼎閣】" + app.pLink(protag) + "在" + app.pLink(npc) + (constObj ? "（" + constObj.name + "）" : "") +
        "丹田種下合歡鎖靈紋，強行押入洞府靜室爐鼎閣（魔威 +18、清譽 -12 · 初期順從度 " + npc.cauldronObedience + "，須嚴防叛逃與原宗上門劫獄）！",
        { aboutProtag: true, highlight: "danger", personIds: [0, npc.id] }
      );
      this.addMemory({
        type: "milestone",
        title: "鎖靈收鼎 · " + npc.name + "入靜室",
        subtitle: (originType === "blackmarket" ? "暗市贖買封印靈體" : "戰敗強擄收歸爐鼎閣"),
        paragraphs: ["鎖靈陣紋在靜室地面幽幽亮起，" + npc.name + "雖滿眼屈辱不甘卻因真元受制無力掙脫。自此他成了你洞府中的修行爐鼎——究竟是以丹藥溫養待其日久生情，抑或無情強榨承受反噬風險，全憑你一念決斷。"],
        results: ["收錄爐鼎：" + npc.name, "初始順從度：" + npc.cauldronObedience + " · 契合度：" + npc.cauldronAffinity, "魔威 +18 · 清譽 -12"],
        personIds: [0, npc.id]
      });
      app.Audio.alert();
      this.emit("toast", "已將 " + npc.name + " 收入洞府爐鼎閣！");
      this.emit("tick", w);
      return true;
    },

    // Extract qi from a Cave Abode Cauldron: always resolves full physiology (virginity, Yuan Yang, 15% pregnancy) & full steamy narrative!
    extractCauldron: function (npcId, mode) {
      return !!this.extractCauldronIntimate(npcId, mode, { allowSpontaneousNp: true });
    },

    // v19: Deep Long-Form Intimate Scene for Cave Abode Cauldron (supports 2P 1500-2000 chars AND spontaneous/explicit NP 3000+ chars!)
    extractCauldronIntimate: function (npcId, mode, extraOpts) {
      var w = this.world;
      var protag = w && w.protagonist;
      var npc = this.getPerson(npcId);
      extraOpts = extraOpts || {};
      if (!w || !protag || !npc || !npc.live || !npc.isCauldron) return null;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("於自家洞府採補爐鼎", w));
        return null;
      }
      if (this.isPostpartum(protag) || this.isPostpartum(npc)) {
        this.emit("toast", "正處於產後 30 日靜養保護期，暫不可行靜室深層採補！");
        return null;
      }
      if (npc.exp1 < 20) {
        this.emit("toast", npc.name + " 精氣尚未恢復，請稍待歇息再行採補！");
        return null;
      }
      if (mode === "gentle" && w.money < 120) {
        this.emit("toast", "溫養纏綿需 120 靈石購置安神靈湯！");
        return null;
      }

      // 30% spontaneous NP chance when protagonist owns 2+ cauldrons or has nearby willing lovers in the Cave Abode!
      if (!extraOpts.force2P && Math.random() < 0.30) {
        var npRes = this.extractCauldronGroupIntimate(npcId, mode, true);
        if (npRes) return npRes;
      }

      if (mode === "gentle") w.money -= 120;

      var constObj = npc.constitution && app.CONSTITUTIONS && app.CONSTITUTIONS[npc.constitution];
      var yieldMult = (constObj && constObj.cauldronYield) || 1;
      var cResOpt = this.resolveIntimateOptions({
        style: mode === "gentle" ? pick(["tender", "prop_incense", "prop_jade"]) : pick(["dominant", "prop_rope", "prop_jade", "prop_incense"]),
        artifactId: "random",
        venue: "demon_palace"
      }, w);
      var artObj = cResOpt.artObj;

      var pos = (protag.role === "shou" && npc.role === "gong")
        ? { top: npc, bottom: protag }
        : { top: protag, bottom: npc };
      var isFirst = !npc.lostYang;
      var botHadYangC = !pos.bottom.lostYang;
      var botLewdBeforeC = Math.floor(pos.bottom.lewdness || 0);
      var wasPreg = !!pos.bottom.pregnant;
      var yangG = isFirst ? this.extractYuanYang(protag, npc) : 0;
      protag.lostYang = true;
      npc.lostYang = true;
      var brokeV = this.breakRearVirginity(pos.top, pos.bottom, true);
      if (brokeV && pos.top.isProtagonist) yangG += 2;
      var lGainCP = this.gainLewdness(protag, mode === "gentle" ? 7 : 9);
      var lGainCN = this.gainLewdness(npc, mode === "gentle" ? 8 : 11);
      var preg = this.checkCreampiePregnancy(pos.top, pos.bottom, true, true);
      var expGain = Math.round(this.getMaxExp(protag) * (mode === "gentle" ? 0.16 : 0.34) * yieldMult * (artObj ? (1 + (artObj.dualExpPct || 0) / 100) : 1));
      protag.exp = Math.min(this.getMaxExp(protag), protag.exp + expGain);
      npc.exp1 = Math.max(0, npc.exp1 - Math.round(this.getMaxExp1(npc) * (mode === "gentle" ? 0.25 : 0.50)));
      npc.sday = (npc.sday || 0) + 12 + (artObj ? (artObj.sdayBonus || 0) : 0);
      npc.cauldronAffinity = clamp((npc.cauldronAffinity || 0) + 10, 0, 100);
      npc.lastContactDay = this.getTotalDays(w);
      if (mode === "gentle") {
        npc.cauldronObedience = clamp((npc.cauldronObedience || 0) + 14 + (artObj ? (artObj.cauldronObey || 0) : 0), 0, 100);
        npc.love = clamp(npc.love + 8 + (artObj ? (artObj.loveBonus || 0) : 0), 0, 100);
      } else {
        var rYang = (constObj && constObj.yangBonus) ? 2 : 1;
        w.yang += rYang;
        yangG += rYang;
        npc.ageBonus = (npc.ageBonus || 0) - 4;
        npc.cauldronObedience = clamp((npc.cauldronObedience || 0) - 12 + (artObj ? Math.floor((artObj.cauldronObey || 0) / 2) : 0), 0, 100);
        npc.love = Math.max(0, npc.love - 12);
        npc.meridianInjuryDays = Math.max(npc.meridianInjuryDays || 0, 12);
        this.addReputation("demonic", 10);
        this.addReputation("righteous", -8);
      }
      if (w.stats) {
        w.stats.dualCount = (w.stats.dualCount || 0) + 1;
        if (brokeV) w.stats.brokeAnyRear = true;
      }
      var scene = app.buildIntimateScene(w, pos.top, pos.bottom, true, preg, yangG, expGain, isFirst, {
        brokeRearVirgin: brokeV,
        hadUnbrokenYang: botHadYangC,
        lewdBefore: botLewdBeforeC,
        isImprisoned: true,
        wasAlreadyPregnant: wasPreg,
        style: cResOpt.style,
        styleWasRandom: true,
        lengthMode: "long",
        venue: "demon_palace",
        artifactId: cResOpt.effectiveArtifactId,
        artWasRandom: cResOpt.artWasRandom,
        lewdGainTop: pos.top.isProtagonist ? lGainCP : lGainCN,
        lewdGainBot: pos.bottom.isProtagonist ? lGainCP : lGainCN,
        contextTag: "cauldron_extract",
        isTrueLover: false
      });
      scene.bannerKey = "demon";
      this.addLog(
        (mode === "gentle" ? "【靜室溫養採補】" : "【靜室霸道強採】") + app.pLink(protag) + "於洞府靜室深度採補爐鼎" + app.pLink(npc) +
        (brokeV ? "（初破後穴處男膜）" : "") + (artObj ? "（動用靈器「" + artObj.name + "」）" : "") +
        "，修為 +" + app.formatNum(expGain) + (preg ? "，且" + app.pLink(pos.bottom) + "意外受孕！" : "（順從度 " + npc.cauldronObedience + "）。"),
        { aboutProtag: true, highlight: preg ? "pregnant" : (mode === "gentle" ? "pink" : "danger"), personIds: [0, npc.id] }
      );
      this.addMemory({
        type: brokeV ? "firstRear" : (preg ? "pregnant" : "intimate"),
        title: scene.title,
        subtitle: (mode === "gentle" ? "靜室溫養深層採補" : "鎖靈霸道強榨") + " · " + scene.roleSummary,
        paragraphs: scene.paragraphs,
        results: scene.results,
        tags: scene.tags || [],
        bannerKey: "demon",
        personIds: [0, npc.id]
      });
      this.checkAchievements();
      app.Audio.heart();
      this.emit("openIntimateStory", { partnerId: npc.id, scene: scene });
      this.emit("tick", w);
      return scene;
    },

    // v19: Explicit or Spontaneous Group NP Cauldron Extraction (3P-6P, 3000+ chars, full physiology!)
    extractCauldronGroupIntimate: function (primaryCauldronId, mode, silentIfUnavailable) {
      var w = this.world;
      var protag = w && w.protagonist;
      var primary = this.getPerson(primaryCauldronId);
      if (!w || !protag || !primary || !primary.live || !primary.isCauldron) return null;
      if (this.isProtagRestricted(w)) {
        if (!silentIfUnavailable) this.emit("toast", this.getProtagRestrictedMsg("於自家靜室多人共採", w));
        return null;
      }
      if (this.isPostpartum(protag) || this.isPostpartum(primary)) {
        if (!silentIfUnavailable) this.emit("toast", "正處於產後 30 日靜養保護期，暫不可行靜室多人共採！");
        return null;
      }
      if (primary.exp1 < 20) {
        if (!silentIfUnavailable) this.emit("toast", primary.name + " 精氣尚未恢復，暫無法共採！");
        return null;
      }

      // Gather other available cauldrons AND nearby willing lovers/spouses/consorts in Cave Abode (up to 6P total)
      var extras = [];
      var otherCauldrons = this.getCauldrons().filter(function (c) {
        return c.id !== primary.id && c.live && !c.fly && c.age >= 16 && c.exp1 >= 15 && !this.isPostpartum(c);
      }.bind(this));
      for (var i = 0; i < otherCauldrons.length && extras.length < 4; i++) extras.push(otherCauldrons[i]);
      if (extras.length < 2) {
        var abodeAllies = this.getAbodeResidents().map(function (r) { return r.person; }).filter(function (x) {
          return x && x.id !== primary.id && !x.isCauldron && x.live && !x.fly && x.age >= 16 &&
            x.love >= 60 && !this.isPostpartum(x) && !this.isMarriedToOther(x) && !x.blessedMarriage &&
            !this.isBloodKin(protag, x) && extras.indexOf(x) === -1;
        }.bind(this));
        for (var j = 0; j < abodeAllies.length && extras.length < 3; j++) extras.push(abodeAllies[j]);
      }
      if (extras.length === 0) {
        if (!silentIfUnavailable) this.emit("toast", "靜室多人共採需至少 2 名爐鼎，或洞府內有其他好感 ≥ 60 之成年知己同行！");
        return null;
      }
      if (mode === "gentle" && w.money < 120) {
        if (!silentIfUnavailable) this.emit("toast", "靜室溫養多人共採需 120 靈石！");
        return null;
      }
      if (mode === "gentle") w.money -= 120;

      var allP = [protag, primary].concat(extras);
      var tops = [];
      var bottoms = [];
      if (protag.role === "shou") {
        bottoms.push(protag);
        for (var k = 1; k < allP.length; k++) {
          if (allP[k].role === "shou" && tops.length >= 1) bottoms.push(allP[k]);
          else tops.push(allP[k]);
        }
      } else {
        tops.push(protag);
        for (var m = 1; m < allP.length; m++) {
          if (!allP[m].isCauldron && allP[m].role === "gong") tops.push(allP[m]);
          else bottoms.push(allP[m]);
        }
      }
      if (tops.length === 0) tops.push(bottoms.shift());
      if (bottoms.length === 0) bottoms.push(tops.pop());

      var yangGained = 0;
      var brokeRearList = [];
      var pregnantResults = [];
      var totalExpGain = 0;
      var cLeadBotLewdBefore = bottoms[0] ? Math.floor(bottoms[0].lewdness || 0) : 0;
      var cLeadBotHadYang = bottoms[0] ? !bottoms[0].lostYang : false;
      var cNpOpt = this.resolveIntimateOptions({ style: "random", artifactId: "random", venue: "demon_palace" }, w);
      protag.lostYang = true;
      this.gainLewdness(protag, 11);
      for (var pIdx = 0; pIdx < allP.length; pIdx++) {
        var mem = allP[pIdx];
        if (!mem.isProtagonist) {
          if (!mem.lostYang) yangGained += this.extractYuanYang(protag, mem);
          mem.lostYang = true;
          this.gainLewdness(mem, mem.isCauldron ? 12 : 10);
          mem.exp1 = Math.max(0, mem.exp1 - Math.round(this.getMaxExp1(mem) * (mode === "gentle" ? 0.24 : 0.45)));
          mem.sday = (mem.sday || 0) + 14;
          mem.lastContactDay = this.getTotalDays(w);
          if (mem.isCauldron) {
            mem.cauldronAffinity = clamp((mem.cauldronAffinity || 0) + 12, 0, 100);
            if (mode === "gentle") {
              mem.cauldronObedience = clamp((mem.cauldronObedience || 0) + 14, 0, 100);
              mem.love = clamp(mem.love + 8, 0, 100);
            } else {
              mem.cauldronObedience = clamp((mem.cauldronObedience || 0) - 10, 0, 100);
              mem.love = Math.max(0, mem.love - 10);
              mem.ageBonus = (mem.ageBonus || 0) - 3;
            }
          } else {
            mem.love = clamp(mem.love + 5, 0, 100);
            mem.lust = clamp((mem.lust || 0) + 8, 0, 100);
          }
          totalExpGain += Math.round(this.getMaxExp(protag) * (mode === "gentle" ? 0.12 : 0.22));
        }
      }
      protag.exp = Math.min(this.getMaxExp(protag), protag.exp + totalExpGain);
      if (mode !== "gentle") {
        w.yang += 1; yangGained += 1;
        this.addReputation("demonic", 12);
        this.addReputation("righteous", -8);
      }

      for (var bi = 0; bi < bottoms.length; bi++) {
        var bObj = bottoms[bi];
        var leadT = tops[bi % tops.length];
        if (this.breakRearVirginity(leadT, bObj, true)) {
          brokeRearList.push({ top: leadT, bottom: bObj });
          if (leadT.isProtagonist) yangGained += 2;
        }
        if (!bObj.pregnant) {
          var dadCauld = pick(tops);
          if (this.checkCreampiePregnancy(dadCauld, bObj, true, true)) {
            pregnantResults.push({ top: dadCauld, bottom: bObj, isTwins: !!(bObj.pregnant && bObj.pregnant.isTwins) });
          }
        }
      }

      if (w.stats) {
        w.stats.dualCount = (w.stats.dualCount || 0) + 1;
        w.stats.groupCount = (w.stats.groupCount || 0) + 1;
        w.stats.maxGroupSize = Math.max(w.stats.maxGroupSize || 0, allP.length);
        if (brokeRearList.length > 0) w.stats.brokeAnyRear = true;
      }

      var sceneG = app.buildGroupIntimateScene(w, tops, bottoms, true, pregnantResults, brokeRearList, yangGained, totalExpGain, {
        style: cNpOpt.style,
        styleWasRandom: true,
        lengthMode: "long",
        venue: "demon_palace",
        artifactId: cNpOpt.effectiveArtifactId,
        artWasRandom: cNpOpt.artWasRandom,
        lewdBefore: cLeadBotLewdBefore,
        hadUnbrokenYang: cLeadBotHadYang,
        lewdGain: 12,
        contextTag: "cauldron_np_extract"
      });
      sceneG.bannerKey = "demon";
      var pLinks = allP.map(function (x) { return app.pLink(x); }).join("、");
      this.addLog(
        "【靜室 " + allP.length + "P 群採爐鼎】" + pLinks + "於洞府靜室展開多人共採，修為暴漲 +" + app.formatNum(totalExpGain) +
        (brokeRearList.length ? "，初破" + brokeRearList.map(function (x) { return app.pLink(x.bottom); }).join("、") + "處男膜" : "") +
        (pregnantResults.length ? "，且" + pregnantResults.map(function (x) { return app.pLink(x.bottom); }).join("、") + "因此受孕！" : "！"),
        { aboutProtag: true, highlight: pregnantResults.length ? "pregnant" : "pink", personIds: allP.map(function (x) { return x.id; }) }
      );
      this.addMemory({
        type: brokeRearList.length ? "firstRear" : (pregnantResults.length ? "pregnant" : "intimate"),
        title: sceneG.title,
        subtitle: sceneG.roleSummary,
        paragraphs: sceneG.paragraphs,
        results: sceneG.results,
        tags: sceneG.tags || [],
        bannerKey: "demon",
        personIds: allP.map(function (x) { return x.id; })
      });
      this.checkAchievements();
      app.Audio.heart();
      this.emit("openIntimateStory", { partnerId: allP.slice(1).map(function (x) { return x.id; }), scene: sceneG });
      this.emit("tick", w);
      return sceneG;
    },

    releaseCauldron: function (npcId, convertToConsort) {
      var w = this.world;
      var protag = w && w.protagonist;
      var npc = this.getPerson(npcId);
      if (!npc || !npc.isCauldron) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("處置自家洞府爐鼎", w));
        return false;
      }
      if (!protag.concubineIds) protag.concubineIds = [];
      if (convertToConsort) {
        if (this.getDestinyConfig(w).pureLoveOnly) {
          this.emit("toast", "「一生一世」純愛天命模式下不可冊封側君，請改選直接釋放還其自由！");
          return false;
        }
        if (npc.partnerId !== null) {
          this.emit("toast", npc.name + " 目前仍有道侶名分在身，無法直接轉封為側君！");
          return false;
        }
        if (!this.areRolesNaturalPair(protag.role, npc.role)) {
          this.emit("toast", "你與 " + npc.name + " 同為" + (protag.role === "gong" ? "純攻" : "純受") + "定位，無法轉封側君！");
          return false;
        }
        if (protag.concubineIds.length >= 6) {
          this.emit("toast", "後宮側君名額已滿（上限 6 位），無法再轉封新側君！");
          return false;
        }
      }
      npc.isCauldron = false;
      if (convertToConsort && npc.cauldronObedience >= 85 && npc.love >= 70) {
        npc.isConsortOfProtag = true;
        if (protag.concubineIds.indexOf(npc.id) === -1) protag.concubineIds.push(npc.id);
        var eIdx = (npc.enemyIds || []).indexOf(0);
        if (eIdx !== -1) npc.enemyIds.splice(eIdx, 1);
        var peIdx = (protag.enemyIds || []).indexOf(npc.id);
        if (peIdx !== -1) protag.enemyIds.splice(peIdx, 1);
        this.addLog("【由恨轉愛 · 冊封側君】" + app.pLink(protag) + "親手抹去" + app.pLink(npc) + "身上的鎖靈禁紋還其自由，歷經日久溫養的" + app.pLink(npc) + "竟不願離去，甘心留駐洞府成為側君道伴！", {
          aboutProtag: true, highlight: "pink", personIds: [0, npc.id]
        });
        this.addMemory({
          type: "wedding",
          title: "化怨成情 · " + npc.name + "解紋封側君",
          subtitle: "昔年禁室爐鼎終成死心塌地之伴",
          paragraphs: ["當你以靈力震碎他心口那道鎖靈紋、示意洞府大門已開之際，" + npc.name + "在石階邊停步許久，終是紅著眼眶回身將你擁入懷中——昔日恨意早被細水長流的溫養化作難以割捨的深情。"],
          results: ["解除爐鼎身分並正式冊封為側君道伴", "化解雙方敵對怨仇"],
          personIds: [0, npc.id]
        });
        app.Audio.heart();
        this.emit("toast", npc.name + " 已由恨轉愛，正式轉封為側君道伴！");
      } else {
        npc.locFami = npc.fami;
        this.addLog("【釋放爐鼎】" + app.pLink(protag) + "解開禁制放回了爐鼎" + app.pLink(npc) + "。", {
          aboutProtag: true, personIds: [0, npc.id]
        });
        this.emit("toast", "已釋放 " + npc.name + " 離開洞府。");
      }
      this.emit("tick", w);
      return true;
    },

    tickCauldronPassiveYield: function () {
      var w = this.world;
      var protag = w && w.protagonist;
      var list = this.getCauldrons();
      if (list.length === 0 || !protag.live) return;
      var totalExp = 0;
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if ((c.cauldronObedience || 0) < 25) continue;
        var cObj = c.constitution && app.CONSTITUTIONS && app.CONSTITUTIONS[c.constitution];
        var yMult = (cObj && cObj.cauldronYield) || 1;
        totalExp += Math.round(this.getMaxExp(protag) * (0.02 + (c.cauldronAffinity || 20) * 0.0004) * yMult);
      }
      if (totalExp > 0) {
        protag.exp = Math.min(this.getMaxExp(protag), protag.exp + totalExp);
      }
    },

    // Monthly real consequences of holding cauldrons: low-obedience rebellion/escape OR original sect rescue raid!
    checkCauldronRebellionAndRaid: function () {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || w.cauldronMasterId !== null) return;
      var list = this.getCauldrons();
      if (list.length === 0) return;

      // 1. Rebellion / Escape attempt by low-obedience cauldron
      var rebels = list.filter(function (c) { return (c.cauldronObedience || 0) < 35; });
      var protagWeak = protag.atk < this.getMaxAtk(protag, w) * 0.65;
      if (rebels.length > 0 && Math.random() < (protagWeak ? 0.55 : 0.28)) {
        var reb = pick(rebels);
        reb.isCauldron = false;
        reb.locFami = reb.fami;
        reb.atk = this.getMaxAtk(reb, w);
        this.addMutualEnemy(protag, reb);
        var stolenG = Math.round(w.money * 0.16);
        w.money = Math.max(0, w.money - stolenG);
        protag.atk = Math.max(1, Math.round(protag.atk * 0.72));
        protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 15);
        this.addLog("【爐鼎反叛遁逃】順從度過低的爐鼎" + app.pLink(reb) + "趁你調息空隙悍然衝破鎖靈陣偷襲得手，捲走 " + stolenG + " 靈石逃回宗門並令你受經脈暗傷 15 日！", {
          aboutProtag: true, highlight: "danger", personIds: [0, reb.id]
        });
        app.Audio.alert();
        return;
      }

      // 2. Original sect elder rescue raid on Cave Abode (exclude protagonist's own sect & wandering rogues who have no sect elder!)
      var foreign = list.filter(function (c) { return c.fami !== protag.fami && c.fami !== 9; });
      if (foreign.length > 0 && !this.modalPaused && Math.random() < 0.28) {
        var captive = pick(foreign);
        var sectName = app.SECTS[captive.fami] ? app.SECTS[captive.fami].name : "他宗";
        var raidPower = Math.round(this.getMaxAtk(protag, w) * (0.9 + Math.random() * 0.55));
        this.queueModal({
          type: "choices",
          title: "山門告警 · " + sectName + "強者上門劫獄！",
          body: sectName + "長老循著命牌感應率領數名高階弟子殺上你的" + this.getProtagSectName(w) + "靈峰，怒喝你私藏門下修士「" + captive.name + "」作爐鼎，揚言今日不交人便踏平洞府！（來敵估測戰力：" + app.formatNum(raidPower) + " vs 你當前武力：" + app.formatNum(protag.atk) + "）",
          choices: [
            {
              label: "開啟護山大陣正面死戰到底！",
              desc: "勝則震懾諸宗保住爐鼎 · 敗則爐鼎被奪、洞府降級、賠款並重傷！",
              onPick: function () {
                if (protag.atk * (0.85 + Math.random() * 0.35) >= raidPower) {
                  Engine.addReputation("demonic", 15);
                  var lootR = 320 * (protag.levelL + 1);
                  w.money += lootR;
                  Engine.addLog("【血戰護府】" + app.pLink(protag) + "浴血擊退前來劫獄的" + sectName + "長老，反奪戰利靈石 " + lootR + "，魔威大震！", {
                    aboutProtag: true, highlight: "gold", personIds: [0, captive.id]
                  });
                } else {
                  captive.isCauldron = false;
                  captive.locFami = captive.fami;
                  var fineR = Math.round(w.money * 0.25);
                  w.money = Math.max(0, w.money - fineR);
                  protag.atk = Math.max(1, Math.round(protag.atk * 0.45));
                  protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 20);
                  if (w.abode && w.abode.spiritVeinLv > 1) w.abode.spiritVeinLv--;
                  Engine.addLog("【山門失守慘敗】" + app.pLink(protag) + "不敵" + sectName + "長老遭重創暗傷 20 日，爐鼎" + app.pLink(captive) + "當場被救走、洞府聚靈仙脈遭震毀降級並被罰沒 " + fineR + " 靈石！", {
                    aboutProtag: true, highlight: "danger", personIds: [0, captive.id]
                  });
                  app.Audio.alert();
                }
              }
            },
            {
              label: "忍痛交還爐鼎並賠償 300 靈石息事寧人",
              desc: "失去此爐鼎與 300 靈石，保住洞府設施與性命安全",
              onPick: function () {
                captive.isCauldron = false;
                captive.locFami = captive.fami;
                var pay = Math.min(w.money, 300);
                w.money -= pay;
                Engine.addLog("【交人止戈】面對" + sectName + "強敵壓境，" + app.pLink(protag) + "無奈放還" + app.pLink(captive) + "並賠付 " + pay + " 靈石平息風波。", {
                  aboutProtag: true, highlight: "danger", personIds: [0, captive.id]
                });
              }
            },
            {
              label: "暗遞 800 靈石重賄試圖買通對方退兵",
              desc: "耗費 800 靈石保住爐鼎（仍有 35% 機率遭剛直長老拒絕反開戰！）",
              onPick: function () {
                if (w.money < 800 || Math.random() < 0.35) {
                  captive.isCauldron = false;
                  captive.locFami = captive.fami;
                  protag.atk = Math.max(1, Math.round(protag.atk * 0.60));
                  Engine.addLog("【行賄失敗】" + sectName + "執法長老怒斥你玷辱清修、一掌震傷" + app.pLink(protag) + "並強行帶走了" + app.pLink(captive) + "！", {
                    aboutProtag: true, highlight: "danger", personIds: [0, captive.id]
                  });
                } else {
                  w.money -= 800;
                  Engine.addReputation("demonic", 8);
                  Engine.addLog("【重金賄退】" + app.pLink(protag) + "暗中塞予對方 800 靈石厚禮，竟成功糊弄過關保住了爐鼎" + app.pLink(captive) + "。", {
                    aboutProtag: true, personIds: [0, captive.id]
                  });
                }
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
        });
      }
    },

    // --- PROTAGONIST CAPTURED AS ANOTHER CULTIVATOR'S CAULDRON (REAL DEFEAT STATE!) ---

    captureProtagAsCauldron: function (masterNpc, reason) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !masterNpc || !masterNpc.live || protag.fly) return false;
      if (w.cauldronMasterId !== null) return false;
      if (this.isPostpartum(protag) || this.isLatePregnant(protag)) return false;
      if (masterNpc.age < 16 || masterNpc.specialType || this.isBloodKin(protag, masterNpc)) return false;
      if (w.worldRules && w.worldRules.allowProtagCauldron === false) {
        protag.atk = Math.max(1, Math.round(protag.atk * 0.55));
        protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 12);
        this.addLog("【險象逃生】" + app.pLink(masterNpc) + "原本意圖將你生擒收作爐鼎（" + (reason || "激戰失利") + "），幸得護身保命玉佩觸發傳送遁走，僅受重傷暗傷 12 日（已於世界規則關閉主角淪為爐鼎）。", {
          aboutProtag: true, highlight: "danger", personIds: [0, masterNpc.id]
        });
        return false;
      }
      w.cauldronMasterId = masterNpc.id;
      w.wasEverCauldron = true;
      w.cauldronCaptivityDays = 0;
      w.cauldronVigilance = 65;
      var capDay = this.getTotalDays(w);
      w.cauldronNextEscapeDay = capDay + 6;
      w.cauldronNextEndureDay = capDay + 1;
      w.cauldronNextRansomDay = capDay + 3;
      w.cauldronNextRescueDay = capDay + 3;
      w.imprisonedBy = null;
      masterNpc.known = true;
      masterNpc.starred = true;
      var stolenG = Math.round(w.money * 0.20);
      w.money = Math.max(0, w.money - stolenG);
      protag.atk = Math.max(1, Math.round(protag.atk * 0.55));
      protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 15);
      w.action = { type: "act3", targetId: masterNpc.id, progress: 0, maxProgress: 100, topId: masterNpc.id, creampie: true };
      this.addLog(
        "【戰敗淪為爐鼎】" + app.pLink(protag) + "因「" + (reason || "技不如人") + "」遭" + app.pLink(masterNpc) +
        "（" + this.getSectJobText(masterNpc) + "）鎮壓封脈，奪去 " + stolenG + " 靈石並押入敵方密室淪為修行爐鼎！",
        { aboutProtag: true, highlight: "danger", personIds: [0, masterNpc.id] }
      );
      this.addMemory({
        type: "milestone",
        title: "淪為爐鼎 · 落入" + masterNpc.name + "禁室",
        subtitle: reason || "仙途失利，受制於人",
        paragraphs: ["鎖靈玄鏈冰涼地繞上雙腕，你因「" + (reason || "戰敗力竭") + "」徹底落入" + masterNpc.name + "掌中，連儲物戒中 " + stolenG + " 靈石亦遭搜刮。身陷敵方禁室淪為爐鼎，唯有忍辱蓄勢、重金贖身、賭命突圍或期盼強大摯愛破陣來援，方能重見天日。"],
        results: ["落入 " + masterNpc.name + " 禁室淪為爐鼎", "遭搜刮靈石 -" + stolenG + " · 經脈暗傷 15 日"],
        personIds: [0, masterNpc.id]
      });
      app.Audio.alert();
      this.emit("toast", "危局！你戰敗被 " + masterNpc.name + " 生擒淪為爐鼎，正遭押入密室強行採補！");
      // v21: Automatically trigger involuntary first captive extraction long narrative on capture!
      if (!this.isPostpartum(protag)) {
        this.runCaptiveProtagExtraction(masterNpc, "capture", false);
      }
      this.emit("tick", w);
      return true;
    },

    // v19/v22: Full steamy long-form captive extraction when protagonist is held as another's cauldron (2P 1500-2000 chars OR 38% NP 3000+ chars!)
    runCaptiveProtagExtraction: function (master, triggerKind, forceNp) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !master || !master.live) return null;
      if (this.isPostpartum(protag)) return null;

      // Snapshot virgin / unbroken Yuan Yang / lewdness state BEFORE extraction so psychology reflects true shock!
      var protagHadYang = !protag.lostYang;
      var protagLewdBefore = Math.floor(protag.lewdness || 0);
      var isCaptureMoment = (triggerKind === "capture");
      var capOpt = this.resolveIntimateOptions({
        style: pick(["dominant", "prop_rope", "prop_jade", "prop_incense"]),
        artifactId: "random",
        venue: "demon_palace"
      }, w);

      var drain = Math.round(this.getMaxExp(protag) * (triggerKind === "punish" ? 0.09 : 0.06));
      protag.exp = Math.max(0, protag.exp - drain);
      master.exp = Math.min(this.getMaxExp(master), master.exp + Math.round(drain * 1.4));
      master.lust = clamp((master.lust || 0) + 5, 0, 100);
      protag.lostYang = true;
      master.lostYang = true;
      var pLewdG = this.gainLewdness(protag, triggerKind === "punish" ? 11 : 8);
      var mLewdG = this.gainLewdness(master, 7);

      // 38% chance captor summons 1-2 sect brothers / demonic peers for captive NP gang-extraction (3P-4P, 3000+ chars!)
      var doNp = forceNp || (Math.random() < 0.38);
      var accomplices = [];
      if (doNp) {
        var pool = this.getAllPersons().filter(function (x) {
          return !x.isProtagonist && x.id !== master.id && x.live && !x.fly && x.age >= 16 &&
            !x.specialType && !x.isCauldron && !this.isNpcAbducted(x) && x.role !== "shou" &&
            x.partnerId !== 0 && !x.isConsortOfProtag &&
            (!x.parents || x.parents.indexOf(0) === -1) &&
            (x.fami === master.fami || x.fami === 20 || (x.lust || 0) >= 55);
        }.bind(this));
        pool.sort(function () { return Math.random() - 0.5; });
        var extraCnt = Math.min(pool.length, randInt(1, 2));
        for (var ai = 0; ai < extraCnt; ai++) {
          pool[ai].known = true;
          pool[ai].lostYang = true;
          accomplices.push(pool[ai]);
        }
      }

      if (accomplices.length > 0) {
        var tops = [master].concat(accomplices);
        var bottoms = [protag];
        var brokeList = [];
        var pregRes = [];
        if (this.breakRearVirginity(master, protag, true)) {
          brokeList.push({ top: master, bottom: protag });
        }
        for (var ti = 0; ti < tops.length; ti++) {
          if (protag.pregnant) break;
          if (this.checkCreampiePregnancy(tops[ti], protag, true, true)) {
            pregRes.push({ top: tops[ti], bottom: protag, isTwins: !!(protag.pregnant && protag.pregnant.isTwins) });
            break;
          }
        }
        if (w.stats) {
          w.stats.dualCount = (w.stats.dualCount || 0) + 1;
          w.stats.groupCount = (w.stats.groupCount || 0) + 1;
          w.stats.maxGroupSize = Math.max(w.stats.maxGroupSize || 0, tops.length + 1);
          if (brokeList.length) w.stats.brokeAnyRear = true;
        }
        var sceneNp = app.buildGroupIntimateScene(w, tops, bottoms, true, pregRes, brokeList, 0, 0, {
          style: capOpt.style,
          styleWasRandom: true,
          artifactId: capOpt.effectiveArtifactId,
          artWasRandom: capOpt.artWasRandom,
          lengthMode: "long",
          venue: "demon_palace",
          hadUnbrokenYang: protagHadYang,
          isCaptureMoment: isCaptureMoment,
          lewdBefore: protagLewdBefore,
          lewdGain: pLewdG,
          contextTag: "cauldron_np_captive"
        });
        sceneNp.bannerKey = "demon";
        var capNames = tops.map(function (x) { return app.pLink(x); }).join("、");
        this.addLog(
          (isCaptureMoment ? "【初淪爐鼎 · " : "【淪為爐鼎 · ") + (tops.length + 1) + "P 密室群採】" + capNames + "踏入禁室聯手強採被鎖靈紋壓制的" + app.pLink(protag) +
          "，修為倒退 -" + app.formatNum(drain) +
          (protagHadYang ? "，苦守多年的純淨元陽遭強行榨奪" : "") +
          (brokeList.length ? "，後穴處男膜亦遭強奪" : "") +
          (pregRes.length ? "，且竟在輪番內射中意外受孕！" : "！"),
          { aboutProtag: true, highlight: pregRes.length ? "pregnant" : "danger", personIds: [0].concat(tops.map(function (x) { return x.id; })) }
        );
        this.addMemory({
          type: brokeList.length ? "firstRear" : (pregRes.length ? "pregnant" : "intimate"),
          title: sceneNp.title,
          subtitle: (isCaptureMoment ? "初陷魔掌淪為爐鼎" : ("受困第 " + (w.cauldronCaptivityDays || 1) + " 日")) + " · " + sceneNp.roleSummary,
          paragraphs: sceneNp.paragraphs,
          results: sceneNp.results,
          tags: sceneNp.tags || [],
          bannerKey: "demon",
          personIds: [0].concat(tops.map(function (x) { return x.id; }))
        });
        this.emit("openIntimateStory", { partnerId: master.id, scene: sceneNp });
        return sceneNp;
      }

      // 2P Captive extraction (1500-2000 chars! Captor is ALWAYS dominant top forcing protagonist!)
      var posC = { top: master, bottom: protag };
      var wasPregC = !!posC.bottom.pregnant;
      var brokeC = this.breakRearVirginity(posC.top, posC.bottom, true);
      var pregC = this.checkCreampiePregnancy(posC.top, posC.bottom, true, true);
      if (w.stats) {
        w.stats.dualCount = (w.stats.dualCount || 0) + 1;
        if (brokeC) w.stats.brokeAnyRear = true;
      }
      var sceneC = app.buildIntimateScene(w, posC.top, posC.bottom, true, pregC, 0, 0, false, {
        brokeRearVirgin: brokeC,
        hadUnbrokenYang: protagHadYang,
        isCaptureMoment: isCaptureMoment,
        lewdBefore: protagLewdBefore,
        lewdGainTop: mLewdG,
        lewdGainBot: pLewdG,
        isImprisoned: true,
        wasAlreadyPregnant: wasPregC,
        style: capOpt.style,
        styleWasRandom: true,
        artifactId: capOpt.effectiveArtifactId,
        artWasRandom: capOpt.artWasRandom,
        lengthMode: "long",
        venue: "demon_palace",
        contextTag: "cauldron_captive",
        isTrueLover: false
      });
      sceneC.bannerKey = "demon";
      this.addLog(
        (isCaptureMoment ? "【初淪爐鼎 · 即時強採】" : "【爐鼎被採】") + app.pLink(master) + "步入密室強行採補" + app.pLink(protag) + "，你的靈氣倒退 -" + app.formatNum(drain) +
        (protagHadYang ? "，苦守的純淨元陽遭硬生生汲走" : "") +
        (brokeC ? "，後穴處男膜亦遭強破" : "") + (pregC ? "，且" + app.pLink(posC.bottom) + "竟意外受孕！" : "（受困第 " + (w.cauldronCaptivityDays || 1) + " 日）。"),
        { aboutProtag: true, highlight: pregC ? "pregnant" : "danger", personIds: [0, master.id] }
      );
      this.addMemory({
        type: brokeC ? "firstRear" : (pregC ? "pregnant" : "intimate"),
        title: sceneC.title,
        subtitle: (isCaptureMoment ? "初陷魔掌淪為爐鼎" : ("淪為爐鼎受困第 " + (w.cauldronCaptivityDays || 1) + " 日")) + " · " + sceneC.roleSummary,
        paragraphs: sceneC.paragraphs,
        results: sceneC.results,
        tags: sceneC.tags || [],
        bannerKey: "demon",
        personIds: [0, master.id]
      });
      this.emit("openIntimateStory", { partnerId: master.id, scene: sceneC });
      return sceneC;
    },

    tickProtagAsCauldron: function (totalDays) {
      var w = this.world;
      var protag = w && w.protagonist;
      var master = this.getPerson(w.cauldronMasterId);
      if (!master || !master.live || master.fly) {
        w.cauldronMasterId = null;
        this.addLog("【鎖鏈崩碎】看押你的" + (master ? master.name : "強敵") + "已不在人世，禁制自行瓦解，你趁機逃回自由之身！", {
          aboutProtag: true, highlight: "gold", personIds: [0]
        });
        this.setAction("journey");
        return;
      }
      w.cauldronCaptivityDays = (w.cauldronCaptivityDays || 0) + 1;
      // Gradual vigilance decay so patient captives can eventually wait for an opening
      if (w.cauldronCaptivityDays % 3 === 0 && (w.cauldronVigilance || 0) > 25) {
        w.cauldronVigilance = Math.max(25, (w.cauldronVigilance || 65) - 2);
      }
      if (w.cauldronNextEscapeDay && totalDays === w.cauldronNextEscapeDay && (w.cauldronVigilance || 0) < 70) {
        this.addLog("【鎖靈破綻】受困多日後，你終於摸清了密室陣紋的輪轉間隙，現下戒心未滿，已可伺機「強行破陣逃離」！", {
          aboutProtag: true, highlight: "gold", personIds: [0, master.id]
        });
      }
      // Every 6 days in captivity, master forcibly extracts protagonist with full steamy 2P/NP scene & physiology!
      if (w.cauldronCaptivityDays % 6 === 0) {
        this.runCaptiveProtagExtraction(master, "periodic", false);
      }
    },

    // v23: Authoritative gating & cooldown evaluation for captive cauldron actions (no spam-clicking escape!)
    getCauldronActionState: function () {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || w.cauldronMasterId === null) return null;
      var now = this.getTotalDays(w);
      var vig = Math.round(w.cauldronVigilance || 0);
      var maxAtk = Math.max(1, this.getMaxAtk(protag, w));
      var atkPct = Math.round((protag.atk / maxAtk) * 100);
      var escWait = Math.max(0, (w.cauldronNextEscapeDay || 0) - now);
      var endWait = Math.max(0, (w.cauldronNextEndureDay || 0) - now);
      var ranWait = Math.max(0, (w.cauldronNextRansomDay || 0) - now);
      var resWait = Math.max(0, (w.cauldronNextRescueDay || 0) - now);

      var canEscape = true;
      var escapeReason = "";
      if (escWait > 0) {
        canEscape = false;
        escapeReason = "密室戒備森嚴，尚須隱忍觀察陣眼破綻（冷卻餘 " + escWait + " 日）";
      } else if (vig >= 70) {
        canEscape = false;
        escapeReason = "敵修戒心高達 " + vig + "%（須降至 70% 以下方可破陣，請先「忍辱蓄勢降戒心」）";
      } else if (atkPct < 35) {
        canEscape = false;
        escapeReason = "重傷氣血僅餘 " + atkPct + "%（須恢復至 35% 以上方有力衝陣）";
      }
      return {
        canEscape: canEscape,
        escapeReason: escapeReason,
        escapeWaitDays: escWait,
        vigilance: vig,
        atkPct: atkPct,
        canEndure: endWait <= 0,
        endureWaitDays: endWait,
        canRansom: ranWait <= 0,
        ransomWaitDays: ranWait,
        canRescue: resWait <= 0,
        rescueWaitDays: resWait
      };
    },

    actAsCauldron: function (actionKind) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || w.cauldronMasterId === null) return false;
      var master = this.getPerson(w.cauldronMasterId);
      if (!master || !master.live) { w.cauldronMasterId = null; this.emit("tick", w); return true; }
      var pn = app.pLink(protag);
      var mn = app.pLink(master);
      var nowDay = this.getTotalDays(w);
      var cState = this.getCauldronActionState();

      if (actionKind === "escape") {
        if (cState && !cState.canEscape) {
          this.emit("toast", "暫無法強行破陣：" + cState.escapeReason);
          return false;
        }
        var qLv = this.getManualLevel("qiankun", w);
        var escChance = clamp(0.26 + (protag.atk / Math.max(1, master.atk)) * 0.34 + qLv * 0.08 - (w.cauldronVigilance || 0) * 0.005, 0.08, 0.88);
        if (Math.random() < escChance) {
          w.cauldronMasterId = null;
          w.cauldronVigilance = 0;
          w.cauldronNextEscapeDay = 0;
          this.setAction("journey");
          this.addLog("【虎口脫險】" + pn + "瞅準禁制流轉破綻拼死一搏，成功掙斷鎖靈玄鏈逃離" + mn + "的魔掌，重獲自由！", {
            aboutProtag: true, highlight: "gold", personIds: [0, master.id]
          });
          app.Audio.chime();
          this.emit("toast", "突圍成功！你已逃離敵修魔掌重獲自由！");
          this.emit("tick", w);
          return true;
        } else {
          // Real failure penalty: heavier chains, 15-day escape lockdown, injury, exp drain & full punishing 2P/NP extraction narrative!
          w.cauldronVigilance = clamp((w.cauldronVigilance || 55) + 20, 0, 100);
          w.cauldronNextEscapeDay = nowDay + 15;
          protag.atk = Math.max(1, Math.round(protag.atk * 0.70));
          protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 15);
          if (!this.isPostpartum(protag)) {
            this.runCaptiveProtagExtraction(master, "punish", false);
            this.emit("toast", "破陣失敗！戒備升至 " + w.cauldronVigilance + "%、鎖鏈加固封禁 15 日並遭押回強行採補！");
          } else {
            this.addLog("【破陣受挫】" + pn + "產後元氣未復衝陣失利，遭" + mn + "重新封回靜室並加固禁制 15 日（所幸對方忌憚產後氣虛未加行採補）。", {
              aboutProtag: true, highlight: "danger", personIds: [0, master.id]
            });
            this.emit("toast", "破陣失敗！戒備升至 " + w.cauldronVigilance + "%、鎖鏈加固封禁 15 日！");
          }
          app.Audio.alert();
          this.emit("tick", w);
          return false;
        }
      } else if (actionKind === "endure") {
        if (cState && !cState.canEndure) {
          this.emit("toast", "剛假意順從過，頻繁舉動恐惹生疑（需間隔 " + cState.endureWaitDays + " 日後再行蓄勢）！");
          return false;
        }
        w.cauldronNextEndureDay = nowDay + 3;
        w.cauldronVigilance = clamp((w.cauldronVigilance || 55) - 16, 0, 100);
        protag.atk = Math.min(this.getMaxAtk(protag, w), protag.atk + Math.round(this.getMaxAtk(protag, w) * 0.18));
        protag.exp = Math.max(0, protag.exp - Math.round(this.getMaxExp(protag) * 0.04));
        protag.lvupBonus = (protag.lvupBonus || 0) + 3;
        master.love = clamp(master.love + 4, 0, 100);
        this.addLog("【忍辱蓄勢】" + pn + "暫且收斂鋒芒假意順從周旋，" + mn + "戒心稍降（戒備度降至 " + w.cauldronVigilance + "%），你暗中恢復了些許氣力並悟得 3% 破境機緣。", {
          aboutProtag: true, highlight: "pink", personIds: [0, master.id]
        });
        // While enduring captivity, 45% chance captor takes advantage and forces an automatic extraction right away!
        if (!this.isPostpartum(protag) && Math.random() < 0.45) {
          this.runCaptiveProtagExtraction(master, "periodic", false);
          this.emit("toast", "假意順從雖令戒備降至 " + w.cauldronVigilance + "%，但 " + master.name + " 趁勢將你按在榻上強行採補！");
        } else {
          this.emit("toast", "假意順從生效！戒備度降至 " + w.cauldronVigilance + "%，氣力微復！");
        }
        this.emit("tick", w);
        return true;
      } else if (actionKind === "seduce") {
        // v17/v23: Protagonist actively seduces captor via long-form intimate scene (random style/prop + full pregnancy awareness)
        if (this.isPostpartum(protag)) {
          this.emit("toast", "你正處於產後 30 日靜養保護期，暫不可行委身誘惑！");
          return false;
        }
        var sedOpt = this.resolveIntimateOptions({ style: "random", artifactId: "random", venue: "demon_palace" }, w);
        var posS = (protag.role === "gong" && master.role === "shou")
          ? { top: protag, bottom: master }
          : { top: master, bottom: protag };
        var isFirstS = !master.lostYang;
        var botHadYangS = !posS.bottom.lostYang;
        var botLewdBeforeS = Math.floor(posS.bottom.lewdness || 0);
        var wasPregS = !!posS.bottom.pregnant;
        var yangGS = isFirstS ? this.extractYuanYang(protag, master) : 0;
        protag.lostYang = true;
        master.lostYang = true;
        var brokeVS = this.breakRearVirginity(posS.top, posS.bottom, true);
        var pregS = this.checkCreampiePregnancy(posS.top, posS.bottom, true, true);
        var lGainPS = this.gainLewdness(protag, 7);
        var lGainMS = this.gainLewdness(master, 6);
        w.cauldronVigilance = clamp((w.cauldronVigilance || 55) - 25, 0, 100);
        master.love = clamp((master.love || 0) + 16, 0, 100);
        master.lust = clamp((master.lust || 0) + 14, 0, 100);
        master.sday = (master.sday || 0) + 14;
        var stealExpS = Math.round(this.getMaxExp(protag) * 0.12);
        protag.exp = Math.min(this.getMaxExp(protag), protag.exp + stealExpS);
        this.addReputation("allure", 10);
        var sceneS = app.buildIntimateScene(w, posS.top, posS.bottom, true, pregS, yangGS, stealExpS, isFirstS, {
          brokeRearVirgin: brokeVS,
          hadUnbrokenYang: botHadYangS,
          lewdBefore: botLewdBeforeS,
          lewdGainTop: posS.top.isProtagonist ? lGainPS : lGainMS,
          lewdGainBot: posS.bottom.isProtagonist ? lGainPS : lGainMS,
          isImprisoned: true,
          wasAlreadyPregnant: wasPregS,
          style: sedOpt.style,
          styleWasRandom: true,
          lengthMode: (w.config && w.config.intimateLength) || "long",
          venue: "demon_palace",
          artifactId: sedOpt.effectiveArtifactId,
          artWasRandom: sedOpt.artWasRandom,
          contextTag: "cauldron_extract",
          isTrueLover: false
        });
        sceneS.bannerKey = "demon";
        this.addLog(
          "【以情惑主 · 委身周旋】" + pn + "運轉合歡秘法主動貼近" + mn + "以身惑心，反借交融暗汲靈氣 +" + app.formatNum(stealExpS) +
          "，令對方戒備大降至 " + w.cauldronVigilance + "%、好感暴增至 " + Math.floor(master.love) + (pregS ? "，且" + app.pLink(posS.bottom) + "因此受孕！" : "！"),
          { aboutProtag: true, highlight: pregS ? "pregnant" : "pink", personIds: [0, master.id] }
        );
        this.addMemory({
          type: brokeVS ? "firstRear" : (pregS ? "pregnant" : "intimate"),
          title: "以情惑主 · " + sceneS.title,
          subtitle: "囚室反客為主 · 誘惑 " + master.name,
          paragraphs: sceneS.paragraphs,
          results: sceneS.results,
          tags: sceneS.tags || [],
          bannerKey: "demon",
          personIds: [0, master.id]
        });
        this.emit("openIntimateStory", { partnerId: master.id, scene: sceneS });
        if (master.love >= 75) {
          this.queueModal({
            type: "choices",
            title: "反客為主 · " + master.name + "動情解鎖！",
            body: "歷經數番帳中纏綿與溫柔攻心，昔日高高在上囚禁你的「" + master.name + "」徹底淪陷於你的情網！他眼眶泛紅親手震碎了你腕間的鎖靈玄鏈，嗓音沙啞低語：「我輸給你了……你要走，我不再攔你；若你肯留我，我願隨你回峰。」",
            choices: [
              {
                label: "反客為主 · 化解怨仇並邀他隨你回洞府同住！",
                desc: "立即脫困重獲自由 · 消除血仇 · " + master.name + " 赴你洞府小住 30 日並好感 +12（純愛外可進一步冊封側君！）",
                onPick: function () {
                  w.cauldronMasterId = null;
                  w.cauldronVigilance = 0;
                  Engine.removeMutualEnemy(protag, master);
                  master.love = clamp(master.love + 12, 0, 100);
                  if (!Engine.isMarriedToOther(master) && !Engine.isAbodePermanentResident(master, w)) {
                    master.guestUntilDay = Engine.getTotalDays(w) + 30;
                  }
                  Engine.setAction("journey");
                  Engine.addLog("【反客為主 · 破籠收心】" + pn + "徹底攻陷昔日囚禁者" + mn + "的道心！對方親手解鏈化敵為愛，隨你同返" + Engine.getProtagSectName(w) + "洞府小住三十日！", {
                    aboutProtag: true, highlight: "pink", personIds: [0, master.id]
                  });
                  app.Audio.chime();
                }
              },
              {
                label: "冷笑揮袖離去 · 順手捲走對方 500 靈石揚長而去",
                desc: "重獲自由 · 帶走戰利 500 靈石 · 徹底斬斷與此人的糾纏",
                onPick: function () {
                  w.cauldronMasterId = null;
                  w.cauldronVigilance = 0;
                  w.money += 500;
                  Engine.setAction("journey");
                  Engine.addLog("【破籠脫身】" + pn + "趁" + mn + "心神失守解鏈之際果斷抽身離去，並順手帶走 500 靈石補償！", {
                    aboutProtag: true, highlight: "gold", personIds: [0, master.id]
                  });
                  app.Audio.chime();
                }
              }
            ],
            onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
          });
        }
        this.emit("tick", w);
        return true;
      } else if (actionKind === "ransom") {
        if (cState && !cState.canRansom) {
          this.emit("toast", "對方方才駁回交涉，須待 " + cState.ransomWaitDays + " 日後方可再試贖身！");
          return false;
        }
        var rCost = Math.max(500, Math.round(w.money * 0.35));
        if (w.money < rCost && w.yang < 3) {
          this.emit("toast", "贖身需籌足 " + rCost + " 靈石 或 3 點純粹陽氣！");
          return false;
        }
        if (w.money >= rCost) w.money -= rCost;
        else w.yang -= 3;
        if ((master.lust || 0) >= 92 && Math.random() < 0.45) {
          w.cauldronNextRansomDay = nowDay + 10;
          w.cauldronVigilance = clamp((w.cauldronVigilance || 55) - 20, 0, 100);
          this.addLog("【贖身遭拒】" + mn + "收下重禮卻冷笑言稱不缺財寶只缺你這具絕佳爐鼎，拒不放行（僅略鬆看管，戒備 -20%）！", {
            aboutProtag: true, highlight: "danger", personIds: [0, master.id]
          });
          app.Audio.alert();
          this.emit("toast", "對方偏執成狂收禮不放人！僅戒備降低 20%（10 日內無法再談贖身）！");
          this.emit("tick", w);
          return false;
        }
        w.cauldronMasterId = null;
        w.cauldronVigilance = 0;
        w.cauldronNextEscapeDay = 0;
        this.setAction("journey");
        this.addLog("【破財贖身】" + pn + "忍痛獻出重利換取生路，" + mn + "終是解開鎖靈紋放你離開密室！", {
          aboutProtag: true, highlight: "gold", personIds: [0, master.id]
        });
        app.Audio.chime();
        this.emit("toast", "破財消災成功！已重獲自由！");
        this.emit("tick", w);
        return true;
      } else if (actionKind === "call_rescue") {
        if (cState && !cState.canRescue) {
          this.emit("toast", "密室傳訊通道尚在封鎖中，須待 " + cState.rescueWaitDays + " 日後方可再暗中傳訊求援！");
          return false;
        }
        var rescuers = this.getAllPersons().filter(function (x) {
          return !x.isProtagonist && x.id !== master.id && x.live && !x.fly && x.known && x.love >= 75 && !x.isCauldron;
        }).sort(function (a, b) { return b.atk - a.atk; });
        if (rescuers.length === 0) {
          this.emit("toast", "目前尚無好感 ≥ 75 的在世摯愛可前來破陣營救！");
          return false;
        }
        var savior = rescuers[0];
        var rescWin = savior.atk * (0.85 + Math.random() * 0.30) >= master.atk;
        if (rescWin) {
          w.cauldronMasterId = null;
          w.cauldronVigilance = 0;
          w.cauldronNextEscapeDay = 0;
          master.atk = Math.max(1, Math.round(master.atk * 0.40));
          savior.love = clamp(savior.love + 8, 0, 100);
          this.setAction("journey");
          this.addLog("【摯愛破陣救出】" + app.pLink(savior) + "接獲求救秘訊千里奔襲，硬撼重創" + mn + "並將" + pn + "自爐鼎密室中強勢救出（好感 +8）！", {
            aboutProtag: true, highlight: "pink", personIds: [0, savior.id, master.id]
          });
          app.Audio.heart();
          this.emit("toast", savior.name + " 殺入敵巢成功救出你！");
          this.emit("tick", w);
          return true;
        } else {
          savior.atk = Math.max(1, Math.round(savior.atk * 0.35));
          w.cauldronVigilance = clamp((w.cauldronVigilance || 55) + 15, 0, 100);
          w.cauldronNextRescueDay = nowDay + 15;
          this.addLog("【求援失利】" + app.pLink(savior) + "聞訊趕來營救，卻因武力不敵" + mn + "反遭重創吐血退走！敵修戒備大增（+15%，封鎖傳訊 15 日）！", {
            aboutProtag: true, highlight: "danger", personIds: [0, savior.id, master.id]
          });
          app.Audio.alert();
          this.emit("toast", "營救失敗！" + savior.name + " 不敵對方負傷敗退（15 日內無法再求援）！");
          this.emit("tick", w);
          return false;
        }
      }
      return false;
    },

    // --- FORCED SELF-SACRIFICE EVENT (被迫捨身: Hostage / Sealed Array / Trapped Poison) ---

    triggerForcedSelfSacrifice: function (forceScenarioId) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || protag.fly || this.isProtagRestricted(w) || this.isPostpartum(protag)) return false;
      var scens = app.FORCED_RESCUE_SCENARIOS || [];
      if (!scens.length) return false;
      var scen = forceScenarioId ? (scens.find(function (s) { return s.id === forceScenarioId; }) || scens[0]) : pick(scens);

      // Pick a formidable coercer NPC (prefers higher or comparable realm, hostile/demon/prideful; exclude abducted & blood kin!)
      var foePool = this.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.age >= 18 && !x.specialType && !x.isCauldron &&
          !this.isNpcAbducted(x) && !this.isBloodKin(protag, x) && x.partnerId !== 0 && x.levelL >= protag.levelL;
      }.bind(this));
      var foe = foePool.length ? pick(foePool) : this.getAllPersons().find(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.age >= 18 && !x.isCauldron && !this.isNpcAbducted(x) && !this.isBloodKin(protag, x);
      }.bind(this));
      if (!foe) return false;
      foe.known = true;

      var hostage = null;
      if (scen.id === "hostage_ransom") {
        var kin = this.getAllPersons().filter(function (x) {
          return !x.isProtagonist && x.id !== foe.id && x.live && !x.fly && x.known && x.love >= 15 &&
            !x.isCauldron && !this.isNpcAbducted(x);
        }.bind(this));
        hostage = kin.length ? pick(kin) : null;
        if (!hostage) scen = scens[1] || scens[0]; // Fallback to sealed_array if no hostage target
      }

      var fmt = function (str) {
        return String(str || "")
          .replace(/\{FOE\}/g, foe.name)
          .replace(/\{FOE_SECT\}/g, Engine.getSectJobText(foe))
          .replace(/\{FOE_REALM\}/g, app.getRealmText(foe.levelL, foe.levelS))
          .replace(/\{HOSTAGE\}/g, hostage ? hostage.name : "同門摯友");
      };

      var executeForcedSubmit = function (extraInjuryNote) {
        var pos = (foe.role === "shou" && protag.role === "gong")
          ? { top: protag, bottom: foe }
          : (protag.role === "shou" ? { top: foe, bottom: protag } : (Math.random() < 0.5 ? { top: foe, bottom: protag } : { top: protag, bottom: foe }));
        var isFirst = !foe.lostYang;
        var botHadYangF = !pos.bottom.lostYang;
        var botLewdBeforeF = Math.floor(pos.bottom.lewdness || 0);
        var wasPreg = !!pos.bottom.pregnant;
        var yangG = isFirst ? Engine.extractYuanYang(protag, foe) : 0;
        protag.lostYang = true;
        foe.lostYang = true;
        var brokeV = Engine.breakRearVirginity(pos.top, pos.bottom, true);
        var preg = Engine.checkCreampiePregnancy(pos.top, pos.bottom, true, true);
        foe.lust = clamp((foe.lust || 0) + 22, 0, 100);
        foe.sday = (foe.sday || 0) + 10;
        var blockedTeaF = !wasPreg && pos.bottom.contraceptiveBuff > 0;
        var baseRateF = (w.worldEra === "blood_moon") ? 0.22 : app.PREGNANCY_CHANCE;
        var effRateF = (pos.bottom.fertilityBuff > 0 || pos.top.fertilityBuff > 0)
          ? app.FERTILITY_BOOST_CHANCE : baseRateF;
        var expLossF = Math.round(Engine.getMaxExp(protag) * 0.05);
        protag.exp = Math.max(0, protag.exp - expLossF);
        if (hostage) hostage.love = clamp(hostage.love + 16, 0, 100);
        if (w.stats) {
          w.stats.dualCount = (w.stats.dualCount || 0) + 1;
          if (brokeV) w.stats.brokeAnyRear = true;
        }
        var lGainFsP = Engine.gainLewdness(protag, 7);
        var lGainFsF = Engine.gainLewdness(foe, 6);

        var bodyTxt = fmt(scen.submitNote) + (extraInjuryNote ? " " + extraInjuryNote : "") +
          (brokeV ? " 過程中" + pos.bottom.name + "的後穴處男膜更被強行破去。" : "") +
          (preg ? " 令人心神巨震的是，事後" + pos.bottom.name + "竟因此意外懷上了對方血脈！" : "");
        var scene = app.buildIntimateScene(w, pos.top, pos.bottom, true, preg, yangG, 0, isFirst, {
          brokeRearVirgin: brokeV,
          hadUnbrokenYang: botHadYangF,
          lewdBefore: botLewdBeforeF,
          wasAlreadyPregnant: wasPreg,
          effectiveRate: effRateF,
          blockedByTea: blockedTeaF,
          style: "dominant",
          lengthMode: (w.config && w.config.intimateLength) || "long",
          lewdGainTop: pos.top.isProtagonist ? lGainFsP : lGainFsF,
          lewdGainBot: pos.bottom.isProtagonist ? lGainFsP : lGainFsF,
          isLovePoisonRescue: true,
          contextTag: "forced_sacrifice",
          poisonVictimId: foe.id,
          rescueScenario: { causeTag: scen.causeTag, sceneLead: fmt(scen.body) }
        });
        scene.title = scen.title + " · " + foe.name;
        scene.paragraphs.unshift(bodyTxt);
        scene.results.unshift(hostage ? ("成功換得 " + hostage.name + " 平安無事（好感 +16）") : "被迫合氣破除必死絕境");

        Engine.addLog(
          "【" + scen.title + "】" + app.pLink(protag) + "身陷絕境被迫與" + app.pLink(foe) + "合氣承歡" +
          (hostage ? "（保住了" + app.pLink(hostage) + "周全，好感 +16）" : "") +
          (preg ? "，且" + app.pLink(pos.bottom) + "意外受孕！" : "。"),
          { aboutProtag: true, highlight: preg ? "pregnant" : "danger", personIds: hostage ? [0, foe.id, hostage.id] : [0, foe.id] }
        );
        Engine.addMemory({
          type: brokeV ? "firstRear" : (preg ? "pregnant" : "intimate"),
          title: scene.title,
          subtitle: scen.causeTag + "（" + pos.top.name + "攻 × " + pos.bottom.name + "受）",
          paragraphs: scene.paragraphs,
          results: scene.results,
          tags: scene.tags || [],
          personIds: hostage ? [0, foe.id, hostage.id] : [0, foe.id]
        });
        app.Audio.alert();
        Engine.emit("openIntimateStory", { partnerId: foe.id, scene: scene });
      };

      this.queueModal({
        type: "choices",
        title: scen.title,
        body: fmt(scen.body) + "\n\n（我方武力：" + app.formatNum(protag.atk) + " vs 對方武力：" + app.formatNum(foe.atk) + "）請做出抉擇：",
        choices: [
          {
            label: "為顧全大局，含恨被迫捨身就範",
            desc: "保住人質／衝破絕陣，但遭對方強勢索取（受方 15% 受孕判定並收錄記憶冊）",
            onPick: function () { executeForcedSubmit(""); }
          },
          {
            label: "寧折不彎 · 拼死反抗正面破局！",
            desc: "依真實武力判定——勝則斬退強敵揚威 · 敗則重傷暗傷、人質受創，甚至被強押或擄為爐鼎！",
            onPick: function () {
              var winC = clamp(0.18 + (protag.atk / Math.max(1, foe.atk)) * 0.42, 0.12, 0.88);
              if (Math.random() < winC) {
                foe.atk = Math.max(1, Math.round(foe.atk * 0.45));
                var gWin = 260 * (protag.levelL + 1);
                w.money += gWin;
                if (hostage) hostage.love = clamp(hostage.love + 15, 0, 100);
                Engine.addReputation("righteous", 10);
                Engine.addLog("【反抗破局】" + app.pLink(protag) + "面對" + app.pLink(foe) + "脅迫寸步不讓，力戰破陣全身而退，獲靈石 +" + gWin + "！", {
                  aboutProtag: true, highlight: "gold", personIds: [0, foe.id]
                });
                app.Audio.chime();
              } else {
                // Real resistance failure: heavy injury + either forced submit OR captured as cauldron!
                protag.atk = Math.max(1, Math.round(protag.atk * 0.48));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 20);
                if (hostage) hostage.atk = Math.max(1, Math.round(hostage.atk * 0.40));
                if (Math.random() < 0.45) {
                  Engine.captureProtagAsCauldron(foe, scen.title + "反抗失利反遭生擒");
                } else {
                  executeForcedSubmit("你拼死反抗仍不敵對方深厚修為，經脈重創倒地（暗傷 20 日）後依舊無力阻止對方強行得逞！");
                }
              }
            }
          },
          {
            label: "散盡重財求生（獻出 35% 靈石換取放行）",
            desc: "大幅破財免去屈辱（若靈石不足 400 則觸怒對方當場動武落敗！）",
            onPick: function () {
              var bribe = Math.round(w.money * 0.35);
              if (bribe < 400) {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.55));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 16);
                executeForcedSubmit("你拿出的靈石寒酸得激怒了對方，反遭一掌震傷後被強行按倒就範！");
              } else {
                w.money -= bribe;
                Engine.addLog("【破財免災】" + app.pLink(protag) + "忍痛奉上 " + bribe + " 靈石重財，終讓" + app.pLink(foe) + "冷哼收手離去。", {
                  aboutProtag: true, highlight: "danger", personIds: [0, foe.id]
                });
              }
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
      });
      return true;
    },

    // --- POST-AUCTION AMBUSH ("殺人奪寶" REAL RISK!) ---

    triggerAuctionAmbush: function (lot) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !lot || this.isProtagRestricted(w) || this.isPostpartum(protag)) return false;
      var robPool = this.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.age >= 18 && !x.specialType &&
          !x.isCauldron && !this.isNpcAbducted(x) && !this.isBloodKin(protag, x) &&
          x.partnerId !== 0 && !x.isConsortOfProtag && x.masterId !== 0 && protag.masterId !== x.id &&
          (x.fami === 20 || x.fami === 8 || x.fami === 4 || (x.enemyIds && x.enemyIds.indexOf(0) !== -1));
      }.bind(this));
      var robber = robPool.length ? pick(robPool) : null;
      if (!robber) return false;
      robber.known = true;
      var hushFee = Math.max(250, Math.round(lot.currentBid * 0.30));

      this.queueModal({
        type: "choices",
        title: "拍賣截殺 · 懷璧其罪！",
        body: "方才走出地下拍賣行十里，暗林中殺氣驟起！落標的" + this.getSectJobText(robber) + "「" + robber.name + "」（武力 " + app.formatNum(robber.atk) + "）竟攔路截殺，冷笑盯著你剛拍下的「" + lot.name + "」喝令留下買路財！",
        choices: [
          {
            label: "拔劍護寶與其決一死戰！",
            desc: "勝則重創劫匪奪其靈石 · 敗則重傷暗傷且損失拍品或高額儲物靈石！",
            onPick: function () {
              if (protag.atk * (0.85 + Math.random() * 0.32) >= robber.atk) {
                var rLoot = 300 * (protag.levelL + 1);
                w.money += rLoot;
                robber.atk = Math.max(1, Math.round(robber.atk * 0.45));
                Engine.addLog("【護寶反殺】" + app.pLink(protag) + "擊退半路截殺的" + app.pLink(robber) + "，穩保拍品「" + lot.name + "」並反獲 " + rLoot + " 靈石！", {
                  aboutProtag: true, highlight: "gold", personIds: [0, robber.id]
                });
              } else {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.50));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 18);
                var lossDesc = "隨身儲物袋遭洗劫靈石";
                if (lot.kind === "equip" && lot.eq) {
                  var eIdx = w.equips.findIndex(function (e) { return e.uid === lot.eq.uid; });
                  if (eIdx !== -1) w.equips.splice(eIdx, 1);
                  lossDesc = "剛耗巨資拍下的「" + lot.name + "」當場被搶走";
                } else if (lot.kind === "dan" && w.dans[lot.danIdx] > 0) {
                  w.dans[lot.danIdx]--;
                  lossDesc = "剛耗巨資拍下的「" + lot.name + "」當場被搶走";
                } else {
                  var stolenG = Math.min(w.money, Math.max(300, Math.round(lot.currentBid * 0.35)));
                  w.money -= stolenG;
                  lossDesc = "雖保住已煉化拍品，卻遭搜刮 " + stolenG + " 靈石";
                }
                Engine.addMutualEnemy(protag, robber);
                Engine.addLog("【拍品遭劫】" + app.pLink(protag) + "不敵半路伏擊的" + app.pLink(robber) + "，" + lossDesc + "，並身負經脈暗傷 18 日！", {
                  aboutProtag: true, highlight: "danger", personIds: [0, robber.id]
                });
                app.Audio.alert();
              }
            }
          },
          {
            label: "交出 " + hushFee + " 靈石過路費息事寧人",
            desc: "破財保住剛拍得的珍寶免於血戰",
            onPick: function () {
              var paid = Math.min(w.money, hushFee);
              w.money -= paid;
              Engine.addLog("【破財保寶】" + app.pLink(protag) + "向攔路的" + app.pLink(robber) + "交出 " + paid + " 靈石過路費，順利保住「" + lot.name + "」返回洞府。", {
                aboutProtag: true, highlight: "danger", personIds: [0, robber.id]
              });
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
      });
      return true;
    },

    // --- HAREM COLLAPSE WHEN HARMONY <= 25 (REAL RUPTURE!) ---

    checkHaremCollapse: function () {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || (w.haremHarmony || 50) > 25 || this.isProtagRestricted(w) || !this.hasOfficialHarem(w)) return false;
      var consorts = (protag.concubineIds || []).map(function (id) { return this.getPerson(id); }.bind(this))
        .filter(function (x) { return x && x.live && !x.fly && !this.isNpcAbducted(x) && !x.isCauldron; }.bind(this));
      if (consorts.length > 0) {
        var quitter = pick(consorts);
        protag.concubineIds = protag.concubineIds.filter(function (id) { return id !== quitter.id; });
        quitter.isConsortOfProtag = false;
        quitter.locFami = quitter.fami;
        quitter.love = Math.max(0, quitter.love - 35);
        w.haremHarmony = clamp((w.haremHarmony || 20) + 18, 0, 100);
        this.addLog("【後宮決裂】因洞府長期失和醋海翻騰（和睦度過低），側君" + app.pLink(quitter) + "心灰意冷留下絕別信自行卸去側君名分拂袖離府（好感 -35）！", {
          aboutProtag: true, highlight: "danger", personIds: [0, quitter.id]
        });
        app.Audio.alert();
        return true;
      }
      if (protag.partnerId !== null && !this.isPostpartum(protag)) {
        var dp = this.getPerson(protag.partnerId);
        if (dp && dp.live && !dp.fly && !this.isNpcAbducted(dp) && !dp.isCauldron && dp.lust >= 75) {
          this.captureProtagAsCauldron(dp, "後宮失和引爆偏執道侶心魔反噬");
          return true;
        }
      }
      return false;
    },

    // --- NINE-HEAVENS TRIAL TOWER (九霄試煉塔) ---

    challengeTrialTower: function (floorNum) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || this.isProtagRestricted(w)) {
        this.emit("toast", "受困或狀態異常中，無法進入九霄試煉塔！");
        return null;
      }
      if (this.isPostpartum(protag)) {
        this.emit("toast", "產後靜養保護期內暫不可闖九霄試煉塔！");
        return null;
      }
      if (protag.atk < this.getMaxAtk(protag, w) * 0.3) {
        this.emit("toast", "重傷未癒（武力低於 30%），請先療傷再闖九霄試煉塔！");
        return null;
      }
      var curM = w.year * 12 + w.month;
      if (w.lastTowerMonth === curM) {
        this.emit("toast", "本月已於九霄試煉塔敗退受傷，須待下月方可再戰！");
        return null;
      }
      if (floorNum > (w.towerFloorCleared || 0) + 1) {
        this.emit("toast", "需先攻克前一層方可挑戰第 " + floorNum + " 重！");
        return null;
      }
      var fl = (app.TRIAL_TOWER_FLOORS || []).find(function (f) { return f.floor === floorNum; });
      if (!fl) return null;
      // Pick or create a free adult guardian matching the tower floor realm (never abducted/cauldron/child!)
      var guard = this.getAllPersons().find(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.age >= 16 && !x.isCauldron && !this.isNpcAbducted(x) && x.levelL === fl.realmL;
      }.bind(this));
      if (!guard) {
        guard = createPerson(w, { fami: pick([1, 4, 5, 6]), job: 1, levelL: fl.realmL, levelS: 2, age: 40 + fl.realmL * 50, known: true });
        w.persons[guard.id] = guard;
      }
      var duel = this.startTacticalDuel(guard.id, "tower");
      if (duel) {
        duel.towerFloor = fl.floor;
        var scaledHp = Math.max(120, Math.round(app.REALMS[fl.realmL].baseAtk * 1.45 * fl.atkScale));
        duel.eHp = scaledHp;
        duel.eMaxHp = scaledHp;
        duel.log[0] = "【九霄試煉塔 · " + fl.name + "】守關天驕「" + guard.name + "」踏雲現身，三回合死戰一觸即發！";
        this.emit("duelUpdated", duel);
      }
      return duel;
    },

    // --- CAVE ABODE MOUNTAIN-GATE VISITORS (山門訪客叩關) ---

    rollGateVisitor: function (forceId) {
      var w = this.world;
      if (!w || !w.protagonist || !w.protagonist.live || this.isProtagRestricted(w)) return null;
      var pureMode = this.getDestinyConfig(w).pureLoveOnly;
      var pool = (app.GATE_VISITORS || []).filter(function (x) {
        if (x.id === "blackmarket_cauldron" && pureMode) return false;
        if (x.id === "righteous_inspector" && w.protagonist.fami === 20) return false;
        return true;
      });
      if (!pool.length) return null;
      var v = forceId ? ((app.GATE_VISITORS || []).find(function (x) { return x.id === forceId; }) || pool[0]) : pick(pool);
      w.pendingVisitor = { id: v.id, title: v.title, desc: v.desc, year: w.year, month: w.month };
      w.lastVisitorMonth = w.year * 12 + w.month;
      this.addLog("【山門訪客叩關】" + v.title + "（點擊「洞府」可接待處置）。", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      return w.pendingVisitor;
    },

    resolveGateVisitor: function (choiceIdx) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !w.pendingVisitor) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("親自前往山門接待訪客", w));
        return false;
      }
      var vis = w.pendingVisitor;
      // Validate blackmarket cauldron prerequisites before clearing pendingVisitor
      if (vis.id === "blackmarket_cauldron" && choiceIdx === 0) {
        if (w.money < 900) { this.emit("toast", "靈石不足 900，無法贖買此封印靈體！"); return false; }
        if (this.getCauldrons().length >= this.getMaxCauldrons()) { this.emit("toast", "爐鼎閣名額已滿（請升級靜室或先釋放一位爐鼎）！"); return false; }
      }
      w.pendingVisitor = null;
      var pn = app.pLink(protag);

      if (vis.id === "righteous_inspector") {
        var cauldrons = this.getCauldrons();
        if (choiceIdx === 0) {
          // Allow inspection
          if (cauldrons.length > 0) {
            var seized = cauldrons[0];
            seized.isCauldron = false;
            seized.locFami = seized.fami;
            var fine = Math.min(w.money, 600);
            w.money -= fine;
            this.addReputation("righteous", -25);
            this.addLog("【巡察查獲！】正道長老在靜室搜出遭禁錮的爐鼎" + app.pLink(seized) + "，當場將其解救並重罰你 " + fine + " 靈石、清譽暴跌 -25！", {
              aboutProtag: true, highlight: "danger", personIds: [0, seized.id]
            });
            app.Audio.alert();
            this.emit("toast", "查獲私藏爐鼎！遭罰款 " + fine + " 靈石且爐鼎被沒收！");
          } else {
            this.addReputation("righteous", 10);
            w.money += 180;
            this.addLog("【清白獲讚】巡察長老遍查洞府未見違禁之事，讚你門風清正並賜下嘉獎 180 靈石、清譽 +10！", {
              aboutProtag: true, highlight: "gold", personIds: [0]
            });
            app.Audio.chime();
            this.emit("toast", "洞府清白無虞！清譽 +10、靈石 +180！");
          }
        } else {
          // Refuse / Bribe away
          var payI = Math.min(w.money, 450);
          w.money -= payI;
          this.addReputation("demonic", 6);
          this.addLog("【拒門打發】" + pn + "以閉關為由塞去 " + payI + " 靈石打點，勉強將巡察長老請離山門。", { aboutProtag: true, personIds: [0] });
          this.emit("toast", "耗費 " + payI + " 靈石打發走巡察長老。");
        }
      } else if (vis.id === "shady_merchant") {
        if (choiceIdx === 0) {
          if (w.money < 450) { this.emit("toast", "靈石不足 450，黑商冷笑離去。"); this.emit("tick", w); return false; }
          w.money -= 450;
          if (Math.random() < 0.55) {
            var gEq = app.createRandomEquipment(clamp(protag.levelL + 2, 4, 7));
            w.equips.push(gEq);
            this.addLog("【黑市撿漏】打開赤銅玉匣竟現" + app.EQUIP_GRADES[gEq.grade].name + "法寶「" + gEq.name + "」，大賺一筆！", { aboutProtag: true, highlight: "gold", personIds: [0] });
            app.Audio.chime();
            this.emit("toast", "撿漏成功！獲得法寶「" + gEq.name + "」！");
          } else {
            protag.atk = Math.max(1, Math.round(protag.atk * 0.72));
            protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 14);
            this.addLog("【黑商詐騙毒機！】打開玉匣竟噴出一股惡毒腐煙，裡頭空無一物！450 靈石血本無歸且身負經脈暗傷 14 日！", { aboutProtag: true, highlight: "danger", personIds: [0] });
            app.Audio.alert();
            this.emit("toast", "買到毒機假貨！慘虧 450 靈石並遭暗傷！");
          }
        } else {
          this.addLog("【婉拒黑商】" + pn + "不信天上掉餡餅，命人將可疑黑商轟下山去。", { aboutProtag: true, personIds: [0] });
          this.emit("toast", "已打發黑商離開山門。");
        }
      } else if (vis.id === "wounded_fugitive") {
        if (choiceIdx === 0) {
          if (Math.random() < 0.55) {
            var guest = this.pickEncounterCandidate(w, [4, 1, 2], false);
            if (guest) {
              guest.known = true; guest.love = clamp(guest.love + 30, 0, 100);
              w.money += 350;
              this.addLog("【仗義收留】" + pn + "救治了落難修士" + app.pLink(guest) + "，對方傷癒後感激涕零奉上 350 靈石謝禮（好感 +30）！", { aboutProtag: true, highlight: "pink", personIds: [0, guest.id] });
              app.Audio.chime();
              this.emit("toast", "救下 " + guest.name + "！好感 +30、獲謝禮 350 靈石！");
            }
          } else {
            protag.atk = Math.max(1, Math.round(protag.atk * 0.62));
            var lossF = Math.min(w.money, 320);
            w.money -= lossF;
            protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 12);
            this.addLog("【引狼入室】收留落難修士竟引來其高階仇家殺上山門！苦戰受創添暗傷 12 日並損失 " + lossF + " 靈石修繕陣法！", { aboutProtag: true, highlight: "danger", personIds: [0] });
            app.Audio.alert();
            this.emit("toast", "引來高階追兵！負傷暗傷並損失 " + lossF + " 靈石！");
          }
        } else {
          this.addLog("【明哲保身】" + pn + "顧慮引來禍端，只丟去一瓶傷藥便閉門謝客。", { aboutProtag: true, personIds: [0] });
          this.emit("toast", "已婉拒收留落難修士。");
        }
      } else if (vis.id === "blackmarket_cauldron") {
        if (choiceIdx === 0) {
          var bPrice = 900;
          if (this.getDestinyConfig(w).pureLoveOnly) { this.emit("toast", "一生一世純愛模式下禁止私蓄爐鼎！"); this.emit("tick", w); return false; }
          if (w.money < bPrice) { this.emit("toast", "靈石不足 900，無法贖買此封印靈體！"); this.emit("tick", w); return false; }
          if (this.getCauldrons().length >= this.getMaxCauldrons()) { this.emit("toast", "爐鼎閣名額已滿！"); this.emit("tick", w); return false; }
          var bmPool = this.getAllPersons().filter(function (x) {
            return !x.isProtagonist && x.live && !x.fly && x.age >= 18 && !x.specialType &&
              !x.isCauldron && !this.isNpcAbducted(x) && x.partnerId !== 0 && !x.isConsortOfProtag &&
              x.masterId !== 0 && protag.masterId !== x.id && !this.isBloodKin(protag, x) &&
              [1, 3, 4, 6, 8].indexOf(x.fami) !== -1;
          }.bind(this));
          var bmCand = bmPool.length ? pick(bmPool) : null;
          if (bmCand) {
            if (!bmCand.constitution) bmCand.constitution = pick(Object.keys(app.CONSTITUTIONS));
            if (this.captureAsCauldron(bmCand.id, "blackmarket")) {
              w.money -= bPrice;
            }
          } else {
            this.emit("toast", "暗使帶來的封印靈體與你命格相沖，交易未能成行（未扣靈石）。");
          }
        } else {
          this.addLog("【拒收暗鼎】" + pn + "冷眼拒絕了魔淵暗使的爐鼎交易。", { aboutProtag: true, personIds: [0] });
          this.emit("toast", "已拒絕魔淵暗使的交易。");
        }
      } else {
        // old_flame_trouble
        if (choiceIdx === 0) {
          if (Math.random() < 0.55) {
            var treasureG = 500 * (protag.levelL + 1);
            w.money += treasureG;
            w.spiritDust = (w.spiritDust || 0) + 4;
            this.addLog("【探窟滿載】依殘圖合探上古秘窟大獲全勝，分得 " + treasureG + " 靈石與器魂石 ×4！", { aboutProtag: true, highlight: "gold", personIds: [0] });
            app.Audio.chime();
            this.emit("toast", "探秘大豐收！靈石 +" + treasureG + "、器魂石 +4！");
          } else {
            protag.atk = Math.max(1, Math.round(protag.atk * 0.65));
            protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 14);
            this.addLog("【殘圖陷阱】殘圖所載密窟早有古獸盤踞，倉皇逃生空手而歸並受暗傷 14 日！", { aboutProtag: true, highlight: "danger", personIds: [0] });
            app.Audio.alert();
            this.emit("toast", "秘窟遇險空手敗逃！身負暗傷 14 日！");
          }
        } else {
          this.addLog("【謝絕探險】" + pn + "婉拒了此次高風險秘窟邀約。", { aboutProtag: true, personIds: [0] });
          this.emit("toast", "已婉拒秘窟邀約。");
        }
      }
      this.emit("tick", w);
      return true;
    },

    // --- ONE-CLICK BULK QOL ACTIONS (批量減負) ---

    salvageLowGradeEquips: function (maxGrade) {
      var w = this.world;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("於洞府熔煉分解法寶", w));
        return 0;
      }
      if (!w || !w.equips || !w.equips.length) {
        this.emit("toast", "行囊中暫無可分解的閒置法寶！");
        return 0;
      }
      var kept = [];
      var count = 0;
      var dustGain = 0;
      for (var i = 0; i < w.equips.length; i++) {
        var eq = w.equips[i];
        if ((eq.grade || 0) <= maxGrade) {
          count++;
          dustGain += Math.max(1, (eq.grade || 0) + 1);
        } else {
          kept.push(eq);
        }
      }
      if (count === 0) {
        this.emit("toast", "行囊中沒有低於指定品階的法寶！");
        return 0;
      }
      w.equips = kept;
      w.spiritDust = (w.spiritDust || 0) + dustGain;
      this.addLog("【批量分解法寶】一鍵熔解 " + count + " 件低階法寶，共獲器魂石 +" + dustGain + "！", { aboutProtag: true, personIds: [0] });
      app.Audio.chime();
      this.emit("toast", "已批量分解 " + count + " 件法寶，獲得器魂石 +" + dustGain + "！");
      this.emit("tick", w);
      return count;
    },

    consumeAllRealmBreakPills: function () {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || protag.levelL >= 9) return 0;
      var used = 0;
      for (var i = 1; i <= 9; i++) {
        var dan = app.DANS[i];
        if (!dan || dan.type !== "lvup" || protag.levelL > dan.targetLv) continue;
        while ((w.dans[i] || 0) > 0 && this.getBreakthroughRate(protag) < 100) {
          w.dans[i]--;
          protag.lvupBonus += dan.bonus;
          used++;
        }
      }
      if (used === 0) {
        this.emit("toast", "沒有可服用的適用破境丹（或突破機率已達 100%）！");
        return 0;
      }
      app.Audio.chime();
      this.emit("toast", "已一鍵服用 " + used + " 枚適用破境丹，當前突破率 " + this.getBreakthroughRate(protag) + "%！");
      this.emit("tick", w);
      return used;
    },

    // ================= v14 SYSTEMS: ORIGIN FATE, SECT TRANSFER / OWN SECT, PREGNANCY EVENTS, NPC RESCUES, SPIRIT GUARDIAN, BOND TIMELINE =================

    getOriginReaction: function (protag, npc) {
      var po = protag && protag.originId && app.getOriginById ? app.getOriginById(protag.originId) : null;
      var no = npc && npc.originId && app.getOriginById ? app.getOriginById(npc.originId) : null;
      if (!po || !no) return { loveDelta: 0, lustDelta: 0, note: "" };
      if (po.id === "cauldron_escapee" && no.id === "cauldron_escapee") {
        return { loveDelta: 5, lustDelta: 2, note: "兩人同為昔年魔窟逃生者，言語間流露出旁人難解的深沉共情" };
      }
      if (po.tier === "poor" && no.tier === "poor") {
        return { loveDelta: 3, lustDelta: 1, note: "同為寒微出身，聊起過往艱辛頗覺惺惺相惜" };
      }
      if (po.tier === "good" && no.tier === "good") {
        return { loveDelta: 2, lustDelta: 1, note: "門當戶對、談吐風雅，頗有相見恨晚之感" };
      }
      if (po.tier === "poor" && no.tier === "good") {
        return { loveDelta: 1, lustDelta: 4, note: "對方望著你倔強清傲的眉眼，心底生出幾分居高臨下的憐惜與佔有欲" };
      }
      if (po.tier === "good" && no.tier === "poor") {
        return { loveDelta: 3, lustDelta: 2, note: "你毫無高門架子溫言相待，令出身寒微的他備感珍重動容" };
      }
      return { loveDelta: 0, lustDelta: 0, note: "" };
    },

    triggerOriginFateEvent: function (force) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || protag.fly) return false;
      if (!force && (w.originFateDone || w.cauldronMasterId !== null || w.imprisonedBy !== null)) return false;
      var orig = app.getOriginById ? app.getOriginById(protag.originId || w.originId) : null;
      var evCfg = (orig && app.ORIGIN_FATE_EVENTS && app.ORIGIN_FATE_EVENTS[orig.id])
        || (orig && orig.tier === "good" ? app.ORIGIN_FATE_EVENTS.default_good : app.ORIGIN_FATE_EVENTS.default_medium);
      if (!evCfg) return false;
      w.originFateDone = true;

      var foePool = this.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && !x.specialType && x.partnerId !== 0 && !x.isConsortOfProtag &&
          !this.isBloodKin(protag, x) && !this.isNpcAbducted(x) && !x.isCauldron && x.masterId !== 0 && x.levelL >= protag.levelL;
      }.bind(this));
      var foe = foePool.length ? pick(foePool) : this.getAllPersons().find(function (x) {
        return !x.isProtagonist && x.live && !x.fly && !this.isBloodKin(protag, x) && !this.isNpcAbducted(x) && !x.isCauldron;
      }.bind(this));
      if (!foe) return false;
      foe.known = true;

      var fmt = function (s) { return String(s || "").replace(/\{FOE\}/g, foe.name); };
      var fateChoices = [];
      if (orig && orig.id === "cauldron_escapee") {
        // v21: Former Cauldron's Demonic Ex-Master hunts you down — NO bribing with spirit stones!
        var allyGuard = (protag.partnerId !== null ? this.getPerson(protag.partnerId) : null);
        if (!allyGuard || !allyGuard.live || allyGuard.fly) {
          var spListF = [w.sword.spiritId, w.egg.petId].map(function (id) { return id ? this.getPerson(id) : null; }.bind(this)).filter(function (s) { return s && s.live; });
          allyGuard = spListF.length ? spListF[0] : null;
        }
        var hehuanAff = this.getSectAffinity(0, w);
        var hasStrongBackup = !!allyGuard || (hehuanAff && hehuanAff.tier >= 1);
        fateChoices = [
          {
            label: "正面血戰 · 親手斬斷舊主魔障！",
            desc: "依真實武力死戰——勝則徹底斬斷昔年因果奪其重寶 · 敗則重傷且 65% 被拖回魔窟重淪爐鼎！",
            onPick: function () {
              var winRate = clamp(0.24 + (protag.atk / Math.max(1, foe.atk)) * 0.45, 0.14, 0.90);
              if (Math.random() < winRate) {
                w.money += (evCfg.winMoney || 1100);
                protag.lvupBonus += (evCfg.winLvup || 8);
                w.yang += (evCfg.winYang || 2);
                foe.atk = Math.max(1, Math.round(foe.atk * 0.35));
                Engine.addLog("【宿命破局 · " + evCfg.title + "】" + fmt(evCfg.winText), {
                  aboutProtag: true, highlight: "gold", personIds: [0, foe.id]
                });
                Engine.addMemory({
                  type: "milestone",
                  title: evCfg.title + " · 斬斷魔障",
                  subtitle: "手刃舊日陰影",
                  paragraphs: [fmt(evCfg.body), fmt(evCfg.winText)],
                  results: ["成功擊潰昔年魔修舊主", "靈石 +1100 · 陽氣 +2 · 突破 +8%"],
                  personIds: [0, foe.id]
                });
                app.Audio.chime();
              } else {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.48));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 18);
                Engine.addMutualEnemy(protag, foe);
                if (protag.pregnant) Engine.checkPrenatalRisk(protag, "舊主索鼎血戰落敗");
                if (Math.random() < 0.65 && Engine.captureProtagAsCauldron(foe, "舊主尋蹤魔窟索鼎正面慘敗遭重擒")) {
                  app.Audio.alert();
                  return;
                }
                Engine.addLog("【宿命折戟 · " + evCfg.title + "】你拼死抗拒遭舊主重創暗傷 18 日，幸得護山劍光驚動才險險遁回山門！", {
                  aboutProtag: true, highlight: "danger", personIds: [0, foe.id]
                });
                app.Audio.alert();
              }
            }
          },
          {
            label: allyGuard ? ("傳訊急召「" + allyGuard.name + "」與宗門護法聯手逼退舊主") : ("引動" + this.getProtagSectName(w) + "護山大陣求助長老逼退舊主"),
            desc: hasStrongBackup ? "憑藉靠山與人脈逼退魔修（78% 成功逼退並重創舊主；22% 遭偷襲暗傷 14 日）" : "人微言輕（48% 獲長老順手相助逼退；52% 求援不及反遭舊主擊傷暗傷 18 日）",
            onPick: function () {
              var helpChance = hasStrongBackup ? 0.78 : 0.48;
              if (Math.random() < helpChance) {
                foe.atk = Math.max(1, Math.round(foe.atk * 0.55));
                if (allyGuard) allyGuard.love = clamp(allyGuard.love + 8, 0, 100);
                Engine.addLog("【強援逼退舊主】關鍵時刻" + (allyGuard ? (app.pLink(allyGuard) + "殺氣騰騰御空而至") : (Engine.getProtagSectName(w) + "護山大陣靈光轟然降臨")) + "，將企圖索鼎的" + app.pLink(foe) + "震傷逼退！", {
                  aboutProtag: true, highlight: "pink", personIds: allyGuard ? [0, allyGuard.id, foe.id] : [0, foe.id]
                });
                app.Audio.chime();
              } else {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.55));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 16);
                Engine.addMutualEnemy(protag, foe);
                Engine.addLog("【援手未至負傷】外圍禁陣未能及時阻敵，" + app.pLink(protag) + "硬捱" + app.pLink(foe) + "一記煞掌負傷遁逃（經脈暗傷 16 日）！", {
                  aboutProtag: true, highlight: "danger", personIds: [0, foe.id]
                });
                app.Audio.alert();
              }
            }
          },
          {
            label: "自毀殘留鎖靈紋 · 燃血破脈拚死遁逃",
            desc: "絕不向舊主低頭！承受經脈暗傷 22 日、靈氣倒退 16% 與氣血大損，徹底斬斷追蹤禁紋逃離魔掌",
            onPick: function () {
              protag.atk = Math.max(1, Math.round(protag.atk * 0.55));
              protag.exp = Math.max(0, protag.exp - Math.round(Engine.getMaxExp(protag) * 0.16));
              protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 22);
              Engine.addMutualEnemy(protag, foe);
              if (protag.pregnant) Engine.checkPrenatalRisk(protag, "燃血自毀鎖靈紋");
              Engine.addLog("【燃血斷紋 · " + evCfg.title + "】" + fmt(evCfg.yieldText), {
                aboutProtag: true, highlight: "danger", personIds: [0, foe.id]
              });
              app.Audio.alert();
            }
          }
        ];
        if (!(w.worldRules && w.worldRules.allowProtagCauldron === false) && !this.isPostpartum(protag)) {
          fateChoices.push({
            label: "力所不逮暫且屈身 · 隨舊主回魔窟暗圖後計",
            desc: "避免當場隕落但將立刻重淪爐鼎遭自動強採（初始戒心較低 15%，便於日後密謀脫逃或求援）",
            onPick: function () {
              if (Engine.captureProtagAsCauldron(foe, "舊主尋蹤魔窟索鼎，忍辱屈身重返魔窟")) {
                w.cauldronVigilance = 15;
              }
            }
          });
        }
      } else {
        fateChoices = [
          {
            label: "正面迎戰 · 斬斷出身宿命因果！",
            desc: "依真實武力判定——勝則逆天改命獲重賞 · 敗則重傷暗傷失財，極險支線甚至遭生擒！",
            onPick: function () {
              var winRate = clamp(0.24 + (protag.atk / Math.max(1, foe.atk)) * 0.45, 0.14, 0.90);
              if (Math.random() < winRate) {
                if (evCfg.winMoney) w.money += evCfg.winMoney;
                if (evCfg.winLvup) protag.lvupBonus += evCfg.winLvup;
                if (evCfg.winYang) w.yang += evCfg.winYang;
                if (evCfg.winDust) w.spiritDust = (w.spiritDust || 0) + evCfg.winDust;
                if (evCfg.winRighteous) Engine.addReputation("righteous", evCfg.winRighteous);
                if (evCfg.winDemonic) Engine.addReputation("demonic", evCfg.winDemonic);
                if (evCfg.winAllure) Engine.addReputation("allure", evCfg.winAllure);
                if (evCfg.cureHeartDemon && Engine.adjustHeartDemon) Engine.adjustHeartDemon(-evCfg.cureHeartDemon);
                if (evCfg.winEquip) w.equips.push(app.createRandomEquipment(evCfg.winEquip));
                if (evCfg.cureTagId !== undefined) {
                  protag.tags = (protag.tags || []).filter(function (t) { return t !== evCfg.cureTagId; });
                }
                if (evCfg.grantConstitution) {
                  protag.constitution = evCfg.grantConstitution;
                  protag.meridianInjuryDays = 0;
                  protag.originDebuffCured = true;
                  protag.atk = Engine.getMaxAtk(protag, w);
                } else if (evCfg.cureOriginDebuff || evCfg.cureTagId !== undefined) {
                  protag.originDebuffCured = true;
                  protag.atk = Engine.getMaxAtk(protag, w);
                }
                foe.atk = Math.max(1, Math.round(foe.atk * 0.40));
                Engine.addLog("【宿命破局 · " + evCfg.title + "】" + fmt(evCfg.winText), {
                  aboutProtag: true, highlight: "gold", personIds: [0, foe.id]
                });
                Engine.addMemory({
                  type: "milestone",
                  title: evCfg.title + " · 逆命大捷",
                  subtitle: "斬斷昔年出身因果",
                  paragraphs: [fmt(evCfg.body), fmt(evCfg.winText)],
                  results: ["宿命支線圓滿破局", "獲得豐厚獎勵與道心蛻變"],
                  personIds: [0, foe.id]
                });
                app.Audio.chime();
              } else {
                var lostG = Math.round(w.money * 0.22);
                w.money = Math.max(0, w.money - lostG);
                protag.atk = Math.max(1, Math.round(protag.atk * 0.50));
                protag.exp = Math.max(0, protag.exp - Math.round(Engine.getMaxExp(protag) * 0.12));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 18);
                Engine.addMutualEnemy(protag, foe);
                if (protag.pregnant) Engine.checkPrenatalRisk(protag, "宿命支線血戰落敗");
                if (evCfg.riskCauldron && Math.random() < 0.45 && Engine.captureProtagAsCauldron(foe, evCfg.title + "正面對決慘敗遭擒")) {
                  app.Audio.alert();
                  return;
                }
                Engine.addLog("【宿命折戟 · " + evCfg.title + "】" + fmt(evCfg.failText), {
                  aboutProtag: true, highlight: "danger", personIds: [0, foe.id]
                });
                app.Audio.alert();
              }
            }
          },
          {
            label: "審時度勢 · 破財妥協／暫避鋒芒",
            desc: evCfg.yieldMoney > 0 ? ("花費 " + evCfg.yieldMoney + " 靈石息事寧人，避免正面重創") : "見好就收保全根基，放棄高風險回報",
            onPick: function () {
              if (evCfg.yieldMoney > 0) {
                var pay = Math.min(w.money, evCfg.yieldMoney);
                w.money -= pay;
                Engine.addReputation("righteous", -8);
              } else if (evCfg.yieldMoney < 0) {
                w.money += Math.abs(evCfg.yieldMoney);
              } else {
                protag.lvupBonus += 3;
              }
              Engine.addLog("【宿命權衡 · " + evCfg.title + "】" + fmt(evCfg.yieldText), {
                aboutProtag: true, personIds: [0, foe.id]
              });
            }
          }
        ];
      }
      this.queueModal({
        type: "choices",
        title: evCfg.title,
        body: fmt(evCfg.body) + "\n\n（我方武力：" + app.formatNum(protag.atk) + " vs 來敵武力：" + app.formatNum(foe.atk) + "）請做出抉擇：",
        choices: fateChoices,
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
      });
      return true;
    },

    // --- SECT TRANSFER, EXPULSION TO ROGUE & FOUNDING OWN SECT (轉宗 / 逐出師門 / 自立開派) ---

    transferToSect: function (targetSectId) {
      var w = this.world;
      var protag = w && w.protagonist;
      var fid = parseInt(targetSectId, 10);
      if (fid === 100 && w && w.customSectName) this.syncCustomSectRegistry(w);
      if (!w || !protag || !protag.live || protag.fly || !app.SECTS[fid]) return false;
      if (w.cauldronMasterId !== null || w.imprisonedBy !== null) {
        this.emit("toast", "身陷受困狀態，無法辦理轉宗事宜！");
        return false;
      }
      if (protag.fami === fid) {
        this.emit("toast", "你目前本就身屬「" + app.SECTS[fid].name + "」。");
        return false;
      }
      if (fid !== 9 && fid !== 100) {
        if (protag.levelL < 2) {
          this.emit("toast", "申請轉投仙道大宗需達金丹期（含）以上境界！");
          return false;
        }
        var aff = this.getSectAffinity(fid, w);
        var demonPass = (fid === 20 && (w.reputation && w.reputation.demonic >= 40));
        if (aff.tier < 2 && !demonPass) {
          this.emit("toast", "需與「" + app.SECTS[fid].name + "」交好達 Lv.2 以上（或魔域魔威 ≥ 40），對方山門方肯接納！");
          return false;
        }
      }
      var oldFamiT = protag.fami;
      var oldJobT = protag.job || 0;
      var oldName = oldFamiT === 100 ? (w.customSectName || "自創仙宗") : (app.SECTS[oldFamiT] ? app.SECTS[oldFamiT].name : "原宗");
      protag.fami = fid;
      if (fid === 100) {
        protag.job = 3;
      } else if (fid === 9) {
        protag.job = protag.levelL >= 5 ? 2 : (protag.levelL >= 2 ? 1 : 0);
      } else {
        protag.job = protag.levelL >= 4 ? 1 : 0;
      }
      protag.locFami = this.getHomeLocFami(w);
      if (oldFamiT !== 9 && oldFamiT !== 100 && oldJobT >= 2) {
        this.handleSectSuccession({ id: 0, name: protag.name, fami: oldFamiT, job: oldJobT });
      }
      var loyalDiscsT = this.getActiveDisciples(protag, w);
      for (var dti = 0; dti < loyalDiscsT.length; dti++) {
        loyalDiscsT[dti].fami = fid;
        loyalDiscsT[dti].job = 0;
        loyalDiscsT[dti].locFami = protag.locFami;
        if (fid === 100 && w.customSect) {
          if (!w.customSect.discipleIds) w.customSect.discipleIds = [];
          if (w.customSect.discipleIds.indexOf(loyalDiscsT[dti].id) === -1) w.customSect.discipleIds.push(loyalDiscsT[dti].id);
        }
      }
      this.syncAbodeResidentsLocation(w);
      w.sectTaskRefreshMonth = -99;
      this.refreshMonthlySectTasks(false);
      var newName = app.SECTS[fid].name;
      if (fid === 20) this.addReputation("demonic", 20);
      else if (fid >= 1 && fid <= 6) this.addReputation("righteous", 12);

      this.addLog("【改換門庭 · " + (fid === 100 ? "重返" : "轉投") + newName + "】" + app.pLink(protag) + "告別" + oldName + "正式入駐「" + newName + "」，獲封「" + this.getSectJobText(protag) + "」！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      this.addMemory({
        type: "milestone",
        title: "改換門庭 · 入駐" + newName,
        subtitle: "自" + oldName + "轉投" + newName,
        paragraphs: ["歷經九州風雨，你正式辭別" + oldName + "，憑深厚修為與人脈獲邀加入" + newName + "，獲授「" + this.getSectJobText(protag) + "」之位，開啟全新仙門篇章。"],
        results: ["現任所屬勢力：" + newName, "新任職銜：" + this.getSectJobText(protag)],
        personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", "轉宗成功！已正式成為「" + this.getSectJobText(protag) + "」！");
      this.emit("tick", w);
      return true;
    },

    checkSectExpulsion: function (force) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || protag.fly || protag.fami === 9 || protag.fami === 20 || protag.fami === 100) return false;
      if (!force) {
        if (this.modalPaused || w.cauldronMasterId !== null) return false;
        var dem = (w.reputation && w.reputation.demonic) || 0;
        var rig = (w.reputation && w.reputation.righteous) || 0;
        if (dem < 90 || rig > 10 || this.getCauldrons().length === 0 || Math.random() >= 0.22) return false;
      }
      var oldFamiEx = protag.fami;
      var oldJobEx = protag.job || 0;
      var curSectName = app.SECTS[oldFamiEx] ? app.SECTS[oldFamiEx].name : "宗門";
      var enforcerPower = Math.round(this.getMaxAtk(protag, w) * (1.05 + Math.random() * 0.45));
      var finalizeExpulsion = function (newJob) {
        protag.fami = 9;
        protag.locFami = 9;
        protag.job = newJob;
        w.expelledFromHehuan = true;
        if (oldJobEx >= 2) Engine.handleSectSuccession({ id: 0, name: protag.name, fami: oldFamiEx, job: oldJobEx });
        var myDiscsEx = Engine.getActiveDisciples(protag, w);
        for (var exi = 0; exi < myDiscsEx.length; exi++) {
          myDiscsEx[exi].fami = 9;
          myDiscsEx[exi].job = 0;
          myDiscsEx[exi].locFami = 9;
        }
        Engine.syncAbodeResidentsLocation(w);
        if (protag.masterId !== null && protag.masterId !== undefined) {
          var exMst = Engine.getPerson(protag.masterId);
          if (exMst && exMst.live && !exMst.fly && exMst.fami === oldFamiEx) {
            if (exMst.love >= 80) {
              Engine.addLog("【師恩難斷】你雖遭" + curSectName + "除名，恩師" + app.pLink(exMst) + "卻暗中傳訊表示師徒情分不滅，仍願私下指點庇護！", {
                aboutProtag: true, highlight: "pink", personIds: [0, exMst.id]
              });
            } else {
              protag.masterId = null;
              exMst.discipleIds = (exMst.discipleIds || []).filter(function (id) { return id !== 0; });
              Engine.addLog("【迫於門規】你被逐出" + curSectName + "後，恩師" + app.pLink(exMst) + "迫於宗門戒律不得不與你割席斷絕師徒名分。", {
                aboutProtag: true, highlight: "danger", personIds: [0, exMst.id]
              });
            }
          }
        }
        w.sectTaskRefreshMonth = -99;
        Engine.refreshMonthlySectTasks(false);
      };
      this.queueModal({
        type: "choices",
        title: "宗門問責 · 逐出師門審判！",
        body: "你魔威滔天且私藏爐鼎之事徹底敗露，" + curSectName + "執法長老率眾包圍你的洞府，怒斥你敗壞門風，宣判即刻收回宗門名籍並將你逐出山門！（執法團估測戰力：" + app.formatNum(enforcerPower) + " vs 你當前武力：" + app.formatNum(protag.atk) + "）",
        choices: [
          {
            label: "接受處分交出宗門令牌，從此淪為游方散修",
            desc: "平安離宗改為「散修」身分，清譽 -15",
            onPick: function () {
              finalizeExpulsion(protag.levelL >= 5 ? 2 : (protag.levelL >= 2 ? 1 : 0));
              Engine.addReputation("righteous", -15);
              Engine.addLog("【逐出師門】" + app.pLink(protag) + "因魔行敗露遭" + curSectName + "除名，自此淪為不屬任何仙門的游方散修！", {
                aboutProtag: true, highlight: "danger", personIds: [0]
              });
            }
          },
          {
            label: "悍然反抗執法長老殺出山門！",
            desc: "勝則奪寶威震天下後叛逃魔域／散修 · 敗則遭廢 15% 靈氣、重傷暗傷 20 日並強制逐出！",
            onPick: function () {
              if (protag.atk * (0.85 + Math.random() * 0.35) >= enforcerPower) {
                w.money += 800;
                Engine.addReputation("demonic", 25);
                finalizeExpulsion(2);
                Engine.addLog("【血戰叛宗】" + app.pLink(protag) + "重創" + curSectName + "執法團並席捲 800 靈石揚長而去，化身威震九州的散修宿老！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
                app.Audio.chime();
              } else {
                finalizeExpulsion(0);
                protag.atk = Math.max(1, Math.round(protag.atk * 0.42));
                protag.exp = Math.max(0, protag.exp - Math.round(Engine.getMaxExp(protag) * 0.15));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 20);
                Engine.addLog("【叛宗慘敗】" + app.pLink(protag) + "反抗執法堂失利遭震碎護罡、修為倒退 15% 並添暗傷 20 日，狼狽被逐出師門淪為散修！", {
                  aboutProtag: true, highlight: "danger", personIds: [0]
                });
                app.Audio.alert();
              }
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
      });
      return true;
    },

    foundOwnSect: function (rawName) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || protag.fly) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("開山建宗立派", w));
        return false;
      }
      if (w.customSectName) {
        this.emit("toast", "你已開山創立「" + w.customSectName + "」，無需重複建宗！");
        return false;
      }
      if (protag.levelL < 5) {
        this.emit("toast", "開山立派需達分神期（含）以上無上威望！");
        return false;
      }
      if (w.money < 5000) {
        this.emit("toast", "開闢仙門大陣與山門殿宇需籌足 5000 靈石！");
        return false;
      }
      var supporters = this.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.known && x.love >= 75 && !x.isCauldron;
      });
      if (supporters.length < 2) {
        this.emit("toast", "開山建宗需至少 2 位好感 ≥ 75 的在世摯愛或心腹共襄盛舉！");
        return false;
      }
      var oldFamiF = protag.fami;
      var oldJobF = protag.job || 0;
      var sName = String(rawName || "").trim().slice(0, 8) || "浮生仙宗";
      w.money -= 5000;
      w.customSectName = sName;
      w.customSectElders = [];
      w.customSect = { arrayLv: 1, veinLv: 1, hallLv: 1, discipleIds: [], lastRecruitMonth: -99, lastTourneyYear: -99, lastRaidYear: -99, signatureArtId: "" };
      this.syncCustomSectRegistry(w);
      protag.fami = 100;
      protag.locFami = 100;
      protag.job = 3;
      if (oldFamiF !== 9 && oldFamiF !== 100 && oldJobF >= 2) {
        this.handleSectSuccession({ id: 0, name: protag.name, fami: oldFamiF, job: oldJobF });
      }
      var loyalDiscsF = this.getActiveDisciples(protag, w);
      for (var dfi = 0; dfi < loyalDiscsF.length; dfi++) {
        loyalDiscsF[dfi].fami = 100;
        loyalDiscsF[dfi].job = 0;
        loyalDiscsF[dfi].locFami = 100;
        if (w.customSect.discipleIds.indexOf(loyalDiscsF[dfi].id) === -1) w.customSect.discipleIds.push(loyalDiscsF[dfi].id);
      }
      this.syncAbodeResidentsLocation(w);
      w.sectTaskRefreshMonth = -99;
      this.refreshMonthlySectTasks(false);
      this.addReputation("righteous", 25);
      this.addReputation("allure", 20);
      this.addLog("【開山立派 · " + sName + "】" + app.pLink(protag) + "耗資 5000 靈石聚山河龍脈開山建宗，自立「" + sName + "」並登臨開山宗主之位，九州諸宗紛紛遣使賀喜！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      this.addMemory({
        type: "milestone",
        title: "開山立派 · 創立「" + sName + "」",
        subtitle: "自立仙宗 · 名動九州",
        paragraphs: ["護山大陣沖霄而起，萬里雲霞化作金蓮。你以分神期無上修為親手立下「" + sName + "」山門匾額，從此不再寄人籬下，廣納摯愛、子嗣與天下散修共築不朽仙門。"],
        results: ["創立自訂宗門：「" + sName + "」", "解鎖護法長老任命與每月仙門供奉徵收"],
        personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", "恭賀開山立派！你已成為「" + sName + "開山宗主」！");
      this.emit("tick", w);
      return true;
    },

    appointCustomSectElder: function (npcId) {
      var w = this.world;
      if (!w || !w.customSectName || w.protagonist.fami !== 100) {
        if (w && w.customSectName && w.protagonist.fami !== 100) {
          this.emit("toast", "須先重返自創仙宗「" + w.customSectName + "」方可任命護法長老！");
        }
        return false;
      }
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("任命護法長老", w));
        return false;
      }
      var npc = this.getPerson(npcId);
      if (!npc || !npc.live || npc.fly || npc.isProtagonist || npc.isCauldron || this.isNpcAbducted(npc)) return false;
      if ((npc.enemyIds && npc.enemyIds.indexOf(0) !== -1) || (w.protagonist.enemyIds && w.protagonist.enemyIds.indexOf(npc.id) !== -1)) {
        this.emit("toast", npc.name + " 與你結有血仇，斷不會受任為本宗護法長老！");
        return false;
      }
      if (!w.customSectElders) w.customSectElders = [];
      if (w.customSectElders.indexOf(npc.id) !== -1) {
        this.emit("toast", npc.name + " 已是本宗護法長老！");
        return false;
      }
      if (w.customSectElders.length >= 4) {
        this.emit("toast", "自創宗門護法長老席位已滿（上限 4 位）！");
        return false;
      }
      if (npc.love < 70 && npc.partnerId !== 0 && !npc.isConsortOfProtag && (!npc.parents || npc.parents.indexOf(0) === -1)) {
        this.emit("toast", "任命護法長老需好感 ≥ 70 或為正室、側君、親生愛子！");
        return false;
      }
      var oldFamiE = npc.fami;
      var oldJobE = npc.job;
      w.customSectElders.push(npc.id);
      npc.fami = 100;
      npc.job = 1;
      npc.locFami = 100;
      npc.love = clamp(npc.love + 10, 0, 100);
      if (oldFamiE !== 100 && oldJobE >= 2) {
        this.handleSectSuccession({ id: npc.id, name: npc.name, fami: oldFamiE, job: oldJobE });
      }
      this.addLog("【封授長老】" + app.pLink(w.protagonist) + "正式任命" + app.pLink(npc) + "為「" + w.customSectName + "護法長老」，從此同鎮山門共享供奉！", {
        aboutProtag: true, highlight: "gold", personIds: [0, npc.id]
      });
      app.Audio.chime();
      this.emit("toast", "已任命 " + npc.name + " 為 " + w.customSectName + " 護法長老！");
      this.emit("tick", w);
      return true;
    },

    collectCustomSectTribute: function () {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !w.customSectName || protag.fami !== 100) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("徵收本宗靈脈供奉", w));
        return false;
      }
      var curM = w.year * 12 + w.month;
      if (w.lastCustomTributeMonth === curM) {
        this.emit("toast", "本月已徵收過本宗靈脈供奉！");
        return false;
      }
      w.lastCustomTributeMonth = curM;
      var cs = w.customSect || { arrayLv: 1, veinLv: 1, hallLv: 1, discipleIds: [] };
      var aliveElders = (w.customSectElders || []).map(function (id) { return Engine.getPerson(id); }).filter(function (x) { return x && x.live && !x.fly; });
      var aliveDiscs = (cs.discipleIds || []).map(function (id) { return Engine.getPerson(id); }).filter(function (x) { return x && x.live && !x.fly && x.fami === 100; });
      var vMult = (app.CUSTOM_SECT_UPGRADES && app.CUSTOM_SECT_UPGRADES.vein.tributeMult[clamp((cs.veinLv || 1) - 1, 0, 4)]) || 1.0;
      var gold = Math.round((700 + aliveElders.length * 360 + aliveDiscs.length * 110) * vMult);
      var dust = 2 + aliveElders.length + Math.floor(aliveDiscs.length / 3);
      w.money += gold;
      w.spiritDust = (w.spiritDust || 0) + dust;
      this.addLog("【" + w.customSectName + " · 月度供奉】主靈脈 Lv." + (cs.veinLv || 1) + " 與 " + aliveElders.length + " 位長老、" + aliveDiscs.length + " 位門下弟子齊呈供奉：靈石 +" + gold + "、器魂石 +" + dust + "！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", "徵收供奉成功！靈石 +" + gold + "、器魂石 +" + dust + "！");
      this.emit("tick", w);
      return true;
    },

    // --- CUSTOM SECT DEEP MANAGEMENT: UPGRADES, RECRUITMENT, TOURNAMENT, DIPLOMACY & DEFENSE RAID ---

    upgradeCustomSect: function (part) {
      var w = this.world;
      if (!w || !w.customSectName || w.protagonist.fami !== 100) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("建設自創宗門殿宇", w));
        return false;
      }
      if (!w.customSect) w.customSect = { arrayLv: 1, veinLv: 1, hallLv: 1, discipleIds: [], lastRecruitMonth: -99, lastTourneyYear: -99, lastRaidYear: -99 };
      var keyMap = { array: "arrayLv", vein: "veinLv", hall: "hallLv" };
      var cfg = app.CUSTOM_SECT_UPGRADES && app.CUSTOM_SECT_UPGRADES[part];
      var lvKey = keyMap[part];
      if (!cfg || !lvKey) return false;
      var curLv = w.customSect[lvKey] || 1;
      if (curLv >= 5) { this.emit("toast", cfg.name + "已升至最高 Lv.5！"); return false; }
      var cost = cfg.costs[curLv];
      if (w.money < cost) { this.emit("toast", "靈石不足（升級需 " + cost + " 靈石）！"); return false; }
      w.money -= cost;
      w.customSect[lvKey] = curLv + 1;
      this.addLog("【" + w.customSectName + " · 宗門建設】耗資 " + cost + " 靈石將「" + cfg.name + "」升級至 Lv." + (curLv + 1) + "！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", cfg.name + "已升至 Lv." + (curLv + 1) + "！");
      this.emit("tick", w);
      return true;
    },

    // v33: Custom Sect Signature Art Monument (立宗鎮派絕學石碑 — benefits founder & all custom sect members!)
    CUSTOM_SECT_SIGNATURE_ARTS: {
      cs_sword: { id: "cs_sword", name: "《浮生斬天劍典》", atkPct: 14, expPct: 4, lvupAdd: 0, deathSub: 0, dualPct: 0, desc: "本門劍道鎮派絕學：全宗武力 +14% · 修煉 +4%" },
      cs_dual:  { id: "cs_dual",  name: "《紅塵合歡秘錄》", atkPct: 4,  expPct: 8, lvupAdd: 0, deathSub: 0, dualPct: 26, desc: "本門雙修鎮派絕學：全宗雙修效率 +26% · 修煉 +8% · 武力 +4%" },
      cs_dan:   { id: "cs_dan",   name: "《太虛長生丹經》", atkPct: 0,  expPct: 12, lvupAdd: 5, deathSub: 4, dualPct: 0, desc: "本門養生鎮派絕學：全宗修煉 +12% · 突破率 +5% · 渡劫保命 +4%" },
      cs_array: { id: "cs_array", name: "《九宮星河護山訣》", atkPct: 8,  expPct: 0, lvupAdd: 2, deathSub: 10, dualPct: 0, desc: "本門陣道鎮派絕學：護山攻防戰力 +25% · 渡劫保命 +10% · 武力 +8%" }
    },

    setCustomSectArt: function (artId) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !w.customSectName || protag.fami !== 100) {
        this.emit("toast", "須先執掌自創仙宗方可刻立鎮派絕學道碑！");
        return false;
      }
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("刻立鎮派絕學道碑", w));
        return false;
      }
      var cfg = this.CUSTOM_SECT_SIGNATURE_ARTS[artId];
      if (!cfg) return false;
      if (!w.customSect) w.customSect = { arrayLv: 1, veinLv: 1, hallLv: 1, discipleIds: [], lastRecruitMonth: -99, lastTourneyYear: -99, lastRaidYear: -99, signatureArtId: "" };
      if (w.customSect.signatureArtId === artId) {
        this.emit("toast", "本宗鎮派道碑已鐫刻" + cfg.name + "！");
        return false;
      }
      var cost = 800;
      if (w.money < cost) {
        this.emit("toast", "刻立鎮派絕學道碑需 800 靈石！");
        return false;
      }
      w.money -= cost;
      w.customSect.signatureArtId = artId;
      protag.atk = this.getMaxAtk(protag, w);
      var allMembers = this.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && x.fami === 100; });
      for (var i = 0; i < allMembers.length; i++) allMembers[i].atk = this.getMaxAtk(allMembers[i], w);
      this.addLog("【立宗傳承 · " + w.customSectName + "】開山宗主" + app.pLink(protag) + "耗資 800 靈石於主峰立起鎮派道碑，親刻" + cfg.name + "（" + cfg.desc + "），庇蔭全宗長老門人！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", "已立碑傳承鎮派絕學" + cfg.name + "！全宗長老弟子即時受惠！");
      this.emit("tick", w);
      return true;
    },

    recruitCustomSectDisciple: function () {
      var w = this.world;
      if (!w || !w.customSectName || w.protagonist.fami !== 100) return null;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("開山招收門人", w));
        return null;
      }
      if (!w.customSect) w.customSect = { arrayLv: 1, veinLv: 1, hallLv: 1, discipleIds: [], lastRecruitMonth: -99, lastTourneyYear: -99, lastRaidYear: -99 };
      var curM = w.year * 12 + w.month;
      if (w.customSect.lastRecruitMonth === curM) {
        this.emit("toast", "本月已開山招徒一次，待下月再開山門納新吧！");
        return null;
      }
      var hLv = w.customSect.hallLv || 1;
      var maxD = (app.CUSTOM_SECT_UPGRADES && app.CUSTOM_SECT_UPGRADES.hall.maxDisciples[clamp(hLv - 1, 0, 4)]) || 6;
      var aliveDiscs = (w.customSect.discipleIds || []).filter(function (id) { var x = Engine.getPerson(id); return x && x.live && !x.fly && x.fami === 100; });
      w.customSect.discipleIds = aliveDiscs;
      if (aliveDiscs.length >= maxD) {
        this.emit("toast", "本門在籍弟子名額已滿（" + aliveDiscs.length + "/" + maxD + "，請升級「收徒傳功殿」）！");
        return null;
      }
      if (w.money < 260) { this.emit("toast", "開山招徒需籌備 260 靈石佈置測靈台！"); return null; }
      w.money -= 260;
      w.customSect.lastRecruitMonth = curM;

      var disc = createPerson(w, {
        fami: 100,
        job: 0,
        age: randInt(16, 22),
        levelL: clamp(randInt(0, Math.min(3, Math.floor(hLv / 2) + 1)), 0, 4),
        levelS: randInt(0, 2),
        biasGood: hLv >= 3 || Math.random() < 0.55,
        known: true,
        love: randInt(28, 46)
      });
      disc.locFami = 100;
      disc.portraitKey = app.pickNpcPortrait(pick([0, 1, 4, 8, 9]), null, disc.age, w).key;
      w.persons[disc.id] = disc;
      w.customSect.discipleIds.push(disc.id);
      this.addLog("【" + w.customSectName + " · 開山納新】開山大典招收新門人" + app.pLink(disc) + "（" + this.getLinggenText(disc) + " · " + app.ROLES[disc.role].name + "），門派底蘊益發壯大！", {
        aboutProtag: true, highlight: "gold", personIds: [0, disc.id]
      });
      app.Audio.chime();
      this.emit("toast", "招收新弟子「" + disc.name + "」（" + this.getLinggenText(disc) + "）入門！");
      this.emit("tick", w);
      return disc;
    },

    hostCustomSectTournament: function () {
      var w = this.world;
      if (!w || !w.customSectName || w.protagonist.fami !== 100) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("主辦山門大比", w));
        return false;
      }
      if (!w.customSect) w.customSect = { arrayLv: 1, veinLv: 1, hallLv: 1, discipleIds: [], lastRecruitMonth: -99, lastTourneyYear: -99, lastRaidYear: -99 };
      if (w.customSect.lastTourneyYear === w.year) {
        this.emit("toast", "今年已主辦過本宗山門大比，待明年再啟盛會！");
        return false;
      }
      if (w.money < 600) { this.emit("toast", "主辦山門大比籌備彩頭需 600 靈石！"); return false; }
      w.money -= 600;
      w.customSect.lastTourneyYear = w.year;

      var members = this.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && !x.fly && x.fami === 100; });
      for (var i = 0; i < members.length; i++) {
        members[i].exp = Math.min(this.getMaxExp(members[i]), members[i].exp + Math.round(this.getMaxExp(members[i]) * 0.25));
        members[i].lvupBonus = (members[i].lvupBonus || 0) + 5;
        members[i].love = clamp(members[i].love + 6, 0, 100);
      }
      var champ = members.length ? members.slice().sort(function (a, b) { return b.atk - a.atk; })[0] : null;
      w.spiritDust = (w.spiritDust || 0) + 4;
      this.addReputation("righteous", 12);
      this.addReputation("allure", 8);
      this.addLog("【" + w.customSectName + " · 山門大比】親自主辦本派年度論劍大比（門人全員修為大進、好感 +6），" + (champ ? app.pLink(champ) + "勇奪魁首，" : "") + "九州賓客雲集，器魂石 +4、清譽 +12！", {
        aboutProtag: true, highlight: "gold", personIds: champ ? [0, champ.id] : [0]
      });
      app.Audio.chime();
      this.emit("toast", w.customSectName + "山門大比圓滿落幕！");
      this.emit("tick", w);
      return true;
    },

    setCustomSectDiplomacy: function (targetSectId, mode) {
      var w = this.world;
      if (!w || !w.customSectName || w.protagonist.fami !== 100) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("發起仙門外交政令", w));
        return false;
      }
      var sid = parseInt(targetSectId, 10);
      if (!app.SECTS[sid] || sid === 100 || sid === 9) {
        if (sid === 9) this.emit("toast", "游方散修並無固定山門，無法作為正式外交對象！");
        return false;
      }
      if (!w.sectDiplomacy) w.sectDiplomacy = [];
      var sName = app.SECTS[sid].name;
      if (mode === "alliance") {
        if (w.money < 500) { this.emit("toast", "與「" + sName + "」結盟備禮需 500 靈石！"); return false; }
        w.money -= 500;
        w.sectDiplomacy = w.sectDiplomacy.filter(function (d) {
          return !((d.sectA === 100 && d.sectB === sid) || (d.sectA === sid && d.sectB === 100));
        });
        w.sectDiplomacy.unshift({ id: "dip_cs_" + Date.now(), sectA: 100, sectB: sid, type: "alliance", title: w.customSectName + "與" + sName + "締結攻守仙盟", sinceYear: w.year });
        if (w.sectDiplomacy.length > 12) w.sectDiplomacy.pop();
        var members = this.getAllPersons().filter(function (x) { return x.live && !x.fly && x.known && x.fami === sid && !this.isNpcAbducted(x) && !x.isCauldron; }.bind(this));
        for (var i = 0; i < members.length; i++) members[i].love = clamp(members[i].love + 6, 0, 100);
        this.addReputation("righteous", 8);
        this.addLog("【仙門外交 · 結盟】" + w.customSectName + "遣使備禮與「" + sName + "」正式締結攻守仙盟，該派熟人好感皆增！", { aboutProtag: true, highlight: "gold", personIds: [0] });
        this.emit("toast", "已與 " + sName + " 締結攻守仙盟！");
      } else {
        w.sectDiplomacy = w.sectDiplomacy.filter(function (d) {
          return !((d.sectA === 100 && d.sectB === sid) || (d.sectA === sid && d.sectB === 100));
        });
        w.sectDiplomacy.unshift({ id: "dip_cs_" + Date.now(), sectA: 100, sectB: sid, type: "conflict", title: w.customSectName + "向" + sName + "下戰書爭奪靈脈", sinceYear: w.year });
        if (w.sectDiplomacy.length > 12) w.sectDiplomacy.pop();
        this.addReputation("demonic", 12);
        this.adjustProtagWanted(10);
        this.addLog("【仙門外交 · 宣戰】" + w.customSectName + "強硬向「" + sName + "」下達戰書爭奪九州靈脈，魔威 +12（須提防對方率眾犯山！）", { aboutProtag: true, highlight: "danger", personIds: [0] });
        this.emit("toast", "已向 " + sName + " 正式宣戰！");
      }
      this.emit("tick", w);
      return true;
    },

    triggerCustomSectRaid: function (force) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || protag.fly || !w.customSectName || protag.fami !== 100) return false;
      if (!w.customSect) w.customSect = { arrayLv: 1, veinLv: 1, hallLv: 1, discipleIds: [], lastRecruitMonth: -99, lastTourneyYear: -99, lastRaidYear: -99 };
      if (!force && (w.year - (w.customSect.lastRaidYear || -99) < 2 || this.isProtagRestricted(w) || this.isPostpartum(protag) || this.modalPaused)) return false;
      w.customSect.lastRaidYear = w.year;

      var alliedSectIds = [];
      (w.sectDiplomacy || []).forEach(function (d) {
        if (d.type === "alliance") {
          if (d.sectA === 100) alliedSectIds.push(d.sectB);
          else if (d.sectB === 100) alliedSectIds.push(d.sectA);
        }
      });
      var raiders = this.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.age >= 18 && !x.specialType && !x.isCauldron &&
          !this.isNpcAbducted(x) && x.fami !== 100 && alliedSectIds.indexOf(x.fami) === -1 &&
          x.partnerId !== 0 && !x.isConsortOfProtag && x.masterId !== 0 && protag.masterId !== x.id &&
          !this.isBloodKin(protag, x) &&
          (x.fami === 20 || x.levelL >= Math.max(3, protag.levelL - 1));
      }.bind(this));
      var boss = raiders.length ? pick(raiders) : null;
      if (!boss) return false;
      boss.known = true;
      var arrayLv = w.customSect.arrayLv || 1;
      var arrayDef = (app.CUSTOM_SECT_UPGRADES && app.CUSTOM_SECT_UPGRADES.array.defBonus[clamp(arrayLv - 1, 0, 4)]) || 100;
      var elders = (w.customSectElders || []).map(function (id) { return Engine.getPerson(id); })
        .filter(function (x) { return x && x.live && !x.fly && !Engine.isNpcAbducted(x) && !x.isCauldron; });
      var elderAtk = 0;
      for (var ei = 0; ei < elders.length; ei++) elderAtk += elders[ei].atk * 0.45;
      var myDiscsR = this.getActiveDisciples(protag, w);
      var discAtkR = 0;
      for (var rdi = 0; rdi < myDiscsR.length; rdi++) discAtkR += myDiscsR[rdi].atk * 0.30;
      var allyMult = 1 + Math.min(0.60, alliedSectIds.length * 0.20) + (w.customSect.signatureArtId === "cs_array" ? 0.25 : 0);
      var myPower = Math.round((protag.atk + elderAtk + discAtkR + arrayDef * (protag.levelL + 1)) * allyMult);
      var raidPower = Math.round(boss.atk * (1.25 + Math.random() * 0.45));
      var winPct = Math.round(clamp(0.18 + (myPower / Math.max(1, raidPower)) * 0.50, 0.12, 0.94) * 100);
      var bribeCost = Math.max(1000, Math.round(w.money * 0.28));
      var allyHelpTxt = (alliedSectIds.length > 0 ? (" + " + alliedSectIds.length + " 盟宗援軍加成") : "") + (w.customSect.signatureArtId === "cs_array" ? " + 鎮派護山訣(+25%)" : "");

      this.queueModal({
        type: "choices",
        title: "山門危急 · 外敵聯軍犯山攻防戰！",
        body: "警鐘長鳴！" + boss.name + "（" + this.getSectJobText(boss) + "）竟率領大批仇敵與魔道聯軍殺上「" + w.customSectName + "」護山大陣！\n我方護山戰力（主角 + " + elders.length + " 位長老 + " + myDiscsR.length + " 位親傳弟子 + 護山大陣 Lv." + arrayLv + allyHelpTxt + "）：" + app.formatNum(myPower) + " vs 敵軍壓境：" + app.formatNum(raidPower) + "（正面守山勝率約 " + winPct + "%）",
        choices: [
          {
            label: "親率護法長老啟陣迎敵 · 血戰保衛山門！",
            desc: "勝則重創敵酋奪海量戰利靈石與法寶 · 敗則護山大陣降級、庫房遭劫三成，更有長老被擄或主角遭擒風險！",
            onPick: function () {
              if (Math.random() * 100 < winPct) {
                var spoilG = 1400 + boss.levelL * 450;
                w.money += spoilG;
                w.spiritDust = (w.spiritDust || 0) + 6;
                w.equips.push(app.createRandomEquipment(clamp(protag.levelL, 3, 7)));
                boss.atk = Math.max(1, Math.round(boss.atk * 0.30));
                Engine.addReputation("righteous", 22);
                Engine.addLog("【護山大捷】" + app.pLink(protag) + "親啟護山大陣率領門人血戰擊潰" + app.pLink(boss) + "聯軍！斬獲靈石 +" + spoilG + "、高階法寶 ×1、清譽 +22！", {
                  aboutProtag: true, highlight: "gold", personIds: [0, boss.id]
                });
                app.Audio.chime();
              } else {
                var lostG = Math.round(w.money * 0.30);
                w.money = Math.max(0, w.money - lostG);
                if (w.customSect.arrayLv > 1) w.customSect.arrayLv--;
                protag.atk = Math.max(1, Math.round(protag.atk * 0.42));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 20);
                Engine.addMutualEnemy(protag, boss);
                var abductMsg = "";
                var eligElders = elders.filter(function (el) { return !Engine.isPostpartum(el) && !Engine.isBloodKin(boss, el); });
                if (eligElders.length > 0 && Math.random() < 0.45) {
                  var unluckyElder = pick(eligElders);
                  Engine.createRescueMission(unluckyElder, boss, w.customSectName + "護山戰敗遭敵軍擄走");
                  abductMsg = "，更慘痛的是護法長老" + app.pLink(unluckyElder) + "斷後力竭被敵酋擄走（已觸發 30 日急援）";
                } else if (Math.random() < 0.30 && Engine.captureProtagAsCauldron(boss, w.customSectName + "護山大陣破碎遭敵酋生擒")) {
                  return;
                }
                Engine.addLog("【山門失守慘敗】「" + w.customSectName + "」護山大陣遭" + app.pLink(boss) + "攻破！大陣損毀降至 Lv." + w.customSect.arrayLv + "、庫房被劫 " + lostG + " 靈石、主角重傷暗傷 20 日" + abductMsg + "！", {
                  aboutProtag: true, highlight: "danger", personIds: [0, boss.id]
                });
                app.Audio.alert();
              }
            }
          },
          {
            label: "破財消災 · 奉上 " + bribeCost + " 靈石買路退兵",
            desc: "免於山門浴血與長老被擄，但損失靈石且清譽 -18",
            onPick: function () {
              var pay = Math.min(w.money, bribeCost);
              w.money -= pay;
              Engine.addReputation("righteous", -18);
              Engine.addLog("【破財退敵】為保門人平安，" + app.pLink(protag) + "忍痛向" + app.pLink(boss) + "奉上 " + pay + " 靈石換取敵軍撤圍（清譽 -18）。", {
                aboutProtag: true, highlight: "danger", personIds: [0, boss.id]
              });
            }
          },
          {
            label: "啟動傳送暗道 · 遣散弟子暫避鋒芒",
            desc: "保全性命免被擄，但大陣受損、部分弟子流失且聲望重挫",
            onPick: function () {
              if (w.customSect.arrayLv > 1) w.customSect.arrayLv--;
              w.money = Math.max(0, Math.round(w.money * 0.80));
              Engine.addReputation("righteous", -24);
              Engine.addLog("【棄峰暫避】敵勢浩大，" + app.pLink(protag) + "掩護門人撤離「" + w.customSectName + "」，山門殿宇慘遭洗劫、聲望大跌！", {
                aboutProtag: true, highlight: "danger", personIds: [0, boss.id]
              });
              app.Audio.alert();
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
      });
      return true;
    },

    // --- BIDIRECTIONAL MASTER-DISCIPLE SYSTEM (主角主動拜師、求師傳功、師門考校、禁忌越界與欺師叛門) ---

    requestApprenticeship: function (npcId) {
      var w = this.world;
      var protag = w && w.protagonist;
      var npc = this.getPerson(npcId);
      if (!w || !protag || !npc || !npc.live || npc.fly || npc.isProtagonist) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("登門拜師入門", w));
        return false;
      }
      if (!npc.known) { this.emit("toast", "尚未與對方結識，無法登門拜師！"); return false; }
      if (this.isNpcAbducted(npc)) {
        this.emit("toast", npc.name + " 正遭擄走囚禁，無法登門拜師！");
        return false;
      }
      if (protag.masterId !== null && protag.masterId !== undefined) {
        var curMst = this.getPerson(protag.masterId);
        if (!curMst || !curMst.live || curMst.fly || curMst.isCauldron) {
          protag.masterId = null;
        } else {
          this.emit("toast", "你已拜入 " + curMst.name + " 門下，須先出師或斷絕師徒情分方可另拜他師！");
          return false;
        }
      }
      if (npc.isCauldron || (npc.enemyIds && npc.enemyIds.indexOf(0) !== -1)) {
        this.emit("toast", "對方與你勢同水火或身陷爐鼎，無法拜其為師！");
        return false;
      }
      if (npc.specialType || npc.age < 18) {
        this.emit("toast", "僅可向成年修仙前輩行拜師入門之禮！");
        return false;
      }
      if (npc.partnerId === 0 || npc.isConsortOfProtag) {
        this.emit("toast", "對方已是你的道侶或側君，夫妻名分不宜再行拜師大禮！");
        return false;
      }
      if ((protag.discipleIds || []).indexOf(npc.id) !== -1 || this.isBloodKin(protag, npc)) {
        this.emit("toast", "不可拜自己弟子或血脈至親為師！");
        return false;
      }
      if (npc.levelL <= protag.levelL && npc.job < 1) {
        this.emit("toast", "拜師對象須修為高於你一個大境界，或居於宗門長老以上職位！");
        return false;
      }
      var curReqM = w.year * 12 + w.month;
      if (npc.lastApprenticeReqMonth === curReqM) {
        this.emit("toast", "本月已向 " + npc.name + " 請求過拜師，請提升好感後待下月再登門求藝！");
        return false;
      }
      var acceptChance = this.getApprenticeChance(npc, w);

      if (Math.random() < acceptChance) {
        protag.masterId = npc.id;
        if (!w.formerMasterIds) w.formerMasterIds = [];
        if (w.formerMasterIds.indexOf(npc.id) === -1) w.formerMasterIds.push(npc.id);
        if (!npc.discipleIds) npc.discipleIds = [];
        if (npc.discipleIds.indexOf(0) === -1) npc.discipleIds.push(0);
        npc.love = clamp(npc.love + 14, 0, 100);
        npc.starred = true;
        protag.lvupBonus += 6;
        protag.exp = Math.min(this.getMaxExp(protag), protag.exp + Math.round(this.getMaxExp(protag) * 0.15));
        this.addLog("【拜入名師】" + app.pLink(protag) + "向" + app.pLink(npc) + "（" + this.getSectJobText(npc) + "）行大禮拜師獲准入門！師尊賜下見面傳功，靈氣大增且突破機率 +6%！", {
          aboutProtag: true, highlight: "gold", personIds: [0, npc.id]
        });
        this.addMemory({
          type: "milestone",
          title: "拜師入門 · 拜" + npc.name + "為師",
          subtitle: "執弟子禮 · 仙途得庇",
          paragraphs: ["你在靜室焚香行三叩拜師禮，敬呈拜師靈茶。" + npc.name + "上下打量你的靈根骨相後微微頷首，伸手扶起你並渡入一道精純真元，從此正式收你為入室親傳弟子。"],
          results: ["正式成為 " + npc.name + " 的入室弟子", "解鎖求師傳功、奉茶請安、師尊調解血仇、師門考校出師與禁忌越界互動"],
          personIds: [0, npc.id]
        });
        app.Audio.chime();
        this.checkAchievements();
        this.emit("toast", "拜師成功！" + npc.name + " 已正式收你為入室弟子！");
        this.emit("tick", w);
        return true;
      } else {
        npc.lastApprenticeReqMonth = curReqM;
        npc.love = Math.max(0, npc.love - 4);
        this.addLog("【拜師遭拒】" + app.pLink(protag) + "登門懇求拜" + app.pLink(npc) + "為師（成功率 " + Math.round(acceptChance * 100) + "%），卻因靈根出身未合對方心意或交情尚淺慘遭婉拒（好感 -4）。", {
          aboutProtag: true, highlight: "danger", personIds: [0, npc.id]
        });
        app.Audio.alert();
        this.emit("toast", npc.name + " 認為時機未熟，婉拒了你的拜師請求（下月可再登門求藝）！");
        this.emit("tick", w);
        return false;
      }
    },

    interactWithMaster: function (kind) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || protag.masterId === null || protag.masterId === undefined) {
        this.emit("toast", "你目前尚未拜師！");
        return false;
      }
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("赴師門靜室向師尊請益", w));
        return false;
      }
      var mst = this.getPerson(protag.masterId);
      if (!mst || !mst.live || mst.fly) {
        protag.masterId = null;
        this.emit("toast", "恩師已不在凡塵，師徒名分自此銘記於心。");
        this.emit("tick", w);
        return false;
      }
      if (this.isNpcAbducted(mst)) {
        this.emit("toast", "師尊 " + mst.name + " 正遭強敵擄走囚禁，請先破陣營救！");
        return false;
      }
      var curM = w.year * 12 + w.month;
      var curHalfY = w.year * 2 + (w.month >= 7 ? 1 : 0);
      if (kind !== "betray" && kind !== "tea" && kind !== "mediate" && w.lastMasterActionMonth === curM) {
        this.emit("toast", "本月已向師尊請益考校過，待下月再赴師門靜室吧！");
        return false;
      }

      if (kind === "tea") {
        if (w.lastMasterTeaMonth === curM) {
          this.emit("toast", "本月已向恩師奉茶請安過了！");
          return false;
        }
        var teaCost = 80;
        if (w.money < teaCost) {
          this.emit("toast", "備辦上等靈茶需 80 靈石！");
          return false;
        }
        w.money -= teaCost;
        w.lastMasterTeaMonth = curM;
        mst.love = clamp(mst.love + 8, 0, 100);
        this.adjustHeartDemon(-3);
        var fellows = this.getMasterFellowDisciples(protag, w);
        var fellowNote = "";
        if (fellows.length > 0) {
          var fel = pick(fellows);
          fel.known = true;
          fel.love = clamp(fel.love + 6, 0, 100);
          fellowNote = "，席間順道與同門師兄「" + app.pLink(fel) + "」敘舊論道（好感 +6）";
        }
        this.addLog("【師門請安】" + app.pLink(protag) + "備靈茶登門向恩師" + app.pLink(mst) + "問安侍奉，師尊倍感欣慰（好感 +8、心魔 -3）" + fellowNote + "！", {
          aboutProtag: true, highlight: "gold", personIds: [0, mst.id]
        });
        app.Audio.chime();
        this.emit("toast", "向恩師奉茶請安圓滿！好感 +8！");
      } else if (kind === "mediate") {
        if (w.lastMasterMediateHalfYear === curHalfY) {
          this.emit("toast", "每半年僅可懇請恩師出面調解血仇一次！");
          return false;
        }
        if (mst.love < 75) {
          this.emit("toast", "需與恩師好感達 75 以上，師尊方願為你親出面喝退仇家！");
          return false;
        }
        var foesMed = (protag.enemyIds || []).map(function (id) { return Engine.getPerson(id); }).filter(function (x) {
          return x && x.live && !x.fly && x.id !== mst.id && x.levelL <= mst.levelL;
        });
        if (foesMed.length === 0) {
          this.emit("toast", "你目前並無境界在恩師威壓之下的在世仇敵需調解！");
          return false;
        }
        w.lastMasterMediateHalfYear = curHalfY;
        var foeM = foesMed.sort(function (a, b) { return b.atk - a.atk; })[0];
        protag.enemyIds = (protag.enemyIds || []).filter(function (id) { return id !== foeM.id; });
        foeM.enemyIds = (foeM.enemyIds || []).filter(function (id) { return id !== 0; });
        foeM.love = Math.max(10, foeM.love || 0);
        this.adjustProtagWanted(-10);
        this.addLog("【名師護短 · 化解血仇】恩師" + app.pLink(mst) + "親出面以無上威壓震懾" + app.pLink(foeM) + "，勒令對方撤回殺令並與" + app.pLink(protag) + "就此勾銷前怨（通緝度 -10）！", {
          aboutProtag: true, highlight: "gold", personIds: [0, mst.id, foeM.id]
        });
        app.Audio.chime();
        this.emit("toast", "恩師親出面震懾 " + foeM.name + "，雙方血仇已化解！");
      } else if (kind === "guidance") {
        w.lastMasterActionMonth = curM;
        var expG = Math.round(this.getMaxExp(protag) * (0.14 + Math.min(0.14, Math.max(0, mst.levelL - protag.levelL) * 0.04)));
        protag.exp = Math.min(this.getMaxExp(protag), protag.exp + expG);
        protag.lvupBonus += 3;
        mst.love = clamp(mst.love + 5, 0, 100);
        this.adjustHeartDemon(-5);
        this.addLog("【師尊傳功】師尊" + app.pLink(mst) + "於靜室親自點撥心法關竅，助" + app.pLink(protag) + "靈氣 +" + app.formatNum(expG) + "、突破率 +3%（心魔 -5、好感 +5）！", {
          aboutProtag: true, highlight: "gold", personIds: [0, mst.id]
        });
        app.Audio.chime();
        this.emit("toast", "獲師尊傳功點撥！靈氣 +" + app.formatNum(expG) + "！");
      } else if (kind === "exam") {
        if (this.isPostpartum(protag)) {
          this.emit("toast", "產後靜養保護期內暫不宜參加動武性質的師門考校！");
          return false;
        }
        w.lastMasterActionMonth = curM;
        var canGraduate = protag.levelL >= mst.levelL;
        var passRate = clamp(0.45 + (protag.atk / Math.max(1, mst.atk * 0.65)) * 0.35 + (protag.lvupBonus > 0 ? 0.08 : 0), 0.25, 0.92);
        if (Math.random() < passRate) {
          var rewardG = 450 * (protag.levelL + 1);
          w.money += rewardG;
          protag.lvupBonus += 6;
          mst.love = clamp(mst.love + 10, 0, 100);
          if (canGraduate) {
            protag.masterId = null;
            mst.discipleIds = (mst.discipleIds || []).filter(function (id) { return id !== 0; });
            if (!w.graduatedMasterIds) w.graduatedMasterIds = [];
            if (w.graduatedMasterIds.indexOf(mst.id) === -1) w.graduatedMasterIds.push(mst.id);
            var gradEq = app.createRandomEquipment(clamp(protag.levelL + 1, 3, 7));
            w.equips.push(gradEq);
            this.addReputation("righteous", 18);
            this.addLog("【青出於藍 · 出師大典】" + app.pLink(protag) + "於師門大考中劍壓群倫、修為已追平恩師" + app.pLink(mst) + "！師尊大笑賜下傳承重寶「" + gradEq.name + "」與 " + rewardG + " 靈石，准你風光出師自立門戶！", {
              aboutProtag: true, highlight: "gold", personIds: [0, mst.id]
            });
            this.addMemory({
              type: "milestone",
              title: "出師大典 · 拜別恩師 " + mst.name,
              subtitle: "青出於藍 · 薪火傳承",
              paragraphs: ["師門演武場上靈光衝霄，你憑一身精湛道法贏得恩師" + mst.name + "滿懷欣慰。他親手將傳承法寶「" + gradEq.name + "」繫於你腰間，笑言此後九州天地任你馳騁，而師徒情誼歷久彌新。"],
              results: ["正式出師獨立（可另拜高人或開山立派）", "獲贈傳承法寶「" + gradEq.name + "」· 靈石 +" + rewardG + " · 清譽 +18"],
              personIds: [0, mst.id]
            });
            this.emit("toast", "恭賀風光出師！獲贈傳承高階法寶與 " + rewardG + " 靈石！");
          } else {
            this.addLog("【師門考校通過】" + app.pLink(protag) + "順利通過恩師" + app.pLink(mst) + "的功課考校，獲賞靈石 +" + rewardG + "、突破率 +6%、師徒情誼大增！", {
              aboutProtag: true, highlight: "gold", personIds: [0, mst.id]
            });
            this.emit("toast", "師門考校表現優異！獲賞靈石 +" + rewardG + "、突破 +6%！");
          }
          app.Audio.chime();
        } else {
          // Real failure consequence on master exam!
          protag.atk = Math.max(1, Math.round(protag.atk * 0.78));
          protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 10);
          mst.love = Math.max(0, mst.love - 8);
          this.addReputation("righteous", -6);
          this.addLog("【師門考校失利】" + app.pLink(protag) + "在恩師" + app.pLink(mst) + "考校中破綻百出遭嚴厲斥責罰跪面壁，受氣機反噬暗傷 10 日（好感 -8、清譽 -6）！", {
            aboutProtag: true, highlight: "danger", personIds: [0, mst.id]
          });
          app.Audio.alert();
          this.emit("toast", "師門考校未過遭罰面壁，添暗傷 10 日、好感 -8！");
        }
      } else if (kind === "taboo") {
        if (mst.isCauldron || this.isMarriedToOther(mst) || mst.blessedMarriage || this.isBloodKin(protag, mst)) {
          this.emit("toast", "師尊當前狀態或血親名分不宜進行越界試探！");
          return false;
        }
        if (mst.love < 60) {
          this.emit("toast", "需與師尊好感達 60 以上方可試探師徒越界禁忌！");
          return false;
        }
        w.lastMasterActionMonth = curM;
        var isStrict = (mst.fami === 1 || mst.fami === 4 || mst.fami === 6 || mst.tags.indexOf(1) !== -1);
        var sucRate = clamp(0.32 + (mst.love - 50) * 0.011 + (mst.lust || 0) * 0.004 - (isStrict ? 0.16 : 0), 0.18, 0.90);
        if (Math.random() < sucRate) {
          mst.love = clamp(mst.love + 12, 0, 100);
          mst.lust = clamp((mst.lust || 0) + 18, 0, 100);
          this.addReputation("allure", 10);
          this.addLog("【師徒禁忌越界】紅燭微晃的靜室中，" + app.pLink(protag) + "大膽越過禮教試探恩師" + app.pLink(mst) + "，素來端方的師尊竟徹底失守反手將你扣入懷中深吻（好感 +12、獨佔欲 +18）！", {
            aboutProtag: true, highlight: "pink", personIds: [0, mst.id]
          });
          this.addMemory({
            type: "milestone",
            title: "師徒越界 · 靜室破戒之夜",
            subtitle: "禮教盡褪 · 師尊淪陷",
            paragraphs: ["深夜點撥功法之際，你藉口運氣不順貼近恩師" + mst.name + "胸膛，抬眸直視他驟然深沉的瞳仁。片刻死寂後，他終究徹底放棄了師長威儀，扣住你的後頸在靜室紅帳邊落下克制已久的滾燙深吻。"],
            results: ["師徒關係越界升溫（好感 +12 · 獨佔欲 +18）", "現可進一步邀請師尊共修雙修"],
            personIds: [0, mst.id]
          });
          app.Audio.heart();
          this.emit("toast", "師尊徹底破戒淪陷！好感 +12、獨佔欲 +18！");
        } else {
          // Real strict master backlash on failed taboo crossing (never imprison postpartum protagonist!)
          mst.love = Math.max(0, mst.love - 18);
          mst.lust = clamp((mst.lust || 0) + 14, 0, 100);
          protag.atk = Math.max(1, Math.round(protag.atk * 0.72));
          this.adjustHeartDemon(8);
          if (!this.isPostpartum(protag) && Math.random() < 0.38) {
            this.triggerImprisonment(mst);
            this.addLog("【師尊震怒鎮壓】" + app.pLink(protag) + "大膽越界撩撥恩師" + app.pLink(mst) + "反觸其逆鱗！對方眼底暗火翻湧竟直接下禁將你囚於後山靜室思過！", {
              aboutProtag: true, highlight: "danger", personIds: [0, mst.id]
            });
          } else {
            protag.masterId = null;
            mst.discipleIds = (mst.discipleIds || []).filter(function (id) { return id !== 0; });
            this.addLog("【逐出師門】" + app.pLink(mst) + "怒斥你悖逆人倫、心術不正，當場收回信物將" + app.pLink(protag) + "逐出師門（好感 -18、重傷）！", {
              aboutProtag: true, highlight: "danger", personIds: [0, mst.id]
            });
            this.emit("toast", "越界試探惹怒師尊！你被重創並逐出師門！");
          }
          app.Audio.alert();
        }
      } else if (kind === "betray") {
        protag.masterId = null;
        mst.discipleIds = (mst.discipleIds || []).filter(function (id) { return id !== 0; });
        mst.love = 0;
        this.addMutualEnemy(protag, mst);
        this.addReputation("demonic", 22);
        this.addReputation("righteous", -25);
        this.adjustHeartDemon(20);
        this.adjustProtagWanted(24);
        if (mst.fami === protag.fami && mst.job >= 2) {
          w.sectContribution = Math.max(0, (w.sectContribution || 0) - 100);
        }
        var stolenGold = 400 + mst.levelL * 220;
        w.money += stolenGold;
        this.addLog("【欺師叛門】" + app.pLink(protag) + "狠心背棄恩師" + app.pLink(mst) + "並捲走師門秘藏 " + stolenGold + " 靈石逃離！雙方自此結為不死血仇，魔威 +22、心魔 +20、通緝度 +24！", {
          aboutProtag: true, highlight: "danger", personIds: [0, mst.id]
        });
        app.Audio.alert();
        this.emit("toast", "你已欺師叛門！與 " + mst.name + " 結為血仇並登上通緝榜！");
      }
      this.emit("tick", w);
      return true;
    },

    // --- v29: PROTAGONIST AS MASTER (傳功點撥 / 派徒歷練 / 出師大典 / 逐出師門) & ROGUE / SECT FESTIVAL / LEGACY FOE ---

    mentorDisciple: function (discId, mode) {
      var w = this.world;
      var protag = w && w.protagonist;
      var disc = this.getPerson(discId);
      if (!w || !protag || !disc || !disc.live || disc.fly || disc.masterId !== 0) {
        this.emit("toast", "該修士目前並非你的在世入室弟子！");
        return false;
      }
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("指點座下弟子", w));
        return false;
      }
      if (this.isNpcAbducted(disc) || disc.isCauldron) {
        this.emit("toast", disc.name + " 目前身陷危困，無法受教或外派！");
        return false;
      }
      var curM = w.year * 12 + w.month;
      if (mode === "impart") {
        if (disc.lastMentorImpartMonth === curM) {
          this.emit("toast", "本月已為 " + disc.name + " 傳功點撥過，待其消化真元後下月再授吧！");
          return false;
        }
        var cost = 100;
        if (w.money < cost) {
          this.emit("toast", "佈置聚靈傳功陣需 100 靈石！");
          return false;
        }
        w.money -= cost;
        disc.lastMentorImpartMonth = curM;
        var addExp = Math.round(this.getMaxExp(disc) * 0.25);
        disc.exp = Math.min(this.getMaxExp(disc), (disc.exp || 0) + addExp);
        disc.lvupBonus = (disc.lvupBonus || 0) + 5;
        disc.atk = this.getMaxAtk(disc, w);
        disc.love = clamp((disc.love || 0) + 10, 0, 100);
        disc.lastContactDay = this.getTotalDays(w);
        this.addReputation("righteous", 3);
        this.adjustHeartDemon(-2);
        this.addLog("【師尊傳功 · 薪火相授】" + app.pLink(protag) + "耗費 100 靈石設壇親自為入室弟子" + app.pLink(disc) + "洗脈傳功，助其靈氣大進 +" + app.formatNum(addExp) + "、突破率 +5%、傷勢盡復（弟子好感 +10、正道清譽 +3）！", {
          aboutProtag: true, highlight: "gold", personIds: [0, disc.id]
        });
        app.Audio.chime();
        this.emit("toast", "傳功圓滿！" + disc.name + " 靈氣大漲、好感 +10！");
        this.emit("tick", w);
        return true;
      } else if (mode === "errand") {
        if (disc.lastMentorErrandMonth === curM) {
          this.emit("toast", disc.name + " 本月已外出歷練過一次，請讓其稍作休整！");
          return false;
        }
        if (this.isPostpartum(disc)) {
          this.emit("toast", disc.name + " 正處於產後靜養期，暫不宜外派歷練！");
          return false;
        }
        disc.lastMentorErrandMonth = curM;
        disc.lastContactDay = this.getTotalDays(w);
        var trBonusE = disc.discipleTrack === "sword" ? 0.10 : 0;
        var sucOdds = clamp(0.66 + (disc.levelL || 0) * 0.04 + trBonusE, 0.62, 0.94);
        if (Math.random() < sucOdds) {
          var gainG = randInt(160, 340) * (disc.levelL + 1);
          if (disc.discipleTrack === "alchemy") gainG = Math.round(gainG * 1.25);
          var dustAdd = (disc.discipleTrack === "sword" || Math.random() < 0.45) ? (disc.discipleTrack === "sword" ? 2 : 1) : 0;
          var danIdx = clamp(disc.levelL + 1, 0, 8);
          var danQty = disc.discipleTrack === "alchemy" ? 2 : 1;
          w.money += gainG;
          if (dustAdd) w.spiritDust = (w.spiritDust || 0) + dustAdd;
          w.dans[danIdx] = (w.dans[danIdx] || 0) + danQty;
          var eExp = Math.round(this.getMaxExp(disc) * 0.18);
          disc.exp = Math.min(this.getMaxExp(disc), (disc.exp || 0) + eExp);
          disc.love = clamp((disc.love || 0) + 6, 0, 100);
          var trNote = disc.discipleTrack && app.DISCIPLE_TRACKS[disc.discipleTrack] ? ("（" + app.DISCIPLE_TRACKS[disc.discipleTrack].name + "加成）") : "";
          this.addLog("【派徒歷練 · 載譽而歸】弟子" + app.pLink(disc) + "奉師命下山除妖尋珍滿載歸來" + trNote + "，敬獻靈石 +" + gainG + "、「" + app.DANS[danIdx].name + "」×" + danQty + (dustAdd ? "與器魂石 +" + dustAdd : "") + "，自身亦歷練大進（好感 +6）！", {
            aboutProtag: true, highlight: "gold", personIds: [0, disc.id]
          });
          app.Audio.chime();
          this.emit("toast", disc.name + " 外派歷練凱旋！敬獻靈石 +" + gainG + " 與丹藥！");
        } else {
          // Real errand hazard: disciple ambushed and sends emergency plea!
          disc.atk = Math.max(1, Math.round(disc.atk * 0.62));
          var ambPool = this.getAllPersons().filter(function (x) {
            return !x.isProtagonist && x.live && !x.fly && x.age >= 18 && !x.specialType &&
              !x.isCauldron && !this.isNpcAbducted(x) && x.id !== disc.id && !this.isBloodKin(protag, x) &&
              x.partnerId !== 0 && !x.isConsortOfProtag && x.masterId !== 0 && protag.masterId !== x.id;
          }.bind(this));
          var amb = ambPool.length ? pick(ambPool) : null;
          if (amb) amb.known = true;
          var ambName = amb ? amb.name : "黑道散修";
          this.queueModal({
            type: "choices",
            title: "門徒遇險 · " + disc.name + "傳訊急援！",
            body: "弟子「" + disc.name + "」下山歷練途經荒嶺時，竟遭「" + ambName + "」覬覦靈材伏擊重傷，正捏碎師門玉符向你求援！",
            choices: [
              {
                label: "御劍親赴荒嶺護短雪恥！",
                desc: "以師尊威勢擊退伏敵，大幅提升弟子好感 +16、正道清譽 +10 並奪戰利靈石",
                onPick: function () {
                  var winR = !amb || protag.atk * (0.9 + Math.random() * 0.3) >= amb.atk * 0.8;
                  if (winR) {
                    var booty = 260 * (protag.levelL + 1);
                    w.money += booty;
                    if (amb) {
                      amb.atk = Math.max(1, Math.round(amb.atk * 0.45));
                      Engine.addMutualEnemy(protag, amb);
                    }
                    disc.love = clamp((disc.love || 0) + 16, 0, 100);
                    disc.atk = Engine.getMaxAtk(disc, w);
                    Engine.addReputation("righteous", 10);
                    Engine.addLog("【師尊護短 · 飛劍破敵】" + app.pLink(protag) + "聞訊御劍親臨斬退" + (amb ? app.pLink(amb) : ambName) + "救回愛徒" + app.pLink(disc) + "，奪得靈石 +" + booty + "（弟子好感 +16、清譽 +10）！", {
                      aboutProtag: true, highlight: "gold", personIds: amb ? [0, disc.id, amb.id] : [0, disc.id]
                    });
                    app.Audio.chime();
                  } else {
                    protag.atk = Math.max(1, Math.round(protag.atk * 0.72));
                    disc.love = clamp((disc.love || 0) + 10, 0, 100);
                    Engine.addLog("【浴血突圍】" + app.pLink(protag) + "力戰" + (amb ? app.pLink(amb) : ambName) + "雖負輕傷仍成功掩護弟子" + app.pLink(disc) + "脫險歸山，師徒患難見真情（弟子好感 +10）。", {
                      aboutProtag: true, highlight: "danger", personIds: [0, disc.id]
                    });
                    app.Audio.alert();
                  }
                }
              },
              {
                label: "飛鶴送去療傷靈丹助其自行脫身（耗 150 靈石）",
                desc: "穩妥保住自身安全，助弟子療傷歸山（好感 +4）",
                onPick: function () {
                  w.money = Math.max(0, w.money - 150);
                  disc.atk = Math.min(Engine.getMaxAtk(disc, w), Math.round(disc.atk * 1.25));
                  disc.love = clamp((disc.love || 0) + 4, 0, 100);
                  Engine.addLog("【飛鶴馳援】" + app.pLink(protag) + "遣靈鶴送去療傷秘藥掩護" + app.pLink(disc) + "脫離險境歸峰靜養（好感 +4）。", {
                    aboutProtag: true, personIds: [0, disc.id]
                  });
                }
              }
            ],
            onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
          });
        }
        this.emit("tick", w);
        return true;
      }
      return false;
    },

    graduateDisciple: function (discId) {
      var w = this.world;
      var protag = w && w.protagonist;
      var disc = this.getPerson(discId);
      if (!w || !protag || !disc || !disc.live || disc.fly || disc.masterId !== 0) {
        this.emit("toast", "該修士並非你座下在世親傳弟子！");
        return false;
      }
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("主持弟子出師大典", w));
        return false;
      }
      if (this.isNpcAbducted(disc) || disc.isCauldron) {
        this.emit("toast", disc.name + " 目前身陷危困，無法舉行出師大典！");
        return false;
      }
      if (disc.levelL < 1 || (disc.levelL < protag.levelL && disc.levelL < 3)) {
        this.emit("toast", "弟子須至少達築基期且修為追平師尊（或已達元嬰期）方可風光出師！");
        return false;
      }
      disc.masterId = null;
      disc.graduatedFromProtag = true;
      protag.discipleIds = (protag.discipleIds || []).filter(function (id) { return id !== disc.id; });
      disc.love = clamp((disc.love || 0) + 15, 0, 100);
      disc.lvupBonus = (disc.lvupBonus || 0) + 10;
      protag.lvupBonus = (protag.lvupBonus || 0) + 4;
      this.addReputation("righteous", 18);
      if (w.action && w.action.type === "act5" && w.action.targetId === disc.id) {
        this.setAction("journey");
      }
      this.addLog("【桃李滿門 · 弟子出師大典】" + app.pLink(protag) + "設壇主持出師大典，欣慰准許高徒" + app.pLink(disc) + "（" + app.getRealmText(disc.levelL, disc.levelS) + "）學成出師自立門戶！座下名額空出，主角突破率 +4%、正道清譽 +18！", {
        aboutProtag: true, highlight: "gold", personIds: [0, disc.id]
      });
      this.addMemory({
        type: "milestone",
        title: "桃李滿門 · " + disc.name + "學成出師",
        subtitle: "薪火相傳 · 門徒揚名九州",
        paragraphs: ["昔年拜入座下的少年如今已獨當一面。你於主峰大殿親手為" + disc.name + "賜下出師玉佩，他恭敬行過大禮起身回望，誓言日後無論身處九州何處，師恩永志不忘。"],
        results: [disc.name + " 正式出師（保留「出師門徒」厚誼，釋放 1 個入室收徒名額）", "主角突破率 +4% · 正道清譽 +18 · 弟子好感 +15"],
        personIds: [0, disc.id]
      });
      app.Audio.chime();
      this.emit("toast", disc.name + " 已風光出師！釋出 1 個收徒名額，清譽 +18！");
      this.emit("tick", w);
      return true;
    },

    expelDisciple: function (discId) {
      var w = this.world;
      var protag = w && w.protagonist;
      var disc = this.getPerson(discId);
      if (!w || !protag || !disc || !disc.live || disc.fly || disc.masterId !== 0) {
        this.emit("toast", "該修士並非你座下在世親傳弟子！");
        return false;
      }
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("清理門戶逐出弟子", w));
        return false;
      }
      var wasDeepLove = (disc.love || 0) >= 70;
      disc.masterId = null;
      protag.discipleIds = (protag.discipleIds || []).filter(function (id) { return id !== disc.id; });
      if (w.customSect && w.customSect.discipleIds) {
        w.customSect.discipleIds = w.customSect.discipleIds.filter(function (id) { return id !== disc.id; });
      }
      disc.love = Math.max(0, (disc.love || 0) - 35);
      if (disc.love < 25) this.addMutualEnemy(protag, disc);
      if (w.action && w.action.type === "act5" && w.action.targetId === disc.id) {
        this.setAction("journey");
      }
      this.addLog("【逐出師門】" + app.pLink(protag) + "當眾收回師門信物，將" + app.pLink(disc) + "逐出座下名籍" + (wasDeepLove ? "，對方含淚叩別、眼底滿是心碎與不甘" : "，雙方師徒緣分自此斷絕") + "（已釋出 1 個收徒名額）。", {
        aboutProtag: true, highlight: "danger", personIds: [0, disc.id]
      });
      app.Audio.alert();
      this.emit("toast", "已將 " + disc.name + " 逐出師門，釋出 1 個收徒名額。");
      this.emit("tick", w);
      return true;
    },

    runMonthlyDisciplePulse: function () {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || protag.fly || this.isProtagRestricted(w)) return false;
      var activeD = this.getActiveDisciples(protag, w);
      var gradD = this.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.graduatedFromProtag && !this.isNpcAbducted(x) && !x.isCauldron && (x.enemyIds || []).indexOf(0) === -1;
      }.bind(this));
      if (activeD.length === 0 && gradD.length === 0) return false;
      if (Math.random() >= 0.36) return false;

      if (activeD.length >= 2 && Math.random() < 0.35) {
        var d1 = activeD[0], d2 = activeD[1];
        d1.exp = Math.min(this.getMaxExp(d1), (d1.exp || 0) + Math.round(this.getMaxExp(d1) * 0.12));
        d2.exp = Math.min(this.getMaxExp(d2), (d2.exp || 0) + Math.round(this.getMaxExp(d2) * 0.12));
        d1.love = clamp(d1.love + 3, 0, 100);
        d2.love = clamp(d2.love + 3, 0, 100);
        this.addLog("【同門共進】座下弟子" + app.pLink(d1) + "與" + app.pLink(d2) + "於洞府演武場結伴切磋印證心法，彼此修為皆見長進，師門氣象興盛！", {
          aboutProtag: true, highlight: "gold", personIds: [0, d1.id, d2.id]
        });
        return true;
      }
      var giver = activeD.length > 0 ? pick(activeD) : pick(gradD);
      var giftG = randInt(90, 220) * (giver.levelL + 1);
      var extraGiftTxt = "";
      if (giver.discipleTrack === "alchemy") {
        giftG = Math.round(giftG * 1.25);
        var alcDan = clamp(giver.levelL + 1, 0, 8);
        w.dans[alcDan] = (w.dans[alcDan] || 0) + 1;
        extraGiftTxt = "與親煉「" + app.DANS[alcDan].name + "」×1";
        if (protag.meridianInjuryDays && protag.meridianInjuryDays > 0) {
          protag.meridianInjuryDays = Math.max(0, protag.meridianInjuryDays - 6);
          extraGiftTxt += "（並替你舒緩經脈暗傷）";
        }
      } else if (giver.discipleTrack === "sword") {
        w.spiritDust = (w.spiritDust || 0) + 1;
        extraGiftTxt = "與斬妖所得器魂石 +1";
      }
      w.money += giftG;
      giver.love = clamp((giver.love || 0) + 4, 0, 100);
      var titleRole = giver.graduatedFromProtag ? "出師門徒" : "座下親傳弟子";
      this.addLog("【門徒孝敬】" + titleRole + app.pLink(giver) + "感念師尊昔日栽培之恩，遣靈鶴奉上雲遊所得 " + giftG + " 靈石" + extraGiftTxt + "與手書請安（好感 +4）！", {
        aboutProtag: true, highlight: "gold", personIds: [0, giver.id]
      });
      return true;
    },

    // --- v30: SECT INHERITANCE SECRET ARTS, DISCIPLE TRACKS & FELLOW-DISCIPLE DRAMA ---

    learnMasterInheritance: function () {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || protag.masterId === null || protag.masterId === undefined) {
        this.emit("toast", "你目前尚未拜師，無從領悟恩師鎮派傳承絕學！");
        return false;
      }
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("拜請恩師傳授鎮派絕學", w));
        return false;
      }
      var mst = this.getPerson(protag.masterId);
      if (!mst || !mst.live || mst.fly || this.isNpcAbducted(mst) || mst.isCauldron) {
        this.emit("toast", "恩師目前不在凡塵或身陷危困，無法親授絕學！");
        return false;
      }
      if (mst.love < 75) {
        this.emit("toast", "需與恩師好感達 75 以上，師尊方肯傾囊相授本宗不傳絕學（當前 " + Math.floor(mst.love) + "）！");
        return false;
      }
      var art = app.getSectInheritanceArt ? app.getSectInheritanceArt(mst.fami) : null;
      if (!art) return false;
      if (!w.learnedSectArts) w.learnedSectArts = [];
      if (w.learnedSectArts.indexOf(art.id) !== -1) {
        this.emit("toast", "你早已習得恩師所傳的「" + art.name + "」！");
        return false;
      }
      w.learnedSectArts.push(art.id);
      protag.atk = this.getMaxAtk(protag, w);
      mst.love = clamp(mst.love + 10, 0, 100);
      this.addReputation("righteous", 10);
      this.addLog("【師門傳承 · 習得絕學】恩師" + app.pLink(mst) + "見" + app.pLink(protag) + "天資卓絕且赤誠敬師，於靜室親傳本宗不傳絕學「" + art.name + "」！（" + art.desc + " · 日後亦可再傳予座下親傳弟子並澤被後代！）", {
        aboutProtag: true, highlight: "gold", personIds: [0, mst.id]
      });
      this.addMemory({
        type: "milestone",
        title: "師門傳承 · 領悟" + art.name,
        subtitle: "恩師 " + mst.name + " 傾囊相授 · 三代道脈起點",
        paragraphs: ["深夜燭火搖曳，" + mst.name + "將凝結宗門數百年心血的傳承玉簡鄭重交入你掌心，逐字點撥「" + art.name + "」的運氣關竅。自此這門絕學不僅化作你對敵破關的無上底牌，日後更可薪火相傳予座下門徒與子嗣。"],
        results: ["永久習得師門絕學：" + art.name, art.desc, "三回合策略鬥法「秘技絕招」自動升級為此絕學"],
        personIds: [0, mst.id]
      });
      app.Audio.chime();
      this.emit("toast", "習得恩師傳承絕學「" + art.name + "」！屬性已永久強化！");
      this.emit("tick", w);
      return true;
    },

    passInheritanceToDisciple: function (discId, artId) {
      var w = this.world;
      var protag = w && w.protagonist;
      var disc = this.getPerson(discId);
      if (!w || !protag || !disc || !disc.live || disc.fly || disc.masterId !== 0) {
        this.emit("toast", "僅可將已習得之師門絕學傳授予在世親傳弟子！");
        return false;
      }
      if (this.isProtagRestricted(w) || this.isNpcAbducted(disc) || disc.isCauldron) {
        this.emit("toast", "雙方當前狀態不便進行絕學傳承儀式！");
        return false;
      }
      var learned = w.learnedSectArts || [];
      if (!learned.length) {
        this.emit("toast", "你尚未自名師門下習得任何宗門傳承絕學！");
        return false;
      }
      var targetArtId = artId || learned[0];
      if (learned.indexOf(targetArtId) === -1) return false;
      var art = app.getSectArtById ? app.getSectArtById(targetArtId) : null;
      if (!art) return false;
      if (!disc.learnedArts) disc.learnedArts = [];
      if (disc.learnedArts.indexOf(art.id) !== -1) {
        this.emit("toast", disc.name + " 早已習得「" + art.name + "」！") ;
        return false;
      }
      disc.learnedArts.push(art.id);
      disc.atk = this.getMaxAtk(disc, w);
      disc.lvupBonus = (disc.lvupBonus || 0) + 8;
      disc.love = clamp((disc.love || 0) + 14, 0, 100);
      this.addReputation("righteous", 8);
      this.addLog("【三代道脈 · 傾囊傳藝】" + app.pLink(protag) + "將昔年習得之秘傳「" + art.name + "」親手傳授予愛徒" + app.pLink(disc) + "，令其戰力大漲、突破率 +8%、師門道統生生不息（弟子好感 +14、清譽 +8）！", {
        aboutProtag: true, highlight: "gold", personIds: [0, disc.id]
      });
      app.Audio.chime();
      this.emit("toast", "已將「" + art.name + "」傳授予愛徒 " + disc.name + "！");
      this.emit("tick", w);
      return true;
    },

    setDiscipleTrack: function (discId, trackId) {
      var w = this.world;
      var protag = w && w.protagonist;
      var disc = this.getPerson(discId);
      if (!w || !protag || !disc || !disc.live || disc.fly || disc.masterId !== 0) {
        this.emit("toast", "僅可為座下在世親傳弟子指定培養路線！");
        return false;
      }
      var tr = app.DISCIPLE_TRACKS && app.DISCIPLE_TRACKS[trackId];
      if (!tr) return false;
      disc.discipleTrack = tr.id;
      disc.atk = this.getMaxAtk(disc, w);
      this.addLog("【因材施教】" + app.pLink(protag) + "為親傳弟子" + app.pLink(disc) + "定下「" + tr.name + "」專修路線（" + tr.desc + "）。", {
        aboutProtag: true, highlight: "gold", personIds: [0, disc.id]
      });
      app.Audio.chime();
      this.emit("toast", "已為 " + disc.name + " 設定培養路線：「" + tr.name + "」！");
      this.emit("tick", w);
      return true;
    },

    interactFellowDisciple: function (forceScenario) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || protag.fly || protag.masterId === null || protag.masterId === undefined) {
        this.emit("toast", "需先拜入名師門下，方有同門師兄弟可互動！");
        return false;
      }
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("與同門師兄弟互動", w));
        return false;
      }
      var mst = this.getPerson(protag.masterId);
      if (!mst || !mst.live || mst.fly || this.isNpcAbducted(mst)) {
        this.emit("toast", "恩師目前不在凡塵或受困，師門靜室未開！");
        return false;
      }
      var curM = w.year * 12 + w.month;
      if (!forceScenario && w.lastFellowActMonth === curM) {
        this.emit("toast", "本月已與同門師兄弟切磋聚首過一次，待下月再敘吧！");
        return false;
      }
      var fellows = this.getMasterFellowDisciples(protag, w).filter(function (x) {
        return !this.isNpcAbducted(x) && !x.isCauldron && !this.isBloodKin(protag, x);
      }.bind(this));
      if (!fellows.length) {
        this.emit("toast", "恩師 " + mst.name + " 座下目前暫無其他在世同門師兄弟！");
        return false;
      }
      w.lastFellowActMonth = curM;
      var fel = pick(fellows);
      fel.known = true;
      var canDrama = mst.love >= 65 && fel.love >= 35 && !this.isBloodKin(protag, mst) && !this.isMarriedToOther(mst);
      var scenPool = ["rival_spar", "secret_outing"];
      if (canDrama) scenPool.push("master_jealousy");
      var scen = forceScenario || pick(scenPool);

      if (scen === "rival_spar") {
        this.queueModal({
          type: "choices",
          title: "同門較勁 · 師兄「" + fel.name + "」的切磋戰帖",
          body: "同拜於恩師「" + mst.name + "」座下的師兄「" + fel.name + "」（" + app.getRealmText(fel.levelL, fel.levelS) + " · 好感 " + Math.floor(fel.love) + "）見你近來頗得師尊賞識，按劍攔在竹林道上邀你切磋較勁，眼底藏著幾分不甘與好勝。",
          choices: [
            {
              label: "拔劍全力應戰 · 以實力折服師兄！",
              desc: "勝則令師兄心悅誠服（好感 +16、主角突破 +4%、靈氣大增）；敗則略負輕傷仍贏得敬重",
              onPick: function () {
                if (protag.atk * (0.90 + Math.random() * 0.25) >= fel.atk * 0.88) {
                  var gE = Math.round(Engine.getMaxExp(protag) * 0.14);
                  protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + gE);
                  protag.lvupBonus += 4;
                  fel.love = clamp(fel.love + 16, 0, 100);
                  Engine.addLog("【同門折服】" + app.pLink(protag) + "在演武場以精妙身法力壓同門師兄" + app.pLink(fel) + "，對方收劍大笑盡釋前嫌（師兄好感 +16、突破 +4%）！", {
                    aboutProtag: true, highlight: "gold", personIds: [0, fel.id]
                  });
                  app.Audio.chime();
                } else {
                  protag.atk = Math.max(1, Math.round(protag.atk * 0.85));
                  fel.love = clamp(fel.love + 8, 0, 100);
                  Engine.addLog("【同門切磋】" + app.pLink(protag) + "與師兄" + app.pLink(fel) + "激戰三十合雖落於下風略受輕傷，卻贏得對方惺惺相惜（好感 +8）。", {
                    aboutProtag: true, personIds: [0, fel.id]
                  });
                }
              }
            },
            {
              label: "備酒示好 · 謙言請教師門心法",
              desc: "穩妥化解敵意：師兄好感 +12、雙方靈氣精進",
              onPick: function () {
                var gE2 = Math.round(Engine.getMaxExp(protag) * 0.08);
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + gE2);
                fel.love = clamp(fel.love + 12, 0, 100);
                Engine.addLog("【同門言和】" + app.pLink(protag) + "溫言敬酒向師兄" + app.pLink(fel) + "請教修行心得，二人冰釋前嫌相談甚歡（好感 +12）！", {
                  aboutProtag: true, highlight: "pink", personIds: [0, fel.id]
                });
                app.Audio.chime();
              }
            },
            {
              label: "故意貼近笑問：「師兄是吃恩師偏愛我的醋嗎？」",
              desc: "大膽撩撥同門心防：艷名 +8、對方獨佔欲 +20 與好感大震盪！",
              onPick: function () {
                fel.lust = clamp((fel.lust || 0) + 20, 0, 100);
                fel.love = clamp(fel.love + 10, 0, 100);
                Engine.addReputation("allure", 8);
                Engine.addLog("【同門撩心】" + app.pLink(protag) + "含笑點破心思令師兄" + app.pLink(fel) + "耳根驟紅、呼吸紊亂，嘴上怒斥卻徹底動了私心（好感 +10、獨佔欲 +20）！", {
                  aboutProtag: true, highlight: "pink", personIds: [0, fel.id]
                });
                app.Audio.heart();
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
        });
      } else if (scen === "secret_outing") {
        this.queueModal({
          type: "choices",
          title: "同門結伴 · 與「" + fel.name + "」共探古洞",
          body: "同門師兄「" + fel.name + "」尋得一處藏於幽谷的古修殘洞，特邀你一同下山探險。行至石室深處，守陣傀儡驟然甦醒封鎖退路！",
          choices: [
            {
              label: "與師兄背靠背施展同源師門合擊！",
              desc: "同門默契倍增：斬獲靈石、丹藥、器魂石與雙方好感 +14",
              onPick: function () {
                var lootG = 280 * (protag.levelL + 1);
                var dI = clamp(protag.levelL + 1, 0, 8);
                w.money += lootG;
                w.dans[dI] = (w.dans[dI] || 0) + 1;
                w.spiritDust = (w.spiritDust || 0) + 1;
                fel.love = clamp(fel.love + 14, 0, 100);
                fel.exp = Math.min(Engine.getMaxExp(fel), (fel.exp || 0) + Math.round(Engine.getMaxExp(fel) * 0.15));
                Engine.addLog("【同門合璧】" + app.pLink(protag) + "與同門師兄" + app.pLink(fel) + "聯手擊碎古洞傀儡，平分秘寶獲靈石 +" + lootG + "、「" + app.DANS[dI].name + "」×1 與器魂石 +1（好感 +14）！", {
                  aboutProtag: true, highlight: "gold", personIds: [0, fel.id]
                });
                app.Audio.chime();
              }
            },
            {
              label: "挺身擋在師兄身前硬接陣法餘波護他奪寶！",
              desc: "略受輕傷，但師兄深受感動好感暴升 +22、獨佔欲 +12、突破率 +3%",
              onPick: function () {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.86));
                protag.lvupBonus += 3;
                fel.love = clamp(fel.love + 22, 0, 100);
                fel.lust = clamp((fel.lust || 0) + 12, 0, 100);
                Engine.addLog("【捨身護同門】" + app.pLink(protag) + "替師兄" + app.pLink(fel) + "硬抗傀儡一擊，令對方眼眶微紅牢牢扶住你並誓言此生必報（好感 +22、獨佔欲 +12）！", {
                  aboutProtag: true, highlight: "pink", personIds: [0, fel.id]
                });
                app.Audio.heart();
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
        });
      } else {
        // master_jealousy: Master & Fellow Disciple Shura Field!
        this.queueModal({
          type: "choices",
          title: "師門修羅場 · 恩師「" + mst.name + "」與師兄「" + fel.name + "」暗自爭寵",
          body: "晚課散後靜室薰香裊裊，恩師「" + mst.name + "」溫聲留你夜談心法，同門師兄「" + fel.name + "」卻恰好端著親熬的靈藥叩門而入——兩人目光於案前無聲交鋒，一時暗流湧動！",
          choices: [
            {
              label: "親手先替恩師斟茶，柔聲安撫師尊為主",
              desc: "恩師好感 +12、獨佔欲 +10；師兄略感酸澀（獨佔欲 +12、好感 -3）",
              onPick: function () {
                mst.love = clamp(mst.love + 12, 0, 100);
                mst.lust = clamp((mst.lust || 0) + 10, 0, 100);
                fel.love = Math.max(0, fel.love - 3);
                fel.lust = clamp((fel.lust || 0) + 12, 0, 100);
                Engine.addLog("【師門暗流 · 偏心恩師】靜室之中你優先侍奉恩師" + app.pLink(mst) + "，令師尊眉眼舒展（好感 +12），一旁的師兄" + app.pLink(fel) + "卻攥緊藥碗醋火暗生。", {
                  aboutProtag: true, highlight: "pink", personIds: [0, mst.id, fel.id]
                });
                app.Audio.heart();
              }
            },
            {
              label: "起身接過師兄藥碗道謝，體恤同門辛勞",
              desc: "師兄大喜（好感 +14、獨佔欲 +8）；恩師眼色微沉（獨佔欲 +14）",
              onPick: function () {
                fel.love = clamp(fel.love + 14, 0, 100);
                fel.lust = clamp((fel.lust || 0) + 8, 0, 100);
                mst.lust = clamp((mst.lust || 0) + 14, 0, 100);
                Engine.addLog("【師門暗流 · 護著師兄】你起身接過" + app.pLink(fel) + "親熬的靈藥溫言致謝，令師兄欣喜莫名（好感 +14），恩師" + app.pLink(mst) + "垂眸摩挲茶盞、心底佔有欲驟然攀升。", {
                  aboutProtag: true, highlight: "pink", personIds: [0, mst.id, fel.id]
                });
                app.Audio.heart();
              }
            },
            {
              label: "邀師尊與師兄同席共飲靈茶，巧妙左右逢源",
              desc: "雙雙安撫：兩人好感各 +8、艷名 +10、主角靈氣精進！",
              onPick: function () {
                mst.love = clamp(mst.love + 8, 0, 100);
                fel.love = clamp(fel.love + 8, 0, 100);
                mst.lust = clamp((mst.lust || 0) + 6, 0, 100);
                fel.lust = clamp((fel.lust || 0) + 6, 0, 100);
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.10));
                Engine.addReputation("allure", 10);
                Engine.addLog("【師門修羅場 · 游刃有餘】" + app.pLink(protag) + "含笑邀恩師" + app.pLink(mst) + "與師兄" + app.pLink(fel) + "同坐品茶論道，一番巧語令師門二人皆心頭微漾（雙方好感 +8、艷名 +10）！", {
                  aboutProtag: true, highlight: "pink", personIds: [0, mst.id, fel.id]
                });
                app.Audio.chime();
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
        });
      }
      return true;
    },

    // Optimization 1: Rogue Cultivator Exclusive Gameplay (雲夢黑市尋珍 / 佔領無主洞天靈脈 / 大宗門客卿供奉)
    rogueAction: function (kind, targetSectId) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || protag.fly) return false;
      if (protag.fami !== 9) {
        this.emit("toast", "僅自由散修可開啟「散修逍遙行」專屬江湖奇機！");
        return false;
      }
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("行散修江湖奇機", w));
        return false;
      }
      var curM = w.year * 12 + w.month;
      var curSeason = w.year * 4 + Math.floor((w.month - 1) / 3);

      if (kind === "blackmarket") {
        if (w.lastRogueBmMonth === curM) {
          this.emit("toast", "本月已逛過雲夢黑市鬼攤，待下月再開市吧！");
          return false;
        }
        var fee = 180;
        if (w.money < fee) {
          this.emit("toast", "進入雲夢暗市淘寶需備妥 180 靈石！");
          return false;
        }
        w.money -= fee;
        w.lastRogueBmMonth = curM;
        var roll = Math.random();
        if (roll < 0.36) {
          var eqBm = app.createRandomEquipment(clamp(protag.levelL + 1, 2, 7));
          w.equips.push(eqBm);
          this.addLog("【散修黑市 · 撿漏奇寶】" + app.pLink(protag) + "在雲夢黑市廢鐵堆中慧眼識珠，僅花 180 靈石便淘得" + app.EQUIP_GRADES[eqBm.grade].name + "法寶「" + eqBm.name + "」！", {
            aboutProtag: true, highlight: "gold", personIds: [0]
          });
          app.Audio.chime();
          this.emit("toast", "黑市撿漏大賺！獲得「" + eqBm.name + "」！");
        } else if (roll < 0.78) {
          var danBm = clamp(protag.levelL + 2, 1, 10);
          w.dans[danBm] = (w.dans[danBm] || 0) + 1;
          w.spiritDust = (w.spiritDust || 0) + 2;
          this.addLog("【散修黑市 · 丹材滿載】" + app.pLink(protag) + "以暗號向雲遊奇商低價收得「" + app.DANS[danBm].name + "」×1 與器魂石 +2！", {
            aboutProtag: true, highlight: "gold", personIds: [0]
          });
          app.Audio.chime();
          this.emit("toast", "黑市滿載而歸！獲「" + app.DANS[danBm].name + "」與器魂石 +2！");
        } else {
          protag.atk = Math.max(1, Math.round(protag.atk * 0.85));
          this.addLog("【黑市暗算】雲夢暗巷竟有劫修欲黑吃黑，" + app.pLink(protag) + "雖奮力殺出重圍仍略受輕傷，180 靈石付諸流水。", {
            aboutProtag: true, highlight: "danger", personIds: [0]
          });
          app.Audio.alert();
          this.emit("toast", "黑市遇劫修伏擊！雖順利脫身仍微傷破財。");
        }
        this.emit("tick", w);
        return true;
      }

      if (kind === "claim_vein") {
        if (w.lastRogueVeinSeason === curSeason) {
          this.emit("toast", "本季已探索／開採過無主洞天靈脈，待下季靈氣再生再往吧！");
          return false;
        }
        if (this.isPostpartum(protag)) {
          this.emit("toast", "產後靜養期間暫不宜冒險爭奪荒野靈脈！");
          return false;
        }
        w.lastRogueVeinSeason = curSeason;
        var curLv = w.rogueVeinLv || 0;
        if (curLv >= 5) {
          var harvest = 680 + protag.levelL * 240;
          w.money += harvest;
          w.spiritDust = (w.spiritDust || 0) + 2;
          this.addLog("【洞天靈脈 · 滿級採收】" + app.pLink(protag) + "巡視所佔五品無主洞天靈脈，採得靈石 +" + harvest + " 與器魂石 +2！", {
            aboutProtag: true, highlight: "gold", personIds: [0]
          });
          app.Audio.chime();
          this.emit("toast", "洞天靈脈大豐收！靈石 +" + harvest + "、器魂石 +2！");
          this.emit("tick", w);
          return true;
        }
        var nextLv = curLv + 1;
        var beastPower = Math.round(this.getMaxAtk(protag, w) * (0.68 + nextLv * 0.08));
        if (protag.atk * (0.85 + Math.random() * 0.35) >= beastPower) {
          w.rogueVeinLv = nextLv;
          var veinGold = 350 * nextLv;
          w.money += veinGold;
          w.spiritDust = (w.spiritDust || 0) + 2;
          this.addLog("【散修佔脈 · 洞天升級】" + app.pLink(protag) + "隻身斬退鎮脈妖獸，成功將無主洞天靈脈開闢至 Lv." + nextLv + "（散修每日修煉靈氣永久 +" + (nextLv * 8) + "%），獲靈石 +" + veinGold + "、器魂石 +2！", {
            aboutProtag: true, highlight: "gold", personIds: [0]
          });
          app.Audio.chime();
          this.emit("toast", "成功佔領 Lv." + nextLv + " 無主靈脈！散修每日修煉速度 +" + (nextLv * 8) + "%！");
        } else {
          protag.atk = Math.max(1, Math.round(protag.atk * 0.78));
          this.addLog("【奪脈受挫】鎮守第 " + nextLv + " 品荒野靈脈的古妖兇悍異常，" + app.pLink(protag) + "力戰不敵負傷退走，待修為精進後再圖佔領。", {
            aboutProtag: true, highlight: "danger", personIds: [0]
          });
          app.Audio.alert();
          this.emit("toast", "鎮脈妖獸兇猛，奪脈失利略受輕傷！");
        }
        this.emit("tick", w);
        return true;
      }

      if (kind === "patronage") {
        if (protag.levelL < 2) {
          this.emit("toast", "需達金丹期（含）以上威名，大宗門方肯重金禮聘你為「客卿供奉」！");
          return false;
        }
        if (w.lastRoguePatronMonth === curM) {
          this.emit("toast", "本月已領取過大宗門客卿供奉，待下月再赴約講學吧！");
          return false;
        }
        var sid = parseInt(targetSectId, 10);
        if (isNaN(sid) || sid === 9 || sid === 100 || !app.SECTS[sid]) {
          this.emit("toast", "請選擇欲受聘擔任客卿之正統大宗門！");
          return false;
        }
        var affP = this.getSectAffinity(sid, w);
        if (affP.tier < 1) {
          this.emit("toast", "需與「" + app.SECTS[sid].name + "」交好達 Lv.1 以上，該宗方肯禮聘你為客卿供奉！");
          return false;
        }
        w.lastRoguePatronMonth = curM;
        var payG = 320 * (protag.levelL + 1) + affP.tier * 160;
        var pDan = clamp(protag.levelL + 1, 1, 9);
        w.money += payG;
        w.dans[pDan] = (w.dans[pDan] || 0) + 1;
        var sectFolks = this.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && !x.fly && x.known && x.fami === sid; });
        for (var sf = 0; sf < sectFolks.length; sf++) sectFolks[sf].love = clamp(sectFolks[sf].love + 4, 0, 100);
        var inviteNote = affP.tier >= 2 ? "（對方掌門更親筆致函，隨時歡迎你轉投本宗委以長老重任！）" : "";
        this.addLog("【散修客卿 · 重金供奉】「" + app.SECTS[sid].name + "」重金禮聘自由散修" + app.pLink(protag) + "出任客卿供奉講學三日，奉上靈石 +" + payG + " 與「" + app.DANS[pDan].name + "」×1，該宗熟人好感 +4" + inviteNote, {
          aboutProtag: true, highlight: "gold", personIds: [0]
        });
        app.Audio.chime();
        this.emit("toast", "受聘「" + app.SECTS[sid].name + "」客卿圓滿！獲靈石 +" + payG + " 與丹藥！");
        this.emit("tick", w);
        return true;
      }
      return false;
    },

    // Optimization 2: Sect Signature Festivals (每半年一次：依本宗或結盟大宗動態舉辦特色仙門大典)
    attendSectFestival: function () {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || protag.fly) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("出席仙門特色大典", w));
        return false;
      }
      var curHalfY = w.year * 2 + (w.month >= 7 ? 1 : 0);
      if (w.lastSectFestHalfYear === curHalfY) {
        this.emit("toast", "本半年已出席過一次仙門盛典，待下個半年再赴會吧！");
        return false;
      }
      var hostSectId = protag.fami;
      if (hostSectId === 9) {
        // Rogues can attend any formal sect with affinity >= Lv.2 as an honored guest!
        var bestSid = null, bestTier = 0;
        for (var i = 0; i < app.SECT_LIST.length; i++) {
          var sid = app.SECT_LIST[i];
          if (sid === 9) continue;
          var af = this.getSectAffinity(sid, w);
          if (af.tier >= 2 && af.tier > bestTier) { bestTier = af.tier; bestSid = sid; }
        }
        if (bestSid === null) {
          this.emit("toast", "散修須與任一正式大宗交好達 Lv.2 以上，方能獲發請柬出席仙門特色大典！");
          return false;
        }
        hostSectId = bestSid;
      }
      w.lastSectFestHalfYear = curHalfY;
      var festMap = {
        0: { name: "百花仙釀雙修茶會", optA: "登台演繹陰陽妙道", optB: "雅座推杯結識英傑", rep: "allure" },
        1: { name: "太虛問劍論道法會", optA: "拔劍登台一較高下", optB: "觀摩大能劍意頓悟", rep: "righteous" },
        2: { name: "百草神農煉丹大典", optA: "開爐煉藥奪取丹魁", optB: "品鑑奇藥採買靈草", rep: "righteous" },
        3: { name: "九霄天籟仙樂盛會", optA: "撫琴合奏引動仙音", optB: "雅席聽曲廣結同好", rep: "allure" },
        4: { name: "荒古劍塚試劍大典", optA: "孤身闖入劍塚試鋒", optB: "旁聽劍尊講解劍道", rep: "righteous" },
        5: { name: "紫氣朝元星象法會", optA: "星台悟道引星入體", optB: "與星宮修士論道結緣", rep: "righteous" },
        6: { name: "金蓮菩提禪悟法會", optA: "聽講金剛經洗滌心魔", optB: "與佛門俊彥辯禪論機", rep: "righteous" },
        7: { name: "萬象天機演陣茶宴", optA: "破譯古陣奪得頭彩", optB: "結識世家子弟互通資源", rep: "righteous" },
        8: { name: "仙門世家萬寶拍賣雅集", optA: "以勢壓場奪取奇珍", optB: "與各家少主把酒交歡", rep: "allure" },
        20: { name: "血淵魔尊黑月夜宴", optA: "魔台血鬥震懾群魔", optB: "黑月對飲廣納魔道強援", rep: "demonic" },
        100: { name: (w.customSectName || "本宗") + "開山論道萬仙會", optA: "宗主親演大道震懾四方", optB: "遍邀盟宗群雄共飲結緣", rep: "righteous" }
      };
      var fInfo = festMap[hostSectId] || festMap[0];
      var hostName = hostSectId === 100 ? (w.customSectName || "自創仙宗") : (app.SECTS[hostSectId] ? app.SECTS[hostSectId].name : "仙門");
      var newFace = this.pickEncounterCandidate(w, hostSectId === 100 ? null : [hostSectId], false);
      this.queueModal({
        type: "choices",
        title: hostName + "盛典 · " + fInfo.name,
        body: "鑼鼓仙樂齊鳴，「" + hostName + "」半年一度的「" + fInfo.name + "」盛大啟幕，四方俊彥雲集！你準備如何參與此番盛會？",
        choices: [
          {
            label: fInfo.optA,
            desc: "大展身手：獲 20% 境界靈氣、突破率 +5%、靈石豐厚與聲望大增（佛宗另大幅淨化心魔！）",
            onPick: function () {
              var expF = Math.round(Engine.getMaxExp(protag) * 0.20);
              var goldF = 380 * (protag.levelL + 1);
              protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + expF);
              protag.lvupBonus += 5;
              w.money += goldF;
              Engine.addReputation(fInfo.rep, 12);
              if (hostSectId === 6) Engine.adjustHeartDemon(-18);
              if (hostSectId === 2) w.dans[clamp(protag.levelL + 1, 1, 9)]++;
              if (protag.fami === hostSectId && hostSectId !== 9) w.sectContribution = (w.sectContribution || 0) + 45;
              Engine.addLog("【" + fInfo.name + " · 拔得頭籌】" + app.pLink(protag) + "在" + hostName + "盛典中鋒芒畢露，獲靈氣 +" + app.formatNum(expF) + "、突破率 +5%、靈石 +" + goldF + (hostSectId === 6 ? "、心魔 -18" : "") + "！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
              app.Audio.chime();
            }
          },
          {
            label: fInfo.optB,
            desc: "廣結仙緣：" + (newFace ? ("結識 " + newFace.name + "（初始好感 +26）並") : "") + "令該宗全體熟人好感 +7、陽氣 +1",
            onPick: function () {
              var knownF = Engine.getAllPersons().filter(function (x) {
                return !x.isProtagonist && x.live && !x.fly && x.known && (hostSectId === 100 || x.fami === hostSectId);
              });
              for (var ki = 0; ki < knownF.length; ki++) knownF[ki].love = clamp(knownF[ki].love + 7, 0, 100);
              w.yang = (w.yang || 0) + 1;
              var metTxt = "";
              if (newFace) {
                newFace.known = true;
                newFace.love = clamp((newFace.love || 0) + 26, 26, 100);
                metTxt = "，並於席間結識" + app.pLink(newFace) + "相談甚歡";
              }
              Engine.addReputation("allure", 8);
              Engine.addLog("【" + fInfo.name + " · 廣結仙緣】" + app.pLink(protag) + "在" + hostName + "雅宴中風姿卓絕，令諸位同道好感 +7、陽氣 +1" + metTxt + "！", {
                aboutProtag: true, highlight: "pink", personIds: newFace ? [0, newFace.id] : [0]
              });
              app.Audio.chime();
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
      });
      return true;
    },

    // Optimization 4: Gen-2+ Inherited Old-Foe Vendetta Event (先代舊仇尋蹤)
    triggerLegacyFoeEvent: function (force) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || protag.fly || (w.generation || 1) < 2) return false;
      if (!force && (this.isProtagRestricted(w) || this.isPostpartum(protag) || this.modalPaused || w.year - (w.lastLegacyFoeYear || -99) < 2)) return false;
      var liveFoes = (w.inheritedFoeIds || []).map(function (id) { return Engine.getPerson(id); }).filter(function (x) {
        return x && !x.isProtagonist && x.live && !x.fly && !x.isCauldron && !Engine.isNpcAbducted(x) && !Engine.isBloodKin(protag, x) && x.partnerId !== 0;
      });
      if (!liveFoes.length) return false;
      w.lastLegacyFoeYear = w.year;
      var foe = pick(liveFoes);
      foe.known = true;
      var myMst = (protag.masterId !== null && protag.masterId !== undefined) ? this.getPerson(protag.masterId) : null;
      var canUseBacker = !!(myMst && myMst.live && !myMst.fly && myMst.levelL >= foe.levelL);
      var bribeL = Math.max(300, 220 * (foe.levelL + 1));

      var chs = [
        {
          label: "亮劍迎戰 · 替先親了結這筆百年舊賬！",
          desc: "勝則重創舊敵、奪寶雪恥並徹底清除此條先代血仇；敗則受創損靈石",
          onPick: function () {
            if (protag.atk * (0.88 + Math.random() * 0.30) >= foe.atk * 0.85) {
              var winG = 420 * (foe.levelL + 1);
              w.money += winG;
              foe.atk = Math.max(1, Math.round(foe.atk * 0.35));
              w.inheritedFoeIds = (w.inheritedFoeIds || []).filter(function (id) { return id !== foe.id; });
              Engine.addReputation("righteous", 16);
              Engine.addLog("【父債子償 · 雪恥揚名】" + app.pLink(protag) + "正面擊敗前來尋釁的先代舊敵" + app.pLink(foe) + "，徹底了結兩代恩怨並奪得靈石 +" + winG + "（清譽 +16）！", {
                aboutProtag: true, highlight: "gold", personIds: [0, foe.id]
              });
              app.Audio.chime();
            } else {
              protag.atk = Math.max(1, Math.round(protag.atk * 0.65));
              protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 12);
              Engine.addMutualEnemy(protag, foe);
              Engine.addLog("【舊仇難解】" + app.pLink(protag) + "不敵先代宿敵" + app.pLink(foe) + "的凌厲攻勢受挫退走，添暗傷 12 日並結下新仇！", {
                aboutProtag: true, highlight: "danger", personIds: [0, foe.id]
              });
              app.Audio.alert();
            }
          }
        }
      ];
      if (canUseBacker) {
        chs.push({
          label: "請出恩師「" + myMst.name + "」名號震懾逼退！",
          desc: "憑恩師高階修為威壓喝退舊敵，毫髮無傷化解先代恩怨！",
          onPick: function () {
            w.inheritedFoeIds = (w.inheritedFoeIds || []).filter(function (id) { return id !== foe.id; });
            myMst.love = clamp((myMst.love || 0) + 5, 0, 100);
            Engine.addLog("【名師威壓 · 舊怨冰消】" + app.pLink(foe) + "見" + app.pLink(protag) + "乃大能" + app.pLink(myMst) + "座下親傳弟子，投鼠忌器拱手退去，先代舊仇就此勾銷！", {
              aboutProtag: true, highlight: "gold", personIds: [0, myMst.id, foe.id]
            });
            app.Audio.chime();
          }
        });
      }
      chs.push({
        label: "破財消災 · 奉上 " + bribeL + " 靈石一筆勾銷",
        desc: "以靈石平息兩代恩怨，清除此條先代舊仇",
        onPick: function () {
          var paid = Math.min(w.money, bribeL);
          w.money -= paid;
          w.inheritedFoeIds = (w.inheritedFoeIds || []).filter(function (id) { return id !== foe.id; });
          Engine.addLog("【和解息爭】" + app.pLink(protag) + "遣人奉上 " + paid + " 靈石與先代舊敵" + app.pLink(foe) + "簽契和解，兩代宿怨就此了結。", {
            aboutProtag: true, personIds: [0, foe.id]
          });
        }
      });

      this.queueModal({
        type: "choices",
        title: "先代舊仇 · " + foe.name + "登門算賬！",
        body: "先親昔日宿敵「" + foe.name + "」（" + this.getSectJobText(foe) + " · " + app.getRealmText(foe.levelL, foe.levelS) + "）查知你已承繼家業，竟冷笑堵在山門前揚言「父債子償」！",
        choices: chs,
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
      });
      return true;
    },

    // --- v31: SPIRIT COMPANION EVOLUTION & PATROL, CHRONICLE BIOGRAPHY & CUSTOM WORLD RULES ---

    evolveSpiritCompanion: function (spiritId) {
      var w = this.world;
      var protag = w && w.protagonist;
      var sp = this.getPerson(spiritId);
      if (!w || !protag || !sp || !sp.live || !sp.specialType) {
        this.emit("toast", "僅可為已化形之本命劍靈或神獸靈伴進行靈紋進階覺醒！");
        return false;
      }
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("主持靈伴進階覺醒儀式", w));
        return false;
      }
      if (sp.spiritRestDays && sp.spiritRestDays > 0) {
        this.emit("toast", sp.name + " 正處於本源休養期，待甦醒後再行靈紋覺醒！");
        return false;
      }
      var curT = sp.spiritTier || 1;
      if (curT >= 3) {
        this.emit("toast", sp.name + " 已覺醒至「三階 · 太古真靈」圓滿極境！");
        return false;
      }
      var cfg = app.SPIRIT_EVOLUTION_TIERS && app.SPIRIT_EVOLUTION_TIERS[curT];
      if (!cfg) return false;
      if (protag.levelL < cfg.minProtagL) {
        this.emit("toast", "需主角修為達「" + app.REALMS[cfg.minProtagL].name + "」以上方可承載此階靈紋覺醒！");
        return false;
      }
      if ((w.spiritDust || 0) < cfg.nextDust) {
        this.emit("toast", "器魂石不足（需 " + cfg.nextDust + " 枚，持有 " + (w.spiritDust || 0) + " 枚）！");
        return false;
      }
      if ((w.yang || 0) < cfg.nextYang) {
        this.emit("toast", "純粹陽氣不足（需 " + cfg.nextYang + " 點，持有 " + (w.yang || 0) + " 點）！");
        return false;
      }
      w.spiritDust -= cfg.nextDust;
      w.yang -= cfg.nextYang;
      var nextT = curT + 1;
      sp.spiritTier = nextT;
      sp.levelL = Math.max(sp.levelL, protag.levelL);
      sp.atk = this.getMaxAtk(sp, w);
      sp.exp1 = this.getMaxExp1(sp);
      sp.love = clamp((sp.love || 0) + (nextT === 3 ? 18 : 12), 0, 100);
      protag.lvupBonus = (protag.lvupBonus || 0) + (nextT === 3 ? 8 : 5);
      var nextCfg = app.SPIRIT_EVOLUTION_TIERS[nextT];
      var apexTitle = nextT === 3 && app.SPIRIT_APEX_TITLES ? app.SPIRIT_APEX_TITLES[sp.specialType] : "";
      if (apexTitle && !sp.romanceTitle) sp.romanceTitle = apexTitle;
      this.addLog("【靈伴覺醒 · " + nextCfg.label + "】" + app.pLink(protag) + "耗費 " + cfg.nextDust + " 器魂石與 " + cfg.nextYang + " 陽氣助靈伴" + app.pLink(sp) + "衝破本源枷鎖，蛻變為「" + nextCfg.label + "」" + (apexTitle ? ("並獲尊號「" + apexTitle + "」") : "") + "（靈伴武力與精氣大幅暴漲，主角突破率 +" + (nextT === 3 ? 8 : 5) + "%）！", {
        aboutProtag: true, highlight: "gold", personIds: [0, sp.id]
      });
      this.addMemory({
        type: "milestone",
        title: "靈紋覺醒 · " + sp.name + "晉升" + nextCfg.label,
        subtitle: apexTitle ? ("太古尊號：" + apexTitle) : "本源蛻變 · 戰意冲霄",
        paragraphs: ["洞府靈脈倒灌九天星輝，" + sp.name + "眉心本命靈紋徹底點亮。伴隨震撼山河的靈壓綻放，他的氣機與你神魂緊密共鳴，從此護主殺敵與帳中雙修皆更勝往昔。"],
        results: [sp.name + " 晉升至 " + nextCfg.label, "靈伴武力倍率 ×" + nextCfg.atkMult + " · 精氣倍率 ×" + nextCfg.exp1Mult, "主角突破機率 +" + (nextT === 3 ? 8 : 5) + "%"],
        personIds: [0, sp.id]
      });
      app.Audio.chime();
      this.emit("toast", sp.name + " 成功覺醒至「" + nextCfg.label + "」！");
      this.emit("tick", w);
      return true;
    },

    patrolSpiritCompanion: function (spiritId) {
      var w = this.world;
      var protag = w && w.protagonist;
      var sp = this.getPerson(spiritId);
      if (!w || !protag || !sp || !sp.live || !sp.specialType) {
        this.emit("toast", "僅可派遣已化形之劍靈或神獸靈伴外出巡遊尋寶！");
        return false;
      }
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("派遣靈伴破界巡遊", w));
        return false;
      }
      if (sp.spiritRestDays && sp.spiritRestDays > 0) {
        this.emit("toast", sp.name + " 尚在休養恢復期（餘 " + sp.spiritRestDays + " 日），暫不可外出巡遊！");
        return false;
      }
      var curM = w.year * 12 + w.month;
      if (sp.lastSpiritPatrolMonth === curM) {
        this.emit("toast", sp.name + " 本月已外出破界巡遊過，請待下月再啟程！");
        return false;
      }
      sp.lastSpiritPatrolMonth = curM;
      var tier = sp.spiritTier || 1;
      var goldFound = Math.round(randInt(240, 420) * (protag.levelL + 1) * (0.85 + tier * 0.35));
      var dustFound = tier >= 2 ? 2 : 1;
      var danFound = clamp(protag.levelL + 1, 0, 9);
      w.money += goldFound;
      w.spiritDust = (w.spiritDust || 0) + dustFound;
      w.dans[danFound] = (w.dans[danFound] || 0) + 1;
      sp.love = clamp((sp.love || 0) + 6, 0, 100);
      var eqBonusTxt = "";
      if (tier >= 2 && Math.random() < 0.35) {
        var spEq = app.createRandomEquipment(clamp(protag.levelL + 1, 3, 7));
        w.equips.push(spEq);
        eqBonusTxt = "與" + app.EQUIP_GRADES[spEq.grade].name + "法寶「" + spEq.name + "」";
      }
      var safeOdds = clamp(0.74 + tier * 0.07, 0.75, 0.94);
      if (Math.random() < safeOdds) {
        this.addLog("【靈伴巡遊 · 滿載歸巢】靈伴" + app.pLink(sp) + "破界巡遊太虛荒境安然歸來，銜回靈石 +" + goldFound + "、器魂石 +" + dustFound + "、「" + app.DANS[danFound].name + "」×1" + eqBonusTxt + "（好感 +6）！", {
          aboutProtag: true, highlight: "gold", personIds: [0, sp.id]
        });
        app.Audio.chime();
        this.emit("toast", sp.name + " 巡遊滿載而歸！獲靈石 +" + goldFound + "、器魂石 +" + dustFound + "！");
      } else {
        sp.spiritRestDays = 6;
        sp.atk = Math.max(1, Math.round(sp.atk * 0.65));
        this.addLog("【靈伴激戰歸來】靈伴" + app.pLink(sp) + "於荒境與太古異獸激戰一場，雖力保戰利品（靈石 +" + goldFound + "、器魂石 +" + dustFound + "、「" + app.DANS[danFound].name + "」×1" + eqBonusTxt + "）帶回洞府，自身亦耗損本源需休養 6 日！", {
          aboutProtag: true, highlight: "danger", personIds: [0, sp.id]
        });
        app.Audio.alert();
        this.emit("toast", sp.name + " 帶回重寶但負傷，需於洞府本源休養 6 日！");
      }
      this.emit("tick", w);
      return true;
    },

    // v33: Annual Spirit Companion Bond Climax Event (劍靈 / 蒼龍 / 赤鳳 專屬靈紋羈絆劇情)
    triggerSpiritBondEvent: function (spiritId) {
      var w = this.world;
      var protag = w && w.protagonist;
      var sp = this.getPerson(spiritId);
      if (!w || !protag || !sp || !sp.live || !sp.specialType) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("舉行靈伴靈紋共鳴儀式", w));
        return false;
      }
      if (sp.spiritRestDays && sp.spiritRestDays > 0) {
        this.emit("toast", sp.name + " 正處休養期，待恢復本源後再行靈紋共鳴！");
        return false;
      }
      if (sp.lastSpiritBondYear === w.year) {
        this.emit("toast", "今年已與 " + sp.name + " 舉行過專屬靈紋羈絆共鳴，待來年再續！");
        return false;
      }
      sp.lastSpiritBondYear = w.year;
      var spMap = {
        sword: { title: "劍心通靈 · 月夜劍爐本命共鳴", intro: "皓月灑落劍台，本命劍靈" + sp.name + "解下外袍單膝跪在你身畔，修長指尖輕撫過你掌心與他神魂相連的劍印，低聲訴說願永世作你掌中最鋒利亦最溫柔的刃。" },
        dragon: { title: "龍吟九霄 · 龍泉靈火盤繞共沐", intro: "靈泉霧氣蒸騰，化形蒼龍" + sp.name + "額間龍角微光流轉，將你穩穩圈進滾燙寬闊的懷抱之中，帶著太古真龍獨有的佔有欲與赤誠守護低聲喚著你的名字。" },
        phoenix: { title: "鳳棲梧桐 · 涅槃真炎雙生相依", intro: "赤金梧桐花瓣漫天飄落，化形赤鳳" + sp.name + "以暖若初陽的靈火護住你周身經脈，眼尾微紅地將額頭抵上你的眉心，願與你歷盡劫火生死相隨。" }
      };
      var info = spMap[sp.specialType] || spMap.sword;
      var canSensualSp = !this.isPostpartum(protag) && !this.isPostpartum(sp);

      this.queueModal({
        type: "choices",
        title: info.title,
        body: info.intro + "\n\n神魂與靈紋正處於一年中最契合的巔峰時刻，你打算如何回應" + sp.name + "？",
        choices: [
          {
            label: canSensualSp ? ("敞開神魂與 " + sp.name + " 進行靈紋交融共修") : ("溫柔執手與 " + sp.name + " 靜坐靈紋調息"),
            desc: canSensualSp ? "好感 +15 · 默契 +14 · 陽氣 +2 · 雙方修為大進 · 收錄記憶冊" : "好感 +14 · 雙方修為大進 · 守護產後靜養",
            act: "resonate"
          },
          {
            label: "與他演練合擊奧義，磨合鬥法瞬息默契",
            desc: "默契 +18 · 好感 +12 · 主角修為 +8%（大幅強化鬥法合擊威力）",
            act: "combo"
          },
          {
            label: "借靈紋共鳴提煉本源道果，反哺洞府修為",
            desc: "突破率 +5% · 器魂石 +3 · 好感 +10",
            act: "forge"
          }
        ],
        onChoice: function (ch) {
          var act = ch && ch.act;
          sp.lastContactDay = Engine.getTotalDays(w);
          if (act === "resonate") {
            sp.love = clamp(sp.love + (canSensualSp ? 15 : 14), 0, 100);
            if (canSensualSp) {
              sp.sday = (sp.sday || 0) + 14;
              sp.lust = clamp((sp.lust || 0) + 10, 0, 100);
              w.yang += 2;
            }
            protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.10));
            sp.exp = Math.min(Engine.getMaxExp(sp), (sp.exp || 0) + Math.round(Engine.getMaxExp(sp) * 0.22));
            Engine.addLog("【靈伴羈絆 · " + info.title + "】" + app.pLink(protag) + "與靈伴" + app.pLink(sp) + "神魂相映共鳴，彼此修為與羈絆再臻圓融（好感 +15" + (canSensualSp ? "、默契 +14、陽氣 +2" : "") + "）！", {
              aboutProtag: true, highlight: "pink", personIds: [0, sp.id]
            });
            Engine.addMemory({
              type: "milestone",
              title: info.title + " · " + sp.name,
              subtitle: "靈紋相契 · 永世護道相依",
              paragraphs: [info.intro + "你微笑回應他的眷戀，靈紋交輝間萬千靈氣如潮汐般在兩人經脈裡循環往復，留下永難磨滅的神魂印記。"],
              results: [sp.name + " 好感 +15" + (canSensualSp ? " · 默契 +14 · 陽氣 +2" : ""), "主角修為 +10% · 靈伴修為 +22%"],
              personIds: [0, sp.id]
            });
          } else if (act === "combo") {
            sp.sday = (sp.sday || 0) + 18;
            sp.love = clamp(sp.love + 12, 0, 100);
            protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.08));
            Engine.addLog("【靈伴合擊演練】" + app.pLink(protag) + "與" + app.pLink(sp) + "連袂演練專屬合擊奧義，默契 +18、好感 +12！", {
              aboutProtag: true, highlight: "gold", personIds: [0, sp.id]
            });
          } else {
            protag.lvupBonus = (protag.lvupBonus || 0) + 5;
            w.spiritDust = (w.spiritDust || 0) + 3;
            sp.love = clamp(sp.love + 10, 0, 100);
            Engine.addLog("【靈紋反哺】借靈伴" + app.pLink(sp) + "本源共鳴凝得器魂石 ×3 與突破感悟 +5%！", {
              aboutProtag: true, highlight: "gold", personIds: [0, sp.id]
            });
          }
          app.Audio.chime();
          Engine.emit("tick", w);
        }
      });
      return true;
    },

    getChronicleTimeline: function (world) {
      var w = world || this.world;
      if (!w) return [];
      var byYear = {};
      var mems = w.memories || [];
      for (var i = 0; i < mems.length; i++) {
        var m = mems[i];
        var ym = String(m.date || "").match(/第(\d+)年/);
        var yr = ym ? parseInt(ym[1], 10) : (w.year || 1);
        if (!byYear[yr]) byYear[yr] = [];
        byYear[yr].push({
          year: yr,
          date: m.date || ("第" + yr + "年"),
          type: m.type || "milestone",
          title: m.title || "修仙記事",
          summary: (m.paragraphs && m.paragraphs[0]) ? m.paragraphs[0] : (m.subtitle || ""),
          results: m.results || [],
          memId: m.id
        });
      }
      var years = Object.keys(byYear).map(function (k) { return parseInt(k, 10); }).sort(function (a, b) { return b - a; });
      return years.map(function (y) { return { year: y, items: byYear[y] }; });
    },

    buildBiographyText: function (world) {
      var w = world || this.world;
      if (!w || !w.protagonist) return "";
      var p = w.protagonist;
      var lines = [];
      lines.push("========================================");
      lines.push("        《浮生仙途傳記 · 編年史》");
      lines.push("========================================");
      lines.push("主角姓名：" + p.name + "（" + app.ROLES[p.role].name + " · 第 " + (w.reincarnation || 1) + " 世 · 第 " + (w.generation || 1) + " 代）");
      lines.push("修為境界：" + app.getRealmText(p.levelL, p.levelS) + "（" + p.age + " 歲）");
      lines.push("所屬勢力：" + this.getSectJobText(p) + "（" + this.getProtagSectName(w) + "）");
      lines.push("修煉紀年：第 " + w.year + " 年 " + w.month + " 月 " + w.day + " 日");
      var artsTxt = (w.learnedSectArts || []).map(function (aid) {
        var a = app.getSectArtById ? app.getSectArtById(aid) : null;
        return a ? a.name : "";
      }).filter(Boolean).join("、") || "無";
      lines.push("已習得師門絕學：" + artsTxt);
      var dp = p.partnerId !== null ? this.getPerson(p.partnerId) : null;
      lines.push("正室道侶：" + (dp ? dp.name : "暫無") + " ｜ 側君人數：" + (p.concubineIds || []).length + " ｜ 子嗣人數：" + (p.childrenIds || []).length + " ｜ 現行親傳弟子：" + this.getActiveDisciples(p, w).length);
      lines.push("");
      var tl = this.getChronicleTimeline(w).slice().reverse();
      if (!tl.length) {
        lines.push("（尚無收錄之重要里程碑記事）");
      } else {
        for (var i = 0; i < tl.length; i++) {
          var grp = tl[i];
          lines.push("---------- 【第 " + grp.year + " 年】 ----------");
          for (var j = 0; j < grp.items.length; j++) {
            var it = grp.items[j];
            lines.push("  [" + it.date + "] " + it.title);
            if (it.summary) lines.push("    " + it.summary);
            if (it.results && it.results.length) lines.push("    收穫：" + it.results.join("；"));
          }
          lines.push("");
        }
      }
      return lines.join("\n");
    },

    setWorldRule: function (key, val) {
      var w = this.world;
      if (!w) return false;
      if (!w.worldRules) w.worldRules = { pregnancyRate: 0.15, eventFreq: 1.0, allowProtagCauldron: true, lifespanScale: 1.0 };
      if (key === "pregnancyRate") {
        w.worldRules.pregnancyRate = clamp(parseFloat(val), 0, 0.85);
      } else if (key === "eventFreq") {
        w.worldRules.eventFreq = clamp(parseFloat(val), 0.4, 2.0);
      } else if (key === "allowProtagCauldron") {
        w.worldRules.allowProtagCauldron = !!val;
      } else if (key === "lifespanScale") {
        w.worldRules.lifespanScale = clamp(parseFloat(val), 0.5, 2.5);
      } else {
        return false;
      }
      this.saveGame(true);
      this.emit("configChanged", w);
      this.emit("tick", w);
      return true;
    },

    // --- HEART DEMON / DEMONIC CORRUPTION & KYUSHU WANTED BOUNTY SYSTEM (心魔劫與九州通緝暗殺) ---

    adjustHeartDemon: function (delta) {
      var w = this.world;
      if (!w) return 0;
      w.heartDemon = clamp((w.heartDemon || 0) + (delta || 0), 0, 100);
      return w.heartDemon;
    },

    adjustProtagWanted: function (delta) {
      var w = this.world;
      if (!w) return 0;
      w.protagWanted = clamp((w.protagWanted || 0) + (delta || 0), 0, 100);
      return w.protagWanted;
    },

    purifyHeartDemon: function () {
      var w = this.world;
      if (!w || !w.protagonist) return false;
      if ((w.heartDemon || 0) <= 0) { this.emit("toast", "你當前道心澄明如鏡，無須淨化心魔！"); return false; }
      if (w.money < 180) { this.emit("toast", "點燃清心白蓮沉香靜坐滌魂需 180 靈石！"); return false; }
      w.money -= 180;
      var oldHd = w.heartDemon;
      w.heartDemon = Math.max(0, w.heartDemon - 24);
      if (w.stats) w.stats.heartDemonCleared = (w.stats.heartDemonCleared || 0) + 1;
      this.addLog("【靜心滌魔】" + app.pLink(w.protagonist) + "焚起清心沉香閉目滌魂，體內心魔值自 " + oldHd + " 降至 " + w.heartDemon + "！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.checkAchievements();
      this.emit("toast", "心魔淨化成功！當前心魔值：" + w.heartDemon + "/100");
      this.emit("tick", w);
      return true;
    },

    payOffWanted: function () {
      var w = this.world;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("外出疏通撤銷九州通緝榜", w));
        return false;
      }
      if (!w || (w.protagWanted || 0) <= 0) { this.emit("toast", "你當前並未登上九州通緝榜！"); return false; }
      var cost = Math.max(250, Math.round(w.protagWanted * 12));
      if (w.money < cost) { this.emit("toast", "疏通正魔兩道暗樁撤銷通緝令需 " + cost + " 靈石！"); return false; }
      w.money -= cost;
      w.protagWanted = 0;
      this.addLog("【消災撤榜】" + app.pLink(w.protagonist) + "耗費 " + cost + " 靈石打點黑市與執法堂暗樁，順利抹除九州通緝榜上的懸賞紅名！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", "已徹底撤銷九州通緝懸賞！");
      this.emit("tick", w);
      return true;
    },

    triggerHeartDemonTrial: function (force) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || protag.fly) return false;
      var curM = w.year * 12 + w.month;
      if (!force && ((w.heartDemon || 0) < 55 || w.lastHeartDemonMonth === curM || this.modalPaused || this.isProtagRestricted(w))) return false;
      w.lastHeartDemonMonth = curM;
      var ev = pick(app.HEART_DEMON_EVENTS || []);
      if (!ev) return false;

      this.queueModal({
        type: "choices",
        title: ev.title + "（心魔 " + Math.round(w.heartDemon || 0) + "/100）",
        body: ev.body,
        choices: ev.choices.map(function (c, idx) { return { label: c.label, desc: c.desc, cfg: c, idx: idx }; }),
        onChoice: function (picked) {
          var c = picked && picked.cfg;
          if (!c) return;
          if (c.mode === "incense") {
            var pay = Math.min(w.money, c.costMoney || 300);
            w.money -= pay;
            Engine.adjustHeartDemon(-22);
            Engine.addLog("【香火護魂 · 心魔消散】你果斷以 " + pay + " 靈石燃起清心異香穩住靈台，心魔大幅消退至 " + w.heartDemon + "/100！", {
              aboutProtag: true, highlight: "gold", personIds: [0]
            });
            app.Audio.chime();
          } else if (c.mode === "blood") {
            protag.atk = Math.max(1, Math.round(protag.atk * 0.75));
            protag.lvupBonus += 4;
            Engine.adjustHeartDemon(-16);
            Engine.addLog("【燃血破妄】你強逼精血震散識海魔藤，雖氣血大損卻強行壓下心魔並悟出破境契機（突破 +4%）！", {
              aboutProtag: true, highlight: "gold", personIds: [0]
            });
          } else if (c.mode === "embrace") {
            Engine.addReputation("demonic", 14);
            Engine.adjustHeartDemon(10);
            Engine.adjustProtagWanted(8);
            var gainE = Math.round(Engine.getMaxExp(protag) * 0.14);
            protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + gainE);
            protag.atk = Math.max(1, Math.round(protag.atk * 0.85));
            Engine.addLog("【魔念吞天】你竟反吞心魔化作狂暴魔元！靈氣暴漲 +" + app.formatNum(gainE) + "、魔威 +14，但心魔加劇至 " + w.heartDemon + "/100！", {
              aboutProtag: true, highlight: "danger", personIds: [0]
            });
            app.Audio.alert();
          } else {
            // resist check with real qi-deviation failure risk!
            var passChance = clamp(0.68 - ((w.heartDemon || 55) - 50) * 0.008 + (protag.constitution === "qinglian" ? 0.18 : 0), 0.28, 0.88);
            if (Math.random() < passChance) {
              Engine.adjustHeartDemon(-28);
              protag.lvupBonus += 6;
              Engine.addReputation("righteous", 10);
              w.haremHarmony = clamp((w.haremHarmony || 50) + 6, 0, 100);
              if (w.stats) w.stats.heartDemonCleared = (w.stats.heartDemonCleared || 0) + 1;
              Engine.addLog("【慧劍斬心魔】你於識海死境中守住一念清明硬斬心魔幻影！心魔驟降至 " + w.heartDemon + "/100、突破機率 +6%！", {
                aboutProtag: true, highlight: "gold", personIds: [0]
              });
              Engine.checkAchievements();
              app.Audio.chime();
            } else {
              var dropExp = Math.round(Engine.getMaxExp(protag) * 0.18);
              protag.exp = Math.max(0, protag.exp - dropExp);
              protag.atk = Math.max(1, Math.round(protag.atk * 0.55));
              protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 16);
              Engine.adjustHeartDemon(8);
              if (protag.pregnant) Engine.checkPrenatalRisk(protag, "心魔反噬走火入魔");
              Engine.addLog("【走火入魔慘敗！】斬魔失利遭心魔反噬！修為暴跌 -" + app.formatNum(dropExp) + "、氣血重創並添經脈暗傷 16 日！", {
                aboutProtag: true, highlight: "danger", personIds: [0]
              });
              app.Audio.alert();
            }
          }
          Engine.emit("tick", w);
        }
      });
      return true;
    },

    triggerWantedAmbush: function (force) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || protag.fly) return false;
      var curM = w.year * 12 + w.month;
      if (!force && (((w.protagWanted || 0) < 40 && !((w.reputation.demonic || 0) >= 55 && (w.reputation.righteous || 0) < 15)) || w.lastWantedAmbushMonth === curM || this.isProtagRestricted(w) || this.isPostpartum(protag) || this.modalPaused)) {
        return false;
      }
      w.lastWantedAmbushMonth = curM;
      var hunters = this.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.age >= 18 && !x.specialType && x.partnerId !== 0 &&
          !x.isConsortOfProtag && !x.isCauldron && !this.isNpcAbducted(x) && !this.isBloodKin(protag, x) &&
          x.masterId !== 0 && protag.masterId !== x.id && x.levelL >= protag.levelL;
      }.bind(this));
      var hunter = hunters.length ? pick(hunters) : null;
      if (!hunter) return false;
      hunter.known = true;
      var isRighteousHunt = (hunter.fami === 1 || hunter.fami === 4 || hunter.fami === 6);
      var bribeGold = Math.max(300, Math.round((w.protagWanted || 40) * 10));
      var winChance = clamp(0.24 + (protag.atk / Math.max(1, hunter.atk)) * 0.48, 0.14, 0.90);

      this.queueModal({
        type: "choices",
        title: isRighteousHunt ? "九州通緝 · 正道執法截殺！" : "暗網懸賞 · 黑市賞金刺客伏擊！",
        body: "因你近日風波不斷登上九州通緝懸賞（通緝度 " + Math.round(w.protagWanted || 0) + "/100），高階修士「" + hunter.name + "」（" + this.getSectJobText(hunter) + " · 武力 " + app.formatNum(hunter.atk) + "）竟半道設伏攔路，手持懸賞令誓要將你拿回領賞！（你當前武力：" + app.formatNum(protag.atk) + "）",
        choices: [
          {
            label: "拔劍血戰反殺追兵！",
            desc: "勝率約 " + Math.round(winChance * 100) + "% · 勝則反奪對方靈石法寶 · 敗則重傷失財且 38% 遭生擒作爐鼎！",
            onPick: function () {
              if (Math.random() < winChance) {
                var lootG = 500 + hunter.levelL * 240;
                w.money += lootG;
                hunter.atk = Math.max(1, Math.round(hunter.atk * 0.30));
                Engine.adjustProtagWanted(-15);
                Engine.addReputation("demonic", 8);
                Engine.addLog("【反殺追捕】" + app.pLink(protag) + "浴血力克通緝追兵" + app.pLink(hunter) + "，震懾宵小並反奪戰利靈石 +" + lootG + "（通緝度 -15）！", {
                  aboutProtag: true, highlight: "gold", personIds: [0, hunter.id]
                });
                app.Audio.chime();
              } else {
                var lostG = Math.round(w.money * 0.25);
                w.money = Math.max(0, w.money - lostG);
                protag.atk = Math.max(1, Math.round(protag.atk * 0.45));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 18);
                Engine.addMutualEnemy(protag, hunter);
                if (protag.pregnant) Engine.checkPrenatalRisk(protag, "通緝伏擊慘敗");
                if (Math.random() < 0.38) {
                  Engine.captureProtagAsCauldron(hunter, "遭九州通緝追捕慘敗生擒");
                } else {
                  Engine.addLog("【遭捕重傷逃亡】" + app.pLink(protag) + "不敵追兵" + app.pLink(hunter) + "慘遭重創，遺失 " + lostG + " 靈石並添經脈暗傷 18 日！", {
                    aboutProtag: true, highlight: "danger", personIds: [0, hunter.id]
                  });
                }
                app.Audio.alert();
              }
            }
          },
          {
            label: "重金賄賂 · 丟出 " + bribeGold + " 靈石買通對方放行",
            desc: "免於流血與被俘，並清除 25 點通緝度",
            onPick: function () {
              var pay = Math.min(w.money, bribeGold);
              w.money -= pay;
              Engine.adjustProtagWanted(-25);
              Engine.addLog("【重金買路】" + app.pLink(protag) + "果斷拋出 " + pay + " 靈石令" + app.pLink(hunter) + "睜隻眼閉隻眼放行（通緝度 -25）。", {
                aboutProtag: true, personIds: [0, hunter.id]
              });
            }
          },
          {
            label: "引爆煙瘴秘符拚命遁走",
            desc: "逃脫機率 65%（成功僅受輕傷；失敗將遭重創暗傷 14 日）",
            onPick: function () {
              var escBonus = Engine.getManualLevel("qiankun", w) * 0.06;
              if (Math.random() < 0.65 + escBonus) {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.85));
                Engine.addLog("【驚險脫逃】" + app.pLink(protag) + "借煙瘴秘符甩開追兵" + app.pLink(hunter) + "，僅受些許擦傷。", {
                  aboutProtag: true, personIds: [0, hunter.id]
                });
              } else {
                protag.atk = Math.max(1, Math.round(protag.atk * 0.58));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 14);
                Engine.addLog("【遁走遭截】逃亡途中仍中了" + app.pLink(hunter) + "一道追魂劍氣，身負經脈暗傷 14 日！", {
                  aboutProtag: true, highlight: "danger", personIds: [0, hunter.id]
                });
                app.Audio.alert();
              }
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
      });
      return true;
    },

    // --- ADVANCED PREGNANCY EVENTS & PRENATAL PROTECTION CHECK (孕期進階事件 + 保胎檢定) ---

    triggerPregnancyEvent: function (bearer, forceTrimester) {
      var w = this.world;
      if (!w || !bearer || !bearer.live || !bearer.pregnant) return false;
      var tri = forceTrimester || (bearer.pregnant.days < 100 ? 1 : (bearer.pregnant.days < 200 ? 2 : 3));
      var pool = (app.PREGNANCY_EVENTS || []).filter(function (e) { return e.trimester === tri; });
      if (!pool.length) pool = app.PREGNANCY_EVENTS || [];
      if (!pool.length) return false;
      var ev = pick(pool);
      var father = this.getPerson(bearer.pregnant.fatherId);
      var partnerOther = bearer.isProtagonist ? father : bearer;
      var bodyTxt = ev.body.replace(/\{PREG\}/g, bearer.name);

      this.queueModal({
        type: "choices",
        title: ev.title + " · " + bearer.name,
        body: bodyTxt,
        choices: ev.choices.map(function (ch) {
          return {
            label: ch.label,
            desc: ch.desc,
            cfg: ch
          };
        }),
        onChoice: function (picked) {
          if (!picked || !picked.cfg || !bearer.pregnant) return;
          var c = picked.cfg;
          if (c.costMoney && w.money >= c.costMoney) w.money -= c.costMoney;
          if (c.risky) {
            // Real prenatal stability check!
            var passRate = bearer.constitution === "yaoti" || bearer.constitution === "qinglian" ? 0.72 : 0.55;
            if (Math.random() < passRate) {
              bearer.exp = Math.min(Engine.getMaxExp(bearer), bearer.exp + Math.round(Engine.getMaxExp(bearer) * 0.08));
              Engine.addLog("【孕期穩渡】" + app.pLink(bearer) + "憑強韌體魄穩住了胎息波動，反倒領悟了一縷生生不息的靈氣！", {
                aboutProtag: true, highlight: "pregnant", personIds: [bearer.id]
              });
            } else {
              bearer.pregnant.days = Math.max(10, bearer.pregnant.days - 20);
              bearer.meridianInjuryDays = Math.max(bearer.meridianInjuryDays || 0, 12);
              bearer.atk = Math.max(1, Math.round(bearer.atk * 0.75));
              Engine.addLog("【胎氣受損警告】" + app.pLink(bearer) + "硬撐過度導致胎氣不穩，孕期延滯 20 日且添經脈暗傷 12 日（請速用安胎靈丹或還春丹調理）！", {
                aboutProtag: true, highlight: "danger", personIds: [bearer.id]
              });
              app.Audio.alert();
            }
          } else {
            if (c.boost) bearer.pregnant.prenatalBoost = (bearer.pregnant.prenatalBoost || 0) + c.boost;
            if (c.daysAdd) bearer.pregnant.days = Math.min(bearer.pregnant.totalDays - 1, bearer.pregnant.days + c.daysAdd);
            if (c.lvup) bearer.lvupBonus += c.lvup;
            if (c.fullHeal) { bearer.atk = Engine.getMaxAtk(bearer, w); bearer.meridianInjuryDays = 0; }
            if (c.harmony) w.haremHarmony = clamp((w.haremHarmony || 50) + c.harmony, 0, 100);
            if (partnerOther && partnerOther.live && !partnerOther.isProtagonist) {
              if (c.love) partnerOther.love = clamp(partnerOther.love + c.love, 0, 100);
              if (c.lust) partnerOther.lust = clamp(partnerOther.lust + c.lust, 0, 100);
            }
            Engine.addLog("【孕期溫馨照料 · " + ev.title + "】" + app.pLink(bearer) + "細心調養安胎，腹中胎兒生機愈發沛然！", {
              aboutProtag: true, highlight: "pregnant", personIds: partnerOther ? [bearer.id, partnerOther.id] : [bearer.id]
            });
            app.Audio.heart();
          }
          Engine.emit("tick", w);
        }
      });
      return true;
    },

    checkPrenatalRisk: function (bearer, reason) {
      var w = this.world;
      if (!w || !bearer || !bearer.live || !bearer.pregnant) return false;
      // Auto-consume Prenatal Pill (dans[14]) if available to shield fetus!
      if ((w.dans[14] || 0) > 0) {
        w.dans[14]--;
        this.addLog("【安胎靈丹護體】" + app.pLink(bearer) + "因「" + (reason || "激戰受創") + "」險動胎氣，幸得隨身「安胎靈丹」自動散發暖光保住腹中胎兒無恙！", {
          aboutProtag: true, highlight: "pregnant", personIds: [bearer.id]
        });
        return true;
      }
      var safeRoll = (bearer.constitution === "yaoti" || bearer.constitution === "qinglian") ? 0.65 : 0.45;
      if (Math.random() < safeRoll) return true;
      bearer.pregnant.days = Math.max(5, bearer.pregnant.days - 28);
      bearer.pregnant.prenatalBoost = Math.max(0, (bearer.pregnant.prenatalBoost || 0) - 1);
      bearer.meridianInjuryDays = Math.max(bearer.meridianInjuryDays || 0, 14);
      this.addLog("【體魄保胎失利】" + app.pLink(bearer) + "因「" + (reason || "激戰負傷") + "」震動胎氣，孕期倒退 28 日且添經脈暗傷 14 日！", {
        aboutProtag: true, highlight: "danger", personIds: [bearer.id]
      });
      app.Audio.alert();
      return false;
    },

    // --- NPC-TO-NPC CAULDRON ABDUCTION & 30-DAY URGENT RESCUE MISSION (限時30日營救) ---

    createRescueMission: function (victim, captor, reason) {
      var w = this.world;
      if (!w || !victim || !captor || !victim.live || !captor.live || victim.isProtagonist || victim.abductedBy ||
          victim.isCauldron || victim.specialType || victim.age < 16) return null;
      if (!w.activeRescues) w.activeRescues = [];
      victim.abductedBy = captor.id;
      victim.abductedDays = 0;
      victim.longTermCaptive = false;
      victim.sectRescueBoost = 0;
      victim.escapeBoost = 0;
      victim.guestUntilDay = 0;
      captor.known = true;
      var mission = {
        id: w.nextRescueId++,
        victimId: victim.id,
        captorId: captor.id,
        daysLeft: 30,
        maxDays: 30,
        reason: reason || "遭強敵擄走囚作爐鼎"
      };
      w.activeRescues.push(mission);
      this.addLog(
        "【限時 30 日急訊營救！】" + app.pLink(victim) + "因「" + mission.reason + "」落入" + app.pLink(captor) +
        "（武力 " + app.formatNum(captor.atk) + "）魔掌！請於頂部「玉簡」回覆血書或點擊中央警訊破陣營救；囚禁期間每 6 日將遭強行採補！",
        { aboutProtag: true, highlight: "danger", personIds: [0, victim.id, captor.id] }
      );
      if (w.jadeSlips) {
        var vSectName = app.SECTS[victim.fami] ? app.SECTS[victim.fami].name : "同道宗門";
        var rescueSlip = {
          id: w.nextSlipId++,
          senderId: victim.id,
          senderName: victim.name,
          category: "urgent_rescue",
          missionId: mission.id,
          captorId: captor.id,
          tag: "十萬火急",
          title: "血書求救 · 落入" + captor.name + "魔掌！",
          body: w.protagonist.name + "救我！我遭" + captor.name + "（武力 " + app.formatNum(captor.atk) + "）鎮壓禁錮於其洞府密室，對方每隔數日便要強採我作爐鼎……請速回訊或動身破陣相救！",
          choices: [
            {
              label: "立刻動身 · 千里殺上敵巢破陣營救！",
              desc: "立即發動營救戰役（敵武力 " + app.formatNum(captor.atk) + " vs 我 " + app.formatNum(w.protagonist.atk) + "）",
              actionType: "rescueNow",
              love: 4, lust: 2,
              reply: "你捏緊染血玉簡殺意沸騰，回訊「撐住，我這便殺上門來！」隨即御劍直撲" + captor.name + "洞府！"
            },
            {
              label: "飛訊「" + vSectName + "」長老協同施壓營救",
              desc: "免費 · 大幅提升其原宗門派強者破陣救人機率 (+30%) · 好感 +6 · 清譽 +5",
              actionType: "sectPressure",
              love: 6, lust: 0,
              reply: "你立刻傳訊" + vSectName + "長老院通報行蹤，並回信安撫" + victim.name + "穩住心神靜待宗門強援！"
            },
            {
              label: "暗中傳去破禁秘符與 300 靈石助其自行脫逃",
              desc: "消耗 300 靈石 · 大幅提升其自行破陣逃脫機率 (+32%) · 好感 +8",
              actionType: "smuggleEscape",
              moneyCost: 300,
              love: 8, lust: 3,
              reply: "你耗費靈石暗渡一枚破禁靈符入密室，傳音囑咐" + victim.name + "伺機震斷禁鏈殺出重圍！"
            }
          ],
          year: w.year,
          month: w.month,
          day: w.day,
          replied: false,
          chosenIdx: -1,
          replyText: ""
        };
        w.jadeSlips.unshift(rescueSlip);
        this.emit("newSlip", rescueSlip);
      }
      app.Audio.alert();
      this.emit("toast", "十萬火急！" + victim.name + " 遭 " + captor.name + " 擄走，已飛傳血書至「玉簡」等待回覆！");
      this.emit("tick", w);
      return mission;
    },

    tickActiveRescues: function () {
      var w = this.world;
      if (!w || !w.activeRescues || !w.activeRescues.length) return;
      var remain = [];
      for (var i = 0; i < w.activeRescues.length; i++) {
        var r = w.activeRescues[i];
        var v = this.getPerson(r.victimId);
        var c = this.getPerson(r.captorId);
        if (!v || !v.live || !c || !c.live || c.fly) {
          if (v) {
            v.abductedBy = null; v.longTermCaptive = false; v.abductedDays = 0;
            this.resolveAbductionSlips(v.id, "【鎖鏈瓦解 · 自動結案】囚禁者已不在人世，" + v.name + "已自行脫困。");
          }
          continue;
        }
        r.daysLeft--;
        if (r.daysLeft <= 0) {
          v.longTermCaptive = true;
          v.guestUntilDay = 0;
          v.love = Math.max(0, v.love - 45);
          v.lust = clamp((v.lust || 0) + 15, 0, 100);
          v.resentmentUntilDay = this.getTotalDays(w) + 360;
          if (v.love <= 20) this.addMutualEnemy(w.protagonist, v);
          this.addLog("【逾時淪為長期爐鼎】三十日急援已過仍未見你來援，" + app.pLink(v) + "已被" + app.pLink(c) + "種下深層鎖靈紋長期關押採補，對你徹底心灰意冷（好感 -45、一年內絕不主動來訪示好）；在原宗長老救出、自行逃脫或你日後強闖營救前，皆無法重獲自由！", {
            aboutProtag: true, highlight: "danger", personIds: [0, v.id, c.id]
          });
          app.Audio.alert();
        } else {
          remain.push(r);
        }
      }
      w.activeRescues = remain;
    },

    // Daily captivity simulation for ALL abducted NPCs: periodic forced extraction, sect rescue raids & self-escape attempts!
    tickAbductedNpcs: function () {
      var w = this.world;
      if (!w || !w.persons) return;
      for (var k in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
        var v = w.persons[k];
        if (!v.live || v.fly || v.abductedBy === null || v.abductedBy === undefined) continue;
        var c = this.getPerson(v.abductedBy);
        if (!c || !c.live || c.fly) {
          v.abductedBy = null;
          v.longTermCaptive = false;
          v.abductedDays = 0;
          v.locFami = v.fami;
          if (w.activeRescues) w.activeRescues = w.activeRescues.filter(function (r) { return r.victimId !== v.id; });
          this.resolveAbductionSlips(v.id, "【已結案】囚禁" + v.name + "的強敵已不在人世，其已自行脫困返宗。");
          if (v.known) {
            this.addLog("【鎖鏈崩解】囚禁" + app.pLink(v) + "的強敵已不在人世，" + app.pLink(v) + "趁亂掙脫密室返回原宗。", {
              aboutProtag: v.starred, highlight: "gold", personIds: [v.id]
            });
          }
          continue;
        }

        v.abductedDays = (v.abductedDays || 0) + 1;

        // Every 6 days in captivity: captor forcibly extracts the abducted NPC (respect 30-day postpartum rest!)
        if (v.abductedDays % 6 === 0 && !this.isPostpartum(v)) {
          var posAb = (c.role === "shou" && v.role === "gong") ? { top: v, bottom: c } : { top: c, bottom: v };
          c.lostYang = true;
          v.lostYang = true;
          var brokeAb = this.breakRearVirginity(posAb.top, posAb.bottom, true);
          var pregAb = this.checkCreampiePregnancy(posAb.top, posAb.bottom, true, true);
          v.exp1 = Math.max(0, v.exp1 - Math.round(this.getMaxExp1(v) * 0.25));
          v.atk = Math.max(1, Math.round(v.atk * 0.90));
          c.exp = Math.min(this.getMaxExp(c), c.exp + Math.round(this.getMaxExp(c) * 0.08));
          if (v.known || v.starred) {
            this.addLog(
              "【遭擄密室採補】受困第 " + v.abductedDays + " 日，" + app.pLink(v) + "在" + app.pLink(c) + "密室中遭強行採補精元" +
              (brokeAb ? "，後穴處男膜慘遭強破" : "") + (pregAb ? "，更不幸在內射中懷上敵修骨肉！" : "，氣息愈發萎靡！"),
              { aboutProtag: v.starred, highlight: pregAb ? "pregnant" : "danger", personIds: [v.id, c.id] }
            );
          }
        }

        // Every 10 days after Day 18: attempt Sect Elder Rescue OR Self-Escape!
        if (v.abductedDays >= 18 && v.abductedDays % 10 === 0) {
          var rescued = false;
          if (v.fami !== 9 && app.SECTS[v.fami]) {
            var sectChance = clamp(0.22 + (v.sectRescueBoost || 0), 0.12, 0.80);
            if (Math.random() < sectChance) {
              var sName = app.SECTS[v.fami].name;
              var daysHeldS = v.abductedDays;
              var wasAbandonedS = !!v.longTermCaptive;
              v.abductedBy = null; v.longTermCaptive = false; v.abductedDays = 0; v.sectRescueBoost = 0; v.escapeBoost = 0;
              v.guestUntilDay = 0;
              v.locFami = v.fami;
              c.atk = Math.max(1, Math.round(c.atk * 0.55));
              if (w.activeRescues) w.activeRescues = w.activeRescues.filter(function (r) { return r.victimId !== v.id; });
              this.resolveAbductionSlips(v.id, "【宗門救回 · 已結案】" + sName + "長老已將" + v.name + "救回宗門療傷。");
              if (wasAbandonedS) {
                v.love = Math.max(0, Math.min(v.love, 15));
                v.resentmentUntilDay = this.getTotalDays(w) + 360;
                if (v.isConsortOfProtag) {
                  v.isConsortOfProtag = false;
                  w.protagonist.concubineIds = (w.protagonist.concubineIds || []).filter(function (id) { return id !== v.id; });
                }
              }
              this.addLog("【宗門長老救出】「" + sName + "」護法長老終查明密室所在，殺入" + app.pLink(c) + "洞府擊傷敵酋，將受困採補 " + daysHeldS + " 日的" + app.pLink(v) + "接回宗門療傷" + (wasAbandonedS ? "；因你當初逾時未救，他心寒至極閉關謝客、絕不輕易原諒！" : "！"), {
                aboutProtag: v.known || v.starred, highlight: wasAbandonedS ? "danger" : "gold", personIds: [v.id, c.id]
              });
              rescued = true;
            }
          }
          if (!rescued) {
            var escRate = clamp(0.14 + (v.atk / Math.max(1, c.atk)) * 0.20 + (v.escapeBoost || 0), 0.08, 0.78);
            if (Math.random() < escRate) {
              var daysHeldE = v.abductedDays;
              var wasAbandonedE = !!v.longTermCaptive;
              v.abductedBy = null; v.longTermCaptive = false; v.abductedDays = 0; v.sectRescueBoost = 0; v.escapeBoost = 0;
              v.guestUntilDay = 0;
              v.locFami = v.fami;
              v.atk = Math.max(1, Math.round(v.atk * 0.65));
              if (w.activeRescues) w.activeRescues = w.activeRescues.filter(function (r) { return r.victimId !== v.id; });
              this.resolveAbductionSlips(v.id, "【自行逃脫 · 已結案】" + v.name + "已拚死逃離敵手返回原宗。");
              if (wasAbandonedE) {
                v.love = Math.max(0, Math.min(v.love, 15));
                v.resentmentUntilDay = this.getTotalDays(w) + 360;
                if (v.isConsortOfProtag) {
                  v.isConsortOfProtag = false;
                  w.protagonist.concubineIds = (w.protagonist.concubineIds || []).filter(function (id) { return id !== v.id; });
                }
              }
              this.addLog("【絕境自行逃脫】遭囚禁採補 " + daysHeldE + " 日後，" + app.pLink(v) + "終於逮到破綻拚死震斷鎖靈鏈，滿身傷痕地逃離" + app.pLink(c) + "魔掌返回原宗" + (wasAbandonedE ? "；對你見死不救徹底心死，閉門療傷絕不再主動登門！" : "！"), {
                aboutProtag: v.known || v.starred, highlight: wasAbandonedE ? "danger" : "gold", personIds: [v.id, c.id]
              });
            }
          }
        }
      }
    },

    rescueLongTermCaptive: function (victimId) {
      var w = this.world;
      var protag = w && w.protagonist;
      var victim = this.getPerson(victimId);
      if (!w || !protag || !victim || !this.isNpcAbducted(victim)) return false;
      var existing = (w.activeRescues || []).find(function (r) { return r.victimId === victim.id; });
      if (existing) return this.attemptRescueNpc(existing.id);
      var tempMission = { id: w.nextRescueId++, victimId: victim.id, captorId: victim.abductedBy, daysLeft: 1, maxDays: 30, reason: "強闖敵巢營救長期受困密室之故人" };
      if (!w.activeRescues) w.activeRescues = [];
      w.activeRescues.push(tempMission);
      var ok = this.attemptRescueNpc(tempMission.id);
      if (!ok) {
        w.activeRescues = w.activeRescues.filter(function (r) { return r.id !== tempMission.id; });
      }
      return ok;
    },

    tickNpcCauldronEcosystem: function (force) {
      var w = this.world;
      if (!w || !w.protagonist || !w.protagonist.live) return null;
      if (!force && ((w.activeRescues && w.activeRescues.length >= 2) || Math.random() >= 0.16)) return null;
      var all = this.getAllPersons();
      var captors = all.filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.age >= 18 && !x.specialType && !x.isCauldron && !this.isNpcAbducted(x) && x.partnerId !== 0 && (x.fami === 20 || x.lust >= 60);
      }.bind(this));
      if (!captors.length) return null;
      var captor = pick(captors);

      // Prefer known high-love friend of protagonist (~55%) to create dramatic urgent rescue, else world-wide NPC drama!
      var friends = all.filter(function (x) {
        return !x.isProtagonist && x.id !== captor.id && x.live && !x.fly && !x.specialType && !x.isCauldron && !x.abductedBy && !this.isPostpartum(x) && x.known && x.age >= 16 && x.love >= 45 && x.atk <= captor.atk * 1.25;
      }.bind(this));
      if (friends.length && (force || Math.random() < 0.55)) {
        return this.createRescueMission(pick(friends), captor, "外出歷練遭魔修強者偷襲擄走");
      }
      // Background NPC-to-NPC cauldron drama in the living world
      var others = all.filter(function (x) {
        return !x.isProtagonist && x.id !== captor.id && x.live && !x.fly && !x.specialType && !x.isCauldron && !x.abductedBy && !this.isPostpartum(x) && x.age >= 16 && x.atk < captor.atk;
      }.bind(this));
      if (others.length) {
        var vic = pick(others);
        vic.atk = Math.max(1, Math.round(vic.atk * 0.65));
        vic.lostYang = true;
        vic.rearVirgin = false;
        this.addLog("【天下暗流】傳聞" + app.pLink(captor) + "在荒野伏擊擊敗了" + app.pLink(vic) + "，將其強擄回洞府採補旬日後才棄置荒郊。", {
          aboutProtag: false, personIds: [captor.id, vic.id]
        });
      }
      return null;
    },

    attemptRescueNpc: function (rescueId) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || this.isProtagRestricted(w)) {
        this.emit("toast", "你自身尚處危困囚禁中，無法外出營救他人！");
        return false;
      }
      if (this.isPostpartum(protag)) {
        this.emit("toast", "產後靜養保護期內暫不可動武強闖敵巢營救！");
        return false;
      }
      var idx = (w.activeRescues || []).findIndex(function (r) { return r.id === rescueId; });
      if (idx === -1) return false;
      var mission = w.activeRescues[idx];
      var victim = this.getPerson(mission.victimId);
      var captor = this.getPerson(mission.captorId);
      if (!victim || !captor || !captor.live) {
        w.activeRescues.splice(idx, 1);
        if (victim) victim.abductedBy = null;
        this.emit("tick", w);
        return true;
      }

      var winChance = clamp(0.25 + (protag.atk / Math.max(1, captor.atk)) * 0.48, 0.12, 0.92);
      if (Math.random() < winChance) {
        w.activeRescues.splice(idx, 1);
        victim.abductedBy = null;
        victim.longTermCaptive = false;
        victim.abductedDays = 0;
        victim.sectRescueBoost = 0;
        victim.escapeBoost = 0;
        victim.love = clamp(victim.love + 28, 0, 100);
        victim.lust = clamp(victim.lust + 12, 0, 100);
        if (!this.isMarriedToOther(victim) && !this.isAbodePermanentResident(victim, w)) {
          victim.guestUntilDay = Math.max(victim.guestUntilDay || 0, this.getTotalDays(w) + 20);
        }
        victim.resentmentUntilDay = 0;
        this.resolveAbductionSlips(victim.id, "【營救大捷 · 已結案】你已成功殺入敵巢力挫" + captor.name + "，將" + victim.name + "安全救回洞府！");
        captor.atk = Math.max(1, Math.round(captor.atk * 0.35));
        var lootG = 450 * (captor.levelL + 1);
        w.money += lootG;
        if (w.stats) w.stats.rescueWinCount = (w.stats.rescueWinCount || 0) + 1;
        this.addReputation("righteous", 18);
        this.addLog("【千里破陣救美】" + app.pLink(protag) + "殺入" + app.pLink(captor) + "老巢力克強敵，成功將" + app.pLink(victim) + "完好救出並護送回洞府小住二十日（好感 +28、戰利靈石 +" + lootG + "）！", {
          aboutProtag: true, highlight: "pink", personIds: [0, victim.id, captor.id]
        });
        this.addMemory({
          type: "milestone",
          title: "破陣營救 · 救出" + victim.name,
          subtitle: "千里奔襲力挫" + captor.name,
          paragraphs: ["你孤身闖入" + captor.name + "設下的重重禁陣，浴血震斷鎖鏈將驚魂未定的" + victim.name + "緊緊擁入懷中。" + victim.name + "眼眶微紅地握緊你的衣袖，感激與深情徹底刻入心底。"],
          results: ["成功救出 " + victim.name + "（好感 +28、留駐洞府 20 日）", "奪獲戰利靈石 +" + lootG + " · 清譽 +18"],
          personIds: [0, victim.id, captor.id]
        });
        this.checkAchievements();
        app.Audio.heart();
        this.emit("toast", "營救大捷！成功救出 " + victim.name + "（好感 +28）！");
        this.emit("tick", w);
        return true;
      } else {
        protag.atk = Math.max(1, Math.round(protag.atk * 0.45));
        protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 18);
        // Victim remains strictly captive & suffers retaliatory extraction by captor (respect postpartum rest!)
        victim.abductedBy = captor.id;
        victim.guestUntilDay = 0;
        var brokeRet = false;
        var pregRet = false;
        if (!this.isPostpartum(victim)) {
          victim.lostYang = true;
          captor.lostYang = true;
          var posRet = (captor.role === "shou" && victim.role === "gong") ? { top: victim, bottom: captor } : { top: captor, bottom: victim };
          brokeRet = this.breakRearVirginity(posRet.top, posRet.bottom, true);
          pregRet = this.checkCreampiePregnancy(posRet.top, posRet.bottom, true, true);
          victim.exp1 = Math.max(0, victim.exp1 - Math.round(this.getMaxExp1(victim) * 0.30));
        }
        victim.atk = Math.max(1, Math.round(victim.atk * 0.85));
        if (protag.pregnant) this.checkPrenatalRisk(protag, "強闖敵巢營救失利");
        if (Math.random() < 0.35 && !protag.fly) {
          this.captureProtagAsCauldron(captor, "強闖敵巢營救 " + victim.name + " 慘敗反遭生擒");
        } else {
          this.addLog("【營救折戟 · 密室加刑】" + app.pLink(protag) + "強闖" + app.pLink(captor) + "密室不敵重傷突圍（經脈暗傷 18 日）；怒極的" + app.pLink(captor) + "反手回到密室對" + app.pLink(victim) + "強行報復採補" + (brokeRet ? "並強破其後穴處男膜" : "") + (pregRet ? "，更致其意外懷孕！" : "，其仍深陷囚籠！"), {
            aboutProtag: true, highlight: pregRet ? "pregnant" : "danger", personIds: [0, victim.id, captor.id]
          });
          app.Audio.alert();
          this.emit("toast", "營救失敗重傷撤退！" + victim.name + " 仍被關押並遭報復性強行採補！");
        }
        this.emit("tick", w);
        return false;
      }
    },

    // --- SPIRIT COMPANION GUARDIAN RESCUE (劍靈／龍君／鳳君護主破陣) ---

    triggerSpiritGuardianRescue: function () {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || w.cauldronMasterId === null) {
        this.emit("toast", "目前未遭禁錮為爐鼎，無需喚醒契約靈伴護主！");
        return false;
      }
      var master = this.getPerson(w.cauldronMasterId);
      if (!master || !master.live) { w.cauldronMasterId = null; this.emit("tick", w); return true; }
      var spirits = this.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && !!x.specialType && !(x.spiritRestDays && x.spiritRestDays > 0);
      }).sort(function (a, b) { return b.atk - a.atk; });
      if (!spirits.length) {
        this.emit("toast", "目前無清醒的契約靈伴（劍靈／龍君／鳳君）可供召喚護主！");
        return false;
      }
      var sp = spirits[0];
      var win = sp.atk * (0.90 + Math.random() * 0.35) >= master.atk;
      if (win) {
        w.cauldronMasterId = null;
        w.cauldronVigilance = 0;
        master.atk = Math.max(1, Math.round(master.atk * 0.35));
        sp.love = clamp(sp.love + 10, 0, 100);
        this.setAction("journey");
        this.addLog("【契約靈伴護主破陣】感應到主人身陷危機，" + app.pLink(sp) + "顯化無上神威撕裂禁室大陣重創" + app.pLink(master) + "，將" + app.pLink(protag) + "霸氣護送脫困（好感 +10）！", {
          aboutProtag: true, highlight: "gold", personIds: [0, sp.id, master.id]
        });
        app.Audio.chime();
        this.emit("toast", sp.name + " 破陣護主成功，你已重獲自由！");
        this.emit("tick", w);
        return true;
      } else {
        sp.atk = Math.max(1, Math.round(sp.atk * 0.25));
        sp.spiritRestDays = 45;
        w.cauldronVigilance = clamp((w.cauldronVigilance || 35) + 12, 0, 100);
        this.addLog("【靈伴護主重創】" + app.pLink(sp) + "拚盡本源衝陣卻不敵" + app.pLink(master) + "反遭重創，被迫退回本源休養 45 日方能再度化形！", {
          aboutProtag: true, highlight: "danger", personIds: [0, sp.id, master.id]
        });
        app.Audio.alert();
        this.emit("toast", sp.name + " 護主不敵重傷，退回本源休養 45 日！");
        this.emit("tick", w);
        return false;
      }
    },

    // --- PERSONAL BOND TIMELINE (專屬羈絆大事記) ---

    getPersonBondTimeline: function (npcId) {
      var w = this.world;
      if (!w) return [];
      var target = this.getPerson(npcId);
      if (!target) return [];
      var out = [];
      var mems = w.memories || [];
      for (var i = 0; i < mems.length; i++) {
        var m = mems[i];
        var pids = m.personIds || [];
        if (pids.indexOf(npcId) !== -1) {
          out.push({ kind: "memory", id: m.id, date: m.date || "", title: m.title, text: m.subtitle || (m.paragraphs && m.paragraphs[0]) || "" });
        }
      }
      var logs = w.logs || [];
      var tokenN = "{{P:" + npcId + ":";
      var tokenP = "{{P:0:";
      for (var j = 0; j < logs.length; j++) {
        var l = logs[j];
        var lp = l.personIds || [];
        var hasNpc = lp.indexOf(npcId) !== -1 || (l.text && l.text.indexOf(tokenN) !== -1);
        var hasProtag = l.aboutProtag || lp.indexOf(0) !== -1 || (l.text && l.text.indexOf(tokenP) !== -1);
        if (hasNpc && hasProtag) {
          out.push({ kind: "log", date: l.date || "", highlight: l.highlight || "", text: l.text });
        }
      }
      return out.slice(0, 80);
    },

    summonLoverToImmortal: function (npcId) {
      var w = this.world;
      if (!w || !w.inImmortalRealm) return false;
      var npc = this.getPerson(npcId);
      if (!npc || !npc.live || npc.fly || !npc.known) return false;
      if ((npc.enemyIds && npc.enemyIds.indexOf(0) !== -1) || (w.protagonist.enemyIds && w.protagonist.enemyIds.indexOf(npc.id) !== -1)) {
        this.emit("toast", npc.name + " 與你有宿仇在身，拒絕踏上接引仙橋！");
        return false;
      }
      if (npc.love < 90) {
        this.emit("toast", "需好感達 90 以上方可消耗仙力破界接引！");
        return false;
      }
      var useMerit = (w.immortalMerit || 0) >= 100;
      if (!useMerit && w.money < 800) {
        this.emit("toast", "破界接引需消耗 100 仙功 或 800 靈石！");
        return false;
      }
      if (useMerit) w.immortalMerit -= 100;
      else w.money -= 800;

      npc.fly = true;
      npc.abductedBy = null;
      npc.longTermCaptive = false;
      npc.isCauldron = false;
      if (w.activeRescues) w.activeRescues = w.activeRescues.filter(function (r) { return r.victimId !== npc.id && r.captorId !== npc.id; });
      if (this.resolveAbductionSlips) this.resolveAbductionSlips(npc.id, "【仙橋接引 · 已結案】" + npc.name + "已破界飛升太虛仙域，脫離凡塵危困。");
      this.cleanupMasterDiscipleOnExit(npc, "ascend");
      this.handleSectSuccession(npc);
      npc.levelL = 9;
      npc.levelS = 0;
      npc.exp1 = this.getMaxExp1(npc);
      npc.atk = this.getMaxAtk(npc, w);
      npc.love = clamp(npc.love + 8, 0, 100);
      npc.starred = true;

      var isKinSummon = this.isBloodKin(w.protagonist, npc);
      this.addLog(
        isKinSummon
          ? ("【仙光破界接引】" + app.pLink(w.protagonist) + "自太虛仙域降下萬丈接引金橋，親手將血脈親眷" + app.pLink(npc) + "接引飛升上界，天倫團圓共享永生！")
          : ("【仙光破界接引】" + app.pLink(w.protagonist) + "自太虛仙域降下萬丈接引金橋，親手將摯愛" + app.pLink(npc) + "接引飛升上界，自此神仙眷侶長相廝守！"),
        { aboutProtag: true, highlight: isKinSummon ? "gold" : "pink", personIds: [0, npc.id] }
      );
      this.addMemory({
        type: "milestone",
        title: "仙橋接引 · 與" + npc.name + "上界重逢",
        subtitle: isKinSummon ? "血脈天倫 · 共赴太虛永生" : "跨越仙凡之隔，共赴太虛永生",
        paragraphs: [
          isKinSummon
            ? ("一道璀璨仙虹劃破九州長空，穩穩落在" + npc.name + "身前。他仰首望見立於雲端的你，眼底滿是敬慕與喜悅，踏上仙橋與你在太虛行宮重聚天倫。")
            : ("一道璀璨仙虹劃破九州長空，穩穩落在" + npc.name + "身前。他仰首望見立於雲端的你，眼底泛起久別重逢的溫熱微光，毫不猶豫踏上仙橋奔赴你懷中——從此歲月無涯，再無仙凡相隔之憾。")
        ],
        results: [npc.name + " 破界飛升至太虛仙域", isKinSummon ? "好感 +8 · 上界天倫團圓" : "好感 +8 · 可於上界隨時共修"],
        personIds: [0, npc.id]
      });
      app.Audio.chime();
      this.emit("toast", "已降下仙橋將 " + npc.name + " 接引至太虛仙域！");
      this.emit("tick", w);
      return true;
    },

    performImmortalAction: function (kind) {
      var w = this.world;
      if (!w || !w.inImmortalRealm) return false;
      var curM = w.year * 12 + w.month;
      if (w.lastImmortalActionMonth === curM) {
        this.emit("toast", "本月已於太虛仙域行過仙儀，待下月再啟吧！");
        return false;
      }
      var protag = w.protagonist;
      w.lastImmortalActionMonth = curM;

      if (kind === "banquet") {
        w.immortalMerit = (w.immortalMerit || 0) + 120;
        var immLovers = [];
        for (var k in w.persons) {
          if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
          var p = w.persons[k];
          if (p.live && p.fly && p.known && !(p.enemyIds && p.enemyIds.indexOf(0) !== -1)) {
            p.love = clamp(p.love + 8, 0, 100);
            if (!this.isBloodKin(protag, p) && !this.isMarriedToOther(p) && !p.blessedMarriage) p.lust = clamp((p.lust || 0) + 5, 0, 100);
            p.exp1 = this.getMaxExp1(p);
            immLovers.push(app.pLink(p));
          }
        }
        this.addLog("【太虛 · 瑤池仙宴】" + app.pLink(protag) + "於上界行宮擺下瑤池仙釀雅宴" + (immLovers.length > 0 ? "，與" + immLovers.slice(0, 6).join("、") + "對月暢飲共歡（上界故人全員好感 +8、精氣全滿）" : "，獨酌千年玉液靜候故人飛升") + "，仙功 +120！", {
          aboutProtag: true, highlight: "pink", personIds: [0]
        });
        app.Audio.chime();
        this.emit("toast", "瑤池仙宴圓滿舉辦！仙功 +120！");
      } else if (kind === "bless_clan") {
        w.immortalMerit = (w.immortalMerit || 0) + 150;
        var blessed = 0;
        var cids = protag.childrenIds || [];
        var homeSectName = protag.fami === 9 ? "座下門徒" : (this.getProtagSectName(w) + "同門");
        for (var k2 in w.persons) {
          if (!Object.prototype.hasOwnProperty.call(w.persons, k2)) continue;
          var p2 = w.persons[k2];
          if (!p2.live || p2.fly) continue;
          var isDesc = (p2.parents && p2.parents.indexOf(0) !== -1) || (protag.fami !== 9 && p2.fami === protag.fami) || p2.masterId === 0 || p2.graduatedFromProtag;
          if (!isDesc && p2.parents) {
            for (var gi = 0; gi < p2.parents.length; gi++) {
              if (cids.indexOf(p2.parents[gi]) !== -1) { isDesc = true; break; }
            }
          }
          if (isDesc) {
            p2.exp = Math.min(this.getMaxExp(p2), p2.exp + Math.round(this.getMaxExp(p2) * 0.28));
            p2.lvupBonus = (p2.lvupBonus || 0) + 6;
            blessed++;
          }
        }
        this.addLog("【太虛 · 降仙光庇佑下界】" + app.pLink(protag) + "自九天雲端揮袖降下溫潤仙輝，庇佑下界 " + blessed + " 位親生血脈子孫與" + homeSectName + "修為暴漲、突破率 +6%，仙功 +150！", {
          aboutProtag: true, highlight: "gold", personIds: [0]
        });
        app.Audio.chime();
        this.emit("toast", "太虛仙光降臨凡塵！庇佑 " + blessed + " 位下界子孫與同門，仙功 +150！");
      } else if (kind === "faction_court") {
        var curF = (app.IMMORTAL_FACTIONS || []).find(function (f) { return f.id === (w.immortalFaction || "yuxiao"); }) || { name: "玉霄天庭", leaderTitle: "玉霄仙君" };
        var winCourt = Math.random() < clamp(0.56 + (w.immortalMerit || 0) / 2500, 0.56, 0.85);
        if (winCourt) {
          w.immortalMerit = (w.immortalMerit || 0) + 220;
          w.money += 800;
          w.yang += 2;
          this.addLog("【仙庭角力大勝 · " + curF.name + "】你在上界凌霄議政中力壓敵對派系，為「" + curF.name + "」奪下太虛靈脈主導權，獲「" + curF.leaderTitle + "」厚賞仙功 +220、陽氣 +2！", {
            aboutProtag: true, highlight: "gold", personIds: [0]
          });
          app.Audio.chime();
          this.emit("toast", "仙庭議政力壓群仙！仙功 +220、陽氣 +2！");
        } else {
          w.immortalMerit = Math.max(0, (w.immortalMerit || 0) - 70);
          protag.atk = Math.max(1, Math.round(protag.atk * 0.78));
          this.addLog("【仙庭角力失利】對立仙派聯手發難令你在議政大殿受挫，遭罰扣 70 仙功並受仙威反震輕傷！", {
            aboutProtag: true, highlight: "danger", personIds: [0]
          });
          app.Audio.alert();
          this.emit("toast", "仙庭博弈失利！損失仙功 -70 並受輕傷！");
        }
      } else if (kind === "celestial_tribulation") {
        var tribWin = Math.random() < clamp(0.52 + (w.immortalMerit || 0) / 3000 + (protag.constitution === "qinglian" ? 0.12 : 0), 0.45, 0.86);
        if (tribWin) {
          w.immortalMerit = (w.immortalMerit || 0) + 320;
          w.yang += 3;
          w.immortalBodyLv = Math.min(10, (w.immortalBodyLv || 0) + 1);
          protag.atk = this.getMaxAtk(protag, w);
          this.addLog("【渡過仙魔大劫】九霄紫劫落下，你以不朽仙軀硬抗仙魔天火蛻骨重鑄！仙體淬煉至 Lv." + w.immortalBodyLv + "（永久仙武 +" + (w.immortalBodyLv * 4) + "%）、仙功 +320、陽氣 +3！", {
            aboutProtag: true, highlight: "gold", personIds: [0]
          });
          app.Audio.chime();
          this.emit("toast", "成功渡過上界仙魔大劫！仙體 Lv." + w.immortalBodyLv + " · 仙功 +320！");
        } else {
          w.immortalMerit = Math.max(0, (w.immortalMerit || 0) - 110);
          protag.atk = Math.max(1, Math.round(protag.atk * 0.55));
          protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 16);
          this.addLog("【仙魔大劫重創！】紫極劫火焚裂護體仙罡，你負傷退回行宮休養（暗傷 16 日、仙功 -110）！", {
            aboutProtag: true, highlight: "danger", personIds: [0]
          });
          app.Audio.alert();
          this.emit("toast", "渡仙魔大劫失利受重創！仙功 -110、暗傷 16 日！");
        }
      } else if (kind === "reunion_feast") {
        w.immortalMerit = (w.immortalMerit || 0) + 160;
        var ascendedKin = [];
        for (var rk in w.persons) {
          if (!Object.prototype.hasOwnProperty.call(w.persons, rk)) continue;
          var rp = w.persons[rk];
          if (rp.live && rp.fly && rp.known && !(rp.enemyIds && rp.enemyIds.indexOf(0) !== -1)) {
            rp.love = clamp(rp.love + 12, 0, 100);
            if (!this.isBloodKin(protag, rp) && !this.isMarriedToOther(rp) && !rp.blessedMarriage) rp.sday = (rp.sday || 0) + 10;
            ascendedKin.push(app.pLink(rp));
          }
        }
        w.haremHarmony = clamp((w.haremHarmony || 50) + 12, 0, 100);
        this.addLog("【飛升重逢大典】於太虛行宮大開重逢仙宴，" + (ascendedKin.length ? "與已共登仙途的" + ascendedKin.slice(0, 6).join("、") + "把酒訴盡凡塵萬載相思（好感 +12、默契 +10）" : "遍邀上界群仙舉杯寄願早日接引凡塵故人") + "，仙功 +160！", {
          aboutProtag: true, highlight: "pink", personIds: [0]
        });
        app.Audio.heart();
        this.emit("toast", "飛升重逢大典圓滿舉行！仙功 +160！");
      } else {
        w.immortalMerit = (w.immortalMerit || 0) + 180;
        w.yang += 2;
        w.money += 500;
        protag.atk = this.getMaxAtk(protag, w);
        this.addLog("【太虛 · 參悟金仙大道】" + app.pLink(protag) + "於無垠太虛星海靜坐悟道，感應混元仙則，純粹陽氣 +2、靈石 +500、仙功 +180！", {
          aboutProtag: true, highlight: "gold", personIds: [0]
        });
        app.Audio.chime();
        this.emit("toast", "參悟金仙大道有所得！陽氣 +2、仙功 +180！");
      }
      this.emit("tick", w);
      return true;
    },

    // v33: Immortal Realm Endgame — Primordial Immortal Emperor Dao Trial (仙帝問道劫)
    triggerImmortalEmperorTrial: function () {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !w.inImmortalRealm || !protag || !protag.live) return false;
      if ((w.immortalMerit || 0) < 400) {
        this.emit("toast", "登九重天問道台引動「仙帝問道劫」需累積太虛仙功 ≥ 400！");
        return false;
      }
      if (w.lastEmperorTrialYear === w.year) {
        this.emit("toast", "今年已登九重天接受過仙帝問道劫，待來年再證無上仙果！");
        return false;
      }
      w.lastEmperorTrialYear = w.year;
      this.queueModal({
        type: "choices",
        title: "太虛終局 · 九重天仙帝問道劫",
        body: "萬道金蓮自太虛星海綻放，古老仙帝意志降臨九重問道台向你發問：「歷盡紅塵萬劫、踏足不朽仙途，你所證之道究係為何？」\n請立下你的無上仙帝道果（將永久刻印尊號並澤被仙凡兩界）：",
        choices: [
          {
            label: "以情證道 · 願護紅塵所愛永世不渝（封號「紅塵仙帝」）",
            desc: "仙功 +380 · 仙體 Lv+1 · 上界故人全員好感 +15 與精氣全滿 · 收錄史詩記憶",
            act: "love"
          },
          {
            label: "以劍破界 · 一劍橫壓萬古諸天（封號「太虛劍帝」）",
            desc: "仙功 +420 · 仙體 Lv+1 · 陽氣 +5 · 獲天階仙寶 ×1 · 收錄史詩記憶",
            act: "sword"
          },
          {
            label: "恩澤萬世 · 仙光垂蔭下界血脈與門徒（封號「長生道帝」）",
            desc: "仙功 +320 · 下界所有在世子嗣與門徒突破率 +12%、修為 +40%、壽元 +30 年！",
            act: "legacy"
          }
        ],
        onChoice: function (ch) {
          var act = ch && ch.act;
          if (act === "love") {
            w.immortalMerit = (w.immortalMerit || 0) + 380;
            w.immortalBodyLv = Math.min(10, (w.immortalBodyLv || 0) + 1);
            w.immortalEmperorTitle = "紅塵仙帝";
            protag.atk = Engine.getMaxAtk(protag, w);
            for (var k in w.persons) {
              if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
              var fp = w.persons[k];
              if (fp.live && fp.fly && fp.known && !(fp.enemyIds && fp.enemyIds.indexOf(0) !== -1)) {
                fp.love = clamp(fp.love + 15, 0, 100);
                fp.exp1 = Engine.getMaxExp1(fp);
              }
            }
            Engine.addLog("【證道 · 紅塵仙帝】" + app.pLink(protag) + "於九重天問道台以深情證道，獲封「紅塵仙帝」（仙體 Lv." + w.immortalBodyLv + "、仙功 +380、上界故人全員好感 +15）！", {
              aboutProtag: true, highlight: "pink", personIds: [0]
            });
          } else if (act === "sword") {
            w.immortalMerit = (w.immortalMerit || 0) + 420;
            w.immortalBodyLv = Math.min(10, (w.immortalBodyLv || 0) + 1);
            w.immortalEmperorTitle = "太虛劍帝";
            w.yang += 5;
            var eqEmp = app.createRandomEquipment(7);
            w.equips.push(eqEmp);
            protag.atk = Engine.getMaxAtk(protag, w);
            Engine.addLog("【證道 · 太虛劍帝】" + app.pLink(protag) + "以無上劍意斬裂問道劫雲，獲封「太虛劍帝」並降下天階仙寶「" + eqEmp.name + "」（仙功 +420、陽氣 +5）！", {
              aboutProtag: true, highlight: "gold", personIds: [0]
            });
          } else {
            w.immortalMerit = (w.immortalMerit || 0) + 320;
            w.immortalEmperorTitle = "長生道帝";
            var cidsE = protag.childrenIds || [];
            var blessedE = 0;
            for (var k2 in w.persons) {
              if (!Object.prototype.hasOwnProperty.call(w.persons, k2)) continue;
              var mp = w.persons[k2];
              if (!mp.live || mp.fly) continue;
              var isKinOrD = (mp.parents && mp.parents.indexOf(0) !== -1) || mp.masterId === 0 || mp.graduatedFromProtag;
              if (!isKinOrD && mp.parents) {
                for (var gi = 0; gi < mp.parents.length; gi++) if (cidsE.indexOf(mp.parents[gi]) !== -1) { isKinOrD = true; break; }
              }
              if (isKinOrD) {
                mp.exp = Math.min(Engine.getMaxExp(mp), mp.exp + Math.round(Engine.getMaxExp(mp) * 0.40));
                mp.lvupBonus = (mp.lvupBonus || 0) + 12;
                mp.ageBonus = (mp.ageBonus || 0) + 30;
                blessedE++;
              }
            }
            Engine.addLog("【證道 · 長生道帝】" + app.pLink(protag) + "降下太虛仙帝法旨澤被凡塵，下界 " + blessedE + " 位血脈後人與門徒齊享長生仙福（突破率 +12%、壽元 +30 年、仙功 +320）！", {
              aboutProtag: true, highlight: "gold", personIds: [0]
            });
          }
          Engine.addMemory({
            type: "milestone",
            title: "九重問道 · 證位「" + w.immortalEmperorTitle + "」",
            subtitle: "第 " + w.year + " 年太虛仙域 · 諸天同賀",
            paragraphs: ["萬丈道韻響徹太虛諸天，你於九重問道台以無畏本心應下仙帝問道劫，從此「" + w.immortalEmperorTitle + "」之名刻印仙史，萬世長存。"],
            results: ["證得無上尊號：" + w.immortalEmperorTitle, "仙體淬煉至 Lv." + (w.immortalBodyLv || 0)],
            personIds: [0]
          });
          app.Audio.chime();
          Engine.emit("tick", w);
        }
      });
      return true;
    },

    // v33: Cross-Realm Targeted Blessing to Specific Mortal Child or Disciple (跨界賜福傳承)
    bestowImmortalHeirBlessing: function (targetId) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !w.inImmortalRealm || !protag) return false;
      var curM = w.year * 12 + w.month;
      if (w.lastHeirBlessMonth === curM) {
        this.emit("toast", "本月已隔界降下仙光賜福，待下月再行垂佑！");
        return false;
      }
      if ((w.immortalMerit || 0) < 80) {
        this.emit("toast", "隔界賜福單一後人／門徒需消耗 80 點太虛仙功！");
        return false;
      }
      var target = this.getPerson(targetId);
      if (!target || !target.live || target.fly) {
        this.emit("toast", "僅可選擇在世且尚未飛升的下界子嗣或門徒！");
        return false;
      }
      var isEligible = this.isBloodKin(protag, target) || target.masterId === 0 || target.graduatedFromProtag;
      if (!isEligible) {
        this.emit("toast", "隔界仙光傳承僅能施予你的血脈親眷或座下門徒！");
        return false;
      }
      w.immortalMerit -= 80;
      w.lastHeirBlessMonth = curM;
      target.exp = Math.min(this.getMaxExp(target), target.exp + Math.round(this.getMaxExp(target) * 0.50));
      target.lvupBonus = (target.lvupBonus || 0) + 15;
      target.ageBonus = (target.ageBonus || 0) + 25;
      target.love = clamp((target.love || 0) + 20, 0, 100);
      var giftedEq = app.createRandomEquipment(5);
      if (!target.equipped) target.equipped = [null, null, null, null, null];
      if (!target.equipped[giftedEq.slot] || target.equipped[giftedEq.slot].grade < giftedEq.grade) {
        target.equipped[giftedEq.slot] = giftedEq;
      }
      target.atk = this.getMaxAtk(target, w);
      this.addLog("【跨界傳音賜福】" + app.pLink(protag) + "耗 80 仙功自九天降下專屬金旨賜福下界" + app.pLink(target) + "：贈玄階法寶「" + giftedEq.name + "」、修為 +50%、突破率 +15%、壽元 +25 年！", {
        aboutProtag: true, highlight: "gold", personIds: [0, target.id]
      });
      app.Audio.chime();
      this.emit("toast", "已隔界賜福 " + target.name + "！修為 +50%、突破率 +15%、壽元 +25 年！");
      this.emit("tick", w);
      return true;
    },

    // --- Autonomous World Simulation (Living All-Male Xianxia World) ---

    handleSectSuccession: function (departed) {
      if (!departed || departed.job < 2) return;
      var w = this.world;
      if (!w) return;
      // Never elect a second competing leader if protagonist already holds >= that rank in the same sect (or custom sect founder slot)
      if (departed.fami === 100 && departed.job === 3) return;
      if (w.protagonist && w.protagonist.live && !w.protagonist.fly && w.protagonist.id !== departed.id &&
          w.protagonist.fami === departed.fami && (w.protagonist.job || 0) >= departed.job) return;
      if (departed.job >= 3) {
        var hasExistingPeer = this.getAllPersons().some(function (x) {
          return x.id !== departed.id && x.live && !x.fly && x.fami === departed.fami && x.job === departed.job;
        });
        if (hasExistingPeer) return;
      }
      var candidates = [];
      for (var k in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
        var p = w.persons[k];
        if (p.live && !p.fly && p.age >= 16 && !p.specialType && !p.isCauldron && !this.isNpcAbducted(p) &&
            p.fami === departed.fami && p.job < departed.job) {
          candidates.push(p);
        }
      }
      if (candidates.length === 0) return;
      candidates.sort(function (a, b) { return (b.levelL * 10 + b.levelS) - (a.levelL * 10 + a.levelS); });
      var successor = candidates[0];
      successor.job = departed.job;
      var titleText = this.getSectJobText(successor);
      this.addLog(app.pLink(successor) + "接替" + app.pLink(departed) + "，成為新任" + titleText + "！", {
        aboutProtag: successor.starred, personIds: [successor.id, departed.id]
      });
      if (successor.fami === 4 && successor.job === 4 && successor.tags.indexOf(29) === -1) {
        successor.tags.push(29);
        this.addLog(app.pLink(successor) + "於繼任劍尊大典上覺醒無上「破天劍意」！", { personIds: [successor.id] });
      }
      if (successor.fami === 6 && successor.job === 4 && successor.tags.indexOf(27) === -1) {
        successor.tags.push(27);
        this.addLog(app.pLink(successor) + "於繼任佛子法會上顯化「聖蓮化身」！", { personIds: [successor.id] });
      }
      if (successor.fami === 20 && successor.job === 3 && successor.tags.indexOf(28) === -1) {
        successor.tags.push(28);
        this.addLog(app.pLink(successor) + "登臨魔皇之位，體內「真魔之血」徹底沸騰覺醒！", { personIds: [successor.id] });
      }
    },

    // --- v16: Red-Dust Secret Pavilion Intimate Artifacts & Proactive Lover-Stealing / Sabotage / Wedding-Crashing ---

    buyIntimateArtifact: function (artId) {
      var w = this.world;
      if (!w || !w.protagonist) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("前往坊市秘閣購置靈器", w));
        return false;
      }
      var art = (app.INTIMATE_ARTIFACTS || []).find(function (a) { return a.id === artId; });
      if (!art) return false;
      if (!w.intimateArtifacts) w.intimateArtifacts = [];
      if (w.intimateArtifacts.indexOf(artId) !== -1) {
        this.emit("toast", "已收藏「" + art.name + "」，可直接切換攜帶使用！");
        return false;
      }
      if (w.money < art.price) {
        this.emit("toast", "靈石不足（購入「" + art.name + "」需 " + art.price + " 靈石）！");
        return false;
      }
      w.money -= art.price;
      w.intimateArtifacts.push(artId);
      w.activeArtifactId = artId;
      this.addLog("【紅塵秘閣珍藏】" + app.pLink(w.protagonist) + "於坊市秘閣耗費 " + art.price + " 靈石購得仙家情趣靈器「" + art.name + "」並設為默認隨身攜帶！", {
        aboutProtag: true, highlight: "pink", personIds: [0]
      });
      this.checkAchievements();
      app.Audio.chime();
      this.emit("toast", "已購藏並攜帶「" + art.name + "」！");
      this.emit("tick", w);
      return true;
    },

    setActiveArtifact: function (artId) {
      var w = this.world;
      if (!w) return false;
      if (!artId) {
        w.activeArtifactId = "";
        this.emit("toast", "已卸下雙修情趣靈器。");
        this.emit("tick", w);
        return true;
      }
      if (artId === "random") {
        w.activeArtifactId = "random";
        app.Audio.click();
        this.emit("toast", "已設為「隨機助興道具」：每次雙修將自動隨機抽選靈器助興！");
        this.emit("tick", w);
        return true;
      }
      if (!w.intimateArtifacts || w.intimateArtifacts.indexOf(artId) === -1) {
        this.emit("toast", "尚未收藏此款靈器！");
        return false;
      }
      var art = (app.INTIMATE_ARTIFACTS || []).find(function (a) { return a.id === artId; });
      w.activeArtifactId = artId;
      app.Audio.click();
      this.emit("toast", "已切換雙修靈器為「" + (art ? art.name : artId) + "」！");
      this.emit("tick", w);
      return true;
    },

    seduceMarriedNpc: function (npcId) {
      var w = this.world;
      var protag = w && w.protagonist;
      var target = this.getPerson(npcId);
      if (!w || !protag || !target || !target.live || target.fly || !target.known) return false;
      if (target.partnerId === null || target.partnerId === 0) {
        this.emit("toast", target.name + " 目前並非他人道侶！");
        return false;
      }
      var spouse = this.getPerson(target.partnerId);
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("外出私會撩撥他人道侶", w));
        return false;
      }
      if (this.isNpcAbducted(target) || target.isCauldron) {
        this.emit("toast", target.name + " 目前身陷囚禁或爐鼎之中，無法暗中約出撩撥！");
        return false;
      }
      if (target.age < 16 || this.isBloodKin(protag, target)) {
        this.emit("toast", "不可對未成年人或血脈至親行暗中撩撥之舉！");
        return false;
      }
      if (target.blessedMarriage) {
        this.emit("toast", "你已親口祝福過這段良緣，若執意介入須先改行挑撥離間！");
        return false;
      }
      var curMonthSed = w.year * 12 + w.month;
      if (target.lastSeduceMonth === curMonthSed) {
        this.emit("toast", "本月已暗中約出撩撥過 " + target.name + "，行事過頻恐打草驚蛇，請待下月！");
        return false;
      }
      target.lastSeduceMonth = curMonthSed;
      var allureBonus = Math.min(0.22, ((w.reputation && w.reputation.allure) || 0) * 0.002);
      var sucRate = clamp(0.30 + (target.love / 100) * 0.36 + allureBonus + (protag.constitution === "meigu" ? 0.14 : 0), 0.18, 0.88);
      if (Math.random() < sucRate) {
        target.love = clamp(target.love + 14, 0, 100);
        target.lust = clamp((target.lust || 0) + 16, 0, 100);
        this.addReputation("allure", 8);
        this.addLog(
          "【暗中撩撥 · 動搖道心】" + app.pLink(protag) + "趁" + (spouse ? app.pLink(spouse) : "其道侶") + "閉關之隙悄悄約出" + app.pLink(target) + "貼耳低語撩撥，令其心防動搖並答應暗中往來（好感 +14、獨佔欲 +16）！",
          { aboutProtag: true, highlight: "pink", personIds: spouse ? [0, target.id, spouse.id] : [0, target.id] }
        );
        app.Audio.heart();
        this.emit("toast", "暗中撩撥得手！" + target.name + " 心防鬆動（好感 +14、獨佔欲 +16）！");
        this.emit("tick", w);
        return true;
      } else {
        target.love = Math.max(0, target.love - 12);
        this.addReputation("righteous", -8);
        if (this.adjustProtagWanted) this.adjustProtagWanted(12);
        if (spouse && spouse.live) {
          this.addMutualEnemy(protag, spouse);
          protag.atk = Math.max(1, Math.round(protag.atk * 0.78));
          protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 10);
          this.addLog(
            "【撩撥敗露 · 原配問罪】" + app.pLink(protag) + "暗中撩撥" + app.pLink(target) + "卻不慎被正室" + app.pLink(spouse) + "當場撞破！雙方動手反目成仇，你負傷添暗傷 10 日、通緝 +12！",
            { aboutProtag: true, highlight: "danger", personIds: [0, target.id, spouse.id] }
          );
        } else {
          this.addLog("【撩撥遭拒】" + app.pLink(target) + "嚴詞斥責你的試探，拂袖而去（好感 -12）。", {
            aboutProtag: true, highlight: "danger", personIds: [0, target.id]
          });
        }
        app.Audio.alert();
        this.emit("toast", "撩撥敗露遭正室撞破！結下血仇且負傷！");
        this.emit("tick", w);
        return false;
      }
    },

    sabotageNpcCouple: function (npcId) {
      var w = this.world;
      var protag = w && w.protagonist;
      var target = this.getPerson(npcId);
      if (!w || !protag || !target || !target.live || target.fly || !target.known) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("暗中佈局離間他人道侶", w));
        return false;
      }
      if (this.isNpcAbducted(target) || target.isCauldron) {
        this.emit("toast", target.name + " 目前身陷囚禁或爐鼎之中，無法行離間之計！");
        return false;
      }
      if (target.age < 16 || this.isBloodKin(protag, target)) {
        this.emit("toast", "不可拆散血脈至親或未成年人之姻緣！");
        return false;
      }
      if (target.partnerId === null || target.partnerId === 0) {
        this.emit("toast", target.name + " 目前沒有其他道侶可離間！");
        return false;
      }
      var spouse = this.getPerson(target.partnerId);
      if (spouse && (this.isNpcAbducted(spouse) || spouse.isCauldron)) {
        this.emit("toast", "對方道侶目前身陷囚禁或爐鼎，無從施計離間！");
        return false;
      }
      if (w.money < 220) {
        this.emit("toast", "收買茶肆說書人與偽造傳音玉簡離間需 220 靈石！");
        return false;
      }
      w.money -= 220;
      var sucRate = clamp(0.28 + (target.love / 100) * 0.35 + ((w.reputation.demonic || 0) * 0.002) + ((w.reputation.allure || 0) * 0.002), 0.20, 0.85);
      if (Math.random() < sucRate) {
        target.partnerId = null;
        target.blessedMarriage = false;
        if (spouse) { spouse.partnerId = null; spouse.blessedMarriage = false; }
        if (spouse) this.addMutualEnemy(target, spouse);
        target.love = clamp(target.love + 16, 0, 100);
        target.guestUntilDay = Math.max(target.guestUntilDay || 0, this.getTotalDays(w) + 20);
        if (w.stats) w.stats.stealLoverCount = (w.stats.stealLoverCount || 0) + 1;
        this.addReputation("demonic", 10);
        this.addReputation("allure", 10);
        if (this.adjustHeartDemon) this.adjustHeartDemon(6);
        this.addLog(
          "【挑撥離間 · 情斷和離】" + app.pLink(protag) + "巧設疑陣離間" + app.pLink(target) + "與" + (spouse ? app.pLink(spouse) : "其原配") + "，二人猜忌爆發當場撕毀道侶玉契徹底和離！" + app.pLink(target) + "轉而向你傾訴苦悶（好感 +16）！",
          { aboutProtag: true, highlight: "pink", personIds: spouse ? [0, target.id, spouse.id] : [0, target.id] }
        );
        this.addMemory({
          type: "milestone",
          title: "橫刀奪愛 · 拆散" + target.name + "良緣",
          subtitle: "巧計離間令其與原配徹底和離",
          paragraphs: ["幾封真假難辨的傳音玉簡與恰到好處的茶樓風語，終於點燃了" + target.name + "與" + (spouse ? spouse.name : "原配") + "之間埋藏已久的裂痕。道侶玉契碎裂當夜，" + target.name + "獨自叩響你的洞府石門，眼底滿是脆弱與對你的依賴。"],
          results: [target.name + " 恢復單身並前來洞府小住 20 日（好感 +16）", "魔威 +10 · 艷名 +10"],
          personIds: spouse ? [0, target.id, spouse.id] : [0, target.id]
        });
        this.checkAchievements();
        app.Audio.chime();
        this.emit("toast", "離間大計得手！" + target.name + " 已與原配和離恢復自由身！");
        this.emit("tick", w);
        return true;
      } else {
        target.love = Math.max(0, target.love - 24);
        this.addMutualEnemy(protag, target);
        if (spouse) this.addMutualEnemy(protag, spouse);
        this.addReputation("righteous", -15);
        if (this.adjustProtagWanted) this.adjustProtagWanted(16);
        this.addLog(
          "【離間敗露 · 雙雙反目】" + app.pLink(protag) + "挑撥" + app.pLink(target) + "與" + (spouse ? app.pLink(spouse) : "其道侶") + "的計謀被識破！兩人非但未裂反而同仇敵愾向你發難（清譽 -15、通緝 +16）！",
          { aboutProtag: true, highlight: "danger", personIds: spouse ? [0, target.id, spouse.id] : [0, target.id] }
        );
        app.Audio.alert();
        this.emit("toast", "離間計謀敗露！遭雙方識破結下血仇、通緝 +16！");
        this.emit("tick", w);
        return false;
      }
    },

    crashNpcWedding: function (targetId, spouseId) {
      var w = this.world;
      var protag = w && w.protagonist;
      var target = this.getPerson(targetId);
      if (!w || !protag || !target || !target.live || target.fly) return false;
      var spouse = spouseId ? this.getPerson(spouseId) : (target.partnerId ? this.getPerson(target.partnerId) : null);
      if (!spouse || !spouse.live || spouse.isProtagonist) {
        this.emit("toast", "對方並無可強搶的道侶或喜堂對象！");
        return false;
      }
      if (this.isProtagRestricted(w)) {
        this.emit("toast", "你自身尚處禁制困厄，無法強闖喜堂搶親！");
        return false;
      }
      if (this.isPostpartum(protag)) {
        this.emit("toast", "產後靜養保護期內暫不可動武強闖喜堂搶親！");
        return false;
      }
      if (target.age < 16 || (target.parents && target.parents.indexOf(0) !== -1)) {
        this.emit("toast", "不可對未成年人或親生子嗣行強闖搶親之舉！");
        return false;
      }
      if (this.isNpcAbducted(target) || target.isCauldron || this.isNpcAbducted(spouse) || spouse.isCauldron) {
        this.emit("toast", "對方目前身陷囚禁或爐鼎之中，並無喜堂可闖！");
        return false;
      }
      var dCfg = this.getDestinyConfig(w);
      var guardAtk = Math.round(spouse.atk * 1.15 * (dCfg.enemyAtkMult || 1.0));
      var winChance = clamp(0.24 + (protag.atk / Math.max(1, guardAtk)) * 0.48 + (target.love >= 70 ? 0.12 : 0), 0.12, 0.90);
      this.addMutualEnemy(protag, spouse);

      if (Math.random() < winChance) {
        target.partnerId = null;
        spouse.partnerId = null;
        spouse.atk = Math.max(1, Math.round(spouse.atk * 0.42));
        target.known = true;
        target.starred = true;
        target.guestUntilDay = Math.max(target.guestUntilDay || 0, this.getTotalDays(w) + 30);
        target.love = clamp(target.love + (target.love >= 55 ? 20 : 6), 0, 100);
        target.lust = clamp((target.lust || 0) + 18, 0, 100);
        if (w.stats) w.stats.stealLoverCount = (w.stats.stealLoverCount || 0) + 1;
        this.addReputation("demonic", 18);
        this.addReputation("allure", 16);
        this.addReputation("righteous", -14);
        if (this.adjustProtagWanted) this.adjustProtagWanted(18);
        this.addLog(
          "【大鬧喜堂 · 強勢搶親】" + app.pLink(protag) + "隻身破陣殺上" + app.pLink(spouse) + "洞府，當著滿堂賓客一劍震飛" + app.pLink(spouse) + "並強勢奪走" + app.pLink(target) + "回府同住三十日！全修真界一片嘩然（魔威 +18、艷名 +16、通緝 +18）！",
          { aboutProtag: true, highlight: "pink", personIds: [0, target.id, spouse.id] }
        );
        this.addMemory({
          type: "milestone",
          title: "大鬧婚典 · 搶走" + target.name,
          subtitle: "一劍震飛" + spouse.name + " · 轟動九州",
          paragraphs: ["紅綢飛舞的喜堂之上，你踏碎大門禁制硬撼正室" + spouse.name + "，在滿座宗門賓客的驚呼聲中將" + target.name + "一把橫抱入懷御劍遠去。無論旁人罵你狂徒還是艷羨你痴狂，今夜起" + target.name + "的命運已徹底與你綁在一處。"],
          results: ["成功強行解除 " + target.name + " 與 " + spouse.name + " 之道侶契約", target.name + " 已被帶回洞府小住 30 日（好感飆升）"],
          personIds: [0, target.id, spouse.id]
        });
        this.checkAchievements();
        app.Audio.chime();
        this.emit("toast", "大鬧喜堂搶親大捷！已強勢將 " + target.name + " 奪回洞府！");
        this.emit("tick", w);
        return true;
      } else {
        protag.atk = Math.max(1, Math.round(protag.atk * 0.45));
        protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 18);
        this.addReputation("righteous", -18);
        if (this.adjustProtagWanted) this.adjustProtagWanted(22);
        if (protag.pregnant) this.checkPrenatalRisk(protag, "大鬧喜堂搶親慘敗受創");
        if (Math.random() < 0.35 && !protag.fly) {
          this.captureProtagAsCauldron(spouse, "大鬧喜堂強搶 " + target.name + " 慘敗反遭原配生擒");
        } else {
          this.addLog(
            "【搶親慘敗 · 血濺喜堂】" + app.pLink(protag) + "強闖" + app.pLink(spouse) + "洞府欲搶走" + app.pLink(target) + "，卻遭對方與宗門護法聯手重創擊退（暗傷 18 日、通緝 +22）！",
            { aboutProtag: true, highlight: "danger", personIds: [0, target.id, spouse.id] }
          );
          app.Audio.alert();
          this.emit("toast", "搶親失敗遭重創擊退！添暗傷 18 日、通緝 +22！");
        }
        this.emit("tick", w);
        return false;
      }
    },

    triggerNpcWeddingEvent: function (p1, p2) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !p1 || !p2 || this.modalPaused || w.imprisonedBy !== null || w.cauldronMasterId !== null) return false;
      var fav = (p1.known && p1.love >= p2.love) ? p1 : p2;
      var other = (fav.id === p1.id) ? p2 : p1;
      if (!fav.known || fav.love < 40) return false;
      this.queueModal({
        type: "choices",
        title: "紅箋喜訊 · 熟人「" + fav.name + "」大婚在即！",
        body: "一紙描金喜帖送至你的洞府！與你相熟且情誼不淺的「" + fav.name + "」（好感 " + Math.floor(fav.love) + " · " + this.getSectJobText(fav) + "）竟與「" + other.name + "」（武力 " + app.formatNum(other.atk) + "）定下道侶大典，喜堂紅燭已燃！\n你決定如何應對？",
        choices: [
          {
            label: "殺上喜堂大鬧婚典 · 強勢搶走「" + fav.name + "」！",
            desc: "與對方新郎「" + other.name + "」正面交鋒——勝則震飛強敵帶回洞府並解鎖「橫刀奪愛」成就 · 敗則重傷通緝甚至反遭生擒！",
            onPick: function () { Engine.crashNpcWedding(fav.id, other.id); }
          },
          {
            label: "暗中遞去密箋撩撥試探，埋下日後半路截胡之機",
            desc: "不正面開戰，嘗試暗中動搖 " + fav.name + " 心防（仍有敗露結仇風險）",
            onPick: function () {
              Engine.consummateNpcMarriage(fav, other);
              Engine.seduceMarriedNpc(fav.id);
            }
          },
          {
            label: "大方隨禮 100 靈石登門賀喜，成全這段仙緣",
            desc: "清譽 +6 · 雙方好感 +5 · 成全後以仙門故交相待，不再觸發未婚前曖昧事件",
            onPick: function () {
              var gift = Math.min(w.money, 100);
              w.money -= gift;
              Engine.consummateNpcMarriage(fav, other);
              fav.blessedMarriage = true;
              other.blessedMarriage = true;
              fav.lust = Math.min(fav.lust || 0, 15);
              if (w.exLoverIds) w.exLoverIds = w.exLoverIds.filter(function (id) { return id !== fav.id && id !== other.id; });
              fav.love = clamp(fav.love + 5, 0, 100);
              other.known = true;
              other.love = clamp(other.love + 5, 0, 100);
              Engine.addReputation("righteous", 6);
              Engine.addLog("【隨禮賀喜 · 成全仙緣】" + app.pLink(protag) + "大方隨禮 " + gift + " 靈石祝賀" + app.pLink(fav) + "與" + app.pLink(other) + "喜結道侶（清譽 +6），自此雙方各守道侶本分、以仙門故交相待。", {
                aboutProtag: true, highlight: "gold", personIds: [0, fav.id, other.id]
              });
              app.Audio.chime();
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); }
      });
      return true;
    },

    runAutonomousWorldEvent: function (forceSubType) {
      var w = this.world;
      var protag = w.protagonist;
      var alive = [];
      for (var k in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
        var p = w.persons[k];
        if (p.live && !p.fly && !this.isNpcAbducted(p) && !p.isCauldron) alive.push(p);
      }
      if (alive.length < 4) return null;
      var a = pick(alive);
      var bPool = alive.filter(function (x) { return x.id !== a.id; });
      if (bPool.length === 0) return null;
      var b = pick(bPool);

      var an = app.pLink(a);
      var bn = app.pLink(b);
      var r = Math.random();

      // New v8 Autonomous Storyline A: Devoted Partner Seeks Rare Herb (情深尋藥)
      if (forceSubType === "seek_herb" || (!forceSubType && r < 0.055)) {
        var couples = alive.filter(function (x) { return x.partnerId !== null && x.partnerId !== 0; });
        if (couples.length > 0) {
          var dev = pick(couples);
          var mate = this.getPerson(dev.partnerId);
          if (mate && mate.live && !mate.fly && !this.isNpcAbducted(mate) && !mate.isCauldron) {
            mate.atk = this.getMaxAtk(mate, w);
            mate.lvupBonus += 6;
            dev.atk = Math.max(1, Math.round(dev.atk * 0.88));
            this.addLog("【情深尋藥】" + app.pLink(dev) + "冒險獨闖萬丈絕壁替道侶" + app.pLink(mate) + "採得一株續命雪蓮，令" + app.pLink(mate) + "元氣盡復、突破率 +6%！", {
              aboutProtag: dev.starred || mate.starred, highlight: (dev.starred || mate.starred) ? "pink" : null, personIds: [dev.id, mate.id]
            });
            return "seek_herb";
          }
        }
      }

      // New v8 Autonomous Storyline B: Sect Defection (叛宗改投)
      if (forceSubType === "defect_sect" || (!forceSubType && r >= 0.055 && r < 0.09)) {
        var defectors = alive.filter(function (x) {
          return x.job === 0 && x.fami !== 0 && x.fami !== 100 && x.masterId !== 0 && protag.masterId !== x.id && !x.specialType &&
            x.partnerId !== 0 && !x.isConsortOfProtag && !this.isBloodKin(protag, x) && x.age >= 18;
        }.bind(this));
        if (defectors.length > 0) {
          var df = pick(defectors);
          if (df.masterId !== null && df.masterId !== undefined) {
            var oldDefMst = this.getPerson(df.masterId);
            if (oldDefMst && oldDefMst.discipleIds) oldDefMst.discipleIds = oldDefMst.discipleIds.filter(function (id) { return id !== df.id; });
            df.masterId = null;
          }
          var oldSect = app.SECTS[df.fami] ? app.SECTS[df.fami].name : "原宗";
          var otherSects = app.SECT_LIST.filter(function (sid) { return sid !== df.fami && sid !== 0; });
          var newFami = pick(otherSects);
          df.fami = newFami;
          df.locFami = newFami;
          df.portraitKey = app.pickNpcPortrait(newFami, null, df.age, w).key;
          if (newFami === 20 && df.tags.indexOf(15) === -1) df.tags.push(15);
          this.addLog("【叛宗改投】" + app.pLink(df) + "因與" + oldSect + "理念不合，毅然脫離原門派改投「" + app.SECTS[newFami].name + "」另謀仙道！", {
            aboutProtag: df.starred, highlight: df.starred ? "danger" : null, personIds: [df.id]
          });
          return "defect_sect";
        }
      }

      // New v8 Autonomous Storyline C: Ancient Artifact Recognition / Self-Created Art (古寶認主)
      if (forceSubType === "artifact_bond" || (!forceSubType && r >= 0.09 && r < 0.13)) {
        var luckier = pick(alive.filter(function (x) { return x.age >= 16; }) || alive);
        if (luckier) {
          var eqFound = app.createRandomEquipment(clamp(luckier.levelL + 2, 2, 7));
          luckier.equipped[eqFound.slot] = eqFound;
          luckier.lvupBonus += 10;
          luckier.atk = this.getMaxAtk(luckier, w);
          this.addLog("【古寶認主】" + app.pLink(luckier) + "在荒古劍塚觸動禁制，竟獲" + app.EQUIP_GRADES[eqFound.grade].name + "法寶「" + eqFound.name + "」主動認主並悟得自創絕學（武力大漲、突破率 +10%）！", {
            aboutProtag: luckier.starred, highlight: luckier.starred ? "gold" : null, personIds: [luckier.id]
          });
          return "artifact_bond";
        }
      }

      // New v8 Autonomous Storyline D: Righteous Cultivators Squad Demon Crusade (群修除魔)
      if (forceSubType === "demon_crusade" || (!forceSubType && r >= 0.13 && r < 0.17)) {
        var rHeroes = alive.filter(function (x) { return (x.fami === 1 || x.fami === 4 || x.fami === 6) && x.age >= 18; });
        var demons = alive.filter(function (x) { return x.fami === 20 && x.age >= 18; });
        if (rHeroes.length >= 2 && demons.length > 0) {
          var h1 = pick(rHeroes);
          var h2 = pick(rHeroes.filter(function (x) { return x.id !== h1.id; }));
          var targetD = pick(demons);
          targetD.atk = Math.max(1, Math.round(targetD.atk * 0.45));
          h1.lvupBonus += 5; h2.lvupBonus += 5;
          this.addMutualEnemy(h1, targetD);
          this.addLog("【群修除魔】正道" + app.pLink(h1) + "與" + app.pLink(h2) + "聯手設陣伏擊魔域" + app.pLink(targetD) + "，將魔修重創逼退，二人聲威大震（突破 +5%）！", {
            aboutProtag: h1.starred || h2.starred || targetD.starred, personIds: [h1.id, h2.id, targetD.id]
          });
          return "demon_crusade";
        }
      }

      // New v8 Autonomous Storyline E: Love Triangle Duel (雙雄爭愛)
      if (forceSubType === "love_triangle" || (!forceSubType && r >= 0.17 && r < 0.21)) {
        var adults3 = alive.filter(function (x) { return x.age >= 18 && !x.specialType; });
        if (adults3.length >= 3) {
          var muse = pick(adults3);
          var suitors = adults3.filter(function (x) { return x.id !== muse.id && x.partnerId !== muse.id && !this.isBloodKin(muse, x); }.bind(this));
          if (suitors.length >= 2) {
            var s1 = pick(suitors);
            var s2 = pick(suitors.filter(function (x) { return x.id !== s1.id; }));
            this.addMutualEnemy(s1, s2);
            s1.atk = Math.max(1, Math.round(s1.atk * 0.85));
            s2.atk = Math.max(1, Math.round(s2.atk * 0.85));
            this.addLog("【雙雄爭愛】" + app.pLink(s1) + "與" + app.pLink(s2) + "皆傾慕於" + app.pLink(muse) + "，竟在山腳酒肆醋火中燒拔劍比試，雙雙掛彩結下情敵宿怨！", {
              aboutProtag: muse.starred || s1.starred || s2.starred, highlight: muse.starred ? "pink" : null, personIds: [muse.id, s1.id, s2.id]
            });
            return "love_triangle";
          }
        }
      }

      // 1. Autonomous NPC Master-Disciple Apprenticeship (名師收徒)
      if (r < 0.29) {
        var masters = alive.filter(function (x) { return x.levelL >= 2 && x.fami !== 9 && x.fami !== 100 && (x.discipleIds || []).length < 3 && !x.specialType; });
        if (masters.length > 0) {
          var mst = pick(masters);
          var juniors = alive.filter(function (x) {
            return x.id !== mst.id && x.fami === mst.fami && x.masterId === null && x.levelL < mst.levelL &&
              !x.specialType && x.partnerId !== mst.id && !this.isBloodKin(mst, x);
          }.bind(this));
          if (juniors.length > 0) {
            var disc = pick(juniors);
            disc.masterId = mst.id;
            if (!mst.discipleIds) mst.discipleIds = [];
            mst.discipleIds.push(disc.id);
            disc.lvupBonus += 4;
            this.addLog("【名師收徒】" + app.pLink(mst) + "見同門後輩" + app.pLink(disc) + "根骨出眾，正式收其為親傳弟子並傳授獨門心法。", {
              aboutProtag: mst.starred || disc.starred, personIds: [mst.id, disc.id]
            });
            return;
          }
        }
      }

      // 2. Autonomous NPC x NPC Dao-Partner Marriage (佳偶天成)
      if (r < 0.37) {
        var singles = alive.filter(function (x) { return x.partnerId === null && !x.isConsortOfProtag && x.age >= 18 && x.fami !== 6 && !x.specialType; });
        if (singles.length >= 2) {
          var p1 = pick(singles);
          var compat = singles.filter(function (x) {
            return x.id !== p1.id && this.areRolesNaturalPair(p1.role, x.role) && !this.isBloodKin(p1, x) &&
              (p1.enemyIds || []).indexOf(x.id) === -1 && p1.masterId !== x.id && x.masterId !== p1.id;
          }.bind(this));
          if (compat.length > 0) {
            var p2 = pick(compat);
            p1.partnerId = p2.id;
            p2.partnerId = p1.id;
            p1.lvupBonus += 5; p2.lvupBonus += 5;
            this.addLog("【佳偶天成】" + app.pLink(p1) + "與" + app.pLink(p2) + "歷經同遊歷練情投意合，於眾修見證下結為道侶！", {
              aboutProtag: p1.starred || p2.starred, highlight: (p1.starred || p2.starred) ? "pink" : null, personIds: [p1.id, p2.id]
            });
            var wedOpened = false;
            if ((p1.known && p1.love >= 40) || (p2.known && p2.love >= 40)) {
              wedOpened = this.triggerNpcWeddingEvent(p1, p2);
            }
            if (!wedOpened) {
              this.consummateNpcMarriage(p1, p2);
            }
            return;
          }
        }
      }

      // 3. Autonomous NPC Dao-Partner Divorce / Breakup (道侶決裂)
      if (r < 0.42) {
        var married = alive.filter(function (x) { return x.partnerId !== null && x.partnerId !== 0; });
        if (married.length > 0) {
          var spA = pick(married);
          var spB = this.getPerson(spA.partnerId);
          if (spB && spB.live && !spB.isProtagonist && !this.isNpcAbducted(spB) && !spB.isCauldron) {
            spA.partnerId = null;
            spB.partnerId = null;
            spA.blessedMarriage = false;
            spB.blessedMarriage = false;
            var becameFoes = Math.random() < 0.55;
            if (becameFoes) this.addMutualEnemy(spA, spB);
            this.addLog("【道侶決裂】" + app.pLink(spA) + "與" + app.pLink(spB) + "因道途理念分歧情斷義絕、正式和離" + (becameFoes ? "，雙方反目成仇！" : "。"), {
              aboutProtag: spA.starred || spB.starred, highlight: becameFoes ? "danger" : null, personIds: [spA.id, spB.id]
            });
            return;
          }
        }
      }

      // 4. Autonomous NPC Treasure Clash & New Enmity (秘境結仇)
      if (r < 0.49) {
        if (a.partnerId !== b.id && a.masterId !== b.id && b.masterId !== a.id && (a.enemyIds || []).indexOf(b.id) === -1) {
          this.addMutualEnemy(a, b);
          a.atk = Math.max(1, Math.round(a.atk * 0.84));
          b.atk = Math.max(1, Math.round(b.atk * 0.84));
          this.addLog("【秘境結仇】" + an + "與" + bn + "在上古遺蹟爭奪同一株千年靈藥大打出手，各自負傷並結下深仇！", {
            aboutProtag: a.starred || b.starred, highlight: (a.starred || b.starred) ? "danger" : null, personIds: [a.id, b.id]
          });
          return;
        }
      }

      // 5. Autonomous NPC Blood-Feud Duel (宿敵死鬥)
      if (r < 0.56) {
        var feudists = alive.filter(function (x) {
          return x.enemyIds && x.enemyIds.some(function (eid) { var e = this.getPerson(eid); return e && !e.isProtagonist && e.live && !e.fly && !this.isNpcAbducted(e) && !e.isCauldron; }.bind(this));
        }.bind(this));
        if (feudists.length > 0) {
          var f1 = pick(feudists);
          var livingFoes = f1.enemyIds.map(function (eid) { return this.getPerson(eid); }.bind(this))
            .filter(function (e) { return e && !e.isProtagonist && e.live && !e.fly && !this.isNpcAbducted(e) && !e.isCauldron; }.bind(this));
          if (livingFoes.length > 0) {
            var f2 = pick(livingFoes);
            var win = f1.atk >= f2.atk ? f1 : f2;
            var lose = win.id === f1.id ? f2 : f1;
            win.lvupBonus += 8;
            win.atk = Math.max(1, Math.round(win.atk * 0.82));
            if (Math.random() < 0.25 && !lose.starred) {
              lose.live = false;
              lose.atk = 0;
              this.removeMutualEnemy(win, lose);
              this.addLog("【宿敵死鬥】" + app.pLink(win) + "與宿敵" + app.pLink(lose) + "狹路相逢展開生死決戰，" + app.pLink(lose) + "力竭隕落，" + app.pLink(win) + "大仇得報突破率大增！", {
                aboutProtag: win.starred || lose.starred, highlight: "danger", personIds: [win.id, lose.id]
              });
              // Loser's partner swears blood-feud against winner
              if (lose.partnerId && lose.partnerId !== 0) {
                var widow = this.getPerson(lose.partnerId);
                if (widow && widow.live) this.addMutualEnemy(widow, win);
              }
              this.handleSectSuccession(lose);
            } else {
              lose.atk = Math.max(1, Math.round(lose.atk * 0.35));
              this.addLog("【仇敵交鋒】" + app.pLink(win) + "在雲海截殺宿敵" + app.pLink(lose) + "，將對方打成重傷逼退，實戰領悟突破率 +8%。", {
                aboutProtag: win.starred || lose.starred, personIds: [win.id, lose.id]
              });
            }
            return;
          }
        }
      }

      // 6. Autonomous Sect Promotion to Elder (宗門晉升 — formal sects only, exclude rogues & protagonist custom sect!)
      if (r < 0.61) {
        var promCands = alive.filter(function (x) { return x.job === 0 && x.levelL >= 3 && x.fami !== 9 && x.fami !== 100 && !x.specialType; });
        if (promCands.length > 0) {
          var pm = pick(promCands);
          pm.job = 1;
          this.addLog("【宗門晉升】" + app.pLink(pm) + "修為深厚、屢立奇功，獲宗門破格提拔為新任" + this.getSectJobText(pm) + "！", {
            aboutProtag: pm.starred, highlight: pm.starred ? "gold" : null, personIds: [pm.id]
          });
          return;
        }
      }

      // 7. Classic World Flavor (Epiphany / Awakening / Broken Engagement / Old Pendant / Fall to Demon + Bounty)
      if (r < 0.71) {
        var sub = Math.random();
        if (sub < 0.25) {
          a.lvupBonus += 8;
          this.addLog(an + "在秘境遊歷時偶食靈果頓悟，突破機率上升 8%。", { personIds: [a.id] });
        } else if (sub < 0.42 && a.linggen >= 5) {
          a.linggen = 1;
          a.lgElements = [pick(app.BASE_ELEMENTS)];
          if (a.tags.indexOf(7) === -1) a.tags.push(7);
          this.addLog(an + "誤入上古秘境在生死關頭覺醒血脈，蛻變為天靈根並成就「無垢靈體」！", { personIds: [a.id] });
        } else if (sub < 0.60 && a.tags.indexOf(14) === -1 && !a.partnerId && a.age < 80) {
          a.tags.push(14);
          a.lvupBonus += 35;
          this.addLog(an + "久未突破遭世族退婚，他冷笑怒言「三十年河東，三十年河西，莫欺少年窮」，心志激盪突破率大增！", { personIds: [a.id] });
        } else if (sub < 0.78) {
          if (a.pendantStage === 0) {
            a.pendantStage = 1;
            a.lvupBonus += 10;
            this.addLog(an + "遊歷拾獲一枚古舊玉墜，內中竟藏上古大能神識指點修行。", { personIds: [a.id] });
          } else if (a.pendantStage === 1) {
            a.pendantStage = 2;
            if (Math.random() < 0.55) {
              a.atk = Math.max(1, Math.round(a.atk * 0.6));
              a.lvupBonus += 20;
              this.addLog("玉墜內邪異神識企圖奪舍" + an + "，幸被其拼死反殺捏滅，大難不死反得機緣！", { personIds: [a.id] });
            } else {
              if (a.tags.indexOf(24) === -1) a.tags.push(24);
              this.addLog("玉墜邪魂突然發難，" + an + "毫無防備竟被上古老怪奪舍，性情自此大變。", { personIds: [a.id] });
            }
          }
        } else if (a.fami !== 20 && a.fami !== 100 && a.job < 3 && !a.specialType && a.partnerId !== 0 && !a.isConsortOfProtag && a.masterId !== 0 && protag.masterId !== a.id) {
          // Fall to Demon Path & Post Wanted Bounty!
          a.fami = 20;
          a.locFami = 20;
          a.job = 0;
          a.known = true;
          a.wantedBounty = 550 * (a.levelL + 1);
          if (a.tags.indexOf(15) === -1) a.tags.push(15);
          a.portraitKey = app.pickNpcPortrait(20, null, a.age, w).key;
          this.addLog("【魔道通緝】" + an + "難敵心魔吞噬墮入魔域，正氣盟已向天下發出 " + a.wantedBounty + " 靈石高額通緝令（可於人物頁追蹤並襲擊誅魔）！", {
            aboutProtag: true, highlight: "danger", personIds: [a.id]
          });
        }
        return;
      }

      // 8. Enemy Retaliation Ambush OR Weak Enemy Surrender Tribute (Long cooldowns & varied scenes so it never spams!)
      var curDayAuto = this.getTotalDays(w);
      if (!w.eventCooldowns) w.eventCooldowns = {};
      if (r < 0.79 && w.imprisonedBy === null && w.cauldronMasterId === null && !this.modalPaused &&
          curDayAuto >= (w.eventCooldowns.foeEncounter || 0) && Math.random() < 0.35) {
        var protagFoes = alive.filter(function (x) {
          return !x.isCauldron && !this.isNpcAbducted(x) &&
            ((x.enemyIds && x.enemyIds.indexOf(0) !== -1) || (protag.enemyIds && protag.enemyIds.indexOf(x.id) !== -1)) &&
            curDayAuto >= (x.ambushCooldownDay || 0);
        }.bind(this));
        if (protagFoes.length > 0) {
          var foe = pick(protagFoes);
          foe.known = true;
          foe.ambushCooldownDay = curDayAuto + 360;
          w.eventCooldowns.foeEncounter = curDayAuto + 180;
          var demonSurrenderFactor = (1.55 - this.getSectPerkVal(20, w) / 200);
          if (protag.atk >= foe.atk * demonSurrenderFactor) {
            // Weak enemy begs for mercy & offers tribute!
            var tribGold = 200 * (foe.levelL + 1);
            var tribDan = clamp(protag.levelL + 1, 1, 9);
            this.queueModal({
              type: "choices",
              dedupKey: "foe_vendetta_surrender",
              cooldownDays: 180,
              title: "宿敵服軟 · 登門求和",
              body: "聽聞你修為突飛猛進，昔日宿敵「" + foe.name + "」（" + this.getSectJobText(foe) + "）惴惴不安，竟親自捧著 " + tribGold + " 靈石與一枚「" + app.DANS[tribDan].name + "」登門叩首求和，懇請化解前嫌。",
              choices: [
                {
                  label: "收下賠禮，從此一筆勾銷化敵為友",
                  desc: "獲得 " + tribGold + " 靈石與「" + app.DANS[tribDan].name + "」· 消除雙方仇恨",
                  onPick: function () {
                    w.money += tribGold; w.dans[tribDan]++;
                    Engine.removeMutualEnemy(protag, foe);
                    foe.love = Math.max(foe.love, 25);
                    Engine.addLog("【化干戈為玉帛】宿敵" + app.pLink(foe) + "畏懼威勢登門獻上 " + tribGold + " 靈石與「" + app.DANS[tribDan].name + "」求和，" + app.pLink(protag) + "收禮後消除了彼此仇怨。", {
                      aboutProtag: true, highlight: "gold", personIds: [0, foe.id]
                    });
                  }
                },
                {
                  label: "冷笑拒絕求和，當場出手教訓！",
                  desc: "不接受求饒，直接展開襲擊決戰",
                  onPick: function () {
                    Engine.attackNpc(foe.id);
                  }
                }
              ],
              onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); }
            });
            return;
          } else if (foe.atk >= protag.atk * 0.72) {
            // Late-pregnancy & postpartum protection: defer hostile ambush cleanly!
            if (this.isLatePregnant(protag) || this.isPostpartum(protag)) {
              this.addLog("【孕產護峰】宿敵" + app.pLink(foe) + "原欲伺機來犯，卻被" + this.getProtagSectName(w) + "護山大陣與守候靈峰的親友氣勢逼退，待你孕產靜養圓滿後再作計較。", {
                aboutProtag: true, highlight: "pregnant", personIds: [0, foe.id]
              });
              return;
            }
            // Strong/equal enemy ambushes protagonist (4 varied scenes + peaceful settlement option!)
            var guardian = (protag.partnerId !== null ? this.getPerson(protag.partnerId) : null);
            if (!guardian || !guardian.live || guardian.fly || this.isNpcAbducted(guardian) || guardian.isCauldron || this.isPostpartum(guardian)) {
              var sps = [w.sword.spiritId, w.egg.petId].map(function (id) { return id ? this.getPerson(id) : null; }.bind(this))
                .filter(function (s) { return s && s.live && !(s.spiritRestDays && s.spiritRestDays > 0); });
              guardian = sps.length ? sps[0] : null;
            }
            var settleCost = 260 * (protag.levelL + 1);
            var ambChoices = [
              {
                label: "拔劍正面迎戰，趁勢反殺仇敵！",
                desc: "迎頭痛擊；若武力勝敵將直接進入勝者裁決",
                onPick: function () {
                  if (protag.atk >= foe.atk * 0.85) {
                    Engine.attackNpc(foe.id);
                  } else {
                    protag.atk = Math.max(1, Math.round(protag.atk * 0.62));
                    Engine.addLog("【宿敵截殺】" + app.pLink(protag) + "遭宿敵" + app.pLink(foe) + "伏擊，力戰不敵負傷遁逃！", {
                      aboutProtag: true, highlight: "danger", personIds: [0, foe.id]
                    });
                  }
                }
              },
              {
                label: "催動身法《步步生蓮》疾退避鋒",
                desc: "減少戰損，保全元氣（短期內對方不會再度尋釁）",
                onPick: function () {
                  protag.atk = Math.max(1, Math.round(protag.atk * 0.86));
                  Engine.addLog("【巧妙避敵】宿敵" + app.pLink(foe) + "埋伏襲來，" + app.pLink(protag) + "憑藉精妙身法擦傷脫身。", {
                    aboutProtag: true, highlight: "danger", personIds: [0, foe.id]
                  });
                }
              }
            ];
            if (w.money >= settleCost) {
              ambChoices.push({
                label: "奉上 " + settleCost + " 靈石了結宿怨（破財消災）",
                desc: "花費靈石徹底化解與 " + foe.name + " 的血仇，往後不再互相尋釁",
                onPick: function () {
                  w.money = Math.max(0, w.money - settleCost);
                  Engine.removeMutualEnemy(protag, foe);
                  foe.love = Math.max(foe.love, 10);
                  Engine.addLog("【破財消災】" + app.pLink(protag) + "奉上 " + settleCost + " 靈石與宿敵" + app.pLink(foe) + "當場了斷恩怨，從此井水不犯河水。", {
                    aboutProtag: true, highlight: "gold", personIds: [0, foe.id]
                  });
                }
              });
            }
            if (guardian) {
              ambChoices.push({
                label: "捏碎傳訊玉簡，召喚" + guardian.name + "聯手合擊！",
                desc: "與" + guardian.name + "聯手重創仇敵，並增進好感 +6",
                onPick: function () {
                  foe.atk = Math.max(1, Math.round(foe.atk * 0.30));
                  guardian.love = clamp(guardian.love + 6, 0, 100);
                  Engine.addLog("【攜手退敵】宿敵" + app.pLink(foe) + "半道截殺，關鍵時刻" + app.pLink(guardian) + "御空趕至與" + app.pLink(protag) + "合擊重創仇敵！", {
                    aboutProtag: true, highlight: "pink", personIds: [0, guardian.id, foe.id]
                  });
                }
              });
            }
            var ambushScenes = [
              "你外出採氣途經幽暗山谷時，宿敵「" + foe.name + "」（" + this.getSectJobText(foe) + " · 武力 " + app.formatNum(foe.atk) + "）忽自崖頂持兵殺出，誓要清算昔日血仇！（你當前武力：" + app.formatNum(protag.atk) + "）",
              "你在仙坊長街採買靈材之際，宿敵「" + foe.name + "」（" + this.getSectJobText(foe) + " · 武力 " + app.formatNum(foe.atk) + "）竟冷笑著橫劍攔住去路，言語滿是挑釁與殺機！（你當前武力：" + app.formatNum(protag.atk) + "）",
              "夜色如墨，一道凌厲飛劍忽自林梢破空而來！宿敵「" + foe.name + "」（" + this.getSectJobText(foe) + " · 武力 " + app.formatNum(foe.atk) + "）踏風現身，冷聲揚言今夜必取你性命！（你當前武力：" + app.formatNum(protag.atk) + "）",
              "你在臨江酒樓小憩時察覺茶氣異樣，抬眼便見宿敵「" + foe.name + "」（" + this.getSectJobText(foe) + " · 武力 " + app.formatNum(foe.atk) + "）已布下隔絕靈陣冷眼逼近！（你當前武力：" + app.formatNum(protag.atk) + "）"
            ];
            this.queueModal({
              type: "choices",
              dedupKey: "foe_vendetta_ambush",
              cooldownDays: 180,
              title: "血仇尋釁 · 宿敵伏擊",
              body: pick(ambushScenes),
              choices: ambChoices,
              onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); }
            });
            return;
          }
        }
      }

      // 9. Proactive Friendly NPC Actions toward Protagonist (Exclude abducted, cauldrons, resentful, blood kin & NPCs married to others!)
      if (r < 0.88) {
        var curDayNow = this.getTotalDays(w);
        var admirers = alive.filter(function (x) {
          return x.known && x.age >= 16 && x.love >= 35 && (x.enemyIds || []).indexOf(0) === -1 &&
            !x.specialType && !this.isBloodKin(protag, x) && !this.isMarriedToOther(x) && !x.blessedMarriage &&
            !this.isNpcAbducted(x) && !x.isCauldron && curDayNow >= (x.resentmentUntilDay || 0);
        }.bind(this));
        if (admirers.length > 0) {
          var adm = pick(admirers);
          // High love unmarried -> proactive proposal (respect rejection cooldown, liberty & role pair!)
          if (adm.love >= 85 && adm.partnerId === null && protag.partnerId === null &&
              this.areRolesNaturalPair(protag.role, adm.role) &&
              curDayNow >= (adm.proposalCooldownDay || 0) && !this.modalPaused && !this.isProtagRestricted(w) && Math.random() < 0.35) {
            this.triggerProposal(adm);
            return;
          }
          // Proactive visit to stay at Protagonist's Cave Abode for 15 days (only when protagonist is free & not already staying!)
          if (!this.isProtagRestricted(w) && !this.isAbodePermanentResident(adm, w) && !this.isAbodeGuest(adm, w) && adm.love >= 50 && Math.random() < 0.45) {
            adm.guestUntilDay = curDayNow + 14;
            adm.love = clamp(adm.love + 4, 0, 100);
            adm.lastContactDay = curDayNow;
            this.addLog("【傾心來訪 · 洞府小住】" + app.pLink(adm) + "思念" + app.pLink(protag) + "難耐，主動御劍前來" + this.getProtagSectName(w) + "洞府小住十五日（現已身處附近，好感 +4）！", {
              aboutProtag: true, highlight: "pink", personIds: [0, adm.id]
            });
            return;
          }
          // Proactive gift delivery!
          var giftRoll = randInt(0, 2);
          var giftTxt = "";
          if (giftRoll === 0) {
            var dh = clamp(protag.levelL, 0, 7);
            w.herbs[dh]++;
            giftTxt = "一株「" + app.HERBS[dh].name + "」";
          } else if (giftRoll === 1) {
            var gm = 110 * (protag.levelL + 1);
            w.money += gm;
            giftTxt = gm + " 靈石";
          } else {
            var dp2 = pick([0, 10, 11, 14]);
            w.dans[dp2]++;
            giftTxt = "一枚「" + app.DANS[dp2].name + "」";
          }
          adm.love = clamp(adm.love + 3, 0, 100);
          this.addLog("【飛鴿贈禮】" + app.pLink(adm) + "惦記" + app.pLink(protag) + "修行辛苦，主動遣靈鶴送來" + giftTxt + "與一封溫言書信（好感 +3）。", {
            aboutProtag: true, highlight: "pink", personIds: [0, adm.id]
          });
          return;
        }
      }

      // 10. Signature Drama Arcs (Amnesia / Stand-in Romance / Demon Raid / Harem / Neglected Lover)
      if (r < 0.91) {
        if (a.starred && !a.amnesia && a.love >= 65 && !this.isMarriedToOther(a) && !a.blessedMarriage && Math.random() < 0.25) {
          a.amnesia = true;
          a.amnesiaOldLove = a.love;
          a.love = 15;
          this.addLog(an + "在除魔之戰中身受重創，醒來後竟失去了過往記憶，望著" + app.pLink(protag) + "時神色陌生卻隱隱心悸。", {
            aboutProtag: true, highlight: "danger", personIds: [0, a.id]
          });
        } else if (a.amnesia) {
          a.amnesia = false;
          a.love = Math.max(a.love, a.amnesiaOldLove || 80);
          a.lust = clamp(a.lust + 15, 0, 100);
          this.addLog(an + "一日驟然恢復記憶，想起失憶時對" + app.pLink(protag) + "的冷淡痛悔不已，飛奔而來傾訴滿腔愛意！", {
            aboutProtag: true, highlight: "pink", personIds: [0, a.id]
          });
        } else if (a.partnerId !== null) {
          var dp = this.getPerson(a.partnerId);
          if (dp && !dp.live && !b.partnerId && b.id !== dp.id && b.age >= 18 &&
              !this.isNpcAbducted(a) && !a.isCauldron && !this.isNpcAbducted(b) && !b.isCauldron &&
              this.areRolesNaturalPair(a.role, b.role)) {
            if (Math.random() < 0.5) {
              a.partnerId = b.id; b.partnerId = a.id;
              this.consummateNpcMarriage(a, b);
              this.addLog(an + "發現" + bn + "有著一雙與亡侶" + app.pLink(dp) + "一模一樣的眼眸，悉心照料下終令" + bn + "動心，兩人結為道侶。", { personIds: [a.id, b.id] });
            } else {
              b.lvupBonus = Math.max(-20, b.lvupBonus - 5);
              this.addLog(bn + "原已被" + an + "的溫柔打動，卻意外得知自己只是亡侶" + app.pLink(dp) + "的替身，悲憤之下與其一刀兩斷！", { personIds: [a.id, b.id] });
            }
          }
        }
      } else if (r < 0.95 && protag.partnerId !== null && !this.isProtagRestricted(w) && !this.isLatePregnant(protag) && !this.isPostpartum(protag)) {
        var demonLovers = this.getStarredPersons().filter(function (x) {
          return x.fami === 20 && x.id !== protag.partnerId && x.live && !x.fly && x.love >= 65 && x.lust >= 75 &&
            !this.isMarriedToOther(x) && !x.blessedMarriage && !this.isNpcAbducted(x) && !x.isCauldron && !this.isBloodKin(protag, x);
        }.bind(this));
        var curPartner = this.getPerson(protag.partnerId);
        if (demonLovers.length > 0 && curPartner && curPartner.live && !this.isNpcAbducted(curPartner) && !curPartner.isCauldron) {
          var dLord = pick(demonLovers);
          if (curPartner.atk >= dLord.atk) {
            dLord.atk = Math.max(1, Math.round(dLord.atk * 0.65));
            this.addLog("【魔修搶親】魔域" + app.pLink(dLord) + "竟攜眾打上" + this.getProtagSectName(w) + "宣稱" + app.pLink(protag) + "是其道侶！幸得道侶" + app.pLink(curPartner) + "挺身力戰將魔修擊退。", {
              aboutProtag: true, highlight: "danger", personIds: [0, dLord.id, curPartner.id]
            });
          } else {
            curPartner.atk = Math.max(1, Math.round(curPartner.atk * 0.4));
            this.addLog("【魔修搶親】魔域" + app.pLink(dLord) + "攜眾打上山門擊傷" + app.pLink(curPartner) + "，將" + app.pLink(protag) + "強行擄回魔域洞府！", {
              aboutProtag: true, highlight: "danger", personIds: [0, dLord.id, curPartner.id]
            });
            this.triggerImprisonment(dLord);
          }
        }
      } else {
        // Harem interaction events OR neglected lover visit OR paper-crane letter
        var consorts = (protag.concubineIds || []).map(function (cid) { return this.getPerson(cid); }.bind(this))
          .filter(function (c) { return c && c.live && !c.fly && !this.isNpcAbducted(c) && !c.isCauldron; }.bind(this));
        var mainSpouse = protag.partnerId !== null ? this.getPerson(protag.partnerId) : null;
        if (mainSpouse && (this.isNpcAbducted(mainSpouse) || mainSpouse.isCauldron)) mainSpouse = null;
        if (!this.isProtagRestricted(w) && consorts.length > 0 && ((mainSpouse && mainSpouse.live) || consorts.length >= 2) && Math.random() < 0.45) {
          var pA = (mainSpouse && mainSpouse.live) ? mainSpouse : consorts[0];
          var pB = (mainSpouse && mainSpouse.live) ? pick(consorts) : consorts[1];
          if (protag.pregnant) {
            pA.love = clamp(pA.love + 3, 0, 100); pB.love = clamp(pB.love + 3, 0, 100);
            protag.exp = Math.min(this.getMaxExp(protag), protag.exp + 200);
            this.addLog("【後宮護胎】見" + app.pLink(protag) + "身懷有孕，" + app.pLink(pA) + "與側君" + app.pLink(pB) + "罕見放下醋意聯手輪班熬藥守夜，將你照料得無微不至！", {
              aboutProtag: true, highlight: "pregnant", personIds: [0, pA.id, pB.id]
            });
          } else if (Math.random() < 0.45 && !this.modalPaused && curDayAuto >= (w.eventCooldowns.haremSpontaneous || 0)) {
            w.eventCooldowns.haremSpontaneous = curDayAuto + 120;
            this.queueModal({
              type: "choices",
              title: "後宮修羅場 · 爭寵暗湧",
              body: "夜色微涼，" + pA.name + "（" + (pA.partnerId === 0 ? "正室道侶" : "側君") + "）與側君「" + pB.name + "」同時端著安神靈湯來到你的寢殿外，四目相接間隱隱飄起火藥味，兩人皆望向你等你發話。",
              choices: [
                {
                  label: (this.isPostpartum(protag) || this.isPostpartum(pA) || this.isPostpartum(pB)) ? "笑邀兩人一同入室圍爐品湯、擁被長談" : "笑邀兩人一同入帳共修，大被同眠",
                  desc: "兩人好感 +5 · 獨佔欲 +6 · 靈氣大增",
                  onPick: function () {
                    pA.love = clamp(pA.love + 5, 0, 100); pB.love = clamp(pB.love + 5, 0, 100);
                    pA.lust = clamp(pA.lust + 6, 0, 100); pB.lust = clamp(pB.lust + 6, 0, 100);
                    pA.sday = (pA.sday || 0) + 6; pB.sday = (pB.sday || 0) + 6;
                    protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.12));
                    var ppNight = Engine.isPostpartum(protag) || Engine.isPostpartum(pA) || Engine.isPostpartum(pB);
                    Engine.addLog(ppNight
                      ? ("【後宮溫情】因尚在產後靜養期，" + app.pLink(protag) + "笑著將" + app.pLink(pA) + "與" + app.pLink(pB) + "一併留於寢殿共品靈湯談笑至深夜，醋意盡消！")
                      : ("【後宮同歡】" + app.pLink(protag) + "豪氣將" + app.pLink(pA) + "與" + app.pLink(pB) + "一併拉入紅羅帳中共修一夜，三人靈息交織、荒唐卻又默契異常！"), {
                      aboutProtag: true, highlight: "pink", personIds: [0, pA.id, pB.id]
                    });
                  }
                },
                {
                  label: "先挽住 " + pA.name + " 入室，溫言安撫 " + pB.name + " 明夜再陪",
                  desc: pA.name + "好感 +8 · " + pB.name + "獨佔欲 +8",
                  onPick: function () {
                    pA.love = clamp(pA.love + 8, 0, 100); pB.lust = clamp(pB.lust + 8, 0, 100);
                    Engine.addLog(app.pLink(protag) + "今夜留宿" + app.pLink(pA) + "身側並溫聲許諾明夜補陪" + app.pLink(pB) + "，" + app.pLink(pA) + "唇角藏不住得意。", {
                      aboutProtag: true, highlight: "pink", personIds: [0, pA.id, pB.id]
                    });
                  }
                },
                {
                  label: "握住側君 " + pB.name + " 的手偏寵一回",
                  desc: pB.name + "好感 +9 · " + pA.name + "醋意 +10",
                  onPick: function () {
                    pB.love = clamp(pB.love + 9, 0, 100); pA.lust = clamp(pA.lust + 10, 0, 100);
                    Engine.addLog(app.pLink(protag) + "將側君" + app.pLink(pB) + "接入寢殿溫存，" + app.pLink(pA) + "望著緊閉的殿門眼底翻湧起濃濃醋意。", {
                      aboutProtag: true, highlight: "pink", personIds: [0, pA.id, pB.id]
                    });
                  }
                }
              ],
              onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.heart(); }
            });
          } else {
            this.addLog("【後宮爭寵】" + app.pLink(pA) + "與側君" + app.pLink(pB) + "在靈峰庭院碰面，兩人暗暗較勁各自送上精心烹製的靈膳，令" + app.pLink(protag) + "左右為難卻又倍感甜蜜。", {
              aboutProtag: true, highlight: "pink", personIds: [0, pA.id, pB.id]
            });
          }
          return;
        }
        var totalDaysNow = this.getTotalDays(w);
        // Exclude married Dao Partner (partnerId === 0), Consorts, permanent Abode residents, blood kin, abducted, cauldrons & resentful NPCs!
        var neglected = this.getStarredPersons().filter(function (x) {
          return x.live && !x.fly && x.age >= 16 && x.love >= 65 && (totalDaysNow - (x.lastContactDay || 0)) >= 45 &&
            x.partnerId !== 0 && !x.isConsortOfProtag && !this.isAbodePermanentResident(x, w) &&
            !x.specialType && !this.isBloodKin(protag, x) && !this.isMarriedToOther(x) && !x.blessedMarriage &&
            !this.isNpcAbducted(x) && !x.isCauldron &&
            totalDaysNow >= (x.neglectCooldownDay || 0) && totalDaysNow >= (x.resentmentUntilDay || 0);
        }.bind(this));
        if (neglected.length > 0 && !this.isProtagRestricted(w) && !this.modalPaused && Math.random() < 0.35) {
          var vis = pick(neglected);
          vis.lastContactDay = totalDaysNow;
          vis.neglectCooldownDay = totalDaysNow + 120;
          var callV = (vis.nicknameForProtag && vis.nicknameForProtag.trim()) ? vis.nicknameForProtag.trim() : protag.name;
          this.queueModal({
            type: "choices",
            title: "主動登門 · " + vis.name + "的怨念",
            body: "夜風微涼，院門外忽傳來輕叩。開門一看，竟是許久未見的「" + vis.name + "」提著親手溫好的靈釀立於燈影下，眼尾微微泛紅地盯著你低聲開口：「" + callV + "，你這陣子可是把我忘在腦後了？」",
            choices: [
              {
                label: "笑著牽他進屋擁入懷中，吻去他眼底委屈",
                desc: "好感 +8 · 獨佔欲 +5 · 小住洞府 15 日",
                onPick: function () {
                  vis.love = clamp(vis.love + 8, 0, 100);
                  vis.lust = clamp(vis.lust + 5, 0, 100);
                  vis.guestUntilDay = Math.max(vis.guestUntilDay || 0, totalDaysNow + 14);
                  Engine.addLog("【主動登門】" + app.pLink(vis) + "久未見你主動上門尋人，被" + app.pLink(protag) + "一記深吻哄得耳根透紅並順勢留下小住十五日。", {
                    aboutProtag: true, highlight: "pink", personIds: [0, vis.id]
                  });
                }
              },
              {
                label: "接過靈釀邀他共飲長談，補償陪伴半夜",
                desc: "好感 +6 · 靈氣微增",
                onPick: function () {
                  vis.love = clamp(vis.love + 6, 0, 100);
                  protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + 240);
                  Engine.addLog("【月下補陪】" + app.pLink(protag) + "與登門的" + app.pLink(vis) + "對酌靈釀促膝長談至深夜，情分重歸如初。", {
                    aboutProtag: true, highlight: "pink", personIds: [0, vis.id]
                  });
                }
              },
              {
                label: "輕歎最近修煉繁忙，笑著答應明日帶他出遊",
                desc: "好感 +3 · 獨佔欲 +8",
                onPick: function () {
                  vis.love = clamp(vis.love + 3, 0, 100);
                  vis.lust = clamp(vis.lust + 8, 0, 100);
                  Engine.addLog(app.pLink(vis) + "雖應下明日之約，離去前卻扣住你的手腕低語下次絕不會再輕易放你忙碌。", {
                    aboutProtag: true, personIds: [0, vis.id]
                  });
                }
              }
            ],
            onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.heart(); }
          });
          return;
        }
        var starred = this.getStarredPersons().filter(function (x) {
          return x.live && !x.fly && x.love >= 40 && !this.isMarriedToOther(x) && !x.blessedMarriage && !this.isNpcAbducted(x) && !x.isCauldron;
        }.bind(this));
        if (starred.length > 0 && Math.random() < 0.55) {
          var writer = pick(starred);
          var letters = [
            "放飛紙鳶傳信給" + app.pLink(protag) + "，滿紙墨跡皆寫著思念二字",
            "寄來一枚留影珠，裡頭錄著他遊歷時偶見的絕美雲海霞光",
            "托人送來一封書信並夾著一枚壓乾小花，附言說花香能助安眠",
            "寄來幾包親手烤製的靈獸肉乾，叮囑練功時莫要餓著"
          ];
          this.addLog(app.pLink(writer) + pick(letters) + "。", { aboutProtag: true, personIds: [0, writer.id] });
        } else {
          // 4 extra living-world autonomous storylines!
          var wSub = randInt(0, 3);
          if (wSub === 0) {
            a.exp = Math.min(this.getMaxExp(a), a.exp + Math.round(this.getMaxExp(a) * 0.14));
            b.exp = Math.min(this.getMaxExp(b), b.exp + Math.round(this.getMaxExp(b) * 0.14));
            this.addLog("【聯手探寶】" + an + "與" + bn + "於古秘境放下宗門隔閡聯手破陣，各獲古修傳承修為精進！", { personIds: [a.id, b.id] });
          } else if (wSub === 1) {
            var winner = a.atk >= b.atk ? a : b;
            var loser = winner.id === a.id ? b : a;
            winner.lvupBonus += 6;
            this.addLog("【天驕擂台賭約】" + app.pLink(winner) + "在雲江擂台擊敗" + app.pLink(loser) + "贏下百塊上品靈石賭注，名動九州（突破率 +6%）！", { personIds: [a.id, b.id] });
          } else if (wSub === 2) {
            a.lvupBonus += 5;
            this.addLog("【丹道論會】藥王谷大能於百草峰公開開爐煉丹，" + an + "旁聽丹火奧妙大有所悟！", { personIds: [a.id] });
          } else {
            a.atk = Math.round(a.atk * 1.06);
            this.addLog("【血脈覺醒】傳聞" + an + "閉關沖破血脈桎梏，周身靈壓暴漲一截，引得各方仙門側目。", { personIds: [a.id] });
          }
        }
      }
    },

    runMonthlyWorldDynamics: function () {
      var w = this.world;
      // Autonomous NPC couples engage in intimacy -> 15% chance for receiving male to conceive!
      var visited = {};
      for (var k in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
        var a = w.persons[k];
        if (!a.live || a.fly || !a.partnerId || a.partnerId === 0 || visited[a.id]) continue;
        if (this.isNpcAbducted(a) || a.isCauldron || this.isPostpartum(a)) continue;
        var b = this.getPerson(a.partnerId);
        if (!b || !b.live || b.fly || this.isNpcAbducted(b) || b.isCauldron || this.isPostpartum(b)) continue;
        visited[a.id] = true;
        visited[b.id] = true;

        // Limit total world population growth gracefully (~165 alive cap)
        if (Object.keys(w.persons).length > 165) continue;

        if (Math.random() < 0.25) {
          this.consummateNpcMarriage(a, b);
          var pos = this.resolveTopBottom(a, b);
          this.breakRearVirginity(pos.top, pos.bottom, true);
          this.checkCreampiePregnancy(pos.top, pos.bottom, true, false);
        }
      }
      // Dynamic monthly NPC roaming across the 10 sects
      var curDayM = this.getTotalDays(w);
      var roamPool = [];
      for (var rk in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, rk)) continue;
        var rp = w.persons[rk];
        if (!rp.live || rp.fly || rp.age < 16 || rp.specialType || rp.partnerId === 0 || rp.isConsortOfProtag ||
            rp.isCauldron || this.isNpcAbducted(rp) || this.isAbodePermanentResident(rp, w)) continue;
        if (rp.guestUntilDay && rp.guestUntilDay >= curDayM) continue;
        roamPool.push(rp);
      }
      var roamCount = Math.min(roamPool.length, randInt(6, 10));
      for (var ri = 0; ri < roamCount; ri++) {
        var rNpc = pick(roamPool);
        rNpc.locFami = Math.random() < 0.5 ? pick(app.SECT_LIST) : rNpc.fami;
      }

      // Monthly inter-sect diplomacy shifts (~35% chance)
      if (Math.random() < 0.35) {
        this.evolveSectDiplomacy();
      }

      // Monthly family heir independent life events (~45% chance)
      if (Math.random() < 0.45) {
        this.runFamilyHeirEvents();
      }

      // Monthly interactive Jade Slip correspondence (~78% chance)
      if (Math.random() < 0.78) {
        this.generateJadeSlip();
      }
      // Monthly Harem Harmony & Drama event (scaled by Destiny Mode & World Rule eventFreq!)
      var evFreq = (w.worldRules && w.worldRules.eventFreq !== undefined) ? w.worldRules.eventFreq : 1.0;
      var hdMult = (this.getDestinyConfig(w).haremDramaMult !== undefined ? this.getDestinyConfig(w).haremDramaMult : 1.0) * evFreq;
      if (!this.isProtagRestricted(w) && (w.haremHarmony || 50) <= 25 && hdMult > 0 && Math.random() < Math.min(0.95, 0.55 * evFreq)) {
        this.checkHaremCollapse();
      } else if (!this.isProtagRestricted(w) && hdMult > 0 && Math.random() < Math.min(0.92, 0.45 * hdMult) && !this.modalPaused) {
        this.triggerHaremDrama(false);
      }
      // Monthly Cauldron Rebellion / Sect Rescue Raid & Mountain-Gate Visitor arrival
      this.checkCauldronRebellionAndRaid();
      if (!w.pendingVisitor && Math.random() < Math.min(0.90, 0.50 * evFreq)) {
        this.rollGateVisitor();
      }
      // v15 Monthly Pulse: Heart Demon Trial, Kyushu Wanted Ambush, Custom Sect Raid & Adult-Child Independent Events
      if ((w.heartDemon || 0) >= 55 && Math.random() < Math.min(0.90, 0.45 * evFreq)) {
        this.triggerHeartDemonTrial(false);
      } else if (((w.protagWanted || 0) >= 40 || ((w.reputation.demonic || 0) >= 55 && (w.reputation.righteous || 0) < 15)) && Math.random() < Math.min(0.88, 0.40 * evFreq)) {
        this.triggerWantedAmbush(false);
      } else if (w.customSectName && w.protagonist.fami === 100 && Math.random() < Math.min(0.75, 0.25 * evFreq)) {
        this.triggerCustomSectRaid(false);
      } else if (Math.random() < Math.min(0.80, 0.36 * evFreq)) {
        this.triggerAdultChildEvent(false);
      }
      // v17 Monthly Pulse: Ex-Lover Reunion/Confrontation & Abode Spirit-Child Auto-Steward
      if (w.abode && w.abode.autoStipend && (w.abode.spiritVeinLv || 1) >= 2 && !this.isProtagRestricted(w)) {
        var curMAuto = w.year * 12 + w.month;
        if (w.lastStipendMonth !== curMAuto && w.protagonist.fami !== 9) {
          this.claimSectStipend();
        }
        if (w.customSectName && w.protagonist.fami === 100 && w.lastCustomTributeMonth !== curMAuto) {
          this.collectCustomSectTribute();
        }
      }
      if (!this.isProtagRestricted(w) && (w.exLoverIds || []).length > 0 && Math.random() < 0.30 && !this.modalPaused) {
        this.triggerExLoverEvent(false);
      }
      // v29/v30 Monthly Pulse: Active/Graduated Disciple Tribute, Miaoyin Art Heart-Demon Cleansing & Gen-2+ Legacy Foe
      if ((w.learnedSectArts || []).indexOf("art_miaoyin") !== -1 && (w.heartDemon || 0) > 0) {
        this.adjustHeartDemon(-3);
      }
      this.runMonthlyDisciplePulse();
      if (!this.isProtagRestricted(w) && w.protagonist.masterId !== null && w.protagonist.masterId !== undefined && !this.modalPaused && Math.random() < 0.18) {
        var fCandsAuto = this.getMasterFellowDisciples(w.protagonist, w).filter(function (x) {
          return !this.isNpcAbducted(x) && !x.isCauldron && !this.isBloodKin(w.protagonist, x);
        }.bind(this));
        if (fCandsAuto.length > 0 && w.lastFellowActMonth !== (w.year * 12 + w.month)) {
          this.interactFellowDisciple();
        }
      }
      if ((w.generation || 1) >= 2 && (w.inheritedFoeIds || []).length > 0 && Math.random() < 0.25 && !this.modalPaused) {
        this.triggerLegacyFoeEvent(false);
      }
      this.syncSeenPortraits(w);

      // Monthly sect-wide relationship pulse & v34 Big-World Grand Events so the world visibly evolves every month even if idle
      this.runAutonomousWorldEvent();
      if (Math.random() < 0.50) {
        this.triggerWorldGrandEvent(false);
      }
      this.compileMonthlyGazette(false);
      this.evaluateAndUnlockEndings();
    },

    // v34: 8 Living-World Grand Xianxia Events (featured in Gazette & directly shifting sects/NPCs)
    triggerWorldGrandEvent: function (force) {
      var w = this.world;
      if (!w || !w.protagonist) return null;
      var curM = w.year * 12 + w.month;
      if (!force && (w.lastWorldGrandEventMonth === curM || curM - (w.lastWorldGrandEventMonth || -99) < 2)) return null;
      w.lastWorldGrandEventMonth = curM;
      var alive = this.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && !x.fly && !x.specialType && !x.isCauldron && !this.isNpcAbducted(x); }.bind(this));
      var kind = randInt(0, 7);
      var msg = "";
      var pids = [];
      if (kind === 0 && alive.length >= 2) {
        var top2 = alive.slice().sort(function (a, b) { return b.atk - a.atk; }).slice(0, 6);
        var a0 = pick(top2);
        var b0 = top2.find(function (x) { return x.id !== a0.id && x.fami !== a0.fami; }) || top2[1];
        if (a0 && b0) {
          var winner = a0.atk >= b0.atk ? a0 : b0;
          var loser = winner.id === a0.id ? b0 : a0;
          winner.exp = Math.min(this.getMaxExp(winner), winner.exp + Math.round(this.getMaxExp(winner) * 0.25));
          loser.atk = Math.max(10, Math.round(loser.atk * 0.85));
          msg = "【九州大世風雲 · 天驕約戰擂台】" + app.pLink(a0) + "與" + app.pLink(b0) + "於玉京天驕台公開激戰百招，最終" + app.pLink(winner) + "技高一籌險勝奪魁，名動十宗！";
          pids = [a0.id, b0.id];
        }
      } else if (kind === 1) {
        var swordM = alive.filter(function (x) { return x.fami === 4; });
        for (var si = 0; si < swordM.length; si++) swordM[si].exp = Math.min(this.getMaxExp(swordM[si]), swordM[si].exp + Math.round(this.getMaxExp(swordM[si]) * 0.18));
        msg = "【九州大世風雲 · 上古劍塚劍鳴】萬劍山深處萬載古劍齊鳴三日不絕，引動九霄劍雲，萬劍山門下諸修皆獲劍意頓悟！";
      } else if (kind === 2) {
        var ywM = alive.filter(function (x) { return x.fami === 2; });
        for (var yi = 0; yi < ywM.length; yi++) ywM[yi].exp = Math.min(this.getMaxExp(ywM[yi]), ywM[yi].exp + Math.round(this.getMaxExp(ywM[yi]) * 0.18));
        msg = "【九州大世風雲 · 丹盟百草品鑑】藥王谷開爐煉出九紋長生聖丹，丹香飄徹百里，四方醫修雲集品鑑並修為大進！";
      } else if (kind === 3) {
        var demM = alive.filter(function (x) { return x.fami === 20; });
        var demBoss = demM.length ? pick(demM) : null;
        if (demBoss) demBoss.lvupBonus = (demBoss.lvupBonus || 0) + 6;
        msg = "【九州大世風雲 · 魔域血祭異象】血海魔域上空浮現遠古魔神虛影，" + (demBoss ? app.pLink(demBoss) : "魔道巨擘") + "趁機汲取煞潮，正道三宗已緊急點亮護山大陣！";
        if (demBoss) pids = [demBoss.id];
      } else if (kind === 4) {
        var luckyNpcs = alive.slice(0, 4);
        for (var li = 0; li < luckyNpcs.length; li++) luckyNpcs[li].exp = Math.min(this.getMaxExp(luckyNpcs[li]), luckyNpcs[li].exp + Math.round(this.getMaxExp(luckyNpcs[li]) * 0.22));
        msg = "【九州大世風雲 · 上古洞天裂縫】南荒天幕撕開靈氣裂縫，數座太古仙府殘跡顯露人間，各宗精英蜂擁入內爭搶失傳機緣！";
      } else if (kind === 5) {
        var yaoM = alive.filter(function (x) { return x.fami === 7; });
        var yaoKing = yaoM.length ? pick(yaoM) : null;
        if (yaoKing) yaoKing.atk = Math.round(this.getMaxAtk(yaoKing, w));
        msg = "【九州大世風雲 · 萬妖獸王爭霸】十萬大山深處妖威撼動群峰，" + (yaoKing ? app.pLink(yaoKing) : "太古妖王") + "一戰鎮壓諸族，妖域邊境靈礦隨之異動！";
        if (yaoKing) pids = [yaoKing.id];
      } else if (kind === 6) {
        var wantedOne = alive.find(function (x) { return (x.wantedBounty || 0) > 0; });
        if (wantedOne) {
          wantedOne.atk = Math.max(10, Math.round(wantedOne.atk * 0.80));
          msg = "【九州大世風雲 · 仙門聯合追殺】正氣盟聯手多宗圍剿通緝魔修" + app.pLink(wantedOne) + "，對方雖浴血殺出重圍卻也元氣受創！";
          pids = [wantedOne.id];
        } else {
          msg = "【九州大世風雲 · 地下黑市萬年靈髓】九州地下黑市驚現一滴萬年靈髓流拍暗戰，數大世家暗衛在城外展開無聲較量！";
        }
      } else {
        msg = "【九州大世風雲 · 天機星象異動】天機閣觀星台一夜之間紫微大盛，閣主斷言近歲必有逆天絕世奇才橫空出世改寫仙途格局！";
      }
      if (msg) {
        this.addLog(msg, { aboutProtag: false, highlight: "gold", personIds: pids });
      }
      return msg;
    },

    // v34: Multi-Act Webnovel Story Arcs (宿命連環卷 — 2 Epic 3-Act Cultivation Chains!)
    STORY_ARC_META: {
      immortalPalace: {
        id: "immortalPalace",
        title: "宿命連環卷 · 太古仙府三鑰奪寶卷",
        acts: [
          { stage: 0, name: "第一幕 · 殘圖初現與青銅仙鑰", minL: 0, desc: "坊市流出一張指向太古仙府的殘圖與青銅鑰匙線索，需搶在群雄反應前鎖定先機並結盟同行者。" },
          { stage: 1, name: "第二幕 · 萬宗雲集血戰仙府外門", minL: 1, desc: "仙府霞光衝破九霄，正魔諸宗湧至外門爭鋒，抉擇正面血戰、借刀殺人或攜盟友抄密道潛入。" },
          { stage: 2, name: "第三幕終章 · 仙宮核心傳承與暖池秘閣", minL: 2, desc: "直抵太古仙尊主殿！獨吞天階通靈重寶、與同行知己於暖池雙修締結生死仙緣，或拓圖揚名天下。" }
        ]
      },
      remnantSoul: {
        id: "remnantSoul",
        title: "宿命連環卷 · 古玉殘魂重塑道身卷",
        acts: [
          { stage: 0, name: "第一幕 · 古玉甦醒太古劍尊殘魂", minL: 0, desc: "古玉中沉睡萬年的絕世古尊殘魂向你託付重塑肉身大願，並先授一篇失傳引靈殘訣作為謝禮。" },
          { stage: 1, name: "第二幕 · 陰陽靈谷智奪九轉生骨蓮", minL: 1, desc: "重塑肉身須得「九轉生骨蓮」作引，可斬守蓮妖王、向藥王谷秘換，或以純陽真元溫養玉魂。" },
          { stage: 2, name: "第三幕終章 · 九色雷散古尊化形歸來", minL: 2, desc: "重塑蓮台大成！昔年絕世美男古尊踏出雷雲重臨人間（新增專屬高階絕世角色，可結知己或道侶）！" }
        ]
      }
    },

    advanceStoryArc: function (arcId) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || protag.fly) return false;
      if (this.isProtagRestricted(w)) {
        this.emit("toast", this.getProtagRestrictedMsg("推進宿命連環卷奇遇", w));
        return false;
      }
      if (!w.storyArcs) {
        w.storyArcs = {
          immortalPalace: { stage: 0, done: false, allyId: null },
          remnantSoul: { stage: 0, done: false, spiritNpcId: null }
        };
      }
      var st = w.storyArcs[arcId];
      var meta = this.STORY_ARC_META[arcId];
      if (!st || !meta) return false;
      if (st.done || st.stage >= 3) {
        this.emit("toast", "《" + meta.title + "》全三幕已圓滿完結！");
        return false;
      }
      var actMeta = meta.acts[st.stage];
      if (protag.levelL < actMeta.minL) {
        this.emit("toast", "推進「" + actMeta.name + "」需修為達「" + app.REALMS[actMeta.minL].name + "」以上！");
        return false;
      }
      var pn = app.pLink(protag);
      var curDay = this.getTotalDays(w);

      if (arcId === "immortalPalace") {
        var ally = st.allyId ? this.getPerson(st.allyId) : null;
        if (!ally || !ally.live || ally.fly || this.isNpcAbducted(ally) || ally.isCauldron) {
          var aPool = this.getAllPersons().filter(function (x) {
            return !x.isProtagonist && x.live && !x.fly && x.age >= 16 && !x.specialType &&
              !this.isNpcAbducted(x) && !x.isCauldron && !this.isBloodKin(protag, x) &&
              !this.isMarriedToOther(x) && !x.blessedMarriage && !(x.enemyIds && x.enemyIds.indexOf(0) !== -1);
          }.bind(this));
          ally = aPool.length ? pick(aPool) : null;
          if (ally) st.allyId = ally.id;
        }
        var aName = ally ? ally.name : "神秘劍修同道";
        if (st.stage === 0) {
          this.queueModal({
            type: "choices",
            title: meta.title + " · 第一幕",
            body: "你在九州暗市截獲半張太古仙府殘圖，圖中指向三把青銅仙鑰之一正藏在雲荒廢墟。同在查訪仙府的" + aName + "恰巧尋來，邀你合作探鑰！你將如何開啟這場仙府奪寶卷？",
            choices: [
              {
                label: "與 " + aName + " 擊掌結盟，聯手破陣奪取首枚青銅仙鑰",
                desc: "穩妥開局：結識盟友並好感 +22 · 靈石 +450 · 解鎖第二幕",
                onPick: function () {
                  st.stage = 1;
                  w.money += 450;
                  if (ally) { ally.known = true; ally.love = clamp(ally.love + 22, 0, 100); ally.lastContactDay = curDay; }
                  Engine.addLog("【太古仙府卷 · 第一幕】" + pn + "與" + (ally ? app.pLink(ally) : aName) + "聯手破開廢墟古陣奪得首枚青銅仙鑰（好感 +22、靈石 +450）！", {
                    aboutProtag: true, highlight: "gold", personIds: ally ? [0, ally.id] : [0]
                  });
                }
              },
              {
                label: "以 300 靈石向黑市鬼手暗購仙鑰拓印，獨占先機",
                desc: "耗 300 靈石 · 獲器魂石 +4 · 突破率 +4% · 解鎖第二幕",
                onPick: function () {
                  st.stage = 1;
                  w.money = Math.max(0, w.money - 300);
                  w.spiritDust = (w.spiritDust || 0) + 4;
                  protag.lvupBonus = (protag.lvupBonus || 0) + 4;
                  Engine.addLog("【太古仙府卷 · 第一幕】" + pn + "暗購拓印秘鑰搶得太古仙府先機（器魂石 +4、突破率 +4%）！", {
                    aboutProtag: true, highlight: "gold", personIds: [0]
                  });
                }
              },
              {
                label: "搶先獨闖外圍血陣硬奪青銅仙鑰",
                desc: "獲修為 +12% · 魔威 +8 · 些微消耗氣血 · 解鎖第二幕",
                onPick: function () {
                  st.stage = 1;
                  protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.12));
                  protag.atk = Math.max(1, Math.round(protag.atk * 0.88));
                  Engine.addReputation("demonic", 8);
                  Engine.addLog("【太古仙府卷 · 第一幕】" + pn + "隻身強破廢墟血陣硬奪青銅仙鑰，修為精進 12%！", {
                    aboutProtag: true, highlight: "gold", personIds: [0]
                  });
                }
              }
            ],
            onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
          });
          return true;
        }
        if (st.stage === 1) {
          this.queueModal({
            type: "choices",
            title: meta.title + " · 第二幕",
            body: "萬丈金霞衝破雲海，太古仙府大門終於開啟！各大仙門與魔道高手在石階前殺作一團，你與" + aName + "手持青銅仙鑰逼近仙宮核心門戶，該如何突圍？",
            choices: [
              {
                label: "攜 " + aName + " 催動仙鑰開啟側翼隱秘傳送陣直入內殿！",
                desc: "默契升溫：好感 +20 · 器魂石 +5 · 修為 +14% · 解鎖終章",
                onPick: function () {
                  st.stage = 2;
                  w.spiritDust = (w.spiritDust || 0) + 5;
                  protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.14));
                  if (ally) { ally.known = true; ally.love = clamp(ally.love + 20, 0, 100); ally.lastContactDay = curDay; }
                  Engine.addLog("【太古仙府卷 · 第二幕】" + pn + "與" + (ally ? app.pLink(ally) : aName) + "巧妙避開正面混戰，循密陣搶先一步跨入仙宮內殿！", {
                    aboutProtag: true, highlight: "gold", personIds: ally ? [0, ally.id] : [0]
                  });
                }
              },
              {
                label: "正面仗劍血戰奪取他派修士的第二枚仙鑰！",
                desc: "高風險暴利：靈石 +1100 · 高階法寶 ×1 · 魔威 +10（微損氣血）· 解鎖終章",
                onPick: function () {
                  st.stage = 2;
                  w.money += 1100;
                  w.equips.push(app.createRandomEquipment(clamp(protag.levelL + 2, 4, 7)));
                  protag.atk = Math.max(1, Math.round(protag.atk * 0.80));
                  Engine.addReputation("demonic", 10);
                  Engine.addLog("【太古仙府卷 · 第二幕】" + pn + "力壓群雄血奪第二枚仙鑰，斬獲海量靈石與高階法寶！", {
                    aboutProtag: true, highlight: "gold", personIds: [0]
                  });
                }
              },
              {
                label: "聯手正道同門佈陣共禦魔宗，贏得九州敬重",
                desc: "清譽 +18 · 突破率 +6% · 靈石 +600 · 解鎖終章",
                onPick: function () {
                  st.stage = 2;
                  Engine.addReputation("righteous", 18);
                  protag.lvupBonus = (protag.lvupBonus || 0) + 6;
                  w.money += 600;
                  Engine.addLog("【太古仙府卷 · 第二幕】" + pn + "挺身牽制魔道高手開闢通道，博得九州正道一致盛讚（清譽 +18、突破率 +6%）！", {
                    aboutProtag: true, highlight: "gold", personIds: [0]
                  });
                }
              }
            ],
            onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
          });
          return true;
        }
        // Stage 2: Climax Finale of Immortal Palace Arc!
        var canPoolDual = !!(ally && !this.isPostpartum(protag) && !this.isPostpartum(ally));
        this.queueModal({
          type: "choices",
          title: meta.title + " · 第三幕終章",
          body: "萬年仙尊主殿轟然洞開！玉座上懸浮著散發通靈道韻的太古天階神兵、一池沸騰的陰陽雙修靈泉，以及刻滿上古陣紋的九州大道石壁。歷經三幕波折，你決定如何收官？",
          choices: [
            {
              label: canPoolDual ? ("與 " + aName + " 共享仙宮暖泉共修，締結生死道緣") : ("與 " + aName + " 平分仙宮靈泉靜坐悟道"),
              desc: "修為 +25% · 陽氣 +3 · " + aName + " 好感 +35 · 默契 +16 · 獲通靈高階法寶 · 收錄史詩記憶冊",
              onPick: function () {
                st.stage = 3; st.done = true;
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.25));
                w.yang += 3;
                var eqF = app.createRandomEquipment(6);
                eqF.spiritMark = true; eqF.spiritMarkName = "太虛靈紋";
                w.equips.push(eqF);
                if (ally) {
                  ally.known = true;
                  ally.love = clamp(ally.love + 35, 0, 100);
                  if (canPoolDual) { ally.lust = clamp((ally.lust || 0) + 18, 0, 100); ally.sday = (ally.sday || 0) + 16; }
                  ally.exp = Math.min(Engine.getMaxExp(ally), ally.exp + Math.round(Engine.getMaxExp(ally) * 0.30));
                  ally.lastContactDay = curDay;
                }
                Engine.addLog("【太古仙府卷 · 圓滿終章】" + pn + "與" + (ally ? app.pLink(ally) : aName) + "於太古仙宮靈泉共承傳承，獲通靈地階神兵「" + eqF.name + "」、陽氣 +3、好感 +35！", {
                  aboutProtag: true, highlight: "pink", personIds: ally ? [0, ally.id] : [0]
                });
                Engine.addMemory({
                  type: "milestone",
                  title: "太古仙府終章 · 與" + aName + "共承仙緣",
                  subtitle: "三鑰啟仙宮 · 靈泉共修定情",
                  paragraphs: ["穿過九重禁制與血火爭鋒，你與" + aName + "並肩步入萬年無人踏足的太古仙宮核心。暖泉氤氳靈氣裡，兩人將手掌同時按上仙尊道碑，自此大道同契、情深不負。"],
                  results: ["《太古仙府三鑰奪寶卷》圓滿完結", "獲通靈法寶「" + eqF.name + "（太虛靈紋）」· 陽氣 +3 · " + aName + "好感 +35"],
                  personIds: ally ? [0, ally.id] : [0]
                });
              }
            },
            {
              label: "憑無上魄力獨吞玉座天階通靈神兵與萬年靈庫！",
              desc: "天階通靈法寶 ×1 · 靈石 +2500 · 突破率 +12% · 魔威 +14",
              onPick: function () {
                st.stage = 3; st.done = true;
                var eqTop = app.createRandomEquipment(7);
                eqTop.spiritMark = true; eqTop.spiritMarkName = "星河劍紋";
                w.equips.push(eqTop);
                w.money += 2500;
                protag.lvupBonus = (protag.lvupBonus || 0) + 12;
                Engine.addReputation("demonic", 14);
                Engine.addLog("【太古仙府卷 · 獨尊終章】" + pn + "獨吞太古仙尊遺藏，斬獲天階通靈法寶「" + eqTop.name + "（星河劍紋）」、靈石 +2500、突破率 +12%！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
                Engine.addMemory({
                  type: "milestone",
                  title: "太古仙府終章 · 獨奪萬古仙尊寶庫",
                  subtitle: "天階通靈神兵認主 · 威震九州",
                  paragraphs: ["你孤身踏上玉階，一舉收取太古仙尊遺留的天階通靈重寶「" + eqTop.name + "」與塵封萬年的仙府靈庫，從此九州誰人不知你之威名。"],
                  results: ["《太古仙府三鑰奪寶卷》圓滿完結", "獲天階通靈法寶「" + eqTop.name + "」· 靈石 +2500 · 突破率 +12%"],
                  personIds: [0]
                });
              }
            },
            {
              label: "拓印仙尊大道石壁昭告九州，立萬世正道清名",
              desc: "清譽 +30 · 渡劫保命 +8% · 靈石 +1600 · 修為 +18%",
              onPick: function () {
                st.stage = 3; st.done = true;
                Engine.addReputation("righteous", 30);
                protag.fuBonus = (protag.fuBonus || 0) + 8;
                w.money += 1600;
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.18));
                Engine.addLog("【太古仙府卷 · 功德終章】" + pn + "將仙府古道法拓印分享天下，天道降福渡劫保命 +8%、清譽 +30、靈石 +1600！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
                Engine.addMemory({
                  type: "milestone",
                  title: "太古仙府終章 · 拓道惠九州",
                  subtitle: "名垂青史 · 天道功德加身",
                  paragraphs: ["面對足以令萬宗反目的太古傳承，你選擇拓印道壁惠澤九州同道。萬千修士遙拜致敬之際，一道金色功德悄然融入你的元神。"],
                  results: ["《太古仙府三鑰奪寶卷》圓滿完結", "清譽 +30 · 渡劫保命 +8% · 靈石 +1600"],
                  personIds: [0]
                });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
        });
        return true;
      }

      // Arc 2: Remnant Soul Body Reconstruction (古玉殘魂重塑道身卷)
      if (st.stage === 0) {
        this.queueModal({
          type: "choices",
          title: meta.title + " · 第一幕",
          body: "一枚塵封多年的古白玉佩忽在夜間綻放清輝，一縷風姿清絕的上古劍尊殘魂浮現眼前，向你娓娓道出萬年前遭叛徒暗算隕落的秘辛，懇請你暗中助他重塑肉身，並願先傳一篇太古引靈口訣作報！",
          choices: [
            {
              label: "鄭重應下重塑道身之約，細心聆聽古尊傳授引靈殘訣",
              desc: "修為 +12% · 突破率 +5% · 器魂石 +4 · 解鎖第二幕",
              onPick: function () {
                st.stage = 1;
                protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.12));
                protag.lvupBonus = (protag.lvupBonus || 0) + 5;
                w.spiritDust = (w.spiritDust || 0) + 4;
                Engine.addLog("【古玉殘魂卷 · 第一幕】" + pn + "應承助太古劍尊殘魂重塑道身，先獲秘傳修為 +12%、突破率 +5%！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              }
            },
            {
              label: "要求先以古玉藏匿的一枚高階古寶作定金方允出手",
              desc: "獲高階法寶 ×1 · 靈石 +400 · 解鎖第二幕",
              onPick: function () {
                st.stage = 1;
                w.equips.push(app.createRandomEquipment(clamp(protag.levelL + 1, 3, 6)));
                w.money += 400;
                Engine.addLog("【古玉殘魂卷 · 第一幕】古尊殘魂欣然取出隨身古寶與靈石 +400 交予" + pn + "作謝禮，約定尋藥塑身！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
        });
        return true;
      }
      if (st.stage === 1) {
        this.queueModal({
          type: "choices",
          title: meta.title + " · 第二幕",
          body: "重塑太古真仙之軀最關鍵的奇藥「九轉生骨蓮」現身於陰陽靈谷！谷中既有暴躁妖王守護，藥王谷執事亦願以靈石交易，古尊殘魂則悄聲提醒也可用你的純粹陽氣溫養玉魂替代藥引。",
          choices: [
            {
              label: "提劍直闖陰陽靈谷斬退妖王，親採九轉生骨蓮！",
              desc: "獲靈草 ×2 · 突破率 +6% · 清譽 +10（略損氣血）· 解鎖終章",
              onPick: function () {
                st.stage = 2;
                w.herbs[6] = (w.herbs[6] || 0) + 2;
                protag.lvupBonus = (protag.lvupBonus || 0) + 6;
                protag.atk = Math.max(1, Math.round(protag.atk * 0.86));
                Engine.addReputation("righteous", 10);
                Engine.addLog("【古玉殘魂卷 · 第二幕】" + pn + "力斬守谷妖王成功採下九轉生骨蓮，萬事俱備只待重塑道身！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              }
            },
            {
              label: "耗 600 靈石向藥王谷秘庫交換生骨蓮與續脈靈膏",
              desc: "無傷穩妥 · 器魂石 +4 · 解鎖終章",
              onPick: function () {
                st.stage = 2;
                w.money = Math.max(0, w.money - 600);
                w.spiritDust = (w.spiritDust || 0) + 4;
                Engine.addLog("【古玉殘魂卷 · 第二幕】" + pn + "以重金自藥王谷換齊九轉生骨蓮與續脈靈膏，準備啟陣塑身！", {
                  aboutProtag: true, highlight: "gold", personIds: [0]
                });
              }
            },
            {
              label: "以自身真元日夜貼身溫養古玉，令殘魂與你神魂相融",
              desc: "不費靈石 · 紅塵艷名 +10 · 終章古尊初始好感額外提升 · 解鎖終章",
              onPick: function () {
                st.stage = 2;
                st.soulBonded = true;
                Engine.addReputation("allure", 10);
                Engine.addLog("【古玉殘魂卷 · 第二幕】" + pn + "以貼身精元溫養古玉，殘魂對你的眷戀與感激刻入骨髓！", {
                  aboutProtag: true, highlight: "pink", personIds: [0]
                });
              }
            }
          ],
          onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.chime(); Engine.emit("tick", w); }
        });
        return true;
      }
      // Stage 2: Ancient Sovereign Resurrected as a Brand-New High-Realm Living NPC from NAME_POOL!
      this.queueModal({
        type: "choices",
        title: meta.title + " · 第三幕終章",
        body: "九轉生骨蓮於洞府靈台徐徐綻放，九色雷光散盡後，一襲銀白仙袍、眉眼如畫的萬年古修強者自蓮瓣中睜眸踏出！他望著親手助自己重臨人間的你，長揖及地，願由你定下兩人今後的歸屬名分：",
        choices: [
          {
            label: "請這位重生的太古絕世古尊常駐洞府，作你紅塵知己與護道摯愛",
            desc: "誕生高階絕世男修（名錄取自角色名單 · 好感 88~95 · 自帶高階通靈法寶 · 移居洞府近側）",
            act: "lover"
          },
          {
            label: "與他結為亦師亦友的論道至交，先收下萬年劍道秘傳",
            desc: "誕生高階絕世男修 · 獲突破率 +10% · 靈石 +1200 · 陽氣 +3",
            act: "mentor"
          }
        ],
        onChoice: function (ch) {
          st.stage = 3; st.done = true;
          var targetRole = protag.role === "gong" ? "shou" : (protag.role === "shou" ? "gong" : "hu");
          var reborn = createPerson(w, {
            fami: 4,
            job: 1,
            role: targetRole,
            age: randInt(24, 32),
            levelL: clamp(protag.levelL + 2, 3, 8),
            levelS: 2,
            biasGood: true,
            known: true,
            starred: true,
            love: st.soulBonded ? 95 : 88,
            lust: st.soulBonded ? 65 : 42,
            originId: "reincarnated_sage",
            constitution: "qinglian",
            tags: [4, 6, 9, 12],
            lifeEpisodes: [
              "【萬年古尊】原為上古時期名動九州的絕世強者，因遭叛徒設局而神魂寄居古玉沉睡萬載。",
              "【重塑道身】得" + protag.name + "歷經三幕險阻親採九轉生骨蓮，以九色雷光重塑無垢仙軀。",
              "【今生執念】重臨人間後不再問昔日虛名，唯將親手喚醒自己的" + protag.name + "視作此生唯一歸處。"
            ]
          });
          var eqReborn = app.createRandomEquipment(clamp(protag.levelL + 2, 4, 7));
          eqReborn.spiritMark = true; eqReborn.spiritMarkName = "青蓮道紋";
          reborn.equipped[eqReborn.slot] = eqReborn;
          reborn.atk = Engine.getMaxAtk(reborn, w);
          reborn.locFami = Engine.getHomeLocFami(w);
          reborn.visitUntilDay = curDay + 90;
          w.persons[reborn.id] = reborn;
          st.spiritNpcId = reborn.id;

          if (ch && ch.act === "mentor") {
            protag.lvupBonus = (protag.lvupBonus || 0) + 10;
            w.money += 1200;
            w.yang += 3;
          } else {
            w.equips.push(app.createRandomEquipment(clamp(protag.levelL + 2, 4, 7)));
            Engine.addReputation("allure", 14);
          }
          Engine.addLog("【古玉殘魂卷 · 圓滿終章】九色蓮華綻放！太古絕世強者" + app.pLink(reborn) + "（" + app.getRealmText(reborn.levelL, reborn.levelS) + " · " + app.ROLES[reborn.role].name + "）重塑肉身歸來，誓願長伴" + pn + "身側（好感 " + reborn.love + "）！", {
            aboutProtag: true, highlight: "pink", personIds: [0, reborn.id]
          });
          Engine.addMemory({
            type: "milestone",
            title: "古玉殘魂終章 · 絕世古尊" + reborn.name + "重臨人間",
            subtitle: "九轉生骨重塑仙軀 · 緣定今生",
            paragraphs: ["雷光散盡，蓮台之上白衣勝雪的" + reborn.name + "緩緩睜開清澈如星的雙眸。他輕步走下靈台執起你的手，低聲立誓這副由你親手重塑的身軀與餘生漫漫仙途，自今日起皆唯你所屬。"],
            results: ["《古玉殘魂重塑道身卷》圓滿完結", "全新絕世高階角色 " + reborn.name + " 加入仙途並移居洞府近側（好感 " + reborn.love + "）"],
            personIds: [0, reborn.id]
          });
          app.Audio.heart();
          Engine.emit("tick", w);
        }
      });
      return true;
    },

    // --- Modal Queue System (with deduplication & post-reject/escape cooldown guard) ---

    queueModal: function (modal) {
      if (!this.world || !modal) return false;
      var w = this.world;
      if (!w.pendingModals) w.pendingModals = [];
      if (!w.recentModalCooldowns) w.recentModalCooldowns = {};
      var key = modal.dedupKey || modal.title || "";
      var curDay = this.getTotalDays(w);
      if (key && !modal.bypassCooldown && (w.recentModalCooldowns[key] || 0) > curDay) {
        return false;
      }
      if (key) {
        for (var i = 0; i < w.pendingModals.length; i++) {
          var existingKey = w.pendingModals[i].dedupKey || w.pendingModals[i].title || "";
          if (existingKey === key) return false;
        }
      }
      w.pendingModals.push(modal);
      this.modalPaused = true;
      // Only emit when this modal is the newly active front modal (avoid re-rendering open modal mid-decision)
      if (w.pendingModals.length === 1) {
        this.emit("modalQueue", w.pendingModals[0]);
      }
      return true;
    },

    resolveCurrentModal: function (action, extra) {
      if (!this.world || this.world.pendingModals.length === 0) return;
      var w = this.world;
      var modal = w.pendingModals.shift();
      // Record cooldown when modal has explicit cooldownDays OR player declines/rejects/flees so events never spam back-to-back
      var key = modal.dedupKey || modal.title || "";
      if (key && !modal.bypassCooldown) {
        var isDeclineOrFlee = (action === "no");
        if (!isDeclineOrFlee && action === "choice" && extra && extra.label) {
          if (/(拒絕|婉拒|謝絕|離開|逃走|逃離|逃脫|遁走|避鋒|甩開|算了|放棄|閉門|兩不相幫|不買|不收|退開|不救|順應天命)/.test(String(extra.label))) {
            isDeclineOrFlee = true;
          }
        }
        if (modal.cooldownDays && modal.cooldownDays > 0) {
          if (!w.recentModalCooldowns) w.recentModalCooldowns = {};
          w.recentModalCooldowns[key] = this.getTotalDays(w) + modal.cooldownDays;
        } else if (isDeclineOrFlee) {
          if (!w.recentModalCooldowns) w.recentModalCooldowns = {};
          w.recentModalCooldowns[key] = this.getTotalDays(w) + (modal.rejectCooldownDays || 60);
        }
      }
      var lenBeforeCb = w.pendingModals.length;
      if (action === "yes" && modal.onYes) modal.onYes(extra);
      if (action === "no" && modal.onNo) modal.onNo(extra);
      if (action === "choice" && modal.onChoice) modal.onChoice(extra);
      if (action === "pickSect" && modal.targetPersonId !== undefined && extra !== undefined) {
        this.enrollChildInSect(modal.targetPersonId, parseInt(extra, 10));
      }
      if (action === "pickName" && modal.targetPersonId !== undefined && extra) {
        var child = this.getPerson(modal.targetPersonId);
        if (child) child.name = extra;
      }
      if (w.pendingModals.length > 0) {
        // Only emit if a callback didn't already trigger queueModal on an empty queue
        if (lenBeforeCb > 0) {
          this.emit("modalQueue", w.pendingModals[0]);
        }
      } else {
        this.modalPaused = false;
        this.emit("modalClosed", null);
        this.emit("tick", w);
      }
    },

      // v17: Ex-Lover Reconciliation / Jealous Confrontation Event, Auto-Steward & Custom Local Portrait
    triggerExLoverEvent: function (force) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live || protag.fly || w.cauldronMasterId !== null || w.imprisonedBy !== null) return false;
      var curM = w.year * 12 + w.month;
      if (!force && (w.lastExLoverMonth === curM || this.modalPaused)) return false;
      var cands = (w.exLoverIds || []).map(function (id) { return this.getPerson(id); }.bind(this)).filter(function (x) {
        return x && x.live && !x.fly && x.partnerId !== 0 && !x.isConsortOfProtag && !x.isCauldron &&
          !this.isNpcAbducted(x) && !this.isMarriedToOther(x) && !x.blessedMarriage && !this.isBloodKin(protag, x);
      }.bind(this));
      if (!cands.length) return false;
      var ex = pick(cands);
      w.lastExLoverMonth = curM;
      var isObsessive = (ex.lust || 0) >= 65 || ex.fami === 20;
      this.queueModal({
        type: "choices",
        title: isObsessive ? ("舊愛堵門 · " + ex.name + "紅眼對質") : ("破鏡重圓 · " + ex.name + "雨夜叩門求複合"),
        body: isObsessive
          ? ("夜色森寒，曾與你情深難斷的舊愛「" + ex.name + "」（" + this.getSectJobText(ex) + "）竟攔在你的洞府山門前！他雙眸微紅、靈壓翻湧，嗓音沙啞質問：「昔日山盟海誓你說斷便斷，難道在我身上留下的痕跡你全忘了麼？」")
          : ("微雨淅瀝，曾與你相伴的舊愛「" + ex.name + "」（" + this.getSectJobText(ex) + "）撐著油紙傘獨自立在洞府石階外已逾兩個時辰。見你推門而出，他收傘低聲請求：「" + protag.name + "，分離這些日子我日夜難安……可否再給我一次回到你身邊的機會？」"),
        choices: [
          {
            label: "心軟破鏡重圓 · 迎他回府小住重續前緣",
            desc: "好感 +25 · 消除敵意 · " + ex.name + " 來洞府小住 30 日並移出舊愛名單",
            onPick: function () {
              Engine.removeMutualEnemy(protag, ex);
              ex.love = clamp(ex.love + 25, 0, 100);
              if (!Engine.isAbodePermanentResident(ex, w)) ex.guestUntilDay = Engine.getTotalDays(w) + 30;
              w.exLoverIds = (w.exLoverIds || []).filter(function (id) { return id !== ex.id; });
              Engine.addLog("【破鏡重圓】" + app.pLink(protag) + "終是心軟迎回雨夜守候的舊愛" + app.pLink(ex) + "，二人冰釋前嫌重續仙緣（好感 +25）！", {
                aboutProtag: true, highlight: "pink", personIds: [0, ex.id]
              });
              Engine.addMemory({
                type: "milestone",
                title: "破鏡重圓 · 迎回" + ex.name,
                subtitle: "前嫌盡釋 · 舊情復燃",
                paragraphs: ["雨絲落滿石階，你望著眼眶微紅的" + ex.name + "終究歎了一口氣，伸手牽住他微涼的指尖拉進洞府。歷經離合方知心底最放不下的始終是彼此。"],
                results: [ex.name + " 好感 +25 · 留駐洞府 30 日"],
                personIds: [0, ex.id]
              });
              app.Audio.heart();
            }
          },
          {
            label: "邀入帳中溫存一夜以解心結（不復名分）",
            desc: "展開深度長篇帳中舊情重燃劇情 · 雙方修為精進、好感 +12",
            onPick: function () {
              ex.love = clamp(ex.love + 12, 0, 100);
              ex.exp1 = Math.max(ex.exp1, 40);
              if (Engine.isPostpartum(protag) || Engine.isPostpartum(ex)) {
                Engine.addLog("【舊情夜話】因一方尚處產後靜養期，二人僅擁被長談互訴衷腸至天明（好感 +12）。", { aboutProtag: true, highlight: "pink", personIds: [0, ex.id] });
                return;
              }
              var sc = Engine.performImmediateIntimacy(ex.id, undefined, true, { lengthMode: (w.config && w.config.intimateLength) || "long", style: "tender", allowSwitch: true });
              if (sc) Engine.emit("openIntimateStory", { partnerId: ex.id, scene: sc });
            }
          },
          {
            label: "絕情閉門謝客 · 徹底斬斷過往情絲",
            desc: "移出舊愛名單（若對方偏執過深，45% 機率當場翻臉偷襲令你負傷！）",
            onPick: function () {
              w.exLoverIds = (w.exLoverIds || []).filter(function (id) { return id !== ex.id; });
              if (isObsessive && Math.random() < 0.45) {
                Engine.addMutualEnemy(protag, ex);
                protag.atk = Math.max(1, Math.round(protag.atk * 0.78));
                protag.meridianInjuryDays = Math.max(protag.meridianInjuryDays || 0, 12);
                Engine.addLog("【舊愛反目】見你絕情拒見，偏執的" + app.pLink(ex) + "因愛生恨暴起出劍震傷" + app.pLink(protag) + "（暗傷 12 日），從此結為不死血仇！", {
                  aboutProtag: true, highlight: "danger", personIds: [0, ex.id]
                });
                app.Audio.alert();
              } else {
                ex.love = Math.max(0, ex.love - 15);
                Engine.addLog("【斬斷舊緣】" + app.pLink(protag) + "冷言謝絕舊愛" + app.pLink(ex) + "挽回，對方黯然轉身消失於雨幕之中。", {
                  aboutProtag: true, personIds: [0, ex.id]
                });
              }
            }
          }
        ],
        onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); Engine.emit("tick", w); }
      });
      return true;
    },

    toggleAbodeSteward: function (field) {
      var w = this.world;
      if (!w || !w.abode) return false;
      if (field === "autoStipend" && (w.abode.spiritVeinLv || 1) < 2) {
        this.emit("toast", "需將「聚靈仙脈」升至 Lv.2 以上方可指派靈童自動領取俸祿／歲貢！");
        return false;
      }
      if (field === "autoHarvest" && (w.abode.gardenLv || 1) < 2) {
        this.emit("toast", "需將「百草靈田」升至 Lv.2 以上方可開啟靈童自動催熟收成！");
        return false;
      }
      if (field === "autoHealDan" && (w.abode.furnaceLv || 1) < 2) {
        this.emit("toast", "需將「九轉丹爐」升至 Lv.2 以上方可指派靈童危急自動奉上還春丹！");
        return false;
      }
      w.abode[field] = !w.abode[field];
      app.Audio.click();
      this.emit("toast", w.abode[field] ? "已開啟洞府靈童自動管家！" : "已關閉該項自動管家。");
      this.emit("tick", w);
      return w.abode[field];
    },

    // v32: Select targeted herb crop for Level 2+ Spirit Garden auto-steward
    setPreferredHerb: function (herbIdx) {
      var w = this.world;
      if (!w || !w.abode) return false;
      if ((w.abode.gardenLv || 1) < 2) {
        this.emit("toast", "需將「百草靈田」升至 Lv.2 以上方可指定靈草輪種！");
        return false;
      }
      var gCfg = app.ABODE_UPGRADES.garden;
      var gIdx = clamp((w.abode.gardenLv || 1) - 1, 0, 4);
      var maxHerb = gCfg.herbMaxIdx[gIdx];
      var parsedIdx = parseInt(herbIdx, 10);
      if (isNaN(parsedIdx) || parsedIdx < 0) {
        w.abode.preferredHerbIdx = -1;
        this.emit("toast", "已切回靈田自動高階輪種模式！");
      } else {
        w.abode.preferredHerbIdx = clamp(parsedIdx, 0, maxHerb);
        this.emit("toast", "已指派靈童專種「" + app.HERBS[w.abode.preferredHerbIdx].name + "」！");
      }
      app.Audio.click();
      this.emit("tick", w);
      return true;
    },

    // v32: Quinquennial Kyushu Tianji Ranking Ceremony — 4 live boards + ceremony rewards
    getKyushuLeaderboards: function (world) {
      var w = world || this.world;
      if (!w || !w.protagonist) return [];
      var all = this.getAllPersons().filter(function (p) {
        return p && p.live && (w.inImmortalRealm ? true : !p.fly);
      });
      var repAllure = (w.reputation && w.reputation.allure) || 0;
      var gradCnt = (w.graduatedMasterIds && w.graduatedMasterIds.length) || 0;

      function buildBoard(key, title, scoreFn, detailFn) {
        var rows = all.map(function (p) {
          var sc = scoreFn(p);
          return { person: p, score: sc, detail: detailFn(p, sc) };
        });
        rows.sort(function (a, b) {
          if (b.score !== a.score) return b.score - a.score;
          return (b.person.atk || 0) - (a.person.atk || 0);
        });
        var pRank = -1;
        for (var i = 0; i < rows.length; i++) {
          if (rows[i].person.isProtagonist) { pRank = i + 1; break; }
        }
        return { key: key, title: title, list: rows.slice(0, 10), protagRank: pRank, total: rows.length };
      }

      return [
        buildBoard("atk", "天下武力天驕榜", function (p) {
          return p.atk || 0;
        }, function (p) {
          return app.getRealmText(p.levelL, p.levelS) + " · 武力 " + app.formatNum(p.atk || 0);
        }),
        buildBoard("allure", "九州絕色風流榜", function (p) {
          if (p.isProtagonist) {
            return repAllure * 2 + (p.lewdness || 0) + ((p.concubineIds || []).length * 18) + (p.partnerId !== null ? 24 : 0) + (p.levelL * 14);
          }
          var tags = p.tags || [];
          return Math.round((p.love || 0) * 1.1) + (p.lewdness || 0) +
            (tags.indexOf(2) !== -1 ? 45 : 0) + (tags.indexOf(3) !== -1 ? 35 : 0) +
            (tags.indexOf(10) !== -1 ? 22 : 0) + (p.levelL * 14);
        }, function (p, sc) {
          return "風華聲望 " + sc + " · " + app.ROLES[p.role].name;
        }),
        buildBoard("mentor", "桃李名師傳道榜", function (p) {
          var activeD = (p.discipleIds || []).length;
          var extraGrad = p.isProtagonist ? gradCnt : 0;
          return activeD * 45 + extraGrad * 35 + (p.levelL * 12) + ((p.job || 0) * 16);
        }, function (p) {
          var activeD = (p.discipleIds || []).length;
          var extraGrad = p.isProtagonist ? gradCnt : 0;
          return "門徒 " + activeD + " 位" + (extraGrad > 0 ? (" · 出師 " + extraGrad + " 位") : "");
        }),
        buildBoard("bond", "道侶佳話情深榜", function (p) {
          var hasSp = p.partnerId !== null && p.partnerId !== undefined;
          var consCnt = (p.concubineIds || []).length;
          var chCnt = (p.childrenIds || []).length;
          var harm = p.isProtagonist ? Math.round((w.haremHarmony || 50) * 0.9) : Math.round((p.love || 0) * 0.7);
          return (hasSp ? 65 : 0) + consCnt * 28 + chCnt * 22 + harm;
        }, function (p) {
          var hasSp = p.partnerId !== null && p.partnerId !== undefined;
          return (hasSp ? "已結正道侶" : "尚待良緣") + " · 側君 " + (p.concubineIds || []).length + " · 子嗣 " + (p.childrenIds || []).length;
        })
      ];
    },

    triggerKyushuRankingCeremony: function (force) {
      var w = this.world;
      var protag = w && w.protagonist;
      if (!w || !protag || !protag.live) return false;
      if (this.isProtagRestricted(w)) {
        if (force) this.emit("toast", this.getProtagRestrictedMsg("出席九州天機揭榜大典", w));
        return false;
      }
      if (!force && (w.lastRankingCeremonyYear || 0) >= w.year) return false;
      if (force && (w.lastRankingCeremonyYear || 0) >= w.year) {
        this.emit("toast", "第 " + w.year + " 年天機揭榜賞賜已結算，待下一年度方可再赴大典！");
        return false;
      }
      w.lastRankingCeremonyYear = w.year;
      var boards = this.getKyushuLeaderboards(w);
      var topBoards = boards.filter(function (b) { return b.protagRank > 0 && b.protagRank <= 3; });
      var moneyGain = 0;
      var lvBonusGain = 0;
      var digestLines = boards.map(function (b) {
        var champ = b.list[0] ? b.list[0].person.name : "從缺";
        var myTxt = b.protagRank > 0 ? ("你名列第 " + b.protagRank + " 名") : "暫未上榜";
        return "· " + b.title + "：榜首【" + champ + "】（" + myTxt + "）";
      });

      var admirer = null;
      if (topBoards.length > 0) {
        for (var i = 0; i < topBoards.length; i++) {
          var r = topBoards[i].protagRank;
          moneyGain += (r === 1 ? 900 : (r === 2 ? 600 : 400));
          lvBonusGain += (r === 1 ? 3 : 2);
          this.addReputation("righteous", 6);
          this.addReputation("allure", 8);
        }
        w.money += moneyGain;
        protag.lvupBonus = (protag.lvupBonus || 0) + lvBonusGain;

        // Introduce a free admiring cultivator drawn by protagonist's Kyushu fame
        var cands = [];
        for (var k in w.persons) {
          if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
          var np = w.persons[k];
          if (!np.live || np.fly || np.age < 16 || this.isNpcAbducted(np) || np.isCauldron) continue;
          if (this.isBloodKin(protag, np) || (np.enemyIds && np.enemyIds.indexOf(0) !== -1)) continue;
          if (!np.known || np.love < 40) cands.push(np);
        }
        if (cands.length > 0) {
          admirer = pick(cands);
          admirer.known = true;
          admirer.love = clamp((admirer.love || 0) + 20, 0, 100);
          admirer.lastContactDay = this.getTotalDays(w);
        }
        var topSummary = topBoards.map(function (b) { return b.title + "第" + b.protagRank + "名"; }).join("、");
        this.addLog("【九州天機揭榜大典】天機金榜高懸雲霄！" + app.pLink(protag) + "榮登「" + topSummary + "」，獲天機閣敕賞靈石 +" + moneyGain + "、突破悟性 +" + lvBonusGain + "%" + (admirer ? ("，慕名修士" + app.pLink(admirer) + "特來拜會致賀（好感 +20）") : "") + "！", {
          aboutProtag: true, highlight: "gold", personIds: admirer ? [0, admirer.id] : [0]
        });
        this.addMemory({
          type: "milestone",
          title: "九州天機揭榜 · 名動仙途",
          subtitle: "第 " + w.year + " 年天機大典 · 榮登 " + topSummary,
          paragraphs: [
            "五年一度天機金榜現世，九州各大仙門雲集玉京台仰望天幕金字。你的名字於萬眾矚目間化作金霞長卷耀眼奪目，榮列「" + topSummary + "」，一時之間四海讚譽如潮。" + (admirer ? ("席間更有" + app.SECTS[admirer.fami].name + "名士" + admirer.name + "手執名帖慕名而來，望向你的眼中滿是欽佩與傾慕。") : "")
          ],
          results: ["榮登：" + topSummary, "獲天機敕賞靈石 +" + moneyGain + " · 突破率 +" + lvBonusGain + "%"].concat(admirer ? ["結識慕名修士 " + admirer.name + "（好感 +20）"] : []),
          personIds: admirer ? [0, admirer.id] : [0]
        });
      } else {
        moneyGain = 200;
        w.money += moneyGain;
        protag.exp = Math.min(this.getMaxExp(protag), protag.exp + Math.round(this.getMaxExp(protag) * 0.05));
        this.addLog("【九州天機揭榜大典】第 " + w.year + " 年天機金榜揭曉，" + app.pLink(protag) + "赴會觀禮有所悟，得觀禮靈石 +200 與修為精進 5%！", {
          aboutProtag: true, highlight: "gold", personIds: [0]
        });
      }

      var choices = [
        { label: "於玉京台設宴答謝九州同道", desc: "紅塵艷名 +10 · 正道清譽 +6" + (admirer ? (" · " + admirer.name + " 好感再 +8") : ""), act: "feast" },
        { label: "觀榜明心，收斂鋒芒靜心悟道", desc: "修為靈氣 +8% · 心魔清減 -10", act: "meditate" }
      ];
      this.queueModal({
        type: "choices",
        dedupKey: "kyushu_rank_" + w.year,
        bypassCooldown: !!force,
        title: "九州天機揭榜大典 · 第 " + w.year + " 年金榜曉諭",
        body: "雲開九重，天機金榜垂落八荒，本屆九州四榜名錄已定：\n" + digestLines.join("\n") +
          (topBoards.length > 0
            ? ("\n\n你名列前茅，已收下天機閣敕賞靈石 +" + moneyGain + "、突破悟性 +" + lvBonusGain + "%！" + (admirer ? ("\n遠道而來的 " + admirer.name + " 正含笑舉杯邀你敘話。") : ""))
            : "\n\n雖暫未入前三甲，然觀摩天下英傑風采亦大有裨益（獲靈石 +200、修為 +5%）。") +
          "\n\n大典餘韻未歇，你打算如何收尾？",
        choices: choices,
        onChoice: function (ch) {
          if (ch && ch.act === "feast") {
            Engine.addReputation("allure", 10);
            Engine.addReputation("righteous", 6);
            if (admirer && admirer.live) admirer.love = clamp(admirer.love + 8, 0, 100);
            Engine.addLog("【揭榜酬宴】" + app.pLink(protag) + "於玉京台擺開仙釀長席與同道把酒論道，聲名與艷名更盛！", {
              aboutProtag: true, highlight: "gold", personIds: admirer ? [0, admirer.id] : [0]
            });
          } else {
            protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.08));
            w.heartDemon = Math.max(0, (w.heartDemon || 0) - 10);
            Engine.addLog("【觀榜悟道】" + app.pLink(protag) + "自天機金榜中領悟大道真意，靈氣再進 8% 且心魔漸清！", {
              aboutProtag: true, highlight: "gold", personIds: [0]
            });
          }
          app.Audio.chime();
          Engine.emit("tick", w);
        }
      });
      return { topBoards: topBoards, moneyGain: moneyGain, admirerId: admirer ? admirer.id : null };
    },

    setCustomPortrait: function (personId, dataUrl) {
      var p = this.getPerson(personId);
      if (!p) return false;
      p.customPortrait = dataUrl || "";
      this.saveGame(true);
      app.Audio.chime();
      this.emit("toast", dataUrl ? ("已為 " + p.name + " 套用本機自訂立繪（已離線存入存檔）！") : ("已還原 " + p.name + " 預設仙途立繪！"));
      this.emit("tick", this.world);
      return true;
    },

    // --- Offline Multi-Slot Save / Load / Export / Import ---

    normalizeLoadedWorld: function (parsed) {
      parsed.pendingModals = [];
      if (!parsed.memories) parsed.memories = [];
      if (!parsed.nextMemoryId) parsed.nextMemoryId = parsed.memories.length + 1;
      if (!parsed.activeSlot) parsed.activeSlot = 1;
      if (!parsed.generation) parsed.generation = 1;
      if (!parsed.abode) {
        parsed.abode = {
          spiritVeinLv: 1, gardenLv: 1, furnaceLv: 1, jadeBedLv: 1, hotSpringLv: 1, studyPavilionLv: 1, gardenDays: 0,
          lastHarvestText: "靈田初闢，靜待首批靈草成熟", totalCrafted: 0, totalForged: 0
        };
      }
      if (!parsed.abode.jadeBedLv) parsed.abode.jadeBedLv = 1;
      if (!parsed.abode.hotSpringLv) parsed.abode.hotSpringLv = 1;
      if (!parsed.abode.studyPavilionLv) parsed.abode.studyPavilionLv = 1;
      if (parsed.abode.autoHarvest === undefined) parsed.abode.autoHarvest = false;
      if (parsed.abode.autoStipend === undefined) parsed.abode.autoStipend = false;
      if (parsed.abode.autoHealDan === undefined) parsed.abode.autoHealDan = false;
      if (parsed.abode.preferredHerbIdx === undefined) parsed.abode.preferredHerbIdx = -1;
      if (parsed.sword && parsed.sword.temperLv === undefined) parsed.sword.temperLv = 0;
      if (parsed.lastRankingCeremonyYear === undefined) parsed.lastRankingCeremonyYear = 0;
      if (!parsed.jadeSlips) parsed.jadeSlips = [];
      if (!parsed.nextSlipId) parsed.nextSlipId = parsed.jadeSlips.length + 1;
      if (parsed.inImmortalRealm === undefined) parsed.inImmortalRealm = false;
      if (parsed.immortalMerit === undefined) parsed.immortalMerit = 0;
      if (parsed.immortalBodyLv === undefined) parsed.immortalBodyLv = 0;
      if (parsed.immortalEmperorTitle === undefined) parsed.immortalEmperorTitle = "";
      if (parsed.lastImmortalActionMonth === undefined) parsed.lastImmortalActionMonth = -99;
      if (parsed.lastImmortalDuelMonth === undefined) parsed.lastImmortalDuelMonth = -99;
      if (parsed.lastMortalAvatarMonth === undefined) parsed.lastMortalAvatarMonth = -99;
      if (parsed.lastEmperorTrialYear === undefined) parsed.lastEmperorTrialYear = 0;
      if (parsed.lastHeirBlessMonth === undefined) parsed.lastHeirBlessMonth = -99;
      if (parsed.lastSeasonalGatherKey === undefined) parsed.lastSeasonalGatherKey = "";
      if (parsed.lastCompanionTravelMonth === undefined) parsed.lastCompanionTravelMonth = -99;
      if (!parsed.storyArcs) {
        parsed.storyArcs = {
          immortalPalace: { stage: 0, done: false, allyId: null },
          remnantSoul: { stage: 0, done: false, spiritNpcId: null }
        };
      }
      if (parsed.lastWorldGrandEventMonth === undefined) parsed.lastWorldGrandEventMonth = -99;
      if (parsed.haremHarmony === undefined) parsed.haremHarmony = 50;
      if (parsed.lastHaremDramaMonth === undefined) parsed.lastHaremDramaMonth = -99;
      if (parsed.lastBirthdayYear === undefined) parsed.lastBirthdayYear = 0;
      if (parsed.pastLifeClaimed === undefined) parsed.pastLifeClaimed = false;
      if (!parsed.galleryClaimed) parsed.galleryClaimed = {};
      if (parsed.cauldronMasterId === undefined) parsed.cauldronMasterId = null;
      if (parsed.cauldronCaptivityDays === undefined) parsed.cauldronCaptivityDays = 0;
      if (parsed.cauldronVigilance === undefined) parsed.cauldronVigilance = 0;
      if (parsed.towerFloorCleared === undefined) parsed.towerFloorCleared = 0;
      if (parsed.lastTowerMonth === undefined) parsed.lastTowerMonth = -99;
      if (parsed.pendingVisitor === undefined) parsed.pendingVisitor = null;
      if (parsed.lastVisitorMonth === undefined) parsed.lastVisitorMonth = -99;
      if (parsed.originFateDone === undefined) parsed.originFateDone = false;
      if (parsed.customSectName === undefined) parsed.customSectName = "";
      if (!parsed.customSectElders) parsed.customSectElders = [];
      if (parsed.lastCustomTributeMonth === undefined) parsed.lastCustomTributeMonth = -99;
      if (parsed.expelledFromHehuan === undefined) parsed.expelledFromHehuan = false;
      if (!parsed.activeRescues) parsed.activeRescues = [];
      if (!parsed.nextRescueId) parsed.nextRescueId = 1;
      if (parsed.customSectName) {
        app.SECTS[100] = { id: 100, name: parsed.customSectName, type: "自創仙宗", yangBonus: 2, act1Days: 14, feelNeed: 25, desc: "由主角親手開山立派之仙道宗門。", jobs: { 0: "門下弟子", 1: "護法長老", 2: "副宗主", 3: "開山宗主" }, portraitKey: "sect_hehuan", accent: "#F6DF87" };
        if (app.SECT_MAP_COORDS) {
          app.SECT_MAP_COORDS[100] = { x: 50, y: 36, region: parsed.customSectName + "主峰 · 自創仙門", landmark: "由你親手開闢的護山大陣與主峰靈脈所在。", specialties: [{ cat: "dan", idx: 14, disc: 0.78 }, { cat: "ore", idx: 1, disc: 0.80 }] };
        }
      }
      if (parsed.heartDemon === undefined) parsed.heartDemon = 0;
      if (parsed.protagWanted === undefined) parsed.protagWanted = 0;
      if (!parsed.customSect) parsed.customSect = { arrayLv: 1, veinLv: 1, hallLv: 1, discipleIds: [], lastRecruitMonth: -99, lastTourneyYear: -99, lastRaidYear: -99, signatureArtId: "" };
      if (parsed.customSect.signatureArtId === undefined) parsed.customSect.signatureArtId = "";
      if (!parsed.immortalFaction) parsed.immortalFaction = "yuxiao";
      if (parsed.lastMasterActionMonth === undefined) parsed.lastMasterActionMonth = -99;
      if (parsed.lastHeartDemonMonth === undefined) parsed.lastHeartDemonMonth = -99;
      if (parsed.lastWantedAmbushMonth === undefined) parsed.lastWantedAmbushMonth = -99;
      if (parsed.lastAdultChildEventMonth === undefined) parsed.lastAdultChildEventMonth = -99;
      if (!parsed.bounties) parsed.bounties = [];
      if (parsed.sectContribution === undefined) parsed.sectContribution = 0;
      if (!parsed.sectTasks) parsed.sectTasks = [];
      if (parsed.sectTaskRefreshMonth === undefined) parsed.sectTaskRefreshMonth = -99;
      if (parsed.sectTaskManualRefreshMonth === undefined) parsed.sectTaskManualRefreshMonth = -99;
      if (parsed.cauldronNextEscapeDay === undefined) parsed.cauldronNextEscapeDay = 0;
      if (parsed.cauldronNextEndureDay === undefined) parsed.cauldronNextEndureDay = 0;
      if (parsed.cauldronNextRansomDay === undefined) parsed.cauldronNextRansomDay = 0;
      if (parsed.cauldronNextRescueDay === undefined) parsed.cauldronNextRescueDay = 0;
      if (!parsed.reputation) parsed.reputation = { righteous: 0, demonic: 0, allure: 0 };
      if (!parsed.worldEra) parsed.worldEra = "normal";
      if (!parsed.worldRules) {
        parsed.worldRules = { pregnancyRate: 0.15, eventFreq: 1.0, allowProtagCauldron: true, lifespanScale: 1.0 };
      }
      if (!parsed.destinyMode) parsed.destinyMode = "standard";
      if (!parsed.intimateArtifacts) parsed.intimateArtifacts = [];
      if (parsed.activeArtifactId === undefined) parsed.activeArtifactId = "";
      if (!parsed.usedIntimatePools) parsed.usedIntimatePools = { duetPostures: [], groupFormations: [], playThemes: [] };
      if (parsed.tournamentRun === undefined) parsed.tournamentRun = null;
      if (parsed.formerMasterIds === undefined) parsed.formerMasterIds = [];
      if (!parsed.graduatedMasterIds) parsed.graduatedMasterIds = [];
      if (!parsed.learnedSectArts) parsed.learnedSectArts = [];
      if (parsed.lastMasterTeaMonth === undefined) parsed.lastMasterTeaMonth = -99;
      if (parsed.lastMasterMediateHalfYear === undefined) parsed.lastMasterMediateHalfYear = -99;
      if (parsed.lastFellowActMonth === undefined) parsed.lastFellowActMonth = -99;
      if (parsed.rogueVeinLv === undefined) parsed.rogueVeinLv = 0;
      if (parsed.lastRogueBmMonth === undefined) parsed.lastRogueBmMonth = -99;
      if (parsed.lastRogueVeinSeason === undefined) parsed.lastRogueVeinSeason = -99;
      if (parsed.lastRoguePatronMonth === undefined) parsed.lastRoguePatronMonth = -99;
      if (parsed.lastSectFestHalfYear === undefined) parsed.lastSectFestHalfYear = -99;
      if (!parsed.inheritedFoeIds) parsed.inheritedFoeIds = [];
      if (parsed.lastLegacyFoeYear === undefined) parsed.lastLegacyFoeYear = -99;
      if (parsed.slotNote === undefined) parsed.slotNote = "";
      if (parsed.wasEverCauldron === undefined) parsed.wasEverCauldron = false;
      if (!parsed.exLoverIds) parsed.exLoverIds = [];
      if (parsed.lastExLoverMonth === undefined) parsed.lastExLoverMonth = -99;
      if (parsed.guaranteedTwinBuff === undefined) parsed.guaranteedTwinBuff = 0;
      if (!parsed.usedPools) parsed.usedPools = { scene: [], mood: [], rescue: [] };
      if (parsed.lastBanquetMonth === undefined) parsed.lastBanquetMonth = -99;
      if (parsed.lastStipendMonth === undefined) parsed.lastStipendMonth = -99;
      if (parsed.lastLectureQuarter === undefined) parsed.lastLectureQuarter = -99;
      if (parsed.lastDecreeYear === undefined) parsed.lastDecreeYear = -99;
      if (parsed.lastIntroQuarter === undefined) parsed.lastIntroQuarter = -99;
      if (!parsed.originId) parsed.originId = "hehuan_heir";
      if (parsed.spiritDust === undefined) parsed.spiritDust = 2;
      if (!parsed.manuals) parsed.manuals = {};
      if (!parsed.gazettes) parsed.gazettes = [];
      if (parsed.unreadGazette === undefined) parsed.unreadGazette = false;
      if (parsed.lastBatchGreetMonth === undefined) parsed.lastBatchGreetMonth = -99;
      if (parsed.issuedDecreeCount === undefined) parsed.issuedDecreeCount = 0;
      if (parsed.lastWarYear === undefined) parsed.lastWarYear = 0;
      if (!parsed.sectDiplomacy || !parsed.sectDiplomacy.length) {
        parsed.sectDiplomacy = [
          { id: "dip_init_1", sectA: 1, sectB: 4, type: "alliance", title: "凌霄宗與萬劍山締結正道伐魔同盟", sinceYear: 1 },
          { id: "dip_init_2", sectA: 2, sectB: 8, type: "trade",    title: "藥王谷與修仙世家共築百草靈商之路", sinceYear: 1 },
          { id: "dip_init_3", sectA: 4, sectB: 20,type: "conflict", title: "萬劍山與魔域在斷魂嶺爆發邊境劍火", sinceYear: 1 }
        ];
      }
      if (!parsed.stats) parsed.stats = { dualCount: 0, groupCount: 0, maxGroupSize: 0, expeditionCount: 0, bountyCount: 0, sectTaskCount: 0, twinsCount: 0, matchmakeCount: 0 };
      if (parsed.stats.sectTaskCount === undefined) parsed.stats.sectTaskCount = parsed.stats.bountyCount || 0;
      if (!parsed.achievements) parsed.achievements = {};
      if (!parsed.config) parsed.config = { speed: 1, autoSaveYears: 5, filterLogs: false, autoSelect: false, maxStarred: 10, intimateLength: "long", storyFontSize: "md", lastVenue: "auto", lastStyle: "tender", petals: true, music: true, sfx: true };
      if (!parsed.config.maxStarred) parsed.config.maxStarred = 10;
      if (!parsed.config.intimateLength) parsed.config.intimateLength = "long";
      if (!parsed.config.storyFontSize) parsed.config.storyFontSize = "md";
      if (!parsed.config.lastVenue) parsed.config.lastVenue = "auto";
      if (!parsed.config.lastStyle) parsed.config.lastStyle = "tender";
      if (parsed.config.petals === undefined) parsed.config.petals = true;
      if (!parsed.config.readingTheme) parsed.config.readingTheme = "dark";
      if (parsed.config.volume === undefined) parsed.config.volume = 0.75;
      if (!parsed.config.savedSquadIds) parsed.config.savedSquadIds = [];
      if (parsed.config.autoPauseMinorEvents === undefined) parsed.config.autoPauseMinorEvents = true;
      if (parsed.config.notifyOnSlip === undefined) parsed.config.notifyOnSlip = true;
      if (!parsed.config.narrativePref) parsed.config.narrativePref = "balanced";
      // Pad dans array to 17 slots cleanly for saves created before fertility items existed
      while (parsed.dans.length < app.DANS.length) parsed.dans.push(0);
      var all = [parsed.protagonist];
      for (var k in parsed.persons) {
        if (Object.prototype.hasOwnProperty.call(parsed.persons, k)) all.push(parsed.persons[k]);
      }
      for (var i = 0; i < all.length; i++) {
        var p = all[i];
        if (p.rearVirgin === undefined) p.rearVirgin = !p.lostYang;
        if (p.fertilityBuff === undefined) p.fertilityBuff = 0;
        if (p.contraceptiveBuff === undefined) p.contraceptiveBuff = 0;
        if (!p.concubineIds) p.concubineIds = [];
        if (p.isConsortOfProtag === undefined) p.isConsortOfProtag = false;
        if (p.nicknameForProtag === undefined) p.nicknameForProtag = "";
        if (p.memoNote === undefined) p.memoNote = "";
        if (p.originId === undefined) {
          if (p.isProtagonist) p.originId = parsed.originId || "hehuan_heir";
          else if (p.specialType) p.originId = "";
          else {
            var fbOrig = app.pickOriginForPerson ? app.pickOriginForPerson(p.fami, p.job) : null;
            p.originId = fbOrig ? fbOrig.id : "scholar_noble";
          }
        }
        if (!p.lifeEpisodes || !p.lifeEpisodes.length) {
          var epOg = p.originId && app.getOriginById ? app.getOriginById(p.originId) : null;
          p.lifeEpisodes = app.generateCharacterBackstory ? app.generateCharacterBackstory(p, epOg) : [];
        }
        if (p.lastPrenatalMonth === undefined) p.lastPrenatalMonth = -99;
        if (p.locFami === undefined) p.locFami = p.fami;
        if (p.guestUntilDay === undefined) p.guestUntilDay = 0;
        if (p.wantedBounty === undefined) p.wantedBounty = 0;
        if (p.postpartumDays === undefined) p.postpartumDays = 0;
        if (p.lastPostpartumCareDay === undefined) p.lastPostpartumCareDay = 0;
        if (p.lastSeduceMonth === undefined) p.lastSeduceMonth = -99;
        if (p.lactationDays === undefined) p.lactationDays = 0;
        if (p.lastTutorYear === undefined) p.lastTutorYear = 0;
        if (p.customPortrait === undefined) p.customPortrait = "";
        if (p.lastSparMonth === undefined) p.lastSparMonth = -99;
        if (!p.toddlerPortraitKey) p.toddlerPortraitKey = app.pickToddlerPortrait ? app.pickToddlerPortrait(parsed) : "toddler_1";
        if (!p.kidPortraitKey) p.kidPortraitKey = app.pickKidPortrait ? app.pickKidPortrait(parsed) : "kid_1";
        if (!p.youthPortraitKey) p.youthPortraitKey = app.pickYouthPortrait ? app.pickYouthPortrait(parsed) : "youth_disciple";
        if (p.protagChildPortraitKey === undefined) {
          p.protagChildPortraitKey = (!p.isProtagonist && p.parents && p.parents.indexOf(0) !== -1 && app.pickProtagChildPortrait)
            ? app.pickProtagChildPortrait(parsed) : null;
        }
        if (p.useSectUniform === undefined) p.useSectUniform = false;
        if (!p.milestonesDone) p.milestonesDone = {};
        if (p.romanceTitle === undefined) p.romanceTitle = "";
        if (!p.childMilestonesDone) p.childMilestonesDone = {};
        if (p.constitution === undefined) p.constitution = "";
        if (p.isCauldron === undefined) p.isCauldron = false;
        if (p.cauldronObedience === undefined) p.cauldronObedience = 0;
        if (p.cauldronAffinity === undefined) p.cauldronAffinity = 0;
        if (p.cauldronOrigin === undefined) p.cauldronOrigin = "";
        if (p.meridianInjuryDays === undefined) p.meridianInjuryDays = 0;
        if (p.spiritRestDays === undefined) p.spiritRestDays = 0;
        if (p.abductedBy === undefined) p.abductedBy = null;
        if (p.blessedMarriage === undefined) p.blessedMarriage = false;
        if (p.lewdness === undefined) {
          if (p.isProtagonist) {
            var dc = (parsed.stats && parsed.stats.dualCount) || 0;
            p.lewdness = clamp(dc * 5 + (p.rearVirgin ? 0 : 8), 0, 100);
          } else {
            p.lewdness = p.age < 16 ? 0 : clamp((p.rearVirgin === false || p.lostYang ? 22 : 4) + (p.fami === 0 ? 10 : 0), 0, 65);
          }
        }
      }
      if (parsed.config && !parsed.config.uiFontSize) parsed.config.uiFontSize = "lg";
      if (!parsed.eventCooldowns) parsed.eventCooldowns = {};
      if (!parsed.recentModalCooldowns) parsed.recentModalCooldowns = {};
      if (!parsed.claimedRealmQuests) parsed.claimedRealmQuests = {};
      // Repair any legacy urgent_rescue blood-letter slips from older saves so reply buttons appear cleanly!
      if (parsed.jadeSlips && parsed.jadeSlips.length) {
        for (var si = 0; si < parsed.jadeSlips.length; si++) {
          var sl = parsed.jadeSlips[si];
          if (sl && (sl.templateId === "urgent_rescue" || sl.category === "urgent_rescue")) {
            sl.category = "urgent_rescue";
            if (!sl.year) sl.year = parsed.year || 1;
            if (!sl.month) sl.month = parsed.month || 1;
            if (!sl.day) sl.day = parsed.day || 1;
            if (!sl.choices || !sl.choices.length) {
              sl.choices = [
                { label: "立刻動身 · 千里殺上敵巢破陣營救！", desc: "立即發動營救戰役", actionType: "rescueNow", love: 4, lust: 2, reply: "你捏緊染血玉簡殺意沸騰，隨即御劍直撲敵巢營救！" },
                { label: "飛訊原宗長老協同施壓營救", desc: "免費 · 大幅提升其原宗門派強者救人機率 (+30%)", actionType: "sectPressure", love: 6, lust: 0, reply: "你即刻飛訊對方原宗門長老通報密室行蹤並回信寬慰！" },
                { label: "暗傳破禁秘符與 300 靈石助其自行脫逃", desc: "消耗 300 靈石 · 大幅提升其自行逃脫機率 (+32%)", actionType: "smuggleEscape", moneyCost: 300, love: 8, lust: 3, reply: "你暗渡破禁靈符入密室，囑咐其伺機掙斷鎖鏈突圍！" }
              ];
            }
            // Auto-archive stale urgent_rescue blood-letter slips if sender is no longer abducted or dead!
            var sSender = parsed.persons && parsed.persons[sl.senderId];
            if (!sl.replied && (!sSender || !sSender.live || sSender.abductedBy === null || sSender.abductedBy === undefined)) {
              sl.replied = true;
              sl.replyText = "【已結案歸檔】該名修士已非遭擄受困狀態，此封舊日求救血書已自動結案。";
            }
          }
        }
      }
      // Repair existing married NPC couples: ensure proper consummation (lostYang & rearVirgin), clear invalid guest stays & sync consort slots
      var repairedPairs = {};
      for (var mk in parsed.persons) {
        if (!Object.prototype.hasOwnProperty.call(parsed.persons, mk)) continue;
        var mp = parsed.persons[mk];
        if (mp && mp.partnerId !== null && mp.partnerId !== undefined && mp.partnerId !== 0) {
          mp.guestUntilDay = 0;
          mp.isConsortOfProtag = false;
          var mate = parsed.persons[mp.partnerId];
          if (mate && !repairedPairs[mp.id]) {
            repairedPairs[mp.id] = true;
            repairedPairs[mate.id] = true;
            this.consummateNpcMarriage(mp, mate);
          }
        }
      }
      if (parsed.protagonist && Array.isArray(parsed.protagonist.concubineIds)) {
        var seenC = {};
        parsed.protagonist.concubineIds = parsed.protagonist.concubineIds.filter(function (cid) {
          if (seenC[cid]) return false;
          var cp = parsed.persons && parsed.persons[cid];
          if (!cp || !cp.isConsortOfProtag || cp.partnerId === 0 || (cp.partnerId !== null && cp.partnerId !== undefined)) return false;
          seenC[cid] = true;
          return true;
        });
      }
      this.syncCustomSectRegistry(parsed);
      return parsed;
    },

    serializeWorld: function () {
      if (!this.world) return "";
      var clone = JSON.parse(JSON.stringify(this.world));
      clone.pendingModals = []; // Do not serialize modal closures
      return JSON.stringify(clone);
    },

    listSaveSlots: function () {
      var metas = {};
      try {
        var raw = localStorage.getItem(SLOT_META_KEY);
        if (raw) metas = JSON.parse(raw) || {};
      } catch (e) {}

      // Auto-migrate legacy single save into slot 1 if slot 1 is empty
      try {
        if (!metas[1] && localStorage.getItem(SAVE_KEY)) {
          var leg = JSON.parse(localStorage.getItem(SAVE_KEY));
          if (leg && leg.protagonist) {
            localStorage.setItem(SLOT_PREFIX + "1", localStorage.getItem(SAVE_KEY));
            metas[1] = this.buildSlotMeta(leg);
            localStorage.setItem(SLOT_META_KEY, JSON.stringify(metas));
          }
        }
      } catch (e2) {}

      var out = [];
      for (var s = 1; s <= app.MAX_SAVE_SLOTS; s++) {
        out.push({ slot: s, meta: metas[s] || null });
      }
      return out;
    },

    buildSlotMeta: function (w) {
      var p = w.protagonist;
      var now = new Date();
      var stamp = now.getFullYear() + "/" + (now.getMonth() + 1) + "/" + now.getDate() + " " +
        String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
      var sName = p.fami === 100 ? (w.customSectName || "自創仙宗") : (p.fami === 9 ? "自由散修" : ((app.SECTS[p.fami] && app.SECTS[p.fami].name) || "本宗"));
      var activeDiscCnt = this.getActiveDisciples(p, w).length;
      return {
        name: p.name,
        role: p.role,
        portraitKey: p.portraitKey,
        realm: app.getRealmText(p.levelL, p.levelS),
        year: w.year,
        generation: w.generation || 1,
        sectName: sName,
        discipleCount: activeDiscCnt,
        hasPartner: p.partnerId !== null,
        slotNote: w.slotNote || "",
        reincarnation: w.reincarnation || 1,
        childrenCount: (p.childrenIds || []).length,
        pregnant: !!p.pregnant,
        savedAt: stamp
      };
    },

    setSlotNote: function (slotNum, rawNote) {
      var s = clamp(parseInt(slotNum, 10) || 1, 1, app.MAX_SAVE_SLOTS);
      var clean = String(rawNote || "").trim().slice(0, 18);
      try {
        var metas = JSON.parse(localStorage.getItem(SLOT_META_KEY) || "{}") || {};
        if (metas[s]) {
          metas[s].slotNote = clean;
          localStorage.setItem(SLOT_META_KEY, JSON.stringify(metas));
        }
        if (this.world && this.world.activeSlot === s) {
          this.world.slotNote = clean;
          this.saveToSlot(s, true);
        }
        this.emit("toast", clean ? ("已為存檔槽 " + s + " 標記備註：「" + clean + "」") : ("已清除存檔槽 " + s + " 備註"));
        return true;
      } catch (e) {
        return false;
      }
    },

    saveToSlot: function (slotNum, silent) {
      if (!this.world) return false;
      var s = clamp(slotNum || this.world.activeSlot || 1, 1, app.MAX_SAVE_SLOTS);
      this.world.activeSlot = s;
      try {
        var json = this.serializeWorld();
        localStorage.setItem(SLOT_PREFIX + s, json);
        localStorage.setItem(SAVE_KEY, json);
        localStorage.setItem(BACKUP_KEY, json);
        var metas = {};
        try { metas = JSON.parse(localStorage.getItem(SLOT_META_KEY) || "{}") || {}; } catch (e0) {}
        metas[s] = this.buildSlotMeta(this.world);
        metas.autoBackup = metas[s];
        localStorage.setItem(SLOT_META_KEY, JSON.stringify(metas));
        if (!silent) this.emit("toast", "已儲存至離線存檔槽 " + s + "（並同步自動快照備份）！");
        return true;
      } catch (e) {
        if (!silent) this.emit("toast", "瀏覽器儲存空間不足，請使用「匯出存檔」備份至本機檔案。");
        return false;
      }
    },

    getAutoBackupMeta: function () {
      try {
        var metas = JSON.parse(localStorage.getItem(SLOT_META_KEY) || "{}") || {};
        return metas.autoBackup || null;
      } catch (e) { return null; }
    },

    restoreAutoBackupSnapshot: function () {
      try {
        var raw = localStorage.getItem(BACKUP_KEY);
        if (!raw) {
          this.emit("toast", "尚無自動快照備份可還原！");
          return false;
        }
        var parsed = this.normalizeLoadedWorld(JSON.parse(raw));
        if (!parsed || !parsed.protagonist) return false;
        this.world = parsed;
        if (!parsed.bounties || parsed.bounties.length === 0) this.refreshMonthlyBounties();
        if (!parsed.sectTasks || parsed.sectTasks.length === 0) this.refreshMonthlySectTasks(false);
        this.paused = false;
        this.modalPaused = false;
        this.uiPaused = false;
        this.emit("worldInit", parsed);
        this.emit("toast", "已從自動快照備份還原至第 " + parsed.year + " 年！");
        return true;
      } catch (e) {
        this.emit("toast", "快照備份還原失敗。");
        return false;
      }
    },

    saveGame: function (silent) {
      return this.saveToSlot(this.world ? this.world.activeSlot : 1, silent);
    },

    hasSave: function () {
      var slots = this.listSaveSlots();
      for (var i = 0; i < slots.length; i++) {
        if (slots[i].meta) return true;
      }
      return false;
    },

    loadFromSlot: function (slotNum) {
      try {
        var raw = localStorage.getItem(SLOT_PREFIX + slotNum);
        if (!raw && slotNum === 1) raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(BACKUP_KEY);
        if (!raw) return false;
        var parsed = this.normalizeLoadedWorld(JSON.parse(raw));
        if (!parsed || !parsed.protagonist) return false;
        parsed.activeSlot = slotNum;
        this.world = parsed;
        if (!parsed.bounties || parsed.bounties.length === 0) this.refreshMonthlyBounties();
        if (!parsed.sectTasks || parsed.sectTasks.length === 0) this.refreshMonthlySectTasks(false);
        this.paused = false;
        this.modalPaused = false;
        this.uiPaused = false;
        app.Audio.setMusic(parsed.config.music);
        app.Audio.setSfx(parsed.config.sfx);
        this.emit("worldInit", parsed);
        return true;
      } catch (e) {
        return false;
      }
    },

    loadGame: function () {
      var slots = this.listSaveSlots();
      for (var i = 0; i < slots.length; i++) {
        if (slots[i].meta) return this.loadFromSlot(slots[i].slot);
      }
      return false;
    },

    deleteSaveSlot: function (slotNum) {
      try {
        localStorage.removeItem(SLOT_PREFIX + slotNum);
        var metas = JSON.parse(localStorage.getItem(SLOT_META_KEY) || "{}") || {};
        delete metas[slotNum];
        localStorage.setItem(SLOT_META_KEY, JSON.stringify(metas));
      } catch (e) {}
    },

    importSaveJson: function (jsonText) {
      try {
        var parsed = this.normalizeLoadedWorld(JSON.parse(jsonText));
        if (!parsed || !parsed.protagonist || !parsed.persons) return false;
        this.world = parsed;
        if (!parsed.bounties || parsed.bounties.length === 0) this.refreshMonthlyBounties();
        if (!parsed.sectTasks || parsed.sectTasks.length === 0) this.refreshMonthlySectTasks(false);
        this.paused = false;
        this.modalPaused = false;
        this.uiPaused = false;
        this.saveToSlot(parsed.activeSlot || 1, true);
        this.emit("worldInit", parsed);
        return true;
      } catch (e) {
        return false;
      }
    },

    deleteSave: function () {
      try {
        localStorage.removeItem(SAVE_KEY);
        localStorage.removeItem(BACKUP_KEY);
        for (var s = 1; s <= app.MAX_SAVE_SLOTS; s++) localStorage.removeItem(SLOT_PREFIX + s);
        localStorage.removeItem(SLOT_META_KEY);
      } catch (e) {}
    }
  };

  app.Engine = Engine;
})(window.XianApp);
