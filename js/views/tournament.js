const ViewTournament = (function(){

const DB = EFTM_DB, UI = EFTM_UI;
const LOGOS = ["كأس","كرة","ميدالية","شعلة","نجمة","درع","تاج","هدف","قوة","شارة"];
const LOGO_GLYPHS = {"كأس":"🏆","كرة":"⚽","ميدالية":"🏅","شعلة":"🔥","نجمة":"⭐","درع":"🛡️","تاج":"👑","هدف":"🎯","قوة":"💪","شارة":"🎖️"};
const AVATARS = [""];
let currentTournamentId = null;

function show(view){
  ["create","resume","manage"].forEach(v=>{
    document.getElementById("view-"+v).style.display = (v===view) ? "block" : "none";
  });
}

/* ---------------------------- entry routing ---------------------------- */
function init(params){
  const action = params.get("action");
  const id = params.get("id");
  const ongoing = DB.ongoingTournaments().slice().sort((a,b) => b.createdAt - a.createdAt);
  if (id) { openManage(id); return; }
  if (action === "resume") { show("resume"); renderResume(); return; }
  if (!action && ongoing.length) { openManage(ongoing[0].id); return; }
  if (action === "new" && ongoing.length) { show("resume"); renderResume(); return; }
  show("create"); initCreateForm();
}

/* ============================================================
   CREATE SINGLE TOURNAMENT
============================================================ */
let selectedPlayerIds = [];

function initCreateForm(){
  document.getElementById("page-title").innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" style="width:27px;height:27px"><path d="M12 5v14M5 12h14"/></svg> بطولة جديدة`;
  document.getElementById("open-delete-players-btn").onclick = () => { UI.Sound.click(); openDeletePlayersModal(); };
  const logoGrid = document.getElementById("t-logo-grid");
  logoGrid.innerHTML = LOGOS.map(l => `<div class="choice tournament-logo-choice ${l=== "كأس" ? "selected" : ""}" data-logo="${l}">${UI.glyphIcon(LOGO_GLYPHS[l],24)}<span>${l}</span></div>`).join("");
  logoGrid.onclick = e => { const c = e.target.closest(".choice"); if(!c) return;
    logoGrid.querySelectorAll(".choice").forEach(x=>x.classList.remove("selected")); c.classList.add("selected"); UI.Sound.click(); };

  function refreshTypeDependentFields(type){
    document.getElementById("league-picker-wrap").style.display = type === "league" ? "block" : "none";
    document.getElementById("cup-picker-wrap").style.display = type === "cup" ? "block" : "none";
    document.getElementById("leg-mode-wrap").style.display = "block";
    document.getElementById("leg-mode-sub").textContent = (type === "cup" || type === "knockout") ? " (للدور الإقصائي فقط)" : "";
    document.getElementById("points-system-wrap").style.display = type === "knockout" ? "none" : "block";
    document.getElementById("bonus-points-wrap").style.display = type === "league" ? "block" : "none";
  }

  let selectedTeamId = null, selectedTeamCatalog = null;

  function currentCatalogId(){
    const type = document.querySelector('[data-type].selected')?.dataset.type;
    if (type === "league") {
      const sel = document.querySelector('#league-grid .choice.selected');
      return sel ? sel.dataset.league : null;
    } else if (type === "cup") {
      const sel = document.querySelector('#cup-grid .choice.selected');
      return sel ? sel.dataset.cup : null;
    }
    return null;
  }

  function refreshTeamPicker(){
    const catalogId = currentCatalogId();
    const teams = catalogId ? DB.teamsFor(catalogId) : [];
    const wrap = document.getElementById("new-player-team-wrap");
    const grid = document.getElementById("team-picker-grid");
    const searchWrap = document.getElementById("team-picker-search-wrap");
    const searchInput = document.getElementById("team-picker-search");
    selectedTeamId = null; selectedTeamCatalog = null;
    if (teams.length) {
      wrap.style.display = "none";
      grid.style.display = "grid";
      searchWrap.style.display = "block";
      searchInput.value = "";
      const renderGrid = (filter) => {
        const f = (filter || "").trim();
        const list = f ? teams.filter(t => t.name.includes(f)) : teams;
        grid.innerHTML = list.map(t => `<div class="choice" data-team="${t.id}">${UI.teamMarkSVG({flag:t.flag, seed:t.id, colors:t.colors}, 30)}${UI.escapeHtml(t.name)}</div>`).join("")
          || `<div class="page-sub">لا نتائج</div>`;
        grid.querySelectorAll(".choice").forEach(c => c.onclick = () => {
          grid.querySelectorAll(".choice").forEach(x => x.classList.remove("selected"));
          c.classList.add("selected"); UI.Sound.click();
          selectedTeamId = c.dataset.team; selectedTeamCatalog = catalogId;
        });
      };
      renderGrid("");
      searchInput.oninput = () => renderGrid(searchInput.value);
    } else {
      wrap.style.display = "block";
      grid.style.display = "none";
      searchWrap.style.display = "none";
      grid.innerHTML = "";
    }
  }

  document.querySelectorAll('[data-type]').forEach(c => c.onclick = () => {
    document.querySelectorAll('[data-type]').forEach(x=>x.classList.remove("selected"));
    c.classList.add("selected"); UI.Sound.click();
    refreshTypeDependentFields(c.dataset.type);
    if (c.dataset.type === "cup") {
      const sel = document.querySelector('#cup-grid .choice.selected');
      UI.applyLeagueTheme(sel ? sel.dataset.cup : null);
    } else if (c.dataset.type === "league") {
      const sel = document.querySelector('#league-grid .choice.selected');
      UI.applyLeagueTheme(sel ? sel.dataset.league : null);
    }
    refreshTeamPicker();
  });

  const leagueGrid = document.getElementById("league-grid");
  leagueGrid.innerHTML = DB.LEAGUES.map(l => `<div class="choice" data-league="${l.id}">${UI.badgeHTML(l.flag, l.colors)}${l.name}</div>`).join("");
  leagueGrid.onclick = e => {
    const c = e.target.closest(".choice"); if(!c) return;
    leagueGrid.querySelectorAll(".choice").forEach(x=>x.classList.remove("selected")); c.classList.add("selected");
    UI.Sound.click();
    UI.applyLeagueTheme(c.dataset.league);
    document.getElementById("custom-league-name-wrap").style.display = c.dataset.league === "custom" ? "block" : "none";
    refreshTeamPicker();
  };

  const cupGrid = document.getElementById("cup-grid");
  cupGrid.innerHTML = DB.CUPS.map(c => `<div class="choice" data-cup="${c.id}">${UI.badgeHTML(c.flag, c.colors)}${c.name}</div>`).join("");
  cupGrid.onclick = e => {
    const c = e.target.closest(".choice"); if(!c) return;
    cupGrid.querySelectorAll(".choice").forEach(x=>x.classList.remove("selected")); c.classList.add("selected");
    UI.Sound.click();
    UI.applyLeagueTheme(c.dataset.cup);
    document.getElementById("custom-cup-name-wrap").style.display = c.dataset.cup === "custom_cup" ? "block" : "none";
    refreshTeamPicker();
  };

  document.querySelectorAll('[data-leg]').forEach(c => c.onclick = () => {
    document.querySelectorAll('[data-leg]').forEach(x=>x.classList.remove("selected"));
    c.classList.add("selected"); UI.Sound.click();
  });

  document.querySelectorAll('[data-bonus]').forEach(c => c.onclick = () => {
    c.classList.toggle("selected"); UI.Sound.click(); // both bonuses can be active together
  });

  refreshTypeDependentFields("league");
  refreshTeamPicker();

  selectedPlayerIds = [];
  renderExistingPlayers("existing-players-grid", "player-search", selectedPlayerIds, updateSelectedUI);
  document.getElementById("t-playercount").oninput = updateSelectedUI;
  document.getElementById("t-playercount").onblur = (e) => {
    let v = parseInt(e.target.value, 10);
    if (isNaN(v) || v < 2) v = 2;
    if (v > 24) v = 24;
    if (v % 2 !== 0) {
      v += 1;
      UI.toast("يجب اختيار عدد زوجي", "⚠️");
    }
    e.target.value = v;
    updateSelectedUI();
  };

  const cupGroupSizeInput = document.getElementById("cup-group-size");
  cupGroupSizeInput.onblur = (e) => {
    let v = parseInt(e.target.value, 10);
    if (isNaN(v) || v < 2) v = 2;
    if (v > 5) { v = 5; UI.toast("الحد الأقصى خمس لاعبين", "⚠️"); }
    e.target.value = v;
    clampQualifiersToGroupSize();
  };
  const cupQualifiersInput = document.getElementById("cup-qualifiers");
  cupQualifiersInput.onblur = (e) => {
    let v = parseInt(e.target.value, 10);
    if (isNaN(v) || v < 1) v = 1;
    if (v > 4) { v = 4; UI.toast("الحد الأقصى للتأهل أربعة لاعبين", "⚠️"); }
    e.target.value = v;
    clampQualifiersToGroupSize();
  };
  function clampQualifiersToGroupSize(){
    const gs = parseInt(cupGroupSizeInput.value, 10) || 4;
    const q = parseInt(cupQualifiersInput.value, 10) || 2;
    if (q > gs) {
      cupQualifiersInput.value = gs;
      UI.toast("عدد المتأهلين لازم يكون أقل من أو يساوي عدد لاعبين المجموعة", "⚠️");
    }
  }

  document.getElementById("add-player-btn").onclick = () => {
    const name = document.getElementById("new-player-name").value.trim();
    if (!name) return UI.toast("اكتب اسم اللاعب أولاً", "⚠️");
    const pickerActive = document.getElementById("team-picker-grid").style.display !== "none";
    let team = "", teamCatalog = null, teamId = null;
    if (pickerActive) {
      if (!selectedTeamId) return UI.toast("اختر فريق اللاعب من القائمة", "⚠️");
      const t = DB.findTeam(selectedTeamCatalog, selectedTeamId);
      team = t ? t.name : "";
      teamCatalog = selectedTeamCatalog; teamId = selectedTeamId;
    } else {
      team = document.getElementById("new-player-team").value.trim();
    }
    const photoInput=document.getElementById("new-player-photo"),file=photoInput?.files?.[0];
    const finishCreate=avatar=>{
      const p=DB.createPlayer({name,team,avatar,teamCatalog,teamId});selectedPlayerIds.push(p.id);
      document.getElementById("new-player-name").value="";document.getElementById("new-player-team").value="";
      if(photoInput)photoInput.value="";
      if(pickerActive){document.querySelectorAll("#team-picker-grid .choice.selected").forEach(x=>x.classList.remove("selected"));selectedTeamId=null;}
      renderExistingPlayers("existing-players-grid","player-search",selectedPlayerIds,updateSelectedUI);updateSelectedUI();UI.toast(`تمت إضافة ${name}`,"✅");
    };
    if(file){if(!file.type.startsWith("image/"))return UI.toast("اختر ملف صورة صالحًا","⚠️");if(file.size>2*1024*1024)return UI.toast("حجم الصورة يجب ألا يتجاوز 2 ميجابايت","⚠️");const reader=new FileReader();reader.onload=()=>finishCreate(String(reader.result));reader.onerror=()=>UI.toast("تعذر قراءة الصورة","⚠️");reader.readAsDataURL(file);}
    else finishCreate(AVATARS[Math.floor(Math.random()*AVATARS.length)]);
  };

  updateSelectedUI();

  function setupTournamentWizard(){
    const form=document.getElementById("form-create-tournament");
    if(form.dataset.wizardReady)return;form.dataset.wizardReady="1";
    const base=form.querySelector(".card"),players=form.querySelectorAll(".card")[1],submit=form.querySelector('button[type="submit"]');
    const panels=[1,2,3].map(n=>{const el=document.createElement("section");el.className="wizard-panel";el.dataset.wizardPanel=n;return el;});
    const settings=["leg-mode-wrap","t-playercount","points-system-wrap","bonus-points-wrap"];
    [...base.querySelectorAll(":scope > .field")].forEach(field=>{const id=field.id||field.querySelector("[id]")?.id;if(settings.includes(id))panels[2].appendChild(field);else panels[0].appendChild(field);});
    base.remove();
    const advanced=document.createElement("details");advanced.className="advanced-settings";advanced.innerHTML="<summary>إعدادات متقدمة <span>نظام النقاط والمكافآت</span></summary>";
    ["points-system-wrap","bonus-points-wrap"].forEach(id=>{const node=panels[2].querySelector("#"+id);if(node)advanced.appendChild(node);});
    panels[2].appendChild(advanced);
    panels[0].insertAdjacentHTML("afterbegin",'<h3 class="wizard-panel-title">1. الاسم والنوع</h3><p class="page-sub">حدد اسم البطولة ونظام المنافسة.</p>');
    const playerCountField=panels[2].querySelector("#t-playercount")?.closest(".field");
    if(playerCountField)panels[1].appendChild(playerCountField);
    panels[1].appendChild(players);panels[1].insertAdjacentHTML("afterbegin",'<h3 class="wizard-panel-title">2. اللاعبون</h3><p class="page-sub">اختر المشاركين أو أضف لاعبًا جديدًا.</p>');
    panels[2].insertAdjacentHTML("afterbegin",'<h3 class="wizard-panel-title">3. الإعدادات والقرعة</h3><p class="page-sub">راجع الإعدادات ثم ابدأ القرعة.</p>');
    const progress=document.createElement("div");progress.className="wizard-progress";progress.innerHTML='<span class="active">1 <small>الاسم والنوع</small></span><i></i><span>2 <small>اللاعبون</small></span><i></i><span>3 <small>الإعدادات</small></span>';
    const actions=document.createElement("div");actions.className="wizard-actions";actions.innerHTML='<button type="button" class="btn" id="wizard-back" hidden>رجوع</button><button type="button" class="btn btn-primary" id="wizard-next">التالي</button>';
    form.insertBefore(progress,form.firstChild);panels.forEach(p=>form.insertBefore(p,submit));form.insertBefore(actions,submit);
    let current=1;
    const paint=()=>{
      panels.forEach((p,i)=>p.hidden=i+1!==current);
      progress.querySelectorAll("span").forEach((p,i)=>p.classList.toggle("active",i+1<=current));
      const back=document.getElementById("wizard-back"),next=document.getElementById("wizard-next");
      back.hidden=current===1;next.hidden=current===3;
      submit.hidden=current!==3;submit.style.display=current===3?"":"none";
      submit.setAttribute("aria-hidden",current===3?"false":"true");
      if(current===3){
        const type=document.querySelector("[data-type].selected")?.textContent.trim()||"—";
        const selected=document.querySelector("#t-logo-grid .choice.selected span")?.textContent||"كأس";
        let review=form.querySelector(".wizard-review");
        if(!review){review=document.createElement("div");review.className="wizard-review";panels[2].insertBefore(review,panels[2].firstChild.nextSibling);}
        review.innerHTML=`<span>ملخص البطولة</span><strong>${UI.escapeHtml(document.getElementById("t-name").value.trim())}</strong><small>${UI.escapeHtml(type)} · ${selectedPlayerIds.length} لاعبين · شعار ${UI.escapeHtml(selected)}</small>`;
      }
    };
    document.getElementById("wizard-back").onclick=()=>{current=Math.max(1,current-1);paint();};
    document.getElementById("wizard-next").onclick=()=>{if(current===1&&!document.getElementById("t-name").value.trim())return UI.toast("اكتب اسم البطولة أولاً","⚠️");if(current===2){const target=Number(document.getElementById("t-playercount").value||0);if(selectedPlayerIds.length<2||selectedPlayerIds.length!==target)return UI.toast("أكمل اختيار عدد اللاعبين المطلوب أولاً","⚠️");}current=Math.min(3,current+1);paint();};
    paint();
  }
  setupTournamentWizard();
  document.getElementById("form-create-tournament").onsubmit = (e) => {
    e.preventDefault();
    const submitBtn = e.target.querySelector('button[type=submit]');
    if (submitBtn.disabled) return; // already submitting, ignore extra clicks
    const name = document.getElementById("t-name").value.trim();
    if (!name) return UI.toast("اكتب اسم البطولة", "⚠️");
    const target = parseInt(document.getElementById("t-playercount").value || "0", 10);
    if (target % 2 !== 0) return UI.toast("يجب اختيار عدد زوجي", "⚠️");
    if (selectedPlayerIds.length < 2) return UI.toast("اختر لاعبين اثنين على الأقل", "⚠️");
    if (selectedPlayerIds.length !== target) return UI.toast(`اخترت ${selectedPlayerIds.length} من ${target} لاعبين مطلوبين`, "⚠️");

    const type = document.querySelector('[data-type].selected').dataset.type;
    const logo = document.querySelector('#t-logo-grid .choice.selected').dataset.logo;
    let leagueId = null, customName = null;
    if (type === "league") {
      const leagueSel = document.querySelector('#league-grid .choice.selected');
      leagueId = leagueSel ? leagueSel.dataset.league : "custom";
      if (leagueId === "custom") customName = document.getElementById("custom-league-name").value.trim() || "دوري مخصص";
    } else if (type === "cup") {
      const cupSel = document.querySelector('#cup-grid .choice.selected');
      leagueId = cupSel ? cupSel.dataset.cup : "custom_cup";
      if (leagueId === "custom_cup") customName = document.getElementById("custom-cup-name").value.trim() || "كأس مخصص";
    }
    const legMode = document.querySelector('[data-leg].selected')?.dataset.leg || "single";
    const bonusFiveGoals = type === "league" && !!document.querySelector('[data-bonus="fiveGoals"].selected');
    const bonusCleanSheet = type === "league" && !!document.querySelector('[data-bonus="cleanSheet"].selected');
    let groupSize = null, qualifiersPerGroup = null;
    if (type === "cup") {
      groupSize = Math.max(2, Math.min(5, parseInt(document.getElementById("cup-group-size").value, 10) || 4));
      qualifiersPerGroup = Math.max(1, Math.min(4, Math.min(groupSize, parseInt(document.getElementById("cup-qualifiers").value, 10) || 2)));
    }

    const cfg = {
      name, logo, type, leagueId, legMode, groupSize, qualifiersPerGroup,
      customLeagueName: (leagueId === "custom" || leagueId === "custom_cup") ? customName : null,
      pointsSystem: {
        win: parseInt(document.getElementById("pt-win").value||"3",10),
        draw: parseInt(document.getElementById("pt-draw").value||"1",10),
        loss: parseInt(document.getElementById("pt-loss").value||"0",10),
        bonusFiveGoals, bonusCleanSheet,
      },
      playerIds: selectedPlayerIds.slice(),
    };
    submitBtn.disabled = true;
    const t = DB.createTournament(cfg);
    const names = selectedPlayerIds.map(id => DB.getPlayer(id).name);
    UI.runDrawAnimation(names, () => { navigate("tournament", {id: t.id}); }, { label: "قرعة تشكيل البطولة" });
  };
}

function updateSelectedUI(){
  document.getElementById("selected-count").textContent = selectedPlayerIds.length;
  document.getElementById("target-count").textContent = document.getElementById("t-playercount").value;
  const pills = document.getElementById("selected-pills");
  pills.innerHTML = selectedPlayerIds.map(id => {
    const p = DB.getPlayer(id);
    return `<span class="badge">${UI.teamBadge(p,15)} <b data-remove="${id}" style="cursor:pointer;color:var(--crimson)">×</b></span>`;
  }).join("");
  pills.querySelectorAll("[data-remove]").forEach(b => b.onclick = () => {
    selectedPlayerIds = selectedPlayerIds.filter(id => id !== b.dataset.remove);
    renderExistingPlayers("existing-players-grid","player-search",selectedPlayerIds,updateSelectedUI);
    updateSelectedUI();
  });
}

function renderExistingPlayers(gridId, searchId, selectedArrRef, onChange){
  const grid = document.getElementById(gridId);
  const searchEl = document.getElementById(searchId);
  function draw(){
    const q = (searchEl.value || "").trim();
    const list = DB.allPlayers().filter(p => !q || p.name.includes(q) || (p.team||"").includes(q));
    grid.innerHTML = list.map(p => `<div class="choice ${selectedArrRef.includes(p.id)?'selected':''}" data-pid="${p.id}">${UI.teamMarkSVG(UI.teamVisual(p), 26)}${UI.escapeHtml(p.name)}</div>`).join("")
      || `<div class="page-sub">لا يوجد لاعبون مطابقون</div>`;
  }
  grid.onclick = (e) => {
    const c = e.target.closest(".choice"); if(!c) return;
    const id = c.dataset.pid;
    const idx = selectedArrRef.indexOf(id);
    if (idx === -1) selectedArrRef.push(id); else selectedArrRef.splice(idx,1);
    c.classList.toggle("selected");
    UI.Sound.click();
    onChange();
  };
  searchEl.oninput = draw;
  draw();
}

/* ============================================================
   DELETE PLAYERS (accessible from both the tournament and season
   player-selection sections)
============================================================ */
function openDeletePlayersModal(){
  const allPl = DB.allPlayers();
  const overlay = document.createElement("div");
  overlay.className = "eftm-celebration";
  overlay.innerHTML = `
    <div class="cel-content card" style="text-align:right;max-width:440px;max-height:82vh;overflow-y:auto;">
      <h2 style="font-size:22px;display:flex;align-items:center;gap:8px;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:20px;height:20px"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M10 11v6M14 11v6"/></svg> أرشفة لاعبين</h2>
      <p class="page-sub" style="margin-top:6px;">أرشف لاعبًا لإخفائه من قوائم الاختيار مع الاحتفاظ بنتائجه ونقاطه وسجل مبارياته.</p>
      <div id="delete-players-search-wrap" style="margin-top:12px;">
        <input type="text" id="delete-players-search" placeholder="ابحث عن لاعب...">
      </div>
      <div id="delete-players-list" style="margin-top:12px;display:flex;flex-direction:column;gap:8px;max-height:40vh;overflow-y:auto;">
        ${allPl.length ? "" : `<div class="empty-state"><span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px"><path d="M4 12h4l2 3h4l2-3h4"/><path d="M5.5 5h13L21 12v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6Z"/></svg></span>لا يوجد لاعبون بعد</div>`}
      </div>
      <div style="display:flex;gap:8px;margin-top:16px;">
        <button class="btn btn-ghost btn-block" id="delete-players-cancel">إلغاء</button>
        <button class="btn btn-danger btn-block" id="delete-players-confirm" ${allPl.length?'':'disabled'}>أرشفة المحدد (<span id="delete-players-count">0</span>)</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("show"));

  const listHost = overlay.querySelector("#delete-players-list");
  const countEl = overlay.querySelector("#delete-players-count");
  const confirmBtn = overlay.querySelector("#delete-players-confirm");

  function paintList(filter){
    const q = (filter || "").trim();
    const filtered = allPl.filter(p => !q || p.name.includes(q) || (p.team||"").includes(q));
    listHost.innerHTML = filtered.length ? filtered.map(p => `
      <label style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--bg-panel-3);border-radius:10px;cursor:pointer;">
        <input type="checkbox" class="del-player-check" value="${p.id}" style="width:18px;height:18px;flex-shrink:0;">
        <span style="flex:1;display:flex;align-items:center;gap:6px;">${UI.teamBadge(p,18)}${p.team ? ` <span style="color:var(--text-dim);font-size:12px;">(${UI.escapeHtml(p.team)})</span>` : ""}</span>
      </label>`).join("") : `<div class="page-sub" style="text-align:center;padding:10px;">لا يوجد لاعبون مطابقون</div>`;
    listHost.querySelectorAll(".del-player-check").forEach(c => c.onchange = updateCount);
  }
  function updateCount(){
    const n = overlay.querySelectorAll(".del-player-check:checked").length;
    countEl.textContent = n;
    confirmBtn.disabled = n === 0;
  }
  if (allPl.length) paintList("");
  const searchInput = overlay.querySelector("#delete-players-search");
  if (searchInput) searchInput.oninput = () => paintList(searchInput.value);

  const close = () => { overlay.classList.remove("show"); setTimeout(() => overlay.remove(), 300); };
  overlay.querySelector("#delete-players-cancel").onclick = close;
  confirmBtn.onclick = () => {
    const checkedIds = Array.from(overlay.querySelectorAll(".del-player-check:checked")).map(c => c.value);
    if (!checkedIds.length) return;

    const involvedInTournaments = checkedIds.some(id => DB.tournamentsInvolvingPlayer(id).length > 0);
    const warning = involvedInTournaments
      ? "سيتم إخفاء اللاعبين من قوائم الاختيار فقط، مع الاحتفاظ بجميع النتائج والنقاط والمباريات المسجلة.\\n\\n"
      : "";
    const sure = confirm(`${warning}هل تريد أرشفة ${checkedIds.length} لاعب؟`);
    if (!sure) return;

    checkedIds.forEach(id => DB.archivePlayer(id));
    UI.toast(`تمت أرشفة ${checkedIds.length} لاعب مع الاحتفاظ بسجلهم`, "📦");
    close();

    // refresh whichever selection UI is currently on screen
    if (document.getElementById("existing-players-grid")) {
      selectedPlayerIds = selectedPlayerIds.filter(id => !checkedIds.includes(id));
      renderExistingPlayers("existing-players-grid", "player-search", selectedPlayerIds, updateSelectedUI);
      updateSelectedUI();
    }
    if (document.getElementById("season-existing-players-grid")) {
      seasonPlayerIds = seasonPlayerIds.filter(id => !checkedIds.includes(id));
      renderExistingPlayers("season-existing-players-grid", "season-player-search", seasonPlayerIds, () => {});
      renderSeasonPills();
    }
  };
}

/* ============================================================
   RESUME LIST
============================================================ */
function renderResume(){
  document.getElementById("page-title").innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" style="width:26px;height:26px"><path d="M8 5.5v13l11-6.5Z"/></svg> استكمال بطولة`;
  const trns = DB.ongoingTournaments();
  const seasons = DB.allSeasons().filter(s => s.status === "ongoing");
  document.getElementById("resume-tournaments-list").innerHTML = trns.length ? trns.map(t => `
    <a href="#/tournament?id=${t.id}" class="squad-item" style="margin-bottom:8px;">
      ${UI.tournamentBadge(t)}
      <span class="squad-text"><b>${UI.escapeHtml(t.name)}</b><span>${t.type === 'league' ? 'دوري' : t.type === 'cup' ? 'كأس' : 'خروج مغلوب'} · ${t.matches.filter(m=>m.played).length}/${t.matches.length} مباراة</span></span>
      <span class="squad-arrow">‹</span>
    </a>`).join("") : `<div class="empty-state"><span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px"><path d="M4 12h4l2 3h4l2-3h4"/><path d="M5.5 5h13L21 12v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6Z"/></svg></span>لا توجد بطولات جارية</div>`;

  document.getElementById("resume-seasons-list").innerHTML = seasons.length ? seasons.map(s => `
    <a href="#/tournament?id=${s.tournamentIds[0]}" class="squad-item" style="margin-bottom:8px;">
      ${UI.badgeHTML("📅", DB.DEFAULT_THEME)}
      <span class="squad-text"><b>${UI.escapeHtml(s.name)}</b><span>${DB.seasonTournaments(s).length} بطولات</span></span>
      <span class="squad-arrow">‹</span>
    </a>`).join("") : `<div class="empty-state"><span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px"><path d="M4 12h4l2 3h4l2-3h4"/><path d="M5.5 5h13L21 12v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6Z"/></svg></span>لا توجد مواسم جارية</div>`;
}

/* ============================================================
   MANAGE TOURNAMENT
============================================================ */
function openManage(id){
  const t = DB.getTournament(id);
  if (!t) { show("create"); initCreateForm(); return; }
  currentTournamentId = id;
  show("manage");
  if (t.leagueId) UI.applyLeagueTheme(t.leagueId);
  document.getElementById("page-title").textContent = t.logo + " " + t.name;
  let leagueLabel = "خروج مغلوب";
  if (t.type === "league") {
    leagueLabel = t.leagueId === "custom" ? (t.customLeagueName || "دوري مخصص") : (DB.LEAGUES.find(l=>l.id===t.leagueId)?.name || "دوري");
  } else if (t.type === "cup") {
    leagueLabel = t.leagueId === "custom_cup" ? (t.customLeagueName || "كأس مخصص") : (DB.CUPS.find(c=>c.id===t.leagueId)?.name || "كأس");
  }
  document.getElementById("page-subtitle").textContent = leagueLabel;

  renderManageHeader(t);
  renderTournamentGroupPanel(t);
  renderFixtures(t);
  renderStandingsTab(t);

  renderSeasonNav(t);
  wireTabs();
  wireCompleteButton(t);
  wireExportButtons(t);
  wireDeleteButton(t);
  wireManageActions(t);
}

function renderSeasonNav(t){
  const host = document.getElementById("season-nav-host");
  if (!host) return;
  if (!t.seasonId) { host.innerHTML = ""; return; }
  const season = DB.getSeason(t.seasonId);
  if (!season) { host.innerHTML = ""; return; }
  const siblings = DB.seasonTournaments(season);
  host.innerHTML = `
    <div class="card" style="margin-bottom:14px;">
      <div class="section-title" style="font-size:15px;">${UI.escapeHtml(season.name)} <small>${siblings.length} بطولات</small></div>
      <div class="grid grid-2">
        ${siblings.map(s => `
          <a href="#/tournament?id=${s.id}" class="squad-item ${s.id===t.id?'':''}" style="${s.id===t.id ? 'border-color:var(--pitch);background:rgba(22,227,122,.08);' : ''}">
            ${UI.tournamentBadge(s, "eftm-badge-sm")}
            <span class="squad-text"><b>${UI.escapeHtml(s.name)}</b><span>${s.status==='completed' ? UI.glyphIcon("✅",12)+' منتهية' : UI.glyphIcon("🔔",12)+' جارية'}</span></span>
            ${s.id===t.id ? '<span class="squad-arrow">●</span>' : '<span class="squad-arrow">‹</span>'}
          </a>`).join("")}
      </div>
    </div>`;
}

function renderTournamentGroupPanel(t){
  const host=document.getElementById("tournament-group-panel");if(!host)return;
  const user=DB.getCloudUser();
  if(!user){
    host.innerHTML='<div class="group-panel-head"><strong>مجموعة البطولة</strong><span>مزامنة مباشرة بين أجهزة أصحابك</span></div><p class="page-sub">سجّل الدخول بحساب Google لإنشاء مجموعة أو الانضمام إليها.</p><button type="button" class="btn btn-primary btn-sm" id="tournament-group-login-btn">تسجيل الدخول</button>';
    document.getElementById("tournament-group-login-btn").onclick=async()=>{try{await DB.signInWithGoogle();setTimeout(()=>renderTournamentGroupPanel(DB.getTournament(t.id)||t),300);}catch(e){UI.toast(e.message||"تعذر تسجيل الدخول","⚠️");}};
    return;
  }
  if(t.groupCode)DB.watchTournamentGroup(t.id);
  const info=DB.getTournamentGroupInfo(t.id);
  if(info){
    host.innerHTML='<div class="group-panel-head"><strong>مجموعة البطولة</strong><span>'+(info.isOwner?'أنت المنظم':'عضو في المجموعة')+'</span></div><div class="group-code-line"><b>'+UI.escapeHtml(info.code)+'</b><button type="button" class="btn btn-sm" id="copy-tournament-group-code">نسخ الكود</button></div><p class="page-sub">شارك الكود مع أصحابك لعرض البطولة والنتائج مباشرة. عدد الأعضاء المتصلين: '+info.members+'</p>';
    document.getElementById("copy-tournament-group-code").onclick=async()=>{try{await navigator.clipboard.writeText(info.code);UI.toast("تم نسخ كود المجموعة","✅");}catch(e){prompt("انسخ كود المجموعة:",info.code);}};
    return;
  }
  host.innerHTML='<div class="group-panel-head"><strong>مجموعة البطولة</strong><span>نفس البطولة على أجهزة الشلة</span></div><p class="page-sub">أنشئ كودًا لمشاركة هذه البطولة، أو أدخل كودًا وصلك من المنظم.</p><div class="group-panel-actions"><button type="button" class="btn btn-primary btn-sm" id="create-tournament-group-btn">إنشاء كود للمجموعة</button><div class="group-join-row"><input id="join-tournament-group-code" type="text" maxlength="10" placeholder="كود المجموعة" autocomplete="off"><button type="button" class="btn btn-sm" id="join-tournament-group-btn">انضمام</button></div></div>';
  const create=document.getElementById("create-tournament-group-btn");
  create.hidden=!!t.organizerUid&&t.organizerUid!==user.uid;
  create.onclick=async()=>{create.disabled=true;try{const result=await DB.createTournamentGroup(t.id);UI.toast("تم إنشاء كود المجموعة: "+result.code,"✅");renderTournamentGroupPanel(DB.getTournament(t.id));}catch(e){UI.toast(e.message||"تعذر إنشاء المجموعة","⚠️");create.disabled=false;}};
  document.getElementById("join-tournament-group-btn").onclick=async()=>{const input=document.getElementById("join-tournament-group-code"),code=input.value.trim();if(!code)return UI.toast("اكتب كود المجموعة أولًا","⚠️");const btn=document.getElementById("join-tournament-group-btn");btn.disabled=true;try{const result=await DB.joinTournamentGroup(code);UI.toast("تم الانضمام إلى المجموعة","✅");navigate("tournament",{id:result.tournament.id});}catch(e){UI.toast(e.message||"تعذر الانضمام","⚠️");btn.disabled=false;}};
}
function wireManageActions(t){
  const share=document.getElementById("share-tournament-btn"),shareMenu=document.getElementById("share-tournament-menu");
  if(share&&shareMenu){share.onclick=()=>{shareMenu.hidden=!shareMenu.hidden;share.setAttribute("aria-expanded",String(!shareMenu.hidden));};["export-pdf-btn","export-excel-btn","export-img-btn"].forEach(id=>document.getElementById(id)?.addEventListener("click",()=>{shareMenu.hidden=true;share.setAttribute("aria-expanded","false");}));}
  const more=document.getElementById("manage-more-btn"),menu=document.getElementById("manage-more-menu");
  if(more&&menu)more.onclick=()=>{menu.hidden=!menu.hidden;more.setAttribute("aria-expanded",String(!menu.hidden));};
  const allowed=canManageTournament(t);
  const duplicate=document.getElementById("duplicate-tournament-btn");if(duplicate){duplicate.hidden=!allowed;duplicate.onclick=()=>{if(!confirm("إنشاء نسخة جديدة من البطولة بنفس اللاعبين والإعدادات؟"))return;const copy=DB.duplicateTournament(t.id);if(copy){UI.toast("تم إنشاء نسخة جديدة","✅");navigate("tournament",{id:copy.id});}};}
  const champBtn=document.getElementById("share-champion-card-btn");if(champBtn){champBtn.hidden=!t.awards?.champion;champBtn.onclick=()=>{const champ=DB.getPlayer(t.awards?.champion),runner=DB.getPlayer(t.awards?.runnerUp),big=t.matches.filter(m=>m.played).sort((a,b)=>((b.homeGoals||0)+(b.awayGoals||0))-((a.homeGoals||0)+(a.awayGoals||0)))[0],home=big?DB.getPlayer(big.homeId):null,away=big?DB.getPlayer(big.awayId):null;const card=document.getElementById("champion-share-card");card.innerHTML=`<div class="champion-share-kicker">EFOOTBALL MASTERS · CHAMPIONS</div><h2>${UI.escapeHtml(t.name)}</h2><div class="champion-share-winner"><strong>${champ?UI.escapeHtml(champ.name):"—"}</strong><small>البطل</small></div><div class="champion-share-runner">الوصيف: ${runner?UI.escapeHtml(runner.name):"—"}</div><div class="champion-share-big">أكبر نتيجة: ${big&&home&&away?UI.escapeHtml(home.name)+" "+big.homeGoals+" - "+big.awayGoals+" "+UI.escapeHtml(away.name):"—"}</div>`;card.style.display="block";UI.exportElementAsImage("champion-share-card",t.name+"-champion",t.name);setTimeout(()=>card.style.display="none",1200);};}
  const late=document.getElementById("add-late-player-btn"),withdraw=document.getElementById("withdraw-player-btn");
  [late,withdraw].forEach(btn=>{if(btn)btn.hidden=!allowed;});
  if(late)late.onclick=()=>{const name=prompt("اكتب اسم اللاعب الموجود الذي تريد إضافته متأخرًا:");if(!name)return;const player=DB.allPlayers().find(p=>p.name.trim().toLowerCase()===name.trim().toLowerCase());if(!player)return UI.toast("لم يتم العثور على لاعب بهذا الاسم","⚠️");if(!DB.addLatePlayerToTournament(t.id,player.id))return UI.toast("الانضمام المتأخر متاح حاليًا للدوري والكأس فقط","⚠️");UI.toast("تمت إضافة اللاعب وجدولة مبارياته الجديدة","✅");openManage(t.id);};
  if(withdraw)withdraw.onclick=()=>{const name=prompt("اكتب اسم اللاعب الذي سينسحب من البطولة:");if(!name)return;const player=t.playerIds.map(id=>DB.getPlayer(id)).find(p=>p&&p.name.trim().toLowerCase()===name.trim().toLowerCase());if(!player)return UI.toast("لم يتم العثور على اللاعب ضمن البطولة","⚠️");if(!confirm("تأكيد انسحاب "+player.name+"؟ ستظل النتائج السابقة محفوظة."))return;DB.withdrawPlayerFromTournament(t.id,player.id);UI.toast("تم تسجيل الانسحاب مع الحفاظ على النتائج السابقة","✅");openManage(t.id);};
}
function wireDeleteButton(t){
  const deleteBtn=document.getElementById("delete-tournament-btn");
  if(!canManageTournament(t)){if(deleteBtn)deleteBtn.remove();return;}
  deleteBtn.onclick = () => {
    const sure = confirm(`هل أنت متأكد من حذف بطولة "${t.name}" نهائيًا؟ لا يمكن التراجع عن هذا الإجراء.`);
    if (!sure) return;
    DB.deleteTournament(t.id);
    UI.toast("تم حذف البطولة", "🗑");
    navigate("tournament", {action: "resume"});
  };
}

function renderManageHeader(t){
  document.getElementById("manage-logo").innerHTML = UI.tournamentBadge(t, "eftm-badge-lg");
  document.getElementById("manage-name").textContent = t.name;
  document.getElementById("manage-status-badge").innerHTML = t.status === "ongoing" ? UI.glyphIcon("🔔",12)+" جارية" : UI.glyphIcon("✅",12)+" منتهية";
  document.getElementById("manage-status-badge").className = "badge " + (t.status==="ongoing" ? "badge-live" : "badge-done");
  document.getElementById("manage-type-badge").innerHTML = t.type === "league" ? `${UI.glyphIcon("🏁",13)} دوري` : t.type === "cup" ? `${UI.glyphIcon("🏆",13)} كأس` : `${UI.glyphIcon("⚔",13)} خروج مغلوب`;
  document.getElementById("manage-leg-badge").innerHTML = t.legMode === "double" ? `${UI.glyphIcon("🔁",13)} ذهاب وإياب` : `${UI.glyphIcon("➡",13)} ذهاب فقط`;
}

function wireTabs(){
  document.querySelectorAll('[data-tab]').forEach(btn => btn.onclick = () => {
    UI.Sound.click();
    ["fixtures","standings"].forEach(k=>{
      document.getElementById("tab-"+k).style.display = (k===btn.dataset.tab) ? "block" : "none";
    });
  });
}

function koTotalRounds(koMatches){
  const round1TieCount = new Set(koMatches.filter(m => m.round === 1).map(m => m.tieId)).size;
  if (round1TieCount <= 0) return 1;
  return Math.round(Math.log2(round1TieCount)) + 1;
}

function koStageLabel(round, totalRounds){
  const roundsFromFinal = totalRounds - round;
  if (roundsFromFinal === 0) return "النهائي";
  if (roundsFromFinal === 1) return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="width:13px;height:13px;vertical-align:-2px"><circle cx="12" cy="12" r="8"/><text x="12" y="16" font-size="9" font-weight="800" text-anchor="middle" fill="currentColor" stroke="none">2</text></svg> نصف النهائي`;
  if (roundsFromFinal === 2) return "ربع النهائي";
  return `دور الـ${Math.pow(2, roundsFromFinal + 1)}`;
}

function matchIsRenderable(m){
  if (m.homeId === "__BYE__" || m.awayId === "__BYE__" || !m.homeId || !m.awayId) {
    const real = DB.getPlayer(m.homeId === "__BYE__" ? m.awayId : m.homeId);
    return !!real;
  }
  return !!(DB.getPlayer(m.homeId) && DB.getPlayer(m.awayId));
}

function renderBracketHTML(t, koMatches){
  if (!koMatches.length) return "";
  const tieIds = [...new Set(koMatches.map(m => m.tieId))];
  const ties = tieIds.map(tid => {
    const legs = koMatches.filter(m => m.tieId === tid).sort((a,b) => a.leg - b.leg);
    return { tid, round: legs[0].round, bracketSlot: legs[0].bracketSlot, legs };
  });
  const totalRounds = koTotalRounds(koMatches);
  const byRound = {};
  ties.forEach(tie => { (byRound[tie.round] = byRound[tie.round] || []).push(tie); });
  Object.values(byRound).forEach(arr => arr.sort((a,b) => a.bracketSlot - b.bracketSlot));
  const round1Count = (byRound[1] || []).length;
  if (!round1Count) return "";

  let html = `<div class="bracket-viewer">
    <div class="bracket-zoom-controls">
      <button type="button" class="bracket-zoom-btn" data-zoom="out" aria-label="تصغير">−</button>
      <button type="button" class="bracket-zoom-btn bracket-zoom-reset" data-zoom="reset" aria-label="إعادة الضبط"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg></button>
      <button type="button" class="bracket-zoom-btn" data-zoom="in" aria-label="تكبير">+</button>
    </div>
    <div class="bracket-scroll"><div class="bracket-wrap" dir="ltr">`;
  for (let r = 1; r <= totalRounds; r++) {
    const expectedCount = round1Count / Math.pow(2, r - 1);
    html += `<div class="bracket-round"><div class="bracket-round-label">${koStageLabel(r, totalRounds)}</div>`;
    for (let slot = 0; slot < expectedCount; slot++) {
      const tie = (byRound[r] || []).find(x => x.bracketSlot === slot);
      const posClass = (r < totalRounds) ? (slot % 2 === 0 ? "top" : "bottom") : "";
      html += bracketCellHTML(t, tie, r, totalRounds, posClass);
    }
    html += `</div>`;
  }
  if (t.knockoutChampion) {
    const champ = DB.getPlayer(t.knockoutChampion);
    html += `<div class="bracket-champion-col"><div class="trophy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px;"><path d="M8 4h8v6a4 4 0 0 1-8 0V4Z"/><path d="M8 5H5a1 1 0 0 0-1 1v1a3 3 0 0 0 3 3"/><path d="M16 5h3a1 1 0 0 1 1 1v1a3 3 0 0 1-3 3"/><path d="M12 14v3"/><path d="M9 20h6"/><path d="M10 17h4v3h-4z"/></svg></div><div class="name">${UI.teamBadge(champ,20)}</div></div>`;
  }
  html += `</div></div></div>`;
  return html;
}

/* Pinch-to-zoom / wheel-zoom / +−  controls for the bracket tree — the tree
   itself (rounds, connector lines, champion column) already existed and is
   untouched; this only adds a way to zoom in on a stage or zoom out to see
   the whole path to the final at once. Scoped to whichever host currently
   holds a bracket, so it's safe to call after any fixtures re-render. */
function wireBracketZoom(host){
  const viewer = host.querySelector(".bracket-viewer");
  if (!viewer) return;
  const scroll = viewer.querySelector(".bracket-scroll");
  const wrap = viewer.querySelector(".bracket-wrap");
  let zoom = 1;
  const MIN = 0.55, MAX = 1.8;

  function apply(){
    wrap.style.transform = `scale(${zoom})`;
    wrap.style.transformOrigin = "top left";
  }
  function setZoom(z){
    zoom = Math.max(MIN, Math.min(MAX, z));
    apply();
  }

  viewer.querySelectorAll(".bracket-zoom-btn").forEach(btn => {
    btn.onclick = () => {
      const action = btn.dataset.zoom;
      if (action === "in") setZoom(zoom + 0.15);
      else if (action === "out") setZoom(zoom - 0.15);
      else setZoom(1);
      EFTM_UI.Sound.click();
    };
  });

  // Ctrl/Cmd + wheel to zoom (desktop trackpad pinch also fires as a
  // ctrl-wheel event in every major browser).
  scroll.addEventListener("wheel", (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    setZoom(zoom - e.deltaY * 0.0015);
  }, { passive: false });

  // Two-finger touch pinch.
  let pinchStartDist = null, pinchStartZoom = 1;
  scroll.addEventListener("touchstart", (e) => {
    if (e.touches.length === 2) {
      pinchStartDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      pinchStartZoom = zoom;
    }
  }, { passive: true });
  scroll.addEventListener("touchmove", (e) => {
    if (e.touches.length === 2 && pinchStartDist) {
      e.preventDefault();
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      setZoom(pinchStartZoom * (dist / pinchStartDist));
    }
  }, { passive: false });
  scroll.addEventListener("touchend", (e) => {
    if (e.touches.length < 2) pinchStartDist = null;
  });
}

/* Per-side score markup for one tie: aggregate score is the prominent
   figure; the first-leg-only score sits behind it (muted, in parens);
   the penalty-shootout score — if the aggregate finished level — sits in
   front (also in parens). Single-leg ties just show the plain score. */
function bracketSideScoreHTML(leg1, leg2, agg, sideGoalsKey, sideAggKey, penSideKey){
  if (!leg2) {
    // single-leg tie: plain score, plus penalties if the match needed them
    if (!leg1.played) return "";
    let out = `<span class="bracket-score">${leg1[sideGoalsKey]}</span>`;
    if (leg1.penaltyHome != null) out += `<span class="bracket-pens">(${leg1[penSideKey]})</span>`;
    return out;
  }
  const leg1Played = leg1.played, bothPlayed = leg1.played && leg2.played;
  let out = "";
  if (leg1Played) out += `<span class="bracket-leg1">(${leg1[sideGoalsKey]})</span>`;
  if (bothPlayed) out += `<span class="bracket-score">${agg[sideAggKey]}</span>`;
  const decider = (leg2.penaltyHome != null) ? leg2 : leg1;
  if (bothPlayed && decider.penaltyHome != null) out += `<span class="bracket-pens">(${decider[penSideKey]})</span>`;
  return out;
}

function bracketCellHTML(t, tie, round, totalRounds, posClass){
  const isFinal = round === totalRounds;
  const cls = `bracket-cell ${posClass}${isFinal ? ' bracket-final' : ''}`;
  if (!tie) {
    return `<div class="${cls}"><div class="bracket-tbd">؟ لم يتحدد بعد</div></div>`;
  }
  const leg1 = tie.legs[0];
  if (leg1.isBye) {
    const winner = DB.getPlayer(leg1.byeWinner);
    return `<div class="${cls}">
      <div class="bracket-side bracket-winner"><span class="bracket-name">${UI.teamBadge(winner,18)}</span></div>
      <div class="bracket-side"><span class="bracket-bye-tag"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;"><path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a1.5 1.5 0 0 0 0 3v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a1.5 1.5 0 0 0 0-3Z"/></svg> استراحة</span></div>
    </div>`;
  }
  const teamAId = leg1.homeId, teamBId = leg1.awayId; // fixed identity regardless of leg
  const teamA = DB.getPlayer(teamAId), teamB = DB.getPlayer(teamBId);
  if (!teamA || !teamB) return `<div class="${cls}"><div class="bracket-tbd">؟</div></div>`;
  const leg2 = tie.legs[1] || null;
  const agg = DB.tieAggregate(t, tie.tid);
  const winnerId = agg ? agg.winner : null;
  const aWin = winnerId === teamAId, bWin = winnerId === teamBId;
  // leg2's home/away are swapped vs leg1, so its "side A" score is its awayGoals and "side B" is its homeGoals
  const leg1A = { ...leg1, __A: leg1.homeGoals, __B: leg1.awayGoals, __penA: leg1.penaltyWinner === teamAId ? leg1.penaltyHome : leg1.penaltyAway, __penB: leg1.penaltyWinner === teamBId ? leg1.penaltyHome : leg1.penaltyAway };
  let leg2A = null;
  if (leg2) leg2A = { ...leg2, __A: leg2.awayGoals, __B: leg2.homeGoals, __penA: leg2.homeId === teamAId ? leg2.penaltyHome : leg2.penaltyAway, __penB: leg2.homeId === teamBId ? leg2.penaltyHome : leg2.penaltyAway };
  const aggA = agg ? agg.aggA : null, aggB = agg ? agg.aggB : null;
  return `<div class="${cls}">
    <div class="bracket-side ${aWin?'bracket-winner':''}"><span class="bracket-name">${UI.teamBadge(teamA,18)}</span>${bracketSideScoreHTML(leg1A, leg2A, {sideAgg:aggA}, "__A", "sideAgg", "__penA")}</div>
    <div class="bracket-side ${bWin?'bracket-winner':''}"><span class="bracket-name">${UI.teamBadge(teamB,18)}</span>${bracketSideScoreHTML(leg1A, leg2A, {sideAgg:aggB}, "__B", "sideAgg", "__penB")}</div>
  </div>`;
}

let activeFixtureRoundKey=null;
function renderFixtures(t){
  const host=document.getElementById("tab-fixtures");
  const matches=t.matches.filter(m=>matchIsRenderable(m)&&!m.cancelled);
  const keys=[...new Set(matches.map(m=>(m.stage||"league")+"-"+m.round))].sort((a,b)=>{
    const [as,ar]=[a.split("-")[0],Number(a.split("-").pop())],[bs,br]=[b.split("-")[0],Number(b.split("-").pop())];
    const order={league:0,group:0,knockout:1};return (order[as]??0)-(order[bs]??0)||ar-br;
  });
  if(!keys.length){host.innerHTML='<div class="empty-state">لا توجد مباريات متاحة حاليًا.</div>';return;}
  if(!activeFixtureRoundKey||!activeFixtureRoundKey.startsWith(t.id+"|")||!keys.includes(activeFixtureRoundKey.split("|").slice(1).join("|"))){const next=keys.find(k=>matches.some(m=>(m.stage||"league")+"-"+m.round===k&&!m.played));activeFixtureRoundKey=t.id+"|"+(next||keys[0]);}
  let key=activeFixtureRoundKey.split("|").slice(1).join("|");if(!keys.includes(key)){key=keys[0];activeFixtureRoundKey=t.id+"|"+key;}
  const index=keys.indexOf(key),selected=matches.filter(m=>(m.stage||"league")+"-"+m.round===key);
  const [stage,round]=[key.split("-")[0],Number(key.split("-").pop())];
  const label=stage==="knockout"?koStageLabel(round,koTotalRounds(matches.filter(m=>m.stage==="knockout"))):stage==="group"?"دور المجموعات — الجولة "+round:"الجولة "+round;
  const groups={};selected.forEach(m=>{const gi=m.groupIndex??0;(groups[gi]=groups[gi]||[]).push(m);});
  const body=t.type==="cup"&&stage==="group"?Object.keys(groups).map(i=>'<div class="fixture-group-title">'+(t.groups?.[i]?.name||"المجموعة")+'</div>'+groups[i].map(m=>matchRowHTML(t,m)).join("")).join(""):selected.map(m=>matchRowHTML(t,m)).join("");
  const bracketMatches=(t.type==="knockout"||t.type==="cup")?matches.filter(m=>m.stage==="knockout"):[];
  const bracketHTML=bracketMatches.length?'<div class="section-title" style="font-size:18px;margin:8px 0 14px;">مسار البطولة</div>'+renderBracketHTML(t,bracketMatches):"";
  host.innerHTML=bracketHTML+'<div class="fixture-round-nav"><button type="button" class="btn btn-sm" data-round-step="-1" '+(index===0?"disabled":"")+' aria-label="الجولة السابقة">‹</button><strong>'+label+'</strong><span>'+(index+1)+' / '+keys.length+'</span><button type="button" class="btn btn-sm" data-round-step="1" '+(index===keys.length-1?"disabled":"")+' aria-label="الجولة التالية">›</button></div>'+body;
  wireBracketZoom(host);
  host.querySelectorAll("[data-round-step]").forEach(btn=>btn.onclick=()=>{const ni=Math.max(0,Math.min(keys.length-1,index+Number(btn.dataset.roundStep)));activeFixtureRoundKey=t.id+"|"+keys[ni];renderFixtures(t);});
  wireFixtureButtons(t,host);
}

function renderCupFixtures(t, host){
  let html = `<div class="section-title" style="font-size:18px;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg> دور المجموعات</div>`;

  // Build round -> group -> matches, so all of round 1 (across every
  // group) appears together, then all of round 2, etc. — makes entering
  // a whole matchday's results much faster since they're consecutive.
  const roundMap = {};
  t.groups.forEach((g, gi) => {
    const groupMatches = t.matches.filter(m => m.stage === "group" && m.groupIndex === gi && matchIsRenderable(m));
    groupMatches.forEach(m => {
      roundMap[m.round] = roundMap[m.round] || {};
      (roundMap[m.round][gi] = roundMap[m.round][gi] || []).push(m);
    });
  });

  html += Object.keys(roundMap).sort((a,b)=>a-b).map(r => `
    <div class="section-title" style="font-size:15px;margin-top:14px;color:var(--gold);">جولة ${r}</div>
    ${Object.keys(roundMap[r]).sort((a,b)=>a-b).map(gi => `
      <div class="section-title" style="font-size:12px;margin-top:6px;color:var(--text-dim);">مباريات ${t.groups[gi].name}</div>
      ${roundMap[r][gi].map(m => matchRowHTML(t,m)).join("")}
    `).join("")}
  `).join("");

  const koMatches = t.matches.filter(m => m.stage === "knockout" && matchIsRenderable(m));
  if (koMatches.length) {
    const totalRounds = koTotalRounds(koMatches);
    const koRounds = {};
    koMatches.forEach(m => { (koRounds[m.round] = koRounds[m.round] || []).push(m); });
    html += `<div class="section-title" style="font-size:18px;margin-top:22px;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;"><path d="M3 3l7 7M3 3l1 4-4-1Z"/><path d="M10 10 3 17l1 4 4-1 7-7"/><path d="M21 3l-7 7M21 3l-1 4 4-1Z"/><path d="M14 10l7 7-1 4-4-1-7-7"/></svg> الأدوار الإقصائية</div>`;
    html += renderBracketHTML(t, koMatches);
    html += Object.keys(koRounds).sort((a,b)=>a-b).map(r => `
      <div class="section-title" style="font-size:15px;margin-top:10px;">${koStageLabel(+r, totalRounds)}</div>
      ${koRounds[r].map(m => matchRowHTML(t,m)).join("")}
    `).join("");
  } else {
    html += `<div class="empty-state" style="margin-top:16px;"><span class="icon" aria-hidden="true"></span>الأدوار الإقصائية ستظهر هنا بعد اكتمال دور المجموعات</div>`;
  }
  host.innerHTML = html;
  wireBracketZoom(host);
}

let _lastSavedTournamentSnapshot=null;
function canManageTournament(t){const user=DB.getCloudUser();return !t.organizerUid||(!!user&&user.uid===t.organizerUid);}
function wireFixtureButtons(t,host){
  if(!canManageTournament(t)){host.querySelectorAll(".save-score-btn,.edit-score-btn").forEach(btn=>btn.remove());return;}
  host.querySelectorAll(".save-score-btn").forEach(btn=>{
    const mid=btn.dataset.mid,homeInput=document.getElementById("hg-"+mid),awayInput=document.getElementById("ag-"+mid);
    const refresh=()=>{btn.hidden=!(homeInput?.value.trim()!==""&&awayInput?.value.trim()!=="");};
    [homeInput,awayInput].forEach(input=>input?.addEventListener("input",refresh));refresh();
    btn.onclick=()=>{
    const mid = btn.dataset.mid;
    const hg = parseInt(document.getElementById("hg-"+mid).value, 10);
    const ag = parseInt(document.getElementById("ag-"+mid).value, 10);
    if (isNaN(hg) || isNaN(ag) || hg < 0 || ag < 0 || hg > 99 || ag > 99) return UI.toast("أدخل نتيجة صحيحة (0-99)", "⚠️");

    const m = t.matches.find(mm => mm.id === mid);
    DB.ensureMatchPrediction(t, m);
    if (m.stage === "knockout") {
      const siblings = DB.tieMatches(t, m.tieId).filter(x => x.id !== m.id);
      if (siblings.every(x => x.played)) {
        // every leg of this tie will be played once this save lands —
        // work out whether the aggregate would finish level
        const legRef = (m.leg === 1) ? m : (siblings.find(x => x.leg === 1) || m);
        const teamAId = legRef.homeId, teamBId = legRef.awayId;
        let aggA = 0, aggB = 0;
        [{ ...m, homeGoals: hg, awayGoals: ag }, ...siblings].forEach(x => {
          if (x.homeId === teamAId) { aggA += (x.homeGoals || 0); aggB += (x.awayGoals || 0); }
          else { aggA += (x.awayGoals || 0); aggB += (x.homeGoals || 0); }
        });
        if (aggA === aggB) {
          const teamA = DB.getPlayer(teamAId), teamB = DB.getPlayer(teamBId);
          UI.promptPenaltyScore(teamA, teamB, (scoreA, scoreB) => {
            const penaltyHome = (m.homeId === teamAId) ? scoreA : scoreB;
            const penaltyAway = (m.homeId === teamAId) ? scoreB : scoreA;
            _lastSavedTournamentSnapshot=JSON.parse(JSON.stringify(t));
            DB.recordResult(t.id, mid, hg, ag, penaltyHome, penaltyAway);
            afterScoreSaved(t.id);
          });
          return;
        }
      }
    }
    _lastSavedTournamentSnapshot=JSON.parse(JSON.stringify(t));
    DB.recordResult(t.id, mid, hg, ag);
    afterScoreSaved(t.id);
    };
  });
  host.querySelectorAll(".edit-score-btn").forEach(btn => btn.onclick = () => {
    DB.clearResult(t.id, btn.dataset.mid);
    const fresh = DB.getTournament(t.id);
    renderFixtures(fresh);
    renderStandingsTab(fresh);
    wireCompleteButton(fresh);
  });
}

function afterScoreSaved(tournamentId){
  UI.Sound.goal();const fresh=DB.getTournament(tournamentId);renderFixtures(fresh);renderStandingsTab(fresh);
  const undo=document.createElement("button");undo.type="button";undo.className="btn btn-sm score-undo-btn";undo.textContent="↶ تراجع عن آخر نتيجة";
  undo.onclick=()=>{if(!_lastSavedTournamentSnapshot)return;const data=DB.loadDB(),idx=data.tournaments.findIndex(x=>x.id===tournamentId);if(idx<0)return;data.tournaments[idx]=_lastSavedTournamentSnapshot;DB.recomputeCareerStatsForTournament(data.tournaments[idx]);DB.saveDB();_lastSavedTournamentSnapshot=null;const restored=DB.getTournament(tournamentId);renderFixtures(restored);renderStandingsTab(restored);wireCompleteButton(restored);UI.toast("تم التراجع عن حفظ النتيجة","↶");};
  document.getElementById("tab-fixtures").insertAdjacentElement("afterbegin",undo);UI.toast("تم حفظ النتيجة","✅");wireCompleteButton(fresh);
}

function matchRowHTML(t, m){
  if (m.homeId === "__BYE__" || m.awayId === "__BYE__" || !m.homeId || !m.awayId) {
    const real = DB.getPlayer(m.homeId === "__BYE__" ? m.awayId : m.homeId);
    return `<div class="match-row"><div class="match-side">${real?UI.teamBadge(real,18):'—'} (استراحة)</div><div></div><div></div></div>`;
  }
  const home = DB.getPlayer(m.homeId), away = DB.getPlayer(m.awayId);
  if (!home || !away) return "";
  const isDoubleLeg = m.stage === "knockout" && DB.tieMatches(t, m.tieId).length > 1;
  const legTag = isDoubleLeg
    ? `<div class="leg-tag">${m.leg === 1 ? "مباراة الذهاب" : "مباراة الإياب"}</div>` : "";
  const pensTag = (m.penaltyHome != null)
    ? `<div class="leg-tag pens">${UI.glyphIcon("🎯",11)} ركلات الترجيح: ${m.penaltyHome} - ${m.penaltyAway}</div>` : "";
  if (m.played) {
    let predTag = "";
    if (m.predictedWinnerId !== undefined && m.predictedWinnerId !== null) {
      const actualWinner = m.homeGoals > m.awayGoals ? m.homeId : (m.awayGoals > m.homeGoals ? m.awayId : (m.penaltyWinner || null));
      const correct = m.predictedWinnerId === actualWinner;
      predTag = `<div class="leg-tag ${correct?'pred-correct':'pred-wrong'}">${UI.glyphIcon(correct?"✅":"❌",11)} توقع الموقع كان ${correct?'صحيح':'خاطئ'}</div>`;
    }
    return `<div class="match-row match-played match-compact"><span class="match-compact-names">${UI.teamLabel(home)} <b>${m.homeGoals} - ${m.awayGoals}</b> ${UI.teamLabel(away)}</span><button class="btn btn-sm btn-ghost edit-score-btn" data-mid="${m.id}">تعديل</button></div>`;
  }
  const predId = DB.liveMatchPrediction(t, m);
  const predPlayer = predId ? DB.getPlayer(predId) : null;
  const predTag = `<div class="leg-tag pred-tag">${UI.glyphIcon("🔮",11)} ${predPlayer ? `المتوقع للفوز: ${UI.escapeHtml(UI.teamLabel(predPlayer))}` : "مباراة متكافئة"}</div>`;
  return `<div class="match-row">
    ${legTag}
    <div class="match-side">${UI.teamBadge(home,18)}</div>
    <div class="match-score">
      <input type="number" min="0" max="99" id="hg-${m.id}" placeholder="0">
      <span>-</span>
      <input type="number" min="0" max="99" id="ag-${m.id}" placeholder="0">
    </div>
    <div class="match-side away">${UI.teamBadge(away,18)}</div>
    ${predTag}
    <div style="grid-column:1/-1;text-align:center;margin-top:4px;">
      <button class="btn btn-sm btn-primary save-score-btn" data-mid="${m.id}" hidden>${UI.glyphIcon("💾",13)} حفظ النتيجة</button>
    </div>
  </div>`;
}

function winProbabilityPanelHTML(t){
  const probs = DB.computeWinProbabilities(t);
  const ids = Object.keys(probs);
  if (!ids.length) return "";
  const sorted = ids.sort((a,b) => probs[b]-probs[a]);
  return `
    <div class="card" style="margin-bottom:12px;">
      <div class="section-title" style="font-size:15px;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:17px;height:17px"><path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/></svg>
        احتمالات الفوز بالبطولة <small>تقدير تقريبي، يتحدث بعد كل مباراة</small>
      </div>
      ${sorted.map(id => {
        const p = DB.getPlayer(id);
        if (!p) return "";
        return `<div class="prob-row">
          <div class="prob-row-top">${UI.teamBadge(p,20)}<span class="prob-pct">${probs[id]}%</span></div>
          <div class="prob-bar-track"><div class="prob-bar-fill" style="width:${Math.min(100,probs[id])}%"></div></div>
        </div>`;
      }).join("")}
    </div>`;
}

function renderStandingsTab(t){
  const host = document.getElementById("tab-standings");
  if (t.type === "cup") {
    renderCupStandings(t, host);
    return;
  }
  const rows = DB.computeStandings(t);
  host.innerHTML = winProbabilityPanelHTML(t) + `
    <div class="card" id="standings-capture">
      <div class="table-scroll">
      <table class="standings-table">
        <thead><tr>
          <th></th><th>اللاعب</th><th>لعب</th><th>ف</th><th>ت</th><th>خ</th><th>له</th><th>عليه</th><th>ف.أ</th><th>نقاط</th>
        </tr></thead>
        <tbody>
          ${rows.map(r => {
            const p = DB.getPlayer(r.id);
            const rankClass = r.rank===1?'top1':r.rank===2?'top2':r.rank===3?'top3':'';
            return `<tr>
              <td><span class="rank-badge ${rankClass} num">${r.rank}</span></td>
              <td><div class="player-cell">${p?UI.teamBadge(p):'—'} ${UI.trendIcon(r.trend)}</div></td>
              <td class="num">${r.played}</td><td class="num">${r.w}</td><td class="num">${r.d}</td><td class="num">${r.l}</td>
              <td class="num">${r.gf}</td><td class="num">${r.ga}</td><td class="num">${r.gd>0?'+':''}${r.gd}</td>
              <td class="pts-cell">${r.pts}</td>
            </tr>`;
          }).join("") || `<tr><td colspan="10" style="text-align:center;padding:20px;">لا توجد بيانات بعد</td></tr>`}
        </tbody>
      </table>
      </div>
    </div>`;
}

function renderCupStandings(t, host){

  const qualCount = t.qualifiersPerGroup || 2;
  let html = winProbabilityPanelHTML(t) + `<div id="standings-capture">`;
  t.groups.forEach((g, gi) => {
    const rows = DB.computeGroupStandings(t, gi);
    html += `
      <div class="card" style="margin-bottom:12px;">
        <div class="section-title" style="font-size:16px;">${g.name} <small>أول ${qualCount} يتأهلون</small></div>
        <div class="table-scroll">
        <table class="standings-table">
          <thead><tr><th></th><th>الفريق</th><th>لعب</th><th>ف</th><th>ت</th><th>خ</th><th>له</th><th>عليه</th><th>ف.أ</th><th>نقاط</th></tr></thead>
          <tbody>
            ${rows.map(r => {
              const p = DB.getPlayer(r.id);
              const qualified = r.rank <= qualCount;
              const rankClass = qualified ? 'top1' : '';
              return `<tr style="${qualified ? 'background:rgba(22,227,122,.06);' : ''}">
                <td><span class="rank-badge ${rankClass} num">${r.rank}</span></td>
                <td><div class="player-cell">${p?UI.teamBadge(p):'—'}</div></td>
                <td class="num">${r.played}</td><td class="num">${r.w}</td><td class="num">${r.d}</td><td class="num">${r.l}</td>
                <td class="num">${r.gf}</td><td class="num">${r.ga}</td><td class="num">${r.gd>0?'+':''}${r.gd}</td>
                <td class="pts-cell">${r.pts}</td>
              </tr>`;
            }).join("") || `<tr><td colspan="10" style="text-align:center;padding:14px;">لا نتائج بعد</td></tr>`}
          </tbody>
        </table>
        </div>
      </div>`;
  });
  html += `</div>`;
  host.innerHTML = html;
}

function wireCompleteButton(t){
  const btn = document.getElementById("complete-tournament-btn");
  const hint = document.getElementById("complete-hint");
  if (t.status === "completed") {
    btn.disabled = true; btn.textContent = "البطولة منتهية";
    hint.textContent = "تم تتويج البطل بالفعل لهذه البطولة";
    return;
  }
  let ready, hintText;
  if (t.type === "knockout" || t.type === "cup") {
    ready = !!t.knockoutChampion;
    const koMatches = t.matches.filter(m => m.stage === "knockout");
    if (t.type === "cup" && !koMatches.length) {
      const groupMatches = t.matches.filter(m => m.stage === "group");
      const pending = groupMatches.filter(m => !m.played).length;
      hintText = `تبقّى ${pending} مباراة لإنهاء دور المجموعات`;
    } else {
      const maxRound = koMatches.length ? koMatches.reduce((m,x)=>Math.max(m,x.round),1) : 1;
      const pending = koMatches.filter(m => m.round === maxRound && !m.played).length;
      hintText = ready ? "تم تتويج بطل البطولة — اضغط للاحتفال!" : `تبقّى ${pending || koMatches.filter(m=>!m.played).length} مباراة لحسم الدور الحالي`;
    }
  } else {
    const played = t.matches.filter(m => m.played).length;
    const total = t.matches.filter(m => m.homeId && m.awayId && m.homeId!=="__BYE__" && m.awayId!=="__BYE__").length;
    ready = total > 0 && played === total;
    hintText = ready ? "كل المباريات اكتملت — اضغط للاحتفال بالبطل!" : `تبقّى ${total-played} مباراة لإنهاء البطولة`;
  }
  btn.disabled = !ready || !canManageTournament(t);
  hint.textContent = canManageTournament(t) ? hintText : "المنظم فقط يمكنه إنهاء البطولة وتعديل نتائجها.";
  btn.onclick = () => {
    const finished = DB.completeTournament(t.id);
    if (!finished) return;
    UI.showCelebration(finished);
    renderManageHeader(finished);
    wireCompleteButton(finished);

  };
}

function wireExportButtons(t){
  document.getElementById("export-pdf-btn").onclick = () => {
    const rows = DB.computeStandings(t).map(r => {
      const p = DB.getPlayer(r.id);
      return [String(r.rank), p?p.name:"—", String(r.played), String(r.w), String(r.d), String(r.l), String(r.gf), String(r.ga), String(r.pts)];
    });
    UI.exportStandingsPDF(t.name, rows, ["#","اللاعب","لعب","ف","ت","خ","له","عليه","نقاط"]);
  };
  document.getElementById("export-excel-btn").onclick = () => {
    const rows = DB.computeStandings(t).map(r => {
      const p = DB.getPlayer(r.id);
      return [r.rank, p?p.name:"—", r.played, r.w, r.d, r.l, r.gf, r.ga, r.gd, r.pts];
    });
    UI.exportStandingsExcel(t.name, rows, ["#","اللاعب","لعب","ف","ت","خ","له","عليه","ف.أ","نقاط"]);
  };
  document.getElementById("export-img-btn").onclick = () => UI.exportElementAsImage("standings-capture", t.name + "-standings", t.name);
}

  return { init };
})();

