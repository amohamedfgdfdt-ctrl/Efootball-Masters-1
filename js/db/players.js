function blankCareer() {
  return {
    tournamentsPlayed: 0, tournamentsWon: 0,
    matchesPlayed: 0, wins: 0, draws: 0, losses: 0,
    goals: 0, goalsConceded: 0, cleanSheets: 0,
    hattricks: 0, fiveStars: 0,
    biggestWin: null, // {score:"5-0", opponent, date}
    currentWinStreak: 0, bestWinStreak: 0,
    currentUnbeatenStreak: 0, bestUnbeatenStreak: 0,
    bonusCount: 0,
    achievements: [],
  };
}

function createPlayer({ name, team, avatar, teamCatalog, teamId }) {
  const db = loadDB();
  const clean = String(name || "").trim();
  // Never create a second active player with the same name.
  const duplicate = db.players.find(p =>
    !p.archivedAt && p.status !== "archived" && String(p.name || "").trim().toLowerCase() === clean.toLowerCase()
  );
  if (duplicate) return duplicate;
  const player = {
    id: uid("plr"),
    name: clean,
    team: (team || "").trim(),
    teamCatalog: teamCatalog || null,
    teamId: teamId || null,
    avatar: avatar || "👤",
    level: 1,
    xp: 0,
    career: blankCareer(),
    createdAt: Date.now(),
  };
  db.players.push(player);
  saveDB();
  return player;
}

function getPlayer(id) {
  return loadDB().players.find(p => p.id === id);
}

function allPlayers() {
  return loadDB().players.filter(player => !player.archivedAt && player.status !== "archived")
    .slice().sort((a, b) => a.name.localeCompare(b.name, "ar"));
}

function archivePlayer(id) {
  const player = loadDB().players.find(p => p.id === id);
  if (!player || player.archivedAt || player.status === "archived") return false;
  player.status = "archived";
  player.archivedAt = Date.now();
  // Keep all tournament rosters and match records intact so standings and points remain unchanged.
  saveDB();
  pushNotification("تمت أرشفة اللاعب: " + player.name, "📦");
  return true;
}

function removePlayerPermanently(id) {
  const db = loadDB();
  const idx = db.players.findIndex(p => p.id === id);
  if (idx < 0) return false;
  const player = db.players[idx];
  db.players.splice(idx, 1);
  // Keep every tournament consistent: drop him from rosters, groups and matches.
  (db.tournaments || []).forEach(t => {
    if (Array.isArray(t.playerIds)) t.playerIds = t.playerIds.filter(x => x !== id);
    if (t.playerTeams && t.playerTeams[id]) delete t.playerTeams[id];
    (t.groups || []).forEach(g => { if (Array.isArray(g.playerIds)) g.playerIds = g.playerIds.filter(x => x !== id); });
    if (Array.isArray(t.matches)) t.matches = t.matches.filter(m => m.homeId !== id && m.awayId !== id);
  });
  saveDB();
  pushNotification("تم حذف اللاعب: " + player.name, "🗑️");
  return true;
}

function deletePlayer(id) { return removePlayerPermanently(id); }

function tournamentsInvolvingPlayer(id) {
  return loadDB().tournaments.filter(t => t.playerIds.includes(id));
}

function addXP(player, amount) {
  player.xp += amount;
  let leveled = false;
  while (player.xp >= xpForLevel(player.level)) {
    player.xp -= xpForLevel(player.level);
    player.level += 1;
    leveled = true;
  }
  if (leveled) pushNotification(`${player.name} وصل إلى المستوى ${player.level}!`, "📈");
  return leveled;
}

function checkAchievements(player) {
  const unlocked = [];
  ACHIEVEMENTS.forEach(a => {
    if (!player.career.achievements.includes(a.id) && a.check(player)) {
      player.career.achievements.push(a.id);
      unlocked.push(a);
      pushNotification(`إنجاز جديد: ${a.name}`, "🏅");
      addXP(player, 50);
    }
  });
  return unlocked;
}

function computePlayerPerformanceTimeline(playerId) {
  const db = loadDB();
  const completed = db.tournaments
    .filter(t => t.status === "completed" && t.playerIds.includes(playerId) && t.completedAt)
    .sort((a, b) => a.completedAt - b.completedAt);
  return completed.map(t => {
    let goals = 0, matchesPlayed = 0, wins = 0;
    t.matches.forEach(m => {
      if (!m.played) return;
      if (m.homeId === playerId) {
        goals += (m.homeGoals || 0); matchesPlayed++;
        if ((m.homeGoals || 0) > (m.awayGoals || 0)) wins++;
      } else if (m.awayId === playerId) {
        goals += (m.awayGoals || 0); matchesPlayed++;
        if ((m.awayGoals || 0) > (m.homeGoals || 0)) wins++;
      }
    });
    const winRate = matchesPlayed ? Math.round((wins / matchesPlayed) * 100) : 0;
    return { name: t.name, date: t.completedAt, goals, matchesPlayed, wins, winRate };
  });
}

function computePlayerMuseum(playerId) {
  const p = getPlayer(playerId);
  if (!p) return null;
  const db = loadDB();
  const completed = db.tournaments.filter(t => t.status === "completed" && t.awards);

  const trophies = completed
    .filter(t => t.awards.champion === playerId)
    .map(t => ({ id: t.id, name: t.name, logo: t.logo, date: t.completedAt, leagueId: t.leagueId, type: t.type }))
    .sort((a, b) => b.date - a.date);

  const AWARD_DEFS = [
    { key: "topScorer",    label: "هداف البطولة", icon: "⚽" },
    { key: "bestDefense",  label: "أفضل دفاع",    icon: "🛡" },
    { key: "bestGK",       label: "أفضل حارس",    icon: "🧤" },
    { key: "fiveStarKing", label: "ملك الخماسيات", icon: "🌟" },
  ];
  const awards = [];
  completed.forEach(t => {
    AWARD_DEFS.forEach(def => {
      if (t.awards[def.key] === playerId) {
        awards.push({ label: def.label, icon: def.icon, tournament: t.name, date: t.completedAt });
      }
    });
  });
  awards.sort((a, b) => b.date - a.date);

  const achievements = ACHIEVEMENTS.map(a => ({
    id: a.id, name: a.name, desc: a.desc, icon: a.icon,
    unlocked: p.career.achievements.includes(a.id),
  }));

  return { player: p, trophies, awards, achievements, rating: computePlayerCardRating(p) };
}
