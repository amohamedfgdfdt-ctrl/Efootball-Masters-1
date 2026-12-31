const ViewHome = (function(){
  function sparklineSVG(seedNum, colorVar){
    // deterministic decorative trend line seeded from a real stat value
    let h = Math.abs(Math.floor(seedNum * 2654435761) % 1000000) || 1;
    const rand = () => { h = (h * 1103515245 + 12345) % 2147483648; return h / 2147483648; };
    const pts = [];
    let y = 14 + (rand() - 0.5) * 6;
    for (let i = 0; i < 8; i++) {
      y = Math.max(3, Math.min(23, y + (rand() - 0.45) * 9));
      pts.push([i * (100/7), y]);
    }
    const d = pts.map((p,i) => (i===0?"M":"L") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
    return `<svg class="sparkline" viewBox="0 0 100 26" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
      <path d="${d}" fill="none" stroke="${colorVar}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }

  const ICONS = {
    goals: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 5.5 15.5 8l-1.2 4.2H9.7L8.5 8Z" stroke-width="1.4"/></svg>`,
    trophy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 4h8v6a4 4 0 0 1-8 0V4Z"/><path d="M8 5H5a1 1 0 0 0-1 1v1a3 3 0 0 0 3 3"/><path d="M16 5h3a1 1 0 0 1 1 1v1a3 3 0 0 1-3 3"/><path d="M12 14v3"/><path d="M9 20h6"/><path d="M10 17h4v3h-4z"/></svg>`,
    star: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l2.6 5.6 6 .6-4.5 4 1.3 6-5.4-3-5.4 3 1.3-6-4.5-4 6-.6Z"/></svg>`,
    users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 8.2a3.2 3.2 0 1 1 3.2 3.3"/><path d="M15.5 14.2A6.5 6.5 0 0 1 21.5 20"/></svg>`,
    play: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" style="width:15px;height:15px;"><path d="M8 5.5v13l11-6.5Z"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" style="width:15px;height:15px;"><path d="M12 5v14M5 12h14"/></svg>`,
  };

  /* --- Each feed card is a small pure function of the dashboard data ---
     making the home page a *generated* feed instead of a fixed layout: the
     set and order of cards on screen depends on what's actually going on,
     not a template that's identical every visit. */

  function heroCard(dash) {
    if (dash.currentTournament) {
      const ct = dash.currentTournament;
      const pct = ct.matchesTotal ? Math.round((ct.matchesPlayed / ct.matchesTotal) * 100) : 0;
      return `
      <a href="#/tournament?action=resume&id=${ct.id}" class="feed-card feed-hero squad-item">
        <div class="feed-hero-top">
          <span class="feed-hero-badge">${ICONS.trophy}</span>
          <div class="feed-hero-info">
            <div class="feed-hero-label">بطولة جارية</div>
            <div class="feed-hero-title">${EFTM_UI.escapeHtml(ct.name)}</div>
          </div>
          <span class="feed-hero-cta">${ICONS.play} أكمل</span>
        </div>
        <div class="feed-hero-progress"><i style="width:${pct}%"></i></div>
        <div class="feed-hero-sub">${ct.matchesPlayed} من ${ct.matchesTotal} مباراة · ${ct.playerCount} لاعبين</div>
      </a>`;
    }
    return `
      <a href="#/tournament?action=new" class="feed-card feed-hero feed-hero-empty squad-item">
        <div class="feed-hero-top">
          <span class="feed-hero-badge">${ICONS.plus}</span>
          <div class="feed-hero-info">
            <div class="feed-hero-label">مفيش بطولة جارية دلوقتي</div>
            <div class="feed-hero-title">ابدأ بطولة جديدة</div>
          </div>
          <span class="feed-hero-cta">${ICONS.plus} ابدأ</span>
        </div>
      </a>`;
  }

  function statsStrip(dash) {
    return `
      <div class="feed-stats-strip">
        <div class="feed-stat-chip">
          <span class="feed-stat-icon">${ICONS.goals}</span>
          <span class="feed-stat-val num">${dash.totalGoals}</span>
          <span class="feed-stat-label">هدف</span>
        </div>
        <div class="feed-stat-chip">
          <span class="feed-stat-icon">${ICONS.users}</span>
          <span class="feed-stat-val num">${dash.playerCount}</span>
          <span class="feed-stat-label">لاعب</span>
        </div>
        <div class="feed-stat-chip">
          <span class="feed-stat-icon">${ICONS.trophy}</span>
          <span class="feed-stat-val num">${dash.totalMatches}</span>
          <span class="feed-stat-label">مباراة</span>
        </div>
      </div>`;
  }

  function leaderCard(dash) {
    if (!dash.topScorer) return "";
    const player = EFTM_DB.getPlayer(dash.topScorer.id);
    if (!player) return "";
    return `
      <a href="#/player?id=${player.id}" class="feed-card feed-leader squad-item">
        <span class="feed-leader-badge">${ICONS.star}</span>
        <div class="feed-leader-body">
          <div class="feed-leader-label">المتصدر الحالي</div>
          <div class="feed-leader-name">${EFTM_UI.teamBadge(player, 24)}</div>
        </div>
        <div class="feed-leader-stat">
          <div class="feed-leader-num num">${dash.topScorer.goals}</div>
          <div class="feed-leader-unit">هدف</div>
        </div>
      </a>`;
  }

  function milestoneCard() {
    const notifs = EFTM_DB.loadDB().notifications || [];
    const latest = notifs[0];
    if (!latest) return "";
    const ONE_DAY = 24 * 60 * 60 * 1000;
    if (Date.now() - latest.time > ONE_DAY) return "";
    return `
      <div class="feed-card feed-milestone">
        <span class="feed-milestone-icon">${EFTM_UI.glyphIcon(latest.icon, 18)}</span>
        <span class="feed-milestone-text">${EFTM_UI.escapeHtml(latest.text)}</span>
      </div>`;
  }

  function lastMatchCard(dash) {
    if (!dash.lastMatch) return "";
    const home = EFTM_DB.getPlayer(dash.lastMatch.homeId), away = EFTM_DB.getPlayer(dash.lastMatch.awayId);
    if (!home || !away) return "";
    return `
      <div class="feed-card feed-lastmatch">
        <div class="feed-card-head"><h3>آخر نتيجة</h3><a class="link" href="#/tournament?action=resume">كل المباريات ›</a></div>
        <div class="home-lm-row">
          <div class="home-lm-side">${EFTM_UI.teamBadge(home,22)}</div>
          <div class="home-lm-score">${dash.lastMatch.homeGoals} - ${dash.lastMatch.awayGoals}</div>
          <div class="home-lm-side away">${EFTM_UI.teamBadge(away,22)}</div>
        </div>
      </div>`;
  }

  function renderHomeFeed(){
    const DB=EFTM_DB,UI=EFTM_UI,dash=DB.computeHomeDashboard();
    const current=dash.currentTournament?DB.getTournament(dash.currentTournament.id):null;
    document.getElementById("home-live-status").textContent=current?`● ${current.name} جارية الآن`:"لا توجد بطولة نشطة";
    if(!current){document.getElementById("home-feed").innerHTML=`<div class="feed-hero home-empty-hero"><div class="feed-card-head"><h3>ابدأ بطولة أصحابك</h3></div><p>أضف اللاعبين، أنشئ البطولة، ثم سجّل النتائج وتابع الترتيب.</p><a class="btn btn-primary" href="#/tournament?action=new">إنشاء بطولة جديدة</a></div>`;return;}
    const standings=current.type==="cup"?DB.computeGroupStandings(current,0):DB.computeStandings(current);
    const top=standings.slice(0,3),next=current.matches.find(m=>!m.played&&!m.isBye&&m.homeId&&m.awayId);
    const name=id=>{const p=DB.getPlayer(id);return p?UI.escapeHtml(p.name):"—";};
    document.getElementById("home-feed").innerHTML=`<section class="feed-hero home-current-card"><div class="feed-card-head"><h3>${UI.escapeHtml(current.name)}</h3><span class="badge badge-live">بطولة جارية</span></div><div class="home-progress-line"><span>${current.matches.filter(m=>m.played).length} مباراة مكتملة</span><span>${current.matches.filter(m=>!m.isBye).length} إجمالي المباريات</span></div><a class="btn btn-primary" href="#/tournament?id=${current.id}">فتح البطولة</a></section><section class="feed-card home-next-card"><div class="feed-card-head"><h3>المباراة القادمة</h3><span class="page-sub">${next?(next.stage==="knockout"?"دور إقصائي":`الجولة ${next.round}`):"لا توجد مباريات متبقية"}</span></div>${next?`<div class="home-next-match"><span>${name(next.homeId)}</span><b>VS</b><span>${name(next.awayId)}</span></div>`:`<p class="page-sub">تم تسجيل كل مباريات البطولة.</p>`}</section><section class="feed-card home-top-three"><div class="feed-card-head"><h3>أول 3 في الترتيب</h3><a class="link" href="#/leaderboard?id=${current.id}">عرض الترتيب</a></div>${top.length?top.map((r,i)=>{const p=DB.getPlayer(r.id);return `<div class="home-rank-row"><b class="home-rank-number">${i+1}</b>${p?UI.teamBadge(p,24):""}<span>${name(r.id)}</span><strong>${r.pts} نقطة</strong></div>`;}).join(""):`<p class="page-sub">لا توجد نتائج كافية لعرض الترتيب.</p>`}</section>`;
  }

  function init(params){
    renderHomeFeed();
    document.querySelectorAll(".squad-item").forEach(el => el.onclick = () => EFTM_UI.Sound.click());
  }
  return { init };
})();

