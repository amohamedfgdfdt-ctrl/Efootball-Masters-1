const ViewLeaderboard = (function(){
  function init(params){

  const DB = EFTM_DB, UI = EFTM_UI;
  const picker = document.getElementById("picker");
  const allTrn = DB.loadDB().tournaments.slice().sort((a,b)=>b.createdAt-a.createdAt);
  const seasonsList = DB.allSeasons();
  
  let options = [];
  seasonsList.forEach(s => options.push({ value: "season:"+s.id, label: `${UI.escapeHtml(s.name)} (موسم كامل)` }));
  allTrn.forEach(t => options.push({ value: "trn:"+t.id, label: `${t.logo} ${UI.escapeHtml(t.name)} ${t.status==='ongoing'?'●':'✓'}` }));
  
  if (!options.length) {
    document.querySelector(".page").innerHTML += `<div class="empty-state"><span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px"><path d="M4 12h4l2 3h4l2-3h4"/><path d="M5.5 5h13L21 12v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6Z"/></svg></span>لا توجد بطولات بعد. أنشئ بطولتك الأولى من الرئيسية.</div>`;
  } else {
    picker.innerHTML = options.map(o => `<option value="${o.value}">${o.label}</option>`).join("");
    const requestedId = params.get("id");
    if (requestedId) {
      const match = options.find(o => o.value === "trn:"+requestedId);
      if (match) picker.value = match.value;
    }
    picker.onchange = render;
    document.getElementById("board-search").oninput = render;
    render();
  }
  
  function currentRows(){
    const [kind, id] = picker.value.split(":");
    if (kind === "season") {
      const season = DB.getSeason(id);
      const rows = DB.computeSeasonStandings(season);
      return { rows: rows.map((r,i)=>({...r, rank:i+1, played:r.played, w:'-', d:'-', l:'-', gf:r.goals, ga:'-', gd:'-', trend:'same'})), isSeason:true, title: season.name };
    } else {
      const t = DB.getTournament(id);
      return { rows: DB.computeStandings(t), isSeason:false, title: t.name };
    }
  }
  
  function render(){
    const { rows, isSeason, title } = currentRows();
    const q = (document.getElementById("board-search").value || "").trim();
    const filtered = rows.filter(r => {
      const p = DB.getPlayer(r.id);
      if (!p) return false;
      if (!q) return true;
      return p.name.includes(q) || (p.team||"").includes(q);
    });
  
    const thead = document.querySelector("#board-table thead");
    const tbody = document.querySelector("#board-table tbody");
  
    if (isSeason) {
      thead.innerHTML = `<tr><th></th><th>اللاعب</th><th>البطولات</th><th>الألقاب</th><th>أهداف</th><th>نقاط الموسم</th></tr>`;
      tbody.innerHTML = filtered.map((r,i) => {
        const p = DB.getPlayer(r.id);
        const rankClass = i===0?'top1':i===1?'top2':i===2?'top3':'';
        return `<tr>
          <td><span class="rank-badge ${rankClass} num">${i+1}</span></td>
          <td><div class="player-cell">${p?UI.teamBadge(p):'—'}</div></td>
          <td class="num">${r.played}</td>
          <td class="num">${r.titles||0} <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;"><path d="M8 4h8v6a4 4 0 0 1-8 0V4Z"/><path d="M8 5H5a1 1 0 0 0-1 1v1a3 3 0 0 0 3 3"/><path d="M16 5h3a1 1 0 0 1 1 1v1a3 3 0 0 1-3 3"/><path d="M12 14v3"/><path d="M9 20h6"/><path d="M10 17h4v3h-4z"/></svg></td>
          <td class="num">${r.goals}</td>
          <td class="pts-cell">${r.pts}</td>
        </tr>`;
      }).join("") || `<tr><td colspan="6" style="text-align:center;padding:20px;">لا نتائج</td></tr>`;
    } else {
      thead.innerHTML = `<tr><th></th><th>اللاعب</th><th>لعب</th><th>ف</th><th>ت</th><th>خ</th><th>له</th><th>عليه</th><th>ف.أ</th><th>نقاط</th></tr>`;
      tbody.innerHTML = filtered.map(r => {
        const p = DB.getPlayer(r.id);
        const rankClass = r.rank===1?'top1':r.rank===2?'top2':r.rank===3?'top3':'';
        return `<tr>
          <td><span class="rank-badge ${rankClass} num">${r.rank}</span></td>
          <td><div class="player-cell">${p?UI.teamBadge(p):'—'} ${UI.trendIcon(r.trend)}</div></td>
          <td class="num">${r.played}</td><td class="num">${r.w}</td><td class="num">${r.d}</td><td class="num">${r.l}</td>
          <td class="num">${r.gf}</td><td class="num">${r.ga}</td><td class="num">${r.gd>0?'+':''}${r.gd}</td>
          <td class="pts-cell">${r.pts}</td>
        </tr>`;
      }).join("") || `<tr><td colspan="10" style="text-align:center;padding:20px;">لا نتائج</td></tr>`;
    }
  
    document.getElementById("export-pdf").onclick = () => {
      const rowsOut = filtered.map((r,i) => {
        const p = DB.getPlayer(r.id);
        return isSeason ? [String(i+1), p?p.name:"—", String(r.pts)] : [String(r.rank), p?p.name:"—", String(r.pts)];
      });
      UI.exportStandingsPDF(title, rowsOut, isSeason ? ["#","اللاعب","نقاط"] : ["#","اللاعب","نقاط"]);
    };
    document.getElementById("export-excel").onclick = () => {
      const rowsOut = filtered.map((r,i) => {
        const p = DB.getPlayer(r.id);
        return [i+1, p?p.name:"—", r.pts];
      });
      UI.exportStandingsExcel(title, rowsOut, ["#","اللاعب","نقاط"]);
    };
    document.getElementById("export-img").onclick = () => UI.exportElementAsImage("board-capture", title, title);
  }
  
  }
  return { init };
})();

