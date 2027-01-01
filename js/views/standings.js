/* ==========================================================================
   views/standings.js — الترتيب والإحصائيات
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM;
  const ui = EFTM.ui;
  const icons = EFTM.icons;

  const state = { scope: "all", query: "" };

  function careerRows() {
    const rows = allPlayers().map(p => {
      const c = p.career || {};
      const played = c.matchesPlayed || 0;
      const w = c.wins || 0, d = c.draws || 0, l = c.losses || 0;
      const gf = c.goals || 0, ga = c.goalsConceded || 0;
      return { id: p.id, played: played, w: w, d: d, l: l, gf: gf, ga: ga, gd: gf - ga, pts: w * 3 + d, name: p.name };
    });
    rows.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf);
    rows.forEach((r, i) => { r.rank = i + 1; r.trend = "same"; });
    return rows;
  }

  function render(rootEl) {
    const db = loadDB();
    const tournaments = db.tournaments.slice().sort((a, b) => b.createdAt - a.createdAt);
    const selected = state.scope === "all" ? null : getTournament(state.scope);
    let rows = selected ? computeStandings(selected) : careerRows();
    if (state.query) {
      const q = state.query.toLowerCase();
      rows = rows.filter(r => {
        const p = getPlayer(r.id);
        return p && p.name.toLowerCase().includes(q);
      });
    }
    const players = allPlayers();
    const topScorers = players.slice().sort((a, b) => b.career.goals - a.career.goals).slice(0, 5);
    const bestDefense = players.filter(p => p.career.matchesPlayed >= 3)
      .sort((a, b) => (a.career.goalsConceded / Math.max(1, a.career.matchesPlayed)) - (b.career.goalsConceded / Math.max(1, b.career.matchesPlayed)))
      .slice(0, 5);
    const bestWinRate = players.filter(p => p.career.matchesPlayed >= 3)
      .sort((a, b) => (b.career.wins / Math.max(1, b.career.matchesPlayed)) - (a.career.wins / Math.max(1, a.career.matchesPlayed)))
      .slice(0, 5);

    rootEl.innerHTML =
      '<div class="page-head">' +
        '<div><div class="page-head__eyebrow">' + icons.get("table", 15) + "الأرقام الرسمية</div>" +
          '<h1 class="page-head__title">الترتيب والإحصائيات</h1>' +
          '<p class="page-head__sub">كل الأرقام محسوبة من نتائج المباريات المسجّلة فعليًا.</p></div>' +
      "</div>" +
      '<div class="panel-toolbar">' +
        '<div style="max-width:280px;width:100%">' + ui.dropdown({
          role: "scope", name: "scope", value: state.scope,
          options: [{ value: "all", label: "كل البطولات (المسيرة)", icon: icons.get("table", 17, "dd__ico-svg") }]
            .concat(tournaments.map(t => ({
              value: t.id, label: t.name + (t.status === "completed" ? " — مكتملة" : ""),
              icon: icons.get(ui.emblemIcon(t), 17, "dd__ico-svg")
            })))
        }) + "</div>" +
        '<label class="search grow" style="max-width:300px">' + icons.get("search", 16) +
          '<input class="input" type="search" placeholder="ابحث باسم اللاعب" value="' + ui.esc(state.query) + '" data-role="search">' +
        "</label>" +
        (selected ? '<span class="badge badge--gold">' + icons.get("trophy", 11) + ui.esc(selected.name) + "</span>" : "") +
      "</div>" +
      (rows.length
        ? ui.standingsTable(rows, { showForm: !selected, qualify: selected && selected.qualifiersPerGroup ? selected.qualifiersPerGroup : 0, teamOf: selected ? function (id) { return ui.teamOf(selected, id); } : null })
        : ui.empty({ icon: "table", title: "لا يوجد ترتيب بعد", text: "سجّل نتائج مباريات لتظهر الأرقام هنا." })) +
      '<section class="section"><div class="grid grid--3">' +
        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("target", 17) + "أفضل الهدافين</span></div>" +
          '<div class="list">' + (topScorers.length ? topScorers.map((p, i) =>
            '<a class="list__row" href="#/p/' + encodeURIComponent(p.id) + '"><span class="rank-pill' + (i < 3 ? " rank-pill--" + (i + 1) : "") + '">' + ui.num(i + 1) + "</span>" +
            '<div class="list__main"><div class="list__title">' + ui.esc(p.name) + "</div>" +
            '<div class="list__sub">' + ui.num(p.career.matchesPlayed) + " مباراة</div></div>" +
            '<span class="strong gold num">' + ui.num(p.career.goals) + "</span></a>").join("")
            : '<div class="card__body dim small">لا أهداف بعد.</div>') + "</div></div>" +
        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("shield", 17) + "أفضل دفاع</span></div>" +
          '<div class="list">' + (bestDefense.length ? bestDefense.map((p, i) =>
            '<a class="list__row" href="#/p/' + encodeURIComponent(p.id) + '"><span class="rank-pill">' + ui.num(i + 1) + "</span>" +
            '<div class="list__main"><div class="list__title">' + ui.esc(p.name) + "</div>" +
            '<div class="list__sub">' + ui.num(p.career.cleanSheets) + " شبكة نظيفة</div></div>" +
            '<span class="strong num">' + ui.num(p.career.goalsConceded) + "</span></a>").join("")
            : '<div class="card__body dim small">يلزم 3 مباريات على الأقل.</div>') + "</div></div>" +
        '<div class="card"><div class="card__head"><span class="card__title">' + icons.get("trendUp", 17) + "أفضل نسبة فوز</span></div>" +
          '<div class="list">' + (bestWinRate.length ? bestWinRate.map((p, i) => {
            const rate = Math.round((p.career.wins / Math.max(1, p.career.matchesPlayed)) * 100);
            return '<a class="list__row" href="#/p/' + encodeURIComponent(p.id) + '"><span class="rank-pill">' + ui.num(i + 1) + "</span>" +
              '<div class="list__main"><div class="list__title">' + ui.esc(p.name) + "</div>" +
              '<div class="list__sub">' + ui.num(p.career.wins) + " فوز من " + ui.num(p.career.matchesPlayed) + "</div></div>" +
              '<span class="strong gold num">' + ui.num(rate) + "%</span></a>";
          }).join("") : '<div class="card__body dim small">يلزم 3 مباريات على الأقل.</div>') + "</div></div>" +
      "</div></section>";

    const scope = rootEl.querySelector('[data-role="scope"]');
    scope.addEventListener("change", () => { state.scope = scope.value; render(rootEl); });
    const search = rootEl.querySelector('[data-role="search"]');
    search.addEventListener("input", ui.debounce(() => {
      state.query = search.value.trim();
      const pos = search.selectionStart;
      render(rootEl);
      const again = rootEl.querySelector('[data-role="search"]');
      if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) {} }
    }, 220));
  }

  EFTM.views = EFTM.views || {};
  EFTM.views.standings = render;
})(window);
