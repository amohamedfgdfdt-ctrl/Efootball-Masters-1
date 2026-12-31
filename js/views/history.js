/* ==========================================================================
   views/history.js — السجل: البطولات المكتملة والمحذوفة
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM;
  const ui = EFTM.ui;
  const icons = EFTM.icons;

  const state = { tab: "completed" };

  function archivedSummary(a) {
    const standings = computeStandingsFromMatches(a.playerIds, a.matches || [], a.pointsSystem);
    const played = (a.matches || []).filter(m => m.played && !m.isBye).length;
    const champion = a.awards && a.awards.champion ? getPlayer(a.awards.champion) : null;
    const bracketChampion = a.knockoutChampion ? getPlayer(a.knockoutChampion) : null;
    return { standings, played, champion: champion || bracketChampion };
  }

  function openArchived(a) {
    const info = archivedSummary(a);
    const rows = info.standings.length
      ? '<div class="table-wrap"><div class="table-scroll"><table class="table"><thead><tr><th>#</th><th class="col-name">اللاعب</th><th>لعب</th><th>ف</th><th>ت</th><th>خ</th><th>له</th><th>عليه</th><th>نقاط</th></tr></thead><tbody>' +
        info.standings.map(r => {
          const p = getPlayer(r.id) || { name: "—" };
          return "<tr><td>" + ui.num(r.rank) + '</td><td class="col-name">' + ui.esc(p.name) + "</td><td>" + ui.num(r.played) +
            "</td><td>" + ui.num(r.w) + "</td><td>" + ui.num(r.d) + "</td><td>" + ui.num(r.l) + "</td><td>" + ui.num(r.gf) +
            "</td><td>" + ui.num(r.ga) + '</td><td class="col-pts">' + ui.num(r.pts) + "</td></tr>";
        }).join("") + "</tbody></table></div></div>"
      : '<p class="hint">لا توجد نتائج مسجّلة في هذه البطولة.</p>';
    ui.modal({
      title: a.name,
      wide: true,
      body: '<div class="row gap-8 wrap" style="margin-bottom:12px">' + ui.typeBadge(a) +
        '<span class="badge badge--red">' + icons.get("trash", 11) + "محذوفة " + ui.date(a.deletedAt) + "</span>" +
        '<span class="badge">' + ui.num((a.playerIds || []).filter(x => x !== "__BYE__").length) + " لاعبين</span>" +
        '<span class="badge">' + ui.num(info.played) + " مباراة مسجّلة</span>" +
        (info.champion ? '<span class="badge badge--gold">' + icons.get("crown", 11) + "البطل: " + ui.esc(info.champion.name) + "</span>" : "") +
        "</div>" + rows,
      footer: '<button class="btn btn--ghost" type="button" data-act="close">إغلاق</button>',
      onMount: (el, close) => el.querySelector('[data-act="close"]').addEventListener("click", close)
    });
  }

  function render(rootEl) {
    const db = loadDB();
    const completed = completedTournaments();
    const archived = (db.archivedTournaments || []).slice();
    const list = state.tab === "completed" ? completed : archived;

    const rowsHtml = state.tab === "completed"
      ? (completed.length ? completed.map(t => {
          const champion = t.awards && t.awards.champion ? getPlayer(t.awards.champion) : null;
          const played = t.matches.filter(m => m.played && !m.isBye).length;
          return '<div class="history-row">' +
            '<span class="history-row__emblem">' + icons.get(ui.emblemIcon(t), 22) + "</span>" +
            '<div class="grow" style="min-width:0"><div class="row gap-8 wrap">' +
              '<span class="strong truncate">' + ui.esc(t.name) + "</span>" + ui.typeBadge(t) + "</div>" +
              '<div class="small dim">' + ui.date(t.completedAt) + " · " + ui.num(t.playerIds.filter(x => x !== "__BYE__").length) + " لاعبين · " + ui.num(played) + " مباراة" +
              (champion ? " · البطل: " + ui.esc(champion.name) : "") + "</div></div>" +
            '<a class="btn btn--ghost btn--sm" href="#/t/' + encodeURIComponent(t.id) + '">مراجعة</a>' +
          "</div>";
        }).join("") : ui.empty({ icon: "archive", title: "السجل فاضي", text: "عند إكمال أي بطولة ستظهر هنا مع البطل والنتائج النهائية." }))
      : (archived.length ? archived.map(a =>
          '<div class="history-row" data-archived="' + ui.esc(a.id) + '">' +
            '<span class="history-row__emblem">' + icons.get(ui.emblemIcon(a), 22) + "</span>" +
            '<div class="grow" style="min-width:0"><div class="row gap-8 wrap"><span class="strong truncate">' + ui.esc(a.name) + "</span>" + ui.typeBadge(a) +
              '<span class="badge badge--red">محذوفة</span></div>' +
              '<div class="small dim">حُذفت في ' + ui.date(a.deletedAt) + " · " + ui.num((a.playerIds || []).filter(x => x !== "__BYE__").length) + " لاعبين</div></div>" +
            '<button class="btn btn--ghost btn--sm" type="button" data-open="' + ui.esc(a.id) + '">عرض البيانات</button>' +
          "</div>").join("") : ui.empty({ icon: "trash", title: "لا بطولات محذوفة", text: "عند حذف بطولة تُحفظ نسخة كاملة من بياناتها هنا." }));

    rootEl.innerHTML =
      '<div class="page-head">' +
        '<div><div class="page-head__eyebrow">' + icons.get("archive", 15) + "أرشيف البطولات</div>" +
          '<h1 class="page-head__title">السجل</h1>' +
          '<p class="page-head__sub">' + ui.num(completed.length) + " بطولة مكتملة · " + ui.num(archived.length) + " بطولة محذوفة</p></div>" +
        '<div class="page-head__actions"><a class="btn btn--primary" href="#/create">' + icons.get("plus", 16) + "بطولة جديدة</a></div>" +
      "</div>" +
      '<div class="panel-toolbar"><div class="tabs">' +
        '<button class="tab' + (state.tab === "completed" ? " is-active" : "") + '" data-tab="completed">' + icons.get("check", 15) + "مكتملة (" + ui.num(completed.length) + ")</button>" +
        '<button class="tab' + (state.tab === "deleted" ? " is-active" : "") + '" data-tab="deleted">' + icons.get("trash", 15) + "محذوفة (" + ui.num(archived.length) + ")</button>" +
      "</div></div>" +
      '<div class="card"><div class="list">' + rowsHtml + "</div></div>";

    rootEl.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => {
      state.tab = b.getAttribute("data-tab");
      render(rootEl);
    }));
    rootEl.querySelectorAll("[data-open]").forEach(b => b.addEventListener("click", () => {
      const a = archived.find(x => x.id === b.getAttribute("data-open"));
      if (a) openArchived(a);
    }));
  }

  EFTM.views = EFTM.views || {};
  EFTM.views.history = render;
})(window);
