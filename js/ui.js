/* Complete UI controller for Xianxia All-Male Offline Cultivation RPG. */
window.XianApp = window.XianApp || {};

(function (app) {
  "use strict";

  var E = app.Engine;

  // Start screen creation draft state (defaults to exclusive protagonist portrait #1)
  var draft = {
    portraitKey: "protag_1",
    portraitVariant: 0,
    role: "shou",
    originId: "hehuan_heir",
    destinyMode: "standard",
    linggen: null
  };

  // UI view state
  var lastRenderedLogId = -1;
  var lastSkillsSig = null;
  var lastRescueSig = null;
  var lastUrgentSig = null;
  var lastRealmQuestSig = null;
  var isPointerDown = false;
  var pointerResetTimer = null;
  var currentSheetMode = null; // 'people' | 'person' | 'items' | 'abode' | 'ranking' | 'config' | 'logs' | 'gift' | 'personHistory' | 'memories' | 'memoryDetail' | 'saveSlots' | 'worldMap' | 'gazette' | 'duel' | 'auction'
  var currentSheetArg = null;
  var peopleState = { tab: "known", sect: "all", role: "all", originTier: "all", rankFilter: "all", sort: "level", desc: true, showDead: false, q: "", onlyRearVirgin: false, onlyHasYang: false, onlyCanDual: false, onlyHostile: false, onlyCauldron: false, onlyConstitution: false, onlySpouse: false, onlyMasterDisciple: false, onlyNearby: false, onlySameSect: false, onlyAbducted: false, onlyProdigy: false, onlyHeirTalent: false, onlyOfficerElig: false, onlyAscended: false };
  var startOriginTier = "all";
  var itemsTab = "dan";
  var abodeTab = "facility";
  var expeditionTab = "realms";
  var sectTaskTab = "tasks";
  var expeditionCompanionId = 0;
  var lastExpeditionResult = null;
  var rankingTab = "realm";
  var gazetteTab = "monthly";
  var familyFilter = "all";
  var starFilter = "all";
  var logFilterMode = "all"; // 'all' | 'protag' | 'danger' | 'romance'
  var starWebCenterId = 0;
  var starWebFilter = "all";
  var memoryTab = "all";
  var memorySearchQ = "";
  var memoryPersonId = 0;
  var memoryBookmarkFilter = "";
  var matchmakeSectFilter = "all";
  var pendingCustomPortraitPid = null;
  var galleryCat = "all";
  var selectedMapSect = 0;
  var logSearchState = { q: "", cat: "all" };
  var selectedIntimateStyle = "tender";
  var selectedIntimateVenue = "auto";

  function $(id) { return document.getElementById(id); }

  function escHtml(str) {
    if (str === undefined || str === null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Convert {{P:id:name}} tokens inside chronicle text into clickable golden spans
  function formatLogHtml(text) {
    var safe = escHtml(text);
    return safe.replace(/\{\{P:(\d+):([^}]+)\}\}/g, function (_, id, name) {
      return '<span class="p-link" data-pid="' + id + '">' + name + "</span>";
    });
  }

  function roleBadgeHtml(roleId) {
    var r = app.ROLES[roleId] || app.ROLES.shou;
    return '<span class="role-badge role-' + r.id + '">' + r.name + "</span>";
  }

  function originBadgeHtml(originId, compact) {
    var og = originId && app.getOriginById ? app.getOriginById(originId) : null;
    if (!og) return "";
    var tier = (app.ORIGIN_TIERS && app.ORIGIN_TIERS[og.tier]) || { short: "出身", pillCls: "" };
    var lbl = compact ? (tier.short + "·" + og.name) : (tier.name + " · " + og.name);
    return '<span class="rel-pill ' + tier.pillCls + '" title="' + escHtml(og.desc) + '">' + escHtml(lbl) + "</span>";
  }

  function renderSceneBannerHtml(bannerObj, rightLabel) {
    if (!bannerObj || !bannerObj.src) return "";
    var titleTxt = bannerObj.isStoryCg ? escHtml(bannerObj.name) : ("景致 · " + escHtml(bannerObj.name || "修真畫境"));
    var zoomAttr = bannerObj.isStoryCg
      ? (' style="cursor:pointer;" title="點擊全螢幕鑑賞高清劇情CG" data-gal-zoom="' + escHtml(bannerObj.src) + '" data-gal-name="' + escHtml(bannerObj.name) + '" data-gal-meta="' + escHtml(bannerObj.caption || "") + '" data-cg-key="' + escHtml(bannerObj.id) + '"')
      : "";
    return '<div class="scene-banner-box"' + zoomAttr + '>' +
      '<img src="' + escHtml(bannerObj.src) + '" alt="' + escHtml(bannerObj.name || "古風場景") + '" />' +
      '<div class="scene-banner-caption">' +
        "<strong>" + titleTxt + "</strong>" +
        (rightLabel ? "<span>" + escHtml(rightLabel) + "</span>" : "") +
      "</div>" +
    "</div>";
  }

  function showToast(msg) {
    var box = $("toast-container");
    while (box.children.length >= 3) {
      box.removeChild(box.firstChild);
    }
    var el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  // v20: Global Web UI Font Scale (md / lg [default] / xl)
  function applyUiFontSize(sz) {
    var mode = sz || (E.world && E.world.config && E.world.config.uiFontSize) || "lg";
    document.documentElement.setAttribute("data-ui-font", mode);
  }

  // v64: Dynamic Painted Xianxia Full-Screen Ambient Background (auto-follows realm/sect or manual theme)
  var lastAppliedBgTheme = "";
  function applyAmbientBg(overrideId) {
    var resolved = (app.resolveAmbientBg)
      ? app.resolveAmbientBg(E.world, overrideId)
      : { id: "clouds", src: "assets/bg/bg_xianxia_clouds.jpg" };
    var nextId = resolved ? resolved.id : "clouds";
    if (nextId === lastAppliedBgTheme) return;
    lastAppliedBgTheme = nextId;
    document.documentElement.setAttribute("data-bg-theme", nextId);
  }

  // v20: Dynamic Floating Jade Slip Incoming Notification Card (clickable to reply immediately!)
  var slipBannerTimer = null;
  function showSlipNotifyBanner(slip) {
    var banner = $("slip-notify-banner");
    if (!banner || !slip) return;
    var w = E.world;
    if (w && w.config && w.config.notifyOnSlip === false) return;
    var sender = E.getPerson(slip.senderId);
    var isUrgent = slip.category === "urgent_rescue";
    var avatarSrc = sender ? app.getPortraitSrc(sender) : "assets/portraits/rogue_1.jpg";
    var avatarFilter = sender ? app.getPortraitFilter(sender) : "";
    var preview = String(slip.body || "").slice(0, 42) + (String(slip.body || "").length > 42 ? "……" : "");

    banner.className = "slip-notify-banner" + (isUrgent ? " is-urgent" : "");
    banner.innerHTML =
      '<div class="slip-notify-inner">' +
        '<img class="slip-notify-avatar" src="' + avatarSrc + '" style="filter:' + avatarFilter + '" alt="" />' +
        '<div class="slip-notify-content">' +
          '<div class="slip-notify-head">' +
            '<span class="slip-notify-badge' + (isUrgent ? " urgent" : "") + '">' + escHtml(slip.tag || "傳訊玉簡") + "</span>" +
            '<strong>' + escHtml(slip.senderName || "同道") + "</strong>" +
            '<button type="button" class="slip-notify-close" id="btn-slip-notify-close" aria-label="關閉">×</button>' +
          "</div>" +
          '<div class="slip-notify-title">' + escHtml(slip.title || "飛簡來訊") + "</div>" +
          '<div class="slip-notify-preview">' + escHtml(preview) + "</div>" +
          '<div class="slip-notify-actions">' +
            '<button type="button" class="btn ' + (isUrgent ? "btn-danger" : "btn-pink") + ' btn-xs" id="btn-slip-notify-open">立即查閱回覆</button>' +
          "</div>" +
        "</div>" +
      "</div>";
    banner.classList.remove("hidden");

    if (isUrgent) app.Audio.alert();
    else app.Audio.chime();

    var openBtn = $("btn-slip-notify-open");
    if (openBtn) {
      openBtn.addEventListener("click", function () {
        banner.classList.add("hidden");
        if (slipBannerTimer) { clearTimeout(slipBannerTimer); slipBannerTimer = null; }
        app.Audio.click();
        openJadeSlipsModal();
      });
    }
    var closeBtn = $("btn-slip-notify-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        banner.classList.add("hidden");
        if (slipBannerTimer) { clearTimeout(slipBannerTimer); slipBannerTimer = null; }
      });
    }
    if (slipBannerTimer) clearTimeout(slipBannerTimer);
    slipBannerTimer = setTimeout(function () {
      banner.classList.add("hidden");
      slipBannerTimer = null;
    }, isUrgent ? 14000 : 9000);
  }

  // ================= START SCREEN =================

  function rollDraftLinggen() {
    var r = Math.random() * 0.72;
    var typeId;
    if (r < 0.08) typeId = 0;
    else if (r < 0.20) typeId = 1;
    else if (r < 0.34) typeId = 2;
    else if (r < 0.50) typeId = 3;
    else if (r < 0.64) typeId = 4;
    else typeId = 5;

    var info = app.LINGGEN_TYPES[typeId];
    var elems = [];
    if (info.mutant) {
      elems.push(app.MUTANT_ELEMENTS[Math.floor(Math.random() * app.MUTANT_ELEMENTS.length)]);
      if (info.elementCount > 1) elems.push(app.BASE_ELEMENTS[Math.floor(Math.random() * app.BASE_ELEMENTS.length)]);
    } else {
      elems = app.BASE_ELEMENTS.slice().sort(function () { return Math.random() - 0.5; }).slice(0, info.elementCount);
    }
    draft.linggen = { typeId: typeId, elements: elems };
    $("start-linggen-name").textContent = elems.join("") + info.name;
    $("start-linggen-desc").textContent = "修煉速度倍率 ×" + info.expMult.toFixed(2) + " · 武力倍率 ×" + info.atkMult.toFixed(2);
    if (typeof window._syncStartRankPreview === "function") window._syncStartRankPreview();
  }

  function initStartScreen() {
    // Birthday selects
    var mSel = $("input-bmonth");
    var dSel = $("input-bday");
    mSel.innerHTML = "";
    dSel.innerHTML = "";
    for (var m = 1; m <= 12; m++) {
      mSel.innerHTML += '<option value="' + m + '"' + (m === 5 ? " selected" : "") + ">" + m + " 月</option>";
    }
    for (var d = 1; d <= 30; d++) {
      dSel.innerHTML += '<option value="' + d + '"' + (d === 18 ? " selected" : "") + ">" + d + " 日</option>";
    }

    // Portrait thumbs (4 exclusive peerless male beauty protagonist portraits)
    var pList = $("start-portrait-list");
    pList.innerHTML = app.PROTAG_PORTRAITS.map(function (item) {
      return '<button type="button" class="thumb-btn' + (item.exclusive ? " is-exclusive" : "") + (item.id === draft.portraitKey ? " active" : "") + '" data-pkey="' + item.id + '">' +
        '<img src="' + item.src + '" alt="' + item.name + '" /><span>' + item.name + "</span></button>";
    }).join("");

    pList.addEventListener("click", function (ev) {
      var btn = ev.target.closest(".thumb-btn");
      if (!btn) return;
      draft.portraitKey = btn.getAttribute("data-pkey");
      updateStartPreview();
      Array.prototype.forEach.call(pList.querySelectorAll(".thumb-btn"), function (b) {
        b.classList.toggle("active", b === btn);
      });
    });

    // Role cards
    var rSel = $("start-role-selector");
    rSel.addEventListener("click", function (ev) {
      var card = ev.target.closest(".role-card");
      if (!card) return;
      draft.role = card.getAttribute("data-role");
      Array.prototype.forEach.call(rSel.querySelectorAll(".role-card"), function (c) {
        c.classList.toggle("active", c === card);
      });
      updateStartPreview();
    });

    $("btn-roll-linggen").addEventListener("click", function () {
      app.Audio.unlock();
      app.Audio.click();
      rollDraftLinggen();
    });

    // Origin background cards (18 Good/Medium/Poor origins + Blind Random + Roll Random button)
    var oList = $("start-origin-list");
    var oTierBar = $("start-origin-tier-bar");
    var oSelStrip = $("start-origin-selected");

    function renderStartOriginSelection() {
      if (!oSelStrip) return;
      var lgIdNow = (draft.linggen && typeof draft.linggen.typeId === "number") ? draft.linggen.typeId : 0;
      if (draft.originId === "random") {
        oSelStrip.innerHTML = '<span class="rel-pill rel-pill-cauldron">命運盲抽</span><span>開局時將於全部 ' + (app.PROTAG_ORIGINS ? app.PROTAG_ORIGINS.length : 28) + ' 種出身中隨機指派，並依出身與靈根自動決定入宗起步位階（雜役／外門／內門弟子）！</span>';
      } else {
        var curOg = app.getOriginById ? app.getOriginById(draft.originId) : null;
        if (curOg) {
          var startR = E.getOpeningSectRankPreview ? E.getOpeningSectRankPreview(curOg.id, lgIdNow) : (curOg.tier === "poor" ? 0 : (curOg.tier === "good" ? 2 : 1));
          var startRCfg = (app.SECT_RANKS && app.SECT_RANKS[startR]) || { name: "外門弟子" };
          var rankPreviewPill = ' <span class="rel-pill rel-pill-spouse" title="依開局出身檔次與靈根自動配發之宗門十二階起點">入宗起步 · 第 ' + (startR + 1) + '/12 階「' + escHtml(startRCfg.name) + '」</span>';
          oSelStrip.innerHTML = originBadgeHtml(curOg.id, false) + rankPreviewPill + '<span>' + escHtml(curOg.desc) + "</span>";
        }
      }
    }
    window._syncStartRankPreview = renderStartOriginSelection;

    function renderStartOrigins() {
      if (!oList || !app.PROTAG_ORIGINS) return;
      var filtered = app.PROTAG_ORIGINS.filter(function (og) {
        return startOriginTier === "all" || og.tier === startOriginTier;
      });
      var randomCard = (startOriginTier === "all")
        ? '<button type="button" class="origin-card tier-random' + (draft.originId === "random" ? " active" : "") + '" data-origin-id="random">' +
            '<div class="origin-card-head"><span class="origin-card-title" style="color:#e9d8fd;">命運盲抽（完全隨機）</span><span class="origin-card-tag">未知命數</span></div>' +
            '<div class="origin-card-desc">交由天道隨機安排出身，上等吉命、中等凡命或下等寒微皆有可能！</div>' +
          "</button>"
        : "";
      oList.innerHTML = randomCard + filtered.map(function (og) {
        var tObj = (app.ORIGIN_TIERS && app.ORIGIN_TIERS[og.tier]) || { short: "中等", pillCls: "origin-tier-mid" };
        return '<button type="button" class="origin-card tier-' + og.tier + (og.id === draft.originId ? " active" : "") + '" data-origin-id="' + og.id + '">' +
          '<div class="origin-card-head"><span class="origin-card-title">' + escHtml(og.name) + '</span><span class="origin-card-tag ' + tObj.pillCls + '">' + escHtml(tObj.short) + "</span></div>" +
          '<div class="origin-card-desc">' + escHtml(og.desc) + "</div>" +
        "</button>";
      }).join("");
      renderStartOriginSelection();
    }

    if (oList && app.PROTAG_ORIGINS) {
      renderStartOrigins();
      oList.addEventListener("click", function (ev) {
        var card = ev.target.closest("[data-origin-id]");
        if (!card) return;
        app.Audio.click();
        draft.originId = card.getAttribute("data-origin-id");
        Array.prototype.forEach.call(oList.querySelectorAll("[data-origin-id]"), function (c) {
          c.classList.toggle("active", c === card);
        });
        renderStartOriginSelection();
      });
    }
    if (oTierBar) {
      oTierBar.addEventListener("click", function (ev) {
        var btn = ev.target.closest("[data-otier]");
        if (!btn) return;
        startOriginTier = btn.getAttribute("data-otier");
        Array.prototype.forEach.call(oTierBar.querySelectorAll("[data-otier]"), function (b) {
          b.classList.toggle("active", b === btn);
        });
        renderStartOrigins();
      });
    }
    if ($("btn-roll-origin")) {
      $("btn-roll-origin").addEventListener("click", function () {
        app.Audio.unlock();
        app.Audio.click();
        var pool = (app.PROTAG_ORIGINS || []).filter(function (og) {
          return startOriginTier === "all" || og.tier === startOriginTier;
        });
        if (!pool.length) pool = app.PROTAG_ORIGINS || [];
        var rolled = pool[Math.floor(Math.random() * pool.length)];
        if (!rolled) return;
        draft.originId = rolled.id;
        renderStartOrigins();
        var activeEl = oList && oList.querySelector('[data-origin-id="' + rolled.id + '"]');
        if (activeEl && oList) {
          oList.scrollTop = Math.max(0, activeEl.offsetTop - oList.offsetTop - 24);
        }
        var tObj = app.ORIGIN_TIERS[rolled.tier] || { name: "出身" };
        showToast("隨機抽籤得【" + tObj.name + "】：" + rolled.name + "！");
      });
    }

    // Destiny challenge mode selector (4 modes)
    var dList = $("start-destiny-list");
    if (dList && app.DESTINY_MODES) {
      dList.innerHTML = app.DESTINY_MODES.map(function (dm) {
        return '<button type="button" class="destiny-card' + (dm.id === draft.destinyMode ? " active" : "") + '" data-destiny-id="' + dm.id + '">' +
          '<div class="destiny-card-head"><span class="destiny-card-title" style="color:' + dm.color + '">' + escHtml(dm.name) + '</span><span class="destiny-badge" style="color:' + dm.color + '">' + escHtml(dm.badge) + "</span></div>" +
          '<div class="destiny-card-desc">' + escHtml(dm.desc) + "</div>" +
        "</button>";
      }).join("");
      dList.addEventListener("click", function (ev) {
        var card = ev.target.closest("[data-destiny-id]");
        if (!card) return;
        app.Audio.click();
        draft.destinyMode = card.getAttribute("data-destiny-id");
        Array.prototype.forEach.call(dList.querySelectorAll("[data-destiny-id]"), function (c) {
          c.classList.toggle("active", c === card);
        });
      });
    }

    $("btn-start-new").addEventListener("click", function () {
      app.Audio.unlock();
      app.Audio.chime();
      var nameVal = ($("input-name").value || "").trim() || app.PROTAGONIST_DEFAULT_NAME;
      var ageVal = parseInt($("input-age").value, 10) || 18;
      ageVal = Math.max(16, Math.min(30, ageVal));
      E.createNewWorld({
        name: nameVal,
        role: draft.role,
        originId: draft.originId,
        destinyMode: draft.destinyMode,
        age: ageVal,
        birthMonth: parseInt($("input-bmonth").value, 10) || 5,
        birthDay: parseInt($("input-bday").value, 10) || 18,
        linggen: draft.linggen,
        portraitKey: draft.portraitKey,
        portraitVariant: draft.portraitVariant
      });
      enterGameScreen();
    });

    $("btn-continue-save").addEventListener("click", function () {
      app.Audio.unlock();
      app.Audio.click();
      openSaveSlotsModal(true);
    });

    $("btn-start-import").addEventListener("click", function () {
      $("file-import-start").click();
    });
    $("file-import-start").addEventListener("change", function (ev) {
      var file = ev.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        if (E.importSaveJson(reader.result)) {
          showToast("匯入離線存檔成功！");
          enterGameScreen();
        } else {
          showToast("存檔格式無效，請確認為本遊戲匯出的 .json 檔案。");
        }
      };
      reader.readAsText(file);
    });

    rollDraftLinggen();
    updateStartPreview();
    refreshContinueBtn();
  }

  function refreshContinueBtn() {
    $("btn-continue-save").classList.toggle("hidden", !E.hasSave());
    var legEl = $("start-legacy-banner");
    if (legEl && E.getUnlockedEndings) {
      var un = E.getUnlockedEndings();
      var keys = Object.keys(un);
      if (keys.length > 0) {
        var b = E.getLegacyBonuses();
        var parts = [];
        if (b.startMoney) parts.push("開局靈石 +" + b.startMoney);
        if (b.startYang) parts.push("開局陽氣 +" + b.startYang);
        if (b.atkPct) parts.push("武力 +" + b.atkPct + "%");
        if (b.expPct) parts.push("修煉 +" + b.expPct + "%");
        if (b.lvupAdd) parts.push("突破 +" + b.lvupAdd + "%");
        if (b.lovePct) parts.push("好感 +" + b.lovePct + "%");
        if (b.heirRootBoost) parts.push("子嗣高階靈根加成");
        legEl.innerHTML = "<strong>【已覺醒輪迴傳承 · " + keys.length + " / " + (app.ENDINGS_CATALOG ? app.ENDINGS_CATALOG.length : 6) + " 結局】</strong> " + parts.join(" · ");
        legEl.classList.remove("hidden");
      } else {
        legEl.classList.add("hidden");
      }
    }
    var talEl = $("start-talent-banner");
    if (talEl && E.getReincarnationTalentState && E.getReincarnationBonuses) {
      var tst = E.getReincarnationTalentState();
      var tb = E.getReincarnationBonuses();
      var tParts = [];
      if (tb.expPct) tParts.push("修煉 +" + tb.expPct + "%");
      if (tb.atkPct) tParts.push("武力 +" + tb.atkPct + "%");
      if (tb.dualPct) tParts.push("雙修 +" + tb.dualPct + "%");
      if (tb.lvupAdd) tParts.push("突破 +" + tb.lvupAdd + "%");
      if (tb.sellPct) tParts.push("售賣 +" + tb.sellPct + "%");
      if (tb.startMoney) tParts.push("開局靈石 +" + tb.startMoney);
      if (tb.startYang) tParts.push("開局陽氣 +" + tb.startYang);
      if (tb.startKeys) tParts.push("開局秘境玉鑰 +" + tb.startKeys);
      if (tb.startDust) tParts.push("開局器魂石 +" + tb.startDust);
      talEl.innerHTML = '<strong>【輪迴道果天賦 · 已點 ' + tst.spentPoints + " / " + tst.totalPoints + " 點（餘 " + tst.availablePoints + " 點可配）】</strong> " +
        (tParts.length ? tParts.join(" · ") : "進入遊戲後可於「記憶冊 → 輪迴道果」永久分配跨世加成！");
      talEl.classList.remove("hidden");
    }
  }

  function updateStartPreview() {
    var img = $("start-preview-img");
    img.src = app.PORTRAIT_MAP[draft.portraitKey] || app.PORTRAIT_MAP.protag_1;
    img.style.filter = "none";
    var pill = $("start-role-pill");
    var rObj = app.ROLES[draft.role];
    pill.textContent = rObj.label;
    pill.className = "floating-role-pill role-" + rObj.id;
  }

  function enterGameScreen() {
    $("screen-start").classList.remove("active");
    $("screen-game").classList.add("active");
    lastRenderedLogId = -1;
    lastSkillsSig = null;
    lastRescueSig = null;
    lastUrgentSig = null;
    lastRealmQuestSig = null;
    renderAll();
    E.startLoop();
  }

  function returnToStartScreen() {
    E.stopLoop();
    closeAllModals();
    $("screen-game").classList.remove("active");
    $("screen-start").classList.add("active");
    refreshContinueBtn();
  }

  // ================= MAIN HUD RENDERING =================

  // v76: Return only genuinely active, unresolved rescues and prune stale entries on the fly
  function getValidActiveRescues(w) {
    if (!w || !Array.isArray(w.activeRescues) || !w.activeRescues.length) return [];
    if (E.pruneStaleRescues) E.pruneStaleRescues(w);
    if (w.inImmortalRealm || (w.protagonist && w.protagonist.fly)) return [];
    var out = [];
    for (var i = 0; i < w.activeRescues.length; i++) {
      var r = w.activeRescues[i];
      if (!r || (r.daysLeft !== undefined && r.daysLeft <= 0)) continue;
      var vic = E.getPerson(r.victimId);
      var cap = E.getPerson(r.captorId);
      if (!vic || !vic.live || vic.fly || vic.isCauldron) continue;
      if (!cap || !cap.live || cap.fly || cap.isCauldron) continue;
      if (!E.isNpcAbducted || !E.isNpcAbducted(vic) || vic.abductedBy !== cap.id) continue;
      out.push(r);
    }
    return out;
  }

  function renderAll() {
    if (!E.world) return;
    applyAmbientBg();
    renderTopbar();
    renderLeftPanel();
    renderCenterPanel();
    renderLogsPanel();
  }

  function getSeasonLabel(month) {
    if (month >= 3 && month <= 5) return "春";
    if (month >= 6 && month <= 8) return "夏";
    if (month >= 9 && month <= 11) return "秋";
    return "冬";
  }

  function syncAudioMood() {
    if (!app.Audio || !app.Audio.setMood) return;
    var w = E.world;
    if (w && w.config && w.config.volume !== undefined && app.Audio.setVolume) {
      app.Audio.setVolume(w.config.volume);
    }
    var intOpen = $("modal-intimate") && !$("modal-intimate").classList.contains("hidden");
    var evOpen = $("modal-event") && !$("modal-event").classList.contains("hidden");
    var evTitle = $("modal-event-title") ? $("modal-event-title").textContent : "";
    if (intOpen) app.Audio.setMood("intimate");
    else if (currentSheetMode === "duel" || (evOpen && evTitle.indexOf("渡劫") !== -1)) app.Audio.setMood("battle");
    else if (w && w.inImmortalRealm) app.Audio.setMood("immortal");
    else app.Audio.setMood("daily");
  }

  function renderTopbar() {
    var w = E.world;
    var gen = w.generation || 1;
    $("hud-reincarnation").textContent = "第 " + (w.reincarnation || 1) + " 世" + (gen > 1 ? " · 第 " + gen + " 代" : "");
    $("hud-date").textContent = E.getDateStr(w) + " · " + getSeasonLabel(w.month);
    $("hud-money").textContent = app.formatNum(w.money);
    $("hud-yang").textContent = w.yang;
    syncAudioMood();

    var eraObj = (app.WORLD_ERAS && app.WORLD_ERAS[w.worldEra]) || (app.WORLD_ERAS && app.WORLD_ERAS.normal);
    var eraEl = $("hud-era-badge");
    if (eraEl && eraObj) {
      eraEl.textContent = eraObj.name;
      eraEl.style.color = eraObj.color;
      eraEl.style.borderColor = eraObj.color;
      eraEl.title = eraObj.desc;
    }
    var destEl = $("hud-destiny-badge");
    if (destEl && E.getDestinyConfig) {
      var dCfgHud = E.getDestinyConfig(w);
      if (w.destinyMode && w.destinyMode !== "standard") {
        destEl.classList.remove("hidden");
        destEl.textContent = "天命 · " + dCfgHud.name;
        destEl.style.color = dCfgHud.color || "#f6df87";
        destEl.style.borderColor = dCfgHud.color || "#f6df87";
        destEl.title = dCfgHud.desc || "";
      } else {
        destEl.classList.add("hidden");
      }
    }
    var pausePill = $("hud-ui-paused");
    if (pausePill) {
      pausePill.classList.toggle("hidden", !(E.uiPaused || E.modalPaused || E.paused));
    }

    var pBtn = $("btn-pause");
    pBtn.textContent = E.paused ? "繼續" : "暫停";
    pBtn.classList.toggle("paused", E.paused);

    var speedBtns = document.querySelectorAll(".btn-speed");
    for (var i = 0; i < speedBtns.length; i++) {
      var sp = parseInt(speedBtns[i].getAttribute("data-speed"), 10);
      speedBtns[i].classList.toggle("active", sp === w.config.speed);
    }

    // Breakthrough-ready pulse alert & navigation notification red dots (do not pulse ready if major-realm mandatory trial is still incomplete!)
    var p = w.protagonist;
    var isMajorTop = (p.levelL === 0 && p.levelS >= 9) || (p.levelL > 0 && p.levelS >= 3);
    var trialBlockedTop = !!(isMajorTop && E.getRealmQuestStatus && !E.getRealmQuestStatus(p.levelL).allDone);
    var canBt = p.live && !p.fly && p.exp >= E.getMaxExp(p) && !trialBlockedTop;
    var btAlert = $("hud-bt-alert");
    if (btAlert) btAlert.classList.toggle("hidden", !canBt);
    var mobBt = $("btn-mob-breakthrough");
    if (mobBt) mobBt.classList.toggle("hidden", !canBt);
    var mobLeftBadge = $("mob-left-badge");
    if (mobLeftBadge) mobLeftBadge.classList.toggle("hidden", !canBt);
    var mobBadge = $("mob-center-badge");
    if (mobBadge) {
      var hasUrgent = (w.imprisonedBy !== null) || (w.cauldronMasterId !== null) || (getValidActiveRescues(w).length > 0);
      mobBadge.classList.toggle("hidden", !hasUrgent);
    }

    var unreadSlipCnt = E.getUnreadSlipCount ? E.getUnreadSlipCount() : 0;
    var showSlipAlert = unreadSlipCnt > 0 && (!w.config || w.config.notifyOnSlip !== false);
    var hasOpenSectTask = w.cauldronMasterId === null && w.imprisonedBy === null &&
      (w.sectTasks || []).some(function (t) { return !t.done; });
    var dots = E.getNotificationBadges ? E.getNotificationBadges() : { abode: false, gazette: false };

    if ($("dot-abode")) $("dot-abode").classList.toggle("hidden", !dots.abode);
    if ($("mob-abode-dot")) $("mob-abode-dot").classList.toggle("hidden", !dots.abode);
    if ($("dot-gazette")) $("dot-gazette").classList.toggle("hidden", !dots.gazette);
    if ($("badge-slips")) {
      $("badge-slips").textContent = unreadSlipCnt > 9 ? "9+" : String(unreadSlipCnt);
      $("badge-slips").classList.toggle("hidden", !showSlipAlert);
    }
    if ($("mob-top-slip-badge")) {
      $("mob-top-slip-badge").textContent = unreadSlipCnt > 9 ? "9+" : String(unreadSlipCnt);
      $("mob-top-slip-badge").classList.toggle("hidden", !showSlipAlert);
    }
    if ($("mob-q-slip-badge")) {
      $("mob-q-slip-badge").textContent = unreadSlipCnt > 9 ? "9+" : String(unreadSlipCnt);
      $("mob-q-slip-badge").classList.toggle("hidden", !showSlipAlert);
    }
    if ($("nav-slips")) {
      $("nav-slips").classList.toggle("has-unread-pulse", showSlipAlert);
    }
    if ($("dot-sect-tasks")) $("dot-sect-tasks").classList.toggle("hidden", !hasOpenSectTask);
    if ($("mob-q-sect-dot")) $("mob-q-sect-dot").classList.toggle("hidden", !hasOpenSectTask);
    var hubAlertCount = (showSlipAlert ? unreadSlipCnt : 0) + (dots.gazette ? 1 : 0) + (hasOpenSectTask ? 1 : 0);
    if ($("mob-hub-badge")) {
      $("mob-hub-badge").textContent = hubAlertCount > 9 ? "9+" : String(hubAlertCount);
      $("mob-hub-badge").classList.toggle("hidden", hubAlertCount <= 0);
    }
    if ($("mob-top-hub-dot")) {
      $("mob-top-hub-dot").classList.toggle("hidden", hubAlertCount <= 0);
    }
    if ($("nav-immortal")) {
      $("nav-immortal").classList.toggle("hidden", !w.inImmortalRealm);
    }
  }

  function renderLeftPanel() {
    var w = E.world;
    var p = w.protagonist;

    var img = $("hud-protag-img");
    var src = app.getPortraitSrc(p);
    if (img.getAttribute("data-src") !== src) {
      img.src = src;
      img.setAttribute("data-src", src);
    }
    img.style.filter = app.getPortraitFilter(p);

    $("hud-protag-name").textContent = p.name;
    var rBadge = $("hud-protag-role");
    var rObj = app.ROLES[p.role] || app.ROLES.shou;
    rBadge.textContent = rObj.name;
    rBadge.className = "role-badge role-" + rObj.id;
    var pRankHud = E.getSectRank ? E.getSectRank(p) : 0;
    var pRankSuffix = (p.fami !== 9 && !p.fly && !w.inImmortalRealm) ? (" · 第 " + (pRankHud + 1) + "/12 階") : "";
    $("hud-protag-job").textContent = E.getSectJobText(p) + pRankSuffix;
    $("hud-protag-linggen").textContent = E.getLinggenText(p);

    // Protagonist origin, sect rank/treasure, constitution, meridian injury, rear virginity, travel location & fertility buff badges
    var pb = [];
    if (p.fami !== 9 && !p.fly && !w.inImmortalRealm && app.SECT_RANKS && app.SECT_RANKS[pRankHud]) {
      var rObjHud = app.SECT_RANKS[pRankHud];
      var rGroupTag = rObjHud.group === "elder" ? "高層" : "弟子線";
      pb.push('<span class="rel-pill rel-pill-spouse" title="' + escHtml(rObjHud.desc) + '">' + rGroupTag + ' · ' + escHtml(rObjHud.name) + "</span>");
    }
    var heldTrHud = E.getHeldSectTreasure ? E.getHeldSectTreasure(w) : null;
    if (heldTrHud) {
      pb.push('<span class="rel-pill rel-pill-const" title="在位宗主專屬鎮宗之寶：' + escHtml(heldTrHud.activeDesc) + '">鎮宗寶 · ' + escHtml(heldTrHud.name) + "</span>");
    }
    if (w.guardianCharm && w.guardianCharm.uses > 0) {
      pb.push('<span class="rel-pill rel-pill-spouse" style="border-color:rgba(246,223,135,0.75);color:var(--gold-bright);" title="由' + escHtml(w.guardianCharm.giverRel || "尊長") + escHtml(w.guardianCharm.giverName) + '所賜本命護身劍意（神念威能 ' + app.formatNum(w.guardianCharm.powerAtk || 0) + '），險遭強擄為爐鼎時將自動顯威斬敵護主或發出碎牌血訊！">護身玉符 · ' + escHtml(w.guardianCharm.giverName) + "神念</span>");
    }
    if (p.originId) {
      var oBadge = originBadgeHtml(p.originId, true);
      if (oBadge) pb.push(oBadge);
    }
    if (p.constitution && app.CONSTITUTIONS && app.CONSTITUTIONS[p.constitution]) {
      var pcObj = app.CONSTITUTIONS[p.constitution];
      pb.push('<span class="rel-pill rel-pill-const" title="' + escHtml(pcObj.desc) + '">' + escHtml(pcObj.name) + "</span>");
    }
    if (p.meridianInjuryDays && p.meridianInjuryDays > 0) {
      pb.push('<span class="rel-pill rel-pill-injury" title="經脈受創期間每日修煉靈氣減半，可服用還春丹立刻治癒">經脈暗傷 餘' + p.meridianInjuryDays + "日</span>");
    }
    if ((p.locFami || 0) !== 0 && app.SECTS[p.locFami]) {
      pb.push('<span class="rel-pill rel-pill-near">遊歷中 · ' + escHtml(app.SECTS[p.locFami].name) + "</span>");
    }
    if (p.rearVirgin) pb.push('<span class="rel-pill rel-pill-preg">後穴處男膜完好</span>');
    else pb.push('<span class="rel-pill">後穴已破</span>');
    if (p.fertilityBuff > 0) pb.push('<span class="rel-pill rel-pill-preg">送子香 ×' + p.fertilityBuff + "</span>");
    if (p.contraceptiveBuff > 0) pb.push('<span class="rel-pill">避子茶 ×' + p.contraceptiveBuff + "</span>");
    if (E.getProtagCarnalTitle) {
      var pCtHud = E.getProtagCarnalTitle(w);
      if (pCtHud && pCtHud.id !== "ct_0") {
        pb.push('<span class="rel-pill rel-pill-const" style="border-color:' + pCtHud.color + ';color:' + pCtHud.color + ';" title="' + escHtml(pCtHud.desc) + '（情慾評分 ' + pCtHud.score + '）">情慾稱號 · ' + escHtml(pCtHud.name) + "</span>");
      }
    }
    var pbEl = $("hud-protag-badges");
    if (pbEl) pbEl.innerHTML = pb.join("");

    // Protagonist 3D reputation & Lewdness HUD
    var rep = w.reputation || { righteous: 0, demonic: 0, allure: 0 };
    if ($("hud-rep-r")) $("hud-rep-r").textContent = rep.righteous || 0;
    if ($("hud-rep-d")) $("hud-rep-d").textContent = rep.demonic || 0;
    if ($("hud-rep-a")) $("hud-rep-a").textContent = rep.allure || 0;
    var pLewdVal = Math.floor(p.lewdness || 0);
    var pLewdTier = app.getLewdnessTier ? app.getLewdnessTier(pLewdVal) : { name: "青澀純情", color: "#90CDF4" };
    if ($("hud-lewd-val")) $("hud-lewd-val").textContent = pLewdVal;
    if ($("hud-lewd-tier")) {
      $("hud-lewd-tier").textContent = pLewdTier.name;
      $("hud-lewd-tier").style.color = pLewdTier.color;
      $("hud-lewd-tier").style.borderColor = pLewdTier.color;
    }

    // Mobile & Quick Urgent Bar (shows active rescue / imprisonment / cauldron captivity right inside Left Panel so phone players never miss it!)
    var urgBar = $("mobile-urgent-bar");
    if (urgBar) {
      var urgParts = [];
      var urgSigParts = [];
      if (w.cauldronMasterId !== null) {
        var cmU = E.getPerson(w.cauldronMasterId);
        if (cmU && cmU.live && !cmU.fly) {
          var srchStageU = w.captivitySearchStage || 0;
          var srchHintU = srchStageU >= 3 ? " · 至親正攻山營救！" : (srchStageU === 2 ? " · 至親已鎖定敵巢" : (srchStageU === 1 ? " · 魂燈異動至親尋蹤中" : ""));
          urgSigParts.push("cauld:" + cmU.id + ":" + (w.cauldronCaptivityDays || 0) + ":" + srchStageU);
          urgParts.push(
            '<div class="mobile-urgent-row">' +
              '<span><strong class="accent-red">【危急 · 淪為爐鼎】</strong>遭 ' + escHtml(cmU.name) + ' 囚禁（受困 ' + (w.cauldronCaptivityDays || 0) + ' 日' + srchHintU + '）</span>' +
              '<button type="button" class="btn btn-danger btn-xs" data-jump-panel="panel-center">前往脫困操作</button>' +
            "</div>"
          );
        }
      }
      if (w.imprisonedBy !== null) {
        var impU = E.getPerson(w.imprisonedBy);
        if (impU && impU.live && !impU.fly) {
          var impSrchU = w.captivitySearchStage || 0;
          var impHintU = impSrchU >= 3 ? " · 至親正攻山救人" : (impSrchU === 2 ? " · 至親已查出下落" : (impSrchU === 1 ? " · 至親已察覺失聯" : ""));
          urgSigParts.push("imp:" + impU.id + ":" + (w.imprisonedDays || 0) + ":" + impSrchU);
          urgParts.push(
            '<div class="mobile-urgent-row">' +
              '<span><strong class="accent-red">【遭囚禁中】</strong>遭 ' + escHtml(impU.name) + ' 軟禁洞府（已困 ' + (w.imprisonedDays || 0) + ' 日' + impHintU + '）</span>' +
              '<button type="button" class="btn btn-danger btn-xs" data-jump-panel="panel-center">前往逃離 / 周旋</button>' +
            "</div>"
          );
        }
      }
      var resListU = getValidActiveRescues(w);
      for (var riU = 0; riU < resListU.length; riU++) {
        var rItemU = resListU[riU];
        var vicU = E.getPerson(rItemU.victimId);
        var capU = E.getPerson(rItemU.captorId);
        if (!vicU || !capU) continue;
        urgSigParts.push("res:" + rItemU.id + ":" + rItemU.daysLeft + ":" + Math.round(capU.atk) + ":" + Math.round(p.atk));
        urgParts.push(
          '<div class="mobile-urgent-row">' +
            '<span><strong class="accent-red">【限時營救 · 餘 ' + rItemU.daysLeft + ' 日】</strong>' + escHtml(vicU.name) + ' 遭 ' + escHtml(capU.name) + '（' + escHtml(app.getRealmText(capU.levelL, capU.levelS)) + ' · 武力 ' + app.formatNum(capU.atk) + ' vs 我 ' + app.formatNum(p.atk) + '）擄走！</span>' +
            '<button type="button" class="btn btn-danger btn-xs" data-attempt-rescue="' + rItemU.id + '">營救對策</button>' +
          "</div>"
        );
      }
      var nextUrgSig = urgSigParts.join("|");
      var staleVisibleU = (urgParts.length === 0) && (!urgBar.classList.contains("hidden") || urgBar.innerHTML !== "");
      if (staleVisibleU || (!isPointerDown && nextUrgSig !== lastUrgentSig)) {
        lastUrgentSig = nextUrgSig;
        if (urgParts.length > 0) {
          urgBar.classList.remove("hidden");
          urgBar.innerHTML = urgParts.join("");
        } else {
          urgBar.classList.add("hidden");
          urgBar.innerHTML = "";
        }
      }
    }

    // Protagonist pregnancy banner
    var pregBox = $("protag-preg-box");
    if (p.pregnant) {
      pregBox.classList.remove("hidden");
      var mon = Math.min(10, Math.floor(p.pregnant.days / 30) + 1);
      var pct = Math.min(100, Math.round((p.pregnant.days / p.pregnant.totalDays) * 100));
      var enemyFatherP = E.isEnemyOrCaptorFather && E.isEnemyOrCaptorFather(p.pregnant.fatherId, w);
      $("protag-preg-month").textContent = mon + " / 10 月 (" + pct + "%)" + (p.pregnant.days >= 210 ? " · 臨產護持" : "");
      $("protag-preg-bar").style.width = pct + "%";
      $("protag-preg-father").textContent = "胎兒生父：" + p.pregnant.fatherName + (enemyFatherP ? "（血仇強留）" : "");
      var abortBtn = $("btn-protag-abort-enemy");
      if (abortBtn) {
        abortBtn.classList.toggle("hidden", !(enemyFatherP && !E.isProtagRestricted(w)));
      }
      var storyBtn = $("btn-protag-prenatal-story");
      if (storyBtn) {
        var hasSpouseOrConsortP = E.getAllPersons().some(function (x) {
          return !x.isProtagonist && x.live && (Boolean(x.fly) === Boolean(w.inImmortalRealm)) &&
            !x.isCauldron && !E.isNpcAbducted(x) && !E.isMarriedToOther(x) && !x.blessedMarriage &&
            !(x.enemyIds && x.enemyIds.indexOf(0) !== -1) &&
            (x.partnerId === 0 || !!x.isConsortOfProtag);
        });
        storyBtn.classList.toggle("hidden", !!(enemyFatherP && !hasSpouseOrConsortP));
      }
    } else {
      pregBox.classList.add("hidden");
    }

    // Protagonist postpartum 30-day rest banner
    if ($("hud-hd-val")) {
      var hdVal = Math.round(w.heartDemon || 0);
      $("hud-hd-val").textContent = hdVal;
      $("hud-hd-val").classList.toggle("warn-high", hdVal >= 55);
    }
    if ($("hud-want-val")) {
      var wtVal = Math.round(w.protagWanted || 0);
      $("hud-want-val").textContent = wtVal;
      $("hud-want-val").classList.toggle("warn-high", wtVal >= 40);
    }
    if ($("hud-tox-val")) {
      var toxVal = Math.round(w.pillToxicity || 0);
      $("hud-tox-val").textContent = toxVal;
      $("hud-tox-val").classList.toggle("warn-high", toxVal >= 75);
      $("hud-tox-val").classList.toggle("warn-mid", toxVal >= 40 && toxVal < 75);
    }
    if ($("hud-dao-val") && E.getDaoHeartState) {
      var dhHud = E.getDaoHeartState(w);
      $("hud-dao-val").textContent = Math.round((w.daoWill === undefined) ? 35 : w.daoWill);
      var dhTierEl = $("hud-dao-tier");
      if (dhTierEl) {
        dhTierEl.textContent = dhHud.name;
        dhTierEl.style.color = dhHud.color;
        dhTierEl.style.borderColor = dhHud.color;
        dhTierEl.title = dhHud.desc;
      }
    }
    var lwBox = $("protag-lifespan-warn");
    if (lwBox && E.getRemainingLifespan) {
      var remY = E.getRemainingLifespan(p);
      var lowLife = !p.fly && p.levelL < 9 && remY <= 25;
      var hasPact = !!w.bloodPact;
      if (lowLife || hasPact) {
        lwBox.classList.remove("hidden");
        if (lowLife) {
          $("protag-life-title").textContent = remY <= 10 ? "大限將至 · 燈枯油盡" : "壽元告急 · 青絲染霜";
          $("protag-life-rem").textContent = "餘 " + remY + " 年";
          $("protag-life-sub").textContent = hasPact
            ? ("另背負天道血契 " + w.bloodPact.owe + " 靈石待還（餘 " + Math.max(0, w.bloodPact.dueDay - E.getTotalDays(w)) + " 日）")
            : "凡軀有限，可燃燒壽元孤注衝關或孤闖古窟奪壽";
        } else {
          var pactLeft = Math.max(0, w.bloodPact.dueDay - E.getTotalDays(w));
          $("protag-life-title").textContent = "黑市天道血契未銷";
          $("protag-life-rem").textContent = "餘 " + pactLeft + " 日";
          $("protag-life-sub").textContent = "應償還 " + app.formatNum(w.bloodPact.owe) + " 靈石，逾期必遭血誓雷罰！";
        }
      } else {
        lwBox.classList.add("hidden");
      }
    }
    var ppBox = $("protag-postpartum-box");
    if (ppBox) {
      if (p.postpartumDays && p.postpartumDays > 0) {
        ppBox.classList.remove("hidden");
        var isMiscProtag = p.postpartumKind === "miscarriage";
        if ($("protag-pp-title")) $("protag-pp-title").textContent = isMiscProtag ? "小產靜養保護期" : "產後靜養保護期";
        $("protag-pp-days").textContent = "尚餘 " + p.postpartumDays + " 日";
        if ($("btn-protag-postpartum")) $("btn-protag-postpartum").textContent = isMiscProtag ? "小產溫補調理" : "溫補調理";
      } else {
        ppBox.classList.add("hidden");
      }
    }

    // Realm & Exp
    var realmObj = app.REALMS[Math.min(9, Math.max(0, p.levelL))];
    var realmEl = $("hud-realm");
    realmEl.textContent = app.getRealmText(p.levelL, p.levelS);
    realmEl.style.color = realmObj.color;

    var maxExp = E.getMaxExp(p);
    var expPct = Math.min(100, Math.round((p.exp / Math.max(1, maxExp)) * 100));
    $("hud-exp-rate").textContent = "(+" + app.formatNum(E.getDailyExp(p)) + "/日)";
    $("hud-exp-text").textContent = app.formatNum(p.exp) + " / " + app.formatNum(maxExp);
    $("hud-exp-bar").style.width = expPct + "%";

    var lvRate = E.getBreakthroughRate(p);
    var deathRate = E.getDeathRate(p);
    $("hud-lvups").textContent = lvRate + "%";
    var dWrap = $("hud-lvupd-wrap");
    if (deathRate > 0) {
      dWrap.classList.remove("hidden");
      $("hud-lvupd").textContent = deathRate + "%";
    } else {
      dWrap.classList.add("hidden");
    }

    var btBtn = $("btn-breakthrough");
    var isMajor = (p.levelL === 0 && p.levelS >= 9) || (p.levelL > 0 && p.levelS >= 3);
    var rqBtCheck = (isMajor && E.getRealmQuestStatus) ? E.getRealmQuestStatus(p.levelL) : { allDone: true, tasks: [] };
    var blockedByTrial = !!(isMajor && !rqBtCheck.allDone);
    var canBt = p.live && !p.fly && p.exp >= maxExp;
    btBtn.disabled = !canBt;
    btBtn.classList.toggle("btn-bt-ready", canBt && !blockedByTrial);
    btBtn.classList.toggle("btn-bt-locked", !!(canBt && blockedByTrial));
    if (canBt && blockedByTrial) {
      var firstTodoBt = rqBtCheck.tasks.find(function (t) { return !t.done; });
      btBtn.textContent = "試煉未完";
      btBtn.title = "須先完成下方「大境必做」破境試煉方可破關" + (firstTodoBt && firstTodoBt.progressText ? ("（目前：" + firstTodoBt.progressText + "）") : "");
    } else {
      btBtn.textContent = p.levelL === 8 && isMajor ? "飛升" : (p.levelL >= 6 && isMajor ? "渡劫" : "突破");
      btBtn.title = "";
    }

    var yangCost = E.getYangLvupCost ? E.getYangLvupCost(p) : 1;
    var yLvBtn = $("btn-yang-lvup");
    if (yLvBtn) yLvBtn.textContent = "+陽氣5% (耗" + yangCost + ")";

    // Lifespan & Atk
    var maxAge = E.getMaxAge(p);
    $("hud-age").textContent = p.age + " / " + maxAge + " 歲";
    var maxAtk = E.getMaxAtk(p, w);
    $("hud-atk").textContent = app.formatNum(p.atk) + " / " + app.formatNum(maxAtk);
    $("hud-atk-bar").style.width = Math.min(100, Math.round((p.atk / Math.max(1, maxAtk)) * 100)) + "%";
    var needHealBtn = (p.atk < maxAtk || (p.meridianInjuryDays && p.meridianInjuryDays > 0)) && w.dans[0] > 0;
    $("btn-quick-heal").classList.toggle("hidden", !needHealBtn);
    $("btn-quick-heal").title = p.meridianInjuryDays > 0 ? "服用還春丹治癒經脈暗傷並恢復武力" : "服用還春丹療傷";

    // 3 Sect Skills (only rebuild DOM when skill levels change so clicks never race)
    var skillsSig = w.skills.skill0 + ":" + w.skills.skill1 + ":" + w.skills.skill2;
    if (skillsSig !== lastSkillsSig) {
      lastSkillsSig = skillsSig;
      var skHtml = app.SKILLS.map(function (sk) {
        var lv = w.skills[sk.key];
        var extra = "";
        if (sk.key === "skill0") {
          extra = lv >= 60 ? "已解鎖妖/魔雙修" : (lv >= 30 ? "已解鎖妖修(60魔)" : "30妖/60魔");
        } else if (sk.key === "skill1") {
          extra = "武力 +" + ((lv - 1) * 10) + "%";
        } else {
          extra = "遊歷 -" + Math.min(60, lv - 1) + "%";
        }
        return '<div class="skill-item" title="' + escHtml(sk.desc) + '">' +
          '<div><span class="skill-name">' + sk.name + ' Lv.' + lv + '</span> <span class="skill-meta">' + extra + '</span></div>' +
          '<button type="button" class="btn-xs" data-upskill="' + sk.key + '">+1級</button>' +
          "</div>";
      }).join("");
      $("hud-skills-list").innerHTML = skHtml;
    }

    // Render Realm-Tiered Mandatory Breakthrough Quests (cached by signature including sub-progress & jump target)
    var rqCard = $("hud-realm-quests-card");
    if (rqCard && E.getRealmQuestStatus && !isPointerDown) {
      var rqSt = E.getRealmQuestStatus(p.levelL);
      if (rqSt.totalCount > 0 && !p.fly) {
        rqCard.classList.remove("hidden");
        var rqSig = p.fami + ":" + p.levelL + ":" + rqSt.tasks.map(function (t) {
          return t.id + ":" + t.cur + ":" + (t.done ? 1 : 0) + ":" + (t.claimed ? 1 : 0) + ":" + (t.progressText || "") + ":" + (t.jumpTarget || "");
        }).join("|");
        if (rqSig !== lastRealmQuestSig) {
          lastRealmQuestSig = rqSig;
          if ($("hud-rq-title")) $("hud-rq-title").textContent = rqSt.realmName + (rqSt.allDone ? "（已圓滿）" : "（大境必做）");
          if ($("hud-rq-count")) $("hud-rq-count").textContent = rqSt.doneCount + " / " + rqSt.totalCount;
          if ($("hud-rq-list")) {
            $("hud-rq-list").innerHTML = rqSt.tasks.map(function (t) {
              var progTxt = t.done
                ? (t.target > 1 ? (" (" + t.cur + "/" + t.target + ")") : " (已達成)")
                : (t.progressText ? (" (" + t.progressText + ")") : (t.target > 1 ? (" (" + t.cur + "/" + t.target + ")") : " (進行中)"));
              var jumpHtml = "";
              if (!t.done) {
                var jTarget = t.jumpTarget || (/_exp$/.test(t.id) ? "realms" : (/_stask$/.test(t.id) ? (p.fami === 9 ? "bounties" : "sectTasks") : ""));
                var jLabel = t.jumpLabel || (jTarget === "tower" ? "挑戰試煉塔" : (jTarget === "realms" ? "前往秘境" : (jTarget === "bounties" ? "九州懸賞" : (jTarget === "sectTasks" ? "宗門任務" : ""))));
                if (jTarget && jLabel) {
                  var jStyle = jTarget === "tower"
                    ? 'border-color:rgba(246,223,135,0.75);color:var(--gold-bright);white-space:nowrap;'
                    : (jTarget === "realms"
                      ? 'border-color:rgba(104,211,145,0.6);color:#68d391;white-space:nowrap;'
                      : 'border-color:rgba(246,223,135,0.6);color:var(--gold-bright);white-space:nowrap;');
                  jumpHtml = '<button type="button" class="btn-xs" data-rq-jump="' + escHtml(jTarget) + '" style="' + jStyle + '">' + escHtml(jLabel) + "</button>";
                }
              }
              var actHtml = t.claimed
                ? '<span class="accent-jade" style="font-size:12px;white-space:nowrap;">已領賞</span>'
                : (t.done
                  ? '<button type="button" class="btn-xs" data-claim-rq="' + escHtml(t.id) + '" style="border-color:var(--gold-bright);color:var(--gold-bright);">領賞</button>'
                  : (jumpHtml || '<span class="muted" style="font-size:11.5px;white-space:nowrap;">' + escHtml(t.rewardText.split("·")[0].trim()) + "</span>"));
              return '<div class="realm-quest-row' + (t.done ? " is-done" : "") + '" title="獎勵：' + escHtml(t.rewardText) + '">' +
                '<div style="min-width:0;flex:1;"><div>' + escHtml(t.title) + ' <span class="realm-quest-meta">' + escHtml(progTxt) + "</span></div></div>" +
                actHtml +
              "</div>";
            }).join("");
          }
        }
      } else {
        rqCard.classList.add("hidden");
      }
    }

    // Self Actions status
    var actMap = {
      journey: "遊歷中", sword: "溫養本命劍", egg: "照料靈蛋", heal: "強制養傷中",
      act1: "增進感情中", act2: "雙修進行中", act3: "閒適度過", act4: "試圖逃離囚禁", act5: "教導弟子中"
    };
    $("hud-action-label").textContent = actMap[w.action.type] || "閒適";

    $("btn-act-journey").classList.toggle("active", w.action.type === "journey");
    $("btn-act-sword").classList.toggle("active", w.action.type === "sword");
    $("btn-act-egg").classList.toggle("active", w.action.type === "egg");
    $("btn-act-heal").classList.toggle("active", w.action.type === "heal");
    $("btn-act-idle").classList.toggle("active", w.action.type === "act3");

    // Self progress bar
    var progName = "遊歷進度";
    var progPct = 0;
    if (w.action.type === "journey") {
      progName = "遊歷探索進度";
      progPct = Math.min(100, Math.round((w.action.progress / w.action.maxProgress) * 100));
    } else if (w.action.type === "sword") {
      progName = "劍靈孕育進度";
      progPct = Math.min(100, Math.round((w.sword.exp / w.sword.expMax) * 100));
    } else if (w.action.type === "egg") {
      progName = "靈蛋孵化進度";
      progPct = Math.min(100, Math.round((w.egg.exp / w.egg.expMax) * 100));
    } else if (w.action.type === "heal") {
      progName = "療傷恢復進度";
      progPct = Math.min(100, Math.round((p.atk / Math.max(1, maxAtk)) * 100));
    } else {
      progName = actMap[w.action.type] || "當前進度";
      progPct = w.action.maxProgress > 0 ? Math.min(100, Math.round((w.action.progress / w.action.maxProgress) * 100)) : 0;
    }
    $("hud-self-progress-name").textContent = progName;
    $("hud-self-progress-val").textContent = progPct + "%";
    $("hud-self-progress-bar").style.width = progPct + "%";

    // Sword & Egg status pills
    var oreCollected = 0;
    for (var o = 0; o < 8; o++) { if (w.ores[o] > 0) oreCollected++; }
    if (w.sword.spiritId !== null) {
      $("hud-sword-status").textContent = "本命劍：劍靈已成 (武力×3)";
    } else if (w.sword.forged) {
      $("hud-sword-status").textContent = "本命劍：溫養 " + Math.round((w.sword.exp / w.sword.expMax) * 100) + "%";
    } else {
      $("hud-sword-status").textContent = "本命劍：靈材 " + oreCollected + "/8";
    }

    if (w.egg.petId !== null) {
      $("hud-egg-status").textContent = "靈寵：" + (w.egg.species === "dragon" ? "龍君已化形" : "鳳君已化形");
    } else if (w.egg.owned) {
      $("hud-egg-status").textContent = "靈蛋：孵化 " + Math.round((w.egg.exp / w.egg.expMax) * 100) + "%";
    } else {
      $("hud-egg-status").textContent = "靈蛋：秘境尋覓中";
    }
  }

  function renderCenterPanel() {
    var w = E.world;
    var protag = w.protagonist;
    var starred = E.getStarredPersons();
    var maxStar = (w.config && w.config.maxStarred) || 10;
    $("hud-star-count").textContent = starred.length + " / " + maxStar;

    // Imprisonment Banner (with live outside kin search status!)
    var impBanner = $("imprison-banner");
    if (w.imprisonedBy !== null) {
      var captor = E.getPerson(w.imprisonedBy);
      if (captor && captor.live && !captor.fly) {
        impBanner.classList.remove("hidden");
        var impSrchText = w.captivitySearchSummary
          ? (" 【外界尋蹤】" + w.captivitySearchSummary)
          : " 失聯數日後，你的師尊、正室、側君、徒兒與愛子將察覺異樣並主動尋蹤前來營救。";
        $("imprison-desc").textContent = "你正被獨佔欲爆棚的 " + captor.name + " 囚禁在洞府中（已受困 " + (w.imprisonedDays || 0) + " 日），無法外出遊歷。可選擇「試圖逃離」或與之雙修周旋。" + impSrchText;
      } else {
        w.imprisonedBy = null;
        if (E.resetCaptivitySearchState) E.resetCaptivitySearchState(w);
        impBanner.classList.add("hidden");
      }
    } else {
      impBanner.classList.add("hidden");
    }

    // Captive Cauldron Alert Banner (Protagonist Captured as Another's Cauldron, with live Soul-Lamp & Kin Search status!)
    var cauldBanner = $("cauldron-captive-banner");
    if (cauldBanner) {
      if (w.cauldronMasterId !== null) {
        var cMaster = E.getPerson(w.cauldronMasterId);
        if (cMaster && cMaster.live && !cMaster.fly) {
          cauldBanner.classList.remove("hidden");
          var cSt = E.getCauldronActionState ? E.getCauldronActionState() : null;
          $("cauldron-captive-stats").textContent = "受困 " + (w.cauldronCaptivityDays || 0) + " 日 · 戒心 " + Math.round(w.cauldronVigilance || 65) + "%";
          var cauldSrchText = w.captivitySearchSummary
            ? (" 【外界尋蹤】" + w.captivitySearchSummary)
            : " 【外界動態】若你有師尊、正室、側君、親傳徒兒、愛子或正式宗門靠山，失蹤數日後本命魂燈異動將引動眾人主動尋蹤攻山救你！";
          $("cauldron-captive-desc").textContent = "你正被 " + cMaster.name + "（" + E.getSectJobText(cMaster) + " · 武力 " + app.formatNum(cMaster.atk) + "）種下鎖靈紋囚作爐鼎，無法自主發起雙修，每 6 日將自動觸發強行採補長篇（38% 機率遭多人輪採）！" + (cSt && !cSt.canEscape ? ("【破陣條件】" + cSt.escapeReason + "。") : "眼下戒心已鬆，可伺機強行破陣逃離！") + cauldSrchText;
          if (cSt) {
            var bEsc = $("btn-cauld-escape");
            if (bEsc) {
              bEsc.disabled = !cSt.canEscape;
              bEsc.title = cSt.canEscape ? "瞅準禁制破綻拚死破陣逃離" : cSt.escapeReason;
              bEsc.textContent = cSt.canEscape
                ? "強行破陣逃離"
                : (cSt.escapeWaitDays > 0
                  ? ("強行破陣（待尋破綻 " + cSt.escapeWaitDays + " 日）")
                  : (cSt.vigilance >= 70 ? "強行破陣（需戒心 <70%）" : "強行破陣（氣血過虛）"));
            }
            var bEnd = $("btn-cauld-endure");
            if (bEnd) {
              bEnd.disabled = !cSt.canEndure;
              bEnd.textContent = cSt.canEndure ? "忍辱蓄勢降戒心" : ("忍辱蓄勢（冷卻 " + cSt.endureWaitDays + " 日）");
            }
            var bRan = $("btn-cauld-ransom");
            if (bRan) {
              bRan.disabled = !cSt.canRansom;
              bRan.textContent = cSt.canRansom ? "破財贖身" : ("破財贖身（冷卻 " + cSt.ransomWaitDays + " 日）");
            }
            var bRes = $("btn-cauld-rescue");
            if (bRes) {
              bRes.disabled = !cSt.canRescue;
              bRes.textContent = cSt.canRescue ? "傳訊摯愛求援" : ("傳訊求援（封鎖 " + cSt.rescueWaitDays + " 日）");
            }
          }
        } else {
          w.cauldronMasterId = null;
          cauldBanner.classList.add("hidden");
        }
      } else {
        cauldBanner.classList.add("hidden");
      }
    }

    // Urgent 30-Day NPC Rescue Alerts (cached by signature & guarded by isPointerDown so mobile taps never get swallowed mid-tick!)
    var rescueBox = $("rescue-alert-list");
    if (rescueBox) {
      var rescues = getValidActiveRescues(w);
      var rSig = rescues.map(function (r) {
        var capR = E.getPerson(r.captorId);
        return r.id + ":" + r.daysLeft + ":" + (capR ? Math.round(capR.atk) : 0);
      }).join("|") + "@" + Math.round(protag.atk);
      var staleVisibleR = (rescues.length === 0) && (!rescueBox.classList.contains("hidden") || rescueBox.innerHTML !== "");
      if (staleVisibleR || (!isPointerDown && rSig !== lastRescueSig)) {
        lastRescueSig = rSig;
        if (rescues.length > 0) {
          rescueBox.classList.remove("hidden");
          rescueBox.innerHTML = rescues.map(function (r) {
            var vic = E.getPerson(r.victimId);
            var cap = E.getPerson(r.captorId);
            if (!vic || !cap) return "";
            return '<div class="rescue-card">' +
              '<div style="flex:1;min-width:190px;">' +
                '<div><strong class="accent-red">【限時營救 · 餘 ' + r.daysLeft + ' 日】</strong>' +
                  '<span class="p-link" data-pid="' + vic.id + '">' + escHtml(vic.name) + '</span> 遭 <span class="p-link" data-pid="' + cap.id + '">' + escHtml(cap.name) + "</span> 擄走！</div>" +
                '<div class="muted" style="margin-top:3px;">' + escHtml(r.reason) + " · 敵武力 " + app.formatNum(cap.atk) + " vs 我 " + app.formatNum(protag.atk) + "（敗北將負傷甚至反遭生擒）</div>" +
              "</div>" +
              '<button type="button" class="btn btn-danger btn-sm" data-attempt-rescue="' + r.id + '">營救對策 / 破陣</button>' +
            "</div>";
          }).join("");
        } else {
          rescueBox.classList.add("hidden");
          rescueBox.innerHTML = "";
        }
      }
    }

    // Active NPC action progress strip
    var strip = $("center-act-strip");
    if (w.action.targetId !== null && (w.action.type === "act1" || w.action.type === "act2" || w.action.type === "act4" || w.action.type === "act5")) {
      var target = E.getPerson(w.action.targetId);
      if (target) {
        strip.classList.remove("hidden");
        var verb = w.action.type === "act1" ? "增進感情" : (w.action.type === "act2" ? "親密一起修煉" : (w.action.type === "act4" ? "伺機逃離囚禁" : "悉心教導"));
        var pct = Math.min(100, Math.round((w.action.progress / Math.max(1, w.action.maxProgress)) * 100));
        var pregRatePctA = Math.round(((w.worldRules && w.worldRules.pregnancyRate !== undefined) ? w.worldRules.pregnancyRate : app.PREGNANCY_CHANCE) * 100);
        $("center-act-text").textContent = "當前行動：與 " + target.name + " " + verb + (w.action.type === "act2" ? (w.action.creampie ? ("（內射模式·受方" + pregRatePctA + "%懷孕）") : "（體外斂息）") : "");
        $("center-act-pct").textContent = pct + "%";
        $("center-act-bar").style.width = pct + "%";
      } else {
        strip.classList.add("hidden");
      }
    } else {
      strip.classList.add("hidden");
    }

    // Render Starred NPC Cards (skip replacing DOM mid-click so clicks never get swallowed!)
    var listEl = $("starred-list");
    if (isPointerDown) return;
    var prevScroll = listEl.scrollTop;

    if (starred.length === 0) {
      listEl.innerHTML = '<div class="empty-state">尚未關注任何人物。<br/>請點擊上方「人物」按鈕或右側履歷中的黃色名字，開啟人物詳情並點擊「關注」。</div>';
      return;
    }

    // Pin Dao Partner, Pregnant companions, Consorts & Cauldrons to top, then filter by quick filter bar
    var filteredStarred = starred.slice().sort(function (a, b) {
      var sa = (a.partnerId === 0 ? 400 : 0) + (a.pregnant ? 250 : 0) + (a.isConsortOfProtag ? 120 : 0) + (a.isCauldron ? 95 : 0) + (a.specialType ? 80 : 0);
      var sb = (b.partnerId === 0 ? 400 : 0) + (b.pregnant ? 250 : 0) + (b.isConsortOfProtag ? 120 : 0) + (b.isCauldron ? 95 : 0) + (b.specialType ? 80 : 0);
      if (sa !== sb) return sb - sa;
      return b.love - a.love;
    }).filter(function (npc) {
      if (starFilter === "spouses") return npc.partnerId === 0 || npc.isConsortOfProtag;
      if (starFilter === "pregnant") return !!npc.pregnant || (npc.postpartumDays && npc.postpartumDays > 0);
      if (starFilter === "canDual") return w.cauldronMasterId === null && npc.live && (Boolean(npc.fly) === Boolean(w.inImmortalRealm)) && !(E.isBloodKin && E.isBloodKin(protag, npc)) && (npc.love >= E.getFeelThreshold(npc) || w.imprisonedBy === npc.id || npc.isCauldron) && npc.age >= 16;
      if (starFilter === "cauldron") return !!npc.isCauldron;
      return true;
    });

    if (filteredStarred.length === 0) {
      listEl.innerHTML = '<div class="empty-state">目前篩選條件下暫無符合的關注人物，請切換回「全部」檢視。</div>';
      return;
    }

    var curMonthIdx = w.year * 12 + w.month;
    var html = filteredStarred.map(function (npc) {
      var heart = E.getHeartStage(npc);
      var maxExp1 = E.getMaxExp1(npc);
      var exp1Pct = Math.min(100, Math.round((npc.exp1 / maxExp1) * 100));
      var eff = E.getDualEfficiency(protag, npc, w);
      var isTarget = w.action.targetId === npc.id;
      var sameRealmFocus = Boolean(npc.fly) === Boolean(w.inImmortalRealm);
      var canVisit = npc.live && sameRealmFocus && npc.lastVisitMonth !== curMonthIdx && w.imprisonedBy === null && w.cauldronMasterId === null;
      var isBloodKinFocus = !!(E.isBloodKin && E.isBloodKin(protag, npc));
      var isChildOrDisciple = !npc.isCauldron && ((npc.parents && npc.parents.indexOf(0) !== -1) || (npc.masterId === 0 && npc.levelL < protag.levelL));
      var canDualNow = w.cauldronMasterId === null && npc.live && sameRealmFocus && !isBloodKinFocus && (npc.love >= E.getFeelThreshold(npc) || w.imprisonedBy === npc.id || npc.isCauldron) && npc.age >= 16;
      var glowCls = npc.pregnant ? " glow-pregnant" : ((npc.partnerId === 0 || npc.romanceTitle || npc.love >= 100) ? " glow-destined" : "");

      var relPills = [];
      if (npc.partnerId === 0) relPills.push('<span class="rel-pill rel-pill-spouse">正室道侶</span>');
      if (npc.isConsortOfProtag) relPills.push('<span class="rel-pill rel-pill-consort">側君道伴</span>');
      if (npc.isCauldron) relPills.push('<span class="rel-pill rel-pill-cauldron">靜室爐鼎 · 順從' + Math.floor(npc.cauldronObedience || 0) + "</span>");
      if (E.isNpcAbducted(npc)) relPills.push('<span class="rel-pill rel-pill-injury">遭擄待救</span>');
      if (npc.spiritRestDays && npc.spiritRestDays > 0) relPills.push('<span class="rel-pill">靈伴休養 餘' + npc.spiritRestDays + "日</span>");
      if (npc.constitution && app.CONSTITUTIONS && app.CONSTITUTIONS[npc.constitution]) {
        relPills.push('<span class="rel-pill rel-pill-const" title="' + escHtml(app.CONSTITUTIONS[npc.constitution].desc) + '">' + escHtml(app.CONSTITUTIONS[npc.constitution].name) + "</span>");
      }
      if (protag.masterId === npc.id) relPills.push('<span class="rel-pill rel-pill-spouse">恩師</span>');
      if (npc.masterId === 0) relPills.push('<span class="rel-pill">親傳弟子</span>');
      if (npc.graduatedFromProtag) relPills.push('<span class="rel-pill">出師門徒</span>');
      if (npc.parents && npc.parents.indexOf(0) !== -1) relPills.push('<span class="rel-pill">子嗣</span>');
      if (npc.specialType === "sword") relPills.push('<span class="rel-pill">劍靈</span>');
      if (npc.specialType === "dragon") relPills.push('<span class="rel-pill">龍君</span>');
      if (npc.specialType === "phoenix") relPills.push('<span class="rel-pill">鳳君</span>');
      if (npc.tags.indexOf(30) !== -1) relPills.push('<span class="rel-pill">魂契</span>');
      if (npc.pregnant) {
        var pm = Math.min(10, Math.floor(npc.pregnant.days / 30) + 1);
        relPills.push('<span class="rel-pill rel-pill-preg">有孕 ' + pm + '/10月' + (npc.pregnant.isTwins && pm >= 5 ? " · 雙胎" : "") + "</span>");
      }
      if (npc.postpartumDays && npc.postpartumDays > 0) {
        relPills.push('<span class="rel-pill rel-pill-near">靜養餘 ' + npc.postpartumDays + " 日</span>");
      }
      var npcLoc = E.getPersonLocation(npc, w);
      var npcDays = E.getTotalDays(w);
      if (npc.blessedMarriage && E.isMarriedToOther && E.isMarriedToOther(npc)) {
        relPills.push('<span class="rel-pill">已婚故交</span>');
      }
      if (npc.live && !npc.fly) {
        if (E.isAbodePermanentResident && E.isAbodePermanentResident(npc, w)) {
          relPills.push('<span class="rel-pill rel-pill-near">洞府常駐</span>');
        } else if (E.isAbodeGuest && E.isAbodeGuest(npc, w)) {
          relPills.push('<span class="rel-pill rel-pill-near">小住餘 ' + (npc.guestUntilDay - npcDays + 1) + " 日</span>");
        } else if (npcLoc === 0) {
          relPills.push('<span class="rel-pill">合歡宗境內</span>');
        } else if (app.SECTS[npcLoc]) {
          relPills.push('<span class="rel-pill">' + escHtml(E.getLocationName(npcLoc)) + "</span>");
        }
      }
      if (npc.age < 15 && app.getAgeStageLabel) {
        relPills.push('<span class="rel-pill">' + app.getAgeStageLabel(npc.age) + "</span>");
      }
      if (npc.memoNote) relPills.push('<span class="memo-pill">' + escHtml(npc.memoNote) + "</span>");
      if (npc.romanceTitle) relPills.push('<span class="rel-pill rel-pill-spouse">' + escHtml(npc.romanceTitle) + "</span>");
      if (!npc.live) relPills.push('<span class="rel-pill" style="color:#a0aec0">已隕落</span>');
      if (npc.fly) relPills.push('<span class="rel-pill">已飛升</span>');

      return '<article class="npc-card' + (isTarget ? " active-target" : "") + (!npc.live ? " is-dead" : "") + '">' +
        '<div class="npc-card-top">' +
          '<div class="npc-avatar' + glowCls + '" data-open-person="' + npc.id + '" title="查看詳細資料">' +
            '<img src="' + app.getPortraitSrc(npc) + '" style="filter:' + app.getPortraitFilter(npc) + '" alt="' + escHtml(npc.name) + '" />' +
            (!npc.lostYang && npc.live && npc.age >= 16 ? '<span class="yang-seal">元陽</span>' : "") +
            (npc.rearVirgin && npc.live && npc.age >= 16 ? '<span class="rear-seal">處子</span>' : "") +
          "</div>" +
          '<div class="npc-info-main">' +
            '<div class="npc-name-row">' +
              '<span class="p-link" data-pid="' + npc.id + '">' + escHtml(npc.name) + "</span>" +
              roleBadgeHtml(npc.role) +
              '<span class="muted">' + npc.age + "歲</span>" +
            "</div>" +
            '<div class="npc-sub">' + escHtml(E.getSectJobText(npc)) + " · " +
              '<span style="color:' + (app.REALMS[Math.min(9, npc.levelL)] || app.REALMS[0]).color + '">' + app.getRealmText(npc.levelL, npc.levelS) + "</span>" +
            "</div>" +
            '<div class="rel-pills">' + relPills.join("") + "</div>" +
          "</div>" +
        "</div>" +

        '<div class="npc-meters">' +
          '<div class="meter-box">' +
            '<div class="meter-label"><span style="color:' + heart.color + '">好感 (' + heart.label + ')</span><strong>' + Math.floor(npc.love) + '/100</strong></div>' +
            '<div class="bar-track"><div class="bar-fill bar-pink" style="width:' + Math.floor(npc.love) + '%"></div></div>' +
          "</div>" +
          '<div class="meter-box">' +
            '<div class="meter-label"><span>獨佔欲</span><strong style="color:' + (npc.lust >= 85 ? "#fc8181" : "#f1ebe0") + '">' + Math.floor(npc.lust) + '/100</strong></div>' +
            '<div class="bar-track"><div class="bar-fill bar-crimson" style="width:' + Math.floor(npc.lust) + '%"></div></div>' +
          "</div>" +
          '<div class="meter-box" style="grid-column:1 / -1;">' +
            '<div class="meter-label"><span>精氣 ' + app.formatNum(npc.exp1) + '/' + app.formatNum(maxExp1) + '</span><span>雙修效率 ' + eff + '% · 默契 ' + (npc.sday || 0) + "</span></div>" +
            '<div class="bar-track"><div class="bar-fill bar-sky" style="width:' + exp1Pct + '%"></div></div>' +
          "</div>" +
        "</div>" +

        '<div class="npc-actions">' +
          (npc.live && !npc.fly ? (
            (E.isNpcAbducted && E.isNpcAbducted(npc)) ? (
              '<button type="button" class="btn btn-danger" data-rescue-captive="' + npc.id + '">強闖敵巢破陣營救（受困第 ' + (npc.abductedDays || 1) + ' 日）</button>' +
              '<button type="button" class="btn btn-outline" data-open-person="' + npc.id + '">查看囚禁詳情</button>'
            ) : (
              '<button type="button" class="btn btn-outline" data-npc-act="act1" data-nid="' + npc.id + '">增進感情</button>' +
              (npc.age >= 16 && !isBloodKinFocus ? '<button type="button" class="btn ' + (canDualNow ? "btn-pink" : "btn-ghost") + '" data-npc-act="intimate" data-nid="' + npc.id + '">親密雙修</button>' : "") +
              '<button type="button" class="btn btn-ghost" data-npc-act="visit" data-nid="' + npc.id + '"' + (!canVisit ? " disabled" : "") + '>' + (canVisit ? "拜訪" : (!sameRealmFocus ? "隔界難訪" : "本月已訪")) + "</button>" +
              (sameRealmFocus && (E.isProtagPrenatalEligible ? E.isProtagPrenatalEligible(npc, w) : !!npc.pregnant) ? '<button type="button" class="btn btn-pink" data-npc-act="prenatal" data-nid="' + npc.id + '">撫腹安胎</button>' : "") +
              (sameRealmFocus && (E.isProtagPostpartumEligible ? E.isProtagPostpartumEligible(npc, w) : (npc.postpartumDays > 0)) ? '<button type="button" class="btn btn-secondary" data-npc-act="postpartum" data-nid="' + npc.id + '">溫補照料</button>' : "") +
              (sameRealmFocus && isChildOrDisciple ? '<button type="button" class="btn btn-secondary" data-npc-act="act5" data-nid="' + npc.id + '">教導</button>' : "") +
              (npc.partnerId === 0 ? '<button type="button" class="btn btn-danger" data-npc-act="divorce" data-nid="' + npc.id + '">離婚</button>' : "")
            )
          ) : (npc.live && npc.fly && w.inImmortalRealm ? (
            (npc.age >= 16 && !isBloodKinFocus ? '<button type="button" class="btn btn-pink" data-npc-act="intimate" data-nid="' + npc.id + '">仙域雙修</button>' : "") +
            '<button type="button" class="btn btn-ghost" data-npc-act="visit" data-nid="' + npc.id + '"' + (!canVisit ? " disabled" : "") + '>' + (canVisit ? "仙府拜訪" : "本月已訪") + "</button>" +
            ((E.isProtagPrenatalEligible ? E.isProtagPrenatalEligible(npc, w) : !!npc.pregnant) ? '<button type="button" class="btn btn-pink" data-npc-act="prenatal" data-nid="' + npc.id + '">撫腹安胎</button>' : "") +
            ((E.isProtagPostpartumEligible ? E.isProtagPostpartumEligible(npc, w) : (npc.postpartumDays > 0)) ? '<button type="button" class="btn btn-secondary" data-npc-act="postpartum" data-nid="' + npc.id + '">溫補照料</button>' : "") +
            '<button type="button" class="btn btn-outline" data-open-person="' + npc.id + '">查看上界履歷</button>'
          ) : (
            '<button type="button" class="btn btn-outline" data-open-person="' + npc.id + '">查看生平／復活延壽</button>'
          ))) +
        "</div>" +
      "</article>";
    }).join("");

    listEl.innerHTML = html;
    listEl.scrollTop = prevScroll;
  }

  function renderLogsPanel(force) {
    var w = E.world;
    var newestId = w.logs.length > 0 ? w.logs[0].id : 0;
    if (!force && newestId === lastRenderedLogId) return;
    lastRenderedLogId = newestId;

    if (w.config.filterLogs && logFilterMode === "all") logFilterMode = "protag";
    if ($("chk-filter-logs")) $("chk-filter-logs").checked = (logFilterMode === "protag");

    var filtered = w.logs.filter(function (item) {
      if (logFilterMode === "protag") return !!item.aboutProtag && !item.isBirthday;
      if (logFilterMode === "danger") return item.highlight === "danger" || /擄走|營救|血仇|流產|滑胎|暗傷|伏擊|通緝|囚禁|爐鼎/.test(item.text || "");
      if (logFilterMode === "romance") return item.highlight === "pink" || item.highlight === "pregnant" || /雙修|道侶|側君|懷孕|麟兒|傾心|拜師|愛子|收徒/.test(item.text || "");
      return true;
    }).slice(0, 80);

    var html = filtered.map(function (item) {
      var cls = "log-entry" + (item.highlight ? " hl-" + item.highlight : "");
      return '<div class="' + cls + '"><span class="log-date">' + escHtml(item.date) + "</span>" + formatLogHtml(item.text) + "</div>";
    }).join("");

    $("log-list").innerHTML = html || '<div class="muted" style="padding:16px;text-align:center;">目前分類暫無履歷記錄</div>';
  }

  // v86: Categorized Full-Feature Hub Drawer / Directory (super clear on both mobile & desktop!)
  function openHubMenuModal() {
    var w = E.world;
    if (!w) return;
    var p = w.protagonist;
    var era = E.getEraObj ? E.getEraObj(w) : { name: "仙界安瀾", desc: "" };
    var dCfg = E.getDestinyConfig ? E.getDestinyConfig(w) : { name: "標準仙途" };
    var dots = E.getNotificationBadges ? E.getNotificationBadges() : { abode: false, gazette: false };
    var unreadSlips = E.getUnreadSlipCount ? E.getUnreadSlipCount() : 0;
    var openSectCnt = (w.sectTasks || []).filter(function (t) { return !t.done; }).length;
    var toxNow = Math.round(w.pillToxicity || 0);
    var hdNow = Math.round(w.heartDemon || 0);
    var wantNow = Math.round(w.protagWanted || 0);

    function tile(act, title, sub, groupCls, badgeHtml) {
      return '<button type="button" class="hub-tile ' + groupCls + '" data-hub-open="' + act + '">' +
        '<div class="hub-tile-head"><strong>' + escHtml(title) + '</strong>' + (badgeHtml || "") + "</div>" +
        '<div class="hub-tile-sub">' + escHtml(sub) + "</div>" +
      "</button>";
    }

    var statusBanner =
      '<div class="hub-status-strip">' +
        '<div><strong class="accent-gold">修煉手札 v93 · 第 ' + (w.reincarnation || 1) + ' 世</strong> · ' + escHtml(E.getDateStr(w)) + '</div>' +
        '<div class="muted" style="margin-top:4px;">天象：<strong>' + escHtml(era.name) + '</strong> ｜ 天命：<strong>' + escHtml(dCfg.name) + '</strong> ｜ 丹毒 <strong class="' + (toxNow >= 40 ? "accent-red" : "") + '">' + toxNow + '</strong> · 心魔 <strong class="' + (hdNow >= 55 ? "accent-red" : "") + '">' + hdNow + '</strong> · 通緝 <strong class="' + (wantNow >= 40 ? "accent-red" : "") + '">' + wantNow + '</strong></div>' +
      "</div>";

    var html = statusBanner +
      '<div class="hub-section-title hub-sec-core">修行與戰力</div>' +
      '<div class="hub-grid">' +
        tile("abode", "洞府大殿", "靈脈升級 · 煉丹煉器 · 靈泉排毒 · 爐鼎與靈伴", "hub-core", dots.abode ? '<span class="hub-pill-red">待領/收</span>' : "") +
        tile("expedition", "歷練與試煉塔", "秘境探險 · 九霄試煉塔 · 九州懸賞 · 權謀算計", "hub-core", "") +
        tile("sectTasks", "宗門堂署", "宗門任務 · 職階晉升 · 長老收徒 · 強制法旨", "hub-core", openSectCnt > 0 ? '<span class="hub-pill-gold">' + openSectCnt + ' 待辦</span>' : "") +
        tile("items", "道具與坊市", "儲物袋丹藥法寶 · 裝備穿戴 · 仙坊買賣交易", "hub-core", "") +
        (w.inImmortalRealm ? tile("immortal", "太虛仙域", "仙尊殿堂 · 破界召引摯愛 · 仙域大劫爭鋒", "hub-core", '<span class="hub-pill-gold">已飛升</span>') : "") +
      "</div>" +
      '<div class="hub-section-title hub-sec-social">人脈與紅塵</div>' +
      '<div class="hub-grid">' +
        tile("people", "天下人物名冊", "全界男修篩選 · 結識關注 · 查看靈根出身", "hub-social", "") +
        tile("slips", "紅塵傳訊玉簡", "私信往來 · 十萬火急血書營救 · 邀約幽會", "hub-social", unreadSlips > 0 ? '<span class="hub-pill-red">' + unreadSlips + ' 未讀</span>' : "") +
        tile("memories", "關係記憶冊", "雙修長篇回顧 · 生平里程碑 · 劇情 CG 鑑賞", "hub-social", "") +
      "</div>" +
      '<div class="hub-section-title hub-sec-world">九州天下</div>' +
      '<div class="hub-grid">' +
        tile("map", "九州輿圖", "十二宗門版圖 · 宗門外交 · 跨宗行商與轉宗", "hub-world", "") +
        tile("gazette", "九州修真月報", "每月大事 · 秘境奇聞 · 限時機緣與傳聞", "hub-world", dots.gazette ? '<span class="hub-pill-red">新刊</span>' : "") +
        tile("ranking", "天機榜單", "修為 · 武力 · 艷名 · 天驕與宗門勢力排行", "hub-world", "") +
      "</div>" +
      '<div class="hub-section-title hub-sec-sys">系統與存檔</div>' +
      '<div class="hub-grid">' +
        tile("config", "設定與多槽存檔", "多槽讀存 · 匯出匯入 JSON · 字體與世界規則", "hub-sys", "") +
        tile("quickSave", "一鍵即時存檔", "立即寫入目前離線存檔槽，安心退出不丟進度", "hub-sys", "") +
      "</div>";

    openSheet("仙途功能總覽（分類直達）", html, "hub", null);
  }

  // ================= MODALS: SHEET & INTIMATE & EVENT =================

  // Automatically freeze world clock while ANY overlay/sheet/intimate/choice/lightbox modal is open
  function syncUiPause() {
    var sheetOpen = $("modal-sheet") && !$("modal-sheet").classList.contains("hidden");
    var intOpen = $("modal-intimate") && !$("modal-intimate").classList.contains("hidden");
    var evOpen = $("modal-event") && !$("modal-event").classList.contains("hidden");
    var lbOpen = $("modal-lightbox") && !$("modal-lightbox").classList.contains("hidden");
    E.uiPaused = !!(sheetOpen || intOpen || evOpen || lbOpen);
    var pausePill = $("hud-ui-paused");
    if (pausePill) pausePill.classList.toggle("hidden", !(E.uiPaused || E.modalPaused || E.paused));
    syncAudioMood();
  }

  function openSheet(title, html, mode, arg) {
    currentSheetMode = mode;
    currentSheetArg = arg;
    $("modal-sheet-title").textContent = title;
    var bodyEl = $("modal-sheet-body");
    bodyEl.innerHTML = html;
    bodyEl.scrollTop = 0;
    var topBtn = $("btn-sheet-top");
    if (topBtn) topBtn.classList.add("hidden");
    $("modal-backdrop").classList.remove("hidden");
    $("modal-sheet").classList.remove("hidden");
    syncUiPause();
  }

  function closeSheet() {
    currentSheetMode = null;
    currentSheetArg = null;
    $("modal-sheet").classList.add("hidden");
    if ($("modal-intimate").classList.contains("hidden") && $("modal-event").classList.contains("hidden")) {
      $("modal-backdrop").classList.add("hidden");
    }
    syncUiPause();
  }

  function closeIntimateModal() {
    $("modal-intimate").classList.add("hidden");
    if ($("modal-sheet").classList.contains("hidden") && $("modal-event").classList.contains("hidden")) {
      $("modal-backdrop").classList.add("hidden");
    }
    syncUiPause();
  }

  function closeLightbox() {
    $("modal-lightbox").classList.add("hidden");
    syncUiPause();
  }

  function openLightbox(personId, customTitle, customMeta) {
    if (typeof personId === "string" && personId.indexOf("/") !== -1) {
      $("lightbox-img").src = personId;
      $("lightbox-img").style.filter = "none";
      $("lightbox-name").textContent = customTitle || "紅塵畫卷";
      $("lightbox-meta").textContent = customMeta || "高清立繪鑑賞";
      $("modal-lightbox").classList.remove("hidden");
      syncUiPause();
      return;
    }
    var p = E.getPerson(personId);
    if (!p) return;
    $("lightbox-img").src = app.getPortraitSrc(p);
    $("lightbox-img").style.filter = app.getPortraitFilter(p);
    $("lightbox-name").textContent = p.name + "（" + app.ROLES[p.role].name + "）";
    var statusBits = [E.getSectJobText(p), app.getRealmText(p.levelL, p.levelS)];
    statusBits.push(p.rearVirgin ? "後穴處男膜完好" : "後穴已破");
    if (p.pregnant) statusBits.push("有孕 " + Math.min(10, Math.floor(p.pregnant.days / 30) + 1) + "/10月");
    $("lightbox-meta").textContent = statusBits.join(" · ");
    $("modal-lightbox").classList.remove("hidden");
    syncUiPause();
  }

  function closeAllModals() {
    $("modal-sheet").classList.add("hidden");
    $("modal-intimate").classList.add("hidden");
    $("modal-event").classList.add("hidden");
    $("modal-lightbox").classList.add("hidden");
    $("modal-backdrop").classList.add("hidden");
    currentSheetMode = null;
    syncUiPause();
  }

  // --- 1. People Directory Modal ---
  function openPeopleModal() {
    var w = E.world;
    var all = E.getAllPersons().filter(function (p) { return !p.isProtagonist; });

    var list = all.filter(function (p) {
      if (!peopleState.showDead && !p.live) return false;
      if (peopleState.tab === "known" && !p.known) return false;
      if (peopleState.tab === "starred" && !p.starred) return false;
      if (peopleState.tab === "pregnant" && !p.pregnant) return false;
      if (peopleState.tab === "family") {
        var isFam = p.partnerId === 0 || p.isConsortOfProtag || p.masterId === 0 || w.protagonist.masterId === p.id || (p.parents && p.parents.indexOf(0) !== -1) || (w.protagonist.parents && w.protagonist.parents.indexOf(p.id) !== -1) || p.specialType;
        if (!isFam) return false;
      }
      if (peopleState.tab === "lineage") {
        var isFellow = (w.protagonist.masterId !== null && w.protagonist.masterId !== undefined && p.masterId === w.protagonist.masterId);
        var isGradMst = (w.graduatedMasterIds || []).indexOf(p.id) !== -1;
        var isLin = (w.protagonist.masterId === p.id) || (p.masterId === 0) || !!p.graduatedFromProtag || isGradMst || isFellow;
        if (!isLin) return false;
      }
      if (peopleState.tab === "bloodline") {
        var isKinTab = !!(E.isBloodKin && E.isBloodKin(w.protagonist, p));
        if (!isKinTab) return false;
      }
      if (peopleState.sect !== "all" && String(p.fami) !== peopleState.sect) return false;
      if (peopleState.role !== "all" && p.role !== peopleState.role) return false;
      if (peopleState.originTier !== "all") {
        var pOg = p.originId && app.getOriginById ? app.getOriginById(p.originId) : null;
        if (!pOg || pOg.tier !== peopleState.originTier) return false;
      }
      if (peopleState.rankFilter && peopleState.rankFilter !== "all") {
        if (p.specialType) return false;
        if (peopleState.rankFilter === "rogue") {
          if (p.fami !== 9) return false;
        } else {
          if (p.fami === 9) return false;
          var pRf = E.getSectRank ? E.getSectRank(p) : 0;
          if (peopleState.rankFilter === "group_disciple") { if (pRf > 5) return false; }
          else if (peopleState.rankFilter === "group_elder") { if (pRf < 6) return false; }
          else if (String(pRf) !== peopleState.rankFilter) return false;
        }
      }
      if (peopleState.onlyRearVirgin && (!p.rearVirgin || p.age < 16)) return false;
      if (peopleState.onlyHasYang && (p.lostYang || p.age < 16)) return false;
      if (peopleState.onlyCanDual && (!p.live || (Boolean(p.fly) !== Boolean(w.inImmortalRealm)) || p.age < 16 || p.love < E.getFeelThreshold(p) || (E.isBloodKin && E.isBloodKin(w.protagonist, p)) || (E.isNpcAbducted && E.isNpcAbducted(p)) || p.isCauldron || (E.isPostpartum && E.isPostpartum(p)))) return false;
      if (peopleState.onlyHostile && !((p.enemyIds && p.enemyIds.indexOf(0) !== -1) || p.wantedBounty > 0)) return false;
      if (peopleState.onlyCauldron && !p.isCauldron) return false;
      if (peopleState.onlyConstitution && !p.constitution) return false;
      if (peopleState.onlySpouse && !(p.partnerId === 0 || p.isConsortOfProtag)) return false;
      if (peopleState.onlyMasterDisciple) {
        var isMd = (w.protagonist.masterId === p.id) || (p.masterId === 0) || !!p.graduatedFromProtag ||
          ((w.graduatedMasterIds || []).indexOf(p.id) !== -1) ||
          (w.protagonist.masterId !== null && w.protagonist.masterId !== undefined && p.masterId === w.protagonist.masterId);
        if (!isMd) return false;
      }
      if (peopleState.onlySameSect && p.fami !== w.protagonist.fami) return false;
      if (peopleState.onlyAbducted && !(E.isNpcAbducted && E.isNpcAbducted(p))) return false;
      if (peopleState.onlyNearby && E.getPersonLocation(p, w) !== E.getPersonLocation(w.protagonist, w)) return false;
      if (peopleState.onlyProdigy && !p.isFatedProdigy) return false;
      if (peopleState.onlyHeirTalent && !p.heirTalent) return false;
      if (peopleState.onlyOfficerElig) {
        var canOff = p.live && !p.fly && !p.isCauldron && !(E.isNpcAbducted && E.isNpcAbducted(p)) &&
          !(p.enemyIds && p.enemyIds.indexOf(0) !== -1) &&
          (p.partnerId === 0 || p.isConsortOfProtag || p.masterId === 0 || p.fami === 100 || (p.love || 0) >= 70);
        if (!canOff) return false;
      }
      if (peopleState.onlyAscended && !p.fly) return false;
      if (peopleState.q && p.name.indexOf(peopleState.q) === -1) return false;
      return true;
    });

    list.sort(function (a, b) {
      var diff = 0;
      if (peopleState.sort === "level") diff = (a.levelL * 20 + a.levelS) - (b.levelL * 20 + b.levelS);
      else if (peopleState.sort === "love") diff = a.love - b.love;
      else if (peopleState.sort === "atk") diff = a.atk - b.atk;
      else if (peopleState.sort === "age") diff = a.age - b.age;
      return peopleState.desc ? -diff : diff;
    });

    var sectOptsList = app.SECT_LIST.slice();
    if (w.customSectName && app.SECTS[100]) sectOptsList.push(100);
    var sectOpts = '<option value="all">全部宗門</option>' + sectOptsList.map(function (fid) {
      return '<option value="' + fid + '"' + (peopleState.sect === String(fid) ? " selected" : "") + ">" + app.SECTS[fid].name + "</option>";
    }).join("");

    var html =
      '<div class="tab-bar">' +
        '<button type="button" class="tab-btn' + (peopleState.tab === "known" ? " active" : "") + '" data-ptab="known">已結識</button>' +
        '<button type="button" class="tab-btn' + (peopleState.tab === "all" ? " active" : "") + '" data-ptab="all">全修仙界 (' + all.length + ")</button>" +
        '<button type="button" class="tab-btn' + (peopleState.tab === "starred" ? " active" : "") + '" data-ptab="starred">已關注</button>' +
        '<button type="button" class="tab-btn' + (peopleState.tab === "pregnant" ? " active" : "") + '" data-ptab="pregnant">有孕之中</button>' +
        '<button type="button" class="tab-btn' + (peopleState.tab === "family" ? " active" : "") + '" data-ptab="family">道侶親族與靈伴</button>' +
        '<button type="button" class="tab-btn' + (peopleState.tab === "lineage" ? " active" : "") + '" data-ptab="lineage">師門與同門</button>' +
        '<button type="button" class="tab-btn' + (peopleState.tab === "bloodline" ? " active" : "") + '" data-ptab="bloodline">血脈宗族</button>' +
      "</div>" +
      '<div class="filter-toolbar">' +
        '<input type="text" id="people-search" placeholder="搜尋人物姓名..." value="' + escHtml(peopleState.q) + '" />' +
        '<select id="people-sect">' + sectOpts + "</select>" +
        '<select id="people-role">' +
          '<option value="all"' + (peopleState.role === "all" ? " selected" : "") + '>全部攻受</option>' +
          '<option value="gong"' + (peopleState.role === "gong" ? " selected" : "") + '>僅看攻</option>' +
          '<option value="shou"' + (peopleState.role === "shou" ? " selected" : "") + '>僅看受</option>' +
          '<option value="hu"' + (peopleState.role === "hu" ? " selected" : "") + '>僅看互攻</option>' +
        "</select>" +
        '<select id="people-origin-tier">' +
          '<option value="all"' + (peopleState.originTier === "all" ? " selected" : "") + '>全部出身檔次</option>' +
          '<option value="good"' + (peopleState.originTier === "good" ? " selected" : "") + '>上等吉命出身</option>' +
          '<option value="medium"' + (peopleState.originTier === "medium" ? " selected" : "") + '>中等凡命出身</option>' +
          '<option value="poor"' + (peopleState.originTier === "poor" ? " selected" : "") + '>下等寒微出身</option>' +
        "</select>" +
        '<select id="people-rank">' +
          '<option value="all"' + (peopleState.rankFilter === "all" ? " selected" : "") + '>全部宗門位階</option>' +
          '<option value="group_disciple"' + (peopleState.rankFilter === "group_disciple" ? " selected" : "") + '>弟子與接班人 (1-6階)</option>' +
          '<option value="group_elder"' + (peopleState.rankFilter === "group_elder" ? " selected" : "") + '>管理與戰力高層 (7-12階)</option>' +
          '<option value="rogue"' + (peopleState.rankFilter === "rogue" ? " selected" : "") + '>自由散修</option>' +
          (app.SECT_RANKS || []).map(function (rk) {
            return '<option value="' + rk.rank + '"' + (peopleState.rankFilter === String(rk.rank) ? " selected" : "") + '>第' + (rk.rank + 1) + '階 · ' + escHtml(rk.name) + "</option>";
          }).join("") +
        "</select>" +
        '<select id="people-sort">' +
          '<option value="level"' + (peopleState.sort === "level" ? " selected" : "") + '>按境界</option>' +
          '<option value="love"' + (peopleState.sort === "love" ? " selected" : "") + '>按好感</option>' +
          '<option value="atk"' + (peopleState.sort === "atk" ? " selected" : "") + '>按武力</option>' +
          '<option value="age"' + (peopleState.sort === "age" ? " selected" : "") + '>按年齡</option>' +
        "</select>" +
        '<button type="button" id="people-order" class="btn btn-outline btn-sm">' + (peopleState.desc ? "倒序" : "正序") + "</button>" +
        '<button type="button" id="people-dead" class="btn btn-ghost btn-sm">' + (peopleState.showDead ? "顯示亡者" : "隱藏亡者") + "</button>" +
      "</div>" +
      '<div class="filter-chips-row">' +
        '<button type="button" class="filter-chip' + (peopleState.onlyRearVirgin ? " active" : "") + '" data-pchip="onlyRearVirgin">僅看處子（後穴未破）</button>' +
        '<button type="button" class="filter-chip' + (peopleState.onlyHasYang ? " active" : "") + '" data-pchip="onlyHasYang">僅看元陽未失</button>' +
        '<button type="button" class="filter-chip' + (peopleState.onlyCanDual ? " active" : "") + '" data-pchip="onlyCanDual">僅看紅心可雙修</button>' +
        '<button type="button" class="filter-chip' + (peopleState.onlyHostile ? " active" : "") + '" data-pchip="onlyHostile">僅看仇敵／通緝魔修</button>' +
        '<button type="button" class="filter-chip' + (peopleState.onlyCauldron ? " active" : "") + '" data-pchip="onlyCauldron">僅看靜室爐鼎</button>' +
        '<button type="button" class="filter-chip' + (peopleState.onlyConstitution ? " active" : "") + '" data-pchip="onlyConstitution">僅看先天靈體</button>' +
        '<button type="button" class="filter-chip' + (peopleState.onlySpouse ? " active" : "") + '" data-pchip="onlySpouse">僅看道侶／側君</button>' +
        '<button type="button" class="filter-chip' + (peopleState.onlyMasterDisciple ? " active" : "") + '" data-pchip="onlyMasterDisciple">僅看師徒／同門</button>' +
        '<button type="button" class="filter-chip' + (peopleState.onlySameSect ? " active" : "") + '" data-pchip="onlySameSect">僅看同宗</button>' +
        '<button type="button" class="filter-chip' + (peopleState.onlyAbducted ? " active" : "") + '" data-pchip="onlyAbducted">僅看遭擄待救</button>' +
        '<button type="button" class="filter-chip' + (peopleState.onlyNearby ? " active" : "") + '" data-pchip="onlyNearby">僅看同地修士</button>' +
        '<button type="button" class="filter-chip' + (peopleState.onlyProdigy ? " active" : "") + '" data-pchip="onlyProdigy">僅看氣運之子</button>' +
        '<button type="button" class="filter-chip' + (peopleState.onlyHeirTalent ? " active" : "") + '" data-pchip="onlyHeirTalent">僅看天賦愛子</button>' +
        '<button type="button" class="filter-chip' + (peopleState.onlyOfficerElig ? " active" : "") + '" data-pchip="onlyOfficerElig">僅看可授職心腹</button>' +
        '<button type="button" class="filter-chip' + (peopleState.onlyAscended ? " active" : "") + '" data-pchip="onlyAscended">僅看已飛升仙人</button>' +
        '<button type="button" id="btn-reset-pfilters" class="btn btn-ghost btn-xs" style="margin-left:4px;">一鍵重置篩選</button>' +
        '<span class="muted" style="margin-left:auto;align-self:center;">符合條件：' + list.length + " 人</span>" +
      "</div>" +
      (peopleState.tab === "bloodline" && E.getBloodlineTreeData ? (function () {
        var tree = E.getBloodlineTreeData(w);
        var ancHtml = tree.ancestors.length > 0
          ? tree.ancestors.map(function (a) {
              return '<span class="mini-pill" style="border-color:rgba(246,223,135,0.5);color:#F6DF87;">' + escHtml(a.title || "先祖") + " · " + escHtml(a.name) + (a.ascended ? "（飛升）" : "") + "</span>";
            }).join("")
          : '<span class="muted" style="font-size:12px;">開山首代 · 尚無前代祖碑（開枝散葉後可於家族祠堂承繼香火）</span>';
        var spHtml = tree.spouses.length > 0
          ? tree.spouses.map(function (s) {
              return '<button type="button" class="btn btn-ghost btn-xs" data-open-person="' + s.id + '">' +
                escHtml(s.name) + "（" + (s.partnerId === 0 ? "正室" : "側君") + (!s.live ? " · 已逝" : "") + "）</button>";
            }).join("")
          : '<span class="muted" style="font-size:12px;">尚無結緣正室或側君</span>';
        var chHtml = tree.children.length > 0
          ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;margin-top:6px;">' + tree.children.map(function (node) {
              var c = node.person;
              var sp = node.spouse;
              var tBadge = (c.heirTalent && app.HEIR_TALENTS && app.HEIR_TALENTS[c.heirTalent])
                ? (' <span class="rel-pill rel-pill-const">' + escHtml(app.HEIR_TALENTS[c.heirTalent].name) + "</span>") : "";
              var gcHtml = node.offspring.length > 0
                ? '<div style="margin-top:5px;padding-top:5px;border-top:1px dashed var(--border-subtle);font-size:12px;">' +
                    '<span class="muted">孫輩：</span>' + node.offspring.map(function (gc) {
                      return '<span class="p-link" data-open-person="' + gc.id + '" style="margin-right:6px;">' + escHtml(gc.name) + "（" + escHtml(app.getRealmText(gc.levelL, gc.levelS)) + "）</span>";
                    }).join("") +
                  "</div>"
                : "";
              return '<div style="padding:7px 9px;border:1px solid var(--border-subtle);border-radius:8px;background:rgba(255,255,255,0.02);">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;flex-wrap:wrap;">' +
                  '<strong class="p-link" data-open-person="' + c.id + '">' + escHtml(c.name) + "</strong>" +
                  '<span class="muted" style="font-size:11.5px;">' + escHtml(app.getRealmText(c.levelL, c.levelS)) + (!c.live ? " · 已隕" : "") + "</span>" +
                "</div>" +
                '<div style="margin-top:3px;font-size:12px;">' + tBadge + (sp ? (' <span class="muted">道侶：</span><span class="p-link" data-open-person="' + sp.id + '">' + escHtml(sp.name) + "</span>") : '<span class="muted">未婚</span>') + "</div>" +
                gcHtml +
              "</div>";
            }).join("") + "</div>"
          : '<div class="muted" style="font-size:12px;margin-top:4px;">膝下尚未誕育血脈子嗣。</div>';
        return '<div id="bloodline-tree-card" class="stat-card" style="margin-bottom:12px;border-left:3px solid #F6DF87;">' +
          '<div class="stat-row" style="margin-bottom:8px;"><strong class="accent-gold">多世代家族血脈族譜樹（第 ' + tree.generation + ' 代宗脈）</strong>' +
            '<span class="abode-lv-badge">先祖 ' + tree.ancestors.length + ' · 伴侶 ' + tree.spouses.length + ' · 子嗣 ' + tree.children.length + ' · 孫輩 ' + tree.grandchildrenCount + '</span></div>' +
          '<div style="margin-bottom:6px;"><span class="muted" style="font-size:12px;margin-right:6px;">【第一代 · 歷代先祖】</span>' + ancHtml + "</div>" +
          '<div style="margin-bottom:6px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;"><span class="muted" style="font-size:12px;">【當代家主】</span>' +
            '<span class="mini-pill" style="border-color:rgba(246,135,179,0.55);">' + escHtml(tree.protag.name) + "（" + escHtml(app.getRealmText(tree.protag.levelL, tree.protag.levelS)) + "）</span>" +
            '<span class="muted" style="font-size:12px;">× 伴侶：</span>' + spHtml + "</div>" +
          '<div><span class="muted" style="font-size:12px;">【後世枝葉 · 親生愛子與孫輩】</span>' + chHtml + "</div>" +
        "</div>";
      })() : "") +
      '<div class="people-grid">' +
      (list.length === 0 ? '<div class="empty-state">查無符合條件的人物</div>' : list.map(function (p) {
        var isFoe = (p.enemyIds && p.enemyIds.indexOf(0) !== -1);
        var isWanted = p.wantedBounty > 0;
        var atAbode = (E.isAbodePermanentResident && E.isAbodePermanentResident(p, w)) || (E.isAbodeGuest && E.isAbodeGuest(p, w));
        return '<div class="person-row-card" data-open-person="' + p.id + '">' +
          '<img src="' + app.getPortraitSrc(p) + '" style="filter:' + app.getPortraitFilter(p) + '" alt="' + escHtml(p.name) + '" />' +
          '<div style="flex:1;min-width:0;">' +
            '<div class="npc-name-row"><strong>' + escHtml(p.name) + "</strong> " + roleBadgeHtml(p.role) +
              (p.partnerId === 0 ? ' <span class="rel-pill rel-pill-spouse">正室</span>' : "") +
              (p.isConsortOfProtag ? ' <span class="rel-pill rel-pill-consort">側君</span>' : "") +
              (w.protagonist.masterId === p.id ? ' <span class="rel-pill rel-pill-spouse">恩師</span>' : "") +
              (p.masterId === 0 ? ' <span class="rel-pill">弟子</span>' : "") +
              (p.graduatedFromProtag ? ' <span class="rel-pill">出師門徒</span>' : "") +
              (p.isCauldron ? ' <span class="rel-pill rel-pill-cauldron">靈鼎</span>' : "") +
              (p.originId ? " " + originBadgeHtml(p.originId, true) : "") +
              (p.constitution && app.CONSTITUTIONS && app.CONSTITUTIONS[p.constitution] ? ' <span class="rel-pill rel-pill-const">' + escHtml(app.CONSTITUTIONS[p.constitution].name) + "</span>" : "") +
              (isWanted ? ' <span class="rel-pill rel-pill-hostile">通緝 ' + p.wantedBounty + '</span>' : "") +
              (isFoe ? ' <span class="rel-pill rel-pill-hostile">宿敵</span>' : "") +
              (p.pregnant ? ' <span class="rel-pill rel-pill-preg">有孕</span>' : "") +
              (p.rearVirgin && p.age >= 16 ? ' <span class="rel-pill">處子</span>' : "") +
              (p.isFatedProdigy ? ' <span class="rel-pill rel-pill-spouse">氣運之子</span>' : "") +
              (p.heirTalent && app.HEIR_TALENTS && app.HEIR_TALENTS[p.heirTalent] ? ' <span class="rel-pill rel-pill-const">' + escHtml(app.HEIR_TALENTS[p.heirTalent].name) + "</span>" : "") +
              (p.fly ? ' <span class="rel-pill rel-pill-const">已飛升</span>' : "") +
              (atAbode && p.known ? ' <span class="rel-pill rel-pill-near">身處洞府</span>' : "") +
              (!p.live ? ' <span class="muted">已隕落</span>' : "") +
            "</div>" +
            '<div class="npc-sub">' + escHtml(E.getSectJobText(p)) +
              (p.fami !== 9 && !p.specialType && E.getSectRank ? (' <span class="muted">（第' + (E.getSectRank(p) + 1) + '階' + (E.getSectRank(p) === 11 ? ' · 閉死關' : '') + '）</span>') : "") +
              " · " + app.getRealmText(p.levelL, p.levelS) + "</div>" +
            '<div class="muted">好感 ' + Math.floor(p.love) + " · 武力 " + app.formatNum(p.atk) + (!p.lostYang && p.age >= 16 ? " · 元陽未失" : "") + "</div>" +
          "</div>" +
          (p.known
            ? '<button type="button" class="btn-quick-star' + (p.starred ? " starred" : "") + '" data-quick-star="' + p.id + '">' + (p.starred ? "已關注" : "+關注") + "</button>"
            : '<span class="muted" style="font-size:11px;padding:3px 7px;border:1px solid var(--border-subtle);border-radius:4px;flex-shrink:0;">未結識</span>') +
        "</div>";
      }).join("")) +
      "</div>";

    openSheet("修仙界人物總覽", html, "people");
  }

  // --- 2. Person Detail Profile Modal ---
  function openPersonModal(personId) {
    var w = E.world;
    var p = E.getPerson(personId);
    if (!p) return;

    var maxAge = E.getMaxAge(p);
    var maxAtk = E.getMaxAtk(p, w);
    var heart = E.getHeartStage(p);

    var statusText = (!p.live ? '<span class="accent-red">已隕落</span>'
      : (p.fly ? '<span class="accent-gold">已飛升上界</span>' : '<span class="accent-jade">在世修行</span>')) +
      (p.immortalRankTitle ? (' <span class="rel-pill rel-pill-spouse">' + escHtml(p.immortalRankTitle) + "</span>") : "") +
      (p.tribulationCleared ? (' <span class="rel-pill rel-pill-spouse">同心共劫 · ' + escHtml(p.tribulationTitle || "生死同契") + "</span>") : "") +
      (p.heirTalent && app.HEIR_TALENTS && app.HEIR_TALENTS[p.heirTalent]
        ? (' <span class="rel-pill rel-pill-const" style="border-color:' + app.HEIR_TALENTS[p.heirTalent].color + ';color:' + app.HEIR_TALENTS[p.heirTalent].color + ';">血脈天賦 · ' + escHtml(app.HEIR_TALENTS[p.heirTalent].name) + "</span>") : "") +
      ((p.heirTourneyWins || 0) > 0 ? (' <span class="rel-pill rel-pill-spouse">青年大比奪魁 ×' + p.heirTourneyWins + "</span>") : "");

    var pregHtml = "";
    if (p.pregnant) {
      var pm = Math.min(10, Math.floor(p.pregnant.days / 30) + 1);
      var fLink = '<span class="p-link" data-pid="' + p.pregnant.fatherId + '">' + escHtml(p.pregnant.fatherName) + "</span>";
      pregHtml = '<div class="preg-banner" style="margin-top:8px;"><strong>身懷有孕（' + pm + ' / 10 月）</strong> · 胎兒生父：' + fLink + "</div>";
    }

    var tagsHtml = (p.tags && p.tags.length > 0) ? p.tags.map(function (tid) {
      var t = app.TAGS[tid];
      if (!t) return "";
      return '<span class="tag-chip" style="color:' + t.color + '" title="' + escHtml(t.desc) + '">' + t.name + "（" + escHtml(t.desc) + "）</span>";
    }).join("") : '<span class="muted">無特殊特質</span>';

    function linkList(ids) {
      if (!ids || ids.length === 0) return '<span class="muted">無</span>';
      return ids.map(function (id) {
        var obj = E.getPerson(id);
        return obj ? '<span class="p-link" data-pid="' + obj.id + '">' + escHtml(obj.name) + "</span>" : "";
      }).filter(Boolean).join("、") || '<span class="muted">無</span>';
    }

    var partnerHtml = p.partnerId !== null ? linkList([p.partnerId]) : '<span class="muted">無</span>';
    var consortsHtml = p.isProtagonist
      ? linkList(p.concubineIds || [])
      : (p.isConsortOfProtag ? '<span class="rel-pill rel-pill-consort">主角之側君道伴</span>' : '<span class="muted">無</span>');
    var masterHtml = p.masterId !== null ? linkList([p.masterId]) : '<span class="muted">無</span>';
    var parentsHtml = linkList(p.parents);
    var activeDiscObjsP = E.getActiveDisciples ? E.getActiveDisciples(p, w) : [];
    var disciplesHtml = activeDiscObjsP.length > 0 ? linkList(activeDiscObjsP.map(function (d) { return d.id; })) : linkList(p.discipleIds);
    var fellowObjsP = E.getMasterFellowDisciples ? E.getMasterFellowDisciples(p, w) : [];
    var fellowsHtml = fellowObjsP.length > 0 ? linkList(fellowObjsP.map(function (d) { return d.id; })) : '<span class="muted">無</span>';
    var childrenHtml = linkList(p.childrenIds);
    var enemiesHtml = linkList(p.enemyIds);

    var curLoc = E.getPersonLocation(p, w);
    var curDaysTotal = E.getTotalDays(w);
    var isPermRes = !p.isProtagonist && E.isAbodePermanentResident && E.isAbodePermanentResident(p, w);
    var isGuestRes = !p.isProtagonist && E.isAbodeGuest && E.isAbodeGuest(p, w);
    var guestDaysLeft = isGuestRes ? (p.guestUntilDay - curDaysTotal + 1) : 0;
    var isAbd = !p.isProtagonist && !!(E.isNpcAbducted && E.isNpcAbducted(p));
    var isBloodKinP = !p.isProtagonist && !!(E.isBloodKin && E.isBloodKin(w.protagonist, p));
    var locText = isAbd
      ? "遭強敵擄走囚禁（密室受困中）"
      : (p.fly
        ? "太虛仙域（已飛升）"
        : (isPermRes
          ? "主角洞府 · 常駐"
          : (isGuestRes ? ("主角洞府 · 受邀小住（餘 " + guestDaysLeft + " 日）") : E.getLocationName(curLoc))));
    var isFoeOfProtag = !p.isProtagonist && ((p.enemyIds && p.enemyIds.indexOf(0) !== -1) || (w.protagonist.enemyIds && w.protagonist.enemyIds.indexOf(p.id) !== -1));
    var isWantedDemon = !p.isProtagonist && p.wantedBounty > 0;

    var equipHtml = app.EQUIP_SLOTS.map(function (sl) {
      var eq = p.equipped ? p.equipped[sl.id] : null;
      if (!eq) {
        return '<div class="equip-slot-card"><div class="muted">' + sl.name + '</div><div>空缺</div></div>';
      }
      var gr = app.EQUIP_GRADES[eq.grade] || app.EQUIP_GRADES[0];
      var ef = app.EFFECT_LABELS[eq.effectType];
      var effVal = E.getEquipEffectiveVal ? E.getEquipEffectiveVal(eq) : eq.value;
      var refTag = eq.refineLv ? (" +" + eq.refineLv) : "";
      return '<div class="equip-slot-card">' +
        '<div class="muted">' + sl.name + ' · <span style="color:' + gr.color + '">' + gr.name + "</span></div>" +
        '<div style="font-weight:700;color:' + gr.color + '">' + escHtml(eq.name) + refTag + "</div>" +
        '<div class="muted">' + (ef ? ef.name + " +" + effVal + ef.suffix : "") + "</div>" +
        (p.isProtagonist ? '<button type="button" class="btn-xs" style="margin-top:4px;" data-unequip="' + sl.id + '">卸除</button>' : "") +
      "</div>";
    }).join("");

    var actionsBar = "";
    var extraMetaHtml = "";
    if (!p.isProtagonist) {
      if (!p.known && w.imprisonedBy !== p.id) {
        var isHighTier = p.job >= 3 || p.levelL > w.protagonist.levelL + 2;
        actionsBar = '<div class="stranger-banner">' +
          (isHighTier
            ? '<strong>【素昧平生 · 境界懸殊】</strong>對方乃高階大能或宗門魁首，以你目前境界難以輕易結識。無法直接關注、拜訪、送禮或雙修。<br/>建議提升修為、參與宗門大比奪魁，或前往頂部「<strong>歷練</strong>」探索高階秘境尋覓結緣奇機！'
            : '<strong>【素昧平生 · 尚未結識】</strong>你與此人尚無相逢之緣，無法直接關注、拜訪、送禮或增進感情。<br/>請透過「<strong>遊歷</strong>」或前往頂部「<strong>歷練 → 五大秘境</strong>」探索結識對方！') +
        "</div>";
      } else {
        var canPropose = p.live && !p.fly && p.age >= 16 && p.partnerId === null && w.protagonist.partnerId === null && p.love >= 85 && !p.isCauldron && !isAbd && !isBloodKinP;
        var canConsort = p.live && !p.fly && p.age >= 16 && p.partnerId === null && !p.isConsortOfProtag && p.love >= 75 && !p.isCauldron && !isAbd && !isBloodKinP;
        var isAdultChildP = p.live && !p.fly && p.age >= 16 && !p.isCauldron && !isAbd && p.parents && p.parents.indexOf(0) !== -1;
        var canMatchmake = isAdultChildP && p.partnerId === null;
        var canAwakenHeir = isAdultChildP && !p.heirTalent;
        var canHeirTourney = isAdultChildP && !E.isPostpartum(p);
        var canHeirHomecoming = isAdultChildP && p.partnerId !== null && p.partnerId !== 0;
        var canInviteAbode = p.live && !p.fly && p.age >= 16 && !isPermRes && !isGuestRes && !p.isCauldron && !isAbd && !(E.isMarriedToOther && E.isMarriedToOther(p)) && !isFoeOfProtag;
        var canSpar = p.live && !p.fly && p.age >= 16 && !p.isCauldron && !isAbd && !isFoeOfProtag;
        var canReqIntro = p.live && !p.fly && p.age >= 16 && !p.specialType && !p.isCauldron && !isAbd && !isFoeOfProtag && p.love >= 75;
        var recElig = E.canRecruitDisciple ? E.canRecruitDisciple(p, w) : { ok: false };
        var canRecruit = !!(recElig && recElig.ok);
        var appElig = E.canApprenticeTarget ? E.canApprenticeTarget(p, w) : { ok: false };
        var canApprentice = !!(appElig && appElig.ok);
        var appBd = (canApprentice && E.getApprenticeBreakdown) ? E.getApprenticeBreakdown(p, w) : { chance: 0, notes: [] };
        var appPct = Math.round((appBd.chance || 0) * 100);
        var appTitleTip = appBd.notes && appBd.notes.length ? ("基礎評估：" + appBd.notes.join(" · ")) : "";
        var isProtagMaster = p.live && !p.fly && !isAbd && w.protagonist.masterId === p.id;
        var isProtagDisciple = p.live && !p.fly && !isAbd && !p.isCauldron && p.masterId === 0;
        var atkLabel = isWantedDemon ? ("誅魔領賞 (" + p.wantedBounty + "靈石)") : (isFoeOfProtag ? "血仇襲擊" : "襲擊奪寶");
        var ppWaitLeft = (p.postpartumDays > 0 && p.lastPostpartumCareDay) ? Math.max(0, (p.lastPostpartumCareDay + 5) - curDaysTotal) : 0;
        var ppKindLbl = p.postpartumKind === "miscarriage" ? "小產" : "產後";
        var canReqCharm = !isAbd && !p.isCauldron && !isFoeOfProtag && (isProtagMaster || (p.partnerId === 0 && w.protagonist.partnerId === p.id)) &&
          (p.levelL > w.protagonist.levelL || E.getMaxAtk(p, w) >= E.getMaxAtk(w.protagonist, w) * 1.35) &&
          !(w.guardianCharm && w.guardianCharm.uses > 0 && (w.guardianCharm.powerAtk || 0) >= Math.max(p.atk || 100, Math.round(E.getMaxAtk(p, w) * 0.95)));
        var isProtagPeakB = (w.protagonist.levelL === 0 && w.protagonist.levelS >= 9) || (w.protagonist.levelL > 0 && w.protagonist.levelS >= 3);
        var canReqGuidance = !isAbd && !p.isCauldron && !isFoeOfProtag && !E.isPostpartum(p) &&
          !w.inImmortalRealm && !w.protagonist.fly && w.protagonist.levelL < 9 && isProtagPeakB &&
          w.bottleneckGuidedRealm !== w.protagonist.levelL &&
          (isProtagMaster || (p.partnerId === 0 && w.protagonist.partnerId === p.id));
        var statusActHtml = "";
        if (p.live && !p.fly && w.inImmortalRealm) {
          statusActHtml = '<div class="act-group-row"><span class="mini-pill" style="border-color:rgba(148,163,184,0.45);color:#cbd5e1;">尚留凡間九州 · 仙凡隔界（可赴太虛仙域破界召引有緣摯愛／真靈飛升）</span>' +
            (p.partnerId === 0 ? '<button type="button" class="btn btn-danger" data-npc-act="divorce" data-nid="' + p.id + '">解除凡塵婚契</button>' : "") + "</div>";
        } else if (p.live && !p.fly) {
          var grpRomance = [
            p.age >= 16 && !isAbd && !isBloodKinP ? '<button type="button" class="btn btn-pink" data-npc-act="intimate" data-nid="' + p.id + '">親密雙修 / 多人共修</button>' : "",
            !isAbd ? '<button type="button" class="btn btn-outline" data-open-gift="' + p.id + '">送禮</button>' : "",
            !isAbd ? '<button type="button" class="btn btn-outline" data-npc-act="visit" data-nid="' + p.id + '">拜訪</button>' : "",
            canInviteAbode ? '<button type="button" class="btn btn-secondary" data-invite-abode="' + p.id + '">邀至洞府小住</button>' : "",
            !isAbd && p.age >= 16 && !isBloodKinP && !p.isCauldron && !E.isMarriedToOther(p) && !p.blessedMarriage && !(p.enemyIds && p.enemyIds.indexOf(0) !== -1) && (p.partnerId === 0 || p.isConsortOfProtag || p.love >= 55) ? '<button type="button" class="btn btn-outline" data-travel-comp="' + p.id + '">攜手同遊名山</button>' : "",
            E.canTriggerPartnerTribulation && E.canTriggerPartnerTribulation(p, w) ? '<button type="button" class="btn btn-pink" data-partner-trib="' + p.id + '">共渡情劫心魔支線</button>' : "",
            (E.isProtagPrenatalEligible ? E.isProtagPrenatalEligible(p, w) : (p.pregnant && !isAbd)) ? '<button type="button" class="btn btn-pink" data-npc-act="prenatal" data-nid="' + p.id + '">撫腹安胎</button><button type="button" class="btn btn-outline" data-prenatal-story="' + p.id + '">溫情伴孕小傳</button>' : "",
            (E.isProtagPostpartumEligible ? E.isProtagPostpartumEligible(p, w) : (p.postpartumDays > 0 && !isAbd)) ? '<button type="button" class="btn btn-secondary" data-npc-act="postpartum" data-nid="' + p.id + '"' + (ppWaitLeft > 0 ? " disabled" : "") + '>' + (ppWaitLeft > 0 ? (ppKindLbl + "溫補（冷卻 " + ppWaitLeft + " 日）") : (ppKindLbl + "溫補照料")) + "</button>" : "",
            canPropose ? '<button type="button" class="btn btn-gold" data-propose-npc="' + p.id + '">' + (p.isConsortOfProtag ? "扶正為正室道侶" : "主動求婚結契") + "</button>" : "",
            p.partnerId === 0 && w.protagonist.partnerId === p.id && w.weddingCeremonyDoneForId !== p.id ? '<button type="button" class="btn btn-pink" data-wedding-ceremony="' + p.id + '">籌辦本命道侶合籍大典</button>' : "",
            canConsort ? '<button type="button" class="btn btn-secondary" data-bestow-consort="' + p.id + '">冊封側君道伴</button>' : "",
            p.isConsortOfProtag ? '<button type="button" class="btn btn-ghost" data-revoke-consort="' + p.id + '">解除側君名分</button>' : ""
          ].filter(Boolean).join("");
          var grpAdvance = [
            canReqGuidance ? '<button type="button" class="btn btn-gold" data-req-guidance="' + p.id + '">懇請護關點化瓶頸（本境限定 · 破境+' + (p.levelL > w.protagonist.levelL ? 10 : 6) + '%）</button>' : "",
            canReqCharm ? '<button type="button" class="btn btn-gold" data-req-charm="' + p.id + '">懇請重凝護身玉符（好感≥75 · 每年）</button>' : "",
            canApprentice ? '<button type="button" class="btn btn-gold" data-apprentice="' + p.id + '" title="' + escHtml(appTitleTip) + '">行禮拜師求藝（基礎 ' + appPct + '%）</button>' : "",
            canRecruit ? '<button type="button" class="btn btn-gold" data-recruit-disciple="' + p.id + '">收為親傳弟子</button>' : "",
            canReqIntro ? '<button type="button" class="btn btn-secondary" data-req-intro="' + p.id + '">請他引薦同門</button>' : "",
            canMatchmake ? '<button type="button" class="btn btn-gold" data-open-matchmake="' + p.id + '">為愛子撮合道侶</button>' : "",
            canAwakenHeir ? '<button type="button" class="btn btn-gold" data-awaken-heir="' + p.id + '">覺醒愛子血脈天賦 (500石+2魂石)</button>' : "",
            canHeirTourney ? '<button type="button" class="btn btn-outline" data-heir-tourney="' + p.id + '"' + (w.lastHeirTourneyYear === w.year ? " disabled" : "") + '>' + (w.lastHeirTourneyYear === w.year ? "今年青年大比已畢" : "報名九州青年大比 (300石)") + "</button>" : "",
            canHeirHomecoming ? '<button type="button" class="btn btn-pink" data-heir-homecoming="' + p.id + '"' + (w.lastHeirHomecomingYear === w.year ? " disabled" : "") + '>' + (w.lastHeirHomecomingYear === w.year ? "今年已攜侶歸寧" : "邀愛子攜侶歸寧團圓") + "</button>" : "",
            !isAbd ? '<button type="button" class="btn btn-secondary" data-extend-life="' + p.id + '">賜仙靈延壽丹 +100年 (持' + w.dans[13] + ')</button>' : ""
          ].filter(Boolean).join("");
          var grpCombat = [
            canSpar ? '<button type="button" class="btn btn-outline" data-npc-act="spar" data-nid="' + p.id + '">友好切磋</button>' : "",
            !isAbd ? '<button type="button" class="btn btn-outline" data-start-duel="' + p.id + '">三回合策略鬥法</button>' : "",
            p.isFatedProdigy && !isAbd && !p.isCauldron ? '<button type="button" class="btn btn-gold" data-prodigy-act="' + p.id + ':befriend">天驕論道</button><button type="button" class="btn btn-danger" data-prodigy-act="' + p.id + ':snatch">截胡氣運機緣</button>' : "",
            !isAbd && isFoeOfProtag && !p.isCauldron ? '<button type="button" class="btn btn-pink" data-ally-strike="' + p.id + '">請親友代擊宿敵（每季）</button>' : "",
            !isAbd ? '<button type="button" class="btn btn-danger" data-npc-act="attack" data-nid="' + p.id + '">' + atkLabel + "</button>" : ""
          ].filter(Boolean).join("");
          statusActHtml =
            (grpRomance ? '<div class="act-group-box"><div class="act-group-lbl lbl-pink">情緣與日常</div><div class="act-group-row">' + grpRomance + "</div></div>" : "") +
            (grpAdvance ? '<div class="act-group-box"><div class="act-group-lbl lbl-gold">師門 · 護身 · 進階</div><div class="act-group-row">' + grpAdvance + "</div></div>" : "") +
            (grpCombat ? '<div class="act-group-box"><div class="act-group-lbl lbl-red">切磋與爭鋒</div><div class="act-group-row">' + grpCombat + "</div></div>" : "");
        } else if (p.live && p.fly) {
          var canImmRecDual = w.inImmortalRealm && p.age >= 16 && !isBloodKinP && !E.isMarriedToOther(p) && !p.blessedMarriage && !(p.enemyIds && p.enemyIds.indexOf(0) !== -1);
          statusActHtml = '<div class="act-group-box"><div class="act-group-lbl lbl-gold">太虛仙域互動</div><div class="act-group-row"><span class="mini-pill" style="border-color:rgba(246,223,135,0.5);color:#f6df87;">已破界飛升 · 太虛仙域真仙</span>' +
            (w.inImmortalRealm ? '<button type="button" class="btn btn-outline" data-open-gift="' + p.id + '">贈送仙禮</button>' : "") +
            (w.inImmortalRealm ? '<button type="button" class="btn btn-outline" data-npc-act="visit" data-nid="' + p.id + '">仙府拜訪</button>' : "") +
            (w.inImmortalRealm && p.age >= 16 && !isFoeOfProtag ? '<button type="button" class="btn btn-outline" data-npc-act="spar" data-nid="' + p.id + '">仙域切磋</button>' : "") +
            (canImmRecDual ? '<button type="button" class="btn btn-pink" data-npc-act="intimate" data-nid="' + p.id + '">仙域重逢雙修</button>' : "") +
            (w.inImmortalRealm && (E.isProtagPrenatalEligible ? E.isProtagPrenatalEligible(p, w) : !!p.pregnant) ? '<button type="button" class="btn btn-pink" data-npc-act="prenatal" data-nid="' + p.id + '">撫腹安胎</button>' : "") +
            (w.inImmortalRealm && (E.isProtagPostpartumEligible ? E.isProtagPostpartumEligible(p, w) : (p.postpartumDays > 0)) ? '<button type="button" class="btn btn-secondary" data-npc-act="postpartum" data-nid="' + p.id + '"' + (ppWaitLeft > 0 ? " disabled" : "") + '>' + (ppWaitLeft > 0 ? (ppKindLbl + "溫補（冷卻 " + ppWaitLeft + " 日）") : (ppKindLbl + "溫補照料")) + "</button>" : "") +
            "</div></div>";
        } else {
          statusActHtml = '<div class="act-group-box"><div class="act-group-row">' +
            '<button type="button" class="btn btn-gold" data-revive="' + p.id + '">九轉還魂丹復活 (持' + w.dans[12] + ")</button></div></div>";
        }
        actionsBar = '<div class="profile-section">' +
          '<div class="act-group-row" style="margin-bottom:8px;">' +
            '<button type="button" class="btn ' + (p.starred ? "btn-gold" : "btn-outline") + '" data-toggle-star="' + p.id + '">' + (p.starred ? "已關注（點擊取消）" : "加入關注列表") + "</button>" +
            '<button type="button" class="btn btn-pink" data-open-bond="' + p.id + '">專屬羈絆大事記</button>' +
            '<button type="button" class="btn btn-outline" data-npc-web="' + p.id + '">查看關係星圖</button>' +
            '<button type="button" class="btn btn-outline" data-open-phistory="' + p.id + '">個人生平履歷</button>' +
          "</div>" +
          statusActHtml +
        "</div>";
        if (isProtagMaster) {
          var mstArt = app.getSectInheritanceArt ? app.getSectInheritanceArt(p.fami) : null;
          var hasLearnedMstArt = !!(mstArt && (w.learnedSectArts || []).indexOf(mstArt.id) !== -1);
          var hasFellowsP = E.getMasterFellowDisciples && E.getMasterFellowDisciples(w.protagonist, w).length > 0;
          actionsBar += '<div class="master-action-bar">' +
            '<h4>師門專屬互動 · 恩師 ' + escHtml(p.name) + '（請益考校每月 · 資源扶持每季 · 調解每半年）</h4>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
              '<button type="button" class="btn btn-outline btn-sm" data-master-act="tea">奉茶請安 (80靈石)</button>' +
              '<button type="button" class="btn btn-gold btn-sm" data-master-act="guidance">求師傳功點撥</button>' +
              '<button type="button" class="btn btn-gold btn-sm" data-master-act="ask_resource">懇求師門資源扶持（好感≥55 · 每季）</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-master-act="exam">' + (w.protagonist.levelL >= p.levelL ? "參加出師大典" : "接受師門考校") + "</button>" +
              '<button type="button" class="btn btn-secondary btn-sm" data-master-act="mediate">請師尊調解血仇（好感≥75）</button>' +
              (mstArt && !hasLearnedMstArt ? '<button type="button" class="btn btn-gold btn-sm" data-learn-art="1">領悟恩師絕學 ' + escHtml(mstArt.name) + '（好感≥75）</button>' : (mstArt ? '<span class="rel-pill">已習得 ' + escHtml(mstArt.name) + '</span>' : "")) +
              (hasFellowsP ? '<button type="button" class="btn btn-outline btn-sm" data-fellow-act="1">與同門師兄弟互動</button>' : "") +
              (!isBloodKinP && !p.isCauldron && !(E.isMarriedToOther && E.isMarriedToOther(p)) && !p.blessedMarriage ? '<button type="button" class="btn btn-pink btn-sm" data-master-act="taboo">師徒越界禁忌試探（好感≥60）</button>' : "") +
              '<button type="button" class="btn btn-danger btn-sm" data-master-act="betray">欺師叛門（奪財結血仇）</button>' +
            "</div></div>";
        }
        if (isProtagDisciple) {
          var canGradD = p.levelL >= 1 && (p.levelL >= w.protagonist.levelL || p.levelL >= 3);
          var curTrack = p.discipleTrack || "";
          var trackBtnsHtml = ["sword", "alchemy", "dual"].map(function (tk) {
            var trObj = app.DISCIPLE_TRACKS && app.DISCIPLE_TRACKS[tk];
            if (!trObj) return "";
            return '<button type="button" class="btn btn-xs ' + (curTrack === tk ? "btn-gold" : "btn-outline") + '" data-disc-track="' + tk + ":" + p.id + '" title="' + escHtml(trObj.desc) + '">' + escHtml(trObj.name) + (curTrack === tk ? "（專修中）" : "") + "</button>";
          }).join("");
          var passableArts = (w.learnedSectArts || []).filter(function (aid) { return (p.learnedArts || []).indexOf(aid) === -1; });
          var passArtHtml = passableArts.map(function (aid) {
            var aObj = app.getSectArtById ? app.getSectArtById(aid) : null;
            return aObj ? '<button type="button" class="btn btn-gold btn-xs" data-pass-art="' + aid + ":" + p.id + '">傳授絕學 ' + escHtml(aObj.name) + "</button>" : "";
          }).join("");
          actionsBar += '<div class="master-action-bar">' +
            '<h4>座下親傳弟子 · 師尊調教與傳承（' + escHtml(p.name) + ' · ' + app.getRealmText(p.levelL, p.levelS) + '）</h4>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
              '<button type="button" class="btn btn-gold btn-sm" data-mentor-disc="impart:' + p.id + '">親自傳功點撥 (100靈石)</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-mentor-disc="errand:' + p.id + '">派遣下山歷練尋珍</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" data-grad-disc="' + p.id + '"' + (!canGradD ? ' title="須弟子達築基且追平師尊（或達元嬰期）"' : "") + '>主持出師大典（釋放收徒名額）</button>' +
              '<button type="button" class="btn btn-danger btn-sm" data-expel-disc="' + p.id + '">逐出師門</button>' +
            "</div>" +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
              '<span class="muted" style="font-size:12px;">培養路線：</span>' + trackBtnsHtml + passArtHtml +
            "</div></div>";
        }
        if (p.live && !p.fly && p.specialType) {
          var spTierNum = p.spiritTier || 1;
          var spTierObj = (app.SPIRIT_EVOLUTION_TIERS && app.SPIRIT_EVOLUTION_TIERS[spTierNum]) || { label: "一階 · 初化靈身", nextDust: 4, nextYang: 2, minProtagL: 2 };
          var spRest = p.spiritRestDays && p.spiritRestDays > 0;
          var spCurM = w.year * 12 + w.month;
          var spPatrolled = p.lastSpiritPatrolMonth === spCurM;
          var spBondDone = p.lastSpiritBondYear === w.year;
          var spSynInfo = E.getPartnerSynergyInfo ? E.getPartnerSynergyInfo(p) : null;
          actionsBar += '<div class="master-action-bar">' +
            '<h4>靈伴覺醒與破界巡遊 · ' + escHtml(p.name) + '（' + escHtml(spTierObj.label) + (spSynInfo && spSynInfo.art ? (' · 專屬合擊【' + escHtml(spSynInfo.art.name) + '】') : "") + '）</h4>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
              (spTierNum < 3
                ? '<button type="button" class="btn btn-gold btn-sm" data-evolve-spirit="' + p.id + '"' + (spRest ? " disabled" : "") + '>靈紋進階覺醒（' + spTierObj.nextDust + '器魂石 + ' + spTierObj.nextYang + '陽氣 · 需' + app.REALMS[spTierObj.minProtagL].name + '）</button>'
                : '<span class="rel-pill rel-pill-spouse">已覺醒太古真靈極境</span>') +
              '<button type="button" class="btn btn-outline btn-sm" data-patrol-spirit="' + p.id + '"' + (spRest || spPatrolled ? " disabled" : "") + '>' +
                (spRest ? ("休養中餘 " + p.spiritRestDays + " 日") : (spPatrolled ? "本月已外出巡遊" : "遣靈伴破界巡遊尋寶（每月一次）")) +
              "</button>" +
              '<button type="button" class="btn btn-pink btn-sm" data-spirit-bond="' + p.id + '"' + (spRest || spBondDone ? " disabled" : "") + '>' +
                (spBondDone ? "今年已靈紋共鳴" : "靈紋羈絆共鳴雙修（每年一次）") +
              "</button>" +
              (p.specialType === "sword" && w.sword && w.sword.spiritId === p.id ? (function () {
                var swLv = w.sword.spiritBondLv || 0;
                var curQS = w.year * 4 + Math.floor((w.month - 1) / 3);
                var swDone = w.sword.lastNurtureQuarter === curQS;
                var swCostD = 1 + swLv;
                var swCostM = 200 * (swLv + 1);
                var swLbl = swDone ? ("本季已溫養劍魄 (Lv." + swLv + "/5)") : (swLv >= 5 ? "人劍合一圓融共鳴（每季）" : ("神識溫養劍魄 Lv." + swLv + "→" + (swLv + 1) + "（" + swCostD + "器魂石+" + swCostM + "靈石）"));
                return '<button type="button" class="btn btn-gold btn-sm" id="btn-nurture-sword"' + (spRest || swDone ? " disabled" : "") + '>' + swLbl + "</button>";
              })() : "") +
            "</div></div>";
        }
        var isPureLoveStealUI = !!(E.getDestinyConfig && E.getDestinyConfig(w).pureLoveOnly);
        if (!w.inImmortalRealm && !isPureLoveStealUI && p.live && !p.fly && p.age >= 16 && p.partnerId !== null && p.partnerId !== 0 && !p.specialType && !isBloodKinP && !isAbd && !p.isCauldron) {
          var curSp = E.getPerson(p.partnerId);
          if (curSp && curSp.live && !curSp.fly) {
            actionsBar += '<div class="steal-action-bar">' +
              '<h4>橫刀奪愛 · 此人現為 ' + escHtml(curSp.name) + ' 之道侶（高風險主動截胡手段）</h4>' +
              '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
                (!p.blessedMarriage ? '<button type="button" class="btn btn-pink btn-sm" data-seduce-married="' + p.id + '">暗中撩撥試探</button>' : '<span class="muted" style="font-size:12px;align-self:center;">（已祝福良緣，須先離間或搶親）</span>') +
                '<button type="button" class="btn btn-outline btn-sm" data-sabotage-couple="' + p.id + '">密謀挑撥離間 (220靈石)</button>' +
                '<button type="button" class="btn btn-danger btn-sm" data-crash-wedding="' + p.id + '">殺上洞府強行搶親</button>' +
              "</div></div>";
          }
        }

        if (!w.inImmortalRealm && p.live && !p.fly && p.parents && p.parents.indexOf(0) !== -1 && p.age >= 3 && p.age <= 14) {
          var tutoredNow = p.lastTutorYear === w.year;
          actionsBar += '<div class="tutor-section">' +
            '<h4>童年啟蒙課業 · 愛子 ' + escHtml(p.name) + '（3～14 歲每年可啟蒙一次，另邀生父同席指點）' + (tutoredNow ? ' <span class="muted">（今年已完成）</span>' : "") + '</h4>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
              (app.CHILD_TUTOR_TRACKS || []).map(function (tr) {
                return '<button type="button" class="btn btn-outline btn-sm" data-tutor-child="' + p.id + ":" + tr.id + '" title="' + escHtml(tr.desc) + '"' + (tutoredNow ? " disabled" : "") + '>' + escHtml(tr.name) + " (" + tr.cost + "靈石)</button>";
              }).join("") +
            "</div></div>";
        }

        extraMetaHtml = '<div class="profile-section"><h4>專屬愛稱、備忘與自訂頭像</h4>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
            '<input type="text" id="inp-npc-nick" maxlength="8" placeholder="對方稱呼你的愛稱（如師尊、夫君、小寶）" value="' + escHtml(p.nicknameForProtag || "") + '" style="flex:1;min-width:170px;" />' +
            '<input type="text" id="inp-npc-memo" maxlength="24" placeholder="個人備忘（如白月光、預定生子）" value="' + escHtml(p.memoNote || "") + '" style="flex:1;min-width:170px;" />' +
            '<button type="button" class="btn btn-gold btn-sm" data-save-npc-meta="' + p.id + '">儲存</button>' +
          "</div>" +
          '<div class="group-invite-list" style="margin-top:6px;">' +
            (app.NICKNAME_PRESETS || []).map(function (nk) {
              return '<button type="button" class="btn-xs" data-fill-nick="' + escHtml(nk) + '">' + escHtml(nk) + "</button>";
            }).join("") +
          "</div>" +
          '<div class="custom-portrait-bar">' +
            '<button type="button" class="btn btn-outline btn-xs" data-upload-portrait="' + p.id + '">上傳本機自訂頭像（離線儲存）</button>' +
            (p.customPortrait ? '<button type="button" class="btn btn-ghost btn-xs" data-reset-portrait="' + p.id + '">還原預設立繪</button>' : "") +
          "</div>" +
        "</div>";

        // Grown Protagonist's Child: exclusive 10 heirloom portraits + sect uniform toggle!
        if (p.parents && p.parents.indexOf(0) !== -1 && p.age >= 15 && app.PROTAG_CHILD_PORTRAITS) {
          extraMetaHtml += '<div class="profile-section"><h4>愛子服飾切換（保留專屬容貌或換穿所屬宗門仙袍）</h4>' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-sm ' + (!p.useSectUniform ? "btn-gold" : "btn-outline") + '" data-child-uniform="' + p.id + ':0">採用愛子專屬容貌</button>' +
              '<button type="button" class="btn btn-sm ' + (p.useSectUniform ? "btn-gold" : "btn-outline") + '" data-child-uniform="' + p.id + ':1">換穿所屬宗門仙袍</button>' +
            "</div>" +
          "</div>";
        }
      }
    } else {
      // v87: Protagonist profile shows ONLY protagonist's chosen portrait (never display other unused protagonist faces!)
      actionsBar = '<div class="profile-section">' +
        '<div class="act-group-row">' +
          '<button type="button" class="btn btn-outline" data-open-phistory="0">查看主角完整生平履歷</button>' +
          '<button type="button" class="btn btn-gold btn-sm" data-upload-portrait="0">上傳本機自訂主角頭像（離線儲存）</button>' +
          (p.customPortrait ? '<button type="button" class="btn btn-ghost btn-sm" data-reset-portrait="0">還原主角預設立繪</button>' : "") +
        "</div>" +
      "</div>";
      extraMetaHtml = "";
    }

    var rearStatusHtml = p.rearVirgin
      ? '<span class="accent-pink">後穴處男膜完好（處子之身）</span>'
      : '<span class="muted">已破身' + (p.firstRearBreakerName ? '（初夜：' + (p.firstRearBreakerId !== null ? '<span class="p-link" data-pid="' + p.firstRearBreakerId + '">' + escHtml(p.firstRearBreakerName) + "</span>" : escHtml(p.firstRearBreakerName)) + "）" : "") + "</span>";

    var hostileBanner = "";
    if (isWantedDemon || isFoeOfProtag) {
      hostileBanner = '<div class="hostile-banner" style="margin-top:8px;">' +
        (isWantedDemon ? '<strong>【正氣盟通緝魔修 · 賞格 ' + p.wantedBounty + ' 靈石 + 陽氣 +2】</strong>' : "") +
        (isFoeOfProtag ? '<strong>【血海宿敵】</strong>此人與你結下深仇，襲擊勝出可觸發勝者裁決、奪寶斬殺或廢修放歸！' : "") +
      "</div>";
    }

    var ppBannerKind = p.postpartumKind === "miscarriage" ? "小產靜養保護期" : "產後靜養保護期";
    var ppBanner = (p.postpartumDays && p.postpartumDays > 0)
      ? '<div class="preg-banner" style="margin-top:8px;border-color:rgba(104,211,145,0.6);background:rgba(104,211,145,0.12);"><strong class="accent-jade">' + ppBannerKind + '（尚餘 ' + p.postpartumDays + ' 日）</strong> · 期間暫緩雙修與激烈衝突</div>'
      : "";
    var injuryBanner = (p.meridianInjuryDays && p.meridianInjuryDays > 0)
      ? '<div class="hostile-banner" style="margin-top:8px;"><strong>【經脈暗傷（尚餘 ' + p.meridianInjuryDays + ' 日）】</strong>每日修煉靈氣減半，可服用「還春丹」立刻根治！</div>'
      : "";
    var spiritRestBanner = (p.spiritRestDays && p.spiritRestDays > 0)
      ? '<div class="preg-banner" style="margin-top:8px;border-color:rgba(99,179,237,0.65);background:rgba(99,179,237,0.12);"><strong>【契約靈伴本源休養（尚餘 ' + p.spiritRestDays + ' 日）】</strong>護主受創退回本源休養中，期滿自動滿血復甦。</div>'
      : "";
    var abductedBanner = "";
    if (E.isNpcAbducted && E.isNpcAbducted(p)) {
      var abCaptorObj = E.getPerson(p.abductedBy);
      abductedBanner = '<div class="hostile-banner" style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '<div><strong>【遭擄囚禁採補中 · 受困第 ' + (p.abductedDays || 1) + ' 日】</strong>正被 ' +
          (abCaptorObj ? '<span class="p-link" data-pid="' + abCaptorObj.id + '">' + escHtml(abCaptorObj.name) + '</span>（武力 ' + app.formatNum(abCaptorObj.atk) + '）' : '強敵') +
          ' 關押於密室每 6 日強行採補，在獲你營救、原宗長老救出或自行逃脫前無法自由行動！</div>' +
        '<button type="button" class="btn btn-danger btn-sm" data-rescue-captive="' + p.id + '">強闖敵巢破陣營救</button>' +
      "</div>";
    }
    var cauldronBanner = p.isCauldron
      ? '<div class="cauldron-banner" style="margin:8px 0 0;padding:9px 12px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<span><strong style="color:#e9d8fd;">【洞府靜室爐鼎】</strong>順從度 ' + Math.floor(p.cauldronObedience || 0) + '/100 · 契合度 ' + Math.floor(p.cauldronAffinity || 0) + '/100（' + (p.cauldronOrigin === "blackmarket" ? "黑市贖買" : "戰敗強擄") + "）</span>" +
            '<button type="button" class="btn btn-outline btn-xs" data-goto-cauldron="1">前往爐鼎閣管理</button>' +
          "</div>" +
        "</div>"
      : "";
    var sameRoleBanner = "";
    if (!p.isProtagonist && p.live && p.age >= 16 && w.protagonist.role === p.role && p.role !== "hu") {
      var pairEval = E.evaluatePairRoles(w.protagonist, p);
      if (p.role === "gong") {
        sameRoleBanner = '<div class="role-compat-hint"><strong>【同屬性相性 · 攻×攻】</strong>' +
          (pairEval.allowed
            ? escHtml(pairEval.reason) + "（目前可直接雙修）"
            : ("同為純攻，彼此皆不願輕易居下。破局方式：① 任一方武力達對方 1.3 倍以上即可強勢壓制為攻；② 對方好感達 95 以上願意「為愛讓步」互換攻受；③ 邀身旁受／互攻同道開啟 3P–6P 多人共修。")) +
        "</div>";
      } else {
        sameRoleBanner = '<div class="role-compat-hint"><strong>【同屬性相性 · 受×受】</strong>' +
          (pairEval.allowed
            ? escHtml(pairEval.reason) + "（目前可直接雙修）"
            : ("同為純受，難以直接雙人入體。破局方式：① 對方好感達 95 以上願意「為愛反攻」自由互換攻受；② 邀身旁攻／互攻同道開啟 3P–6P 多人共修。")) +
        "</div>";
      }
    }
    var constInfo = (p.constitution && app.CONSTITUTIONS && app.CONSTITUTIONS[p.constitution]) ? app.CONSTITUTIONS[p.constitution] : null;
    var origInfo = (p.originId && app.getOriginById) ? app.getOriginById(p.originId) : null;
    var origDescText = origInfo ? (p.isProtagonist ? origInfo.desc : (origInfo.npcDesc || origInfo.desc)) : "";
    var ageStageTxt = app.getAgeStageLabel ? (" · " + app.getAgeStageLabel(p.age)) : "";
    var html =
      '<div class="profile-top">' +
        '<div class="profile-portrait zoomable-portrait" data-lightbox-pid="' + p.id + '" title="點擊放大鑑賞高清立繪"><img src="' + app.getPortraitSrc(p) + '" style="filter:' + app.getPortraitFilter(p) + '" alt="' + escHtml(p.name) + '" /></div>' +
        '<div>' +
          '<div class="name-line" style="font-size:20px;"><strong>' + escHtml(p.name) + "</strong> " + roleBadgeHtml(p.role) + " " + statusText +
            (p.romanceTitle ? ' <span class="rel-pill rel-pill-spouse">定情 · ' + escHtml(p.romanceTitle) + "</span>" : "") +
            (!p.isProtagonist && p.graduatedFromProtag ? ' <span class="rel-pill">出師門徒</span>' : "") +
            (!p.isProtagonist && (w.graduatedMasterIds || []).indexOf(p.id) !== -1 ? ' <span class="rel-pill rel-pill-spouse">受業恩師</span>' : "") +
            (p.blessedMarriage && E.isMarriedToOther && E.isMarriedToOther(p) ? ' <span class="rel-pill">已婚故交 · 已賀喜成全</span>' : "") +
            (constInfo ? ' <span class="rel-pill rel-pill-const">' + escHtml(constInfo.name) + "</span>" : "") + "</div>" +
          '<div class="sub-line" style="margin-top:4px;">' + escHtml(E.getSectJobText(p)) + " · " + escHtml(E.getCultTypeText(p)) + ' <span class="muted">（點擊頭像可放大鑑賞）</span></div>' +
          pregHtml + ppBanner + injuryBanner + spiritRestBanner + abductedBanner + cauldronBanner + hostileBanner + sameRoleBanner +
          '<div class="profile-stats-grid">' +
            '<div style="grid-column:1 / -1;"><span class="muted">宗門位階：</span>' + (function () {
              if (p.specialType) return '<strong class="accent-gold">' + escHtml(E.getSectJobText(p)) + '</strong> <span class="muted">（本命靈伴 · 獨立於宗門體系）</span>';
              if (p.fami === 9) {
                var rGuestStr = (p.isProtagonist && w.guestSectId !== null && w.guestSectId !== undefined && app.SECTS[w.guestSectId])
                  ? (' <span class="rel-pill rel-pill-spouse">兼任 ' + escHtml(app.SECTS[w.guestSectId].name) + ' 客卿長老</span>') : "";
                return '<strong class="accent-gold">' + escHtml(E.getSectJobText(p)) + '</strong>' + rGuestStr + ' <span class="muted">（無拘無束 · 自由散修）</span>';
              }
              var rNum = E.getSectRank ? E.getSectRank(p) : 0;
              var rCfgP = (app.SECT_RANKS && app.SECT_RANKS[rNum]) || { name: "外門弟子", group: "disciple", stipendGold: 95, expPct: 2, atkPct: 0, shopDisc: 0, desc: "" };
              var gLbl = rCfgP.group === "elder" ? "管理與戰力高層" : "弟子與接班人階層";
              var extraTag = "";
              if (p.isProtagonist && rNum >= 7 && w.sectHallRole && app.SECT_HALL_PEAKS && app.SECT_HALL_PEAKS[w.sectHallRole]) {
                extraTag += ' <span class="rel-pill rel-pill-const">執掌 · ' + escHtml(app.SECT_HALL_PEAKS[w.sectHallRole].name) + '</span>';
              }
              if (p.isProtagonist && rNum === 8 && w.elderBranch) {
                extraTag += ' <span class="rel-pill rel-pill-spouse">' + (w.elderBranch === "guest_elder" ? "客卿長老（免雜務+25%俸）" : "外門長老（管外門與外交）") + '</span>';
              }
              if (rNum === 11) {
                extraTag += ' <span class="rel-pill rel-pill-const">退居幕後閉死關 · 鎮宗終極核武</span>';
              }
              if (p.isProtagonist && E.getHeldSectTreasure) {
                var trP = E.getHeldSectTreasure(w);
                if (trP) extraTag += ' <span class="rel-pill rel-pill-spouse">鎮宗之寶 · ' + escHtml(trP.name) + '</span>';
              }
              return '<strong class="accent-gold">' + escHtml(E.getSectJobText(p)) + '</strong> <span class="rel-pill">第 ' + (rNum + 1) + '/12 階 · ' + gLbl + '（' + escHtml(rCfgP.name) + '）</span>' + extraTag +
                '<div class="muted" style="font-size:12px;margin-top:3px;">' + escHtml(rCfgP.desc) + '（月俸 ' + rCfgP.stipendGold + ' 石 · 修煉 +' + rCfgP.expPct + '% · 武力 +' + rCfgP.atkPct + '% · 藏寶閣 -' + rCfgP.shopDisc + '%）</div>';
            })() + "</div>" +
            '<div><span class="muted">境界：</span><strong>' + app.getRealmText(p.levelL, p.levelS) + "</strong></div>" +
            '<div><span class="muted">靈根：</span><strong class="accent-jade">' + escHtml(E.getLinggenText(p)) + "</strong></div>" +
            '<div style="grid-column:1 / -1;"><span class="muted">出身背景：</span>' + (origInfo ? (originBadgeHtml(origInfo.id, false) + ' <span class="muted" style="margin-left:4px;">' + escHtml(origDescText) + "</span>") : '<span class="muted">天生地養 · 靈體化生</span>') + "</div>" +
            '<div style="grid-column:1 / -1;"><span class="muted">先天體質：</span>' + (constInfo ? '<strong style="color:' + constInfo.color + '">' + escHtml(constInfo.name) + '</strong> <span class="muted">（' + escHtml(constInfo.desc) + "）</span>" : '<span class="muted">凡骨常胎</span>') + "</div>" +
            '<div style="grid-column:1 / -1;"><span class="muted">當前所在：</span><strong class="accent-gold">' + escHtml(locText) + "</strong></div>" +
            '<div><span class="muted">年齡壽元：</span>' + p.age + " / " + maxAge + " 歲" + ageStageTxt + "</div>" +
            '<div><span class="muted">生辰：</span>' + p.birthMonth + "月" + p.birthDay + "日</div>" +
            '<div><span class="muted">武力：</span>' + app.formatNum(p.atk) + " / " + app.formatNum(maxAtk) + "</div>" +
            '<div><span class="muted">修煉速率：</span>+' + app.formatNum(E.getDailyExp(p)) + "/日</div>" +
            '<div style="grid-column:1 / -1;"><span class="muted">後穴狀態：</span>' + rearStatusHtml + "</div>" +
            (function () {
              var lvVal = Math.floor(p.lewdness || 0);
              var ltObj = app.getLewdnessTier ? app.getLewdnessTier(lvVal) : { name: "青澀純情", color: "#90CDF4", desc: "" };
              var mkObj = (p.carnalMark && app.CARNAL_MARKS && app.CARNAL_MARKS[p.carnalMark]) ? app.CARNAL_MARKS[p.carnalMark] : null;
              var lactPill = (p.lactationDays && p.lactationDays > 0 && !(p.postpartumDays > 0))
                ? (' <span class="rel-pill rel-pill-spouse">甘乳豐盈 · 餘 ' + p.lactationDays + ' 日</span>') : "";
              var mkPill = mkObj ? (' <span class="rel-pill rel-pill-const" style="border-color:' + mkObj.color + ';color:' + mkObj.color + ';">靈紋 · ' + escHtml(mkObj.name) + '</span>') : "";
              var ctHtml = "";
              if (p.isProtagonist && E.getProtagCarnalTitle) {
                var pCt = E.getProtagCarnalTitle(w);
                ctHtml = '<div style="grid-column:1 / -1;"><span class="muted">情慾稱號：</span><strong style="color:' + pCt.color + ';">' + escHtml(pCt.name) + '</strong> <span class="muted">（評分 ' + pCt.score + (pCt.nextTitle ? (' · 距下階「' + escHtml(pCt.nextTitle.name) + '」需 ' + pCt.nextTitle.minScore) : ' · 已登極境') + ' · ' + escHtml(pCt.desc) + '）</span></div>';
              }
              return '<div style="grid-column:1 / -1;"><span class="muted">淫蕩程度：</span><strong style="color:' + ltObj.color + '">' + lvVal + "/100（" + escHtml(ltObj.name) + '）</strong>' + mkPill + lactPill + ' <span class="muted">' + escHtml(ltObj.desc) + "</span></div>" + ctHtml;
            })() +
            (!p.isProtagonist ? '<div><span class="muted">對你好感：</span><strong style="color:' + heart.color + '">' + Math.floor(p.love) + "/100 (" + heart.label + ")</strong></div>" : "") +
            (!p.isProtagonist ? '<div><span class="muted">獨佔欲：</span><strong>' + Math.floor(p.lust) + "/100</strong></div>" : "") +
            '<div><span class="muted">元陽狀態：</span>' + (p.lostYang ? '<span class="muted">已破身</span>' : '<span class="accent-gold">純淨元陽未失</span>') + "</div>" +
            (!p.isProtagonist ? '<div><span class="muted">雙修門檻：</span>好感 ≥ ' + E.getFeelThreshold(p) + "</div>" : (w.guardianCharm && w.guardianCharm.uses > 0 ? '<div><span class="muted">護身底牌：</span><strong class="accent-gold">' + escHtml(w.guardianCharm.giverName) + '神念玉符（威能 ' + app.formatNum(w.guardianCharm.powerAtk || 0) + '）</strong></div>' : '<div><span class="muted">護身底牌：</span><span class="muted">無（高階恩師／正室可賜）</span></div>')) +
          "</div>" +
        "</div>" +
      "</div>" +
      actionsBar +
      extraMetaHtml +
      (function () {
        if (p.age < 16 || (!p.isProtagonist && E.isBloodKin && E.isBloodKin(w.protagonist, p))) return "";
        var ez = E.ensureErogenous ? E.ensureErogenous(p) : (p.erogenous || { rear: 0, chest: 0, earNeck: 0, waist: 0, jadeStalk: 0 });
        var zRows = (app.EROGENOUS_ZONES || []).map(function (z) {
          var v = Math.floor(ez[z.id] || 0);
          var st = app.getZoneStage ? app.getZoneStage(v) : { name: "未經開發", color: "#A8A095" };
          return '<div style="padding:6px 8px;background:rgba(255,255,255,0.03);border:1px solid var(--border-subtle);border-radius:6px;">' +
            '<div class="stat-row" style="font-size:12px;"><strong style="color:' + z.color + ';">' + escHtml(z.name) + '</strong>' +
              '<span><strong style="color:' + st.color + ';">' + escHtml(st.name) + '</strong> <span class="muted">' + v + '/100</span></span></div>' +
            '<div class="bar-track" style="margin-top:4px;height:5px;"><div class="bar-fill" style="width:' + v + '%;background:' + z.color + ';"></div></div>' +
          "</div>";
        }).join("");
        var canEngrave = p.live && !(p.postpartumDays > 0) && !E.isProtagRestricted(w) &&
          (p.isProtagonist || (!E.isNpcAbducted(p) && (p.love >= 75 || (p.isCauldron && (p.cauldronObedience || 0) >= 75))));
        var markBtns = canEngrave ? ('<div style="margin-top:8px;"><div class="muted" style="font-size:12px;margin-bottom:5px;">親手烙印小腹合歡靈紋（須達對應淫蕩值與靈石）：</div><div class="group-invite-list">' +
          Object.keys(app.CARNAL_MARKS || {}).map(function (mid) {
            var mk = app.CARNAL_MARKS[mid];
            var cur = p.carnalMark === mid;
            var ok = !cur && Math.floor(p.lewdness || 0) >= mk.minLewd && w.money >= mk.price;
            return '<button type="button" class="group-invite-chip' + (cur ? " active" : "") + '" data-engrave-mark="' + p.id + ":" + mid + '" title="' + escHtml(mk.desc) + '"' + (!ok ? " disabled" : "") + '>' +
              (cur ? "已烙 · " : "") + escHtml(mk.name) + " (淫" + mk.minLewd + "/" + mk.price + "靈石)</button>";
          }).join("") + "</div></div>") : "";
        return '<details class="profile-section profile-collapsible"><summary>敏感帶開發與合歡靈紋（情慾檔案）</summary>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px;margin-top:8px;">' + zRows + "</div>" +
          markBtns + "</details>";
      })() +
      '<div class="profile-section"><h4>人際與家族脈絡（全男修真族譜）</h4>' +
        '<div class="profile-stats-grid">' +
          '<div><span class="muted">正室道侶：</span>' + partnerHtml + "</div>" +
          '<div><span class="muted">' + (p.isProtagonist ? "後宮側君：" : "道伴名分：") + '</span>' + consortsHtml + "</div>" +
          '<div><span class="muted">師尊：</span>' + masterHtml + "</div>" +
          '<div><span class="muted">同門師兄弟：</span>' + fellowsHtml + "</div>" +
          '<div><span class="muted">雙親（生父）：</span>' + parentsHtml + "</div>" +
          '<div><span class="muted">座下弟子：</span>' + disciplesHtml + "</div>" +
          '<div><span class="muted">仇敵宿怨：</span>' + enemiesHtml + "</div>" +
          '<div style="grid-column:1 / -1;"><span class="muted">所育子嗣：</span>' + childrenHtml + "</div>" +
          (function () {
            var aList = p.isProtagonist ? (w.learnedSectArts || []) : (p.learnedArts || []);
            var trLbl = (!p.isProtagonist && p.discipleTrack && app.DISCIPLE_TRACKS && app.DISCIPLE_TRACKS[p.discipleTrack])
              ? ('<span class="rel-pill">' + escHtml(app.DISCIPLE_TRACKS[p.discipleTrack].name) + "</span> ") : "";
            var aHtml = aList.map(function (aid) {
              var ao = app.getSectArtById ? app.getSectArtById(aid) : null;
              return ao ? '<span class="rel-pill rel-pill-const" title="' + escHtml(ao.desc) + '">' + escHtml(ao.name) + "</span>" : "";
            }).filter(Boolean).join(" ");
            if (!trLbl && !aHtml) return "";
            return '<div style="grid-column:1 / -1;"><span class="muted">師門絕學與專修：</span>' + trLbl + aHtml + "</div>";
          })() +
        "</div>" +
      "</div>" +
      (function () {
        var epsP = (p.lifeEpisodes && p.lifeEpisodes.length)
          ? p.lifeEpisodes
          : (app.generateCharacterBackstory ? app.generateCharacterBackstory(p, origInfo) : []);
        if (!epsP.length) return "";
        return '<details class="profile-section profile-collapsible" open><summary>角色生平與過往經歷</summary>' +
          '<div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;font-size:13px;line-height:1.65;">' +
            epsP.map(function (ep) { return '<div style="padding:6px 10px;border-left:2px solid var(--border-gold);background:rgba(255,255,255,0.03);border-radius:4px;">' + escHtml(ep) + "</div>"; }).join("") +
          "</div></details>";
      })() +
      '<details class="profile-section profile-collapsible" open><summary>命格特質</summary><div class="tag-list" style="margin-top:8px;">' + tagsHtml + "</div></details>" +
      '<details class="profile-section profile-collapsible" open><summary>隨身法寶裝備</summary>' +
        (function () {
          var resP = E.getEquipResonance ? E.getEquipResonance(p) : null;
          if (!resP) return "";
          var bonusText = resP.tier > 0
            ? ("武力 +" + resP.atkPct + "% · 修煉 +" + resP.expPct + "% · 突破 +" + resP.lvupAdd + "%" + (resP.dualPct ? (" · 雙修 +" + resP.dualPct + "%") : ""))
            : resP.nextHint;
          return '<div class="stat-card" style="margin-top:8px;padding:8px 10px;">' +
            '<div class="stat-row"><strong class="' + (resP.tier > 0 ? "accent-gold" : "muted") + '">套裝品階共鳴 · ' + escHtml(resP.name) + '</strong>' +
            '<span class="abode-lv-badge">Tier ' + resP.tier + ' / 4</span></div>' +
            '<div class="muted" style="margin-top:3px;">' + escHtml(bonusText) + (resP.tier > 0 && resP.tier < 4 ? ("（下階：" + escHtml(resP.nextHint) + "）") : "") + "</div>" +
          "</div>";
        })() +
        '<div class="equip-grid" style="margin-top:8px;">' + equipHtml + "</div></details>";

    openSheet("個人資訊 · " + p.name, html, "person", p.id);
  }

  function openPersonHistoryModal(personId) {
    var p = E.getPerson(personId);
    if (!p) return;
    var rows = p.history.length ? p.history.map(function (h) {
      return '<div class="log-entry"><span class="log-date">' + escHtml(h.date) + "</span>" + formatLogHtml(h.text) + "</div>";
    }).join("") : '<div class="empty-state">尚無個人生平記錄。</div>';

    var html = '<div style="margin-bottom:10px;"><button type="button" class="btn btn-outline btn-sm" data-open-person="' + p.id + '">返回個人資訊</button></div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' + rows + "</div>";
    openSheet(p.name + " · 生平履歷", html, "personHistory", p.id);
  }

  function openPersonBondModal(personId) {
    var p = E.getPerson(personId);
    if (!p) return;
    var items = E.getPersonBondTimeline ? E.getPersonBondTimeline(p.id) : [];
    var rows = items.length ? items.map(function (it) {
      if (it.kind === "memory") {
        return '<div class="bond-entry is-memory">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><strong class="accent-pink">【記憶冊】' + escHtml(it.title) + '</strong><span class="muted">' + escHtml(it.date) + "</span></div>" +
          '<div style="margin-top:3px;">' + escHtml(it.text) + "</div>" +
        "</div>";
      }
      return '<div class="bond-entry"><span class="log-date">' + escHtml(it.date) + "</span>" + formatLogHtml(it.text) + "</div>";
    }).join("") : '<div class="empty-state">你與 ' + escHtml(p.name) + ' 尚無專屬羈絆大事記，不妨先拜訪、贈禮或邀其共修吧！</div>';

    var html = '<div style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<span class="muted">收錄你與 <strong>' + escHtml(p.name) + '</strong> 從初識、贈禮、雙修、生子到定情的專屬互動紀錄（共 ' + items.length + " 筆）</span>" +
      '<button type="button" class="btn btn-outline btn-sm" data-open-person="' + p.id + '">返回個人資訊</button>' +
    "</div>" +
    '<div style="display:flex;flex-direction:column;gap:8px;">' + rows + "</div>";
    openSheet("專屬羈絆大事記 · " + p.name, html, "personBond", p.id);
  }

  // --- 3. Gift Modal ---
  function openGiftModal(npcId) {
    var w = E.world;
    var npc = E.getPerson(npcId);
    if (!npc) return;

    var cards = [];
    for (var i = 0; i < app.DANS.length; i++) {
      if (w.dans[i] > 0 && i !== 12) {
        var d = app.DANS[i];
        cards.push('<div class="item-card"><div class="item-card-top"><strong>' + d.name + '</strong><span class="muted">持 ' + w.dans[i] + '</span></div>' +
          '<div class="item-card-desc">' + d.desc + '</div>' +
          '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" data-send-gift="dan:' + i + ':' + npc.id + '">贈送</button></div></div>');
      }
    }
    for (var h = 0; h < app.HERBS.length; h++) {
      if (w.herbs[h] > 0) {
        var hb = app.HERBS[h];
        cards.push('<div class="item-card"><div class="item-card-top"><strong>' + hb.name + '</strong><span class="muted">持 ' + w.herbs[h] + '</span></div>' +
          '<div class="item-card-desc">恢復靈氣與精氣，提升好感</div>' +
          '<div class="item-card-actions">' +
            '<button type="button" class="btn btn-gold btn-sm" data-send-gift="herb:' + h + ':' + npc.id + '">贈 1 份</button>' +
            (w.herbs[h] >= 5 ? '<button type="button" class="btn btn-outline btn-sm" data-send-gift5="herb:' + h + ':' + npc.id + '">連贈 5 份</button>' : "") +
          "</div></div>");
      }
    }
    for (var o = 0; o < app.ORES.length; o++) {
      if (w.ores[o] > 0) {
        var or = app.ORES[o];
        cards.push('<div class="item-card"><div class="item-card-top"><strong>' + or.name + '</strong><span class="muted">持 ' + w.ores[o] + '</span></div>' +
          '<div class="item-card-desc">鑄劍靈材（劍修尤為喜愛）</div>' +
          '<div class="item-card-actions">' +
            '<button type="button" class="btn btn-gold btn-sm" data-send-gift="ore:' + o + ':' + npc.id + '">贈 1 份</button>' +
            (w.ores[o] >= 5 ? '<button type="button" class="btn btn-outline btn-sm" data-send-gift5="ore:' + o + ':' + npc.id + '">連贈 5 份</button>' : "") +
          "</div></div>");
      }
    }
    for (var e = 0; e < w.equips.length; e++) {
      var eq = w.equips[e];
      var gr = app.EQUIP_GRADES[eq.grade];
      cards.push('<div class="item-card"><div class="item-card-top"><strong style="color:' + gr.color + '">' + escHtml(eq.name) + '</strong><span class="muted">' + gr.name + '</span></div>' +
        '<div class="item-card-desc">' + app.EQUIP_SLOTS[eq.slot].name + " · " + app.EFFECT_LABELS[eq.effectType].name + " +" + eq.value + '%</div>' +
        '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" data-send-gift="equip:' + e + ':' + npc.id + '">贈送法寶</button></div></div>');
    }

    var html = '<div style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;">' +
      '<span>向 <strong>' + escHtml(npc.name) + '</strong> 贈送禮物（當前好感：' + Math.floor(npc.love) + '）</span>' +
      '<button type="button" class="btn btn-outline btn-sm" data-open-person="' + npc.id + '">返回個人資訊</button>' +
      "</div>" +
      '<div class="item-grid">' + (cards.length ? cards.join("") : '<div class="empty-state">儲物戒中暫無可贈送之物品。</div>') + "</div>";
    openSheet("贈禮予 " + npc.name, html, "gift", npc.id);
  }

  // --- 4. Inventory & Offline Shop Modal ---
  function openItemsModal() {
    var w = E.world;
    var ownedArtCount = (w.intimateArtifacts || []).length;
    var tabs =
      '<div class="tab-bar">' +
        '<button type="button" class="tab-btn' + (itemsTab === "dan" ? " active" : "") + '" data-itab="dan">丹藥符籙</button>' +
        '<button type="button" class="tab-btn' + (itemsTab === "herb" ? " active" : "") + '" data-itab="herb">靈草</button>' +
        '<button type="button" class="tab-btn' + (itemsTab === "ore" ? " active" : "") + '" data-itab="ore">鑄劍靈材</button>' +
        '<button type="button" class="tab-btn' + (itemsTab === "equip" ? " active" : "") + '" data-itab="equip">儲物戒法寶 (' + w.equips.length + ')</button>' +
        '<button type="button" class="tab-btn' + (itemsTab === "artifacts" ? " active" : "") + '" data-itab="artifacts">紅塵秘閣 · 靈器 (' + ownedArtCount + '/' + (app.INTIMATE_ARTIFACTS || []).length + ')</button>' +
        '<button type="button" class="tab-btn' + (itemsTab === "market" ? " active" : "") + '" data-itab="market">九州商會行市</button>' +
        '<button type="button" class="tab-btn' + (itemsTab === "shop" ? " active" : "") + '" data-itab="shop">離線坊市商店</button>' +
      "</div>";

    var body = "";
    if (itemsTab === "dan") {
      var curToxD = Math.round(w.pillToxicity || 0);
      var toxLabelD = curToxD >= 75 ? '<span class="accent-red">丹毒攻心（突破 -15% · 藥效 50% · 修煉 -15%）</span>' : (curToxD >= 40 ? '<span class="accent-pink">丹毒鬱結（突破 -6% · 藥效 75%）</span>' : '<span class="accent-jade">經脈清淨（藥效 100%）</span>');
      body = '<div class="stat-card" style="margin-bottom:10px;border-left:3px solid ' + (curToxD >= 75 ? "#fc8181" : (curToxD >= 40 ? "#f687b3" : "#68d391")) + ';">' +
        '<div class="stat-row"><span>體內丹毒累積：<strong>' + curToxD + ' / 100</strong></span>' + toxLabelD + '</div>' +
        '<div class="muted" style="margin-top:3px;">是藥三分毒：連服丹藥與生吞靈草會累積丹毒，可透過自然代謝、雙修、洗髓丹或至「洞府 → 靈泉洗髓／藥王清毒」滌淨經脈。</div>' +
      "</div>" +
      '<div class="bulk-qol-bar">' +
        '<span class="muted">快捷減負：一鍵服用當前大境界對應的所有破境丹，快速疊滿突破加成。</span>' +
        '<button type="button" id="btn-bulk-break-pills" class="btn btn-gold btn-sm">一鍵服用本境所有破境丹</button>' +
      "</div>" +
      '<div class="item-grid">' + app.DANS.map(function (d, i) {
        return '<div class="item-card"><div class="item-card-top"><strong>' + d.name + '</strong><span class="accent-gold">持有 ' + w.dans[i] + '</span></div>' +
          '<div class="item-card-desc">' + d.desc + '</div>' +
          '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" data-use-item="dan:' + i + '"' + (w.dans[i] <= 0 ? " disabled" : "") + '>服用 / 使用</button></div></div>';
      }).join("") + "</div>";
    } else if (itemsTab === "herb") {
      body = '<div class="item-grid">' + app.HERBS.map(function (h, i) {
        return '<div class="item-card"><div class="item-card-top"><strong>' + h.name + '</strong><span class="accent-jade">持有 ' + w.herbs[i] + '</span></div>' +
          '<div class="item-card-desc">食用後增加靈氣 +' + app.formatNum(h.expGain) + '</div>' +
          '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" data-use-item="herb:' + i + '"' + (w.herbs[i] <= 0 ? " disabled" : "") + '>食用</button></div></div>';
      }).join("") + "</div>";
    } else if (itemsTab === "ore") {
      var haveAll = true;
      for (var k = 0; k < 8; k++) { if (w.ores[k] < 1) haveAll = false; }
      body = '<div style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;">' +
        '<span class="muted">集齊全部 8 種靈材各 1 份，即可閉關鑄造本命劍（武力翻倍，溫養生劍靈後武力三倍）！</span>' +
        (!w.sword.forged ? '<button type="button" id="btn-forge-sword" class="btn btn-gold btn-sm"' + (!haveAll ? " disabled" : "") + '>鑄造本命劍</button>' : '<span class="accent-gold">本命劍已鑄成</span>') +
        "</div>" +
        '<div class="item-grid">' + app.ORES.map(function (o, i) {
          return '<div class="item-card"><div class="item-card-top"><strong>' + o.name + '</strong><span class="' + (w.ores[i] > 0 ? "accent-gold" : "muted") + '">持有 ' + w.ores[i] + '</span></div>' +
            '<div class="item-card-desc">' + o.desc + "</div></div>";
        }).join("") + "</div>";
    } else if (itemsTab === "equip") {
      body = '<div class="bulk-qol-bar">' +
        '<span class="muted">批次熔解閒置低階法寶為器魂石（當前器魂石：<strong class="accent-pink">' + (w.spiritDust || 0) + '</strong> 顆）</span>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-outline btn-sm" data-bulk-salvage="3">一鍵熔解黃階以下</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-bulk-salvage="4">一鍵熔解玄階以下</button>' +
        "</div>" +
      "</div>" +
      '<div class="item-grid">' + (w.equips.length === 0 ? '<div class="empty-state">儲物戒中尚無未穿戴的法寶。</div>' : w.equips.map(function (eq, idx) {
        var gr = app.EQUIP_GRADES[eq.grade];
        var ef = app.EFFECT_LABELS[eq.effectType];
        var sellV = E.getEquipSellPrice ? E.getEquipSellPrice(eq, w) : Math.round(eq.price * 0.6);
        return '<div class="item-card"><div class="item-card-top"><strong style="color:' + gr.color + '">' + escHtml(eq.name) + '</strong><span style="color:' + gr.color + '">' + gr.name + '</span></div>' +
          '<div class="item-card-desc">' + app.EQUIP_SLOTS[eq.slot].name + " · " + ef.name + " +" + eq.value + ef.suffix + '</div>' +
          '<div class="item-card-actions">' +
            '<button type="button" class="btn btn-gold btn-sm" data-use-item="equip:' + idx + '">裝備</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-sell-equip="' + idx + '">賣出 (' + sellV + '靈石)</button>' +
            (eq.grade >= 3 ? '<button type="button" class="btn btn-pink btn-sm" data-consign-equip="' + idx + '">高價寄賣</button>' : "") +
          "</div></div>";
      }).join("")) + "</div>";
    } else if (itemsTab === "artifacts") {
      var ownedArts = w.intimateArtifacts || [];
      var pObjA = w.protagonist;
      var pLewdA = Math.floor((pObjA && pObjA.lewdness) || 0);
      var elixBag = w.carnalElixirs || {};
      var elixirShopHtml = '<div class="profile-section" style="margin-top:16px;"><h4>紅塵秘閣 · 合歡助興秘藥（雙修前可選用，亦可於九轉丹爐自煉）</h4>' +
        '<div class="item-grid">' + (app.CARNAL_ELIXIRS || []).map(function (el) {
          var ep = E.getShopPrice ? E.getShopPrice(el.price) : el.price;
          var haveE = elixBag[el.id] || 0;
          return '<div class="item-card">' +
            '<div class="item-card-top"><strong class="accent-pink">' + escHtml(el.name) + '</strong><span class="accent-jade">持有 ' + haveE + '</span></div>' +
            '<div class="item-card-desc">' + escHtml(el.desc) + '</div>' +
            '<div class="item-card-actions"><button type="button" class="btn btn-pink btn-sm" data-buy-elixir="' + el.id + '">直購 (' + ep + '靈石)</button></div>' +
          "</div>";
        }).join("") + "</div></div>";
      var markShopHtml = '<div class="profile-section" style="margin-top:16px;"><h4>主角小腹合歡靈紋烙印（當前淫蕩值 ' + pLewdA + '/100）</h4>' +
        '<div class="item-grid">' + Object.keys(app.CARNAL_MARKS || {}).map(function (mid) {
          var mk = app.CARNAL_MARKS[mid];
          var isCur = pObjA && pObjA.carnalMark === mid;
          var canM = !isCur && pLewdA >= mk.minLewd && w.money >= mk.price && !(pObjA && pObjA.postpartumDays > 0);
          return '<div class="item-card" style="' + (isCur ? "border-color:var(--rose);" : "") + '">' +
            '<div class="item-card-top"><strong style="color:' + mk.color + ';">' + escHtml(mk.name) + '</strong><span class="muted">需淫蕩 ' + mk.minLewd + '</span></div>' +
            '<div class="item-card-desc">' + escHtml(mk.desc) + '</div>' +
            '<div class="item-card-actions">' +
              (isCur ? '<span class="rel-pill rel-pill-spouse">主角已烙印</span>' : '<button type="button" class="btn btn-gold btn-sm" data-engrave-mark="0:' + mid + '"' + (!canM ? " disabled" : "") + '>烙印靈紋 (' + mk.price + '靈石)</button>') +
            "</div></div>";
        }).join("") + "</div></div>";
      body = '<div style="margin-bottom:12px;">紅塵秘閣珍藏共 <strong>' + ownedArts.length + ' / ' + (app.INTIMATE_ARTIFACTS || []).length + '</strong> 款（持有靈石：<strong class="accent-gold">' + app.formatNum(w.money) + '</strong>）' +
        ' · 收藏後將自動納入「雙修隨機助興道具池」，每回雙修／多人共修自動隨機啟用一款觸發專屬感官劇情與修煉加成！</div>' +
        '<div class="item-grid">' + (app.INTIMATE_ARTIFACTS || []).map(function (art) {
          var isOwned = ownedArts.indexOf(art.id) !== -1;
          return '<div class="item-card" style="' + (isOwned ? "border-color:var(--border-gold-strong);" : "") + '">' +
            '<div class="item-card-top"><strong class="' + (isOwned ? "accent-pink" : "accent-gold") + '">' + escHtml(art.name) + '</strong>' +
              '<span class="' + (isOwned ? "accent-jade" : "muted") + '">' + (isOwned ? "已入隨機池" : (art.price + " 靈石")) + "</span></div>" +
            '<div class="item-card-desc">' + escHtml(art.desc) + "</div>" +
            '<div class="item-card-actions">' +
              (!isOwned
                ? '<button type="button" class="btn btn-gold btn-sm" data-buy-art="' + art.id + '">購入珍藏 (' + art.price + '靈石)</button>'
                : '<span class="rel-pill rel-pill-near">雙修自動隨機啟用</span>') +
            "</div></div>";
        }).join("") + "</div>" + elixirShopHtml + markShopHtml;
    } else if (itemsTab === "shop") {
      var shopDisc = E.getSectPerkVal ? E.getSectPerkVal(8) : 0;
      var mystPrice = E.getShopPrice ? E.getShopPrice(800) : 800;
      body = '<div style="margin-bottom:12px;">當前持有：<strong class="accent-gold">' + app.formatNum(w.money) + ' 靈石</strong> · <strong class="accent-pink">' + w.yang + ' 點陽氣</strong>' +
        (shopDisc > 0 ? ' · <span class="accent-jade">修仙世家交好特權：坊市全品項 -' + shopDisc + '% 折讓！</span>' : "（全離線坊市，交好修仙世家可享折價）") + "</div>" +
        '<div class="item-grid">' +
        '<div class="item-card" style="border-color:var(--border-gold-strong);"><div class="item-card-top"><strong class="accent-gold">地下拍賣行 · 法寶盲拍</strong><span>' + mystPrice + ' 靈石</span></div>' +
          '<div class="item-card-desc">隨機競拍一件高階法寶，有機會拍得天階神器！</div>' +
          '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" data-buy="mysteryEquip:0:0">競拍 (' + mystPrice + '靈石)</button></div></div>' +
        app.DANS.map(function (d, i) {
          var dp = E.getShopPrice ? E.getShopPrice(d.price) : d.price;
          return '<div class="item-card"><div class="item-card-top"><strong>' + d.name + '</strong><span class="muted">持 ' + w.dans[i] + '</span></div>' +
            '<div class="item-card-desc">' + d.desc + '</div>' +
            '<div class="item-card-actions">' +
              '<button type="button" class="btn btn-outline btn-sm" data-buy="dan:' + i + ':0">' + dp + ' 靈石</button>' +
              (d.yangPrice ? '<button type="button" class="btn btn-pink btn-sm" data-buy="dan:' + i + ':1">' + d.yangPrice + ' 陽氣</button>' : "") +
            "</div></div>";
        }).join("") +
        app.ORES.map(function (o, i) {
          var op = E.getShopCommodityPrice ? E.getShopCommodityPrice("ore", i, w) : (E.getShopPrice ? E.getShopPrice(o.price) : o.price);
          return '<div class="item-card"><div class="item-card-top"><strong>靈材 · ' + o.name + '</strong><span class="muted">持 ' + w.ores[i] + '</span></div>' +
            '<div class="item-card-desc">鑄造本命劍素材</div>' +
            '<div class="item-card-actions"><button type="button" class="btn btn-outline btn-sm" data-buy="ore:' + i + ':0">' + op + ' 靈石</button></div></div>';
        }).join("") +
        "</div>";
    } else if (itemsTab === "market") {
      var ms = w.marketState || { trendId: "steady", herbMult: 1.0, oreMult: 1.0, hotHerbIdx: 0, hotOreIdx: 0 };
      var tObj = (E.MARKET_TRENDS && E.MARKET_TRENDS[ms.trendId]) || { name: "十宗商路平穩", desc: "九州商會貨源充裕。" };
      var hPctM = Math.round((ms.herbMult || 1) * 100);
      var oPctM = Math.round((ms.oreMult || 1) * 100);
      var mktBannerHtml = (app.SCENE_BANNERS && app.SCENE_BANNERS.spirit_market)
        ? renderSceneBannerHtml(app.SCENE_BANNERS.spirit_market, "九州商會行市 · 低買高賣套利")
        : "";
      var curMMkt = w.year * 12 + w.month;
      var consignLeftM = w.lastConsignMonth === curMMkt ? Math.max(0, 2 - (w.consignCountThisMonth || 0)) : 2;
      var barterReadyM = w.lastBarterMonth !== curMMkt;
      var mktProfM = (w.stats && w.stats.marketProfitTotal) || 0;
      var barterBoxHtml = '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #f6df87;">' +
        '<div class="stat-row" style="flex-wrap:wrap;gap:6px;"><strong class="accent-gold">九州暗市 · 以物易物（每月一次）</strong>' +
          '<span class="muted">本月高價寄賣剩餘 ' + consignLeftM + '/2（於「法寶」頁寄拍玄階以上）· 商道累計進帳 ' + app.formatNum(mktProfM) + ' 靈石</span></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">' +
          '<button type="button" class="btn btn-outline btn-xs" data-barter="herbs_to_dust"' + (!barterReadyM ? " disabled" : "") + '>任意 3 靈草 → 器魂石 ×2</button>' +
          '<button type="button" class="btn btn-outline btn-xs" data-barter="ores_to_key"' + (!barterReadyM ? " disabled" : "") + '>任意 4 靈材 → 上古秘鑰 ×1 ＋ 200 靈石</button>' +
          '<button type="button" class="btn btn-gold btn-xs" data-barter="dans_to_highdan"' + (!barterReadyM ? " disabled" : "") + '>任意 2 中低階丹 → 高階破境丹 ×1</button>' +
        "</div></div>";
      body = mktBannerHtml + '<div class="stat-card" style="margin-bottom:12px;">' +
          '<div class="stat-row"><strong class="accent-gold">本月九州行市 · ' + escHtml(tObj.name) + '</strong>' +
            '<span>持有靈石 <strong class="accent-gold">' + app.formatNum(w.money) + "</strong></span></div>" +
          '<div class="muted" style="margin-top:4px;">' + escHtml(tObj.desc) + '（靈草指數 ' + hPctM + '% · 靈材指數 ' + oPctM + '% ｜ 熱銷溢價 +25%：' +
            escHtml(app.HERBS[ms.hotHerbIdx || 0].name) + "、" + escHtml(app.ORES[ms.hotOreIdx || 0].name) + "）</div>" +
        "</div>" + barterBoxHtml +
        '<div class="profile-section" style="margin-top:0;border-top:none;padding-top:0;"><h4>靈草行市（低買高賣囤貨套利）</h4><div class="item-grid">' +
        app.HERBS.map(function (h, i) {
          var buyP = E.getMarketPrice ? E.getMarketPrice("herb", i, "buy", w) : h.price;
          var sellP = E.getMarketPrice ? E.getMarketPrice("herb", i, "sell", w) : Math.round(h.price * 0.78);
          var isHotH = ms.hotHerbIdx === i;
          return '<div class="item-card">' +
            '<div class="item-card-top"><strong>' + escHtml(h.name) + (isHotH ? ' <span class="rel-pill rel-pill-const">熱銷+25%</span>' : "") + '</strong><span class="muted">持 ' + (w.herbs[i] || 0) + "</span></div>" +
            '<div class="item-card-desc">買入 ' + buyP + ' 靈石 ｜ 收購 <strong class="accent-gold">' + sellP + " 靈石</strong></div>" +
            '<div class="item-card-actions">' +
              '<button type="button" class="btn btn-outline btn-xs" data-mkt-trade="herb:' + i + ':buy:1">買1</button>' +
              '<button type="button" class="btn btn-outline btn-xs" data-mkt-trade="herb:' + i + ':buy:5">買5</button>' +
              '<button type="button" class="btn btn-gold btn-xs" data-mkt-trade="herb:' + i + ':sell:1"' + ((w.herbs[i] || 0) <= 0 ? " disabled" : "") + '>賣1</button>' +
              '<button type="button" class="btn btn-gold btn-xs" data-mkt-trade="herb:' + i + ':sell:5"' + ((w.herbs[i] || 0) <= 0 ? " disabled" : "") + '>賣5</button>' +
            "</div></div>";
        }).join("") + '</div></div>' +
        '<div class="profile-section"><h4>鑄劍靈材行市</h4><div class="item-grid">' +
        app.ORES.map(function (o, i) {
          var buyO = E.getMarketPrice ? E.getMarketPrice("ore", i, "buy", w) : o.price;
          var sellO = E.getMarketPrice ? E.getMarketPrice("ore", i, "sell", w) : Math.round(o.price * 0.78);
          var isHotO = ms.hotOreIdx === i;
          return '<div class="item-card">' +
            '<div class="item-card-top"><strong>' + escHtml(o.name) + (isHotO ? ' <span class="rel-pill rel-pill-const">熱銷+25%</span>' : "") + '</strong><span class="muted">持 ' + (w.ores[i] || 0) + "</span></div>" +
            '<div class="item-card-desc">買入 ' + buyO + ' 靈石 ｜ 收購 <strong class="accent-gold">' + sellO + " 靈石</strong></div>" +
            '<div class="item-card-actions">' +
              '<button type="button" class="btn btn-outline btn-xs" data-mkt-trade="ore:' + i + ':buy:1">買1</button>' +
              '<button type="button" class="btn btn-outline btn-xs" data-mkt-trade="ore:' + i + ':buy:5">買5</button>' +
              '<button type="button" class="btn btn-gold btn-xs" data-mkt-trade="ore:' + i + ':sell:1"' + ((w.ores[i] || 0) <= 0 ? " disabled" : "") + '>賣1</button>' +
              '<button type="button" class="btn btn-gold btn-xs" data-mkt-trade="ore:' + i + ':sell:5"' + ((w.ores[i] || 0) <= 0 ? " disabled" : "") + '>賣5</button>' +
            "</div></div>";
        }).join("") + "</div></div>";
    }

    openSheet("儲物戒與離線坊市", tabs + body, "items");
  }

  // --- 5. Ranking Modal ---
  function openRankingModal() {
    var all = E.getAllPersons();
    var alive = all.filter(function (p) { return p.live && !p.fly; });
    var tabs =
      '<div class="tab-bar">' +
        '<button type="button" class="tab-btn' + (rankingTab === "realm" ? " active" : "") + '" data-rtab="realm">各境第一人</button>' +
        '<button type="button" class="tab-btn' + (rankingTab === "atk" ? " active" : "") + '" data-rtab="atk">天下武力榜</button>' +
        '<button type="button" class="tab-btn' + (rankingTab === "rookie" ? " active" : "") + '" data-rtab="rookie">百年新秀榜</button>' +
        '<button type="button" class="tab-btn' + (rankingTab === "kyushu" ? " active" : "") + '" data-rtab="kyushu">天機四榜</button>' +
        '<button type="button" class="tab-btn' + (rankingTab === "fly" ? " active" : "") + '" data-rtab="fly">上界飛升錄</button>' +
        '<button type="button" class="tab-btn' + (rankingTab === "harem" ? " active" : "") + '" data-rtab="harem">情緣與族譜樹</button>' +
        '<button type="button" class="tab-btn' + (rankingTab === "web" ? " active" : "") + '" data-rtab="web">紅塵星網圖</button>' +
        '<button type="button" class="tab-btn' + (rankingTab === "sectAffinity" ? " active" : "") + '" data-rtab="sectAffinity">九州宗門與散修回饋</button>' +
        '<button type="button" class="tab-btn' + (rankingTab === "worldNet" ? " active" : "") + '" data-rtab="worldNet">天下脈絡總覽</button>' +
      "</div>";

    var rowsHtml = "";
    if (rankingTab === "realm") {
      var cards = [];
      for (var lv = 8; lv >= 0; lv--) {
        var inRealm = alive.filter(function (p) { return p.levelL === lv; });
        if (inRealm.length === 0) continue;
        inRealm.sort(function (a, b) { return b.atk - a.atk; });
        var top = inRealm[0];
        cards.push(renderRankCard(app.REALMS[lv].name + "第一人", top));
      }
      rowsHtml = '<div class="people-grid">' + cards.join("") + "</div>";
    } else if (rankingTab === "atk") {
      var byAtk = alive.slice().sort(function (a, b) { return b.atk - a.atk; }).slice(0, 20);
      rowsHtml = '<div class="people-grid">' + byAtk.map(function (p, i) { return renderRankCard("第 " + (i + 1) + " 名", p); }).join("") + "</div>";
    } else if (rankingTab === "rookie") {
      var rookies = alive.filter(function (p) { return p.age <= 100; }).sort(function (a, b) { return b.atk - a.atk; }).slice(0, 20);
      rowsHtml = '<div class="people-grid">' + rookies.map(function (p, i) { return renderRankCard("新秀 #" + (i + 1), p); }).join("") + "</div>";
    } else if (rankingTab === "kyushu") {
      var kBoards = E.getKyushuLeaderboards ? E.getKyushuLeaderboards(E.world) : [];
      var canHoldCeremony = E.world && (E.world.lastRankingCeremonyYear || 0) < E.world.year;
      var prodsUi = E.getActiveFatedProdigies ? E.getActiveFatedProdigies(E.world) : [];
      var prodigyPanelHtml = '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #fc8181;">' +
        '<div class="stat-row"><strong class="accent-gold">當世氣運之子 · 天命競爭對手（大世黃金時代同代天驕）</strong>' +
          '<span class="abode-lv-badge">當世在位 ' + prodsUi.length + ' 位</span></div>' +
        '<div class="muted" style="margin-top:4px;margin-bottom:8px;">修仙大世氣運所鍾的絕世俊傑，每月修為精進神速且頻奪秘境頭條！你可選擇正道論道結盟、正面問劍奪取天命道韻，或暗林半路截胡其古窟機緣！</div>' +
        '<div class="abode-grid">' + (prodsUi.length ? prodsUi.map(function (pr) {
          var ar = (app.FATED_PRODIGY_ARCHETYPES && app.FATED_PRODIGY_ARCHETYPES[pr.prodigyArchetype]) || { title: "氣運之子", color: "#f6df87", desc: "" };
          return '<div class="abode-card" style="border-left:3px solid ' + ar.color + ';">' +
            '<div style="display:flex;gap:10px;align-items:center;">' +
              '<img src="' + app.getPortraitSrc(pr) + '" alt="" data-pid="' + pr.id + '" style="width:58px;height:58px;border-radius:8px;object-fit:cover;cursor:pointer;border:1px solid ' + ar.color + ';" />' +
              '<div style="flex:1;min-width:0;">' +
                '<div class="stat-row"><strong class="p-link" data-pid="' + pr.id + '" style="color:' + ar.color + ';">' + escHtml(pr.name) + '</strong><span class="abode-lv-badge">' + escHtml(ar.title) + ' · 氣運 ' + (pr.prodigyFortune || 75) + '</span></div>' +
                '<div class="muted" style="font-size:12px;margin-top:2px;">' + escHtml(E.getSectJobText(pr)) + ' · ' + escHtml(app.getRealmText(pr.levelL, pr.levelS)) + ' · 武力 ' + app.formatNum(pr.atk) + '</div>' +
              '</div></div>' +
            '<div class="item-card-desc" style="margin-top:5px;">' + escHtml(ar.desc) + '</div>' +
            '<div class="item-card-actions" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">' +
              '<button type="button" class="btn btn-gold btn-sm" data-prodigy-act="' + pr.id + ':befriend">論道結盟(每季)</button>' +
              '<button type="button" class="btn btn-pink btn-sm" data-prodigy-act="' + pr.id + ':duel">問劍奪運(鬥法)</button>' +
              '<button type="button" class="btn btn-danger btn-sm" data-prodigy-act="' + pr.id + ':snatch">暗林截胡(半年)</button>' +
            '</div></div>';
        }).join("") : '<div class="muted">大世氣運正在重新醞釀中……</div>') + "</div></div>";
      rowsHtml = prodigyPanelHtml + '<div class="stat-card" style="margin-bottom:12px;">' +
        '<div class="stat-row"><strong class="accent-gold">五年一度 · 九州天機揭榜大典（逢五年八月十五自動開榜）</strong>' +
          '<button type="button" class="btn btn-gold btn-sm" id="btn-kyushu-ceremony"' + (!canHoldCeremony ? " disabled" : "") + '>' + (canHoldCeremony ? "立即觀禮本屆揭榜結算" : ("第 " + E.world.year + " 年大典已結算")) + "</button></div>" +
        '<div class="muted" style="margin-top:4px;">任一金榜名列前三甲即可獲天機閣敕賞靈石、突破悟性、紅塵聲望，並吸引慕名修士特來結交！</div>' +
      "</div>" +
      '<div class="sect-perk-grid">' + kBoards.map(function (b) {
        var topRows = b.list.slice(0, 5).map(function (row, idx) {
          var isMe = row.person.isProtagonist;
          return '<div class="stat-row" style="padding:4px 0;border-bottom:1px dashed rgba(255,255,255,0.06);">' +
            '<span><strong class="' + (idx === 0 ? "accent-gold" : (idx < 3 ? "accent-pink" : "muted")) + '">#' + (idx + 1) + '</strong> ' +
              '<span class="p-link" data-pid="' + row.person.id + '" style="' + (isMe ? "font-weight:700;" : "") + '">' + escHtml(row.person.name) + (isMe ? "（你）" : "") + "</span></span>" +
            '<span class="muted" style="font-size:12px;">' + escHtml(row.detail) + "</span>" +
          "</div>";
        }).join("");
        return '<div class="sect-perk-card' + (b.protagRank > 0 && b.protagRank <= 3 ? " unlocked" : "") + '">' +
          '<div class="stat-row" style="margin-bottom:6px;"><strong class="accent-gold">' + escHtml(b.title) + '</strong>' +
            '<span class="abode-lv-badge">' + (b.protagRank > 0 ? ("你名列第 " + b.protagRank + " 名") : "暫未上榜") + "</span></div>" +
          topRows +
        "</div>";
      }).join("") + "</div>";
    } else if (rankingTab === "fly") {
      var flown = all.filter(function (p) { return p.fly; });
      rowsHtml = flown.length ? '<div class="people-grid">' + flown.map(function (p) { return renderRankCard("已飛升", p); }).join("") + "</div>"
        : '<div class="empty-state">目前尚無人飛升上界，天梯正待有緣人。</div>';
    } else if (rankingTab === "harem") {
      rowsHtml = renderFamilyTreeHtml();
    } else if (rankingTab === "web") {
      rowsHtml = renderStarWebHtml();
    } else if (rankingTab === "sectAffinity") {
      var affs = E.getAllSectAffinities ? E.getAllSectAffinities() : [];
      var repObj = E.world.reputation || { righteous: 0, demonic: 0, allure: 0 };
      rowsHtml = '<div class="muted" style="margin-bottom:10px;">與各宗門修士結交並提升好感，累積達 80 / 200 / 360 即解鎖 Lv.1～Lv.3 專屬門派永久加成！' +
        '（三維聲望：正道清譽 <strong class="accent-jade">' + repObj.righteous + '</strong> · 魔道威名 <strong class="accent-red">' + repObj.demonic + '</strong> · 紅塵艷名 <strong class="accent-pink">' + repObj.allure + "</strong>）</div>" +
        '<div class="sect-perk-grid">' + affs.map(function (af) {
          var sectInfo = app.SECTS[af.sectId] || {};
          return '<div class="sect-perk-card' + (af.tier > 0 ? " unlocked" : "") + '" style="border-left:3px solid ' + (sectInfo.accent || "#d8b372") + ';">' +
            '<div class="stat-row"><strong style="color:' + (sectInfo.accent || "#f6df87") + '">' + escHtml(af.sectName) + ' · ' + escHtml(af.perkName) + '</strong>' +
              '<span class="abode-lv-badge">Lv.' + af.tier + ' / 3</span></div>' +
            '<div style="font-size:12.5px;">' + escHtml(af.perkDesc) + "</div>" +
            '<div class="muted">累積好感 ' + af.totalLove + (af.nextThreshold ? (" / 下階需 " + af.nextThreshold) : "（已滿階）") + " · 交好 " + af.friendCount + " 人</div>" +
          "</div>";
        }).join("") + "</div>";
    } else if (rankingTab === "worldNet") {
      var wanted = alive.filter(function (x) { return !x.isProtagonist && x.wantedBounty > 0; });
      var seenFeud = {};
      var feuds = [];
      var seenPair = {};
      var pairs = [];
      var mastersList = [];
      for (var wi = 0; wi < alive.length; wi++) {
        var cur = alive[wi];
        if (cur.partnerId !== null && cur.partnerId !== undefined) {
          var sp = E.getPerson(cur.partnerId);
          var pk = cur.id < cur.partnerId ? (cur.id + ":" + cur.partnerId) : (cur.partnerId + ":" + cur.id);
          if (sp && sp.live && !seenPair[pk]) {
            seenPair[pk] = true;
            pairs.push(cur.name + "（" + app.ROLES[cur.role].name + "） × " + sp.name + "（" + app.ROLES[sp.role].name + "）");
          }
        }
        if (cur.enemyIds && cur.enemyIds.length) {
          for (var ei = 0; ei < cur.enemyIds.length; ei++) {
            var eid = cur.enemyIds[ei];
            var ep = E.getPerson(eid);
            var fk = cur.id < eid ? (cur.id + ":" + eid) : (eid + ":" + cur.id);
            if (ep && ep.live && !seenFeud[fk]) {
              seenFeud[fk] = true;
              feuds.push('<span class="p-link" data-pid="' + cur.id + '">' + escHtml(cur.name) + '</span> 與 <span class="p-link" data-pid="' + ep.id + '">' + escHtml(ep.name) + "</span> 結有血仇");
            }
          }
        }
        if (cur.discipleIds && cur.discipleIds.length) {
          var dNames = cur.discipleIds.map(function (did) { var d = E.getPerson(did); return d && d.live ? '<span class="p-link" data-pid="' + d.id + '">' + escHtml(d.name) + "</span>" : ""; }).filter(Boolean);
          if (dNames.length) {
            mastersList.push('<span class="p-link" data-pid="' + cur.id + '">' + escHtml(cur.name) + "</span>（" + escHtml(E.getSectJobText(cur)) + "）收徒：" + dNames.join("、"));
          }
        }
      }
      var dipList = (E.world && E.world.sectDiplomacy) ? E.world.sectDiplomacy : [];
      var dipHtml = dipList.length
        ? dipList.map(function (d) {
            var badgeCls = d.type === "alliance" ? "rel-pill rel-pill-near" : (d.type === "conflict" ? "rel-pill rel-pill-hostile" : "rel-pill");
            var badgeTxt = d.type === "alliance" ? "仙門同盟" : (d.type === "conflict" ? "邊境交鋒" : "靈脈商約");
            return '<div><span class="' + badgeCls + '">' + badgeTxt + '</span> ' + escHtml(d.title) + ' <span class="muted">（第 ' + (d.sinceYear || 1) + " 年起）</span></div>";
          }).join("")
        : '<div class="muted">目前十宗平靜無波。</div>';
      rowsHtml =
        '<div class="world-net-section"><h4>仙門合縱連橫外交局勢（' + dipList.length + ' 項）</h4>' +
          '<div class="world-net-list">' + dipHtml + "</div>" +
        "</div>" +
        '<div class="world-net-section"><h4>正氣盟通緝魔修賞格榜（' + wanted.length + ' 人）</h4>' +
          (wanted.length ? '<div class="people-grid">' + wanted.slice(0, 12).map(function (d) { return renderRankCard("賞格 " + d.wantedBounty + " 靈石", d); }).join("") + "</div>" : '<div class="muted">目前天下暫無通緝魔修。</div>') +
        "</div>" +
        '<div class="world-net-section"><h4>正在進行的宿敵恩怨（' + feuds.length + ' 組）</h4>' +
          '<div class="world-net-list">' + (feuds.length ? feuds.slice(0, 18).map(function (f) { return "<div>" + f + "</div>"; }).join("") : '<div class="muted">暫無宿敵恩怨。</div>') + "</div>" +
        "</div>" +
        '<div class="world-net-section"><h4>修仙界已結契道侶（' + pairs.length + ' 對）</h4>' +
          '<div class="world-net-list">' + (pairs.length ? pairs.slice(0, 18).map(function (p) { return "<div>" + escHtml(p) + "</div>"; }).join("") : '<div class="muted">暫無已結契道侶。</div>') + "</div>" +
        "</div>" +
        '<div class="world-net-section"><h4>天下名師與座下親傳（' + mastersList.length + ' 脈）</h4>' +
          '<div class="world-net-list">' + (mastersList.length ? mastersList.slice(0, 18).map(function (m) { return "<div>" + m + "</div>"; }).join("") : '<div class="muted">暫無師承紀錄。</div>') + "</div>" +
        "</div>";
    }

    openSheet("修仙界天驕榜單", tabs + rowsHtml, "ranking");
  }

  // Visual SVG Relationship Star-Web (supports filter chips & arbitrary NPC-centered viewpoint!)
  function renderStarWebHtml() {
    var w = E.world;
    var protag = w.protagonist;
    var center = (starWebCenterId && E.getPerson(starWebCenterId)) ? E.getPerson(starWebCenterId) : protag;
    if (!center) { center = protag; starWebCenterId = 0; }
    var all = E.getAllPersons();
    var innerNodes = [];
    var outerNodes = [];
    var used = {};
    used[center.id] = true;

    var addNode = function (arr, p, relLabel, color, dashed, group) {
      if (!p || used[p.id]) return;
      if (starWebFilter !== "all" && group !== starWebFilter) return;
      used[p.id] = true;
      arr.push({ p: p, relLabel: relLabel, color: color, dashed: !!dashed });
    };

    if (center.isProtagonist) {
      if (protag.partnerId !== null) addNode(innerNodes, E.getPerson(protag.partnerId), "正室道侶", "#f6df87", false, "lovers");
      (protag.concubineIds || []).forEach(function (cid) { addNode(innerNodes, E.getPerson(cid), "側君道伴", "#f687b3", false, "lovers"); });
      all.filter(function (x) { return !x.isProtagonist && x.specialType; }).forEach(function (sp) {
        addNode(innerNodes, sp, sp.specialType === "sword" ? "劍靈" : (sp.specialType === "dragon" ? "龍君" : "鳳君"), "#4fd1c5", false, "lovers");
      });
      if (protag.masterId !== null && protag.masterId !== undefined) addNode(innerNodes, E.getPerson(protag.masterId), "恩師", "#63b3ed", false, "family");
      (protag.parents || []).forEach(function (pid) { addNode(outerNodes, E.getPerson(pid), "生父雙親", "#68d391", false, "family"); });
      (protag.childrenIds || []).slice(0, 6).forEach(function (cid) { addNode(outerNodes, E.getPerson(cid), "親生愛子", "#68d391", false, "family"); });
      (protag.discipleIds || []).slice(0, 4).forEach(function (did) { addNode(outerNodes, E.getPerson(did), "座下弟子", "#63b3ed", false, "family"); });
      all.filter(function (x) { return !x.isProtagonist && x.live && x.isCauldron && !used[x.id]; }).slice(0, 4).forEach(function (cd) {
        addNode(outerNodes, cd, "靜室爐鼎", "#b794f4", true, "rivals");
      });
      all.filter(function (x) { return !x.isProtagonist && x.known && !used[x.id] && x.enemyIds && x.enemyIds.indexOf(0) !== -1; }).slice(0, 4).forEach(function (en) {
        addNode(outerNodes, en, "宿敵", "#ef6461", true, "rivals");
      });
      all.filter(function (x) { return !x.isProtagonist && x.known && !used[x.id] && x.love >= 20; })
        .sort(function (a, b) { return b.love - a.love; })
        .slice(0, Math.max(0, 12 - outerNodes.length))
        .forEach(function (lv) {
          addNode(outerNodes, lv, "知己 " + Math.floor(lv.love), "#fbb6ce", false, "lovers");
        });
    } else {
      // Arbitrary NPC-centered star-web viewpoint!
      if (center.partnerId !== null && center.partnerId !== undefined) addNode(innerNodes, E.getPerson(center.partnerId), "正室道侶", "#f6df87", false, "lovers");
      if (center.isConsortOfProtag) addNode(innerNodes, protag, "所侍仙主", "#f687b3", false, "lovers");
      if (center.isCauldron) addNode(innerNodes, protag, "爐鼎主人", "#b794f4", true, "rivals");
      if (center.known && center.love >= 20 && !used[0]) addNode(innerNodes, protag, "情誼 " + Math.floor(center.love), "#fbb6ce", false, "lovers");
      if (center.masterId !== null && center.masterId !== undefined) addNode(innerNodes, E.getPerson(center.masterId), "師尊", "#63b3ed", false, "family");
      (center.parents || []).forEach(function (pid) { addNode(outerNodes, E.getPerson(pid), "生父雙親", "#68d391", false, "family"); });
      (center.childrenIds || []).slice(0, 6).forEach(function (cid) { addNode(outerNodes, E.getPerson(cid), "親生子嗣", "#68d391", false, "family"); });
      (center.discipleIds || []).slice(0, 4).forEach(function (did) { addNode(outerNodes, E.getPerson(did), "門下弟子", "#63b3ed", false, "family"); });
      (center.enemyIds || []).slice(0, 5).forEach(function (eid) { addNode(outerNodes, E.getPerson(eid), "宿敵", "#ef6461", true, "rivals"); });
      // Fill with same-sect peers so every NPC web feels alive
      if (starWebFilter === "all") {
        all.filter(function (x) { return x.id !== center.id && !used[x.id] && x.live && !x.fly && x.fami === center.fami; })
          .sort(function (a, b) { return b.job - a.job || b.levelL - a.levelL; })
          .slice(0, Math.max(0, 8 - outerNodes.length))
          .forEach(function (peer) {
            addNode(outerNodes, peer, "同門同道", "#90cdf4", false, "all");
          });
      }
    }

    // If inner ring has space, pull top outer nodes in for visual balance
    while (innerNodes.length < 4 && outerNodes.length > 0) {
      innerNodes.push(outerNodes.shift());
    }

    var cx = 410, cy = 232;
    var defs = ['<clipPath id="clip-center-p"><circle cx="' + cx + '" cy="' + cy + '" r="30"/></clipPath>'];
    var lines = [];
    var nodes = [];

    var placeRing = function (list, radius, startAngle) {
      var n = list.length;
      if (n === 0) return;
      for (var i = 0; i < n; i++) {
        var item = list[i];
        var ang = startAngle + (Math.PI * 2 * i) / n;
        var nx = Math.round(cx + Math.cos(ang) * radius);
        var ny = Math.round(cy + Math.sin(ang) * radius);
        var cid = "clip-web-" + item.p.id;
        defs.push('<clipPath id="' + cid + '"><circle cx="' + nx + '" cy="' + ny + '" r="21"/></clipPath>');
        lines.push('<line x1="' + cx + '" y1="' + cy + '" x2="' + nx + '" y2="' + ny + '" stroke="' + item.color + '" stroke-width="' + (item.relLabel === "正室道侶" ? "2.6" : "1.6") + '" stroke-opacity="0.72"' + (item.dashed ? ' stroke-dasharray="5,4"' : "") + '/>');
        nodes.push(
          '<g class="web-node" data-open-person="' + item.p.id + '" style="cursor:pointer;">' +
            '<circle cx="' + nx + '" cy="' + ny + '" r="23" fill="#141822" stroke="' + item.color + '" stroke-width="2"/>' +
            '<image href="' + app.getPortraitSrc(item.p) + '" x="' + (nx - 21) + '" y="' + (ny - 21) + '" width="42" height="42" clip-path="url(#' + cid + ')" preserveAspectRatio="xMidYMid slice"/>' +
            '<rect x="' + (nx - 38) + '" y="' + (ny + 24) + '" width="76" height="16" rx="8" fill="rgba(12,15,22,0.88)" stroke="' + item.color + '" stroke-width="0.8"/>' +
            '<text x="' + nx + '" y="' + (ny + 35) + '" text-anchor="middle" fill="#f1ebe0" font-size="10.5" font-weight="600">' + escHtml(item.p.name) + '</text>' +
            '<text x="' + nx + '" y="' + (ny + 49) + '" text-anchor="middle" fill="' + item.color + '" font-size="9.5">' + escHtml(item.relLabel) + '</text>' +
          "</g>"
        );
      }
    };

    placeRing(innerNodes.slice(0, 8), 118, -Math.PI / 2);
    placeRing(outerNodes.slice(0, 12), 192, -Math.PI / 2 + 0.28);

    var centerNode =
      '<g data-open-person="' + center.id + '" style="cursor:pointer;">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="35" fill="none" stroke="#f6df87" stroke-width="1.5" stroke-opacity="0.45"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="32" fill="#141822" stroke="#f6df87" stroke-width="2.5"/>' +
        '<image href="' + app.getPortraitSrc(center) + '" x="' + (cx - 30) + '" y="' + (cy - 30) + '" width="60" height="60" clip-path="url(#clip-center-p)" preserveAspectRatio="xMidYMid slice"/>' +
        '<rect x="' + (cx - 42) + '" y="' + (cy + 33) + '" width="84" height="17" rx="8" fill="rgba(20,16,10,0.92)" stroke="#f6df87" stroke-width="1"/>' +
        '<text x="' + cx + '" y="' + (cy + 45) + '" text-anchor="middle" fill="#f6df87" font-size="11.5" font-weight="700">' + escHtml(center.name) + '</text>' +
      "</g>";

    var webToolbar =
      '<div class="star-web-toolbar">' +
        '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
          '<span class="muted">視角中心：<strong class="accent-gold">' + escHtml(center.name) + '</strong></span>' +
          (!center.isProtagonist ? '<button type="button" class="btn btn-gold btn-xs" data-web-center="0">返回主角視角</button>' : "") +
        "</div>" +
        '<div class="filter-chips-row" style="margin:0;">' +
          '<button type="button" class="filter-chip' + (starWebFilter === "all" ? " active" : "") + '" data-web-filter="all">全部星脈</button>' +
          '<button type="button" class="filter-chip' + (starWebFilter === "lovers" ? " active" : "") + '" data-web-filter="lovers">道侶側君知己</button>' +
          '<button type="button" class="filter-chip' + (starWebFilter === "family" ? " active" : "") + '" data-web-filter="family">師徒血脈</button>' +
          '<button type="button" class="filter-chip' + (starWebFilter === "rivals" ? " active" : "") + '" data-web-filter="rivals">爐鼎與宿敵</button>' +
        "</div>" +
      "</div>";

    var legend =
      '<div class="star-web-legend">' +
        '<span><i class="legend-dot" style="background:#f6df87"></i>正室道侶</span>' +
        '<span><i class="legend-dot" style="background:#f687b3"></i>側君道伴</span>' +
        '<span><i class="legend-dot" style="background:#4fd1c5"></i>契約靈伴</span>' +
        '<span><i class="legend-dot" style="background:#68d391"></i>親生子嗣</span>' +
        '<span><i class="legend-dot" style="background:#63b3ed"></i>師尊弟子</span>' +
        '<span><i class="legend-dot" style="background:#fbb6ce"></i>紅塵知己</span>' +
        '<span><i class="legend-dot" style="background:#b794f4"></i>靜室爐鼎</span>' +
        '<span><i class="legend-dot" style="background:#ef6461"></i>宿敵恩怨</span>' +
        '<span class="muted">（點擊頭像可詳閱人物並切換任意角色視角）</span>' +
      "</div>";

    return webToolbar + legend +
      '<div class="star-web-wrap">' +
        '<svg class="star-web-svg" viewBox="0 0 820 480">' +
          "<defs>" + defs.join("") + "</defs>" +
          '<circle cx="' + cx + '" cy="' + cy + '" r="118" fill="none" stroke="rgba(216,179,114,0.16)" stroke-dasharray="4,5"/>' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="192" fill="none" stroke="rgba(216,179,114,0.12)" stroke-dasharray="4,6"/>' +
          lines.join("") +
          nodes.join("") +
          centerNode +
        "</svg>" +
      "</div>";
  }

  function renderFamilyTreeHtml() {
    var w = E.world;
    var protag = w.protagonist;
    var all = E.getAllPersons();
    var parents = (protag.parents || []).map(function (id) { return E.getPerson(id); }).filter(Boolean);
    var daoPartner = protag.partnerId !== null ? E.getPerson(protag.partnerId) : null;
    var consorts = (protag.concubineIds || []).map(function (id) { return E.getPerson(id); }).filter(Boolean);
    var spirits = all.filter(function (p) { return !p.isProtagonist && p.specialType; });
    var children = (protag.childrenIds || []).map(function (id) { return E.getPerson(id); }).filter(Boolean);
    var disciples = (protag.discipleIds || []).map(function (id) { return E.getPerson(id); }).filter(Boolean);
    var lovers = all.filter(function (p) {
      return !p.isProtagonist && p.partnerId !== 0 && !p.isConsortOfProtag && !p.specialType && p.love >= 50 && (!p.parents || p.parents.indexOf(0) === -1) && (!protag.parents || protag.parents.indexOf(p.id) === -1);
    }).sort(function (a, b) { return b.love - a.love; });

    function tierBox(title, items, badgeFn) {
      if (!items.length) return "";
      return '<div class="family-tier"><div class="family-tier-title">' + title + '（' + items.length + '）</div>' +
        '<div class="family-nodes">' + items.map(function (p) { return renderRankCard(badgeFn(p), p); }).join("") + "</div></div>";
    }

    var childHtml = "";
    var grandchildren = [];
    if (children.length) {
      childHtml = '<div class="family-tier"><div class="family-tier-title">血脈子嗣譜系（共 ' + children.length + ' 子）</div>' +
        '<div class="family-nodes">' + children.map(function (c) {
          var otherParentId = (c.parents || []).find(function (pid) { return pid !== 0; });
          var otherP = otherParentId !== undefined ? E.getPerson(otherParentId) : null;
          var label = otherP ? "生父之一：" + otherP.name : "愛子";
          if (c.childrenIds && c.childrenIds.length) {
            c.childrenIds.forEach(function (gid) {
              var gc = E.getPerson(gid);
              if (gc && grandchildren.indexOf(gc) === -1) grandchildren.push(gc);
            });
          }
          return renderRankCard(label, c);
        }).join("") + "</div></div>";
    }

    var famBar = '<div class="filter-chips-row" style="margin-bottom:10px;">' +
      '<button type="button" class="filter-chip' + (familyFilter === "all" ? " active" : "") + '" data-fam-filter="all">全部脈絡</button>' +
      '<button type="button" class="filter-chip' + (familyFilter === "spouses" ? " active" : "") + '" data-fam-filter="spouses">正室與後宮側君</button>' +
      '<button type="button" class="filter-chip' + (familyFilter === "bloodline" ? " active" : "") + '" data-fam-filter="bloodline">雙親子嗣與孫輩</button>' +
      '<button type="button" class="filter-chip' + (familyFilter === "bonds" ? " active" : "") + '" data-fam-filter="bonds">靈伴師徒與知己</button>' +
    "</div>";

    var showSpouses = familyFilter === "all" || familyFilter === "spouses";
    var showBlood = familyFilter === "all" || familyFilter === "bloodline";
    var showBonds = familyFilter === "all" || familyFilter === "bonds";

    // Visual 3-Generation Bloodline Lineage Diagram
    var coParentsMap = {};
    var coParents = [];
    children.forEach(function (c) {
      var opId = (c.parents || []).find(function (pid) { return pid !== 0; });
      if (opId !== undefined && !coParentsMap[opId]) {
        var op = E.getPerson(opId);
        if (op) { coParentsMap[opId] = true; coParents.push(op); }
      }
    });
    var treeNodeHtml = function (p, cls, sub) {
      return '<div class="bt-node ' + cls + '" data-open-person="' + p.id + '">' +
        '<img src="' + app.getPortraitSrc(p) + '" alt="" />' +
        '<div class="bt-node-meta"><span class="bt-node-name">' + escHtml(p.name) + '</span><span class="bt-node-sub">' + escHtml(sub) + '</span></div>' +
      "</div>";
    };
    var visualTree = showBlood
      ? '<div class="bloodline-tree-box">' +
          '<div class="muted" style="text-align:center;margin-bottom:8px;font-size:12px;">仙族三代血脈樹狀圖（點擊任一人物頭像開啟詳情）</div>' +
          '<div class="bt-gen-row">' +
            treeNodeHtml(protag, "bt-protag", "第 " + (w.generation || 1) + " 代主角 · " + app.getRealmText(protag.levelL, protag.levelS)) +
            coParents.slice(0, 5).map(function (cp) { return treeNodeHtml(cp, "", "血脈生父"); }).join("") +
          "</div>" +
          (children.length > 0
            ? '<div class="bt-connector"></div><div class="bt-gen-row">' +
                children.map(function (ch) { return treeNodeHtml(ch, "bt-gen2", "二代愛子 · " + ch.age + "歲 · " + E.getLinggenText(ch)); }).join("") +
              "</div>"
            : '<div class="muted" style="text-align:center;margin-top:8px;font-size:11.5px;">尚無二代血脈子嗣，親密內射 15% 機率懷孕誕子後將於此展開世代枝幹。</div>') +
          (grandchildren.length > 0
            ? '<div class="bt-connector"></div><div class="bt-gen-row">' +
                grandchildren.map(function (gc) { return treeNodeHtml(gc, "bt-gen3", "三代愛孫 · " + gc.age + "歲"); }).join("") +
              "</div>"
            : "") +
        "</div>"
      : "";

    var body =
      famBar +
      visualTree +
      '<div class="family-tree-wrap">' +
        (showBlood ? tierBox("先代雙親長輩", parents, function () { return "生父"; }) : "") +
        (showSpouses ? (
          '<div class="family-tier"><div class="family-tier-title">本家主脈 · 主角（第 ' + (w.generation || 1) + ' 代）與正室道侶</div><div class="family-nodes">' +
            renderRankCard("主角" + (protag.pregnant ? " · 有孕" : ""), protag) +
            (daoPartner ? renderRankCard("正室道侶", daoPartner) : '<div class="empty-state" style="padding:12px;">尚未結契正室道侶（好感 ≥ 85 可主動求婚）</div>') +
          "</div></div>" +
          tierBox("後宮側君道伴（雙修效率 +20%）", consorts, function (p) { return "側君" + (p.pregnant ? " · 有孕" : ""); })
        ) : "") +
        (showBlood ? (childHtml + tierBox("第三代孫輩血脈（開枝散葉）", grandchildren, function () { return "愛孫"; })) : "") +
        (showBonds ? (
          tierBox("本命劍靈與契約神獸", spirits, function (p) { return p.specialType === "sword" ? "劍靈" : (p.specialType === "dragon" ? "龍君" : "鳳君"); }) +
          tierBox("座下入室弟子", disciples, function () { return "弟子"; }) +
          tierBox("傾心知己與情緣對象（好感 ≥ 50）", lovers, function (p) { return (p.pregnant ? "有孕 · " : "") + "好感 " + Math.floor(p.love); })
        ) : "") +
      "</div>";
    return body;
  }

  function renderRankCard(badge, p) {
    return '<div class="person-row-card" data-open-person="' + p.id + '">' +
      '<img src="' + app.getPortraitSrc(p) + '" style="filter:' + app.getPortraitFilter(p) + '" alt="' + escHtml(p.name) + '" />' +
      '<div style="flex:1;min-width:0;">' +
        '<div class="npc-name-row"><span class="rel-pill">' + escHtml(badge) + '</span> <strong>' + escHtml(p.name) + "</strong> " + roleBadgeHtml(p.role) + "</div>" +
        '<div class="npc-sub">' + escHtml(E.getSectJobText(p)) + " · " + app.getRealmText(p.levelL, p.levelS) + "</div>" +
        '<div class="muted">武力 ' + app.formatNum(p.atk) + " · " + p.age + "歲</div>" +
      "</div>" +
    "</div>";
  }

  // --- 6. Intimate Dual & Group Cultivation Modal (2P ~ 6P + Custom Venues + Props + 15% Creampie Pregnancy) ---
  function openIntimateModal(npcId) {
    var w = E.world;
    var protag = w.protagonist;
    var npc = E.getPerson(npcId);
    if (!npc || !npc.live) return;
    if (Boolean(npc.fly) !== Boolean(w.inImmortalRealm)) {
      showToast(w.inImmortalRealm ? (npc.name + " 尚在凡間九州，仙凡相隔無法雙修，可先於太虛仙域破界召引其飛升！") : (npc.name + " 已飛升太虛仙域，凡塵難以相見！"));
      return;
    }
    if (E.isPostpartum && E.isPostpartum(protag)) {
      showToast("你正處於" + (protag.postpartumKind === "miscarriage" ? "小產" : "產後") + "靜養保護期（尚餘 " + protag.postpartumDays + " 日），暫不可進行親密雙修！");
      return;
    }
    if (E.isPostpartum && E.isPostpartum(npc)) {
      showToast(npc.name + " 正處於" + (npc.postpartumKind === "miscarriage" ? "小產" : "產後") + "靜養保護期（尚餘 " + npc.postpartumDays + " 日），暫不可進行親密雙修！");
      return;
    }
    if (w.config) {
      if (w.config.lastVenue) selectedIntimateVenue = w.config.lastVenue;
      if (w.config.lastStyle) selectedIntimateStyle = w.config.lastStyle;
    }
    if (w.cauldronMasterId !== null) {
      showToast("你正被鎖靈紋囚作他人爐鼎，無法自主控制雙修，僅能被動承受強行採補或設法脫困！");
      return;
    }
    if (!npc.known && w.imprisonedBy !== npc.id && !npc.isCauldron) {
      showToast("你與 " + npc.name + " 素昧平生，無法進行親密雙修！");
      return;
    }

    var sect = app.SECTS[npc.fami];
    if (sect && sect.skill0Req && w.skills.skill0 < sect.skill0Req && !npc.specialType && !npc.isCauldron) {
      showToast("需先將《上善訣》升至 " + sect.skill0Req + " 級，方可與" + sect.name + "男修雙修！");
      return;
    }
    var threshold = E.getFeelThreshold(npc);
    if (npc.love < threshold && w.imprisonedBy !== npc.id && !npc.isCauldron) {
      showToast(npc.name + "對你好感尚未達標（需 " + threshold + "，目前 " + Math.floor(npc.love) + "），請先「增進感情」或送禮拜訪！");
      return;
    }

    // Nearby-only eligible extra companions for 3P ~ 6P group dual cultivation
    var nearbyInfo = (w.imprisonedBy !== null)
      ? { sceneLoc: E.getPersonLocation(npc, w), sceneLocName: E.getLocationName(E.getPersonLocation(npc, w)), nearby: [], distantCount: 0 }
      : E.getNearbyIntimatePartners(npc.id);
    var extraEligible = nearbyInfo.nearby.slice().sort(function (a, b) {
      if (a.partnerId === 0 && b.partnerId !== 0) return -1;
      if (a.isConsortOfProtag && !b.isConsortOfProtag) return -1;
      return b.love - a.love;
    });

    var state = {
      partnerIds: [npc.id],
      roleAssign: {}, // pid -> 'top' | 'bot'
      elixirId: ""
    };

    function initMemberRole(p, fallbackTop) {
      if (p.role === "gong") state.roleAssign[p.id] = "top";
      else if (p.role === "shou") state.roleAssign[p.id] = "bot";
      else if (!state.roleAssign[p.id]) state.roleAssign[p.id] = fallbackTop ? "top" : "bot";
    }

    var initPairEval = E.evaluatePairRoles(protag, npc, w.imprisonedBy === npc.id);
    if (initPairEval.forcedTopId === 0) {
      state.roleAssign[0] = "top"; state.roleAssign[npc.id] = "bot";
    } else if (initPairEval.forcedTopId === npc.id) {
      state.roleAssign[0] = "bot"; state.roleAssign[npc.id] = "top";
    } else if (initPairEval.canSwitch) {
      state.roleAssign[0] = "top"; state.roleAssign[npc.id] = "bot";
    } else {
      initMemberRole(protag, true);
      initMemberRole(npc, false);
    }

    function ensureDefaultRole(p) {
      if (p.role === "gong") { state.roleAssign[p.id] = "top"; return; }
      if (p.role === "shou") { state.roleAssign[p.id] = "bot"; return; }
      if (state.roleAssign[p.id]) return;
      state.roleAssign[p.id] = (state.roleAssign[0] === "top") ? "bot" : "top";
    }

    function renderSetupBody() {
      var partners = state.partnerIds.map(function (id) { return E.getPerson(id); }).filter(Boolean);
      var allMembers = [protag].concat(partners);
      var totalP = allMembers.length;
      var isGroup = totalP >= 3;
      var eff = E.getDualEfficiency(protag, npc, w);

      // Enforce pure gong/shou role locks in multi-partner mode; evaluate strict pair rules in 2P mode
      var pairEval = E.evaluatePairRoles(protag, npc, w.imprisonedBy === npc.id);
      if (isGroup) {
        for (var rm = 0; rm < allMembers.length; rm++) {
          var mem = allMembers[rm];
          if (mem.role === "gong") state.roleAssign[mem.id] = "top";
          else if (mem.role === "shou") state.roleAssign[mem.id] = "bot";
        }
      } else {
        if (pairEval.forcedTopId === 0) {
          state.roleAssign[0] = "top"; state.roleAssign[npc.id] = "bot";
        } else if (pairEval.forcedTopId === npc.id) {
          state.roleAssign[0] = "bot"; state.roleAssign[npc.id] = "top";
        }
      }

      var topIds = allMembers.filter(function (m) { return state.roleAssign[m.id] === "top"; }).map(function (m) { return m.id; });
      var botIds = allMembers.filter(function (m) { return state.roleAssign[m.id] !== "top"; }).map(function (m) { return m.id; });
      var canStart = isGroup ? (topIds.length >= 1 && botIds.length >= 1) : pairEval.allowed;

      var roleSection2P = "";
      if (!isGroup) {
        if (!pairEval.allowed) {
          roleSection2P = '<div class="form-group"><div class="role-conflict-banner"><strong>【攻受定位衝突 · 無法直接二人雙修】</strong><br/>' +
            escHtml(pairEval.reason) + "</div></div>";
        } else if (!pairEval.canSwitch) {
          var lockedTop = pairEval.forcedTopId === 0 ? protag : npc;
          var lockedBot = lockedTop.id === 0 ? npc : protag;
          var lockedEffPct = Math.round((E.getEffectivePregnancyRate ? E.getEffectivePregnancyRate(lockedTop, lockedBot, w) : app.PREGNANCY_CHANCE) * 100);
          var lockedRateTxt = lockedBot.contraceptiveBuff > 0
            ? "0%（避子茶生效）"
            : (lockedEffPct + "%" + (lockedEffPct > 0 && (lockedTop.fertilityBuff > 0 || lockedBot.fertilityBuff > 0) ? "（送子香生效）" : ""));
          roleSection2P = '<div class="form-group">' +
            '<label class="field-label">本次雙修攻受體位（依角色攻受定位自動鎖定）</label>' +
            '<div class="role-lock-banner">' +
              '<div><strong style="color:#90cdf4">' + escHtml(lockedTop.name) + '（攻）</strong> × <strong style="color:#fbcfe8">' + escHtml(lockedBot.name) + "（受）</strong></div>" +
              '<div style="margin-top:4px;">' + escHtml(pairEval.reason) + "</div>" +
              '<div class="muted" style="margin-top:4px;">內射時由 <strong>' + escHtml(lockedBot.name) + "</strong> 承接，受孕機率 " + lockedRateTxt +
                (lockedBot.rearVirgin ? " · 將初破後穴處男膜！" : "") + "</div>" +
            "</div>" +
          "</div>";
        } else {
          var pTopPct = Math.round((E.getEffectivePregnancyRate ? E.getEffectivePregnancyRate(protag, npc, w) : app.PREGNANCY_CHANCE) * 100);
          var nTopPct = Math.round((E.getEffectivePregnancyRate ? E.getEffectivePregnancyRate(npc, protag, w) : app.PREGNANCY_CHANCE) * 100);
          roleSection2P = '<div class="form-group">' +
            '<label class="field-label">本次雙修攻受體位（' + escHtml(pairEval.reason) + "）</label>" +
            '<div class="role-cards" style="grid-template-columns:1fr 1fr;">' +
              '<button type="button" class="role-card' + (state.roleAssign[0] === "top" ? " active" : "") + '" id="btn-pos-protag-top">' +
                '<span class="role-title" style="color:#5FA8D3">' + escHtml(protag.name) + '（攻） × ' + escHtml(npc.name) + '（受）</span>' +
                '<span class="role-desc">內射時 ' + escHtml(npc.name) + ' 受孕率 ' +
                  (npc.contraceptiveBuff > 0 ? "0%（避子茶生效）" : (pTopPct + "%" + (pTopPct > 0 && (protag.fertilityBuff > 0 || npc.fertilityBuff > 0) ? "（送子香生效）" : ""))) +
                  (npc.rearVirgin ? " · 將初破對方後穴處男膜！" : "") + "</span>" +
              "</button>" +
              '<button type="button" class="role-card' + (state.roleAssign[0] !== "top" ? " active" : "") + '" id="btn-pos-npc-top">' +
                '<span class="role-title" style="color:#E07A9A">' + escHtml(npc.name) + '（攻） × ' + escHtml(protag.name) + '（受）</span>' +
                '<span class="role-desc">內射時 ' + escHtml(protag.name) + ' 受孕率 ' +
                  (protag.contraceptiveBuff > 0 ? "0%（避子茶生效）" : (nTopPct + "%" + (nTopPct > 0 && (protag.fertilityBuff > 0 || npc.fertilityBuff > 0) ? "（送子香生效）" : ""))) +
                  (protag.rearVirgin ? " · 將初破你的後穴處男膜！" : "") + "</span>" +
              "</button>" +
            "</div>" +
          "</div>";
        }
      }

      var pairOrGroupHeader = isGroup
        ? '<div class="stat-card" style="margin-bottom:12px;border-color:var(--rose);">' +
            '<div class="stat-row"><strong class="accent-pink">' + totalP + 'P 多人合歡共修（最高 6P）</strong><span class="accent-gold">攻 ' + topIds.length + ' 人 × 受 ' + botIds.length + ' 人</span></div>' +
            '<div class="muted" style="margin-top:4px;">純攻／純受依角色本位自動固定；僅「互攻」角色可點擊右側按鈕自由切換攻受：</div>' +
            '<div class="group-role-grid" id="group-role-grid">' +
              allMembers.map(function (m) {
                var isTop = state.roleAssign[m.id] === "top";
                var roleCtrl = (m.role === "hu")
                  ? '<button type="button" class="btn-role-toggle ' + (isTop ? "is-top" : "is-bot") + '" data-toggle-grole="' + m.id + '">互攻：' + (isTop ? "攻" : "受") + "</button>"
                  : '<span class="role-locked-pill ' + (isTop ? "is-top" : "is-bot") + '">' + (m.role === "gong" ? "主攻 · 固定" : "主受 · 固定") + "</span>";
                return '<div class="group-role-card">' +
                  '<div style="display:flex;align-items:center;gap:7px;min-width:0;">' +
                    '<img src="' + app.getPortraitSrc(m) + '" alt="" />' +
                    '<div style="min-width:0;"><div style="font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escHtml(m.name) + '</div>' +
                    '<div class="muted" style="font-size:10px;">' + (m.rearVirgin ? "處子" : "已破") + (m.pregnant ? " · 有孕" : "") + "</div></div>" +
                  "</div>" +
                  roleCtrl +
                "</div>";
              }).join("") +
            "</div>" +
            (!canStart ? '<div class="role-conflict-banner" style="margin-top:8px;">多人合歡須同時具備至少 1 位攻方與 1 位受方！請加邀附近互補定位的男修，或將互攻成員切換體位。</div>' : "") +
          "</div>"
        : '<div class="intimate-pair">' +
            '<div class="intimate-avatar-box">' +
              '<img class="zoomable-portrait" data-lightbox-pid="0" src="' + app.getPortraitSrc(protag) + '" style="filter:' + app.getPortraitFilter(protag) + '" title="點擊鑑賞立繪" />' +
              '<div style="margin-top:6px;"><strong>' + escHtml(protag.name) + "</strong> " + roleBadgeHtml(protag.role) + "</div>" +
              '<div class="muted" style="font-size:11px;">' + (protag.rearVirgin ? "後穴處男膜完好" : "後穴已破") + "</div>" +
            "</div>" +
            '<div class="intimate-heart-mid">× 雙修交融 ×</div>' +
            '<div class="intimate-avatar-box">' +
              '<img class="zoomable-portrait" data-lightbox-pid="' + npc.id + '" src="' + app.getPortraitSrc(npc) + '" style="filter:' + app.getPortraitFilter(npc) + '" title="點擊鑑賞立繪" />' +
              '<div style="margin-top:6px;"><strong>' + escHtml(npc.name) + "</strong> " + roleBadgeHtml(npc.role) + "</div>" +
              '<div class="muted" style="font-size:11px;">' + (npc.rearVirgin ? "後穴處男膜完好" : "後穴已破") + "</div>" +
            "</div>" +
          "</div>" +
          '<div class="stat-card" style="margin-bottom:12px;">' +
            '<div class="stat-row"><span>對方精氣</span><strong>' + app.formatNum(npc.exp1) + " / " + app.formatNum(E.getMaxExp1(npc)) + "</strong></div>" +
            '<div class="stat-row" style="margin-top:4px;"><span>雙修轉化效率</span><strong class="accent-jade">' + eff + '%（默契 ' + (npc.sday || 0) + '）</strong></div>' +
            '<div class="stat-row" style="margin-top:4px;"><span>對方元陽／後穴</span><strong>' +
              (npc.lostYang ? "元陽已失" : '<span class="accent-gold">純淨元陽未失</span>') + " · " +
              (npc.rearVirgin ? '<span class="accent-pink">後穴處男膜完好</span>' : "後穴已破") +
            "</strong></div>" +
          "</div>" +
          roleSection2P;

      var isPureLoveInt = !!(E.getDestinyConfig && E.getDestinyConfig(w).pureLoveOnly);
      var distantHint = nearbyInfo.distantCount > 0
        ? '<div class="muted" style="margin-top:6px;">另有 ' + nearbyInfo.distantCount + ' 位紅心男修身在他宗，無法遠距參與；可至其個人資訊頁點選「飛鴿邀至洞府小住」或冊封側君同居靈峰！</div>'
        : "";
      var savedSquad = (w.config && w.config.savedSquadIds) || [];
      var squadPresetBar = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">' +
        '<button type="button" id="btn-save-squad" class="btn btn-outline btn-xs">儲存目前夥伴為常用小隊</button>' +
        '<button type="button" id="btn-load-squad" class="btn btn-secondary btn-xs"' + (!savedSquad.length ? " disabled" : "") + '>一鍵載入常用小隊 (' + savedSquad.length + "人)</button>" +
      "</div>";
      var inviteHtml = isPureLoveInt
        ? '<div class="stat-card" style="margin-bottom:12px;border-color:rgba(246,223,135,0.4);"><div class="muted">「一生一世」純愛單線模式：專情二人雙修（與正室道侶雙修效率 +60%），不開放 3P 以上多人共修。</div></div>'
        : '<div class="form-group">' +
            '<label class="field-label">邀請附近同修夥伴 · 場地：' + escHtml(nearbyInfo.sceneLocName) + '（當前 ' + totalP + 'P / 最高 6P，僅限身處附近、同居側君、隨身靈伴或小住洞府之紅心男修）</label>' +
            squadPresetBar +
            (extraEligible.length > 0
              ? '<div class="group-invite-list" id="group-invite-list">' +
                  extraEligible.slice(0, 14).map(function (ex) {
                    var picked = state.partnerIds.indexOf(ex.id) !== -1;
                    var badge = ex.partnerId === 0 ? "正室·" : (ex.isConsortOfProtag ? "側君·" : (ex.specialType ? "靈伴·" : (ex.guestUntilDay >= E.getTotalDays(w) ? "小住·" : "")));
                    return '<button type="button" class="group-invite-chip' + (picked ? " active" : "") + '" data-invite-pid="' + ex.id + '">' +
                      (picked ? "已選 · " : "+ ") + badge + escHtml(ex.name) + "（" + app.ROLES[ex.role].name + "）" +
                    "</button>";
                  }).join("") +
                "</div>"
              : '<div class="muted">目前「' + escHtml(nearbyInfo.sceneLocName) + '」附近暫無其他紅心可雙修男修。</div>') +
            distantHint +
          "</div>";

      var venueHtml = '<div class="form-group">' +
        '<label class="field-label">雙修場地景致</label>' +
        '<div class="group-invite-list" id="intimate-venue-list">' +
          '<button type="button" class="group-invite-chip' + (selectedIntimateVenue === "random" ? " active" : "") + '" data-ivenue="random" title="每回從已解鎖之絕美秘閣中隨機抽選場地">隨機秘境</button>' +
          (app.INTIMATE_VENUES || []).map(function (v) {
            var unlockedV = !E.isIntimateVenueUnlocked || E.isIntimateVenueUnlocked(v.id, w);
            return '<button type="button" class="group-invite-chip' + (selectedIntimateVenue === v.id ? " active" : "") + '" data-ivenue="' + v.id + '"' + (!unlockedV ? " disabled" : "") + ' title="' + escHtml(unlockedV ? v.desc : (v.unlockHint || v.desc)) + '">' + escHtml(v.name) + (!unlockedV ? " (未解鎖)" : "") + "</button>";
          }).join("") +
        "</div>" +
      "</div>";

      var ownedArtList = (app.INTIMATE_ARTIFACTS || []).filter(function (a) {
        return w.intimateArtifacts && w.intimateArtifacts.indexOf(a.id) !== -1;
      });
      var elixInv = w.carnalElixirs || {};
      var ownedElixirs = (app.CARNAL_ELIXIRS || []).filter(function (el) { return (elixInv[el.id] || 0) > 0; });
      var elixirPickerHtml = '<div class="form-group">' +
        '<label class="field-label">本場助興合歡秘藥（可選消耗 1 份 · 丹爐煉製或紅塵秘閣購得）</label>' +
        (ownedElixirs.length > 0
          ? '<div class="group-invite-list" id="intimate-elixir-list">' +
              '<button type="button" class="group-invite-chip' + (!state.elixirId ? " active" : "") + '" data-ielixir="">不用秘藥</button>' +
              ownedElixirs.map(function (el) {
                return '<button type="button" class="group-invite-chip' + (state.elixirId === el.id ? " active" : "") + '" data-ielixir="' + el.id + '" title="' + escHtml(el.desc) + '">' + escHtml(el.name) + " ×" + elixInv[el.id] + "</button>";
              }).join("") +
            "</div>"
          : '<div class="muted" style="font-size:12px;">尚無合歡秘藥存貨，可於「洞府 → 九轉丹爐」煉製或「道具 → 紅塵秘閣」購買催情散、催乳玉露、潤穴靈膏等！</div>') +
      "</div>";
      var pMkShow = protag.carnalMark && app.CARNAL_MARKS && app.CARNAL_MARKS[protag.carnalMark] ? app.CARNAL_MARKS[protag.carnalMark].name : "";
      var nMkShow = npc.carnalMark && app.CARNAL_MARKS && app.CARNAL_MARKS[npc.carnalMark] ? app.CARNAL_MARKS[npc.carnalMark].name : "";
      var markHintTxt = (pMkShow || nMkShow) ? (" · 靈紋加持：" + [pMkShow ? ("主角·" + pMkShow) : "", nMkShow ? (npc.name + "·" + nMkShow) : ""].filter(Boolean).join("／")) : "";
      var autoRandomBanner = '<div class="stat-card" style="margin-bottom:12px;border-color:rgba(224,122,154,0.45);background:rgba(224,122,154,0.08);">' +
        '<div class="stat-row"><strong class="accent-pink">雙修情趣與助興道具 · 全自動隨機抽選</strong><span class="accent-gold">已藏秘閣靈器 ' + ownedArtList.length + ' / ' + (app.INTIMATE_ARTIFACTS || []).length + '</span></div>' +
        '<div class="muted" style="margin-top:4px;">本場情趣韻味（溫柔／強勢／紅繩／靈玉／迷香）與房中助興靈器將由系統自動隨機搭配，無須手動點選' + escHtml(markHintTxt) + "。</div>" +
      "</div>";

      var html = pairOrGroupHeader + inviteHtml + venueHtml + elixirPickerHtml + autoRandomBanner +
        '<div class="stat-card" style="margin-bottom:12px;">' +
          '<div style="display:flex;flex-direction:column;gap:8px;">' +
            '<label class="toggle-inline" style="color:var(--text-main);">' +
              '<input type="checkbox" id="chk-intimate-creampie" checked />' +
              '<span><strong>親密內射交融</strong>（開啟時，每位受方被內射有 <strong class="accent-pink">' + Math.round((E.getEffectivePregnancyRate ? E.getEffectivePregnancyRate(null, null, w) : app.PREGNANCY_CHANCE) * 100) + '%</strong> 基礎機率受孕；關閉則體外斂息）</span>' +
            "</label>" +
            '<label class="toggle-inline" style="color:var(--text-main);">' +
              '<input type="checkbox" id="chk-intimate-long"' + ((w.config && w.config.intimateLength === "long") ? " checked" : "") + ' />' +
              '<span><strong>深度長篇文學模式（二人 1500–2000 字 / 多人 3000 字+）</strong>（濃烈香艷肉香文風、出身情韻、淫蕩度差異與攻受高潮描寫）</span>' +
            "</label>" +
          "</div>" +
        "</div>" +
        '<div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">' +
          (!isGroup ? '<button type="button" id="btn-do-continuous-dual" class="btn btn-outline"' + (!canStart ? " disabled" : "") + '>設為長期一起修煉</button>' : "") +
          '<button type="button" id="btn-do-immediate-dual" class="btn btn-pink"' + (!canStart ? " disabled" : "") + '>' + (isGroup ? ("立即展開 " + totalP + "P 帳中合歡") : "立即帳中親密溫存") + "</button>" +
        "</div>";

      $("modal-intimate-title").textContent = isGroup ? (totalP + "P 多人合歡共修設定") : ("親密雙修 · " + npc.name);
      $("modal-intimate-body").innerHTML = html;

      // Bind interactive setup handlers (only switchable pairs / hu members can toggle!)
      if ($("btn-pos-protag-top")) {
        $("btn-pos-protag-top").addEventListener("click", function () {
          state.roleAssign[0] = "top"; state.roleAssign[npc.id] = "bot";
          renderSetupBody();
        });
      }
      if ($("btn-pos-npc-top")) {
        $("btn-pos-npc-top").addEventListener("click", function () {
          state.roleAssign[0] = "bot"; state.roleAssign[npc.id] = "top";
          renderSetupBody();
        });
      }
      if ($("group-role-grid")) {
        $("group-role-grid").addEventListener("click", function (ev) {
          var btn = ev.target.closest("[data-toggle-grole]");
          if (!btn) return;
          var pid = parseInt(btn.getAttribute("data-toggle-grole"), 10);
          var memObj = E.getPerson(pid);
          if (!memObj || memObj.role !== "hu") return;
          state.roleAssign[pid] = (state.roleAssign[pid] === "top") ? "bot" : "top";
          renderSetupBody();
        });
      }
      if ($("btn-save-squad")) {
        $("btn-save-squad").addEventListener("click", function () {
          if (w.config) {
            w.config.savedSquadIds = state.partnerIds.slice();
            E.saveGame(true);
            showToast("已將目前 " + state.partnerIds.length + " 位雙修夥伴儲存為常用小隊！");
            renderSetupBody();
          }
        });
      }
      if ($("btn-load-squad")) {
        $("btn-load-squad").addEventListener("click", function () {
          var saved = (w.config && w.config.savedSquadIds) || [];
          var eligSet = {};
          extraEligible.forEach(function (x) { eligSet[x.id] = x; });
          var loaded = 0;
          for (var si = 0; si < saved.length; si++) {
            var sid = saved[si];
            if (sid === npc.id || state.partnerIds.indexOf(sid) !== -1) continue;
            if (eligSet[sid] && state.partnerIds.length < 5) {
              ensureDefaultRole(eligSet[sid]);
              state.partnerIds.push(sid);
              loaded++;
            }
          }
          showToast(loaded > 0 ? ("已載入 " + loaded + " 位附近常用小隊夥伴！") : "常用小隊夥伴目前不在附近或皆已選入。");
          renderSetupBody();
        });
      }
      if ($("group-invite-list")) {
        $("group-invite-list").addEventListener("click", function (ev) {
          var btn = ev.target.closest("[data-invite-pid]");
          if (!btn) return;
          var pid = parseInt(btn.getAttribute("data-invite-pid"), 10);
          var idx = state.partnerIds.indexOf(pid);
          if (idx !== -1) {
            state.partnerIds.splice(idx, 1);
          } else {
            if (state.partnerIds.length >= 5) {
              showToast("多人共修最高可至 6P（主角 + 5 位夥伴）！");
              return;
            }
            var obj = E.getPerson(pid);
            if (obj) ensureDefaultRole(obj);
            state.partnerIds.push(pid);
          }
          renderSetupBody();
        });
      }
      if ($("intimate-venue-list")) {
        $("intimate-venue-list").addEventListener("click", function (ev) {
          var btn = ev.target.closest("[data-ivenue]");
          if (!btn) return;
          selectedIntimateVenue = btn.getAttribute("data-ivenue");
          if (w.config) w.config.lastVenue = selectedIntimateVenue;
          $("intimate-venue-list").querySelectorAll("[data-ivenue]").forEach(function (b) {
            b.classList.toggle("active", b === btn);
          });
        });
      }
      if ($("intimate-elixir-list")) {
        $("intimate-elixir-list").addEventListener("click", function (ev) {
          var btn = ev.target.closest("[data-ielixir]");
          if (!btn) return;
          state.elixirId = btn.getAttribute("data-ielixir") || "";
          $("intimate-elixir-list").querySelectorAll("[data-ielixir]").forEach(function (b) {
            b.classList.toggle("active", b === btn);
          });
        });
      }

      if ($("btn-do-continuous-dual")) {
        $("btn-do-continuous-dual").addEventListener("click", function () {
          var topId = (state.roleAssign[0] === "top") ? 0 : npc.id;
          var creampie = $("chk-intimate-creampie").checked;
          if (E.setAction("act2", npc.id, { topId: topId, creampie: creampie })) {
            showToast("開始與 " + npc.name + " 長期一起修煉！");
            closeIntimateModal();
            renderAll();
          }
        });
      }

      $("btn-do-immediate-dual").addEventListener("click", function () {
        var creampie = $("chk-intimate-creampie").checked;
        var lengthMode = $("chk-intimate-long") && $("chk-intimate-long").checked ? "long" : "standard";
        if (w.config) w.config.intimateLength = lengthMode;
        var opts = { style: "random", lengthMode: lengthMode, venue: selectedIntimateVenue, artifactId: "random", elixirId: state.elixirId || "" };
        var scene;
        if (state.partnerIds.length === 1) {
          var soloTopId = (state.roleAssign[0] === "top") ? 0 : npc.id;
          scene = E.performImmediateIntimacy(npc.id, soloTopId, creampie, opts);
        } else {
          var allIds = [0].concat(state.partnerIds);
          var tIds = allIds.filter(function (id) { return state.roleAssign[id] === "top"; });
          var bIds = allIds.filter(function (id) { return state.roleAssign[id] !== "top"; });
          scene = E.performGroupIntimacy(state.partnerIds.slice(), tIds, bIds, creampie, opts);
        }
        if (!scene) return;
        renderIntimateStoryResult(state.partnerIds.slice(), scene);
      });
    }

    $("modal-backdrop").classList.remove("hidden");
    $("modal-intimate").classList.remove("hidden");
    syncUiPause();
    renderSetupBody();
  }

  function renderStoryFontBarHtml(charCount) {
    var sz = (E.world && E.world.config && E.world.config.storyFontSize) || "md";
    var rth = (E.world && E.world.config && E.world.config.readingTheme) || "dark";
    return '<div class="story-toolbar">' +
      '<span class="muted">' + (charCount ? "本文共 " + charCount + " 字" : "劇情鑑賞") + "</span>" +
      '<div class="font-size-group">' +
        '<span class="muted">底色：</span>' +
        '<button type="button" class="btn-font-sz' + (rth === "dark" ? " active" : "") + '" data-read-theme="dark">深墨</button>' +
        '<button type="button" class="btn-font-sz' + (rth === "parchment" ? " active" : "") + '" data-read-theme="parchment">宣紙</button>' +
        '<span class="muted" style="margin-left:6px;">字級：</span>' +
        '<button type="button" class="btn-font-sz' + (sz === "sm" ? " active" : "") + '" data-story-font="sm">小</button>' +
        '<button type="button" class="btn-font-sz' + (sz === "md" ? " active" : "") + '" data-story-font="md">中</button>' +
        '<button type="button" class="btn-font-sz' + (sz === "lg" ? " active" : "") + '" data-story-font="lg">大</button>' +
      "</div>" +
    "</div>";
  }

  function renderIntimateStoryResult(partnerIdsOrId, scene) {
    var partnerIds = Array.isArray(partnerIdsOrId) ? partnerIdsOrId : [partnerIdsOrId];
    var primaryNpcId = partnerIds[0];
    var sz = (E.world && E.world.config && E.world.config.storyFontSize) || "md";
    var rth = (E.world && E.world.config && E.world.config.readingTheme) || "dark";
    var totalChars = (scene.paragraphs || []).join("").length;
    var isProtagCaptive = !!(E.world && E.isProtagRestricted && E.isProtagRestricted(E.world));
    var hideTenderExtras = isProtagCaptive || !!scene.isForcedScene;
    var pillowHtml = "";
    if (!hideTenderExtras && scene.pillowChoices && scene.pillowChoices.length) {
      pillowHtml = '<div id="pillow-talk-box" class="pillow-choices-box">' +
        '<div class="accent-pink" style="font-weight:700;font-size:13px;">枕邊私語 · 事後互動抉擇</div>' +
        '<div class="choice-stack">' +
          scene.pillowChoices.map(function (ch, idx) {
            return '<button type="button" class="choice-btn-card" data-pillow-idx="' + idx + '">' +
              "<strong>" + escHtml(ch.label) + "</strong>" +
              "<span>" + escHtml(ch.desc) + "</span>" +
            "</button>";
          }).join("") +
        "</div>" +
      "</div>";
    }

    var tagsBar = (scene.tags && scene.tags.length)
      ? '<div class="mem-tags-row" style="justify-content:center;margin-bottom:8px;">' + scene.tags.map(function (tg) {
          return '<span class="mem-tag-pill">' + escHtml(tg) + "</span>";
        }).join("") + "</div>"
      : "";
    var bannerObjS = (scene.bannerKey && app.SCENE_BANNERS && app.SCENE_BANNERS[scene.bannerKey])
      ? app.SCENE_BANNERS[scene.bannerKey]
      : (app.pickSceneBanner ? app.pickSceneBanner(selectedIntimateVenue || "auto", { inImmortalRealm: E.world && E.world.inImmortalRealm }) : null);
    var html =
      renderSceneBannerHtml(bannerObjS, scene.isLongMode ? "深度長篇文學" : "帳中溫存") +
      '<div class="muted" style="margin-bottom:6px;text-align:center;">' + escHtml(scene.roleSummary) + "</div>" +
      tagsBar +
      renderStoryFontBarHtml(totalChars) +
      '<div class="story-scroll story-font-' + sz + (rth === "parchment" ? " theme-parchment" : "") + '">' +
        scene.paragraphs.map(function (para) { return "<p>" + escHtml(para) + "</p>"; }).join("") +
      "</div>" +
      '<div class="story-results' + (scene.becamePregnant ? " is-preg" : "") + '">' +
        scene.results.map(function (r) { return "<div>" + escHtml(r) + "</div>"; }).join("") +
      "</div>" +
      pillowHtml +
      '<div style="display:flex;gap:10px;justify-content:flex-end;margin-top:14px;">' +
        (!hideTenderExtras ? '<button type="button" class="btn btn-outline" id="btn-intimate-again">再續前緣</button>' : "") +
        '<button type="button" class="btn btn-gold" id="btn-intimate-done">' + (isProtagCaptive ? "咬牙忍辱退回暗室" : "收整衣衫") + "</button>" +
      "</div>";

    $("modal-intimate-title").textContent = scene.title;
    $("modal-intimate-body").innerHTML = html;

    var pBox = $("pillow-talk-box");
    if (pBox && scene.pillowChoices) {
      pBox.addEventListener("click", function (ev) {
        var btn = ev.target.closest("[data-pillow-idx]");
        if (!btn) return;
        var idx = parseInt(btn.getAttribute("data-pillow-idx"), 10);
        var ch = scene.pillowChoices[idx];
        if (!ch) return;
        if (partnerIds.length > 1) E.applyGroupPillowChoice(partnerIds, ch);
        else E.applyPillowChoice(primaryNpcId, ch);
        pBox.innerHTML = '<div class="accent-pink" style="font-weight:700;font-size:13px;margin-bottom:6px;">枕邊回應（' + escHtml(ch.desc) + '）</div>' +
          '<div style="line-height:1.85;font-family:var(--font-serif);color:#f3ece1;">' + escHtml(ch.reply) + "</div>";
        renderAll();
      });
    }

    if ($("btn-intimate-again")) $("btn-intimate-again").addEventListener("click", function () { openIntimateModal(primaryNpcId); });
    $("btn-intimate-done").addEventListener("click", closeIntimateModal);
    renderAll();
  }

  // --- 6c. Secret Realms Expedition (Companion Co-Op), Nine-Heavens Trial Tower & Monthly Sect Bounty Board ---
  function openExpeditionModal() {
    var w = E.world;
    var protag = w.protagonist;
    var clearedFloors = w.towerFloorCleared || 0;
    var tabs =
      '<div class="tab-bar">' +
        '<button type="button" class="tab-btn' + (expeditionTab === "realms" ? " active" : "") + '" data-etab="realms">八大秘境深層探險</button>' +
        '<button type="button" class="tab-btn' + (expeditionTab === "storyArcs" ? " active" : "") + '" data-etab="storyArcs">宿命連環卷</button>' +
        '<button type="button" class="tab-btn' + (expeditionTab === "tower" ? " active" : "") + '" data-etab="tower">九霄試煉塔 (' + clearedFloors + '/9)</button>' +
        '<button type="button" class="tab-btn' + (expeditionTab === "bounties" ? " active" : "") + '" data-etab="bounties">宗門月度懸賞板</button>' +
        '<button type="button" class="tab-btn' + (expeditionTab === "scheme" ? " active" : "") + '" data-etab="scheme">暗林算計 · 奪壽</button>' +
        '<button type="button" class="tab-btn' + (expeditionTab === "treasure" ? " active" : "") + '" data-etab="treasure">鬼市 · 藏寶 · 神識 · 盤口</button>' +
      "</div>";

    var body = "";
    if (expeditionTab === "realms") {
      var companions = E.getAllPersons().filter(function (x) {
        return E.isValidExpeditionCompanion ? E.isValidExpeditionCompanion(x, w) : (!x.isProtagonist && x.known && x.live && !x.fly && x.age >= 16 && !x.isCauldron && !E.isNpcAbducted(x) && !E.isPostpartum(x));
      }).sort(function (a, b) { return b.love - a.love; });
      var compOpts = '<option value="0">獨自輕裝前往</option>' + companions.slice(0, 25).map(function (c) {
        return '<option value="' + c.id + '"' + (expeditionCompanionId === c.id ? " selected" : "") + ">" +
          escHtml(c.name) + "（" + E.getSectJobText(c) + " · 武力 " + app.formatNum(c.atk) + "）</option>";
      }).join("");

      var lastRealmName = lastExpeditionResult ? (lastExpeditionResult.realm ? lastExpeditionResult.realm.name : (lastExpeditionResult.realmName || "秘境")) : "";
      var resBanner = lastExpeditionResult
        ? '<div class="story-results" style="margin-bottom:12px;' + (lastExpeditionResult.failed ? "border-color:#fc8181;background:rgba(229,62,62,0.14);" : "") + '">' +
            '<div class="' + (lastExpeditionResult.failed ? "accent-red" : "accent-gold") + '" style="font-weight:700;margin-bottom:4px;">最近歷練回報 · ' + escHtml(lastRealmName) + "</div>" +
            lastExpeditionResult.lines.map(function (l) { return "<div>" + escHtml(l) + "</div>"; }).join("") +
          "</div>"
        : "";

      var phenState = w.realmPhenomenon;
      var phenRealm = phenState ? (app.SECRET_REALMS || []).find(function (r) { return r.id === phenState.realmId; }) : null;
      var phenInfo = phenState ? (app.REALM_PHENOMENA || []).find(function (ph) { return ph.id === phenState.phenomenonId; }) : null;
      var dynBanKey = (phenRealm && app.getSecretRealmBannerKey) ? app.getSecretRealmBannerKey(phenRealm.id) : "bamboo";
      var dynRealmBanner = (app.SCENE_BANNERS && app.SCENE_BANNERS[dynBanKey]) || (app.SCENE_BANNERS && app.SCENE_BANNERS.bamboo) || null;
      var realmBannerHtml = dynRealmBanner ? renderSceneBannerHtml(dynRealmBanner, "八大秘境專屬水墨畫卷 · 天象異變與隱藏遺府") : "";
      var curMkR = w.year + "_" + w.month;
      var runsUsedR = (w.realmRunsMonthKey === curMkR ? (w.realmRunsThisMonth || 0) : 0);
      var totalExpDoneR = (w.stats && w.stats.expeditionCount) || 0;
      var phenBannerHtml = (phenRealm && phenInfo)
        ? '<div class="stat-card" style="margin-bottom:10px;border-left:3px solid ' + phenInfo.color + ';">' +
            '<div class="stat-row"><strong style="color:' + phenInfo.color + ';">本月秘境天象異變 · ' + escHtml(phenRealm.name) + '【' + escHtml(phenInfo.name) + '】</strong>' +
            '<span class="abode-lv-badge">累計秘境 ' + totalExpDoneR + ' 次 · 試煉塔 ' + clearedFloors + '/9 重 · 本月 ' + runsUsedR + '/3 · 秘鑰 ' + (w.realmKeys || 0) + '</span></div>' +
            '<div class="muted" style="margin-top:4px;">' + escHtml(phenInfo.desc) + '（通關第三層後可憑秘鑰或天象異變免費開啟「隱藏第四層 · 太古遺府」！）</div>' +
          "</div>"
        : '<div class="stat-card" style="margin-bottom:10px;"><div class="stat-row"><strong class="accent-gold">歷練累計進度</strong><span class="abode-lv-badge">累計秘境 ' + totalExpDoneR + ' 次 · 試煉塔 ' + clearedFloors + '/9 重 · 本月 ' + runsUsedR + '/3</span></div></div>';
      var curHalfYT = w.year * 2 + (w.month >= 7 ? 1 : 0);
      var canTombR = protag.levelL >= 1 && w.lastAncientTombHalfYear !== curHalfYT;
      var tombBannerHtml = '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #f6df87;">' +
        '<div class="stat-row" style="flex-wrap:wrap;gap:8px;align-items:center;">' +
          '<div><strong class="accent-gold">古修坐化遺府 · 三層禁制探秘</strong> <span class="abode-lv-badge">築基期以上 · 每半年一次</span></div>' +
          '<button type="button" id="btn-explore-tomb" class="btn btn-gold btn-sm"' + (!canTombR ? " disabled" : "") + '>' + (protag.levelL < 1 ? "需築基期以上" : (canTombR ? "破陣探尋坐化遺府" : "本半年已探遺府")) + "</button>" +
        "</div>" +
        '<div class="muted" style="margin-top:4px;">三層連環奇遇（外圍迷陣 → 荒廢古藥圃 → 坐化大能密室）：煉器／丹道資格可享無傷破陣與古藥滿載，然心魔過重恐遭太古殘魂暴起奪舍，需靠道心或本命劍靈反噬斬魂！</div>' +
      "</div>";
      var canAllianceR = w.lastAllianceHalfYear !== curHalfYT;
      var allianceBannerHtml = '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #f687b3;">' +
        '<div class="stat-row" style="flex-wrap:wrap;gap:8px;align-items:center;">' +
          '<div><strong class="accent-pink">秘境臨時同盟 · 分寶問心奇遇</strong> <span class="abode-lv-badge">每半年一次</span></div>' +
          '<button type="button" id="btn-realm-alliance" class="btn btn-pink btn-sm"' + (!canAllianceR ? " disabled" : "") + '>' + (canAllianceR ? "組隊共探險地 · 分寶問心" : "本半年已歷同盟奇遇") + "</button>" +
        "</div>" +
        '<div class="muted" style="margin-top:4px;">與陌生修仙同道臨時結盟合斬妖王，待古匣開啟瞬間直面人性考驗：信守約定五五平分結摯交、殺伐果斷強奪獨吞結血仇，或暗下散靈迷香連人帶寶反制！</div>' +
      "</div>";
      body = realmBannerHtml + phenBannerHtml + tombBannerHtml + allianceBannerHtml + '<div style="margin-bottom:12px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">' +
          '<span>持有靈石：<strong class="accent-gold">' + app.formatNum(w.money) + '</strong> · 深入八大秘境結識十宗男修、奪取靈紋重寶與隱藏遺府</span>' +
          '<div style="display:flex;align-items:center;gap:6px;"><span class="muted">同行旅伴：</span><select id="sel-exp-comp" style="width:auto;">' + compOpts + "</select></div>" +
        "</div>" +
        resBanner +
        '<div class="realm-grid">' + (app.SECRET_REALMS || []).map(function (rm) {
          var locked = protag.levelL < rm.minRealm;
          var isPhenHere = !!(phenRealm && phenRealm.id === rm.id && phenInfo);
          return '<div class="realm-card" style="border-left:3px solid ' + rm.color + ';' + (isPhenHere ? "box-shadow:0 0 0 1px " + phenInfo.color + " inset;" : "") + '">' +
            '<div>' +
              '<div class="stat-row"><strong style="color:' + rm.color + ';font-size:15px;">' + escHtml(rm.name) + '</strong><span class="mini-pill">風險：' + rm.risk + "</span></div>" +
              (isPhenHere ? ('<div style="margin-top:4px;"><span class="rel-pill" style="border-color:' + phenInfo.color + ';color:' + phenInfo.color + ';">本月異變 · ' + escHtml(phenInfo.name) + "</span></div>") : "") +
              '<div class="item-card-desc" style="margin-top:6px;">' + escHtml(rm.focus) + "</div>" +
              '<div class="muted" style="margin-top:6px;">門檻：' + app.REALMS[rm.minRealm].name + '期以上 · 盤纏 ' + rm.costMoney + " 靈石 · 3+1層互動歷練（5日）</div>" +
            "</div>" +
            '<div class="item-card-actions">' +
              '<button type="button" class="btn btn-gold btn-sm" data-run-realm="' + rm.id + '"' + ((locked || runsUsedR >= 3) ? " disabled" : "") + '>' + (locked ? ("需達" + app.REALMS[rm.minRealm].name + "期") : (runsUsedR >= 3 ? "本月已探滿3次" : "進入深層互動探險")) + "</button>" +
            "</div>" +
          "</div>";
        }).join("") + "</div>";
    } else if (expeditionTab === "tower") {
      var curMonthT = w.year * 12 + w.month;
      var lockedThisMonth = w.lastTowerMonth === curMonthT;
      body = '<div class="stat-card" style="margin-bottom:12px;">' +
          '<div class="stat-row"><span>九霄試煉塔 · 當前最高通關</span><strong class="accent-gold">第 ' + clearedFloors + ' / 9 重</strong></div>' +
          '<div class="muted" style="margin-top:4px;">每重採三回合策略鬥法死戰！首通即賜海量靈石、器魂石與對應高階法寶。<strong class="accent-red">警示：挑戰敗北將導致修為倒退 10%、武力重創並封禁試煉至下月！</strong></div>' +
          (lockedThisMonth ? '<div class="accent-red" style="margin-top:6px;font-weight:700;">本月已於試煉塔敗退負傷，須待下月方可再度入塔挑戰。</div>' : "") +
        "</div>" +
        '<div class="tower-grid">' + (app.TRIAL_TOWER_FLOORS || []).map(function (fl) {
          var isCleared = clearedFloors >= fl.floor;
          var isUnlocked = fl.floor <= clearedFloors + 1;
          var grObj = app.EQUIP_GRADES[fl.equipGrade] || app.EQUIP_GRADES[2];
          var cls = isCleared ? " cleared" : (isUnlocked ? " current" : " locked");
          return '<div class="tower-card' + cls + '">' +
            '<div>' +
              '<div class="stat-row"><strong class="accent-gold">' + escHtml(fl.name) + '</strong><span class="abode-lv-badge">' + (isCleared ? "已首通" : (isUnlocked ? "可挑戰" : "未解鎖")) + "</span></div>" +
              (fl.traitName ? '<div style="margin-top:4px;font-size:12px;color:#fbd38d;"><strong>層主詞條【' + escHtml(fl.traitName) + '】：</strong>' + escHtml(fl.traitDesc || "") + "</div>" : "") +
              '<div class="item-card-desc" style="margin-top:5px;">' + escHtml(fl.desc) + "</div>" +
              '<div class="muted" style="margin-top:6px;">守關境界：' + app.REALMS[fl.realmL].name + '期 · 首通賞：' + fl.money + '靈石 ＋ 器魂石×' + fl.dust + ' ＋ <span style="color:' + grObj.color + '">' + grObj.name + "法寶</span></div>" +
            "</div>" +
            '<div class="item-card-actions">' +
              '<button type="button" class="btn ' + (isCleared ? "btn-outline" : "btn-gold") + ' btn-sm" data-tower-floor="' + fl.floor + '"' + ((!isUnlocked || lockedThisMonth) ? " disabled" : "") + '>' +
                (!isUnlocked ? "需先破前重" : (lockedThisMonth ? "本月休養中" : (isCleared ? "再次切磋試煉" : "登塔迎戰"))) +
              "</button>" +
            "</div>" +
          "</div>";
        }).join("") + "</div>";
    } else if (expeditionTab === "bounties") {
      var bounties = w.bounties || [];
      body = '<div class="stat-card" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<span class="muted">每月 1 日自動刷新三項宗門懸賞委託（完成同計入宗門任務與 +15 貢獻；第 ' + w.year + ' 年 ' + w.month + ' 月）。</span>' +
          '<button type="button" class="btn btn-gold btn-sm" id="btn-jump-sect-tasks">前往完整「宗門任務堂」</button>' +
        '</div>' +
        '<div class="abode-grid">' + bounties.map(function (b, idx) {
          return '<div class="abode-card">' +
            '<div>' +
              '<div class="stat-row"><strong>' + escHtml(b.title) + '</strong><span class="abode-lv-badge">' + (b.done ? "已完成" : "可承接") + "</span></div>" +
              '<div class="item-card-desc" style="margin-top:6px;">' + escHtml(b.desc) + "</div>" +
              '<div style="margin-top:8px;font-size:12.5px;">報酬：<strong class="accent-gold">' + escHtml(b.rewardText) + "</strong></div>" +
            "</div>" +
            '<div class="item-card-actions">' +
              '<button type="button" class="btn ' + (b.done ? "btn-ghost" : "btn-gold") + ' btn-sm" data-do-bounty="' + idx + '"' + (b.done ? " disabled" : "") + '>' + (b.done ? "已領賞" : "承接並完成") + "</button>" +
            "</div>" +
          "</div>";
        }).join("") + "</div>";
    } else if (expeditionTab === "storyArcs") {
      var arcMetaMap = E.STORY_ARC_META || {};
      var arcStateMap = w.storyArcs || {};
      var canCrisis = protag.levelL >= 1 && w.lastAncientCrisisYear !== w.year;
      var crisisCardHtml = '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #fc8181;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">' +
          '<div><strong class="accent-gold">九州大勢 · 限時上古禁地現世（每年一次 · 築基以上）</strong>' +
          '<div class="muted" style="margin-top:3px;">攜道侶或紅心摯愛深入限時開啟的太古禁地！可雙劍合璧奪通靈套裝法寶、以陰陽雙修破開太古情陣或智取上古秘鑰！</div></div>' +
          '<button type="button" id="btn-ancient-crisis" class="btn btn-pink btn-sm"' + (!canCrisis ? " disabled" : "") + '>' + (protag.levelL < 1 ? "需達築基期" : (canCrisis ? "攜伴奔赴上古禁地奪寶" : "今年禁地已閉合")) + "</button>" +
        "</div>";
      body = crisisCardHtml + '<div class="stat-card" style="margin-bottom:12px;">' +
          '<strong class="accent-gold">長篇多章連環奇遇 · 宿命連環卷</strong>' +
          '<div class="muted" style="margin-top:4px;">取材經典修仙長篇小說脈絡，隨境界提升分三幕推進抉擇，終章可獲天階通靈重寶或令萬年古尊化形歸來加入仙途！</div>' +
        "</div>" +
        '<div class="abode-grid">' + Object.keys(arcMetaMap).map(function (aid) {
          var m = arcMetaMap[aid];
          var st = arcStateMap[aid] || { stage: 0, done: false };
          var curAct = !st.done && m.acts[st.stage] ? m.acts[st.stage] : null;
          var meetsLv = !!(curAct && protag.levelL >= curAct.minL);
          var actsListHtml = m.acts.map(function (a, ai) {
            var isDoneA = st.done || ai < st.stage;
            var isCurA = !st.done && ai === st.stage;
            return '<div style="margin-top:6px;padding:6px 8px;border-radius:6px;background:rgba(255,255,255,' + (isCurA ? "0.06" : "0.02") + ');border-left:2px solid ' + (isDoneA ? "#68d391" : (isCurA ? "#f6df87" : "rgba(255,255,255,0.12)")) + ';">' +
              '<div class="stat-row"><strong style="font-size:12.5px;color:' + (isDoneA ? "#68d391" : (isCurA ? "#f6df87" : "#a0aec0")) + ';">' + escHtml(a.name) + '</strong>' +
                '<span class="muted" style="font-size:11px;">' + (isDoneA ? "已完結" : ("需 " + app.REALMS[a.minL].name)) + "</span></div>" +
              '<div class="muted" style="font-size:12px;margin-top:2px;">' + escHtml(a.desc) + "</div>" +
            "</div>";
          }).join("");
          return '<div class="abode-card">' +
            '<div>' +
              '<div class="stat-row"><strong class="accent-gold">' + escHtml(m.title) + '</strong>' +
                '<span class="abode-lv-badge">' + (st.done ? "全三幕完結" : ("進度 " + st.stage + " / 3")) + "</span></div>" +
              actsListHtml +
            "</div>" +
            '<div class="item-card-actions">' +
              (st.done
                ? '<span class="accent-jade" style="font-size:12px;">本卷已圓滿收官</span>'
                : '<button type="button" class="btn btn-gold btn-sm" data-advance-arc="' + aid + '"' + (!meetsLv ? " disabled" : "") + '>' +
                    (meetsLv ? ("推進第 " + (st.stage + 1) + " 幕劇情") : ("需達 " + app.REALMS[curAct.minL].name)) +
                  "</button>") +
            "</div>" +
          "</div>";
        }).join("") + "</div>";
    } else if (expeditionTab === "scheme") {
      var dhS = E.getDaoHeartState ? E.getDaoHeartState(w) : { name: "凡心未定", color: "#A8A095", desc: "", expPct: 0, lvupAdd: 0, deathAdd: 0, net: 35 };
      var remLifeS = E.getRemainingLifespan ? E.getRemainingLifespan(protag) : 50;
      var curDayS = E.getTotalDays(w);
      var curQS = w.year * 4 + Math.floor((w.month - 1) / 3);
      var curHalfS = w.year * 2 + (w.month > 6 ? 1 : 0);
      var schemeReady = w.lastSchemeQuarter !== curQS;
      var diveReady = w.lastLongevityDiveHalfYear !== curHalfS;
      var medReady = w.lastDaoMeditateQuarter !== curQS;
      var schemeBanner = (app.SCENE_BANNERS && app.SCENE_BANNERS.cg_ambush_scheme)
        ? renderSceneBannerHtml(app.SCENE_BANNERS.cg_ambush_scheme, "殘酷修仙暗林 · 算計奪寶與向天爭壽") : "";
      var pactCard = w.bloodPact
        ? ('<div class="stat-card" style="margin-bottom:12px;border-color:rgba(252,129,129,0.65);background:rgba(229,62,62,0.12);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
            '<div><strong class="accent-red">【背負黑市天道血契 · 餘 ' + Math.max(0, w.bloodPact.dueDay - curDayS) + ' 日到期】</strong>' +
            '<div class="muted" style="margin-top:3px;">須於期滿前籌足 <strong class="accent-gold">' + app.formatNum(w.bloodPact.owe) + ' 靈石</strong>銷毀血契（現持 ' + app.formatNum(w.money) + ' 靈石），違約將遭天道血雷反噬與黑市追殺！</div></div>' +
            '<button type="button" id="btn-repay-blood-pact" class="btn btn-gold btn-sm"' + (w.money < w.bloodPact.owe ? " disabled" : "") + '>清償血契 (' + app.formatNum(w.bloodPact.owe) + '靈石)</button>' +
          "</div>")
        : "";
      var statusCard = '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid ' + dhS.color + ';">' +
        '<div class="stat-row"><strong style="color:' + dhS.color + ';">道心境階 · ' + escHtml(dhS.name) + '（道心 ' + Math.round((w.daoWill === undefined) ? 35 : w.daoWill) + ' / 心魔 ' + Math.round(w.heartDemon || 0) + '）</strong>' +
        '<span class="abode-lv-badge">剩餘壽元：' + (protag.levelL >= 9 ? "與天同壽" : (remLifeS + " 年")) + ' · 靈石 ' + app.formatNum(w.money) + '</span></div>' +
        '<div class="muted" style="margin-top:4px;">' + escHtml(dhS.desc) + '（修煉 ' + (dhS.expPct >= 0 ? "+" : "") + dhS.expPct + '% · 突破 ' + (dhS.lvupAdd >= 0 ? "+" : "") + dhS.lvupAdd + '% · 渡劫致死 ' + (dhS.deathAdd >= 0 ? "+" : "") + dhS.deathAdd + '%）</div>' +
      "</div>";
      var gambitHtml = '<div class="profile-section" style="margin-top:0;border-top:none;padding-top:0;"><h4>壽元逆命與道心淬煉（有限生命向天爭壽之絕境手段）</h4>' +
        '<div class="abode-grid">' + (app.LIFESPAN_GAMBITS || []).map(function (g) {
          var cgB = app.SCENE_BANNERS && app.SCENE_BANNERS[g.cgKey];
          var disabledG = false;
          var btnLblG = "立即施行" + (g.costMoney ? (" (" + g.costMoney + "靈石)") : "");
          if (g.id === "burn_origin_break") {
            var okExpG = protag.exp >= E.getMaxExp(protag) * 0.8 || remLifeS <= 25;
            disabledG = protag.levelL >= 9 || !okExpG;
            btnLblG = protag.levelL >= 9 ? "已證道飛升" : (okExpG ? "燃燒 5 年壽元孤注衝關" : "需修為≥80%或餘壽≤25年");
          } else if (g.id === "blood_pact_loan") {
            disabledG = !!w.bloodPact;
            btnLblG = w.bloodPact ? "已有未銷血契" : ("按血立誓借 " + (900 * (protag.levelL + 1)) + " 靈石＋破境丹");
          } else if (g.id === "harvest_longevity") {
            disabledG = !diveReady || w.money < g.costMoney;
            btnLblG = !diveReady ? "本半年已探古窟" : "孤闖古窟搏命奪壽 (180靈石)";
          } else if (g.id === "meditate_dao_will") {
            disabledG = !medReady || w.money < g.costMoney;
            btnLblG = !medReady ? "本季已斬念閉關" : "問心斬念煉道心 (150靈石)";
          }
          return '<div class="abode-card">' +
            '<div>' +
              (cgB ? ('<img src="' + cgB.src + '" alt="" style="width:100%;height:84px;object-fit:cover;border-radius:6px;margin-bottom:6px;cursor:pointer;" data-gal-zoom="' + escHtml(cgB.src) + '" data-gal-name="' + escHtml(cgB.name) + '" data-cg-key="' + escHtml(cgB.id) + '" />') : "") +
              '<strong class="accent-gold">' + escHtml(g.name) + '</strong>' +
              '<div class="item-card-desc" style="margin-top:5px;">' + escHtml(g.desc) + '</div>' +
            '</div>' +
            '<div class="item-card-actions"><button type="button" class="btn ' + (g.id === "burn_origin_break" || g.id === "blood_pact_loan" ? "btn-danger" : "btn-gold") + ' btn-sm" data-lifespan-gambit="' + g.id + '"' + (disabledG ? " disabled" : "") + '>' + escHtml(btnLblG) + "</button></div>" +
          "</div>";
        }).join("") + "</div></div>";

      var schemeTargets = E.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.age >= 16 && !x.specialType &&
          !x.isCauldron && !E.isNpcAbducted(x) && !E.isBloodKin(protag, x);
      }).sort(function (a, b) {
        var fa = (a.enemyIds && a.enemyIds.indexOf(0) !== -1) ? 100 : 0;
        var fb = (b.enemyIds && b.enemyIds.indexOf(0) !== -1) ? 100 : 0;
        return (fb + b.levelL * 5) - (fa + a.levelL * 5);
      });
      var tgtOpts = '<option value="0">自動挑選最有利目標</option>' + schemeTargets.slice(0, 30).map(function (t) {
        var foeTag = (t.enemyIds && t.enemyIds.indexOf(0) !== -1) ? " [宿敵]" : "";
        return '<option value="' + t.id + '">' + escHtml(t.name) + foeTag + "（" + app.getRealmText(t.levelL, t.levelS) + " · " + app.ROLES[t.role].name + "）</option>";
      }).join("");
      var schemeHtml = '<div class="profile-section"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<h4 style="margin:0;">修仙暗林 · 資源算計與黑吃黑謀略（每季一次 · ' + (schemeReady ? '<span class="accent-jade">本季可佈局</span>' : '<span class="muted">本季已佈局</span>') + '）</h4>' +
        '<div style="display:flex;align-items:center;gap:6px;"><span class="muted">算計目標：</span><select id="sel-scheme-target" style="width:auto;max-width:240px;">' + tgtOpts + "</select></div>" +
      "</div>" +
      '<div class="abode-grid">' + (app.XIANXIA_SCHEMES || []).map(function (s) {
        var cgS = app.SCENE_BANNERS && app.SCENE_BANNERS[s.cgKey];
        var disS = !schemeReady || w.money < s.costMoney || (s.id === "honey_trap_scheme" && protag.postpartumDays > 0);
        return '<div class="abode-card">' +
          '<div>' +
            (cgS ? ('<img src="' + cgS.src + '" alt="" style="width:100%;height:84px;object-fit:cover;border-radius:6px;margin-bottom:6px;cursor:pointer;" data-gal-zoom="' + escHtml(cgS.src) + '" data-gal-name="' + escHtml(cgS.name) + '" data-cg-key="' + escHtml(cgS.id) + '" />') : "") +
            '<strong class="accent-pink">' + escHtml(s.name) + '</strong>' +
            '<div class="item-card-desc" style="margin-top:5px;">' + escHtml(s.desc) + '</div>' +
          '</div>' +
          '<div class="item-card-actions"><button type="button" class="btn ' + (s.id === "honey_trap_scheme" ? "btn-pink" : "btn-outline") + ' btn-sm" data-exec-scheme="' + s.id + '"' + (disS ? " disabled" : "") + '>' + (!schemeReady ? "本季已佈局" : ("執行算計 (" + s.costMoney + "靈石)")) + "</button></div>" +
        "</div>";
      }).join("") + "</div></div>";

      var canUseDem = E.canUseDemonicArts ? E.canUseDemonicArts(w) : false;
      var banLvUi = Math.max(0, Math.min(3, w.demonicBannerLv || 0));
      var demReadyHY = w.lastDemonicArtHalfYear !== curHalfS;
      var demBanner = (app.SCENE_BANNERS && app.SCENE_BANNERS.cg_demonic_array)
        ? renderSceneBannerHtml(app.SCENE_BANNERS.cg_demonic_array, "魔道禁陣 · 萬魂陰兵與血祭法寶") : "";
      var demonicCard = '<div id="demonic-arts-card" class="profile-section" style="border-top-color:rgba(252,129,129,0.4);">' +
        demBanner +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
          '<h4 style="margin:0;color:#FC8181;">魔道禁術 · 血祭萬魂陰兵與圍剿反殺（魔域或魔威 ≥ 35 · 築基期 · 每半年一次）</h4>' +
          '<span class="abode-lv-badge">萬魂陰兵陣 Lv.' + banLvUi + ' / 3 · 當前魔威 ' + Math.round((w.reputation && w.reputation.demonic) || 0) + '</span>' +
        '</div>' +
        '<div class="muted" style="margin-bottom:8px;">萬魂陰兵陣每階永久提供總武力 +4%、策略鬥法陰兵噬魂增傷 +8%（當前總武力 +' + (banLvUi * 4) + '% / 噬魂 +' + (banLvUi * 8) + '%）。</div>' +
        '<div class="abode-grid">' + (app.DEMONIC_ARTS || []).map(function (da) {
          var isMaxBan = (da.id === "soul_banner" && banLvUi >= 3);
          var hasResD = w.money >= (da.costMoney || 0) && (!da.costDust || (w.spiritDust || 0) >= da.costDust);
          var disD = !canUseDem || protag.levelL < 1 || !demReadyHY || isMaxBan || !hasResD;
          var btnD = !canUseDem ? "需魔域或魔威≥35"
            : (protag.levelL < 1 ? "需築基期以上"
            : (isMaxBan ? "萬魂陣已臻 Lv.3"
            : (!demReadyHY ? "本半年已施法"
            : (!hasResD ? "靈石或魂石不足" : ("施展禁術 (" + da.costMoney + "石" + (da.costDust ? "+" + da.costDust + "魂" : "") + ")")))));
          return '<div class="abode-card" style="border-left:3px solid ' + da.color + ';">' +
            '<div><strong style="color:' + da.color + ';">' + escHtml(da.name) + '</strong>' +
            '<div class="item-card-desc" style="margin-top:5px;">' + escHtml(da.desc) + '</div></div>' +
            '<div class="item-card-actions"><button type="button" class="btn btn-danger btn-sm" data-demonic-art="' + da.id + '"' + (disD ? " disabled" : "") + '>' + escHtml(btnD) + "</button></div>" +
          "</div>";
        }).join("") + "</div></div>";

      body = schemeBanner + pactCard + statusCard + gambitHtml + schemeHtml + demonicCard;
    } else if (expeditionTab === "treasure") {
      var shardsT = w.treasureMapShards || 0;
      var curQT = w.year * 4 + Math.floor((w.month - 1) / 3);
      var canBuySh = w.lastShardBuyQuarter !== curQT && w.money >= 380;
      var canLaunchMap = shardsT >= 4;
      var canScanD = protag.levelL >= 4 && w.lastDivineScanQuarter !== curQT && w.money >= 200;
      var warnDaysLeft = Math.max(0, (w.divineWarnUntilDay || 0) - E.getTotalDays(w));
      var disguiseDaysLeft = Math.max(0, (w.disguiseUntilDay || 0) - E.getTotalDays(w));
      var gmBought = w.ghostMarketBought || {};
      var ghostCard = '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #D6BCFA;">' +
        '<div class="stat-row"><strong style="color:#D6BCFA;">九幽鬼市黑拍 · 暗夜禁藥奇寶（每季各限購 1 次）</strong>' +
          '<span class="abode-lv-badge">' + (disguiseDaysLeft > 0 ? ("幻形隱匿餘 " + disguiseDaysLeft + " 日") : ("持有靈石 " + app.formatNum(w.money))) + "</span></div>" +
        '<div class="muted" style="margin-top:4px;">深夜戴面具潛入九州地下鬼市，可購易容丹洗脫通緝防伏擊、密卷集殘圖、禁香聚陽氣或開無名鬼棺豪賭靈紋重寶。</div>' +
        '<div class="abode-grid" style="margin-top:8px;">' + (app.GHOST_MARKET_ITEMS || []).map(function (gm) {
          var isBought = !!gmBought[curQT + "_" + gm.id];
          var canAffGm = !isBought && w.money >= gm.costMoney;
          return '<div class="abode-card" style="border-left:3px solid ' + gm.color + ';">' +
            '<div><div class="stat-row"><strong style="color:' + gm.color + ';">' + escHtml(gm.name) + '</strong><span class="abode-lv-badge">' + (isBought ? "本季已購罄" : (gm.costMoney + " 靈石")) + "</span></div>" +
            '<div class="item-card-desc" style="margin-top:4px;">' + escHtml(gm.desc) + "</div></div>" +
            '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" data-ghost-buy="' + gm.id + '"' + (!canAffGm ? " disabled" : "") + '>' + (isBought ? "本季已購罄" : (w.money < gm.costMoney ? "靈石不足" : ("暗市購入 (" + gm.costMoney + "石)"))) + "</button></div>" +
          "</div>";
        }).join("") + "</div></div>";
      var matchA = E.ensureArenaMatchup ? E.ensureArenaMatchup(w) : null;
      var fAObj = matchA ? E.getPerson(matchA.idA) : null;
      var fBObj = matchA ? E.getPerson(matchA.idB) : null;
      var canWager = w.lastArenaWagerSeason !== curQT && !!fAObj && !!fBObj;
      var hasBreakTf = (w.talismans && w.talismans.break_armor) || 0;

      var treasureCard = '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #f6df87;">' +
        '<div class="stat-row"><strong class="accent-gold">太古藏寶圖 · 上古殘圖拼湊（集齊 4 片啟程尋寶）</strong><span class="abode-lv-badge">已集 ' + shardsT + ' / 4 片</span></div>' +
        '<div class="muted" style="margin-top:4px;">殘圖來源：散修探墟、身外化身四海尋寶、出竅神識靈眼探寶，或每季於雲夢暗市蒐購 1 片。拼成完整藏寶圖可親破太古仙帝三殿奪取套裝重寶、極品丹藥或沉睡異火！</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
          '<button type="button" id="btn-buy-shard" class="btn btn-outline btn-sm"' + (!canBuySh ? " disabled" : "") + '>' + (w.lastShardBuyQuarter === curQT ? "本季暗市殘圖已購" : "雲夢暗市蒐購殘圖 (380靈石)") + "</button>" +
          '<button type="button" id="btn-launch-treasure" class="btn btn-gold btn-sm"' + (!canLaunchMap ? " disabled" : "") + '>' + (canLaunchMap ? "拼齊殘圖 · 啟程太古藏寶遺跡！" : ("尚缺 " + (4 - shardsT) + " 片上古殘圖")) + "</button>" +
        "</div></div>";

      var divineCard = '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #90CDF4;">' +
        '<div class="stat-row"><strong style="color:#90CDF4;">元神出竅 · 千里神識掃描（出竅期解鎖 · 每季一次 · 200 靈石）</strong>' +
          '<span class="abode-lv-badge">' + (warnDaysLeft > 0 ? ("神識預警餘 " + warnDaysLeft + " 日") : (protag.levelL < 4 ? "需出竅期" : (w.lastDivineScanQuarter === curQT ? "本季已施展" : "元神充盈"))) + "</span></div>" +
        '<div class="abode-grid" style="margin-top:8px;">' + (app.DIVINE_SCAN_MODES || []).map(function (dm) {
          return '<div class="abode-card" style="border-left:3px solid ' + dm.color + ';">' +
            '<div><strong style="color:' + dm.color + ';">' + escHtml(dm.name) + '</strong>' +
            '<div class="item-card-desc" style="margin-top:4px;">' + escHtml(dm.desc) + '</div></div>' +
            '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" data-divine-scan="' + dm.id + '"' + (!canScanD ? " disabled" : "") + '>' + (protag.levelL < 4 ? "需達出竅期" : (w.lastDivineScanQuarter === curQT ? "本季已掃描" : "施展神識掃描 (200石)")) + "</button></div>" +
          "</div>";
        }).join("") + "</div></div>";

      var arenaCard = '<div class="stat-card" style="border-left:3px solid #fc8181;">' +
        '<div class="stat-row"><strong class="accent-pink">九州演武台 · 本季焦點對決盤口與暗中助威（每季一次）</strong><span class="abode-lv-badge">' + (w.lastArenaWagerSeason === curQT ? "本季已開獎" : "開盤押注中") + "</span></div>" +
        (fAObj && fBObj
          ? '<div class="abode-grid" style="margin:8px 0;">' +
              '<div class="abode-card" style="border-left:3px solid #90CDF4;">' +
                '<div class="stat-row"><strong class="p-link" data-pid="' + fAObj.id + '">' + escHtml(fAObj.name) + '（甲方）</strong><span class="abode-lv-badge">賠率 ' + matchA.oddsA + '×</span></div>' +
                '<div class="muted" style="margin-top:4px;">' + escHtml(E.getSectJobText(fAObj)) + ' · ' + app.getRealmText(fAObj.levelL, fAObj.levelS) + ' · 武力 ' + app.formatNum(fAObj.atk) + '</div>' +
              "</div>" +
              '<div class="abode-card" style="border-left:3px solid #fc8181;">' +
                '<div class="stat-row"><strong class="p-link" data-pid="' + fBObj.id + '">' + escHtml(fBObj.name) + '（乙方）</strong><span class="abode-lv-badge">賠率 ' + matchA.oddsB + '×</span></div>' +
                '<div class="muted" style="margin-top:4px;">' + escHtml(E.getSectJobText(fBObj)) + ' · ' + app.getRealmText(fBObj.levelL, fBObj.levelS) + ' · 武力 ' + app.formatNum(fBObj.atk) + '</div>' +
              "</div>" +
            "</div>" +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
              '<select id="sel-wager-stake" style="width:auto;min-width:120px;"><option value="200">押注 200 靈石</option><option value="500">押注 500 靈石</option><option value="1000">押注 1000 靈石</option></select>' +
              '<select id="sel-wager-assist" style="flex:1;min-width:200px;"><option value="none">單純觀戰押注（無額外手段）</option><option value="boost_ally">暗贈符丹助陣（勝率 +22% · 對方好感 +12 · ' + (hasBreakTf > 0 ? "耗破甲符×1" : "耗250靈石") + '）</option><option value="sabotage_foe">神識干擾敵手（勝率 +18% · 心魔+3/魔威+5 · 25%敗露結仇）</option></select>' +
              '<button type="button" class="btn btn-gold btn-sm" data-wager-side="A"' + (!canWager ? " disabled" : "") + '>押「' + escHtml(fAObj.name) + '」勝</button>' +
              '<button type="button" class="btn btn-pink btn-sm" data-wager-side="B"' + (!canWager ? " disabled" : "") + '>押「' + escHtml(fBObj.name) + '」勝</button>' +
            "</div>"
          : '<div class="muted" style="margin-top:6px;">本季九州演武台休市。</div>') +
      "</div>";

      var eraCurObj = (app.WORLD_ERAS && app.WORLD_ERAS[w.worldEra]) || { name: "仙界安瀾", color: "#C8D6E5", desc: "天地靈氣平穩流轉。" };
      var canEraInt = w.lastEraInterveneYear !== w.year;
      var canSoulSz = protag.levelL >= 1 && (w.year - (w.lastSoulSeizureYear || -99)) >= 2;
      var xjTierK = E.getSectAffinity ? E.getSectAffinity(5, w).tier : 0;
      var karmaCost = xjTierK >= 2 ? 180 : 260;
      var canKarma = protag.levelL >= 1 && w.lastKarmaQuarter !== curQT && w.money >= karmaCost;

      var v54WorldOpsCard = '<div class="abode-grid" style="margin-bottom:12px;">' +
        '<div class="abode-card" style="border-left:3px solid ' + (eraCurObj.color || "#F6DF87") + ';">' +
          '<div><div class="stat-row"><strong style="color:' + (eraCurObj.color || "#F6DF87") + ';">天地大勢 · ' + escHtml(eraCurObj.name) + '（每年一次）</strong>' +
            '<span class="abode-lv-badge">' + (canEraInt ? "可出手應劫" : "本年已應劫") + '</span></div>' +
          '<div class="item-card-desc" style="margin-top:4px;">' + escHtml(eraCurObj.desc) + ' 可主動出面平劫奪寶、趁亂牟利或濟世聚氣！</div></div>' +
          '<div class="item-card-actions"><button type="button" id="btn-era-intervene" class="btn btn-gold btn-sm"' + (!canEraInt ? " disabled" : "") + '>' + (canEraInt ? "出手應對本年天地大勢" : "本年已應劫平亂") + '</button></div>' +
        '</div>' +
        '<div class="abode-card" style="border-left:3px solid #FC8181;">' +
          '<div><div class="stat-row"><strong style="color:#FC8181;">太古殘玉 · 奪舍反殺試煉（築基期 · 每 2 年一次）</strong>' +
            '<span class="abode-lv-badge">殘識 ' + (w.ancientSoulSeals || 0) + '/3 · 底蘊 +' + Math.min(18, (w.soulDevourCount || 0) * 3) + '%</span></div>' +
          '<div class="item-card-desc" style="margin-top:4px;">探查古玉中沉睡的太古殘魂：憑道心逆吞奪舍者獲永久武力底蘊、祭鎖魂陣煉成太古殘識助煉丹繪符，或割壽換取重寶！</div></div>' +
          '<div class="item-card-actions"><button type="button" id="btn-soul-seizure" class="btn btn-danger btn-sm"' + (!canSoulSz ? " disabled" : "") + '>' + (protag.levelL < 1 ? "需達築基期" : (canSoulSz ? "直面太古殘魂奪舍死劫" : "神識沉澱冷卻中")) + '</button></div>' +
        '</div>' +
      '</div>';

      var karmaCard = '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #68D391;">' +
        '<div class="stat-row"><strong style="color:#68D391;">天機因果推演壇（築基期 · 每季一次 · ' + karmaCost + ' 靈石' + (xjTierK >= 2 ? " · 星機閣折讓" : "") + '）</strong>' +
          '<span class="abode-lv-badge">' + (protag.levelL < 1 ? "需築基期" : (w.lastKarmaQuarter === curQT ? "本季已推演" : "星盤就緒")) + '</span></div>' +
        '<div class="abode-grid" style="margin-top:8px;">' + (app.KARMA_MODES || []).map(function (km) {
          return '<div class="abode-card" style="border-left:3px solid ' + km.color + ';">' +
            '<div><strong style="color:' + km.color + ';">' + escHtml(km.name) + '</strong>' +
            '<div class="item-card-desc" style="margin-top:4px;">' + escHtml(km.desc) + '</div></div>' +
            '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" data-karma-cast="' + km.id + '"' + (!canKarma ? " disabled" : "") + '>' + (protag.levelL < 1 ? "需達築基期" : (w.lastKarmaQuarter === curQT ? "本季已推演" : (w.money < karmaCost ? "靈石不足" : ("啟壇推演 (" + karmaCost + "石)")))) + '</button></div>' +
          '</div>';
        }).join("") + '</div></div>';

      var curHYA = w.year * 2 + (w.month > 6 ? 1 : 0);
      var canAssHY = protag.levelL >= 1 && w.lastAssassinHalfYear !== curHYA;
      var assTargets = E.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && !x.specialType && !x.isCauldron && !(E.isNpcAbducted && E.isNpcAbducted(x)) &&
          !(E.isBloodKin && E.isBloodKin(protag, x)) && x.partnerId !== 0 && !x.isConsortOfProtag && x.age >= 18;
      }).sort(function (a, b) {
        var aFoe = (a.enemyIds && a.enemyIds.indexOf(0) !== -1) ? 1 : 0;
        var bFoe = (b.enemyIds && b.enemyIds.indexOf(0) !== -1) ? 1 : 0;
        if (bFoe !== aFoe) return bFoe - aFoe;
        return (b.known ? 1 : 0) - (a.known ? 1 : 0) || b.levelL - a.levelL;
      }).slice(0, 20);
      var assOpts = assTargets.map(function (t) {
        var isF = (t.enemyIds && t.enemyIds.indexOf(0) !== -1);
        return '<option value="' + t.id + '">' + (isF ? "【血仇】" : "") + escHtml(t.name) + '（' + escHtml(E.getSectJobText(t)) + ' · ' + app.getRealmText(t.levelL, t.levelS) + '）</option>';
      }).join("");
      var assassinCard = '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #fc8181;">' +
        '<div class="stat-row"><strong class="accent-red">九幽暗網殺手榜 · 匿名買兇委託（築基期 · 每半年一次）</strong>' +
          '<span class="abode-lv-badge">' + (protag.levelL < 1 ? "需築基期" : (canAssHY ? "暗網接單中" : "本半年已下單")) + '</span></div>' +
        '<div class="muted" style="margin-top:4px;">匿名支付靈石雇傭九幽殺手截傷或絕殺宿敵，事成不留明面痕跡且繳回戰利；失手有敗露遭通緝風險！</div>' +
        (assTargets.length
          ? '<div style="margin-top:8px;"><select id="sel-assassin-target" style="width:100%;">' + assOpts + '</select></div>' +
            '<div class="abode-grid" style="margin-top:8px;">' + (app.ASSASSIN_TIERS || []).map(function (at) {
              var hasResA = w.money >= at.costMoney && (!at.lethal || (w.talismans && (w.talismans.break_armor || 0) >= 1) || (w.spiritDust || 0) >= at.costDust);
              return '<div class="abode-card" style="border-left:3px solid ' + at.color + ';">' +
                '<div><strong style="color:' + at.color + ';">' + escHtml(at.name) + '</strong>' +
                '<div class="item-card-desc" style="margin-top:4px;">' + escHtml(at.desc) + '</div></div>' +
                '<div class="item-card-actions"><button type="button" class="btn ' + (at.lethal ? "btn-danger" : "btn-outline") + ' btn-sm" data-hire-assassin="' + at.id + '"' + ((!canAssHY || !hasResA) ? " disabled" : "") + '>' + (!canAssHY ? "冷卻或境界未達" : (!hasResA ? "靈石或魂石不足" : ("匿名下單 (" + at.costMoney + "石)"))) + '</button></div>' +
              '</div>';
            }).join("") + '</div>'
          : '<div class="muted" style="margin-top:6px;">目前暫無可接單之暗殺目標。</div>') +
      '</div>';

      var curHDV = w.heartDemon || 0;
      var curHYHD = w.year * 2 + (w.month > 6 ? 1 : 0);
      var canHdTr = curHDV >= 20 && w.lastHeartDemonHalfYear !== curHYHD;
      var heartDemonCard = '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #fc8181;">' +
        '<div class="stat-row"><strong class="accent-red">心魔幻境試煉 · 識海問心斬魔（心魔 ≥ 20 · 每半年一次）</strong>' +
          '<span class="abode-lv-badge">當前心魔 ' + curHDV + ' / 100</span></div>' +
        '<div class="muted" style="margin-top:4px;">心魔過高（≥55）將有走火入魔之危；可主動直面心魔幻境——喚摯愛護法無損破幻、孤身硬斬明心或順從魔念以魔入道！</div>' +
        '<div style="margin-top:8px;"><button type="button" id="btn-heart-demon-trial" class="btn btn-danger btn-sm"' + (!canHdTr ? " disabled" : "") + '>' + (curHDV < 20 ? "心境澄澈無須斬魔 (需心魔≥20)" : (w.lastHeartDemonHalfYear === curHYHD ? "本半年已直面心魔" : "直面心魔幻境 · 斬魔破劫")) + '</button></div>' +
      '</div>';

      var carBought = w.caravanBought || {};
      var caravanCard = '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #68D391;">' +
        '<div class="stat-row"><strong style="color:#68D391;">萬界行商船隊 · 跨界以物易物奇貨集（每季各限兌 1 次）</strong>' +
          '<span class="abode-lv-badge">盤活餘材 · 珍稀直換</span></div>' +
        '<div class="abode-grid" style="margin-top:8px;">' + (app.CARAVAN_DEALS || []).map(function (cd) {
          var isDoneC = !!carBought[curQT + "_" + cd.id];
          return '<div class="abode-card" style="border-left:3px solid ' + cd.color + ';">' +
            '<div><div class="stat-row"><strong style="color:' + cd.color + ';">' + escHtml(cd.name) + '</strong><span class="abode-lv-badge">' + (isDoneC ? "本季已兌" : escHtml(cd.costDesc)) + '</span></div>' +
            '<div class="item-card-desc" style="margin-top:4px;">' + escHtml(cd.desc) + '</div></div>' +
            '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" data-caravan-trade="' + cd.id + '"' + (isDoneC ? " disabled" : "") + '>' + (isDoneC ? "本季名額已兌罄" : "以物易物兌換") + '</button></div>' +
          '</div>';
        }).join("") + '</div></div>';

      var mFruits = Math.max(0, Math.min(5, w.mortalDaoFruits || 0));
      var canMortalR = protag.levelL >= 3 && (w.year - (w.lastMortalRefineYear || -99)) >= 3;
      var canDebateK = protag.levelL >= 1 && (w.year - (w.lastDaoDebateYear || -99)) >= 2;
      var debateHaloDays = Math.max(0, (w.daoDebateChampionUntilDay || 0) - E.getTotalDays(w));
      var v57GrandOpsCard = '<div class="abode-grid" style="margin-bottom:12px;">' +
        '<div class="abode-card" style="border-left:3px solid #D6BCFA;">' +
          '<div><div class="stat-row"><strong style="color:#D6BCFA;">紅塵歷劫 · 化凡問道（元嬰期 · 每 3 年一次）</strong>' +
            '<span class="abode-lv-badge">紅塵道果 ' + mFruits + ' / 5 層</span></div>' +
          '<div class="item-card-desc" style="margin-top:4px;">封修入塵體驗凡俗生老病死，每層道果永久提升破境率 +3%、修煉靈氣 +4%（當前破境 +' + (mFruits * 3) + '% / 修煉 +' + (mFruits * 4) + '%）！</div></div>' +
          '<div class="item-card-actions"><button type="button" id="btn-mortal-refine" class="btn btn-gold btn-sm"' + (!canMortalR ? " disabled" : "") + '>' + (protag.levelL < 3 ? "需達元嬰期" : (canMortalR ? "封修化凡 · 步入紅塵歷劫" : "塵緣沉澱冷卻中")) + '</button></div>' +
        '</div>' +
        '<div class="abode-card" style="border-left:3px solid #F6DF87;">' +
          '<div><div class="stat-row"><strong class="accent-gold">九州天驕論道大會（築基期 · 每 2 年一次）</strong>' +
            '<span class="abode-lv-badge">' + (debateHaloDays > 0 ? ("魁首光環餘 " + debateHaloDays + " 日") : (canDebateK ? "百曉生發帖開台" : "下屆籌備中")) + '</span></div>' +
          '<div class="item-card-desc" style="margin-top:4px;">登百曉生玉台與九州頂尖天驕三輪論道演武，奪魁獲巨額賞金、器魂石 +5 與 365 日「論道魁首」修煉 +12% 光環！</div></div>' +
          '<div class="item-card-actions"><button type="button" id="btn-kyushu-debate" class="btn btn-pink btn-sm"' + (!canDebateK ? " disabled" : "") + '>' + (protag.levelL < 1 ? "需達築基期" : (canDebateK ? "登台參加九州論道大會" : "本屆已落幕")) + '</button></div>' +
        '</div>' +
      '</div>';

      var bankDep = Math.floor(w.spiritBankDeposit || 0);
      var bankRatePct = Math.round((E.getSpiritBankInterestRate ? E.getSpiritBankInterestRate(w) : 0.03) * 1000) / 10;
      var curFut = w.spiritBankFutures || null;
      var curFutMeta = curFut && app.SPIRIT_BANK_FUTURES ? app.SPIRIT_BANK_FUTURES.find(function (f) { return f.id === curFut.id; }) : null;
      var futSameMonth = !!(curFut && (w.year * 12 + w.month) <= ((curFut.buyYear || 0) * 12 + (curFut.buyMonth || 0)));
      var bankBannerHtml = (app.SCENE_BANNERS && app.SCENE_BANNERS.spirit_bank)
        ? renderSceneBannerHtml(app.SCENE_BANNERS.spirit_bank, "九州天寶靈莊 · 金闕寶庫與紀元期貨") : "";
      var spiritBankCard = '<div id="spirit-bank-card" class="stat-card" style="margin-bottom:12px;border-left:3px solid #F6DF87;">' +
        bankBannerHtml +
        '<div class="stat-row"><strong class="accent-gold">天寶靈莊 · 存靈生息與紀元商行期貨（每月初滾息交割）</strong>' +
          '<span class="abode-lv-badge">存銀 ' + app.formatNum(bankDep) + ' 石 · 月息 ' + bankRatePct + '%</span></div>' +
        '<div class="muted" style="margin-top:4px;">將閒置靈石存入九州天寶靈莊按月複利滾存（聚寶靈商家訓或商道認證月息升至 4.5%），亦可順應當下天地大勢「' + escHtml(eraCurObj.name) + '」押注跨宗商行期貨！</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;align-items:center;">' +
          '<button type="button" class="btn btn-gold btn-sm" data-bank-dep="500"' + (w.money < 500 ? " disabled" : "") + '>存入 500 靈石</button>' +
          '<button type="button" class="btn btn-gold btn-sm" data-bank-dep="2000"' + (w.money < 2000 ? " disabled" : "") + '>存入 2000 靈石</button>' +
          '<button type="button" id="btn-bank-withdraw" class="btn btn-outline btn-sm"' + (bankDep <= 0 ? " disabled" : "") + '>全額支取 (' + app.formatNum(bankDep) + '石)</button>' +
        '</div>' +
        (curFut && curFutMeta
          ? '<div style="margin-top:10px;padding:8px 10px;border:1px solid rgba(246,223,135,0.45);border-radius:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<div><strong style="color:' + curFutMeta.color + ';">持倉期票：' + escHtml(curFutMeta.name) + '</strong>' +
                '<div class="muted" style="font-size:12px;">投入本金 ' + app.formatNum(curFut.stake) + ' 靈石（第 ' + curFut.buyYear + ' 年 ' + curFut.buyMonth + ' 月建倉 · ' + (futSameMonth ? '下月 1 日自動依天地大勢交割；當月提前撤倉須扣 5% 手續費' : '已屆交割月份，可立即依天地大勢平倉結算') + '）</div></div>' +
              '<button type="button" id="btn-settle-future" class="btn ' + (futSameMonth ? 'btn-outline' : 'btn-pink') + ' btn-sm">' + (futSameMonth ? '當月撤倉（退95%）' : '立即平倉交割') + '</button>' +
            '</div>'
          : '<div style="margin-top:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
              '<span class="muted" style="font-size:12px;">商行期貨下注籌碼：</span>' +
              '<select id="sel-future-stake" style="width:auto;min-width:130px;"><option value="300">買入 300 靈石</option><option value="600">買入 600 靈石</option><option value="1200">買入 1200 靈石</option></select>' +
            '</div>' +
            '<div class="abode-grid" style="margin-top:8px;">' + (app.SPIRIT_BANK_FUTURES || []).map(function (ft) {
              var isBullNow = ft.bullEras && ft.bullEras.indexOf(w.worldEra || "normal") !== -1;
              var isBearNow = ft.bearEras && ft.bearEras.indexOf(w.worldEra || "normal") !== -1;
              var trendBadge = isBullNow ? '<span class="rel-pill rel-pill-near">當前利多大漲</span>' : (isBearNow ? '<span class="rel-pill rel-pill-hostile">當前逆風承壓</span>' : '<span class="rel-pill">平年小幅浮動</span>');
              return '<div class="abode-card" style="border-left:3px solid ' + ft.color + ';">' +
                '<div><div class="stat-row"><strong style="color:' + ft.color + ';">' + escHtml(ft.name) + '</strong>' + trendBadge + '</div>' +
                '<div class="item-card-desc" style="margin-top:4px;">' + escHtml(ft.desc) + '</div></div>' +
                '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" data-bank-future="' + ft.id + '"' + (w.money < 300 ? " disabled" : "") + '>' + (w.money < 300 ? "靈石不足" : "買入此商行期票") + '</button></div>' +
              '</div>';
            }).join("") + '</div>') +
      '</div>';

      body = v54WorldOpsCard + v57GrandOpsCard + spiritBankCard + heartDemonCard + caravanCard + karmaCard + ghostCard + assassinCard + treasureCard + divineCard + arenaCard;
    }

    openSheet("秘境歷練與暗林算計", tabs + body, "expedition");
  }

  // --- 6c2. v23/v63 Sect Departments, Task Hall, 12-Tier Rank Promotion & Contribution Treasury Modal ---
  function openSectTasksModal() {
    var w = E.world;
    var protag = w.protagonist;
    if (!w.sectTasks || w.sectTasks.length === 0) E.refreshMonthlySectTasks(false);
    var sectName = protag.fami === 9 ? "九州江湖" : ((app.SECTS[protag.fami] && app.SECTS[protag.fami].name) || "本宗");
    var modalTitleST = protag.fami === 9 ? "散修 · 九州江湖委託榜" : (sectName + " · 宗門堂殿與職階總署");
    var rankTitle = E.getSectJobText(protag);
    var curRank = E.getSectRank ? E.getSectRank(protag) : 0;
    var rankCfg = E.getSectRankCfg ? E.getSectRankCfg(protag) : { rank: 0, shopDisc: 0, expPct: 0, atkPct: 0, stipendGold: 95 };
    var contrib = Math.floor(w.sectContribution || 0);
    var totalDone = (w.stats && w.stats.sectTaskCount) || 0;
    var promoInfo = E.getSectPromotionInfo ? E.getSectPromotionInfo(w) : null;
    var curSectTasks = promoInfo ? promoInfo.curTasks : totalDone;
    var curM = w.year * 12 + w.month;
    var curQ = w.year * 4 + Math.floor((w.month - 1) / 3);
    var freeRefLeft = w.sectTaskManualRefreshMonth !== curM;

    var tabs =
      '<div class="tab-bar">' +
        '<button type="button" class="tab-btn' + (sectTaskTab === "tasks" ? " active" : "") + '" data-sttab="tasks">庶務任務堂</button>' +
        '<button type="button" class="tab-btn' + (sectTaskTab === "halls" ? " active" : "") + '" data-sttab="halls">五大堂殿閣</button>' +
        '<button type="button" class="tab-btn' + (sectTaskTab === "rank" ? " active" : "") + '" data-sttab="rank">十二階晉升</button>' +
        '<button type="button" class="tab-btn' + (sectTaskTab === "exchange" ? " active" : "") + '" data-sttab="exchange">貢獻藏寶閣</button>' +
      "</div>";

    var shopDiscPct = (protag.fami !== 9) ? (rankCfg.shopDisc || 0) : 0;
    var headCard = '<div class="stat-card" style="margin-bottom:12px;">' +
      '<div class="stat-row" style="flex-wrap:wrap;gap:8px;">' +
        '<span>所屬宗門：<strong class="accent-gold">' + escHtml(sectName) + '</strong> · 當前職銜：<strong class="accent-pink">' + escHtml(rankTitle) + '</strong>' + (protag.fami !== 9 ? (' <span class="muted">（第 ' + (curRank + 1) + ' 階）</span>') : "") + '</span>' +
        '<span>宗門貢獻：<strong class="accent-gold">' + contrib + ' 點</strong> · 本宗任務：<strong class="accent-jade">' + curSectTasks + ' 次</strong>' + (totalDone !== curSectTasks ? (' <span class="muted">（生涯 ' + totalDone + '）</span>') : "") + '</span>' +
      "</div>" +
      '<div class="muted" style="margin-top:4px;">' +
        (protag.fami === 9
          ? '散修無宗門職階光環，可透過江湖委託累積貢獻兌換藏寶閣珍稀靈物。'
          : ('當前職階加成：月俸 ' + (rankCfg.stipendGold || 45) + ' 靈石 · 修煉靈氣 +' + (rankCfg.expPct || 0) + '% · 武力底蘊 +' + (rankCfg.atkPct || 0) + '% · 藏寶閣折讓 ' + (shopDiscPct > 0 ? ('-' + shopDiscPct + '%') : '暫無（內門起享 -5% 至 -32%）') + '。')) +
      '</div>' +
      (function () {
        var extraBtns = [];
        var curHalfST = Math.floor((w.year * 12 + w.month - 1) / 6);
        if (protag.fami !== 9 && protag.fami !== 100 && curRank < 11) {
          var dutyReady = (w.lastMandatoryDutyHalf !== curHalfST);
          extraBtns.push('<button type="button" class="btn ' + (dutyReady ? "btn-pink" : "btn-ghost") + ' btn-sm" id="btn-sect-mandatory-duty"' + (!dutyReady ? " disabled" : "") + '>' +
            (dutyReady ? ("領取本半年「" + escHtml(rankTitle) + "」強制法旨") : "本半年職階強制法旨已辦結") +
          "</button>");
        }
        if ((protag.fami !== 9 && curRank >= 7) || protag.fami === 100) {
          var actDiscCnt = E.getActiveDisciples ? E.getActiveDisciples(protag, w).length : 0;
          var recCool = (curM - (w.lastElderRecruitMonth || -99)) >= 12;
          var canRec = actDiscCnt < 4 && recCool;
          extraBtns.push('<button type="button" class="btn ' + (canRec ? "btn-gold" : "btn-outline") + ' btn-sm" id="btn-elder-recruit-offer"' + (!canRec ? " disabled" : "") + '>' +
            (actDiscCnt >= 4 ? "長老開山收徒（座下親傳已滿 4/4）" : (recCool ? ("長老開山收徒考校（一年一次 · 親傳 " + actDiscCnt + "/4）") : ("收徒冷卻中（尚須 " + Math.max(1, 12 - (curM - (w.lastElderRecruitMonth || -99))) + " 月）"))) +
          "</button>");
        }
        return extraBtns.length ? ('<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' + extraBtns.join("") + "</div>") : "";
      })() +
    "</div>";

    var body = "";
    if (sectTaskTab === "tasks") {
      var list = w.sectTasks || [];
      body = headCard +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
          '<span class="muted">每月 1 日自動刷新 5 項宗門公務（含穩妥／險中求勝雙路線抉擇）</span>' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-refresh-stasks">' + (freeRefLeft ? "免費刷新本月任務榜 (1次)" : "重刷任務榜 (80 靈石)") + "</button>" +
        "</div>" +
        '<div class="abode-grid">' + list.map(function (t, idx) {
          var tierColor = t.tier === "甲級" ? "#fc8181" : (t.tier === "乙級" ? "#f6df87" : "#68d391");
          var badgeText = t.done ? (t.failed ? "受挫撤回" : "已圓滿") : t.tier;
          return '<div class="abode-card" style="border-left:3px solid ' + tierColor + ';">' +
            '<div>' +
              '<div class="stat-row"><strong>' + escHtml(t.name) + '</strong><span class="abode-lv-badge" style="color:' + (t.done ? "#a0aec0" : tierColor) + ';">' + badgeText + "</span></div>" +
              '<div class="muted" style="margin-top:3px;">類別：' + escHtml(t.category) + "</div>" +
              '<div class="item-card-desc" style="margin-top:6px;">' + escHtml(t.desc) + "</div>" +
              '<div style="margin-top:8px;font-size:12.5px;">穩妥：<strong class="accent-gold">+' + t.contribSafe + ' 貢獻 / +' + t.moneySafe + ' 靈石</strong></div>' +
              '<div style="margin-top:3px;font-size:12.5px;">冒險：<strong class="accent-pink">+' + t.contribBold + ' 貢獻 / +' + t.moneyBold + ' 靈石＋奇珍</strong></div>' +
            "</div>" +
            '<div class="item-card-actions">' +
              '<button type="button" class="btn ' + (t.done ? "btn-ghost" : "btn-gold") + ' btn-sm" data-start-stask="' + idx + '"' + (t.done ? " disabled" : "") + '>' + (t.done ? (t.failed ? "本月受挫" : "已完成") : "承接並執行") + "</button>" +
            "</div>" +
          "</div>";
        }).join("") + "</div>";
    } else if (sectTaskTab === "halls") {
      if (protag.fami === 9) {
        body = headCard +
          '<div class="stat-card" style="border-color:rgba(246,223,135,0.45);"><strong class="accent-gold">散修身分說明</strong>' +
          '<div class="muted" style="margin-top:6px;">你目前為自由散修，尚無隸屬之宗門五大堂殿閣。請前往「洞府 · 宗門大殿」申請拜入正統宗門或開山立派後，即可每季走訪執法堂、傳功閣、庶務殿、丹器符靈獸園與外事暗堂！</div></div>';
      } else {
        var deptQ = w.lastSectDeptQuarter || {};
        var depts = app.SECT_DEPARTMENTS || [];
        var ancNpc = E.getAllPersons().find(function (x) {
          return !x.isProtagonist && x.live && !x.fly && x.fami === protag.fami && E.getSectRank && E.getSectRank(x) === 11;
        });
        var canAncAid = (!!ancNpc || curRank >= 11) && (w.year - (w.lastAncestorAidYear || -99)) >= 3;
        var ancBanner = (app.SCENE_BANNERS && app.SCENE_BANNERS.cg_grand_ancestor_peak)
          ? renderSceneBannerHtml(app.SCENE_BANNERS.cg_grand_ancestor_peak, "鎮宗太上老祖 · 死關聖地") : "";
        var ancCard = '<div id="sect-ancestor-card" class="stat-card" style="margin-top:12px;border-left:3px solid #F6DF87;">' +
          ancBanner +
          '<div class="stat-row" style="flex-wrap:wrap;gap:8px;">' +
            '<strong class="accent-gold">鎮宗底蘊 · 太上長老／老祖死關聖地（每 3 年可恭請一次）</strong>' +
            '<span class="abode-lv-badge">' + (ancNpc ? ('坐鎮老祖：' + escHtml(ancNpc.name) + ' · ' + app.getRealmText(ancNpc.levelL, ancNpc.levelS)) : (curRank >= 11 ? '你本人即為鎮宗太上老祖' : '暫無在世太上老祖')) + '</span>' +
          '</div>' +
          '<div class="muted" style="margin-top:4px;">燃起鎮宗血香恭請退居幕後的太上老祖短暫出關釋放渡劫威壓：護山大陣 +1、九州通緝度 -20、道心 +5、下次突破率 +5%！</div>' +
          '<div style="margin-top:8px;">' +
            '<button type="button" id="btn-ancestor-aid" class="btn ' + (canAncAid ? "btn-gold" : "btn-ghost") + ' btn-sm"' + (!canAncAid ? " disabled" : "") + '>' +
              (!ancNpc && curRank < 11 ? "本宗尚無太上老祖" : (canAncAid ? "燃香恭請太上老祖破關震懾" : ("老祖閉關靜養中（還須 " + Math.max(1, 3 - (w.year - (w.lastAncestorAidYear || -99))) + " 年）"))) +
            '</button>' +
          '</div>' +
        '</div>';

        body = headCard +
          '<div id="sect-departments-card" class="abode-grid">' + depts.map(function (dp) {
            var reqR = dp.minRank || 0;
            var reqName = (app.SECT_RANKS && app.SECT_RANKS[reqR]) ? app.SECT_RANKS[reqR].short : "雜役弟子";
            var unlocked = curRank >= reqR;
            var isAffairs = dp.id === "affairs_hall";
            var stipendReady = isAffairs && w.lastStipendMonth !== curM;
            var doneQ = deptQ[dp.id] === curQ;
            var canGo = unlocked && (stipendReady || !doneQ);
            var dpImg = (dp.cgKey && app.SCENE_BANNERS && app.SCENE_BANNERS[dp.cgKey]) ? app.SCENE_BANNERS[dp.cgKey] : null;
            var btnLabel = !unlocked
              ? ("需先晉升「" + reqName + "」以上")
              : (stipendReady
                ? "前往庶務殿領取本月俸祿"
                : (doneQ ? "本季已走訪（下季再來）" : (dp.id === "law_hall" && curRank >= 7 ? "升堂主審執法大案" : "本季入殿走訪互動")));
            return '<div class="abode-card" style="border-left:3px solid ' + (dp.color || "#F6DF87") + ';">' +
              '<div>' +
                (dpImg ? ('<img src="' + dpImg.src + '" loading="lazy" alt="' + escHtml(dp.name) + '" style="width:100%;height:112px;object-fit:cover;border-radius:6px;margin-bottom:8px;cursor:pointer;" data-gal-zoom="' + escHtml(dpImg.src) + '" data-gal-name="' + escHtml(dp.name) + '"' + (dpImg.isStoryCg ? (' data-cg-key="' + escHtml(dpImg.id) + '"') : "") + ' />') : "") +
                '<div class="stat-row"><strong style="color:' + (dp.color || "#F6DF87") + ';">' + escHtml(dp.name) + '</strong>' +
                  '<span class="abode-lv-badge">' + (reqR > 0 ? (escHtml(reqName) + "以上") : "全宗開放") + '</span></div>' +
                '<div class="muted" style="margin-top:3px;font-size:12px;">' + escHtml(dp.subtitle) + '</div>' +
                '<div class="item-card-desc" style="margin-top:6px;">' + escHtml(dp.desc) + '</div>' +
              '</div>' +
              '<div class="item-card-actions">' +
                '<button type="button" class="btn ' + (canGo ? "btn-gold" : "btn-ghost") + ' btn-sm" data-visit-dept="' + escHtml(dp.id) + '"' + (!canGo ? " disabled" : "") + '>' + escHtml(btnLabel) + '</button>' +
              '</div>' +
            '</div>';
          }).join("") + '</div>' + ancCard;
      }
    } else if (sectTaskTab === "rank") {
      var isRogue = protag.fami === 9;
      var promos = app.SECT_RANK_PROMOTIONS || [];
      var endorseBanner = "";
      if (!isRogue && promoInfo) {
        var endorseBits = [];
        if (promoInfo.masterEndorser) {
          endorseBits.push("同宗恩師「" + escHtml(promoInfo.masterEndorser.name) + "」舉薦（貢獻 -25% · 考核享免試保送／開峰力保）");
        }
        if (promoInfo.affTier >= 2) {
          endorseBits.push("門內人脈 Lv." + promoInfo.affTier + "（貢獻 -10%）");
        }
        if (endorseBits.length > 0) {
          endorseBanner += '<div class="stat-card" style="margin-bottom:10px;border-color:rgba(104,211,145,0.45);"><strong class="accent-jade">晉升助力生效（合計貢獻減免 -' + promoInfo.discPct + '%）</strong><div class="muted" style="margin-top:4px;">' + endorseBits.join("；") + "</div></div>";
        }
        if (promoInfo.nextPromo && promoInfo.nextPromo.targetRank === 10 && promoInfo.incumbentLeader) {
          var incL = promoInfo.incumbentLeader;
          var isFoeL = (incL.enemyIds && incL.enemyIds.indexOf(0) !== -1) || (protag.enemyIds && protag.enemyIds.indexOf(incL.id) !== -1);
          var canPeaceL = !isFoeL && ((incL.love || 0) >= 70 || protag.levelL > incL.levelL);
          endorseBanner += '<div class="stat-card" style="margin-bottom:10px;border-color:rgba(246,223,135,0.45);"><strong class="accent-gold">現任掌門動向：' + escHtml(incL.name) + '（' + app.getRealmText(incL.levelL, incL.levelS) + ' · 好感 ' + Math.floor(incL.love || 0) + '）</strong><div class="muted" style="margin-top:4px;">' +
            (canPeaceL ? "對方對你頗為賞識（或修為不及你），發起晉升時可選擇「和平禪讓」無血登基，原宗主將退任太上老祖；亦可選擇問劍逼宮或政變。" : "對方尚掌大權且無主動讓位之意（和平禪讓須好感 ≥ 70 且非仇敵，或境界反超），若此時強推晉升須直面「問劍逼宮」或「暗林政變」！") +
          "</div></div>";
        }
      }

      var renderPromoCard = function (pr) {
        var tr = pr.targetRank;
        var isPrimaryNext = !isRogue && !!promoInfo && !!promoInfo.nextPromo && promoInfo.nextPromo.targetRank === tr;
        var isAltNext = !isRogue && tr === 6 && !!promoInfo && !!promoInfo.altBranchPromo && promoInfo.altBranchPromo.targetRank === 6;
        var isNext = isPrimaryNext || isAltNext;
        var bypassedBySenior = false;
        var reached = false;
        if (!isRogue) {
          if (tr <= 5) {
            if (curRank >= 6) bypassedBySenior = true;
            else reached = curRank >= tr;
          } else if (tr === 6) {
            if (curRank === 4 || curRank === 5) bypassedBySenior = true;
            else reached = curRank >= 6;
          } else {
            reached = curRank >= tr;
          }
        }
        var reqCost = isPrimaryNext ? promoInfo.effectiveCost : (isAltNext ? promoInfo.altEffectiveCost : pr.costContrib);
        var hasDisc = isNext && promoInfo && promoInfo.discPct > 0 && reqCost < pr.costContrib;
        var onCd = isNext && promoInfo && promoInfo.onCooldown;
        var canDo = isPrimaryNext ? promoInfo.canAttempt : (isAltNext ? promoInfo.canAttemptAlt : false);
        var statusBadge = isRogue
          ? "需先入宗"
          : (reached
            ? "已晉升"
            : (bypassedBySenior
              ? (tr === 6 ? "地位已高於執事" : "已轉管理高層")
              : (isAltNext ? "可轉任管理分支" : (isPrimaryNext ? "當前可晉升階段" : "需先升前階"))));
        var btnTxt = isRogue
          ? "散修不可晉升"
          : (!isNext
            ? (bypassedBySenior ? "無須回降此階" : "未解鎖")
            : (onCd ? "本月已考核（下月再試）" : (isAltNext ? "轉任執事管理線考核" : "開啟晉升考核大典")));
        var btnAttrs = isPrimaryNext ? ' id="btn-promote-sect-rank" data-promote-target="' + tr + '"' : (isAltNext ? ' data-promote-target="6"' : "");
        return '<div class="abode-card">' +
          '<div>' +
            '<div class="stat-row"><strong class="accent-gold">' + escHtml(pr.title) + '</strong><span class="abode-lv-badge">' + statusBadge + "</span></div>" +
            '<div class="item-card-desc" style="margin-top:6px;">' + escHtml(pr.stipendNote) + "</div>" +
            '<div style="margin-top:8px;font-size:12.5px;line-height:1.7;">' +
              '境界門檻：<strong style="color:' + (protag.levelL >= pr.minRealm ? "#68d391" : "#fc8181") + '">' + app.REALMS[pr.minRealm].name + '期以上</strong><br/>' +
              '本宗任務門檻：<strong style="color:' + (curSectTasks >= (isPrimaryNext && promoInfo && promoInfo.effMinTasks !== undefined ? promoInfo.effMinTasks : pr.minTasks) ? "#68d391" : "#fc8181") + '">' + curSectTasks + ' / ' + (isPrimaryNext && promoInfo && promoInfo.effMinTasks !== undefined ? promoInfo.effMinTasks : pr.minTasks) + ' 次</strong>' + (isPrimaryNext && promoInfo && promoInfo.isGuestExempt ? ' <span class="accent-jade">（客卿免雜務折半）</span>' : "") + '<br/>' +
              '考核宗門貢獻：<strong style="color:' + (contrib >= reqCost ? "#f6df87" : "#fc8181") + '">' + reqCost + ' 點</strong>' + (hasDisc ? (' <span class="muted" style="text-decoration:line-through;">' + pr.costContrib + '</span> <span class="accent-jade">(-' + promoInfo.discPct + '%)</span>') : "") +
            "</div>" +
          "</div>" +
          '<div class="item-card-actions">' +
            (reached
              ? '<span class="accent-jade" style="font-size:12.5px;">已榮登此階（藏寶閣 -' + (pr.shopDisc || 0) + '%）</span>'
              : '<button type="button" class="btn ' + (canDo ? "btn-gold" : "btn-ghost") + ' btn-sm"' + btnAttrs + (!canDo ? " disabled" : "") + '>' + btnTxt + "</button>") +
          "</div>" +
        "</div>";
      };

      var disciplePromos = promos.filter(function (pr) { return pr.targetRank <= 5; });
      var elderPromos = promos.filter(function (pr) { return pr.targetRank >= 6; });
      body = headCard +
        (isRogue ? '<div class="stat-card" style="margin-bottom:12px;border-color:rgba(246,223,135,0.45);"><strong class="accent-gold">散修身分說明</strong><div class="muted" style="margin-top:4px;">你目前為自由散修，無所屬宗門職位可晉升；除於「洞府 · 宗門堂」申請入宗或開山立派外，亦可在人脈中拜入正統宗門高階前輩門下順勢入門！</div></div>' : endorseBanner) +
        '<div class="profile-section" style="margin-bottom:10px;"><h4>一、弟子與接班人階層（雜役起點 → 外門 → 內門 → 核心真傳 → 親傳關門 → 聖子／道子／少宗主）</h4>' +
        '<div class="muted" style="margin-bottom:8px;">寒微或偽靈根自第 1 階「雜役／記名弟子」起步；晉升「聖子／道子／少宗主」後將直接越過普通執事、直衝「堂主／殿主／峰主」大位！</div>' +
        '<div class="abode-grid">' + disciplePromos.map(renderPromoCard).join("") + '</div></div>' +
        '<div class="profile-section"><h4>二、管理與戰力高層（執事管事 → 堂主峰主 → 外門／客卿長老 → 內門大長老 → 掌門宗主 → 太上老祖）</h4>' +
        '<div class="muted" style="margin-bottom:8px;">「內門弟子」或「真傳弟子」亦可提前轉入「執事／管事」管理分支解鎖大殿講道；「太上長老／老祖」為退居幕後閉死關的鎮宗終極底蘊。</div>' +
        '<div class="abode-grid">' + elderPromos.map(renderPromoCard).join("") + '</div></div>';
    } else {
      var shop = app.SECT_CONTRIBUTION_SHOP || [];
      var treasBanner = (app.SCENE_BANNERS && app.SCENE_BANNERS.spirit_bank)
        ? renderSceneBannerHtml(app.SCENE_BANNERS.spirit_bank, sectName + " · 貢獻藏寶閣") : "";
      body = treasBanner + headCard +
        '<div class="item-grid">' + shop.map(function (it) {
          var effShopCost = E.getSectShopCost ? E.getSectShopCost(it.cost, w) : it.cost;
          var hasShopDisc = effShopCost < it.cost;
          var canBuy = contrib >= effShopCost;
          return '<div class="item-card">' +
            '<div class="item-card-top"><strong>' + escHtml(it.name) + '</strong><span class="accent-gold">' + effShopCost + ' 貢獻' + (hasShopDisc ? (' <span class="muted" style="text-decoration:line-through;font-size:11px;">' + it.cost + '</span>') : "") + "</span></div>" +
            '<div class="item-card-desc">' + escHtml(it.desc) + "</div>" +
            '<div class="item-card-actions">' +
              '<button type="button" class="btn ' + (canBuy ? "btn-gold" : "btn-ghost") + ' btn-sm" data-redeem-sect="' + escHtml(it.id) + '"' + (!canBuy ? " disabled" : "") + '>' + (canBuy ? "消耗貢獻兌換" : "貢獻不足") + "</button>" +
            "</div>" +
          "</div>";
        }).join("") + "</div>";
    }

    openSheet(modalTitleST, tabs + body, "sectTasks");
  }

  // --- 6d. Child Matchmaking & Targeted Sect Marriage Modal ---
  function openMatchmakeModal(childId) {
    var child = E.getPerson(childId);
    if (!child) return;
    var allCands = E.getAllPersons().filter(function (x) {
      return !x.isProtagonist && x.id !== child.id && x.known && x.live && !x.fly &&
        x.age >= 16 && x.partnerId === null && !x.isConsortOfProtag && !x.specialType &&
        !x.isCauldron && !E.isNpcAbducted(x) &&
        !(E.isBloodKin && E.isBloodKin(child, x)) &&
        E.areRolesNaturalPair(child.role, x.role);
    }).sort(function (a, b) { return (b.levelL * 10 + b.levelS) - (a.levelL * 10 + a.levelS); });

    var mmSectList = app.SECT_LIST.slice();
    if (E.world && E.world.customSectName && app.SECTS[100]) mmSectList.push(100);
    var sectOpts = '<option value="all">全部宗門（共 ' + allCands.length + ' 人）</option>' + mmSectList.map(function (sid) {
      var cnt = allCands.filter(function (x) { return x.fami === sid; }).length;
      if (cnt === 0) return "";
      return '<option value="' + sid + '"' + (String(matchmakeSectFilter) === String(sid) ? " selected" : "") + '>' + escHtml(app.SECTS[sid].name) + " (" + cnt + "人 · 聯姻漲該宗好感)</option>";
    }).join("");

    var candidates = allCands.filter(function (x) {
      return matchmakeSectFilter === "all" || String(x.fami) === String(matchmakeSectFilter);
    });

    var html = '<div style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<span>為成年愛子 <strong>' + escHtml(child.name) + '</strong>（' + app.ROLES[child.role].name + '）挑選名門宗門聯姻（聯姻同步提升對象宗門好感回饋）：</span>' +
      '<div style="display:flex;gap:6px;align-items:center;">' +
        '<select id="sel-mm-sect" style="width:auto;max-width:240px;">' + sectOpts + "</select>" +
        '<button type="button" class="btn btn-outline btn-sm" data-open-person="' + child.id + '">返回個人資訊</button>' +
      "</div>" +
      "</div>" +
      '<div class="people-grid">' +
      (candidates.length === 0
        ? '<div class="empty-state">該篩選條件下尚無符合攻受契合的已結識單身男修，請切換宗門或多遊歷結交天下英才！</div>'
        : candidates.slice(0, 30).map(function (c) {
            return '<div class="person-row-card">' +
              '<img src="' + app.getPortraitSrc(c) + '" alt="" />' +
              '<div style="flex:1;min-width:0;">' +
                '<div class="npc-name-row"><strong>' + escHtml(c.name) + "</strong> " + roleBadgeHtml(c.role) + "</div>" +
                '<div class="npc-sub">' + escHtml(E.getSectJobText(c)) + " · " + app.getRealmText(c.levelL, c.levelS) + "</div>" +
              "</div>" +
              '<button type="button" class="btn btn-gold btn-sm" data-confirm-match="' + child.id + ":" + c.id + '">締結宗門聯姻</button>' +
            "</div>";
          }).join("")) +
      "</div>";
    openSheet("宗門聯姻與愛子擇偶 · " + child.name, html, "matchmake", child.id);
  }

  // --- 6b. Cave Abode: Spirit Vein, Garden, Self-Alchemy, Forging & Guest Hall ---
  function openAbodeModal() {
    var w = E.world;
    var ab = w.abode || { spiritVeinLv: 1, gardenLv: 1, furnaceLv: 1, gardenDays: 0, lastHarvestText: "靈田初闢", totalCrafted: 0, totalForged: 0 };
    var residentsAll = E.getAbodeResidents ? E.getAbodeResidents() : [];
    var cauldronsAll = E.getCauldrons ? E.getCauldrons() : [];
    var maxCauld = E.getMaxCauldrons ? E.getMaxCauldrons() : 2;
      var beastOwnedCnt = w.spiritBeasts && w.spiritBeasts.owned ? Object.keys(w.spiritBeasts.owned).length : 0;
      var tabs =
      '<div class="tab-bar">' +
        '<button type="button" class="tab-btn' + (abodeTab === "facility" ? " active" : "") + '" data-atab="facility">靈脈靈田與陣法</button>' +
        '<button type="button" class="tab-btn' + (abodeTab === "beasts" ? " active" : "") + '" data-atab="beasts">靈獸馴養園 (' + beastOwnedCnt + '/6)</button>' +
        '<button type="button" class="tab-btn' + (abodeTab === "alchemy" ? " active" : "") + '" data-atab="alchemy">丹爐煉丹與異火</button>' +
        '<button type="button" class="tab-btn' + (abodeTab === "forge" ? " active" : "") + '" data-atab="forge">鑄器與戰符工坊</button>' +
        '<button type="button" class="tab-btn' + (abodeTab === "cauldron" ? " active" : "") + '" data-atab="cauldron">靜室爐鼎閣 (' + cauldronsAll.length + '/' + maxCauld + ')</button>' +
        '<button type="button" class="tab-btn' + (abodeTab === "guests" ? " active" : "") + '" data-atab="guests">靈峰居客廳 (' + residentsAll.length + ')</button>' +
        '<button type="button" class="tab-btn' + (abodeTab === "manuals" ? " active" : "") + '" data-atab="manuals">秘技與道途認證</button>' +
        '<button type="button" class="tab-btn' + (abodeTab === "sectHall" ? " active" : "") + '" data-atab="sectHall">宗門大殿</button>' +
      "</div>";

    var relicTop = E.getPastLifeRelic ? E.getPastLifeRelic() : null;
    var relicBannerHtml = (relicTop && !w.pastLifeClaimed)
      ? '<div class="relic-banner">' +
          '<div><strong class="accent-gold">前世洞府遺藏感應！</strong>' +
          '<div class="muted">感應到第 ' + relicTop.reincarnation + ' 世「' + escHtml(relicTop.protagName) + '（' + escHtml(relicTop.realm) + '）」遺留的古舊秘藏（靈石 +' + relicTop.moneyBonus + '、陽氣 +2 與高階法寶）！</div></div>' +
          '<button type="button" id="btn-claim-past-relic" class="btn btn-gold btn-sm">開啟前世洞府遺藏</button>' +
        "</div>"
      : "";

    var visitorBannerHtml = "";
    if (w.pendingVisitor) {
      var vis = w.pendingVisitor;
      var vOptMap = {
        righteous_inspector: ["開門坦然受檢（藏有爐鼎將遭罰沒！）", "託詞閉關 · 塞 450 靈石打發"],
        shady_merchant: ["花 450 靈石賭匣（可能得高寶或中劇毒！）", "轟走可疑黑袍游商"],
        wounded_fugitive: ["仗義收留療傷（可能結緣或引來追兵！）", "丟下傷藥閉門謝客"],
        blackmarket_cauldron: ["花 900 靈石贖買收入爐鼎閣（損清譽）", "冷眼拒絕暗使交易"],
        old_flame_trouble: ["答應合資共探古窟（高回報伴隨重傷風險）", "婉拒高風險探秘邀約"]
      };
      var vBtns = vOptMap[vis.id] || ["應下此事", "閉門謝客"];
      visitorBannerHtml = '<div class="visitor-banner">' +
        '<div class="visitor-banner-head">' +
          '<strong class="accent-gold">' + escHtml(vis.title) + "</strong>" +
          '<span class="abode-lv-badge">山門候客</span>' +
        "</div>" +
        '<div style="font-size:12.5px;line-height:1.55;">' + escHtml(vis.desc) + "</div>" +
        '<div class="visitor-banner-actions">' +
          '<button type="button" class="btn btn-gold btn-sm" data-visitor-choice="0">' + escHtml(vBtns[0]) + "</button>" +
          '<button type="button" class="btn btn-outline btn-sm" data-visitor-choice="1">' + escHtml(vBtns[1]) + "</button>" +
        "</div>" +
      "</div>";
    }

    var body = "";
    if (abodeTab === "facility") {
      var maxCapA = app.ABODE_MAX_LV || 10;
      var vCfg = app.ABODE_UPGRADES.spiritVein;
      var gCfg = app.ABODE_UPGRADES.garden;
      var fCfg = app.ABODE_UPGRADES.furnace;
      var jbCfg = app.ABODE_UPGRADES.jadeBed;
      var hsCfg = app.ABODE_UPGRADES.hotSpring;
      var spCfg = app.ABODE_UPGRADES.studyPavilion;
      var aaCfg = app.ABODE_UPGRADES.arrayAltar;
      var ffCfg = app.ABODE_UPGRADES.forgeFurnace;
      var bpCfg = app.ABODE_UPGRADES.beastPavilion;
      var tvCfg = app.ABODE_UPGRADES.treasuryVault;
      var vLv = Math.min(maxCapA, ab.spiritVeinLv || 1);
      var gLv = Math.min(maxCapA, ab.gardenLv || 1);
      var fLv = Math.min(maxCapA, ab.furnaceLv || 1);
      var jbLv = Math.min(maxCapA, ab.jadeBedLv || 1);
      var hsLv = Math.min(maxCapA, ab.hotSpringLv || 1);
      var spLv = Math.min(maxCapA, ab.studyPavilionLv || 1);
      var aaLv = Math.min(maxCapA, ab.arrayAltarLv || 1);
      var ffLv = Math.min(maxCapA, ab.forgeFurnaceLv || 1);
      var bpLv = Math.min(maxCapA, ab.beastPavilionLv || 1);
      var tvLv = Math.min(maxCapA, ab.treasuryVaultLv || 1);
      var gNeed = gCfg.harvestDays[gLv - 1];
      var gPct = Math.min(100, Math.round(((ab.gardenDays || 0) / gNeed) * 100));

      var abodeBannerHtml = (app.SCENE_BANNERS && app.SCENE_BANNERS.abode_array)
        ? renderSceneBannerHtml(app.SCENE_BANNERS.abode_array, "洞府十殿靈峰 · 聚靈護法大陣")
        : "";
      var resCapLv = E.getAbodeMaxFacilityLv ? E.getAbodeMaxFacilityLv(w) : maxCapA;
      var resLabel = E.getAbodeResidenceLabel ? E.getAbodeResidenceLabel(w) : "修行洞府";
      var resBannerCard = '<div class="stat-card" style="margin-bottom:10px;border-left:3px solid ' + (resCapLv >= maxCapA ? "#68D391" : "#F6DF87") + ';">' +
        '<div class="stat-row"><strong class="accent-gold">當前居所層級：' + escHtml(resLabel) + '</strong><span class="abode-lv-badge">可擴建上限 Lv.' + resCapLv + ' / ' + maxCapA + '</span></div>' +
        (resCapLv < maxCapA ? '<div class="muted" style="margin-top:4px;">洞府全十座設施最高可修至 Lv.10（Lv.6 起需另耗器魂石）：雜役 Lv.2 → 外門 Lv.3 → 內門 Lv.5 → 核心／執事 Lv.7 → 堂主／長老 Lv.9 → 掌門／太上／自創宗門／太虛仙域 Lv.10（散修則隨大境界逐步開闢）！</div>' : '<div class="muted" style="margin-top:4px;">洞府全十座核心設施已全數解鎖至 Lv.10 仙宮極境（Lv.6–10 須配合器魂石鑄煉）！</div>') +
      "</div>";

      var renderUpBtn = function (partKey, curL, cfgObj) {
        if (curL >= maxCapA) return '<button type="button" class="btn btn-ghost btn-sm" disabled>已滿極境 Lv.10</button>';
        var costM = cfgObj.costs[curL];
        var costD = (cfgObj.dustCosts && cfgObj.dustCosts[curL]) || 0;
        var costTxt = app.formatNum(costM) + " 靈石" + (costD > 0 ? (" + " + costD + " 器魂石") : "");
        if (curL >= resCapLv) {
          return '<button type="button" class="btn btn-outline btn-sm" data-abode-up="' + partKey + '">需更高職階/境界解鎖 Lv.' + (curL + 1) + "</button>";
        }
        return '<button type="button" class="btn btn-gold btn-sm" data-abode-up="' + partKey + '">升至 Lv.' + (curL + 1) + ' (' + costTxt + ')</button>';
      };

      body = abodeBannerHtml + resBannerCard + '<div style="margin-bottom:12px;">當前持有：<strong class="accent-gold">' + app.formatNum(w.money) + ' 靈石</strong> · 器魂石 <strong class="accent-jade">' + (w.spiritDust || 0) + '</strong> 枚 · 累計成丹 <strong>' + (ab.totalCrafted || 0) + '</strong> 枚 · 累計鑄器 <strong>' + (ab.totalForged || 0) + "</strong> 件</div>" +
        '<div class="abode-grid">' +
          '<div class="abode-card">' +
            '<div>' +
              '<div class="stat-row"><strong>' + vCfg.name + '</strong><span class="abode-lv-badge">Lv.' + vLv + ' / ' + maxCapA + '</span></div>' +
              '<div class="item-card-desc" style="margin-top:6px;">' + vCfg.desc + "</div>" +
              '<div style="margin-top:8px;font-size:13px;">每日自動產出：<strong class="accent-gold">+' + app.formatNum(vCfg.dailyMoney[vLv - 1]) + ' 靈石 / 日</strong></div>' +
              (vLv < maxCapA ? '<div class="muted" style="margin-top:3px;">升至 Lv.' + (vLv + 1) + '：每日 +' + app.formatNum(vCfg.dailyMoney[vLv]) + " 靈石</div>" : '<div class="accent-jade" style="margin-top:3px;">已修至十階仙脈極境</div>') +
            "</div>" +
            '<div class="item-card-actions">' + renderUpBtn("spiritVein", vLv, vCfg) + "</div>" +
          "</div>" +

          '<div class="abode-card">' +
            '<div>' +
              '<div class="stat-row"><strong>' + gCfg.name + '</strong><span class="abode-lv-badge">Lv.' + gLv + ' / ' + maxCapA + '</span></div>' +
              '<div class="item-card-desc" style="margin-top:6px;">' + gCfg.desc + "</div>" +
              '<div style="margin-top:8px;font-size:13px;">每 <strong class="accent-jade">' + gNeed + '</strong> 日收成 <strong>' + gCfg.harvestQty[gLv - 1] + '</strong> 株（最高「' + app.HERBS[gCfg.herbMaxIdx[gLv - 1]].name + '」）</div>' +
              '<div class="bar-track" style="margin-top:6px;"><div class="bar-fill bar-jade" style="width:' + gPct + '%"></div></div>' +
              '<div class="muted" style="margin-top:4px;">最近收成：' + escHtml(ab.lastHarvestText || "靜待成熟") + "</div>" +
            "</div>" +
            '<div class="item-card-actions">' + renderUpBtn("garden", gLv, gCfg) + "</div>" +
          "</div>" +

          '<div class="abode-card">' +
            '<div>' +
              '<div class="stat-row"><strong>' + fCfg.name + '</strong><span class="abode-lv-badge">Lv.' + fLv + ' / ' + maxCapA + '</span></div>' +
              '<div class="item-card-desc" style="margin-top:6px;">' + fCfg.desc + "</div>" +
              '<div style="margin-top:8px;font-size:13px;">雙丹同出機率：<strong class="accent-pink">' + Math.round(fCfg.bonusYieldChance[fLv - 1] * 100) + '%</strong></div>' +
              (fLv < maxCapA ? '<div class="muted" style="margin-top:3px;">升至 Lv.' + (fLv + 1) + '：雙丹率 ' + Math.round(fCfg.bonusYieldChance[fLv] * 100) + '% 並精進火候</div>' : '<div class="accent-jade" style="margin-top:3px;">九轉神火臻至十階極境</div>') +
            "</div>" +
            '<div class="item-card-actions">' + renderUpBtn("furnace", fLv, fCfg) + "</div>" +
          "</div>" +

          '<div class="abode-card">' +
            '<div>' +
              '<div class="stat-row"><strong>' + jbCfg.name + '</strong><span class="abode-lv-badge">Lv.' + jbLv + ' / ' + maxCapA + '</span></div>' +
              '<div class="item-card-desc" style="margin-top:6px;">' + jbCfg.desc + "</div>" +
              '<div style="margin-top:8px;font-size:13px;">雙修效率 <strong class="accent-pink">+' + jbCfg.dualBonusPct[jbLv - 1] + '%</strong> · 默契 <strong class="accent-gold">+' + jbCfg.sdayBonus[jbLv - 1] + '</strong></div>' +
              (jbLv < maxCapA ? '<div class="muted" style="margin-top:3px;">升至 Lv.' + (jbLv + 1) + '：雙修效率 +' + jbCfg.dualBonusPct[jbLv] + '% · 默契 +' + jbCfg.sdayBonus[jbLv] + "</div>" : '<div class="accent-jade" style="margin-top:3px;">暖玉靈脈已臻十階極境</div>') +
            "</div>" +
            '<div class="item-card-actions">' + renderUpBtn("jadeBed", jbLv, jbCfg) + "</div>" +
          "</div>" +

          '<div class="abode-card">' +
            '<div>' +
              '<div class="stat-row"><strong>' + hsCfg.name + '</strong><span class="abode-lv-badge">Lv.' + hsLv + ' / ' + maxCapA + '</span></div>' +
              '<div class="item-card-desc" style="margin-top:6px;">' + hsCfg.desc + "</div>" +
              '<div style="margin-top:8px;font-size:13px;">夜宴額外好感 <strong class="accent-pink">+' + hsCfg.banquetLoveBonus[hsLv - 1] + '</strong> · 修羅場減傷 <strong class="accent-jade">-' + hsCfg.shurabaMitPct[hsLv - 1] + '%</strong></div>' +
              (hsLv < maxCapA ? '<div class="muted" style="margin-top:3px;">升至 Lv.' + (hsLv + 1) + '：夜宴好感 +' + hsCfg.banquetLoveBonus[hsLv] + ' · 減傷 -' + hsCfg.shurabaMitPct[hsLv] + "%</div>" : '<div class="accent-jade" style="margin-top:3px;">白玉靈泉常溫不竭</div>') +
            "</div>" +
            '<div class="item-card-actions">' + renderUpBtn("hotSpring", hsLv, hsCfg) + "</div>" +
          "</div>" +

          '<div class="abode-card">' +
            '<div>' +
              '<div class="stat-row"><strong>' + spCfg.name + '</strong><span class="abode-lv-badge">Lv.' + spLv + ' / ' + maxCapA + '</span></div>' +
              '<div class="item-card-desc" style="margin-top:6px;">' + spCfg.desc + "</div>" +
              '<div style="margin-top:8px;font-size:13px;">洞府子孫徒弟修煉速率：<strong class="accent-jade">+' + spCfg.heirExpPct[spLv - 1] + '%</strong></div>' +
              (spLv < maxCapA ? '<div class="muted" style="margin-top:3px;">升至 Lv.' + (spLv + 1) + '：常駐子徒修煉 +' + spCfg.heirExpPct[spLv] + "%</div>" : '<div class="accent-jade" style="margin-top:3px;">九州秘籍盡收藏書亭</div>') +
            "</div>" +
            '<div class="item-card-actions">' + renderUpBtn("studyPavilion", spLv, spCfg) + "</div>" +
          "</div>" +

          '<div class="abode-card" style="border-left:3px solid #63B3ED;">' +
            '<div>' +
              '<div class="stat-row"><strong>' + aaCfg.name + '</strong><span class="abode-lv-badge">Lv.' + aaLv + ' / ' + maxCapA + '</span></div>' +
              '<div class="item-card-desc" style="margin-top:6px;">' + aaCfg.desc + "</div>" +
              '<div style="margin-top:8px;font-size:13px;">修煉 <strong class="accent-jade">+' + aaCfg.expPct[aaLv - 1] + '%</strong> · 破境 <strong class="accent-gold">+' + aaCfg.lvupAdd[aaLv - 1] + '%</strong> · 護山防禦 <strong class="accent-jade">+' + aaCfg.raidDefPct[aaLv - 1] + '%</strong></div>' +
              (aaLv < maxCapA ? '<div class="muted" style="margin-top:3px;">升至 Lv.' + (aaLv + 1) + '：修煉 +' + aaCfg.expPct[aaLv] + '% · 破境 +' + aaCfg.lvupAdd[aaLv] + '% · 護山 +' + aaCfg.raidDefPct[aaLv] + "%</div>" : '<div class="accent-jade" style="margin-top:3px;">先天八卦陣壇已成不破金湯</div>') +
            "</div>" +
            '<div class="item-card-actions">' + renderUpBtn("arrayAltar", aaLv, aaCfg) + "</div>" +
          "</div>" +

          '<div class="abode-card" style="border-left:3px solid #F6AD55;">' +
            '<div>' +
              '<div class="stat-row"><strong>' + ffCfg.name + '</strong><span class="abode-lv-badge">Lv.' + ffLv + ' / ' + maxCapA + '</span></div>' +
              '<div class="item-card-desc" style="margin-top:6px;">' + ffCfg.desc + "</div>" +
              '<div style="margin-top:8px;font-size:13px;">主角法寶戰力 <strong class="accent-gold">+' + ffCfg.atkPct[ffLv - 1] + '%</strong> · 通靈生紋 <strong class="accent-pink">+' + ffCfg.spiritMarkAdd[ffLv - 1] + '%</strong></div>' +
              (ffLv < maxCapA ? '<div class="muted" style="margin-top:3px;">升至 Lv.' + (ffLv + 1) + '：戰力 +' + ffCfg.atkPct[ffLv] + '% · 通靈生紋 +' + ffCfg.spiritMarkAdd[ffLv] + "%</div>" : '<div class="accent-jade" style="margin-top:3px;">神火煉器爐達十階天工</div>') +
            "</div>" +
            '<div class="item-card-actions">' + renderUpBtn("forgeFurnace", ffLv, ffCfg) + "</div>" +
          "</div>" +

          '<div class="abode-card" style="border-left:3px solid #68D391;">' +
            '<div>' +
              '<div class="stat-row"><strong>' + bpCfg.name + '</strong><span class="abode-lv-badge">Lv.' + bpLv + ' / ' + maxCapA + '</span></div>' +
              '<div class="item-card-desc" style="margin-top:6px;">' + bpCfg.desc + "</div>" +
              '<div style="margin-top:8px;font-size:13px;">契約靈伴修煉 <strong class="accent-jade">+' + bpCfg.spiritExpPct[bpLv - 1] + '%</strong> · 月產器魂石 <strong class="accent-gold">×' + bpCfg.monthlyDust[bpLv - 1] + '</strong></div>' +
              (bpLv < maxCapA ? '<div class="muted" style="margin-top:3px;">升至 Lv.' + (bpLv + 1) + '：靈伴修煉 +' + bpCfg.spiritExpPct[bpLv] + '% · 月產器魂石 ×' + bpCfg.monthlyDust[bpLv] + "</div>" : '<div class="accent-jade" style="margin-top:3px;">百獸朝聖仙苑已臻極境</div>') +
            "</div>" +
            '<div class="item-card-actions">' + renderUpBtn("beastPavilion", bpLv, bpCfg) + "</div>" +
          "</div>" +

          '<div class="abode-card" style="border-left:3px solid #D69E2E;">' +
            '<div>' +
              '<div class="stat-row"><strong>' + tvCfg.name + '</strong><span class="abode-lv-badge">Lv.' + tvLv + ' / ' + maxCapA + '</span></div>' +
              '<div class="item-card-desc" style="margin-top:6px;">' + tvCfg.desc + "</div>" +
              '<div style="margin-top:8px;font-size:13px;">仙脈靈石增幅 <strong class="accent-gold">+' + tvCfg.veinBonusPct[tvLv - 1] + '%</strong> · 每月和諧 <strong class="accent-pink">+' + tvCfg.monthlyHarmony[tvLv - 1] + '</strong></div>' +
              (tvLv < maxCapA ? '<div class="muted" style="margin-top:3px;">升至 Lv.' + (tvLv + 1) + '：仙脈增幅 +' + tvCfg.veinBonusPct[tvLv] + '% · 月和諧 +' + tvCfg.monthlyHarmony[tvLv] + "</div>" : '<div class="accent-jade" style="margin-top:3px;">萬寶藏珍閣富可敵宗</div>') +
            "</div>" +
            '<div class="item-card-actions">' + renderUpBtn("treasuryVault", tvLv, tvCfg) + "</div>" +
          "</div>" +
        "</div>" +
        '<div class="steward-bar">' +
          '<div class="stat-row"><strong class="accent-gold">洞府靈童自動管家（中後期減負）</strong><span class="muted">設施達 Lv.2 以上可開啟</span></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
            '<button type="button" class="btn ' + (ab.autoHarvest ? "btn-gold" : "btn-outline") + ' btn-sm" data-toggle-steward="autoHarvest"' + (gLv < 2 ? " disabled" : "") + '>' + (ab.autoHarvest ? "已開啟：靈田靈童催熟收成 (+25%速 / +1株)" : "開啟靈田自動催熟收成 (需靈田Lv.2)") + "</button>" +
            '<button type="button" class="btn ' + (ab.autoStipend ? "btn-gold" : "btn-outline") + ' btn-sm" data-toggle-steward="autoStipend"' + (vLv < 2 ? " disabled" : "") + '>' + (ab.autoStipend ? "已開啟：每月自動領取宗門俸祿／歲貢" : "開啟每月自動領取俸祿歲貢 (需仙脈Lv.2)") + "</button>" +
            '<button type="button" class="btn ' + (ab.autoHealDan ? "btn-gold" : "btn-outline") + ' btn-sm" data-toggle-steward="autoHealDan"' + (fLv < 2 ? " disabled" : "") + '>' + (ab.autoHealDan ? "已開啟：低血／暗傷自動奉服還春丹 (持" + (w.dans[0] || 0) + ")" : "開啟危急暗傷自動奉還春丹 (需丹爐Lv.2)") + "</button>" +
          "</div>" +
          (function () {
            var maxHIdx = gCfg.herbMaxIdx[gLv - 1];
            var prefH = ab.preferredHerbIdx !== undefined ? ab.preferredHerbIdx : -1;
            var optsH = '<option value="-1"' + (prefH < 0 ? " selected" : "") + ">自動高階輪種（依靈田品階）</option>";
            for (var hi = 0; hi <= maxHIdx; hi++) {
              optsH += '<option value="' + hi + '"' + (prefH === hi ? " selected" : "") + '>專種「' + escHtml(app.HERBS[hi].name) + "」</option>";
            }
            return '<div style="margin-top:8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span class="muted">靈田指定輪種目標（需開啟自動催熟）：</span>' +
              '<select id="sel-abode-herb" style="width:auto;min-width:190px;"' + (gLv < 2 || !ab.autoHarvest ? " disabled" : "") + ">" + optsH + "</select>" +
            "</div>";
          })() +
        "</div>" +
        (function () {
          var curToxA = Math.round(w.pillToxicity || 0);
          var curQA = w.year * 4 + Math.floor((w.month - 1) / 3);
          var canSpr = curToxA > 0 && w.lastDetoxQuarter !== curQA && w.money >= 120;
          var canYw = curToxA > 0 && (w.yang || 0) >= 1;
          var gp = w.gardenPlot;
          var gardenSeedHtml = gp
            ? ('<div class="stat-card" style="border-left:3px solid ' + (gp.ready ? "#f6df87" : "#68d391") + ';">' +
                '<div class="stat-row"><strong class="accent-gold">栽種中靈種：' + escHtml(gp.name) + '</strong>' +
                  '<span class="abode-lv-badge">' + (gp.ready ? "霞光熟成 · 可採收" : ("生長 " + Math.floor(gp.daysGrown) + " / " + gp.growDays + " 日")) + '</span></div>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
                  (!gp.ready
                    ? '<button type="button" id="btn-garden-accel-gold" class="btn btn-outline btn-sm"' + (w.money < 240 ? " disabled" : "") + '>靈石催熟 +25日 (240石)</button>' +
                      '<button type="button" id="btn-garden-accel-yang" class="btn btn-pink btn-sm"' + ((w.yang || 0) < 1 ? " disabled" : "") + '>純粹陽氣催熟 +25日 (1陽氣)</button>'
                    : '<button type="button" id="btn-garden-harvest" class="btn btn-gold btn-sm">親手採收自用</button>' +
                      '<button type="button" id="btn-garden-sell" class="btn btn-outline btn-sm">趁坊市變現換靈石' + (w.worldEra === "qi_drought" ? "（枯竭年+40%）" : "") + '</button>') +
                '</div></div>')
            : ('<div class="abode-grid">' + (app.GARDEN_SEEDS || []).map(function (sd) {
                var lvOk = gLv >= sd.minGardenLv;
                var canPl = lvOk && w.money >= sd.costMoney;
                return '<div class="abode-card" style="border-left:3px solid ' + sd.color + ';">' +
                  '<div><div class="stat-row"><strong style="color:' + sd.color + ';">' + escHtml(sd.name) + '</strong><span class="abode-lv-badge">' + sd.costMoney + ' 靈石</span></div>' +
                  '<div class="item-card-desc" style="margin-top:4px;">' + escHtml(sd.desc) + '</div></div>' +
                  '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" data-plant-seed="' + sd.id + '"' + (!canPl ? " disabled" : "") + '>' + (!lvOk ? ("需仙田 Lv." + sd.minGardenLv) : (w.money < sd.costMoney ? "靈石不足" : "播種栽植")) + '</button></div>' +
                '</div>';
              }).join("") + '</div>');

          return '<div class="profile-section" style="margin-top:12px;">' +
            '<h4>體內丹毒洗髓排毒（當前丹毒：' + curToxA + ' / 100' + (curToxA >= 75 ? ' · 丹毒攻心' : (curToxA >= 40 ? ' · 丹毒鬱結' : ' · 經脈清淨')) + '）</h4>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">' +
              '<button type="button" id="btn-detox-spring" class="btn btn-gold btn-sm"' + (!canSpr ? " disabled" : "") + '>' + (curToxA <= 0 ? "經脈無毒無需洗髓" : (w.lastDetoxQuarter === curQA ? "本季靈泉已洗髓" : "洞府靈泉洗髓排毒 (-35毒 / 120石)")) + '</button>' +
              '<button type="button" id="btn-detox-yaowang" class="btn btn-pink btn-sm"' + (!canYw ? " disabled" : "") + '>' + (curToxA <= 0 ? "經脈無毒" : "藥王清毒秘法 (-60毒＋修為6% / 1陽氣)") + '</button>' +
            '</div></div>' +
            '<div class="profile-section" style="margin-top:12px;">' +
              '<h4>靈藥仙田 · 自主栽種珍稀靈種與催熟（當前仙田 Lv.' + gLv + '）</h4>' +
              gardenSeedHtml +
            '</div>';
        })() +
        (function () {
          var arrSt = w.abodeArrays || { unlocked: [], active: [] };
          var arrB = E.getAbodeArrayBonuses ? E.getAbodeArrayBonuses(w) : { combo: null };
          var arrMap = app.ABODE_ARRAYS || {};
          var arrCards = Object.keys(arrMap).map(function (aid) {
            var a = arrMap[aid];
            var isUn = arrSt.unlocked.indexOf(aid) !== -1;
            var isAct = arrSt.active.indexOf(aid) !== -1;
            return '<div class="abode-card" style="border-left:3px solid ' + a.color + ';' + (isAct ? "box-shadow:0 0 0 1px " + a.color + " inset;" : "") + '">' +
              '<div><div class="stat-row"><strong style="color:' + a.color + ';">' + escHtml(a.name) + '</strong><span class="abode-lv-badge">' + (isAct ? "啟用中" : (isUn ? "已刻基" : "未佈設")) + "</span></div>" +
              '<div class="item-card-desc" style="margin-top:5px;">' + escHtml(a.desc) + "</div></div>" +
              '<div class="item-card-actions">' +
                (isUn
                  ? '<button type="button" class="btn ' + (isAct ? "btn-outline" : "btn-gold") + ' btn-sm" data-toggle-array="' + aid + '">' + (isAct ? "收起陣紋" : "啟用護法陣") + "</button>"
                  : '<button type="button" class="btn btn-gold btn-sm" data-unlock-array="' + aid + '">刻陣 (' + a.costMoney + '靈石+' + a.costDust + '石)</button>') +
              "</div></div>";
          }).join("");
          return '<div class="profile-section"><h4>洞府護法陣法組合（最多同時啟用 2 座激發合陣共鳴 · 現持器魂石 ' + (w.spiritDust || 0) + ' 顆）</h4>' +
            (arrB.combo ? ('<div class="stat-card" style="margin-bottom:8px;border-left:3px solid #f6df87;"><strong class="accent-gold">雙陣合鳴已激發 · 【' + escHtml(arrB.combo.name) + '】</strong><div class="muted" style="margin-top:3px;">' + escHtml(arrB.combo.desc) + "</div></div>") : '<div class="muted" style="margin-bottom:8px;">同時啟用任意 2 座護法陣法，即可自動激發專屬雙陣合鳴共鳴加成！</div>') +
            '<div class="abode-grid">' + arrCards + "</div></div>";
        })() +
        (function () {
          var av = w.avatarClone || { active: false, tier: 0, task: "cultivate", runs: 0 };
          var avTier = av.active ? (av.tier || 1) : 0;
          var curAvCfg = avTier >= 1 && app.AVATAR_TIERS ? app.AVATAR_TIERS[avTier] : null;
          var nextAvCfg = avTier < 3 && app.AVATAR_TIERS ? app.AVATAR_TIERS[avTier + 1] : null;
          var realmOkAv = !nextAvCfg || w.protagonist.levelL >= nextAvCfg.minRealm;
          var avUpBtn = nextAvCfg
            ? '<button type="button" id="btn-avatar-upgrade" class="btn btn-gold btn-sm"' + (!realmOkAv ? " disabled" : "") + '>' +
                (!realmOkAv ? ("需達" + app.REALMS[nextAvCfg.minRealm].name + "期") : ((avTier === 0 ? "凝練身外化身" : ("進階「" + escHtml(nextAvCfg.name) + "」")) + " (" + nextAvCfg.money + "石+" + nextAvCfg.dust + "魂+" + nextAvCfg.yang + "陽)")) + "</button>"
            : '<span class="accent-jade" style="font-size:12.5px;font-weight:700;">已修成「一氣化三清」至高極境！</span>';
          var taskCards = (app.AVATAR_TASKS || []).map(function (t) {
            var isCurT = av.active && (av.task || "cultivate") === t.id;
            return '<div class="abode-card" style="border-left:3px solid ' + t.color + ';' + (isCurT ? ("box-shadow:0 0 0 1px " + t.color + " inset;") : "") + '">' +
              '<div><div class="stat-row"><strong style="color:' + t.color + ';">' + escHtml(t.name) + '</strong><span class="abode-lv-badge">' + (isCurT ? "執行中" : "可指派") + "</span></div>" +
              '<div class="item-card-desc" style="margin-top:4px;">' + escHtml(t.desc) + "</div></div>" +
              '<div class="item-card-actions">' +
                '<button type="button" class="btn ' + (isCurT ? "btn-outline" : "btn-gold") + ' btn-sm" data-avatar-task="' + t.id + '"' + (!av.active || isCurT ? " disabled" : "") + '>' + (!av.active ? "請先凝練化身" : (isCurT ? "當前職責" : "改派此項職責")) + "</button>" +
              "</div></div>";
          }).join("");
          return '<div class="profile-section"><h4>本命身外化身 · 一氣化三清（元嬰期解鎖 · 已收穫 ' + (av.runs || 0) + ' 月）</h4>' +
            '<div class="stat-card" style="margin-bottom:8px;border-left:3px solid #90cdf4;">' +
              '<div class="stat-row"><strong class="accent-gold">' + (curAvCfg ? escHtml(curAvCfg.name) : "尚未凝練身外化身") + '</strong>' + avUpBtn + "</div>" +
              '<div class="muted" style="margin-top:4px;">' + (curAvCfg ? ("策略鬥法自動協戰 +" + Math.round(curAvCfg.duelDmgPct * 100) + "% 傷害並減傷 " + curAvCfg.duelGuardPct + "%，每月 1 日依所派職責自動反哺本體！") : "突破至元嬰期後可剖分神魂凝練身外化身，讓化身代你閉關吐納、四海尋寶、鎮守靈脈或慰問道侶！") + "</div>" +
            "</div>" +
            '<div class="abode-grid">' + taskCards + "</div></div>";
        })() +
        (function () {
          var curMDiv = w.year * 12 + w.month;
          var canDiv = w.lastDivinationMonth !== curMDiv;
          var isSeerD = w.protagonist.fami === 5 || w.protagonist.originId === "blind_seer" || w.protagonist.originId === "transmigrated_master";
          var dMult = isSeerD ? 0.5 : 1.0;
          var fc = w.divinationForecast;
          var wardLeft = Math.max(0, (w.tianjiWardUntilDay || 0) - E.getTotalDays(w));
          var mktOpts = Object.keys(E.MARKET_TRENDS || {}).map(function (tk) {
            return '<option value="' + tk + '">' + escHtml(E.MARKET_TRENDS[tk].name) + "</option>";
          }).join("");
          var rSteerOpts = (app.REALM_PHENOMENA || []).map(function (ph) {
            return '<option value="' + ph.id + '">強啟【' + escHtml(ph.name) + "】</option>";
          }).join("");
          return '<div class="profile-section"><h4>九霄天機問卦壇（每月一次' + (isSeerD ? " · 卦道半價特權生效" : "") + (wardLeft > 0 ? (" · 天機庇佑餘 " + wardLeft + " 日") : "") + '）</h4>' +
            (fc ? ('<div class="stat-card" style="margin-bottom:8px;border-left:3px solid #d6bcfa;"><strong class="accent-gold">已鎖定下月天機卦象（' + escHtml(fc.targetMonthKey.replace("_", "年")) + '月）</strong><div class="muted" style="margin-top:3px;">商會必轉：「' + escHtml(fc.trendName) + '」 ｜ 秘境異變：「' + escHtml(fc.realmName) + ' · ' + escHtml(fc.phenomenonName) + '」</div></div>') : "") +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
              '<button type="button" class="btn btn-gold btn-sm" data-divine-mode="omen"' + (!canDiv ? " disabled" : "") + '>預卜下月商機與異變 (' + Math.round(220 * dMult) + '靈石)</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-divine-mode="ward"' + (!canDiv ? " disabled" : "") + '>消災庇佑 30 日 (' + Math.round(260 * dMult) + '靈石)</button>' +
              '<select id="sel-steer-mkt" style="width:auto;min-width:140px;">' + mktOpts + "</select>" +
              '<button type="button" class="btn btn-pink btn-sm" data-divine-mode="steer_market"' + (!canDiv ? " disabled" : "") + '>逆轉商運 (' + Math.round(480 * dMult) + '石+1陽)</button>' +
              '<select id="sel-steer-realm" style="width:auto;min-width:130px;">' + rSteerOpts + "</select>" +
              '<button type="button" class="btn btn-pink btn-sm" data-divine-mode="steer_realm"' + (!canDiv ? " disabled" : "") + '>強啟秘境異變 (' + Math.round(480 * dMult) + '石+1陽)</button>' +
            "</div></div>";
        })();
    } else if (abodeTab === "beasts") {
      var sbSt = w.spiritBeasts || { owned: {}, active: [] };
      var sbBonus = E.getSpiritBeastBonuses ? E.getSpiritBeastBonuses(w) : { ownedCount: 0, collectionAura: false };
      var yaoAffB = E.getSectAffinity ? E.getSectAffinity(7, w) : { tier: 0 };
      body = '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #f6ad55;">' +
          '<div class="stat-row"><strong class="accent-gold">洞府靈獸馴養園（已收服 ' + sbBonus.ownedCount + ' / 6 · 同時出陣護法上限 2 隻）</strong>' +
            '<span class="abode-lv-badge">' + (sbBonus.collectionAura ? "百獸朝宗光環生效 (+5%全屬性)" : "收服 4 隻啟用百獸朝宗光環") + "</span></div>" +
          '<div class="muted" style="margin-top:4px;">持有靈石 <strong class="accent-gold">' + app.formatNum(w.money) + '</strong> · 出陣靈獸不僅提供常駐修仙光環，更於每月 1 日自動外出尋回靈草、器魂石、陽氣乃至上古秘鑰！' + (yaoAffB.tier >= 1 ? "（萬獸山交好折扣：收服費用七五折！）" : "") + "</div>" +
        "</div>" +
        '<div class="abode-grid">' + (app.SPIRIT_BEASTS || []).map(function (b) {
          var ownedObj = sbSt.owned && sbSt.owned[b.id];
          var isActB = (sbSt.active || []).indexOf(b.id) !== -1;
          var bSrc = (app.BEAST_PORTRAITS && app.BEAST_PORTRAITS[b.portraitKey]) || "";
          var tameCost = Math.round(b.costMoney * (yaoAffB.tier >= 1 ? 0.75 : 1.0));
          var lvLabel = ownedObj ? (ownedObj.lv === 3 ? "三階 · 太古瑞獸" : (ownedObj.lv === 2 ? "二階 · 千年靈獸" : "一階 · 靈獸幼體")) : "待馴養收服";
          var blLv = ownedObj ? (ownedObj.bloodlineLv || 0) : 0;
          var nextBl = blLv + 1;
          var blCostG = 500 * nextBl;
          var blCostD = 2 * nextBl;
          var blBadge = ownedObj && blLv > 0 ? (' <span class="rel-pill rel-pill-const">' + escHtml(b.atavismTitle || "太古返祖") + " Lv." + blLv + "</span>") : "";
          var skHtml = b.combatSkill
            ? '<div style="font-size:12px;margin-top:4px;color:#f6df87;">策略鬥法本命神通 · 【' + escHtml(b.combatSkill.name) + '】：<span class="muted">' + escHtml(b.combatSkill.desc) + "</span></div>"
            : "";
          var lockedB = !ownedObj && w.protagonist.levelL < (b.minRealm || 0);
          return '<div class="abode-card" style="border-left:3px solid ' + b.color + ';' + (isActB ? "box-shadow:0 0 0 1px " + b.color + " inset;" : "") + '">' +
            '<div>' +
              '<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px;">' +
                '<img src="' + bSrc + '" alt="' + escHtml(b.name) + '" style="width:76px;height:76px;border-radius:10px;object-fit:cover;border:2px solid ' + b.color + ';flex-shrink:0;" />' +
                '<div style="flex:1;min-width:0;">' +
                  '<div class="stat-row"><strong style="color:' + b.color + ';font-size:15px;">' + escHtml(b.name) + blBadge + '</strong><span class="abode-lv-badge">' + (isActB ? "出陣護法中" : lvLabel) + "</span></div>" +
                  '<div class="item-card-desc" style="margin-top:4px;">' + escHtml(b.desc) + "</div>" +
                "</div>" +
              "</div>" +
              '<div class="muted" style="font-size:12px;">每月尋寶：' + escHtml(b.monthlyLoot) + "</div>" +
              skHtml +
            "</div>" +
            '<div class="item-card-actions" style="display:flex;gap:6px;flex-wrap:wrap;">' +
              (!ownedObj
                ? '<button type="button" class="btn btn-gold btn-sm" data-tame-beast="' + b.id + '"' + (lockedB ? " disabled" : "") + '>' + (lockedB ? ("需達" + app.REALMS[b.minRealm].name + "期") : ("佈陣收服 (" + tameCost + "靈石)")) + "</button>"
                : '<button type="button" class="btn ' + (isActB ? "btn-outline" : "btn-gold") + ' btn-sm" data-toggle-beast="' + b.id + '">' + (isActB ? "召回休憩" : "派遣出陣護法") + "</button>" +
                  (ownedObj.lv < 3
                    ? '<button type="button" class="btn btn-pink btn-sm" data-feed-beast="' + b.id + '">靈果進階 Lv.' + (ownedObj.lv + 1) + ' (' + (380 * (ownedObj.lv + 1)) + '靈石+2靈草)</button>'
                    : '<span class="accent-jade" style="font-size:12px;">已達太古瑞獸三階</span>') +
                  (blLv < 3
                    ? '<button type="button" class="btn btn-outline btn-sm" data-purify-beast="' + b.id + '"' + (ownedObj.lv < 2 ? " disabled" : "") + '>' + (ownedObj.lv < 2 ? "血脈返祖(需Lv.2)" : ("血脈返祖 Lv." + nextBl + " (" + blCostG + "石+" + blCostD + "魂石" + (nextBl === 3 ? "+1陽" : "") + ")")) + "</button>"
                    : '<span class="accent-gold" style="font-size:12px;">返祖真血已圓滿 Lv.3</span>')) +
            "</div></div>";
        }).join("") + "</div>" +
        (function () {
          var spArr = [];
          if (w.sword && w.sword.spiritId !== null) {
            var swObj = E.getPerson(w.sword.spiritId);
            if (swObj && swObj.live) spArr.push(swObj);
          }
          if (w.egg && w.egg.petId !== null) {
            var ptObj = E.getPerson(w.egg.petId);
            if (ptObj && ptObj.live) spArr.push(ptObj);
          }
          var ancB = E.getAncestralSpiritBonuses ? E.getAncestralSpiritBonuses(w) : { expPct: 0, dualPct: 0 };
          var canAncYr = w.protagonist.levelL >= 2 && w.lastSpiritAncestralYear !== w.year;
          return '<div class="profile-section" style="margin-top:14px;">' +
            '<h4>化形真靈（本命劍靈／神獸）血脈返祖大劫（金丹期 · 每年一次 · 當前總回哺：靈氣 +' + ancB.expPct + '% / 雙修 +' + ancB.dualPct + '%）</h4>' +
            (spArr.length === 0
              ? '<div class="muted">尚未化形本命劍靈或蒼龍／赤鳳神獸。待溫養化形後，可於此主持「真靈返祖大劫」大幅覺醒血脈並雙向回哺！</div>'
              : '<div class="abode-grid">' + spArr.map(function (sp) {
                  var rAnc = sp.ancestralRank || 0;
                  var spTag = sp.specialType === "dragon" ? "蒼龍龍君" : (sp.specialType === "phoenix" ? "赤鳳鳳君" : "本命劍靈");
                  var canThis = canAncYr && rAnc < 3;
                  return '<div class="abode-card" style="border-left:3px solid #f6df87;">' +
                    '<div><div class="stat-row"><strong class="p-link" data-pid="' + sp.id + '">' + escHtml(sp.name) + '（' + spTag + '）</strong><span class="abode-lv-badge">返祖 Lv.' + rAnc + ' / 3</span></div>' +
                    '<div class="item-card-desc" style="margin-top:4px;">每層返祖提升其武力 +20%，並永久回哺主角修煉靈氣 +6%、雙修效率 +8%（可陰陽合璧或器魂陣護法）！</div></div>' +
                    '<div class="item-card-actions"><button type="button" class="btn btn-pink btn-sm" data-spirit-ancestral="' + sp.id + '"' + (!canThis ? " disabled" : "") + '>' + (rAnc >= 3 ? "真靈返祖已圓滿 Lv.3" : (w.protagonist.levelL < 2 ? "需金丹期以上" : (w.lastSpiritAncestralYear === w.year ? "本年已主持返祖" : "開啟真靈血脈返祖大劫"))) + '</button></div>' +
                  '</div>';
                }).join("") + '</div>') +
          '</div>';
        })();
    } else if (abodeTab === "alchemy") {
      var fLv2 = ab.furnaceLv || 1;
      var alcSt = E.getAlchemyStats ? E.getAlchemyStats(w) : { rankName: "初入丹道", totalCrafted: 0, profSucc: 0, alcDiscCnt: 0, hasYwArt: false, ywPct: 0, doubleChance: 0.05, extraSucc: 0 };
      var flB = E.getHeavenlyFlameBonuses ? E.getHeavenlyFlameBonuses(w) : { ownedCount: 0, activeFlame: null, fusedTier: 0, alcDouble: 0, atkPct: 0, expPct: 0 };
      var hfSt = w.heavenlyFlames || { owned: [], activeId: null, flameLv: {}, fusedTier: 0, lastHuntHalfYear: -99 };
      var curHalfF = w.year * 2 + (w.month >= 7 ? 1 : 0);
      var canHuntHalf = hfSt.lastHuntHalfYear !== curHalfF;
      var synNotes = [];
      if (alcSt.ywPct > 0) synNotes.push("藥王谷 +" + alcSt.ywPct + "%");
      if (alcSt.alcDiscCnt > 0) synNotes.push("丹道弟子×" + alcSt.alcDiscCnt + "（成丹+" + (alcSt.alcDiscCnt * 8) + "%/雙丹+" + (alcSt.alcDiscCnt * 10) + "%）");
      if (alcSt.hasYwArt) synNotes.push("百草聖典（成丹+10%/雙丹+12%）");
      if (alcSt.profSucc > 0) synNotes.push("丹師熟練 +" + alcSt.profSucc + "%");
      if (flB.activeFlame) synNotes.push("異火「" + flB.activeFlame.name + "」Lv." + flB.activeLv + "（雙丹+" + flB.alcDouble + "% / 武力+" + flB.atkPct + "% / 靈氣+" + flB.expPct + "%）");
      var fuseBtnLabel = flB.fusedTier >= 2
        ? "已修成「三炎歸一 · 焚天帝炎」極境"
        : (flB.fusedTier === 0
          ? "施行雙火融合（需2異火 · 1600石+8魂石+2陽）"
          : "施行三炎歸一（需3異火 · 3200石+14魂石+4陽）");
      var canFuseNow = (flB.fusedTier === 0 && (hfSt.owned || []).length >= 2) || (flB.fusedTier === 1 && (hfSt.owned || []).length >= 3);
      var flamePanelHtml =
        '<div class="profile-section" style="margin-top:0;margin-bottom:14px;border-top:none;padding-top:0;">' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:8px;">' +
            '<div><h4 class="accent-gold" style="margin:0;">九州天地異火榜（已收服 ' + (hfSt.owned || []).length + '/' + (app.HEAVENLY_FLAMES || []).length + ' · ' + (flB.fusedTier >= 2 ? "三炎歸一" : (flB.fusedTier === 1 ? "雙火融蓮" : "未融合")) + '）</h4>' +
            '<div class="muted" style="font-size:12px;">主用異火發揮 100% 威能並於策略鬥法自動觸發「異火焚天」灼傷，其餘已收服異火提供 25% 丹田共鳴！每半年可赴火脈收服一次。</div></div>' +
            '<button type="button" id="btn-fuse-flames" class="btn btn-pink btn-sm"' + (!canFuseNow || flB.fusedTier >= 2 ? " disabled" : "") + '>' + fuseBtnLabel + "</button>" +
          "</div>" +
          '<div class="abode-grid">' + (app.HEAVENLY_FLAMES || []).map(function (fl) {
            var isOwnedF = (hfSt.owned || []).indexOf(fl.id) !== -1;
            var isActiveF = flB.activeFlame && flB.activeFlame.id === fl.id;
            var fLv = isOwnedF ? ((hfSt.flameLv && hfSt.flameLv[fl.id]) || 1) : 0;
            var realmLockF = !isOwnedF && w.protagonist.levelL < fl.minRealm;
            var nDust = fLv === 1 ? 4 : 8;
            var nMoney = fLv === 1 ? 900 : 1800;
            var nYang = fLv === 1 ? 0 : 2;
            return '<div class="abode-card" style="border-left:3px solid ' + fl.color + ';' + (isActiveF ? ("box-shadow:0 0 0 1px " + fl.color + " inset;") : "") + '">' +
              '<div>' +
                '<div class="stat-row"><strong style="color:' + fl.color + ';">榜第 ' + fl.rank + ' · ' + escHtml(fl.name) + '</strong><span class="abode-lv-badge">' + (isActiveF ? ("主用 Lv." + fLv + "/3") : (isOwnedF ? ("共鳴 Lv." + fLv + "/3") : ("需" + app.REALMS[fl.minRealm].name))) + "</span></div>" +
                '<div class="item-card-desc" style="margin-top:4px;">' + escHtml(fl.desc) + "</div>" +
                '<div class="muted" style="font-size:11.5px;margin-top:4px;">出沒：' + escHtml(fl.originPlace) + ' · 鬥法神通【' + escHtml(fl.duelProcName) + "】</div>" +
              "</div>" +
              '<div class="item-card-actions" style="display:flex;gap:6px;flex-wrap:wrap;">' +
                (!isOwnedF
                  ? '<button type="button" class="btn btn-gold btn-sm" data-hunt-flame="' + fl.id + '"' + (realmLockF || !canHuntHalf ? " disabled" : "") + '>' + (realmLockF ? ("需" + app.REALMS[fl.minRealm].name) : (!canHuntHalf ? "本半年已尋火" : ("赴險收服 (" + fl.huntCost + "靈石)"))) + "</button>"
                  : (!isActiveF ? '<button type="button" class="btn btn-outline btn-sm" data-equip-flame="' + fl.id + '">設為主用異火</button>' : '<span class="accent-gold" style="font-size:12px;">主用煉化中</span>') +
                    (fLv < 3
                      ? '<button type="button" class="btn btn-pink btn-sm" data-nurture-flame="' + fl.id + '">溫養 Lv.' + (fLv + 1) + ' (' + nMoney + '石+' + nDust + '魂' + (nYang ? ("+" + nYang + "陽") : "") + ')</button>'
                      : '<span class="accent-jade" style="font-size:12px;">異火三階極境</span>')) +
              "</div></div>";
          }).join("") + "</div></div>";
      body = '<div class="stat-card" style="margin-bottom:10px;">' +
          '<div class="stat-row"><span>九轉丹爐 <strong>Lv.' + fLv2 + '</strong> · 丹師品階 <strong class="accent-gold">' + escHtml(alcSt.rankName) + '</strong>（已煉 ' + alcSt.totalCrafted + ' 枚）</span>' +
          '<span>雙丹率 <strong class="accent-pink">' + Math.round(alcSt.doubleChance * 100) + '%</strong> · 靈石 <strong class="accent-gold">' + app.formatNum(w.money) + '</strong> · 器魂石 <strong class="accent-jade">' + (w.spiritDust || 0) + "</strong></span></div>" +
          '<div class="muted" style="margin-top:4px;">' + (synNotes.length ? ("當前加持：" + synNotes.join(" · ")) : "升級丹爐、收服天地異火、交好藥王谷、培養丹道弟子或領悟《百草回春聖典》可大幅提高成丹率與雙丹奇蹟！") + "</div>" +
          ((w.abode && (w.abode.primordialHerbCharges || 0) > 0)
            ? '<div style="margin-top:6px;padding:5px 9px;border-radius:6px;background:rgba(104,211,145,0.14);border:1px solid rgba(104,211,145,0.45);font-size:12.5px;color:#9ae6b4;"><strong>先天靈田藥引就緒 ×' + w.abode.primordialHerbCharges + '/6：</strong>下一爐煉丹／合歡秘藥將自動消耗 1 份，成丹率 +12%、雙丹率 +22%、五色丹雷極品率 +18%！</div>'
            : '<div class="muted" style="margin-top:4px;font-size:12px;">提示：親手採收「靈藥仙田」靈種（非出售）可凝結「先天靈田藥引」，大幅提高煉丹雙丹與五色丹雷機率！</div>') +
        "</div>" + flamePanelHtml +
        '<div class="item-grid">' + app.ALCHEMY_RECIPES.map(function (rec) {
          var dan = app.DANS[rec.danId];
          var unlocked = fLv2 >= rec.minFurnace;
          var canCraft = unlocked && w.money >= rec.money;
          var veinMoney = rec.money + Math.max(40, Math.round(rec.money * 0.35));
          var canVeinCraft = unlocked && w.money >= veinMoney;
          var baseSuccUi = 0.84 + (fLv2 - rec.minFurnace) * 0.05 + alcSt.extraSucc - (rec.minFurnace - 1) * 0.05;
          var estSucc = Math.round(Math.max(0.58, Math.min(0.98, baseSuccUi)) * 100);
          var veinSucc = Math.round(Math.max(0.44, Math.min(0.88, baseSuccUi - 0.12)) * 100);
          var veinThunder = Math.round(Math.max(0.55, Math.min(0.88, 0.55 + fLv2 * 0.06 + (alcSt.profSucc || 0) * 0.008)) * 100);
          var ingHtml = rec.herbs.map(function (req) {
            var have = w.herbs[req.id] || 0;
            if (have < req.qty) { canCraft = false; canVeinCraft = false; }
            return '<span style="color:' + (have >= req.qty ? "#68d391" : "#fc8181") + '">' + app.HERBS[req.id].name + " " + have + "/" + req.qty + "</span>";
          }).join(" + ") + (rec.money > 0 ? ' + <span style="color:' + (w.money >= rec.money ? "#f6df87" : "#fc8181") + '">' + rec.money + "靈石</span>" : "");
          return '<div class="item-card">' +
            '<div class="item-card-top"><strong>' + dan.name + '</strong><span class="muted">持 ' + (w.dans[rec.danId] || 0) + (unlocked ? (" · 常規 " + estSucc + "%") : "") + "</span></div>" +
            '<div class="item-card-desc">' + dan.desc + "</div>" +
            '<div style="font-size:11.5px;">材料：' + ingHtml + "</div>" +
            (unlocked ? ('<div class="muted" style="font-size:11px;margin-top:3px;">凝紋引雷：成丹 ' + veinSucc + '% · 引雷雙倍 ' + veinThunder + '%（需 ' + veinMoney + '靈石，失敗易炸爐留輕傷）</div>') : "") +
            '<div class="item-card-actions">' +
              (!unlocked
                ? '<span class="muted">需丹爐 Lv.' + rec.minFurnace + "</span>"
                : '<button type="button" class="btn btn-gold btn-sm" data-craft-pill="' + rec.id + ':1"' + (!canCraft ? " disabled" : "") + '>煉製 1 枚</button>' +
                  '<button type="button" class="btn btn-outline btn-sm" data-craft-pill="' + rec.id + ':5"' + (!canCraft ? " disabled" : "") + '>連煉 5 枚</button>' +
                  '<button type="button" class="btn btn-pink btn-sm" data-craft-pill="' + rec.id + ':1:vein"' + (!canVeinCraft ? " disabled" : "") + '>凝紋引雷 (1枚)</button>') +
            "</div>" +
          "</div>";
        }).join("") + "</div>" +
        '<div class="profile-section" style="margin-top:16px;"><h4 class="accent-pink">合歡秘藥煉製（專供雙修助興、催乳調教與敏感開發）</h4>' +
        '<div class="item-grid">' + (app.CARNAL_ELIXIRS || []).map(function (el) {
          var unlE = fLv2 >= el.minFurnace;
          var okE = unlE;
          var ingE = el.herbs.map(function (rq) {
            var hv = w.herbs[rq.id] || 0;
            if (hv < rq.qty) okE = false;
            return '<span style="color:' + (hv >= rq.qty ? "#68d391" : "#fc8181") + '">' + app.HERBS[rq.id].name + " " + hv + "/" + rq.qty + "</span>";
          }).join(" + ");
          var curHold = (w.carnalElixirs && w.carnalElixirs[el.id]) || 0;
          return '<div class="item-card">' +
            '<div class="item-card-top"><strong class="accent-pink">' + escHtml(el.name) + '</strong><span class="muted">持 ' + curHold + '</span></div>' +
            '<div class="item-card-desc">' + escHtml(el.desc) + '</div>' +
            '<div style="font-size:11.5px;">靈草：' + ingE + '</div>' +
            '<div class="item-card-actions">' +
              (!unlE
                ? '<span class="muted">需丹爐 Lv.' + el.minFurnace + '</span>'
                : '<button type="button" class="btn btn-pink btn-sm" data-craft-elixir="' + el.id + ':1"' + (!okE ? " disabled" : "") + '>煉製 1 份</button>' +
                  '<button type="button" class="btn btn-outline btn-sm" data-craft-elixir="' + el.id + ':3"' + (!okE ? " disabled" : "") + '>連煉 3 份</button>') +
            "</div></div>";
        }).join("") + "</div></div>";
    } else if (abodeTab === "forge") {
      var dustHave = w.spiritDust || 0;
      var protagF = w.protagonist;
      var equippedRefHtml = app.EQUIP_SLOTS.map(function (sl) {
        var eq = protagF.equipped[sl.id];
        if (!eq) {
          return '<div class="item-card"><div class="item-card-top"><span class="muted">' + sl.name + '</span><span class="muted">未穿戴</span></div><div class="item-card-desc">請先至儲物戒裝備法寶後再進行精煉。</div></div>';
        }
        var curR = eq.refineLv || 0;
        var gr = app.EQUIP_GRADES[eq.grade] || app.EQUIP_GRADES[0];
        var ef = app.EFFECT_LABELS[eq.effectType];
        var effV = E.getEquipEffectiveVal ? E.getEquipEffectiveVal(eq) : eq.value;
        var dCost = (curR + 1) * 2;
        var gCost = (curR + 1) * 250;
        var canRef = curR < 5 && dustHave >= dCost && w.money >= gCost;
        var markBadgeF = eq.spiritMark ? (' <span class="rel-pill rel-pill-const">通靈·' + escHtml(eq.spiritMarkName || "靈紋") + "</span>") : "";
        var spCfgF = (eq.artifactSpirit && app.ARTIFACT_SPIRITS) ? app.ARTIFACT_SPIRITS[eq.artifactSpirit] : null;
        var spBadgeF = spCfgF ? (' <span class="rel-pill" style="border-color:' + spCfgF.color + ';color:' + spCfgF.color + ';">' + (eq.spiritAscended ? "器靈二階·化靈·" : "器靈·") + escHtml(spCfgF.name) + "</span>") : "";
        var canAwakenSp = curR >= 5 && !!eq.spiritMark && !spCfgF && dustHave >= 6 && w.money >= 1200 && (w.yang || 0) >= 1;
        var canRerollSp = !!spCfgF && dustHave >= 4 && w.money >= 600;
        var canAscendSp = !!spCfgF && !eq.spiritAscended && dustHave >= 8 && w.money >= 1800 && (w.yang || 0) >= 1;
        return '<div class="item-card" style="border-color:' + (spCfgF ? spCfgF.color : (eq.spiritMark || curR > 0 ? "var(--border-gold-strong)" : "var(--border-subtle)")) + ';">' +
          '<div class="item-card-top"><div><strong style="color:' + gr.color + '">' + escHtml(eq.name) + (curR > 0 ? " +" + curR : "") + '</strong>' + markBadgeF + spBadgeF + '</div><span class="abode-lv-badge">+' + curR + ' / +5</span></div>' +
          '<div class="item-card-desc">' + sl.name + " · " + (ef ? ef.name + " +" + effV + ef.suffix : "") + (eq.spiritMark ? "（含通靈生紋 +25% 加成）" : "（每階強化 +20% 詞條威力）") + "</div>" +
          (spCfgF ? ('<div style="font-size:12px;margin-top:4px;color:' + spCfgF.color + ';">器靈神通：' + escHtml(spCfgF.desc) + (eq.spiritAscended ? "（二階化靈全神通 ×1.5 倍 · 額外武力 +6% · 修煉 +4%）" : "") + "</div>") : "") +
          '<div class="item-card-actions">' +
            (curR < 5
              ? '<button type="button" class="btn btn-gold btn-sm" data-refine-slot="' + sl.id + '"' + (!canRef ? " disabled" : "") + '>精煉 +' + (curR + 1) + "（" + dCost + "器魂石+" + gCost + "靈石）</button>"
              : '<span class="accent-jade" style="font-size:12px;">已精煉 +5</span>') +
            '<button type="button" class="btn btn-outline btn-sm" data-reroll-slot="' + sl.id + '"' + (dustHave < 3 || w.money < 320 ? " disabled" : "") + '>重洗詞條 (3石+320靈石)</button>' +
            (!spCfgF
              ? '<button type="button" class="btn btn-pink btn-sm" data-awaken-spirit="' + sl.id + ':0"' + (!canAwakenSp ? " disabled" : "") + '>' + (curR < 5 || !eq.spiritMark ? "覺醒器靈(需+5通靈)" : "點化覺醒器靈(6魂+1200石+1陽)") + "</button>"
              : '<button type="button" class="btn btn-outline btn-sm" data-awaken-spirit="' + sl.id + ':1"' + (!canRerollSp ? " disabled" : "") + '>重塑器靈真魂(4魂+600石)</button>' +
                (!eq.spiritAscended
                  ? '<button type="button" class="btn btn-gold btn-sm" data-ascend-spirit="' + sl.id + '"' + (!canAscendSp ? " disabled" : "") + '>二階化靈昇華(8魂+1800石+1陽)</button>'
                  : '<span class="accent-gold" style="font-size:12px;">已臻二階化靈</span>')) +
          "</div></div>";
      }).join("");

      var salvageHtml = '<div class="bulk-qol-bar">' +
          '<span class="muted">一鍵批次熔解低階閒置法寶（自動保護通靈／套裝／器靈／高精煉珍品）</span>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-outline btn-sm" data-bulk-salvage="3">一鍵熔解黃階以下</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-bulk-salvage="4">一鍵熔解玄階以下</button>' +
          "</div>" +
        "</div>" +
        (w.equips.length
          ? '<div class="group-invite-list">' + w.equips.slice(0, 12).map(function (eq, idx) {
              var estDust = (eq.grade + 1) * 2 + (eq.refineLv || 0) + (eq.spiritMark ? 3 : 0) + (eq.artifactSpirit ? 6 : 0) + (eq.spiritAscended ? 6 : 0);
              return '<button type="button" class="group-invite-chip" data-salvage-eq="' + idx + '">熔煉「' + escHtml(eq.name) + '」(+ ' + estDust + ' 器魂石)</button>';
            }).join("") + "</div>"
          : '<div class="muted">儲物戒中暫無閒置法寶可供熔煉。</div>');

      var resF = E.getEquipResonance ? E.getEquipResonance(protagF) : null;
      var resCardHtml = resF
        ? ('<div class="stat-card" style="margin-bottom:10px;">' +
            '<div class="stat-row"><strong class="' + (resF.tier > 0 ? "accent-gold" : "") + '">裝備品階套裝共鳴 · ' + escHtml(resF.name) + '</strong>' +
              '<span class="abode-lv-badge">Tier ' + resF.tier + ' / 4</span></div>' +
            '<div class="muted" style="margin-top:4px;">' +
              (resF.tier > 0
                ? ("當前加成：武力 +" + resF.atkPct + "% · 修煉 +" + resF.expPct + "% · 突破 +" + resF.lvupAdd + "%" + (resF.dualPct ? (" · 雙修 +" + resF.dualPct + "%") : "") + " ｜ " + escHtml(resF.nextHint))
                : escHtml(resF.nextHint)) +
            "</div></div>")
        : "";

      var setBF = E.getEquipSetBonuses ? E.getEquipSetBonuses(protagF) : { activeSets: [] };
      var setCardHtml = '<div class="stat-card" style="margin-bottom:10px;border-left:3px solid #90CDF4;">' +
        '<div class="stat-row"><strong class="accent-gold">上古法寶套裝羈絆（穿戴同套裝 2件／3件自動激發）</strong><span class="abode-lv-badge">' + (setBF.activeSets.length ? (setBF.activeSets.length + " 套生效中") : "未啟動") + "</span></div>" +
        '<div class="muted" style="margin-top:4px;">' +
          (setBF.activeSets.length
            ? setBF.activeSets.map(function (as) { return '<span style="color:' + as.color + ';font-weight:700;">【' + escHtml(as.name) + " " + as.count + '件】</span>' + escHtml(as.tierDesc); }).join(" ｜ ")
            : "宇階以上法寶有機率自帶「青蓮／太虛劍尊／紅塵合歡／太古龍鳳」套裝古印，亦可於下方消耗器魂石定向銘刻！") +
        "</div></div>";

      var swTemperLv = (w.sword && w.sword.temperLv) || 0;
      var swordFeedable = [];
      for (var sfi = 0; sfi < w.equips.length; sfi++) {
        if (w.equips[sfi] && w.equips[sfi].grade >= 2) swordFeedable.push({ eq: w.equips[sfi], idx: sfi });
      }
      var swordTemperHtml = '<div class="profile-section"><h4>本命神劍吞寶溫養（淬鋒 Lv.' + swTemperLv + ' / 5 · 神劍武力倍率額外 +' + (swTemperLv * 5) + '%）</h4>' +
        (!w.sword || !w.sword.forged
          ? '<div class="muted">尚未鑄成本命神劍。集齊八大靈材煉劍後，即可吞噬宙階以上閒置法寶永久提升神劍淬鋒與劍靈修為！</div>'
          : (swTemperLv >= 5
              ? '<div class="accent-jade">本命神劍淬鋒已達極境 Lv.5（神劍武力倍率永久 +25%）！</div>'
              : (swordFeedable.length
                  ? '<div class="muted" style="margin-bottom:6px;">點選一件宙階以上閒置法寶投入劍爐，永久強化本命神劍倍率 +5% 並大增劍靈修為／好感：</div>' +
                    '<div class="group-invite-list">' + swordFeedable.slice(0, 10).map(function (it) {
                      return '<button type="button" class="group-invite-chip" data-feed-sword="' + it.idx + '">吞噬「' + escHtml(it.eq.name) + '」（' + app.EQUIP_GRADES[it.eq.grade].name + '）溫劍</button>';
                    }).join("") + "</div>"
                  : '<div class="muted">儲物戒中暫無「宙階」以上閒置法寶可供吞噬溫養本命神劍。</div>'))) +
        (function () {
          var thRank = (w.sword && w.sword.thunderRank) || 0;
          var canTh = !!(w.sword && w.sword.forged && thRank < 3 && w.lastSwordThunderYear !== w.year);
          return '<div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--border-subtle);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
            '<div><strong style="color:#90CDF4;">本命神劍 · 九霄淬雷鍛紋（Lv.' + thRank + ' / 3）</strong>' +
              '<div class="muted" style="font-size:12px;">每層永久提升主角總武力 +8%、渡劫死亡率 -4%，若劍靈已化形更享人劍合一加成（每年一次）！</div></div>' +
            '<button type="button" id="btn-sword-thunder" class="btn btn-gold btn-sm"' + (!canTh ? " disabled" : "") + '>' + (!w.sword || !w.sword.forged ? "尚未鑄成本命劍" : (thRank >= 3 ? "九霄雷紋已滿級" : (w.lastSwordThunderYear === w.year ? "本年已引雷淬劍" : "引九霄紫雷淬劍鍛紋"))) + '</button>' +
          '</div>';
        })() +
        "</div>";

      var markSrcList = [];
      for (var msi = 0; msi < w.equips.length; msi++) {
        if (w.equips[msi] && w.equips[msi].spiritMark) markSrcList.push({ eq: w.equips[msi], idx: msi });
      }
      var markDstList = [];
      for (var mdi = 0; mdi < app.EQUIP_SLOTS.length; mdi++) {
        var dEq = protagF.equipped[app.EQUIP_SLOTS[mdi].id];
        if (dEq && !dEq.spiritMark) markDstList.push({ eq: dEq, slotId: app.EQUIP_SLOTS[mdi].id, slotName: app.EQUIP_SLOTS[mdi].name });
      }
      var markTransferHtml = '<div class="profile-section"><h4>通靈靈紋移星轉移（4 器魂石 + 500 靈石 · 移印 +25% 靈紋至隨身神兵）</h4>' +
        (markSrcList.length && markDstList.length
          ? '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
              '<select id="sel-mark-src" style="flex:1;min-width:170px;">' + markSrcList.map(function (it) {
                return '<option value="' + it.idx + '">' + escHtml(it.eq.name) + "（" + escHtml(it.eq.spiritMarkName || "靈紋") + "）</option>";
              }).join("") + "</select>" +
              '<span class="muted">移印至</span>' +
              '<select id="sel-mark-dst" style="flex:1;min-width:170px;">' + markDstList.map(function (it) {
                return '<option value="' + it.slotId + '">' + escHtml(it.slotName) + " · " + escHtml(it.eq.name) + "</option>";
              }).join("") + "</select>" +
              '<button type="button" id="btn-transfer-mark" class="btn btn-gold btn-sm"' + (dustHave < 4 || w.money < 500 ? " disabled" : "") + '>啟動移星轉紋</button>' +
            "</div>"
          : '<div class="muted">須於儲物戒持有「通靈生紋」閒置法寶，且隨身裝備尚有未生紋之法寶方可進行移星轉紋。</div>') +
        "</div>";

      var setSlotCands = [];
      for (var sdi = 0; sdi < app.EQUIP_SLOTS.length; sdi++) {
        var sEq = protagF.equipped[app.EQUIP_SLOTS[sdi].id];
        if (sEq && sEq.grade >= 3) setSlotCands.push({ eq: sEq, slotId: app.EQUIP_SLOTS[sdi].id, slotName: app.EQUIP_SLOTS[sdi].name });
      }
      var setEngraveHtml = '<div class="profile-section"><h4>上古套裝印記銘刻（5 器魂石 + 650 靈石 · 限隨身宇階以上法寶）</h4>' +
        (setSlotCands.length
          ? '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
              '<select id="sel-set-slot" style="flex:1;min-width:170px;">' + setSlotCands.map(function (it) {
                return '<option value="' + it.slotId + '">' + escHtml(it.slotName) + " · " + escHtml(it.eq.name) + "</option>";
              }).join("") + "</select>" +
              '<select id="sel-set-id" style="flex:1;min-width:190px;">' + Object.keys(app.ARTIFACT_SETS || {}).map(function (sid) {
                var sc = app.ARTIFACT_SETS[sid];
                return '<option value="' + sid + '">' + escHtml(sc.name) + "（" + escHtml(sc.desc2) + "）</option>";
              }).join("") + "</select>" +
              '<button type="button" id="btn-engrave-set" class="btn btn-gold btn-sm"' + (dustHave < 5 || w.money < 650 ? " disabled" : "") + '>銘刻古套裝印記</button>' +
            "</div>"
          : '<div class="muted">請先穿戴「宇階（Grade 3）」以上法寶，方可於此銘刻四大上古套裝印記湊齊 2／3 件羈絆。</div>') +
        "</div>";

      body = '<div style="margin-bottom:10px;">持有靈石 <strong class="accent-gold">' + app.formatNum(w.money) + '</strong> · 器魂石 <strong class="accent-pink">' + dustHave + ' 顆</strong> · 儲物戒現存法寶 ' + w.equips.length + " 件</div>" +
        resCardHtml +
        setCardHtml +
        '<div class="profile-section" style="margin-top:0;border-top:none;padding-top:0;"><h4>隨身穿戴法寶精煉（+1 至 +5）與詞條重洗</h4><div class="item-grid">' + equippedRefHtml + "</div></div>" +
        '<div class="profile-section"><h4>熔煉閒置法寶提煉器魂石</h4>' + salvageHtml + "</div>" +
        swordTemperHtml +
        markTransferHtml +
        setEngraveHtml +
        (function () {
          var tInv = w.talismans || {};
          var totHerbsT = (w.herbs || []).reduce(function (a, b) { return a + (b || 0); }, 0);
          return '<div class="profile-section"><h4>仙家戰符繪製坊（鬥法奇招消耗品 · 庫存靈草合計 ' + totHerbsT + ' 株 · 器魂石 ' + dustHave + ' 顆）</h4>' +
            '<div class="item-grid">' + (app.TALISMANS || []).map(function (tf) {
              var holdT = tInv[tf.id] || 0;
              var can1 = w.money >= tf.costMoney && dustHave >= tf.costDust && (!tf.needHerb || totHerbsT >= 1);
              var can3 = w.money >= tf.costMoney * 3 && dustHave >= tf.costDust * 3 && (!tf.needHerb || totHerbsT >= 3);
              return '<div class="item-card" style="border-left:3px solid ' + tf.color + ';">' +
                '<div class="item-card-top"><strong style="color:' + tf.color + ';">' + escHtml(tf.name) + '</strong><span class="abode-lv-badge">持 ' + holdT + ' 張</span></div>' +
                '<div class="item-card-desc">' + escHtml(tf.desc) + '</div>' +
                '<div style="font-size:11.5px;" class="muted">耗材：' + tf.costMoney + '靈石 + 器魂石×' + tf.costDust + (tf.needHerb ? ' + 任意靈草×1' : '') + '</div>' +
                '<div class="item-card-actions">' +
                  '<button type="button" class="btn btn-gold btn-sm" data-craft-talisman="' + tf.id + ':1"' + (!can1 ? " disabled" : "") + '>繪製 1 張</button>' +
                  '<button type="button" class="btn btn-outline btn-sm" data-craft-talisman="' + tf.id + ':3"' + (!can3 ? " disabled" : "") + '>連繪 3 張</button>' +
                "</div></div>";
            }).join("") + "</div></div>";
        })() +
        '<div class="profile-section"><h4>消耗靈材鍛造全新法寶</h4><div class="item-grid">' + app.FORGE_RECIPES.map(function (rec) {
          var canForge = w.money >= rec.money;
          var oreHtml = rec.ores.map(function (req) {
            var have = w.ores[req.id] || 0;
            if (have < req.qty) canForge = false;
            return '<span style="color:' + (have >= req.qty ? "#68d391" : "#fc8181") + '">' + app.ORES[req.id].name + " " + have + "/" + req.qty + "</span>";
          }).join(" + ") + ' + <span style="color:' + (w.money >= rec.money ? "#f6df87" : "#fc8181") + '">' + rec.money + "靈石</span>";
          return '<div class="item-card">' +
            '<div class="item-card-top"><strong class="accent-gold">' + rec.name + "</strong></div>" +
            '<div class="item-card-desc">' + rec.desc + "</div>" +
            '<div style="font-size:11.5px;">消耗：' + oreHtml + "</div>" +
            '<div class="item-card-actions">' +
              '<button type="button" class="btn btn-gold btn-sm" data-forge-eq="' + rec.id + '"' + (!canForge ? " disabled" : "") + '>開爐鍛造</button>' +
            "</div>" +
          "</div>";
        }).join("") + "</div></div>";
    } else if (abodeTab === "cauldron") {
      body = '<div class="stat-card" style="margin-bottom:12px;">' +
          '<div class="stat-row"><span>洞府靜室爐鼎閣（上限隨靈脈等級與境界擴容）</span><strong style="color:#d6bcfa;">收錄 ' + cauldronsAll.length + ' / ' + maxCauld + " 位</strong></div>" +
          '<div class="muted" style="margin-top:4px;">取得途徑：襲擊戰勝後的「勝者裁決 → 強擄為爐鼎」或山門黑市暗使贖買（正室道侶與靈伴絕不可成為爐鼎）。<strong class="accent-red">警示：順從度低於 35 將伺機偷襲叛逃並捲走靈石；私藏他宗修士亦可能招來原宗門長老殺上山門劫獄！</strong></div>' +
        "</div>" +
        (cauldronsAll.length === 0
          ? '<div class="empty-state">靜室爐鼎閣目前空置。<br/>於對敵襲擊勝出時可於「勝者裁決」強擄敵修為爐鼎，或留意山門魔淵暗使訪客。</div>'
          : '<div class="cauldron-grid">' + cauldronsAll.map(function (c) {
              var ob = Math.floor(c.cauldronObedience || 0);
              var af = Math.floor(c.cauldronAffinity || 0);
              var cConst = c.constitution && app.CONSTITUTIONS && app.CONSTITUTIONS[c.constitution];
              var cStage = app.getCauldronStage ? app.getCauldronStage(c) : { stage: 0, name: "傲骨未馴", color: "#FC8181", desc: "" };
              var canThaw = ob >= 85 && c.love >= 70;
              var trainCoursesHtml = (app.CAULDRON_TRAINING_COURSES || []).map(function (tc) {
                return '<button type="button" class="btn btn-outline btn-xs" data-cauld-train="' + c.id + ":" + tc.id + '" title="' + escHtml(tc.desc) + '" style="border-color:rgba(214,188,250,0.45);color:#e9d8fd;">' + escHtml(tc.name) + " (" + tc.cost + "靈石)</button>";
              }).join("");
              return '<div class="cauldron-card">' +
                '<div class="cauldron-card-head">' +
                  '<img src="' + app.getPortraitSrc(c) + '" style="filter:' + app.getPortraitFilter(c) + '" data-open-person="' + c.id + '" alt="' + escHtml(c.name) + '" />' +
                  '<div style="flex:1;min-width:0;">' +
                    '<div class="npc-name-row"><span class="p-link" data-pid="' + c.id + '">' + escHtml(c.name) + "</span> " + roleBadgeHtml(c.role) +
                      ' <span class="rel-pill" style="border-color:' + cStage.color + ';color:' + cStage.color + ';" title="' + escHtml(cStage.desc) + '">' + escHtml(cStage.name) + "</span>" +
                      (cConst ? ' <span class="rel-pill rel-pill-const">' + escHtml(cConst.name) + "</span>" : "") + "</div>" +
                    '<div class="npc-sub">' + escHtml(E.getSectJobText(c)) + " · " + app.getRealmText(c.levelL, c.levelS) + "</div>" +
                    '<div class="muted">精氣 ' + app.formatNum(c.exp1) + "/" + app.formatNum(E.getMaxExp1(c)) + " · 好感 " + Math.floor(c.love) + " · 壽元餘 " + Math.max(0, E.getMaxAge(c) - c.age) + "年</div>" +
                    '<div class="muted" style="font-size:11.5px;color:' + cStage.color + ';">調教階段：' + escHtml(cStage.desc) + "</div>" +
                  "</div>" +
                "</div>" +
                '<div class="cauldron-bars">' +
                  '<div><div class="meter-label"><span>順從度' + (ob < 35 ? ' <strong class="accent-red">(易叛)</strong>' : "") + '</span><strong>' + ob + '/100</strong></div>' +
                    '<div class="bar-track"><div class="bar-fill bar-pink" style="width:' + ob + '%"></div></div></div>' +
                  '<div><div class="meter-label"><span>爐鼎契合</span><strong>' + af + '/100</strong></div>' +
                    '<div class="bar-track"><div class="bar-fill bar-sky" style="width:' + af + '%"></div></div></div>' +
                "</div>" +
                '<div class="cauldron-actions">' +
                  '<button type="button" class="btn btn-pink btn-sm" data-cauld-int-gentle="' + c.id + '">靜室溫養纏綿（長篇 · 120靈石）</button>' +
                  '<button type="button" class="btn btn-danger btn-sm" data-cauld-int-ruthless="' + c.id + '">靜室霸道強採（長篇 · 損壽）</button>' +
                  '<button type="button" class="btn btn-gold btn-sm" data-cauld-np-gentle="' + c.id + '">靜室多人溫養共採（NP · 3000字）</button>' +
                  '<button type="button" class="btn btn-danger btn-sm" data-cauld-np-ruthless="' + c.id + '">靜室多人霸道群採（NP · 3000字）</button>' +
                  (canThaw ? '<button type="button" class="btn btn-gold btn-sm" data-cauld-convert="' + c.id + '">由恨轉愛 · 解紋封側君</button>' : "") +
                  '<button type="button" class="btn btn-ghost btn-sm" data-cauld-release="' + c.id + '">解禁釋放</button>' +
                "</div>" +
                '<div style="margin-top:8px;padding-top:8px;border-top:1px dashed rgba(214,188,250,0.22);">' +
                  '<div class="muted" style="font-size:11.5px;margin-bottom:5px;">靜室深度調教課程（專屬墮落階段劇情 ＋ 香艷長篇 ＋ 敏感帶／泌乳開發）：</div>' +
                  '<div style="display:flex;gap:5px;flex-wrap:wrap;">' + trainCoursesHtml + "</div>" +
                "</div>" +
              "</div>";
            }).join("") + "</div>");
    } else if (abodeTab === "manuals") {
      var mans = w.manuals || {};
      var cArt = w.customArt;
      var cPathMap = app.CUSTOM_ART_PATHS || {};
      var cTiers = app.CUSTOM_ART_TIERS || ["", "人階自創", "玄階自創", "地階鎮宗", "天階無上", "仙品大道"];
      var nextT = cArt ? (cArt.tier + 1) : 1;
      var reqLvArt = nextT === 1 ? 2 : Math.min(7, nextT + 1);
      var goldArt = 900 * nextT;
      var dustArt = nextT === 1 ? 3 : (2 * nextT);
      var yangArt = nextT === 1 ? 2 : nextT;
      var customArtBox = "";
      if (!cArt) {
        var pathOptsArt = Object.keys(cPathMap).map(function (pk) {
          return '<option value="' + pk + '">' + escHtml(cPathMap[pk].name) + " — " + escHtml(cPathMap[pk].desc) + "</option>";
        }).join("");
        customArtBox = '<div class="stat-card" style="margin-bottom:14px;border-left:3px solid #f6df87;">' +
          '<div class="stat-row"><strong class="accent-gold">本命道統 · 開創自創絕學（金丹期解鎖）</strong><span class="abode-lv-badge">可推演至仙品 Lv.5</span></div>' +
          '<div class="muted" style="margin-top:4px;">將畢生感悟熔鑄為專屬本命絕學！常駐提升境界核心屬性、直接取代三回合策略鬥法「秘技絕招」，並可銘刻玉簡傳授予摯愛、弟子與自創宗門！</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;align-items:center;">' +
            '<input type="text" id="inp-custom-art-name" maxlength="10" placeholder="自訂絕學名號（如：太虛斬情劍訣）" value="' + escHtml((app.CUSTOM_ART_NAME_PRESETS && app.CUSTOM_ART_NAME_PRESETS[0]) || "太虛斬情劍訣") + '" style="max-width:210px;" />' +
            '<button type="button" id="btn-rand-art-name" class="btn btn-outline btn-sm">隨機取名</button>' +
            '<select id="sel-custom-art-path" style="flex:1;min-width:220px;">' + pathOptsArt + "</select>" +
            '<button type="button" id="btn-create-custom-art" class="btn btn-gold btn-sm"' + (w.protagonist.levelL < 2 ? " disabled" : "") + '>' + (w.protagonist.levelL < 2 ? "需達金丹期" : ("開創絕學 (" + goldArt + "靈石+" + dustArt + "器魂石+" + yangArt + "陽氣)")) + "</button>" +
          "</div></div>";
      } else {
        var curP = cPathMap[cArt.path] || cPathMap.sword;
        var fusedList = cArt.fusedArts || [];
        var fuseableArts = (w.learnedSectArts || []).filter(function (aid) { return fusedList.indexOf(aid) === -1; });
        var fuseBtnsHtml = (fusedList.length < 3 && fuseableArts.length > 0)
          ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center;"><span class="muted" style="font-size:12px;">熔鑄鎮派絕學（+20%/門 · 600靈石+2器魂石）：</span>' +
              fuseableArts.map(function (aid) {
                var aObjF = app.getSectArtById ? app.getSectArtById(aid) : null;
                return '<button type="button" class="btn btn-outline btn-xs" data-fuse-art="' + escHtml(aid) + '">融合「' + escHtml(aObjF ? aObjF.name : aid) + '」</button>';
              }).join("") + "</div>"
          : "";
        var recastOpts = Object.keys(cPathMap).filter(function (pk) { return pk !== cArt.path; }).map(function (pk) {
          return '<option value="' + pk + '">' + escHtml(cPathMap[pk].name) + "</option>";
        }).join("");
        customArtBox = '<div class="stat-card" style="margin-bottom:14px;border-left:3px solid #f6df87;">' +
          '<div class="stat-row"><strong class="accent-gold">自創本命絕學 · 《' + escHtml(cArt.name) + '》（' + escHtml(curP.name) + '）</strong><span class="abode-lv-badge">' + escHtml(cTiers[cArt.tier] || ("Lv." + cArt.tier)) + ' · Lv.' + cArt.tier + '/5 · 已融絕學 ' + fusedList.length + '/3</span></div>' +
          '<div class="muted" style="margin-top:4px;">' + escHtml(curP.desc) + (fusedList.length ? (' · 融匯絕學加成 +' + (fusedList.length * 20) + '%') : "") + ' · 鬥法絕招已自動升級為「自創絕學 · 《' + escHtml(cArt.name) + '》」</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;align-items:center;">' +
            (cArt.tier < 5
              ? '<button type="button" id="btn-create-custom-art" class="btn btn-gold btn-sm"' + (w.protagonist.levelL < reqLvArt ? " disabled" : "") + '>' + (w.protagonist.levelL < reqLvArt ? ("推演 Lv." + nextT + " 需達" + app.REALMS[reqLvArt].name + "期") : ("推演進階至 " + escHtml(cTiers[nextT]) + " (" + goldArt + "靈石+" + dustArt + "器魂石+" + yangArt + "陽氣)")) + "</button>"
              : '<span class="accent-jade" style="font-size:12.5px;font-weight:700;">已推演至仙品大道極境！</span>') +
            '<button type="button" id="btn-imprint-custom-art" class="btn btn-pink btn-sm">玉簡傳授摯愛／弟子／自創全宗 (400靈石)</button>' +
          "</div>" + fuseBtnsHtml +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center;">' +
            '<span class="muted" style="font-size:12px;">散功重鑄道途（保留階位與融合絕學）：</span>' +
            '<select id="sel-recast-art-path" style="width:auto;min-width:130px;">' + recastOpts + '</select>' +
            '<button type="button" id="btn-recast-custom-art" class="btn btn-ghost btn-xs">散功重鑄 (800靈石+15%修為)</button>' +
          "</div></div>";
      }
      var acUi = E.getArtConflictState ? E.getArtConflictState(w) : { status: "none", yangArts: [], yinArts: [], label: "功法氣脈和順" };
      var artConflictBox = "";
      if (acUi.status === "conflict") {
        artConflictBox = '<div class="stat-card" style="margin-bottom:14px;border-left:3px solid #fc8181;">' +
          '<div class="stat-row"><strong class="accent-red">功法相沖警訊 · ' + escHtml(acUi.label) + '</strong><span class="abode-lv-badge" style="color:#fc8181;">突破 -5% · 每月心魔 +2</span></div>' +
          '<div class="muted" style="margin-top:4px;">你同時兼修了玄門正陽絕學（' + escHtml(acUi.yangArts.join("、")) + '）與合歡／魔道陰柔絕學（' + escHtml(acUi.yinArts.join("、")) + '），兩股真氣在經脈中互斥！成功調和後將反轉為永久【萬法歸一】道基（武力 +10%、靈氣 +10%、突破 +4%、雙修 +8%）。</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">' +
            '<button type="button" class="btn btn-gold btn-sm" data-harmonize-arts="wash_pill">洗髓丹化脈 (洗髓丹×2 + 600石 · 100%)</button>' +
            '<button type="button" class="btn btn-pink btn-sm" data-harmonize-arts="dual_balance">摯愛陰陽調和 (陽氣×2 · 需摯愛 · 100%)</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-harmonize-arts="dao_force">道心強行鎮壓 (道心≥55 · 心魔≤55 · 風險高)</button>' +
          "</div></div>";
      } else if (acUi.status === "harmonized") {
        artConflictBox = '<div class="stat-card" style="margin-bottom:14px;border-left:3px solid #68d391;">' +
          '<div class="stat-row"><strong class="accent-jade">萬法歸一 · 陰陽圓融道基</strong><span class="abode-lv-badge" style="color:#68d391;">永久生效</span></div>' +
          '<div class="muted" style="margin-top:4px;">已徹底調和正邪絕學（' + escHtml(acUi.yangArts.join("、")) + ' × ' + escHtml(acUi.yinArts.join("、")) + '），永久享總武力 +10%、修煉靈氣 +10%、突破率 +4%、雙修效率 +8%！</div>' +
        "</div>";
      } else {
        artConflictBox = '<div class="stat-card" style="margin-bottom:14px;border-left:3px solid var(--border-subtle);">' +
          '<div class="stat-row"><strong>諸宗絕學氣脈狀態 · ' + escHtml(acUi.label) + '</strong><span class="muted" style="font-size:12px;">已學師門絕學 ' + (w.learnedSectArts || []).length + ' 門</span></div>' +
          '<div class="muted" style="margin-top:4px;font-size:12px;">日後若同時兼修「玄門正陽（凌霄／萬劍／藥王／星機／大自在）」與「陰柔魔道（合歡／妙音／十萬大山／魔域）」傳承絕學，將觸發功法相沖考驗，調和後可修成「萬法歸一」圓融道基！</div>' +
        "</div>";
      }
      var daoCertBox = '<div class="profile-section" style="margin-top:0;margin-bottom:14px;border-top:none;padding-top:0;"><h4>九州多元道途宗師認證（丹道／器道／商聖／情聖 · 永久宗師光環）</h4>' +
        '<div class="abode-grid">' + Object.keys(app.DAO_CERTIFICATIONS || {}).map(function (pid) {
          var stC = E.getDaoCertStatus ? E.getDaoCertStatus(pid, w) : null;
          if (!stC) return "";
          return '<div class="abode-card" style="border-left:3px solid ' + stC.cfg.color + ';">' +
            '<div><div class="stat-row"><strong style="color:' + stC.cfg.color + ';">' + escHtml(stC.cfg.name) + ' · ' + escHtml(stC.curTitle) + '</strong><span class="abode-lv-badge">Lv.' + stC.curLv + '/3</span></div>' +
            '<div class="muted" style="margin-top:4px;font-size:12px;">當前進度：' + escHtml(stC.curSummary) + "</div>" +
            (stC.nextTier ? ('<div class="item-card-desc" style="margin-top:4px;">下階「' + escHtml(stC.nextTier.title) + '」條件：' + escHtml(stC.nextTier.needText) + '</div>') : '<div class="accent-jade" style="margin-top:4px;font-size:12px;">已榮登本道途九州最高尊銜！</div>') +
            '</div><div class="item-card-actions">' +
              (stC.nextTier
                ? '<button type="button" class="btn ' + (stC.met ? "btn-gold" : "btn-outline") + ' btn-sm" data-claim-cert="' + pid + '"' + (!stC.met ? " disabled" : "") + '>' + (stC.met ? ("接受考核加冕「" + escHtml(stC.nextTier.title) + "」") : "條件未達") + "</button>"
                : '<span class="accent-jade" style="font-size:12px;">圓滿加冕</span>') +
            "</div></div>";
        }).join("") + "</div></div>";
      body = customArtBox + artConflictBox + daoCertBox + '<div style="margin-bottom:10px;">洞府秘技書閣收錄八門上古修仙奇功，可消耗靈石與陽氣研習精進（亦可於地下拍賣行與正魔大戰免費習得）。持有：<strong class="accent-gold">' + app.formatNum(w.money) + ' 靈石</strong> · <strong class="accent-pink">' + w.yang + ' 陽氣</strong> · <strong class="accent-jade">' + (w.spiritDust || 0) + " 器魂石</strong></div>" +
        '<div class="item-grid">' + (app.SECRET_MANUALS || []).map(function (m) {
          var lv = mans[m.id] || 0;
          var gCost = m.costMoney * (lv + 1);
          var yCost = m.costYang || 0;
          var canUp = lv < m.maxLv && w.money >= gCost && w.yang >= yCost;
          return '<div class="item-card" style="border-color:' + (lv > 0 ? "var(--border-gold-strong)" : "var(--border-subtle)") + ';">' +
            '<div class="item-card-top"><strong class="accent-gold">' + escHtml(m.name) + '</strong><span class="abode-lv-badge">Lv.' + lv + " / " + m.maxLv + "</span></div>" +
            '<div class="item-card-desc">' + escHtml(m.desc) + "</div>" +
            '<div class="item-card-actions">' +
              (lv < m.maxLv
                ? '<button type="button" class="btn btn-gold btn-sm" data-up-manual="' + m.id + '"' + (!canUp ? " disabled" : "") + '>' + (lv === 0 ? "參悟習得" : "精進 Lv." + (lv + 1)) + "（" + gCost + "靈石" + (yCost ? "+" + yCost + "陽氣" : "") + "）</button>"
                : '<span class="accent-jade" style="font-size:12px;">已修至大圓滿</span>') +
            "</div></div>";
        }).join("") + "</div>";
    } else if (abodeTab === "guests") {
      var curMonth = w.year * 12 + w.month;
      var canBanquet = w.lastBanquetMonth !== curMonth;
      var harmVal = Math.round(w.haremHarmony || 50);
      var harmActive = harmVal >= 70;
      var hasOffHarem = E.hasOfficialHarem ? E.hasOfficialHarem(w) : false;
      var haremCands = E.getHaremCandidates ? E.getHaremCandidates() : [];
      var canDrama = hasOffHarem && haremCands.length >= 2 && w.lastHaremDramaMonth !== curMonth;
      var distantLovers = E.getAllPersons().filter(function (x) {
        return !x.isProtagonist && x.live && !x.fly && x.known && x.age >= 16 && x.love >= 50 &&
          (!x.enemyIds || x.enemyIds.indexOf(0) === -1) &&
          !(E.isAbodePermanentResident && E.isAbodePermanentResident(x, w)) &&
          !(E.isAbodeGuest && E.isAbodeGuest(x, w)) &&
          !(E.isMarriedToOther && E.isMarriedToOther(x));
      }).sort(function (a, b) { return b.love - a.love; });

      body = '<div class="stat-card" style="margin-bottom:10px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
            '<div><strong class="accent-pink">後宮和睦度：' + harmVal + ' / 100</strong> ' +
              (harmActive ? '<span class="rel-pill rel-pill-near">後宮和睦生效：3P–6P 效率 +25% · 默契 +5</span>' : '<span class="muted">（達 70 解鎖 3P–6P 共修效率 +25% 與額外默契）</span>') +
            '</div>' +
            '<button type="button" id="btn-harem-drama" class="btn btn-outline btn-sm"' + (!canDrama ? " disabled" : "") + '>' + (!hasOffHarem ? "須先立正室或側君" : (haremCands.length < 2 ? "需 ≥2 位心上人" : (canDrama ? "召開後宮茶敘調停" : "本月已調停"))) + "</button>" +
          "</div>" +
          '<div class="bar-track" style="margin-top:6px;"><div class="bar-fill bar-pink" style="width:' + harmVal + '%"></div></div>' +
        "</div>" +
        '<div class="stat-card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">' +
          '<div><strong class="accent-gold">靈峰溫泉夜宴（每月一次）</strong>' +
          '<div class="muted">邀請當前身處洞府之全體成年居客共飲泡湯（全員好感 +6、默契 +4、精氣恢復 20%、艷名 +5）</div></div>' +
          '<button type="button" id="btn-host-banquet" class="btn btn-pink btn-sm"' + (!canBanquet ? " disabled" : "") + '>' + (canBanquet ? "舉辦靈峰夜宴 (120靈石)" : "本月已設宴") + "</button>" +
        "</div>" +
        (function () {
          var sIdxA = Math.floor((w.month - 1) / 3);
          var sNamesA = ["春櫻踏青賞花雅集", "夏荷浮瓜避暑雅集", "秋桂賞月詩酒雅集", "冬雪紅泥圍爐雅集"];
          var canSeasA = w.lastSeasonalGatherKey !== (w.year + "_" + sIdxA);
          return '<div class="stat-card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">' +
            '<div><strong class="accent-gold">洞府四季雅集 · ' + sNamesA[Math.min(3, Math.max(0, sIdxA))] + '（每季一次）</strong>' +
            '<div class="muted">廣邀正室、側君、親眷與交好同道共度四時佳節，三選一論道／調和後院／幽處私語！</div></div>' +
            '<button type="button" id="btn-seasonal-gather" class="btn btn-gold btn-sm"' + (!canSeasA ? " disabled" : "") + '>' + (canSeasA ? "籌辦本季雅集 (220靈石)" : "本季已雅集") + "</button>" +
          "</div>";
        })() +
        (function () {
          var curQS = w.year * 4 + Math.floor((w.month - 1) / 3);
          var canSalon = w.lastSalonQuarter !== curQS && !w.protagonist.fly;
          return '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #90CDF4;">' +
            '<div class="stat-row"><strong class="accent-gold">萬仙雅集 · 道途特邀私宴（每季一次 · 結識隱世高修名流）</strong><span class="muted">' + (canSalon ? "本季可設宴" : "本季已邀宴") + '</span></div>' +
            '<div class="muted" style="margin-top:4px;margin-bottom:8px;">擇一道途雅集主題發帖邀宴（每次 450 靈石），優先引薦素未謀面之高階劍修、丹師、富商或名流前來結緣：</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' + (app.DAO_SALONS || []).map(function (sl) {
              return '<button type="button" class="btn btn-outline btn-xs" style="border-color:' + sl.color + ';color:' + sl.color + ';" data-host-salon="' + sl.id + '"' + (!canSalon ? " disabled" : "") + ' title="' + escHtml(sl.desc) + '">' + escHtml(sl.name) + " (450石)</button>";
            }).join("") + "</div></div>";
        })() +
        (function () {
          var curHA = w.year * 2 + (w.month >= 7 ? 1 : 0);
          var canWors = w.lastAncestorWorshipHalfYear !== curHA;
          var tablets = E.getAncestralShrineList ? E.getAncestralShrineList(w) : [];
          return '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #f6df87;">' +
            '<div class="stat-row"><strong class="accent-gold">家族祖祠 · 歷代先祖與先師靈位（共供奉 ' + tablets.length + ' 尊 · 每半年祭拜一次）</strong>' +
              (w.ancestorTribBuff ? '<span class="rel-pill rel-pill-spouse">先祖護劫庇佑生效中（突破+4%/致死-5%）</span>' : '<span class="muted">' + (canWors ? "本半年可祭拜" : "本半年已上香") + "</span>") + "</div>" +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 8px;">' + tablets.slice(0, 8).map(function (tb) {
              return '<span class="mini-pill">' + escHtml(tb.name) + '（' + escHtml(tb.title) + "）</span>";
            }).join("") + "</div>" +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-gold btn-xs" data-worship-anc="tribulation"' + (!canWors ? " disabled" : "") + '>祈先祖護劫 (220石 · 下次破境+4%/致死-5%)</button>' +
              '<button type="button" class="btn btn-outline btn-xs" data-worship-anc="lineage"' + (!canWors ? " disabled" : "") + '>祈血脈福澤 (220石 · 全部後輩修為+25%)</button>' +
              '<button type="button" class="btn btn-pink btn-xs" data-worship-anc="enlightenment"' + (!canWors ? " disabled" : "") + '>參先祖道韻 (220石 · 頓悟靈氣+道心+魂石)</button>' +
              '<button type="button" id="btn-ancestral-tomb" class="btn btn-gold btn-xs"' + ((w.year - (w.lastAncestralTombYear || -99)) < 2 ? " disabled" : "") + '>' + ((w.year - (w.lastAncestralTombYear || -99)) < 2 ? "先祖遺塚冷卻中(每2年)" : "踏入先祖遺塚試煉（問劍奪傳家寶）") + '</button>' +
            "</div>" +
            (function () {
              var curDoc = w.clanDoctrine && app.CLAN_DOCTRINES && app.CLAN_DOCTRINES[w.clanDoctrine];
              var docKeys = Object.keys(app.CLAN_DOCTRINES || {});
              var isChg = !!curDoc;
              var canChgDoc = !isChg || (w.lastDoctrineChangeYear !== w.year && w.money >= 500);
              return '<div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--border-subtle);">' +
                '<div class="stat-row"><strong style="color:#90CDF4;">開山傳世家訓（世代繼承永久光環）</strong>' +
                  '<span class="abode-lv-badge">' + (curDoc ? ("現立：" + escHtml(curDoc.name)) : "尚未立訓（首次免費）") + '</span></div>' +
                (curDoc ? ('<div class="muted" style="margin-top:3px;font-size:12px;">' + escHtml(curDoc.desc) + '</div>') : '<div class="muted" style="margin-top:3px;font-size:12px;">擇一開山家訓刻於祖祠玉碑（首立免費，日後每年可耗 500 靈石重鑄改易），子嗣繼承衣缽後亦世代生效！</div>') +
                '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">' + docKeys.map(function (dk) {
                  var dObj = app.CLAN_DOCTRINES[dk];
                  var isCurD = w.clanDoctrine === dk;
                  return '<button type="button" class="btn ' + (isCurD ? "btn-gold" : "btn-outline") + ' btn-xs" data-set-doctrine="' + dk + '"' + ((isCurD || !canChgDoc) ? " disabled" : "") + ' title="' + escHtml(dObj.desc) + '">' + escHtml(dObj.name) + (isCurD ? " (生效中)" : (isChg ? " (500石改立)" : " (免費頒立)")) + '</button>';
                }).join("") + '</div></div>';
            })() +
            "</div>";
        })() +
        (function () {
          var canSensM = w.lastSensualEncMonth !== (w.year * 12 + w.month) && !(w.protagonist && w.protagonist.postpartumDays > 0);
          var encMeta = [
            { id: "jealous_punish",      label: "醋火索歡 · 帳中懲罰" },
            { id: "spring_temptation",   label: "靈泉夜浴 · 濕衣誘惑" },
            { id: "aphrodisiac_valley",  label: "合歡花霧 · 失控共修" },
            { id: "lactation_care_play", label: "孕乳溫存 · 吸乳調教" }
          ];
          return '<div class="stat-card" style="margin-bottom:12px;border-color:rgba(224,122,154,0.45);">' +
            '<div class="stat-row"><strong class="accent-pink">紅塵秘閣 · 風月奇遇劇情（每月一次 · 直入香艷長篇）</strong><span class="muted">' + (canSensM ? "本月可觸發" : "本月已歷／靜養期") + '</span></div>' +
            '<div class="muted" style="margin-top:4px;margin-bottom:8px;">擇一修仙風月名場面主動觸發，劇情與 1500–3000 字+ 感官雙修自然交融：</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' + encMeta.map(function (em) {
              var cnt = E.getSensualEncounterCandidates ? E.getSensualEncounterCandidates(em.id).length : 0;
              return '<button type="button" class="btn btn-pink btn-xs" data-sensual-enc="' + em.id + '"' + ((!canSensM || cnt === 0) ? " disabled" : "") + '>' + escHtml(em.label) + " (" + cnt + "人可遇)</button>";
            }).join("") + "</div></div>";
        })() +
        (function () {
          var isPureH = E.getDestinyConfig && E.getDestinyConfig(w).pureLoveOnly;
          var compatHarem = haremCands.filter(function (hc) {
            return !(hc.postpartumDays > 0) && E.evaluatePairRoles(w.protagonist, hc, false).allowed;
          });
          var canNightH = !isPureH && w.lastHaremNightMonth !== (w.year * 12 + w.month) && !(w.protagonist && w.protagonist.postpartumDays > 0) && compatHarem.length >= 2;
          var nightMeta = [
            { id: "screen_stealth",      label: "屏風後偷歡 · 隔帳驚魂（2P／撞破 3P）" },
            { id: "bed_ambush_np",       label: "深宵夜襲暖玉榻 · 爭寵侍寢（NP長篇）" },
            { id: "rival_reconcile_3p",  label: "雙修較勁 · 帳中爭鋒（3P長篇）" }
          ];
          var statusLbl = isPureH ? "純愛單線停用" : (compatHarem.length < 2 ? ("需 ≥2 位契合心上人（現 " + compatHarem.length + "）") : (w.lastHaremNightMonth === (w.year * 12 + w.month) ? "本月已歷" : "本月可開啟"));
          return '<div class="stat-card" style="margin-bottom:12px;border-color:rgba(183,148,244,0.45);">' +
            '<div class="stat-row"><strong style="color:#d6bcfa;">後宮夜事 · 偷歡與爭寵修羅場（每月一次 · 2P / 3P–6P 實打實長篇）</strong><span class="muted">' + statusLbl + '</span></div>' +
            '<div class="muted" style="margin-top:4px;margin-bottom:8px;">後宮俊彥滿堂時可主動開啟隔帳偷歡、深宵摸黑夜襲暖玉榻或雙修較勁，直接銜接完整長篇香艷劇情！</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' + nightMeta.map(function (nm) {
              return '<button type="button" class="btn btn-outline btn-xs" style="border-color:rgba(214,188,250,0.5);color:#e9d8fd;" data-harem-night="' + nm.id + '"' + (!canNightH ? " disabled" : "") + '>' + escHtml(nm.label) + "</button>";
            }).join("") + "</div></div>";
        })() +
        '<div class="profile-section" style="margin-top:0;border-top:none;padding-top:0;"><h4>洞府常駐與小住名冊（' + residentsAll.length + ' 人 · 常駐僅限正室／側君／弟子／未婚愛子／爐鼎／靈伴，小住期滿自動返宗）</h4>' +
        '<div class="people-grid">' +
        (residentsAll.length === 0
          ? '<div class="empty-state">洞府內暫無常駐親眷或小住賓客。</div>'
          : residentsAll.map(function (r) {
              var gp = r.person;
              var canDualG = gp.age >= 16 && !(E.isBloodKin && E.isBloodKin(w.protagonist, gp)) && !gp.isCauldron && gp.love >= E.getFeelThreshold(gp) && !(gp.postpartumDays > 0);
              return '<div class="person-row-card" data-open-person="' + gp.id + '">' +
                '<img src="' + app.getPortraitSrc(gp) + '" alt="" />' +
                '<div style="flex:1;min-width:0;">' +
                  '<div class="npc-name-row"><strong>' + escHtml(gp.name) + "</strong> " + roleBadgeHtml(gp.role) + "</div>" +
                  '<div class="npc-sub"><span class="accent-jade">' + escHtml(r.stayLabel) + "</span> · 好感 " + Math.floor(gp.love) + "</div>" +
                "</div>" +
                (canDualG ? '<button type="button" class="btn btn-pink btn-sm" data-npc-act="intimate" data-nid="' + gp.id + '">共修</button>' : "") +
              "</div>";
            }).join("")) +
        "</div></div>" +
        '<div class="profile-section"><h4>飛鴿速邀未婚紅心知己前來小住 30 日（好感 ≥ 50）</h4>' +
        (distantLovers.length === 0
          ? '<div class="muted">目前無未常駐、未婚且好感達 50 以上之男修可邀約。</div>'
          : '<div class="group-invite-list">' + distantLovers.slice(0, 16).map(function (dl) {
              return '<button type="button" class="group-invite-chip" data-invite-abode="' + dl.id + '">邀 ' + escHtml(dl.name) + "（" + escHtml(E.getLocationName(E.getPersonLocation(dl, w))) + " · " + app.ROLES[dl.role].name + "）</button>";
            }).join("") + "</div>") +
        "</div>";
    } else if (abodeTab === "sectHall") {
      var protagH = w.protagonist;
      var curMonthH = w.year * 12 + w.month;
      var curQuarterH = w.year * 4 + Math.floor((w.month - 1) / 3);
      var isRogueH = protagH.fami === 9;
      var isDemonH = protagH.fami === 20;
      var canStipend = !isRogueH && w.lastStipendMonth !== curMonthH;
      var curRankH = E.getSectRank ? E.getSectRank(protagH) : 0;
      var rCfgH = E.getSectRankCfg ? E.getSectRankCfg(protagH) : { rank: 0, short: "外門弟子", stipendGold: 95, expPct: 0, atkPct: 0 };
      var isElder = !isRogueH && protagH.job >= 1;
      var isCoreElder = !isRogueH && protagH.job === 2;
      var canLecture = isElder && w.lastLectureQuarter !== curQuarterH;
      var isLeader = !isRogueH && protagH.job >= 3;
      var canDecree = isLeader && w.lastDecreeYear !== w.year;
      var stipendExtraH = curRankH >= 11
        ? " ＋ 本境破境丹 ×1 ＋ 純粹陽氣 +2 ＋ 器魂石 ×2"
        : (curRankH >= 10
          ? " ＋ 本境破境丹 ×1 ＋ 純粹陽氣 +1"
          : (curRankH >= 7
            ? (" ＋ 高階靈草 ×2 ＋ 器魂石 ×" + (curRankH >= 9 ? 2 : 1) + " ＋ 還春丹 ×1")
            : (curRankH === 5
              ? " ＋ 本境靈草 ×1 ＋ 還春丹 ×1 ＋ 器魂石 ×1"
              : (curRankH >= 4
                ? " ＋ 本境靈草 ×1 ＋ 還春丹 ×1"
                : (curRankH >= 3
                  ? " ＋ 本境靈草 ×1 ＋ 還春丹 ×1"
                  : (curRankH >= 2 ? " ＋ 本境靈草 ×1" : ""))))));
      var stipendDesc = isRogueH
        ? "自由散修無所屬宗門月俸，可透過九州江湖委託榜、秘境與靈脈自給自足。"
        : (escHtml(rCfgH.short) + "月俸：" + (rCfgH.stipendGold || 95) + " 靈石" + stipendExtraH);
      var decreeSects = app.SECT_LIST.filter(function (fid) { return fid !== protagH.fami && fid !== 9; });
      if (w.customSectName && app.SECTS[100] && protagH.fami !== 100) decreeSects.push(100);
      var decreeOpts = decreeSects.map(function (fid) {
        return '<option value="' + fid + '">' + escHtml(app.SECTS[fid].name) + "（" + escHtml(app.SECTS[fid].type) + "）</option>";
      }).join("");

      var curSectNameH = protagH.fami === 100 ? (w.customSectName || "自創仙宗") : (app.SECTS[protagH.fami] ? app.SECTS[protagH.fami].name : "合歡宗");
      var transferIds = app.SECT_LIST.filter(function (fid) { return fid !== protagH.fami; });
      if (w.customSectName && app.SECTS[100] && protagH.fami !== 100) transferIds.unshift(100);
      var transferOpts = transferIds.map(function (fid) {
        if (fid === 100) {
          return '<option value="100">' + escHtml(w.customSectName) + "（自創仙宗 · 隨時可重返執掌）</option>";
        }
        var afT = E.getSectAffinity(fid, w);
        return '<option value="' + fid + '">' + escHtml(app.SECTS[fid].name) + "（交好 Lv." + afT.tier + (fid === 9 ? " · 隨時可歸隱散修" : " · 需金丹期+Lv.2") + "）</option>";
      }).join("");
      var ownSectSection = "";
      if (w.customSectName) {
        var cs = w.customSect || { arrayLv: 1, veinLv: 1, hallLv: 1, discipleIds: [], lastRecruitMonth: -99, lastTourneyYear: -99 };
        var inOwnSect = protagH.fami === 100;
        var cElders = (w.customSectElders || []).map(function (id) { return E.getPerson(id); }).filter(function (x) { return x && x.live; });
        var cDiscs = (cs.discipleIds || []).map(function (id) { return E.getPerson(id); }).filter(function (x) { return x && x.live && !x.fly && x.fami === 100; });
        var vMult = (app.CUSTOM_SECT_UPGRADES && app.CUSTOM_SECT_UPGRADES.vein.tributeMult[Math.min(4, Math.max(0, (cs.veinLv || 1) - 1))]) || 1.0;
        var maxDisc = (app.CUSTOM_SECT_UPGRADES && app.CUSTOM_SECT_UPGRADES.hall.maxDisciples[Math.min(4, Math.max(0, (cs.hallLv || 1) - 1))]) || 6;
        var estGold = Math.round((700 + cElders.length * 360 + cDiscs.length * 110) * vMult);
        var canCustomTrib = w.lastCustomTributeMonth !== curMonthH && inOwnSect;
        var canRecruitCs = cs.lastRecruitMonth !== curMonthH && inOwnSect && cDiscs.length < maxDisc;
        var canTourneyCs = cs.lastTourneyYear !== w.year && inOwnSect;
        var elderCands = E.getAllPersons().filter(function (x) {
          return !x.isProtagonist && x.live && !x.fly && x.known && !x.isCauldron && !E.isNpcAbducted(x) && (w.customSectElders || []).indexOf(x.id) === -1 &&
            !(x.enemyIds && x.enemyIds.indexOf(0) !== -1) && !(protagH.enemyIds && protagH.enemyIds.indexOf(x.id) !== -1) &&
            (x.partnerId === 0 || x.isConsortOfProtag || x.love >= 70 || (x.parents && x.parents.indexOf(0) !== -1));
        }).sort(function (a, b) { return b.atk - a.atk; });
        var csUpHtml = ["array", "vein", "hall"].map(function (part) {
          var cfgU = app.CUSTOM_SECT_UPGRADES[part];
          var lv = cs[part + "Lv"] || 1;
          var nextC = lv < 5 ? cfgU.costs[lv] : 0;
          return '<div class="abode-card">' +
            '<div><div class="stat-row"><strong class="accent-gold">' + escHtml(cfgU.name) + '</strong><span class="abode-lv-badge">Lv.' + lv + '/5</span></div>' +
            '<div class="item-card-desc" style="margin-top:4px;">' + escHtml(cfgU.desc) + "</div></div>" +
            '<div class="item-card-actions">' +
              (lv < 5 ? '<button type="button" class="btn btn-gold btn-sm" data-up-csect="' + part + '"' + (!inOwnSect ? " disabled" : "") + '>升級 (' + nextC + '靈石)</button>' : '<span class="accent-jade" style="font-size:12px;">已滿級</span>') +
            "</div></div>";
        }).join("");
        var csDipOpts = app.SECT_LIST.filter(function (fid) { return fid !== 9; }).map(function (fid) {
          return '<option value="' + fid + '">' + escHtml(app.SECTS[fid].name) + "</option>";
        }).join("");
        ownSectSection = '<div class="profile-section"><h4>自創仙宗 · ' + escHtml(w.customSectName) + '（長老 ' + cElders.length + '/4 · 門下弟子 ' + cDiscs.length + '/' + maxDisc + (inOwnSect ? "" : " · 目前已暫離，須重返本宗後方可管理") + '）</h4>' +
          '<div class="bulk-qol-bar">' +
            '<span>月度靈脈供奉預估：靈石 +' + estGold + '、器魂石 +' + (2 + cElders.length + Math.floor(cDiscs.length / 3)) + "</span>" +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" id="btn-custom-tribute" class="btn btn-gold btn-sm"' + (!canCustomTrib ? " disabled" : "") + '>' + (!inOwnSect ? "須重返本宗" : (canCustomTrib ? "徵收本月供奉" : "本月已徵收")) + "</button>" +
              '<button type="button" id="btn-csect-recruit" class="btn btn-outline btn-sm"' + (!canRecruitCs ? " disabled" : "") + '>' + (!inOwnSect ? "須重返本宗" : (canRecruitCs ? "開山招徒 (260靈石)" : "本月已招／滿員")) + "</button>" +
              '<button type="button" id="btn-csect-tourney" class="btn btn-secondary btn-sm"' + (!canTourneyCs ? " disabled" : "") + '>' + (!inOwnSect ? "須重返本宗" : (canTourneyCs ? "主辦山門大比 (600靈石)" : "今年已舉辦")) + "</button>" +
              '<button type="button" id="btn-csect-raid-drill" class="btn btn-danger btn-sm"' + (!inOwnSect ? " disabled" : "") + '>檢閱護山迎敵戰</button>' +
            "</div>" +
          "</div>" +
          (function () {
            var artsMap = E.CUSTOM_SECT_SIGNATURE_ARTS || {};
            var curArtId = cs.signatureArtId || "";
            var curArtObj = artsMap[curArtId];
            var artOpts = Object.keys(artsMap).map(function (aid) {
              var ao = artsMap[aid];
              return '<option value="' + aid + '"' + (curArtId === aid ? " selected" : "") + '>' + escHtml(ao.name) + " — " + escHtml(ao.desc) + "</option>";
            }).join("");
            return '<div style="margin-bottom:10px;padding:8px 10px;border:1px solid var(--border-subtle);border-radius:8px;">' +
              '<div class="stat-row" style="margin-bottom:6px;"><strong class="accent-gold">鎮派絕學傳承道碑</strong>' +
              '<span class="muted">' + (curArtObj ? ("已刻：" + escHtml(curArtObj.name)) : "尚未刻立道碑") + "</span></div>" +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
                '<select id="sel-csect-art" style="flex:1;min-width:220px;">' + artOpts + "</select>" +
                '<button type="button" id="btn-csect-set-art" class="btn btn-gold btn-sm"' + (!inOwnSect ? " disabled" : "") + '>立碑刻傳 (800靈石)</button>' +
              "</div></div>";
          })() +
          '<div class="abode-grid" style="margin-bottom:10px;">' + csUpHtml + "</div>" +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">' +
            '<span class="muted">本宗外交：</span><select id="sel-csect-dip" style="max-width:200px;">' + csDipOpts + "</select>" +
            '<button type="button" id="btn-csect-ally" class="btn btn-gold btn-sm"' + (!inOwnSect ? " disabled" : "") + '>締結仙盟 (500靈石)</button>' +
            '<button type="button" id="btn-csect-war" class="btn btn-danger btn-sm"' + (!inOwnSect ? " disabled" : "") + '>下戰書宣戰</button>' +
          "</div>" +
          (cElders.length ? '<div style="margin-bottom:8px;">現任護法長老：' + cElders.map(function (el) { return '<span class="p-link" data-pid="' + el.id + '">' + escHtml(el.name) + "</span>"; }).join("、") + "</div>" : "") +
          (inOwnSect && cElders.length < 4 && elderCands.length
            ? '<div class="muted" style="margin-bottom:5px;">任命摯愛、愛子或心腹為護法長老（協助護山攻防並提升每月供奉）：</div><div class="group-invite-list">' +
                elderCands.slice(0, 10).map(function (ec) {
                  return '<button type="button" class="group-invite-chip" data-appoint-elder="' + ec.id + '">任命 ' + escHtml(ec.name) + "（武力 " + app.formatNum(ec.atk) + "）</button>";
                }).join("") + "</div>"
            : "") +
          (function () {
            var hallsCfg = app.CUSTOM_SECT_HALLS || {};
            var hState = (cs && cs.halls) || { tradeHall: [], scoutHall: [], craftHall: [] };
            var allSectStaff = cElders.concat(cDiscs.filter(function (d) { return cElders.every(function (e) { return e.id !== d.id; }); }));
            var staffHtml = allSectStaff.length === 0
              ? '<div class="muted">尚無門下長老或弟子可派駐三堂（請先任命長老或開山招徒）。</div>'
              : allSectStaff.slice(0, 12).map(function (m) {
                  var curH = (hState.tradeHall || []).indexOf(m.id) !== -1 ? "tradeHall"
                    : ((hState.scoutHall || []).indexOf(m.id) !== -1 ? "scoutHall"
                    : ((hState.craftHall || []).indexOf(m.id) !== -1 ? "craftHall" : ""));
                  return '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;padding:5px 8px;border:1px solid var(--border-subtle);border-radius:6px;margin-bottom:5px;">' +
                    '<span><span class="p-link" data-pid="' + m.id + '">' + escHtml(m.name) + '</span> <span class="muted">(' + escHtml(app.getRealmText(m.levelL, m.levelS)) + ')</span></span>' +
                    '<div style="display:flex;gap:4px;flex-wrap:wrap;">' +
                      '<button type="button" class="btn btn-xs ' + (curH === "tradeHall" ? "btn-gold" : "btn-outline") + '" data-assign-hall="' + m.id + ':tradeHall"' + (!inOwnSect ? " disabled" : "") + '>商貿外堂</button>' +
                      '<button type="button" class="btn btn-xs ' + (curH === "scoutHall" ? "btn-gold" : "btn-outline") + '" data-assign-hall="' + m.id + ':scoutHall"' + (!inOwnSect ? " disabled" : "") + '>探秘暗堂</button>' +
                      '<button type="button" class="btn btn-xs ' + (curH === "craftHall" ? "btn-gold" : "btn-outline") + '" data-assign-hall="' + m.id + ':craftHall"' + (!inOwnSect ? " disabled" : "") + '>丹器內堂</button>' +
                      (curH ? '<button type="button" class="btn btn-xs btn-ghost" data-assign-hall="' + m.id + ':"' + (!inOwnSect ? " disabled" : "") + '>調回</button>' : "") +
                    "</div></div>";
                }).join("");
            return '<div style="margin-top:10px;padding:8px 10px;border:1px solid var(--border-subtle);border-radius:8px;">' +
              '<div class="stat-row" style="margin-bottom:6px;"><strong class="accent-gold">本宗三堂外派執事（每月 1 日自動回山呈繳）</strong>' +
                '<span class="muted">商貿(' + (hState.tradeHall || []).length + '/4) · 探秘(' + (hState.scoutHall || []).length + '/4) · 丹器(' + (hState.craftHall || []).length + '/4)</span></div>' +
              '<div class="muted" style="font-size:12px;margin-bottom:6px;">' +
                Object.keys(hallsCfg).map(function (hk) { return "【" + escHtml(hallsCfg[hk].name) + "】" + escHtml(hallsCfg[hk].desc); }).join(" ｜ ") +
              "</div>" + staffHtml + "</div>";
          })() +
        "</div>";
      } else {
        ownSectSection = '<div class="profile-section"><h4>開山立派 · 自立仙宗（分神期＋12,000靈石＋10器魂石＋2位好感≥75心腹）</h4>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
            '<input type="text" id="inp-custom-sect-name" maxlength="8" placeholder="輸入自創宗門名號（如：浮生仙宗）" value="浮生仙宗" style="max-width:240px;" />' +
            '<button type="button" id="btn-found-sect" class="btn btn-gold btn-sm">籌資 12,000 石 + 10 魂開山建宗</button>' +
          "</div>" +
          '<div class="muted" style="margin-top:4px;">註：原屬正式宗門自立門戶須抉擇「另奉 5,000 靈石和平分脈」或「強行截脈自立（原宗長老結仇、兩宗對立衝突、通緝大增）」；散修開宗亦會引來鄰宗忌憚角力！</div>' +
        "</div>";
      }

      var curHd = Math.round(w.heartDemon || 0);
      var curWt = Math.round(w.protagWanted || 0);
      var clearWtCost = Math.max(250, Math.round(curWt * 12));
      var myMasterObj = (protagH.masterId !== null && protagH.masterId !== undefined) ? E.getPerson(protagH.masterId) : null;
      var myMasterAbd = !!(myMasterObj && E.isNpcAbducted && E.isNpcAbducted(myMasterObj));
      var myMasterCanTaboo = !!(myMasterObj && !myMasterObj.isCauldron && !(E.isBloodKin && E.isBloodKin(protagH, myMasterObj)) && !(E.isMarriedToOther && E.isMarriedToOther(myMasterObj)) && !myMasterObj.blessedMarriage);
      var myMstArtH = (myMasterObj && app.getSectInheritanceArt) ? app.getSectInheritanceArt(myMasterObj.fami) : null;
      var hasMstArtH = !!(myMstArtH && (w.learnedSectArts || []).indexOf(myMstArtH.id) !== -1);
      var hasFellowsH = !!(myMasterObj && E.getMasterFellowDisciples && E.getMasterFellowDisciples(protagH, w).length > 0);
      var masterQuickCard = (myMasterObj && myMasterObj.live && !myMasterObj.fly)
        ? '<div class="master-action-bar" style="margin-bottom:12px;">' +
            '<h4>現任恩師：<span class="p-link" data-pid="' + myMasterObj.id + '">' + escHtml(myMasterObj.name) + '</span>（' + escHtml(E.getSectJobText(myMasterObj)) + ' · 好感 ' + Math.floor(myMasterObj.love) + '）</h4>' +
            (myMasterAbd
              ? '<div class="muted">恩師目前遭強敵擄走囚禁，請先點擊恩師姓名或前往「傳訊／營救」破陣解救！</div>'
              : '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
                  '<button type="button" class="btn btn-outline btn-sm" data-master-act="tea">奉茶請安 (80靈石)</button>' +
                  '<button type="button" class="btn btn-gold btn-sm" data-master-act="guidance">求師傳功點撥</button>' +
                  '<button type="button" class="btn btn-gold btn-sm" data-master-act="ask_resource">師門資源扶持（每季）</button>' +
                  '<button type="button" class="btn btn-outline btn-sm" data-master-act="exam">' + (protagH.levelL >= myMasterObj.levelL ? "參加出師大典" : "接受師門考校") + "</button>" +
                  '<button type="button" class="btn btn-secondary btn-sm" data-master-act="mediate">請師尊調解血仇</button>' +
                  (myMstArtH && !hasMstArtH ? '<button type="button" class="btn btn-gold btn-sm" data-learn-art="1">領悟絕學 ' + escHtml(myMstArtH.name) + "</button>" : "") +
                  (hasFellowsH ? '<button type="button" class="btn btn-outline btn-sm" data-fellow-act="1">同門師兄弟互動</button>' : "") +
                  (myMasterCanTaboo ? '<button type="button" class="btn btn-pink btn-sm" data-master-act="taboo">師徒越界試探</button>' : "") +
                  '<button type="button" class="btn btn-danger btn-sm" data-master-act="betray">欺師叛門</button>' +
                "</div>") +
          "</div>"
        : "";

      var curHalfYH = w.year * 2 + (w.month >= 7 ? 1 : 0);
      var canFestH = w.lastSectFestHalfYear !== curHalfYH;
      var curSeasonH = w.year * 4 + Math.floor((w.month - 1) / 3);
      var myActiveDiscsH = E.getActiveDisciples ? E.getActiveDisciples(protagH, w) : [];
      var canDiscShurabaH = myActiveDiscsH.length > 0 && w.lastDiscipleShurabaQuarter !== curSeasonH;
      var disciplesHallCard = myActiveDiscsH.length > 0
        ? '<div class="master-action-bar" style="margin-bottom:12px;">' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:6px;">' +
              '<h4 style="margin:0;">座下門徒閣 · 親傳弟子（' + myActiveDiscsH.length + '/4 位）</h4>' +
              '<button type="button" id="btn-disciple-shuraba" class="btn btn-pink btn-xs"' + (!canDiscShurabaH ? " disabled" : "") + '>' + (canDiscShurabaH ? "召集門徒夜話檢閱（每季）" : "本季已夜話檢閱") + "</button>" +
            "</div>" +
            '<div style="display:flex;flex-direction:column;gap:6px;">' +
              myActiveDiscsH.map(function (d) {
                var canGD = d.levelL >= 1 && (d.levelL >= protagH.levelL || d.levelL >= 3);
                var trNameH = (d.discipleTrack && app.DISCIPLE_TRACKS && app.DISCIPLE_TRACKS[d.discipleTrack]) ? (" · " + app.DISCIPLE_TRACKS[d.discipleTrack].name) : "";
                var unlearnedArt = (w.learnedSectArts || []).find(function (aid) { return (d.learnedArts || []).indexOf(aid) === -1; });
                var unArtObj = unlearnedArt && app.getSectArtById ? app.getSectArtById(unlearnedArt) : null;
                return '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;padding:6px 8px;border:1px solid var(--border-subtle);border-radius:8px;">' +
                  '<div><span class="p-link" data-pid="' + d.id + '">' + escHtml(d.name) + '</span> <span class="muted">· ' + app.getRealmText(d.levelL, d.levelS) + escHtml(trNameH) + ' · 好感 ' + Math.floor(d.love) + '</span></div>' +
                  '<div style="display:flex;flex-wrap:wrap;gap:5px;">' +
                    '<button type="button" class="btn btn-gold btn-xs" data-mentor-disc="impart:' + d.id + '">傳功 (100靈石)</button>' +
                    '<button type="button" class="btn btn-outline btn-xs" data-mentor-disc="errand:' + d.id + '">差遣歷練／代務</button>' +
                    (unArtObj ? '<button type="button" class="btn btn-gold btn-xs" data-pass-art="' + unArtObj.id + ":" + d.id + '">傳授絕學</button>' : "") +
                    (canGD ? '<button type="button" class="btn btn-secondary btn-xs" data-grad-disc="' + d.id + '">主持出師</button>' : "") +
                  "</div></div>";
              }).join("") +
            "</div></div>"
        : "";

      var legacyContactsH = (w.generation >= 2 && w.legacyLineageIds && w.legacyLineageIds.length > 0)
        ? w.legacyLineageIds.map(function (lid) { return E.getPerson(lid); }).filter(function (lp) { return lp && lp.live && !lp.fly; })
        : [];
      var legacyStripHtml = legacyContactsH.length > 0
        ? '<div class="stat-card" style="margin-bottom:12px;border-color:rgba(246,223,135,0.45);">' +
            '<strong class="accent-gold">先親門派遺脈故舊（第 ' + w.generation + ' 代承脈護道）</strong>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;">' +
              legacyContactsH.map(function (lp) {
                return '<span class="mini-pill"><span class="p-link" data-pid="' + lp.id + '">' + escHtml(lp.name) + '</span>（' + escHtml(E.getSectJobText(lp)) + ' · 好感 ' + Math.floor(lp.love || 0) + '）</span>';
              }).join("") +
            "</div></div>"
        : "";
      var rogueCardsHtml = "";
      if (isRogueH) {
        var canBmH = w.lastRogueBmMonth !== curMonthH;
        var canVeinH = w.lastRogueVeinSeason !== curSeasonH;
        var canPatH = protagH.levelL >= 2 && w.lastRoguePatronMonth !== curMonthH;
        var canRBounty = w.lastRogueBountyMonth !== curMonthH;
        var canRSwap = w.lastRogueSwapSeason !== curSeasonH;
        var curHalfRH = w.year * 2 + (w.month >= 7 ? 1 : 0);
        var canRParty = w.lastRoguePartyHalfYear !== curHalfRH;
        var rVeinLv = w.rogueVeinLv || 0;
        var patronOpts = app.SECT_LIST.filter(function (fid) { return fid !== 9; }).map(function (fid) {
          var afR = E.getSectAffinity(fid, w);
          return '<option value="' + fid + '">' + escHtml(app.SECTS[fid].name) + '（交好 Lv.' + afR.tier + "）</option>";
        }).join("");
        rogueCardsHtml =
          '<div class="abode-grid">' +
            '<div class="abode-card">' +
              '<div>' +
                '<div class="stat-row"><strong class="accent-gold">雲夢黑市尋珍</strong><span class="abode-lv-badge">散修專屬 · 每月一次</span></div>' +
                '<div class="item-card-desc" style="margin-top:6px;">耗 180 靈石潛入散修暗市撿漏高階法寶、破境丹藥與器魂石（亦有黑吃黑伏擊風險）。</div>' +
              "</div>" +
              '<div class="item-card-actions">' +
                '<button type="button" class="btn btn-gold btn-sm" data-rogue-act="blackmarket"' + (!canBmH ? " disabled" : "") + '>' + (canBmH ? "入暗市尋珍 (180靈石)" : "本月已逛黑市") + "</button>" +
              "</div>" +
            "</div>" +
            '<div class="abode-card">' +
              '<div>' +
                '<div class="stat-row"><strong class="accent-jade">無主洞天靈脈</strong><span class="abode-lv-badge">Lv.' + rVeinLv + '/5 · 每季一次</span></div>' +
                '<div class="item-card-desc" style="margin-top:6px;">隻身斬退荒野古妖佔領無主靈脈眼：每級永久提升散修每日靈氣汲取 +8%（當前 +' + (rVeinLv * 8) + '%）並採收靈石器魂石！</div>' +
              "</div>" +
              '<div class="item-card-actions">' +
                '<button type="button" class="btn btn-gold btn-sm" data-rogue-act="claim_vein"' + (!canVeinH ? " disabled" : "") + '>' + (!canVeinH ? "本季已採掘" : (rVeinLv >= 5 ? "採收五品靈脈" : ("挑戰佔領 Lv." + (rVeinLv + 1)))) + "</button>" +
              "</div>" +
            "</div>" +
            '<div class="abode-card">' +
              '<div>' +
                '<div class="stat-row"><strong class="accent-pink">大宗門客卿供奉</strong><span class="abode-lv-badge">金丹以上 · 每月一次</span></div>' +
                '<div class="item-card-desc" style="margin-top:6px;">不失自由之身受聘交好 Lv.1 以上大宗門出任客卿講學，領取重金供奉與特產丹藥！</div>' +
                '<div style="margin-top:8px;"><select id="sel-rogue-patron" style="width:100%;">' + patronOpts + "</select></div>" +
              "</div>" +
              '<div class="item-card-actions" style="display:flex;gap:6px;flex-wrap:wrap;">' +
                '<button type="button" class="btn btn-gold btn-sm" data-rogue-act="patronage"' + (!canPatH ? " disabled" : "") + '>' + (protagH.levelL < 2 ? "需金丹期以上" : (canPatH ? "受聘領客卿講學" : "本月已受聘")) + "</button>" +
                '<button type="button" id="btn-rogue-guest-elder" class="btn btn-outline btn-sm"' + (protagH.levelL < 3 ? " disabled" : "") + '>' + (protagH.levelL < 3 ? "客卿長老需元嬰+" : (w.guestSectId !== null && w.guestSectId !== undefined ? "改聘為此宗客卿長老" : "受聘常任客卿長老 (Lv.2交好)")) + "</button>" +
              "</div>" +
            "</div>" +
            (w.guestSectId !== null && w.guestSectId !== undefined && app.SECTS[w.guestSectId] ? (
            '<div class="abode-card" style="border-left:3px solid #F6DF87;">' +
              '<div>' +
                '<div class="stat-row"><strong class="accent-gold">常任客卿長老月俸 · ' + escHtml(app.SECTS[w.guestSectId].name) + '</strong><span class="abode-lv-badge">免雜務 · 每月供奉</span></div>' +
                '<div class="item-card-desc" style="margin-top:6px;">保留散修自由之身且免除日常宗門雜務，每月可領 ' + (680 + (protagH.levelL || 0) * 160) + ' 靈石＋器魂石 ×1 供奉！</div>' +
              "</div>" +
              '<div class="item-card-actions">' +
                '<button type="button" id="btn-claim-stipend" class="btn btn-gold btn-sm"' + (w.lastStipendMonth === curMonthH ? " disabled" : "") + '>' + (w.lastStipendMonth === curMonthH ? "本月客卿供奉已領" : "領取本月客卿供奉") + "</button>" +
              "</div>" +
            "</div>"
            ) : "") +
            '<div class="abode-card">' +
              '<div>' +
                '<div class="stat-row"><strong class="accent-red">黑市暗榜血金懸賞</strong><span class="abode-lv-badge">江湖散盟 · 每月一次</span></div>' +
                '<div class="item-card-desc" style="margin-top:6px;">承接散修黑市暗榜委託，透過三回合策略鬥法狙擊同階強敵，領取高額血金靈石、器魂石與秘鑰！</div>' +
              "</div>" +
              '<div class="item-card-actions">' +
                '<button type="button" class="btn btn-danger btn-sm" data-rogue-act="black_bounty"' + (!canRBounty ? " disabled" : "") + '>' + (canRBounty ? "接取暗榜懸賞" : "本月已接暗榜") + "</button>" +
              "</div>" +
            "</div>" +
            '<div class="abode-card">' +
              '<div>' +
                '<div class="stat-row"><strong class="accent-gold">散盟以物易物茶會</strong><span class="abode-lv-badge">江湖散盟 · 每季一次</span></div>' +
                '<div class="item-card-desc" style="margin-top:6px;">優先以 2 株庫存靈草（無靈草則耗 260 靈石）與四海散修私下易寶，換取器魂石 +3、高階丹藥與秘鑰機緣！</div>' +
              "</div>" +
              '<div class="item-card-actions">' +
                '<button type="button" class="btn btn-gold btn-sm" data-rogue-act="rogue_swap"' + (!canRSwap ? " disabled" : "") + '>' + (canRSwap ? "入茶會以物易物" : "本季已易物") + "</button>" +
              "</div>" +
            "</div>" +
            '<div class="abode-card">' +
              '<div>' +
                '<div class="stat-row"><strong class="accent-jade">散修組隊探古廢墟</strong><span class="abode-lv-badge">江湖散盟 · 每半年一次</span></div>' +
                '<div class="item-card-desc" style="margin-top:6px;">號召兩位江湖散修結伴深入荒野古廢墟破陣分寶，除靈石法寶與上古秘鑰外，更有 28% 奇緣偶獲「天地異火」！</div>' +
              "</div>" +
              '<div class="item-card-actions">' +
                '<button type="button" class="btn btn-jade btn-sm" data-rogue-act="rogue_party"' + (!canRParty ? " disabled" : "") + '>' + (canRParty ? "組隊深入古廢墟" : "本半年已探墟") + "</button>" +
              "</div>" +
            "</div>" +
          "</div>";
      }

      var festSectionHtml = '<div class="profile-section" style="margin-top:12px;">' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">' +
          '<div><strong>仙門特色盛典</strong> <span class="muted">（每半年一次 · 本宗／自創宗專屬大典，散修交好大宗 Lv.2 以上亦可應邀赴會）</span></div>' +
          '<button type="button" id="btn-attend-fest" class="btn btn-gold btn-sm"' + (!canFestH ? " disabled" : "") + '>' + (canFestH ? "出席本半年仙門大典" : "本半年已赴盛典") + "</button>" +
        "</div></div>";
      var daoStatusBar = '<div class="bulk-qol-bar">' +
        '<div><span>道心魔染：<strong class="' + (curHd >= 55 ? "accent-red" : "accent-gold") + '">' + curHd + '/100</strong></span>' +
        '<span style="margin-left:14px;">九州通緝度：<strong class="' + (curWt >= 40 ? "accent-red" : "accent-gold") + '">' + curWt + '/100</strong></span></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<button type="button" id="btn-purify-hd" class="btn btn-outline btn-sm"' + (curHd <= 0 ? " disabled" : "") + '>靜心滌魔 (180靈石)</button>' +
          '<button type="button" id="btn-clear-wanted" class="btn btn-danger btn-sm"' + (curWt <= 0 ? " disabled" : "") + '>消災撤榜 (' + clearWtCost + '靈石)</button>' +
        "</div></div>";
      var terrUi = E.getKyushuTerritoryEffects ? E.getKyushuTerritoryEffects(w) : null;
      var arrShieldLv = Math.max(1, Math.min(5, w.sectArrayShield || 1));
      var curHalfArr = w.year * 2 + (w.month >= 7 ? 1 : 0);
      var canReinArr = !isRogueH && arrShieldLv < 5 && w.lastArrayReinforceHalfYear !== curHalfArr;
      var canSiegeBtn = !isRogueH && w.lastSectSiegeYear !== w.year;
      var terrCardHtml = terrUi ? (
        '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid ' + terrUi.color + ';">' +
          '<div class="stat-row"><strong style="color:' + terrUi.color + ';">九州宗門領土態勢 · ' + escHtml(terrUi.regimeName) + '</strong>' +
          '<span class="abode-lv-badge">正道 ' + terrUi.righteousTotal + ' ｜ 魔域 ' + terrUi.demonTotal + ' ｜ 護山大陣 Lv.' + arrShieldLv + '/5</span></div>' +
          '<div class="muted" style="margin-top:4px;">' + escHtml(terrUi.desc) + "</div>" +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">' +
            terrUi.rankedSects.slice(0, 8).map(function (rs) {
              var isMine = rs.sectId === protagH.fami;
              return '<span class="mini-pill" style="' + (isMine ? "border-color:var(--border-gold-strong);color:#f6df87;" : "") + '">' + escHtml(rs.name) + ' ' + rs.power + ' 脈</span>';
            }).join("") +
          "</div>" +
          (!isRogueH ? (
            '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">' +
              '<button type="button" id="btn-reinforce-array" class="btn btn-gold btn-sm"' + (!canReinArr ? " disabled" : "") + '>' + (arrShieldLv >= 5 ? "護山大陣已滿級 Lv.5" : (!canReinArr ? "本半年已加固大陣" : ("加固護山大陣 Lv." + (arrShieldLv + 1) + " (" + (450 * arrShieldLv) + "石+" + (2 * arrShieldLv) + "魂)"))) + "</button>" +
              '<button type="button" id="btn-sect-siege" class="btn btn-danger btn-sm"' + (!canSiegeBtn ? " disabled" : "") + '>' + (canSiegeBtn ? "巡防迎擊 · 護山大陣攻防戰 (每年)" : "今年山門防務已平定") + "</button>" +
            "</div>"
          ) : "") +
        "</div>"
      ) : "";

      body = '<div class="stat-card" style="margin-bottom:12px;">' +
          '<div class="stat-row" style="flex-wrap:wrap;gap:8px;"><span>當前所屬勢力與職銜：<strong class="accent-gold">' + escHtml(E.getSectJobText(protagH)) + '（' + escHtml(curSectNameH) + (isRogueH ? "" : (' · 第 ' + (curRankH + 1) + '/12 階')) + "）</strong></span>" +
          (!isRogueH ? '<div style="display:flex;gap:6px;flex-wrap:wrap;"><button type="button" id="btn-jump-sect-halls" class="btn btn-gold btn-xs">走訪五大堂殿閣</button><button type="button" id="btn-jump-sect-rank" class="btn btn-outline btn-xs">十二階職位晉升</button></div>' : "") + "</div>" +
          '<div class="muted" style="margin-top:4px;">十二階晉升體系：雜役 → 外門 → 內門 → 核心真傳 → 親傳關門 → 聖子／道子（或自內門轉任執事管事）→ 堂主峰主 → 外門／客卿長老 → 內門大長老 → 掌門宗主 → 太上老祖！</div>' +
        "</div>" +
        (!isRogueH ? (function () {
          var curHalfSH = w.year * 2 + (w.month >= 7 ? 1 : 0);
          var rankCards = [];
          if (curRankH >= 3 && curRankH <= 5) {
            var canCoreC = w.lastCoreCouncilHalfYear !== curHalfSH;
            rankCards.push('<div class="abode-card" style="border-left:3px solid #68D391;"><div><div class="stat-row"><strong class="accent-jade">核心真傳 · 資源優先與議事權</strong><span class="abode-lv-badge">每半年一次</span></div><div class="item-card-desc" style="margin-top:6px;">領取真傳優先傾斜靈草與器魂石，或列席長老會建言立威！</div></div><div class="item-card-actions"><button type="button" id="btn-core-privilege" class="btn btn-gold btn-sm"' + (!canCoreC ? " disabled" : "") + '>' + (canCoreC ? "行使真傳特權" : "本半年已行使") + '</button></div></div>');
          }
          if (curRankH >= 4 && protagH.masterId !== null && protagH.masterId !== undefined) {
            var mstObjP = E.getPerson(protagH.masterId);
            if (mstObjP && mstObjP.live && !mstObjP.fly) {
              var canMstP = w.lastMasterPrivateQuarter !== curQuarterH;
              rankCards.push('<div class="abode-card" style="border-left:3px solid #90CDF4;"><div><div class="stat-row"><strong style="color:#90CDF4;">關門親傳 · 恩師一對一私授</strong><span class="abode-lv-badge">每季一次</span></div><div class="item-card-desc" style="margin-top:6px;">赴恩師「' + escHtml(mstObjP.name) + '」秘殿領受一對一親授衣缽：修為 +14%、突破 +4%，好感 ≥ 65 更傳師門絕學！</div></div><div class="item-card-actions"><button type="button" id="btn-master-private" class="btn btn-gold btn-sm"' + (!canMstP ? " disabled" : "") + '>' + (canMstP ? "赴秘殿領受親傳" : "本季已請益") + '</button></div></div>');
            }
          }
          if (curRankH === 5) {
            var canDzF = w.lastDaoziFaceHalfYear !== curHalfSH;
            rankCards.push('<div class="abode-card" style="border-left:3px solid #F6DF87;"><div><div class="stat-row"><strong class="accent-gold">聖子道子 · 宗門門面揚威九州</strong><span class="abode-lv-badge">第一順位繼承人 · 每半年</span></div><div class="item-card-desc" style="margin-top:6px;">代表本宗迎戰他宗天驕或巡禮十宗仙坊；日後宗主退位或飛升將由你享第一順位繼承大典！</div></div><div class="item-card-actions"><button type="button" id="btn-daozi-face" class="btn btn-gold btn-sm"' + (!canDzF ? " disabled" : "") + '>' + (canDzF ? "代表本宗揚威立威" : "本半年已巡禮") + '</button></div></div>');
          }
          if (curRankH >= 6) {
            var canDea = w.lastDeaconQuarter !== curQuarterH;
            rankCards.push('<div class="abode-card" style="border-left:3px solid #90CDF4;"><div><div class="stat-row"><strong style="color:#90CDF4;">執事管事 · 具體公務督辦</strong><span class="abode-lv-badge">每季一次</span></div><div class="item-card-desc" style="margin-top:6px;">擇一坐鎮：值守傳功閣審批、主持任務堂派單抽成，或帶隊巡邏坊市稽查收稅！</div></div><div class="item-card-actions"><button type="button" id="btn-deacon-duty" class="btn btn-gold btn-sm"' + (!canDea ? " disabled" : "") + '>' + (canDea ? "督辦執事公務" : "本季已督辦") + '</button></div></div>');
          }
          if (curRankH >= 7 && app.SECT_HALL_PEAKS) {
            var curPk = w.sectHallRole || "law_peak";
            var pkBtns = Object.keys(app.SECT_HALL_PEAKS).map(function (pkId) {
              var pk = app.SECT_HALL_PEAKS[pkId];
              return '<button type="button" class="group-invite-chip' + (curPk === pkId ? " active" : "") + '" data-pick-hall-peak="' + pkId + '" title="' + escHtml(pk.desc) + '">' + escHtml(pk.name) + '</button>';
            }).join("");
            var curPkObj = app.SECT_HALL_PEAKS[curPk] || app.SECT_HALL_PEAKS.law_peak;
            rankCards.push('<div class="abode-card" style="border-left:3px solid ' + curPkObj.color + ';grid-column:1 / -1;"><div><div class="stat-row"><strong style="color:' + curPkObj.color + ';">堂主／峰主專屬山頭：' + escHtml(curPkObj.name) + '</strong><span class="abode-lv-badge">第 8 階起自選執掌</span></div><div class="item-card-desc" style="margin-top:4px;">' + escHtml(curPkObj.desc) + '</div><div class="group-invite-list" style="margin-top:8px;">' + pkBtns + '</div></div></div>');
          }
          if (curRankH === 8) {
            var curBr = w.elderBranch || "outer_elder";
            rankCards.push('<div class="abode-card" style="border-left:3px solid #D6BCFA;"><div><div class="stat-row"><strong style="color:#D6BCFA;">長老雙軌路線：' + (curBr === "guest_elder" ? "客卿長老" : "外門長老") + '</strong><span class="abode-lv-badge">第 9 階專屬</span></div><div class="item-card-desc" style="margin-top:4px;">外門長老：統管外門與外交；客卿長老：月俸 +25%、免日常雜務（晉升任務減半）、大劫圍山賞金翻倍！</div></div><div class="item-card-actions" style="display:flex;gap:6px;flex-wrap:wrap;"><button type="button" class="btn ' + (curBr === "outer_elder" ? "btn-gold" : "btn-outline") + ' btn-sm" data-pick-elder-branch="outer_elder">轉任外門長老</button><button type="button" class="btn ' + (curBr === "guest_elder" ? "btn-gold" : "btn-outline") + ' btn-sm" data-pick-elder-branch="guest_elder">轉任客卿長老</button></div></div>');
          }
          if (curRankH >= 8) {
            var canOutE = w.lastOuterElderQuarter !== curQuarterH;
            rankCards.push('<div class="abode-card" style="border-left:3px solid #68D391;"><div><div class="stat-row"><strong class="accent-jade">外門拔擢與外事外交</strong><span class="abode-lv-badge">長老以上 · 每季</span></div><div class="item-card-desc" style="margin-top:6px;">評核拔擢外內門新血並代表本宗出面斡旋他宗外事（貢獻 +110、靈石 +380）！</div></div><div class="item-card-actions"><button type="button" id="btn-outer-elder-duty" class="btn btn-gold btn-sm"' + (!canOutE ? " disabled" : "") + '>' + (canOutE ? "主持外門與外事" : "本季已辦妥") + '</button></div></div>');
          }
          if (curRankH === 9) {
            var canGeC = w.lastGrandElderHalfYear !== curHalfSH;
            rankCards.push('<div class="abode-card" style="border-left:3px solid #FC8181;"><div><div class="stat-row"><strong class="accent-red">內門大長老 · 長老決策院制衡宗主</strong><span class="abode-lv-badge">第 10 階權柄 · 每半年</span></div><div class="item-card-desc" style="margin-top:6px;">聯署審計否決宗主開支、威壓彈劾施壓讓渡實權，或聯手宗主共固山門加速禪讓！</div></div><div class="item-card-actions"><button type="button" id="btn-grand-elder-council" class="btn btn-danger btn-sm"' + (!canGeC ? " disabled" : "") + '>' + (canGeC ? "召開長老決策院" : "本半年已召開") + '</button></div></div>');
          }
          var heldTrSH = E.getHeldSectTreasure ? E.getHeldSectTreasure(w) : null;
          if (heldTrSH) {
            var canTrSH = w.lastSectTreasureYear !== w.year;
            rankCards.push('<div class="abode-card" style="border-left:3px solid #F6DF87;grid-column:1 / -1;"><div><div class="stat-row"><strong class="accent-gold">鎮宗至寶 · ' + escHtml(heldTrSH.name) + '（在位掌門專屬）</strong><span class="abode-lv-badge">每年催動一次</span></div><div class="item-card-desc" style="margin-top:4px;">常駐光環：武力 +' + heldTrSH.atkPct + '% · 修煉 +' + heldTrSH.expPct + '% · 突破 +' + heldTrSH.lvupAdd + '%' + (heldTrSH.dualPct ? (' · 雙修 +' + heldTrSH.dualPct + '%') : '') + '。年度催動特效：' + escHtml(heldTrSH.activeDesc) + '！</div></div><div class="item-card-actions"><button type="button" id="btn-invoke-sect-treasure" class="btn btn-gold btn-sm"' + (!canTrSH ? " disabled" : "") + '>' + (canTrSH ? ('催動鎮宗至寶 ' + escHtml(heldTrSH.name)) : "今年已催動（溫養中）") + '</button></div></div>');
          }
          if (!rankCards.length) return "";
          return '<div class="profile-section" style="margin-bottom:12px;"><h4>當前職階專屬權柄與山頭職能</h4><div class="abode-grid">' + rankCards.join("") + '</div></div>';
        })() : "") +
        daoStatusBar +
        terrCardHtml +
        legacyStripHtml +
        masterQuickCard +
        disciplesHallCard +
        (isRogueH ? rogueCardsHtml : (
        '<div class="abode-grid">' +
          '<div class="abode-card">' +
            '<div>' +
              '<div class="stat-row"><strong class="accent-gold">每月宗門俸祿</strong><span class="abode-lv-badge">每月一次</span></div>' +
              '<div class="item-card-desc" style="margin-top:6px;">依職銜按月於' + escHtml(curSectNameH) + '大殿支領供奉資源。</div>' +
              '<div style="margin-top:8px;font-size:12.5px;color:var(--gold-bright);">' + stipendDesc + "</div>" +
            "</div>" +
            '<div class="item-card-actions">' +
              '<button type="button" id="btn-claim-stipend" class="btn btn-gold btn-sm"' + (!canStipend ? " disabled" : "") + '>' + (canStipend ? "領取本月俸祿" : "本月已領取") + "</button>" +
            "</div>" +
          "</div>" +

          '<div class="abode-card">' +
            '<div>' +
              '<div class="stat-row"><strong class="accent-jade">大殿開壇講道</strong><span class="abode-lv-badge">親傳／執事以上 · 每季一次</span></div>' +
              '<div class="item-card-desc" style="margin-top:6px;">登壇演道傳法：' + escHtml(curSectNameH) + '全體在世同門好感 +6 並精進修為，主角獲靈氣 +10%、突破 +2%、清譽 +6、艷名 +6。</div>' +
              (!isElder ? '<div class="muted" style="margin-top:6px;">尚未解鎖（請於宗門堂署晉升親傳弟子或執事以上）</div>' : "") +
            "</div>" +
            '<div class="item-card-actions">' +
              '<button type="button" id="btn-hold-lecture" class="btn btn-gold btn-sm"' + (!canLecture ? " disabled" : "") + '>' + (!isElder ? "需親傳／執事以上" : (canLecture ? "開壇講道演法" : "本季已講道")) + "</button>" +
            "</div>" +
          "</div>" +

          '<div class="abode-card">' +
            '<div>' +
              '<div class="stat-row"><strong class="accent-pink">宗主外交政令</strong><span class="abode-lv-badge">掌門／宗主以上 · 每年一次</span></div>' +
              '<div class="item-card-desc" style="margin-top:6px;">號令' + escHtml(curSectNameH) + '與他宗締結正式仙門盟約（該宗全員好感 +10 並引薦特使），或' + (isDemonH ? "號令血淵諸部向正道頒布征伐令。" : "號召正道向魔域頒布聯合討伐令（魔修賞格 +50% 並暴露行蹤）。") + '</div>' +
              '<div style="margin-top:8px;"><select id="sel-decree-sect" style="width:100%;">' + decreeOpts + "</select></div>" +
              (!isLeader ? '<div class="muted" style="margin-top:6px;">尚未解鎖（請於宗門堂署晉升掌門宗主或開山立派）</div>' : "") +
            "</div>" +
            '<div class="item-card-actions" style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" id="btn-decree-ally" class="btn btn-gold btn-sm"' + (!canDecree ? " disabled" : "") + '>締結仙門盟約</button>' +
              '<button type="button" id="btn-decree-crusade" class="btn btn-danger btn-sm"' + (!canDecree ? " disabled" : "") + '>' + (isDemonH ? "頒布血海征伐令" : "頒布魔域討伐令") + '</button>' +
            "</div>" +
          "</div>" +

          (function () {
            var isCoreH = (protagH.job || 0) >= 2;
            var canTribH = isCoreH && w.lastTribunalQuarter !== curSeasonH;
            var canQuotaH = isCoreH && w.lastQuotaHalfYear !== curHalfYH;
            var canCalH = protagH.levelL >= 3 && (w.year - (w.lastCalamityYear || -99)) >= 3;
            return '<div class="abode-card">' +
              '<div>' +
                '<div class="stat-row"><strong class="accent-gold">執法堂升堂審判</strong><span class="abode-lv-badge">堂主／峰主以上 · 每季一次</span></div>' +
                '<div class="item-card-desc" style="margin-top:6px;">審理門內違紀大案：可秉公嚴辦樹威、暗中罰沒私吞、收心培植派系、嫁禍政敵或秘密納為私鼎！</div>' +
                (!isCoreH ? '<div class="muted" style="margin-top:6px;">尚未解鎖（需晉升堂主／峰主第 8 階以上）</div>' : "") +
              "</div>" +
              '<div class="item-card-actions">' +
                '<button type="button" id="btn-sect-tribunal" class="btn btn-gold btn-sm"' + (!canTribH ? " disabled" : "") + '>' + (!isCoreH ? "需堂主／峰主以上" : (canTribH ? "升堂主持審判" : "本季已審結")) + "</button>" +
              "</div>" +
            "</div>" +

            '<div class="abode-card">' +
              '<div>' +
                '<div class="stat-row"><strong class="accent-jade">靈脈配額核發</strong><span class="abode-lv-badge">堂主／峰主以上 · 每半年一次</span></div>' +
                '<div class="item-card-desc" style="margin-top:6px;">拍板山門半年靈脈分紅：公允分派廣收門心、傾斜道侶與門徒助其暴漲，或暗截三成靈髓中飽私囊！</div>' +
                (!isCoreH ? '<div class="muted" style="margin-top:6px;">尚未解鎖（需晉升堂主／峰主第 8 階以上）</div>' : "") +
              "</div>" +
              '<div class="item-card-actions">' +
                '<button type="button" id="btn-sect-quota" class="btn btn-gold btn-sm"' + (!canQuotaH ? " disabled" : "") + '>' + (!isCoreH ? "需堂主／峰主以上" : (canQuotaH ? "主持配額分配" : "本半年已核發")) + "</button>" +
              "</div>" +
            "</div>" +

            '<div class="abode-card">' +
              '<div>' +
                '<div class="stat-row"><strong class="accent-red">山門長生大劫</strong><span class="abode-lv-badge">元嬰期以上 · 每3年一次</span></div>' +
                '<div class="item-card-desc" style="margin-top:6px;">感應魔軍圍山、妖潮叩關或上界強徵血貢：親祭大陣死戰護宗、重金斡旋消災，或趁亂捲庫叛逃！</div>' +
                (protagH.levelL < 3 ? '<div class="muted" style="margin-top:6px;">尚未解鎖（需修至元嬰期以上）</div>' : "") +
              "</div>" +
              '<div class="item-card-actions">' +
                '<button type="button" id="btn-sect-calamity" class="btn btn-danger btn-sm"' + (!canCalH ? " disabled" : "") + '>' + (protagH.levelL < 3 ? "需元嬰期以上" : (canCalH ? "探察並應對山門大劫" : "劫數平息冷卻中")) + "</button>" +
              "</div>" +
            "</div>" +

            '<div class="abode-card">' +
              '<div>' +
                '<div class="stat-row"><strong class="accent-gold">師門聯手除魔 · 護道伏妖</strong><span class="abode-lv-badge">每季一次 · 雙人護道</span></div>' +
                '<div class="item-card-desc" style="margin-top:6px;">號召恩師、門徒或同宗摯友並肩下山圍獵赤瞳妖煞：雙劍合璧強攻或符陣圍殺，奪雙倍宗門貢獻、器魂石與專屬雙人記憶！</div>' +
              "</div>" +
              '<div class="item-card-actions">' +
                '<button type="button" id="btn-joint-hunt" class="btn btn-gold btn-sm"' + (w.lastJointHuntQuarter === curSeasonH ? " disabled" : "") + '>' + (w.lastJointHuntQuarter === curSeasonH ? "本季已出征伏妖" : "應召聯手下山伏妖") + "</button>" +
              "</div>" +
            "</div>" +

            (function () {
              var canImpH = ((protagH.job || 0) >= 1 || protagH.fami === 100) && (w.year - (w.lastImpeachmentYear || -99)) >= 2;
              var hasArtLv2 = !!(w.customArt && (w.customArt.tier || 0) >= 2);
              var canPreachH = hasArtLv2 && w.lastCustomPreachYear !== w.year;
              return '<div class="abode-card">' +
                '<div>' +
                  '<div class="stat-row"><strong class="accent-red">長老堂彈劾整肅 · 派系博弈</strong><span class="abode-lv-badge">執事以上 · 每2年一次</span></div>' +
                  '<div class="item-card-desc" style="margin-top:6px;">應對門內保守派長老彈劾暗潮：憑人脈恩師舌戰壓服、亮劍鐵腕集權抄庫，或重金拉攏執法長老平息風波！</div>' +
                "</div>" +
                '<div class="item-card-actions">' +
                  '<button type="button" id="btn-elder-impeach" class="btn btn-danger btn-sm"' + (!canImpH ? " disabled" : "") + '>' + (((protagH.job || 0) < 1 && protagH.fami !== 100) ? "需內門執事以上" : (canImpH ? "赴長老堂整肅派系" : "近兩年風波已息")) + "</button>" +
                "</div>" +
              "</div>" +

              '<div class="abode-card">' +
                '<div>' +
                  '<div class="stat-row"><strong class="accent-pink">自創絕學 · 開宗傳功大典</strong><span class="abode-lv-badge">絕學玄階Lv.2 · 每年一次</span></div>' +
                  '<div class="item-card-desc" style="margin-top:6px;">向全體在世門徒、親生愛子與道侶親傳自創絕學' + (w.customArt ? ("《" + escHtml(w.customArt.name) + "》Lv." + w.customArt.tier) : "（尚未開創）") + '，受傳者永久得五成神韻且反哺主角靈氣 +12%、突破 +4%！</div>' +
                "</div>" +
                '<div class="item-card-actions">' +
                  '<button type="button" id="btn-preach-custom-art" class="btn btn-pink btn-sm"' + (!canPreachH ? " disabled" : "") + '>' + (!hasArtLv2 ? "需自創絕學 Lv.2+" : (w.lastCustomPreachYear === w.year ? "本年已開壇傳功" : "舉辦開宗傳功大典")) + "</button>" +
                "</div>" +
              "</div>" +
              (function () {
                var allyListH = E.getEligibleAllianceSects ? E.getEligibleAllianceSects(w) : [];
                var canRaidH = protagH.levelL >= 1 && allyListH.length > 0 && w.lastAllianceRaidYear !== w.year;
                var allyOptsH = allyListH.map(function (al) {
                  return '<option value="' + al.sectId + '">' + escHtml(al.name) + "（" + escHtml(al.relationLabel) + "）</option>";
                }).join("");
                var allyCg = (app.SCENE_BANNERS && app.SCENE_BANNERS.cg_alliance_realm) ? app.SCENE_BANNERS.cg_alliance_realm : null;
                return '<div class="abode-card">' +
                  '<div>' +
                    (allyCg ? ('<img src="' + allyCg.src + '" loading="lazy" alt="十宗仙盟聯探太古" style="width:100%;height:100px;object-fit:cover;border-radius:6px;margin-bottom:8px;cursor:pointer;" data-gal-zoom="' + escHtml(allyCg.src) + '" data-gal-name="' + escHtml(allyCg.name) + '" data-cg-key="cg_alliance_realm" />') : "") +
                    '<div class="stat-row"><strong class="accent-gold">跨宗聯盟 · 聯手共探太古界</strong><span class="abode-lv-badge">築基期 · 每年一次</span></div>' +
                    '<div class="item-card-desc" style="margin-top:6px;">號召正式盟宗或親善達 Lv.2 以上之友宗精銳共探太古仙墟、九淵古礦或星河傳承殿，奪取高階靈紋法寶、殘圖與巨額靈石！</div>' +
                    (allyListH.length > 0
                      ? '<div style="margin-top:6px;"><select id="sel-alliance-sect" style="width:100%;">' + allyOptsH + "</select></div>"
                      : '<div class="muted" style="margin-top:6px;">尚無正式盟宗或親善 Lv.2+ 友宗（可締盟或廣結他宗修士提升親善）</div>') +
                  "</div>" +
                  '<div class="item-card-actions">' +
                    '<button type="button" id="btn-alliance-raid" class="btn btn-gold btn-sm"' + (!canRaidH ? " disabled" : "") + '>' + (protagH.levelL < 1 ? "需築基期以上" : (allyListH.length === 0 ? "尚無可邀盟宗" : (w.lastAllianceRaidYear === w.year ? "本年已聯探開荒" : "邀盟宗共探太古界"))) + "</button>" +
                  "</div>" +
                "</div>";
              })();
            })();
          })() +
        "</div>")) +
        festSectionHtml +
        '<div class="profile-section"><h4>改換門庭 · 申請轉投他宗或歸隱散修</h4>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
            '<select id="sel-transfer-sect" style="max-width:340px;">' + transferOpts + "</select>" +
            '<button type="button" id="btn-transfer-sect" class="btn btn-outline btn-sm">正式轉投該勢力</button>' +
          "</div>" +
          '<div class="muted" style="margin-top:4px;">註：自正式宗門改投他宗將收回原宗全部貢獻與職權，並須抉擇「奉還山門謝師禮（600＋450×職階靈石）和平辭宗」或「悍然叛宗（原宗長老結血仇、同門好感暴跌、九州通緝大增）」！</div>' +
        "</div>" +
        '<div class="profile-section"><h4>九州高階靈脈爭奪戰（長老以上／自創宗主／金丹大能解鎖 · 每月 1 日自動收成）</h4>' +
          '<div class="abode-grid">' + (app.SPIRIT_VEINS || []).map(function (vn) {
            var occ = w.occupiedVeins && w.occupiedVeins[vn.id];
            var ownerSName = (app.SECTS[vn.ownerSect] && app.SECTS[vn.ownerSect].name) || "仙門";
            var canQualify = protagH.levelL >= vn.minRealm && (protagH.fami === 100 || (protagH.job || 0) >= 1 || protagH.levelL >= 2);
            return '<div class="abode-card" style="border-left:3px solid ' + vn.color + ';">' +
              '<div>' +
                '<div class="stat-row"><strong style="color:' + vn.color + ';">' + escHtml(vn.name) + '</strong><span class="abode-lv-badge">' + (occ ? (occ.mode === "leased" ? "盟約執掌中" : "武力執掌中") : (escHtml(ownerSName) + "鎮守")) + "</span></div>" +
                '<div class="item-card-desc" style="margin-top:5px;">' + escHtml(vn.monthlyDesc) + '</div>' +
                '<div class="muted" style="margin-top:4px;font-size:12px;">常駐增益：' + escHtml(vn.buffDesc) + "</div>" +
              "</div>" +
              '<div class="item-card-actions" style="display:flex;gap:6px;flex-wrap:wrap;">' +
                (occ
                  ? '<span class="accent-jade" style="font-size:12px;">已納入版圖 · 每月自動產出</span>'
                  : '<button type="button" class="btn btn-danger btn-sm" data-contest-vein="conquer:' + vn.id + '"' + (!canQualify ? " disabled" : "") + '>武力奪脈（三合鬥法）</button>' +
                    '<button type="button" class="btn btn-gold btn-sm" data-contest-vein="lease:' + vn.id + '"' + (!canQualify ? " disabled" : "") + '>盟約租借 (' + vn.leaseCost + '靈石)</button>' +
                    (E.isSectSovereignCapable && E.isSectSovereignCapable(w)
                      ? '<button type="button" class="btn btn-pink btn-sm" data-sect-vein-campaign="' + vn.id + '">遣部遠征奪脈 (600靈石)</button>'
                      : "")) +
              "</div></div>";
          }).join("") + "</div>" +
        "</div>" +
        (function () {
          if (!E.isSectSovereignCapable || !E.isSectSovereignCapable(w)) return "";
          var curRoutes = w.sectTradeRoutes || [];
          var tradeSects = app.SECT_LIST.filter(function (fid) { return fid !== 9 && fid !== protagH.fami && app.SECT_TRADE_SPECIALTIES && app.SECT_TRADE_SPECIALTIES[fid]; });
          var tradeOpts = tradeSects.map(function (fid) {
            var spT = app.SECT_TRADE_SPECIALTIES[fid];
            var afT = E.getSectAffinity(fid, w);
            return '<option value="' + fid + '">' + escHtml(app.SECTS[fid].name) + "（交好Lv." + afT.tier + " · " + escHtml(spT.bonusDesc) + "）</option>";
          }).join("");
          var routesListHtml = curRoutes.length
            ? curRoutes.map(function (rt) {
                var spR = app.SECT_TRADE_SPECIALTIES && app.SECT_TRADE_SPECIALTIES[rt.sectId];
                return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--border-gold-strong);border-radius:6px;margin-bottom:6px;">' +
                  '<span><strong class="accent-gold">' + escHtml(rt.sectName) + '商路</strong> <span class="muted">（' + escHtml(spR ? spR.bonusDesc : "每月進貢靈石") + '）</span></span>' +
                  '<button type="button" class="btn btn-ghost btn-xs" data-close-trade="' + rt.sectId + '">撤銷商路</button>' +
                "</div>";
              }).join("")
            : '<div class="muted" style="margin-bottom:6px;">尚未開通任何跨宗商路（與他宗交好 Lv.1 以上或結盟後，可同時維運最多 2 條高產商路）。</div>';
          return '<div class="profile-section"><h4>宗主內政 · 跨宗靈石商路（已開通 ' + curRoutes.length + ' / 2 · 每月 1 日自動回繳）</h4>' +
            routesListHtml +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
              '<select id="sel-trade-sect" style="flex:1;min-width:220px;">' + tradeOpts + "</select>" +
              '<button type="button" id="btn-open-trade-route" class="btn btn-gold btn-sm"' + (curRoutes.length >= 2 ? " disabled" : "") + '>開通跨宗商路 (800靈石)</button>' +
            "</div></div>";
        })() +
        (function () {
          if (!w.customSectName || !w.customSect || protagH.fami !== 100) return "";
          var offMap = w.customSect.officers || {};
          var builtW = w.customSect.wonders || [];
          var myTerrC = (w.sectTerritories && w.sectTerritories[100]) || 2;
          var offCands = E.getAllPersons().filter(function (x) {
            return !x.isProtagonist && x.live && !x.fly && !x.isCauldron && !E.isNpcAbducted(x) &&
              (x.partnerId === 0 || x.isConsortOfProtag || x.masterId === 0 || x.fami === 100 || (x.love || 0) >= 70);
          });
          var officerCards = Object.keys(app.SECT_OFFICER_SEATS || {}).map(function (sk) {
            var seat = app.SECT_OFFICER_SEATS[sk];
            var curId = offMap[sk] || 0;
            var curObj = curId ? E.getPerson(curId) : null;
            var optsO = '<option value="0">暫缺此職（撤除任命）</option>' + offCands.map(function (c) {
              return '<option value="' + c.id + '"' + (curId === c.id ? " selected" : "") + '>' + escHtml(c.name) + '（' + app.getRealmText(c.levelL, c.levelS) + ' · 好感' + Math.floor(c.love || 0) + '）</option>';
            }).join("");
            return '<div class="abode-card" style="border-left:3px solid ' + seat.color + ';">' +
              '<div><div class="stat-row"><strong style="color:' + seat.color + ';">' + escHtml(seat.name) + '</strong><span class="abode-lv-badge">' + (curObj && curObj.live ? (escHtml(curObj.name) + (curObj.fly ? " (已飛升)" : "")) : "空缺") + "</span></div>" +
              '<div class="item-card-desc" style="margin-top:4px;">' + escHtml(seat.desc) + '</div>' +
              '<div style="margin-top:6px;"><select id="sel-officer-' + sk + '" style="width:100%;">' + optsO + "</select></div></div>" +
              '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" data-assign-officer="' + sk + '">確認授職</button></div>' +
            "</div>";
          }).join("");
          var wonderCards = (app.SECT_WONDERS || []).map(function (wd) {
            var isDoneW = builtW.indexOf(wd.id) !== -1;
            var terrMet = myTerrC >= wd.minTerr;
            return '<div class="abode-card" style="border-left:3px solid ' + wd.color + ';">' +
              '<div><div class="stat-row"><strong style="color:' + wd.color + ';">' + escHtml(wd.name) + '</strong><span class="abode-lv-badge">' + (isDoneW ? "已落成" : ("需版圖 " + wd.minTerr + " 脈")) + "</span></div>" +
              '<div class="item-card-desc" style="margin-top:4px;">' + escHtml(wd.desc) + "</div></div>" +
              '<div class="item-card-actions">' +
                (isDoneW
                  ? '<span class="accent-jade" style="font-size:12px;">奇觀鎮宗生效中</span>'
                  : '<button type="button" class="btn btn-gold btn-sm" data-build-wonder="' + wd.id + '"' + (!terrMet ? " disabled" : "") + '>' + (!terrMet ? ("本宗版圖不足 (" + myTerrC + "/" + wd.minTerr + ")") : ("興建奇觀 (" + wd.costMoney + "石+" + wd.costDust + "魂)")) + "</button>") +
              "</div></div>";
          }).join("");
          return '<div class="profile-section"><h4>自創仙宗重職 · 左右護法與傳功大長老</h4><div class="abode-grid">' + officerCards + "</div></div>" +
            '<div class="profile-section"><h4>自創仙宗奇觀建築（當前本宗版圖 ' + myTerrC + ' 脈）</h4><div class="abode-grid">' + wonderCards + "</div></div>";
        })() +
        ownSectSection;
    }

    openSheet("個人洞府與宗門大殿", tabs + visitorBannerHtml + relicBannerHtml + body, "abode");
  }

  // --- 7. Romance Memory Album, Xianxia Achievements & TXT Export ---
  function downloadTextFile(filename, text) {
    var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function openMemoriesModal() {
    var w = E.world;
    var mems = (w && w.memories) ? w.memories : [];
    if (E.checkAchievements) E.checkAchievements();
    if (E.evaluateAndUnlockEndings) E.evaluateAndUnlockEndings();
    var achs = w.achievements || {};
    var unlockedCount = Object.keys(achs).length;
    var unlockedEndings = E.getUnlockedEndings ? E.getUnlockedEndings() : {};
    var endingCount = Object.keys(unlockedEndings).length;
    var galStats = E.getGalleryStats ? E.getGalleryStats() : { seen: {}, collected: 0, total: 237 };
    var codexSum = E.getSpiritCodexSummary ? E.getSpiritCodexSummary(w) : { totalCollected: 0, maxCollectable: 34 };
    var starredMemCount = mems.filter(function (m) { return !!m.starred; }).length;
    var tabs =
      '<div class="tab-bar">' +
        '<button type="button" class="tab-btn' + (memoryTab === "all" ? " active" : "") + '" data-mtab="all">全部記憶 (' + mems.length + ')</button>' +
        '<button type="button" class="tab-btn' + (memoryTab === "starred" ? " active" : "") + '" data-mtab="starred">星標珍藏 (' + starredMemCount + ')</button>' +
        '<button type="button" class="tab-btn' + (memoryTab === "firstRear" ? " active" : "") + '" data-mtab="firstRear">初破處男膜</button>' +
        '<button type="button" class="tab-btn' + (memoryTab === "intimate" ? " active" : "") + '" data-mtab="intimate">帳中雙修</button>' +
        '<button type="button" class="tab-btn' + (memoryTab === "pregnant" ? " active" : "") + '" data-mtab="pregnant">受孕時刻</button>' +
        '<button type="button" class="tab-btn' + (memoryTab === "birth" ? " active" : "") + '" data-mtab="birth">愛子誕生</button>' +
        '<button type="button" class="tab-btn' + (memoryTab === "wedding" ? " active" : "") + '" data-mtab="wedding">道侶與冊封</button>' +
        '<button type="button" class="tab-btn' + (memoryTab === "milestone" ? " active" : "") + '" data-mtab="milestone">成長與傳承</button>' +
        '<button type="button" class="tab-btn' + (memoryTab === "chronicle" ? " active" : "") + '" data-mtab="chronicle">生平編年史</button>' +
        '<button type="button" class="tab-btn' + (memoryTab === "codex" ? " active" : "") + '" data-mtab="codex">九州靈物志 (' + codexSum.totalCollected + '/' + codexSum.maxCollectable + ')</button>' +
        '<button type="button" class="tab-btn' + (memoryTab === "gallery" ? " active" : "") + '" data-mtab="gallery">紅塵畫卷圖鑑 (' + galStats.collected + '/' + galStats.total + ')</button>' +
        '<button type="button" class="tab-btn' + (memoryTab === "achievements" ? " active" : "") + '" data-mtab="achievements">仙途成就 (' + unlockedCount + '/' + (app.ACHIEVEMENTS || []).length + ')</button>' +
        '<button type="button" class="tab-btn' + (memoryTab === "endings" ? " active" : "") + '" data-mtab="endings">輪迴結局圖鑑 (' + endingCount + '/' + (app.ENDINGS_CATALOG || []).length + ')</button>' +
      "</div>";

    var body = "";
    if (memoryTab === "codex") {
      var cxPct = Math.round((codexSum.totalCollected / Math.max(1, codexSum.maxCollectable)) * 100);
      var cxActive = codexSum.activeMilestone;
      var cxMsCards = (app.SPIRIT_CODEX_MILESTONES || []).map(function (ms) {
        var got = codexSum.totalCollected >= ms.need;
        return '<div class="ach-card' + (got ? " unlocked" : "") + '" style="border-left:3px solid ' + ms.color + ';">' +
          '<div class="stat-row"><strong style="color:' + (got ? ms.color : "var(--text-muted)") + ';">' + escHtml(ms.title) + '</strong><span class="abode-lv-badge">' + ms.need + ' 種</span></div>' +
          '<div class="muted" style="margin-top:4px;font-size:12px;">' + escHtml(ms.desc) + '</div>' +
        "</div>";
      }).join("");
      var renderCodexPills = function (items, ownedList) {
        return '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">' + items.map(function (it) {
          var has = ownedList.indexOf(it.id) !== -1;
          return '<span class="mini-pill" style="' + (has ? ("border-color:" + (it.color || "#f6df87") + ";color:" + (it.color || "#f6df87") + ";") : "opacity:0.45;") + '">' +
            (has ? ("已收錄 · " + escHtml(it.name)) : ("未收錄 · " + escHtml(it.name))) + "</span>";
        }).join("") + "</div>";
      };
      var spiritItems = Object.keys(app.ARTIFACT_SPIRITS || {}).map(function (k) { return app.ARTIFACT_SPIRITS[k]; });
      var setItems = Object.keys(app.ANCIENT_EQUIP_SETS || {}).map(function (k) {
        var s = app.ANCIENT_EQUIP_SETS[k];
        return { id: k, name: s.name, color: s.color || "#f6df87" };
      });
      body = '<div class="stat-card" style="margin-bottom:12px;border-left:3px solid #f6df87;">' +
        '<div class="stat-row"><strong class="accent-gold">九州靈物奇珍總錄 · 已收錄 ' + codexSum.totalCollected + ' / ' + codexSum.maxCollectable + '（' + cxPct + '%）</strong>' +
        '<span class="abode-lv-badge">' + (cxActive ? ("當前光環：" + escHtml(cxActive.title)) : "收錄滿 4 種點亮光環") + "</span></div>" +
        '<div class="bar-track" style="margin:8px 0;"><div class="bar-fill bar-gold" style="width:' + cxPct + '%"></div></div>' +
        '<div class="muted">' + (cxActive ? ("生效永久加成：" + escHtml(cxActive.desc)) : "廣泛收服天地異火、契約神獸、點化法寶器靈、集齊上古套裝與秘閣奇器即可自動啟用圖錄里程碑光環！") + "</div>" +
        "</div>" +
        '<div class="ach-grid" style="margin-bottom:12px;">' + cxMsCards + "</div>" +
        '<div class="profile-section"><h4>天地異火榜（' + codexSum.flamesOwned.length + '/' + codexSum.flameMax + '）</h4>' + renderCodexPills(app.HEAVENLY_FLAMES || [], codexSum.flamesOwned) + "</div>" +
        '<div class="profile-section"><h4>太古神獸錄（' + codexSum.beastsOwned.length + '/' + codexSum.beastMax + '）</h4>' + renderCodexPills(app.SPIRIT_BEASTS || [], codexSum.beastsOwned) + "</div>" +
        '<div class="profile-section"><h4>萬寶器靈譜（' + codexSum.spiritsOwned.length + '/' + codexSum.spiritMax + '）</h4>' + renderCodexPills(spiritItems, codexSum.spiritsOwned) + "</div>" +
        '<div class="profile-section"><h4>上古套裝錄（' + codexSum.setsOwned.length + '/' + codexSum.setMax + '）</h4>' + renderCodexPills(setItems, codexSum.setsOwned) + "</div>" +
        '<div class="profile-section"><h4>秘閣奇器譜（' + codexSum.intArtsOwned.length + '/' + codexSum.intMax + '）</h4>' + renderCodexPills(app.INTIMATE_ARTIFACTS || [], codexSum.intArtsOwned) + "</div>";
    } else if (memoryTab === "gallery") {
      var galPct = Math.round((galStats.collected / Math.max(1, galStats.total)) * 100);
      var galClaimed = w.galleryClaimed || {};
      var msHtml = '<div class="ach-grid" style="margin-bottom:12px;">' + (app.GALLERY_MILESTONES || []).map(function (ms) {
        var reached = galStats.collected >= ms.need;
        var done = !!galClaimed[ms.id];
        return '<div class="ach-card' + (reached ? " unlocked" : "") + '">' +
          '<div><div class="stat-row"><strong class="' + (reached ? "accent-gold" : "") + '">' + escHtml(ms.name) + '</strong><span class="muted">' + ms.need + ' 張</span></div>' +
          '<div class="muted" style="margin-top:4px;">獎勵：' + escHtml(ms.rewardText) + "</div></div>" +
          '<div class="item-card-actions">' +
            (done ? '<span class="accent-jade" style="font-size:12px;">已領取</span>' : (reached ? '<button type="button" class="btn btn-gold btn-sm" data-claim-gal="' + ms.id + '">領取獎勵</button>' : '<span class="muted" style="font-size:11px;">待收錄</span>')) +
          "</div></div>";
      }).join("") + "</div>";

      var youngTotal = (app.TODDLER_COUNT || 8) + (app.KID_COUNT || 8) + (app.YOUTH_PORTRAIT_COUNT || 12);
      var immTotal = app.IMMORTAL_PORTRAIT_COUNT || 8;
      var ancTotal = app.ANCESTOR_PORTRAIT_COUNT || 6;
      var prodTotal = app.PRODIGY_PORTRAIT_COUNT || 6;
      var seenCgMap = w.seenStoryCgs || {};
      var storyCgs = app.STORY_CG_CATALOG || [];
      var seenCgCnt = storyCgs.filter(function (cg) { return !!seenCgMap[cg.id]; }).length;
      var catButtons = [
        { id: "all", label: "全部 (" + galStats.total + ")" },
        { id: "story_cg", label: "劇情 CG (" + seenCgCnt + "/" + storyCgs.length + ")" },
        { id: "protag", label: "本世主角 (1)" },
        { id: "ancestor", label: "太上老祖 (" + ancTotal + ")" },
        { id: "prodigy", label: "天命聖子 (" + prodTotal + ")" },
        { id: "immortal", label: "仙界仙君 (" + immTotal + ")" },
        { id: "pchild", label: "愛子專屬 (" + (app.PROTAG_CHILD_COUNT || 10) + ")" },
        { id: "young", label: "幼童少年 (" + youngTotal + ")" },
        { id: "spirit", label: "靈伴 (3)" },
        { id: "beasts", label: "山海靈獸 (6)" },
        { id: "scenes", label: "九州畫卷 (" + Object.keys(app.SCENE_BANNERS || {}).length + ")" }
      ].concat(app.SECT_LIST.map(function (fid) {
        var fKeys = app.getSectPortraitKeys ? app.getSectPortraitKeys(fid) : [];
        return { id: "sect_" + fid, label: app.SECTS[fid].name + " (" + fKeys.length + ")" };
      }));

      var catBar = '<div class="filter-chips-row">' + catButtons.map(function (c) {
        return '<button type="button" class="filter-chip' + (galleryCat === c.id ? " active" : "") + '" data-gal-cat="' + c.id + '">' + escHtml(c.label) + "</button>";
      }).join("") + "</div>";

      var allEntries = [];
      var curProtagKeyG = (w.protagonist && w.protagonist.portraitKey) || "protag_1";
      var curProtagItemG = (app.PROTAG_PORTRAITS || []).find(function (pi) { return pi.id === curProtagKeyG; });
      allEntries.push({ key: curProtagKeyG, cat: "protag", label: (w.protagonist ? w.protagonist.name : "主角") + " · " + ((curProtagItemG && curProtagItemG.name) || "定妝立繪") });
      for (var ani = 1; ani <= ancTotal; ani++) {
        var ancItem = app.ANCESTOR_PORTRAITS && app.ANCESTOR_PORTRAITS[ani - 1];
        allEntries.push({ key: "ancestor_" + ani, cat: "ancestor", label: (ancItem && ancItem.name) || ("太上老祖 #" + ani) });
      }
      for (var pri = 1; pri <= prodTotal; pri++) {
        var prItem = app.PRODIGY_PORTRAITS && app.PRODIGY_PORTRAITS[pri - 1];
        allEntries.push({ key: "prodigy_" + pri, cat: "prodigy", label: (prItem && prItem.name) || ("天命聖子 #" + pri) });
      }
      for (var pc = 1; pc <= app.PROTAG_CHILD_COUNT; pc++) allEntries.push({ key: "pchild_" + pc, cat: "pchild", label: "愛子專屬 #" + pc });
      ["spirit_sword", "spirit_dragon", "spirit_phoenix"].forEach(function (sk, si) {
        allEntries.push({ key: sk, cat: "spirit", label: ["本命劍靈", "蒼龍龍君", "赤鳳鳳君"][si] });
      });
      for (var imi = 1; imi <= immTotal; imi++) {
        var immItem = app.IMMORTAL_PORTRAITS && app.IMMORTAL_PORTRAITS[imi - 1];
        allEntries.push({ key: "immortal_" + imi, cat: "immortal", label: (immItem && immItem.name) || ("上界仙君 #" + imi) });
      }
      for (var td = 1; td <= app.TODDLER_COUNT; td++) allEntries.push({ key: "toddler_" + td, cat: "young", label: "幼兒 #" + td });
      for (var kd = 1; kd <= app.KID_COUNT; kd++) allEntries.push({ key: "kid_" + kd, cat: "young", label: "小童 #" + kd });
      allEntries.push({ key: "youth_disciple", cat: "young", label: "少年初入" });
      for (var yt = 1; yt <= (app.YOUTH_PORTRAIT_COUNT - 1); yt++) allEntries.push({ key: "youth_" + yt, cat: "young", label: "少年 #" + yt });
      for (var si2 = 0; si2 < app.SECT_LIST.length; si2++) {
        var fid2 = app.SECT_LIST[si2];
        var sKeys = app.getSectPortraitKeys ? app.getSectPortraitKeys(fid2) : [];
        for (var sn = 0; sn < sKeys.length; sn++) {
          allEntries.push({ key: sKeys[sn], cat: "sect_" + fid2, label: app.SECTS[fid2].name + " #" + (sn + 1) });
        }
      }

      var visEntries = allEntries.filter(function (e) { return galleryCat === "all" || e.cat === galleryCat; });
      var gridHtml = "";
      if (galleryCat === "story_cg") {
        gridHtml = '<div class="stat-card" style="margin-bottom:10px;"><div class="stat-row"><strong class="accent-gold">修仙大道原創劇情 CG 畫卷（點擊全螢幕高清鑑賞並點亮成就）</strong><span>已閱 ' + seenCgCnt + ' / ' + storyCgs.length + '</span></div>' +
          '<div class="muted" style="margin-top:4px;">收錄全部 ' + storyCgs.length + ' 張原創修仙水墨劇情 CG——從九霄渡劫、大限孤燈、暗林算計，到執法堂問審、藏經閣掃地老祖、地火開爐、太上老祖破關、萬魂魔陣與十宗仙盟共探太古！</div></div>' +
          '<div class="abode-grid">' + storyCgs.map(function (cg) {
            var seen = !!seenCgMap[cg.id];
            return '<div class="abode-card" style="padding:10px;cursor:pointer;border-color:' + (seen ? "var(--border-gold-strong)" : "var(--border-subtle)") + ';" data-gal-zoom="' + escHtml(cg.src) + '" data-gal-name="' + escHtml(cg.name) + '" data-gal-meta="' + escHtml(cg.caption || "") + '" data-cg-key="' + escHtml(cg.id) + '">' +
              '<img src="' + cg.src + '" loading="lazy" alt="' + escHtml(cg.name) + '" style="width:100%;height:140px;object-fit:cover;border-radius:6px;" />' +
              '<div class="stat-row" style="margin-top:8px;"><strong class="accent-gold" style="font-size:13.5px;">' + escHtml(cg.name) + '</strong><span class="abode-lv-badge">' + (seen ? "已點亮" : "點擊鑑賞") + '</span></div>' +
              '<div class="muted" style="margin-top:4px;font-size:12px;line-height:1.5;">' + escHtml(cg.caption || "") + "</div>" +
            "</div>";
          }).join("") + "</div>";
      } else if (galleryCat === "beasts") {
        var ownedBMap = (w.spiritBeasts && w.spiritBeasts.owned) || {};
        gridHtml = '<div class="gallery-grid">' + (app.SPIRIT_BEASTS || []).map(function (b) {
          var bSrc = (app.BEAST_PORTRAITS && app.BEAST_PORTRAITS[b.portraitKey]) || "";
          var bOwn = !!ownedBMap[b.id];
          return '<div class="gallery-item unlocked" data-gal-zoom="' + escHtml(bSrc) + '" data-gal-name="' + escHtml(b.name) + '">' +
            '<img src="' + bSrc + '" loading="lazy" alt="' + escHtml(b.name) + '" />' +
            '<div class="gallery-caption">' + escHtml(b.name) + (bOwn ? "（已契約）" : "") + "</div>" +
          "</div>";
        }).join("") + "</div>";
      } else if (galleryCat === "scenes") {
        var bgWallList = (app.AMBIENT_BACKGROUNDS || []).filter(function (b) { return !!b.src && b.id !== "demon"; });
        var bgWallHtml = bgWallList.length > 0
          ? '<div class="stat-card" style="margin-bottom:10px;"><strong class="accent-gold">全螢幕水墨情境背景（可於「設定」切換或隨境自動變換）</strong>' +
              '<div class="abode-grid" style="margin-top:8px;">' + bgWallList.map(function (bw) {
                return '<div class="abode-card" style="padding:8px;cursor:pointer;" data-gal-zoom="' + escHtml(bw.src) + '" data-gal-name="情境背景 · ' + escHtml(bw.name) + '">' +
                  '<img src="' + bw.src + '" loading="lazy" alt="' + escHtml(bw.name) + '" style="width:100%;height:110px;object-fit:cover;border-radius:6px;" />' +
                  '<div style="margin-top:6px;text-align:center;"><strong class="accent-gold" style="font-size:13px;">' + escHtml(bw.name) + '</strong></div>' +
                '</div>';
              }).join("") + '</div></div>'
          : "";
        gridHtml = bgWallHtml + '<div class="abode-grid">' + Object.keys(app.SCENE_BANNERS || {}).map(function (sk) {
          var sb = app.SCENE_BANNERS[sk];
          var sbName = sb.name || sk;
          return '<div class="abode-card" style="padding:8px;cursor:pointer;" data-gal-zoom="' + escHtml(sb.src) + '" data-gal-name="' + escHtml(sbName) + '">' +
            '<img src="' + sb.src + '" loading="lazy" alt="' + escHtml(sbName) + '" style="width:100%;height:110px;object-fit:cover;border-radius:6px;" />' +
            '<div style="margin-top:6px;text-align:center;"><strong class="accent-gold" style="font-size:13px;">' + escHtml(sbName) + "</strong></div>" +
          "</div>";
        }).join("") + "</div>";
      } else {
        gridHtml = '<div class="gallery-grid">' + visEntries.map(function (e) {
          var isUn = !!galStats.seen[e.key];
          var src = app.PORTRAIT_MAP[e.key] || "";
          return '<div class="gallery-item ' + (isUn ? "unlocked" : "locked") + '"' + (isUn ? (' data-gal-zoom="' + escHtml(src) + '" data-gal-name="' + escHtml(e.label) + '"') : "") + '>' +
            '<img src="' + src + '" loading="lazy" alt="' + escHtml(e.label) + '" />' +
            '<div class="gallery-caption">' + (isUn ? escHtml(e.label) : "待結緣解鎖") + "</div>" +
          "</div>";
        }).join("") + "</div>";
      }

      body =
        '<div style="margin-bottom:8px;"><div class="stat-row"><span>已收錄紅塵畫卷：<strong>' + galStats.collected + ' / ' + galStats.total + '</strong>（跨輪迴永久保存）</span><span class="accent-gold">' + galPct + '%</span></div>' +
        '<div class="bar-track" style="margin-top:5px;"><div class="bar-fill bar-gold" style="width:' + galPct + '%"></div></div></div>' +
        msHtml + catBar + gridHtml;
    } else if (memoryTab === "endings") {
      E.evaluateAndUnlockEndings();
      unlockedEndings = E.getUnlockedEndings();
      var tState = E.getReincarnationTalentState ? E.getReincarnationTalentState() : { alloc: {}, totalPoints: 2, spentPoints: 0, availablePoints: 2 };
      var talentTreeHtml = '<div class="profile-section" style="margin-top:0;margin-bottom:14px;border-top:none;padding-top:0;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
          '<div><h4 style="margin:0;">多周目輪迴道果天賦樹（跨存檔永久生效 · 免費隨時洗點）</h4>' +
            '<div class="muted" style="font-size:12px;margin-top:2px;">每解鎖 1 個結局 +2 點 · 每解鎖 1 項手札成就 +1 點 · 當前可用道果點：<strong class="accent-gold">' + tState.availablePoints + '</strong> / ' + tState.totalPoints + "</div></div>" +
          '<button type="button" id="btn-talent-reset" class="btn btn-outline btn-sm"' + (tState.spentPoints <= 0 ? " disabled" : "") + '>免費洗點重配</button>' +
        "</div>" +
        '<div class="abode-grid">' + (app.REINCARNATION_TALENTS || []).map(function (t) {
          var lv = (tState.alloc && tState.alloc[t.id]) || 0;
          var canAdd = lv < t.maxLv && tState.availablePoints >= 1;
          return '<div class="abode-card" style="border-left:3px solid ' + t.color + ';">' +
            '<div><div class="stat-row"><strong style="color:' + t.color + ';">' + escHtml(t.name) + '</strong><span class="abode-lv-badge">Lv.' + lv + "/" + t.maxLv + "</span></div>" +
            '<div class="item-card-desc" style="margin-top:5px;">' + escHtml(t.desc) + "</div></div>" +
            '<div class="item-card-actions">' +
              (lv < t.maxLv
                ? '<button type="button" class="btn btn-gold btn-sm" data-talent-add="' + t.id + '"' + (!canAdd ? " disabled" : "") + '>投入 1 點道果升級</button>'
                : '<span class="accent-jade" style="font-size:12px;">已點滿極境</span>') +
            "</div></div>";
        }).join("") + "</div></div>";
      body = talentTreeHtml + '<div class="muted" style="margin-bottom:10px;">達成修仙界各大里程碑結局後將永久刻入本機輪迴傳承，開啟任何新輪迴皆自動生效所有已解鎖加成！</div>' +
        '<div class="ach-grid">' + (app.ENDINGS_CATALOG || []).map(function (ed) {
          var st = unlockedEndings[ed.id];
          return '<div class="ach-card' + (st ? " unlocked" : "") + '">' +
            '<div>' +
              '<div class="stat-row"><strong class="' + (st ? "accent-gold" : "") + '">' + escHtml(ed.name) + '</strong>' +
                '<span class="muted">' + (st ? ("達成：" + escHtml(st.protagName)) : "未達成") + "</span></div>" +
              '<div class="item-card-desc" style="margin-top:5px;">條件：' + escHtml(ed.condDesc) + "</div>" +
              '<div class="accent-jade" style="font-size:12px;margin-top:6px;">' + escHtml(ed.legacyDesc) + "</div>" +
            "</div>" +
          "</div>";
        }).join("") + "</div>";
    } else if (memoryTab === "chronicle") {
      var tlGroups = E.getChronicleTimeline ? E.getChronicleTimeline(w) : [];
      var stele = E.getLifeChronicleSummary ? E.getLifeChronicleSummary(w) : null;
      var steleHtml = stele ? (
        '<div class="stat-card" id="life-stele-card" style="margin-bottom:12px;border-left:4px solid ' + stele.rankColor + ';">' +
          '<div class="stat-row" style="flex-wrap:wrap;gap:8px;">' +
            '<div><strong style="font-size:16px;color:' + stele.rankColor + ';">此生仙途碑記 · 道果總評【' + escHtml(stele.rankTitle) + '】</strong>' +
              ' <span class="abode-lv-badge">綜合道果 ' + stele.score + ' 分</span></div>' +
            '<span class="muted">第 ' + stele.generation + ' 代 · ' + escHtml(stele.realmText) + ' · ' + escHtml(stele.ageText) + '</span>' +
          '</div>' +
          '<div class="item-card-desc" style="margin-top:6px;font-style:italic;">「' + escHtml(stele.epitaph) + '」</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;font-size:12.5px;">' +
            '<span class="mini-pill">仙途成就 ' + stele.achUnlocked + '/' + stele.achTotal + '</span>' +
            '<span class="mini-pill">紅塵道果 ' + stele.mortalDaoFruits + '/5 層</span>' +
            '<span class="mini-pill">太古殘識 ' + stele.ancientSoulSeals + '/3 層</span>' +
            '<span class="mini-pill">天地異火 ' + stele.flamesCnt + ' 朵</span>' +
            '<span class="mini-pill">道侶側君 ' + stele.spousesCnt + ' 位</span>' +
            '<span class="mini-pill">親生子嗣 ' + stele.childrenCnt + ' 位</span>' +
            '<span class="mini-pill">論道摘魁 ' + stele.debateWins + ' 次</span>' +
            '<span class="mini-pill">家訓：' + escHtml(stele.doctrineName) + '</span>' +
            '<span class="mini-pill">自創絕學：' + escHtml(stele.customArtName) + '</span>' +
          '</div>' +
        '</div>'
      ) : "";
      body = steleHtml +
        '<div class="bulk-qol-bar" style="margin-bottom:12px;">' +
          '<span class="muted">按修煉年份編排主角重要人生里程碑，支援一鍵匯出為章回體離線《浮生仙途傳記》TXT。</span>' +
          '<button type="button" id="btn-export-bio" class="btn btn-gold btn-sm">匯出《浮生仙途傳記》(.txt)</button>' +
        "</div>" +
        (tlGroups.length === 0
          ? '<div class="empty-state">尚無編年史事件紀錄，隨著破境、拜師、結緣與傳承將自動按年份收錄。</div>'
          : tlGroups.map(function (grp) {
              return '<div class="profile-section" style="margin-top:8px;">' +
                '<h4>第 ' + grp.year + ' 年（共 ' + grp.items.length + ' 樁大事）</h4>' +
                '<div style="display:flex;flex-direction:column;gap:8px;">' +
                  grp.items.map(function (it) {
                    return '<div class="log-entry hl-gold" style="cursor:pointer;" data-open-memory="' + it.memId + '">' +
                      '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">' +
                        '<strong>' + escHtml(it.title) + '</strong>' +
                        '<span class="log-date">' + escHtml(it.date) + "</span>" +
                      "</div>" +
                      (it.summary ? '<div class="muted" style="margin-top:4px;">' + escHtml(it.summary.slice(0, 120)) + (it.summary.length > 120 ? "……" : "") + "</div>" : "") +
                    "</div>";
                  }).join("") +
                "</div></div>";
            }).join(""));
    } else if (memoryTab === "achievements") {
      E.checkAchievements();
      achs = w.achievements || {};
      body = '<div class="muted" style="margin-bottom:10px;">完成修仙界情緣與修煉里程碑即可解鎖成就並領取獎勵（陽氣、靈石、珍稀丹藥）。</div>' +
        '<div class="ach-grid">' + (app.ACHIEVEMENTS || []).map(function (a) {
          var st = achs[a.id];
          return '<div class="ach-card' + (st ? " unlocked" : "") + '">' +
            '<div>' +
              '<div class="stat-row"><strong class="' + (st ? "accent-gold" : "") + '">' + escHtml(a.name) + '</strong>' +
                '<span class="muted">' + (st ? escHtml(st.unlockedAt) : "未達成") + "</span></div>" +
              '<div class="item-card-desc" style="margin-top:4px;">' + escHtml(a.desc) + "</div>" +
              '<div class="muted" style="margin-top:4px;">獎勵：' + escHtml(a.rewardText) + "</div>" +
            "</div>" +
            '<div class="item-card-actions">' +
              (st ? (st.claimed ? '<span class="accent-jade" style="font-size:12px;">已領取</span>' : '<button type="button" class="btn btn-gold btn-sm" data-claim-ach="' + a.id + '">領取獎勵</button>') : '<span class="muted" style="font-size:11px;">待解鎖</span>') +
            "</div>" +
          "</div>";
        }).join("") + "</div>";
    } else {
      var qMem = (memorySearchQ || "").trim().toLowerCase();
      var memPersonSet = {};
      var memPeople = [];
      mems.forEach(function (m) {
        (m.personIds || []).forEach(function (pid) {
          if (pid === 0 || memPersonSet[pid]) return;
          var mp = E.getPerson(pid);
          if (mp) { memPersonSet[pid] = true; memPeople.push(mp); }
        });
      });
      var memPersonOpts = '<option value="0">全部人物專集 (' + mems.length + ')</option>' + memPeople.map(function (mp) {
        var cnt = mems.filter(function (m) { return (m.personIds || []).indexOf(mp.id) !== -1; }).length;
        return '<option value="' + mp.id + '"' + (memoryPersonId === mp.id ? " selected" : "") + ">" + escHtml(mp.name) + " (" + cnt + "篇)</option>";
      }).join("");
      var bmCounts = {};
      mems.forEach(function (m) {
        if (m.bookmarkTag) bmCounts[m.bookmarkTag] = (bmCounts[m.bookmarkTag] || 0) + 1;
      });
      var bmKeys = Object.keys(bmCounts);
      var filtered = mems.filter(function (m) {
        if (memoryTab === "starred" && !m.starred) return false;
        if (memoryTab !== "all" && memoryTab !== "starred" && m.type !== memoryTab) return false;
        if (memoryPersonId > 0 && (m.personIds || []).indexOf(memoryPersonId) === -1) return false;
        if (memoryBookmarkFilter && (m.bookmarkTag || "") !== memoryBookmarkFilter) return false;
        if (qMem) {
          var hay = ((m.title || "") + " " + (m.subtitle || "") + " " + (m.bookmarkTag || "") + " " + ((m.tags || []).join(" ")) + " " + ((m.paragraphs || [])[0] || "")).toLowerCase();
          if (hay.indexOf(qMem) === -1) return false;
        }
        return true;
      });
      var bmFilterBar = '<div class="filter-chips-row" style="margin-bottom:8px;">' +
        '<button type="button" class="filter-chip' + (!memoryBookmarkFilter ? " active" : "") + '" data-bm-filter="">全部書籤</button>' +
        bmKeys.map(function (bk) {
          return '<button type="button" class="filter-chip' + (memoryBookmarkFilter === bk ? " active" : "") + '" data-bm-filter="' + escHtml(bk) + '">書籤 · ' + escHtml(bk) + " (" + bmCounts[bk] + ")</button>";
        }).join("") +
      "</div>";
      var expBar = '<div class="mem-search-bar">' +
        '<input type="text" id="mem-search-inp" placeholder="搜尋記憶標題、人物姓名、書籤或體位玩法標籤……" value="' + escHtml(memorySearchQ) + '" />' +
        '<select id="mem-person-sel" style="width:auto;max-width:200px;">' + memPersonOpts + "</select>" +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-gold btn-sm" id="btn-export-novel-html">匯出整世離線小說電子書 (.html)</button>' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-export-novel-txt">匯出整世章回小說 (.txt)</button>' +
          (mems.length > 0 ? '<button type="button" class="btn btn-ghost btn-sm" id="btn-export-all-mem">僅匯出記憶冊 (.txt)</button>' : "") +
        "</div>" +
      "</div>" + (bmKeys.length ? bmFilterBar : "");
      body = expBar + (filtered.length === 0
        ? '<div class="empty-state">尚無符合條件的情緣記憶。經歷親密雙修、初破處子之身、道侶大典或誕子後將自動珍藏於此。</div>'
        : '<div class="memory-list">' + filtered.map(function (m) {
            var mTagsHtml = (m.tags && m.tags.length)
              ? '<div class="mem-tags-row">' + m.tags.slice(0, 6).map(function (tg) { return '<span class="mem-tag-pill">' + escHtml(tg) + "</span>"; }).join("") + "</div>"
              : "";
            var bmBadge = m.bookmarkTag ? (' <span class="rel-pill rel-pill-const">書籤 · ' + escHtml(m.bookmarkTag) + "</span>") : "";
            return '<div class="memory-card" data-open-memory="' + m.id + '">' +
              '<div class="stat-row">' +
                '<div><strong class="accent-gold">' + escHtml(m.title) + '</strong>' + bmBadge + "</div>" +
                '<div style="display:flex;align-items:center;gap:8px;">' +
                  '<button type="button" class="mem-star-btn' + (m.starred ? " starred" : "") + '" data-star-mem="' + m.id + '">' + (m.starred ? "已星標珍藏" : "加入星標") + "</button>" +
                  '<span class="muted">' + escHtml(m.date) + "</span>" +
                "</div>" +
              "</div>" +
              '<div class="sub-line" style="margin-top:4px;">' + escHtml(m.subtitle) + "</div>" +
              mTagsHtml +
              '<div class="muted" style="margin-top:6px;">' + escHtml((m.paragraphs[0] || "").slice(0, 70)) + "……</div>" +
            "</div>";
          }).join("") + "</div>");
    }

    openSheet("情緣記憶冊與成就手札", tabs + body, "memories");
    if ($("btn-export-novel-txt")) {
      $("btn-export-novel-txt").addEventListener("click", function () {
        var novel = E.buildFullNovelExport("txt");
        downloadTextFile("修煉手札全傳_" + w.protagonist.name + "_第" + w.year + "年.txt", novel);
        showToast("已匯出整世修仙章回小說 (.txt)！");
      });
    }
    if ($("btn-export-novel-html")) {
      $("btn-export-novel-html").addEventListener("click", function () {
        var novelHtml = E.buildFullNovelExport("html");
        var blob = new Blob([novelHtml], { type: "text/html;charset=utf-8" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "修煉手札全傳_" + w.protagonist.name + "_第" + w.year + "年.html";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast("已匯出精美離線古風電子書 (.html)！");
      });
    }
    if ($("btn-export-all-mem")) {
      $("btn-export-all-mem").addEventListener("click", function () {
        var txt = mems.map(function (m) {
          return "【" + m.title + "】(" + m.date + ")\n" + m.subtitle + "\n\n" + (m.paragraphs || []).join("\n\n") + "\n\n" + (m.results || []).join("\n") + "\n\n====================================\n";
        }).join("\n");
        downloadTextFile("修煉手札_情緣記憶冊_" + w.protagonist.name + ".txt", txt);
        showToast("已匯出整本情緣記憶冊 (.txt)！");
      });
    }
  }

  function openMemoryDetail(memId) {
    var w = E.world;
    var mem = (w.memories || []).find(function (m) { return m.id === memId; });
    if (!mem) return;
    var sz = (w.config && w.config.storyFontSize) || "md";
    var rthM = (w.config && w.config.readingTheme) || "dark";
    var totalChars = (mem.paragraphs || []).join("").length;
    var memTagsDet = (mem.tags && mem.tags.length)
      ? '<div class="mem-tags-row" style="margin-bottom:8px;">' + mem.tags.map(function (tg) { return '<span class="mem-tag-pill">' + escHtml(tg) + "</span>"; }).join("") + "</div>"
      : "";
    var memBannerObj = (mem.bannerKey && app.SCENE_BANNERS && app.SCENE_BANNERS[mem.bannerKey])
      ? app.SCENE_BANNERS[mem.bannerKey]
      : (app.SCENE_BANNERS ? app.SCENE_BANNERS.boudoir : null);
    var bmPresets = (E.MEMORY_BOOKMARK_PRESETS || ["初夜名場面", "摯愛獨寵", "多人盛宴", "師門高甜", "修羅張力"]);
    var bmBarHtml = '<div class="stat-card" style="margin-bottom:8px;padding:8px 10px;">' +
      '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
        '<span class="muted">自訂書籤分類' + (mem.bookmarkTag ? ('（當前：<strong class="accent-gold">' + escHtml(mem.bookmarkTag) + "</strong>）") : "（未分類）") + '：</span>' +
        bmPresets.map(function (pr) {
          return '<button type="button" class="filter-chip' + (mem.bookmarkTag === pr ? " active" : "") + '" data-bm-set="' + mem.id + ":" + escHtml(pr) + '">' + escHtml(pr) + "</button>";
        }).join("") +
        (mem.bookmarkTag ? ('<button type="button" class="filter-chip" data-bm-set="' + mem.id + ':">清除書籤</button>') : "") +
      "</div>" +
      '<div style="display:flex;gap:6px;margin-top:6px;align-items:center;flex-wrap:wrap;">' +
        '<input type="text" id="inp-mem-bm" maxlength="12" placeholder="輸入自訂書籤名稱（最多 12 字）……" value="' + escHtml(mem.bookmarkTag || "") + '" style="flex:1;min-width:160px;max-width:260px;" />' +
        '<button type="button" class="btn btn-outline btn-sm" id="btn-mem-bm-save">套用自訂書籤</button>' +
      "</div>" +
    "</div>";
    var html =
      renderSceneBannerHtml(memBannerObj, mem.date) +
      '<div style="margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '<span class="muted">' + escHtml(mem.date) + " · " + escHtml(mem.subtitle) + "</span>" +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<button type="button" class="mem-star-btn' + (mem.starred ? " starred" : "") + '" data-star-mem="' + mem.id + '">' + (mem.starred ? "已星標珍藏" : "加入星標") + "</button>" +
          '<button type="button" class="btn btn-gold btn-sm" id="btn-export-one-mem">匯出此篇 (.txt)</button>' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-back-memories">返回記憶冊</button>' +
        "</div>" +
      "</div>" +
      bmBarHtml +
      memTagsDet +
      renderStoryFontBarHtml(totalChars) +
      '<div class="story-scroll story-font-' + sz + (rthM === "parchment" ? " theme-parchment" : "") + '">' +
        mem.paragraphs.map(function (para) { return "<p>" + escHtml(para) + "</p>"; }).join("") +
      "</div>" +
      (mem.results && mem.results.length ? '<div class="story-results">' + mem.results.map(function (r) { return "<div>" + escHtml(r) + "</div>"; }).join("") + "</div>" : "");
    openSheet(mem.title, html, "memoryDetail", memId);
    $("btn-back-memories").addEventListener("click", openMemoriesModal);
    $("btn-export-one-mem").addEventListener("click", function () {
      var txt = mem.title + "\n" + mem.date + " · " + mem.subtitle + "\n\n" + (mem.paragraphs || []).join("\n\n") + "\n\n" + (mem.results || []).join("\n");
      downloadTextFile("修煉手札_" + mem.title.replace(/[\\/:*?"<>|]/g, "_") + ".txt", txt);
      showToast("已匯出此篇劇情 (.txt)！");
    });
  }

  function openSaveSlotsModal(fromStartScreen) {
    var slots = E.listSaveSlots();
    var canSaveHere = !fromStartScreen && !!E.world;
    var firstEmpty = slots.find(function (s) { return !s.meta; });
    var quickBar = canSaveHere
      ? '<div class="bulk-qol-bar" style="margin-bottom:10px;">' +
          '<span class="muted">渡劫、轉宗或世代繼承前，建議保留獨立手動存檔槽以利回溯。</span>' +
          '<button type="button" id="btn-quick-save-empty" class="btn btn-gold btn-sm">' + (firstEmpty ? ("一鍵留檔至空槽 " + firstEmpty.slot) : ("快速覆寫當前槽 " + (E.world.activeSlot || 1))) + "</button>" +
        "</div>"
      : "";
    var html = '<div class="muted" style="margin-bottom:10px;">共提供 ' + app.MAX_SAVE_SLOTS + ' 個獨立離線存檔槽，可為每個槽位添加自訂備註（如「元嬰渡劫前」「散修路線」）。</div>' +
      quickBar +
      '<div class="save-slot-list">' + slots.map(function (s) {
        var meta = s.meta;
        var isCurrent = canSaveHere && E.world.activeSlot === s.slot;
        if (!meta) {
          return '<div class="save-slot-card">' +
            '<div class="save-slot-left"><div><strong>存檔槽 ' + s.slot + '</strong> <span class="muted">（空槽位）</span></div></div>' +
            '<div class="save-slot-actions">' +
              (canSaveHere ? '<button type="button" class="btn btn-gold btn-sm" data-slot-save="' + s.slot + '">存入此槽</button>' : '<span class="muted">無資料</span>') +
            "</div></div>";
        }
        var pSrc = app.PORTRAIT_MAP[meta.portraitKey] || app.PORTRAIT_MAP.sect_0_1;
        var genTxt = meta.generation && meta.generation > 1 ? ("第 " + meta.generation + " 代 · ") : "";
        var sectTxt = meta.sectName ? (escHtml(meta.sectName) + " · ") : "";
        var discTxt = meta.discipleCount ? (" · 弟子 " + meta.discipleCount + " 人") : "";
        return '<div class="save-slot-card" style="' + (isCurrent ? "border-color:var(--gold-bright);" : "") + '">' +
          '<div class="save-slot-left">' +
            '<img src="' + pSrc + '" alt="" />' +
            '<div style="flex:1;min-width:0;">' +
              '<div class="npc-name-row"><strong>槽 ' + s.slot + ' · ' + escHtml(meta.name) + "</strong> " + roleBadgeHtml(meta.role) +
                (isCurrent ? ' <span class="rel-pill">當前使用</span>' : "") +
                (meta.slotNote ? ' <span class="memo-pill">' + escHtml(meta.slotNote) + "</span>" : "") +
                (meta.pregnant ? ' <span class="rel-pill rel-pill-preg">有孕</span>' : "") +
              "</div>" +
              '<div class="npc-sub">' + genTxt + sectTxt + '第 ' + meta.reincarnation + ' 世 · 第 ' + meta.year + ' 年 · ' + escHtml(meta.realm) + ' · 子嗣 ' + meta.childrenCount + ' 人' + discTxt + "</div>" +
              '<div class="muted">存檔時間：' + escHtml(meta.savedAt) + "</div>" +
              '<div style="display:flex;gap:6px;margin-top:6px;align-items:center;">' +
                '<input type="text" id="inp-slot-note-' + s.slot + '" maxlength="18" placeholder="自訂槽位備註（如：渡劫前留檔）" value="' + escHtml(meta.slotNote || "") + '" style="flex:1;min-width:130px;padding:3px 7px;font-size:12px;" />' +
                '<button type="button" class="btn btn-outline btn-xs" data-slot-note="' + s.slot + ":" + (fromStartScreen ? "1" : "0") + '">儲存備註</button>' +
              "</div>" +
            "</div>" +
          "</div>" +
          '<div class="save-slot-actions">' +
            (canSaveHere ? '<button type="button" class="btn btn-outline btn-sm" data-slot-save="' + s.slot + '">覆寫</button>' : "") +
            '<button type="button" class="btn btn-gold btn-sm" data-slot-load="' + s.slot + ":" + (fromStartScreen ? "1" : "0") + '">讀取</button>' +
            '<button type="button" class="btn btn-danger btn-sm" data-slot-del="' + s.slot + ":" + (fromStartScreen ? "1" : "0") + '">刪除</button>' +
          "</div>" +
        "</div>";
      }).join("") + "</div>";

    openSheet("離線多槽位存檔管理", html, "saveSlots", fromStartScreen);
  }

  // --- 7c. v9 Interactive Modals: Kyushu World Map, Monthly Gazette, 3-Round Tactical Duel, Live Auction ---

  function openWorldMapModal() {
    var w = E.world;
    var protag = w.protagonist;
    var curLoc = protag.locFami || 0;
    if (!app.SECTS[selectedMapSect]) selectedMapSect = curLoc;
    var allAlive = E.getAllPersons().filter(function (x) { return !x.isProtagonist && x.live && !x.fly; });
    var coords = app.SECT_MAP_COORDS || {};

    // SVG diplomacy lines connecting sect coordinates
    var dipLinesSvg = (w.sectDiplomacy || []).map(function (d) {
      var cA = coords[d.sectA], cB = coords[d.sectB];
      if (!cA || !cB) return "";
      var stroke = d.type === "alliance" ? "#68d391" : (d.type === "conflict" ? "#fc8181" : "#f6df87");
      var dash = d.type === "conflict" ? ' stroke-dasharray="5,4"' : (d.type === "trade" ? ' stroke-dasharray="2,3"' : "");
      return '<line x1="' + cA.x + '%" y1="' + cA.y + '%" x2="' + cB.x + '%" y2="' + cB.y + '%" stroke="' + stroke + '" stroke-width="2" stroke-opacity="0.65"' + dash + " />";
    }).join("");

    var mapSectIds = app.SECT_LIST.slice();
    if (w.customSectName && app.SECTS[100]) mapSectIds.push(100);
    var nodesHtml = mapSectIds.map(function (fid) {
      var c = coords[fid] || { x: 50, y: 50 };
      var s = app.SECTS[fid];
      var here = curLoc === fid;
      var sel = selectedMapSect === fid;
      var residents = allAlive.filter(function (x) { return E.getPersonLocation(x, w) === fid; });
      var knownHere = residents.filter(function (x) { return x.known; }).length;
      return '<button type="button" class="map-sect-node' + (here ? " is-here" : "") + (sel ? " active" : "") + '" style="left:' + c.x + '%;top:' + c.y + '%;" data-map-sect="' + fid + '">' +
        '<span class="map-node-name" style="color:' + s.accent + '">' + escHtml(s.name) + "</span>" +
        '<span class="map-node-sub">駐 ' + residents.length + " · 熟 " + knownHere + "</span>" +
        (here ? '<span class="map-here-tag">身處此地</span>' : "") +
      "</button>";
    }).join("");

    var selSect = app.SECTS[selectedMapSect];
    var selCoord = coords[selectedMapSect] || { region: selSect.name, landmark: "", specialties: [] };
    var localKnown = allAlive.filter(function (x) { return x.known && E.getPersonLocation(x, w) === selectedMapSect; })
      .sort(function (a, b) { return b.love - a.love; });
    var isHereNow = curLoc === selectedMapSect;

    var specCards = (selCoord.specialties || []).map(function (sp, idx) {
      var baseP = 800, nm = "";
      if (sp.cat === "dan") { baseP = app.DANS[sp.idx].price; nm = app.DANS[sp.idx].name; }
      else if (sp.cat === "herb") { baseP = app.HERBS[sp.idx].price; nm = app.HERBS[sp.idx].name; }
      else if (sp.cat === "ore") { baseP = app.ORES[sp.idx].price; nm = app.ORES[sp.idx].name; }
      else { baseP = 800; nm = "當地高階盲拍法寶"; }
      var discP = E.getLocalSpecialtyPrice ? E.getLocalSpecialtyPrice(sp, w) : Math.max(10, Math.round(E.getShopPrice(baseP) * (sp.disc || 0.85)));
      return '<div class="item-card">' +
        '<div class="item-card-top"><strong>' + escHtml(nm) + '</strong><span class="accent-jade">特產折價</span></div>' +
        '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" data-buy-spec="' + selectedMapSect + ":" + idx + '"' + (!isHereNow ? " disabled" : "") + '>' + (isHereNow ? ("特惠購入 (" + discP + "靈石)") : "須親臨購買 (" + discP + "靈石)") + "</button></div>" +
      "</div>";
    }).join("");

    var html =
      '<div class="map-legend">' +
        '<span><strong style="color:#68d391">━━</strong> 仙門同盟</span>' +
        '<span><strong style="color:#f6df87">┄┄</strong> 靈脈商約</span>' +
        '<span><strong style="color:#fc8181">╌╌</strong> 邊境交鋒</span>' +
        '<span style="margin-left:auto;">當前所在：<strong class="accent-pink">' + escHtml(E.getLocationName(curLoc)) + "</strong></span>" +
      "</div>" +
      '<div class="kyushu-map-wrap"><svg class="kyushu-svg">' + dipLinesSvg + "</svg>" + nodesHtml + "</div>" +
      '<div class="stat-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<div><strong style="font-size:16px;color:' + selSect.accent + '">' + escHtml(selSect.name) + '</strong> <span class="muted">· ' + escHtml(selCoord.region) + "</span>" +
            '<div class="muted" style="margin-top:3px;">' + escHtml(selCoord.landmark) + "</div></div>" +
          (isHereNow
            ? '<span class="rel-pill rel-pill-near" style="padding:5px 10px;font-size:12px;">主角目前駐足於此</span>'
            : '<button type="button" class="btn btn-gold btn-sm" data-travel-sect="' + selectedMapSect + '">御劍親行至此（耗時 3 日）</button>') +
        "</div>" +
        '<div class="profile-section"><h4>當地特色坊市（持有靈石 ' + app.formatNum(w.money) + '）</h4><div class="item-grid">' + specCards + "</div></div>" +
        '<div class="profile-section"><h4>現正身處此宗之已結識修士（' + localKnown.length + ' 人 · 親臨後可就近 2P～6P 共修）</h4>' +
          (localKnown.length
            ? '<div class="people-grid">' + localKnown.slice(0, 8).map(function (p) { return renderRankCard("好感 " + Math.floor(p.love), p); }).join("") + "</div>"
            : '<div class="muted">此處暫無已結識熟人駐留，御劍親赴有高機率結識當地修士！</div>') +
        "</div>" +
      "</div>";

    openSheet("九州十宗互動大世界地圖", html, "worldMap");
  }

  // --- v10/v21 Interactive Jade Slip Private Inbox Modal (auto-reconciles expired rescue slips + dismiss controls!) ---
  function openJadeSlipsModal() {
    var w = E.world;
    var slips = w.jadeSlips || [];
    // Reconcile any urgent_rescue blood-letters whose sender is no longer abducted or deceased so they never stay stuck!
    var reconciledAny = false;
    for (var rc = 0; rc < slips.length; rc++) {
      var rSl = slips[rc];
      if (rSl && !rSl.replied && rSl.category === "urgent_rescue") {
        var rSnd = E.getPerson(rSl.senderId);
        if (!rSnd || !rSnd.live || !E.isNpcAbducted(rSnd)) {
          rSl.replied = true;
          rSl.replyText = (!rSnd || !rSnd.live)
            ? "【已結案歸檔】該名修士已不在人世，此封血書已自動歸檔。"
            : "【已結案歸檔】" + rSnd.name + "目前已脫離囚禁狀態，此封求救血書已自動結案。";
          reconciledAny = true;
        }
      }
    }
    if (reconciledAny) renderTopbar();

    var unread = E.getUnreadSlipCount ? E.getUnreadSlipCount() : 0;
    var headerBar =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">' +
        '<div>共收到 <strong>' + slips.length + '</strong> 封傳訊玉簡 · 未回覆 <strong class="accent-pink">' + unread + '</strong> 封</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<span class="muted">回覆玉簡可增進感情、邀請小住或即刻動身破陣營救</span>' +
          (unread > 0 ? '<button type="button" class="btn btn-outline btn-xs" data-dismiss-all-slips="1">全部標記已閱</button>' : "") +
        "</div>" +
      "</div>";

    var loansHtml = "";
    if (w.activeLoans && w.activeLoans.length > 0) {
      var curDLoan = E.getTotalDays(w);
      loansHtml = '<div class="stat-card" style="margin-bottom:10px;border-left:3px solid #f6df87;">' +
        '<strong class="accent-gold">進行中同道借貸（' + w.activeLoans.length + ' 筆）</strong>' +
        '<div class="muted" style="margin-top:4px;font-size:12px;">' + w.activeLoans.map(function (ln) {
          var leftD = Math.max(0, (ln.dueDay || curDLoan) - curDLoan);
          return escHtml(ln.borrowerName) + " 借 " + ln.principal + " 靈石（約 " + leftD + " 日後結算）";
        }).join(" ｜ ") + "</div></div>";
    }
    var listHtml = "";
    if (slips.length === 0) {
      listHtml = '<div class="empty-state">暫無傳訊玉簡。<br/>隨著歲月流轉，結識的道侶、心上人、徒弟與宿敵每月皆會飛傳玉簡與你互通心意！</div>';
    } else {
      listHtml = slips.map(function (slip) {
        var sender = E.getPerson(slip.senderId);
        var imgSrc = sender ? app.getPortraitSrc(sender) : "assets/portraits/sect_0_1.jpg";
        var tpl = app.JADE_SLIP_TEMPLATES && app.JADE_SLIP_TEMPLATES[slip.category];
        var choiceList = (slip.choices && slip.choices.length) ? slip.choices : (tpl && tpl.choices ? tpl.choices : null);
        var choicesHtml = "";
        if (!slip.replied && choiceList) {
          var slipLoanAmt = slip.loanAmount || Math.round(260 * (w.protagonist.levelL + 1));
          choicesHtml = '<div class="choice-list" style="margin-top:6px;">' + choiceList.map(function (ch, idx) {
            var chLabel = ch.label;
            var chDesc = ch.desc;
            if (ch.actionType === "lendFull") chLabel += "（" + slipLoanAmt + " 靈石）";
            else if (ch.actionType === "lendHalf") chLabel += "（" + Math.round(slipLoanAmt * 0.5) + " 靈石）";
            return '<button type="button" class="choice-btn-card" data-reply-slip="' + slip.id + ":" + idx + '">' +
              "<strong>" + escHtml(chLabel) + "</strong>" +
              "<span>" + escHtml(chDesc) + "</span>" +
            "</button>";
          }).join("") + "</div>";
        } else if (slip.replied) {
          choicesHtml = '<div class="slip-reply-box"><strong>已回覆／結案：</strong>' + escHtml(slip.replyText || "已飛訊回覆對方。") + "</div>";
        }
        var slipDateStr = (slip.year && slip.month && slip.day) ? ("第" + slip.year + "年" + slip.month + "月" + slip.day + "日") : (slip.date || "");
        var captiveExtra = (slip.category === "urgent_rescue" && sender && E.isNpcAbducted(sender) && sender.longTermCaptive)
          ? '<div class="accent-red" style="font-size:13px;margin-top:4px;">【長期遭擄受困第 ' + (sender.abductedDays || 30) + ' 日】仍可點選下方選項立即強闖營救或飛訊施壓！</div>'
          : "";
        return '<div class="slip-card' + (!slip.replied ? " unread" : "") + '">' +
          '<div class="slip-header">' +
            '<div class="slip-sender">' +
              '<img src="' + imgSrc + '" alt="" data-pid="' + slip.senderId + '" style="cursor:pointer;" />' +
              '<div>' +
                '<div><span class="p-link" data-pid="' + slip.senderId + '">' + escHtml(slip.senderName) + '</span> <span class="rel-pill">' + escHtml(slip.tag) + '</span>' + (!slip.replied ? ' <span class="rel-pill rel-pill-preg">待回覆</span>' : "") + "</div>" +
                '<div class="muted">' + escHtml(slip.title) + (slipDateStr ? " · " + escHtml(slipDateStr) : "") + "</div>" +
              "</div>" +
            "</div>" +
            (!slip.replied ? '<button type="button" class="btn btn-ghost btn-xs" data-dismiss-slip="' + slip.id + '">標記已閱</button>' : "") +
          "</div>" +
          '<div class="slip-body">' + escHtml(slip.body) + captiveExtra + "</div>" +
          choicesHtml +
        "</div>";
      }).join("");
    }
    openSheet("傳訊玉簡 · 紅塵私信箱", headerBar + loansHtml + listHtml, "slips", null);
  }

  // --- v10 Post-Ascension Taixu Immortal Domain Modal (太虛仙域) ---
  function openImmortalModal() {
    var w = E.world;
    if (!w.inImmortalRealm) {
      showToast("待主角修成飛升並踏入太虛仙域後方可開啟！");
      return;
    }
    var protag = w.protagonist;
    var curM = w.year * 12 + w.month;
    var actedThisMonth = w.lastImmortalActionMonth === curM;
    var canElderDuel = w.lastImmortalDuelMonth !== curM;
    var canMortalAvatar = w.lastMortalAvatarMonth !== curM;

    var ascendedLovers = [];
    var summonCands = [];
    for (var k in w.persons) {
      if (!Object.prototype.hasOwnProperty.call(w.persons, k)) continue;
      var np = w.persons[k];
      if (!np.live || !np.known) continue;
      if (np.fly) ascendedLovers.push(np);
      else if (np.love >= 90 && np.age >= 16 && !(np.enemyIds && np.enemyIds.indexOf(0) !== -1) && !(protag.enemyIds && protag.enemyIds.indexOf(np.id) !== -1)) {
        summonCands.push(np);
      }
    }
    ascendedLovers.sort(function (a, b) { return b.love - a.love; });
    summonCands.sort(function (a, b) { return b.love - a.love; });

    var banner =
      (app.SCENE_BANNERS ? renderSceneBannerHtml(app.SCENE_BANNERS.immortal, "太虛仙域 · 不朽行宮") : "") +
      '<div class="immortal-banner">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
          '<div>' +
            '<div class="accent-gold" style="font-family:var(--font-serif);font-size:18px;font-weight:700;">太虛仙域 · ' + escHtml(protag.name) + ' 不朽行宮</div>' +
            '<div class="muted" style="margin-top:3px;">飛升上界後可與飛升道侶長相廝守，亦可消耗仙功破界接引下界摯愛，並降下仙光庇佑凡塵子孫。</div>' +
          "</div>" +
          '<div style="text-align:right;">' +
            (w.immortalEmperorTitle ? ('<div>無上尊號：<strong class="accent-pink">' + escHtml(w.immortalEmperorTitle) + "</strong></div>") : "") +
            '<div>太虛仙功：<strong class="accent-gold" style="font-size:16px;">' + (w.immortalMerit || 0) + '</strong> · 仙體 Lv.' + (w.immortalBodyLv || 0) + '</div>' +
            '<div class="muted">持有靈石：' + app.formatNum(w.money) + ' · 器魂石：' + (w.spiritDust || 0) + ' · 仙脈 ' + ((w.immortalVeins && w.immortalVeins.length) || 0) + '/3 · 仙獸 ' + ((w.immortalMounts && w.immortalMounts.length) || 0) + '/3</div>' +
          "</div>" +
        "</div>" +
      "</div>";

    var curFacId = w.immortalFaction || "yuxiao";
    var factionsHtml = '<div class="section-title">上界四大仙庭勢力（投效即解鎖仙君圖鑑並領銜仙庭議政）</div>' +
      '<div class="immortal-faction-grid">' + (app.IMMORTAL_FACTIONS || []).map(function (fac) {
        var isCur = fac.id === curFacId;
        var pSrc = (app.PORTRAIT_MAP && app.PORTRAIT_MAP[fac.portrait]) || "";
        return '<div class="immortal-faction-card' + (isCur ? " active" : "") + '">' +
          '<div class="immortal-faction-head">' +
            '<img src="' + pSrc + '" alt="' + escHtml(fac.leaderTitle) + '" />' +
            '<div><strong style="color:' + fac.accent + ';">' + escHtml(fac.name) + '</strong><div class="muted" style="font-size:11.5px;">主掌：' + escHtml(fac.leaderTitle) + "</div></div>" +
          "</div>" +
          '<div class="item-card-desc">' + escHtml(fac.desc) + "</div>" +
          '<div class="item-card-actions"><button type="button" class="btn ' + (isCur ? "btn-gold" : "btn-outline") + ' btn-sm" data-imm-faction="' + fac.id + '"' + (isCur ? " disabled" : "") + '>' + (isCur ? "當前歸屬仙庭" : "投效此仙庭") + "</button></div>" +
        "</div>";
      }).join("") + "</div>";

    var actsHtml = '<div class="section-title">每月仙域盛儀、派系角力與仙魔大劫' + (actedThisMonth ? ' <span class="muted">（基礎盛儀本月已行）</span>' : "") + "</div>" +
      '<div class="immortal-grid">' + (app.IMMORTAL_ACTIONS || []).map(function (a) {
        return '<div class="abode-card">' +
          '<div><strong>' + escHtml(a.name) + '</strong><div class="item-card-desc" style="margin-top:6px;">' + escHtml(a.desc) + "</div></div>" +
          '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" data-immortal-act="' + a.id + '"' + (actedThisMonth ? " disabled" : "") + '>舉行' + escHtml(a.name) + "</button></div>" +
        "</div>";
      }).join("") +
        '<div class="abode-card">' +
          '<div><strong class="accent-gold">太虛仙尊論道切磋</strong><div class="item-card-desc" style="margin-top:6px;">每月一次登九天星台與上界仙尊進行三回合策略鬥法，勝出即奪天階仙寶、仙功 +250 與純粹陽氣 +3！</div></div>' +
          '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" id="btn-immortal-elder-duel"' + (!canElderDuel ? " disabled" : "") + '>' + (canElderDuel ? "登台論道切磋" : "本月已論道") + "</button></div>" +
        "</div>" +
        '<div class="abode-card">' +
          '<div><strong class="accent-pink">凝聚分身下凡探親</strong><div class="item-card-desc" style="margin-top:6px;">每月一次化出仙念分身重返九州，探視下界親生子孫與未飛升的心上人（全員好感與修為大增，仙功 +100）。</div></div>' +
          '<div class="item-card-actions"><button type="button" class="btn btn-pink btn-sm" id="btn-mortal-avatar"' + (!canMortalAvatar ? " disabled" : "") + '>' + (canMortalAvatar ? "分身下凡探視" : "本月已探親") + "</button></div>" +
        "</div>" +
        (function () {
          var canEmpTrial = (w.immortalMerit || 0) >= 400 && w.lastEmperorTrialYear !== w.year;
          var curImmQ = w.year * 4 + Math.floor((w.month - 1) / 3);
          var canImmWar = w.lastImmortalWarSeason !== curImmQ;
          return '<div class="abode-card">' +
            '<div><strong class="accent-gold">九重天 · 仙帝問道劫（每年一次 · 需仙功 ≥ 400）</strong><div class="item-card-desc" style="margin-top:6px;">登九重問道台直面仙帝大道拷問，可證位「紅塵仙帝／太虛劍帝／長生道帝」，永鑄仙體與史詩尊號！</div></div>' +
            '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" id="btn-immortal-emperor-trial"' + (!canEmpTrial ? " disabled" : "") + '>' + (w.lastEmperorTrialYear === w.year ? "今年已問道" : ((w.immortalMerit || 0) < 400 ? "需 400 仙功" : "登台證仙帝果位")) + "</button></div>" +
          "</div>" +
          '<div class="abode-card">' +
            '<div><strong class="accent-pink">四大仙庭 · 星河靈脈爭霸（每季一次）</strong><div class="item-card-desc" style="margin-top:6px;">代表本方仙庭與對立勢力爭奪太古星河靈脈：獨戰金仙、攜仙后仙侶雙仙合璧破陣，或暗約分贓！</div></div>' +
            '<div class="item-card-actions"><button type="button" class="btn btn-pink btn-sm" id="btn-imm-faction-war"' + (!canImmWar ? " disabled" : "") + '>' + (canImmWar ? "出征星河靈脈爭霸" : "本季爭霸已落幕") + "</button></div>" +
          "</div>";
        })() +
        (function () {
          var mortalHeirs = E.getAllPersons().filter(function (x) {
            return !x.isProtagonist && x.live && !x.fly && (E.isBloodKin(protag, x) || x.masterId === 0 || x.graduatedFromProtag);
          });
          var canBlessH = w.lastHeirBlessMonth !== curM && (w.immortalMerit || 0) >= 80 && mortalHeirs.length > 0;
          var heirOpts = mortalHeirs.map(function (h) {
            return '<option value="' + h.id + '">' + escHtml(h.name) + "（" + app.getRealmText(h.levelL, h.levelS) + " · " + h.age + "歲）</option>";
          }).join("");
          return '<div class="abode-card">' +
            '<div><strong class="accent-gold">跨界仙光賜福傳承（每月一次 · 耗 80 仙功）</strong><div class="item-card-desc" style="margin-top:6px;">指定一位下界在世血脈後人或門徒降下仙旨：贈玄階法寶、修為 +50%、突破率 +15%、壽元 +25 年！</div>' +
              (mortalHeirs.length ? ('<select id="sel-imm-bless-heir" style="margin-top:6px;width:100%;">' + heirOpts + "</select>") : '<div class="muted" style="margin-top:6px;">下界暫無在世血脈親眷或門徒。</div>') +
            "</div>" +
            '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" id="btn-imm-bless-heir"' + (!canBlessH ? " disabled" : "") + '>' + (w.lastHeirBlessMonth === curM ? "本月已賜福" : "降下跨界賜福 (80仙功)") + "</button></div>" +
          "</div>" +
          (function () {
            var canPeach = w.lastPeachBanquetYear !== w.year && (w.immortalMerit || 0) >= 200;
            return '<div class="abode-card">' +
              '<div><strong class="accent-pink">九天蟠桃盛會（每年一次 · 耗 200 仙功）</strong><div class="item-card-desc" style="margin-top:6px;">於太虛瑤池廣宴全體已飛升故人與道侶：主角與全員延壽 +50 年、好感 +12、獲天階靈紋仙寶與純粹陽氣 +3！</div></div>' +
              '<div class="item-card-actions"><button type="button" class="btn btn-pink btn-sm" id="btn-imm-peach-banquet"' + (!canPeach ? " disabled" : "") + '>' + (w.lastPeachBanquetYear === w.year ? "今年已設蟠桃宴" : ((w.immortalMerit || 0) < 200 ? "需 200 仙功" : "舉辦九天蟠桃盛會 (200仙功)")) + "</button></div>" +
            "</div>";
          })();
        })() +
      "</div>";

    var ascHtml = '<div class="section-title">已飛升太虛仙域之故人與道侶（' + ascendedLovers.length + ' 人 · 冊封仙后 1 位月貢+60仙功 / 九天仙君 4 位各月貢+25仙功）</div>' +
      (ascendedLovers.length === 0
        ? '<div class="muted" style="margin-bottom:14px;">目前上界尚無已飛升的熟人，可在下方降下仙橋接引下界摯愛飛升！</div>'
        : '<div class="item-grid" style="margin-bottom:14px;">' + ascendedLovers.map(function (p) {
            var isKinImm = E.isBloodKin && E.isBloodKin(protag, p);
            var isFoeImm = (p.enemyIds && p.enemyIds.indexOf(0) !== -1) || (protag.enemyIds && protag.enemyIds.indexOf(p.id) !== -1);
            var canImmDual = !isKinImm && !isFoeImm && !E.isMarriedToOther(p) && !p.blessedMarriage && !E.isPostpartum(protag) && !E.isPostpartum(p);
            var isEmpImm = w.immortalEmpressId === p.id;
            var isConsImm = (w.immortalConsortIds || []).indexOf(p.id) !== -1;
            var isPureLoveImmUI = !!(E.getDestinyConfig && E.getDestinyConfig(w).pureLoveOnly);
            var canCanon = !isKinImm && !isFoeImm && !E.isMarriedToOther(p) && !p.blessedMarriage && p.age >= 16 && ((p.love || 0) >= 75 || p.partnerId === 0 || p.isConsortOfProtag);
            var canCanonEmp = canCanon && !isEmpImm && (!isPureLoveImmUI || protag.partnerId === null || protag.partnerId === p.id);
            var canCanonCons = canCanon && !isEmpImm && !isConsImm && !isPureLoveImmUI;
            return '<div class="item-card">' +
              '<div style="display:flex;align-items:center;gap:10px;">' +
                '<img src="' + app.getPortraitSrc(p) + '" alt="" style="width:48px;height:48px;border-radius:6px;object-fit:cover;border:1px solid var(--gold-bright);" />' +
                '<div>' +
                  '<div><span class="p-link" data-pid="' + p.id + '">' + escHtml(p.name) + '</span> ' + roleBadgeHtml(p.role) +
                    (isEmpImm ? ' <span class="rel-pill rel-pill-spouse">太虛仙后</span>' : (isConsImm ? ' <span class="rel-pill rel-pill-consort">九天仙君</span>' : "")) +
                    (isKinImm ? ' <span class="rel-pill">親眷</span>' : "") + "</div>" +
                  '<div class="muted" style="font-size:11.5px;">好感 ' + Math.floor(p.love) + ' · 精氣 ' + app.formatNum(p.exp1) + "/" + app.formatNum(E.getMaxExp1(p)) + "</div>" +
                "</div>" +
              "</div>" +
              '<div class="item-card-actions" style="display:flex;flex-wrap:wrap;gap:5px;">' +
                (canImmDual ? '<button type="button" class="btn btn-pink btn-xs" data-immortal-dual="' + p.id + '">仙域雙修</button>' : "") +
                (canCanonEmp ? '<button type="button" class="btn btn-gold btn-xs" data-canonize-imm="empress:' + p.id + '">冊封仙后</button>' : "") +
                (canCanonCons ? '<button type="button" class="btn btn-outline btn-xs" data-canonize-imm="consort:' + p.id + '">冊封仙君</button>' : "") +
                ((isEmpImm || isConsImm) ? '<button type="button" class="btn btn-ghost btn-xs" data-canonize-imm="revoke:' + p.id + '">收回位號</button>' : "") +
              "</div>" +
            "</div>";
          }).join("") + "</div>");

    var canImmRealm = w.lastImmortalRealmMonth !== curM;
    var immCompOpts = '<option value="0">獨身御霞探境</option>' + ascendedLovers.filter(function (lp) {
      return lp.age >= 16 && !(E.isBloodKin && E.isBloodKin(protag, lp));
    }).map(function (lp) {
      return '<option value="' + lp.id + '">攜仙侶 ' + escHtml(lp.name) + "</option>";
    }).join("");
    var immRealmsHtml = '<div class="section-title" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
      '<span>九重天仙域秘境探秘（每月一次 · 天階通靈套裝法寶與鴻蒙雙修）</span>' +
      '<select id="sel-imm-realm-comp" style="width:auto;min-width:150px;">' + immCompOpts + "</select></div>" +
      '<div class="immortal-grid" style="margin-bottom:14px;">' + (app.IMMORTAL_REALMS || []).map(function (irm) {
        var affordIrm = (w.immortalMerit || 0) >= irm.costMerit;
        return '<div class="abode-card" style="border-left:3px solid ' + irm.color + ';">' +
          '<div><div class="stat-row"><strong style="color:' + irm.color + ';">' + escHtml(irm.name) + '</strong><span class="abode-lv-badge">耗 ' + irm.costMerit + ' 仙功</span></div>' +
          '<div class="item-card-desc" style="margin-top:6px;">' + escHtml(irm.desc) + "</div></div>" +
          '<div class="item-card-actions"><button type="button" class="btn btn-gold btn-sm" data-imm-realm="' + irm.id + '"' + ((!canImmRealm || !affordIrm) ? " disabled" : "") + '>' + (!canImmRealm ? "本月已探秘境" : (!affordIrm ? "仙功不足" : "開啟九重天秘境")) + "</button></div>" +
        "</div>";
      }).join("") + "</div>";

    var immBonus = E.getImmortalAssetsBonuses ? E.getImmortalAssetsBonuses(w) : { atkPct: 0, expPct: 0, dualPct: 0 };
    var ownedVeins = w.immortalVeins || [];
    var immVeinsHtml = '<div class="section-title">上界太古仙脈執掌（常駐武力 +' + immBonus.atkPct + '% · 靈氣 +' + immBonus.expPct + '% · 每月 1 日自動收成）</div>' +
      '<div class="immortal-grid" style="margin-bottom:14px;">' + (app.IMMORTAL_VEINS || []).map(function (iv) {
        var hasIv = ownedVeins.indexOf(iv.id) !== -1;
        var canIv = !hasIv && (w.immortalMerit || 0) >= iv.costMerit;
        return '<div class="abode-card" style="border-left:3px solid ' + iv.color + ';">' +
          '<div><div class="stat-row"><strong style="color:' + iv.color + ';">' + escHtml(iv.name) + '</strong><span class="abode-lv-badge">' + (hasIv ? "已執掌" : ("耗 " + iv.costMerit + " 仙功")) + "</span></div>" +
          '<div class="item-card-desc" style="margin-top:6px;">' + escHtml(iv.desc) + "</div></div>" +
          '<div class="item-card-actions"><button type="button" class="btn ' + (hasIv ? "btn-ghost" : "btn-gold") + ' btn-sm" data-imm-vein="' + iv.id + '"' + ((!canIv || hasIv) ? " disabled" : "") + '>' + (hasIv ? "已納入仙域版圖" : ((w.immortalMerit || 0) < iv.costMerit ? "仙功不足" : ("執掌仙脈 (" + iv.costMerit + "仙功)"))) + "</button></div>" +
        "</div>";
      }).join("") + "</div>";

    var ownedMounts = w.immortalMounts || [];
    var activeMountId = w.activeImmortalMount && ownedMounts.indexOf(w.activeImmortalMount) !== -1 ? w.activeImmortalMount : (ownedMounts[0] || "");
    var immMountsHtml = '<div class="section-title">九天太古仙獸坐騎（主騎 100% 生效 · 副騎 30% 護持 · 當前雙修 +' + immBonus.dualPct + '%）</div>' +
      '<div class="immortal-grid" style="margin-bottom:14px;">' + (app.IMMORTAL_MOUNTS || []).map(function (im) {
        var hasIm = ownedMounts.indexOf(im.id) !== -1;
        var isRiding = hasIm && activeMountId === im.id;
        var canTame = !hasIm && (w.immortalMerit || 0) >= im.costMerit && (w.spiritDust || 0) >= im.costDust;
        return '<div class="abode-card" style="border-left:3px solid ' + im.color + ';">' +
          '<div><div class="stat-row"><strong style="color:' + im.color + ';">' + escHtml(im.name) + '</strong><span class="abode-lv-badge">' + (isRiding ? "主騎乘駕中" : (hasIm ? "已收服護持" : (im.costMerit + "仙功 + " + im.costDust + "石"))) + "</span></div>" +
          '<div class="item-card-desc" style="margin-top:6px;">' + escHtml(im.desc) + "</div></div>" +
          '<div class="item-card-actions"><button type="button" class="btn ' + (isRiding ? "btn-ghost" : (hasIm ? "btn-outline" : "btn-gold")) + ' btn-sm" data-imm-mount="' + im.id + '"' + ((isRiding || (!hasIm && !canTame)) ? " disabled" : "") + '>' + (isRiding ? "當前主乘仙駕" : (hasIm ? "改乘此仙獸為主駕" : (!canTame ? "仙功或器魂石不足" : ("收服仙獸 (" + im.costMerit + "功/" + im.costDust + "石)")))) + "</button></div>" +
        "</div>";
      }).join("") + "</div>";

    var mortalSpirits = [];
    if (w.sword && w.sword.spiritId !== null) {
      var mSw = E.getPerson(w.sword.spiritId);
      if (mSw && mSw.live && !mSw.fly) mortalSpirits.push(mSw);
    }
    if (w.egg && w.egg.petId !== null) {
      var mPt = E.getPerson(w.egg.petId);
      if (mPt && mPt.live && !mPt.fly) mortalSpirits.push(mPt);
    }
    var spSummonHtml = mortalSpirits.length === 0 ? "" : (
      '<div class="section-title">本命真靈魂契 · 免費破界共飛上界（免仙功 · 免好感門檻 · 額外贈仙功 +120）</div>' +
      '<div class="item-grid" style="margin-bottom:14px;">' + mortalSpirits.map(function (sp) {
        var spRoleT = sp.specialType === "dragon" ? "蒼龍龍君" : (sp.specialType === "phoenix" ? "赤鳳鳳君" : "本命劍靈");
        return '<div class="item-card">' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<img src="' + app.getPortraitSrc(sp) + '" alt="" style="width:46px;height:46px;border-radius:6px;object-fit:cover;border:1px solid var(--gold-bright);" />' +
            '<div>' +
              '<div><span class="p-link" data-pid="' + sp.id + '">' + escHtml(sp.name) + '</span> <span class="rel-pill rel-pill-spouse">' + spRoleT + '</span></div>' +
              '<div class="muted" style="font-size:11.5px;">返祖 Lv.' + (sp.ancestralRank || 0) + ' · 好感 ' + Math.floor(sp.love || 0) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="item-card-actions"><button type="button" class="btn btn-pink btn-sm" data-summon-spirit-imm="' + sp.id + '">魂契共飛太虛 (+120仙功)</button></div>' +
        '</div>';
      }).join("") + "</div>"
    );

    var sumHtml = '<div class="section-title">破界仙橋 · 接引下界摯愛飛升（好感 ≥ 90 · 耗 100 仙功或 800 靈石）</div>' +
      (summonCands.length === 0
        ? '<div class="muted">目前下界暫無好感 ≥ 90 的待接引摯愛。</div>'
        : '<div class="item-grid">' + summonCands.slice(0, 12).map(function (p) {
            var canAfford = (w.immortalMerit || 0) >= 100 || w.money >= 800;
            return '<div class="item-card">' +
              '<div style="display:flex;align-items:center;gap:10px;">' +
                '<img src="' + app.getPortraitSrc(p) + '" alt="" style="width:46px;height:46px;border-radius:6px;object-fit:cover;border:1px solid var(--border-gold);" />' +
                '<div>' +
                  '<div><span class="p-link" data-pid="' + p.id + '">' + escHtml(p.name) + '</span> ' + roleBadgeHtml(p.role) + "</div>" +
                  '<div class="muted" style="font-size:11.5px;">' + escHtml(app.getRealmText(p.levelL, p.levelS)) + " · 好感 " + Math.floor(p.love) + "</div>" +
                "</div>" +
              "</div>" +
              '<div class="item-card-actions">' +
                '<button type="button" class="btn btn-gold btn-sm" data-summon-immortal="' + p.id + '"' + (!canAfford ? " disabled" : "") + '>降橋接引飛升</button>' +
              "</div>" +
            "</div>";
          }).join("") + "</div>");

    openSheet("太虛仙域 · 上界行宮", banner + factionsHtml + actsHtml + immVeinsHtml + immMountsHtml + immRealmsHtml + ascHtml + spSummonHtml + sumHtml, "immortal", null);
  }

  function openGazetteModal(issueIdx) {
    var w = E.world;
    if (!w.gazettes || w.gazettes.length === 0) E.compileMonthlyGazette(true);
    E.markGazetteRead();
    renderTopbar();
    var idx = Math.max(0, Math.min((w.gazettes.length || 1) - 1, issueIdx || 0));
    var g = w.gazettes[idx];
    var gTabs = '<div class="tab-bar" style="margin-bottom:10px;">' +
      '<button type="button" class="tab-btn' + (gazetteTab === "monthly" ? " active" : "") + '" data-gtab="monthly">仙途月報</button>' +
      '<button type="button" class="tab-btn' + (gazetteTab === "annual" ? " active" : "") + '" data-gtab="annual">年度大事記與十宗版圖</button>' +
    "</div>";

    var html = gTabs;
    if (gazetteTab === "annual") {
      if ((!w.annualChronicles || w.annualChronicles.length === 0) && E.compileAnnualChronicle) {
        E.compileAnnualChronicle(w.year, true);
      }
      var tMapG = E.ensureSectTerritories ? E.ensureSectTerritories(w) : (w.sectTerritories || {});
      var tRows = Object.keys(tMapG).map(function (k) {
        var fid = parseInt(k, 10);
        return app.SECTS[fid] && fid !== 9 ? { fid: fid, name: app.SECTS[fid].name, val: tMapG[fid] || 0, color: app.SECTS[fid].accent || "#F6DF87" } : null;
      }).filter(Boolean).sort(function (a, b) { return b.val - a.val; });
      var maxTVal = Math.max(1, tRows.length ? tRows[0].val : 1);
      var territoryCard = '<div id="annual-chronicle-card" class="stat-card" style="margin-bottom:12px;border-left:3px solid #F6DF87;">' +
        '<div class="stat-row" style="margin-bottom:8px;"><strong class="accent-gold">九州十宗靈脈勢力版圖總覽（即時動態消長）</strong>' +
          '<button type="button" id="btn-refresh-chronicle" class="btn btn-gold btn-xs">即時彙編第 ' + w.year + ' 年大事記</button></div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px;">' + tRows.map(function (r) {
          var pct = Math.max(8, Math.round((r.val / maxTVal) * 100));
          var isMine = w.protagonist && w.protagonist.fami === r.fid;
          return '<div style="padding:5px 8px;border:1px solid ' + (isMine ? "rgba(246,223,135,0.6)" : "var(--border-subtle)") + ';border-radius:6px;">' +
            '<div style="display:flex;justify-content:space-between;font-size:12px;"><strong>' + escHtml(r.name) + (isMine ? "（本宗）" : "") + '</strong><span class="accent-gold">' + r.val + ' 處靈域</span></div>' +
            '<div class="bar-track" style="height:5px;margin-top:4px;"><div class="bar-fill" style="width:' + pct + '%;background:' + r.color + ';"></div></div>' +
          "</div>";
        }).join("") + "</div></div>";

      var chrons = w.annualChronicles || [];
      var chronListHtml = chrons.map(function (c) {
        return '<div class="stat-card" style="margin-bottom:10px;border-left:3px solid #90CDF4;">' +
          '<div class="stat-row"><strong class="accent-gold">第 ' + c.year + ' 年 · 九州修仙大事記（天象：' + escHtml(c.eraName) + '）</strong>' +
            '<span class="abode-lv-badge">' + escHtml(c.protagSect) + " · " + escHtml(c.protagRealm) + "</span></div>" +
          '<div class="muted" style="font-size:12px;margin:4px 0;">年末戰力 ' + app.formatNum(c.protagAtk) + " · " + escHtml(c.repSummary) + "</div>" +
          '<div style="font-size:12.5px;line-height:1.6;">' + (c.highlights || []).map(function (h) { return "<div>· " + escHtml(h) + "</div>"; }).join("") + "</div>" +
        "</div>";
      }).join("");
      html += territoryCard + (chronListHtml || '<div class="empty-state">尚無年度大事記卷軸，請點擊上方按鈕即時彙編。</div>');
    } else {
      var opts = w.gazettes.map(function (it, i) {
        return '<option value="' + i + '"' + (i === idx ? " selected" : "") + ">第 " + it.issue + " 期 · " + escHtml(it.date) + "</option>";
      }).join("");
      var intelList = (g && g.intelActions) || [];
      var intelCardHtml = intelList.length > 0
        ? '<div id="gazette-intel-card" class="stat-card" style="margin-bottom:12px;border-left:3px solid #F6DF87;">' +
            '<div class="stat-row" style="flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
              '<strong class="accent-gold">本期可執行仙途情報 · 緊密連動九州行市／秘境／名士／輿論</strong>' +
              '<button type="button" id="btn-jump-bank" class="btn btn-outline btn-xs">直達天寶靈莊下單期貨</button>' +
            '</div>' +
            '<div class="abode-grid">' + intelList.map(function (ia, aIdx) {
              var iaColor = ia.id === "market_arb" ? "#F6DF87" : (ia.id === "secret_lead" ? "#68D391" : (ia.id === "person_track" ? (ia.isWanted ? "#FC8181" : "#F687B3") : "#90CDF4"));
              var isBackIssue = idx > 0;
              var disabledG = ia.done || isBackIssue;
              var lblG = ia.done ? "本期已執行" : (isBackIssue ? "往期史料僅供查閱" : (ia.btnLabel || "立即執行"));
              return '<div class="abode-card" style="border-left:3px solid ' + iaColor + ';">' +
                '<div>' +
                  '<div class="stat-row"><strong style="color:' + iaColor + ';">' + escHtml(ia.title) + '</strong><span class="abode-lv-badge">' + escHtml(ia.tag || "情報") + '</span></div>' +
                  '<div class="item-card-desc" style="margin-top:6px;">' + escHtml(ia.desc) + '</div>' +
                '</div>' +
                '<div class="item-card-actions">' +
                  '<button type="button" class="btn ' + (disabledG ? "btn-ghost" : "btn-gold") + ' btn-sm" data-gazette-intel="' + idx + ":" + aIdx + '"' + (disabledG ? " disabled" : "") + '>' + escHtml(lblG) + '</button>' +
                '</div>' +
              '</div>';
            }).join("") + '</div>' +
          '</div>'
        : "";
      var gzBannerHtml = (app.SCENE_BANNERS && app.SCENE_BANNERS.gazette_pavilion)
        ? renderSceneBannerHtml(app.SCENE_BANNERS.gazette_pavilion, "百曉生天機報閣 · 九州仙途月報") : "";
      html +=
        gzBannerHtml +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap;">' +
          '<span class="muted">每月自動彙整修仙界情報內參、行情動向、秘境座標、名士與十宗外交</span>' +
          '<select id="sel-gazette-issue" style="width:auto;">' + opts + "</select>" +
        "</div>" +
        '<div class="gazette-sheet">' +
          '<div class="gazette-masthead">' +
            "<h3>仙 途 月 報</h3>" +
            '<div class="muted">第 ' + g.issue + " 期 · " + escHtml(g.date) + " · 天象：" + escHtml(g.eraName) + "</div>" +
          "</div>" +
          '<div class="gazette-headline"><strong>【本月頭條】</strong>' + escHtml(g.headline) + "</div>" +
          intelCardHtml +
          '<div class="gazette-cols">' +
            '<div class="gazette-box"><h4>九州情緣與血脈佳話</h4>' + g.romanceLines.map(function (l) { return "<div>· " + escHtml(l) + "</div>"; }).join("") + "</div>" +
            '<div class="gazette-box"><h4>仙門風雲與大能動態</h4>' + g.sectLines.map(function (l) { return "<div>· " + escHtml(l) + "</div>"; }).join("") + "</div>" +
            '<div class="gazette-box"><h4>最新十宗外交局勢</h4>' + (g.dipLines.length ? g.dipLines.map(function (l) { return "<div>· " + escHtml(l) + "</div>"; }).join("") : '<div class="muted">十宗暫無重大外交變動</div>') + "</div>" +
            '<div class="gazette-box"><h4>通緝榜首與下期預告</h4><div><strong class="accent-red">頭號通緝：</strong>' + escHtml(g.wantedTop) + '</div><div style="margin-top:6px;" class="accent-gold">' + escHtml(g.nextNotice) + "</div></div>" +
          "</div>" +
        "</div>";
    }
    openSheet("修真界《仙途月報》與年度史冊", html, "gazette", idx);
  }

  function openDuelModal() {
    var d = E.activeDuel;
    if (!d) return;
    var w = E.world;
    var protag = w.protagonist;
    var enemy = E.getPerson(d.enemyId);
    if (!enemy) return;
    var pPct = Math.max(0, Math.round((d.pHp / d.pMaxHp) * 100));
    var ePct = Math.max(0, Math.round((d.eHp / d.eMaxHp) * 100));
    var intentObj = (app.DUEL_MOVES || []).find(function (m) { return m.id === d.enemyIntent; }) || { name: "凌厲劍訣" };

    var eligAllies = E.getEligibleDuelAllies ? E.getEligibleDuelAllies(enemy.id, d.context) : [];
    var allyOpts = '<option value="0">獨自單挑迎戰（無助戰伴侶）</option>' + eligAllies.slice(0, 12).map(function (a) {
      var aTag = a.masterId === 0 ? "弟子" : (a.partnerId === 0 ? "道侶" : E.getSectJobText(a));
      return '<option value="' + a.id + '"' + (d.allyId === a.id ? " selected" : "") + ">" +
        escHtml(a.name) + "（" + escHtml(aTag) + " · 武力 " + app.formatNum(a.atk) + "）</option>";
    }).join("");
    var curAllyObj = d.allyId ? E.getPerson(d.allyId) : null;
    var curSyn = (curAllyObj && E.getPartnerSynergyInfo) ? E.getPartnerSynergyInfo(curAllyObj) : null;
    var canLoverSave = !!(curAllyObj && ((curAllyObj.love || 0) >= 80 || (curAllyObj.sday || 0) >= 100 || curAllyObj.partnerId === 0 || curAllyObj.isConsortOfProtag || !!curAllyObj.specialType));
    var saveNoteHtml = canLoverSave
      ? '<div style="font-size:11.5px;margin-top:4px;color:' + (d.usedLoverSave ? "#A0AEC0" : "#F687B3") + ';">' + (d.usedLoverSave ? "【同心護主】本戰已替你捨身擋下一次致命劫擊" : "【同心護主就緒】主角瀕危時將自動飛身擋下致命一擊保住 25% 氣血並反震敵方！") + "</div>"
      : "";
    var synPillHtml = (curSyn
      ? (curSyn.tier >= 1
          ? '<div class="synergy-pill"><strong>已解鎖默契 ' + curSyn.tier + ' 階奧義 · ' + escHtml(curSyn.art.name) + '</strong>（默契 ' + Math.floor(curSyn.sday) + '）：' + escHtml(curSyn.art.desc) + "</div>"
          : '<div class="muted" style="font-size:11.5px;margin-top:4px;">當前助戰伴侶默契 ' + Math.floor(curSyn.sday) + '/100（雙修達 100／250／500 解鎖宗門連攜奧義「' + escHtml(curSyn.art.name) + '」）</div>')
      : "") + saveNoteHtml;
    var allyBarHtml = !d.finished
      ? '<div class="duel-ally-bar" style="flex-direction:column;align-items:stretch;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<div><strong class="accent-pink">道侶／靈伴助戰：</strong><span class="muted">選派同處摯愛合擊（警示：戰敗時助戰伴侶將同受重創！）</span></div>' +
            '<select id="sel-duel-ally" style="width:auto;max-width:280px;"' + (d.round > 1 || d.usedAlly ? " disabled" : "") + '>' + allyOpts + "</select>" +
          "</div>" +
          synPillHtml +
        "</div>"
      : "";

    var counterMapUi = { sword_strike: "spirit_guard", spirit_guard: "charm_disrupt", charm_disrupt: "sword_strike" };
    var bestCounterId = counterMapUi[d.enemyIntent] || "";
    var activeArtListD = w.learnedSectArts || [];
    var activeArtObjD = (activeArtListD.length > 0 && app.getSectArtById) ? app.getSectArtById(activeArtListD[activeArtListD.length - 1]) : null;
    var customArtD = (w.customArt && app.CUSTOM_ART_PATHS && app.CUSTOM_ART_PATHS[w.customArt.path]) ? w.customArt : null;
    var customArtCfgD = customArtD ? app.CUSTOM_ART_PATHS[customArtD.path] : null;
    var topArtNameD = customArtD ? ("《" + customArtD.name + "》") : (activeArtObjD ? activeArtObjD.name : "");
    var topArtDescD = customArtCfgD ? customArtCfgD.desc : (activeArtObjD ? activeArtObjD.desc : "");
    var atkRatioPct = Math.round((protag.atk / Math.max(1, protag.atk + enemy.atk)) * 100);
    var counterGuideHtml = !d.finished
      ? '<div class="duel-counter-banner">' +
          '<div><strong class="accent-gold">招式相剋：</strong>凌厲劍訣 剋 合歡擾心 剋 護體靈陣 剋 凌厲劍訣</div>' +
          (d.context === "tower" && d.towerTraitName
            ? '<div style="margin-top:4px;color:#fbd38d;"><strong>試煉塔層主詞條【' + escHtml(d.towerTraitName) + '】：</strong>' + escHtml(d.towerTraitDesc || "") + "</div>"
            : "") +
          '<div><span class="muted">我方戰力優勢佔比：</span><strong class="' + (atkRatioPct >= 50 ? "accent-jade" : "accent-red") + '">' + atkRatioPct + '%</strong>' +
            (topArtNameD ? ' · <span class="accent-gold">絕學底牌：' + escHtml(topArtNameD) + "</span>" : "") +
          "</div></div>"
      : "";

    var duelBeastId = d.activeBeastId || ((w.spiritBeasts && w.spiritBeasts.active && w.spiritBeasts.active[0]) || null);
    var duelBeastMeta = duelBeastId && app.SPIRIT_BEASTS ? app.SPIRIT_BEASTS.find(function (b) { return b.id === duelBeastId; }) : null;
    var duelBeastSt = (duelBeastId && w.spiritBeasts && w.spiritBeasts.owned) ? w.spiritBeasts.owned[duelBeastId] : null;
    var movesHtml = d.finished
      ? '<div style="display:flex;justify-content:flex-end;margin-bottom:10px;"><button type="button" class="btn btn-gold" id="btn-duel-finish">收劍退場</button></div>'
      : counterGuideHtml + allyBarHtml + '<div class="duel-moves-grid">' + (app.DUEL_MOVES || []).map(function (m) {
          var noBeastAvail = (m.id === "beast_art") && !(duelBeastMeta && duelBeastSt);
          var disabled = (m.id === "artifact_burst" && d.usedArtifact) || (m.id === "ally_combo" && d.usedAlly) || (m.id === "secret_ultimate" && d.usedUltimate) || (m.id === "beast_art" && (d.usedBeast || noBeastAvail));
          var isRecCounter = !disabled && m.id === bestCounterId;
          var isWeakMove = !disabled && intentObj.beats === m.id;
          var clsExtra = isRecCounter ? " duel-move-counter" : (isWeakMove ? " duel-move-weak" : "");
          var badgeTxt = isRecCounter ? ' <span class="rel-pill rel-pill-near">推薦剋制</span>' : (isWeakMove ? ' <span class="rel-pill rel-pill-hostile">遭敵剋制</span>' : "");
          var titleDisp = (m.id === "secret_ultimate" && topArtNameD) ? ((customArtD ? "自創絕學 · " : "絕學 · ") + topArtNameD) : m.name;
          var descDisp = (m.id === "secret_ultimate" && topArtDescD) ? topArtDescD : m.desc;
          if (m.id === "beast_art") {
            if (duelBeastMeta && duelBeastSt && duelBeastMeta.combatSkill) {
              var bBlUi = duelBeastSt.bloodlineLv || 0;
              titleDisp = "喚神獸 · " + duelBeastMeta.combatSkill.name + (bBlUi > 0 ? (" (返祖Lv." + bBlUi + ")") : "");
              descDisp = duelBeastMeta.name + "（Lv." + (duelBeastSt.lv || 1) + "）：" + duelBeastMeta.combatSkill.desc;
            } else {
              titleDisp = "喚御靈神獸神通（無出陣靈獸）";
              descDisp = "請先至「洞府 → 靈獸馴養園」收服並派遣靈獸出陣護法。";
            }
          }
          return '<button type="button" class="choice-btn-card' + clsExtra + '" data-duel-move="' + m.id + '"' + (disabled ? " disabled" : "") + '>' +
            "<strong>" + escHtml(titleDisp) + ((disabled && !noBeastAvail) ? "（已用）" : "") + badgeTxt + "</strong>" +
            "<span>" + escHtml(descDisp) + "</span>" +
          "</button>";
        }).join("") + "</div>" +
        (function () {
          var tInvD = w.talismans || {};
          var usedT = d.talismansUsed || 0;
          return '<div class="stat-card" style="margin:8px 0;padding:8px 10px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><strong class="accent-gold" style="font-size:12.5px;">隨身仙家戰符（本場已祭出 ' + usedT + '/2 張 · 血遁符不計次）</strong><span class="muted" style="font-size:11.5px;">可於洞府鑄器工坊繪製</span></div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' + (app.TALISMANS || []).map(function (tf) {
              var cntT = tInvD[tf.id] || 0;
              var disT = cntT < 1 || (usedT >= 2 && tf.id !== "void_escape");
              return '<button type="button" class="btn btn-outline btn-xs" style="border-color:' + tf.color + ';color:' + tf.color + ';" data-duel-talisman="' + tf.id + '"' + (disT ? " disabled" : "") + ' title="' + escHtml(tf.desc) + '">祭出「' + escHtml(tf.name) + '」(' + cntT + ')</button>';
            }).join("") + "</div></div>";
        })() +
        '<div style="display:flex;justify-content:flex-end;margin-bottom:10px;"><button type="button" class="btn btn-outline btn-sm" id="btn-duel-auto">一鍵策略快算結算</button></div>';

    var html =
      '<div class="duel-arena">' +
        '<div class="duel-fighter">' +
          '<div class="duel-fighter-head"><img src="' + app.getPortraitSrc(protag) + '" alt="" /><div><strong>' + escHtml(protag.name) + '</strong><div class="muted">武力 ' + app.formatNum(protag.atk) + "</div></div></div>" +
          '<div class="bar-track"><div class="bar-fill bar-jade" style="width:' + pPct + '%"></div></div>' +
          '<div class="muted">真元氣血：' + app.formatNum(d.pHp) + " / " + app.formatNum(d.pMaxHp) + "</div>" +
        "</div>" +
        '<div style="text-align:center;">' +
          '<div class="accent-gold" style="font-family:var(--font-serif);font-size:15px;font-weight:700;">第 ' + d.round + " / " + d.maxRounds + " 合</div>" +
          (!d.finished ? '<div class="duel-intent-pill" style="margin-top:6px;">敵方蓄勢意圖：<br/><strong>' + escHtml(intentObj.name) + "</strong></div>" : '<div class="rel-pill" style="margin-top:6px;">' + (d.escapedByTalisman ? "血遁脫險" : (d.won ? "大獲全勝" : "惜敗退走")) + "</div>") +
        "</div>" +
        '<div class="duel-fighter">' +
          '<div class="duel-fighter-head"><img src="' + app.getPortraitSrc(enemy) + '" alt="" /><div><strong>' + escHtml(enemy.name) + '</strong><div class="muted">武力 ' + app.formatNum(enemy.atk) + "</div></div></div>" +
          '<div class="bar-track"><div class="bar-fill bar-crimson" style="width:' + ePct + '%"></div></div>' +
          '<div class="muted">敵方真元：' + app.formatNum(d.eHp) + " / " + app.formatNum(d.eMaxHp) + "</div>" +
        "</div>" +
      "</div>" +
      movesHtml +
      '<div class="duel-log-box">' + d.log.map(function (line) { return "<div>" + escHtml(line) + "</div>"; }).join("") + "</div>";

    openSheet("仙家策略鬥法 · " + protag.name + " 對陣 " + enemy.name, html, "duel");
  }

  function openAuctionModal() {
    var auc = E.activeAuction;
    if (!auc) return;
    var w = E.world;
    var lot = auc.lots[auc.lotIndex];
    var rivalsHtml = (auc.rivalIds || []).map(function (rid) {
      var r = E.getPerson(rid);
      if (!r) return "";
      var willYield = r.known && r.love >= 75;
      return '<span class="rel-pill' + (willYield ? " rel-pill-near" : "") + '">' + escHtml(r.name) + "（" + escHtml(E.getSectJobText(r)) + (willYield ? " · 熟人會讓價" : "") + "）</span>";
    }).join(" ");

    var next12 = lot && lot.highestBidderId === null ? lot.basePrice : (lot ? Math.round(lot.currentBid * 1.12) : 0);
    var next25 = lot && lot.highestBidderId === null ? Math.round(lot.basePrice * 1.15) : (lot ? Math.round(lot.currentBid * 1.25) : 0);
    var hasWarnAuc = (w.divineWarnUntilDay || 0) > E.getTotalDays(w);
    var peekCostAuc = hasWarnAuc ? 0 : 60;
    var canPeekAuc = !!(lot && !lot.sold && !lot.peeked && w.money >= peekCostAuc);
    var canIntimAuc = !!(lot && !lot.sold && !auc.intimidated && w.protagonist && w.protagonist.levelL >= 1);

    var ctrlHtml = auc.finished
      ? '<div style="display:flex;justify-content:flex-end;margin-bottom:10px;"><button type="button" class="btn btn-gold" id="btn-auc-close">離開拍賣行</button></div>'
      : '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
          '<button type="button" class="btn btn-gold" data-auc-bid="0.12"' + (w.money < next12 ? " disabled" : "") + '>舉牌出價 (' + next12 + ' 靈石)</button>' +
          '<button type="button" class="btn btn-pink" data-auc-bid="0.25"' + (w.money < next25 ? " disabled" : "") + '>豪擲加價 (' + next25 + ' 靈石)</button>' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-auc-peek"' + (!canPeekAuc ? " disabled" : "") + '>' + (lot && lot.peeked ? "已窺明底價" : ("神識窺底 (" + (peekCostAuc === 0 ? "預警免費" : "60石") + ")")) + '</button>' +
          '<button type="button" class="btn btn-danger btn-sm" id="btn-auc-intimidate"' + (!canIntimAuc ? " disabled" : "") + '>' + (auc.intimidated ? "本場已施靈壓" : (w.protagonist && w.protagonist.levelL < 1 ? "靈壓鎮場 (需築基)" : "包廂靈壓鎮場 (限1次)")) + '</button>' +
          '<button type="button" class="btn btn-ghost" id="btn-auc-pass">放棄此件拍品</button>' +
        "</div>";

    var html =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">' +
        '<span>拍品進度：<strong>第 ' + (auc.lotIndex + 1) + " / " + auc.lots.length + " 件</strong></span>" +
        '<span>你的靈石：<strong class="accent-gold">' + app.formatNum(w.money) + "</strong></span>" +
      "</div>" +
      '<div style="margin-bottom:10px;"><span class="muted">同場貴賓競拍者：</span>' + rivalsHtml + "</div>" +
      (lot ? (
        '<div class="auction-lot-card">' +
          '<div class="stat-row"><strong class="accent-gold" style="font-size:17px;">' + escHtml(lot.name) + '</strong><span class="abode-lv-badge">當前最高：' + escHtml(lot.highestBidderName) + "</span></div>" +
          '<div class="item-card-desc" style="margin-top:6px;">' + escHtml(lot.desc) + "</div>" +
          (lot.peeked ? ('<div class="accent-jade" style="margin-top:6px;font-size:12.5px;">神識窺底結果：對手心理極限約 ' + lot.maxRivalBid + ' 靈石（已受靈識干擾壓低）</div>') : "") +
          '<div style="margin-top:10px;display:flex;align-items:baseline;gap:10px;"><span class="muted">當前拍價</span><span class="auction-bid-price">' + lot.currentBid + " 靈石</span></div>" +
        "</div>"
      ) : "") +
      ctrlHtml +
      '<div class="duel-log-box">' + auc.log.map(function (line) { return "<div>" + escHtml(line) + "</div>"; }).join("") + "</div>";

    openSheet("修真界地下珍寶拍賣行（即時喊價）", html, "auction");
  }

  // --- 7b. All Logs Modal (with Keyword Search & Category Filter) ---
  function openAllLogsModal() {
    var w = E.world;
    var filtered = w.logs.filter(function (item) {
      if (logSearchState.cat === "preg" && item.highlight !== "pregnant" && item.text.indexOf("孕") === -1 && item.text.indexOf("誕") === -1) return false;
      if (logSearchState.cat === "dual" && item.text.indexOf("雙修") === -1 && item.text.indexOf("合歡") === -1 && item.text.indexOf("處男膜") === -1) return false;
      if (logSearchState.cat === "bt" && item.text.indexOf("突破") === -1 && item.text.indexOf("飛升") === -1) return false;
      if (logSearchState.cat === "drama" && item.highlight !== "danger" && item.text.indexOf("修羅場") === -1 && item.text.indexOf("囚禁") === -1) return false;
      if (logSearchState.q && item.text.indexOf(logSearchState.q) === -1) return false;
      return true;
    });

    var toolbar =
      '<div class="filter-toolbar">' +
        '<input type="text" id="log-search-inp" placeholder="搜尋履歷關鍵字或姓名..." value="' + escHtml(logSearchState.q) + '" style="max-width:240px;" />' +
        '<button type="button" class="filter-chip' + (logSearchState.cat === "all" ? " active" : "") + '" data-lcat="all">全部 (' + w.logs.length + ')</button>' +
        '<button type="button" class="filter-chip' + (logSearchState.cat === "preg" ? " active" : "") + '" data-lcat="preg">懷孕誕子</button>' +
        '<button type="button" class="filter-chip' + (logSearchState.cat === "dual" ? " active" : "") + '" data-lcat="dual">雙修合歡</button>' +
        '<button type="button" class="filter-chip' + (logSearchState.cat === "bt" ? " active" : "") + '" data-lcat="bt">境界突破</button>' +
        '<button type="button" class="filter-chip' + (logSearchState.cat === "drama" ? " active" : "") + '" data-lcat="drama">修羅場危局</button>' +
      "</div>";

    var rows = filtered.length ? filtered.map(function (item) {
      var cls = "log-entry" + (item.highlight ? " hl-" + item.highlight : "");
      return '<div class="' + cls + '"><span class="log-date">' + escHtml(item.date) + "</span>" + formatLogHtml(item.text) + "</div>";
    }).join("") : '<div class="empty-state">查無符合條件的履歷記錄。</div>';

    openSheet("全部天下履歷（符合 " + filtered.length + " 條）", toolbar + '<div style="display:flex;flex-direction:column;gap:8px;">' + rows + "</div>", "logs");
  }

  // --- 8. Config & Offline Save Management Modal ---
  function openConfigModal() {
    var w = E.world;
    var cfg = w.config;
    var html =
      '<div class="config-row"><div><strong>古風多情境配樂（日常／溫存／鬥法／仙域）</strong></div>' +
        '<button type="button" class="btn btn-sm ' + (cfg.music ? "btn-gold" : "btn-ghost") + '" id="cfg-music">' + (cfg.music ? "開" : "關") + "</button></div>" +
      '<div class="config-row"><div><strong>主音量調節（<span id="cfg-vol-val">' + Math.round((cfg.volume !== undefined ? cfg.volume : 0.75) * 100) + '</span>%）</strong></div>' +
        '<input type="range" id="cfg-volume" min="0" max="100" value="' + Math.round((cfg.volume !== undefined ? cfg.volume : 0.75) * 100) + '" style="width:150px;" /></div>' +
      '<div class="config-row"><div><strong>互動音效</strong></div>' +
        '<button type="button" class="btn btn-sm ' + (cfg.sfx ? "btn-gold" : "btn-ghost") + '" id="cfg-sfx">' + (cfg.sfx ? "開" : "關") + "</button></div>" +
      '<div class="config-row"><div><strong>過濾履歷（僅顯示主角相關且隱藏生日禮）</strong></div>' +
        '<button type="button" class="btn btn-sm ' + (cfg.filterLogs ? "btn-gold" : "btn-ghost") + '" id="cfg-filter">' + (cfg.filterLogs ? "開" : "關") + "</button></div>" +
      '<div class="config-row"><div><strong>自動存檔週期</strong></div>' +
        '<select id="cfg-autosave" style="width:140px;">' +
          [1, 5, 30, 100].map(function (y) { return '<option value="' + y + '"' + (cfg.autoSaveYears === y ? " selected" : "") + '>每 ' + y + " 年</option>"; }).join("") +
        "</select></div>" +

      '<div class="config-row"><div><strong>關注人物人數上限</strong></div>' +
        '<select id="cfg-maxstar" style="width:140px;">' +
          [10, 15, 20].map(function (n) { return '<option value="' + n + '"' + ((cfg.maxStarred || 10) === n ? " selected" : "") + ">" + n + " 人</option>"; }).join("") +
        "</select></div>" +

      '<div class="config-row"><div><strong>雙修劇情預設篇幅</strong></div>' +
        '<button type="button" class="btn btn-sm ' + (cfg.intimateLength === "long" ? "btn-pink" : "btn-outline") + '" id="cfg-intimate-len">' + (cfg.intimateLength === "long" ? "深度長篇 (2P 1500-2000 / NP 3000+)" : "精簡速覽") + "</button></div>" +

      '<div class="config-row"><div><strong>長篇親密敘事氛圍偏好</strong></div>' +
        '<select id="cfg-narrative-pref" style="width:175px;">' +
          [
            { id: "balanced", label: "均衡多變（預設隨機）" },
            { id: "romantic", label: "溫情浪漫（偏好綿長溫存）" },
            { id: "intense", label: "修羅張力（偏好強勢掌控）" },
            { id: "prop_play", label: "秘器助興（偏好靈繩玉勢香）" }
          ].map(function (o) {
            return '<option value="' + o.id + '"' + ((cfg.narrativePref || "balanced") === o.id ? " selected" : "") + ">" + o.label + "</option>";
          }).join("") +
        "</select></div>" +

      '<div class="config-row"><div><strong>網頁介面整體字體大小</strong></div>' +
        '<select id="cfg-ui-font" style="width:160px;">' +
          [
            { id: "md", label: "標準字體" },
            { id: "lg", label: "大字護眼（預設）" },
            { id: "xl", label: "特大清晰字體" }
          ].map(function (o) {
            return '<option value="' + o.id + '"' + ((cfg.uiFontSize || "lg") === o.id ? " selected" : "") + ">" + o.label + "</option>";
          }).join("") +
        "</select></div>" +

      '<div class="config-row"><div><strong>全螢幕仙俠水墨情境背景</strong></div>' +
        '<select id="cfg-bg-theme" style="width:205px;">' +
          (app.AMBIENT_BACKGROUNDS || []).map(function (bg) {
            return '<option value="' + bg.id + '"' + ((cfg.bgTheme || "auto") === bg.id ? " selected" : "") + ">" + escHtml(bg.name) + "</option>";
          }).join("") +
        "</select></div>" +

      '<div class="config-row"><div><strong>四季飄景（春櫻／夏螢／秋楓／冬雪／仙域星塵）</strong></div>' +
        '<button type="button" class="btn btn-sm ' + (cfg.petals !== false ? "btn-gold" : "btn-ghost") + '" id="cfg-petals">' + (cfg.petals !== false ? "開" : "關") + "</button></div>" +
      '<div class="config-row"><div><strong>一般隨機小事件彈窗自動暫停掛機</strong></div>' +
        '<button type="button" class="btn btn-sm ' + (cfg.autoPauseMinorEvents !== false ? "btn-gold" : "btn-ghost") + '" id="cfg-pause-minor">' + (cfg.autoPauseMinorEvents !== false ? "開" : "關") + "</button></div>" +
      '<div class="config-row"><div><strong>玉簡新來信紅點與提示音</strong></div>' +
        '<button type="button" class="btn btn-sm ' + (cfg.notifyOnSlip !== false ? "btn-gold" : "btn-ghost") + '" id="cfg-notify-slip">' + (cfg.notifyOnSlip !== false ? "開" : "關") + "</button></div>" +

      (function () {
        var wr = w.worldRules || { pregnancyRate: 0.15, eventFreq: 1.0, allowProtagCauldron: true, lifespanScale: 1.0 };
        return '<div class="profile-section"><h4>修仙世界自訂規則（即時生效 · 隨存檔保存）</h4>' +
          '<div class="config-row"><div><strong>親密內射基礎懷孕機率</strong></div>' +
            '<select id="cfg-rule-preg" style="width:170px;">' +
              [
                { v: "0", label: "0%（絕育純戀）" },
                { v: "0.15", label: "15%（標準設定）" },
                { v: "0.3", label: "30%（易孕體質）" },
                { v: "0.5", label: "50%（多子多福）" }
              ].map(function (o) {
                return '<option value="' + o.v + '"' + (Math.abs((wr.pregnancyRate !== undefined ? wr.pregnancyRate : 0.15) - parseFloat(o.v)) < 0.01 ? " selected" : "") + ">" + o.label + "</option>";
              }).join("") +
            "</select></div>" +
          '<div class="config-row"><div><strong>隨機風波與修羅場頻率</strong></div>' +
            '<select id="cfg-rule-freq" style="width:170px;">' +
              [
                { v: "0.6", label: "清幽種田（0.6倍）" },
                { v: "1", label: "標準節奏（1.0倍）" },
                { v: "1.5", label: "風波頻起（1.5倍）" }
              ].map(function (o) {
                return '<option value="' + o.v + '"' + (Math.abs((wr.eventFreq || 1.0) - parseFloat(o.v)) < 0.05 ? " selected" : "") + ">" + o.label + "</option>";
              }).join("") +
            "</select></div>" +
          '<div class="config-row"><div><strong>壽元總長倍率（調整全界壽限）</strong></div>' +
            '<select id="cfg-rule-life" style="width:170px;">' +
              [
                { v: "1.6", label: "長生悠閒（×1.6 壽元）" },
                { v: "1", label: "標準壽元（×1.0）" },
                { v: "0.7", label: "緊湊輪迴（×0.7 壽元）" }
              ].map(function (o) {
                return '<option value="' + o.v + '"' + (Math.abs((wr.lifespanScale || 1.0) - parseFloat(o.v)) < 0.05 ? " selected" : "") + ">" + o.label + "</option>";
              }).join("") +
            "</select></div>" +
          '<div class="config-row"><div><strong>高危機制：允許主角戰敗遭強擄淪為爐鼎</strong></div>' +
            '<button type="button" class="btn btn-sm ' + (wr.allowProtagCauldron !== false ? "btn-gold" : "btn-ghost") + '" id="cfg-rule-cauld">' + (wr.allowProtagCauldron !== false ? "開啟（真實高危）" : "關閉（免淪爐鼎）") + "</button></div>" +
        "</div>";
      })() +

      (function () {
        var heirs = E.getEligibleHeirs();
        if (!heirs.length) return "";
        return '<div class="profile-section"><h4>薪火相傳 · 子嗣繼承衣缽（當前第 ' + (w.generation || 1) + ' 代）</h4>' +
          '<div class="muted" style="margin-bottom:8px;">選擇一位已年滿 15 歲的在世愛子接任新主角，保留全部現存修士、洞府設施、族譜與庫存續寫下一代傳奇：</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
            heirs.map(function (h) {
              return '<button type="button" class="btn btn-gold btn-sm" data-inherit-child="' + h.id + '">由 ' + escHtml(h.name) + '（' + h.age + '歲 · ' + escHtml(E.getSectJobText(h)) + '）繼承衣缽</button>';
            }).join("") +
          "</div></div>";
      })() +

      '<div class="profile-section"><h4>離線存檔、自動快照與檔案備份（當前槽位：存檔槽 ' + (w.activeSlot || 1) + '）</h4>' +
        (function () {
          var bm = E.getAutoBackupMeta ? E.getAutoBackupMeta() : null;
          return bm ? '<div class="muted" style="margin-bottom:8px;">最近自動快照：' + escHtml(bm.name) + '（第 ' + bm.year + ' 年 · ' + escHtml(bm.realm) + ' · ' + escHtml(bm.savedAt) + '）</div>' : "";
        })() +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
          '<button type="button" class="btn btn-gold" id="cfg-save-now">立即儲存至目前槽位</button>' +
          '<button type="button" class="btn btn-outline" id="cfg-open-slots">多槽位存檔／讀取 (5槽)</button>' +
          '<button type="button" class="btn btn-secondary" id="cfg-restore-backup">還原最近自動快照</button>' +
          '<button type="button" class="btn btn-secondary" id="cfg-export-json">匯出本機存檔 (.json)</button>' +
          '<button type="button" class="btn btn-outline" id="cfg-import-json">匯入本機存檔 (.json)</button>' +
          '<input type="file" id="cfg-import-file" accept=".json" class="hidden" />' +
        "</div>" +
      "</div>" +

      '<div class="profile-section"><h4>遊玩說明與快捷鍵</h4>' +
        '<div class="muted" style="line-height:1.8;">' +
          "1. 介面中所有<strong class=\"accent-gold\">金色人物名稱</strong>均可點擊查看詳情，人物詳情與雙修視窗點擊頭像可放大鑑賞高清立繪。<br/>" +
          "2. 全男修仙界中每位男修皆具「攻／受／互攻」定位與「後穴處男膜」狀態；受方初次承歡將觸發專屬初破處男膜劇情；親密內射時受方預設精準判定 <strong>15%</strong> 機率懷孕（可於坊市購得送子靈香、安胎靈丹與避子靈茶調控）。<br/>" +
          "3. 與未失元陽的男修初次雙修可汲取陽氣，用於升級三大宗門功法（《上善訣》30 級解鎖妖修、60 級解鎖魔修）、提升突破率與延壽。<br/>" +
          "4. <strong>鍵盤快捷鍵</strong>：空白鍵（暫停／繼續）、數字鍵 1～4（切換流速慢／普／快／極快）、E 鍵（手動探索推進）、Esc 鍵（關閉視窗／鑑賞燈箱）。" +
        "</div>" +
      "</div>" +

      '<div class="profile-section" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
        '<span class="muted">當前第 ' + w.reincarnation + ' 世 · 全離線單機版 <strong class="accent-gold">v93</strong></span>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-outline btn-sm" id="cfg-force-update" title="清除瀏覽器舊離線快取並重載最新版（完整保留全部存檔）">強制更新版本（清快取·留存檔）</button>' +
          '<button type="button" class="btn btn-outline" id="cfg-back-title">返回標題</button>' +
          '<button type="button" class="btn btn-danger" id="cfg-restart">開啟新輪迴（重開）</button>' +
        "</div>" +
      "</div>";

    openSheet("系統設定與存檔管理", html, "config");

    $("cfg-music").addEventListener("click", function () {
      cfg.music = !cfg.music;
      app.Audio.setMusic(cfg.music);
      openConfigModal();
    });
    if ($("cfg-volume")) {
      $("cfg-volume").addEventListener("input", function (ev) {
        var pct = parseInt(ev.target.value, 10) || 0;
        cfg.volume = pct / 100;
        if ($("cfg-vol-val")) $("cfg-vol-val").textContent = pct;
        if (app.Audio && app.Audio.setVolume) app.Audio.setVolume(cfg.volume);
        E.saveGame(true);
      });
    }
    $("cfg-sfx").addEventListener("click", function () {
      cfg.sfx = !cfg.sfx;
      app.Audio.setSfx(cfg.sfx);
      openConfigModal();
    });
    $("cfg-filter").addEventListener("click", function () {
      cfg.filterLogs = !cfg.filterLogs;
      renderLogsPanel(true);
      openConfigModal();
    });
    $("cfg-autosave").addEventListener("change", function (ev) {
      cfg.autoSaveYears = parseInt(ev.target.value, 10) || 5;
      E.saveGame(true);
    });
    $("cfg-maxstar").addEventListener("change", function (ev) {
      cfg.maxStarred = parseInt(ev.target.value, 10) || 10;
      E.saveGame(true);
      renderCenterPanel();
      showToast("關注人數上限已調整為 " + cfg.maxStarred + " 人！");
    });
    $("cfg-intimate-len").addEventListener("click", function () {
      cfg.intimateLength = cfg.intimateLength === "long" ? "standard" : "long";
      E.saveGame(true);
      openConfigModal();
    });
    if ($("cfg-narrative-pref")) {
      $("cfg-narrative-pref").addEventListener("change", function (ev) {
        cfg.narrativePref = ev.target.value || "balanced";
        E.saveGame(true);
        showToast("已調整長篇親密敘事氛圍偏好！");
      });
    }
    if ($("cfg-ui-font")) {
      $("cfg-ui-font").addEventListener("change", function (ev) {
        cfg.uiFontSize = ev.target.value || "lg";
        applyUiFontSize(cfg.uiFontSize);
        E.saveGame(true);
        showToast("已切換網頁介面字體大小！");
      });
    }
    if ($("cfg-bg-theme")) {
      $("cfg-bg-theme").addEventListener("change", function (ev) {
        cfg.bgTheme = ev.target.value || "auto";
        applyAmbientBg(cfg.bgTheme);
        E.saveGame(true);
        showToast("已切換全螢幕仙俠水墨情境背景！");
      });
    }
    $("cfg-petals").addEventListener("click", function () {
      cfg.petals = cfg.petals === false ? true : false;
      E.saveGame(true);
      openConfigModal();
    });
    if ($("cfg-pause-minor")) {
      $("cfg-pause-minor").addEventListener("click", function () {
        cfg.autoPauseMinorEvents = cfg.autoPauseMinorEvents === false ? true : false;
        E.saveGame(true);
        openConfigModal();
      });
    }
    if ($("cfg-notify-slip")) {
      $("cfg-notify-slip").addEventListener("click", function () {
        cfg.notifyOnSlip = cfg.notifyOnSlip === false ? true : false;
        E.saveGame(true);
        openConfigModal();
      });
    }
    if ($("cfg-rule-preg")) {
      $("cfg-rule-preg").addEventListener("change", function (ev) {
        E.setWorldRule("pregnancyRate", parseFloat(ev.target.value));
        showToast("已調整內射基礎懷孕率至 " + Math.round(parseFloat(ev.target.value) * 100) + "%！");
      });
    }
    if ($("cfg-rule-freq")) {
      $("cfg-rule-freq").addEventListener("change", function (ev) {
        E.setWorldRule("eventFreq", parseFloat(ev.target.value));
        showToast("已調整隨機事件與風波頻率！");
      });
    }
    if ($("cfg-rule-life")) {
      $("cfg-rule-life").addEventListener("change", function (ev) {
        E.setWorldRule("lifespanScale", parseFloat(ev.target.value));
        showToast("已調整全界修真壽元倍率！");
      });
    }
    if ($("cfg-rule-cauld")) {
      $("cfg-rule-cauld").addEventListener("click", function () {
        var curC = !(w.worldRules && w.worldRules.allowProtagCauldron === false);
        E.setWorldRule("allowProtagCauldron", !curC);
        showToast(!curC ? "已開啟主角遭強擄淪為爐鼎高危機制！" : "已關閉主角淪為爐鼎（戰敗將觸發保命玉佩遁走）！");
        openConfigModal();
      });
    }
    $("cfg-save-now").addEventListener("click", function () { E.saveGame(false); openConfigModal(); });
    $("cfg-open-slots").addEventListener("click", function () { openSaveSlotsModal(false); });
    if ($("cfg-restore-backup")) {
      $("cfg-restore-backup").addEventListener("click", function () {
        if (E.restoreAutoBackupSnapshot && E.restoreAutoBackupSnapshot()) {
          closeSheet();
          renderAll();
        }
      });
    }
    $("cfg-export-json").addEventListener("click", function () {
      var blob = new Blob([E.serializeWorld()], { type: "application/json;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "修煉手札_" + w.protagonist.name + "_第" + w.year + "年.json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast("已匯出離線存檔檔案！");
    });
    $("cfg-import-json").addEventListener("click", function () { $("cfg-import-file").click(); });
    $("cfg-import-file").addEventListener("change", function (ev) {
      var file = ev.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        if (E.importSaveJson(reader.result)) {
          showToast("匯入存檔成功！");
          closeSheet();
          renderAll();
        } else {
          showToast("匯入失敗：存檔檔案格式不正確。");
        }
      };
      reader.readAsText(file);
    });
    if ($("cfg-force-update")) {
      $("cfg-force-update").addEventListener("click", function () {
        E.saveGame(true);
        showToast("已自動備份存檔，正在清除舊版離線快取並重新載入最新版……");
        var reloadFresh = function () {
          try {
            var base = window.location.href.split("#")[0].split("?")[0];
            window.location.replace(base + "?v=93&t=" + Date.now());
          } catch (e) {
            window.location.reload();
          }
        };
        var jobs = [];
        try {
          if ("serviceWorker" in navigator && navigator.serviceWorker.getRegistrations) {
            jobs.push(navigator.serviceWorker.getRegistrations().then(function (regs) {
              return Promise.all(regs.map(function (r) { return r.unregister(); }));
            }).catch(function () {}));
          }
          if (window.caches && caches.keys) {
            jobs.push(caches.keys().then(function (keys) {
              return Promise.all(keys.map(function (k) { return caches.delete(k); }));
            }).catch(function () {}));
          }
        } catch (e) {}
        Promise.all(jobs).then(reloadFresh, reloadFresh);
      });
    }
    $("cfg-back-title").addEventListener("click", function () {
      E.saveGame(true);
      returnToStartScreen();
    });
    $("cfg-restart").addEventListener("click", function () {
      // Seal Past-Life Cave Abode Relic & carry over Soul Bond lover into next reincarnation!
      if (E.savePastLifeRelic) E.savePastLifeRelic();
      var soulLover = E.getAllPersons().find(function (p) { return !p.isProtagonist && p.tags && p.tags.indexOf(30) !== -1; });
      var nextReinc = (w.reincarnation || 1) + 1;
      var protag = w.protagonist;
      E.createNewWorld({
        name: protag.name,
        role: protag.role,
        age: 18,
        birthMonth: protag.birthMonth,
        birthDay: protag.birthDay,
        portraitKey: protag.portraitKey,
        portraitVariant: protag.portraitVariant,
        reincarnation: nextReinc,
        soulBondCarryName: soulLover ? soulLover.name : null
      });
      closeSheet();
      renderAll();
      showToast("已開啟第 " + nextReinc + " 世新輪迴！");
    });
  }

  // --- 9. Event Decision / Child Naming Modal ---
  function showEventModal(modal) {
    if (!modal) return;
    $("modal-event-title").textContent = modal.title || "奇遇事件";
    var modalBannerObj = (modal.bannerKey && app.SCENE_BANNERS && app.SCENE_BANNERS[modal.bannerKey]) ? app.SCENE_BANNERS[modal.bannerKey] : null;
    var bodyHtml = (modalBannerObj ? renderSceneBannerHtml(modalBannerObj, modal.bannerTag || modalBannerObj.name) : "") +
      '<div style="white-space:pre-line;line-height:1.8;">' + escHtml(modal.body) + "</div>";
    var footerHtml = "";

    if (modal.type === "confirm") {
      footerHtml =
        '<button type="button" class="btn btn-ghost" id="ev-btn-no">' + escHtml(modal.noText || "否") + "</button>" +
        '<button type="button" class="btn btn-gold" id="ev-btn-yes">' + escHtml(modal.yesText || "是") + "</button>";
    } else if (modal.type === "choices" && modal.choices) {
      bodyHtml += '<div class="choice-stack">' + modal.choices.map(function (ch, idx) {
        return '<button type="button" class="choice-btn-card" data-modal-choice="' + idx + '">' +
          "<strong>" + escHtml(ch.label) + "</strong>" +
          (ch.desc ? "<span>" + escHtml(ch.desc) + "</span>" : "") +
        "</button>";
      }).join("") + "</div>";
      footerHtml = '<span class="muted">請選擇你的回應</span>';
    } else if (modal.type === "sectPicker") {
      var pickSectIds = app.SECT_LIST.slice();
      if (E.world && E.world.customSectName && app.SECTS[100]) pickSectIds.unshift(100);
      bodyHtml += '<div class="sect-picker-grid">' + pickSectIds.map(function (fid) {
        var s = app.SECTS[fid];
        return '<button type="button" class="sect-pick-btn" data-pick-sect="' + fid + '">' +
          '<strong style="color:' + s.accent + '">' + escHtml(s.name) + '</strong> <span class="muted">(' + s.type + ')</span>' +
        "</button>";
      }).join("") + "</div>";
      footerHtml = '<span class="muted">擇定宗門後，成年立繪將自動換穿該宗門服飾</span>';
    } else if (modal.type === "namePicker") {
      bodyHtml += '<div class="name-choice-grid">' + modal.choices.map(function (n) {
        return '<button type="button" class="btn btn-outline" data-pick-name="' + escHtml(n) + '">' + escHtml(n) + "</button>";
      }).join("") + "</div>";
      footerHtml = '<button type="button" class="btn btn-ghost" id="ev-btn-reroll">換一批名冊佳名</button>';
    } else {
      footerHtml = '<button type="button" class="btn btn-gold" id="ev-btn-ok">確定</button>';
    }

    $("modal-event-body").innerHTML = bodyHtml;
    $("modal-event-footer").innerHTML = footerHtml;
    $("modal-backdrop").classList.remove("hidden");
    $("modal-event").classList.remove("hidden");
    syncUiPause();

    var resolved = false;
    function safeResolve(act, extra) {
      if (resolved) return;
      resolved = true;
      E.resolveCurrentModal(act, extra);
    }
    if ($("ev-btn-yes")) $("ev-btn-yes").addEventListener("click", function () { safeResolve("yes"); });
    if ($("ev-btn-no")) $("ev-btn-no").addEventListener("click", function () { safeResolve("no"); });
    if ($("ev-btn-ok")) $("ev-btn-ok").addEventListener("click", function () { safeResolve("ok"); });
    if ($("ev-btn-reroll")) {
      $("ev-btn-reroll").addEventListener("click", function () {
        modal.choices = app.getAvailableNames(E.world, 6);
        showEventModal(modal);
      });
    }
    var choiceBtns = $("modal-event-body").querySelectorAll("[data-modal-choice]");
    for (var ci = 0; ci < choiceBtns.length; ci++) {
      choiceBtns[ci].addEventListener("click", function () {
        var cIdx = parseInt(this.getAttribute("data-modal-choice"), 10);
        safeResolve("choice", modal.choices[cIdx]);
      });
    }
    var sectBtns = $("modal-event-body").querySelectorAll("[data-pick-sect]");
    for (var si = 0; si < sectBtns.length; si++) {
      sectBtns[si].addEventListener("click", function () {
        var fid = parseInt(this.getAttribute("data-pick-sect"), 10);
        safeResolve("pickSect", fid);
        showToast("已將愛子送入「" + app.SECTS[fid].name + "」拜師學藝！");
      });
    }
    var pickBtns = $("modal-event-body").querySelectorAll("[data-pick-name]");
    for (var i = 0; i < pickBtns.length; i++) {
      pickBtns[i].addEventListener("click", function () {
        var chosen = this.getAttribute("data-pick-name");
        safeResolve("pickName", chosen);
        showToast("已為愛子賜名「" + chosen + "」！");
      });
    }
    var cgZoomBtns = $("modal-event-body").querySelectorAll("[data-gal-zoom]");
    for (var cz = 0; cz < cgZoomBtns.length; cz++) {
      cgZoomBtns[cz].addEventListener("click", function () {
        var zSrc = this.getAttribute("data-gal-zoom");
        var zName = this.getAttribute("data-gal-name") || "劇情CG";
        var zMeta = this.getAttribute("data-gal-meta") || "原創修仙劇情CG高清鑑賞";
        var zKey = this.getAttribute("data-cg-key");
        if (zKey && E.markStoryCgSeen) E.markStoryCgSeen(zKey);
        openLightbox(zSrc, zName, zMeta);
      });
    }
  }

  // ================= GLOBAL EVENT BINDINGS =================

  function bindEvents() {
    function markPointerDown() {
      isPointerDown = true;
      if (pointerResetTimer) clearTimeout(pointerResetTimer);
      pointerResetTimer = setTimeout(function () { isPointerDown = false; }, 1200);
    }
    function markPointerUp() {
      isPointerDown = false;
      if (pointerResetTimer) { clearTimeout(pointerResetTimer); pointerResetTimer = null; }
    }
    document.addEventListener("pointerdown", markPointerDown);
    document.addEventListener("pointerup", markPointerUp);
    document.addEventListener("pointercancel", markPointerUp);
    document.addEventListener("touchstart", markPointerDown, { passive: true });
    document.addEventListener("touchend", markPointerUp, { passive: true });
    document.addEventListener("touchcancel", markPointerUp, { passive: true });

    // Topbar controls
    $("btn-pause").addEventListener("click", function () { app.Audio.unlock(); E.togglePause(); });
    document.querySelectorAll(".btn-speed").forEach(function (btn) {
      btn.addEventListener("click", function () {
        app.Audio.unlock();
        E.setSpeed(parseInt(btn.getAttribute("data-speed"), 10));
      });
    });
    $("btn-skip-10").addEventListener("click", function () { app.Audio.unlock(); E.advanceDays(10); });
    $("btn-skip-30").addEventListener("click", function () { app.Audio.unlock(); E.advanceDays(30); });

    $("nav-people").addEventListener("click", function () { app.Audio.click(); openPeopleModal(); });
    $("btn-open-people-quick").addEventListener("click", function () { app.Audio.click(); openPeopleModal(); });
    $("nav-items").addEventListener("click", function () { app.Audio.click(); openItemsModal(); });
    if ($("nav-abode")) $("nav-abode").addEventListener("click", function () { app.Audio.click(); openAbodeModal(); });
    if ($("nav-map")) $("nav-map").addEventListener("click", function () { app.Audio.click(); openWorldMapModal(); });
    if ($("nav-gazette")) $("nav-gazette").addEventListener("click", function () { app.Audio.click(); openGazetteModal(0); });
    if ($("nav-slips")) $("nav-slips").addEventListener("click", function () { app.Audio.click(); openJadeSlipsModal(); });
    if ($("nav-immortal")) $("nav-immortal").addEventListener("click", function () { app.Audio.click(); openImmortalModal(); });
    if ($("starred-filter-bar")) {
      $("starred-filter-bar").addEventListener("click", function (ev) {
        var chip = ev.target.closest("[data-sfilter]");
        if (!chip) return;
        starFilter = chip.getAttribute("data-sfilter");
        $("starred-filter-bar").querySelectorAll("[data-sfilter]").forEach(function (b) {
          b.classList.toggle("active", b === chip);
        });
        renderCenterPanel();
      });
    }
    if ($("btn-batch-greet")) $("btn-batch-greet").addEventListener("click", function () { app.Audio.unlock(); E.batchGreetStarred(); });
    if ($("nav-expedition")) $("nav-expedition").addEventListener("click", function () { app.Audio.click(); openExpeditionModal(); });
    if ($("nav-sect-tasks")) $("nav-sect-tasks").addEventListener("click", function () { app.Audio.click(); openSectTasksModal(); });
    if ($("btn-protag-prenatal")) $("btn-protag-prenatal").addEventListener("click", function () { E.carePregnant(0); });
    if ($("btn-protag-prenatal-story")) $("btn-protag-prenatal-story").addEventListener("click", function () {
      if (E.triggerPrenatalBondingEvent) E.triggerPrenatalBondingEvent(0, true);
    });
    if ($("btn-protag-abort-enemy")) $("btn-protag-abort-enemy").addEventListener("click", function () {
      if (E.terminateEnemyPregnancy) E.terminateEnemyPregnancy(false);
    });
    if ($("btn-protag-postpartum")) $("btn-protag-postpartum").addEventListener("click", function () { E.carePostpartum(0); });
    if ($("btn-open-lifespan-panel")) $("btn-open-lifespan-panel").addEventListener("click", function () {
      app.Audio.click();
      expeditionTab = "scheme";
      openExpeditionModal();
    });
    $("nav-ranking").addEventListener("click", function () { app.Audio.click(); openRankingModal(); });
    $("nav-memories").addEventListener("click", function () { app.Audio.click(); openMemoriesModal(); });
    $("nav-config").addEventListener("click", function () { app.Audio.click(); openConfigModal(); });
    if ($("nav-hub")) $("nav-hub").addEventListener("click", function () { app.Audio.click(); openHubMenuModal(); });
    if ($("btn-mob-top-slips")) $("btn-mob-top-slips").addEventListener("click", function () { app.Audio.click(); openJadeSlipsModal(); });
    if ($("btn-mob-top-hub")) $("btn-mob-top-hub").addEventListener("click", function () { app.Audio.click(); openHubMenuModal(); });
    if ($("hud-tox-cell")) {
      $("hud-tox-cell").addEventListener("click", function (ev) {
        ev.stopPropagation();
        app.Audio.click();
        var toxC = Math.round((E.world && E.world.pillToxicity) || 0);
        if (toxC >= 20) {
          abodeTab = "facility";
          openAbodeModal();
          showToast("當前丹毒 " + toxC + "（≥40 降突破率 -6%、≥75 降 -15% 兼靈氣減速），可在洞府進行靈泉洗髓或藥王清毒！");
        } else {
          showToast("目前體內丹毒 " + toxC + "（清朗無礙）；長期連續服丹將累積丹毒，可於洞府靈泉排毒！");
        }
      });
    }
    if ($("log-filter-bar")) {
      $("log-filter-bar").addEventListener("click", function (ev) {
        var lChip = ev.target.closest("[data-lfilter]");
        if (!lChip) return;
        app.Audio.click();
        logFilterMode = lChip.getAttribute("data-lfilter") || "all";
        if (E.world && E.world.config) E.world.config.filterLogs = (logFilterMode === "protag");
        $("log-filter-bar").querySelectorAll("[data-lfilter]").forEach(function (b) {
          b.classList.toggle("active", b === lChip);
        });
        renderLogsPanel(true);
      });
    }
    $("btn-all-logs").addEventListener("click", function () { app.Audio.click(); openAllLogsModal(); });

    function triggerProtagBreakthrough() {
      var protag = E.world && E.world.protagonist;
      if (!protag) return;
      var isMajor = (protag.levelL === 0 && protag.levelS >= 9) || (protag.levelL > 0 && protag.levelS >= 3);
      var ready = protag.exp >= E.getMaxExp(protag);
      if (isMajor && ready && E.getRealmQuestStatus) {
        var rqCheck = E.getRealmQuestStatus(protag.levelL);
        if (!rqCheck.allDone) {
          var todoTasks = rqCheck.tasks.filter(function (t) { return !t.done; });
          var lines = rqCheck.tasks.map(function (t) {
            var mark = t.done ? "[已圓滿] " : "[未完成] ";
            var prog = t.done ? "" : (t.progressText ? ("（目前：" + t.progressText + "）") : ("（" + t.cur + "/" + t.target + "）"));
            return mark + t.title + prog;
          });
          var qChoices = [];
          var addedTargets = {};
          todoTasks.forEach(function (t) {
            if (t.jumpTarget && !addedTargets[t.jumpTarget]) {
              addedTargets[t.jumpTarget] = true;
              qChoices.push({
                label: "立刻前往：" + (t.jumpLabel || "推進試煉"),
                desc: t.title + (t.progressText ? (" · " + t.progressText) : ""),
                jumpTarget: t.jumpTarget
              });
            }
          });
          // If an exp+tower task lacks both, also offer direct Tower shortcut alongside Realms
          todoTasks.forEach(function (t) {
            if (/^expAndTower/.test(t.metric || "")) {
              if (!addedTargets.tower) {
                addedTargets.tower = true;
                qChoices.push({ label: "立刻前往：挑戰試煉塔", desc: "檢視並挑戰對應層數之試煉塔", jumpTarget: "tower" });
              }
              if (!addedTargets.realms) {
                addedTargets.realms = true;
                qChoices.push({ label: "立刻前往：秘境歷練", desc: "進入九州秘境累計探索次數", jumpTarget: "realms" });
              }
            }
          });
          qChoices.push({ label: "稍後再行突破", desc: "先關閉此提示視窗", jumpTarget: "" });
          E.queueModal({
            type: "choices",
            bypassCooldown: true,
            title: "大境試煉尚待圓滿 · " + rqCheck.realmName,
            body: "你已靈氣圓滿，但須先完成下方全部「大境必做」破境試煉方可衝關：\n\n" + lines.join("\n"),
            choices: qChoices,
            onChoice: function (ch) {
              if (!ch || !ch.jumpTarget) return;
              if (ch.jumpTarget === "realms" || ch.jumpTarget === "expedition") { expeditionTab = "realms"; openExpeditionModal(); }
              else if (ch.jumpTarget === "tower") { expeditionTab = "tower"; openExpeditionModal(); }
              else if (ch.jumpTarget === "bounties") { expeditionTab = "bounties"; openExpeditionModal(); }
              else if (ch.jumpTarget === "sectTasks") { sectTaskTab = "tasks"; openSectTasksModal(); }
            }
          });
          return;
        }
      }
      var guardians = (isMajor && protag.levelL >= 3 && E.getEligibleGuardians) ? E.getEligibleGuardians() : [];
      if (isMajor && ready && guardians.length > 0) {
        var choices = guardians.slice(0, 4).map(function (g) {
          var bonus = g.levelL > protag.levelL ? 18 : 12;
          return {
            label: "請「" + g.name + "」（" + app.getRealmText(g.levelL, g.levelS) + "）護法 · 開啟渡劫儀式",
            desc: "突破成功率額外 +" + bonus + "% · 天劫死亡率減半 · 體驗九霄天雷與紅塵心魔抉擇",
            gid: g.id, ceremony: true
          };
        });
        choices.push({ label: "獨自開啟兩段式渡劫儀式", desc: "親歷九霄天雷＋紅塵心魔幻象抉擇，動態影響成功率", gid: null, ceremony: true });
        choices.push({ label: "快速直接突破（跳過儀式）", desc: "維持原有機率與天劫風險立即結算", gid: null, ceremony: false });
        E.queueModal({
          type: "choices",
          bypassCooldown: true,
          title: "大境渡劫 · 護法與儀式抉擇",
          body: "你即將衝擊大境界瓶頸（當前基礎成功率 " + E.getBreakthroughRate(protag) + "% · 天劫死亡率 " + E.getDeathRate(protag) + "%）。\n可邀請高好感強者護法擋雷並親歷兩段式渡劫儀式！",
          choices: choices,
          onChoice: function (ch) {
            if (!ch) return;
            if (ch.ceremony) E.startMajorTribulation(ch.gid);
            else E.attemptBreakthrough(protag, ch.gid);
          }
        });
      } else if (isMajor && ready && protag.levelL >= 1) {
        E.queueModal({
          type: "choices",
          bypassCooldown: true,
          title: "大境突破 · 九霄渡劫儀式",
          body: "你即將衝擊大境界關隘（基礎成功率 " + E.getBreakthroughRate(protag) + "% · 天劫死亡率 " + E.getDeathRate(protag) + "%）。\n是否親歷「九霄天雷＋紅塵心魔」兩段式渡劫抉擇以博取額外破境加成並收錄記憶冊？",
          choices: [
            { label: "開啟「九霄天雷＋紅塵心魔」兩段式渡劫儀式", desc: "兩重互動抉擇動態調整破境率與天劫風險，圓滿後收錄記憶冊", ceremony: true },
            { label: "快速直接突破（跳過儀式）", desc: "按當前基礎成功率立即結算突破", ceremony: false }
          ],
          onChoice: function (ch) {
            if (ch && ch.ceremony) E.startMajorTribulation(null);
            else E.attemptBreakthrough(protag, null);
          }
        });
      } else {
        E.attemptBreakthrough(protag);
      }
    }

    if ($("hud-bt-alert")) {
      $("hud-bt-alert").addEventListener("click", triggerProtagBreakthrough);
    }
    $("lightbox-close").addEventListener("click", closeLightbox);
    $("modal-lightbox").addEventListener("click", function (ev) {
      if (ev.target === $("modal-lightbox")) closeLightbox();
    });

    function switchMobilePanel(targetId) {
      document.querySelectorAll(".mob-tab[data-mob-panel]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-mob-panel") === targetId);
      });
      ["panel-left", "panel-center", "panel-right"].forEach(function (pid) {
        $(pid).classList.toggle("mobile-active", pid === targetId);
      });
    }

    // Mobile bottom tabs (supports panel switching + quick Abode / Hub Menu sheets)
    document.querySelectorAll(".mob-tab").forEach(function (tabBtn) {
      tabBtn.addEventListener("click", function () {
        var mobAct = tabBtn.getAttribute("data-mob-action");
        if (mobAct === "abode") { app.Audio.click(); openAbodeModal(); return; }
        if (mobAct === "expedition") { app.Audio.click(); openExpeditionModal(); return; }
        if (mobAct === "hub") { app.Audio.click(); openHubMenuModal(); return; }
        switchMobilePanel(tabBtn.getAttribute("data-mob-panel"));
      });
    });

    // Mobile quick action strip inside Left Panel
    if ($("btn-mob-explore")) $("btn-mob-explore").addEventListener("click", function () { app.Audio.click(); E.manualExploreBoost(); });
    if ($("btn-mob-journey")) $("btn-mob-journey").addEventListener("click", function () { app.Audio.click(); E.setAction("journey"); });
    if ($("btn-mob-sect")) $("btn-mob-sect").addEventListener("click", function () { app.Audio.click(); openSectTasksModal(); });
    if ($("btn-mob-exp")) $("btn-mob-exp").addEventListener("click", function () { app.Audio.click(); openExpeditionModal(); });
    if ($("btn-mob-slips")) $("btn-mob-slips").addEventListener("click", function () { app.Audio.click(); openJadeSlipsModal(); });
    if ($("btn-mob-breakthrough")) $("btn-mob-breakthrough").addEventListener("click", triggerProtagBreakthrough);

    // Keyboard shortcuts (Space, 1-4, E, Esc)
    document.addEventListener("keydown", function (ev) {
      var tag = ev.target && ev.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (ev.key === "Escape") {
        if (!$("modal-lightbox").classList.contains("hidden")) { closeLightbox(); return; }
        if ($("modal-event").classList.contains("hidden")) { closeSheet(); closeIntimateModal(); }
        return;
      }
      if (!$("screen-game").classList.contains("active") || !E.world) return;
      if (ev.code === "Space") { ev.preventDefault(); app.Audio.unlock(); E.togglePause(); }
      else if (ev.key === "1") E.setSpeed(2);
      else if (ev.key === "2") E.setSpeed(1);
      else if (ev.key === "3") E.setSpeed(0);
      else if (ev.key === "4") E.setSpeed(-1);
      else if (ev.key === "e" || ev.key === "E") { app.Audio.click(); E.manualExploreBoost(); }
    });
    $("btn-help-yang").addEventListener("click", function () {
      showToast("陽氣：與尚未失元陽的男修初次雙修獲得，可用於升級功法、提升突破率或延壽百年！");
    });

    // Left panel interactions
    $("protag-profile-trigger").addEventListener("click", function () { app.Audio.click(); openPersonModal(0); });
    $("btn-breakthrough").addEventListener("click", triggerProtagBreakthrough);
    $("btn-yang-lvup").addEventListener("click", function () { E.useYang("lvup"); });
    $("btn-yang-age").addEventListener("click", function () { E.useYang("age"); });
    $("btn-quick-heal").addEventListener("click", function () { E.useItemSelf("dan", 0); });

    $("hud-skills-list").addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-upskill]");
      if (!btn) return;
      E.useYang(btn.getAttribute("data-upskill"));
    });

    $("btn-act-journey").addEventListener("click", function () { app.Audio.click(); E.setAction("journey"); });
    $("btn-act-explore").addEventListener("click", function () { app.Audio.click(); E.manualExploreBoost(); });
    $("btn-act-sword").addEventListener("click", function () { app.Audio.click(); E.setAction("sword"); });
    $("btn-act-egg").addEventListener("click", function () { app.Audio.click(); E.setAction("egg"); });
    $("btn-act-heal").addEventListener("click", function () { app.Audio.click(); E.setAction("heal"); });
    $("btn-act-idle").addEventListener("click", function () { app.Audio.click(); E.setAction("act3"); });

    $("btn-imprison-escape").addEventListener("click", function () {
      if (E.world.imprisonedBy !== null) E.setAction("act4", E.world.imprisonedBy);
    });
    $("btn-imprison-dual").addEventListener("click", function () {
      if (E.world.imprisonedBy !== null) openIntimateModal(E.world.imprisonedBy);
    });

    // Captive Cauldron Alert Banner actions
    if ($("btn-cauld-escape")) $("btn-cauld-escape").addEventListener("click", function () { E.actAsCauldron("escape"); });
    if ($("btn-cauld-endure")) $("btn-cauld-endure").addEventListener("click", function () { E.actAsCauldron("endure"); });
    if ($("btn-cauld-ransom")) $("btn-cauld-ransom").addEventListener("click", function () { E.actAsCauldron("ransom"); });
    if ($("btn-cauld-rescue")) $("btn-cauld-rescue").addEventListener("click", function () { E.actAsCauldron("call_rescue"); });
    if ($("btn-cauld-spirit")) $("btn-cauld-spirit").addEventListener("click", function () { E.triggerSpiritGuardianRescue(); });

    if ($("inp-custom-portrait-file")) {
      $("inp-custom-portrait-file").addEventListener("change", function (ev) {
        var file = ev.target.files && ev.target.files[0];
        ev.target.value = "";
        if (!file || pendingCustomPortraitPid === null) return;
        var targetPid = pendingCustomPortraitPid;
        var reader = new FileReader();
        reader.onload = function () {
          var img = new Image();
          img.onload = function () {
            var size = 256;
            var cv = document.createElement("canvas");
            cv.width = size; cv.height = size;
            var ctx = cv.getContext("2d");
            var minS = Math.min(img.width, img.height);
            var sx = Math.round((img.width - minS) / 2);
            var sy = Math.round((img.height - minS) / 2);
            ctx.drawImage(img, sx, sy, minS, minS, 0, 0, size, size);
            var dataUrl = cv.toDataURL("image/jpeg", 0.82);
            if (E.setCustomPortrait(targetPid, dataUrl) && currentSheetMode === "person") {
              openPersonModal(targetPid);
            }
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    $("chk-filter-logs").addEventListener("change", function (ev) {
      E.world.config.filterLogs = ev.target.checked;
      renderLogsPanel(true);
    });

    // Modal close buttons & sheet scroll-to-top helper
    $("modal-sheet-close").addEventListener("click", closeSheet);
    var sheetBodyEl = $("modal-sheet-body");
    var sheetTopBtn = $("btn-sheet-top");
    if (sheetBodyEl && sheetTopBtn) {
      sheetBodyEl.addEventListener("scroll", function () {
        sheetTopBtn.classList.toggle("hidden", sheetBodyEl.scrollTop < 220);
      });
      sheetTopBtn.addEventListener("click", function () {
        sheetBodyEl.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
    $("modal-intimate-close").addEventListener("click", closeIntimateModal);
    $("modal-backdrop").addEventListener("click", function () {
      if ($("modal-event").classList.contains("hidden")) {
        closeSheet();
        closeIntimateModal();
      }
    });

    // Global delegated clicks (person links, NPC card actions, modal interactive buttons)
    document.body.addEventListener("click", function (ev) {
      // 0a. Jump mobile panel shortcut (e.g. from urgent alert bar to Center Panel)
      var jmpBtn = ev.target.closest("[data-jump-panel]");
      if (jmpBtn) {
        switchMobilePanel(jmpBtn.getAttribute("data-jump-panel"));
        return;
      }

      // 0b. Urgent NPC Rescue Mission trigger (v84: open 3-strategy tactical choice modal with win-rate preview!) & Long-Term Captive Rescue & Realm Quest Reward Claim
      var rescBtn = ev.target.closest("[data-attempt-rescue]");
      if (rescBtn) {
        isPointerDown = false;
        if (pointerResetTimer) { clearTimeout(pointerResetTimer); pointerResetTimer = null; }
        lastRescueSig = null;
        lastUrgentSig = null;
        var rIdClick = parseInt(rescBtn.getAttribute("data-attempt-rescue"), 10);
        var wResc = E.world;
        if (wResc && E.pruneStaleRescues) E.pruneStaleRescues(wResc);
        var mResc = wResc && (wResc.activeRescues || []).find(function (r) { return r.id === rIdClick; });
        var vResc = mResc ? E.getPerson(mResc.victimId) : null;
        var cResc = mResc ? E.getPerson(mResc.captorId) : null;
        if (!mResc || !vResc || !cResc) {
          E.attemptRescueNpc(rIdClick);
          renderTopbar(); renderLeftPanel(); renderCenterPanel();
          return;
        }
        var pResc = wResc.protagonist;
        var estWinPct = Math.round(Math.min(0.92, Math.max(0.12, 0.25 + (pResc.atk / Math.max(1, cResc.atk)) * 0.48)) * 100);
        var vSectR = (app.SECTS[vResc.fami] && app.SECTS[vResc.fami].name) || "原宗";
        var helpedSect = (vResc.sectRescueBoost || 0) >= 0.30;
        var helpedEsc = (vResc.escapeBoost || 0) >= 0.32;
        E.queueModal({
          type: "choices",
          bypassCooldown: true,
          title: "限時營救對策 · 營救「" + vResc.name + "」（餘 " + mResc.daysLeft + " 日）",
          body: "「" + vResc.name + "」因「" + mResc.reason + "」落入「" + cResc.name + "」（" + app.getRealmText(cResc.levelL, cResc.levelS) + " · 敵武力 " + app.formatNum(cResc.atk) + " vs 你 " + app.formatNum(pResc.atk) + "）密室囚禁！\n若敵我戰力懸殊，可先飛訊其原宗長老施壓或暗渡破禁秘符策應，既大幅提升獲救率，亦可免除對方誤會你見死不救！請抉擇營救之策：",
          choices: [
            {
              label: "【親身殺入敵巢破陣營救】（預估勝率 " + estWinPct + "%）",
              desc: "勝出即刻救回（好感 +28、奪獲戰利靈石、清譽 +18）；敗北將受重傷且有 35% 機率反遭生擒",
              act: "direct"
            },
            {
              label: helpedSect ? "【已通報「" + vSectR + "」長老協同施壓（靜候強援）】" : "【免費飛訊「" + vSectR + "」長老協同施壓營救】",
              desc: "免費 · 原宗破陣救出率 +30% · 好感 +6 · 清譽 +5 · 標記已施援（不再怨恨見死不救）",
              act: "sectPressure"
            },
            {
              label: helpedEsc ? "【已暗渡破禁秘符助其尋隙突圍】" : "【耗 300 靈石暗渡破禁秘符助其自逃】",
              desc: "消耗 300 靈石（目前持有 " + app.formatNum(wResc.money) + "）· 自行逃脫率 +32% · 好感 +8 · 標記已施援",
              act: "smuggleEscape"
            },
            {
              label: "【暫緩出擊 · 先整頓實力稍後再議】",
              desc: "保留剩餘 " + mResc.daysLeft + " 日期限，先煉丹修煉或備齊靈石",
              act: "cancel"
            }
          ],
          onChoice: function (ch) {
            if (!ch || ch.act === "cancel") return;
            if (ch.act === "direct") E.attemptRescueNpc(rIdClick);
            else if (ch.act === "sectPressure") E.assistRescueMission(rIdClick, "sectPressure");
            else if (ch.act === "smuggleEscape") E.assistRescueMission(rIdClick, "smuggleEscape");
            renderTopbar(); renderLeftPanel(); renderCenterPanel();
          }
        });
        return;
      }
      var rescCapBtn = ev.target.closest("[data-rescue-captive]");
      if (rescCapBtn) {
        isPointerDown = false;
        if (pointerResetTimer) { clearTimeout(pointerResetTimer); pointerResetTimer = null; }
        lastRescueSig = null;
        lastUrgentSig = null;
        var rcPid = parseInt(rescCapBtn.getAttribute("data-rescue-captive"), 10);
        E.rescueLongTermCaptive(rcPid);
        renderTopbar();
        renderLeftPanel();
        renderCenterPanel();
        if (currentSheetMode === "person") openPersonModal(rcPid);
        return;
      }
      var claimRqBtn = ev.target.closest("[data-claim-rq]");
      if (claimRqBtn) {
        lastRealmQuestSig = null;
        E.claimRealmQuestReward(claimRqBtn.getAttribute("data-claim-rq"));
        return;
      }
      var rqJumpBtn = ev.target.closest("[data-rq-jump]");
      if (rqJumpBtn) {
        var jDest = rqJumpBtn.getAttribute("data-rq-jump");
        app.Audio.click();
        if (jDest === "realms" || jDest === "expedition") { expeditionTab = "realms"; openExpeditionModal(); }
        else if (jDest === "tower") { expeditionTab = "tower"; openExpeditionModal(); }
        else if (jDest === "bounties") { expeditionTab = "bounties"; openExpeditionModal(); }
        else if (jDest === "sectTasks") { sectTaskTab = "tasks"; openSectTasksModal(); }
        return;
      }

      // 0. HD Portrait Lightbox trigger
      var lbTrig = ev.target.closest("[data-lightbox-pid]");
      if (lbTrig) {
        app.Audio.click();
        openLightbox(parseInt(lbTrig.getAttribute("data-lightbox-pid"), 10));
        return;
      }

      // 0b. Quick star toggle directly inside People Directory
      var qStar = ev.target.closest("[data-quick-star]");
      if (qStar) {
        ev.stopPropagation();
        app.Audio.click();
        E.toggleStar(parseInt(qStar.getAttribute("data-quick-star"), 10));
        if (currentSheetMode === "people") openPeopleModal();
        return;
      }

      // 0c. Memory Album & Save Slots buttons
      var mTab = ev.target.closest("[data-mtab]");
      if (mTab) { memoryTab = mTab.getAttribute("data-mtab"); openMemoriesModal(); return; }

      var starMem = ev.target.closest("[data-star-mem]");
      if (starMem) {
        var smId = parseInt(starMem.getAttribute("data-star-mem"), 10);
        E.toggleMemoryStar(smId);
        if (currentSheetMode === "memoryDetail") openMemoryDetail(smId);
        else openMemoriesModal();
        return;
      }

      var openMem = ev.target.closest("[data-open-memory]");
      if (openMem) { openMemoryDetail(parseInt(openMem.getAttribute("data-open-memory"), 10)); return; }

      var bmFilterBtn = ev.target.closest("[data-bm-filter]");
      if (bmFilterBtn) {
        memoryBookmarkFilter = bmFilterBtn.getAttribute("data-bm-filter") || "";
        openMemoriesModal();
        return;
      }

      var bmSetBtn = ev.target.closest("[data-bm-set]");
      if (bmSetBtn) {
        var bmRaw = bmSetBtn.getAttribute("data-bm-set") || "";
        var colonIdx = bmRaw.indexOf(":");
        if (colonIdx !== -1) {
          var bmMid = parseInt(bmRaw.slice(0, colonIdx), 10);
          var bmTag = bmRaw.slice(colonIdx + 1);
          E.setMemoryBookmark(bmMid, bmTag);
          openMemoryDetail(bmMid);
        }
        return;
      }

      if (ev.target.id === "btn-mem-bm-save" && currentSheetMode === "memoryDetail") {
        var bmInp = $("inp-mem-bm");
        E.setMemoryBookmark(currentSheetArg, bmInp ? bmInp.value : "");
        openMemoryDetail(currentSheetArg);
        return;
      }

      if (ev.target.id === "btn-quick-save-empty") {
        var emptySl = E.listSaveSlots().find(function (s) { return !s.meta; });
        var targetSlot = emptySl ? emptySl.slot : (E.world ? (E.world.activeSlot || 1) : 1);
        E.saveToSlot(targetSlot, false);
        openSaveSlotsModal(false);
        return;
      }
      var sNote = ev.target.closest("[data-slot-note]");
      if (sNote) {
        var np = sNote.getAttribute("data-slot-note").split(":");
        var nSlot = parseInt(np[0], 10);
        var nInp = $("inp-slot-note-" + nSlot);
        if (E.setSlotNote) E.setSlotNote(nSlot, nInp ? nInp.value : "");
        openSaveSlotsModal(np[1] === "1");
        return;
      }
      var sSave = ev.target.closest("[data-slot-save]");
      if (sSave) {
        E.saveToSlot(parseInt(sSave.getAttribute("data-slot-save"), 10), false);
        openSaveSlotsModal(false);
        return;
      }
      var sLoad = ev.target.closest("[data-slot-load]");
      if (sLoad) {
        var lp = sLoad.getAttribute("data-slot-load").split(":");
        var slotN = parseInt(lp[0], 10);
        if (E.loadFromSlot(slotN)) {
          showToast("已讀取存檔槽 " + slotN + "！");
          closeSheet();
          if (lp[1] === "1") enterGameScreen();
          else renderAll();
        } else {
          showToast("無法讀取該槽位存檔。");
        }
        return;
      }
      var sDel = ev.target.closest("[data-slot-del]");
      if (sDel) {
        var dp = sDel.getAttribute("data-slot-del").split(":");
        E.deleteSaveSlot(parseInt(dp[0], 10));
        showToast("已清除存檔槽 " + dp[0] + "。");
        openSaveSlotsModal(dp[1] === "1");
        refreshContinueBtn();
        return;
      }

      // 1. Clickable character names anywhere
      var pLink = ev.target.closest(".p-link");
      if (pLink) {
        var pid = parseInt(pLink.getAttribute("data-pid"), 10);
        if (!isNaN(pid)) {
          app.Audio.click();
          openPersonModal(pid);
          return;
        }
      }

      // 2. Open person detail trigger (skip if user clicked an inner action button)
      var openP = !ev.target.closest("[data-npc-act]") ? ev.target.closest("[data-open-person]") : null;
      if (openP) {
        var pid2 = parseInt(openP.getAttribute("data-open-person"), 10);
        app.Audio.click();
        openPersonModal(pid2);
        return;
      }

      // 3. NPC action buttons
      var actBtn = ev.target.closest("[data-npc-act]");
      if (actBtn) {
        var act = actBtn.getAttribute("data-npc-act");
        var nid = parseInt(actBtn.getAttribute("data-nid"), 10);
        app.Audio.unlock();
        if (act === "act1") { E.setAction("act1", nid); renderAll(); }
        else if (act === "act5") { E.setAction("act5", nid); renderAll(); }
        else if (act === "intimate") { openIntimateModal(nid); }
        else if (act === "prenatal") { E.carePregnant(nid); if (currentSheetMode === "person") openPersonModal(nid); }
        else if (act === "postpartum") { E.carePostpartum(nid); if (currentSheetMode === "person") openPersonModal(nid); }
        else if (act === "spar") { E.sparWithNpc(nid); if (currentSheetMode === "person") openPersonModal(nid); }
        else if (act === "visit") { E.visitPerson(nid); if (currentSheetMode === "person") openPersonModal(nid); }
        else if (act === "divorce") {
          var npc = E.getPerson(nid);
          E.queueModal({
            type: "confirm",
            title: "解除道侶契約",
            body: "確定要向道侶「" + (npc ? npc.name : "") + "」提出解除道侶契約嗎？（解除將損耗雙方靈氣，高獨佔欲強者可能會失控囚禁你！）",
            yesText: "確定解除",
            noText: "再想想",
            onYes: function () { E.requestDivorce(nid); }
          });
        } else if (act === "attack") {
          var victim = E.getPerson(nid);
          E.queueModal({
            type: "confirm",
            title: "確認襲擊",
            body: "確定要對「" + (victim ? victim.name : "") + "」發起襲擊嗎？",
            yesText: "出手襲擊",
            noText: "取消",
            onYes: function () {
              E.attackNpc(nid);
              if (currentSheetMode === "person") openPersonModal(nid);
            }
          });
        }
        return;
      }

      // 4. Inside sheet modal controls
      var tStar = ev.target.closest("[data-toggle-star]");
      if (tStar) {
        var sid = parseInt(tStar.getAttribute("data-toggle-star"), 10);
        E.toggleStar(sid);
        openPersonModal(sid);
        return;
      }

      var openHist = ev.target.closest("[data-open-phistory]");
      if (openHist) { openPersonHistoryModal(parseInt(openHist.getAttribute("data-open-phistory"), 10)); return; }

      var openGift = ev.target.closest("[data-open-gift]");
      if (openGift) { openGiftModal(parseInt(openGift.getAttribute("data-open-gift"), 10)); return; }

      var sendGift = ev.target.closest("[data-send-gift]");
      if (sendGift) {
        var parts = sendGift.getAttribute("data-send-gift").split(":");
        E.giftItemToNpc(parseInt(parts[2], 10), parts[0], parseInt(parts[1], 10), 1);
        openGiftModal(parseInt(parts[2], 10));
        return;
      }

      var sendGift5 = ev.target.closest("[data-send-gift5]");
      if (sendGift5) {
        var parts5 = sendGift5.getAttribute("data-send-gift5").split(":");
        E.giftItemToNpc(parseInt(parts5[2], 10), parts5[0], parseInt(parts5[1], 10), 5);
        openGiftModal(parseInt(parts5[2], 10));
        return;
      }

      var reviveBtn = ev.target.closest("[data-revive]");
      if (reviveBtn) {
        var rid = parseInt(reviveBtn.getAttribute("data-revive"), 10);
        E.reviveOrExtendNpc(rid, "revive");
        openPersonModal(rid);
        return;
      }

      var lifeBtn = ev.target.closest("[data-extend-life]");
      if (lifeBtn) {
        var lid = parseInt(lifeBtn.getAttribute("data-extend-life"), 10);
        E.reviveOrExtendNpc(lid, "lifespan");
        openPersonModal(lid);
        return;
      }

      var unequipBtn = ev.target.closest("[data-unequip]");
      if (unequipBtn) {
        E.unequipSelf(parseInt(unequipBtn.getAttribute("data-unequip"), 10));
        openPersonModal(0);
        return;
      }

      var pTab = ev.target.closest("[data-ptab]");
      if (pTab) { peopleState.tab = pTab.getAttribute("data-ptab"); openPeopleModal(); return; }

      if (ev.target.id === "people-order") { peopleState.desc = !peopleState.desc; openPeopleModal(); return; }
      if (ev.target.id === "people-dead") { peopleState.showDead = !peopleState.showDead; openPeopleModal(); return; }

      var iTab = ev.target.closest("[data-itab]");
      if (iTab) { itemsTab = iTab.getAttribute("data-itab"); openItemsModal(); return; }

      var useIt = ev.target.closest("[data-use-item]");
      if (useIt) {
        var up = useIt.getAttribute("data-use-item").split(":");
        E.useItemSelf(up[0], parseInt(up[1], 10));
        openItemsModal();
        return;
      }

      var sellEq = ev.target.closest("[data-sell-equip]");
      if (sellEq) {
        E.sellEquip(parseInt(sellEq.getAttribute("data-sell-equip"), 10));
        openItemsModal();
        return;
      }

      var consignEq = ev.target.closest("[data-consign-equip]");
      if (consignEq) {
        if (E.consignEquipToMarket && E.consignEquipToMarket(parseInt(consignEq.getAttribute("data-consign-equip"), 10))) openItemsModal();
        return;
      }

      var barterBtn = ev.target.closest("[data-barter]");
      if (barterBtn) {
        if (E.barterAtBlackMarket && E.barterAtBlackMarket(barterBtn.getAttribute("data-barter"))) openItemsModal();
        return;
      }

      if (ev.target.id === "btn-forge-sword") {
        E.checkForgeNatalSword();
        openItemsModal();
        return;
      }

      var buyBtn = ev.target.closest("[data-buy]");
      if (buyBtn) {
        var bp = buyBtn.getAttribute("data-buy").split(":");
        E.buyFromShop(bp[0], parseInt(bp[1], 10), bp[2] === "1");
        openItemsModal();
        return;
      }

      var rTab = ev.target.closest("[data-rtab]");
      if (rTab) { rankingTab = rTab.getAttribute("data-rtab"); openRankingModal(); return; }

      // 5. v4 Delegated Controls: People filter chips, Harem marriage/consort, Abode, Story font size, Heir succession
      var pChip = ev.target.closest("[data-pchip]");
      if (pChip) {
        var key = pChip.getAttribute("data-pchip");
        peopleState[key] = !peopleState[key];
        openPeopleModal();
        return;
      }

      if (ev.target.id === "btn-reset-pfilters") {
        peopleState = {
          tab: peopleState.tab || "known",
          sect: "all", role: "all", originTier: "all", sort: "level", desc: true, showDead: false, q: "",
          onlyRearVirgin: false, onlyHasYang: false, onlyCanDual: false, onlyHostile: false,
          onlyCauldron: false, onlyConstitution: false, onlySpouse: false, onlyMasterDisciple: false,
          onlyNearby: false, onlySameSect: false, onlyAbducted: false,
          onlyProdigy: false, onlyHeirTalent: false, onlyOfficerElig: false, onlyAscended: false
        };
        openPeopleModal();
        return;
      }

      var propBtn = ev.target.closest("[data-propose-npc]");
      if (propBtn) {
        var pidProp = parseInt(propBtn.getAttribute("data-propose-npc"), 10);
        E.proposeMarriageToNpc(pidProp);
        if (currentSheetMode === "person") openPersonModal(pidProp);
        return;
      }

      var bestowBtn = ev.target.closest("[data-bestow-consort]");
      if (bestowBtn) {
        var pidCons = parseInt(bestowBtn.getAttribute("data-bestow-consort"), 10);
        E.bestowConsort(pidCons);
        if (currentSheetMode === "person") openPersonModal(pidCons);
        return;
      }

      var revokeBtn = ev.target.closest("[data-revoke-consort]");
      if (revokeBtn) {
        var pidRev = parseInt(revokeBtn.getAttribute("data-revoke-consort"), 10);
        E.revokeConsort(pidRev);
        if (currentSheetMode === "person") openPersonModal(pidRev);
        return;
      }

      var aTab = ev.target.closest("[data-atab]");
      if (aTab) { abodeTab = aTab.getAttribute("data-atab"); openAbodeModal(); return; }

      var abUp = ev.target.closest("[data-abode-up]");
      if (abUp) {
        E.upgradeAbode(abUp.getAttribute("data-abode-up"));
        openAbodeModal();
        return;
      }

      var craftBtn = ev.target.closest("[data-craft-pill]");
      if (craftBtn) {
        var cp = craftBtn.getAttribute("data-craft-pill").split(":");
        E.craftAlchemyPill(parseInt(cp[0], 10), parseInt(cp[1], 10), { condenseVein: cp[2] === "vein" });
        openAbodeModal();
        return;
      }

      var forgeBtn = ev.target.closest("[data-forge-eq]");
      if (forgeBtn) {
        E.forgeAbodeEquip(parseInt(forgeBtn.getAttribute("data-forge-eq"), 10));
        openAbodeModal();
        return;
      }

      var fontBtn = ev.target.closest("[data-story-font]");
      if (fontBtn) {
        var fsz = fontBtn.getAttribute("data-story-font");
        if (E.world && E.world.config) {
          E.world.config.storyFontSize = fsz;
          E.saveGame(true);
        }
        document.querySelectorAll(".story-scroll").forEach(function (el) {
          el.classList.remove("story-font-sm", "story-font-md", "story-font-lg");
          el.classList.add("story-font-" + fsz);
        });
        document.querySelectorAll("[data-story-font]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-story-font") === fsz);
        });
        return;
      }

      var inhBtn = ev.target.closest("[data-inherit-child]");
      if (inhBtn) {
        var cid = parseInt(inhBtn.getAttribute("data-inherit-child"), 10);
        var childObj = E.getPerson(cid);
        if (!childObj) return;
        E.queueModal({
          type: "confirm",
          title: "確認由愛子繼承衣缽",
          body: "確定要切換為由愛子「" + childObj.name + "」（" + childObj.age + "歲 · " + E.getSectJobText(childObj) + "）作為第 " + ((E.world.generation || 1) + 1) + " 代新主角繼續探索這片修仙大界嗎？\n（原主角將作為長輩繼續留在世界與族譜中，所有洞府、靈脈與儲物寶庫皆完整繼承！）",
          yesText: "薪火相傳",
          noText: "暫緩",
          onYes: function () {
            if (E.inheritAsChild(cid)) {
              closeSheet();
              renderAll();
              showToast("已由愛子「" + childObj.name + "」繼承衣缽，開啟第 " + E.world.generation + " 代仙途！");
            }
          }
        });
        return;
      }

      // 6. v5 Delegated Controls: Expedition/Bounties, Matchmaking, Nickname/Memo, Protag Appearance, Achievements, Log Category
      var eTab = ev.target.closest("[data-etab]");
      if (eTab) { expeditionTab = eTab.getAttribute("data-etab"); openExpeditionModal(); return; }

      var runRealm = ev.target.closest("[data-run-realm]");
      if (runRealm) {
        var rid = runRealm.getAttribute("data-run-realm");
        if (E.startInteractiveSecretRealm) {
          closeSheet();
          E.startInteractiveSecretRealm(rid, expeditionCompanionId);
        } else {
          var resExp = E.exploreSecretRealm(rid, expeditionCompanionId);
          if (resExp) lastExpeditionResult = resExp;
          openExpeditionModal();
        }
        return;
      }

      var doBounty = ev.target.closest("[data-do-bounty]");
      if (doBounty) {
        E.completeBounty(parseInt(doBounty.getAttribute("data-do-bounty"), 10));
        openExpeditionModal();
        return;
      }

      var openMm = ev.target.closest("[data-open-matchmake]");
      if (openMm) { openMatchmakeModal(parseInt(openMm.getAttribute("data-open-matchmake"), 10)); return; }

      var confMm = ev.target.closest("[data-confirm-match]");
      if (confMm) {
        var mp = confMm.getAttribute("data-confirm-match").split(":");
        if (E.matchmakeChild(parseInt(mp[0], 10), parseInt(mp[1], 10))) {
          openPersonModal(parseInt(mp[0], 10));
        }
        return;
      }

      var fillNick = ev.target.closest("[data-fill-nick]");
      if (fillNick && $("inp-npc-nick")) {
        $("inp-npc-nick").value = fillNick.getAttribute("data-fill-nick");
        return;
      }

      var saveMeta = ev.target.closest("[data-save-npc-meta]");
      if (saveMeta) {
        var mid = parseInt(saveMeta.getAttribute("data-save-npc-meta"), 10);
        E.setNpcCustomMeta(mid, $("inp-npc-nick") ? $("inp-npc-nick").value : "", $("inp-npc-memo") ? $("inp-npc-memo").value : "");
        openPersonModal(mid);
        return;
      }

      var pFace = ev.target.closest("[data-protag-face]");
      if (pFace) {
        E.updateProtagAppearance(pFace.getAttribute("data-protag-face"), undefined);
        openPersonModal(0);
        return;
      }

      var claimAch = ev.target.closest("[data-claim-ach]");
      if (claimAch) {
        E.claimAchievement(claimAch.getAttribute("data-claim-ach"));
        openMemoriesModal();
        return;
      }

      var lCat = ev.target.closest("[data-lcat]");
      if (lCat) { logSearchState.cat = lCat.getAttribute("data-lcat"); openAllLogsModal(); return; }

      // 7. v6 & v7 Delegated Controls: Abode Invite, Banquet, Recruit Disciple, Child Portraits
      var invAbode = ev.target.closest("[data-invite-abode]");
      if (invAbode) {
        var invPid = parseInt(invAbode.getAttribute("data-invite-abode"), 10);
        if (E.inviteToAbode(invPid)) {
          if (currentSheetMode === "person") openPersonModal(invPid);
          else if (currentSheetMode === "abode") openAbodeModal();
        }
        return;
      }

      if (ev.target.id === "btn-host-banquet") {
        if (E.hostAbodeBanquet()) openAbodeModal();
        return;
      }

      if (ev.target.id === "btn-seasonal-gather") {
        if (E.hostSeasonalGathering && E.hostSeasonalGathering()) closeSheet();
        return;
      }

      var travBtn = ev.target.closest("[data-travel-comp]");
      if (travBtn) {
        var travPid = parseInt(travBtn.getAttribute("data-travel-comp"), 10);
        if (E.travelWithCompanion && E.travelWithCompanion(travPid)) closeSheet();
        return;
      }

      var recBtn = ev.target.closest("[data-recruit-disciple]");
      if (recBtn) {
        var recPid = parseInt(recBtn.getAttribute("data-recruit-disciple"), 10);
        if (E.recruitDisciple(recPid) && currentSheetMode === "person") openPersonModal(recPid);
        return;
      }

      var cFace = ev.target.closest("[data-child-face]");
      if (cFace) {
        var cf = cFace.getAttribute("data-child-face").split(":");
        E.updateChildPortrait(parseInt(cf[0], 10), cf[1], false);
        openPersonModal(parseInt(cf[0], 10));
        return;
      }

      var cUni = ev.target.closest("[data-child-uniform]");
      if (cUni) {
        var cu = cUni.getAttribute("data-child-uniform").split(":");
        E.updateChildPortrait(parseInt(cu[0], 10), null, cu[1] === "1");
        openPersonModal(parseInt(cu[0], 10));
        return;
      }

      // 8. v8 Delegated Controls: Acquaintance Sect Intro & Sect Hall Authority
      var reqIntro = ev.target.closest("[data-req-intro]");
      if (reqIntro) {
        var introPid = parseInt(reqIntro.getAttribute("data-req-intro"), 10);
        E.requestSectIntro(introPid);
        if (currentSheetMode === "person") openPersonModal(introPid);
        return;
      }

      if (ev.target.id === "btn-claim-stipend") {
        if (E.claimSectStipend()) openAbodeModal();
        return;
      }

      if (ev.target.id === "btn-hold-lecture") {
        if (E.holdSectLecture()) openAbodeModal();
        return;
      }

      if (ev.target.id === "btn-decree-ally") {
        var decSel = $("sel-decree-sect");
        var targetSid = decSel ? parseInt(decSel.value, 10) : 1;
        if (E.issueSectDecree("alliance", targetSid)) openAbodeModal();
        return;
      }

      if (ev.target.id === "btn-decree-crusade") {
        if (E.issueSectDecree("crusade")) openAbodeModal();
        return;
      }

      if (ev.target.id === "btn-sect-tribunal") {
        if (E.triggerSectTribunal && E.triggerSectTribunal()) closeSheet();
        return;
      }

      if (ev.target.id === "btn-sect-quota") {
        if (E.allocateSectQuota && E.allocateSectQuota()) closeSheet();
        return;
      }

      if (ev.target.id === "btn-sect-calamity") {
        if (E.triggerSectCalamity && E.triggerSectCalamity(true)) closeSheet();
        return;
      }

      if (ev.target.id === "btn-disciple-shuraba") {
        if (E.triggerDiscipleShuraba && E.triggerDiscipleShuraba(true)) closeSheet();
        return;
      }

      // 9. v9 Delegated Controls: Kyushu Map, Manuals, Refine/Salvage, Tactical Duel, Live Auction, Reading Theme, Family Filter
      var mapNode = ev.target.closest("[data-map-sect]");
      if (mapNode) {
        selectedMapSect = parseInt(mapNode.getAttribute("data-map-sect"), 10);
        openWorldMapModal();
        return;
      }

      var travBtn = ev.target.closest("[data-travel-sect]");
      if (travBtn) {
        var tSid = parseInt(travBtn.getAttribute("data-travel-sect"), 10);
        if (E.travelToSect(tSid)) {
          selectedMapSect = tSid;
          openWorldMapModal();
        }
        return;
      }

      var specBtn = ev.target.closest("[data-buy-spec]");
      if (specBtn) {
        var spParts = specBtn.getAttribute("data-buy-spec").split(":");
        if (E.buyLocalSpecialty(parseInt(spParts[0], 10), parseInt(spParts[1], 10))) openWorldMapModal();
        return;
      }

      var upMan = ev.target.closest("[data-up-manual]");
      if (upMan) {
        if (E.unlockOrUpgradeManual(upMan.getAttribute("data-up-manual"))) openAbodeModal();
        return;
      }

      var refSlot = ev.target.closest("[data-refine-slot]");
      if (refSlot) {
        if (E.refineEquipped(parseInt(refSlot.getAttribute("data-refine-slot"), 10))) openAbodeModal();
        return;
      }

      var rerollSlot = ev.target.closest("[data-reroll-slot]");
      if (rerollSlot) {
        if (E.rerollEquipEffect && E.rerollEquipEffect(parseInt(rerollSlot.getAttribute("data-reroll-slot"), 10))) openAbodeModal();
        return;
      }

      if (ev.target.id === "btn-transfer-mark") {
        var mSrc = $("sel-mark-src");
        var mDst = $("sel-mark-dst");
        if (mSrc && mDst && E.transferSpiritMark && E.transferSpiritMark(parseInt(mSrc.value, 10), parseInt(mDst.value, 10))) {
          openAbodeModal();
        }
        return;
      }

      var mktBtn = ev.target.closest("[data-mkt-trade]");
      if (mktBtn) {
        var mp = mktBtn.getAttribute("data-mkt-trade").split(":");
        if (E.tradeMarketGoods && E.tradeMarketGoods(mp[0], parseInt(mp[1], 10), mp[2], parseInt(mp[3], 10))) {
          openItemsModal();
        }
        return;
      }

      var salvEq = ev.target.closest("[data-salvage-eq]");
      if (salvEq) {
        if (E.salvageEquip(parseInt(salvEq.getAttribute("data-salvage-eq"), 10))) openAbodeModal();
        return;
      }

      var feedSw = ev.target.closest("[data-feed-sword]");
      if (feedSw) {
        if (E.feedEquipToNatalSword(parseInt(feedSw.getAttribute("data-feed-sword"), 10))) openAbodeModal();
        return;
      }

      if (ev.target.id === "btn-kyushu-ceremony") {
        if (E.triggerKyushuRankingCeremony && E.triggerKyushuRankingCeremony(true)) {
          closeSheet();
        }
        return;
      }

      var duelBtn = ev.target.closest("[data-start-duel]");
      if (duelBtn) {
        var enemyIdD = parseInt(duelBtn.getAttribute("data-start-duel"), 10);
        E.startTacticalDuel(enemyIdD, "attack");
        return;
      }

      var dMove = ev.target.closest("[data-duel-move]");
      if (dMove) {
        E.playDuelRound(dMove.getAttribute("data-duel-move"));
        return;
      }

      if (ev.target.id === "btn-duel-auto") {
        E.autoResolveDuel();
        return;
      }

      if (ev.target.id === "btn-duel-finish" || ev.target.id === "btn-auc-close") {
        closeSheet();
        return;
      }

      var aucBid = ev.target.closest("[data-auc-bid]");
      if (aucBid) {
        E.bidAuction(parseFloat(aucBid.getAttribute("data-auc-bid")) || 0.12);
        return;
      }

      if (ev.target.id === "btn-auc-pass") {
        E.passAuctionLot();
        return;
      }

      if (ev.target.id === "btn-auc-peek") {
        if (E.auctionSpiritPeek) E.auctionSpiritPeek();
        return;
      }

      if (ev.target.id === "btn-auc-intimidate") {
        if (E.auctionIntimidate) E.auctionIntimidate();
        return;
      }

      var rThemeBtn = ev.target.closest("[data-read-theme]");
      if (rThemeBtn) {
        var rth = rThemeBtn.getAttribute("data-read-theme");
        if (E.world && E.world.config) {
          E.world.config.readingTheme = rth;
          E.saveGame(true);
        }
        document.querySelectorAll(".story-scroll").forEach(function (el) {
          el.classList.toggle("theme-parchment", rth === "parchment");
        });
        document.querySelectorAll("[data-read-theme]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-read-theme") === rth);
        });
        return;
      }

      var famBtn = ev.target.closest("[data-fam-filter]");
      if (famBtn) {
        familyFilter = famBtn.getAttribute("data-fam-filter");
        openRankingModal();
        return;
      }

      // 10. v10/v21 Delegated Controls: Jade Slip Reply, Dismiss/Archive & Taixu Immortal Domain
      var slipReplyBtn = ev.target.closest("[data-reply-slip]");
      if (slipReplyBtn) {
        var srParts = slipReplyBtn.getAttribute("data-reply-slip").split(":");
        var resSlip = E.replyJadeSlip(parseInt(srParts[0], 10), parseInt(srParts[1], 10));
        if (resSlip && resSlip.ok) {
          if (resSlip.triggeredModal || (E.world && E.world.pendingModals && E.world.pendingModals.length > 0)) {
            closeSheet();
          } else {
            openJadeSlipsModal();
          }
        }
        return;
      }
      var slipDismissBtn = ev.target.closest("[data-dismiss-slip]");
      if (slipDismissBtn) {
        E.dismissJadeSlip(parseInt(slipDismissBtn.getAttribute("data-dismiss-slip"), 10));
        openJadeSlipsModal();
        return;
      }
      var slipDismissAllBtn = ev.target.closest("[data-dismiss-all-slips]");
      if (slipDismissAllBtn) {
        E.dismissAllUnreadSlips();
        openJadeSlipsModal();
        return;
      }

      var immActBtn = ev.target.closest("[data-immortal-act]");
      if (immActBtn) {
        if (E.performImmortalAction(immActBtn.getAttribute("data-immortal-act"))) openImmortalModal();
        return;
      }

      var sumImmBtn = ev.target.closest("[data-summon-immortal]");
      if (sumImmBtn) {
        if (E.summonLoverToImmortal(parseInt(sumImmBtn.getAttribute("data-summon-immortal"), 10))) {
          if (E.world && E.world.pendingModals && E.world.pendingModals.length > 0) closeSheet();
          else openImmortalModal();
        }
        return;
      }

      if (ev.target.id === "btn-imm-faction-war") {
        if (E.triggerImmortalFactionWar && E.triggerImmortalFactionWar()) closeSheet();
        return;
      }

      var immDualBtn = ev.target.closest("[data-immortal-dual]");
      if (immDualBtn) {
        var idPid = parseInt(immDualBtn.getAttribute("data-immortal-dual"), 10);
        var idTarget = E.getPerson(idPid);
        if (!idTarget || (E.isBloodKin && E.isBloodKin(E.world.protagonist, idTarget)) || E.isMarriedToOther(idTarget) || idTarget.blessedMarriage || (idTarget.enemyIds && idTarget.enemyIds.indexOf(0) !== -1)) {
          showToast("該仙域故人為血脈親眷、宿敵或已另有道侶，無法發起仙域雙修！");
          return;
        }
        closeSheet();
        openIntimateModal(idPid);
        return;
      }

      // 11. v11 Delegated Controls: Harem Drama, Past-Life Relic, 205 Gallery, Immortal Duel & Mortal Avatar
      if (ev.target.id === "btn-harem-drama") {
        if (E.triggerHaremDrama(true)) closeSheet();
        return;
      }
      if (ev.target.id === "btn-claim-past-relic") {
        if (E.claimPastLifeRelic()) openAbodeModal();
        return;
      }
      var galCatBtn = ev.target.closest("[data-gal-cat]");
      if (galCatBtn) {
        galleryCat = galCatBtn.getAttribute("data-gal-cat");
        openMemoriesModal();
        return;
      }
      var galClaimBtn = ev.target.closest("[data-claim-gal]");
      if (galClaimBtn) {
        if (E.claimGalleryMilestone(galClaimBtn.getAttribute("data-claim-gal"))) openMemoriesModal();
        return;
      }
      var galZoom = ev.target.closest("[data-gal-zoom]");
      if (galZoom) {
        var gSrc = galZoom.getAttribute("data-gal-zoom");
        var gName = galZoom.getAttribute("data-gal-name") || "紅塵畫卷";
        var gMeta = galZoom.getAttribute("data-gal-meta") || "紅塵畫卷圖鑑高清鑑賞";
        var cgKeyZ = galZoom.getAttribute("data-cg-key");
        if (cgKeyZ && E.markStoryCgSeen) {
          if (E.markStoryCgSeen(cgKeyZ) && currentSheetMode === "memories" && memoryTab === "gallery") {
            openMemoriesModal();
          }
        }
        openLightbox(gSrc, gName, gMeta);
        return;
      }
      var lgBtn = ev.target.closest("[data-lifespan-gambit]");
      if (lgBtn) {
        var lgId = lgBtn.getAttribute("data-lifespan-gambit");
        if (E.performLifespanGambit && E.performLifespanGambit(lgId)) {
          if (E.world && E.world.pendingModals && E.world.pendingModals.length > 0) closeSheet();
          else openExpeditionModal();
        }
        return;
      }
      var scBtn = ev.target.closest("[data-exec-scheme]");
      if (scBtn) {
        var scId = scBtn.getAttribute("data-exec-scheme");
        var scSel = $("sel-scheme-target");
        var scTid = scSel ? parseInt(scSel.value, 10) : 0;
        if (E.executeXianxiaScheme && E.executeXianxiaScheme(scId, scTid)) {
          if (E.world && E.world.pendingModals && E.world.pendingModals.length > 0) closeSheet();
          else openExpeditionModal();
        }
        return;
      }
      if (ev.target.id === "btn-repay-blood-pact") {
        if (E.repayBloodPact && E.repayBloodPact()) openExpeditionModal();
        return;
      }
      if (ev.target.id === "btn-immortal-elder-duel") {
        E.challengeImmortalElder();
        return;
      }
      if (ev.target.id === "btn-mortal-avatar") {
        if (E.sendMortalAvatar()) openImmortalModal();
        return;
      }

      // 12. v12 Delegated Controls: Cauldron Chamber, Mountain-Gate Visitors, Nine-Heavens Trial Tower & Bulk QoL
      var visChoice = ev.target.closest("[data-visitor-choice]");
      if (visChoice) {
        if (E.resolveGateVisitor(parseInt(visChoice.getAttribute("data-visitor-choice"), 10))) {
          openAbodeModal();
        }
        return;
      }
      var gotoCauld = ev.target.closest("[data-goto-cauldron]");
      if (gotoCauld) {
        abodeTab = "cauldron";
        openAbodeModal();
        return;
      }
      var cauldGentle = ev.target.closest("[data-cauld-gentle]");
      if (cauldGentle) {
        if (E.extractCauldron(parseInt(cauldGentle.getAttribute("data-cauld-gentle"), 10), "gentle")) { $("modal-sheet").classList.add("hidden"); currentSheetMode = null; }
        return;
      }
      var cauldRuth = ev.target.closest("[data-cauld-ruthless]");
      if (cauldRuth) {
        if (E.extractCauldron(parseInt(cauldRuth.getAttribute("data-cauld-ruthless"), 10), "ruthless")) { $("modal-sheet").classList.add("hidden"); currentSheetMode = null; }
        return;
      }
      var cauldTrain = ev.target.closest("[data-cauld-train]");
      if (cauldTrain) {
        var ctParts = cauldTrain.getAttribute("data-cauld-train").split(":");
        if (E.trainCauldronCourse && E.trainCauldronCourse(parseInt(ctParts[0], 10), ctParts[1])) {
          $("modal-sheet").classList.add("hidden");
          currentSheetMode = null;
        }
        return;
      }
      var cauldConv = ev.target.closest("[data-cauld-convert]");
      if (cauldConv) {
        if (E.releaseCauldron(parseInt(cauldConv.getAttribute("data-cauld-convert"), 10), true)) openAbodeModal();
        return;
      }
      var cauldRel = ev.target.closest("[data-cauld-release]");
      if (cauldRel) {
        if (E.releaseCauldron(parseInt(cauldRel.getAttribute("data-cauld-release"), 10), false)) openAbodeModal();
        return;
      }
      var towerBtn = ev.target.closest("[data-tower-floor]");
      if (towerBtn) {
        E.challengeTrialTower(parseInt(towerBtn.getAttribute("data-tower-floor"), 10));
        return;
      }
      var bulkSalv = ev.target.closest("[data-bulk-salvage]");
      if (bulkSalv) {
        E.salvageLowGradeEquips(parseInt(bulkSalv.getAttribute("data-bulk-salvage"), 10));
        if (currentSheetMode === "abode") openAbodeModal();
        else if (currentSheetMode === "items") openItemsModal();
        return;
      }
      if (ev.target.id === "btn-bulk-break-pills") {
        E.consumeAllRealmBreakPills();
        openItemsModal();
        return;
      }

      // 13. v14 Delegated Controls: Bond Timeline, Sect Transfer, Found Own Sect, Appoint Elder, Tribute
      var bondBtn = ev.target.closest("[data-open-bond]");
      if (bondBtn) {
        openPersonBondModal(parseInt(bondBtn.getAttribute("data-open-bond"), 10));
        return;
      }
      if (ev.target.id === "btn-transfer-sect") {
        var tSel = $("sel-transfer-sect");
        var tRes = tSel ? E.transferToSect(parseInt(tSel.value, 10)) : false;
        if (tRes === "modal") closeSheet();
        else if (tRes) openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-found-sect") {
        var sInp = $("inp-custom-sect-name");
        var fRes = E.foundOwnSect(sInp ? sInp.value : "浮生仙宗");
        if (fRes === "modal") closeSheet();
        else if (fRes) openAbodeModal();
        return;
      }
      var appElder = ev.target.closest("[data-appoint-elder]");
      if (appElder) {
        if (E.appointCustomSectElder(parseInt(appElder.getAttribute("data-appoint-elder"), 10))) openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-custom-tribute") {
        if (E.collectCustomSectTribute()) openAbodeModal();
        return;
      }

      // 14. v15/v86 Delegated Controls: Hub Menu Drawer, Guardian Charm Refresh, Bidirectional Master-Disciple, Custom Sect & Immortal Factions
      var hubBtn = ev.target.closest("[data-hub-open]");
      if (hubBtn) {
        app.Audio.click();
        var hAct = hubBtn.getAttribute("data-hub-open");
        if (hAct === "abode") openAbodeModal();
        else if (hAct === "expedition") openExpeditionModal();
        else if (hAct === "sectTasks") openSectTasksModal();
        else if (hAct === "items") openItemsModal();
        else if (hAct === "immortal") openImmortalModal();
        else if (hAct === "people") openPeopleModal();
        else if (hAct === "slips") openJadeSlipsModal();
        else if (hAct === "memories") openMemoriesModal();
        else if (hAct === "map") openWorldMapModal();
        else if (hAct === "gazette") openGazetteModal(0);
        else if (hAct === "ranking") openRankingModal();
        else if (hAct === "config") openConfigModal();
        else if (hAct === "quickSave") { E.saveGame(false); showToast("已寫入目前離線存檔槽！"); closeSheet(); }
        return;
      }
      var charmBtn = ev.target.closest("[data-req-charm]");
      if (charmBtn) {
        var chPid = parseInt(charmBtn.getAttribute("data-req-charm"), 10);
        if (E.requestGuardianCharm && E.requestGuardianCharm(chPid) && currentSheetMode === "person") {
          openPersonModal(chPid);
        }
        return;
      }
      var guideBtn = ev.target.closest("[data-req-guidance]");
      if (guideBtn) {
        var gdPid = parseInt(guideBtn.getAttribute("data-req-guidance"), 10);
        if (E.requestBreakthroughGuidance && E.requestBreakthroughGuidance(gdPid) && currentSheetMode === "person") {
          openPersonModal(gdPid);
        }
        return;
      }
      var appBtn = ev.target.closest("[data-apprentice]");
      if (appBtn) {
        var aPid = parseInt(appBtn.getAttribute("data-apprentice"), 10);
        if (E.requestApprenticeship(aPid)) closeSheet();
        return;
      }
      var mstAct = ev.target.closest("[data-master-act]");
      if (mstAct) {
        var mKind = mstAct.getAttribute("data-master-act");
        E.interactWithMaster(mKind);
        if (E.world && E.world.pendingModals && E.world.pendingModals.length > 0) closeSheet();
        else if (currentSheetMode === "person") openPersonModal(currentSheetArg);
        else if (currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var mDisc = ev.target.closest("[data-mentor-disc]");
      if (mDisc) {
        var mdParts = mDisc.getAttribute("data-mentor-disc").split(":");
        E.mentorDisciple(parseInt(mdParts[1], 10), mdParts[0]);
        if (E.world && E.world.pendingModals && E.world.pendingModals.length > 0) closeSheet();
        else if (currentSheetMode === "person") openPersonModal(currentSheetArg);
        else if (currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var gDisc = ev.target.closest("[data-grad-disc]");
      if (gDisc) {
        E.graduateDisciple(parseInt(gDisc.getAttribute("data-grad-disc"), 10));
        if (currentSheetMode === "person") openPersonModal(currentSheetArg);
        else if (currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var eDisc = ev.target.closest("[data-expel-disc]");
      if (eDisc) {
        E.expelDisciple(parseInt(eDisc.getAttribute("data-expel-disc"), 10));
        if (currentSheetMode === "person") openPersonModal(currentSheetArg);
        else if (currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var rAct = ev.target.closest("[data-rogue-act]");
      if (rAct) {
        var rKind = rAct.getAttribute("data-rogue-act");
        var pSel = $("sel-rogue-patron");
        E.rogueAction(rKind, pSel ? pSel.value : undefined);
        if (!E.activeDuel && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var huntF = ev.target.closest("[data-hunt-flame]");
      if (huntF) {
        E.huntHeavenlyFlame(huntF.getAttribute("data-hunt-flame"));
        if (currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var equipF = ev.target.closest("[data-equip-flame]");
      if (equipF) {
        E.equipHeavenlyFlame(equipF.getAttribute("data-equip-flame"));
        if (currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var nurtF = ev.target.closest("[data-nurture-flame]");
      if (nurtF) {
        E.nurtureHeavenlyFlame(nurtF.getAttribute("data-nurture-flame"));
        if (currentSheetMode === "abode") openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-fuse-flames") {
        E.fuseHeavenlyFlames();
        if (currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var harmArtBtn = ev.target.closest("[data-harmonize-arts]");
      if (harmArtBtn) {
        E.harmonizeSectArts(harmArtBtn.getAttribute("data-harmonize-arts"));
        if (currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var awakHeir = ev.target.closest("[data-awaken-heir]");
      if (awakHeir) {
        var hIdA = parseInt(awakHeir.getAttribute("data-awaken-heir"), 10);
        if (E.awakenHeirTalent(hIdA) && currentSheetMode === "person") openPersonModal(hIdA);
        return;
      }
      var tourHeir = ev.target.closest("[data-heir-tourney]");
      if (tourHeir) {
        var hIdT = parseInt(tourHeir.getAttribute("data-heir-tourney"), 10);
        if (E.enterHeirYouthTournament(hIdT) && currentSheetMode === "person") openPersonModal(hIdT);
        return;
      }
      var homeHeir = ev.target.closest("[data-heir-homecoming]");
      if (homeHeir) {
        var hIdH = parseInt(homeHeir.getAttribute("data-heir-homecoming"), 10);
        if (E.triggerHeirHomecoming(hIdH, true) && currentSheetMode === "person") closeSheet();
        return;
      }
      if (ev.target.id === "btn-avatar-upgrade") {
        if (E.condenseOrUpgradeAvatar() && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var avTaskBtn = ev.target.closest("[data-avatar-task]");
      if (avTaskBtn) {
        if (E.setAvatarTask(avTaskBtn.getAttribute("data-avatar-task")) && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-reinforce-array") {
        if (E.reinforceSectArray() && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-sect-siege") {
        if (E.triggerSectArraySiege(true) && currentSheetMode === "abode") closeSheet();
        return;
      }
      var craftTf = ev.target.closest("[data-craft-talisman]");
      if (craftTf) {
        var tfP = craftTf.getAttribute("data-craft-talisman").split(":");
        if (E.craftTalisman(tfP[0], parseInt(tfP[1], 10) || 1) && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var duelTf = ev.target.closest("[data-duel-talisman]");
      if (duelTf) {
        E.useDuelTalisman(duelTf.getAttribute("data-duel-talisman"));
        return;
      }
      var hostSl = ev.target.closest("[data-host-salon]");
      if (hostSl) {
        if (E.hostDaoSalon(hostSl.getAttribute("data-host-salon")) && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var asgnOff = ev.target.closest("[data-assign-officer]");
      if (asgnOff) {
        var skA = asgnOff.getAttribute("data-assign-officer");
        var selO = $("sel-officer-" + skA);
        if (E.assignSectOfficer(skA, selO ? selO.value : 0) && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var bldWd = ev.target.closest("[data-build-wonder]");
      if (bldWd) {
        if (E.buildSectWonder(bldWd.getAttribute("data-build-wonder")) && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var worAnc = ev.target.closest("[data-worship-anc]");
      if (worAnc) {
        if (E.worshipAncestors(worAnc.getAttribute("data-worship-anc")) && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var wedCer = ev.target.closest("[data-wedding-ceremony]");
      if (wedCer) {
        var spIdW = parseInt(wedCer.getAttribute("data-wedding-ceremony"), 10);
        if (E.promptGrandWeddingCeremony(spIdW) && currentSheetMode === "person") closeSheet();
        return;
      }
      if (ev.target.id === "btn-buy-shard") {
        if (E.buyTreasureMapShard() && currentSheetMode === "expedition") openExpeditionModal();
        return;
      }
      if (ev.target.id === "btn-launch-treasure") {
        if (E.launchTreasureMapExpedition() && currentSheetMode === "expedition") closeSheet();
        return;
      }
      var divScan = ev.target.closest("[data-divine-scan]");
      if (divScan) {
        if (E.castDivineSenseScan(divScan.getAttribute("data-divine-scan")) && currentSheetMode === "expedition") openExpeditionModal();
        return;
      }
      var wagerBtn = ev.target.closest("[data-wager-side]");
      if (wagerBtn) {
        var wSide = wagerBtn.getAttribute("data-wager-side");
        var wStakeEl = $("sel-wager-stake");
        var wAssistEl = $("sel-wager-assist");
        if (E.placeTournamentWager(wSide, wStakeEl ? wStakeEl.value : 200, wAssistEl ? wAssistEl.value : "none") && currentSheetMode === "expedition") openExpeditionModal();
        return;
      }
      // v53 Delegated Controls: Ghost Market, Joint Demon Hunt & Immortal Realm Assets
      var ghostBuy = ev.target.closest("[data-ghost-buy]");
      if (ghostBuy) {
        if (E.buyGhostMarketItem && E.buyGhostMarketItem(ghostBuy.getAttribute("data-ghost-buy")) && currentSheetMode === "expedition") openExpeditionModal();
        return;
      }
      if (ev.target.id === "btn-joint-hunt") {
        if (E.launchJointDemonHunt && E.launchJointDemonHunt()) closeSheet();
        return;
      }
      if (ev.target.id === "btn-imm-peach-banquet") {
        if (E.hostImmortalPeachBanquet && E.hostImmortalPeachBanquet() && currentSheetMode === "immortal") openImmortalModal();
        return;
      }
      var immVeinBtn = ev.target.closest("[data-imm-vein]");
      if (immVeinBtn) {
        if (E.claimImmortalVein && E.claimImmortalVein(immVeinBtn.getAttribute("data-imm-vein")) && currentSheetMode === "immortal") openImmortalModal();
        return;
      }
      var immMountBtn = ev.target.closest("[data-imm-mount]");
      if (immMountBtn) {
        if (E.tameImmortalMount && E.tameImmortalMount(immMountBtn.getAttribute("data-imm-mount")) && currentSheetMode === "immortal") openImmortalModal();
        return;
      }
      // v54 Delegated Controls: World Era Intervention, Ancient Soul Seizure & Karma Deduction
      if (ev.target.id === "btn-era-intervene") {
        if (E.interveneWorldCalamity && E.interveneWorldCalamity()) closeSheet();
        return;
      }
      if (ev.target.id === "btn-soul-seizure") {
        if (E.triggerAncientSoulSeizure && E.triggerAncientSoulSeizure(false)) closeSheet();
        return;
      }
      var karmaBtn = ev.target.closest("[data-karma-cast]");
      if (karmaBtn) {
        var kMode = karmaBtn.getAttribute("data-karma-cast");
        if (E.castKarmaDeduction && E.castKarmaDeduction(kMode)) {
          if (E.world && E.world.pendingModals && E.world.pendingModals.length > 0) closeSheet();
          else if (currentSheetMode === "expedition") openExpeditionModal();
        }
        return;
      }
      // v55 Delegated Controls: Detox, Spirit Garden Seeds, Shadow Assassin & Sword Lightning Tempering
      if (ev.target.id === "btn-detox-spring") {
        if (E.detoxPillToxicity && E.detoxPillToxicity("spring") && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-detox-yaowang") {
        if (E.detoxPillToxicity && E.detoxPillToxicity("yaowang") && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var plantSeedBtn = ev.target.closest("[data-plant-seed]");
      if (plantSeedBtn) {
        if (E.plantGardenSeed && E.plantGardenSeed(plantSeedBtn.getAttribute("data-plant-seed")) && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-garden-accel-gold") {
        if (E.accelerateGardenPlot && E.accelerateGardenPlot(false) && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-garden-accel-yang") {
        if (E.accelerateGardenPlot && E.accelerateGardenPlot(true) && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-garden-harvest") {
        if (E.harvestGardenPlot && E.harvestGardenPlot(false) && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-garden-sell") {
        if (E.harvestGardenPlot && E.harvestGardenPlot(true) && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var hireAssBtn = ev.target.closest("[data-hire-assassin]");
      if (hireAssBtn) {
        var selAss = $("sel-assassin-target");
        if (selAss && E.hireShadowAssassin && E.hireShadowAssassin(selAss.value, hireAssBtn.getAttribute("data-hire-assassin")) && currentSheetMode === "expedition") openExpeditionModal();
        return;
      }
      if (ev.target.id === "btn-sword-thunder") {
        if (E.temperSwordWithLightning && E.temperSwordWithLightning()) closeSheet();
        return;
      }
      // v56 Delegated Controls: Heart Demon Trial, Planar Caravan, Spirit Ancestral Trial & Clan Doctrine
      if (ev.target.id === "btn-heart-demon-trial") {
        if (E.triggerHeartDemonTrial && E.triggerHeartDemonTrial(false)) closeSheet();
        return;
      }
      var carBtn = ev.target.closest("[data-caravan-trade]");
      if (carBtn) {
        if (E.tradeWithCaravan && E.tradeWithCaravan(carBtn.getAttribute("data-caravan-trade")) && currentSheetMode === "expedition") openExpeditionModal();
        return;
      }
      var ancSpBtn = ev.target.closest("[data-spirit-ancestral]");
      if (ancSpBtn) {
        if (E.triggerSpiritAncestralTrial && E.triggerSpiritAncestralTrial(ancSpBtn.getAttribute("data-spirit-ancestral"))) closeSheet();
        return;
      }
      var docBtn = ev.target.closest("[data-set-doctrine]");
      if (docBtn) {
        if (E.setClanDoctrine && E.setClanDoctrine(docBtn.getAttribute("data-set-doctrine")) && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      // v57 Delegated Controls: Mortal Refinement, Kyushu Debate, Ancestral Tomb & Spirit Ascension
      if (ev.target.id === "btn-mortal-refine") {
        if (E.enterMortalRefinement && E.enterMortalRefinement()) closeSheet();
        return;
      }
      if (ev.target.id === "btn-kyushu-debate") {
        if (E.enterKyushuDaoDebate && E.enterKyushuDaoDebate()) closeSheet();
        return;
      }
      if (ev.target.id === "btn-ancestral-tomb") {
        if (E.enterAncestralTombTrial && E.enterAncestralTombTrial()) closeSheet();
        return;
      }
      var spAscBtn = ev.target.closest("[data-summon-spirit-imm]");
      if (spAscBtn) {
        if (E.summonSpiritToImmortal && E.summonSpiritToImmortal(parseInt(spAscBtn.getAttribute("data-summon-spirit-imm"), 10)) && currentSheetMode === "immortal") openImmortalModal();
        return;
      }
      // v58 Delegated Controls: Elder Impeachment & Custom Art Preaching
      if (ev.target.id === "btn-elder-impeach") {
        if (E.triggerElderImpeachment && E.triggerElderImpeachment(false)) closeSheet();
        return;
      }
      if (ev.target.id === "btn-preach-custom-art") {
        if (E.preachCustomArtToLineage && E.preachCustomArtToLineage() && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      // v59 Delegated Controls: Tianbao Spirit Bank, Era Futures & Inter-Sect Alliance Expedition
      var bankDepBtn = ev.target.closest("[data-bank-dep]");
      if (bankDepBtn) {
        var bAmt = parseInt(bankDepBtn.getAttribute("data-bank-dep"), 10) || 500;
        if (E.bankDepositOrWithdraw && E.bankDepositOrWithdraw("deposit", bAmt) && currentSheetMode === "expedition") openExpeditionModal();
        return;
      }
      if (ev.target.id === "btn-bank-withdraw") {
        if (E.bankDepositOrWithdraw && E.bankDepositOrWithdraw("withdraw", 0) && currentSheetMode === "expedition") openExpeditionModal();
        return;
      }
      var bankFutBtn = ev.target.closest("[data-bank-future]");
      if (bankFutBtn) {
        var fId = bankFutBtn.getAttribute("data-bank-future");
        var fSel = $("sel-future-stake");
        var fStake = fSel ? (parseInt(fSel.value, 10) || 300) : 300;
        if (E.investBankFuture && E.investBankFuture(fId, fStake) && currentSheetMode === "expedition") openExpeditionModal();
        return;
      }
      if (ev.target.id === "btn-settle-future") {
        if (E.settleBankFuture && E.settleBankFuture(false) && currentSheetMode === "expedition") openExpeditionModal();
        return;
      }
      if (ev.target.id === "btn-alliance-raid") {
        var alSel = $("sel-alliance-sect");
        var alSectId = alSel ? parseInt(alSel.value, 10) : null;
        if (E.launchAllianceExpedition && E.launchAllianceExpedition(alSectId)) closeSheet();
        return;
      }
      // v60 Delegated Controls: Demonic Forbidden Arts, Tier-2 Artifact Spirit Ascension & Annual Chronicles
      var demArtBtn = ev.target.closest("[data-demonic-art]");
      if (demArtBtn) {
        var dArtId = demArtBtn.getAttribute("data-demonic-art");
        if (E.performDemonicArt && E.performDemonicArt(dArtId)) {
          if (dArtId === "break_siege") closeSheet();
          else if (currentSheetMode === "expedition") openExpeditionModal();
        }
        return;
      }
      var ascSpBtn = ev.target.closest("[data-ascend-spirit]");
      if (ascSpBtn) {
        var spSlot = parseInt(ascSpBtn.getAttribute("data-ascend-spirit"), 10);
        if (E.ascendArtifactSpirit && E.ascendArtifactSpirit(spSlot) && currentSheetMode === "abode") openAbodeModal();
        return;
      }
      var gTabBtn = ev.target.closest("[data-gtab]");
      if (gTabBtn) {
        gazetteTab = gTabBtn.getAttribute("data-gtab") || "monthly";
        openGazetteModal(0);
        return;
      }
      if (ev.target.id === "btn-refresh-chronicle") {
        if (E.compileAnnualChronicle && E.world) E.compileAnnualChronicle(E.world.year, true);
        openGazetteModal(0);
        return;
      }
      // v63 Delegated Controls: Actionable Monthly Gazette Intel & Bank Shortcut
      var gzIntelBtn = ev.target.closest("[data-gazette-intel]");
      if (gzIntelBtn) {
        var gParts = gzIntelBtn.getAttribute("data-gazette-intel").split(":");
        var gIssueIdx = parseInt(gParts[0], 10) || 0;
        var gActIdx = parseInt(gParts[1], 10) || 0;
        var gRes = E.executeGazetteIntel ? E.executeGazetteIntel(gIssueIdx, gActIdx) : null;
        if (gRes && gRes.ok) {
          if (gRes.mode === "person" && gRes.personId) openPersonModal(gRes.personId);
          else if (gRes.mode === "duel") return;
          else openGazetteModal(gIssueIdx);
        }
        return;
      }
      if (ev.target.id === "btn-jump-bank") {
        expeditionTab = "treasure";
        openExpeditionModal();
        return;
      }
      if (ev.target.id === "btn-attend-fest") {
        E.attendSectFestival();
        if (currentSheetMode === "abode") openAbodeModal();
        return;
      }
      if (ev.target.closest("[data-learn-art]")) {
        if (E.learnMasterInheritance()) {
          if (currentSheetMode === "person") openPersonModal(currentSheetArg);
          else if (currentSheetMode === "abode") openAbodeModal();
        }
        return;
      }
      var passArtBtn = ev.target.closest("[data-pass-art]");
      if (passArtBtn) {
        var paParts = passArtBtn.getAttribute("data-pass-art").split(":");
        if (E.passInheritanceToDisciple(parseInt(paParts[1], 10), paParts[0])) {
          if (currentSheetMode === "person") openPersonModal(currentSheetArg);
          else if (currentSheetMode === "abode") openAbodeModal();
        }
        return;
      }
      var dTrackBtn = ev.target.closest("[data-disc-track]");
      if (dTrackBtn) {
        var dtParts = dTrackBtn.getAttribute("data-disc-track").split(":");
        if (E.setDiscipleTrack(parseInt(dtParts[1], 10), dtParts[0])) {
          if (currentSheetMode === "person") openPersonModal(currentSheetArg);
          else if (currentSheetMode === "abode") openAbodeModal();
        }
        return;
      }
      if (ev.target.closest("[data-fellow-act]")) {
        if (E.interactFellowDisciple()) closeSheet();
        return;
      }
      var evoBtn = ev.target.closest("[data-evolve-spirit]");
      if (evoBtn) {
        var evoPid = parseInt(evoBtn.getAttribute("data-evolve-spirit"), 10);
        if (E.evolveSpiritCompanion(evoPid) && currentSheetMode === "person") openPersonModal(evoPid);
        return;
      }
      var patBtn = ev.target.closest("[data-patrol-spirit]");
      if (patBtn) {
        var patPid = parseInt(patBtn.getAttribute("data-patrol-spirit"), 10);
        if (E.patrolSpiritCompanion(patPid) && currentSheetMode === "person") openPersonModal(patPid);
        return;
      }
      var spBondBtn = ev.target.closest("[data-spirit-bond]");
      if (spBondBtn) {
        var sbPid = parseInt(spBondBtn.getAttribute("data-spirit-bond"), 10);
        if (E.triggerSpiritBondEvent && E.triggerSpiritBondEvent(sbPid)) closeSheet();
        return;
      }
      if (ev.target.id === "btn-nurture-sword") {
        if (E.nurtureSwordSpirit && E.nurtureSwordSpirit() && currentSheetMode === "person") openPersonModal(currentSheetArg);
        return;
      }
      var allyStrBtn = ev.target.closest("[data-ally-strike]");
      if (allyStrBtn) {
        var asFoeId = parseInt(allyStrBtn.getAttribute("data-ally-strike"), 10);
        if (E.dispatchAllyCounterstrike && E.dispatchAllyCounterstrike(asFoeId) && currentSheetMode === "person") openPersonModal(asFoeId);
        return;
      }
      if (ev.target.id === "btn-explore-tomb") {
        if (E.exploreAncientTomb && E.exploreAncientTomb(expeditionCompanionId)) closeSheet();
        return;
      }
      if (ev.target.id === "btn-realm-alliance") {
        if (E.triggerRealmAllianceBetrayal && E.triggerRealmAllianceBetrayal(true)) closeSheet();
        return;
      }
      if (ev.target.id === "btn-export-bio") {
        var bioTxt = E.buildBiographyText ? E.buildBiographyText(E.world) : "";
        if (bioTxt) {
          downloadTextFile("浮生仙途傳記_" + (E.world.protagonist.name || "主角") + "_第" + E.world.year + "年.txt", bioTxt);
          showToast("已匯出章回體《浮生仙途傳記》(.txt)！");
        }
        return;
      }
      if (ev.target.id === "btn-purify-hd") {
        if (E.purifyHeartDemon()) openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-clear-wanted") {
        if (E.payOffWanted()) openAbodeModal();
        return;
      }
      var upCs = ev.target.closest("[data-up-csect]");
      if (upCs) {
        if (E.upgradeCustomSect(upCs.getAttribute("data-up-csect"))) openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-csect-recruit") {
        if (E.recruitCustomSectDisciple()) openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-csect-tourney") {
        if (E.hostCustomSectTournament()) openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-csect-set-art") {
        var artSelCs = $("sel-csect-art");
        if (artSelCs && E.setCustomSectArt && E.setCustomSectArt(artSelCs.value)) openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-csect-raid-drill") {
        if (E.triggerCustomSectRaid && E.triggerCustomSectRaid(true)) closeSheet();
        return;
      }
      if (ev.target.id === "btn-immortal-emperor-trial") {
        if (E.triggerImmortalEmperorTrial && E.triggerImmortalEmperorTrial()) closeSheet();
        return;
      }
      if (ev.target.id === "btn-imm-bless-heir") {
        var blessSel = $("sel-imm-bless-heir");
        if (blessSel && E.bestowImmortalHeirBlessing && E.bestowImmortalHeirBlessing(parseInt(blessSel.value, 10))) openImmortalModal();
        return;
      }
      if (ev.target.id === "btn-csect-ally") {
        var dSelA = $("sel-csect-dip");
        if (dSelA && E.setCustomSectDiplomacy(parseInt(dSelA.value, 10), "alliance")) openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-csect-war") {
        var dSelW = $("sel-csect-dip");
        if (dSelW && E.setCustomSectDiplomacy(parseInt(dSelW.value, 10), "conflict")) openAbodeModal();
        return;
      }
      // v48 Delegated Controls: Artifact Spirit Awakening, Sect Vein Campaign, Cross-Sect Trade Routes, Fated Prodigies & Prenatal Bonding
      var awakenSpBtn = ev.target.closest("[data-awaken-spirit]");
      if (awakenSpBtn) {
        var asp = awakenSpBtn.getAttribute("data-awaken-spirit").split(":");
        if (E.awakenArtifactSpirit && E.awakenArtifactSpirit(parseInt(asp[0], 10), asp[1] === "1")) openAbodeModal();
        return;
      }
      var veinCampBtn = ev.target.closest("[data-sect-vein-campaign]");
      if (veinCampBtn) {
        if (E.dispatchSectVeinCampaign && E.dispatchSectVeinCampaign(veinCampBtn.getAttribute("data-sect-vein-campaign"))) openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-open-trade-route") {
        var tSel = $("sel-trade-sect");
        if (tSel && E.openSectTradeRoute && E.openSectTradeRoute(parseInt(tSel.value, 10))) openAbodeModal();
        return;
      }
      var closeTrBtn = ev.target.closest("[data-close-trade]");
      if (closeTrBtn) {
        if (E.closeSectTradeRoute && E.closeSectTradeRoute(parseInt(closeTrBtn.getAttribute("data-close-trade"), 10))) openAbodeModal();
        return;
      }
      var prodActBtn = ev.target.closest("[data-prodigy-act]");
      if (prodActBtn) {
        var paParts = prodActBtn.getAttribute("data-prodigy-act").split(":");
        var prId = parseInt(paParts[0], 10);
        var prMode = paParts[1];
        if (E.interactFatedProdigy && E.interactFatedProdigy(prId, prMode)) {
          if (prMode !== "duel") {
            if (currentSheetMode === "ranking") openRankingModal();
            else if (currentSheetMode === "person") openPersonModal(prId);
          }
        }
        return;
      }
      var prenStoryBtn = ev.target.closest("[data-prenatal-story]");
      if (prenStoryBtn) {
        var psId = parseInt(prenStoryBtn.getAttribute("data-prenatal-story"), 10);
        if (E.triggerPrenatalBondingEvent && E.triggerPrenatalBondingEvent(psId, true)) closeSheet();
        return;
      }
      if (ev.target.id === "btn-rand-art-name") {
        var inpArt = $("inp-custom-art-name");
        var presetsArt = app.CUSTOM_ART_NAME_PRESETS || ["太虛斬情劍訣"];
        if (inpArt) inpArt.value = presetsArt[Math.floor(Math.random() * presetsArt.length)];
        return;
      }
      if (ev.target.id === "btn-create-custom-art") {
        var inpNameA = $("inp-custom-art-name");
        var selPathA = $("sel-custom-art-path");
        if (E.createOrUpgradeCustomArt && E.createOrUpgradeCustomArt(inpNameA ? inpNameA.value : "", selPathA ? selPathA.value : "sword")) {
          openAbodeModal();
        }
        return;
      }
      if (ev.target.id === "btn-imprint-custom-art") {
        if (E.imprintCustomArtToDisciples && E.imprintCustomArtToDisciples()) openAbodeModal();
        return;
      }
      var fuseArtBtn = ev.target.closest("[data-fuse-art]");
      if (fuseArtBtn) {
        if (E.fuseSectArtIntoCustomArt && E.fuseSectArtIntoCustomArt(fuseArtBtn.getAttribute("data-fuse-art"))) openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-recast-custom-art") {
        var rSel = $("sel-recast-art-path");
        if (rSel && E.recastCustomArtPath && E.recastCustomArtPath(rSel.value)) openAbodeModal();
        return;
      }
      var veinBtn = ev.target.closest("[data-contest-vein]");
      if (veinBtn) {
        var vParts = veinBtn.getAttribute("data-contest-vein").split(":");
        if (E.contestSpiritVein && E.contestSpiritVein(vParts[1], vParts[0])) {
          if (vParts[0] === "lease") openAbodeModal();
        }
        return;
      }
      var tribBtn = ev.target.closest("[data-partner-trib]");
      if (tribBtn) {
        var tribPid = parseInt(tribBtn.getAttribute("data-partner-trib"), 10);
        if (E.triggerPartnerTribulation && E.triggerPartnerTribulation(tribPid)) closeSheet();
        return;
      }
      var unArr = ev.target.closest("[data-unlock-array]");
      if (unArr) {
        if (E.unlockAbodeArray && E.unlockAbodeArray(unArr.getAttribute("data-unlock-array"))) openAbodeModal();
        return;
      }
      var togArr = ev.target.closest("[data-toggle-array]");
      if (togArr) {
        if (E.toggleAbodeArray && E.toggleAbodeArray(togArr.getAttribute("data-toggle-array"))) openAbodeModal();
        return;
      }
      var divBtn = ev.target.closest("[data-divine-mode]");
      if (divBtn) {
        var dMode = divBtn.getAttribute("data-divine-mode");
        var dArg = "";
        if (dMode === "steer_market") {
          var smSel = $("sel-steer-mkt");
          dArg = smSel ? smSel.value : "alchemy_boom";
        } else if (dMode === "steer_realm") {
          var srSel = $("sel-steer-realm");
          dArg = srSel ? srSel.value : "ancient_vault";
        }
        if (E.castTianjiDivination && E.castTianjiDivination(dMode, dArg)) openAbodeModal();
        return;
      }
      if (ev.target.id === "btn-engrave-set") {
        var slSet = $("sel-set-slot");
        var idSet = $("sel-set-id");
        if (slSet && idSet && E.engraveEquipSet && E.engraveEquipSet(parseInt(slSet.value, 10), idSet.value)) openAbodeModal();
        return;
      }
      var immRmBtn = ev.target.closest("[data-imm-realm]");
      if (immRmBtn) {
        var icSel = $("sel-imm-realm-comp");
        var icId = icSel ? parseInt(icSel.value, 10) : 0;
        if (E.exploreImmortalRealm && E.exploreImmortalRealm(immRmBtn.getAttribute("data-imm-realm"), icId)) closeSheet();
        return;
      }
      var canBtn = ev.target.closest("[data-canonize-imm]");
      if (canBtn) {
        var cParts = canBtn.getAttribute("data-canonize-imm").split(":");
        if (E.canonizeImmortalConsort && E.canonizeImmortalConsort(parseInt(cParts[1], 10), cParts[0])) openImmortalModal();
        return;
      }
      var tameBtn = ev.target.closest("[data-tame-beast]");
      if (tameBtn) {
        if (E.tameSpiritBeast && E.tameSpiritBeast(tameBtn.getAttribute("data-tame-beast"))) openAbodeModal();
        return;
      }
      var feedBtn = ev.target.closest("[data-feed-beast]");
      if (feedBtn) {
        if (E.feedSpiritBeast && E.feedSpiritBeast(feedBtn.getAttribute("data-feed-beast"))) openAbodeModal();
        return;
      }
      var purifyBeastBtn = ev.target.closest("[data-purify-beast]");
      if (purifyBeastBtn) {
        if (E.purifySpiritBeastBloodline && E.purifySpiritBeastBloodline(purifyBeastBtn.getAttribute("data-purify-beast"))) openAbodeModal();
        return;
      }
      var togBeast = ev.target.closest("[data-toggle-beast]");
      if (togBeast) {
        if (E.toggleSpiritBeastActive && E.toggleSpiritBeastActive(togBeast.getAttribute("data-toggle-beast"))) openAbodeModal();
        return;
      }
      var certBtn = ev.target.closest("[data-claim-cert]");
      if (certBtn) {
        if (E.claimDaoCertification && E.claimDaoCertification(certBtn.getAttribute("data-claim-cert"))) openAbodeModal();
        return;
      }
      var hallBtn = ev.target.closest("[data-assign-hall]");
      if (hallBtn) {
        var hParts = hallBtn.getAttribute("data-assign-hall").split(":");
        if (E.assignCustomSectHall && E.assignCustomSectHall(parseInt(hParts[0], 10), hParts[1] || "")) openAbodeModal();
        return;
      }
      var talBtn = ev.target.closest("[data-talent-add]");
      if (talBtn) {
        if (E.allocateReincarnationTalent && E.allocateReincarnationTalent(talBtn.getAttribute("data-talent-add"))) openMemoriesModal();
        return;
      }
      if (ev.target.id === "btn-talent-reset") {
        if (E.resetReincarnationTalents && E.resetReincarnationTalents()) openMemoriesModal();
        return;
      }
      if (ev.target.id === "btn-ancient-crisis") {
        if (E.triggerAncientDomainCrisis && E.triggerAncientDomainCrisis(false, expeditionCompanionId)) closeSheet();
        return;
      }
      var immFac = ev.target.closest("[data-imm-faction]");
      if (immFac) {
        if (E.setImmortalFaction(immFac.getAttribute("data-imm-faction"))) openImmortalModal();
        return;
      }

      // 15. v16 Delegated Controls: Secret Cabinet Artifacts, Proactive Lover-Stealing & Interactive Star-Web
      var buyArt = ev.target.closest("[data-buy-art]");
      if (buyArt) {
        if (E.buyIntimateArtifact(buyArt.getAttribute("data-buy-art"))) openItemsModal();
        return;
      }
      var buyElix = ev.target.closest("[data-buy-elixir]");
      if (buyElix) {
        if (E.buyCarnalElixir && E.buyCarnalElixir(buyElix.getAttribute("data-buy-elixir"))) openItemsModal();
        return;
      }
      var craftElix = ev.target.closest("[data-craft-elixir]");
      if (craftElix) {
        var ceParts = craftElix.getAttribute("data-craft-elixir").split(":");
        if (E.craftCarnalElixir && E.craftCarnalElixir(ceParts[0], parseInt(ceParts[1], 10) || 1)) openAbodeModal();
        return;
      }
      var engMk = ev.target.closest("[data-engrave-mark]");
      if (engMk) {
        var emParts = engMk.getAttribute("data-engrave-mark").split(":");
        var emPid = parseInt(emParts[0], 10);
        if (E.engraveCarnalMark && E.engraveCarnalMark(emPid, emParts[1])) {
          if (currentSheetMode === "items") openItemsModal();
          else openPersonModal(emPid);
        }
        return;
      }
      var sensEnc = ev.target.closest("[data-sensual-enc]");
      if (sensEnc) {
        if (E.triggerSensualEncounter && E.triggerSensualEncounter(sensEnc.getAttribute("data-sensual-enc"))) closeSheet();
        return;
      }
      var haremNightBtn = ev.target.closest("[data-harem-night]");
      if (haremNightBtn) {
        if (E.triggerHaremNightEvent && E.triggerHaremNightEvent(haremNightBtn.getAttribute("data-harem-night"))) closeSheet();
        return;
      }
      var eqArt = ev.target.closest("[data-equip-art]");
      if (eqArt) {
        E.setActiveArtifact(eqArt.getAttribute("data-equip-art") || "");
        openItemsModal();
        return;
      }
      var sedBtn = ev.target.closest("[data-seduce-married]");
      if (sedBtn) {
        var sedPid = parseInt(sedBtn.getAttribute("data-seduce-married"), 10);
        E.seduceMarriedNpc(sedPid);
        openPersonModal(sedPid);
        return;
      }
      var sabBtn = ev.target.closest("[data-sabotage-couple]");
      if (sabBtn) {
        var sabPid = parseInt(sabBtn.getAttribute("data-sabotage-couple"), 10);
        E.sabotageNpcCouple(sabPid);
        openPersonModal(sabPid);
        return;
      }
      var crBtn = ev.target.closest("[data-crash-wedding]");
      if (crBtn) {
        var crPid = parseInt(crBtn.getAttribute("data-crash-wedding"), 10);
        E.crashNpcWedding(crPid);
        openPersonModal(crPid);
        return;
      }
      var npcWeb = ev.target.closest("[data-npc-web]");
      if (npcWeb) {
        starWebCenterId = parseInt(npcWeb.getAttribute("data-npc-web"), 10) || 0;
        starWebFilter = "all";
        rankingTab = "web";
        openRankingModal();
        return;
      }
      var webFilt = ev.target.closest("[data-web-filter]");
      if (webFilt) {
        starWebFilter = webFilt.getAttribute("data-web-filter") || "all";
        openRankingModal();
        return;
      }
      var webCtr = ev.target.closest("[data-web-center]");
      if (webCtr) {
        starWebCenterId = parseInt(webCtr.getAttribute("data-web-center"), 10) || 0;
        openRankingModal();
        return;
      }

      // 16. v17 Delegated Controls: Cauldron Long-Form Intimacy, Childhood Tutoring, Auto-Steward & Local Custom Portrait
      var cIntG = ev.target.closest("[data-cauld-int-gentle]");
      if (cIntG) {
        var cidG = parseInt(cIntG.getAttribute("data-cauld-int-gentle"), 10);
        if (E.extractCauldronIntimate(cidG, "gentle")) { $("modal-sheet").classList.add("hidden"); currentSheetMode = null; }
        return;
      }
      var cIntR = ev.target.closest("[data-cauld-int-ruthless]");
      if (cIntR) {
        var cidR = parseInt(cIntR.getAttribute("data-cauld-int-ruthless"), 10);
        if (E.extractCauldronIntimate(cidR, "ruthless")) { $("modal-sheet").classList.add("hidden"); currentSheetMode = null; }
        return;
      }
      var cNpG = ev.target.closest("[data-cauld-np-gentle]");
      if (cNpG) {
        var cidNG = parseInt(cNpG.getAttribute("data-cauld-np-gentle"), 10);
        if (E.extractCauldronGroupIntimate(cidNG, "gentle", false)) { $("modal-sheet").classList.add("hidden"); currentSheetMode = null; }
        return;
      }
      var cNpR = ev.target.closest("[data-cauld-np-ruthless]");
      if (cNpR) {
        var cidNR = parseInt(cNpR.getAttribute("data-cauld-np-ruthless"), 10);
        if (E.extractCauldronGroupIntimate(cidNR, "ruthless", false)) { $("modal-sheet").classList.add("hidden"); currentSheetMode = null; }
        return;
      }
      var tutBtn = ev.target.closest("[data-tutor-child]");
      if (tutBtn) {
        var tParts = tutBtn.getAttribute("data-tutor-child").split(":");
        var tcId = parseInt(tParts[0], 10);
        if (E.tutorChild(tcId, tParts[1])) openPersonModal(tcId);
        return;
      }
      var stewBtn = ev.target.closest("[data-toggle-steward]");
      if (stewBtn) {
        if (E.toggleAbodeSteward(stewBtn.getAttribute("data-toggle-steward")) !== undefined) openAbodeModal();
        return;
      }
      var upPort = ev.target.closest("[data-upload-portrait]");
      if (upPort) {
        pendingCustomPortraitPid = parseInt(upPort.getAttribute("data-upload-portrait"), 10);
        if ($("inp-custom-portrait-file")) $("inp-custom-portrait-file").click();
        return;
      }
      var rstPort = ev.target.closest("[data-reset-portrait]");
      if (rstPort) {
        var rPid = parseInt(rstPort.getAttribute("data-reset-portrait"), 10);
        if (E.setCustomPortrait(rPid, "")) openPersonModal(rPid);
        return;
      }

      // 17. v23 Delegated Controls: Sect Task Hall, Contribution Exchange & Rank Promotion
      var stTabBtn = ev.target.closest("[data-sttab]");
      if (stTabBtn) {
        sectTaskTab = stTabBtn.getAttribute("data-sttab") || "tasks";
        openSectTasksModal();
        return;
      }
      if (ev.target.id === "btn-jump-sect-tasks") {
        sectTaskTab = "tasks";
        openSectTasksModal();
        return;
      }
      if (ev.target.id === "btn-jump-sect-halls") {
        sectTaskTab = "halls";
        openSectTasksModal();
        return;
      }
      if (ev.target.id === "btn-jump-sect-rank") {
        sectTaskTab = "rank";
        openSectTasksModal();
        return;
      }
      var visitDeptBtn = ev.target.closest("[data-visit-dept]");
      if (visitDeptBtn) {
        var deptKey = visitDeptBtn.getAttribute("data-visit-dept");
        if (E.visitSectDepartment && E.visitSectDepartment(deptKey)) {
          if (deptKey === "law_hall" || deptKey === "craft_hall" || deptKey === "external_hall") closeSheet();
          else openSectTasksModal();
        }
        return;
      }
      if (ev.target.id === "btn-ancestor-aid") {
        if (E.invokeSectAncestorAid && E.invokeSectAncestorAid()) {
          if (currentSheetMode === "sectTasks") openSectTasksModal();
          else if (currentSheetMode === "abode") openAbodeModal();
        }
        return;
      }
      if (ev.target.id === "btn-refresh-stasks") {
        if (E.refreshMonthlySectTasks(true)) openSectTasksModal();
        return;
      }
      if (ev.target.id === "btn-sect-mandatory-duty") {
        if (E.checkMandatorySectDuty && E.checkMandatorySectDuty(true)) closeSheet();
        return;
      }
      if (ev.target.id === "btn-elder-recruit-offer") {
        if (E.triggerElderDiscipleOffer && E.triggerElderDiscipleOffer(true)) closeSheet();
        return;
      }
      var stStart = ev.target.closest("[data-start-stask]");
      if (stStart) {
        var stIdx = parseInt(stStart.getAttribute("data-start-stask"), 10);
        E.startSectTask(stIdx);
        return;
      }
      var advArc = ev.target.closest("[data-advance-arc]");
      if (advArc) {
        var arcIdV = advArc.getAttribute("data-advance-arc");
        if (E.advanceStoryArc && E.advanceStoryArc(arcIdV)) closeSheet();
        return;
      }
      var stRedeem = ev.target.closest("[data-redeem-sect]");
      if (stRedeem) {
        if (E.redeemSectReward(stRedeem.getAttribute("data-redeem-sect"))) openSectTasksModal();
        return;
      }
      var promoBtn = ev.target.closest("[data-promote-target]") || (ev.target.id === "btn-promote-sect-rank" ? ev.target : null);
      if (promoBtn) {
        var pTargetAttr = promoBtn.getAttribute("data-promote-target");
        var pTargetNum = pTargetAttr ? parseInt(pTargetAttr, 10) : null;
        if (E.promoteSectRank(pTargetNum === 6 ? 6 : undefined)) closeSheet();
        return;
      }
      if (ev.target.id === "btn-core-privilege") { if (E.triggerCoreDisciplePrivilege && E.triggerCoreDisciplePrivilege()) closeSheet(); return; }
      if (ev.target.id === "btn-master-private") { if (E.triggerMasterPrivateGuidance && E.triggerMasterPrivateGuidance()) openAbodeModal(); return; }
      if (ev.target.id === "btn-daozi-face") { if (E.triggerDaoziFaceEvent && E.triggerDaoziFaceEvent()) closeSheet(); return; }
      if (ev.target.id === "btn-deacon-duty") { if (E.triggerDeaconDuty && E.triggerDeaconDuty()) closeSheet(); return; }
      if (ev.target.id === "btn-outer-elder-duty") { if (E.triggerOuterElderDuty && E.triggerOuterElderDuty()) openAbodeModal(); return; }
      if (ev.target.id === "btn-grand-elder-council") { if (E.triggerGrandElderCouncil && E.triggerGrandElderCouncil()) closeSheet(); return; }
      if (ev.target.id === "btn-invoke-sect-treasure") { if (E.invokeSectTreasure && E.invokeSectTreasure()) openAbodeModal(); return; }
      if (ev.target.id === "btn-rogue-guest-elder") {
        var selRg = $("sel-rogue-patron");
        if (selRg && E.acceptRogueGuestElder && E.acceptRogueGuestElder(selRg.value)) openAbodeModal();
        return;
      }
      var pickPeakBtn = ev.target.closest("[data-pick-hall-peak]");
      if (pickPeakBtn) {
        if (E.chooseSectHallPeak && E.chooseSectHallPeak(pickPeakBtn.getAttribute("data-pick-hall-peak"))) openAbodeModal();
        return;
      }
      var pickBranchBtn = ev.target.closest("[data-pick-elder-branch]");
      if (pickBranchBtn) {
        if (E.chooseElderBranch && E.chooseElderBranch(pickBranchBtn.getAttribute("data-pick-elder-branch"))) openAbodeModal();
        return;
      }
    });

    // Delegated inputs inside People / Expedition / Logs / Memories / Matchmake modals
    $("modal-sheet-body").addEventListener("change", function (ev) {
      if (ev.target.id === "people-sect") { peopleState.sect = ev.target.value; openPeopleModal(); }
      else if (ev.target.id === "people-role") { peopleState.role = ev.target.value; openPeopleModal(); }
      else if (ev.target.id === "people-origin-tier") { peopleState.originTier = ev.target.value; openPeopleModal(); }
      else if (ev.target.id === "people-rank") { peopleState.rankFilter = ev.target.value; openPeopleModal(); }
      else if (ev.target.id === "people-sort") { peopleState.sort = ev.target.value; openPeopleModal(); }
      else if (ev.target.id === "sel-exp-comp") { expeditionCompanionId = parseInt(ev.target.value, 10) || 0; }
      else if (ev.target.id === "sel-duel-ally") { E.setDuelAlly(parseInt(ev.target.value, 10) || null); openDuelModal(); }
      else if (ev.target.id === "sel-gazette-issue") { openGazetteModal(parseInt(ev.target.value, 10) || 0); }
      else if (ev.target.id === "mem-person-sel") { memoryPersonId = parseInt(ev.target.value, 10) || 0; openMemoriesModal(); }
      else if (ev.target.id === "sel-abode-herb") { if (E.setPreferredHerb) E.setPreferredHerb(ev.target.value); openAbodeModal(); }
      else if (ev.target.id === "sel-mm-sect") { matchmakeSectFilter = ev.target.value; openMatchmakeModal(currentSheetArg); }
    });
    $("modal-sheet-body").addEventListener("input", function (ev) {
      if (ev.target.id === "people-search") {
        peopleState.q = ev.target.value;
        var pos = ev.target.selectionStart;
        openPeopleModal();
        var inp = $("people-search");
        if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
      } else if (ev.target.id === "log-search-inp") {
        logSearchState.q = ev.target.value;
        var pos2 = ev.target.selectionStart;
        openAllLogsModal();
        var inp2 = $("log-search-inp");
        if (inp2) { inp2.focus(); inp2.setSelectionRange(pos2, pos2); }
      } else if (ev.target.id === "mem-search-inp") {
        memorySearchQ = ev.target.value;
        var pos3 = ev.target.selectionStart;
        openMemoriesModal();
        var inp3 = $("mem-search-inp");
        if (inp3) { inp3.focus(); inp3.setSelectionRange(pos3, pos3); }
      }
    });

    // Engine callbacks
    E.onUpdate(function (type, payload) {
      if (type === "toast") { showToast(payload); }
      else if (type === "newSlip" && payload) {
        showSlipNotifyBanner(payload);
        renderTopbar();
      }
      else if (type === "worldInit") {
        lastRescueSig = null;
        lastUrgentSig = null;
        lastSkillsSig = null;
        lastRealmQuestSig = null;
        applyUiFontSize();
        applyAmbientBg();
        renderAll();
      } else if (type === "tick" || type === "actionChanged" || type === "configChanged" || type === "pauseChanged") {
        renderAll();
      } else if (type === "openIntimateStory" && payload && payload.scene) {
        $("modal-backdrop").classList.remove("hidden");
        $("modal-intimate").classList.remove("hidden");
        syncUiPause();
        renderIntimateStoryResult(payload.partnerId, payload.scene);
      } else if (type === "openDuel" || type === "duelUpdated") {
        openDuelModal();
      } else if (type === "openAuction" || type === "auctionUpdated") {
        openAuctionModal();
      } else if (type === "modalQueue") {
        showEventModal(payload);
      } else if (type === "modalClosed") {
        $("modal-event").classList.add("hidden");
        if ($("modal-sheet").classList.contains("hidden") && $("modal-intimate").classList.contains("hidden")) {
          $("modal-backdrop").classList.add("hidden");
        }
        syncUiPause();
        if (currentSheetMode === "person" && currentSheetArg !== null) {
          openPersonModal(currentSheetArg);
        } else if (currentSheetMode === "sectTasks") {
          openSectTasksModal();
        }
      }
    });
  }

  // Four-season ambient canvas (Spring Petals / Summer Fireflies / Autumn Maple / Winter Snow / Immortal Gold Stardust)
  function initPetalCanvas() {
    var canvas = $("petal-canvas");
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    var particles = [];
    var W = 0, H = 0;

    function resize() {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    for (var i = 0; i < 28; i++) {
      var isPetal = i < 16;
      particles.push({
        isPetal: isPetal,
        x: Math.random() * W,
        y: Math.random() * H,
        r: isPetal ? (4 + Math.random() * 4.5) : (1.3 + Math.random() * 2.0),
        vx: (isPetal ? -0.35 : -0.12) + Math.random() * 0.55,
        vy: isPetal ? (0.35 + Math.random() * 0.55) : (0.15 + Math.random() * 0.25),
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.025,
        sway: Math.random() * Math.PI * 2,
        alpha: isPetal ? (0.30 + Math.random() * 0.34) : (0.28 + Math.random() * 0.45)
      });
    }

    function frame() {
      var enabled = !E.world || !E.world.config || E.world.config.petals !== false;
      if (!document.hidden && enabled) {
        ctx.clearRect(0, 0, W, H);
        var inImm = !!(E.world && E.world.inImmortalRealm);
        var m = (E.world && E.world.month) || 3;
        var season = inImm ? "immortal" : (m >= 3 && m <= 5 ? "spring" : (m >= 6 && m <= 8 ? "summer" : (m >= 9 && m <= 11 ? "autumn" : "winter")));

        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];
          p.sway += 0.018;
          p.x += p.vx + Math.sin(p.sway) * (p.isPetal ? 0.35 : 0.16);
          p.y += (season === "summer" || season === "immortal") ? (-p.vy * 0.55) : p.vy;
          p.angle += p.spin;
          if (p.y > H + 16) { p.y = -14; p.x = Math.random() * W; }
          if (p.y < -16) { p.y = H + 14; p.x = Math.random() * W; }
          if (p.x < -20) p.x = W + 16;
          if (p.x > W + 20) p.x = -16;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          if (season === "immortal") {
            var pulseI = 0.55 + 0.45 * Math.sin(p.sway * 2);
            ctx.fillStyle = "rgba(246, 223, 135, " + (p.alpha * pulseI) + ")";
            ctx.beginPath();
            ctx.arc(0, 0, p.isPetal ? p.r * 0.52 : p.r * 0.9, 0, Math.PI * 2);
            ctx.fill();
          } else if (season === "summer") {
            var pulseS = 0.45 + 0.55 * Math.sin(p.sway * 2.4);
            ctx.fillStyle = "rgba(165, 243, 160, " + (p.alpha * pulseS) + ")";
            ctx.beginPath();
            ctx.arc(0, 0, p.isPetal ? p.r * 0.48 : p.r * 0.85, 0, Math.PI * 2);
            ctx.fill();
          } else if (season === "winter") {
            ctx.fillStyle = "rgba(225, 240, 255, " + (p.alpha * 0.9) + ")";
            ctx.beginPath();
            ctx.arc(0, 0, p.isPetal ? p.r * 0.5 : p.r * 0.75, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.isPetal) {
            ctx.fillStyle = season === "autumn"
              ? ("rgba(232, 112, 74, " + p.alpha + ")")
              : ("rgba(244, 182, 202, " + p.alpha + ")");
            ctx.beginPath();
            ctx.moveTo(0, -p.r);
            ctx.bezierCurveTo(p.r * 0.9, -p.r * 0.4, p.r * 0.8, p.r * 0.8, 0, p.r);
            ctx.bezierCurveTo(-p.r * 0.8, p.r * 0.8, -p.r * 0.9, -p.r * 0.4, 0, -p.r);
            ctx.fill();
          } else {
            ctx.fillStyle = "rgba(232, 200, 128, " + p.alpha + ")";
            ctx.beginPath();
            ctx.arc(0, 0, p.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      } else if (!enabled) {
        ctx.clearRect(0, 0, W, H);
      }
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyUiFontSize("lg");
    applyAmbientBg("clouds");
    initStartScreen();
    bindEvents();
    initPetalCanvas();
  });
})(window.XianApp);
