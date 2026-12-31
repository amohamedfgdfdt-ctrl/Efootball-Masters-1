function computeStandingsFromMatches(playerIds, matches, pointsSystem) {
  const pts = pointsSystem || { win: 3, draw: 1, loss: 0 };
  const table = {};
  playerIds.filter(id => id !== "__BYE__").forEach(id => {
    table[id] = { id, played: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 };
  });
  matches.filter(m => m.played && m.homeId && m.awayId && m.homeId !== "__BYE__" && m.awayId !== "__BYE__").forEach(m => {
    const h = table[m.homeId], a = table[m.awayId];
    if (!h || !a) return;
    h.played++; a.played++;
    h.gf += m.homeGoals; h.ga += m.awayGoals;
    a.gf += m.awayGoals; a.ga += m.homeGoals;
    if (m.homeGoals > m.awayGoals) { h.w++; h.pts += pts.win; a.l++; a.pts += pts.loss; }
    else if (m.homeGoals < m.awayGoals) { a.w++; a.pts += pts.win; h.l++; h.pts += pts.loss; }
    else if (m.penaltyWinner === m.homeId) { h.w++; h.pts += pts.win; a.l++; a.pts += pts.loss; }
    else if (m.penaltyWinner === m.awayId) { a.w++; a.pts += pts.win; h.l++; h.pts += pts.loss; }
    else { h.d++; a.d++; h.pts += pts.draw; a.pts += pts.draw; }
    if (pts.bonusFiveGoals) {
      if (m.homeGoals >= 5) h.pts += 1;
      if (m.awayGoals >= 5) a.pts += 1;
    }
    if (pts.bonusCleanSheet) {
      if (m.awayGoals === 0) h.pts += 2;
      if (m.homeGoals === 0) a.pts += 2;
    }
  });
  Object.values(table).forEach(r => (r.gd = r.gf - r.ga));
  const rows = Object.values(table).sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf);
  rows.forEach((r, i) => (r.rank = i + 1));
  return rows;
}

function computeStandings(t) {
  const rows = computeStandingsFromMatches(t.playerIds, t.matches, t.pointsSystem);

  const prev = (t.standingsHistory && t.standingsHistory.length)
    ? t.standingsHistory[t.standingsHistory.length - 1] : null;
  rows.forEach(r => {
    const prevRank = prev ? prev[r.id] : null;
    r.trend = prevRank == null ? "new" : prevRank === r.rank ? "same" : prevRank > r.rank ? "up" : "down";
    r.trendDelta = prevRank == null ? 0 : prevRank - r.rank;
  });
  return rows;
}

function snapshotStandings(t) {
  const rows = computeStandings(t);
  const snap = {};
  rows.forEach(r => (snap[r.id] = r.rank));
  t.standingsHistory.push(snap);
  if (t.standingsHistory.length > 200) t.standingsHistory.shift();
}
