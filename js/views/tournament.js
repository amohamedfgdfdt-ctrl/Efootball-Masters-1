/* ==========================================================================
   views/tournament.js — صفحة البطولة: مباريات، ترتيب، مجموعات، إقصائي، إحصاء
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM;
  const ui = EFTM.ui;
  const icons = EFTM.icons;

  const state = { tab: "matches", filter: "all", lastId: null };
  let RO = false; // read-only (share link) mode for the current render

  function playerName(id) {
    const p = getPlayer(id);
    return p ? p.name : "—";
  }

  function playerObj(id, t) {
    return ui.teamOf(t, id) || getPlayer(id) || { id: id, name: "—" };
  }

  function isCup(t) { return t.type === "cup"; }
  function hasKnockout(t) { return t.matches.some(m => m.stage === "knockout"); }

  function bracketSize(t) {
    const ko = t.matches.filter(m => m.stage === "knockout");
    if (!ko.length) return 0;
    const firstRound = ko.reduce((min, m) => Math.min(min, m.round), ko[0].round);
    const ties = new Set(ko.filter(m => m.round === firstRound).map(m => m.tieId));
    return ties.size * 2;
  }

  /* ---------------- match rows ---------------- */
  function matchRow(t, m) {
    const home = playerObj(m.homeId, t);
    const away = playerObj(m.awayId, t);
    const played = m.played && !m.isBye;
    const scoreHtml = m.isBye
      ? '<span class="match__score match__score--pending">تأهل مباشر</span>'
      : played
        ? '<span class="match__score"><span class="sc">' + ui.num(m.homeGoals) + '</span><span class="sep">-</span><span class="sc">' + ui.num(m.awayGoals) + "</span>" +
          (m.penaltyWinner ? '<span class="pens" style="font-size:10px;color:var(--text-3)">(' + ui.num(m.penaltyHome) + "-" + ui.num(m.penaltyAway) + ")</span>" : "") + "</span>"
        : '<span class="match__score match__score--pending">لم تُلعب</span>';
    const canEdit = !m.isBye && t.status !== "completed" && !RO;
    return '<div class="match" data-match="' + ui.esc(m.id) + '">' +
      '<div class="match__side">' + ui.teamBadge(home) + '<span class="match__name">' + ui.esc(home.name) + "</span></div>" +
      scoreHtml +
      '<div class="match__side match__side--away">' + ui.teamBadge(away) + '<span class="match__name">' + ui.esc(away.name) + "</span></div>" +
      '<div class="match__meta">' +
        (m.leg === 2 ? '<span class="badge badge--muted">مباراة العودة</span>' : "") +
        (m.stage === "group" ? '<span class="badge badge--muted">' + ui.esc((t.groups[m.groupIndex] || {}).name || "مجموعة") + "</span>" : "") +
        (m.playedAt ? "<span>" + ui.date(m.playedAt) + "</span>" : "") +
        (canEdit
          ? '<span class="match__actions" style="margin-inline-start:auto">' +
            '<button class="btn btn--quiet btn--sm" type="button" data-act="edit">' + icons.get(played ? "edit" : "plus", 14) + (played ? "تعديل" : "تسجيل") + "</button>" +
            (played ? '<button class="btn btn--quiet btn--sm" type="button" data-act="clear" aria-label="مسح النتيجة">' + icons.get("refresh", 14) + "</button>" : "") +
            "</span>"
          : "") +
      "</div>" +
    "</div>";
  }

  function matchesPanel(t) {
    const filter = state.filter;
    const visible = t.matches.filter(m => {
      if (filter === "pending") return !m.played && !m.isBye;
      if (filter === "played") return m.played && !m.isBye;
      return true;
    });
    if (!visible.length) {
      return ui.empty({ icon: "whistle", title: "لا مباريات في هذا التصنيف", text: "غيّر التصنيف أو ابدأ بتسجيل النتائج." });
    }
    const groups = [];
    const push = (title, icon, list) => { if (list.length) groups.push({ title: title, icon: icon, list: list }); };

    if (isCup(t) && t.groups && t.groups.length) {
      t.groups.forEach((g, gi) => push(g.name, "layers", visible.filter(m => m.stage === "group" && m.groupIndex === gi)));
    }
    const koVisible = visible.filter(m => m.stage === "knockout");
    if (koVisible.length) {
      const rounds = [...new Set(koVisible.map(m => m.round))].sort((a, b) => a - b);
      const size = bracketSize(t);
      rounds.forEach(r => push(ui.roundLabel(r, size), "bracket", koVisible.filter(m => m.round === r)));
    }
    const leagueVisible = visible.filter(m => m.stage !== "group" && m.stage !== "knockout");
    if (leagueVisible.length) {
      const rounds = [...new Set(leagueVisible.map(m => m.round))].sort((a, b) => a - b);
      rounds.forEach(r => push("الجولة " + ui.num(r), "calendar", leagueVisible.filter(m => m.round === r)));
    }

    return groups.map(g =>
      '<div class="card" style="margin-bottom:14px">' +
        '<div class="card__head"><span class="card__title">' + icons.get(g.icon, 17) + ui.esc(g.title) + "</span>" +
          '<span class="badge">' + ui.num(g.list.filter(m => m.played).length) + " / " + ui.num(g.list.length) + "</span></div>" +
        '<div class="list">' + g.list.map(m => matchRow(t, m)).join("") + "</div>" +
      "</div>").join("");
  }

  /* ---------------- bracket ---------------- */
  function bracketPanel(t) {
    const ko = t.matches.filter(m => m.stage === "knockout");
    if (!ko.length) {
      return ui.empty({
        icon: "bracket",
        title: "لم يبدأ الدور الإقصائي بعد",
        text: isCup(t) ? "أكمل مباريات دور المجموعات ليتأهل الأوائل تلقائيًا إلى الأدوار الإقصائية." : "لا توجد أدوار إقصائية في هذه البطولة."
      });
    }
    const size = bracketSize(t);
    const rounds = [...new Set(ko.map(m => m.round))].sort((a, b) => a - b);
    return '<div class="bracket">' + rounds.map(r => {
      const ties = [...new Set(ko.filter(m => m.round === r).map(m => m.tieId))];
      return '<div class="bracket__round">' +
        '<div class="bracket__round-title">' + ui.esc(ui.roundLabel(r, size)) + "</div>" +
        '<div class="bracket__ties">' + ties.map(tid => {
          const agg = tieAggregate(t, tid);
          if (!agg) return "";
          const a = playerObj(agg.teamA, t);
          const b = agg.teamB ? playerObj(agg.teamB, t) : null;
          const legs = agg.legs.filter(m => !m.isBye);
          const played = legs.every(m => m.played);
          return '<div class="tie">' +
            '<div class="tie__team' + (agg.winner === agg.teamA ? " is-winner" : "") + '">' +
              ui.teamBadge(a, "sm") + '<span class="truncate">' + ui.esc(a.name) + "</span>" +
              '<span class="score num">' + (played ? ui.num(agg.aggA) : "–") + "</span></div>" +
            '<div class="tie__team' + (b && agg.winner === agg.teamB ? " is-winner" : "") + (b ? "" : " is-empty") + '">' +
              (b ? ui.teamBadge(b, "sm") + '<span class="truncate">' + ui.esc(b.name) + "</span>" : "<span>بانتظار المتأهل</span>") +
              '<span class="score num">' + (played && b ? ui.num(agg.aggB) : "–") + "</span></div>" +
          "</div>";
        }).join("") + "</div></div>";
    }).join("") + "</div>" +
    (t.knockoutChampion
      ? '<div class="card card--pad" style="margin-top:12px;border-color:var(--line-gold);background:linear-gradient(135deg,rgba(214,173,96,.16),rgba(25,28,34,.6))">' +
        '<div class="row gap-10"><span class="badge badge--gold">' + icons.get("crown", 12) + "بطل البطولة</span>" +
        '<span class="strong">' + ui.esc(playerName(t.knockoutChampion)) + "</span></div></div>"
      : "");
  }

  /* ---------------- score modal ---------------- */
  function openScoreModal(t, m, after) {
    const home = playerObj(m.homeId, t);
    const away = playerObj(m.awayId, t);
    const needsPens = m.stage === "knockout";
    const body =
      '<div class="score-input-row">' +
        '<div class="field"><label class="label">' + ui.esc(home.name) + "</label>" +
          '<input class="input input--num" type="number" min="0" max="99" inputmode="numeric" data-side="home" value="' + (m.homeGoals == null ? "" : m.homeGoals) + '"></div>' +
        '<span class="vs">×</span>' +
        '<div class="field"><label class="label">' + ui.esc(away.name) + "</label>" +
          '<input class="input input--num" type="number" min="0" max="99" inputmode="numeric" data-side="away" value="' + (m.awayGoals == null ? "" : m.awayGoals) + '"></div>' +
      "</div>" +
      '<div class="hint" data-role="err"></div>' +
      (needsPens
        ? '<div class="card card--pad stack gap-8" data-role="pens" hidden>' +
            '<span class="label">ركلات الترجيح (مطلوبة عند التعادل)</span>' +
            '<div class="score-input-row">' +
              '<input class="input input--num" type="number" min="0" max="30" inputmode="numeric" data-side="penHome" placeholder="0">' +
              '<span class="vs">×</span>' +
              '<input class="input input--num" type="number" min="0" max="30" inputmode="numeric" data-side="penAway" placeholder="0">' +
            "</div></div>"
        : "") +
      '<p class="hint">الفوز الاعتباري يُسجَّل 3 - 0. النتيجة تُحدّث الترتيب والإحصائيات فورًا.</p>';
    ui.modal({
      title: "نتيجة المباراة",
      body: body,
      footer: '<button class="btn btn--primary" type="button" data-act="save">حفظ النتيجة</button>' +
              '<button class="btn btn--ghost" type="button" data-act="cancel">إلغاء</button>',
      onMount: (el, close) => {
        const hIn = el.querySelector('[data-side="home"]');
        const aIn = el.querySelector('[data-side="away"]');
        const phIn = el.querySelector('[data-side="penHome"]');
        const paIn = el.querySelector('[data-side="penAway"]');
        const pensBox = el.querySelector('[data-role="pens"]');
        const errBox = el.querySelector('[data-role="err"]');
        const syncPens = () => {
          if (!pensBox) return;
          const hv = hIn.value === "" ? null : Number(hIn.value);
          const av = aIn.value === "" ? null : Number(aIn.value);
          pensBox.hidden = !(hv != null && av != null && hv === av);
        };
        hIn.addEventListener("input", syncPens);
        aIn.addEventListener("input", syncPens);
        syncPens();
        el.querySelector('[data-act="cancel"]').addEventListener("click", close);
        el.querySelector('[data-act="save"]').addEventListener("click", () => {
          const hv = hIn.value === "" ? null : Number(hIn.value);
          const av = aIn.value === "" ? null : Number(aIn.value);
          if (hv == null || av == null || hv < 0 || av < 0 || hv > 99 || av > 99 || !Number.isInteger(hv) || !Number.isInteger(av)) {
            errBox.textContent = "أدخل نتيجة صحيحة لكل لاعب (0 - 99).";
            errBox.classList.add("hint--error");
            return;
          }
          let ph = null, pa = null;
          if (pensBox && !pensBox.hidden) {
            ph = Number(phIn.value || 0);
            pa = Number(paIn.value || 0);
            if (ph === pa) { errBox.textContent = "ركلات الترجيح لا تنتهي بالتعادل."; errBox.classList.add("hint--error"); return; }
          }
          recordResult(t.id, m.id, hv, av, ph, pa);
          close();
          ui.toast("تم حفظ النتيجة وتحديث الترتيب", "success");
          after();
        });
      }
    });
  }

  /* ---------------- actions ---------------- */
  function openAddPlayer(t, after) {
    const existing = new Set(t.playerIds);
    const options = allPlayers().filter(p => !existing.has(p.id));
    if (!options.length) { ui.toast("كل اللاعبين المسجّلين موجودون بالفعل في البطولة", "error"); return; }
    ui.modal({
      title: "إضافة لاعب إلى البطولة",
      body: '<div class="field"><span class="label">اللاعب</span>' +
        ui.dropdown({ role: "pick", name: "pick", value: options[0].id,
          options: options.map(p => ({ value: p.id, label: p.name, icon: ui.playerBadge(p, "sm") })) }) + "</div>" +
        '<p class="hint">سيتم توليد مباريات اللاعب الجديد تلقائيًا حسب نظام البطولة.</p>',
      footer: '<button class="btn btn--primary" type="button" data-act="add">إضافة</button>' +
              '<button class="btn btn--ghost" type="button" data-act="cancel">إلغاء</button>',
      onMount: (el, close) => {
        el.querySelector('[data-act="cancel"]').addEventListener("click", close);
        el.querySelector('[data-act="add"]').addEventListener("click", () => {
          const id = el.querySelector('[data-role="pick"]').value;
          const ok = addLatePlayerToTournament(t.id, id);
          if (ok) { ui.toast("تمت إضافة اللاعب وتوليد مبارياته", "success"); close(); after(); }
          else { ui.toast("تعذر إضافة اللاعب", "error"); }
        });
      }
    });
  }

  function openManagePlayers(t, after) {
    const rows = t.playerIds.filter(id => id !== "__BYE__").map(id => {
      const p = playerObj(id, t);
      const withdrawn = (t.withdrawnPlayerIds || []).includes(id);
      return '<div class="list__row">' + ui.playerBadge(p, "sm") +
        '<div class="list__main"><div class="list__title">' + ui.esc(p.name) + "</div>" +
        '<div class="list__sub">' + (withdrawn ? "منسحب" : "مشارك") + "</div></div>" +
        (withdrawn ? "" : '<button class="btn btn--quiet btn--sm" type="button" data-withdraw="' + ui.esc(id) + '">انسحاب</button>') +
        "</div>";
    }).join("");
    ui.modal({
      title: "لاعبو البطولة",
      body: '<div class="list">' + rows + "</div><p class='hint'>الانسحاب يمنح المنافس فوزًا اعتباريًا 3 - 0 في المباريات المتبقية.</p>",
      footer: '<button class="btn btn--ghost" type="button" data-act="close">إغلاق</button>',
      onMount: (el, close) => {
        el.querySelector('[data-act="close"]').addEventListener("click", close);
        el.querySelectorAll("[data-withdraw]").forEach(btn => btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-withdraw");
          withdrawPlayerFromTournament(t.id, id);
          ui.toast("تم تسجيل الانسحاب", "success");
          close();
          after();
        }));
      }
    });
  }

  /* ---------------- main render ---------------- */
  function render(rootEl, params) {
    const t = getTournament(params.id);
    if (!t) {
      rootEl.innerHTML = ui.empty({
        icon: "alert", title: "البطولة غير موجودة", text: "ربما تم حذفها أو نقلها إلى السجل.",
        actions: '<a class="btn btn--primary" href="#/tournaments">كل البطولات</a>'
      });
      return;
    }
    renderTournament(rootEl, t, { readonly: false, key: params.id });
  }

  /* Share links render the very same page from the URL payload, with every
     write control removed — nothing on this screen can touch the device. */
  function renderShared(rootEl, t) {
    renderTournament(rootEl, t, { readonly: true, key: "shared:" + t.id });
  }

  function renderTournament(rootEl, t, ctx) {
    const readonly = !!ctx.readonly;
    RO = readonly;
    if (state.lastId !== ctx.key) {
      state.lastId = ctx.key;
      state.tab = "matches";
      state.filter = "all";
    }
    const total = t.matches.filter(m => !m.isBye).length;
    const done = t.matches.filter(m => m.played && !m.isBye).length;
    const info = ui.typeInfo(t);
    const completed = t.status === "completed";
    const allPlayed = t.matches.filter(m => !m.isBye).every(m => m.played);
    const canComplete = !completed && (t.type === "league" ? allPlayed : !!t.knockoutChampion);

    const tabs = [
      { key: "matches", label: "المباريات", icon: "whistle", count: total },
      { key: "table", label: "الترتيب", icon: "table" },
      isCup(t) && t.groups ? { key: "groups", label: "المجموعات", icon: "layers", count: t.groups.length } : null,
      hasKnockout(t) || t.type === "knockout" ? { key: "bracket", label: "الأدوار الإقصائية", icon: "bracket" } : null,
      { key: "stats", label: "الإحصائيات", icon: "chart" }
    ].filter(Boolean);
    if (!tabs.some(x => x.key === state.tab)) state.tab = "matches";

    let panel = "";
    if (state.tab === "matches") {
      panel =
        '<div class="panel-toolbar">' +
          '<div class="tabs">' +
            ["all", "pending", "played"].map(f =>
              '<button class="tab' + (state.filter === f ? " is-active" : "") + '" data-filter="' + f + '">' +
              (f === "all" ? "الكل" : f === "pending" ? "لم تُلعب" : "منتهية") + "</button>").join("") +
          "</div>" +
          '<div class="row gap-8" style="margin-inline-start:auto">' +
            '<button class="btn btn--ghost btn--sm" type="button" data-act="results-sheet">' + icons.get("share", 15) + "مشاركة النتائج</button>" +
            (!completed && !readonly ? '<button class="btn btn--ghost btn--sm" type="button" data-act="add-player">' + icons.get("plus", 15) + "لاعب</button>" : "") +
            (!completed && !readonly ? '<button class="btn btn--ghost btn--sm" type="button" data-act="manage">' + icons.get("users", 15) + "إدارة اللاعبين</button>" : "") +
          "</div>" +
        "</div>" + matchesPanel(t);
    } else if (state.tab === "table") {
      panel = isCup(t) && t.groups
        ? t.groups.map((g, gi) =>
            '<div class="group-block"><div class="group-block__head"><span class="group-block__title">' + icons.get("layers", 16) + ui.esc(g.name) + "</span>" +
            '<span class="badge badge--gold">يتأهل ' + ui.num(t.qualifiersPerGroup || 2) + "</span></div>" +
            ui.standingsTable(computeGroupStandings(t, gi), { qualify: t.qualifiersPerGroup || 2, teamOf: function (id) { return playerObj(id, t); } }) + "</div>").join("")
        : ui.standingsTable(computeStandings(t), { showForm: true, teamOf: function (id) { return playerObj(id, t); } });
    } else if (state.tab === "groups") {
      panel = (t.groups || []).map((g, gi) =>
        '<div class="group-block"><div class="group-block__head"><span class="group-block__title">' + icons.get("layers", 16) + ui.esc(g.name) + "</span>" +
        '<span class="badge badge--gold">يتأهل ' + ui.num(t.qualifiersPerGroup || 2) + "</span></div>" +
        ui.standingsTable(computeGroupStandings(t, gi), { qualify: t.qualifiersPerGroup || 2, teamOf: function (id) { return playerObj(id, t); } }) + "</div>").join("");
    } else if (state.tab === "bracket") {
      panel = bracketPanel(t);
    } else {
      const stats = computeTournamentStatistics(t);
      panel = '<div class="grid grid--4">' + stats.map(s =>
        '<div class="stat"><span class="stat__label">' + s.icon + ui.esc(s.label) + "</span>" +
        '<span class="stat__value">' + ui.esc(String(s.value)) + "</span>" +
        (s.sub ? '<span class="stat__sub">' + ui.esc(s.sub) + "</span>" : "") + "</div>").join("") + "</div>";
    }

    rootEl.innerHTML =
      '<div class="t-head">' +
        '<span class="t-head__emblem">' + icons.get(ui.emblemIcon(t), 32) + "</span>" +
        '<div class="t-head__body">' +
          '<h1 class="t-head__title">' + ui.esc(t.name) + "</h1>" +
          '<div class="t-head__meta">' + ui.typeBadge(t) +
            (completed
              ? '<span class="badge badge--green">' + icons.get("check", 11) + "مكتملة</span>"
              : '<span class="badge badge--live">' + icons.get("play", 11) + "جارية</span>") +
            '<span class="badge badge--muted">' + ui.num(t.playerIds.filter(id => id !== "__BYE__").length) + " لاعبين</span>" +
            '<span class="badge badge--muted">' + (t.legMode === "double" ? "ذهاب وعودة" : "مباراة واحدة") + "</span>" +
            (t.awards && t.awards.champion ? '<span class="badge badge--gold">' + icons.get("crown", 11) + "البطل: " + ui.esc(playerName(t.awards.champion)) + "</span>" : "") +
          "</div>" +
          '<div class="t-progress"><span class="t-progress__label"><span class="num">' + ui.num(done) + " / " + ui.num(total) + "</span> مباراة</span>" + ui.progress(done, total) + "</div>" +
        "</div>" +
        '<div class="t-head__actions">' +
          (readonly
            ? '<span class="badge badge--gold ro-badge">' + icons.get("lock", 12) + "عرض للقراءة فقط</span>" +
              '<button class="btn btn--ghost btn--sm" type="button" data-act="result-card">' + icons.get("share", 15) + "شارك نتيجتك</button>" +
              '<button class="btn btn--ghost btn--sm" type="button" data-act="share">' + icons.get("share", 15) + "مشاركة</button>"
            : (canComplete ? '<button class="btn btn--primary" type="button" data-act="complete">' + icons.get("check", 16) + "إكمال البطولة</button>" : "") +
              (completed ? '<a class="btn btn--gold" href="#/history">' + icons.get("archive", 16) + "السجل</a>" : "") +
              '<button class="btn btn--ghost" type="button" data-act="result-card">' + icons.get("share", 16) + "شارك نتيجتك</button>" +
              '<button class="btn btn--ghost" type="button" data-act="share">' + icons.get("share", 16) + "مشاركة</button>" +
              '<button class="btn btn--ghost" type="button" data-act="duplicate">' + icons.get("copy", 16) + "نسخ</button>" +
              '<button class="btn btn--quiet" type="button" data-act="delete" aria-label="حذف البطولة">' + icons.get("trash", 16) + "</button>") +
        "</div>" +
      "</div>" +
      '<div class="panel-toolbar"><div class="tabs">' + tabs.map(tb =>
        '<button class="tab' + (state.tab === tb.key ? " is-active" : "") + '" data-tab="' + tb.key + '">' +
        icons.get(tb.icon, 15) + ui.esc(tb.label) + (tb.count != null ? " (" + ui.num(tb.count) + ")" : "") + "</button>").join("") + "</div></div>" +
      panel;

    const rerender = () => renderTournament(rootEl, t, ctx);

    rootEl.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => {
      state.tab = b.getAttribute("data-tab");
      rerender();
    }));
    rootEl.querySelectorAll("[data-filter]").forEach(b => b.addEventListener("click", () => {
      state.filter = b.getAttribute("data-filter");
      rerender();
    }));
    rootEl.querySelectorAll("[data-match]").forEach(row => {
      const mid = row.getAttribute("data-match");
      const m = t.matches.find(x => x.id === mid);
      if (!m) return;
      const edit = row.querySelector('[data-act="edit"]');
      if (edit) edit.addEventListener("click", () => openScoreModal(t, m, rerender));
      const clear = row.querySelector('[data-act="clear"]');
      if (clear) clear.addEventListener("click", () => {
        ui.confirm({
          title: "مسح النتيجة", text: "سيتم مسح نتيجة هذه المباراة وتحديث الترتيب والإحصائيات.",
          confirmText: "مسح", danger: true
        }).then(ok => { if (ok) { clearResult(t.id, m.id); ui.toast("تم مسح النتيجة", "success"); rerender(); } });
      });
    });
    const addBtn = rootEl.querySelector('[data-act="add-player"]');
    if (addBtn) addBtn.addEventListener("click", () => openAddPlayer(t, rerender));
    const manageBtn = rootEl.querySelector('[data-act="manage"]');
    if (manageBtn) manageBtn.addEventListener("click", () => openManagePlayers(t, rerender));
    const openShareMenu = () => {
      if (EFTM.sheets) EFTM.sheets.menu(t);
      else EFTM.resultCard.open("tournament", t);
    };
    const cardBtn = rootEl.querySelector('[data-act="result-card"]');
    if (cardBtn) cardBtn.addEventListener("click", openShareMenu);
    const sheetBtn = rootEl.querySelector('[data-act="results-sheet"]');
    if (sheetBtn) sheetBtn.addEventListener("click", openShareMenu);
    const shareBtn = rootEl.querySelector('[data-act="share"]');
    if (shareBtn) shareBtn.addEventListener("click", () => EFTM.share.openSheet(t));
    const dupBtn = rootEl.querySelector('[data-act="duplicate"]');
    if (dupBtn) dupBtn.addEventListener("click", () => {
      const copy = duplicateTournament(t.id);
      if (copy) { ui.toast("تم إنشاء نسخة جديدة", "success"); EFTM.router.go("/t/" + copy.id); }
    });
    const delBtn = rootEl.querySelector('[data-act="delete"]');
    if (delBtn) delBtn.addEventListener("click", () => {
      ui.confirm({
        title: "حذف البطولة",
        text: "سيتم نقل «" + t.name + "» إلى السجل كبطولة محذوفة مع الاحتفاظ بنسخة من بياناتها.",
        confirmText: "حذف", danger: true
      }).then(ok => {
        if (!ok) return;
        deleteTournament(t.id);
        ui.toast("تم نقل البطولة إلى السجل", "success");
        EFTM.router.go("/tournaments");
      });
    });
    const completeBtn = rootEl.querySelector('[data-act="complete"]');
    if (completeBtn) completeBtn.addEventListener("click", () => {
      const finished = completeTournament(t.id);
      if (!finished) { ui.toast("لم تكتمل شروط إكمال البطولة بعد", "error"); return; }
      ui.toast("تم إكمال البطولة وحفظها في السجل", "success");
      if (root.EFTM.refreshNotifBadge) root.EFTM.refreshNotifBadge();
      rerender();
    });
  }

  EFTM.views = EFTM.views || {};
  EFTM.views.tournament = render;
  EFTM.views.tournament.renderShared = renderShared;
})(window);
