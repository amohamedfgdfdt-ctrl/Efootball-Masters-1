/* ==========================================================================
   views/home.js — الرئيسية
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM;
  const ui = EFTM.ui;
  const icons = EFTM.icons;

  function lastResults(limit) {
    const rows = [];
    loadDB().tournaments.forEach(t => {
      t.matches.forEach(m => {
        if (!m.played || m.isBye || !m.homeId || !m.awayId) return;
        rows.push({ t: t, m: m });
      });
    });
    rows.sort((a, b) => (b.m.playedAt || b.t.createdAt) - (a.m.playedAt || a.t.createdAt));
    return rows.slice(0, limit || 6);
  }

  function tile(label, value, sub, gold) {
    return '<div class="stat' + (gold ? " stat--gold" : "") + '">' +
      '<span class="stat__label">' + label + "</span>" +
      '<span class="stat__value">' + value + "</span>" +
      '<span class="stat__sub">' + sub + "</span></div>";
  }

  function isIOS() {
    const ua = navigator.userAgent || "";
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  }

  function appDownload() {
    // Inside the Android app the file is already installed — nothing to download.
    if (location.protocol === "file:") return "";
    const ios = isIOS();
    return '<section class="section"><div class="app-dl">' +
      '<div class="app-dl__mark"><img src="./assets/brand-mark.svg" alt=""></div>' +
      '<div class="app-dl__body">' +
        '<div class="app-dl__title">حمّل التطبيق</div>' +
        '<div class="app-dl__text">نفس الموقع كتطبيق أندرويد — يشتغل أوفلاين من غير إنترنت.</div>' +
      "</div>" +
      '<div class="app-dl__action">' +
        (ios
          ? '<span class="btn btn--gold is-disabled" aria-disabled="true">' + icons.get("download", 17) + "أندرويد فقط</span>"
          : '<a class="btn btn--gold" href="./efootball.apk" download="efootball.apk">' + icons.get("download", 17) + "تحميل التطبيق</a>" +
            '<span class="app-dl__note">أندرويد فقط</span>') +
      "</div>" +
    "</div></section>";
  }

  function render(rootEl) {
    const db = loadDB();
    const ongoing = ongoingTournaments();
    const completed = completedTournaments();
    const players = allPlayers();
    let playedCount = 0;
    let goals = 0;
    db.tournaments.forEach(t => t.matches.forEach(m => {
      if (m.played && !m.isBye && m.homeId && m.awayId) {
        playedCount++;
        goals += (m.homeGoals || 0) + (m.awayGoals || 0);
      }
    }));
    const active = ongoing.slice().sort((a, b) => b.createdAt - a.createdAt)[0] || null;
    const topScorers = players.slice().sort((a, b) => b.career.goals - a.career.goals).slice(0, 5);
    const results = lastResults(6);

    let activeHtml;
    if (active) {
      const total = active.matches.filter(m => !m.isBye).length;
      const done = active.matches.filter(m => m.played && !m.isBye).length;
      const rows = computeStandings(active).slice(0, 3);
      const nextMatch = active.matches.find(m => !m.played && !m.isBye) || null;
      activeHtml =
        '<div class="active-tournament">' +
          '<div class="active-tournament__main">' +
            '<div class="row gap-10 wrap">' +
              '<span class="badge badge--live">' + icons.get("play", 11) + "بطولة جارية</span>" +
              ui.typeBadge(active) +
            "</div>" +
            '<div><h2 class="active-tournament__title">' + ui.esc(active.name) + "</h2>" +
              '<div class="muted small">بدأت في ' + ui.date(active.createdAt) + " · " + ui.num(active.playerIds.length) + " لاعبين</div></div>" +
            '<div class="t-progress"><span class="t-progress__label">' + ui.num(done) + " من " + ui.num(total) + " مباراة</span>" +
              ui.progress(done, total) + "</div>" +
            '<div class="row gap-10 wrap">' +
              '<a class="btn btn--primary" href="#/t/' + encodeURIComponent(active.id) + '">' + icons.get("settings", 16) + "إدارة البطولة</a>" +
              '<a class="btn btn--ghost" href="#/standings">الترتيب الكامل</a>' +
            "</div>" +
          "</div>" +
          '<div class="active-tournament__side">' +
            '<div class="row gap-8" style="justify-content:space-between"><span class="small strong">أول 3 في الترتيب</span>' +
              '<a class="link tiny" href="#/t/' + encodeURIComponent(active.id) + '">الكل</a></div>' +
            (rows.length
              ? '<div class="mini-table">' + rows.map(r => {
                  const p = getPlayer(r.id) || { name: "—" };
                  return '<div class="mini-table__row"><span class="rank-pill' + (r.rank <= 3 ? " rank-pill--" + r.rank : "") + '">' + ui.num(r.rank) + "</span>" +
                    '<span class="name">' + ui.esc(p.name) + "</span>" +
                    '<span class="pts">' + ui.num(r.pts) + " نقطة</span></div>";
                }).join("") + "</div>"
              : '<div class="dim small">لا نتائج بعد — سجّل أول مباراة.</div>') +
            (nextMatch
              ? '<div style="margin-top:auto;padding-top:12px;border-top:1px solid var(--line)">' +
                  '<div class="tiny dim">المباراة القادمة</div>' +
                  '<div class="row gap-8" style="justify-content:space-between;margin-top:4px">' +
                    '<span class="small strong">' + ui.esc((getPlayer(nextMatch.homeId) || {}).name || "—") + "</span>" +
                    '<span class="dim tiny">ضد</span>' +
                    '<span class="small strong">' + ui.esc((getPlayer(nextMatch.awayId) || {}).name || "—") + "</span>" +
                  "</div></div>"
              : "") +
          "</div>" +
        "</div>";
    } else {
      activeHtml = ui.empty({
        icon: "trophy",
        title: "لا توجد بطولة نشطة",
        text: "أنشئ بطولة جديدة وابدأ القرعة، أو ارجع لسجل البطولات السابقة.",
        actions: '<a class="btn btn--primary" href="#/create">' + icons.get("plus", 16) + "إنشاء بطولة جديدة</a>" +
                 '<a class="btn btn--ghost" href="#/history">سجل البطولات</a>'
      });
    }

    const sections = [
      { href: "#/tournaments", icon: "trophy", title: "البطولات", meta: ui.num(ongoing.length) + " جارية · " + ui.num(completed.length) + " مكتملة" },
      { href: "#/players", icon: "users", title: "اللاعبون", meta: ui.num(players.length) + " لاعب مسجّل" },
      { href: "#/history", icon: "archive", title: "السجل", meta: ui.num(completed.length) + " بطولة في السجل" },
      { href: "#/halloffame", icon: "crown", title: "قاعة المشاهير", meta: ui.num(db.tournaments.filter(t => t.awards && t.awards.champion).length) + " بطل" }
    ];

    rootEl.innerHTML =
      '<section class="hero">' +
        '<div class="hero__body">' +
          '<img class="hero__logo" src="./assets/brand-lockup.svg" alt="Efootball Masters">' +
          '<div class="hero__tag">بطولات احترافية .. منافسة أقوى .. متعة أكبر</div>' +
          '<p class="hero__text">أدر بطولات إيفوتبول بين أصحابك: دوري أو كأس أو مجموعات، مع جدول نتائج وترتيب وإحصائيات وسجل وقاعة مشاهير — كل البيانات محفوظة على جهازك.</p>' +
          '<div class="hero__actions">' +
            '<a class="btn btn--primary btn--lg" href="#/create">' + icons.get("plus", 18) + "بطولة جديدة</a>" +
            (active ? '<a class="btn btn--ghost btn--lg" href="#/t/' + encodeURIComponent(active.id) + '">إدارة البطولة</a>' : "") +
          "</div>" +
        "</div>" +
        '<div class="hero__mark"><img src="./assets/brand-mark.svg" alt=""></div>' +
      "</section>" +

      appDownload() +

      '<section class="section"><div class="grid grid--4">' +
        tile(icons.get("trophy", 14) + "بطولات جارية", ui.num(ongoing.length), "من " + ui.num(db.tournaments.length) + " بطولة") +
        tile(icons.get("users", 14) + "لاعبون", ui.num(players.length), "مسجّلون في الموقع") +
        tile(icons.get("whistle", 14) + "مباريات ملعوبة", ui.num(playedCount), "عبر كل البطولات") +
        tile(icons.get("ball", 14) + "إجمالي الأهداف", ui.num(goals), (playedCount ? (goals / playedCount).toFixed(2) : "0.00") + " هدف لكل مباراة", true) +
      "</div></section>" +

      '<section class="section">' +
        '<div class="section__head"><h2 class="section__title">' + icons.get("play", 19) + "البطولة النشطة</h2>" +
          '<a class="link small" href="#/tournaments">كل البطولات' + icons.get("chevronLeft", 15) + "</a></div>" +
        activeHtml +
      "</section>" +

      '<section class="section">' +
        '<div class="section__head"><h2 class="section__title">' + icons.get("grid", 19) + "أقسام الموقع</h2></div>" +
        '<div class="section-cards">' + sections.map(s =>
          '<a class="section-card" href="' + s.href + '">' +
            '<span class="section-card__icon">' + icons.get(s.icon, 21) + "</span>" +
            '<span class="section-card__title">' + ui.esc(s.title) + "</span>" +
            '<span class="section-card__meta">' + ui.esc(s.meta) + "</span>" +
          "</a>").join("") + "</div>" +
      "</section>" +

      '<section class="section"><div class="grid grid--2">' +
        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("clock", 17) + "آخر النتائج</span>" +
          '<a class="link tiny" href="#/history">السجل</a></div>' +
          '<div class="list">' + (results.length ? results.map(r => {
            const home = getPlayer(r.m.homeId) || { name: "—" };
            const away = getPlayer(r.m.awayId) || { name: "—" };
            return '<a class="list__row" href="#/t/' + encodeURIComponent(r.t.id) + '">' +
              '<div class="list__main"><div class="list__title">' + ui.esc(home.name) + " <span class=\"dim\">×</span> " + ui.esc(away.name) + "</div>" +
              '<div class="list__sub">' + ui.esc(r.t.name) + " · " + ui.date(r.m.playedAt) + "</div></div>" +
              '<span class="match__score">' + ui.num(r.m.homeGoals) + '<span class="sep">-</span>' + ui.num(r.m.awayGoals) + "</span></a>";
          }).join("") : '<div class="card__body dim small">لا مباريات مسجّلة بعد.</div>') + "</div></div>" +

        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("target", 17) + "أفضل الهدافين</span>" +
          '<a class="link tiny" href="#/standings">الترتيب</a></div>' +
          '<div class="list">' + (topScorers.length ? topScorers.map((p, i) =>
            '<a class="list__row" href="#/p/' + encodeURIComponent(p.id) + '">' +
              '<span class="rank-pill' + (i < 3 ? " rank-pill--" + (i + 1) : "") + '">' + ui.num(i + 1) + "</span>" +
              '<div class="list__main"><div class="list__title">' + ui.esc(p.name) + "</div>" +
              '<div class="list__sub">' + ui.num(p.career.matchesPlayed) + " مباراة · " + ui.num(p.career.tournamentsWon) + " لقب</div></div>" +
              '<span class="strong gold num">' + ui.num(p.career.goals) + " هدف</span></a>").join("")
            : '<div class="card__body dim small">أضف لاعبين وسجّل نتائج لعرض الهدافين.</div>') + "</div></div>" +
      "</div></section>";
  }

  EFTM.views = EFTM.views || {};
  EFTM.views.home = render;
})(window);
