function createTournament(cfg) {
  const db = loadDB();
  const t = {
    id: uid("trn"),
    name: cfg.name,
    logo: cfg.logo || "🏆",
    type: cfg.type,                 // 'league' | 'cup' | 'knockout'
    leagueId: cfg.leagueId || null, // if type === 'league' or 'cup'
    customLeagueName: cfg.customLeagueName || null,
    legMode: cfg.legMode || "single", // 'single' | 'double'
    pointsSystem: cfg.pointsSystem || { win: 3, draw: 1, loss: 0, bonusFiveGoals: false, bonusCleanSheet: false },
    playerIds: cfg.playerIds.slice(),
    playerTeams: cfg.playerTeams || null, // { playerId: { catalog, id } } — per-tournament team override
    matches: [],
    groups: null,             // set for type === 'cup'
    qualifiersPerGroup: null, // set for type === 'cup'
    standingsHistory: [], // snapshots for rank-change arrows
    status: "ongoing",
    organizerUid: getCloudUser()?.uid || null,
    groupCode: null,
    withdrawnPlayerIds: [],
    createdAt: Date.now(),
    completedAt: null,
    awards: null,
    seasonId: cfg.seasonId || null,
    knockoutChampion: null,
    knockoutRunnerUp: null,
  };
  if (t.type === "knockout") {
    t.matches = generateKnockout(t.playerIds, t.legMode === "double");
  } else if (t.type === "cup") {
    const { groups, qualifiersPerGroup } = generateCupGroups(t.playerIds, cfg.groupSize, cfg.qualifiersPerGroup);
    t.groups = groups;
    t.qualifiersPerGroup = qualifiersPerGroup;
    t.matches = generateCupMatches(groups);
  } else {
    t.matches = generateRoundRobin(t.playerIds, t.legMode === "double");
  }
  db.tournaments.push(t);
  const db2 = loadDB();
  db2.players.forEach(p => {
    if (t.playerIds.includes(p.id)) {
      p.career.tournamentsPlayed += 1;
    }
  });
  saveDB();
  pushNotification(`تم إنشاء بطولة جديدة: ${t.name}`, "🏆");
  return t;
}

function getTournament(id) {
  return loadDB().tournaments.find(t => t.id === id);
}

function ongoingTournaments() {
  return loadDB().tournaments.filter(t => t.status === "ongoing").sort((a, b) => b.createdAt - a.createdAt);
}

function completedTournaments() {
  return loadDB().tournaments.filter(t => t.status === "completed").sort((a, b) => b.completedAt - a.completedAt);
}

function duplicateTournament(id){
  const source=getTournament(id);if(!source)return null;
  return createTournament({name:source.name+" (نسخة)",logo:source.logo,type:source.type,leagueId:source.leagueId,customLeagueName:source.customLeagueName,legMode:source.legMode,pointsSystem:JSON.parse(JSON.stringify(source.pointsSystem||{win:3,draw:1,loss:0})),playerIds:source.playerIds.filter(pid=>pid!=="__BYE__"),playerTeams:source.playerTeams?JSON.parse(JSON.stringify(source.playerTeams)):null,groupSize:source.groups?.[0]?.playerIds?.length||4,qualifiersPerGroup:source.qualifiersPerGroup||2});
}

function withdrawPlayerFromTournament(tournamentId,playerId){
  const t=getTournament(tournamentId);if(!t||!t.playerIds.includes(playerId))return false;
  t.withdrawnPlayerIds=Array.isArray(t.withdrawnPlayerIds)?t.withdrawnPlayerIds:[];
  if(t.withdrawnPlayerIds.includes(playerId))return true;
  t.withdrawnPlayerIds.push(playerId);
  const affected=t.matches.filter(m=>!m.played&&(m.homeId===playerId||m.awayId===playerId));
  affected.forEach(m=>recordResult(t.id,m.id,m.homeId===playerId?0:3,m.awayId===playerId?0:3));
  saveDB();return true;
}

