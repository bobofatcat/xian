/* Core simulation engine for Xianxia All-Male Cultivation RPG (offline edition). */
window.XianApp = window.XianApp || {};

(function (app) {
  "use strict";

  var SAVE_KEY = "xian_allmale_save_v1";
  var BACKUP_KEY = "xian_allmale_backup_v1";
  var SLOT_PREFIX = "xian_allmale_slot_";
  var SLOT_META_KEY = "xian_allmale_slots_meta_v1";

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
      youthPortraitKey: app.pickYouthPortrait ? app.pickYouthPortrait(world) : "youth_disciple",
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
      rearVirgin: opts.rearVirgin !== undefined ? !!opts.rearVirgin : true,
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
      lastPrenatalMonth: -99
    };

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

    getSectJobText: function (p) {
      if (p.specialType === "sword") return "本命劍靈";
      if (p.specialType === "dragon") return "契約龍君";
      if (p.specialType === "phoenix") return "契約鳳君";
      var sect = app.SECTS[p.fami] || app.SECTS[0];
      var jobName = sect.jobs[p.job] || sect.jobs[0];
      return sect.name + jobName;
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

    getEquipBonus: function (p, effectType) {
      var sum = 0;
      if (!p || !p.equipped) return 0;
      for (var i = 0; i < p.equipped.length; i++) {
        var eq = p.equipped[i];
        if (eq && eq.effectType === effectType) {
          sum += eq.value;
        }
      }
      return sum;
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
      return realm.baseAge + (p.ageBonus || 0);
    },

    getMaxExp: function (p) {
      var realm = app.REALMS[clamp(p.levelL, 0, 9)];
      var stageScale = p.levelL === 0 ? (1 + p.levelS * 0.18) : (1 + p.levelS * 0.35);
      return Math.round(realm.baseExp * stageScale);
    },

    getMaxExp1: function (p) {
      var realm = app.REALMS[clamp(p.levelL, 0, 9)];
      return Math.round(realm.baseExp1 * (1 + p.levelS * 0.15));
    },

    getDailyExp: function (p) {
      var realm = app.REALMS[clamp(p.levelL, 0, 9)];
      var lg = app.LINGGEN_TYPES[p.linggen] || app.LINGGEN_TYPES[7];
      var base = realm.baseExp / 160;
      var tagMult = 1 + this.getTagStat(p, "expMult");
      var equipMult = 1 + this.getEquipBonus(p, "expPct") / 100;
      return Math.max(2, base * lg.expMult * tagMult * equipMult);
    },

    getMaxAtk: function (p, world) {
      var w = world || this.world;
      var realm = app.REALMS[clamp(p.levelL, 0, 9)];
      var lg = app.LINGGEN_TYPES[p.linggen] || app.LINGGEN_TYPES[7];
      var stageScale = p.levelL === 0 ? (1 + p.levelS * 0.10) : (1 + p.levelS * 0.25);
      var tagMult = 1 + this.getTagStat(p, "atkMult");
      var equipMult = 1 + this.getEquipBonus(p, "atkPct") / 100;
      var skillMult = 1;
      var swordMult = 1;
      if (p.isProtagonist && w) {
        skillMult = 1 + (w.skills.skill1 - 1) * 0.10;
        if (w.sword.spiritId !== null) swordMult = 3;
        else if (w.sword.forged) swordMult = 2;
      }
      return Math.max(10, Math.round(realm.baseAtk * stageScale * lg.atkMult * Math.max(0.3, tagMult) * equipMult * skillMult * swordMult));
    },

    getBreakthroughRate: function (p) {
      var realm = app.REALMS[clamp(p.levelL, 0, 9)];
      var base = realm.lvupRate;
      var isMajor = (p.levelL === 0 && p.levelS >= 9) || (p.levelL > 0 && p.levelS >= 3);
      if (!isMajor) base += 28; // Minor stages are easier to advance
      var total = base + (p.lvupBonus || 0) + this.getTagStat(p, "lvupAdd") + this.getEquipBonus(p, "lvupAdd");
      return clamp(Math.round(total * 10) / 10, 1, 100);
    },

    getDeathRate: function (p) {
      var isMajor = (p.levelL === 0 && p.levelS >= 9) || (p.levelL > 0 && p.levelS >= 3);
      if (!isMajor || p.levelL < 6) return 0;
      var realm = app.REALMS[clamp(p.levelL, 0, 9)];
      var rate = realm.deathRate - (p.fuBonus || 0) - this.getTagStat(p, "deathReduce") - this.getEquipBonus(p, "deathSub");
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
      if (npc.partnerId === 0) base = 0;
      return clamp(base, 15, 85);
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
      var realmFactor = 1 + Math.max(0, npc.levelL - protag.levelL) * 0.25;
      var roleBonus = this.areRolesNaturalPair(protag.role, npc.role) ? 15 : 0;
      return Math.round((100 + skillBonus + partnerBonus + tacitBonus + roleBonus) * realmFactor);
    },

    areRolesNaturalPair: function (roleA, roleB) {
      if (roleA === "hu" || roleB === "hu") return true;
      return (roleA === "gong" && roleB === "shou") || (roleA === "shou" && roleB === "gong");
    },

    resolveTopBottom: function (a, b, chosenTopId) {
      if (chosenTopId === a.id) return { top: a, bottom: b };
      if (chosenTopId === b.id) return { top: b, bottom: a };
      if (a.role === "gong" && b.role !== "gong") return { top: a, bottom: b };
      if (b.role === "gong" && a.role !== "gong") return { top: b, bottom: a };
      if (a.role === "shou" && b.role !== "shou") return { top: b, bottom: a };
      if (b.role === "shou" && a.role !== "shou") return { top: a, bottom: b };
      return Math.random() < 0.5 ? { top: a, bottom: b } : { top: b, bottom: a };
    },

    getJourneyDays: function (world) {
      var w = world || this.world;
      var protag = w.protagonist;
      var base = 18 + Math.min(45, w.journeyCount * 1.4);
      var skillReduce = Math.min(0.60, (w.skills.skill2 - 1) * 0.01);
      var equipReduce = Math.min(0.25, this.getEquipBonus(protag, "journeyPct") / 100);
      return Math.max(6, Math.round(base * (1 - skillReduce - equipReduce)));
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
        highlight: opts.highlight || null // 'gold' | 'pink' | 'danger' | 'pregnant'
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
          gardenDays: 0,
          lastHarvestText: "靈田初闢，靜待首批靈草成熟",
          totalCrafted: 0,
          totalForged: 0
        },
        bounties: [],
        stats: {
          dualCount: 0,
          groupCount: 0,
          maxGroupSize: 0,
          expeditionCount: 0,
          bountyCount: 0,
          twinsCount: 0,
          matchmakeCount: 0,
          buddhaDual: false,
          swordDual: false,
          demonDual: false,
          brokeAnyRear: false
        },
        achievements: {},
        sword: { forged: false, exp: 0, expMax: 18000, spiritId: null },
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
          petals: true,
          music: true,
          sfx: true
        },
        soulBondCarryName: setup.soulBondCarryName || null
      };

      this.world = world;

      // Create Protagonist
      var protag = createPerson(world, {
        isProtagonist: true,
        name: (setup.name || app.PROTAGONIST_DEFAULT_NAME).trim() || app.PROTAGONIST_DEFAULT_NAME,
        role: setup.role || "shou",
        fami: 0,
        job: 0,
        age: setup.age || 18,
        birthMonth: setup.birthMonth || 5,
        birthDay: setup.birthDay || 18,
        linggen: setup.linggen || generateLinggen(true),
        portraitKey: setup.portraitKey || "sect_0_1",
        portraitVariant: setup.portraitVariant || 0,
        levelL: 0,
        levelS: 0,
        known: true,
        tags: [0, 4] // 親切, 氣運之子
      });
      world.protagonist = protag;

      // Give 1 starter equipment
      var starterEquip = app.createRandomEquipment(1);
      protag.equipped[starterEquip.slot] = starterEquip;
      protag.atk = this.getMaxAtk(protag, world);

      // Populate the 10 sects with rich male cultivators from NAME_POOL
      this.populateInitialWorld(world, protag);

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

      this.addLog(app.pLink(protag) + "拜入合歡宗，開啟了屬於自己的修仙與情緣手札。", {
        aboutProtag: true,
        highlight: "gold",
        personIds: [0]
      });
      this.addLog(app.pLink(protag) + "在宗門裡認識了負責引領修行的師兄" + app.pLink(seniorBro) + "。點擊黃色人名可查看個人資訊並選擇關注，在中央介面與之增進感情或親密雙修。", {
        aboutProtag: true,
        personIds: [0, seniorBro.id]
      });

      world.action.maxProgress = this.getJourneyDays(world);
      this.refreshMonthlyBounties();
      this.paused = false;
      this.modalPaused = false;
      this.saveGame(true);
      this.emit("worldInit", world);
      return world;
    },

    populateInitialWorld: function (world, protag) {
      var sectIds = app.SECT_LIST;
      for (var i = 0; i < sectIds.length; i++) {
        var fid = sectIds[i];
        var sect = app.SECTS[fid];

        // 1. Sect Leader
        var leaderJob = fid === 8 ? 2 : 3;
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

        // 3. 2 Elders / Peak Masters
        for (var e = 0; e < 2; e++) {
          var elderJob = (sect.jobs[2] && e === 0) ? 2 : 1;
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
        if (cur.job === 0 && !cur.masterId && Math.random() < 0.35) {
          var elders = npcs.filter(function (x) { return x.fami === cur.fami && x.job >= 1 && x.levelL > cur.levelL; });
          if (elders.length > 0) {
            var mst = pick(elders);
            cur.masterId = mst.id;
            mst.discipleIds.push(cur.id);
          }
        }
      }
      // Seed 3 initial Dao-partner male couples
      for (var c = 0; c < 3; c++) {
        var singles = npcs.filter(function (x) { return !x.partnerId && x.fami !== 6; });
        if (singles.length >= 2) {
          var p1 = pick(singles);
          var compatibles = singles.filter(function (x) { return x.id !== p1.id && this.areRolesNaturalPair(p1.role, x.role); }.bind(this));
          if (compatibles.length > 0) {
            var p2 = pick(compatibles);
            p1.partnerId = p2.id;
            p2.partnerId = p1.id;
            p1.lostYang = true;
            p2.lostYang = true;
            var posInit = this.resolveTopBottom(p1, p2);
            posInit.bottom.rearVirgin = false;
            posInit.bottom.firstRearBreakerId = posInit.top.id;
            posInit.bottom.firstRearBreakerName = posInit.top.name;
          }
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
        if (!self.world || self.paused || self.modalPaused || self.world.gameEnded) return;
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
        if (this.modalPaused || this.world.gameEnded) break;
        this.tickDay();
      }
      this.emit("tick", this.world);
    },

    // --- Core Daily Tick ---

    tickDay: function () {
      var w = this.world;
      var protag = w.protagonist;
      if (!protag.live || protag.fly) return;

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

      // Forced healing check (<30% maxAtk)
      var protagMaxAtk = this.getMaxAtk(protag, w);
      if (protag.atk < protagMaxAtk * 0.3 && w.action.type !== "heal" && !w.imprisonedBy) {
        w.action = { type: "heal", targetId: null, progress: 0, maxProgress: 100, topId: null, creampie: true };
        this.addLog(app.pLink(protag) + "傷勢過重，被迫進入養傷狀態。", { aboutProtag: true, highlight: "danger", personIds: [0] });
      }

      // 2. Protagonist current action progress
      this.tickProtagAction(totalDays);

      // 3. Pregnancy ticks for protagonist & all NPCs
      this.tickPregnancies();

      // 3b. Cave Abode daily spirit vein & spirit garden production
      this.tickAbode();

      // 4. All NPCs daily passive updates & autonomous world simulation
      var npcIds = Object.keys(w.persons);
      for (var i = 0; i < npcIds.length; i++) {
        var npc = w.persons[npcIds[i]];
        if (!npc.live || npc.fly) continue;
        this.tickPersonPassive(npc, totalDays, newYear);

        // Affection & lust decay for known NPCs
        if (npc.known && w.action.targetId !== npc.id) {
          var gap = totalDays - (npc.lastContactDay || 0);
          if (gap > 90 && npc.love > 0 && npc.love < 100 && !npc.specialType) {
            var decayRate = 0.03;
            if (npc.tags.indexOf(9) !== -1) decayRate *= 0.45; // 專情
            if (npc.tags.indexOf(10) !== -1) decayRate *= 1.8; // 多情
            npc.love = Math.max(0, npc.love - decayRate);
          }
          if (gap > 60 && npc.lust > 0) {
            npc.lust = Math.max(0, npc.lust - 0.04);
          }
        }
      }

      // 5. Autonomous NPC events (2-3 rolls per day so world stays vibrant without flooding)
      if (Math.random() < 0.42) {
        this.runAutonomousWorldEvent();
      }
      // Monthly NPC-NPC intimacy & marriage & birth dynamics + monthly bounty board refresh
      if (newMonth) {
        this.runMonthlyWorldDynamics();
        this.refreshMonthlyBounties();
      }

      // Scheduled World Events: Sect Tournament (every 3 years, M6 D15) & Grand Auction (every 2 years, M11 D15)
      if (w.month === 6 && w.day === 15 && w.year % 3 === 0 && w.imprisonedBy === null) {
        this.triggerSectTournament();
      }
      if (w.month === 11 && w.day === 15 && w.year % 2 === 0 && w.imprisonedBy === null) {
        this.triggerGrandAuction();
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
        // High-love starred NPCs send birthday gifts!
        var starred = this.getStarredPersons().filter(function (x) { return x.live && !x.fly && x.love >= 45; });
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
          this.addLog(app.pLink(giver) + "記得" + app.pLink(protag) + "的生辰，特地將" + giftName + "作為生日禮物獻上。", {
            aboutProtag: true,
            isBirthday: true,
            personIds: [0, giver.id]
          });
        }
      } else if (p.starred && p.love >= 35 && Math.random() < 0.6) {
        p.love = clamp(p.love + 3, 0, 100);
        this.addLog(app.pLink(protag) + "為" + app.pLink(p) + "慶賀生辰，" + app.pLink(p) + "眉眼柔和，心中暖洋洋的。", {
          aboutProtag: true,
          isBirthday: true,
          personIds: [0, p.id]
        });
      }

      // Child Growth Milestones (Age 6 Sect Enrollment Ceremony & Age 15 Coming-of-Age Ceremony)
      if (!p.isProtagonist && p.live && !p.fly && p.parents && p.parents.indexOf(0) !== -1) {
        if (p.age === 6) {
          this.queueModal({
            type: "sectPicker",
            title: "愛子六歲測靈 · 拜師典禮",
            body: "愛子「" + p.name + "」（" + app.ROLES[p.role].name + " · 資質：" + this.getLinggenText(p) + "）已年滿六歲，靈脈初開！\n請為愛子擇一仙門拜師學藝（成年後將換上所選宗門之正式仙袍）：",
            targetPersonId: p.id
          });
        } else if (p.age === 15) {
          p.exp = Math.min(this.getMaxExp(p), p.exp + 500);
          p.lvupBonus += 6;
          p.atk = this.getMaxAtk(p, w);
          var cSect = app.SECTS[p.fami] ? app.SECTS[p.fami].name : "合歡宗";
          this.addLog(
            "【冠禮成年】愛子" + app.pLink(p) + "年滿十五歲行加冠大禮，褪去稚氣換上" + cSect + "正式仙袍，修為與突破機緣皆獲增幅！（已可於系統設定選擇由其繼承衣缽）",
            { aboutProtag: true, highlight: "gold", personIds: [0, p.id] }
          );
          this.addMemory({
            type: "milestone",
            title: "冠禮成年 · " + p.name + "長成",
            subtitle: cSect + "青年修士 · " + this.getLinggenText(p),
            paragraphs: ["光陰似箭，昔日繈褓中的孩童如今已長成玉樹臨風的翩翩少年。" + p.name + "在" + cSect + "完成加冠禮，換上一襲宗門正服，眉宇間既有雙親風韻，亦見獨立仙姿。"],
            results: ["成年立繪已正式解鎖", "靈氣 +500 · 突破機率 +6%", "現已具備繼承衣缽資格（可於設定切換由愛子續寫仙途）"],
            personIds: [0, p.id]
          });
          app.Audio.chime();
        }
      }
    },

    enrollChildInSect: function (childId, sectId) {
      var w = this.world;
      var child = this.getPerson(childId);
      if (!child || !app.SECTS[sectId]) return;
      child.fami = sectId;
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
        if (c && c.live && !c.fly && c.age >= 15) out.push(c);
      }
      return out;
    },

    inheritAsChild: function (childId) {
      var w = this.world;
      var oldProtag = w.protagonist;
      var heir = this.getPerson(childId);
      if (!heir || !heir.live || heir.fly || heir.age < 15) {
        this.emit("toast", "該子嗣尚未成年或無法繼承衣缽（需在世且年滿 15 歲）。");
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

      // Remap logs, memories & world pointers
      for (var li = 0; li < w.logs.length; li++) {
        w.logs[li].text = remapTextLinks(w.logs[li].text);
      }
      for (var mi = 0; mi < (w.memories || []).length; mi++) {
        w.memories[mi].personIds = remapArr(w.memories[mi].personIds);
      }
      if (w.sword.spiritId !== null) w.sword.spiritId = remap(w.sword.spiritId);
      if (w.egg.petId !== null) w.egg.petId = remap(w.egg.petId);

      // Update map & protagonist slot
      delete w.persons[heirOldId];
      oldProtag.isProtagonist = false;
      oldProtag.known = true;
      oldProtag.starred = true;
      oldProtag.love = 95;
      w.persons[oldId] = oldProtag;

      heir.isProtagonist = true;
      heir.known = true;
      heir.starred = false;
      heir.concubineIds = heir.concubineIds || [];
      w.protagonist = heir;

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
        if (p.known) {
          this.addLog(app.pLink(p) + "壽元已盡，安然坐化。（可在個人資訊頁以仙靈延壽丹喚醒）", {
            aboutProtag: p.starred || p.partnerId === 0,
            highlight: p.starred ? "danger" : null,
            personIds: [p.id]
          });
        }
        this.handleSectSuccession(p);
      }
    },

    // --- Protagonist Actions ---

    setAction: function (type, targetId, extra) {
      var w = this.world;
      var protag = w.protagonist;
      if (!protag.live || w.gameEnded) return false;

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

      // Leaving a high-lust (>95) stronger NPC may trigger imprisonment!
      if (w.action.targetId && w.action.targetId !== targetId && w.imprisonedBy === null) {
        var prevNpc = this.getPerson(w.action.targetId);
        if (prevNpc && prevNpc.live && !prevNpc.fly && prevNpc.lust >= 100 && prevNpc.atk > protag.atk && !prevNpc.specialType) {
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

      if (type === "act2") {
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
      if (w.imprisonedBy !== null) {
        this.emit("toast", "正遭囚禁中，無法外出探索！");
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
        var edrain = Math.min(protag.exp, Math.max(25, this.getDailyExp(protag) * 1.6));
        if (edrain <= 1) {
          this.addLog("丹田餘裕靈氣不足，暫停照料靈蛋，轉為遊歷。", { aboutProtag: true });
          this.setAction("journey");
          return;
        }
        protag.exp -= edrain;
        w.egg.exp += edrain;
        if (w.egg.exp >= w.egg.expMax) {
          this.hatchSpiritPet();
        }
      } else if (act.type === "act1") {
        var npc = this.getPerson(act.targetId);
        if (!npc || !npc.live || npc.fly) {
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
        if (!partner || !partner.live || partner.fly) {
          this.setAction("journey");
          return;
        }
        if (partner.exp1 < 8) {
          this.addLog(app.pLink(partner) + "的精氣已近枯竭，兩人溫存片刻後暫停了雙修。", { aboutProtag: true, personIds: [0, partner.id] });
          this.setAction(w.imprisonedBy ? "act4" : "journey");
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

        // First-time Yuan Yang extraction
        if (!partner.lostYang) {
          this.extractYuanYang(protag, partner);
        }

        // Every 15 days = 1 full intimate session -> rear hymen + 15% creampie pregnancy + drama!
        act.progress++;
        if (act.progress >= act.maxProgress) {
          act.progress = 0;
          var pos = this.resolveTopBottom(protag, partner, act.topId);
          this.breakRearVirginity(pos.top, pos.bottom, false);
          this.checkCreampiePregnancy(pos.top, pos.bottom, act.creampie, false);
          this.checkDualCultivationCaught(partner);
          this.checkSpiritJealousy(partner);
          // Chance of proposing marriage if love >= 80 & unmarried
          if (partner.love >= 80 && !partner.partnerId && !protag.partnerId && Math.random() < 0.22) {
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
        // Attempt to escape imprisonment
        var captor = this.getPerson(w.imprisonedBy);
        if (!captor || !captor.live || captor.fly) {
          w.imprisonedBy = null;
          this.setAction("journey");
          return;
        }
        act.progress++;
        if (act.progress >= act.maxProgress) {
          act.progress = 0;
          this.resolveEscapeAttempt(captor);
        }
      } else if (act.type === "act5") {
        var disc = this.getPerson(act.targetId);
        if (!disc || !disc.live || disc.fly) {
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
        personIds: entry.personIds || []
      });
      if (w.memories.length > 80) w.memories.length = 80;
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
      if (w.imprisonedBy !== null || Math.random() >= 0.18) return;
      var rivals = this.getStarredPersons().filter(function (x) {
        return x.id !== partner.id && x.live && !x.fly && x.love >= 55 && !x.specialType;
      });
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
        // High possessiveness -> jealous duel!
        visitor.lust = clamp(visitor.lust + 12, 0, 100);
        var d1 = Math.round(this.getMaxAtk(visitor, w) * 0.14);
        var d2 = Math.round(this.getMaxAtk(partner, w) * 0.14);
        visitor.atk = Math.max(1, visitor.atk - d1);
        partner.atk = Math.max(1, partner.atk - d2);
        this.addLog("【修羅場】" + vn + "登門拜訪竟撞破" + pn + "與" + bn + "帳中纏綿，當場醋火焚心拔劍相向，兩人纏鬥數十合皆負了傷！", {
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
      if (!npc || !npc.live || npc.fly) return null;
      if (!npc.known && w.imprisonedBy !== npc.id) {
        this.emit("toast", "你與 " + npc.name + " 素昧平生，尚無緣相識，請透過遊歷或秘境探索結緣！");
        return null;
      }

      var sect = app.SECTS[npc.fami];
      if (sect && sect.skill0Req && w.skills.skill0 < sect.skill0Req && !npc.specialType) {
        this.emit("toast", "心法《上善訣》需達 " + sect.skill0Req + " 級方可與" + sect.name + "男修雙修！");
        return null;
      }
      var threshold = this.getFeelThreshold(npc);
      if (npc.love < threshold && w.imprisonedBy !== npc.id) {
        this.emit("toast", npc.name + "對你的好感尚未達標（需 " + threshold + "，當前 " + Math.floor(npc.love) + "）。");
        return null;
      }
      if (npc.exp1 < 15) {
        this.emit("toast", npc.name + "精氣尚未恢復，請稍作歇息後再親密雙修。");
        return null;
      }

      var style = opts.style || "tender";
      var lengthMode = opts.lengthMode || (w.config && w.config.intimateLength) || "long";

      var pos = this.resolveTopBottom(protag, npc, chosenTopId);
      var isFirstTime = !npc.lostYang;
      var wasAlreadyPregnant = !!pos.bottom.pregnant;
      var yangGained = 0;
      if (isFirstTime) {
        yangGained = this.extractYuanYang(protag, npc);
      }

      // Check and break rear virginity (後穴處男膜) if unbroken!
      var brokeRearVirgin = this.breakRearVirginity(pos.top, pos.bottom, true);
      if (brokeRearVirgin && pos.top.isProtagonist) {
        yangGained += 2;
      }

      var eff = this.getDualEfficiency(protag, npc, w) / 100;
      if (style === "prop_jade") eff *= 1.15;
      var drain = Math.min(npc.exp1, Math.max(40, this.getMaxExp1(npc) * 0.22));
      npc.exp1 = Math.max(0, npc.exp1 - drain);
      var expGain = Math.round(drain * 2 * eff);
      protag.exp = Math.min(this.getMaxExp(protag), protag.exp + expGain);
      npc.exp = Math.min(this.getMaxExp(npc), npc.exp + Math.round(expGain * 0.85));

      var sdayAdd = 10 + (style === "prop_incense" ? 6 : 0);
      var loveAdd = 4 + (style === "tender" ? 3 : (style === "prop_rope" ? 2 : 0));
      var lustAdd = 6 + (style === "dominant" ? 6 : (style === "prop_rope" ? 4 : (style === "prop_incense" ? 3 : 0)));
      npc.sday = (npc.sday || 0) + sdayAdd;
      npc.love = clamp(npc.love + loveAdd, 0, 100);
      npc.lust = clamp(npc.lust + lustAdd, 0, 100);
      npc.lastContactDay = this.getTotalDays(w);

      // Snapshot fertility/tea buffs before rolling pregnancy
      var blockedByTea = creampie && !wasAlreadyPregnant && pos.bottom.contraceptiveBuff > 0;
      var effectiveRate = (pos.bottom.fertilityBuff > 0 || pos.top.fertilityBuff > 0)
        ? app.FERTILITY_BOOST_CHANCE : app.PREGNANCY_CHANCE;

      // Exact 15% pregnancy roll (or 45% with fertility incense, 0% with contraceptive tea)
      var becamePregnant = this.checkCreampiePregnancy(pos.top, pos.bottom, creampie, true);

      var scene = app.buildIntimateScene(w, pos.top, pos.bottom, creampie, becamePregnant, yangGained, expGain, isFirstTime, {
        brokeRearVirgin: brokeRearVirgin,
        isImprisoned: w.imprisonedBy === npc.id,
        wasAlreadyPregnant: wasAlreadyPregnant,
        effectiveRate: effectiveRate,
        blockedByTea: blockedByTea,
        style: style,
        lengthMode: lengthMode,
        venue: opts.venue || "auto"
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
        (brokeRearVirgin ? "，初破" + app.pLink(pos.bottom) + "後穴處男膜" : "") +
        (creampie ? "並深度內射交融" : "") + "，雙方修為精進" +
        (becamePregnant ? "，" + app.pLink(pos.bottom) + "因此身懷有孕！" : "。"),
        { aboutProtag: true, highlight: becamePregnant ? "pregnant" : "pink", personIds: [pos.top.id, pos.bottom.id] }
      );

      // Save memorable intimate encounter into the Romance Memory Album
      this.addMemory({
        type: brokeRearVirgin ? "firstRear" : (becamePregnant ? "pregnant" : "intimate"),
        title: scene.title,
        subtitle: scene.roleSummary,
        paragraphs: scene.paragraphs,
        results: scene.results,
        personIds: [pos.top.id, pos.bottom.id]
      });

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
      for (var i = 0; i < partnerIds.length; i++) {
        var p = this.getPerson(partnerIds[i]);
        if (!p || !p.live || p.fly || p.isProtagonist) {
          this.emit("toast", "所選同修夥伴中有人無法參與雙修。");
          return null;
        }
        if (!p.known && w.imprisonedBy !== p.id) {
          this.emit("toast", "你與 " + p.name + " 素昧平生，無法邀約共修！");
          return null;
        }
        if (p.age < 16) {
          this.emit("toast", p.name + " 尚未成年，無法參與雙修。");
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

      var allIds = [0].concat(partnerIds);
      var tops = (topIds || []).map(function (id) { return this.getPerson(id); }.bind(this)).filter(Boolean);
      var bottoms = (bottomIds || []).map(function (id) { return this.getPerson(id); }.bind(this)).filter(Boolean);
      if (tops.length === 0 || bottoms.length === 0) {
        this.emit("toast", "多人合歡至少需指定 1 位攻方與 1 位受方！");
        return null;
      }

      var style = opts.style || "tender";
      var lengthMode = opts.lengthMode || (w.config && w.config.intimateLength) || "long";
      var venue = opts.venue || "auto";
      var totalCount = allIds.length;
      var synergyMult = 1 + (partners.length - 1) * 0.14 + (style === "prop_jade" ? 0.15 : 0);

      var yangGained = 0;
      var totalExpGain = 0;
      var sdayAdd = 10 + (style === "prop_incense" ? 6 : 0);
      var loveAdd = 4 + (style === "tender" ? 3 : (style === "prop_rope" ? 2 : 0));
      var lustAdd = 7 + (style === "dominant" ? 6 : (style === "prop_rope" ? 4 : (style === "prop_incense" ? 3 : 0)));

      for (var k = 0; k < partners.length; k++) {
        var np = partners[k];
        if (!np.lostYang) yangGained += this.extractYuanYang(protag, np);
        var eff = (this.getDualEfficiency(protag, np, w) / 100) * synergyMult;
        var drain = Math.min(np.exp1, Math.max(35, this.getMaxExp1(np) * 0.20));
        np.exp1 = Math.max(0, np.exp1 - drain);
        var gain = Math.round(drain * 1.65 * eff);
        totalExpGain += gain;
        np.exp = Math.min(this.getMaxExp(np), np.exp + Math.round(gain * 0.85));
        np.sday = (np.sday || 0) + sdayAdd;
        np.love = clamp(np.love + loveAdd, 0, 100);
        np.lust = clamp(np.lust + lustAdd, 0, 100);
        np.lastContactDay = this.getTotalDays(w);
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
        lengthMode: lengthMode,
        venue: venue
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
        (brokeRearList.length ? "，初破" + brokeRearList.map(function (b) { return app.pLink(b.bottom); }).join("、") + "後穴處男膜" : "") +
        (creampie ? "並深度內射" : "") + "，周天靈氣暴漲" +
        (pregnantResults.length ? "，" + pregnantResults.map(function (pr) { return app.pLink(pr.bottom) + "（生父" + app.pLink(pr.top) + "）"; }).join("、") + "因此身懷有孕！" : "！"),
        { aboutProtag: true, highlight: pregnantResults.length ? "pregnant" : "pink", personIds: allIds }
      );

      this.addMemory({
        type: brokeRearList.length ? "firstRear" : (pregnantResults.length ? "pregnant" : "intimate"),
        title: scene.title,
        subtitle: scene.roleSummary,
        paragraphs: scene.paragraphs,
        results: scene.results,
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
      if (npc.lostYang) return 0;
      npc.lostYang = true;
      var realm = app.REALMS[clamp(npc.levelL, 0, 9)];
      var sect = app.SECTS[npc.fami] || app.SECTS[0];
      var gain = realm.yangYield + (sect.yangBonus || 0);
      if (npc.specialType === "sword") gain += 6;
      if (npc.specialType === "dragon" || npc.specialType === "phoenix") gain += 8;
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
      if (bottom.age < 16) return false;

      if (bottom.contraceptiveBuff > 0) {
        bottom.contraceptiveBuff--;
        return false;
      }

      var chance = app.PREGNANCY_CHANCE;
      if (bottom.fertilityBuff > 0) {
        bottom.fertilityBuff--;
        chance = app.FERTILITY_BOOST_CHANCE;
      } else if (top.fertilityBuff > 0) {
        top.fertilityBuff--;
        chance = app.FERTILITY_BOOST_CHANCE;
      }

      if (Math.random() < chance) {
        var twinRate = 0.12 + ((top.linggen <= 1 || bottom.linggen <= 1) ? 0.04 : 0);
        var isTwins = Math.random() < twinRate;
        bottom.pregnant = {
          fatherId: top.id,
          fatherName: top.name,
          days: 0,
          totalDays: app.PREGNANCY_DAYS,
          prenatalBoost: 0,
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

        // Month 2 (day 60): Multi-lover "Whose child is it?" pregnancy jealousy Shuraba!
        if (bearer.pregnant.days === 60 && bearer.isProtagonist) {
          var otherLovers = this.getStarredPersons().filter(function (x) {
            return x.id !== bearer.pregnant.fatherId && x.live && !x.fly && x.love >= 65 && !x.specialType;
          });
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

        // Month 3 (day 90): Morning sickness & father checks pulse
        if (bearer.pregnant.days === 90 && isProtagRelated) {
          var other3 = bearer.isProtagonist ? father : bearer;
          if (other3 && other3.live) {
            this.addLog(
              app.pLink(bearer) + "有孕已滿三月，偶感孕吐倦怠，" + app.pLink(other3) + "親自替其把脈梳理靈息，並熬製溫潤靈粥照料。",
              { aboutProtag: true, highlight: "pregnant", personIds: [bearer.id, other3.id] }
            );
          }
        }

        // Month 5 (day 150): Twins pulse discovery! (雙脈並跳)
        if (bearer.pregnant.days === 150 && bearer.pregnant.isTwins && isProtagRelated) {
          var other5 = bearer.isProtagonist ? father : bearer;
          this.addLog(
            "【雙脈並跳 · 雙生麟兒】懷胎五月把脈之時，竟探得" + app.pLink(bearer) + "腹中靈息一分為二、雙脈齊鳴——原來懷的竟是一對罕見的雙胞胎男嬰！" + (other5 ? app.pLink(other5) + "聞訊激動得眼眶泛熱。" : ""),
            { aboutProtag: true, highlight: "pregnant", personIds: [bearer.id].concat(other5 ? [other5.id] : []) }
          );
          app.Audio.chime();
        }

        // Month 6 (day 180): First fetal movement (胎動初現)
        if (bearer.pregnant.days === 180 && isProtagRelated) {
          var other6 = bearer.isProtagonist ? father : bearer;
          if (other6 && other6.live) {
            other6.love = clamp(other6.love + 4, 0, 100);
            this.addLog(
              "【胎動初現】" + app.pLink(bearer) + "懷胎六月小腹微隆，忽感腹中傳來輕微胎動，" + app.pLink(other6) + "伏在暖腹前靜靜傾聽，向來沉穩的眉眼瞬間柔和如水。",
              { aboutProtag: true, highlight: "pregnant", personIds: [bearer.id, other6.id] }
            );
          }
        }

        // Month 8 (day 240): Preparing baby talisman & cradle
        if (bearer.pregnant.days === 240 && isProtagRelated) {
          var other8 = bearer.isProtagonist ? father : bearer;
          if (other8 && other8.live) {
            this.addLog(
              app.pLink(bearer) + "臨盆將近，" + app.pLink(other8) + "早已親手備妥軟玉護身鎖與靈絲襁褓，寸步不離守在院中待產。",
              { aboutProtag: true, highlight: "pregnant", personIds: [bearer.id, other8.id] }
            );
          }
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
        // Inherit better spiritual root chance & prenatal pill boost & bloodline traits
        var bestLg = father ? Math.min(bearer.linggen, father.linggen) : bearer.linggen;
        var childLg = generateLinggen(bestLg <= 2 || (preg.prenatalBoost || 0) > 0);
        if (childLg.typeId > bestLg + 1) {
          childLg.typeId = Math.max(0, bestLg + 1);
        }
        if ((preg.prenatalBoost || 0) > 0) {
          childLg.typeId = Math.max(0, childLg.typeId - preg.prenatalBoost);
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

        var child = createPerson(w, {
          fami: isProtagParent ? 0 : bearer.fami,
          job: 0,
          age: 0,
          birthMonth: w.month,
          birthDay: w.day,
          levelL: 0,
          levelS: 0,
          linggen: childLg,
          tags: inheritedTags.length ? inheritedTags : undefined,
          known: isProtagParent || bearer.known || (father && father.known),
          starred: isProtagParent && this.getStarredPersons().length < maxStar,
          love: isProtagParent ? 55 : 0,
          parents: father ? [father.id, bearer.id] : [bearer.id]
        });

        w.persons[child.id] = child;
        bearer.childrenIds.push(child.id);
        if (father) father.childrenIds.push(child.id);
        babies.push(child);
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
        if (father && father.live) {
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

    // Matchmake Protagonist's Adult Child (age >= 16) with a known unmarried adult male NPC -> spawns grandchildren!
    matchmakeChild: function (childId, spouseNpcId) {
      var w = this.world;
      var protag = w.protagonist;
      var child = this.getPerson(childId);
      var spouse = this.getPerson(spouseNpcId);
      if (!child || !spouse || !child.live || !spouse.live || child.fly || spouse.fly) return false;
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
      child.lvupBonus += 6;
      spouse.lvupBonus += 6;
      if (w.stats) w.stats.matchmakeCount = (w.stats.matchmakeCount || 0) + 1;

      this.addLog(
        "【奉親之命 · 佳偶天成】在" + app.pLink(protag) + "的主持撮合下，愛子" + app.pLink(child) + "與" + app.pLink(spouse) + "情投意合結為道侶！今後兩人將自行開枝散葉孕育孫輩。",
        { aboutProtag: true, highlight: "gold", personIds: [0, child.id, spouse.id] }
      );
      this.addMemory({
        type: "milestone",
        title: "愛子結親 · " + child.name + " × " + spouse.name,
        subtitle: "枝繁葉茂 · 準備迎來第三代血脈",
        paragraphs: ["見愛子" + child.name + "已然長成，你親自牽線撮合他與" + spouse.name + "締結道侶之約。兩位青年男修於紅綢喜燈下雙雙拜別長輩，仙門世家從此綿延開枝。"],
        results: [child.name + " 與 " + spouse.name + " 結為道侶", "兩人日後同修時將自然孕育孫輩並載入族譜"],
        personIds: [0, child.id, spouse.id]
      });
      this.checkAchievements();
      app.Audio.chime();
      this.emit("toast", "撮合成功！愛子 " + child.name + " 與 " + spouse.name + " 已結為道侶！");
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
        if (!p.live || p.fly || p.known) continue;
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
      if (w.imprisonedBy !== null) {
        this.emit("toast", "你正遭囚禁中，無法前往秘境歷練！");
        return null;
      }
      if (protag.atk < this.getMaxAtk(protag, w) * 0.3) {
        this.emit("toast", "重傷未癒，請先療傷後再出發歷練！");
        return null;
      }
      var realm = (app.SECRET_REALMS || []).find(function (x) { return x.id === realmId; });
      if (!realm) return null;
      if (protag.levelL < realm.minRealm) {
        this.emit("toast", "進入「" + realm.name + "」需達 " + app.REALMS[realm.minRealm].name + " 期以上境界！");
        return null;
      }
      if (w.money < realm.costMoney) {
        this.emit("toast", "靈石不足（籌備傳送與符籙需 " + realm.costMoney + " 靈石）！");
        return null;
      }

      var comp = (companionId && companionId > 0) ? this.getPerson(companionId) : null;
      if (comp && (!comp.live || comp.fly || !comp.known)) comp = null;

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
        var goldWin = randInt(160, 380) * (protag.levelL + 1);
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
      if (w.imprisonedBy !== null) {
        this.emit("toast", "遭囚禁中無法承接宗門懸賞！");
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
      if (w.stats) w.stats.bountyCount = (w.stats.bountyCount || 0) + 1;
      this.addLog("【宗門懸賞完成】" + app.pLink(protag) + "完成「" + b.title + "」，領取報酬（" + b.rewardText + "）" + (metMsg || "。"), {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      this.checkAchievements();
      app.Audio.chime();
      this.emit("toast", "懸賞完成！獲得 " + b.rewardText);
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
        abode_master:   (ab.spiritVeinLv || 1) >= 3 || (ab.gardenLv || 1) >= 3 || (ab.furnaceLv || 1) >= 3,
        alchemy_pro:    (ab.totalCrafted || 0) >= 10,
        realm_explorer: ((st.expeditionCount || 0) + (st.bountyCount || 0)) >= 5,
        known_30:       knownCount >= 30,
        ascension_win:  !!p.fly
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

    // --- Journey Events (faithful to Xiulian Shouza) ---

    completeJourney: function () {
      var w = this.world;
      var protag = w.protagonist;
      w.journeyCount++;
      w.action.maxProgress = this.getJourneyDays(w);

      var roll = Math.random();
      var pn = app.pLink(protag);

      // 1. Meet new NPC (36% — strictly weighted by realistic realm & status tier!)
      if (roll < 0.36) {
        var met = this.pickEncounterCandidate(w, null, false);
        if (!met) {
          met = createPerson(w, { fami: pick(app.SECT_LIST), levelL: clamp(protag.levelL + randInt(-1, 2), 0, 7) });
          w.persons[met.id] = met;
        }
        met.known = true;
        met.lastContactDay = this.getTotalDays(w);
        met.love = clamp(met.love + randInt(5, 16), 0, 100);
        var places = ["在遊歷山川時結識了", "在秘境探索時偶遇了", "在執行宗門任務時結識了", "在地下拍賣會上結識了", "在宗門藏書閣偶遇了"];
        this.addLog(pn + pick(places) + app.pLink(met) + "（" + this.getSectJobText(met) + " · " + app.ROLES[met.role].name + "）。", {
          aboutProtag: true, personIds: [0, met.id]
        });
        this.checkAchievements();
        return;
      }

      // 2. Find Spirit Egg if not owned (7%)
      if (roll < 0.41 && !w.egg.owned) {
        w.egg.owned = true;
        w.egg.species = Math.random() < 0.5 ? "dragon" : "phoenix";
        w.egg.exp = 0;
        this.addLog(pn + "在秘境深處撿到了一枚花紋神秘、散發微溫的靈蛋！可在左側切換為「照料靈蛋」進行孵化。", {
          aboutProtag: true, highlight: "gold", personIds: [0]
        });
        app.Audio.chime();
        return;
      }

      // 3. Find Natal Sword Ore / Herb / Pill / Equipment (25%)
      if (roll < 0.66) {
        var sub = Math.random();
        if (sub < 0.30) {
          // Prefer missing ore to help forge natal sword
          var missingOres = [];
          for (var o = 0; o < 8; o++) { if (w.ores[o] === 0) missingOres.push(o); }
          var oIdx = missingOres.length > 0 && Math.random() < 0.72 ? pick(missingOres) : randInt(0, 7);
          w.ores[oIdx]++;
          this.addLog(pn + "在秘境探索中獲得了鑄劍靈材「" + app.ORES[oIdx].name + "」。", { aboutProtag: true, personIds: [0] });
          this.checkForgeNatalSword();
        } else if (sub < 0.58) {
          var hIdx = clamp(protag.levelL + randInt(-1, 1), 0, 7);
          w.herbs[hIdx]++;
          this.addLog(pn + "於懸崖靈潭邊採獲珍稀靈草「" + app.HERBS[hIdx].name + "」。", { aboutProtag: true, personIds: [0] });
        } else if (sub < 0.82) {
          var dPool = [0, clamp(protag.levelL + 1, 1, 9), 10, 11];
          var dIdx = pick(dPool);
          w.dans[dIdx]++;
          this.addLog(pn + "偶入上古修士遺府，尋得「" + app.DANS[dIdx].name + "」一枚。", { aboutProtag: true, personIds: [0] });
        } else {
          var eq = app.createRandomEquipment(clamp(protag.levelL + randInt(0, 1), 0, 7));
          w.equips.push(eq);
          var gName = app.EQUIP_GRADES[eq.grade].name;
          this.addLog(pn + "在海鎮坊市慧眼識珠，購得" + gName + "法寶「" + eq.name + "」！", { aboutProtag: true, highlight: "gold", personIds: [0] });
        }
        w.money += randInt(40, 160) * (protag.levelL + 1);
        return;
      }

      // 4. Love-Poison Rescue Event (情毒解毒 — favors realm-appropriate peers with tiny rare bigshot serendipity!)
      if (roll < 0.77) {
        var candidates = [];
        var allowRareBigshot = Math.random() < 0.08;
        for (var pk in w.persons) {
          if (!Object.prototype.hasOwnProperty.call(w.persons, pk)) continue;
          var cand = w.persons[pk];
          if (!cand.live || cand.fly || cand.age < 16) continue;
          if (cand.known || cand.levelL <= protag.levelL + 2 || allowRareBigshot) {
            candidates.push(cand);
          }
        }
        if (candidates.length > 0) {
          var victim = pick(candidates);
          this.triggerLovePoisonRescue(victim);
          return;
        }
      }

      // 5. Rescue an Orphan & Adopt as Disciple (8%)
      if (roll < 0.85 && protag.discipleIds.length < 4) {
        var orphan = createPerson(w, {
          fami: 0,
          job: 0,
          age: randInt(11, 15),
          levelL: 0,
          levelS: 0,
          biasGood: true,
          known: true
        });
        this.queueModal({
          type: "confirm",
          title: "遊歷收徒",
          body: "你在遭異獸襲擊的村莊救下了一名清秀少年「" + orphan.name + "」（" + orphan.age + "歲 · " + this.getLinggenText(orphan) + " · " + app.ROLES[orphan.role].name + "），他叩首欲拜你為師，是否收其入座下？",
          yesText: "收為弟子",
          noText: "婉言謝絕",
          onYes: function () {
            orphan.masterId = 0;
            orphan.love = 40;
            orphan.starred = Engine.getStarredPersons().length < 10;
            w.persons[orphan.id] = orphan;
            protag.discipleIds.push(orphan.id);
            Engine.addLog(pn + "在異獸肆虐的村莊救下孤兒" + app.pLink(orphan) + "並收為入室弟子，帶回合歡宗悉心教導。", {
              aboutProtag: true, highlight: "gold", personIds: [0, orphan.id]
            });
          },
          onNo: function () {
            Engine.addLog(pn + "救下村莊孤兒後給予些許靈石安頓，未曾收徒。", { aboutProtag: true, personIds: [0] });
          }
        });
        return;
      }

      // 6. Love-at-first-sight Dao-partner proposal OR Save a baby beast OR Epiphany/Combat (15%)
      if (roll < 0.92) {
        protag.lvupBonus += 5;
        this.addLog(pn + "在遊歷中偶遇強敵，奮力破敵後忽然頓悟，突破機率上升 5%！", {
          aboutProtag: true, highlight: "gold", personIds: [0]
        });
      } else if (roll < 0.96) {
        var dmg = Math.round(this.getMaxAtk(protag, w) * 0.18);
        protag.atk = Math.max(1, protag.atk - dmg);
        this.addLog(pn + "在險地遭遇妖獸圍攻，耗損些許武力才得以脫身。", {
          aboutProtag: true, personIds: [0]
        });
      } else {
        // Rescue a little beast who will transform and come repay the debt years later!
        var spIdx = randInt(0, 8);
        var sp = app.YAO_SPECIES[spIdx];
        var beastNpc = createPerson(w, {
          fami: 7,
          job: 0,
          yaoSpecies: spIdx,
          age: randInt(16, 20),
          levelL: clamp(protag.levelL, 0, 3),
          known: true,
          love: 50,
          lust: 20,
          tags: [0, 9]
        });
        beastNpc.savedAsBeast = true;
        w.persons[beastNpc.id] = beastNpc;
        this.addLog(pn + "昔日在山林中順手救治過的一隻" + sp.young + "終於成功化形，名為" + app.pLink(beastNpc) + "，滿懷激動地尋上門來報答救命之恩！", {
          aboutProtag: true, highlight: "pink", personIds: [0, beastNpc.id]
        });
      }
    },

    // Love-Poison Rescue Event with random Top/Bottom & full intimate scene modal
    triggerLovePoisonRescue: function (victim) {
      var w = this.world;
      var protag = w.protagonist;
      if (!victim || !victim.live || victim.fly) return;
      victim.known = true;
      var pn = app.pLink(protag);
      this.queueModal({
        type: "confirm",
        title: "秘境奇遇 · 情毒危局",
        body: "你在秘境深處遇見了" + this.getSectJobText(victim) + "「" + victim.name + "」（" + app.ROLES[victim.role].name + "），他身中奇詭情毒、面色潮紅奄奄一息，仍拼著最後一絲清明勸你快走。\n是否以合歡宗心法捨身為他雙修解毒？（情毒迷亂間攻受將隨機決定，且內射交融時受方有 15% 機率懷孕）",
        yesText: "捨身雙修解毒",
        noText: "猶豫離開",
        onYes: function () {
          // Pure 50/50 random top/bottom during chaotic love-poison rescue
          var pos = Math.random() < 0.5
            ? { top: protag, bottom: victim }
            : { top: victim, bottom: protag };
          var isFirst = !victim.lostYang;
          var wasPreg = !!pos.bottom.pregnant;
          var yangGain = 0;
          if (isFirst) yangGain = Engine.extractYuanYang(protag, victim);

          victim.love = clamp(victim.love + 28, 0, 100);
          victim.lust = clamp(victim.lust + 18, 0, 100);
          victim.sday = (victim.sday || 0) + 12;
          victim.lastContactDay = Engine.getTotalDays(w);

          var brokeV = Engine.breakRearVirginity(pos.top, pos.bottom, true);
          if (brokeV && pos.top.isProtagonist) yangGain += 2;

          var blockedTea = !wasPreg && pos.bottom.contraceptiveBuff > 0;
          var effRate = (pos.bottom.fertilityBuff > 0 || pos.top.fertilityBuff > 0)
            ? app.FERTILITY_BOOST_CHANCE : app.PREGNANCY_CHANCE;
          var preg = Engine.checkCreampiePregnancy(pos.top, pos.bottom, true, true);
          var gain = Math.round(Engine.getMaxExp(protag) * 0.14);
          protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + gain);

          if (w.stats) {
            w.stats.dualCount = (w.stats.dualCount || 0) + 1;
            if (brokeV) w.stats.brokeAnyRear = true;
            if (victim.fami === 6) w.stats.buddhaDual = true;
            if (victim.fami === 4) w.stats.swordDual = true;
            if (victim.fami === 20) w.stats.demonDual = true;
          }

          var scene = app.buildIntimateScene(w, pos.top, pos.bottom, true, preg, yangGain, gain, isFirst, {
            brokeRearVirgin: brokeV,
            wasAlreadyPregnant: wasPreg,
            effectiveRate: effRate,
            blockedByTea: blockedTea,
            style: "prop_incense",
            lengthMode: (w.config && w.config.intimateLength) || "long",
            isLovePoisonRescue: true,
            poisonVictimId: victim.id
          });

          Engine.addLog(
            pn + "捨身以合歡宗心法為身中情毒的" + app.pLink(victim) + "雙修解毒（隨機體位：" + app.pLink(pos.top) + "為攻、" + app.pLink(pos.bottom) + "為受）" +
            (brokeV ? "，初破" + app.pLink(pos.bottom) + "後穴處男膜" : "") + "，一夜纏綿後對方情根深種" +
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
          Engine.addLog(pn + "猶豫片刻後選擇離開，留下" + app.pLink(victim) + "獨自咬牙運功逼毒。", {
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
      w.persons[spirit.id] = spirit;
      w.sword.spiritId = spirit.id;
      protag.atk = this.getMaxAtk(protag, w);
      this.addLog("【劍靈誕生】經長年以靈氣溫養，本命神劍終生靈智，化形為絕世美男劍靈" + app.pLink(spirit) + "（武力提升至 3 倍）！", {
        aboutProtag: true, highlight: "gold", personIds: [0, spirit.id]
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
      w.persons[pet.id] = pet;
      w.egg.petId = pet.id;
      var masterTag = sp === "dragon" ? 20 : 21; // 龍之主 / 鳳之主
      if (protag.tags.indexOf(masterTag) === -1) protag.tags.push(masterTag);
      protag.atk = this.getMaxAtk(protag, w);
      var title = sp === "dragon" ? "蒼龍龍君" : "赤鳳鳳君";
      this.addLog("【神獸化形】溫養許久的神秘靈蛋破殼而出並歷劫化形，成為對你依戀至深的" + title + app.pLink(pet) + "！", {
        aboutProtag: true, highlight: "gold", personIds: [0, pet.id]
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

      var mult = npc.tags.indexOf(0) !== -1 ? 1.3 : 1.0;
      npc.love = clamp(npc.love + Math.round(ev.love * mult), 0, 100);
      npc.lust = clamp(npc.lust + Math.round(ev.lust * (npc.love > 50 ? 1.2 : 0.7)), 0, 100);

      if (ev.lvupBonus) protag.lvupBonus += ev.lvupBonus;
      if (ev.expGain) protag.exp = Math.min(this.getMaxExp(protag), protag.exp + ev.expGain);
      if (ev.fullHeal) protag.atk = this.getMaxAtk(protag, w);
      if (ev.giveDan !== undefined) w.dans[ev.giveDan]++;
      if (ev.moneyGain) w.money += ev.moneyGain;

      this.addLog(ev.text + "。", { aboutProtag: true, personIds: [0, npc.id] });
      this.checkSpiritJealousy(npc);

      // Interactive date / courtship branch event (~30% chance when love >= 30)
      if (npc.love >= 30 && Math.random() < 0.30 && app.getInteractiveDateEvent) {
        this.triggerInteractiveDate(npc);
      }

      // Ancient Illusion Lifetime Event (幻境共度一生, iconic for Buddhist / Sword / High-pride NPCs!)
      if (!npc.hadIllusionLifetime && npc.love >= 48 && (npc.fami === 4 || npc.fami === 6 || npc.tags.indexOf(1) !== -1) && Math.random() < 0.16) {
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

      // Ruthless Dao (無情道) breakthrough check at 100 love
      if (npc.love >= 100 && npc.tags.indexOf(13) !== -1) {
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
          npc.lust = clamp(npc.lust + 30, 0, 100);
          this.addLog(app.pLink(npc) + "本欲斬情證道，卻無論如何放不下對" + app.pLink(protag) + "的刻骨愛意，道心破碎跌落一境，從此只願為情沉淪。", {
            aboutProtag: true, highlight: "pink", personIds: [0, npc.id]
          });
        }
      }

      // Proposal check if high love
      if (npc.love >= 82 && !npc.partnerId && !protag.partnerId && Math.random() < 0.25) {
        this.triggerProposal(npc);
      }
    },

    completeTeaching: function (disc) {
      var w = this.world;
      var protag = w.protagonist;
      var ev = app.getTeachEvent(protag, disc);
      disc.love = clamp(disc.love + ev.love, 0, 100);
      disc.lust = clamp(disc.lust + ev.lust, 0, 100);
      disc.exp = Math.min(this.getMaxExp(disc), disc.exp + ev.exp);
      this.addLog(ev.text + "。", { aboutProtag: true, personIds: [0, disc.id] });

      // Grown disciple asks to dual cultivate with master!
      if (disc.age >= 18 && disc.love >= 75 && Math.random() < 0.2) {
        this.queueModal({
          type: "confirm",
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
      if (w.imprisonedBy !== null) {
        this.emit("toast", "正被囚禁中，無法外出拜訪！");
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

      var gain = randInt(3, 8);
      npc.love = clamp(npc.love + gain, 0, 100);
      var texts = [
        "帶著新焙靈茶前來拜訪，兩人清談一日，情誼漸增",
        "登門拜會，暢飲靈酒一夜，相談甚歡",
        "前往拜訪，切磋交流功法心得，收穫頗豐",
        "帶去城中特產點心探望，彼此相視而笑"
      ];
      this.addLog(app.pLink(protag) + pick(texts) + "（" + app.pLink(npc) + " 好感 +" + gain + "）。", {
        aboutProtag: true, personIds: [0, npc.id]
      });

      // Interactive date branch on visit (~25% chance when love >= 35)
      if (npc.love >= 35 && Math.random() < 0.25 && app.getInteractiveDateEvent) {
        this.triggerInteractiveDate(npc);
      }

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
      if (!npc.known) {
        this.emit("toast", "尚未與對方正式結識，無法求婚。");
        return false;
      }
      if (npc.age < 16) {
        this.emit("toast", "對方尚未成年，無法結為道侶。");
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
        "【主動求婚 · 道侶大典】" + app.pLink(protag) + "捧出定情靈玉向" + app.pLink(npc) + verb + "，合歡宗張燈結綵，雙雙突破機率上升 10%！",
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
      if (!npc.known) {
        this.emit("toast", "尚未與對方正式結識，無法冊封側君。");
        return false;
      }
      if (!protag.concubineIds) protag.concubineIds = [];
      if (npc.age < 16) {
        this.emit("toast", "對方尚未成年，無法冊封側君。");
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
        paragraphs: ["你親手將刻有合歡宗暗紋的側君玉牌遞入" + npc.name + "掌中。" + npc.name + "指腹輕撫溫熱玉面，眼底流露出既矜持又掩飾不住的歡喜，輕聲應下從此伴你左右、不問風塵。"],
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
      var npc = this.getPerson(npcId);
      if (!npc || !npc.isConsortOfProtag) return false;
      npc.isConsortOfProtag = false;
      protag.concubineIds = (protag.concubineIds || []).filter(function (id) { return id !== npc.id; });
      npc.love = Math.max(10, npc.love - 22);
      npc.lust = clamp(npc.lust + 12, 0, 100);
      this.addLog(app.pLink(protag) + "收回了" + app.pLink(npc) + "的側君道伴名分，" + app.pLink(npc) + "黯然神傷，眼底暗潮湧動。", {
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

      var dailyGold = veinCfg.dailyMoney[clamp((ab.spiritVeinLv || 1) - 1, 0, 4)] || 8;
      w.money += dailyGold;

      var gIdx = clamp((ab.gardenLv || 1) - 1, 0, 4);
      ab.gardenDays = (ab.gardenDays || 0) + 1;
      if (ab.gardenDays >= gCfg.harvestDays[gIdx]) {
        ab.gardenDays = 0;
        var maxHerb = gCfg.herbMaxIdx[gIdx];
        var minHerb = Math.max(0, maxHerb - 2);
        var qty = gCfg.harvestQty[gIdx];
        var pickedIdx = randInt(minHerb, maxHerb);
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
      var keyMap = { spiritVein: "spiritVeinLv", garden: "gardenLv", furnace: "furnaceLv" };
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

    craftAlchemyPill: function (recipeId, times) {
      var w = this.world;
      var rec = app.ALCHEMY_RECIPES.find(function (r) { return r.id === recipeId; });
      if (!rec) return 0;
      var fLv = (w.abode && w.abode.furnaceLv) || 1;
      if (fLv < rec.minFurnace) {
        this.emit("toast", "需要將九轉丹爐升至 Lv." + rec.minFurnace + " 方可煉製此丹！");
        return 0;
      }
      var count = Math.max(1, times || 1);
      var bonusChance = app.ABODE_UPGRADES.furnace.bonusYieldChance[clamp(fLv - 1, 0, 4)] || 0.05;
      var crafted = 0;
      var bonusCount = 0;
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
        w.dans[rec.danId] = (w.dans[rec.danId] || 0) + 1;
        crafted++;
        if (Math.random() < bonusChance) {
          w.dans[rec.danId]++;
          crafted++;
          bonusCount++;
        }
      }
      if (crafted === 0) {
        this.emit("toast", "靈草或靈石不足，無法開爐煉丹！");
        return 0;
      }
      w.abode.totalCrafted = (w.abode.totalCrafted || 0) + crafted;
      var danName = app.DANS[rec.danId].name;
      this.addLog(
        "【丹爐出丹】於洞府開爐煉成「" + danName + "」×" + crafted + (bonusCount > 0 ? "（觸發雙丹同出 +" + bonusCount + " 枚！）" : "。"),
        { aboutProtag: true, highlight: bonusCount > 0 ? "gold" : null, personIds: [0] }
      );
      app.Audio.chime();
      this.checkAchievements();
      this.emit("toast", "煉成「" + danName + "」×" + crafted + (bonusCount > 0 ? "（雙丹同出！）" : "！"));
      this.emit("tick", w);
      return crafted;
    },

    forgeAbodeEquip: function (forgeId) {
      var w = this.world;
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
      var grade = randInt(rec.gradeMin, rec.gradeMax);
      var eq = app.createRandomEquipment(grade);
      w.equips.push(eq);
      w.abode.totalForged = (w.abode.totalForged || 0) + 1;
      var grName = app.EQUIP_GRADES[eq.grade].name;
      this.addLog("【洞府鑄器】於工坊鍛造出" + grName + "法寶「" + eq.name + "」，已存入儲物戒！", {
        aboutProtag: true, highlight: "gold", personIds: [0]
      });
      app.Audio.chime();
      this.emit("toast", "鍛造成功！獲得" + grName + "法寶「" + eq.name + "」！");
      this.emit("tick", w);
      return eq;
    },

    giftItemToNpc: function (npcId, category, itemIdx) {
      var w = this.world;
      var protag = w.protagonist;
      var npc = this.getPerson(npcId);
      if (!npc || !npc.live || npc.fly) return;
      if (!npc.known) {
        this.emit("toast", "你與 " + npc.name + " 素昧平生，無法直接送禮，請先透過遊歷探索結識！");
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
            npc.linggen--;
            if (npc.lgElements.length > 1) npc.lgElements.pop();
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
      if (!npc || !npc.live || npc.fly) return;
      if (!npc.known) {
        this.emit("toast", "你尚不知曉 " + npc.name + " 行蹤，無從出手襲擊。");
        return;
      }
      if (protag.atk < npc.atk) {
        this.emit("toast", "武力低於此人，當徐徐圖之！");
        return;
      }
      var pn = app.pLink(protag);
      var nn = app.pLink(npc);
      var selfDmg = Math.round(npc.atk * 0.25);
      protag.atk = Math.max(1, protag.atk - selfDmg);

      if (protag.atk > npc.atk * 1.45) {
        // Defeat & loot (or slay demonic cultivator for bounty)
        npc.atk = Math.max(1, Math.round(npc.atk * 0.12));
        var lootMoney = randInt(120, 400) * (npc.levelL + 1);
        w.money += lootMoney;
        var eq = app.createRandomEquipment(clamp(npc.levelL, 0, 7));
        w.equips.push(eq);
        if (npc.enemyIds.indexOf(0) === -1) npc.enemyIds.push(0);
        npc.love = Math.max(0, npc.love - 45);
        this.addLog(pn + "出手襲擊" + nn + "並將其打成重傷，奪得 " + lootMoney + " 靈石與法寶「" + eq.name + "」，雙方結下仇怨！", {
          aboutProtag: true, highlight: "danger", personIds: [0, npc.id]
        });
      } else {
        npc.atk = Math.max(1, Math.round(npc.atk * 0.45));
        if (npc.enemyIds.indexOf(0) === -1) npc.enemyIds.push(0);
        npc.love = Math.max(0, npc.love - 30);
        this.addLog(pn + "襲擊" + nn + "，兩人交手後皆負傷，從此反目成仇。", {
          aboutProtag: true, highlight: "danger", personIds: [0, npc.id]
        });
      }
      app.Audio.alert();
      this.emit("tick", w);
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

      // Check if a stronger loving friend rescues protagonist!
      var rescuers = this.getStarredPersons().filter(function (x) {
        return x.id !== captor.id && x.live && !x.fly && x.love >= 75 && x.atk >= captor.atk * 0.9;
      });
      if (rescuers.length > 0 && Math.random() < 0.45) {
        var hero = pick(rescuers);
        w.imprisonedBy = null;
        captor.atk = Math.max(1, Math.round(captor.atk * 0.4));
        captor.lust = Math.max(30, captor.lust - 35);
        this.addLog(app.pLink(hero) + "打上洞府擊退" + cn + "，將" + pn + "從囚禁中強勢救出！", {
          aboutProtag: true, highlight: "gold", personIds: [0, hero.id, captor.id]
        });
        this.setAction("journey");
        return;
      }

      var chance = protag.atk >= captor.atk ? 0.85 : 0.38;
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
      if (protag.partnerId !== null || npc.partnerId !== null) return;
      this.queueModal({
        type: "confirm",
        title: "結為道侶之約",
        body: this.getSectJobText(npc) + "「" + npc.name + "」凝望著你，情意難抑地奉上定情信物，鄭重請求與你結為一生道侶。\n是否答應與其舉行道侶大典？",
        yesText: "欣然結契",
        noText: "暫且婉拒",
        onYes: function () {
          protag.partnerId = npc.id;
          npc.partnerId = 0;
          npc.love = 100;
          npc.lvupBonus += 10;
          protag.lvupBonus += 10;
          Engine.addLog(
            "【道侶大典】" + app.pLink(protag) + "與" + app.pLink(npc) + "結為道侶，合歡宗張燈結綵，雙雙突破機率上升 10%！",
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
          // Jealous admirers watch from afar!
          var admirers = Engine.getStarredPersons().filter(function (x) { return x.id !== npc.id && x.live && x.love >= 70; });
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
          npc.lvupBonus = Math.max(-20, npc.lvupBonus - 5);
          npc.lust = clamp(npc.lust + 15, 0, 100);
          Engine.addLog(app.pLink(npc) + "向" + app.pLink(protag) + "求結道侶卻遭婉拒，眼底暗潮洶湧，突破率微降。", {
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

      if (npc.lust >= 90 && npc.atk > protag.atk) {
        this.addLog(app.pLink(npc) + "一口拒絕了解除道侶契約的提議，道侶竟想離開自己這件事令他神色驟然陰沉下來。", {
          aboutProtag: true, highlight: "danger", personIds: [0, npc.id]
        });
        this.triggerImprisonment(npc);
        return;
      }

      protag.partnerId = null;
      npc.partnerId = null;
      protag.exp = Math.round(protag.exp * 0.8);
      npc.exp = Math.round(npc.exp * 0.8);
      npc.love = Math.max(10, npc.love - 35);
      this.addLog(app.pLink(npc) + "縱然百般不捨，仍點頭同意與" + app.pLink(protag) + "解除道侶契約，反噬令兩人皆損耗了兩成靈氣。", {
        aboutProtag: true, highlight: "danger", personIds: [0, npc.id]
      });
      this.emit("tick", w);
    },

    // --- Breakthrough, Yang Upgrades, Items, Revive/Lifespan, Offline Shop ---

    attemptBreakthrough: function (p) {
      var w = this.world;
      var maxExp = this.getMaxExp(p);
      if (p.exp < maxExp || p.levelL >= 9 || !p.live) return false;

      var isMajor = (p.levelL === 0 && p.levelS >= 9) || (p.levelL > 0 && p.levelS >= 3);
      var rate = this.getBreakthroughRate(p);
      var deathRate = this.getDeathRate(p);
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

        // Protagonist sect rank promotion
        if (p.isProtagonist) {
          if (p.levelL >= 2 && p.job < 1) p.job = 1; // 長老
          if (p.levelL >= 5 && p.job < 3) p.job = 3; // 宗主
        }

        if (p.levelL >= 9) {
          p.fly = true;
          if (p.isProtagonist) {
            w.gameEnded = true;
            this.checkAchievements();
            this.addLog("【飛升上界】" + app.pLink(p) + "得證大道，白日飛升！", { aboutProtag: true, highlight: "gold", personIds: [0] });
            app.Audio.chime();
            var heirsAsc = this.getEligibleHeirs();
            this.queueModal({
              type: heirsAsc.length > 0 ? "confirm" : "alert",
              title: "通關 · 證道飛升",
              body: "恭喜 " + p.name + " 歷經紅塵萬千情緣與劫難，終於得證大道、成功飛升上界！" + (heirsAsc.length > 0
                ? "\n膝下成年愛子「" + heirsAsc[0].name + "」已可執掌衣缽，是否立刻由愛子繼承衣缽在同方修仙界續寫第 " + ((w.generation || 1) + 1) + " 代傳奇？"
                : "\n點擊確定後將進入時間靜止的世界，你可以自由瀏覽所有人物履歷與族譜，或前往設定開啟新的輪迴（帶有「魂契」之人將在來世再尋你而來）。"),
              yesText: "由 " + (heirsAsc[0] ? heirsAsc[0].name : "愛子") + " 繼承衣缽",
              noText: "留覽此世",
              onYes: function () {
                if (heirsAsc.length > 0) Engine.inheritAsChild(heirsAsc[0].id);
              }
            });
          } else {
            // High-love NPC might suppress realm to stay with protagonist!
            if (p.love >= 90 && Math.random() < 0.45) {
              p.fly = false;
              p.levelL = 8;
              p.levelS = 3;
              p.exp = Math.round(this.getMaxExp(p) * 0.5);
              this.addLog(app.pLink(p) + "本已可引動接引金光飛升，但貪戀與" + app.pLink(w.protagonist) + "相伴的歲月，竟強行壓制修為留在下界！", {
                aboutProtag: true, highlight: "pink", personIds: [0, p.id]
              });
            } else {
              this.addLog(app.pLink(p) + "引動仙界金光，成功飛升上界！", {
                aboutProtag: p.starred || p.partnerId === 0, highlight: "gold", personIds: [p.id]
              });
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
        // Breakthrough failed
        p.exp = Math.round(maxExp * 0.45);
        p.atk = Math.max(1, Math.round(p.atk * 0.65));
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
      if (w.yang < 1) {
        this.emit("toast", "未持有足夠的陽氣！可透過與尚未破身的男修雙修獲取元陽。");
        return false;
      }
      if (kind === "lvup") {
        if (this.getBreakthroughRate(protag) >= 100) {
          this.emit("toast", "突破機率已達 100%，無需再提升。");
          return false;
        }
        w.yang--;
        protag.lvupBonus += 5;
        this.emit("toast", "消耗 1 點陽氣，突破機率 +5%！");
      } else if (kind === "age") {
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
          if (protag.atk >= maxA) { this.emit("toast", "武力已滿，無需服用還春丹。"); return; }
          w.dans[idx]--;
          protag.atk = Math.min(maxA, protag.atk + Math.max(50, Math.round(maxA * 0.25)));
          this.emit("toast", "服用還春丹，傷勢恢復！");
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
          w.dans[idx]--;
          protag.contraceptiveBuff = (protag.contraceptiveBuff || 0) + dan.bonus;
          this.emit("toast", "飲下避子靈茶！接下來 3 次被內射暫不受孕。");
        } else {
          this.emit("toast", "九轉還魂丹請在隕落人物的個人資訊頁面使用。");
          return;
        }
      } else if (category === "herb") {
        if (w.herbs[idx] <= 0) return;
        var herb = app.HERBS[idx];
        w.herbs[idx]--;
        protag.exp = Math.min(this.getMaxExp(protag), protag.exp + herb.expGain);
        this.emit("toast", "服用「" + herb.name + "」，獲得靈氣 +" + app.formatNum(herb.expGain) + "！");
      } else if (category === "equip") {
        var eq = w.equips[idx];
        if (!eq) return;
        var old = protag.equipped[eq.slot];
        w.equips.splice(idx, 1);
        if (old) w.equips.push(old);
        protag.equipped[eq.slot] = eq;
        protag.atk = this.getMaxAtk(protag, w);
        this.emit("toast", "已穿戴法寶「" + eq.name + "」！") ;
      }
      app.Audio.chime();
      this.emit("tick", w);
    },

    unequipSelf: function (slot) {
      var w = this.world;
      var eq = w.protagonist.equipped[slot];
      if (!eq) return;
      w.protagonist.equipped[slot] = null;
      w.equips.push(eq);
      w.protagonist.atk = this.getMaxAtk(w.protagonist, w);
      this.emit("tick", w);
    },

    sellEquip: function (idx) {
      var w = this.world;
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
      if (kind === "revive") {
        if (w.dans[12] <= 0) { this.emit("toast", "未持有九轉還魂丹，可前往離線商店兌換。"); return; }
        w.dans[12]--;
        npc.live = true;
        if (npc.age >= this.getMaxAge(npc)) npc.ageBonus += 50;
        npc.atk = this.getMaxAtk(npc, w);
        npc.love = clamp(npc.love + 35, 0, 100);
        this.addLog(app.pLink(w.protagonist) + "以九轉還魂丹將" + app.pLink(npc) + "自鬼門關喚回，" + app.pLink(npc) + "睜眼看見你的剎那淚濕眼眶，緊緊將你擁入懷中。", {
          aboutProtag: true, highlight: "gold", personIds: [0, npc.id]
        });
      } else if (kind === "lifespan") {
        if (w.dans[13] <= 0) { this.emit("toast", "未持有仙靈延壽丹，可前往離線商店兌換。"); return; }
        w.dans[13]--;
        npc.ageBonus += 100;
        if (!npc.live) npc.live = true;
        npc.love = clamp(npc.love + 25, 0, 100);
        this.addLog(app.pLink(w.protagonist) + "賜予" + app.pLink(npc) + "仙靈延壽丹，為其增添百年壽元！", {
          aboutProtag: true, highlight: "gold", personIds: [0, npc.id]
        });
      }
      app.Audio.chime();
      this.emit("tick", w);
    },

    buyFromShop: function (category, idx, useYang) {
      var w = this.world;
      if (category === "dan") {
        var dan = app.DANS[idx];
        if (useYang && dan.yangPrice) {
          if (w.yang < dan.yangPrice) { this.emit("toast", "陽氣不足！"); return; }
          w.yang -= dan.yangPrice;
        } else {
          if (w.money < dan.price) { this.emit("toast", "靈石不足！"); return; }
          w.money -= dan.price;
        }
        w.dans[idx]++;
        this.emit("toast", "成功購入「" + dan.name + "」！");
      } else if (category === "herb") {
        var herb = app.HERBS[idx];
        if (w.money < herb.price) { this.emit("toast", "靈石不足！"); return; }
        w.money -= herb.price;
        w.herbs[idx]++;
        this.emit("toast", "成功購入「" + herb.name + "」！");
      } else if (category === "ore") {
        var ore = app.ORES[idx];
        if (w.money < ore.price) { this.emit("toast", "靈石不足！"); return; }
        w.money -= ore.price;
        w.ores[idx]++;
        this.emit("toast", "成功購入「" + ore.name + "」！");
        this.checkForgeNatalSword();
      } else if (category === "mysteryEquip") {
        var cost = 800;
        if (w.money < cost) { this.emit("toast", "靈石不足（需 800 靈石）！"); return; }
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

    triggerSectTournament: function () {
      var w = this.world;
      var protag = w.protagonist;
      this.queueModal({
        type: "confirm",
        title: "天下宗門大比",
        body: "三年一度的修仙界宗門會武於凌霄廣場盛大開啟！各宗俊傑雲集，若能奪得名次將獲豐厚靈石、高階法寶與頓悟機緣。\n主角當前武力：" + app.formatNum(protag.atk) + "，是否報名參戰？",
        yesText: "登台應戰",
        noText: "旁觀切磋",
        onYes: function () {
          var tier = protag.levelL;
          var score = Math.random() + (protag.atk / Math.max(1, Engine.getMaxAtk(protag, w))) * 0.4;
          if (score > 0.72) {
            var prize = 450 * (tier + 1);
            var eq = app.createRandomEquipment(clamp(tier + 2, 2, 7));
            w.money += prize;
            w.equips.push(eq);
            protag.lvupBonus += 8;
            Engine.addLog("【宗門大比奪魁】" + app.pLink(protag) + "於會武台上力壓群雄驚艷四座，贏得 " + prize + " 靈石、" + app.EQUIP_GRADES[eq.grade].name + "法寶「" + eq.name + "」且突破率上升 8%！", {
              aboutProtag: true, highlight: "gold", personIds: [0]
            });
            // Winning tournament earns a natural introduction to a famous high-tier cultivator!
            var admirer = Engine.pickEncounterCandidate(w, null, true);
            if (admirer) {
              admirer.known = true;
              admirer.love = clamp(admirer.love + 18, 0, 100);
              Engine.addLog("【聞名結交】大比之後，久聞英名的" + app.pLink(admirer) + "（" + Engine.getSectJobText(admirer) + "）主動前來祝賀結交！", {
                aboutProtag: true, highlight: "pink", personIds: [0, admirer.id]
              });
            }
            app.Audio.chime();
          } else {
            var cons = 180 * (tier + 1);
            w.money += cons;
            protag.atk = Math.max(1, Math.round(protag.atk * 0.75));
            protag.lvupBonus += 3;
            Engine.addLog(app.pLink(protag) + "參與天下宗門大比激戰數輪雖稍遜一籌負了輕傷，但實戰頓悟令突破率 +3%，並獲贈 " + cons + " 靈石。", {
              aboutProtag: true, personIds: [0]
            });
          }
        },
        onNo: function () {
          protag.exp = Math.min(Engine.getMaxExp(protag), protag.exp + Math.round(Engine.getMaxExp(protag) * 0.08));
          Engine.addLog(app.pLink(protag) + "在台下靜觀天下天驕切磋，頗有心得，靈氣小幅精進。", { aboutProtag: true, personIds: [0] });
        }
      });
    },

    triggerGrandAuction: function () {
      var w = this.world;
      var rareItem = Math.random() < 0.55
        ? { kind: "equip", eq: app.createRandomEquipment(clamp(w.protagonist.levelL + 2, 4, 7)), cost: 1200 + w.protagonist.levelL * 400 }
        : { kind: "dan", idx: Math.random() < 0.5 ? 12 : 13, cost: 2200 };
      var label = rareItem.kind === "equip"
        ? app.EQUIP_GRADES[rareItem.eq.grade].name + "法寶「" + rareItem.eq.name + "」"
        : "絕世奇丹「" + app.DANS[rareItem.idx].name + "」";

      this.queueModal({
        type: "confirm",
        title: "地下珍寶拍賣會",
        body: "修真界地下拍賣行壓軸競拍開啟！今日出現的稀世珍品為：" + label + "，起拍特惠價 " + rareItem.cost + " 靈石（你目前持有：" + app.formatNum(w.money) + " 靈石）。\n是否出手競拍？",
        yesText: "出價拍下",
        noText: "放棄競拍",
        onYes: function () {
          if (w.money < rareItem.cost) {
            Engine.emit("toast", "靈石不足，遺憾與珍寶擦肩而過！");
            Engine.addLog(app.pLink(w.protagonist) + "前往地下拍賣會欲拍下" + label + "，奈何囊中靈石不足只得作罷。", { aboutProtag: true, personIds: [0] });
            return;
          }
          w.money -= rareItem.cost;
          if (rareItem.kind === "equip") w.equips.push(rareItem.eq);
          else w.dans[rareItem.idx]++;
          Engine.addLog("【拍賣捷報】" + app.pLink(w.protagonist) + "於地下拍賣會豪擲 " + rareItem.cost + " 靈石，成功拍得" + label + "！", {
            aboutProtag: true, highlight: "gold", personIds: [0]
          });
          app.Audio.chime();
        },
        onNo: function () {
          Engine.addLog(app.pLink(w.protagonist) + "逛了一圈地下拍賣會，未見合心意之物便翩然離去。", { aboutProtag: true, personIds: [0] });
        }
      });
    },

    // --- Autonomous World Simulation (Living All-Male Xianxia World) ---

    handleSectSuccession: function (departed) {
      if (departed.job < 2) return;
      var w = this.world;
      var candidates = [];
      for (var k in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
        var p = w.persons[k];
        if (p.live && !p.fly && p.fami === departed.fami && p.job < departed.job) {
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

    runAutonomousWorldEvent: function () {
      var w = this.world;
      var alive = [];
      for (var k in w.persons) {
        if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
        var p = w.persons[k];
        if (p.live && !p.fly) alive.push(p);
      }
      if (alive.length < 4) return;
      var a = pick(alive);
      var b = pick(alive);
      if (a.id === b.id) return;

      var an = app.pLink(a);
      var bn = app.pLink(b);
      var r = Math.random();

      if (r < 0.14) {
        // Breakthrough epiphany / spirit fruit
        a.lvupBonus += 8;
        this.addLog(an + "在秘境遊歷時偶食靈果頓悟，突破機率上升 8%。", { personIds: [a.id] });
      } else if (r < 0.24) {
        // Bloodline awakening from mixed root
        if (a.linggen >= 5) {
          a.linggen = 1;
          a.lgElements = [pick(app.BASE_ELEMENTS)];
          if (a.tags.indexOf(7) === -1) a.tags.push(7);
          this.addLog(an + "誤入上古秘境在生死關頭覺醒血脈，蛻變為天靈根並成就「無垢靈體」！", { personIds: [a.id] });
        }
      } else if (r < 0.36) {
        // Broken engagement ("莫欺少年窮")
        if (a.tags.indexOf(14) === -1 && !a.partnerId && a.age < 80) {
          a.tags.push(14);
          a.lvupBonus += 35;
          this.addLog(an + "久未突破遭世族退婚，他冷笑怒言「三十年河東，三十年河西，莫欺少年窮」，心志激盪突破率大增！", { personIds: [a.id] });
        }
      } else if (r < 0.48) {
        // Mysterious old pendant arc (老爺爺奪舍線)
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
      } else if (r < 0.60) {
        // Fall to Demon Path
        if (a.fami !== 20 && a.tags.indexOf(16) !== -1) {
          a.fami = 20;
          a.job = 0;
          if (a.tags.indexOf(15) === -1) a.tags.push(15);
          a.portraitKey = app.pickNpcPortrait(20, null, a.age, w).key;
          this.addLog(an + "難敵心魔吞噬，墮入魔域化為魔修，正氣盟已發布懸賞令。", { personIds: [a.id] });
        }
      } else if (r < 0.72) {
        // Amnesia & memory recovery for starred NPCs
        if (a.starred && !a.amnesia && a.love >= 65 && Math.random() < 0.15) {
          a.amnesia = true;
          a.amnesiaOldLove = a.love;
          a.love = 15;
          this.addLog(an + "在除魔之戰中身受重創，醒來後竟失去了過往記憶，望著" + app.pLink(w.protagonist) + "時神色陌生卻隱隱心悸。", {
            aboutProtag: true, highlight: "danger", personIds: [0, a.id]
          });
        } else if (a.amnesia) {
          a.amnesia = false;
          a.love = Math.max(a.love, a.amnesiaOldLove || 80);
          a.lust = clamp(a.lust + 15, 0, 100);
          this.addLog(an + "一日驟然恢復記憶，想起失憶時對" + app.pLink(w.protagonist) + "的冷淡痛悔不已，飛奔而來傾訴滿腔愛意！", {
            aboutProtag: true, highlight: "pink", personIds: [0, a.id]
          });
        }
      } else if (r < 0.80) {
        // NPC x NPC romance & marriage (all-male!)
        if (!a.partnerId && !b.partnerId && a.age >= 18 && b.age >= 18 && a.fami !== 6 && b.fami !== 6 && this.areRolesNaturalPair(a.role, b.role)) {
          a.partnerId = b.id;
          b.partnerId = a.id;
          this.addLog(an + "與" + bn + "情投意合，於眾修見證下結為道侶！", { personIds: [a.id, b.id] });
        }
      } else if (r < 0.88) {
        // Classic Stand-in Romance Arc (替身文學：亡侶之眼)
        var deadPartnerNpc = null;
        if (a.partnerId !== null) {
          var dp = this.getPerson(a.partnerId);
          if (dp && !dp.live) deadPartnerNpc = dp;
        }
        if (deadPartnerNpc && !b.partnerId && b.id !== deadPartnerNpc.id && b.age >= 18) {
          if (Math.random() < 0.5) {
            a.partnerId = b.id;
            b.partnerId = a.id;
            this.addLog(an + "發現" + bn + "有著一雙與亡侶" + app.pLink(deadPartnerNpc) + "一模一樣的眼眸，悉心照料下終令" + bn + "動心，兩人結為道侶。", { personIds: [a.id, b.id] });
          } else {
            b.lvupBonus = Math.max(-20, b.lvupBonus - 5);
            this.addLog(bn + "原已被" + an + "的溫柔打動，卻意外得知自己只是亡侶" + app.pLink(deadPartnerNpc) + "的替身，悲憤之下與其一刀兩斷！", { personIds: [a.id, b.id] });
          }
        }
      } else if (r < 0.93 && w.protagonist.partnerId !== null) {
        // Demon Cultivator storms mountain gate to steal protagonist! (魔修打上山門搶道侶)
        var demonLovers = this.getStarredPersons().filter(function (x) {
          return x.fami === 20 && x.id !== w.protagonist.partnerId && x.live && !x.fly && x.love >= 65 && x.lust >= 75;
        });
        var curPartner = this.getPerson(w.protagonist.partnerId);
        if (demonLovers.length > 0 && curPartner && curPartner.live) {
          var dLord = pick(demonLovers);
          if (curPartner.atk >= dLord.atk) {
            dLord.atk = Math.max(1, Math.round(dLord.atk * 0.65));
            this.addLog("【魔修搶親】魔域" + app.pLink(dLord) + "竟攜眾打上合歡宗宣稱" + app.pLink(w.protagonist) + "是其道侶！幸得道侶" + app.pLink(curPartner) + "挺身力戰將魔修擊退。", {
              aboutProtag: true, highlight: "danger", personIds: [0, dLord.id, curPartner.id]
            });
          } else {
            curPartner.atk = Math.max(1, Math.round(curPartner.atk * 0.4));
            this.addLog("【魔修搶親】魔域" + app.pLink(dLord) + "攜眾打上山門擊傷" + app.pLink(curPartner) + "，將" + app.pLink(w.protagonist) + "強行擄回魔域洞府！", {
              aboutProtag: true, highlight: "danger", personIds: [0, dLord.id, curPartner.id]
            });
            this.triggerImprisonment(dLord);
          }
        }
      } else {
        // Harem interaction events (if protagonist has consorts) OR paper-crane letter
        var consorts = (w.protagonist.concubineIds || []).map(function (cid) { return this.getPerson(cid); }.bind(this))
          .filter(function (c) { return c && c.live && !c.fly; });
        var mainSpouse = w.protagonist.partnerId !== null ? this.getPerson(w.protagonist.partnerId) : null;
        if (consorts.length > 0 && ((mainSpouse && mainSpouse.live) || consorts.length >= 2) && Math.random() < 0.45) {
          var pA = (mainSpouse && mainSpouse.live) ? mainSpouse : consorts[0];
          var pB = (mainSpouse && mainSpouse.live) ? pick(consorts) : consorts[1];
          if (w.protagonist.pregnant) {
            pA.love = clamp(pA.love + 3, 0, 100);
            pB.love = clamp(pB.love + 3, 0, 100);
            w.protagonist.exp = Math.min(this.getMaxExp(w.protagonist), w.protagonist.exp + 200);
            this.addLog("【後宮護胎】見" + app.pLink(w.protagonist) + "身懷有孕，" + app.pLink(pA) + "與側君" + app.pLink(pB) + "罕見放下醋意聯手輪班熬藥守夜，將你照料得無微不至！", {
              aboutProtag: true, highlight: "pregnant", personIds: [0, pA.id, pB.id]
            });
          } else if (Math.random() < 0.45 && w.imprisonedBy === null) {
            this.queueModal({
              type: "choices",
              title: "後宮修羅場 · 爭寵暗湧",
              body: "夜色微涼，" + pA.name + "（" + (pA.partnerId === 0 ? "正室道侶" : "側君") + "）與側君「" + pB.name + "」同時端著安神靈湯來到你的寢殿外，四目相接間隱隱飄起火藥味，兩人皆望向你等你發話。",
              choices: [
                {
                  label: "笑邀兩人一同入帳共修，大被同眠",
                  desc: "兩人好感 +5 · 獨佔欲 +6 · 雙修靈氣大增",
                  onPick: function () {
                    pA.love = clamp(pA.love + 5, 0, 100); pB.love = clamp(pB.love + 5, 0, 100);
                    pA.lust = clamp(pA.lust + 6, 0, 100); pB.lust = clamp(pB.lust + 6, 0, 100);
                    pA.sday = (pA.sday || 0) + 6; pB.sday = (pB.sday || 0) + 6;
                    w.protagonist.exp = Math.min(Engine.getMaxExp(w.protagonist), w.protagonist.exp + Math.round(Engine.getMaxExp(w.protagonist) * 0.12));
                    Engine.addLog("【後宮同歡】" + app.pLink(w.protagonist) + "豪氣將" + app.pLink(pA) + "與" + app.pLink(pB) + "一併拉入紅羅帳中共修一夜，三人靈息交織、荒唐卻又默契異常！", {
                      aboutProtag: true, highlight: "pink", personIds: [0, pA.id, pB.id]
                    });
                  }
                },
                {
                  label: "先挽住 " + pA.name + " 入室，溫言安撫 " + pB.name + " 明夜再陪",
                  desc: pA.name + "好感 +8 · " + pB.name + "獨佔欲 +8",
                  onPick: function () {
                    pA.love = clamp(pA.love + 8, 0, 100);
                    pB.lust = clamp(pB.lust + 8, 0, 100);
                    Engine.addLog(app.pLink(w.protagonist) + "今夜留宿" + app.pLink(pA) + "身側並溫聲許諾明夜補陪" + app.pLink(pB) + "，" + app.pLink(pA) + "唇角藏不住得意。", {
                      aboutProtag: true, highlight: "pink", personIds: [0, pA.id, pB.id]
                    });
                  }
                },
                {
                  label: "握住側君 " + pB.name + " 的手偏寵一回",
                  desc: pB.name + "好感 +9 · " + pA.name + "醋意 +10",
                  onPick: function () {
                    pB.love = clamp(pB.love + 9, 0, 100);
                    pA.lust = clamp(pA.lust + 10, 0, 100);
                    Engine.addLog(app.pLink(w.protagonist) + "將側君" + app.pLink(pB) + "接入寢殿溫存，" + app.pLink(pA) + "望著緊閉的殿門眼底翻湧起濃濃醋意。", {
                      aboutProtag: true, highlight: "pink", personIds: [0, pA.id, pB.id]
                    });
                  }
                }
              ],
              onChoice: function (ch) { if (ch && ch.onPick) ch.onPick(); app.Audio.heart(); }
            });
          } else {
            this.addLog("【後宮爭寵】" + app.pLink(pA) + "與側君" + app.pLink(pB) + "在靈峰庭院碰面，兩人暗暗較勁各自送上精心烹製的靈膳，令" + app.pLink(w.protagonist) + "左右為難卻又倍感甜蜜。", {
              aboutProtag: true, highlight: "pink", personIds: [0, pA.id, pB.id]
            });
          }
          return;
        }
        // Proactive neglected lover knocks on protagonist's door OR sends paper-crane letter
        var totalDaysNow = this.getTotalDays(w);
        var neglected = this.getStarredPersons().filter(function (x) {
          return x.live && !x.fly && x.love >= 65 && (totalDaysNow - (x.lastContactDay || 0)) >= 45 && !x.specialType;
        });
        if (neglected.length > 0 && w.imprisonedBy === null && Math.random() < 0.35) {
          var vis = pick(neglected);
          vis.lastContactDay = totalDaysNow;
          var callV = (vis.nicknameForProtag && vis.nicknameForProtag.trim()) ? vis.nicknameForProtag.trim() : w.protagonist.name;
          this.queueModal({
            type: "choices",
            title: "主動登門 · " + vis.name + "的怨念",
            body: "夜風微涼，院門外忽傳來輕叩。開門一看，竟是許久未見的「" + vis.name + "」提著親手溫好的靈釀立於燈影下，眼尾微微泛紅地盯著你低聲開口：「" + callV + "，你這陣子可是把我忘在腦後了？」",
            choices: [
              {
                label: "笑著牽他進屋擁入懷中，吻去他眼底委屈",
                desc: "好感 +8 · 獨佔欲 +5",
                onPick: function () {
                  vis.love = clamp(vis.love + 8, 0, 100);
                  vis.lust = clamp(vis.lust + 5, 0, 100);
                  Engine.addLog("【主動登門】" + app.pLink(vis) + "久未見你主動上門尋人，被" + app.pLink(w.protagonist) + "一記深吻哄得耳根透紅，滿腹幽怨煙消雲散。", {
                    aboutProtag: true, highlight: "pink", personIds: [0, vis.id]
                  });
                }
              },
              {
                label: "接過靈釀邀他共飲長談，補償陪伴半夜",
                desc: "好感 +6 · 靈氣微增",
                onPick: function () {
                  vis.love = clamp(vis.love + 6, 0, 100);
                  w.protagonist.exp = Math.min(Engine.getMaxExp(w.protagonist), w.protagonist.exp + 240);
                  Engine.addLog("【月下補陪】" + app.pLink(w.protagonist) + "與登門的" + app.pLink(vis) + "對酌靈釀促膝長談至深夜，情分重歸如初。", {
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
        // Starred NPC sends paper-crane letter to protagonist
        var starred = this.getStarredPersons().filter(function (x) { return x.live && !x.fly && x.love >= 40; });
        if (starred.length > 0) {
          var writer = pick(starred);
          var letters = [
            "放飛紙鳶傳信給" + app.pLink(w.protagonist) + "，滿紙墨跡皆寫著思念二字",
            "寄來一枚留影珠，裡頭錄著他遊歷時偶見的絕美雲海霞光",
            "托人送來一封書信並夾著一枚壓乾小花，附言說花香能助安眠",
            "寄來幾包親手烤製的靈獸肉乾，叮囑練功時莫要餓著"
          ];
          this.addLog(app.pLink(writer) + pick(letters) + "。", { aboutProtag: true, personIds: [0, writer.id] });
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
        var b = this.getPerson(a.partnerId);
        if (!b || !b.live || b.fly) continue;
        visited[a.id] = true;
        visited[b.id] = true;

        // Limit total world population growth gracefully (~150 alive cap)
        if (Object.keys(w.persons).length > 165) continue;

        if (Math.random() < 0.25) {
          var pos = this.resolveTopBottom(a, b);
          this.breakRearVirginity(pos.top, pos.bottom, true);
          this.checkCreampiePregnancy(pos.top, pos.bottom, true, false);
        }
      }
    },

    // --- Modal Queue System ---

    queueModal: function (modal) {
      if (!this.world) return;
      this.world.pendingModals.push(modal);
      this.modalPaused = true;
      this.emit("modalQueue", this.world.pendingModals[0]);
    },

    resolveCurrentModal: function (action, extra) {
      if (!this.world || this.world.pendingModals.length === 0) return;
      var modal = this.world.pendingModals.shift();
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
      if (this.world.pendingModals.length > 0) {
        this.emit("modalQueue", this.world.pendingModals[0]);
      } else {
        this.modalPaused = false;
        this.emit("modalClosed", null);
        this.emit("tick", this.world);
      }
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
          spiritVeinLv: 1, gardenLv: 1, furnaceLv: 1, gardenDays: 0,
          lastHarvestText: "靈田初闢，靜待首批靈草成熟", totalCrafted: 0, totalForged: 0
        };
      }
      if (!parsed.bounties) parsed.bounties = [];
      if (!parsed.stats) parsed.stats = { dualCount: 0, groupCount: 0, maxGroupSize: 0, expeditionCount: 0, bountyCount: 0, twinsCount: 0, matchmakeCount: 0 };
      if (!parsed.achievements) parsed.achievements = {};
      if (!parsed.config) parsed.config = { speed: 1, autoSaveYears: 5, filterLogs: false, autoSelect: false, maxStarred: 10, intimateLength: "long", storyFontSize: "md", petals: true, music: true, sfx: true };
      if (!parsed.config.maxStarred) parsed.config.maxStarred = 10;
      if (!parsed.config.intimateLength) parsed.config.intimateLength = "long";
      if (!parsed.config.storyFontSize) parsed.config.storyFontSize = "md";
      if (parsed.config.petals === undefined) parsed.config.petals = true;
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
        if (p.lastPrenatalMonth === undefined) p.lastPrenatalMonth = -99;
        if (!p.youthPortraitKey) p.youthPortraitKey = app.pickYouthPortrait ? app.pickYouthPortrait(parsed) : "youth_disciple";
      }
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
      return {
        name: p.name,
        role: p.role,
        portraitKey: p.portraitKey,
        realm: app.getRealmText(p.levelL, p.levelS),
        year: w.year,
        reincarnation: w.reincarnation || 1,
        childrenCount: (p.childrenIds || []).length,
        pregnant: !!p.pregnant,
        savedAt: stamp
      };
    },

    saveToSlot: function (slotNum, silent) {
      if (!this.world) return false;
      var s = clamp(slotNum || this.world.activeSlot || 1, 1, app.MAX_SAVE_SLOTS);
      this.world.activeSlot = s;
      try {
        var json = this.serializeWorld();
        localStorage.setItem(SLOT_PREFIX + s, json);
        localStorage.setItem(SAVE_KEY, json);
        var metas = {};
        try { metas = JSON.parse(localStorage.getItem(SLOT_META_KEY) || "{}") || {}; } catch (e0) {}
        metas[s] = this.buildSlotMeta(this.world);
        localStorage.setItem(SLOT_META_KEY, JSON.stringify(metas));
        if (!silent) this.emit("toast", "已儲存至離線存檔槽 " + s + "！");
        return true;
      } catch (e) {
        if (!silent) this.emit("toast", "瀏覽器儲存空間不足，請使用「匯出存檔」備份至本機檔案。");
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
        this.paused = false;
        this.modalPaused = false;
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
        this.paused = false;
        this.modalPaused = false;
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
