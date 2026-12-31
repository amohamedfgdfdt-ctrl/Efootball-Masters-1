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

  function brandBanner(){
    return `<section class="home-brand-banner" aria-label="Efootball Masters">
      <div class="home-brand-lockup">
        <img src="./assets/brand-mark.svg" alt="" width="92" height="92">
        <span class="home-brand-divider"></span>
        <div class="home-brand-copy"><strong>Efootball <em>Masters</em></strong><small>بطولات احترافية .. منافسة أقوى .. متعة أكبر</small></div>
      </div>
      <div class="home-brand-ball" aria-hidden="true"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="47"/><path d="m60 13 18 17-7 23H49l-7-23ZM18 37l24-7M102 37 78 30M13 67l26-14 20 18-8 25-24 4M107 67 81 53 71 77l8 23 24 4M42 107l17-11 20 11"/></svg></div>
    </section>`;
  }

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
    const feed=document.getElementById("home-feed");
    if(!current){
      feed.innerHTML=`
        <div class="home-dashboard">
          ${brandBanner()}
          <header class="home-dashboard-heading">
            <div class="home-heading-copy"><span class="home-eyebrow">EFOOTBALL MASTERS / CONTROL CENTER</span><h1>لوحة البطولات</h1><p>كل بطولاتك ونتائج أصحابك في مكان واحد.</p></div>
            <span class="home-status-chip" id="home-live-status"><i></i> لا توجد بطولة نشطة</span>
          </header>
          <section class="home-empty-panel" aria-labelledby="home-empty-title">
            <div class="home-empty-content"><span class="home-panel-kicker">ابدأ من هنا</span><h2 id="home-empty-title">أنشئ بطولتك الأولى</h2><p>أضف اللاعبين، اختر نظام البطولة، وابدأ تسجيل النتائج ومتابعة الترتيب تلقائيًا.</p><a class="btn btn-primary home-create-btn" href="#/tournament?action=new"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>إنشاء بطولة جديدة</a></div>
            <div class="home-panel-art" aria-hidden="true"><div class="home-art-ring"></div><svg viewBox="0 0 120 120"><path d="M38 19h44v30a22 22 0 0 1-44 0V19Z"/><path d="M38 26H23v13a18 18 0 0 0 18 18M82 26h15v13a18 18 0 0 1-18 18M60 71v17M43 103h34M48 88h24v15H48Z"/></svg><span>YOUR NEXT<br>CHAMPION</span></div>
          </section>
          <section class="home-section-block" aria-labelledby="home-shortcuts-title">
            <div class="home-section-heading"><div><span class="home-eyebrow">QUICK ACCESS</span><h2 id="home-shortcuts-title">اختصارات سريعة</h2></div><span>ابدأ بخطوة واحدة</span></div>
            <div class="home-shortcut-grid">
              <a class="home-shortcut-card" href="#/tournament?action=new"><span class="home-shortcut-icon"><svg viewBox="0 0 24 24"><path d="M8 4h8v6a4 4 0 0 1-8 0V4ZM8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3M12 14v3M9 20h6M10 17h4v3h-4Z"/></svg></span><span><b>البطولات</b><small>إنشاء وإدارة بطولة</small></span><i>←</i></a>
              <a class="home-shortcut-card" href="#/player"><span class="home-shortcut-icon"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></span><span><b>اللاعبون</b><small>إدارة قائمة اللاعبين</small></span><i>←</i></a>
              <a class="home-shortcut-card" href="#/history"><span class="home-shortcut-icon"><svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg></span><span><b>سجل البطولات</b><small>العودة للنتائج السابقة</small></span><i>←</i></a>
              <a class="home-shortcut-card" href="#/halloffame"><span class="home-shortcut-icon"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="5"/><path d="m8.5 12.5-1.5 7L12 17l5 2.5-1.5-7"/></svg></span><span><b>قاعة المشاهير</b><small>الأبطال والإنجازات</small></span><i>←</i></a>
            </div>
          </section>
        </div>`;
      const status=document.getElementById("home-live-status");
      if(status)status.textContent="لا توجد بطولة نشطة";
      return;
    }
    const standings=current.type==="cup"?DB.computeGroupStandings(current,0):DB.computeStandings(current);
    const top=standings.slice(0,3),next=current.matches.find(m=>!m.played&&!m.isBye&&m.homeId&&m.awayId);
    const name=id=>{const p=DB.getPlayer(id);return p?UI.escapeHtml(p.name):"—";};
    feed.innerHTML=`
      <div class="home-dashboard">
          ${brandBanner()}
        <header class="home-dashboard-heading"><div class="home-heading-copy"><span class="home-eyebrow">EFOOTBALL MASTERS / CONTROL CENTER</span><h1>لوحة البطولات</h1><p>تابع تقدم بطولتك من مكان واحد.</p></div><span class="home-status-chip is-live" id="home-live-status"><i></i> بطولة جارية</span></header>
        <section class="home-current-panel"><div><span class="home-panel-kicker">البطولة الحالية</span><h2>${UI.escapeHtml(current.name)}</h2><p>${current.matches.filter(m=>m.played).length} مباراة مكتملة من ${current.matches.filter(m=>!m.isBye).length}</p></div><a class="btn btn-primary" href="#/tournament?id=${current.id}">فتح البطولة</a></section>
        <section class="home-live-grid">
          <article class="home-info-card"><span>المباراة القادمة</span>${next?`<b>${name(next.homeId)} <em>VS</em> ${name(next.awayId)}</b><small>${next.stage==="knockout"?"دور إقصائي":`الجولة ${next.round}`}</small>`:`<b>لا توجد مباريات متبقية</b>`}</article>
          <article class="home-info-card"><span>أفضل 3 في الترتيب</span>${top.length?top.map((r,i)=>`<b>${i+1}. ${name(r.id)} <small>${r.pts} نقطة</small></b>`).join(""):`<b>لم تسجل نتائج بعد</b>`}</article>
        </section>
      </div>`;
    const status=document.getElementById("home-live-status");
    if(status)status.textContent=current.name+" — بطولة جارية";
  }

  function init(params){
    renderHomeFeed();
    document.querySelectorAll(".squad-item").forEach(el => el.onclick = () => EFTM_UI.Sound.click());
  }
  return { init };
})();

