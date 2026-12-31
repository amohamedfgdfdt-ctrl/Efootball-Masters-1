const ViewHallOfFame = (function(){
  function init(params){

  const DB = EFTM_DB, UI = EFTM_UI;
  const { champions, rankings } = DB.hallOfFameData();
  
  /* -------------------- head-to-head comparison -------------------- */
  const allPl = DB.allPlayers();
  const p1Select = document.getElementById("h2h-player1");
  const p2Select = document.getElementById("h2h-player2");
  if (allPl.length >= 2) {
    const opts = allPl.map(p => `<option value="${p.id}">${UI.escapeHtml(p.name)}</option>`).join("");
    p1Select.innerHTML = opts;
    p2Select.innerHTML = opts;
    p2Select.selectedIndex = 1;
  } else {
    document.getElementById("h2h-compare-btn").disabled = true;
    document.getElementById("h2h-result").innerHTML = `<div class="empty-state"><span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px"><path d="M4 12h4l2 3h4l2-3h4"/><path d="M5.5 5h13L21 12v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6Z"/></svg></span>محتاج لاعبين اثنين على الأقل للمقارنة</div>`;
  }
  
  document.getElementById("h2h-compare-btn").onclick = () => {
    const id1 = p1Select.value, id2 = p2Select.value;
    const resultHost = document.getElementById("h2h-result");
    if (!id1 || !id2) return;
    if (id1 === id2) { UI.toast("اختر لاعبين مختلفين", "⚠️"); return; }
    UI.Sound.click();

    const p1 = DB.getPlayer(id1), p2 = DB.getPlayer(id2);
    if (!p1 || !p2) return;

    // Stat radar — compares general career shape, so it renders even for
    // two players who've never actually faced each other.
    const rating1 = DB.computePlayerCardRating(p1), rating2 = DB.computePlayerCardRating(p2);
    const winRate1 = p1.career.matchesPlayed ? p1.career.wins / p1.career.matchesPlayed : 0;
    const winRate2 = p2.career.matchesPlayed ? p2.career.wins / p2.career.matchesPlayed : 0;
    const gpm1 = p1.career.matchesPlayed ? p1.career.goals / p1.career.matchesPlayed : 0;
    const gpm2 = p2.career.matchesPlayed ? p2.career.goals / p2.career.matchesPlayed : 0;
    const radarLabels = ["التقييم", "معدل الفوز", "أهداف/مباراة", "المستوى", "بطولات"];
    const radarA = [(rating1-45)/54, winRate1, Math.min(gpm1,3)/3, Math.min(p1.level,20)/20, Math.min(p1.career.tournamentsWon,5)/5];
    const radarB = [(rating2-45)/54, winRate2, Math.min(gpm2,3)/3, Math.min(p2.level,20)/20, Math.min(p2.career.tournamentsWon,5)/5];
    const radarHTML = `
      <div class="card h2h-radar-card">
        <div class="section-title" style="font-size:14px;">${UI.glyphIcon("📊",16)} مقارنة عامة</div>
        ${UI.radarChartSVG(radarLabels, radarA, radarB, "var(--pitch)", "var(--ice)")}
        <div class="h2h-radar-legend">
          <span><i style="background:var(--pitch);"></i>${UI.escapeHtml(p1.name)}</span>
          <span><i style="background:var(--ice);"></i>${UI.escapeHtml(p2.name)}</span>
        </div>
      </div>`;

    const { meetings, summary } = DB.computeHeadToHead(id1, id2);

    if (!meetings.length) {
      resultHost.innerHTML = radarHTML + `<div class="empty-state"><span class="icon">${UI.glyphIcon("🤝",26)}</span>${UI.escapeHtml(p1.name)} و${UI.escapeHtml(p2.name)} لسه ما لعبوش ضد بعض</div>`;
      return;
    }

    resultHost.innerHTML = radarHTML + `
      <div class="h2h-summary">
        <div class="h2h-side">
          <span class="name">${UI.teamBadge(p1,20)}</span>
          <span class="wins">${summary.p1Wins}</span>
          <span class="wins-label">فوز</span>
        </div>
        <div class="h2h-center">
          <span>تعادل</span>
          <span class="draws">${summary.draws}</span>
          <span>${summary.totalMeetings} مواجهة</span>
        </div>
        <div class="h2h-side">
          <span class="name">${UI.teamBadge(p2,20)}</span>
          <span class="wins">${summary.p2Wins}</span>
          <span class="wins-label">فوز</span>
        </div>
      </div>
      <div class="h2h-goals-row">
        <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" style="width:15px;height:15px"><circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10Z"/><path d="M12 7V4M16 10l3-1M15.5 14.5l2 2.5M8.5 14.5l-2 2.5M8 10l-3-1"/></svg> ${summary.p1Goals} هدف</span>
        <span>مجموع الأهداف</span>
        <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" style="width:15px;height:15px"><circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10Z"/><path d="M12 7V4M16 10l3-1M15.5 14.5l2 2.5M8.5 14.5l-2 2.5M8 10l-3-1"/></svg> ${summary.p2Goals} هدف</span>
      </div>
      <div class="h2h-match-list">
        ${meetings.map(m => {
          const p1cls = m.winnerId === p1.id ? 'win' : (m.winnerId === p2.id ? 'loss' : '');
          const p2cls = m.winnerId === p2.id ? 'win' : (m.winnerId === p1.id ? 'loss' : '');
          return `<div class="h2h-match-row">
            <span class="m-tournament">${m.tournamentLogo} ${UI.escapeHtml(m.tournamentName)}</span>
            <span class="m-score"><span class="${p1cls}">${m.p1Goals}</span> - <span class="${p2cls}">${m.p2Goals}</span>${m.decidedByPenalty ? ' '+UI.glyphIcon('🎯',11) : ''}</span>
          </div>`;
        }).join("")}
      </div>`;
  };
  
  document.getElementById("rankings-card").innerHTML = rankings.length ? `
    <div class="table-scroll">
    <table class="standings-table">
      <thead><tr><th></th><th>اللاعب</th><th><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;"><path d="M8 4h8v6a4 4 0 0 1-8 0V4Z"/><path d="M8 5H5a1 1 0 0 0-1 1v1a3 3 0 0 0 3 3"/><path d="M16 5h3a1 1 0 0 1 1 1v1a3 3 0 0 1-3 3"/><path d="M12 14v3"/><path d="M9 20h6"/><path d="M10 17h4v3h-4z"/></svg> ألقاب</th><th><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" style="width:15px;height:15px"><circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10Z"/><path d="M12 7V4M16 10l3-1M15.5 14.5l2 2.5M8.5 14.5l-2 2.5M8 10l-3-1"/></svg> أهداف</th><th><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;"><path d="M12 3l2.5 6.2L21 10l-5 4.3L17.5 21 12 17.3 6.5 21 8 14.3 3 10l6.5-.8Z"/></svg> مستوى</th></tr></thead>
      <tbody>
        ${rankings.slice(0,15).map((p,i)=>{
          const rankClass = i===0?'top1':i===1?'top2':i===2?'top3':'';
          return `<tr class="clickable-row" data-pid="${p.id}" style="cursor:pointer;">
            <td><span class="rank-badge ${rankClass} num">${i+1}</span></td>
            <td><div class="player-cell">${UI.teamBadge(p)}</div></td>
            <td class="num">${p.career.tournamentsWon}</td>
            <td class="num">${p.career.goals}</td>
            <td class="num">${p.level}</td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>
    </div>` : `<div class="empty-state"><span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px"><path d="M4 12h4l2 3h4l2-3h4"/><path d="M5.5 5h13L21 12v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6Z"/></svg></span>لا يوجد لاعبون بعد</div>`;
  document.querySelectorAll("#rankings-card .clickable-row").forEach(row => {
    row.onclick = () => navigate("player", { id: row.dataset.pid });
  });
  
  document.getElementById("trn-champs").innerHTML = champions.length ? champions.map(c => {
    const p = DB.getPlayer(c.playerId);
    const date = new Date(c.date).toLocaleDateString("ar-EG");
    return `<div class="squad-item" style="margin-bottom:8px;">
      ${UI.badgeHTML(c.logo, (DB.LEAGUES.find(l=>l.id===c.leagueId) || DB.CUPS.find(x=>x.id===c.leagueId) || {colors:DB.DEFAULT_THEME}).colors)}
      <span class="squad-text"><b>${UI.escapeHtml(c.tournament)}</b><span>${p ? UI.teamBadge(p) : '—'} · ${date}</span></span>
    </div>`;
  }).join("") : `<div class="empty-state"><span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px"><path d="M4 12h4l2 3h4l2-3h4"/><path d="M5.5 5h13L21 12v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6Z"/></svg></span>لا توجد بطولات مكتملة بعد</div>`;
  
  const unlockedCount = {};
  DB.allPlayers().forEach(p => p.career.achievements.forEach(id => unlockedCount[id] = (unlockedCount[id]||0)+1));
  document.getElementById("achievements-grid").innerHTML = DB.ACHIEVEMENTS.map(a => `
    <div class="stat-card">
      <div class="icon">${a.icon}</div>
      <div class="label">${a.name}</div>
      <div class="sub">${a.desc}</div>
      <div class="value" style="font-size:14px;color:var(--pitch);">${unlockedCount[a.id] || 0} لاعب حققه</div>
    </div>`).join("");
  
  }
  return { init };
})();


/* ============================================================================
   BOOTSTRAP
   ============================================================================ */
VIEW_MODULES.home = ViewHome;
VIEW_MODULES.tournament = ViewTournament;
VIEW_MODULES.leaderboard = ViewLeaderboard;
VIEW_MODULES.statistics = ViewStatistics;
VIEW_MODULES.history = ViewHistory;
VIEW_MODULES.settings = ViewSettings;
VIEW_MODULES.halloffame = ViewHallOfFame;
