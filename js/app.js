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
    const mode = db.settings.theme || "dark";
    document.documentElement.setAttribute("data-mode", mode);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.content = mode === "light" ? "#F3F8F5" : "#0B1210";
  }

  function toggleTheme() {
    const db = DB.loadDB();
    db.settings.theme = db.settings.theme === "light" ? "dark" : "light";
    DB.saveDB();
    applySavedTheme();
    return db.settings.theme;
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
    if (!svg) return ch || "";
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
          <span style="font-size:22px;">🏆</span>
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

  /* National teams (World Cup / Euro) show their real flag; everything
     else shows the generated crest. */
  function teamMarkSVG(v, sizePx) {
    if(v.photo){const size=sizePx||24;return `<img class="eftm-player-photo" src="${v.photo}" alt="" width="${size}" height="${size}" loading="lazy">`;}
    if (v.flag) {
      const size = sizePx || 24;
      return `<span class="eftm-flag" style="font-size:${Math.round(size*0.82)}px;line-height:1;display:inline-block;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))">${v.flag}</span>`;
    }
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
    return `<span class="${cls}" style="--b-primary:${c.primary};--b-secondary:${c.secondary};--b-accent:${c.accent};">${glyph}</span>`;
  }

  /* Resolve a tournament's badge colors from its league/cup id (falls back
     to the default theme for knockout/custom tournaments). */
  function tournamentBadgeColors(t) {
    if (!t || !t.leagueId) return DB.DEFAULT_THEME;
    const found = DB.LEAGUES.find(l => l.id === t.leagueId) || DB.CUPS.find(c => c.id === t.leagueId);
    return found ? found.colors : DB.DEFAULT_THEME;
  }
  function tournamentBadge(t, sizeClass) {
    return badgeHTML(t.logo || "🏆", tournamentBadgeColors(t), sizeClass);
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
    document.getElementById("home-live-status").textContent=current?`🔴 ${current.name} جارية الآن`:"لا توجد بطولة نشطة";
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

const ViewTournament = (function(){

const DB = EFTM_DB, UI = EFTM_UI;
const LOGOS = ["🏆","⚽","🥇","🔥","⭐","🛡","👑","🎯","⚡","🌟"];
const AVATARS = ["👤"];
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
  logoGrid.innerHTML = LOGOS.map(l => `<div class="choice ${l==='🏆'?'selected':''}" data-logo="${l}">${l}</div>`).join("");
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
    panels[1].appendChild(players);panels[1].insertAdjacentHTML("afterbegin",'<h3 class="wizard-panel-title">2. اللاعبون</h3><p class="page-sub">اختر المشاركين أو أضف لاعبًا جديدًا.</p>');
    panels[2].insertAdjacentHTML("afterbegin",'<h3 class="wizard-panel-title">3. الإعدادات والقرعة</h3><p class="page-sub">راجع الإعدادات ثم ابدأ القرعة.</p>');
    const progress=document.createElement("div");progress.className="wizard-progress";progress.innerHTML='<span class="active">1 <small>الاسم والنوع</small></span><i></i><span>2 <small>اللاعبون</small></span><i></i><span>3 <small>الإعدادات</small></span>';
    const actions=document.createElement("div");actions.className="wizard-actions";actions.innerHTML='<button type="button" class="btn" id="wizard-back" hidden>رجوع</button><button type="button" class="btn btn-primary" id="wizard-next">التالي</button>';
    form.insertBefore(progress,form.firstChild);panels.forEach(p=>form.insertBefore(p,submit));form.insertBefore(actions,submit);
    let current=1;const paint=()=>{panels.forEach((p,i)=>p.hidden=i+1!==current);progress.querySelectorAll("span").forEach((p,i)=>p.classList.toggle("active",i+1<=current));document.getElementById("wizard-back").hidden=current===1;document.getElementById("wizard-next").hidden=current===3;submit.hidden=current!==3;};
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
      <span class="squad-text"><b>${UI.escapeHtml(t.name)}</b><span>${t.type === 'league' ? '🏁 دوري' : t.type === 'cup' ? '🏆 كأس' : '⚔ خروج مغلوب'} · ${t.matches.filter(m=>m.played).length}/${t.matches.length} مباراة</span></span>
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
      <div class="section-title" style="font-size:15px;">📅 ${UI.escapeHtml(season.name)} <small>${siblings.length} بطولات</small></div>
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
  const champBtn=document.getElementById("share-champion-card-btn");if(champBtn){champBtn.hidden=!t.awards?.champion;champBtn.onclick=()=>{const champ=DB.getPlayer(t.awards?.champion),runner=DB.getPlayer(t.awards?.runnerUp),big=t.matches.filter(m=>m.played).sort((a,b)=>((b.homeGoals||0)+(b.awayGoals||0))-((a.homeGoals||0)+(a.awayGoals||0)))[0],home=big?DB.getPlayer(big.homeId):null,away=big?DB.getPlayer(big.awayId):null;const card=document.getElementById("champion-share-card");card.innerHTML=`<div class="champion-share-kicker">EFOOTBALL MASTERS · CHAMPIONS</div><h2>${UI.escapeHtml(t.name)}</h2><div class="champion-share-winner">🏆 <strong>${champ?UI.escapeHtml(champ.name):"—"}</strong><small>البطل</small></div><div class="champion-share-runner">الوصيف: ${runner?UI.escapeHtml(runner.name):"—"}</div><div class="champion-share-big">أكبر نتيجة: ${big&&home&&away?UI.escapeHtml(home.name)+" "+big.homeGoals+" - "+big.awayGoals+" "+UI.escapeHtml(away.name):"—"}</div>`;card.style.display="block";UI.exportElementAsImage("champion-share-card",t.name+"-champion",t.name);setTimeout(()=>card.style.display="none",1200);};}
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
  if (roundsFromFinal === 0) return "🏆 النهائي";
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
  host.innerHTML='<div class="fixture-round-nav"><button type="button" class="btn btn-sm" data-round-step="-1" '+(index===0?"disabled":"")+' aria-label="الجولة السابقة">‹</button><strong>'+label+'</strong><span>'+(index+1)+' / '+keys.length+'</span><button type="button" class="btn btn-sm" data-round-step="1" '+(index===keys.length-1?"disabled":"")+' aria-label="الجولة التالية">›</button></div>'+body;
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
    html += `<div class="empty-state" style="margin-top:16px;"><span class="icon">⏳</span>الأدوار الإقصائية ستظهر هنا بعد اكتمال دور المجموعات</div>`;
  }
  host.innerHTML = html;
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
    btn.disabled = true; btn.textContent = "✅ البطولة منتهية";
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
      hintText = ready ? "تم تتويج بطل البطولة — اضغط للاحتفال! 🎉" : `تبقّى ${pending || koMatches.filter(m=>!m.played).length} مباراة لحسم الدور الحالي`;
    }
  } else {
    const played = t.matches.filter(m => m.played).length;
    const total = t.matches.filter(m => m.homeId && m.awayId && m.homeId!=="__BYE__" && m.awayId!=="__BYE__").length;
    ready = total > 0 && played === total;
    hintText = ready ? "كل المباريات اكتملت — اضغط للاحتفال بالبطل! 🎉" : `تبقّى ${total-played} مباراة لإنهاء البطولة`;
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

const ViewLeaderboard = (function(){
  function init(params){

  const DB = EFTM_DB, UI = EFTM_UI;
  const picker = document.getElementById("picker");
  const allTrn = DB.loadDB().tournaments.slice().sort((a,b)=>b.createdAt-a.createdAt);
  const seasonsList = DB.allSeasons();
  
  let options = [];
  seasonsList.forEach(s => options.push({ value: "season:"+s.id, label: `📅 ${UI.escapeHtml(s.name)} (موسم كامل)` }));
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

const ViewSettings = (function(){
  function init(params){

  const DB = EFTM_DB, UI = EFTM_UI;
  function refreshToggles(){
    const db = DB.loadDB();
    const sunIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="width:15px;height:15px"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`;
    const moonIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/></svg>`;
    const bellOnIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M18 8a6 6 0 0 0-12 0c0 6-2.5 7-2.5 7h17S18 14 18 8Z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>`;
    const bellOffIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M18 8a6 6 0 0 0-9.5-4.9M6 6.3C5.2 7.6 4.9 9.1 4.9 8c0 6-2.4 7-2.4 7H15"/><path d="M10 20a2 2 0 0 0 4 0"/><path d="M3 3l18 18"/></svg>`;
    const sparkleIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M12 3l1.8 4.7L18 9.5l-4.2 1.8L12 16l-1.8-4.7L6 9.5l4.2-1.8Z"/><path d="M19 15l.8 2.1L22 18l-2.2.9L19 21l-.8-2.1L16 18l2.2-.9Z"/></svg>`;
    document.getElementById("theme-toggle").innerHTML = db.settings.theme === "light" ? `${sunIcon} فاتح` : `${moonIcon} ليلي`;
    document.getElementById("sound-toggle").innerHTML = db.settings.sound !== false ? `${bellOnIcon} مفعّل` : `${bellOffIcon} معطّل`;
    document.getElementById("fx-toggle").innerHTML = db.settings.effects !== false ? `${sparkleIcon} مفعّل` : `${sparkleIcon} معطّلة`;
  }
  refreshToggles();
  
  document.getElementById("theme-toggle").onclick = () => { UI.toggleTheme(); refreshToggles(); UI.Sound.click(); };
  document.getElementById("sound-toggle").onclick = () => {
    const db = DB.loadDB();
    db.settings.sound = db.settings.sound === false ? true : false;
    DB.saveDB(); refreshToggles();
    if (db.settings.sound) UI.Sound.click();
  };
  document.getElementById("fx-toggle").onclick = () => {
    const db = DB.loadDB();
    db.settings.effects = db.settings.effects === false ? true : false;
    DB.saveDB(); refreshToggles();
    UI.toast(db.settings.effects ? "تم تفعيل التأثيرات" : "تم تعطيل التأثيرات", "✨");
  };
  
  document.getElementById("export-backup").onclick = () => {
    const blob = new Blob([DB.exportBackupJSON()], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "eftm-backup.json";
    link.click();
    localStorage.setItem("eftm_last_backup_ts", String(Date.now()));
    UI.toast("تم تصدير النسخة الاحتياطية", "💾");
  };
  
  document.getElementById("import-backup-btn").onclick = () => document.getElementById("import-file").click();
  document.getElementById("import-file").onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        DB.importBackupJSON(reader.result);
        UI.toast("تم استيراد النسخة الاحتياطية بنجاح", "✅");
        setTimeout(() => location.reload(), 800);
      } catch (err) {
        UI.toast("ملف النسخة الاحتياطية غير صالح", "⚠️");
      }
    };
    reader.readAsText(file);
  };
  
  document.getElementById("reset-btn").onclick = () => {
    if (!confirm("هل أنت متأكد؟ سيتم حذف كل البيانات نهائيًا ولا يمكن التراجع.")) return;
    DB.resetDatabase();
    UI.toast("تم حذف كل البيانات", "🗑");
    setTimeout(() => navigate("home"), 800);
  };
  
  const notifs = DB.loadDB().notifications.slice(0, 20);
  document.getElementById("notif-list").innerHTML = notifs.length ? notifs.map(n => `
    <div style="display:flex;gap:8px;padding:8px 0;border-bottom:1px solid var(--border);font-size:13px;">
      <span>${UI.glyphIcon(n.icon,14)}</span><span>${UI.escapeHtml(n.text)}</span>
    </div>`).join("") : `<div class="page-sub">لا توجد إشعارات بعد</div>`;

  /* ---------------------------------------------------------------------
     Cloud sync card — accounts (Google) + real-time sync across devices.
     Purely UI here; all the actual sync logic lives in EFTM_DB (see the
     "Cloud sync (accounts)" section of the data layer).
  --------------------------------------------------------------------- */
  function renderCloudSyncBody(status) {
    const host = document.getElementById("cloud-sync-body");
    if (!host) return;
    const config = DB.getFirebaseConfig();
    const user = DB.getCloudUser();

    if (!config) {
      host.innerHTML = `
        <p class="page-sub">اربط الموقع بحساب جوجل عشان بياناتك تتزامن أوتوماتيك بين كل أجهزتك. الخطوة دي اختيارية تمامًا — من غيرها الموقع شغال محليًا زي ما هو.</p>
        <button class="btn btn-sm btn-primary" id="cloud-setup-btn" style="margin-top:8px;">${UI.glyphIcon("⚙️",14)} إعداد المزامنة السحابية</button>
        <div id="cloud-setup-form" style="display:none; margin-top:12px;">
          <p class="page-sub" style="margin-bottom:6px;">الصق إعدادات Firebase من Project settings، وأضف databaseURL كما هو ظاهر في Realtime Database → Data إذا لم يكن موجودًا في الإعدادات:</p>
          <textarea id="cloud-config-input" rows="6" style="width:100%; font-family:monospace; font-size:12px;" placeholder='{"apiKey": "...", "authDomain": "...", "databaseURL": "...", "projectId": "...", ...}'></textarea>
          <button class="btn btn-sm btn-primary btn-block" id="cloud-config-save" style="margin-top:8px;">حفظ وتفعيل</button>
        </div>`;
      document.getElementById("cloud-setup-btn").onclick = () => {
        document.getElementById("cloud-setup-form").style.display = "block";
      };
      document.getElementById("cloud-config-save").onclick = () => {
        const raw = document.getElementById("cloud-config-input").value.trim();
        if (!raw) return;
        let parsed;
        try { parsed = JSON.parse(raw); }
        catch (e) {
          try { parsed = Function('"use strict"; return (' + raw + ")")(); }
          catch (e2) { UI.toast("صيغة الإعدادات مش صحيحة", "⚠️"); return; }
        }
        if (!parsed || !parsed.apiKey || !parsed.authDomain || !parsed.projectId || !parsed.databaseURL) { UI.toast("الإعدادات ناقصة — تأكد من apiKey و authDomain و projectId و databaseURL", "⚠️"); return; }
        DB.setFirebaseConfig(parsed);
        UI.toast("تم الحفظ — جاري التفعيل", "☁️");
        DB.initCloudSyncIfConfigured();
      };
      return;
    }

    if (status === "connecting") {
      host.innerHTML = `<p class="page-sub">${UI.glyphIcon("☁️",14)} جاري تسجيل الدخول وفحص النسختين قبل المزامنة...</p>`;
      return;
    }

    if (status === "conflict") {
      host.innerHTML = `
        <div class="page-sub" style="margin-bottom:10px;">وجدنا بيانات مختلفة على هذا الجهاز وفي السحابة. لم نستبدل أي نسخة. اختر النسخة التي تريد اعتمادها.</div>
        <div style="display:grid;gap:8px;">
          <button class="btn btn-primary btn-block" id="cloud-use-device">الاحتفاظ ببيانات هذا الجهاز ورفعها</button>
          <button class="btn btn-block" id="cloud-use-remote">استعادة بيانات السحابة على هذا الجهاز</button>
        </div>`;
      document.getElementById("cloud-use-device").onclick = () => {
        if (!confirm("سيتم اعتماد بيانات هذا الجهاز كنسخة الحساب السحابية، مع حفظ نسخة احتياطية محلية. متابعة؟")) return;
        if (DB.resolveCloudConflict("device")) UI.toast("تم اعتماد بيانات الجهاز وبدء المزامنة", "☁️");
      };
      document.getElementById("cloud-use-remote").onclick = () => {
        if (!confirm("سيتم استبدال بيانات هذا الجهاز بنسخة السحابة، مع حفظ نسخة الجهاز الحالية احتياطيًا. متابعة؟")) return;
        if (DB.resolveCloudConflict("cloud")) {
          UI.toast("تمت استعادة بيانات السحابة", "☁️");
          if (typeof renderRoute === "function") renderRoute();
        }
      };
      return;
    }

    if (user) {
      host.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;">
          ${user.photoURL ? `<img src="${user.photoURL}" alt="" style="width:38px;height:38px;border-radius:50%;">` : ""}
          <div style="flex:1;">
            <div style="font-weight:700;font-size:14px;">${UI.escapeHtml(user.displayName || user.email || "")}</div>
            <div class="page-sub" style="margin:0;">${status === "error" ? "حصل خطأ في المزامنة" : "متزامن الآن عبر كل أجهزتك ✅"}</div>
          </div>
        </div>
        <button class="btn btn-sm" id="cloud-signout-btn" style="margin-top:10px;">تسجيل الخروج</button>`;
      document.getElementById("cloud-signout-btn").onclick = async () => {
        await DB.signOutCloud();
        UI.toast("تم تسجيل الخروج — البيانات هتفضل محلية على الجهاز ده", "👋");
      };
      return;
    }

    // configured, but signed out
    host.innerHTML = `
      <p class="page-sub">${status === "error" ? "تعذر تحميل مكتبة المزامنة — تحقق من الاتصال بالإنترنت." : "سجّل دخولك بجوجل عشان تفعّل المزامنة بين أجهزتك."}</p>
      <button class="btn btn-sm btn-primary" id="cloud-signin-btn" style="margin-top:8px;">${UI.glyphIcon("🔐",14)} تسجيل الدخول بجوجل</button>
      <button class="btn btn-sm" id="cloud-forget-btn" style="margin-top:8px;">إلغاء إعداد المزامنة</button>`;
    document.getElementById("cloud-signin-btn").onclick = async () => {
      try {
        await DB.signInWithGoogle();
      } catch (e) {
        console.error(e);
        UI.toast("فشل تسجيل الدخول", "⚠️");
      }
    };
    document.getElementById("cloud-forget-btn").onclick = () => {
      if (!confirm("هيتم إلغاء إعداد المزامنة السحابية، وبياناتك هتفضل محلية بس على الجهاز ده. متأكد؟")) return;
      DB.clearFirebaseConfig();
      renderCloudSyncBody("not-configured");
    };
  }

  DB.onCloudStatusChange((status) => renderCloudSyncBody(status));
  renderCloudSyncBody(DB.getFirebaseConfig() ? (DB.getCloudUser() ? "synced" : "signed-out") : "not-configured");

  }
  return { init };
})();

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
          <div class="pmus-trophy-logo">${tr.logo || "🏆"}</div>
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


window.addEventListener("hashchange", renderRoute);
document.addEventListener("DOMContentLoaded", () => {
  EFTM_UI.applySavedTheme();
  document.getElementById("eftm-nav-host").appendChild(buildNav());
  renderRoute();
  maybeShowBackupReminder();
  maybeShowFirstRunGuide();
  EFTM_DB.initCloudSyncIfConfigured();
  const archiveImportButton = document.getElementById("archive-import-btn");
  const archiveImportStatus = document.getElementById("archive-import-status");
  if (archiveImportButton && window.EFTM_ARCHIVE_MIGRATION) {
    const archivePreview = window.EFTM_ARCHIVE_MIGRATION.preview();
    archiveImportStatus.textContent = archivePreview.error || (archivePreview.available
      ? `تم العثور على ${archivePreview.players} لاعب و${archivePreview.tournaments} بطولة من النسخة السابقة.`
      : archivePreview.alreadyDone ? "تم تنفيذ الاستيراد سابقاً على هذا الجهاز." : "لا توجد بيانات من النسخة السابقة على هذا الجهاز.");
    archiveImportButton.disabled = !archivePreview.available;
    archiveImportButton.addEventListener("click", () => {
      if (!window.confirm("سيتم دمج البيانات مع بياناتك الحالية مع الاحتفاظ بنسخة احتياطية من المصدر. هل تريد المتابعة؟")) return;
      try {
        const result = window.EFTM_ARCHIVE_MIGRATION.run();
        archiveImportStatus.textContent = `اكتمل الاستيراد: ${result.addedPlayers} لاعب جديد و${result.addedTournaments} بطولة جديدة.`;
        archiveImportButton.disabled = true;
        EFTM_UI.toast("تم استيراد البيانات مع الاحتفاظ بالنسخة الأصلية", "✓");
        renderRoute();
      } catch (error) {
        archiveImportStatus.textContent = error.message || "تعذر استيراد البيانات.";
        EFTM_UI.toast(error.message || "تعذر استيراد البيانات", "⚠️");
      }
    });
  }
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("./sw.js", { scope: "./" })
      .catch(error => console.warn("Offline cache registration failed:", error));
  }
});

// Since there's no account or server sync, the only copy of a person's
// tournaments is whatever's in this browser's storage. Nudge them to export
// a backup every couple of weeks — but only once per cooldown window, not
// on every single visit, and only once they actually have data worth losing.
function maybeShowBackupReminder(){
  const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;
  try {
    const db = EFTM_DB.loadDB();
    if (!db.tournaments || !db.tournaments.length) return;

    const lastBackup = Number(localStorage.getItem("eftm_last_backup_ts") || 0);
    const lastReminder = Number(localStorage.getItem("eftm_last_backup_reminder_ts") || 0);
    const now = Date.now();

    const backupIsStale = (now - lastBackup) > TWO_WEEKS_MS;
    const reminderIsDue = (now - lastReminder) > TWO_WEEKS_MS;

    if (backupIsStale && reminderIsDue) {
      setTimeout(() => {
        EFTM_UI.toast("بياناتك محفوظة على جهازك بس — يفضّل تصدّر نسخة احتياطية من الإعدادات", "💾");
      }, 1200);
      localStorage.setItem("eftm_last_backup_reminder_ts", String(now));
    }
  } catch (e) {
    // Never let a reminder check break the app.
  }
}



function maybeShowFirstRunGuide(){
  const key="eftm_first_run_guide_v1";if(localStorage.getItem(key))return;
  const overlay=document.createElement("div");overlay.className="first-run-overlay";
  overlay.innerHTML='<div class="first-run-card" role="dialog" aria-modal="true" aria-labelledby="first-run-title"><span class="first-run-step">خطوة 1 من 3</span><h2 id="first-run-title">ضيف اللاعبين</h2><p>ابدأ بإضافة أصحابك مرة واحدة، وبعدها اختارهم في أي بطولة.</p><div class="first-run-dots"><i class="active"></i><i></i><i></i></div><div class="first-run-actions"><button type="button" class="btn" id="first-run-skip">تخطي</button><button type="button" class="btn btn-primary" id="first-run-next">التالي</button></div></div>';
  document.body.appendChild(overlay);
  const steps=[["ضيف اللاعبين","ابدأ بإضافة أصحابك مرة واحدة، وبعدها اختارهم في أي بطولة."],["اعمل البطولة","اختار الاسم والنوع واللاعيبة، وبعدها اعمل القرعة."],["سجّل النتايج","سجّل كل نتيجة وتابع الترتيب والإحصائيات تلقائيًا."]];
  let index=0;const finish=()=>{localStorage.setItem(key,"1");overlay.remove();};
  const paint=()=>{overlay.querySelector(".first-run-step").textContent="خطوة "+(index+1)+" من 3";overlay.querySelector("h2").textContent=steps[index][0];overlay.querySelector("p").textContent=steps[index][1];overlay.querySelectorAll(".first-run-dots i").forEach((dot,i)=>dot.classList.toggle("active",i===index));overlay.querySelector("#first-run-next").textContent=index===2?"ابدأ الاستخدام":"التالي";};
  overlay.querySelector("#first-run-skip").onclick=finish;overlay.querySelector("#first-run-next").onclick=()=>{if(index===2)return finish();index++;paint();};paint();
}