function addLatePlayerToTournament(tournamentId,playerId){
  const t=getTournament(tournamentId);if(!t||t.status!=="ongoing"||t.playerIds.includes(playerId)||!getPlayer(playerId))return false;
  const active=t.playerIds.filter(id=>id!=="__BYE__"&&!(t.withdrawnPlayerIds||[]).includes(id));
  if(t.type==="league"){
    const start=t.matches.reduce((max,m)=>Math.max(max,m.round||0),0)+1;t.playerIds.push(playerId);
    active.forEach((opponent,index)=>t.matches.push({id:uid("m"),round:start+index,homeId:playerId,awayId:opponent,homeGoals:null,awayGoals:null,played:false,leg:1,lateJoin:true}));
  }else if(t.type==="cup"){
    const gi=t.groups.reduce((best,g,i)=>g.playerIds.length<t.groups[best].playerIds.length?i:best,0),group=t.groups[gi];
    const start=t.matches.filter(m=>m.stage==="group").reduce((max,m)=>Math.max(max,m.round||0),0)+1;
    t.playerIds.push(playerId);group.playerIds.push(playerId);
    t.matches=t.matches.filter(m=>m.stage!=="knockout");
    group.playerIds.filter(id=>id!==playerId).forEach((opponent,index)=>t.matches.push({id:uid("m"),round:start+index,homeId:playerId,awayId:opponent,homeGoals:null,awayGoals:null,played:false,leg:1,stage:"group",groupIndex:gi,lateJoin:true}));
    t.knockoutChampion=null;t.knockoutRunnerUp=null;
  }else return false;
  saveDB();return true;
}

function deleteTournament(id) {
  const db = loadDB();
  const t = db.tournaments.find(x => x.id === id);
  db.tournaments = db.tournaments.filter(x => x.id !== id);
  db.seasons.forEach(s => { s.tournamentIds = s.tournamentIds.filter(tid => tid !== id); });
  if (t) {
    // Keep a full snapshot in the archive so a deleted tournament can still be
    // reviewed later from the history page (never silently lose data).
    db.archivedTournaments = Array.isArray(db.archivedTournaments) ? db.archivedTournaments : [];
    const snapshot = JSON.parse(JSON.stringify(t));
    snapshot.status = "deleted";
    snapshot.deletedAt = Date.now();
    db.archivedTournaments.unshift(snapshot);
    db.archivedTournaments = db.archivedTournaments.slice(0, 60);
  }
  saveDB();
  recomputeCareerStatsForTournament(); // refresh all player stats now that this tournament is gone
  if (t) pushNotification(`تم حذف بطولة: ${t.name}`, "🗑");
}

function recordResult(tournamentId, matchId, homeGoals, awayGoals, penaltyHome, penaltyAway) {
  const t = getTournament(tournamentId);
  if (!t) return false;
  const m = t.matches.find(mm => mm.id === matchId);
  if (!m) return false;
  const valid = v => Number.isInteger(v) && v >= 0 && v <= 99;
  if (!valid(homeGoals) || !valid(awayGoals)) return false;
  if (m.isBye) return false;
  m.homeGoals = homeGoals;
  m.awayGoals = awayGoals;
  m.played = true;
  m.playedAt = Date.now();
  if (m.stage === "knockout") {
    const agg = tieAggregate(t, m.tieId);
    if (agg && agg.allPlayed && agg.aggA === agg.aggB && penaltyHome != null && penaltyAway != null) {
      m.penaltyHome = penaltyHome;
      m.penaltyAway = penaltyAway;
      m.penaltyWinner = penaltyHome > penaltyAway ? m.homeId : m.awayId;
    } else {
      m.penaltyHome = null; m.penaltyAway = null; m.penaltyWinner = null;
    }
  }
  if (t.type === "cup") {
    progressCupFromGroupsToKnockout(t); // no-op unless the group stage just completed
  }
  progressKnockout(t); // no-op unless a full knockout round was just decided
  recomputeCareerStatsForTournament(t);
  if (t.type !== "cup") snapshotStandings(t);
  saveDB();
  return true;
}

function clearResult(tournamentId, matchId) {
  const t = getTournament(tournamentId);
  const m = t.matches.find(mm => mm.id === matchId);
  if (!m) return;
  if (m.isBye) return; // byes cannot be edited
  m.homeGoals = null; m.awayGoals = null; m.played = false;
  m.penaltyWinner = null; m.penaltyHome = null; m.penaltyAway = null;
  if (m.stage === "knockout") {
    // clearing any leg invalidates a previously-decided shootout for the
    // whole tie, so wipe penalty data off every leg sharing this tieId
    tieMatches(t, m.tieId).forEach(x => { x.penaltyWinner = null; x.penaltyHome = null; x.penaltyAway = null; });
    pruneKnockoutAfterRound(t, m.round);
  } else if (m.stage === "group" && t.matches.some(x => x.stage === "knockout")) {
    // editing a group score after the bracket was already seeded invalidates
    // it — wipe the knockout stage so it gets regenerated once groups settle
    t.matches = t.matches.filter(x => x.stage !== "knockout");
    t.knockoutChampion = null;
    t.knockoutRunnerUp = null;
  }
  recomputeCareerStatsForTournament(t);
  saveDB();
}

