const ViewPlayer = (function(){
  function init(params){
    const DB = EFTM_DB, UI = EFTM_UI;
    const id = params.get("id");
    const data = id ? DB.computePlayerMuseum(id) : null;
    const host = document.getElementById("player-museum-content");
    if (!data) {
      host.innerHTML = `<div class="empty-state"><span class="icon">${UI.glyphIcon("👤",26)}</span>لاعب غير موجود</div>`;
      return;
    }
    const { player: p, trophies, awards, achievements, rating } = data;
    const rivalry=DB.computeRivalryStats(p.id),beater=rivalry.mostBeatsMe?DB.getPlayer(rivalry.mostBeatsMe.playerId):null,victim=rivalry.mostIBeat?DB.getPlayer(rivalry.mostIBeat.playerId):null;
    const rivalryHTML=`<div class="section-title">الخصم اللدود</div><div class="rivalry-grid"><div><small>أكثر لاعب بيكسبك</small><strong>${beater?UI.escapeHtml(beater.name):"لا توجد مواجهات كافية"}</strong>${rivalry.mostBeatsMe?`<span>${rivalry.mostBeatsMe.winsAgainstMe} انتصار عليه</span>`:""}</div><div><small>أكثر لاعب بتكسبه</small><strong>${victim?UI.escapeHtml(victim.name):"لا توجد مواجهات كافية"}</strong>${rivalry.mostIBeat?`<span>${rivalry.mostIBeat.myWins} انتصار عليه</span>`:""}</div></div>`;
    const xpPct = Math.round(100 * p.xp / DB.xpForLevel(p.level));
    document.querySelector('[data-view="player"] .page-title').textContent = p.name;

    const cardHTML = `
      <div class="pmus-card">
        <div class="pmus-card-top">
          <div class="pmus-rating">
            <div class="pmus-rating-num num">${rating}</div>
            <div class="pmus-rating-lbl">OVR</div>
          </div>
          ${UI.teamMarkSVG(UI.teamVisual(p), 64)}
          <div class="pmus-lvl">
            <div class="pmus-lvl-num num">${p.level}</div>
            <div class="pmus-lvl-lbl">مستوى</div>
          </div>
        </div>
        <div class="pmus-name">${UI.escapeHtml(p.name)}</div>
        <div class="pmus-team">${UI.escapeHtml(UI.teamLabel(p))}</div>
        <div class="pc-level" style="margin-top:10px;"><i style="width:${xpPct}%"></i></div>
        <div class="pmus-stat-row">
          <div class="pmus-stat"><b class="num">${p.career.tournamentsWon}</b><span>بطولات</span></div>
          <div class="pmus-stat"><b class="num">${p.career.goals}</b><span>أهداف</span></div>
          <div class="pmus-stat"><b class="num">${p.career.matchesPlayed}</b><span>مباريات</span></div>
          <div class="pmus-stat"><b class="num">${p.career.wins}</b><span>انتصارات</span></div>
        </div>
      </div>`;

    const trophyHTML = `
      <div class="section-title" style="font-size:16px;">${UI.glyphIcon("🏆",18)} رف الكؤوس <small>${trophies.length}</small></div>
      ${trophies.length ? `<div class="grid grid-2">${trophies.map(tr => `
        <div class="pmus-trophy-card">
          <div class="pmus-trophy-logo">${tr.logo || "كأس"}</div>
          <div class="pmus-trophy-name">${UI.escapeHtml(tr.name)}</div>
          <div class="pmus-trophy-date">${new Date(tr.date).toLocaleDateString("ar-EG")}</div>
        </div>`).join("")}</div>`
        : `<div class="empty-state"><span class="icon">${UI.glyphIcon("🏆",26)}</span>لسه محققش أي بطولة</div>`}`;

    const awardsHTML = `
      <div class="section-title" style="font-size:16px;">${UI.glyphIcon("🎖",18)} الجوائز <small>${awards.length}</small></div>
      ${awards.length ? awards.map(a => `
        <div class="squad-item" style="margin-bottom:8px;">
          <span class="squad-icon-badge">${UI.glyphIcon(a.icon,20)}</span>
          <span class="squad-text"><b>${UI.escapeHtml(a.label)}</b><span>${UI.escapeHtml(a.tournament)} · ${new Date(a.date).toLocaleDateString("ar-EG")}</span></span>
        </div>`).join("")
        : `<div class="empty-state"><span class="icon">${UI.glyphIcon("🎖",26)}</span>لسه محققش أي جائزة</div>`}`;

    const achHTML = `
      <div class="section-title" style="font-size:16px;">${UI.glyphIcon("🏅",18)} الإنجازات <small>${achievements.filter(a=>a.unlocked).length}/${achievements.length}</small></div>
      <div class="grid grid-2">
        ${achievements.map(a => `
          <div class="ach-card ${a.unlocked?'unlocked':'locked'}">
            <div class="ach-icon">${a.icon}</div>
            <div class="ach-name">${UI.escapeHtml(a.name)}</div>
            <div class="ach-desc">${UI.escapeHtml(a.desc)}</div>
          </div>`).join("")}
      </div>`;

    const timeline = DB.computePlayerPerformanceTimeline(p.id);
    const perfHTML = `
      <div class="section-title" style="font-size:16px;">${UI.glyphIcon("📈",18)} منحنى الأداء</div>
      ${timeline.length >= 2
        ? `<div class="card"><canvas id="pmus-perf-chart" height="170"></canvas></div>`
        : `<div class="empty-state"><span class="icon">${UI.glyphIcon("📈",26)}</span>لازم يلعب أكتر من بطولة واحدة عشان يظهر منحنى الأداء</div>`}`;

    host.innerHTML = `
      ${cardHTML}
      <div class="section">${rivalryHTML}</div>
      <div class="section">${trophyHTML}</div>
      <div class="section">${awardsHTML}</div>
      <div class="section">${perfHTML}</div>
      <div class="section">${achHTML}</div>`;

    // Performance chart — win rate line + goals bars per completed
    // tournament in chronological order. Hand-rolled canvas, same approach
    // as the top-scorers chart on the statistics page, so no extra library
    // is pulled in just for this.
    if (timeline.length >= 2) {
      const canvas = document.getElementById("pmus-perf-chart");
      const ctx = canvas.getContext("2d");
      function draw(){
        const dpr = window.devicePixelRatio || 1;
        const w = canvas.clientWidth || (canvas.parentElement && canvas.parentElement.clientWidth) || 300;
        if (w < 20) { requestAnimationFrame(draw); return; }
        const h = 170;
        canvas.width = w*dpr; canvas.height = h*dpr;
        canvas.style.width = w + "px"; canvas.style.height = h + "px";
        ctx.setTransform(1,0,0,1,0,0);
        ctx.scale(dpr,dpr);
        ctx.clearRect(0,0,w,h);
        const styles = getComputedStyle(document.documentElement);
        const pitch = styles.getPropertyValue('--pitch').trim() || '#16E37A';
        const ice = styles.getPropertyValue('--ice').trim() || '#3FA9F5';
        const muted = styles.getPropertyValue('--text-muted').trim() || '#8A96A3';
        const padL = 28, padR = 10, padT = 14, padB = 26;
        const plotW = w - padL - padR, plotH = h - padT - padB;
        const n = timeline.length;
        const stepX = n > 1 ? plotW / (n - 1) : plotW;
        const maxGoals = Math.max(1, ...timeline.map(pt => pt.goals));

        // faint horizontal guide lines + win-rate axis labels (0/50/100%)
        ctx.strokeStyle = "rgba(255,255,255,.06)";
        ctx.fillStyle = muted;
        ctx.font = "9px Manrope";
        ctx.textAlign = "right";
        [0, 50, 100].forEach(pct => {
          const y = padT + plotH - (pct/100) * plotH;
          ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
          ctx.fillText(pct + "%", padL - 4, y + 3);
        });

        // goal bars (secondary metric, muted)
        timeline.forEach((pt, i) => {
          const x = padL + i * stepX;
          const bh = (pt.goals / maxGoals) * plotH * 0.55;
          ctx.fillStyle = "rgba(63,169,245,.28)";
          const bw = Math.min(18, stepX * 0.4);
          ctx.beginPath();
          const bx = x - bw/2, by = padT + plotH - bh;
          ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 3) : ctx.rect(bx, by, bw, bh);
          ctx.fill();
        });

        // win-rate line (primary metric)
        ctx.beginPath();
        timeline.forEach((pt, i) => {
          const x = padL + i * stepX;
          const y = padT + plotH - (pt.winRate/100) * plotH;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = pitch;
        ctx.lineWidth = 2.5;
        ctx.lineJoin = "round"; ctx.lineCap = "round";
        ctx.stroke();
        timeline.forEach((pt, i) => {
          const x = padL + i * stepX;
          const y = padT + plotH - (pt.winRate/100) * plotH;
          ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI*2);
          ctx.fillStyle = pitch; ctx.fill();
        });

        // x-axis tournament labels (only first/last + every other one if crowded)
        ctx.fillStyle = muted;
        ctx.textAlign = "center";
        ctx.font = "9px Manrope";
        const labelEvery = n > 6 ? Math.ceil(n / 6) : 1;
        timeline.forEach((pt, i) => {
          if (i % labelEvery !== 0 && i !== n - 1) return;
          const x = padL + i * stepX;
          const label = pt.name.length > 8 ? pt.name.slice(0,7) + "…" : pt.name;
          ctx.fillText(label, x, h - 8);
        });
      }
      requestAnimationFrame(() => requestAnimationFrame(draw));
      ViewPlayerInternal.currentDraw = draw;
    } else {
      ViewPlayerInternal.currentDraw = null;
    }
  }
  const ViewPlayerInternal = { currentDraw: null };
  window.addEventListener("resize", () => { if (ViewPlayerInternal.currentDraw) ViewPlayerInternal.currentDraw(); });
  return { init };
})();

VIEW_MODULES.player = ViewPlayer;


