function computeRivalryStats(playerId){
  const tally={};loadDB().tournaments.forEach(t=>t.matches.filter(m=>m.played&&!m.cancelled).forEach(m=>{
    if(m.homeId!==playerId&&m.awayId!==playerId)return;
    const opponentId=m.homeId===playerId?m.awayId:m.homeId;
    if(!opponentId||opponentId==="__BYE__")return;
    const mine=m.homeId===playerId?m.homeGoals:m.awayGoals, theirs=m.homeId===playerId?m.awayGoals:m.homeGoals;
    const row=tally[opponentId]||(tally[opponentId]={winsAgainstMe:0,myWins:0,draws:0,played:0});
    row.played++;if(mine>theirs)row.myWins++;else if(mine<theirs)row.winsAgainstMe++;else row.draws++;
  }));
  const rows=Object.keys(tally).map(id=>({playerId:id,...tally[id]}));
  return {mostBeatsMe:rows.filter(r=>r.winsAgainstMe).sort((a,b)=>b.winsAgainstMe-a.winsAgainstMe)[0]||null,mostIBeat:rows.filter(r=>r.myWins).sort((a,b)=>b.myWins-a.myWins)[0]||null};
}

function computeHomeDashboard() {
  const db = loadDB();
  const players = db.players;
  const totalGoals = players.reduce((s, p) => s + p.career.goals, 0);
  const totalMatches = db.tournaments.reduce((s, t) => s + t.matches.filter(m => m.played).length, 0);
  const topScorer = players.slice().sort((a, b) => b.career.goals - a.career.goals)[0] || null;

  const ongoing = ongoingTournaments().slice().sort((a, b) => b.createdAt - a.createdAt);
  const ct = ongoing[0] || null;

  let topPlayersInCurrent = [];
  if (ct) {
    const goalsByPlayer = {};
    ct.playerIds.forEach(id => { goalsByPlayer[id] = 0; });
    ct.matches.forEach(m => {
      if (!m.played || m.isBye) return;
      if (m.homeId) goalsByPlayer[m.homeId] = (goalsByPlayer[m.homeId] || 0) + (m.homeGoals || 0);
      if (m.awayId) goalsByPlayer[m.awayId] = (goalsByPlayer[m.awayId] || 0) + (m.awayGoals || 0);
    });
    topPlayersInCurrent = ct.playerIds
      .map(id => ({ id, goals: goalsByPlayer[id] || 0 }))
      .sort((a, b) => b.goals - a.goals)
      .slice(0, 3);
  }

  let lastMatch = null;
  db.tournaments.forEach(t => {
    t.matches.forEach(m => {
      if (m.played && !m.isBye && m.playedAt && (!lastMatch || m.playedAt > lastMatch.playedAt)) lastMatch = m;
    });
  });

  return {
    totalGoals,
    totalMatches,
    playerCount: players.length,
    topScorer: topScorer ? { id: topScorer.id, goals: topScorer.career.goals, matches: topScorer.career.matchesPlayed } : null,
    currentTournament: ct ? {
      id: ct.id, name: ct.name, logo: ct.logo,
      matchesPlayed: ct.matches.filter(m => m.played).length,
      matchesTotal: ct.matches.filter(m => !m.isBye).length,
      playerCount: ct.playerIds.length,
    } : null,
    topPlayersInCurrent,
    lastMatch: lastMatch ? { homeId: lastMatch.homeId, awayId: lastMatch.awayId, homeGoals: lastMatch.homeGoals, awayGoals: lastMatch.awayGoals } : null,
    unreadNotifications: (db.notifications || []).filter(n => !n.read).length,
  };
}

