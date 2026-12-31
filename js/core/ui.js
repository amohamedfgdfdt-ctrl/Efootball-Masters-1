/* ============================================================================
   2) SHARED UI ENGINE (script.js) — sound, effects, celebration, exports
   ============================================================================ */
/* ============================================================================
   eFootball Tournament Master — script.js
   Shared UI engine used by every page: theming, sound, visual effects,
   toasts/notifications, navigation helpers and export utilities.
   ============================================================================ */

(function () {
  const DB = window.EFTM_DB;

  /* ---------------------------------------------------------------------
     Root path resolver — works whether page is at / or /pages/
  --------------------------------------------------------------------- */
  const ROOT = location.pathname.includes("/pages/") ? "../" : "./";
  window.EFTM_ROOT = ROOT;

  /* ---------------------------------------------------------------------
     Theme (dark / light) + league color theming
  --------------------------------------------------------------------- */
  function applySavedTheme() {
    const db = DB.loadDB();
    if (db.settings.theme !== "dark") {
      db.settings.theme = "dark";
      DB.saveDB();
    }
    document.documentElement.setAttribute("data-mode", "dark");
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.content = "#090B0E";
  }

  function toggleTheme() {
    applySavedTheme();
    return "dark";
  }

  function applyLeagueTheme(leagueId) {
    const found = DB.LEAGUES.find(l => l.id === leagueId) || DB.CUPS.find(c => c.id === leagueId);
    const colors = found ? found.colors : DB.DEFAULT_THEME;
    const root = document.documentElement.style;
    root.setProperty("--league-primary", colors.primary);
    root.setProperty("--league-secondary", colors.secondary);
    root.setProperty("--league-accent", colors.accent);
  }

  /* ---------------------------------------------------------------------
     Sound engine — synthesized via WebAudio (no external files needed)
  --------------------------------------------------------------------- */
  let actx = null;
  function ac() {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    return actx;
  }
  function soundEnabled() {
    return DB.loadDB().settings.sound !== false;
  }
  function tone(freq, start, dur, type, gain) {
    if (!soundEnabled()) return;
    try {
      const ctx = ac();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.value = freq;
      g.gain.value = 0;
      osc.connect(g); g.connect(ctx.destination);
      const t0 = ctx.currentTime + start;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(gain || 0.15, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.start(t0); osc.stop(t0 + dur + 0.05);
    } catch (e) { /* audio blocked until user gesture — silently ignore */ }
  }
  const Sound = {
    click: () => tone(520, 0, 0.08, "triangle", 0.08),
    whistle: () => { tone(1400, 0, 0.18, "square", 0.06); tone(1800, 0.18, 0.12, "square", 0.05); },
    goal: () => { [660, 880, 1100, 1320].forEach((f, i) => tone(f, i * 0.08, 0.25, "triangle", 0.12)); },
    fanfare: () => {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.15, 0.4, "sawtooth", 0.09));
      setTimeout(() => [784, 1047, 1319].forEach((f, i) => tone(f, i * 0.1, 0.5, "triangle", 0.1)), 650);
    },
    levelUp: () => [440, 554, 660, 880].forEach((f, i) => tone(f, i * 0.06, 0.2, "sine", 0.1)),
    error: () => tone(160, 0, 0.25, "sawtooth", 0.08),
  };

  /* ---------------------------------------------------------------------
     Small inline SVG icon set — used to replace common emoji glyphs
     (toasts, action buttons) with crisp, theme-colored vector icons.
  --------------------------------------------------------------------- */
  const GLYPH_ICONS = {
    "🔮": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10.5" r="7"/><path d="M6.5 20h11"/><path d="M9 20a5 5 0 0 1 6 0"/><path d="M9.5 8.2l1.3 1.3 3.2-3.2" stroke-width="1.4"/></svg>`,
    "⬆": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>`,
    "⬇": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>`,
    "★": `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 3l2.5 6.2L21 10l-5 4.3L17.5 21 12 17.3 6.5 21 8 14.3 3 10l6.5-.8Z"/></svg>`,
    "🏁": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3v18"/><path d="M5 4h6l-1 3 1 3H5"/><path d="M11 4h6l-1 3 1 3h-6"/></svg>`,
    "🔁": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M21 6H8a4 4 0 0 0-4 4v1"/><path d="M7 22l-4-4 4-4"/><path d="M3 18h13a4 4 0 0 0 4-4v-1"/></svg>`,
    "➡": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
    "⚔": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l7 7M3 3l1 4-4-1Z"/><path d="M10 10 3 17l1 4 4-1 7-7"/><path d="M21 3l-7 7M21 3l-1 4 4-1Z"/><path d="M14 10l7 7-1 4-4-1-7-7"/></svg>`,
    "✅": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9 18 20 6"/></svg>`,
    "⚠️": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 22 20H2Z"/><path d="M12 9.5v5"/><circle cx="12" cy="17.3" r=".9" fill="currentColor" stroke="none"/></svg>`,
    "🔔": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 6-2.5 7-2.5 7h17S18 14 18 8Z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>`,
    "🗑": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M10 11v6M14 11v6"/></svg>`,
    "➕": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
    "🏆": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v6a4 4 0 0 1-8 0V4Z"/><path d="M8 5H5a1 1 0 0 0-1 1v1a3 3 0 0 0 3 3"/><path d="M16 5h3a1 1 0 0 1 1 1v1a3 3 0 0 1-3 3"/><path d="M12 14v3"/><path d="M9 20h6"/><path d="M10 17h4v3h-4z"/></svg>`,
    "🎲": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.1" fill="currentColor" stroke="none"/><circle cx="15" cy="9" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="9" cy="15" r="1.1" fill="currentColor" stroke="none"/><circle cx="15" cy="15" r="1.1" fill="currentColor" stroke="none"/></svg>`,
    "🔍": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
    "🗓": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>`,
    "📅": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>`,
    "✕": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
    "🎉": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20 14 10"/><path d="M13 3l1.5 2.5L17 4l-.5 3L20 8l-3 1 1 3-3-1-1 3-1.5-2.5L10 12l.5-3L8 8l3-1z"/></svg>`,
    "✏️": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    "🎯": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/></svg>`,
    "💾": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11l3 3v13H5Z"/><path d="M8 4v5h7V4"/><path d="M8 14h8v6H8Z"/></svg>`,
  };
  function glyphIcon(ch, sizePx) {
    const svg = GLYPH_ICONS[ch];
    if (!svg) return `<svg viewBox="0 0 24 24" width="${sizePx||16}" height="${sizePx||16}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M7 12h10"/></svg>`;
    const size = sizePx || 16;
    return svg.replace("<svg ", `<svg style="width:${size}px;height:${size}px;display:inline-block;vertical-align:-3px" `);
  }

  /* ---------------------------------------------------------------------
     Toasts / notifications
  --------------------------------------------------------------------- */
  function ensureToastHost() {
    let host = document.getElementById("eftm-toast-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "eftm-toast-host";
      host.className = "eftm-toast-host";
      document.body.appendChild(host);
    }
    return host;
  }
  function toast(text, icon) {
    const host = ensureToastHost();
    const el = document.createElement("div");
    el.className = "eftm-toast";
    el.innerHTML = `<span class="eftm-toast-icon">${glyphIcon(icon || "🔔", 18)}</span><span>${escapeHtml(text)}</span>`;
    host.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    Sound.click();
    setTimeout(() => {
      el.classList.remove("show");
      setTimeout(() => el.remove(), 350);
    }, 3600);
  }

  /* ---------------------------------------------------------------------
     Visual effects: confetti + fireworks canvas overlay + rotating trophy
  --------------------------------------------------------------------- */
  function effectsEnabled() { return DB.loadDB().settings.effects !== false; }

  function launchConfetti(durationMs) {
    if (!effectsEnabled()) return;
    const canvas = getOrCreateFXCanvas();
    const ctx = canvas.getContext("2d");
    const colors = ["#16E37A", "#F4B942", "#4FD6FF", "#FF3B4E", "#FFFFFF"];
    const pieces = Array.from({ length: 140 }, () => ({
      x: Math.random() * canvas.width, y: -20 - Math.random() * canvas.height,
      w: 6 + Math.random() * 6, h: 8 + Math.random() * 10,
      speed: 2 + Math.random() * 3, drift: (Math.random() - 0.5) * 2,
      rot: Math.random() * 360, rotSpeed: (Math.random() - 0.5) * 10,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    const end = Date.now() + (durationMs || 3500);
    (function frame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach(p => {
        p.y += p.speed; p.x += p.drift; p.rot += p.rotSpeed;
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (Date.now() < end) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    })();
  }

  function launchFireworks(durationMs) {
    if (!effectsEnabled()) return;
    const canvas = getOrCreateFXCanvas();
    const ctx = canvas.getContext("2d");
    const colors = ["#16E37A", "#F4B942", "#4FD6FF", "#FF3B4E", "#FFFFFF", "#B400E0"];
    let particles = [];
    function burst(x, y) {
      const n = 46;
      const color = colors[Math.floor(Math.random() * colors.length)];
      for (let i = 0; i < n; i++) {
        const angle = (Math.PI * 2 * i) / n;
        const speed = 2 + Math.random() * 3.5;
        particles.push({
          x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          life: 60 + Math.random() * 20, color, size: 2 + Math.random() * 2,
        });
      }
    }
    const end = Date.now() + (durationMs || 4000);
    let lastBurst = 0;
    (function frame(ts) {
      if (!lastBurst || ts - lastBurst > 550) {
        lastBurst = ts;
        burst(canvas.width * (0.2 + Math.random() * 0.6), canvas.height * (0.15 + Math.random() * 0.35));
      }
      ctx.fillStyle = "rgba(6,9,15,0.18)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.03; p.life -= 1;
        ctx.globalAlpha = Math.max(p.life / 80, 0);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      particles = particles.filter(p => p.life > 0);
      if (Date.now() < end) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    })(0);
  }

  function getOrCreateFXCanvas() {
    let c = document.getElementById("eftm-fx-canvas");
    if (!c) {
      c = document.createElement("canvas");
      c.id = "eftm-fx-canvas";
      c.className = "eftm-fx-canvas";
      document.body.appendChild(c);
    }
    c.width = window.innerWidth; c.height = window.innerHeight;
    return c;
  }
  window.addEventListener("resize", () => {
    const c = document.getElementById("eftm-fx-canvas");
    if (c) { c.width = window.innerWidth; c.height = window.innerHeight; }
  });

  /* ---------------------------------------------------------------------
     Celebration ceremony modal — trophy, fireworks, confetti, fanfare
  --------------------------------------------------------------------- */
  function showCelebration(tournament) {
    const champ = DB.getPlayer(tournament.awards.champion);
    const runner = DB.getPlayer(tournament.awards.runnerUp);
    const third = DB.getPlayer(tournament.awards.third);
    const topScorer = DB.getPlayer(tournament.awards.topScorer);
    const bestDef = DB.getPlayer(tournament.awards.bestDefense);
    const bestGK = DB.getPlayer(tournament.awards.bestGK);
    const fiveStar = tournament.awards.fiveStarKing ? DB.getPlayer(tournament.awards.fiveStarKing) : null;

    // Season highlights recap — a new closing stage, computed fresh from
    // the tournament's own match history (no new data stored anywhere).
    const playedMatches = tournament.matches.filter(m => m.played);
    const totalGoals = playedMatches.reduce((s,m) => s + (m.homeGoals||0) + (m.awayGoals||0), 0);
    let biggestWin = null;
    playedMatches.forEach(m => {
      const diff = Math.abs((m.homeGoals||0) - (m.awayGoals||0));
      if (diff > 0 && (!biggestWin || diff > biggestWin.diff)) biggestWin = { diff, m };
    });
    let biggestWinHTML = "—";
    if (biggestWin) {
      const hp = DB.getPlayer(biggestWin.m.homeId), ap = DB.getPlayer(biggestWin.m.awayId);
      if (hp && ap) {
        const hWon = biggestWin.m.homeGoals > biggestWin.m.awayGoals;
        biggestWinHTML = `${escapeHtml(hWon ? hp.name : ap.name)} <span class="cel-hl-score">${biggestWin.m.homeGoals}-${biggestWin.m.awayGoals}</span> ${escapeHtml(hWon ? ap.name : hp.name)}`;
      }
    }

    const overlay = document.createElement("div");
    overlay.className = "eftm-celebration cel-cinematic";
    overlay.innerHTML = `
      <div class="cel-flash" id="cel-flash"></div>
      <div class="cel-stars"></div>
      <div class="cel-content">
        <div class="cel-trophy" id="cel-trophy-stage">${glyphIcon("🏆",64)}</div>
        <div class="cel-reveal" id="cel-name-stage">
          <div class="cel-title">البطل</div>
          <div class="cel-champion">${champ ? teamBadge(champ, 34) : escapeHtml("—")}</div>
        </div>
        <div class="cel-reveal" id="cel-rest-stage">
          <div class="cel-podium">
            <div class="cel-pod pod-2"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="width:26px;height:26px"><circle cx="12" cy="12" r="8"/><text x="12" y="16" font-size="10" font-weight="800" text-anchor="middle" fill="currentColor" stroke="none">2</text></svg><span>${escapeHtml(runner ? runner.name : "—")}</span></div>
            <div class="cel-pod pod-1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="width:30px;height:30px"><circle cx="12" cy="12" r="8"/><text x="12" y="16" font-size="10" font-weight="800" text-anchor="middle" fill="currentColor" stroke="none">1</text></svg><span>${escapeHtml(champ ? champ.name : "—")}</span></div>
            <div class="cel-pod pod-3"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="width:24px;height:24px"><circle cx="12" cy="12" r="8"/><text x="12" y="16" font-size="10" font-weight="800" text-anchor="middle" fill="currentColor" stroke="none">3</text></svg><span>${escapeHtml(third ? third.name : "—")}</span></div>
          </div>
          <div class="cel-awards">
            <div class="cel-award">${glyphIcon("⚽",20)}<span>هداف البطولة</span><b>${escapeHtml(topScorer ? topScorer.name : "—")}</b></div>
            <div class="cel-award">${glyphIcon("🛡",20)}<span>أفضل دفاع</span><b>${escapeHtml(bestDef ? bestDef.name : "—")}</b></div>
            <div class="cel-award">${glyphIcon("🧤",20)}<span>أفضل حارس</span><b>${escapeHtml(bestGK ? bestGK.name : "—")}</b></div>
            ${fiveStar ? `<div class="cel-award">${glyphIcon("🌟",20)}<span>ملك الخماسيات</span><b>${escapeHtml(fiveStar.name)}</b></div>` : ""}
          </div>
          <button class="btn btn-primary btn-block cel-close">إلى قاعة المشاهير</button>
        </div>
        <div class="cel-reveal" id="cel-highlights-stage">
          <div class="cel-hl-title">${glyphIcon("📊",16)} ملخص البطولة</div>
          <div class="cel-highlights">
            <div class="cel-hl-chip"><b class="num">${playedMatches.length}</b><span>مباراة</span></div>
            <div class="cel-hl-chip"><b class="num">${totalGoals}</b><span>هدف</span></div>
            <div class="cel-hl-chip cel-hl-wide"><span class="cel-hl-wide-label">أكبر فوز</span><b>${biggestWinHTML}</b></div>
          </div>
        </div>
        <div class="cel-skip" id="cel-skip">تخطي ›</div>
      </div>`;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add("show"));

    // Save-as-video button (records via the browser's own tab-capture API)
    const recordBtn = document.createElement("button");
    recordBtn.type = "button";
    recordBtn.className = "cel-record-btn";
    recordBtn.innerHTML = `<span class="rec-dot"></span><span id="cel-record-label">حفظ الفيديو</span>`;
    document.body.appendChild(recordBtn);
    requestAnimationFrame(() => recordBtn.classList.add("show"));

    let mediaRecorder = null, recordedChunks = [], recordingStream = null;
    recordBtn.onclick = async () => {
      if (mediaRecorder && mediaRecorder.state === "recording") return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        toast("التسجيل مش مدعوم في هذا المتصفح", "⚠️");
        return;
      }
      try {
        recordingStream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false });
        recordedChunks = [];
        const mimeType = (window.MediaRecorder && MediaRecorder.isTypeSupported("video/webm;codecs=vp9")) ? "video/webm;codecs=vp9" : "video/webm";
        mediaRecorder = new MediaRecorder(recordingStream, { mimeType });
        mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) recordedChunks.push(e.data); };
        mediaRecorder.onstop = () => {
          if (!recordedChunks.length) return;
          const blob = new Blob(recordedChunks, { type: "video/webm" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url; a.download = "celebration.webm";
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 3000);
        };
        recordingStream.getVideoTracks()[0].addEventListener("ended", () => {
          if (mediaRecorder && mediaRecorder.state === "recording") mediaRecorder.stop();
          recordBtn.classList.remove("recording");
          const label = document.getElementById("cel-record-label");
          if (label) label.textContent = "حفظ الفيديو";
        });
        mediaRecorder.start();
        recordBtn.classList.add("recording");
        document.getElementById("cel-record-label").textContent = "جاري التسجيل...";
        toast("اختر هذا التبويب لبدء التسجيل", "🔔");
      } catch (err) {
        toast("تم إلغاء التسجيل", "⚠️");
      }
    };
    function stopRecordingIfActive() {
      if (mediaRecorder && mediaRecorder.state === "recording") mediaRecorder.stop();
      if (recordingStream) recordingStream.getTracks().forEach(tr => tr.stop());
      recordBtn.classList.remove("show");
      setTimeout(() => recordBtn.remove(), 300);
    }

    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));

    // Stage 1 — darkness settles, then the trophy flashes into view
    at(450, () => {
      document.getElementById("cel-flash").classList.add("flash");
      Sound.whistle();
    });
    // Stage 2 — fireworks + fanfare
    at(750, () => {
      Sound.fanfare();
      launchFireworks(4200);
    });
    // Stage 3 — confetti rain
    at(1150, () => launchConfetti(3200));
    // Stage 4 — champion name + crest reveal
    at(1900, () => document.getElementById("cel-name-stage").classList.add("show"));
    // Stage 5 — podium + awards reveal
    at(3600, () => document.getElementById("cel-rest-stage").classList.add("show"));
    // Stage 6 — season highlights recap
    at(6200, () => {
      document.getElementById("cel-highlights-stage").classList.add("show");
      Sound.click();
    });

    function finish() {
      timers.forEach(clearTimeout);
      stopRecordingIfActive();
      overlay.classList.remove("show");
      setTimeout(() => { overlay.remove(); navigate("halloffame"); }, 400);
    }
    const autoAdvance = setTimeout(finish, 11500);
    timers.push(autoAdvance);
    overlay.querySelector(".cel-close").addEventListener("click", finish);
    overlay.querySelector("#cel-skip").addEventListener("click", finish);
  }

  /* ---------------------------------------------------------------------
     Animated draw (قرعة) — shuffles player names before settling
  --------------------------------------------------------------------- */
  function runDrawAnimation(names, onDone, opts) {
    opts = opts || {};
    const overlay = document.createElement("div");
    overlay.className = "eftm-draw";
    overlay.innerHTML = `
      <div class="draw-card">
        <div class="draw-label">${opts.label || "جاري القرعة..."}</div>
        <div class="draw-pct" id="draw-pct">0%</div>
        <div class="draw-progress-track">
          <div class="draw-progress-fill" id="draw-fill"></div>
        </div>
        <div class="draw-loading-text">LOADING<span class="draw-dots"><i>.</i><i>.</i><i>.</i></span></div>
      </div>`;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add("show"));
    const fillEl = overlay.querySelector("#draw-fill");
    const pctEl = overlay.querySelector("#draw-pct");
    let pct = 0;
    const total = 24;
    let i = 0;
    const iv = setInterval(() => {
      i++;
      pct = Math.min(100, Math.round((i / total) * 100));
      fillEl.style.width = pct + "%";
      pctEl.textContent = pct + "%";
      Sound.click();
      if (i >= total) {
        clearInterval(iv);
        pct = 100;
        fillEl.style.width = "100%";
        pctEl.textContent = "100%";
        const finalName = names[Math.floor(Math.random() * names.length)];
        Sound.whistle();
        setTimeout(() => {
          overlay.classList.remove("show");
          setTimeout(() => { overlay.remove(); if (onDone) onDone(finalName); }, 350);
        }, 500);
      }
    }, 80);
  }

  /* ---------------------------------------------------------------------
     Generic choice overlay (e.g. picking a penalty-shootout winner)
  --------------------------------------------------------------------- */
  function confirmChoice(title, options, onPick) {
    const overlay = document.createElement("div");
    overlay.className = "eftm-draw";
    overlay.innerHTML = `
      <div class="draw-card">
        <div class="draw-label">${title}</div>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:14px;flex-wrap:wrap;">
          ${options.map((o, i) => `<button class="btn btn-primary" data-i="${i}">${o.label}</button>`).join("")}
        </div>
      </div>`;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add("show"));
    overlay.querySelectorAll("button").forEach(b => b.onclick = () => {
      const opt = options[+b.dataset.i];
      UI_Sound_click_safe();
      overlay.classList.remove("show");
      setTimeout(() => overlay.remove(), 300);
      onPick(opt.value);
    });
  }
  function UI_Sound_click_safe(){ try { Sound.click(); } catch(e){} }

  /* Ask for the actual penalty-shootout score (not just a winner pick).
     teamA/teamB are player records; onSubmit(scoreA, scoreB) fires once a
     valid, non-tied score is entered. */
  function promptPenaltyScore(teamA, teamB, onSubmit) {
    const overlay = document.createElement("div");
    overlay.className = "eftm-draw";
    overlay.innerHTML = `
      <div class="draw-card">
        <div class="draw-label">تعادل! أدخل نتيجة ركلات الترجيح</div>
        <div class="pens-prompt-row">
          <div class="pens-prompt-side">${teamBadge(teamA, 22)}<input type="number" min="0" max="99" id="pens-a" placeholder="0"></div>
          <span class="pens-prompt-sep">-</span>
          <div class="pens-prompt-side">${teamBadge(teamB, 22)}<input type="number" min="0" max="99" id="pens-b" placeholder="0"></div>
        </div>
        <button class="btn btn-primary" id="pens-confirm" style="margin-top:14px;width:100%;">${glyphIcon("✅",16)} تأكيد النتيجة</button>
      </div>`;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add("show"));
    const close = () => { overlay.classList.remove("show"); setTimeout(() => overlay.remove(), 300); };
    overlay.querySelector("#pens-confirm").onclick = () => {
      const a = parseInt(overlay.querySelector("#pens-a").value, 10);
      const b = parseInt(overlay.querySelector("#pens-b").value, 10);
      if (isNaN(a) || isNaN(b) || a < 0 || b < 0 || a > 99 || b > 99) { toast("أدخل نتيجة ركلات ترجيح صحيحة", "⚠️"); return; }
      if (a === b) { toast("ركلات الترجيح لازم يكون فيها فائز", "⚠️"); return; }
      UI_Sound_click_safe();
      close();
      onSubmit(a, b);
    };
  }

  /* ---------------------------------------------------------------------
     Lazy CDN loader (for PDF / Excel / image export libraries)
  --------------------------------------------------------------------- */
  const _loaded = {};
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (_loaded[src]) return resolve();
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => { _loaded[src] = true; resolve(); };
      s.onerror = () => reject(new Error("تعذر تحميل مكتبة التصدير — تحقق من الاتصال بالإنترنت"));
      document.head.appendChild(s);
    });
  }

  async function exportStandingsPDF(title, rows, columns) {
    try {
      await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();
      doc.setFontSize(18);
      doc.text(title, 14, 18);
      doc.setFontSize(10);
      let y = 30;
      doc.text(columns.join(" | "), 14, y);
      y += 6;
      rows.forEach(r => {
        doc.text(r.join(" | "), 14, y);
        y += 6;
        if (y > 280) { doc.addPage(); y = 20; }
      });
      doc.save(`${title}.pdf`);
      toast("تم تصدير PDF بنجاح", "📄");
    } catch (e) {
      toast("فشل تصدير PDF — تحقق من الاتصال بالإنترنت", "⚠️");
    }
  }

  async function exportStandingsExcel(title, rows, columns) {
    try {
      await loadScript("https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js");
      const ws = XLSX.utils.aoa_to_sheet([columns, ...rows]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Standings");
      XLSX.writeFile(wb, `${title}.xlsx`);
      toast("تم تصدير Excel بنجاح", "📊");
    } catch (e) {
      toast("فشل تصدير Excel — تحقق من الاتصال بالإنترنت", "⚠️");
    }
  }

  async function exportElementAsImage(elementId, filename, brandTitle) {
    try {
      await loadScript("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");
      const el = document.getElementById(elementId);

      // Build an offscreen branded wrapper so a table shared to WhatsApp/etc.
      // carries the app's identity and the tournament name instead of being
      // a bare, unlabeled screenshot of the table.
      const wrapper = document.createElement("div");
      wrapper.style.cssText = `position:fixed; left:-9999px; top:0; width:${el.offsetWidth}px; background:#0B0F17; font-family:${getComputedStyle(document.body).fontFamily};`;
      wrapper.innerHTML = `
        <div style="display:flex; align-items:center; gap:10px; padding:18px 20px 4px;">
          <span class="share-brand-mark" aria-hidden="true"></span>
          <div>
            <div style="color:#16E37A; font-weight:800; font-size:15px; letter-spacing:.5px;">eFootball Tournament Master</div>
            <div style="color:#8A93A3; font-size:12px; margin-top:2px;">${escapeHtml(brandTitle || "")}</div>
          </div>
        </div>
      `;
      const clone = el.cloneNode(true);
      clone.style.margin = "0 20px 20px";
      wrapper.appendChild(clone);
      document.body.appendChild(wrapper);

      const canvas = await html2canvas(wrapper, { backgroundColor: "#0B0F17", scale: 2 });
      document.body.removeChild(wrapper);

      const link = document.createElement("a");
      link.download = `${filename}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      toast("تم حفظ الصورة", "🖼");
    } catch (e) {
      toast("فشل حفظ الصورة — تحقق من الاتصال بالإنترنت", "⚠️");
    }
  }

  /* ---------------------------------------------------------------------
     HTML escaping — every player/team/tournament/season name is typed by
     the person, so it must never be trusted as raw HTML when rendered.
  --------------------------------------------------------------------- */
  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function teamLabel(player) {
    if (!player) return "—";
    return escapeHtml((player.team && player.team.trim()) ? player.team : player.name);
  }

  /* ---------------------------------------------------------------------
     Original crest generator — deterministic geometric shield built from
     SVG shapes only (never a copied logo). The same seed always produces
     the same crest, so a given club/country looks consistent everywhere.
  --------------------------------------------------------------------- */
  function hashSeed(str) {
    let h = 0;
    const s = String(str || "team");
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }

  function shadeColor(hex, percent) {
    hex = (hex || "#333333").replace("#", "");
    if (hex.length === 3) hex = hex.split("").map(c => c + c).join("");
    const num = parseInt(hex, 16);
    let r = (num >> 16) + Math.round(255 * percent);
    let g = ((num >> 8) & 0x00FF) + Math.round(255 * percent);
    let b = (num & 0x0000FF) + Math.round(255 * percent);
    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));
    return "#" + (0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1);
  }

  function crestSVG(seed, colors, sizePx) {
    const c = colors || DB.DEFAULT_THEME;
    const primary = c.primary || DB.DEFAULT_THEME.primary;
    const secondary = c.secondary || c.accent || "#1c1c1c";
    const h = hashSeed(seed);
    const variant = h % 6;
    const size = sizePx || 24;
    const gid = "crestGrad" + (h % 100000);
    const hgid = "crestSheen" + (h % 100000);
    const dark = shadeColor(primary, -0.28);
    const light = shadeColor(primary, 0.12);
    const initial = escapeHtml(String(seed || "?").trim().charAt(0).toUpperCase() || "?");
    /* smooth rounded-top, pointed-bottom shield outline */
    const shield = "M12 1.2 C7.8 1.2 3.6 2.4 2.2 3.2 C2.2 8 2.1 12.6 3 15.9 C4.2 20.3 7.6 23.6 12 26 C16.4 23.6 19.8 20.3 21 15.9 C21.9 12.6 21.8 8 21.8 3.2 C20.4 2.4 16.2 1.2 12 1.2 Z";
    let accent = "";
    if (variant === 0) {
      accent = `<path d="M2.4 13.3 L21.6 13.3 L21 15.9 C19.8 20.3 16.4 23.6 12 26 C7.6 23.6 4.2 20.3 3 15.9 Z" fill="${secondary}" opacity=".9"/>`;
    } else if (variant === 1) {
      accent = `<path d="M12 1.2 C16.2 1.2 20.4 2.4 21.8 3.2 C21.8 8 21.9 12.6 21 15.9 C19.8 20.3 16.4 23.6 12 26 Z" fill="${secondary}" opacity=".85"/>`;
    } else if (variant === 2) {
      accent = `<path d="M6 5.4 L18 5.4 L18 9.4 L6 9.4 Z" fill="${secondary}" opacity=".8"/>
                <path d="M6 11.6 L18 11.6 L18 15.6 L6 15.6 Z" fill="${secondary}" opacity=".5"/>`;
    } else if (variant === 3) {
      accent = `<circle cx="12" cy="12.5" r="7.4" fill="${secondary}" opacity=".22"/>`;
    } else if (variant === 4) {
      accent = `<path d="M12 1.2 L12 26" stroke="${secondary}" stroke-width="5" opacity=".55"/>
                <path d="M2.5 8.5 L21.5 8.5" stroke="${secondary}" stroke-width="3" opacity=".35"/>`;
    } else {
      accent = `<path d="M2.3 4 L12 13.5 L21.7 4" stroke="${secondary}" stroke-width="3.2" fill="none" opacity=".6" stroke-linecap="round"/>
                <path d="M2.5 15.5 L12 22 L21.5 15.5" stroke="${secondary}" stroke-width="2.4" fill="none" opacity=".4" stroke-linecap="round"/>`;
    }
    return `<svg class="eftm-crest" style="width:${size}px;height:${size}px;flex:none" viewBox="0 0 24 27.5" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${light}"/>
          <stop offset="100%" stop-color="${dark}"/>
        </linearGradient>
        <radialGradient id="${hgid}" cx="35%" cy="18%" r="55%">
          <stop offset="0%" stop-color="#fff" stop-opacity=".55"/>
          <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <path d="${shield}" fill="url(#${gid})"/>
      ${accent}
      <text x="12" y="17.3" font-size="11" font-weight="800" text-anchor="middle" fill="#fff" font-family="Tajawal, Arial, sans-serif" style="paint-order:stroke" stroke="rgba(0,0,0,.3)" stroke-width="0.7">${initial}</text>
      <path d="${shield}" fill="url(#${hgid})"/>
      <path d="M3.6 3.6 C6.4 2.7 9.1 2.2 12 2.2 C14.9 2.2 17.6 2.7 20.4 3.6" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1" stroke-linecap="round"/>
      <path d="${shield}" fill="none" stroke="rgba(0,0,0,.4)" stroke-width="0.7"/>
      <path d="${shield}" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="0.5" transform="translate(0,0.4) scale(0.985)" transform-origin="12 14"/>
    </svg>`;
  }

  /* Resolve a player's team colors + crest seed: prefers a catalog team
     (leagueId/teamId chosen from a dropdown) and falls back to the free
     -typed team name (or the player's own name) for custom leagues. */
  function teamVisual(player) {
    if (!player) return { label: "—", colors: DB.DEFAULT_THEME, seed: "?", flag: null };
    let colors = DB.DEFAULT_THEME;
    let seed = (player.team && player.team.trim()) ? player.team.trim() : player.name;
    let flag = null;
    if (player.teamCatalog && player.teamId) {
      const t = DB.findTeam(player.teamCatalog, player.teamId);
      if (t) { colors = t.colors; seed = t.id; flag = t.flag || null; }
    }
    return { label: teamLabel(player), colors, seed, flag, photo: typeof player.avatar==="string"&&player.avatar.startsWith("data:image/")?player.avatar:null };
  }

  /* Country flags use image assets; club teams retain generated crests. */
  function flagCountryCode(flag) {
    if (typeof flag !== "string" || !flag) return null;
    if (flag.startsWith("🏴")) return "gb-eng";
    const regional = Array.from(flag).map(char => char.codePointAt(0)).filter(code => code >= 0x1F1E6 && code <= 0x1F1FF);
    if (regional.length === 2) return String.fromCharCode(regional[0]-0x1F1E6+65, regional[1]-0x1F1E6+65).toLowerCase();
    return null;
  }
  function teamMarkSVG(v, sizePx) {
    const size=sizePx||24;
    if(v.photo)return `<img class="eftm-player-photo" src="${v.photo}" alt="" width="${size}" height="${size}" loading="lazy">`;
    const country=flagCountryCode(v.flag);
    if(country)return `<img class="eftm-country-flag" src="https://flagcdn.com/w${size<28?40:80}/${country}.png" alt="" width="${size}" height="${Math.round(size*.72)}" loading="lazy" decoding="async">`;
    return crestSVG(v.seed, v.colors, sizePx);
  }

  /* Crest/flag + team name together — the standard way to show a player's
     club or country across fixtures, standings, stats and the hall of fame. */
  function teamBadge(player, sizePx) {
    if (!player) return `${crestSVG("?", DB.DEFAULT_THEME, sizePx)}<span class="eftm-team-name">—</span>`;
    const v = teamVisual(player);
    return `<span class="eftm-team-badge">${teamMarkSVG(v, sizePx)}<span class="eftm-team-name">${v.label}</span></span>`;
  }

  /* ---------------------------------------------------------------------
     Shield badge — wraps a glyph (emoji/flag/logo) in a branded crest
     shape using a competition's own colors, instead of a bare floating
     emoji. sizeClass: "" (default) | "eftm-badge-sm" | "eftm-badge-lg"
  --------------------------------------------------------------------- */
  function badgeHTML(glyph, colors, sizeClass) {
    const c = colors || DB.DEFAULT_THEME;
    const cls = sizeClass ? `eftm-badge ${sizeClass}` : "eftm-badge";
    const safeGlyph = typeof glyph === "string" && /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(glyph) ? '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v6a4 4 0 0 1-8 0V4ZM8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3M12 14v3M9 20h6M10 17h4v3h-4Z"/></svg>' : glyph;
    return `<span class="${cls}" style="--b-primary:${c.primary};--b-secondary:${c.secondary};--b-accent:${c.accent};">${safeGlyph}</span>`;
  }

  /* Resolve a tournament's badge colors from its league/cup id (falls back
     to the default theme for knockout/custom tournaments). */
  function tournamentBadgeColors(t) {
    if (!t || !t.leagueId) return DB.DEFAULT_THEME;
    const found = DB.LEAGUES.find(l => l.id === t.leagueId) || DB.CUPS.find(c => c.id === t.leagueId);
    return found ? found.colors : DB.DEFAULT_THEME;
  }
  const TOURNAMENT_LOGO_GLYPHS = {"كأس":"🏆","كرة":"⚽","ميدالية":"🏆","شعلة":"🏁","نجمة":"★","درع":"🔮","تاج":"🏆","هدف":"🎯","قوة":"⚔","شارة":"🏁"};
  function tournamentBadge(t, sizeClass) {
    const glyph=TOURNAMENT_LOGO_GLYPHS[t?.logo] ? glyphIcon(TOURNAMENT_LOGO_GLYPHS[t.logo],24) : NAV_ICONS.tournament;
    return badgeHTML(glyph, tournamentBadgeColors(t), sizeClass);
  }

  /* ---------------------------------------------------------------------
     Navigation icon set — clean outline SVGs (Feather-style) instead of
     emoji, so the bottom nav looks consistent across every device.
  --------------------------------------------------------------------- */
  const NAV_ICONS = {
    home: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9a1 1 0 0 0 1 1H9a1 1 0 0 0 1-1v-4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v4a1 1 0 0 0 1 1h2.5a1 1 0 0 0 1-1v-9"/></svg>`,
    tournament: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v6a4 4 0 0 1-8 0V4Z"/><path d="M8 5H5a1 1 0 0 0-1 1v1a3 3 0 0 0 3 3"/><path d="M16 5h3a1 1 0 0 1 1 1v1a3 3 0 0 1-3 3"/><path d="M12 14v3"/><path d="M9 20h6"/><path d="M10 17h4v3h-4z"/></svg>`,
    leaderboard: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10"/><path d="M12 20V4"/><path d="M20 20v-7"/></svg>`,
    statistics: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m7 14 4-4 3 3 5-6"/></svg>`,
    history: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 7v5l3 3"/></svg>`,
    halloffame: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="m8.5 12.5-1.5 7L12 17l5 2.5-1.5-7"/></svg>`,
    settings: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.04 1.56V21a2 2 0 0 1-4 0v-.09A1.7 1.7 0 0 0 9 19.37a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.04H3a2 2 0 0 1 0-4h.09A1.7 1.7 0 0 0 4.63 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1.04-1.56V3a2 2 0 0 1 4 0v.09a1.7 1.7 0 0 0 1.04 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9a1.7 1.7 0 0 0 1.56 1.04H21a2 2 0 0 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.04Z"/></svg>`,
  };

  /* ---------------------------------------------------------------------
     Rank-change arrow helper
  --------------------------------------------------------------------- */
  function trendIcon(trend) {
    if (trend === "up") return `<span class="trend trend-up">${glyphIcon("⬆",12)}</span>`;
    if (trend === "down") return `<span class="trend trend-down">${glyphIcon("⬇",12)}</span>`;
    if (trend === "new") return `<span class="trend trend-new">${glyphIcon("★",12)}</span>`;
    return `<span class="trend trend-same">→</span>`;
  }

  /* A 5-axis radar/spider chart comparing two players across normalized
     stat dimensions (each 0-1 already, computed by the caller). No chart
     library — hand-built SVG, same approach as sparklineSVG above, so it
     stays consistent with the rest of the app and needs no CDN dependency. */
  function radarChartSVG(labels, valuesA, valuesB, colorA, colorB) {
    const n = labels.length;
    const cx = 130, cy = 118, R = 82;
    const angleFor = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const pointAt = (i, frac) => {
      const a = angleFor(i);
      return [cx + Math.cos(a) * R * frac, cy + Math.sin(a) * R * frac];
    };
    const ringPath = (frac) => labels.map((_, i) => {
      const [x, y] = pointAt(i, frac);
      return (i === 0 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1);
    }).join(" ") + " Z";
    const polyFor = (values) => labels.map((_, i) => {
      const [x, y] = pointAt(i, Math.max(0.04, Math.min(1, values[i])));
      return (i === 0 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1);
    }).join(" ") + " Z";
    const axisLines = labels.map((_, i) => {
      const [x, y] = pointAt(i, 1);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-width="1"/>`;
    }).join("");
    const labelEls = labels.map((lab, i) => {
      const [x, y] = pointAt(i, 1.22);
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="10" fill="var(--text-muted)">${escapeHtml(lab)}</text>`;
    }).join("");
    const rings = [0.25, 0.5, 0.75, 1].map(f =>
      `<path d="${ringPath(f)}" fill="none" stroke="var(--border)" stroke-width="1"/>`
    ).join("");
    return `<svg viewBox="0 0 260 236" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;">
      ${rings}${axisLines}
      <path d="${polyFor(valuesA)}" fill="${colorA}" fill-opacity=".22" stroke="${colorA}" stroke-width="2"/>
      <path d="${polyFor(valuesB)}" fill="${colorB}" fill-opacity=".22" stroke="${colorB}" stroke-width="2"/>
      ${labelEls}
    </svg>`;
  }

  /* expose */
  window.EFTM_UI = {
    applySavedTheme, toggleTheme, applyLeagueTheme,
    Sound, toast, launchConfetti, launchFireworks, showCelebration,
    runDrawAnimation, confirmChoice, promptPenaltyScore, exportStandingsPDF, exportStandingsExcel, exportElementAsImage,
    trendIcon, teamLabel, escapeHtml, badgeHTML, tournamentBadgeColors, tournamentBadge, NAV_ICONS,
    crestSVG, teamVisual, teamBadge, teamMarkSVG, glyphIcon, radarChartSVG,
  };

  document.addEventListener("DOMContentLoaded", applySavedTheme);
})();


