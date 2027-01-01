/* ==========================================================================
   app.js — application bootstrap: navigation shell, notifications, routing
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM;
  const ui = EFTM.ui;
  const icons = EFTM.icons;

  const NAV = [
    { key: "", label: "الرئيسية", icon: "home", href: "#/" },
    { key: "tournaments", label: "البطولات", icon: "trophy", href: "#/tournaments" },
    { key: "standings", label: "الترتيب", icon: "table", href: "#/standings" },
    { key: "history", label: "السجل", icon: "archive", href: "#/history" },
    { key: "halloffame", label: "قاعة المشاهير", icon: "crown", href: "#/halloffame" },
    { key: "players", label: "متحف اللاعب", icon: "user", href: "#/players" },
    { key: "settings", label: "الإعدادات", icon: "settings", href: "#/settings" },
    { key: "about", label: "حول الموقع", icon: "info", href: "#/about" }
  ];

  function buildNav() {
    const nav = document.getElementById("sidebarNav");
    nav.innerHTML = NAV.map(item =>
      '<a class="nav-item" href="' + item.href + '" data-nav="' + item.key + '">' +
        icons.get(item.icon, 19) + "<span>" + item.label + "</span></a>"
    ).join("");
    nav.addEventListener("click", () => { if (window.innerWidth < 1024) ui.closeDrawer(); });
  }

  function wireDrawer() {
    const btn = document.getElementById("menuBtn");
    const backdrop = document.getElementById("sidebarBackdrop");
    btn.innerHTML = icons.get("menu", 20);
    btn.addEventListener("click", () => (ui.drawerOpen() ? ui.closeDrawer() : ui.openDrawer()));
    backdrop.addEventListener("click", ui.closeDrawer);
    document.addEventListener("keydown", e => { if (e.key === "Escape" && ui.drawerOpen()) ui.closeDrawer(); });
    window.addEventListener("resize", () => { if (window.innerWidth >= 1024 && ui.drawerOpen()) ui.closeDrawer(); });
  }

  function unreadCount() {
    return (loadDB().notifications || []).filter(n => !n.read).length;
  }

  function renderNotifBadge() {
    const btn = document.getElementById("notifBtn");
    const count = unreadCount();
    btn.innerHTML = icons.get("bell", 19) +
      (count ? '<span class="icon-btn__badge">' + (count > 9 ? "9+" : count) + "</span>" : "");
    btn.setAttribute("aria-label", count ? "الإشعارات (" + count + " غير مقروء)" : "الإشعارات");
  }

  function renderNotifPopover() {
    const pop = document.getElementById("notifPopover");
    const items = (loadDB().notifications || []).slice(0, 12);
    pop.innerHTML =
      '<div class="popover__head"><span>الإشعارات</span>' +
      (items.length ? '<button type="button" class="btn btn--quiet btn--sm" data-act="read-all">تحديد الكل كمقروء</button>' : "") +
      "</div>" +
      '<div class="popover__list">' +
      (items.length
        ? items.map(n =>
            '<div class="popover__item"><div class="grow"><div>' + ui.esc(n.text) + '</div>' +
            '<div class="time">' + ui.ago(n.time) + "</div></div></div>").join("")
        : '<div class="popover__empty">لا توجد إشعارات بعد</div>') +
      "</div>";
    const readAll = pop.querySelector('[data-act="read-all"]');
    if (readAll) readAll.addEventListener("click", () => {
      const db = loadDB();
      db.notifications.forEach(n => (n.read = true));
      saveDB();
      renderNotifBadge();
      renderNotifPopover();
    });
  }

  function wireNotifications() {
    const btn = document.getElementById("notifBtn");
    const pop = document.getElementById("notifPopover");
    renderNotifBadge();
    btn.addEventListener("click", e => {
      e.stopPropagation();
      const willOpen = pop.hidden;
      pop.hidden = !willOpen;
      btn.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) renderNotifPopover();
    });
    document.addEventListener("click", e => {
      if (!pop.hidden && !pop.contains(e.target) && !btn.contains(e.target)) {
        pop.hidden = true;
        btn.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && !pop.hidden) { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); }
    });
    root.EFTM.refreshNotifBadge = renderNotifBadge;
  }

  function wireCloudStatus() {
    const el = document.getElementById("cloudStatus");
    const text = el.querySelector(".sidebar__status-text");
    const paint = status => {
      if (status === "ok" || status === "signed-in") { el.dataset.state = "ok"; text.textContent = "متزامن مع السحابة"; }
      else if (status === "sync" || status === "connecting") { el.dataset.state = "sync"; text.textContent = "جاري المزامنة"; }
      else if (status === "error") { el.dataset.state = "error"; text.textContent = "تعذر الاتصال بالسحابة"; }
      else { el.dataset.state = "local"; text.textContent = "وضع محلي — البيانات على جهازك"; }
    };
    paint("local");
    if (typeof onCloudStatusChange === "function") onCloudStatusChange(paint);
    if (typeof initCloudSyncIfConfigured === "function") {
      try { initCloudSyncIfConfigured(); } catch (err) { console.warn("Cloud sync skipped:", err); }
    }
  }

  function registerRoutes() {
    const R = EFTM.router;
    const v = EFTM.views;
    R.register("/", v.home, { title: "/" });
    R.register("/tournaments", v.tournaments, { title: "/tournaments" });
    R.register("/create", v.create, { title: "/create" });
    R.register("/t/:id", v.tournament, { title: "/tournaments" });
    R.register("/s/:payload", v.shared, { title: "/tournaments" });
    R.register("/standings", v.standings, { title: "/standings" });
    R.register("/history", v.history, { title: "/history" });
    R.register("/halloffame", v.halloffame, { title: "/halloffame" });
    R.register("/players", v.players, { title: "/players" });
    R.register("/p/:id", v.player, { title: "/players" });
    R.register("/settings", v.settings, { title: "/settings" });
    R.register("/about", v.about, { title: "/about" });
  }

  function boot() {
    buildNav();
    wireDrawer();
    wireNotifications();
    wireCloudStatus();
    registerRoutes();
    const versionEl = document.getElementById("appVersion");
    if (versionEl) versionEl.textContent = "2.5.1";
    EFTM.router.start();
    document.addEventListener("keydown", e => {
      if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName)) {
        const search = document.querySelector("[data-autofocus-search]");
        if (search) { e.preventDefault(); search.focus(); }
      }
    });
    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(window);
