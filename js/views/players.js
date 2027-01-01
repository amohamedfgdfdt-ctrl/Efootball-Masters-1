/* ==========================================================================
   views/players.js — متحف اللاعب (قائمة اللاعبين وإدارتهم)
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM;
  const ui = EFTM.ui;
  const icons = EFTM.icons;

  const state = { query: "" };

  function catalogOptions(selected) {
    const list = [];
    const leagues = (typeof LEAGUES !== "undefined" && LEAGUES) || root.LEAGUES || [];
    const cups = (typeof CUPS !== "undefined" && CUPS) || root.CUPS || [];
    leagues.forEach(l => list.push({ id: l.id, name: l.name }));
    cups.forEach(c => list.push({ id: c.id, name: c.name }));
    return list.map(x => '<option value="' + ui.esc(x.id) + '"' + (selected === x.id ? " selected" : "") + ">" + ui.esc(x.name) + "</option>").join("");
  }

  function teamOptions(catalogId, selected) {
    const teams = catalogId ? teamsFor(catalogId) : [];
    return '<option value="">بدون فريق</option>' + teams.map(t =>
      '<option value="' + ui.esc(t.id) + '"' + (selected === t.id ? " selected" : "") + ">" + ui.esc(t.name) + "</option>").join("");
  }

  function playerForm(player) {
    const isEdit = !!player;
    const catalog = player && player.teamCatalog ? player.teamCatalog : "epl";
    return '<div class="stack gap-12">' +
      '<div class="field"><label class="label" for="pName">اسم اللاعب <span class="req">*</span></label>' +
        '<input class="input" id="pName" type="text" maxlength="32" value="' + ui.esc(isEdit ? player.name : "") + '" placeholder="مثال: محمد صلاح" data-role="name"></div>' +
      '<div class="grid grid--2">' +
        '<div class="field"><label class="label" for="pCatalog">الفريق من</label>' +
          '<select class="select" id="pCatalog" data-role="catalog">' + catalogOptions(catalog) + "</select></div>" +
        '<div class="field"><label class="label" for="pTeam">الفريق</label>' +
          '<select class="select" id="pTeam" data-role="team">' + teamOptions(catalog, isEdit ? player.teamId : "") + "</select></div>" +
      "</div></div>";
  }

  function openPlayerModal(player, after) {
    const isEdit = !!player;
    ui.modal({
      title: isEdit ? "تعديل بيانات اللاعب" : "إضافة لاعب جديد",
      body: playerForm(player),
      footer: '<button class="btn btn--primary" type="button" data-act="save">' + (isEdit ? "حفظ التعديل" : "إضافة اللاعب") + "</button>" +
              '<button class="btn btn--ghost" type="button" data-act="cancel">إلغاء</button>',
      onMount: (el, close) => {
        const nameIn = el.querySelector('[data-role="name"]');
        const catIn = el.querySelector('[data-role="catalog"]');
        const teamIn = el.querySelector('[data-role="team"]');
        catIn.addEventListener("change", () => { teamIn.innerHTML = teamOptions(catIn.value, ""); });
        el.querySelector('[data-act="cancel"]').addEventListener("click", close);
        el.querySelector('[data-act="save"]').addEventListener("click", () => {
          const name = nameIn.value.trim();
          if (name.length < 2) { ui.toast("اكتب اسم اللاعب (حرفان على الأقل)", "error"); nameIn.focus(); return; }
          const dup = allPlayers().find(p => p.name.trim().toLowerCase() === name.toLowerCase() && (!isEdit || p.id !== player.id));
          if (dup) { ui.toast("اللاعب «" + dup.name + "» مسجّل بالفعل", "error"); return; }
          const teamId = teamIn.value || null;
          const team = teamId ? (teamsFor(catIn.value).find(t => t.id === teamId) || null) : null;
          if (isEdit) {
            const p = getPlayer(player.id);
            p.name = name;
            p.team = team ? team.name : "";
            p.teamId = teamId;
            p.teamCatalog = teamId ? catIn.value : null;
            saveDB();
            ui.toast("تم حفظ بيانات اللاعب", "success");
          } else {
            createPlayer({ name: name, team: team ? team.name : "", teamCatalog: teamId ? catIn.value : null, teamId: teamId });
            ui.toast("تمت إضافة اللاعب", "success");
          }
          close();
          after();
        });
      }
    });
  }

  function render(rootEl) {
    const players = allPlayers();
    const q = state.query.toLowerCase();
    const list = q ? players.filter(p => p.name.toLowerCase().includes(q) || (p.team || "").toLowerCase().includes(q)) : players;

    rootEl.innerHTML =
      '<div class="page-head">' +
        '<div><div class="page-head__eyebrow">' + icons.get("users", 15) + "ملفات اللاعبين</div>" +
          '<h1 class="page-head__title">متحف اللاعب</h1>' +
          '<p class="page-head__sub">' + ui.num(players.length) + " لاعب مسجّل — اضغط على أي لاعب لعرض ملفه الكامل.</p></div>" +
        '<div class="page-head__actions">' +
          '<button class="btn btn--primary" type="button" data-act="add">' + icons.get("plus", 17) + "إضافة لاعب</button>" +
        "</div>" +
      "</div>" +
      '<div class="panel-toolbar"><label class="search grow" style="max-width:340px">' + icons.get("search", 16) +
        '<input class="input" type="search" placeholder="ابحث بالاسم أو الفريق" value="' + ui.esc(state.query) + '" data-role="search">' +
      "</label></div>" +
      (list.length
        ? '<div class="grid grid--auto">' + list.map(p => {
            const c = p.career || {};
            return '<article class="player-card" data-id="' + ui.esc(p.id) + '">' +
              '<div class="player-card__top">' +
                '<span class="avatar">' + ui.esc(ui.initials(p.name)) + "</span>" +
                '<div class="grow" style="min-width:0"><div class="player-card__name truncate">' + ui.esc(p.name) + "</div>" +
                '<div class="player-card__team">' + ui.teamBadge(p) + "<span class='truncate'>" + ui.esc(p.team || "بدون فريق") + "</span></div></div>" +
                '<span class="badge badge--gold">' + icons.get("star", 11) + "مستوى " + ui.num(p.level) + "</span>" +
              "</div>" +
              '<div class="player-card__stats">' +
                '<div class="player-card__stat"><b>' + ui.num(c.matchesPlayed || 0) + "</b><span>مباريات</span></div>" +
                '<div class="player-card__stat"><b>' + ui.num(c.goals || 0) + "</b><span>أهداف</span></div>" +
                '<div class="player-card__stat"><b>' + ui.num(c.tournamentsWon || 0) + "</b><span>ألقاب</span></div>" +
                '<div class="player-card__stat"><b>' + ui.num(c.matchesPlayed ? Math.round((c.wins / c.matchesPlayed) * 100) : 0) + "%</b><span>فوز</span></div>" +
              "</div>" +
              '<div class="row gap-8">' +
                '<a class="btn btn--gold btn--sm grow" href="#/p/' + encodeURIComponent(p.id) + '">الملف الكامل</a>' +
                '<button class="btn btn--ghost btn--sm" type="button" data-act="edit" aria-label="تعديل">' + icons.get("edit", 15) + "</button>" +
                '<button class="btn btn--quiet btn--sm" type="button" data-act="archive" aria-label="أرشفة">' + icons.get("trash", 15) + "</button>" +
              "</div></article>";
          }).join("") + "</div>"
        : ui.empty({
            icon: "users",
            title: state.query ? "لا لاعبين مطابقين" : "لا يوجد لاعبون بعد",
            text: state.query ? "جرّب اسمًا آخر." : "أضف أول لاعب لتبدأ إنشاء البطولات وتسجيل النتائج.",
            actions: state.query ? "" : '<button class="btn btn--primary" type="button" data-act="add">' + icons.get("plus", 16) + "إضافة لاعب</button>"
          }));

    const rerender = () => render(rootEl);
    const addBtn = rootEl.querySelector('[data-act="add"]');
    if (addBtn) addBtn.addEventListener("click", () => openPlayerModal(null, rerender));
    rootEl.querySelectorAll('[data-act="edit"]').forEach(b => b.addEventListener("click", () => {
      const id = b.closest("[data-id]").getAttribute("data-id");
      openPlayerModal(getPlayer(id), rerender);
    }));
    rootEl.querySelectorAll('[data-act="archive"]').forEach(b => b.addEventListener("click", () => {
      const id = b.closest("[data-id]").getAttribute("data-id");
      const p = getPlayer(id);
      const involved = tournamentsInvolvingPlayer(id);
      ui.confirm({
        title: "أرشفة اللاعب",
        text: "سيتم إخفاء «" + p.name + "» من قوائم الاختيار، مع الاحتفاظ بكل نتائجه وبطولاته" +
          (involved.length ? " (مشارك في " + involved.length + " بطولة)" : "") + ".",
        confirmText: "أرشفة", danger: true
      }).then(ok => {
        if (!ok) return;
        archivePlayer(id);
        ui.toast("تمت أرشفة اللاعب", "success");
        rerender();
      });
    }));
    const search = rootEl.querySelector('[data-role="search"]');
    search.addEventListener("input", ui.debounce(() => {
      state.query = search.value.trim();
      const pos = search.selectionStart;
      render(rootEl);
      const again = rootEl.querySelector('[data-role="search"]');
      if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) {} }
    }, 200));
  }

  EFTM.views = EFTM.views || {};
  EFTM.views.players = render;
})(window);
