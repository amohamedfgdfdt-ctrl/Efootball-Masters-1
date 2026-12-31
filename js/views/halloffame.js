/* ==========================================================================
   views/halloffame.js — قاعة المشاهير
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM;
  const ui = EFTM.ui;
  const icons = EFTM.icons;

  function record(label, value, holder, icon) {
    return '<div class="record-row">' +
      '<span class="record-row__icon">' + icons.get(icon, 17) + "</span>" +
      '<div class="grow"><div class="record-row__label">' + ui.esc(label) + "</div>" +
      '<div class="record-row__value">' + ui.esc(value) + "</div></div>" +
      '<div class="record-row__holder">' + ui.esc(holder || "") + "</div></div>";
  }

  function render(rootEl) {
    const data = hallOfFameData();
    const db = loadDB();
    const players = allPlayers();
    const champions = data.champions || [];
    const rankings = (data.rankings || []).filter(p => (p.career.tournamentsWon || 0) > 0 || (p.career.matchesPlayed || 0) > 0);
    const topThree = rankings.slice(0, 3);

    const topScorer = players.slice().sort((a, b) => b.career.goals - a.career.goals)[0];
    const mostMatches = players.slice().sort((a, b) => b.career.matchesPlayed - a.career.matchesPlayed)[0];
    const bestStreak = players.slice().sort((a, b) => b.career.bestWinStreak - a.career.bestWinStreak)[0];
    const biggestWin = players.filter(p => p.career.biggestWin).sort((a, b) => {
      const score = p => {
        const parts = String(p.career.biggestWin.score || "0-0").split("-");
        return Math.abs(Number(parts[0] || 0) - Number(parts[1] || 0));
      };
      return score(b) - score(a);
    })[0];

    rootEl.innerHTML =
      '<div class="page-head">' +
        '<div><div class="page-head__eyebrow">' + icons.get("crown", 15) + "الأبطال والأرقام القياسية</div>" +
          '<h1 class="page-head__title">قاعة المشاهير</h1>' +
          '<p class="page-head__sub">' + ui.num(champions.length) + " لقب موثّق · " + ui.num(players.length) + " لاعب في السجلات</p></div>" +
      "</div>" +
      (topThree.length
        ? '<div class="hof-hero">' + topThree.map((p, i) =>
            '<a class="podium' + (i === 0 ? " podium--1" : "") + '" href="#/p/' + encodeURIComponent(p.id) + '">' +
              '<span class="podium__rank">' + (i === 0 ? "الأول" : i === 1 ? "الثاني" : "الثالث") + "</span>" +
              '<span class="avatar avatar--lg">' + ui.esc(ui.initials(p.name)) + "</span>" +
              '<span class="podium__name">' + ui.esc(p.name) + "</span>" +
              '<span class="podium__value">' + ui.num(p.career.tournamentsWon) + " لقب · " + ui.num(p.career.goals) + " هدف</span>" +
            "</a>").join("") + "</div>"
        : ui.empty({
            icon: "crown", title: "قاعة المشاهير فاضية",
            text: "أكمل بطولة واحدة على الأقل ليظهر الأبطال والأرقام القياسية هنا.",
            actions: '<a class="btn btn--primary" href="#/create">' + icons.get("plus", 16) + "إنشاء بطولة</a>"
          })) +
      '<div class="grid grid--2 section">' +
        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("trophy", 17) + "الأبطال</span>" +
          '<span class="badge">' + ui.num(champions.length) + "</span></div>" +
          '<div class="list">' + (champions.length ? champions.map(c => {
            const p = getPlayer(c.playerId);
            return '<a class="list__row" href="#/p/' + encodeURIComponent(c.playerId) + '">' +
              '<span class="avatar avatar--sm">' + icons.get("crown", 15) + "</span>" +
              '<div class="list__main"><div class="list__title">' + ui.esc(p ? p.name : "—") + "</div>" +
              '<div class="list__sub">' + ui.esc(c.tournament) + " · " + ui.date(c.date) + "</div></div>" +
              '<span class="badge badge--gold">بطل</span></a>';
          }).join("") : '<div class="card__body dim small">لا أبطال بعد.</div>') + "</div></div>" +
        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("medal", 17) + "الأرقام القياسية</span></div>" +
          '<div class="list">' +
            record("أكثر لاعب تحقيقًا للألقاب", topThree[0] ? ui.num(topThree[0].career.tournamentsWon) + " لقب" : "—", topThree[0] ? topThree[0].name : "", "crown") +
            record("أفضل هداف", topScorer ? ui.num(topScorer.career.goals) + " هدف" : "—", topScorer ? topScorer.name : "", "target") +
            record("أكثر لاعب لعب مباريات", mostMatches ? ui.num(mostMatches.career.matchesPlayed) + " مباراة" : "—", mostMatches ? mostMatches.name : "", "whistle") +
            record("أطول سلسلة انتصارات", bestStreak ? ui.num(bestStreak.career.bestWinStreak) + " فوز متتالي" : "—", bestStreak ? bestStreak.name : "", "flame") +
            record("أكبر فوز", biggestWin ? biggestWin.career.biggestWin.score : "—", biggestWin ? biggestWin.name : "", "scale") +
          "</div></div>" +
      "</div>" +
      '<section class="section"><div class="card">' +
        '<div class="card__head"><span class="card__title">' + icons.get("list", 17) + "ترتيب المشاهير</span>" +
          '<span class="badge">حسب الألقاب ثم الأهداف</span></div>' +
        '<div class="table-wrap" style="border:0;border-radius:0"><div class="table-scroll"><table class="table">' +
          '<thead><tr><th class="col-rank">#</th><th class="col-name">اللاعب</th><th>ألقاب</th><th class="hide-sm">مباريات</th><th>فوز</th><th class="hide-sm">تعادل</th><th class="hide-sm">خسارة</th><th>أهداف</th><th class="hide-sm">المستوى</th></tr></thead><tbody>' +
          (rankings.length ? rankings.map((p, i) =>
            '<tr><td class="col-rank"><span class="rank-pill' + (i < 3 ? " rank-pill--" + (i + 1) : "") + '">' + ui.num(i + 1) + "</span></td>" +
            '<td class="col-name"><a href="#/p/' + encodeURIComponent(p.id) + '">' + ui.playerCell(p, { small: true }) + "</a></td>" +
            "<td>" + ui.num(p.career.tournamentsWon) + '</td><td class="hide-sm">' + ui.num(p.career.matchesPlayed) + "</td><td>" + ui.num(p.career.wins) +
            '</td><td class="hide-sm">' + ui.num(p.career.draws) + '</td><td class="hide-sm">' + ui.num(p.career.losses) + "</td><td>" + ui.num(p.career.goals) +
            '</td><td class="hide-sm">' + ui.num(p.level) + "</td></tr>").join("")
            : '<tr><td colspan="9" class="dim center">لا بيانات بعد</td></tr>') +
          "</tbody></table></div></div></div></section>";
  }

  EFTM.views = EFTM.views || {};
  EFTM.views.halloffame = render;
})(window);
