/* ==========================================================================
   router.js — hash router: #/path/param, active nav state, page titles
   ========================================================================== */
(function (root) {
  "use strict";
  root.EFTM = root.EFTM || {};

  const routes = [];
  let current = null;

  const TITLES = {
    "/": "الرئيسية",
    "/tournaments": "البطولات",
    "/create": "بطولة جديدة",
    "/standings": "الترتيب",
    "/history": "السجل",
    "/halloffame": "قاعة المشاهير",
    "/players": "متحف اللاعب",
    "/settings": "الإعدادات",
    "/about": "حول الموقع"
  };

  function register(pattern, handler, meta) {
    const keys = [];
    const regex = new RegExp("^" + pattern.replace(/:[a-zA-Z]+/g, m => { keys.push(m.slice(1)); return "([^/]+)"; }) + "$");
    routes.push({ regex: regex, keys: keys, handler: handler, meta: meta || {} });
  }

  function parse() {
    const raw = (location.hash || "#/").replace(/^#/, "");
    const path = raw.split("?")[0] || "/";
    return path === "" ? "/" : path;
  }

  function match(path) {
    for (const r of routes) {
      const m = r.regex.exec(path);
      if (m) {
        const params = {};
        r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
        return { route: r, params: params };
      }
    }
    return null;
  }

  function setActiveNav(path) {
    const navKey = path.split("/")[1] || "";
    document.querySelectorAll(".nav-item").forEach(a => {
      const target = a.getAttribute("data-nav") || "";
      const isActive = target === navKey || (navKey === "" && target === "");
      a.classList.toggle("is-active", isActive);
      if (isActive) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  function render() {
    const path = parse();
    const found = match(path);
    const view = document.getElementById("view");
    if (!view) return;
    if (!found) {
      root.EFTM.ui.toast("الصفحة غير موجودة", "error");
      location.hash = "#/";
      return;
    }
    current = { path: path, params: found.params };
    if (root.EFTM.ui && root.EFTM.ui.closeDropdowns) root.EFTM.ui.closeDropdowns();
    // Leaving a page closes any open modal so it can't float over the next route.
    const modalRoot = document.getElementById("modalRoot");
    if (modalRoot && modalRoot.children.length) {
      modalRoot.innerHTML = "";
      document.body.style.overflow = "";
    }
    const sharing = path.indexOf("/s/") === 0;
    document.body.classList.toggle("mode-share", sharing);
    if (!sharing && root.EFTM.share) root.EFTM.share.restoreGlobals();
    setActiveNav(path);
    const titleKey = found.route.meta.title || path;
    document.title = (TITLES[titleKey] || "Efootball Masters") + " — Efootball Masters";
    view.innerHTML = "";
    const page = document.createElement("div");
    page.className = "page";
    view.appendChild(page);
    try {
      found.route.handler(page, found.params);
    } catch (err) {
      console.error("View render failed:", err);
      page.innerHTML = root.EFTM.ui.empty({
        icon: "alert",
        title: "حدث خطأ في عرض الصفحة",
        text: "جرّب تحديث الصفحة. بياناتك محفوظة ولم تتأثر.",
        actions: '<a class="btn btn--gold" href="#/">العودة للرئيسية</a>'
      });
    }
    window.scrollTo({ top: 0, behavior: "auto" });
    if (root.EFTM.ui.drawerOpen()) root.EFTM.ui.closeDrawer();
  }

  function go(path) {
    const target = "#" + (path.startsWith("/") ? path : "/" + path);
    if (location.hash === target) render();
    else location.hash = target;
  }

  function refresh() { render(); }

  function currentPath() { return current ? current.path : parse(); }

  root.EFTM.router = {
    register: register,
    go: go,
    refresh: refresh,
    currentPath: currentPath,
    start: function () {
      window.addEventListener("hashchange", render);
      if (!location.hash) location.replace("#/");
      render();
    }
  };
})(window);
