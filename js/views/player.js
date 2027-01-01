/* ==========================================================================
   views/player.js — متحف اللاعب: الملف التفصيلي
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM;
  const ui = EFTM.ui;
  const icons = EFTM.icons;

  function statTile(label, value, sub, icon) {
    return '<div class="stat">' +
      '<span class="stat__label">' + (icon ? icons.get(icon, 14) : "") + ui.esc(label) + "</span>" +
      '<span class="stat__value">' + ui.esc(String(value)) + "</span>" +
      (sub ? '<span class="stat__sub">' + ui.esc(sub) + "</span>" : "") + "</div>";
  }

  function timeline(tl) {
    if (!tl.length) return '<div class="card__body dim small">لا مواسم مكتملة بعد.</div>';
    const max = Math.max.apply(null, tl.map(x => x.goals).concat([1]));
    return '<div class="card__body"><div class="stack gap-10">' + tl.map(x =>
      '<div class="row gap-10"><div style="min-width:120px" class="small truncate">' + ui.esc(x.name) + "</div>" +
        '<div class="progress grow"><div class="progress__bar" style="width:' + Math.round((x.goals / max) * 100) + '%"></div></div>' +
        '<div class="tiny dim nowrap">' + ui.num(x.goals) + " هدف · " + ui.num(x.winRate) + "% فوز</div></div>").join("") + "</div></div>";
  }

  function render(rootEl, params) {
    const p = getPlayer(params.id);
    if (!p) {
      rootEl.innerHTML = ui.empty({
        icon: "alert", title: "اللاعب غير موجود", text: "ربما تمت أرشفته أو حذفه.",
        actions: '<a class="btn btn--primary" href="#/players">كل اللاعبين</a>'
      });
      return;
    }
    const museum = computePlayerMuseum(p.id);
    const c = p.career || {};
    const rating = museum ? museum.rating : 0;
    const trophies = museum ? museum.trophies : [];
    const awards = museum ? museum.awards : [];
    const achievements = museum ? museum.achievements : [];
    const tl = computePlayerPerformanceTimeline(p.id);
    const tournaments = tournamentsInvolvingPlayer(p.id).filter(t => t.status !== "deleted");
    const others = allPlayers().filter(x => x.id !== p.id);
    const winRate = c.matchesPlayed ? Math.round((c.wins / c.matchesPlayed) * 100) : 0;

    rootEl.innerHTML =
      '<div class="row gap-8 small" style="margin-bottom:12px">' +
        '<a class="link" href="#/players">' + icons.get("arrowRight", 15) + "كل اللاعبين</a></div>" +
      '<div class="museum-head">' +
        ui.playerBadge(p, "xl") +
        '<div class="grow" style="min-width:0">' +
          '<h1 class="page-head__title">' + ui.esc(p.name) + "</h1>" +
          '<div class="row gap-8 wrap" style="margin-top:6px">' +
            '<span class="badge badge--gold">' + icons.get("star", 11) + "مستوى " + ui.num(p.level) + "</span>" +
            '<span class="badge">' + icons.get("flame", 11) + ui.num(p.xp) + " نقطة خبرة</span>" +
            (p.team ? '<span class="badge">' + ui.esc(p.team) + "</span>" : "") +
            '<span class="badge badge--muted">' + ui.num(tournaments.length) + " بطولة</span>" +
          "</div>" +
          '<div class="row gap-8 wrap" style="margin-top:10px">' +
            '<button class="btn btn--ghost btn--sm" type="button" data-act="result-card">' + icons.get("share", 15) + "شارك نتيجتك</button>" +
          "</div>" +
        "</div>" +
        '<div class="rating-ring" style="--rating:' + rating + '"><span class="rating-ring__value">' + ui.num(rating) + "</span></div>" +
      "</div>" +

      '<div class="grid grid--4">' +
        statTile("مباريات", ui.num(c.matchesPlayed || 0), ui.num(c.wins || 0) + " فوز", "whistle") +
        statTile("أهداف", ui.num(c.goals || 0), (c.matchesPlayed ? (c.goals / c.matchesPlayed).toFixed(2) : "0.00") + " لكل مباراة", "ball") +
        statTile("ألقاب", ui.num(c.tournamentsWon || 0), "من " + ui.num(c.tournamentsPlayed || 0) + " مشاركة", "trophy") +
        statTile("نسبة الفوز", ui.num(winRate) + "%", ui.num(c.draws || 0) + " تعادل · " + ui.num(c.losses || 0) + " خسارة", "trendUp") +
      "</div>" +

      '<section class="section"><div class="grid grid--2">' +
        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("chart", 17) + "سجل الأداء</span></div>" +
          '<div class="card__body"><div class="grid grid--2" style="gap:10px">' +
            '<div class="kv"><span class="kv__k">أهداف مستقبلة</span><span class="kv__v">' + ui.num(c.goalsConceded || 0) + "</span></div>" +
            '<div class="kv"><span class="kv__k">شباك نظيفة</span><span class="kv__v">' + ui.num(c.cleanSheets || 0) + "</span></div>" +
            '<div class="kv"><span class="kv__k">هاتريك</span><span class="kv__v">' + ui.num(c.hattricks || 0) + "</span></div>" +
            '<div class="kv"><span class="kv__k">خماسيات</span><span class="kv__v">' + ui.num(c.fiveStars || 0) + "</span></div>" +
            '<div class="kv"><span class="kv__k">أطول سلسلة فوز</span><span class="kv__v">' + ui.num(c.bestWinStreak || 0) + "</span></div>" +
            '<div class="kv"><span class="kv__k">أطول سلسلة دون خسارة</span><span class="kv__v">' + ui.num(c.bestUnbeatenStreak || 0) + "</span></div>" +
            '<div class="kv"><span class="kv__k">أكبر فوز</span><span class="kv__v">' + ui.esc(c.biggestWin ? c.biggestWin.score : "—") + "</span></div>" +
            '<div class="kv"><span class="kv__k">نقاط المكافآت</span><span class="kv__v">' + ui.num(c.bonusCount || 0) + "</span></div>" +
          "</div></div></div>" +
        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("medal", 17) + "الألقاب والجوائز</span>" +
          '<span class="badge">' + ui.num(trophies.length + awards.length) + "</span></div>" +
          '<div class="list">' +
            (trophies.length ? trophies.map(t =>
              '<div class="list__row"><span class="avatar avatar--sm">' + icons.get("trophy", 15) + "</span>" +
              '<div class="list__main"><div class="list__title">' + ui.esc(t.name) + "</div>" +
              '<div class="list__sub">بطل · ' + ui.date(t.date) + "</div></div></div>").join("") : "") +
            (awards.length ? awards.map(a =>
              '<div class="list__row"><span class="avatar avatar--sm">' + icons.get("medalStar", 15) + "</span>" +
              '<div class="list__main"><div class="list__title">' + ui.esc(a.label) + "</div>" +
              '<div class="list__sub">' + ui.esc(a.tournament) + " · " + ui.date(a.date) + "</div></div></div>").join("") : "") +
            (!trophies.length && !awards.length ? '<div class="card__body dim small">لا ألقاب بعد — أكمل بطولة لتحصل على أول لقب.</div>' : "") +
          "</div></div>" +
      "</div></section>" +

      '<section class="section"><div class="card">' +
        '<div class="card__head"><span class="card__title">' + icons.get("chart", 17) + "تطور الأداء عبر المواسم</span></div>" +
        timeline(tl) + "</div></section>" +

      '<section class="section"><div class="grid grid--2">' +
        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("trophy", 17) + "البطولات المشارك فيها</span></div>" +
          '<div class="list">' + (tournaments.length ? tournaments.map(t =>
            '<a class="list__row" href="#/t/' + encodeURIComponent(t.id) + '">' +
              '<span class="avatar avatar--sm">' + icons.get(ui.emblemIcon(t), 15) + "</span>" +
              '<div class="list__main"><div class="list__title">' + ui.esc(t.name) + "</div>" +
              '<div class="list__sub">' + ui.esc(ui.typeInfo(t).label) + " · " + (t.status === "completed" ? "مكتملة" : "جارية") + "</div></div>" +
              '<span class="badge">' + ui.num(t.matches.filter(m => m.played && (m.homeId === p.id || m.awayId === p.id)).length) + " مباراة</span></a>").join("")
            : '<div class="card__body dim small">لم يشارك في أي بطولة بعد.</div>') + "</div></div>" +
        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("medal", 17) + "الإنجازات</span>" +
          '<span class="badge">' + ui.num(achievements.filter(a => a.unlocked).length) + " / " + ui.num(achievements.length) + "</span></div>" +
          '<div class="card__body"><div class="grid grid--2" style="gap:8px">' + achievements.map(a =>
            '<div class="achievement' + (a.unlocked ? "" : " is-locked") + '">' +
              '<span class="achievement__icon">' + icons.get("medalStar", 17) + "</span>" +
              '<div><div class="achievement__name">' + ui.esc(a.name) + "</div>" +
              '<div class="achievement__desc">' + ui.esc(a.desc) + "</div></div></div>").join("") + "</div></div></div>" +
      "</div></section>" +

      (others.length
        ? '<section class="section"><div class="card">' +
            '<div class="card__head"><span class="card__title">' + icons.get("swords", 17) + "المواجهات المباشرة</span>" +
              '<div style="max-width:240px;width:100%">' + ui.dropdown({
                role: "opponent", name: "opponent", value: "",
                placeholder: "اختر لاعبًا",
                options: [{ value: "", label: "اختر لاعبًا", icon: "" }].concat(others.map(o => ({
                  value: o.id, label: o.name, icon: ui.playerBadge(o, "sm")
                })))
              }) + "</div></div>" +
            '<div class="card__body" data-role="h2h"><span class="dim small">اختر لاعبًا لعرض سجل المواجهات بينكما.</span></div>' +
          "</div></section>"
        : "");

    const resultBtn = rootEl.querySelector('[data-act="result-card"]');
    if (resultBtn) resultBtn.addEventListener("click", () => EFTM.resultCard.open("player", p));

    const sel = rootEl.querySelector('[data-role="opponent"]');
    if (sel) sel.addEventListener("change", () => {
      const box = rootEl.querySelector('[data-role="h2h"]');
      if (!sel.value) { box.innerHTML = '<span class="dim small">اختر لاعبًا لعرض سجل المواجهات.</span>'; return; }
      const h = computeHeadToHead(p.id, sel.value);
      const opp = getPlayer(sel.value);
      box.innerHTML = '<div class="grid grid--4" style="margin-bottom:12px">' +
        statTile("مواجهات", ui.num(h.summary.totalMeetings), "بين اللاعبين", "swords") +
        statTile("انتصارات " + p.name, ui.num(h.summary.p1Wins), ui.num(h.summary.p1Goals) + " هدف", "trendUp") +
        statTile("انتصارات " + opp.name, ui.num(h.summary.p2Wins), ui.num(h.summary.p2Goals) + " هدف", "trendDown") +
        statTile("تعادل", ui.num(h.summary.draws), "بدون فائز", "scale") +
        "</div>" +
        (h.meetings.length
          ? '<div class="table-wrap"><div class="table-scroll"><table class="table"><thead><tr><th class="col-name">البطولة</th><th>النتيجة</th><th>التاريخ</th></tr></thead><tbody>' +
            h.meetings.slice(0, 10).map(m => "<tr><td class='col-name'>" + ui.esc(m.tournamentName) + "</td><td class='num'>" +
              ui.num(m.p1Goals) + " - " + ui.num(m.p2Goals) + (m.decidedByPenalty ? " (ترجيح)" : "") + "</td><td>" + ui.date(m.date) + "</td></tr>").join("") +
            "</tbody></table></div></div>"
          : '<p class="hint">لا مواجهات مسجّلة بين اللاعبين.</p>');
    });
  }

  EFTM.views = EFTM.views || {};
  EFTM.views.player = render;
})(window);
