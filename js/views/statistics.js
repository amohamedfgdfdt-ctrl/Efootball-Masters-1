const ViewStatistics = (function(){
  const ViewStatsInternal = { currentDraw: null };
  window.addEventListener("resize", () => { if (ViewStatsInternal.currentDraw) ViewStatsInternal.currentDraw(); });
  function init(params){

  const DB = EFTM_DB, UI = EFTM_UI;
  function statCard(s){
    return `<div class="stat-card">
      <div class="icon">${s.icon}</div>
      <div class="label">${s.label}</div>
      <div class="value">${UI.escapeHtml(s.value)}</div>
      ${s.sub ? `<div class="sub">${UI.escapeHtml(s.sub)}</div>` : ""}
    </div>`;
  }
  
  let globalStats = [];
  function renderGlobal(){
    globalStats = DB.computeGlobalStatistics();
    paintGlobal(globalStats);
  }
  let activeStatTab="attack";
  function paintGlobal(list){
    const host=document.getElementById("global-stats"),q=(document.getElementById("stats-search").value||"").trim();
    const attack=/هدف|تسجيل|هجوم|أهداف|صانع|تمرير|مساهمة|معدل الأهداف/i,defense=/دفاع|مرمى|نظيف|استقبال|تصدي|أقل أهداف/i;
    const available=list.filter(stat=>{const v=String(stat.value??"").trim();return v&&v!=="—"&&v!=="-"&&!(/^0(?:\.0+)?%?$/.test(v)&&!stat.sub);});
    const selected=available.filter(stat=>activeStatTab==="attack"?attack.test(stat.label):activeStatTab==="defense"?defense.test(stat.label):!attack.test(stat.label)&&!defense.test(stat.label));
    const tabs='<div class="stats-tabs" role="tablist"><button type="button" data-stat-tab="attack" class="'+(activeStatTab==="attack"?"active":"")+'">هجوم</button><button type="button" data-stat-tab="defense" class="'+(activeStatTab==="defense"?"active":"")+'">دفاع</button><button type="button" data-stat-tab="records" class="'+(activeStatTab==="records"?"active":"")+'">أرقام قياسية</button></div>';
    const cards=selected.filter(stat=>!q||stat.label.includes(q));
    host.innerHTML=tabs+(cards.length?'<div class="stats-group-grid">'+cards.map(statCard).join("")+'</div>':'<div class="empty-state stats-empty">لا توجد بيانات في هذا القسم حتى الآن.</div>');
    host.querySelectorAll("[data-stat-tab]").forEach(btn=>btn.onclick=()=>{activeStatTab=btn.dataset.statTab;paintGlobal(globalStats);});
  }
  
  document.getElementById("stats-search").oninput = (e) => {
    const q = e.target.value.trim();
    paintGlobal(!q ? globalStats : globalStats.filter(s => s.label.includes(q)));
  };
  
  renderGlobal();
  
  /* per-tournament stats */
  const trns = DB.loadDB().tournaments;
  if (trns.length) {
    document.getElementById("per-tournament-section").style.display = "block";
    const picker = document.getElementById("trn-picker");
    picker.innerHTML = trns.map(t => `<option value="${t.id}">${t.logo} ${UI.escapeHtml(t.name)}</option>`).join("");
    const paintTrn = () => {
      const t = DB.getTournament(picker.value);
      document.getElementById("trn-stats").innerHTML = DB.computeTournamentStatistics(t).map(statCard).join("");
    };
    picker.onchange = paintTrn;
    paintTrn();
  }
  
  /* top scorers chart (lightweight canvas bar chart, no external lib) */
  const players = DB.allPlayers().slice().sort((a,b)=>b.career.goals - a.career.goals).slice(0,8).filter(p=>p.career.goals>0);
  if (players.length) {
    document.getElementById("chart-section").style.display = "block";
    const canvas = document.getElementById("scorers-chart");
    const ctx = canvas.getContext("2d");
    function draw(){
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth || (canvas.parentElement && canvas.parentElement.clientWidth) || 300;
      if (w < 20) { requestAnimationFrame(draw); return; } // not laid out yet — try again next frame
      const h = 180;
      canvas.width = w*dpr; canvas.height = h*dpr;
      canvas.style.width = w + "px"; canvas.style.height = h + "px";
      ctx.setTransform(1,0,0,1,0,0);
      ctx.scale(dpr,dpr);
      ctx.clearRect(0,0,w,h);
      const max = Math.max(...players.map(p=>p.career.goals));
      const barW = Math.max(6, (w - 20) / players.length - 10);
      const styles = getComputedStyle(document.documentElement);
      ctx.fillStyle = styles.getPropertyValue('--text-muted').trim() || '#8A96A3';
      ctx.font = "11px Manrope";
      players.forEach((p,i)=>{
        const bh = Math.max(4, (p.career.goals/max) * (h-40));
        const x = 10 + i*(barW+10);
        const y = h - 24 - bh;
        const grad = ctx.createLinearGradient(0,y,0,y+bh);
        grad.addColorStop(0, styles.getPropertyValue('--pitch').trim() || '#16E37A');
        grad.addColorStop(1, styles.getPropertyValue('--pitch-dim').trim() || '#0E9857');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x,y,barW,bh,4) : ctx.rect(x,y,barW,bh);
        ctx.fill();
        ctx.fillStyle = styles.getPropertyValue('--text').trim() || '#fff';
        ctx.textAlign = "center";
        ctx.fillText(p.career.goals, x+barW/2, y-6);
        ctx.fillStyle = styles.getPropertyValue('--text-muted').trim() || '#8A96A3';
        const label = p.name.length>7?p.name.slice(0,6)+'…':p.name;
        ctx.font = "10px Manrope";
        ctx.fillText(label, x+barW/2, h-8);
        ctx.font = "11px Manrope";
      });
    }
    requestAnimationFrame(() => requestAnimationFrame(draw));
    ViewStatsInternal.currentDraw = draw;
  }
  
  }
  return { init };
})();

