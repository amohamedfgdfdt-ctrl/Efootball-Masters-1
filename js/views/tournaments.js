/* ==========================================================================
   views/tournaments.js — البطولات
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM;
  const ui = EFTM.ui;
  const icons = EFTM.icons;

  const state = { tab: "ongoing", query: "" };

  function card(t) {
    const total = t.matches.filter(m => !m.isBye).length;
    const done = t.matches.filter(m => m.played && !m.isBye).length;
    const info = ui.typeInfo(t);
    const champion = t.awards && t.awards.champion ? getPlayer(t.awards.champion) : null;
    return '<article class="tournament-card" data-id="' + ui.esc(t.id) + '">' +
      '<div class="tournament-card__head">' +
        '<span class="tournament-card__emblem">' + icons.get(ui.emblemIcon(t), 23) + "</span>" +
        '<div class="grow" style="min-width:0">' +
          '<h3 class="tournament-card__name truncate">' + ui.esc(t.name) + "</h3>" +
          '<div class="tournament-card__meta">' + ui.typeBadge(t) +
            (t.status === "completed"
              ? '<span class="badge badge--green">' + icons.get("check", 11) + "مكتملة</span>"
              : '<span class="badge badge--live">' + icons.get("play", 11) + "جارية</span>") +
            '<span class="badge badge--muted">' + (t.legMode === "double" ? "ذهاب وعودة" : "مباراة واحدة") + "</span>" +
          "</div>" +
        "</div>" +
      "</div>" +
      '<div class="tournament-card__stats">' +
        '<div class="tournament-card__stat"><b>' + ui.num(t.playerIds.filter(id => id !== "__BYE__").length) + "</b><span>لاعبين</span></div>" +
        '<div class="tournament-card__stat"><b class="num">' + ui.num(done) + " / " + ui.num(total) + "</b><span>مباريات</span></div>" +
        '<div class="tournament-card__stat"><b>' + ui.dateShort(t.createdAt) + "</b><span>البداية</span></div>" +
      "</div>" +
      (t.status === "completed" && champion
        ? '<div class="row gap-8 small"><span class="badge badge--gold">' + icons.get("crown", 11) + "البطل: " + ui.esc(champion.name) + "</span></div>"
        : ui.progress(done, total)) +
      '<div class="tournament-card__actions">' +
        '<a class="btn btn--gold btn--sm" href="#/t/' + encodeURIComponent(t.id) + '">' +
          (t.status === "completed" ? "مراجعة" : "إدارة") + "</a>" +
        '<button class="btn btn--ghost btn--sm" type="button" data-act="share">' + icons.get("share", 15) + "مشاركة</button>" +
        '<button class="btn btn--ghost btn--sm" type="button" data-act="duplicate">' + icons.get("copy", 15) + "نسخ</button>" +
        '<button class="btn btn--quiet btn--sm" type="button" data-act="delete" aria-label="حذف">' + icons.get("trash", 15) + "</button>" +
      "</div>" +
    "</article>";
  }

  function render(rootEl) {
    const db = loadDB();
    const ongoing = db.tournaments.filter(t => t.status === "ongoing").sort((a, b) => b.createdAt - a.createdAt);
    const completed = db.tournaments.filter(t => t.status === "completed").sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
    const list = (state.tab === "ongoing" ? ongoing : state.tab === "completed" ? completed : ongoing.concat(completed))
      .filter(t => !state.query || t.name.toLowerCase().includes(state.query.toLowerCase()));

    rootEl.innerHTML =
      '<div class="page-head">' +
        '<div><div class="page-head__eyebrow">' + icons.get("trophy", 15) + "إدارة المنافسات</div>" +
          '<h1 class="page-head__title">البطولات</h1>' +
          '<p class="page-head__sub">' + ui.num(ongoing.length) + " بطولة جارية · " + ui.num(completed.length) + " بطولة مكتملة</p></div>" +
        '<div class="page-head__actions">' +
          '<a class="btn btn--primary" href="#/create">' + icons.get("plus", 17) + "بطولة جديدة</a>" +
        "</div>" +
      "</div>" +
      '<div class="panel-toolbar">' +
        '<div class="tabs" role="tablist">' +
          '<button class="tab' + (state.tab === "ongoing" ? " is-active" : "") + '" data-tab="ongoing" role="tab">الجارية (' + ui.num(ongoing.length) + ")</button>" +
          '<button class="tab' + (state.tab === "completed" ? " is-active" : "") + '" data-tab="completed" role="tab">المكتملة (' + ui.num(completed.length) + ")</button>" +
          '<button class="tab' + (state.tab === "all" ? " is-active" : "") + '" data-tab="all" role="tab">الكل (' + ui.num(ongoing.length + completed.length) + ")</button>" +
        "</div>" +
        '<label class="search grow" style="max-width:320px">' + icons.get("search", 16) +
          '<input class="input" type="search" placeholder="ابحث باسم البطولة" value="' + ui.esc(state.query) + '" data-role="search">' +
        "</label>" +
      "</div>" +
      (list.length
        ? '<div class="grid grid--auto">' + list.map(card).join("") + "</div>"
        : ui.empty({
            icon: "trophy",
            title: state.query ? "لا نتائج مطابقة" : state.tab === "completed" ? "لا بطولات مكتملة بعد" : "لا توجد بطولات جارية",
            text: state.query ? "جرّب اسمًا آخر." : "ابدأ بطولة جديدة واختر اللاعبين والنظام، وستظهر هنا فورًا.",
            actions: state.query ? "" : '<a class="btn btn--primary" href="#/create">' + icons.get("plus", 16) + "إنشاء بطولة جديدة</a>"
          }));

    rootEl.querySelectorAll("[data-tab]").forEach(btn => {
      btn.addEventListener("click", () => { state.tab = btn.getAttribute("data-tab"); render(rootEl); });
    });
    const search = rootEl.querySelector('[data-role="search"]');
    if (search) {
      search.addEventListener("input", ui.debounce(() => {
        state.query = search.value.trim();
        const pos = search.selectionStart;
        render(rootEl);
        const again = rootEl.querySelector('[data-role="search"]');
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) {} }
      }, 220));
    }

    rootEl.addEventListener("click", e => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const cardEl = btn.closest("[data-id]");
      if (!cardEl) return;
      const id = cardEl.getAttribute("data-id");
      const t = getTournament(id);
      if (!t) return;
      if (btn.getAttribute("data-act") === "delete") {
        ui.confirm({
          title: "حذف البطولة",
          text: "سيتم نقل «" + t.name + "» إلى السجل كبطولة محذوفة، ولن تتأثر بيانات اللاعبين أو البطولات الأخرى.",
          confirmText: "حذف",
          danger: true
        }).then(ok => {
          if (!ok) return;
          deleteTournament(id);
          ui.toast("تم نقل البطولة إلى السجل", "success");
          if (root.EFTM.refreshNotifBadge) root.EFTM.refreshNotifBadge();
          render(rootEl);
        });
      }
      if (btn.getAttribute("data-act") === "share") {
        EFTM.share.openSheet(t);
      }
      if (btn.getAttribute("data-act") === "duplicate") {
        const copy = duplicateTournament(id);
        if (copy) {
          ui.toast("تم إنشاء نسخة جديدة من البطولة", "success");
          EFTM.router.go("/t/" + copy.id);
        }
      }
    });
  }

  EFTM.views = EFTM.views || {};
  EFTM.views.tournaments = render;
})(window);
