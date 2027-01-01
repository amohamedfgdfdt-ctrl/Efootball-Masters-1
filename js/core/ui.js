/* ==========================================================================
   ui.js — shared UI toolkit: formatting, icons, toasts, modals, drawer,
   small renderers reused by every view.
   ========================================================================== */
(function (root) {
  "use strict";
  root.EFTM = root.EFTM || {};
  const icons = root.EFTM.icons;

  /* ---------- formatting ---------- */
  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function num(value) {
    if (value == null || value === "" || Number.isNaN(Number(value))) return "0";
    return Number(value).toLocaleString("en-US");
  }
  function pct(part, total) {
    if (!total) return 0;
    return Math.round((part / total) * 100);
  }
  const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function date(ts) {
    if (!ts) return "—";
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return "—";
    return d.getDate() + " " + AR_MONTHS[d.getMonth()] + " " + d.getFullYear();
  }
  function dateShort(ts) {
    if (!ts) return "—";
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return "—";
    const p = n => String(n).padStart(2, "0");
    return p(d.getDate()) + "/" + p(d.getMonth() + 1) + "/" + d.getFullYear();
  }
  function ago(ts) {
    if (!ts) return "";
    const diff = Date.now() - ts;
    const min = Math.round(diff / 60000);
    if (min < 1) return "الآن";
    if (min < 60) return "قبل " + num(min) + " دقيقة";
    const hr = Math.round(min / 60);
    if (hr < 24) return "قبل " + num(hr) + " ساعة";
    const day = Math.round(hr / 24);
    if (day < 30) return "قبل " + num(day) + " يوم";
    return date(ts);
  }
  function initials(name) {
    const clean = String(name || "").trim();
    if (!clean) return "؟";
    const parts = clean.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2);
    return (parts[0][0] || "") + (parts[1][0] || "");
  }

  /* ---------- toasts ---------- */
  function toast(message, type) {
    const stack = document.getElementById("toastStack");
    if (!stack) return;
    const kind = type === "error" ? "error" : type === "success" ? "success" : "info";
    const iconName = kind === "error" ? "alert" : kind === "success" ? "check" : "info";
    const el = document.createElement("div");
    el.className = "toast toast--" + kind;
    el.innerHTML = icons.get(iconName, 17) + "<div>" + esc(message) + "</div>";
    stack.appendChild(el);
    setTimeout(() => {
      el.classList.add("is-out");
      setTimeout(() => el.remove(), 220);
    }, kind === "error" ? 4200 : 2800);
  }

  /* ---------- modal ---------- */
  let openModals = 0;
  function modal(opts) {
    const rootEl = document.getElementById("modalRoot");
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    const wide = opts.wide ? " modal--wide" : "";
    overlay.innerHTML =
      '<div class="modal' + wide + '" role="dialog" aria-modal="true" aria-label="' + esc(opts.title || "نافذة") + '">' +
        '<div class="modal__head">' +
          '<h3 class="modal__title">' + esc(opts.title || "") + "</h3>" +
          '<button type="button" class="modal__close" aria-label="إغلاق">' + icons.get("x", 17) + "</button>" +
        "</div>" +
        '<div class="modal__body">' + (opts.body || "") + "</div>" +
        (opts.footer ? '<div class="modal__foot">' + opts.footer + "</div>" : "") +
      "</div>";
    rootEl.appendChild(overlay);
    openModals++;
    document.body.style.overflow = "hidden";

    function close() {
      overlay.remove();
      openModals = Math.max(0, openModals - 1);
      if (!openModals) document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      if (opts.onClose) opts.onClose();
    }
    function onKey(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);
    overlay.addEventListener("mousedown", e => { if (e.target === overlay) close(); });
    overlay.querySelector(".modal__close").addEventListener("click", close);
    const focusable = overlay.querySelector("input, select, textarea, button.btn--primary");
    if (focusable) setTimeout(() => focusable.focus(), 60);
    if (opts.onMount) opts.onMount(overlay, close);
    return { el: overlay, close: close };
  }

  function confirmDialog(opts) {
    return new Promise(resolve => {
      let settled = false;
      const done = value => { if (!settled) { settled = true; resolve(value); } };
      const ref = modal({
        title: opts.title || "تأكيد",
        body: '<p class="modal__text">' + esc(opts.text || "") + "</p>" +
          (opts.extra ? opts.extra : ""),
        footer:
          '<button type="button" class="btn ' + (opts.danger ? "btn--danger" : "btn--primary") + '" data-act="yes">' +
            esc(opts.confirmText || "تأكيد") + "</button>" +
          '<button type="button" class="btn btn--ghost" data-act="no">إلغاء</button>',
        onClose: () => done(false),
        onMount: (el, close) => {
          el.querySelector('[data-act="yes"]').addEventListener("click", () => { done(true); close(); });
          el.querySelector('[data-act="no"]').addEventListener("click", () => { done(false); close(); });
        }
      });
      return ref;
    });
  }

  /* ---------- empty state ---------- */
  function empty(opts) {
    return '<div class="empty">' +
      '<div class="empty__icon">' + icons.get(opts.icon || "sparkle", 26) + "</div>" +
      '<div class="empty__title">' + esc(opts.title || "") + "</div>" +
      (opts.text ? '<div class="empty__text">' + esc(opts.text) + "</div>" : "") +
      (opts.actions ? '<div class="empty__actions">' + opts.actions + "</div>" : "") +
      "</div>";
  }

  /* ---------- drawer ---------- */
  function openDrawer() {
    const app = document.getElementById("app");
    const backdrop = document.getElementById("sidebarBackdrop");
    const btn = document.getElementById("menuBtn");
    app.classList.add("is-menu-open");
    backdrop.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    const first = document.querySelector(".sidebar .nav-item");
    if (first) first.focus({ preventScroll: true });
  }
  function closeDrawer() {
    const app = document.getElementById("app");
    const backdrop = document.getElementById("sidebarBackdrop");
    const btn = document.getElementById("menuBtn");
    app.classList.remove("is-menu-open");
    backdrop.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }
  function drawerOpen() {
    return document.getElementById("app").classList.contains("is-menu-open");
  }

  /* ---------- domain renderers ---------- */
  function compInfo(leagueId) {
    if (!leagueId) return null;
    const leagues = (typeof LEAGUES !== "undefined" && LEAGUES) || root.LEAGUES || [];
    const cups = (typeof CUPS !== "undefined" && CUPS) || root.CUPS || [];
    const l = leagues.find(x => x.id === leagueId);
    if (l) return { id: l.id, name: l.name, kind: "league" };
    const c = cups.find(x => x.id === leagueId);
    if (c) return { id: c.id, name: c.name, kind: "cup" };
    return null;
  }

  function typeInfo(t) {
    const comp = compInfo(t && t.leagueId);
    if (t && t.type === "league") return { label: comp ? comp.name : "دوري", icon: "list", kind: "league" };
    if (t && t.type === "knockout") return { label: comp ? comp.name : "كأس", icon: "trophy", kind: "knockout" };
    if (t && t.type === "cup") {
      const map = { world_cup: "globe", champions: "star", euro: "euro", europa: "euro", custom_cup: "sparkle" };
      return { label: comp ? comp.name : "كأس", icon: map[t.leagueId] || "trophy", kind: "cup" };
    }
    return { label: "بطولة", icon: "trophy", kind: "league" };
  }


  const EMBLEM_ICONS = ["trophy", "crown", "star", "globe", "shield", "ball", "medal", "flame", "sparkle", "target"];
  function emblemIcon(t) {
    const raw = t && typeof t.logo === "string" ? t.logo : "";
    if (raw.indexOf("icon:") === 0 && EMBLEM_ICONS.indexOf(raw.slice(5)) >= 0) return raw.slice(5);
    const info = typeInfo(t);
    return info.icon;
  }

  function typeBadge(t) {
    const info = typeInfo(t);
    return '<span class="badge badge--gold">' + icons.get(info.icon, 12) + esc(info.label) + "</span>";
  }

  function isNational(teamCatalog) {
    return teamCatalog === "world_cup" || teamCatalog === "euro";
  }

  /* علامة الفريق: شعار محلي لو موجود، وإلا علم المنتخب أو مربع لون النادي. */
  function teamBadge(player, cls) {
    const size = cls === "flag--lg" ? "flag--lg" : cls === "xl" ? "mark--xl" : cls === "lg" ? "mark--lg" : "";
    if (!player || !player.teamId) return '<span class="crest"></span>';
    const team = (typeof findTeam === "function") ? findTeam(player.teamCatalog, player.teamId) : null;
    const title = (team && team.name) || player.team || "";
    if (isNational(player.teamCatalog)) {
      const badge = (typeof NATION_BADGES !== "undefined" && NATION_BADGES[player.teamId]) || null;
      const flag = "./assets/flags/" + player.teamId + ".svg";
      const src = badge ? "./assets/nations/" + badge : flag;
      return '<span class="mark ' + size + '" title="' + esc(title) + '">' +
        '<img class="mark__img" src="' + src + '" alt="" loading="lazy" onerror="this.onerror=null;this.src=\'' + flag + '\'">' +
        "</span>";
    }
    const crest = (typeof CRESTS !== "undefined" && CRESTS[player.teamId]) || null;
    if (crest) {
      return '<span class="mark ' + size + '" title="' + esc(title) + '">' +
        '<img class="mark__img" src="./assets/crests/' + crest + '" alt="" loading="lazy">' +
        "</span>";
    }
    const colors = (team && team.colors) || { primary: "#2C313B", secondary: "#D6AD60" };
    return '<span class="crest" style="background:' + esc(colors.primary) + '" title="' + esc(title) + '"></span>';
  }

  /* Player as they appear inside one tournament: a per-tournament team override wins,
     otherwise the player's own museum team. Never mutates the player record. */
  function teamOf(t, id) {
    const p = (typeof getPlayer === "function") ? getPlayer(id) : null;
    if (!p) return null;
    const ov = t && t.playerTeams ? t.playerTeams[id] : null;
    if (!ov || !ov.id) return p;
    const team = (typeof findTeam === "function") ? findTeam(ov.catalog, ov.id) : null;
    return Object.assign({}, p, { teamCatalog: ov.catalog, teamId: ov.id, team: (team && team.name) || p.team });
  }

  function playerCell(player, opts) {
    const o = opts || {};
    let avatar = '<span class="avatar' + (o.small ? " avatar--sm" : "") + '">' + esc(initials(player.name)) + "</span>";
    if (o.badge) avatar = teamBadge(player);
    if (o.noAvatar) avatar = "";
    return '<div class="table__player' + (o.badge ? " table__player--badge" : o.noAvatar ? " table__player--plain" : "") + '">' + avatar +
      '<span class="grow"><span class="name truncate">' + esc(player.name) + "</span>" +
      (player.team && !o.hideTeam ? '<span class="meta">' + esc(player.team) + "</span>" : "") +
      "</span></div>";
  }

  function progress(value, total, cls) {
    const p = total ? Math.min(100, Math.round((value / total) * 100)) : 0;
    return '<div class="progress ' + (cls || "") + '"><div class="progress__bar" style="width:' + p + '%"></div></div>';
  }

  function trendBadge(row) {
    if (row.trend === "up") return '<span class="trend trend--up" title="صعد">▲</span>';
    if (row.trend === "down") return '<span class="trend trend--down" title="نزل">▼</span>';
    if (row.trend === "new") return '<span class="trend trend--new" title="جديد">•</span>';
    return '<span class="trend trend--same">–</span>';
  }


  /* Last N results (w/d/l) for a player, newest first, from saved matches. */
  function lastForm(playerId, limit) {
    const rows = [];
    loadDB().tournaments.forEach(t => {
      t.matches.forEach(m => {
        if (!m.played || m.isBye || !m.homeId || !m.awayId) return;
        if (m.homeId !== playerId && m.awayId !== playerId) return;
        const mine = m.homeId === playerId ? m.homeGoals : m.awayGoals;
        const theirs = m.homeId === playerId ? m.awayGoals : m.homeGoals;
        let r = "d";
        if (mine > theirs) r = "w";
        else if (mine < theirs) r = "l";
        rows.push({ r: r, at: m.playedAt || t.createdAt || 0 });
      });
    });
    rows.sort((a, b) => b.at - a.at);
    return rows.slice(0, limit || 5).map(x => x.r);
  }

  function formChips(playerId, limit) {
    const form = lastForm(playerId, limit);
    if (!form.length) return '<span class="dim tiny">—</span>';
    return '<span class="form-chips">' + form.map(r =>
      '<span class="form-chip form-chip--' + r + '" title="' + (r === "w" ? "فوز" : r === "d" ? "تعادل" : "خسارة") + '">' +
      (r === "w" ? "ف" : r === "d" ? "ت" : "خ") + "</span>").join("") + "</span>";
  }

  /* Shared standings table. rows from computeStandings/computeGroupStandings */
  function standingsTable(rows, opts) {
    const o = opts || {};
    if (!rows || !rows.length) return empty({ icon: "table", title: "لا يوجد ترتيب بعد", text: "سجّل أول نتيجة لعرض الجدول." });
    const showForm = !!o.showForm && rows.some(r => lastForm(r.id, 1).length > 0);
    const head = '<tr><th class="col-rank">#</th><th class="col-name">اللاعب</th>' +
      "<th>لعب</th><th>ف</th><th class='hide-sm'>ت</th><th class='hide-sm'>خ</th><th class='hide-sm'>له</th><th class='hide-sm'>عليه</th><th class='hide-sm'>+/-</th><th>نقاط</th>" +
      (showForm ? "<th class='hide-sm'>آخر 5</th>" : "") + "</tr>";
    const body = rows.map(r => {
      const p = (o.teamOf ? o.teamOf(r.id) : null) || getPlayer(r.id) || { name: "—" };
      const rankCls = r.rank <= 3 ? " rank-pill--" + r.rank : "";
      const rowCls = (o.qualify && r.rank <= o.qualify) ? "is-top" : "";
      return '<tr class="' + rowCls + '">' +
        '<td class="col-rank"><span class="rank-pill' + rankCls + '">' + num(r.rank) + "</span></td>" +
        '<td class="col-name">' + playerCell(p, { small: true, badge: true }) + "</td>" +
        "<td>" + num(r.played) + "</td><td>" + num(r.w) + "</td><td class='hide-sm'>" + num(r.d) + "</td><td class='hide-sm'>" + num(r.l) + "</td>" +
        "<td class='hide-sm'>" + num(r.gf) + "</td><td class='hide-sm'>" + num(r.ga) + "</td><td class='hide-sm num'>" + (r.gd > 0 ? "+" : "") + num(r.gd) + "</td>" +
        '<td class="col-pts">' + num(r.pts) + "</td>" +
        (showForm ? "<td class='hide-sm'>" + formChips(r.id, 5) + "</td>" : "") +
        "</tr>";
    }).join("");
    return '<div class="table-wrap"><div class="table-scroll"><table class="table"><thead>' + head + "</thead><tbody>" + body + "</tbody></table></div></div>";
  }

  function roundLabel(round, bracketSize) {
    const teamsLeft = bracketSize / Math.pow(2, round - 1);
    if (teamsLeft <= 2) return "النهائي";
    if (teamsLeft === 4) return "نصف النهائي";
    if (teamsLeft === 8) return "ربع النهائي";
    if (teamsLeft === 16) return "دور 16";
    if (teamsLeft === 32) return "دور 32";
    return "الدور " + num(round);
  }

  function debounce(fn, wait) {
    let timer = null;
    return function () {
      const args = arguments, ctx = this;
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(ctx, args), wait || 220);
    };
  }

  function busy(button, on) {
    if (!button) return;
    if (on) {
      button.classList.add("is-loading");
      button.disabled = true;
    } else {
      button.classList.remove("is-loading");
      button.disabled = false;
    }
  }


  /* ---------- league logo ---------- */
  function leagueBadge(leagueId) {
    const map = (typeof LEAGUE_LOGOS !== "undefined" && LEAGUE_LOGOS) || {};
    const file = map[leagueId];
    if (!file) return icons.get("globe", 18, "dd__ico-svg");
    return '<img class="dd__img dd__img--league" src="./assets/leagues/' + esc(file) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">';
  }

  /* Player badge: the club crest (or national flag) instead of an initials circle.
     Falls back to the initials avatar only when the player has no team at all. */
  function playerBadge(player, size) {
    if (player && player.teamId) return teamBadge(player, size);
    const cls = size === "xl" ? " avatar--lg" : size === "lg" ? " avatar--lg" : size === "sm" ? " avatar--sm" : "";
    return '<span class="avatar' + cls + '">' + esc(initials(player && player.name)) + "</span>";
  }

  /* ---------- custom dropdown (replaces every native <select>) ----------
     Markup: .dd > hidden input + .dd__btn + .dd__menu.
     Behaviour is delegated once on document, so views only render markup. */
  function dropdown(opts) {
    const o = opts || {};
    const value = o.value == null ? "" : String(o.value);
    const options = (o.options || []).map(x => ({
      value: x.value == null ? "" : String(x.value),
      label: x.label == null ? "" : String(x.label),
      icon: x.icon || "",
      meta: x.meta || "",
      disabled: !!x.disabled
    }));
    const sel = options.find(x => x.value === value) || null;
    const attrs = o.attrs || {};
    const attrStr = Object.keys(attrs).map(k => " " + k + '="' + esc(attrs[k]) + '"').join("");
    return '<div class="dd' + (o.cls ? " " + o.cls : "") + '" data-dd>' +
      '<input type="hidden" data-role="' + esc(o.role || o.name || "") + '"' +
        (o.name ? ' name="' + esc(o.name) + '"' : "") + attrStr + ' value="' + esc(value) + '">' +
      '<button type="button" class="dd__btn" aria-haspopup="listbox" aria-expanded="false">' +
        '<span class="dd__value"><span class="dd__ico">' + (sel ? sel.icon : "") + '</span>' +
        '<span class="dd__label">' + esc(sel ? sel.label : (o.placeholder || "اختر")) + '</span></span>' +
        icons.get("chevronDown", 16, "dd__chev") +
      "</button>" +
      '<div class="dd__menu" role="listbox" hidden>' +
        options.map(x =>
          '<button type="button" class="dd__opt' + (x.value === value ? " is-selected" : "") + (x.disabled ? " is-disabled" : "") + '" role="option" aria-selected="' + (x.value === value) + '" data-val="' + esc(x.value) + '"' + (x.disabled ? " disabled aria-disabled=\"true\"" : "") + '>' +
            '<span class="dd__ico">' + x.icon + '</span><span class="dd__opt-label">' + esc(x.label) + '</span>' +
            (x.meta ? '<span class="dd__opt-meta">' + esc(x.meta) + "</span>" : "") +
          "</button>").join("") +
      "</div></div>";
  }

  let ddOpenedAt = 0;
  function ddCloseAll(except) {
    document.querySelectorAll(".dd.is-open").forEach(dd => {
      if (dd === except) return;
      ddToggle(dd, false);
    });
  }

  /* Removes any menu whose dropdown was re-rendered away while it was open. */
  function ddCleanup() {
    ddCloseAll();
    document.querySelectorAll("body > .dd__menu").forEach(menu => {
      if (!menu._placeholder || !menu._placeholder.parentNode) menu.remove();
      else if (!document.contains(menu._placeholder)) menu.remove();
    });
  }

  function ddToggle(dd, open) {
    if (!dd) return;
    const btn = dd.querySelector(".dd__btn");
    const menu = dd._menu || dd.querySelector(".dd__menu");
    if (!btn || !menu) return;
    dd._menu = menu;
    menu._dd = dd;
    dd.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", String(open));
    menu.hidden = !open;
    if (open) {
      // Move the menu to <body> so no transformed/overflow ancestor can clip it.
      if (!menu._placeholder) {
        const ph = document.createComment("dd-anchor");
        menu.parentNode.insertBefore(ph, menu);
        menu._placeholder = ph;
      }
      document.body.appendChild(menu);
      // Fixed positioning keeps the menu above cards, scroll areas and modals.
      const r = btn.getBoundingClientRect();
      const gap = 6;
      const below = window.innerHeight - r.bottom - gap - 10;
      const above = r.top - gap - 10;
      const maxH = Math.min(300, Math.max(140, below >= 170 ? below : above));
      const openUp = below < 170 && above > below;
      menu.style.position = "fixed";
      // Hard guard: stay above modals even if a stale cached stylesheet says otherwise.
      menu.style.zIndex = "9999";
      menu.style.width = Math.round(r.width) + "px";
      menu.style.right = Math.round(window.innerWidth - r.right) + "px";
      menu.style.left = "auto";
      menu.style.maxHeight = Math.round(maxH) + "px";
      menu.style.top = Math.round(openUp ? Math.max(8, r.top - gap - maxH) : r.bottom + gap) + "px";
      ddOpenedAt = Date.now();
      const sel = menu.querySelector(".dd__opt.is-selected") || menu.querySelector(".dd__opt");
      if (sel) menu.scrollTop = Math.max(0, sel.offsetTop - Math.round(menu.clientHeight / 2) + Math.round(sel.offsetHeight / 2));
    } else {
      menu.style.position = "";
      menu.style.zIndex = "";
      menu.style.width = "";
      menu.style.right = "";
      menu.style.top = "";
      menu.style.maxHeight = "";
      if (menu._placeholder && menu._placeholder.parentNode) {
        menu._placeholder.parentNode.replaceChild(menu, menu._placeholder);
        menu._placeholder = null;
      }
    }
  }

  window.addEventListener("resize", () => ddCloseAll());
  document.addEventListener("scroll", e => {
    if (Date.now() - ddOpenedAt < 500) return;
    if (e.target && e.target.closest && e.target.closest(".dd__menu")) return;
    ddCloseAll();
  }, true);

  document.addEventListener("click", e => {
    const opt = e.target.closest(".dd__opt");
    if (opt && opt.disabled) return;
    if (opt) {
      const menuEl = opt.closest(".dd__menu");
      const dd = opt.closest(".dd") || (menuEl && menuEl._dd);
      if (!dd) return;
      const input = dd.querySelector('input[type="hidden"]');
      if (!input) return;
      input.value = opt.getAttribute("data-val") || "";
      const ico = dd.querySelector(".dd__value .dd__ico");
      const lbl = dd.querySelector(".dd__value .dd__label");
      const optIco = opt.querySelector(".dd__ico");
      if (ico && optIco) ico.innerHTML = optIco.innerHTML;
      const optLbl = opt.querySelector(".dd__opt-label");
      if (lbl && optLbl) lbl.textContent = optLbl.textContent;
      dd.querySelectorAll(".dd__opt").forEach(x => {
        const on = x === opt;
        x.classList.toggle("is-selected", on);
        x.setAttribute("aria-selected", String(on));
      });
      ddCloseAll();
      dd.querySelector(".dd__btn").focus({ preventScroll: true });
      input.dispatchEvent(new Event("change", { bubbles: true }));
      return;
    }
    const btn = e.target.closest(".dd__btn");
    if (btn) {
      ddCleanup();
      const dd = btn.closest(".dd");
      const willOpen = !dd.classList.contains("is-open");
      ddCloseAll(dd);
      ddToggle(dd, willOpen);
      return;
    }
    if (!e.target.closest(".dd")) ddCloseAll();
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { ddCloseAll(); return; }
    const dd = e.target.closest && e.target.closest(".dd");
    if (!dd) return;
    const btn = dd.querySelector(".dd__btn");
    const menu = dd._menu || dd.querySelector(".dd__menu");
    if (!btn || !menu) return;
    const opts = Array.from(menu.querySelectorAll(".dd__opt"));
    const open = dd.classList.contains("is-open");
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) { ddCloseAll(dd); ddToggle(dd, true); }
      const idx = opts.indexOf(document.activeElement);
      const next = e.key === "ArrowDown"
        ? (idx < 0 ? 0 : Math.min(opts.length - 1, idx + 1))
        : (idx < 0 ? opts.length - 1 : Math.max(0, idx - 1));
      if (opts[next]) opts[next].focus();
    } else if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
      if (document.activeElement === btn) {
        e.preventDefault();
        ddCloseAll(dd); ddToggle(dd, true);
        if (opts[0]) opts[0].focus();
      }
    } else if (e.key === "Tab" && open) {
      ddCloseAll();
    }
  });

  root.EFTM.ui = {
    esc: esc, num: num, pct: pct, date: date, dateShort: dateShort, ago: ago, initials: initials,
    toast: toast, modal: modal, confirm: confirmDialog, empty: empty,
    openDrawer: openDrawer, closeDrawer: closeDrawer, drawerOpen: drawerOpen,
    compInfo: compInfo, lastForm: lastForm, formChips: formChips, typeInfo: typeInfo, emblemIcon: emblemIcon, EMBLEM_ICONS: EMBLEM_ICONS, typeBadge: typeBadge, isNational: isNational,
    teamBadge: teamBadge, teamOf: teamOf, playerCell: playerCell, playerBadge: playerBadge, progress: progress, trendBadge: trendBadge,
    leagueBadge: leagueBadge, dropdown: dropdown, closeDropdowns: ddCleanup,
    standingsTable: standingsTable, roundLabel: roundLabel, debounce: debounce, busy: busy,
    icon: function (name, size, cls) { return icons.get(name, size, cls); }
  };
})(window);
