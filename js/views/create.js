/* ==========================================================================
   views/create.js — إنشاء بطولة جديدة (4 خطوات)
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM;
  const ui = EFTM.ui;
  const icons = EFTM.icons;

  const MAX_PLAYERS = 24;
  const TYPES = [
    { key: "league", title: "دوري", desc: "كل لاعب يواجه الجميع، والترتيب بالنقاط", icon: "list", catalog: "league" },
    { key: "knockout", title: "كأس", desc: "خروج مغلوب من أول مباراة حتى النهائي", icon: "trophy", catalog: null },
    { key: "champions", title: "دوري أبطال أوروبا", desc: "دور مجموعات ثم أدوار إقصائية", icon: "star", catalog: "champions" },
    { key: "world_cup", title: "كأس العالم", desc: "منتخبات: مجموعات ثم خروج مغلوب", icon: "globe", catalog: "world_cup" },
    { key: "euro", title: "اليورو", desc: "منتخبات أوروبية: مجموعات ثم إقصائي", icon: "euro", catalog: "euro" },
    { key: "custom_cup", title: "كأس مخصص", desc: "مجموعات بأعداد تختارها ثم أدوار إقصائية", icon: "sparkle", catalog: null }
  ];

  let S = null;

  function reset() {
    S = {
      step: 1,
      name: "",
      type: "league",
      leagueId: "epl",
      emblem: "trophy",
      customName: "",
      legMode: "single",
      points: { win: 3, draw: 1, loss: 0, bonusFiveGoals: true },
      groupSize: 4,
      qualifiers: 2,
      players: [],
      playerTeams: {}, // { playerId: teamId } — منتخب مختار داخل البطولة، مش في متحف اللاعبين
      newName: "",
      newTeam: ""
    };
  }

  function typeDef() { return TYPES.find(t => t.key === S.type) || TYPES[0]; }
  function isCupType() { return S.type === "champions" || S.type === "world_cup" || S.type === "euro" || S.type === "custom_cup"; }
  function catalogId() {
    if (S.type === "league") return S.leagueId;
    const def = typeDef();
    return def.catalog;
  }

  function isNationalCatalog(cat) { return cat === "world_cup" || cat === "euro"; }
  function teamNameOf(cat, id) {
    const t = (teamsFor(cat) || []).find(x => x.id === id);
    return t ? t.name : "";
  }
  /* في بطولة منتخبات: اللاعب اللي فريقه نادي أو فاضي محتاج منتخب من كتالوج البطولة. */
  function needsNationalTeam(p) {
    if (!isNationalCatalog(catalogId())) return false;
    return !(p && p.teamCatalog && isNationalCatalog(p.teamCatalog));
  }
  function teamReady(p) {
    if (!p) return false;
    return !needsNationalTeam(p) || !!S.playerTeams[p.id];
  }

  function stepValid(step) {
    if (step === 1) return S.name.trim().length >= 3 && (S.type === "league" ? !!S.leagueId : true);
    if (step === 2) return S.players.length >= 2 && S.players.length <= MAX_PLAYERS && (!isCupType() || S.players.length >= 4) &&
      S.players.map(id => getPlayer(id)).filter(Boolean).every(teamReady);
    if (step === 3) {
      if (!isCupType()) return true;
      const groups = Math.max(1, Math.ceil(S.players.length / S.groupSize));
      return S.groupSize >= 2 && S.groupSize <= 5 && S.qualifiers >= 1 && S.qualifiers <= S.groupSize && groups * S.qualifiers >= 2;
    }
    return true;
  }

  function stepperHtml() {
    const labels = ["الاسم والنوع", "اللاعبون", "الإعدادات", "مراجعة"];
    return '<div class="stepper">' + labels.map((label, i) => {
      const n = i + 1;
      const cls = S.step === n ? " is-active" : S.step > n ? " is-done" : "";
      return (i ? '<span class="stepper__line"></span>' : "") +
        '<div class="stepper__step' + cls + '"><span class="stepper__num">' + (S.step > n ? icons.get("check", 12) : ui.num(n)) + "</span>" + label + "</div>";
    }).join("") + "</div>";
  }

  function stepOne() {
    const isLeague = S.type === "league";
    const leagueList = (typeof LEAGUES !== "undefined" && LEAGUES) || root.LEAGUES || [];
    const leagues = ui.dropdown({
      role: "league", name: "league", value: S.leagueId,
      options: leagueList.map(l => ({ value: l.id, label: l.name, icon: ui.leagueBadge(l.id) }))
    });
    return '<div class="wizard__panel">' +
      '<h2 class="wizard__title">اسم البطولة ونوعها</h2>' +
      '<p class="wizard__sub">اختر اسمًا واضحًا ونوع المنافسة. يمكنك تغيير الشعار والاسم في أي وقت لاحق.</p>' +
      '<div class="stack gap-16">' +
        '<div class="field"><label class="label" for="tName">اسم البطولة <span class="req">*</span></label>' +
          '<input class="input" id="tName" type="text" maxlength="48" placeholder="مثال: دوري الجمعة" value="' + ui.esc(S.name) + '" data-role="name" autofocus>' +
          '<span class="hint">3 أحرف على الأقل.</span></div>' +
        '<div class="field"><span class="label">نوع البطولة <span class="req">*</span></span>' +
          '<div class="type-grid">' + TYPES.map(t =>
            '<button type="button" class="option-card' + (S.type === t.key ? " is-active" : "") + '" data-type="' + t.key + '">' +
              '<span class="option-card__icon">' + icons.get(t.icon, 21) + "</span>" +
              '<span class="grow"><span class="option-card__title">' + ui.esc(t.title) + "</span>" +
              '<span class="option-card__desc">' + ui.esc(t.desc) + "</span></span></button>").join("") + "</div></div>" +
        (isLeague
          ? '<div class="field"><label class="label" for="tLeague">الدوري</label>' +
            leagues +
            '<span class="hint">يظهر اسم الدوري في البطاقة والترتيب.</span></div>'
          : "") +
        '<div class="field"><span class="label">شعار البطولة</span>' +
          '<div class="emblem-row">' + ui.EMBLEM_ICONS.map(name =>
            '<button type="button" class="emblem-btn' + (S.emblem === name ? " is-active" : "") + '" data-emblem="' + name + '" aria-label="شعار">' +
            icons.get(name, 21) + "</button>").join("") + "</div>" +
          '<span class="hint">اختر رمزًا يظهر بجوار اسم البطولة.</span></div>' +
      "</div></div>";
  }

  function catalogOptionsLocal() {
    const leagueList = (typeof LEAGUES !== "undefined" && LEAGUES) || root.LEAGUES || [];
    const cupList = (typeof CUPS !== "undefined" && CUPS) || root.CUPS || [];
    return leagueList.map(l => ({ value: l.id, label: l.name, icon: ui.leagueBadge(l.id) }))
      .concat(cupList.map(c => ({ value: c.id, label: c.name, icon: icons.get("trophy", 17, "dd__ico-svg") })));
  }

  function museumTakenTeams(cat, selfId) {
    const out = {};
    allPlayers().forEach(p => {
      if (!p.teamId) return;
      if (selfId && p.id === selfId) return;
      if (cat && p.teamCatalog && p.teamCatalog !== cat) return;
      out[p.teamId] = p.name;
    });
    return out;
  }

  function museumTeamOptions(cat, selected, selfId) {
    const teams = cat ? teamsFor(cat) : [];
    const tk = museumTakenTeams(cat, selfId);
    return [{ value: "", label: "بدون فريق", icon: "" }].concat(teams.map(t => ({
      value: t.id, label: t.name, icon: ui.teamBadge({ teamCatalog: cat, teamId: t.id, team: t.name }),
      disabled: !!tk[t.id] && t.id !== selected,
      meta: tk[t.id] && t.id !== selected ? tk[t.id] : ""
    })));
  }

  function openTeamChanger(id, after) {
    const p = getPlayer(id);
    if (!p) return;
    const firstCat = p.teamCatalog || catalogId() || "epl";
    ui.modal({
      title: 'تغيير نادي «' + p.name + '»',
      body: '<div class="stack gap-12">' +
        '<div class="field"><span class="label">الدوري / المنتخبات</span>' +
          ui.dropdown({ role: "chCat", name: "chCat", value: firstCat, options: catalogOptionsLocal() }) + "</div>" +
        '<div class="field"><span class="label">النادي / المنتخب</span>' +
          '<div data-role="chTeamWrap">' + ui.dropdown({ role: "chTeam", name: "chTeam", value: p.teamId || "", options: museumTeamOptions(firstCat, p.teamId || "", p.id) }) + "</div></div>" +
        '<p class="hint">التغيير بيتحفظ في ملف اللاعب نفسه، مش في البطولة بس.</p>' +
      "</div>",
      footer: '<button class="btn btn--primary" type="button" data-act="save">حفظ</button>' +
              '<button class="btn btn--ghost" type="button" data-act="cancel">إلغاء</button>',
      onMount: (el, close) => {
        const catIn = el.querySelector('[data-role="chCat"]');
        const wrap = el.querySelector('[data-role="chTeamWrap"]');
        catIn.addEventListener("change", () => {
          wrap.innerHTML = ui.dropdown({ role: "chTeam", name: "chTeam", value: "", options: museumTeamOptions(catIn.value, "", p.id) });
        });
        el.querySelector('[data-act="cancel"]').addEventListener("click", close);
        el.querySelector('[data-act="save"]').addEventListener("click", () => {
          const cat = catIn.value;
          const tSel = el.querySelector('[data-role="chTeam"]');
          const teamId = (tSel && tSel.value) || "";
          const team = teamId ? (teamsFor(cat) || []).find(t => t.id === teamId) : null;
          const db = loadDB();
          const rec = db.players.find(x => x.id === id);
          if (!rec) { close(); return; }
          rec.team = team ? team.name : "";
          rec.teamId = teamId || null;
          rec.teamCatalog = teamId ? cat : null;
          saveDB();
          if (teamId && typeof isNationalCatalog === "function" && isNationalCatalog(cat)) S.playerTeams[id] = teamId;
          ui.toast("تم تغيير النادي", "success");
          close();
          if (after) after();
        });
      }
    });
  }

  function stepTwo() {
    const players = allPlayers();
    const catalog = catalogId();
    const teams = catalog ? teamsFor(catalog) : [];
    const takenTeams = pid => {
      const out = {};
      S.players.forEach(id => {
        if (pid && id === pid) return;
        const v = S.playerTeams[id];
        if (v) { const pl = getPlayer(id); out[v] = pl ? pl.name : ""; }
      });
      return out;
    };
    const selected = S.players.map(id => getPlayer(id)).filter(Boolean);
    return '<div class="wizard__panel">' +
      '<h2 class="wizard__title">لاعبو البطولة</h2>' +
      '<p class="wizard__sub">اختر لاعبين موجودين أو أضف لاعبين جدد. الحد الأقصى ' + ui.num(MAX_PLAYERS) + " لاعبًا، والحد الأدنى " + (isCupType() ? "4 لاعبين لبطولة المجموعات" : "لاعبان") + ".</p>" +
      '<div class="player-picker">' +
        '<div class="stack gap-10">' +
          '<div class="row gap-8" style="justify-content:space-between">' +
            '<span class="label">اللاعبون المسجّلون (' + ui.num(players.length) + ")</span>" +
            '<span class="badge' + (S.players.length ? " badge--gold" : "") + '">' + ui.num(S.players.length) + " / " + ui.num(MAX_PLAYERS) + " مختار</span>" +
          "</div>" +
          '<div class="player-pool" data-role="pool">' +
            (players.length ? players.map(p => {
              const on = S.players.includes(p.id);
              return '<button type="button" class="player-pool__row' + (on ? " is-selected" : "") + '" data-player="' + ui.esc(p.id) + '">' +
                '<span class="check' + (on ? " is-checked" : "") + '">' + icons.get("check", 13) + "</span>" +
                ui.playerBadge(p, "sm") +
                '<span class="grow" style="min-width:0"><span class="small strong truncate" style="display:block">' + ui.esc(p.name) + "</span>" +
                '<span class="tiny dim truncate" style="display:block">' + ui.esc(p.team || "بدون فريق") + "</span></span>" +
                "</button>";
            }).join("") : '<div class="card__body dim small">لا يوجد لاعبون بعد — أضف أول لاعب من النموذج بجانبك.</div>') +
          "</div>" +
        "</div>" +
        '<div class="stack gap-12">' +
          '<div class="card card--pad stack gap-10">' +
            '<span class="label">إضافة لاعب جديد</span>' +
            '<input class="input" type="text" maxlength="32" placeholder="اسم اللاعب" value="' + ui.esc(S.newName) + '" data-role="newName">' +
            (teams.length
              ? ui.dropdown({
                  role: "newTeam", name: "newTeam", value: S.newTeam,
                  placeholder: "بدون فريق",
                  options: [{ value: "", label: "بدون فريق", icon: "" }].concat(teams.map(t => {
                    const tk = takenTeams(null);
                    return {
                      value: t.id, label: t.name, icon: ui.teamBadge({ teamCatalog: catalog, teamId: t.id, team: t.name }),
                      disabled: !!tk[t.id], meta: tk[t.id] || ""
                    };
                  }))
                })
              : '<input class="input" type="text" maxlength="32" placeholder="الفريق (اختياري)" value="' + ui.esc(S.newTeam) + '" data-role="newTeamText">') +
            '<button class="btn btn--gold btn--block" type="button" data-role="addPlayer">' + icons.get("plus", 16) + "إضافة واختيار</button>" +
          "</div>" +
          '<div class="card card--pad stack gap-8">' +
            '<span class="label">المختارون (' + ui.num(selected.length) + ")</span>" +
            (selected.length
              ? '<div class="selected-list">' + selected.map(p => {
                  const pick = needsNationalTeam(p);
                  const picked = S.playerTeams[p.id] || "";
                  return '<div class="selected-item">' + ui.playerBadge(p, "sm") +
                    '<span class="grow" style="min-width:0"><span class="selected-item__name truncate">' + ui.esc(p.name) + "</span>" +
                    (pick
                      ? ui.dropdown({
                          role: "teamFor", name: "teamFor", value: picked, cls: "dd--mini",
                          placeholder: "اختر منتخبًا…",
                          attrs: { "data-team-for": p.id },
                          options: [{ value: "", label: "اختر منتخبًا…", icon: "" }].concat(teams.map(t => {
                            const tk = takenTeams(p.id);
                            return {
                              value: t.id, label: t.name, icon: ui.teamBadge({ teamCatalog: catalog, teamId: t.id, team: t.name }),
                              disabled: !!tk[t.id], meta: tk[t.id] || ""
                            };
                          }))
                        })
                      : '<span class="selected-item__team tiny dim truncate">' + ui.esc(p.team || "بدون فريق") + "</span>") +
                    '<button type="button" class="linkbtn" data-teamchange="' + ui.esc(p.id) + '">تغيير النادي</button>' +
                    "</span>" +
                    '<button type="button" class="del" data-del="' + ui.esc(p.id) + '" aria-label="حذف اللاعب" title="حذف اللاعب">' + icons.get("trash", 14) + "</button>" +
                    '<button type="button" class="remove" data-remove="' + ui.esc(p.id) + '" aria-label="إزالة من البطولة" title="إزالة من البطولة">' + icons.get("x", 14) + "</button></div>";
                }).join("") + "</div>"
              : '<span class="hint">لم تختر أي لاعب بعد.</span>') +
          "</div>" +
        "</div>" +
      "</div></div>";
  }

  function stepThree() {
    if (!isCupType()) {
      return '<div class="wizard__panel">' +
        '<h2 class="wizard__title">إعدادات المنافسة</h2>' +
        '<p class="wizard__sub">نظام ' + (S.type === "league" ? "الدوري" : "الكأس") + " لا يحتاج إعدادات مجموعات.</p>" +
        '<div class="stack gap-16">' +
          '<div class="field"><span class="label">نظام المواجهات</span>' +
            '<div class="grid grid--2">' +
              '<button type="button" class="option-card' + (S.legMode === "single" ? " is-active" : "") + '" data-leg="single">' +
                '<span class="option-card__icon">' + icons.get("whistle", 21) + "</span>" +
                '<span class="grow"><span class="option-card__title">مباراة واحدة</span><span class="option-card__desc">كل مواجهة تُلعب مرة واحدة</span></span></button>' +
              '<button type="button" class="option-card' + (S.legMode === "double" ? " is-active" : "") + '" data-leg="double">' +
                '<span class="option-card__icon">' + icons.get("refresh", 21) + "</span>" +
                '<span class="grow"><span class="option-card__title">ذهاب وعودة</span><span class="option-card__desc">كل مواجهة تُلعب مرتين</span></span></button>' +
            "</div></div>" +
          (S.type === "league" ? pointsHtml() : "") +
        "</div></div>";
    }
    const groups = Math.max(1, Math.ceil(S.players.length / S.groupSize));
    return '<div class="wizard__panel">' +
      '<h2 class="wizard__title">إعدادات المجموعات والأدوار</h2>' +
      '<p class="wizard__sub">سيتم توزيع اللاعبين عشوائيًا على المجموعات، ثم يتأهل الأوائل إلى الأدوار الإقصائية.</p>' +
      '<div class="stack gap-16">' +
        '<div class="grid grid--2">' +
          '<div class="field"><span class="label">عدد اللاعبين في المجموعة</span>' +
            ui.dropdown({ role: "groupSize", name: "groupSize", value: S.groupSize,
              options: [2, 3, 4, 5].map(n => ({ value: n, label: ui.num(n) + " لاعبين" })) }) + "</div>" +
          '<div class="field"><span class="label">عدد المتأهلين من كل مجموعة</span>' +
            ui.dropdown({ role: "qualifiers", name: "qualifiers", value: S.qualifiers,
              options: [1, 2, 3, 4].map(n => ({ value: n, label: ui.num(n) + (n === 1 ? " لاعب" : " لاعبين") })) }) + "</div>" +
        "</div>" +
        '<div class="review-row"><span class="k">عدد المجموعات المتوقع</span><span class="v">' + ui.num(groups) + " مجموعات · " + ui.num(groups * S.qualifiers) + " متأهل</span></div>" +
        '<div class="field"><span class="label">نظام المواجهات</span>' +
          '<div class="grid grid--2">' +
            '<button type="button" class="option-card' + (S.legMode === "single" ? " is-active" : "") + '" data-leg="single">' +
              '<span class="option-card__icon">' + icons.get("whistle", 21) + "</span>" +
              '<span class="grow"><span class="option-card__title">مباراة واحدة</span><span class="option-card__desc">في المجموعات والإقصائي</span></span></button>' +
            '<button type="button" class="option-card' + (S.legMode === "double" ? " is-active" : "") + '" data-leg="double">' +
              '<span class="option-card__icon">' + icons.get("refresh", 21) + "</span>" +
              '<span class="grow"><span class="option-card__title">ذهاب وعودة</span><span class="option-card__desc">مباراتان في كل مواجهة</span></span></button>' +
          "</div></div>" +
        pointsHtml() +
      "</div></div>";
  }

  function pointsHtml() {
    return '<div class="field"><span class="label">احتساب النقاط</span>' +
      '<div class="grid grid--2">' +
        '<label class="switch"><input type="checkbox" data-role="bonus" checked><span class="switch__track"></span>' +
          '<span class="small">نقطة إضافية عند تسجيل 5 أهداف أو أكثر</span></label>' +
        '<span class="hint">الفوز 3 نقاط · التعادل نقطة · الخسارة صفر.</span>' +
      "</div></div>";
  }

  function stepFour() {
    const def = typeDef();
    const players = S.players.map(id => getPlayer(id)).filter(Boolean);
    const comp = ui.compInfo(catalogId());
    const system = isCupType() ? "مجموعات + خروج مغلوب" : S.type === "knockout" ? "خروج مغلوب" : "دوري من دور واحد أو ذهاب وعودة";
    const groups = Math.max(1, Math.ceil(S.players.length / S.groupSize));
    return '<div class="wizard__panel">' +
      '<h2 class="wizard__title">مراجعة وإنشاء البطولة</h2>' +
      '<p class="wizard__sub">راجع البيانات. عند الضغط على «إنشاء البطولة وبدء القرعة» سيتم توليد المباريات وتوزيع المجموعات فورًا.</p>' +
      '<div class="review-grid">' +
        '<div class="review-row"><span class="k">اسم البطولة</span><span class="v">' + ui.esc(S.name) + "</span></div>" +
        '<div class="review-row"><span class="k">النوع</span><span class="v">' + ui.esc(def.title) + "</span></div>" +
        '<div class="review-row"><span class="k">المنافسة</span><span class="v">' + ui.esc(comp ? comp.name : def.title) + "</span></div>" +
        '<div class="review-row"><span class="k">عدد اللاعبين</span><span class="v">' + ui.num(players.length) + "</span></div>" +
        '<div class="review-row"><span class="k">النظام</span><span class="v">' + ui.esc(system) + "</span></div>" +
        '<div class="review-row"><span class="k">المواجهات</span><span class="v">' + (S.legMode === "double" ? "ذهاب وعودة" : "مباراة واحدة") + "</span></div>" +
        (isCupType() ? '<div class="review-row"><span class="k">المجموعات</span><span class="v">' + ui.num(groups) + " × " + ui.num(S.groupSize) + " · يتأهل " + ui.num(S.qualifiers) + "</span></div>" : "") +
        '<div class="review-row"><span class="k">نقطة الخماسية</span><span class="v">' + (S.points.bonusFiveGoals ? "مفعّلة" : "غير مفعّلة") + "</span></div>" +
      "</div>" +
      '<div class="card card--pad" style="margin-top:14px"><div class="row gap-8 wrap">' +
        players.map(p => '<span class="chip">' + ui.esc(p.name) + "</span>").join("") +
      "</div></div>" +
      '<div class="wizard__foot">' +
        '<button class="btn btn--ghost" type="button" data-role="back">' + icons.get("arrowRight", 16) + "رجوع</button>" +
        '<button class="btn btn--primary btn--lg" type="button" data-role="create">' + icons.get("trophy", 18) + "إنشاء البطولة وبدء القرعة</button>" +
      "</div></div>";
  }

  function render(rootEl) {
    if (!S) reset();
    const body = S.step === 1 ? stepOne() : S.step === 2 ? stepTwo() : S.step === 3 ? stepThree() : stepFour();
    const canNext = stepValid(S.step);
    rootEl.innerHTML =
      '<div class="wizard">' +
        '<div class="page-head">' +
          '<div><div class="page-head__eyebrow">' + icons.get("plus", 15) + "بطولة جديدة</div>" +
            '<h1 class="page-head__title">إنشاء بطولة</h1>' +
            '<p class="page-head__sub">أربع خطوات: الاسم والنوع، اللاعبون، الإعدادات، ثم المراجعة.</p></div>' +
          '<div class="page-head__actions"><a class="btn btn--ghost" href="#/tournaments">إلغاء</a></div>' +
        "</div>" +
        stepperHtml() +
        body +
        (S.step < 4
          ? '<div class="wizard__foot" style="border:0;padding-top:14px">' +
              '<button class="btn btn--ghost" type="button" data-role="back"' + (S.step === 1 ? " disabled" : "") + ">" +
                icons.get("arrowRight", 16) + "رجوع</button>" +
              '<button class="btn btn--primary" type="button" data-role="next"' + (canNext ? "" : " disabled") + ">التالي" +
                icons.get("arrowLeft", 16) + "</button>" +
            "</div>"
          : "") +
      "</div>";

    wire(rootEl);
  }

  function wire(rootEl) {
    const q = sel => rootEl.querySelector(sel);
    const nameInput = q('[data-role="name"]');
    if (nameInput) {
      nameInput.addEventListener("input", () => {
        S.name = nameInput.value;
        const next = q('[data-role="next"]');
        if (next) next.disabled = !stepValid(S.step);
      });
    }
    rootEl.querySelectorAll("[data-type]").forEach(btn => btn.addEventListener("click", () => {
      S.type = btn.getAttribute("data-type");
      if (S.type === "league" && !S.leagueId) S.leagueId = "epl";
      render(rootEl);
    }));
    const leagueSel = q('[data-role="league"]');
    if (leagueSel) leagueSel.addEventListener("change", () => { S.leagueId = leagueSel.value; });
    rootEl.querySelectorAll("[data-emblem]").forEach(btn => btn.addEventListener("click", () => {
      S.emblem = btn.getAttribute("data-emblem");
      rootEl.querySelectorAll("[data-emblem]").forEach(b => b.classList.toggle("is-active", b === btn));
    }));

    rootEl.querySelectorAll("[data-player]").forEach(btn => btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-player");
      if (S.players.includes(id)) S.players = S.players.filter(x => x !== id);
      else if (S.players.length >= MAX_PLAYERS) { ui.toast("الحد الأقصى " + MAX_PLAYERS + " لاعبًا", "error"); return; }
      else S.players.push(id);
      render(rootEl);
    }));
    rootEl.querySelectorAll("[data-team-for]").forEach(sel => sel.addEventListener("change", () => {
      const id = sel.getAttribute("data-team-for");
      if (sel.value) S.playerTeams[id] = sel.value; else delete S.playerTeams[id];
      const next = q('[data-role="next"]');
      if (next) next.disabled = !stepValid(S.step);
    }));
    rootEl.querySelectorAll("[data-remove]").forEach(btn => btn.addEventListener("click", () => {
      S.players = S.players.filter(x => x !== btn.getAttribute("data-remove"));
      render(rootEl);
    }));

    rootEl.querySelectorAll("[data-teamchange]").forEach(btn => btn.addEventListener("click", ev => {
      ev.preventDefault();
      ev.stopPropagation();
      openTeamChanger(btn.getAttribute("data-teamchange"), () => render(rootEl));
    }));

    rootEl.querySelectorAll("[data-del]").forEach(btn => btn.addEventListener("click", ev => {
      ev.preventDefault();
      ev.stopPropagation();
      const id = btn.getAttribute("data-del");
      const p = getPlayer(id);
      if (!p) return;
      const involved = tournamentsInvolvingPlayer(id);
      ui.confirm({
        title: "حذف اللاعب",
        text: 'هل ترغب في حذف اللاعب "' + p.name + '"؟',
        extra: involved.length
          ? '<p class="modal__text" style="color:var(--text-3);font-size:var(--fs-13)">مشارك في ' + ui.num(involved.length) + " بطولة — هيتشال منها هو ونتائجه.</p>"
          : "",
        confirmText: "حذف", danger: true
      }).then(ok => {
        if (!ok) return;
        removePlayerPermanently(id);
        S.players = S.players.filter(x => x !== id);
        if (S.playerTeams) delete S.playerTeams[id];
        ui.toast("تم حذف اللاعب", "success");
        render(rootEl);
      });
    }));

    const newName = q('[data-role="newName"]');
    if (newName) newName.addEventListener("input", () => { S.newName = newName.value; });
    const teamSel = q('[data-role="newTeam"]');
    if (teamSel) teamSel.addEventListener("change", () => { S.newTeam = teamSel.value; });
    const teamTxt = q('[data-role="newTeamText"]');
    if (teamTxt) teamTxt.addEventListener("input", () => { S.newTeam = teamTxt.value; });

    const addBtn = q('[data-role="addPlayer"]');
    if (addBtn) addBtn.addEventListener("click", () => {
      const name = (S.newName || "").trim();
      if (name.length < 2) { ui.toast("اكتب اسم اللاعب أولًا", "error"); return; }
      if (S.players.length >= MAX_PLAYERS) { ui.toast("الحد الأقصى " + MAX_PLAYERS + " لاعبًا", "error"); return; }
      const dup = allPlayers().find(p => p.name.trim().toLowerCase() === name.toLowerCase());
      if (dup) { ui.toast("اللاعب «" + dup.name + "» موجود بالفعل", "error"); return; }
      const catalog = catalogId();
      const isTeamId = !!S.newTeam && !!catalog && teamsFor(catalog).some(t => t.id === S.newTeam);
      const player = createPlayer({
        name: name,
        team: isTeamId ? (teamsFor(catalog).find(t => t.id === S.newTeam) || {}).name : (S.newTeam || ""),
        teamCatalog: isTeamId ? catalog : null,
        teamId: isTeamId ? S.newTeam : null
      });
      S.players.push(player.id);
      S.newName = ""; S.newTeam = "";
      ui.toast("تمت إضافة اللاعب " + player.name, "success");
      render(rootEl);
    });

    const gSel = q('[data-role="groupSize"]');
    if (gSel) gSel.addEventListener("change", () => { S.groupSize = Number(gSel.value); render(rootEl); });
    const qSel = q('[data-role="qualifiers"]');
    if (qSel) qSel.addEventListener("change", () => { S.qualifiers = Number(qSel.value); render(rootEl); });
    rootEl.querySelectorAll("[data-leg]").forEach(btn => btn.addEventListener("click", () => {
      S.legMode = btn.getAttribute("data-leg");
      render(rootEl);
    }));
    const bonus = q('[data-role="bonus"]');
    if (bonus) {
      bonus.checked = !!S.points.bonusFiveGoals;
      bonus.addEventListener("change", () => { S.points.bonusFiveGoals = bonus.checked; });
    }

    const back = q('[data-role="back"]');
    if (back) back.addEventListener("click", () => {
      if (S.step > 1) { S.step--; render(rootEl); }
      else EFTM.router.go("/tournaments");
    });
    const next = q('[data-role="next"]');
    if (next) next.addEventListener("click", () => {
      if (!stepValid(S.step)) {
        ui.toast(S.step === 1 ? "اكمل اسم البطولة أولًا (3 أحرف على الأقل)" :
          S.step === 2 ? (S.players.map(id => getPlayer(id)).filter(Boolean).some(p => !teamReady(p)) ? "اختر منتخبًا لكل لاعب فريقه نادي" : isCupType() ? "اختر 4 لاعبين على الأقل" : "اختر لاعبين اثنين على الأقل") :
          "راجع إعدادات المجموعات", "error");
        return;
      }
      S.step++;
      render(rootEl);
    });

    const createBtn = q('[data-role="create"]');
    if (createBtn) createBtn.addEventListener("click", () => {
      if (!stepValid(1) || !stepValid(2) || !stepValid(3)) { ui.toast("البيانات غير مكتملة", "error"); return; }
      ui.busy(createBtn, true);
      try {
        const def = typeDef();
        const cfg = {
          name: S.name.trim(),
          logo: "icon:" + S.emblem,
          type: S.type === "league" ? "league" : S.type === "knockout" ? "knockout" : "cup",
          leagueId: S.type === "league" ? S.leagueId : (def.catalog || null),
          customLeagueName: null,
          legMode: S.legMode,
          pointsSystem: { win: 3, draw: 1, loss: 0, bonusFiveGoals: !!S.points.bonusFiveGoals, bonusCleanSheet: false },
          playerIds: S.players.slice(),
          playerTeams: (function () {
            const map = {};
            S.players.forEach(id => { if (S.playerTeams[id]) map[id] = { catalog: catalogId(), id: S.playerTeams[id] }; });
            return Object.keys(map).length ? map : null;
          })(),
          groupSize: S.groupSize,
          qualifiersPerGroup: S.qualifiers
        };
        const t = createTournament(cfg);
        if (!t) throw new Error("create failed");
        reset();
        ui.toast("تم إنشاء البطولة «" + t.name + "»", "success");
        if (root.EFTM.refreshNotifBadge) root.EFTM.refreshNotifBadge();
        EFTM.router.go("/t/" + t.id);
      } catch (err) {
        console.error(err);
        ui.busy(createBtn, false);
        ui.toast("تعذر إنشاء البطولة، حاول مرة أخرى", "error");
      }
    });
  }

  EFTM.views = EFTM.views || {};
  EFTM.views.create = render;
})(window);