function computeWinProbabilities(t) {
  const probs = {};
  if (t.type === "league") {
    const rows = computeStandings(t);
    if (!rows.length) return probs;
    let sum = 0;
    const proj = {};
    rows.forEach(r => {
      const remaining = t.matches.filter(m => !m.played && (m.homeId === r.id || m.awayId === r.id)).length;
      const ppg = r.played ? r.pts / r.played : 1.3;
      proj[r.id] = Math.max(0.15, r.pts + remaining * ppg + r.gd * 0.06);
      sum += proj[r.id];
    });
    rows.forEach(r => { probs[r.id] = Math.round((proj[r.id] / sum) * 1000) / 10; });
    return probs;
  }
  if (t.type === "cup" && !t.matches.some(m => m.stage === "knockout")) {
    const groupCount = (t.groups || []).length || 1;
    (t.groups || []).forEach((g, gi) => {
      const rows = computeGroupStandings(t, gi);
      if (!rows.length) return;
      let sum = 0;
      const proj = {};
      rows.forEach(r => {
        const remaining = t.matches.filter(m => m.stage === "group" && m.groupIndex === gi && !m.played && (m.homeId === r.id || m.awayId === r.id)).length;
        const ppg = r.played ? r.pts / r.played : 1.3;
        proj[r.id] = Math.max(0.15, r.pts + remaining * ppg + r.gd * 0.06);
        sum += proj[r.id];
      });
      rows.forEach(r => { probs[r.id] = Math.round((proj[r.id] / sum) * (100 / groupCount) * 10) / 10; });
    });
    return probs;
  }
  // knockout stage — either a pure knockout tournament, or a cup that has
  // reached its bracket phase
  const koMatches = t.matches.filter(m => m.stage === "knockout" || t.type === "knockout");
  if (!koMatches.length) return probs;
  const tieIds = [...new Set(koMatches.map(m => m.tieId))];
  const eliminated = new Set();
  tieIds.forEach(tid => {
    const agg = tieAggregate(t, tid);
    if (agg && agg.allPlayed && agg.winner) {
      const loser = agg.teamA === agg.winner ? agg.teamB : agg.teamA;
      if (loser) eliminated.add(loser);
    }
  });
  const pool = t.type === "knockout" ? t.playerIds : [...new Set(koMatches.flatMap(m => [m.homeId, m.awayId]).filter(Boolean))];
  const alive = pool.filter(id => id && !eliminated.has(id));
  if (!alive.length) return probs;
  const weight = {};
  alive.forEach(id => { weight[id] = 1; });
  t.matches.forEach(m => {
    if (!m.played || m.isBye) return;
    if (alive.includes(m.homeId)) weight[m.homeId] += (m.homeGoals || 0) * 0.4;
    if (alive.includes(m.awayId)) weight[m.awayId] += (m.awayGoals || 0) * 0.4;
  });
  const total = alive.reduce((s, id) => s + weight[id], 0);
  alive.forEach(id => { probs[id] = Math.round((weight[id] / total) * 1000) / 10; });
  return probs;
}

function liveMatchPrediction(t, m) {
  if (!m.homeId || !m.awayId || m.isBye) return null;
  const probs = computeWinProbabilities(t);
  const hp = probs[m.homeId] || 0, ap = probs[m.awayId] || 0;
  return Math.abs(hp - ap) < 0.5 ? null : (hp > ap ? m.homeId : m.awayId);
}

function ensureMatchPrediction(t, m) {
  if (m.predictedWinnerId !== undefined) return m.predictedWinnerId;
  m.predictedWinnerId = liveMatchPrediction(t, m);
  saveDB();
  return m.predictedWinnerId;
}

