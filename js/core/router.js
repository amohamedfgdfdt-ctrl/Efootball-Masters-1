/* ============================================================================
   ROUTER — hash-based single-page navigation between the 7 views
   ============================================================================ */
const VIEWS = ["home","tournament","leaderboard","statistics","history","settings","halloffame","player"];

function buildNav(){
  const items = [
    { key: "home", label: "الرئيسية" },
    { key: "tournament", label: "البطولة" },
    { key: "leaderboard", label: "الترتيب" },
    { key: "statistics", label: "الإحصائيات" },
  ];
  const nav = document.createElement("nav");
  nav.className = "eftm-nav";
  nav.innerHTML = items.map(it => `
    <a href="#/${it.key}" class="eftm-nav-item" data-view="${it.key}">
      <span class="nav-icon">${EFTM_UI.NAV_ICONS[it.key]}</span><span class="nav-label">${it.label}</span>
    </a>`).join("");
  nav.innerHTML += '<button type="button" class="eftm-nav-item eftm-more-trigger">⋯ <span class="nav-label">المزيد</span></button><div class="eftm-more-menu" hidden><a href="#/history">السجل</a><a href="#/halloffame">قاعة المشاهير</a><a href="#/settings">الإعدادات</a></div>';
  const moreButton=nav.querySelector(".eftm-more-trigger");
  const moreMenu=nav.querySelector(".eftm-more-menu");
  moreButton.setAttribute("aria-haspopup","true");
  moreButton.setAttribute("aria-expanded","false");
  moreButton.setAttribute("aria-controls","eftm-more-menu");
  moreMenu.id="eftm-more-menu";
  nav.addEventListener("click",e=>{
    const target=e.target instanceof Element?e.target:null;
    if(!target)return;
    const trigger=target.closest(".eftm-more-trigger");
    if(trigger){
      const open=moreMenu.hidden;
      moreMenu.hidden=!open;
      trigger.setAttribute("aria-expanded",String(open));
      return;
    }
    if(target.closest(".eftm-more-menu a")){
      moreMenu.hidden=true;
      moreButton.setAttribute("aria-expanded","false");
    }
  });
  document.addEventListener("click",e=>{
    if(!nav.contains(e.target)&&!moreMenu.hidden){
      moreMenu.hidden=true;
      moreButton.setAttribute("aria-expanded","false");
    }
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&!moreMenu.hidden){
      moreMenu.hidden=true;
      moreButton.setAttribute("aria-expanded","false");
      moreButton.focus();
    }
  });
  return nav;
}
function updateNavActive(view){
  const primary=["home","tournament","leaderboard","statistics"];
  document.querySelectorAll(".eftm-nav-item[data-view]").forEach(a=>a.classList.toggle("active",a.dataset.view===view));
  const more=document.querySelector(".eftm-more-trigger");if(more)more.classList.toggle("active",!primary.includes(view));
}

function parseHash(){
  let raw = location.hash.slice(1);
  if (raw.startsWith("/")) raw = raw.slice(1);
  const [path, qs] = raw.split("?");
  const view = VIEWS.includes(path) ? path : "home";
  return { view, params: new URLSearchParams(qs || "") };
}

function navigate(view, paramsObj){
  const qs = paramsObj ? new URLSearchParams(paramsObj).toString() : "";
  location.hash = "/" + view + (qs ? "?" + qs : "");
}

const VIEW_MODULES = {};

let _notifDropdownWired = false;
function refreshTopbar(){
  const db = EFTM_DB.loadDB();
  const ongoing = EFTM_DB.ongoingTournaments().slice().sort((a,b) => b.createdAt - a.createdAt);
  const ct = ongoing[0] || null;
  const unread = (db.notifications || []).filter(n => !n.read).length;

  const bellDot = document.getElementById("topbar-bell-dot");
  if (bellDot) bellDot.style.display = unread > 0 ? "block" : "none";

  const tPill = document.getElementById("topbar-tournament-pill");
  if (tPill) {
    if (ct) {
      tPill.style.display = "inline-flex";
      document.getElementById("topbar-tournament-name").textContent = ct.name;
      tPill.style.cursor = "pointer";
      tPill.onclick = () => navigate("tournament", { id: ct.id });
    } else {
      tPill.style.display = "none";
    }
  }

  const dropdown = document.getElementById("notif-dropdown");
  const list = document.getElementById("notif-dropdown-list");
  if (dropdown && list && !_notifDropdownWired) {
    _notifDropdownWired = true;
    document.getElementById("topbar-bell-btn").onclick = (e) => {
      e.stopPropagation();
      const opening = !dropdown.classList.contains("show");
      if (opening) {
        const notifs = (EFTM_DB.loadDB().notifications || []).slice(0, 5);
        list.innerHTML = notifs.length
          ? notifs.map(n => `<div class="notif-dropdown-item"><span class="n-icon">${EFTM_UI.glyphIcon(n.icon || "🔔", 14)}</span><span class="n-text">${EFTM_UI.escapeHtml(n.text)}</span></div>`).join("")
          : `<div class="notif-dropdown-item"><span class="n-text">لا توجد إشعارات بعد</span></div>`;
        (EFTM_DB.loadDB().notifications || []).forEach(n => { n.read = true; });
        EFTM_DB.saveDB();
        bellDot && (bellDot.style.display = "none");
      }
      dropdown.classList.toggle("show", opening);
    };
    document.addEventListener("click", (e) => {
      if (!dropdown.contains(e.target) && e.target !== document.getElementById("topbar-bell-btn")) {
        dropdown.classList.remove("show");
      }
    });
  }
}

function renderRoute(){
  const { view, params } = parseHash();
  const target = document.querySelector(`.eftm-view[data-view="${view}"]`);
  if (!target) return;

  let current = null;
  document.querySelectorAll(".eftm-view").forEach(v => {
    if (v !== target && v.style.display === "block") current = v;
  });

  function showTarget(){
    target.style.display = "block";
    updateNavActive(view);
    refreshTopbar();
    window.scrollTo(0, 0);
    const mod = VIEW_MODULES[view];
    if (mod && mod.init) mod.init(params);
    target.classList.remove("eftm-view-enter");
    void target.offsetWidth; /* restart animation */
    target.classList.add("eftm-view-enter");
  }

  if (current) {
    // Smooth crossfade: fade the outgoing view out first, then swap and
    // fade the new one in. Sequential rather than truly overlapping so the
    // two views (which can have very different heights) are never both in
    // the document flow at once — that would jump the page during the fade.
    current.classList.add("eftm-view-leaving");
    setTimeout(() => {
      current.style.display = "none";
      current.classList.remove("eftm-view-leaving");
      showTarget();
    }, 160);
  } else {
    showTarget();
  }
}


/* ============================================================================
   3) VIEW MODULES — one per screen, each exposing init(params)
   ============================================================================ */