function recomputeCareerStatsForTournament(t) {
  const db = loadDB();

  // Simplify: fully rebuild each player's career totals from scratch across
  // ALL tournaments they appear in, each time a result changes. This keeps
  // numbers always consistent even after editing old scores. Achievements
  // already unlocked are preserved so recompute never re-awards XP/coins.
  db.players.forEach(p => {
    const keepAchievements = (p.career && p.career.achievements) ? p.career.achievements.slice() : [];
    p.career = blankCareer();
    p.career.achievements = keepAchievements;
  });

  db.tournaments.forEach(trn => {
    const perPlayer = {};
    trn.playerIds.filter(id => id !== "__BYE__").forEach(id => (perPlayer[id] = { streak: 0, unbeaten: 0 }));

    trn.matches
      .filter(m => m.played && m.homeId !== "__BYE__" && m.awayId !== "__BYE__" && m.homeId && m.awayId)
      .sort((a, b) => a.round - b.round)
      .forEach(m => {
        const home = getPlayer(m.homeId);
        const away = getPlayer(m.awayId);
        if (!home || !away) return;
        [ { self: home, sg: m.homeGoals, og: m.awayGoals },
          { self: away, sg: m.awayGoals, og: m.homeGoals } ].forEach(({ self, sg, og }) => {
          const c = self.career;
          c.matchesPlayed += 1;
          c.goals += sg;
          c.goalsConceded += og;
          if (og === 0) c.cleanSheets += 1;
          if (sg >= 5) c.fiveStars += 1;
          else if (sg >= 3) c.hattricks += 1;
          const margin = sg - og;
          const st = perPlayer[self.id] || { streak: 0, unbeaten: 0 };
          if (sg > og) {
            c.wins += 1; st.streak += 1; st.unbeaten += 1;
            c.bestWinStreak = Math.max(c.bestWinStreak, st.streak);
            c.bestUnbeatenStreak = Math.max(c.bestUnbeatenStreak, st.unbeaten);
            if (margin >= 4) c.bonusCount += 1; // dominant win bonus
            if (!c.biggestWin || margin > c.biggestWin.margin) {
              c.biggestWin = { score: `${sg}-${og}`, margin, opponent: (self === home ? away.name : home.name) };
            }
          } else if (sg === og) {
            c.draws += 1; st.streak = 0; st.unbeaten += 1;
            c.bestUnbeatenStreak = Math.max(c.bestUnbeatenStreak, st.unbeaten);
          } else {
            c.losses += 1; st.streak = 0; st.unbeaten = 0;
          }
          perPlayer[self.id] = st;
        });
      });
  });

  // tournament wins (based on final standings, only for completed tournaments)
  db.tournaments.filter(trn => trn.status === "completed" && trn.awards && trn.awards.champion).forEach(trn => {
    const champ = getPlayer(trn.awards.champion);
    if (champ) champ.career.tournamentsWon += 1;
  });
  // tournamentsPlayed: count distinct tournaments a player belongs to
  db.players.forEach(p => (p.career.tournamentsPlayed = 0));
  db.tournaments.forEach(trn => {
    trn.playerIds.filter(id => id !== "__BYE__").forEach(id => {
      const p = getPlayer(id);
      if (p) p.career.tournamentsPlayed += 1;
    });
  });

  // achievements + xp for goals/wins recorded this pass (idempotent: only fires once per id)
  db.players.forEach(p => checkAchievements(p));
}