function computeGlobalStatistics() {
  const db = loadDB();
  const players = db.players;
  const stat = (label, icon, value, sub) => ({ label, icon, value, sub: sub || "" });
  const withMin = (arr, minMatches) => arr.filter(p => p.career.matchesPlayed >= minMatches);
  const top = (arr, fn, dir = "max") => {
    if (!arr.length) return null;
    return arr.slice().sort((a, b) => dir === "max" ? fn(b) - fn(a) : fn(a) - fn(b))[0];
  };
  const named = p => p ? p.name : "—";

  const totalMatches = db.tournaments.reduce((s, t) => s + t.matches.filter(m => m.played).length, 0);
  const totalGoals = players.reduce((s, p) => s + p.career.goals, 0);
  const totalCleanSheets = players.reduce((s, p) => s + p.career.cleanSheets, 0);

  const list = [];
  const topScorer = top(players, p => p.career.goals);
  list.push(stat("أكثر لاعب تسجيلاً", STAT_ICONS["⚽"], named(topScorer), topScorer ? `${topScorer.career.goals} هدف` : ""));

  const mostConceded = top(players, p => p.career.goalsConceded);
  list.push(stat("أكثر لاعب استقبالاً للأهداف", STAT_ICONS["🥅"], named(mostConceded), mostConceded ? `${mostConceded.career.goalsConceded} هدف` : ""));

  const mostCS = top(players, p => p.career.cleanSheets);
  list.push(stat("أكثر شباك نظيفة", STAT_ICONS["🧤"], named(mostCS), mostCS ? `${mostCS.career.cleanSheets} شباك` : ""));

  const mostWins = top(players, p => p.career.wins);
  list.push(stat("أكثر لاعب فوزاً", STAT_ICONS["✅"], named(mostWins), mostWins ? `${mostWins.career.wins} فوز` : ""));

  const mostDraws = top(players, p => p.career.draws);
  list.push(stat("أكثر لاعب تعادلاً", STAT_ICONS["🤝"], named(mostDraws), mostDraws ? `${mostDraws.career.draws} تعادل` : ""));

  const mostLosses = top(players, p => p.career.losses);
  list.push(stat("أكثر لاعب خسارةً", STAT_ICONS["❌"], named(mostLosses), mostLosses ? `${mostLosses.career.losses} خسارة` : ""));

  const biggestWinP = top(players.filter(p => p.career.biggestWin), p => p.career.biggestWin.margin);
  list.push(stat("أكبر نتيجة فوز", STAT_ICONS["💥"], biggestWinP ? `${named(biggestWinP)} (${biggestWinP.career.biggestWin.score})` : "—", biggestWinP ? `ضد ${biggestWinP.career.biggestWin.opponent}` : ""));

  const bestAttack = top(withMin(players, 3), p => p.career.goals / p.career.matchesPlayed);
  list.push(stat("أفضل هجوم (معدل)", STAT_ICONS["🎯"], named(bestAttack), bestAttack ? `${(bestAttack.career.goals / bestAttack.career.matchesPlayed).toFixed(2)} هدف/مباراة` : ""));

  const bestDefense = top(withMin(players, 3), p => p.career.goalsConceded / p.career.matchesPlayed, "min");
  list.push(stat("أفضل دفاع (معدل)", STAT_ICONS["🛡"], named(bestDefense), bestDefense ? `${(bestDefense.career.goalsConceded / bestDefense.career.matchesPlayed).toFixed(2)} هدف/مباراة` : ""));

  const mostHatt = top(players, p => p.career.hattricks);
  list.push(stat("أكثر هاتريكات", STAT_ICONS["🎩"], named(mostHatt), mostHatt ? `${mostHatt.career.hattricks}` : ""));

  const mostFive = top(players, p => p.career.fiveStars);
  list.push(stat("ملك الخماسيات", STAT_ICONS["🌟"], named(mostFive), mostFive ? `${mostFive.career.fiveStars}` : ""));

  const bestStreak = top(players, p => p.career.bestWinStreak);
  list.push(stat("أطول سلسلة انتصارات", STAT_ICONS["🔥"], named(bestStreak), bestStreak ? `${bestStreak.career.bestWinStreak} مباراة` : ""));

  const bestUnbeaten = top(players, p => p.career.bestUnbeatenStreak);
  list.push(stat("أطول سلسلة بلا هزيمة", STAT_ICONS["🛡"], named(bestUnbeaten), bestUnbeaten ? `${bestUnbeaten.career.bestUnbeatenStreak} مباراة` : ""));

  const mostTitles = top(players, p => p.career.tournamentsWon);
  list.push(stat("أكثر لاعب حصد بطولات", STAT_ICONS["👑"], named(mostTitles), mostTitles ? `${mostTitles.career.tournamentsWon} لقب` : ""));

  const highestLevel = top(players, p => p.level);
  list.push(stat("أعلى مستوى", STAT_ICONS["⭐"], named(highestLevel), highestLevel ? `مستوى ${highestLevel.level}` : ""));

  const mostAchievements = top(players, p => p.career.achievements.length);
  list.push(stat("أكثر الإنجازات", STAT_ICONS["🏅"], named(mostAchievements), mostAchievements ? `${mostAchievements.career.achievements.length} إنجاز` : ""));

  list.push(stat("إجمالي المباريات الملعوبة", STAT_ICONS["📋"], totalMatches));
  list.push(stat("إجمالي الأهداف المسجلة", STAT_ICONS["⚽"], totalGoals));
  list.push(stat("إجمالي الشباك النظيفة", STAT_ICONS["🧤"], totalCleanSheets));
  list.push(stat("متوسط الأهداف لكل مباراة", STAT_ICONS["📊"], totalMatches ? (totalGoals / totalMatches).toFixed(2) : "0"));
  list.push(stat("عدد اللاعبين المسجلين", STAT_ICONS["👥"], players.length));
  list.push(stat("عدد البطولات المكتملة", STAT_ICONS["🏆"], db.tournaments.filter(t => t.status === "completed").length));
  list.push(stat("عدد البطولات الجارية", STAT_ICONS["▶"], db.tournaments.filter(t => t.status === "ongoing").length));
  list.push(stat("عدد المواسم", STAT_ICONS["📅"], db.seasons.length));

  players.forEach(() => {}); // noop guard
  const winPctP = top(withMin(players, 3), p => p.career.wins / p.career.matchesPlayed);
  list.push(stat("أعلى نسبة فوز", STAT_ICONS["📈"], named(winPctP), winPctP ? `${Math.round(100 * winPctP.career.wins / winPctP.career.matchesPlayed)}%` : ""));

  const scoringRateP = top(withMin(players, 3), p => p.career.goals / p.career.matchesPlayed);
  list.push(stat("أعلى نسبة تسجيل", STAT_ICONS["🎯"], named(scoringRateP), scoringRateP ? `${(scoringRateP.career.goals / scoringRateP.career.matchesPlayed).toFixed(2)} هدف/مباراة` : ""));

  const csRateP = top(withMin(players, 3), p => p.career.cleanSheets / p.career.matchesPlayed);
  list.push(stat("أعلى نسبة شباك نظيفة", STAT_ICONS["🧤"], named(csRateP), csRateP ? `${Math.round(100 * csRateP.career.cleanSheets / csRateP.career.matchesPlayed)}%` : ""));

  // most exciting match: combines how advanced the round is (closer to the
  // final = more exciting) with the total goals scored in that match
  let bestMatch = null, bestScore = -1, bestMatchPlayers = null, bestMatchTotalGoals = 0, bestMatchStageLabel = "";
  db.tournaments.forEach(t => {
    const koMatches = t.matches.filter(m => m.stage === "knockout");
    const maxKoRound = koMatches.length ? koMatches.reduce((mx, x) => Math.max(mx, x.round), 1) : 0;
    t.matches.filter(m => m.played && m.homeId && m.awayId && m.homeId !== "__BYE__" && m.awayId !== "__BYE__").forEach(m => {
      const totalGoals = (m.homeGoals || 0) + (m.awayGoals || 0);
      let roundWeight = 0;
      let stageLabel = m.stage === "group" ? "دور المجموعات" : (t.type === "league" ? "الدوري" : "");
      if (m.stage === "knockout" && maxKoRound > 0) {
        roundWeight = m.round / maxKoRound;
        const roundsFromFinal = maxKoRound - m.round;
        stageLabel = roundsFromFinal === 0 ? "النهائي"
          : roundsFromFinal === 1 ? "نصف النهائي"
          : roundsFromFinal === 2 ? "ربع النهائي"
          : `دور الـ${Math.pow(2, roundsFromFinal + 1)}`;
      }
      const score = roundWeight * 1000 + totalGoals;
      if (score > bestScore) {
        bestScore = score; bestMatch = m; bestMatchTotalGoals = totalGoals;
        bestMatchPlayers = [getPlayer(m.homeId), getPlayer(m.awayId)];
        bestMatchStageLabel = stageLabel;
      }
    });
  });
  list.push(stat("أكثر مباراة إثارة", STAT_ICONS["🎢"],
    bestMatch ? `${named(bestMatchPlayers[0])} ${bestMatch.homeGoals}-${bestMatch.awayGoals} ${named(bestMatchPlayers[1])}` : "—",
    bestMatch ? `${bestMatchStageLabel}${bestMatchStageLabel ? " · " : ""}${bestMatchTotalGoals} أهداف مجمعة` : ""));

  // most faced opponent pair
  const pairCount = {};
  db.tournaments.forEach(t => t.matches.filter(m => m.played && m.homeId !== "__BYE__" && m.awayId !== "__BYE__").forEach(m => {
    const key = [m.homeId, m.awayId].sort().join("|");
    pairCount[key] = (pairCount[key] || 0) + 1;
  }));
  let bestPairKey = null, bestPairN = 0;
  Object.entries(pairCount).forEach(([k, n]) => { if (n > bestPairN) { bestPairN = n; bestPairKey = k; } });
  if (bestPairKey) {
    const [id1, id2] = bestPairKey.split("|");
    list.push(stat("أكثر مواجهة متكررة", STAT_ICONS["⚔"], `${named(getPlayer(id1))} × ${named(getPlayer(id2))}`, `${bestPairN} مباريات`));
  } else {
    list.push(stat("أكثر مواجهة متكررة", STAT_ICONS["⚔"], "—"));
  }

  // head-to-head domination: player with best win record vs a single frequent rival
  let domName = "—", domSub = "";
  const h2h = {}; // "a>b" wins of a over b
  db.tournaments.forEach(t => t.matches.filter(m => m.played && m.homeId !== "__BYE__" && m.awayId !== "__BYE__").forEach(m => {
    if (m.homeGoals > m.awayGoals) h2h[`${m.homeId}>${m.awayId}`] = (h2h[`${m.homeId}>${m.awayId}`] || 0) + 1;
    else if (m.awayGoals > m.homeGoals) h2h[`${m.awayId}>${m.homeId}`] = (h2h[`${m.awayId}>${m.homeId}`] || 0) + 1;
  }));
  let bestDomKey = null, bestDomN = 0;
  Object.entries(h2h).forEach(([k, n]) => { if (n > bestDomN) { bestDomN = n; bestDomKey = k; } });
  if (bestDomKey) {
    const [winner, loser] = bestDomKey.split(">");
    domName = `فوز ${named(getPlayer(winner))} على ${named(getPlayer(loser))}`;
    domSub = `${bestDomN} انتصارات`;
  }
  list.push(stat("أكثر لاعب فاز عليه لاعب آخر", STAT_ICONS["🎯"], domName, domSub));

  const mostBonus = top(players, p => p.career.bonusCount);
  list.push(stat("أكثر لاعب حصل على Bonus", STAT_ICONS["🎁"], named(mostBonus), mostBonus ? `${mostBonus.career.bonusCount}` : ""));

  const mostMatches = top(players, p => p.career.matchesPlayed);
  list.push(stat("أكثر لاعب لعب مباريات", STAT_ICONS["📋"], named(mostMatches), mostMatches ? `${mostMatches.career.matchesPlayed} مباراة` : ""));

  const totalXP = players.reduce((s, p) => s + p.xp + xpForLevel(p.level) * (p.level - 1), 0);
  list.push(stat("إجمالي نقاط الخبرة بالموقع", STAT_ICONS["🧠"], totalXP));

  const avgGoalsPerPlayer = players.length ? (totalGoals / players.length).toFixed(1) : "0";
  list.push(stat("متوسط الأهداف لكل لاعب", STAT_ICONS["⚽"], avgGoalsPerPlayer));

  const drawRate = totalMatches ? Math.round(100 * db.tournaments.reduce((s, t) => s + t.matches.filter(m => m.played && m.homeGoals === m.awayGoals).length, 0) / totalMatches) : 0;
  list.push(stat("نسبة التعادلات", STAT_ICONS["🤝"], `${drawRate}%`));

  const cleanSheetRate = totalMatches ? Math.round(100 * totalCleanSheets / (totalMatches * 2)) : 0;
  list.push(stat("نسبة الشباك النظيفة", STAT_ICONS["🧤"], `${cleanSheetRate}%`));

  const goalfest = db.tournaments.reduce((s, t) => s + t.matches.filter(m => m.played && ((m.homeGoals || 0) + (m.awayGoals || 0)) >= 5).length, 0);
  list.push(stat("مباريات بـ 5 أهداف فأكثر", STAT_ICONS["🎆"], goalfest));

  const cleanTournaments = db.tournaments.filter(t => t.status === "completed").length;
  list.push(stat("بطولات مكتملة بالكامل", STAT_ICONS["🏁"], cleanTournaments));

  const mostLevels = players.reduce((s, p) => s + p.level, 0);
  list.push(stat("مجموع مستويات كل اللاعبين", STAT_ICONS["⭐"], mostLevels));

  return list;
}

