/* ==========================================================================
   resultcard.js — "شارك نتيجتك": a ready-to-send PNG result card
   Drawn on a canvas (no libraries, no network) in the Midnight Gold style.
   Sharing uses the mobile share sheet when the browser supports files,
   otherwise it downloads the image.
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM = root.EFTM || {};

  const W = 1080;
  let H = 1350;   // recomputed per card (taller when match results are included)
  const GOLD = "#D6AD60";
  const GOLD_DIM = "rgba(214,173,96,0.55)";
  const TEXT = "#F3F0E9";
  const DIM = "#98A0AB";
  const LINE = "rgba(255,255,255,0.10)";
  const FONT = '"Noto Kufi Arabic","Noto Sans Arabic","Cairo","Tajawal","Segoe UI",Tahoma,system-ui,sans-serif';

  function font(size, weight) { return (weight || 600) + " " + size + "px " + FONT; }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function wrap(ctx, text, maxWidth, maxLines) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    words.forEach(word => {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width <= maxWidth || !line) line = test;
      else { lines.push(line); line = word; }
    });
    if (line) lines.push(line);
    if (maxLines && lines.length > maxLines) {
      const kept = lines.slice(0, maxLines);
      kept[maxLines - 1] = kept[maxLines - 1].replace(/\s+\S*$/, "") + "…";
      return kept;
    }
    return lines;
  }

  function drawText(ctx, text, x, y, opts) {
    const o = opts || {};
    ctx.font = font(o.size || 28, o.weight || 600);
    ctx.fillStyle = o.color || TEXT;
    ctx.textAlign = o.align || "right";
    ctx.textBaseline = o.baseline || "alphabetic";
    if (o.maxWidth) {
      const lines = wrap(ctx, text, o.maxWidth, o.maxLines || 1);
      lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * (o.lineHeight || (o.size || 28) * 1.35)));
      return lines.length;
    }
    ctx.fillText(String(text == null ? "" : text), x, y);
    return 1;
  }

  function background(ctx) {
    const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
    bg.addColorStop(0, "#0B0E13");
    bg.addColorStop(0.55, "#0A0D11");
    bg.addColorStop(1, "#11151C");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.18, -H * 0.05, 0, W * 0.18, -H * 0.05, W * 0.85);
    glow.addColorStop(0, "rgba(214,173,96,0.16)");
    glow.addColorStop(0.55, "rgba(214,173,96,0.04)");
    glow.addColorStop(1, "rgba(214,173,96,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(214,173,96,0.35)";
    ctx.lineWidth = 2;
    roundRect(ctx, 26, 26, W - 52, H - 52, 34);
    ctx.stroke();
  }

  function brand(ctx) {
    ctx.save();
    // M mark drawn from the brand geometry (no image loading, no network)
    ctx.translate(W - 96 - 56, 74);
    ctx.scale(0.56, 0.56);
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(10, 78); ctx.lineTo(10, 12); ctx.lineTo(50, 54); ctx.lineTo(90, 12);
    ctx.lineTo(90, 78); ctx.lineTo(76, 78); ctx.lineTo(76, 36); ctx.lineTo(50, 68);
    ctx.lineTo(24, 36); ctx.lineTo(24, 78); ctx.closePath();
    ctx.fill();
    ctx.fillRect(10, 89, 80, 5);
    ctx.restore();
    drawText(ctx, "Efootball Masters", W - 96 - 70, 122, { size: 26, weight: 700, color: GOLD, align: "right" });
  }

  function dateLine(ctx) {
    const d = new Date();
    const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
    drawText(ctx, d.getDate() + " " + months[d.getMonth()] + " " + d.getFullYear(), 96, 118, { size: 24, weight: 500, color: DIM, align: "left" });
  }

  function heroStats(ctx, stats, top) {
    const gap = 22;
    const boxW = (W - 192 - gap * (stats.length - 1)) / stats.length;
    stats.forEach((s, i) => {
      const x = W - 96 - boxW - i * (boxW + gap);
      ctx.fillStyle = "rgba(255,255,255,0.03)";
      roundRect(ctx, x, top, boxW, 148, 20);
      ctx.fill();
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 1.5;
      roundRect(ctx, x, top, boxW, 148, 20);
      ctx.stroke();
      drawText(ctx, String(s.value), x + boxW / 2, top + 78, { size: 54, weight: 800, color: s.gold ? GOLD : TEXT, align: "center" });
      drawText(ctx, s.label, x + boxW / 2, top + 122, { size: 24, weight: 500, color: DIM, align: "center" });
    });
    return top + 148;
  }

  function tablePanel(ctx, spec, top, rowH) {
    const x = 96, w = W - 192;
    const headH = 56;
    const rows = spec.rows.slice(0, spec.maxRows || 6);
    const totalRows = spec.rows.length;
    const head = totalRows > rows.length
      ? (spec.nameHeader || "اللاعب") + " (أول " + rows.length + " من " + totalRows + ")"
      : (spec.nameHeader || "اللاعب");
    const h = headH + rows.length * rowH + 22;

    ctx.fillStyle = "rgba(255,255,255,0.025)";
    roundRect(ctx, x, top, w, h, 22);
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, top, w, h, 22);
    ctx.stroke();

    // column anchors (RTL): rank on the right, points on the left
    const rankX = x + w - 34;
    const nameX = x + w - 110;
    const playedX = x + 210;
    const ptsX = x + 60;

    drawText(ctx, "#", rankX, top + 38, { size: 22, weight: 600, color: DIM, align: "right" });
    drawText(ctx, head, nameX, top + 38, { size: 22, weight: 600, color: DIM, align: "right" });
    drawText(ctx, "لعب", playedX, top + 38, { size: 22, weight: 600, color: DIM, align: "center" });
    drawText(ctx, "نقاط", ptsX, top + 38, { size: 22, weight: 600, color: DIM, align: "center" });

    ctx.strokeStyle = LINE;
    ctx.beginPath();
    ctx.moveTo(x + 18, top + headH - 6);
    ctx.lineTo(x + w - 18, top + headH - 6);
    ctx.stroke();

    rows.forEach((r, i) => {
      const y = top + headH + i * rowH;
      if (i % 2 === 0) {
        ctx.fillStyle = "rgba(255,255,255,0.022)";
        roundRect(ctx, x + 12, y - 4, w - 24, rowH - 6, 12);
        ctx.fill();
      }
      const rankColor = r.rank <= 3 ? GOLD : DIM;
      drawText(ctx, String(r.rank), rankX, y + 42, { size: 28, weight: 800, color: rankColor, align: "right" });
      drawText(ctx, r.name, nameX, y + 33, { size: 29, weight: 700, color: TEXT, align: "right", maxWidth: w - 330, maxLines: 1 });
      if (r.team) drawText(ctx, r.team, nameX, y + 60, { size: 21, weight: 500, color: DIM, align: "right", maxWidth: w - 330, maxLines: 1 });
      drawText(ctx, String(r.played), playedX, y + 44, { size: 28, weight: 600, color: TEXT, align: "center" });
      drawText(ctx, String(r.pts), ptsX, y + 44, { size: 30, weight: 800, color: r.rank <= 3 ? GOLD : TEXT, align: "center" });
    });
    return top + h;
  }

  function banner(ctx, text, sub, top) {
    const x = 96, w = W - 192, h = 104;
    const g = ctx.createLinearGradient(x, top, x + w, top);
    g.addColorStop(0, "rgba(214,173,96,0.20)");
    g.addColorStop(1, "rgba(214,173,96,0.05)");
    ctx.fillStyle = g;
    roundRect(ctx, x, top, w, h, 20);
    ctx.fill();
    ctx.strokeStyle = GOLD_DIM;
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, top, w, h, 20);
    ctx.stroke();
    drawText(ctx, text, x + w - 34, top + 48, { size: 34, weight: 800, color: GOLD, align: "right" });
    if (sub) drawText(ctx, sub, x + w - 34, top + 82, { size: 22, weight: 500, color: DIM, align: "right" });
    return top + h;
  }

  function footer(ctx) {
    ctx.strokeStyle = LINE;
    ctx.beginPath();
    ctx.moveTo(96, H - 132);
    ctx.lineTo(W - 96, H - 132);
    ctx.stroke();
    drawText(ctx, "Efootball Masters", 96, H - 84, { size: 24, weight: 700, color: GOLD_DIM, align: "left" });
    drawText(ctx, "بطولات إيفوتبول بين الشلة", W - 96, H - 84, { size: 22, weight: 500, color: DIM, align: "right" });
  }

  /* Match results drawn exactly like the standings table. */
  function matchPanel(ctx, sec, top, rowH) {
    const x = 96, w = W - 192;
    const headH = 44;
    const h = headH + sec.items.length * rowH + 18;

    drawText(ctx, sec.title, x + w - 6, top + 30, { size: 28, weight: 800, color: GOLD, align: "right" });
    drawText(ctx, sec.done + "/" + sec.items.length, x + 6, top + 30, { size: 21, weight: 600, color: DIM, align: "left" });

    const pt = top + 44;
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    roundRect(ctx, x, pt, w, h, 22); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5;
    roundRect(ctx, x, pt, w, h, 22); ctx.stroke();

    sec.items.forEach((m, i) => {
      const y = pt + headH + i * rowH;
      if (i % 2 === 0) {
        ctx.fillStyle = "rgba(255,255,255,0.022)";
        roundRect(ctx, x + 12, y - 4, w - 24, rowH - 6, 12); ctx.fill();
      }
      const homeWin = m.played && m.hg > m.ag;
      const awayWin = m.played && m.ag > m.hg;
      const mid = x + w / 2;
      drawText(ctx, m.home, x + w - 26, y + rowH * 0.64, { size: 27, weight: homeWin ? 800 : 600, color: homeWin ? GOLD : TEXT, align: "right", maxWidth: 300 });
      drawText(ctx, m.away, x + 26, y + rowH * 0.64, { size: 27, weight: awayWin ? 800 : 600, color: awayWin ? GOLD : TEXT, align: "left", maxWidth: 300 });
      const pw = 104, ph = Math.min(42, rowH - 12);
      ctx.fillStyle = m.played ? "rgba(214,173,96,0.10)" : "rgba(255,255,255,0.04)";
      roundRect(ctx, mid - pw / 2, y + (rowH - ph) / 2, pw, ph, 10); ctx.fill();
      ctx.strokeStyle = m.played ? GOLD_DIM : LINE; ctx.lineWidth = 1.2;
      roundRect(ctx, mid - pw / 2, y + (rowH - ph) / 2, pw, ph, 10); ctx.stroke();
      drawText(ctx, m.played ? (m.hg + " - " + m.ag) : "—", mid, y + rowH * 0.64, { size: 25, weight: 800, color: m.played ? TEXT : DIM, align: "center" });
    });
    return pt + h;
  }

  function draw(spec) {

    const secs = spec.sections || [];
    const totalMatches = secs.reduce((n, s) => n + s.items.length, 0);
    const rows = Math.min(spec.rows.length, spec.maxRows || 99);
    const titleLen = String(spec.title || "").length;
    const titleLines = titleLen > 26 ? 2 : 1;
    const rowH = rows <= 6 ? 92 : rows <= 10 ? 78 : 68;
    const secRowH = totalMatches <= 24 ? 70 : totalMatches <= 60 ? 58 : 48;

    let total = 196 + 60 + titleLines * 72 + 60 + 46 + 148 + 38;
    total += 56 + rows * rowH + 22;
    if (spec.banner) total += 26 + 130;
    secs.forEach(s => { total += 34 + 44 + (44 + s.items.length * secRowH + 18); });
    H = Math.max(1350, Math.round(total + 150));

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    ctx.direction = "rtl";
    background(ctx);
    brand(ctx);
    dateLine(ctx);

    let y = 196;
    drawText(ctx, spec.kicker, W - 96, y, { size: 24, weight: 700, color: GOLD, align: "right" });
    y += 60;
    const lines = drawText(ctx, spec.title, W - 96, y, { size: 60, weight: 800, color: TEXT, align: "right", maxWidth: W - 192, maxLines: 2, lineHeight: 72 });
    y += (lines - 1) * 72 + 60;
    drawText(ctx, spec.subtitle, W - 96, y, { size: 26, weight: 500, color: DIM, align: "right", maxWidth: W - 192, maxLines: 1 });
    y += 46;

    y = heroStats(ctx, spec.stats, y) + 38;

    let tableBottom = tablePanel(ctx, spec, y, rowH);
    if (spec.banner) tableBottom = banner(ctx, spec.banner.text, spec.banner.sub, tableBottom + 26);

    let sy = tableBottom + 34;
    secs.forEach(sec => {
      sy = matchPanel(ctx, sec, sy, secRowH) + 34;
    });

    footer(ctx);
    return canvas;
  }

  function toBlob(canvas) {
    return new Promise((resolve, reject) => {
      try {
        canvas.toBlob(b => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png");
      } catch (err) { reject(err); }
    });
  }

  /* ---------------- data builders ---------------- */
  function teamName(id, t) {
    const p = (typeof getPlayer === "function" ? getPlayer(id) : null) || {};
    const via = (t && EFTM.ui && EFTM.ui.teamOf) ? EFTM.ui.teamOf(t, id) : null;
    return (via && via.team) || p.team || "";
  }

  function typeLabel(t) {
    if (EFTM.ui && EFTM.ui.typeInfo) return EFTM.ui.typeInfo(t).label || "بطولة";
    return t.type === "league" ? "دوري" : t.type === "knockout" ? "كأس" : "بطولة";
  }

  /* Same table the app shows: group tables for cups, one table for leagues. */
  function standingsOf(t) {
    const grouped = t.type === "cup" && t.groups && t.groups.length;
    const rows = grouped ? computeGroupStandings(t, 0) : computeStandings(t);
    return { rows: rows, groupName: grouped ? (t.groups[0].name || "المجموعة الأولى") : null };
  }

  /* Every match, grouped by round (or group), in the same shape the table uses. */
  function matchSections(t) {
    const isGroupCup = t.type === "cup" && t.groups && t.groups.length;
    const list = t.matches.filter(m => !m.isBye && m.homeId && m.awayId);
    const map = new Map();
    list.forEach(m => {
      let key, title;
      if (m.stage === "group" && isGroupCup) {
        const g = (typeof m.groupIndex === "number") ? t.groups[m.groupIndex] : null;
        key = "g" + (m.groupIndex || 0);
        title = g ? (g.name || "دور المجموعات") : "دور المجموعات";
      } else if (t.type === "league" || m.stage === "league") {
        key = "r" + m.round;
        title = "الجولة " + m.round;
      } else {
        key = "k" + m.round;
        title = "الدور " + m.round;
      }
      if (!map.has(key)) map.set(key, { key: key, title: title, round: m.round || 0, items: [], done: 0 });
      const bucket = map.get(key);
      bucket.items.push({
        home: nameOf(m.homeId), away: nameOf(m.awayId),
        hg: m.homeGoals, ag: m.awayGoals, played: !!m.played
      });
      if (m.played) bucket.done++;
    });
    return Array.from(map.values()).sort((a, b) => a.round - b.round);
  }

  function tournamentSpec(t) {
    const table = standingsOf(t);
    const rows = table.rows.map(r => ({ rank: r.rank, name: nameOf(r.id), team: teamName(r.id, t), played: r.played, pts: r.pts }));
    const played = t.matches.filter(m => m.played && !m.isBye).length;
    const total = t.matches.filter(m => !m.isBye).length;
    const players = t.playerIds.filter(id => id !== "__BYE__").length;
    const champion = t.knockoutChampion || (t.awards && t.awards.champion) || null;
    return {
      kicker: "بطولة",
      title: t.name,
      subtitle: typeLabel(t) + " · " + players + " لاعبين · " + (t.legMode === "double" ? "ذهاب وعودة" : "مواجهة واحدة") + (table.groupName ? " · " + table.groupName : ""),
      stats: [
        { label: "لاعبين", value: players },
        { label: "مباريات", value: played + "/" + total, gold: true },
        { label: "متبقية", value: Math.max(0, total - played) }
      ],
      nameHeader: "اللاعب",
      rows: rows,
      sections: matchSections(t),
      banner: champion
        ? { text: "البطل: " + nameOf(champion), sub: "الفائز باللقب" }
        : (rows.length ? { text: "المتصدر: " + rows[0].name, sub: rows[0].pts + " نقطة بعد " + matchesWord(rows[0].played) } : null)
    };
  }

  function playerSpec(p) {
    const c = p.career || {};
    const tournaments = (typeof tournamentsInvolvingPlayer === "function" ? tournamentsInvolvingPlayer(p.id) : [])
      .filter(t => t.status !== "deleted");
    const ongoing = tournaments.filter(t => t.status === "ongoing")
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    let rank = null, pts = null, scope = "";
    const active = ongoing.find(t => standingsOf(t).rows.some(r => r.id === p.id)) || null;
    if (active) {
      const row = standingsOf(active).rows.find(r => r.id === p.id);
      if (row) { rank = row.rank; pts = row.pts; scope = active.name; }
    }
    const rows = tournaments.slice(0, 6).map(t => {
      const row = standingsOf(t).rows.find(r => r.id === p.id);
      return {
        rank: row ? row.rank : "-",
        name: t.name,
        team: row ? (t.status === "completed" ? "انتهت" : "جارية") : "لم تُلعب",
        played: row ? row.played : 0,
        pts: row ? row.pts : 0
      };
    });
    const winRate = c.matchesPlayed ? Math.round(((c.wins || 0) / c.matchesPlayed) * 100) : 0;
    return {
      kicker: "بطاقة لاعب",
      title: p.name,
      subtitle: (p.team || "بدون فريق") + (scope ? " · " + scope : ""),
      stats: [
        { label: "المركز", value: rank == null ? "-" : rank, gold: true },
        { label: "النقط", value: pts == null ? "-" : pts, gold: true },
        { label: "مباريات", value: c.matchesPlayed || 0 },
        { label: "ألقاب", value: c.tournamentsWon || 0 }
      ],
      nameHeader: "البطولة",
      rows: rows.length ? rows : [{ rank: "-", name: "لا بطولات بعد", team: "", played: 0, pts: 0 }],
      banner: { text: "نسبة الفوز " + "\u2066" + winRate + "%" + "\u2069", sub: (c.goals || 0) + " هدف · " + (c.wins || 0) + " فوز" }
    };
  }

  function matchesWord(n) {
    if (n === 1) return "مباراة واحدة";
    if (n === 2) return "مباراتين";
    return n + " مباريات";
  }

  function nameOf(id) {
    const p = (typeof getPlayer === "function" ? getPlayer(id) : null);
    return p ? p.name : "—";
  }

  /* ---------------- share / download ---------------- */
  function safeName(text) {
    return String(text || "result").replace(/[\\/:*?"<>|\s]+/g, "-").slice(0, 48) || "result";
  }

  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function shareFile(blob, filename, title) {
    const file = new File([blob], filename, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      return navigator.share({ files: [file], title: title }).then(() => "shared").catch(err => {
        if (err && err.name === "AbortError") return "cancelled";
        download(blob, filename);
        return "downloaded";
      });
    }
    download(blob, filename);
    return Promise.resolve("downloaded");
  }

  function open(kind, source) {
    const ui = EFTM.ui;
    const icons = EFTM.icons;
    const spec = kind === "player" ? playerSpec(source) : tournamentSpec(source);
    const canvas = draw(spec);
    const dataUrl = canvas.toDataURL("image/png");
    const filename = "efootball-" + safeName(spec.title) + ".png";

    ui.modal({
      title: "شارك نتيجتك",
      wide: true,
      body:
        '<p class="hint" style="margin-bottom:10px">صورة جاهزة للنزول في جروب الواتساب.</p>' +
        '<div class="share-preview"><img src="' + dataUrl + '" alt="بطاقة النتيجة"></div>',
      footer:
        '<button class="btn btn--gold" type="button" data-act="share">' + icons.get("share", 15) + "مشاركة الصورة</button>" +
        '<button class="btn btn--ghost" type="button" data-act="download">' + icons.get("download", 15) + "تنزيل</button>" +
        '<button class="btn btn--quiet" type="button" data-act="close">إغلاق</button>',
      onMount: (el, close) => {
        el.querySelector('[data-act="close"]').addEventListener("click", close);
        el.querySelector('[data-act="download"]').addEventListener("click", () => {
          toBlob(canvas).then(blob => {
            download(blob, filename);
            ui.toast("تم تنزيل الصورة", "success");
          }).catch(() => ui.toast("تعذر إنشاء الصورة", "error"));
        });
        el.querySelector('[data-act="share"]').addEventListener("click", () => {
          toBlob(canvas).then(blob => shareFile(blob, filename, spec.title)).then(result => {
            if (result === "downloaded") ui.toast("المتصفح مش بيدعم المشاركة — الصورة اتنزلت", "success");
          }).catch(() => ui.toast("تعذر إنشاء الصورة", "error"));
        });
      }
    });
  }

  EFTM.resultCard = {
    open: open,
    draw: draw,
    tournamentSpec: tournamentSpec,
    playerSpec: playerSpec,
    _canvas: function (kind, source) { return draw(kind === "player" ? playerSpec(source) : tournamentSpec(source)); }
  };
})(window);
