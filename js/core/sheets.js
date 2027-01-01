
/* ==========================================================================
   sheets.js — صور المشاركة: الجولة، الجولة الجاية، الترتيب، المجموعات،
   البراكيت، والصورة المجمعة. كل زر بيطلع صورته لوحده.
   Canvas only: no libraries, no network, works offline and inside the APK.
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM = root.EFTM || {};

  const W = 1080;
  const M = 96;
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

  function drawText(ctx, text, x, y, o) {
    const opt = o || {};
    let size = opt.size || 28;
    const weight = opt.weight || 600;
    let t = String(text == null ? "" : text);
    ctx.fillStyle = opt.color || TEXT;
    ctx.textAlign = opt.align || "right";
    ctx.textBaseline = "alphabetic";
    if (opt.maxWidth) {
      ctx.font = font(size, weight);
      while (size > 13 && ctx.measureText(t).width > opt.maxWidth) { size -= 1; ctx.font = font(size, weight); }
      if (ctx.measureText(t).width > opt.maxWidth) {
        while (t.length > 1 && ctx.measureText(t + "…").width > opt.maxWidth) t = t.slice(0, -1);
        t += "…";
      }
    } else {
      ctx.font = font(size, weight);
    }
    ctx.fillText(t, x, y);
    return size;
  }

  function wrapText(ctx, text, x, y, o) {
    const opt = o || {};
    const size = opt.size || 28, weight = opt.weight || 600, maxW = opt.maxWidth || 800, lh = opt.lineHeight || size * 1.3;
    ctx.font = font(size, weight);
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    words.forEach(w => {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width <= maxW || !line) line = test;
      else { lines.push(line); line = w; }
    });
    if (line) lines.push(line);
    lines.forEach((ln, i) => drawText(ctx, ln, x, y + i * lh, opt));
    return lines.length;
  }

  /* ---------------- data helpers ---------------- */
  function nameOf(id) {
    const p = (typeof getPlayer === "function") ? getPlayer(id) : null;
    return p ? p.name : "—";
  }

  function typeLabel(t) {
    if (EFTM.ui && EFTM.ui.typeInfo) return EFTM.ui.typeInfo(t).label || "بطولة";
    return t.type === "league" ? "دوري" : t.type === "knockout" ? "كأس" : "بطولة";
  }

  function koMatches(t) {
    return t.matches.filter(m => (t.type === "knockout" ? true : m.stage === "knockout") && m.homeId && m.awayId);
  }

  function groupMatches(t) { return t.matches.filter(m => m.stage === "group"); }

  function hasGroups(t) { return t.type === "cup" && t.groups && t.groups.length > 0; }

  function hasBracket(t) { return koMatches(t).length > 0; }

  function koRoundLabel(maxRound, round) {
    const fromFinal = maxRound - round;
    if (fromFinal === 0) return "النهائي";
    if (fromFinal === 1) return "نصف النهائي";
    if (fromFinal === 2) return "ربع النهائي";
    return "دور الـ" + Math.pow(2, fromFinal + 1);
  }

  function maxKoRound(t) {
    const list = koMatches(t);
    return list.length ? list.reduce((mx, m) => Math.max(mx, m.round || 1), 1) : 0;
  }

  function playedRound(t, list) {
    const rounds = Array.from(new Set(list.filter(m => m.played).map(m => m.round))).sort((a, b) => a - b);
    return rounds.length ? rounds[rounds.length - 1] : null;
  }

  function nextRound(t, list) {
    const rounds = Array.from(new Set(list.map(m => m.round))).sort((a, b) => a - b);
    for (const r of rounds) {
      const items = list.filter(m => m.round === r && !m.isBye);
      if (items.some(m => !m.played)) return r;
    }
    return rounds.length ? rounds[rounds.length - 1] : null;
  }

  function matchItems(list, round) {
    return list.filter(m => m.round === round && !m.isBye).map(m => ({
      home: nameOf(m.homeId), away: nameOf(m.awayId),
      hg: m.homeGoals, ag: m.awayGoals, played: !!m.played
    }));
  }

  function standingsRows(t) { return computeStandings(t); }

  function groupTables(t) {
    return (t.groups || []).map((g, i) => ({ title: g.name || ("المجموعة " + (i + 1)), rows: computeGroupStandings(t, i) }));
  }

  /* bracket rounds: [{round, label, ties:[{home,away,hg,ag,played,bye,winner}]}] */
  function bracketSizeOf(t) {
    const ko = koMatches(t);
    if (!ko.length) return 0;
    const firstRound = ko.reduce((min, m) => Math.min(min, m.round), ko[0].round);
    const ties = new Set(ko.filter(m => m.round === firstRound).map(m => m.tieId));
    return ties.size * 2;
  }

  function bracketRounds(t, full) {
    const ko = koMatches(t);
    if (!ko.length) return [];
    const size = bracketSizeOf(t) || 2;
    const totalRounds = Math.max(1, Math.round(Math.log2(size)));
    const existing = Array.from(new Set(ko.map(m => m.round))).sort((a, b) => a - b);
    const lastRound = full ? totalRounds : existing[existing.length - 1];
    const out = [];
    let prev = null;
    for (let r = 1; r <= lastRound; r++) {
      const ms = ko.filter(m => m.round === r).sort((a, b) => (a.bracketSlot || 0) - (b.bracketSlot || 0));
      const tieIds = [];
      ms.forEach(m => { if (m.tieId && tieIds.indexOf(m.tieId) === -1) tieIds.push(m.tieId); });
      let ties;
      if (tieIds.length) {
        ties = tieIds.map(tid => {
          const agg = (typeof tieAggregate === "function") ? tieAggregate(t, tid) : null;
          if (agg) {
            const played = agg.isBye ? true : agg.allPlayed;
            return {
              home: agg.teamA ? nameOf(agg.teamA) : "—",
              away: agg.teamB ? nameOf(agg.teamB) : "بانتظار المتأهل",
              hg: agg.isBye ? null : (played ? agg.aggA : null),
              ag: agg.isBye ? null : (played && agg.teamB ? agg.aggB : null),
              played: played, bye: !!agg.isBye, winner: agg.winner || null,
              homeId: agg.teamA || null, awayId: agg.teamB || null
            };
          }
          const played = !!ms[0].played;
          return {
            home: nameOf(ms[0].homeId), away: nameOf(ms[0].awayId),
            hg: played ? ms[0].homeGoals : null, ag: played ? ms[0].awayGoals : null,
            played: played, bye: false, winner: null,
            homeId: ms[0].homeId, awayId: ms[0].awayId
          };
        });
      } else {
        // Round not created yet: fill it with the winners already known from
        // the previous round, so a qualifier shows the moment it is decided.
        const count = Math.max(1, Math.round(size / Math.pow(2, r)));
        ties = Array.from({ length: count }, (_, i) => {
          const a = prev && prev[i * 2] ? prev[i * 2].winner : null;
          const b = prev && prev[i * 2 + 1] ? prev[i * 2 + 1].winner : null;
          return {
            home: a ? nameOf(a) : "—",
            away: b ? nameOf(b) : "بانتظار المتأهل",
            hg: null, ag: null, played: false, bye: false, winner: null,
            homeId: a || null, awayId: b || null
          };
        });
      }
      const label = (EFTM.ui && EFTM.ui.roundLabel) ? EFTM.ui.roundLabel(r, size) : ("الدور " + r);
      out.push({ round: r, label: label, ties: ties });
      prev = ties;
    }
    return out;
  }

  /* ---------------- canvas pieces ---------------- */
  function background(ctx, H) {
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
    ctx.strokeStyle = "rgba(214,173,96,0.22)";
    ctx.lineWidth = 2;
    roundRect(ctx, 26, 26, W - 52, H - 52, 34);
    ctx.stroke();
  }

  function brand(ctx, H) {
    ctx.save();
    ctx.translate(W - M - 56, 74);
    ctx.scale(0.56, 0.56);
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(10, 78); ctx.lineTo(10, 12); ctx.lineTo(50, 54); ctx.lineTo(90, 12);
    ctx.lineTo(90, 78); ctx.lineTo(76, 78); ctx.lineTo(76, 36); ctx.lineTo(50, 68);
    ctx.lineTo(24, 36); ctx.lineTo(24, 78); ctx.closePath();
    ctx.fill();
    ctx.fillRect(10, 89, 80, 5);
    ctx.restore();
    drawText(ctx, "Efootball Masters", W - M - 70, 122, { size: 26, weight: 700, color: GOLD, align: "right" });
  }

  function dateLine(ctx) {
    const d = new Date();
    const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
    drawText(ctx, d.getDate() + " " + months[d.getMonth()] + " " + d.getFullYear(), M, 118, { size: 24, weight: 500, color: DIM, align: "left" });
  }

  function footer(ctx, H) {
    ctx.strokeStyle = LINE;
    ctx.beginPath();
    ctx.moveTo(M, H - 132);
    ctx.lineTo(W - M, H - 132);
    ctx.stroke();
    drawText(ctx, "Efootball Masters", M, H - 84, { size: 24, weight: 700, color: GOLD_DIM, align: "left" });
    drawText(ctx, "بطولات إيفوتبول بين الشلة", W - M, H - 84, { size: 22, weight: 500, color: DIM, align: "right" });
  }

  function heroStats(ctx, stats, top) {
    const gap = 22;
    const boxW = (W - M * 2 - gap * (stats.length - 1)) / stats.length;
    stats.forEach((s, i) => {
      const x = W - M - boxW - i * (boxW + gap);
      ctx.fillStyle = "rgba(255,255,255,0.03)";
      roundRect(ctx, x, top, boxW, 148, 20); ctx.fill();
      ctx.strokeStyle = LINE; ctx.lineWidth = 1.5;
      roundRect(ctx, x, top, boxW, 148, 20); ctx.stroke();
      drawText(ctx, String(s.value), x + boxW / 2, top + 78, { size: 54, weight: 800, color: s.gold ? GOLD : TEXT, align: "center" });
      drawText(ctx, s.label, x + boxW / 2, top + 122, { size: 24, weight: 500, color: DIM, align: "center" });
    });
    return top + 148;
  }

  function tableBlock(ctx, rows, top, rowH, opts) {
    const o = opts || {};
    const x = M, w = W - M * 2;
    const headH = 56;
    const h = headH + rows.length * rowH + 22;
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    roundRect(ctx, x, top, w, h, 22); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5;
    roundRect(ctx, x, top, w, h, 22); ctx.stroke();

    const rankX = x + w - 34;
    const nameX = x + w - 110;
    const playedX = x + 210;
    const ptsX = x + 60;

    drawText(ctx, "#", rankX, top + 38, { size: 22, weight: 600, color: DIM, align: "right" });
    drawText(ctx, o.nameHeader || "اللاعب", nameX, top + 38, { size: 22, weight: 600, color: DIM, align: "right" });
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
        roundRect(ctx, x + 12, y - 4, w - 24, rowH - 6, 12); ctx.fill();
      }
      const gold = r.rank <= 3;
      drawText(ctx, String(r.rank), rankX, y + rowH * 0.68, { size: 28, weight: 800, color: gold ? GOLD : DIM, align: "right" });
      drawText(ctx, nameOf(r.id), nameX, y + rowH * 0.52, { size: 29, weight: 700, color: TEXT, align: "right", maxWidth: w - 330 });
      drawText(ctx, String(r.played == null ? 0 : r.played), playedX, y + rowH * 0.64, { size: 28, weight: 600, color: TEXT, align: "center" });
      drawText(ctx, String(r.pts == null ? 0 : r.pts), ptsX, y + rowH * 0.64, { size: 30, weight: 800, color: gold ? GOLD : TEXT, align: "center" });
    });
    return top + h;
  }

  function sectionTitle(ctx, title, sub, top) {
    drawText(ctx, title, W - M, top + 34, { size: 30, weight: 800, color: GOLD, align: "right" });
    if (sub) drawText(ctx, sub, M, top + 34, { size: 22, weight: 600, color: DIM, align: "left" });
    return top + 46;
  }

  function matchBlock(ctx, items, top, rowH) {
    const x = M, w = W - M * 2;
    const h = items.length * rowH + 18;
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    roundRect(ctx, x, top, w, h, 22); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5;
    roundRect(ctx, x, top, w, h, 22); ctx.stroke();
    items.forEach((m, i) => {
      const y = top + 10 + i * rowH;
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
    return top + h;
  }

  /* ---- bracket ---- */
  function bracketLayout(rounds, top) {
    const cols = rounds.length;
    const left = M, right = W - M;
    const colW = (right - left) / cols;
    const boxW = Math.min(colW - 18, 236);
    const boxH = 62;
    const firstCount = rounds[0].ties.length || 1;
    const slotH = Math.max(boxH + 22, Math.min(150, 900 / firstCount));
    const height = firstCount * slotH + 30;
    return { colW: colW, boxW: boxW, boxH: boxH, slotH: slotH, height: height, top: top };
  }

  function bracketBlock(ctx, rounds, top) {
    const L = bracketLayout(rounds, top);
    const centers = [];
    rounds.forEach((rd, ci) => {
      const xRight = W - M - ci * L.colW;
      const x = xRight - L.boxW;
      centers[ci] = [];
      rd.ties.forEach((tie, ti) => {
        const slots = Math.pow(2, ci);
        const cy = top + 15 + (ti * slots + (slots - 1) / 2) * L.slotH + L.boxH / 2;
        centers[ci].push(cy);
        const y = cy - L.boxH / 2;
        ctx.fillStyle = "rgba(255,255,255,0.035)";
        roundRect(ctx, x, y, L.boxW, L.boxH, 14); ctx.fill();
        ctx.strokeStyle = tie.played ? GOLD_DIM : LINE; ctx.lineWidth = 1.4;
        roundRect(ctx, x, y, L.boxW, L.boxH, 14); ctx.stroke();

        const half = L.boxH / 2;
        const scoreW = 62;
        const nameMax = L.boxW - scoreW - 20;
        const homeWon = tie.winner && tie.winner === tie.homeId;
        const awayWon = tie.winner && tie.winner === tie.awayId;
        drawText(ctx, tie.home, x + L.boxW - 12, y + half - 8, { size: 20, weight: homeWon ? 800 : 600, color: homeWon ? GOLD : TEXT, align: "right", maxWidth: nameMax });
        drawText(ctx, tie.away, x + L.boxW - 12, y + half + 20, { size: 20, weight: awayWon ? 800 : 600, color: awayWon ? GOLD : TEXT, align: "right", maxWidth: nameMax });
        if (!tie.bye) {
          drawText(ctx, tie.played ? String(tie.hg) : "—", x + 34, y + half - 8, { size: 20, weight: 700, color: tie.played ? TEXT : DIM, align: "center" });
          drawText(ctx, tie.played ? String(tie.ag) : "—", x + 34, y + half + 20, { size: 20, weight: 700, color: tie.played ? TEXT : DIM, align: "center" });
        } else {
          drawText(ctx, "تأهل", x + 34, y + half + 6, { size: 15, weight: 600, color: DIM, align: "center" });
        }
      });
      drawText(ctx, rd.label, x + L.boxW - 6, top - 4, { size: 20, weight: 700, color: DIM, align: "right" });
    });
    // connectors
    ctx.strokeStyle = "rgba(214,173,96,0.35)";
    ctx.lineWidth = 1.6;
    for (let ci = 1; ci < rounds.length; ci++) {
      const fromX = W - M - (ci - 1) * L.colW - L.boxW;
      const toX = W - M - ci * L.colW;
      rounds[ci].ties.forEach((tie, ti) => {
        const cy = centers[ci][ti];
        const a = centers[ci - 1][ti * 2], b = centers[ci - 1][ti * 2 + 1];
        ctx.beginPath();
        ctx.moveTo(fromX, cy);
        ctx.lineTo(fromX - 9, cy);
        ctx.moveTo(fromX - 9, cy);
        ctx.lineTo(fromX - 9, (a != null && b != null) ? a : cy);
        if (a != null && b != null) {
          ctx.moveTo(fromX - 9, b);
          ctx.lineTo(fromX - 9, cy);
        }
        ctx.moveTo(fromX - 9, cy);
        ctx.lineTo(toX, cy);
        ctx.stroke();
      });
    }
    return top + L.height;
  }

  /* ---------------- variants ---------------- */
  function subtitleOf(t) {
    const players = t.playerIds.filter(id => id !== "__BYE__").length;
    const played = t.matches.filter(m => m.played && !m.isBye).length;
    const total = t.matches.filter(m => !m.isBye).length;
    return typeLabel(t) + " · " + players + " لاعبين · " + played + " من " + total + " مباراة" + (t.legMode === "double" ? " · ذهاب وعودة" : "");
  }

  function baseSpec(t, title) {
    const players = t.playerIds.filter(id => id !== "__BYE__").length;
    const played = t.matches.filter(m => m.played && !m.isBye).length;
    const total = t.matches.filter(m => !m.isBye).length;
    return {
      kicker: "بطولة",
      title: title || t.name,
      subtitle: subtitleOf(t),
      stats: [
        { label: "لاعبين", value: players },
        { label: "مباريات", value: played + "/" + total, gold: true },
        { label: "متبقية", value: Math.max(0, total - played) }
      ],
      blocks: []
    };
  }

  function variantSpec(t, variant) {
    const lg = t.type === "league";
    const grp = hasGroups(t);
    const spec = baseSpec(t);
    const roundsList = lg ? t.matches.filter(m => !m.isBye && m.homeId && m.awayId) : (grp ? groupMatches(t) : koMatches(t));

    if (variant === "table") {
      spec.kicker = "ترتيب";
      spec.blocks.push({ type: "table", rows: standingsRows(t) });
      return spec;
    }
    if (variant === "groups") {
      spec.kicker = "مجموعات";
      groupTables(t).forEach(g => spec.blocks.push({ type: "table", title: g.title, rows: g.rows }));
      return spec;
    }
    if (variant === "round" || variant === "next") {
      const r = variant === "round" ? playedRound(t, roundsList) : nextRound(t, roundsList);
      if (r == null) return null;
      const items = matchItems(roundsList, r);
      if (!items.length) return null;
      const isKo = !lg && !grp;
      const title = isKo ? koRoundLabel(maxKoRound(t), r) : ("الجولة " + r);
      spec.kicker = isKo ? "التصفيات" : (grp ? "دور المجموعات" : "الدوري");
      spec.blocks.push({ type: "section", title: title, sub: items.filter(m => m.played).length + "/" + items.length, items: items });
      return spec;
    }
    if (variant === "bracket") {
      const rounds = bracketRounds(t, true);
      if (!rounds.length) return null;
      spec.kicker = "التصفيات";
      spec.blocks.push({ type: "bracket", rounds: rounds });
      return spec;
    }
    if (variant === "bracketRound" || variant === "bracketNext") {
      const rounds = bracketRounds(t, true);
      if (!rounds.length) return null;
      let pick = null;
      if (variant === "bracketRound") {
        const playedOnes = rounds.filter(r => r.ties.some(x => x.played));
        pick = playedOnes.length ? playedOnes[playedOnes.length - 1] : rounds[0];
      } else {
        pick = rounds.filter(r => r.ties.some(x => !x.played))[0] || rounds[rounds.length - 1];
      }
      spec.kicker = "التصفيات";
      spec.blocks.push({ type: "bracket", rounds: [pick] });
      return spec;
    }
    if (variant === "matches") {
      const list = lg ? t.matches : (grp ? groupMatches(t) : koMatches(t));
      const byRound = new Map();
      list.filter(m => !m.isBye && m.homeId && m.awayId).forEach(m => {
        if (!byRound.has(m.round)) byRound.set(m.round, []);
        byRound.get(m.round).push(m);
      });
      Array.from(byRound.keys()).sort((a, b) => a - b).forEach(r => {
        const items = matchItems(list, r);
        if (!items.length) return;
        const isKo = !lg && !grp;
        const title = isKo ? koRoundLabel(maxKoRound(t), r) : (grp && list === groupMatches(t) ? "الجولة " + r : "الجولة " + r);
        spec.blocks.push({ type: "section", title: title, sub: items.filter(m => m.played).length + "/" + items.length, items: items });
      });
      if (!spec.blocks.length) return null;
      return spec;
    }
    if (variant === "combined") {
      if (grp) {
        groupTables(t).forEach(g => spec.blocks.push({ type: "table", title: g.title, rows: g.rows }));
      } else if (!lg) {
        const rounds = bracketRounds(t, true);
        if (rounds.length) spec.blocks.push({ type: "bracket", rounds: rounds });
      } else {
        spec.blocks.push({ type: "table", rows: standingsRows(t) });
      }
      const list = grp ? groupMatches(t) : (lg ? t.matches : koMatches(t));
      const byRound = new Map();
      list.filter(m => m.played && !m.isBye && m.homeId && m.awayId).forEach(m => {
        if (!byRound.has(m.round)) byRound.set(m.round, []);
        byRound.get(m.round).push(m);
      });
      Array.from(byRound.keys()).sort((a, b) => a - b).forEach(r => {
        const items = matchItems(list, r);
        if (!items.length) return;
        const isKo = !lg && !grp;
        const title = isKo ? koRoundLabel(maxKoRound(t), r) : ("الجولة " + r);
        spec.blocks.push({ type: "section", title: title, sub: items.filter(m => m.played).length + "/" + items.length, items: items });
      });
      return spec;
    }
    return null;
  }

  /* ---------------- draw ---------------- */
  function measure(spec) {
    let y = 196;
    y += 60;                                     // kicker
    const titleLines = String(spec.title || "").length > 26 ? 2 : 1;
    y += titleLines * 72 + 60;
    y += 46;                                     // subtitle
    y += 148 + 38;                               // stats
    spec.blocks.forEach(b => {
      if (b.type === "table") {
        if (b.title) y += 46;
        const rows = b.rows.length;
        y += 56 + rows * 62 + 22 + 26;
      } else if (b.type === "section") {
        y += 46 + (b.items.length * 70 + 18) + 26;
      } else if (b.type === "bracket") {
        const L = bracketLayout(b.rounds, 0);
        y += L.height + 60;
      }
    });
    y += 150;
    return Math.max(900, Math.round(y));
  }

  function drawSpec(spec) {
    const H = measure(spec);
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    ctx.direction = "rtl";
    background(ctx, H);
    brand(ctx, H);
    dateLine(ctx);

    let y = 196;
    drawText(ctx, spec.kicker, W - M, y, { size: 24, weight: 700, color: GOLD, align: "right" });
    y += 60;
    const lines = wrapText(ctx, spec.title, W - M, y, { size: 60, weight: 800, color: TEXT, align: "right", maxWidth: W - M * 2, lineHeight: 72 });
    y += (lines - 1) * 72 + 60;
    drawText(ctx, spec.subtitle, W - M, y, { size: 26, weight: 500, color: DIM, align: "right", maxWidth: W - M * 2 });
    y += 46;
    y = heroStats(ctx, spec.stats, y) + 38;

    spec.blocks.forEach(b => {
      if (b.type === "table") {
        if (b.title) { drawText(ctx, b.title, W - M, y + 32, { size: 30, weight: 800, color: GOLD, align: "right" }); y += 46; }
        y = tableBlock(ctx, b.rows, y, 62) + 26;
      } else if (b.type === "section") {
        y = sectionTitle(ctx, b.title, b.sub, y);
        y = matchBlock(ctx, b.items, y, 70) + 26;
      } else if (b.type === "bracket") {
        y = bracketBlock(ctx, b.rounds, y + 34) + 26;
      }
    });

    footer(ctx, H);
    return canvas;
  }

  /* ---------------- share plumbing ---------------- */
  function toBlob(canvas) {
    return new Promise((resolve, reject) => {
      try { canvas.toBlob(b => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"); }
      catch (e) { reject(e); }
    });
  }

  function safeName(text) {
    return String(text || "sheet").replace(/[\\/:*?"<>|\s]+/g, "-").slice(0, 48) || "sheet";
  }

  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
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

  function showImage(t, variant, label) {
    const ui = EFTM.ui, icons = EFTM.icons;
    const spec = variantSpec(t, variant);
    if (!spec) { ui.toast("مفيش بيانات كفاية للصورة دي لسه", "error"); return; }
    let canvas;
    try { canvas = drawSpec(spec); } catch (e) { ui.toast("تعذّر إنشاء الصورة", "error"); return; }
    const dataUrl = canvas.toDataURL("image/png");
    const filename = "efootball-" + safeName(t.name) + "-" + safeName(variant) + ".png";
    ui.modal({
      title: label || "مشاركة",
      wide: true,
      body: '<p class="hint" style="margin-bottom:10px">صورة جاهزة للنزول في جروب الواتساب.</p>' +
            '<div class="share-preview"><img src="' + dataUrl + '" alt="' + safeName(label || "sheet") + '"></div>',
      footer: '<button class="btn btn--gold" type="button" data-act="download">' + icons.get("download", 15) + "تنزيل الصورة</button>" +
              '<button class="btn btn--ghost" type="button" data-act="share">' + icons.get("share", 15) + "مشاركة الصورة</button>" +
              '<button class="btn btn--quiet" type="button" data-act="close">إغلاق</button>',
      onMount: (el, close) => {
        el.querySelector('[data-act="close"]').addEventListener("click", close);
        el.querySelector('[data-act="download"]').addEventListener("click", () => {
          toBlob(canvas).then(blob => { download(blob, filename); ui.toast("الصورة اتنزلت", "success"); })
            .catch(() => ui.toast("تعذّر إنشاء الصورة", "error"));
        });
        el.querySelector('[data-act="share"]').addEventListener("click", () => {
          toBlob(canvas).then(blob => shareFile(blob, filename, t.name)).then(r => {
            if (r === "downloaded") ui.toast("المتصفح مش بيدعم المشاركة — الصورة اتنزلت", "success");
          }).catch(() => ui.toast("تعذّر إنشاء الصورة", "error"));
        });
      }
    });
  }

  function optionsFor(t) {
    const lg = t.type === "league";
    const grp = hasGroups(t);
    const list = [];
    if (lg) {
      list.push({ label: "الجولة دي", variant: "round" });
      list.push({ label: "الجولة الجاية", variant: "next" });
      list.push({ label: "الترتيب", variant: "table" });
      list.push({ label: "كل المباريات", variant: "matches" });
      list.push({ label: "الصورة المجمعة", variant: "combined" });
    } else if (grp) {
      list.push({ label: "المجموعات", variant: "groups" });
      list.push({ label: "المباريات", variant: "round" });
      list.push({ label: "مباريات الجولة القادمة", variant: "next" });
      if (hasBracket(t)) {
        list.push({ label: "التصفيات كاملة", variant: "bracket" });
        list.push({ label: "تصفيات الجولة دي", variant: "bracketRound" });
        list.push({ label: "تصفيات الجولة الجاية", variant: "bracketNext" });
      }
      list.push({ label: "الصورة المجمعة", variant: "combined" });
    } else {
      list.push({ label: "تصفيات الجولة دي", variant: "bracketRound" });
      list.push({ label: "تصفيات الجولة الجاية", variant: "bracketNext" });
      list.push({ label: "التصفيات كاملة", variant: "bracket" });
      list.push({ label: "المباريات", variant: "matches" });
      list.push({ label: "الصورة المجمعة", variant: "combined" });
    }
    return list;
  }

  function menu(t) {
    const ui = EFTM.ui, icons = EFTM.icons;
    const opts = optionsFor(t);
    const rows = opts.map((o, i) =>
      '<button class="btn btn--ghost btn--block" type="button" data-pick="' + i + '" style="justify-content:space-between">' +
        "<span>" + ui.esc(o.label) + "</span>" + icons.get("share", 15) + "</button>").join("");
    ui.modal({
      title: "مشاركة",
      body: '<div class="stack gap-8">' + rows + "</div>",
      footer: '<button class="btn btn--quiet" type="button" data-act="close">إغلاق</button>',
      onMount: (el, close) => {
        el.querySelector('[data-act="close"]').addEventListener("click", close);
        el.querySelectorAll("[data-pick]").forEach(b => b.addEventListener("click", () => {
          const o = opts[parseInt(b.getAttribute("data-pick"), 10)];
          close();
          setTimeout(() => showImage(t, o.variant, o.label), 60);
        }));
      }
    });
  }

  EFTM.sheets = {
    menu: menu,
    optionsFor: optionsFor,
    variantSpec: variantSpec,
    build: function (t, variant) { const spec = variantSpec(t, variant); return spec ? drawSpec(spec) : null; },
    showImage: showImage
  };
})(window);