function computeTournamentStatistics(t) {
  const standings = computeStandings(t);
  const stat = (label, icon, value, sub) => ({ label, icon, value, sub: sub || "" });
  const list = [];
  const played = t.matches.filter(m => m.played);
  const totalGoals = played.reduce((s, m) => s + (m.homeGoals || 0) + (m.awayGoals || 0), 0);
  list.push(stat("مباريات ملعوبة", STAT_ICONS["📋"], `${played.length}/${t.matches.length}`));
  list.push(stat("إجمالي الأهداف", STAT_ICONS["⚽"], totalGoals));
  list.push(stat("متوسط الأهداف/مباراة", STAT_ICONS["📊"], played.length ? (totalGoals / played.length).toFixed(2) : "0"));
  if (standings.length) {
    const leader = standings[0];
    list.push(stat("المتصدر الحالي", STAT_ICONS["👑"], `${getPlayer(leader.id)?.name || "—"}`, `${leader.pts} نقطة`));
    const bestAtk = standings.slice().sort((a, b) => b.gf - a.gf)[0];
    list.push(stat("أفضل هجوم", STAT_ICONS["🎯"], getPlayer(bestAtk.id)?.name || "—", `${bestAtk.gf} هدف`));
    const bestDef = standings.slice().sort((a, b) => a.ga - b.ga)[0];
    list.push(stat("أفضل دفاع", STAT_ICONS["🛡"], getPlayer(bestDef.id)?.name || "—", `${bestDef.ga} هدف مستقبل`));
  }
  const goalfest = played.filter(m => (m.homeGoals + m.awayGoals) >= 5).length;
  list.push(stat("مباريات حماسية (5+ أهداف)", STAT_ICONS["🎆"], goalfest));
  return list;
}

