const ViewHistory = (function(){
  function init(params){

  const DB = EFTM_DB, UI = EFTM_UI;
  const searchBox = document.getElementById("hist-search");
  const filterType = document.getElementById("filter-type");
  
  function render(){
    const q = (searchBox.value || "").trim();
    const type = filterType.value;
  
    const seasons = DB.allSeasons().filter(s => s.status === "completed" && (!q || s.name.includes(q)));
    document.getElementById("seasons-list").innerHTML = seasons.length ? seasons.map(s => {
      const champ = s.champion ? DB.getPlayer(s.champion) : null;
      return `<a href="#/leaderboard?id=${s.tournamentIds[0]}" class="squad-item" style="margin-bottom:8px;">
        ${UI.badgeHTML("👑", {primary:"#241300",secondary:"#C9861F",accent:"#F4B942"})}
        <span class="squad-text"><b>${UI.escapeHtml(s.name)}</b><span>البطل: ${champ ? UI.escapeHtml(champ.name) : '—'} · ${DB.seasonTournaments(s).length} بطولات</span></span>
        <span class="squad-arrow">‹</span>
      </a>`;
    }).join("") : `<div class="empty-state"><span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px"><path d="M4 12h4l2 3h4l2-3h4"/><path d="M5.5 5h13L21 12v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6Z"/></svg></span>لا توجد مواسم مكتملة بعد</div>`;
  
    const trns = DB.completedTournaments().filter(t => (!q || t.name.includes(q)) && (type === "all" || t.type === type));
    document.getElementById("trn-list").innerHTML = trns.length ? trns.map(t => {
      const champ = t.awards ? DB.getPlayer(t.awards.champion) : null;
      const date = new Date(t.completedAt).toLocaleDateString("ar-EG");
      return `<a href="#/leaderboard?id=${t.id}" class="squad-item" style="margin-bottom:8px;">
        ${UI.tournamentBadge(t)}
        <span class="squad-text"><b>${UI.escapeHtml(t.name)}</b><span>${UI.glyphIcon("🏆",13)} ${champ ? UI.escapeHtml(champ.name) : '—'} · ${date}</span></span>
        <span class="squad-arrow">‹</span>
      </a>`;
    }).join("") : `<div class="empty-state"><span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px"><path d="M4 12h4l2 3h4l2-3h4"/><path d="M5.5 5h13L21 12v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6Z"/></svg></span>لا توجد بطولات مكتملة بعد</div>`;
  }
  
  searchBox.oninput = render;
  filterType.onchange = render;
  render();
  
  }
  return { init };
})();