function completeTournament(tournamentId) {
  const t = getTournament(tournamentId);
  if (!t) return null;
  if (t.type === "knockout" && !t.knockoutChampion) return null; // bracket not finished yet
  if (t.type === "cup" && !t.knockoutChampion) return null; // group stage or bracket not finished yet
  const standings = computeStandings(t);
  if (!standings.length) return null;

  const byGoals = standings.slice().sort((a, b) => b.gf - a.gf)[0];
  const byConceded = standings.slice().sort((a, b) => a.ga - b.ga)[0];
  const byCleanSheetPlayers = t.playerIds.filter(id => id !== "__BYE__").map(id => {
    const p = getPlayer(id);
    const cs = t.matches.filter(m => m.played &&
      ((m.homeId === id && m.awayGoals === 0) || (m.awayId === id && m.homeGoals === 0))).length;
    return { id, cs };
  }).sort((a, b) => b.cs - a.cs)[0];

  const usesBracket = t.type === "knockout" || t.type === "cup";
  const champion = usesBracket ? t.knockoutChampion : (standings[0] ? standings[0].id : null);
  const runnerUp = usesBracket ? t.knockoutRunnerUp : (standings[1] ? standings[1].id : null);
  const third = usesBracket ? null : (standings[2] ? standings[2].id : null);

  t.awards = {
    champion, runnerUp, third,
    topScorer: byGoals ? byGoals.id : null,
    bestDefense: byConceded ? byConceded.id : null,
    bestGK: byCleanSheetPlayers ? byCleanSheetPlayers.id : null,
    fiveStarKing: (() => {
      const db = loadDB();
      const list = t.playerIds.filter(id => id !== "__BYE__").map(id => {
        const p = getPlayer(id);
        return { id, n: p ? p.career.fiveStars : 0 };
      }).sort((a, b) => b.n - a.n);
      return list.length && list[0].n > 0 ? list[0].id : null;
    })(),
  };
  t.status = "completed";
  t.completedAt = Date.now();

  // rewards — champion/runner-up get top placement XP regardless of format,
  // everyone else is rewarded by league position (or participation, for knockout/cup)
  const db = loadDB();
  standings.forEach((row) => {
    const p = getPlayer(row.id);
    if (!p) return;
    let idx = 3; // default "participation" tier
    if (row.id === champion) idx = 0;
    else if (row.id === runnerUp) idx = 1;
    else if (row.id === third) idx = 2;
    else if (!usesBracket) idx = standings.findIndex(r => r.id === row.id);
    const placementXP = idx === 0 ? 300 : idx === 1 ? 180 : idx === 2 ? 120 : 60;
    addXP(p, placementXP);
  });

  recomputeCareerStatsForTournament(t); // re-run so tournamentsWon + achievements catch up
  saveDB();
  pushNotification(`انتهت بطولة ${t.name}!`, "🎉");
  return t;
}

function createSeason(name, tournamentConfigs) {
  // tournamentConfigs: array of {name, type, leagueId, legMode, pointsSystem, playerIds, rules, logo}
  const db = loadDB();
  const season = { id: uid("szn"), name, tournamentIds: [], status: "ongoing", createdAt: Date.now(), completedAt: null };
  db.seasons.push(season);
  saveDB();
  tournamentConfigs.forEach(cfg => {
    const t = createTournament({ ...cfg, seasonId: season.id });
    season.tournamentIds.push(t.id);
  });
  saveDB();
  return season;
}

function getSeason(id) { return loadDB().seasons.find(s => s.id === id); }

function allSeasons() { return loadDB().seasons.slice().sort((a, b) => b.createdAt - a.createdAt); }

function seasonTournaments(season) {
  return season.tournamentIds.map(id => getTournament(id)).filter(Boolean);
}

function computeSeasonStandings(season) {
  const trns = seasonTournaments(season);
  const table = {};
  trns.forEach(t => {
    const rows = computeStandings(t);
    rows.forEach(r => {
      if (!table[r.id]) table[r.id] = { id: r.id, pts: 0, goals: 0, cleanSheets: 0, titles: 0, played: 0 };
      table[r.id].pts += r.pts;
      table[r.id].goals += r.gf;
      table[r.id].played += r.played;
    });
    if (t.status === "completed" && t.awards && t.awards.champion) {
      if (table[t.awards.champion]) {
        table[t.awards.champion].pts += 10; // champion bonus
        table[t.awards.champion].titles += 1;
      }
    }
  });
  return Object.values(table).sort((a, b) => b.pts - a.pts || b.goals - a.goals);
}

function completeSeason(seasonId) {
  const season = getSeason(seasonId);
  if (!season) return null;
  const standings = computeSeasonStandings(season);
  season.status = "completed";
  season.completedAt = Date.now();
  season.finalStandings = standings;
  season.champion = standings.length ? standings[0].id : null;
  saveDB();
  pushNotification(`انتهى الموسم: ${season.name}`, "👑");
  return season;
}