function computeHeadToHead(playerId1, playerId2) {
  const db = loadDB();
  const p1 = getPlayer(playerId1), p2 = getPlayer(playerId2);
  const meetings = [];

  db.tournaments.forEach(t => {
    t.matches
      .filter(m => m.played && ((m.homeId === playerId1 && m.awayId === playerId2) || (m.homeId === playerId2 && m.awayId === playerId1)))
      .forEach(m => {
        const p1IsHome = m.homeId === playerId1;
        const p1Goals = p1IsHome ? m.homeGoals : m.awayGoals;
        const p2Goals = p1IsHome ? m.awayGoals : m.homeGoals;
        let winnerId = null;
        if (p1Goals > p2Goals) winnerId = playerId1;
        else if (p2Goals > p1Goals) winnerId = playerId2;
        else if (m.penaltyWinner) winnerId = m.penaltyWinner;
        meetings.push({
          tournamentName: t.name, tournamentId: t.id, tournamentLogo: t.logo, leagueId: t.leagueId,
          p1Goals, p2Goals, winnerId, decidedByPenalty: !!m.penaltyWinner && p1Goals === p2Goals,
          stage: m.stage || (t.type === "league" ? "league" : "knockout"),
          date: t.completedAt || t.createdAt,
        });
      });
  });

  meetings.sort((a, b) => b.date - a.date);

  const summary = { totalMeetings: meetings.length, p1Wins: 0, p2Wins: 0, draws: 0, p1Goals: 0, p2Goals: 0 };
  meetings.forEach(m => {
    summary.p1Goals += m.p1Goals;
    summary.p2Goals += m.p2Goals;
    if (m.winnerId === playerId1) summary.p1Wins += 1;
    else if (m.winnerId === playerId2) summary.p2Wins += 1;
    else summary.draws += 1;
  });

  return { p1, p2, meetings, summary };
}

function hallOfFameData() {
  const db = loadDB();
  const champions = db.tournaments
    .filter(t => t.status === "completed" && t.awards && t.awards.champion)
    .map(t => ({ tournament: t.name, logo: t.logo, leagueId: t.leagueId, playerId: t.awards.champion, date: t.completedAt }))
    .sort((a, b) => b.date - a.date);

  const rankings = db.players.slice().sort((a, b) =>
    (b.career.tournamentsWon - a.career.tournamentsWon) ||
    (b.career.goals - a.career.goals) ||
    (b.level - a.level)
  );

  return { champions, rankings };
}
