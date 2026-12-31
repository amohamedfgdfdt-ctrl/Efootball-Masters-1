function tieMatches(t, tieId) {
  return t.matches.filter(m => m.tieId === tieId);
}

function tieAggregate(t, tieId) {
  const legs = tieMatches(t, tieId);
  if (!legs.length) return null;
  if (legs[0].isBye) {
    return { teamA: legs[0].byeWinner, teamB: null, aggA: null, aggB: null, allPlayed: true, winner: legs[0].byeWinner, isBye: true, legs };
  }
  const teamA = legs[0].homeId, teamB = legs[0].awayId; // fixed identity regardless of leg
  const allPlayed = legs.every(m => m.played);
  let aggA = 0, aggB = 0;
  legs.forEach(m => {
    if (m.homeId === teamA) { aggA += (m.homeGoals || 0); aggB += (m.awayGoals || 0); }
    else { aggA += (m.awayGoals || 0); aggB += (m.homeGoals || 0); }
  });
  let winner = null;
  if (allPlayed) {
    if (aggA > aggB) winner = teamA;
    else if (aggB > aggA) winner = teamB;
    else {
      const decider = legs[legs.length - 1];
      winner = decider.penaltyWinner || null;
    }
  }
  return { teamA, teamB, aggA, aggB, allPlayed, winner, isBye: false, legs };
}

function knockoutWinner(m) {
  if (m.isBye) return m.byeWinner;
  if (!m.played) return null;
  if (m.homeGoals > m.awayGoals) return m.homeId;
  if (m.awayGoals > m.homeGoals) return m.awayId;
  return m.penaltyWinner || null; // draw: needs a penalty-shootout winner to proceed
}

function tieWinner(t, tieId) {
  const agg = tieAggregate(t, tieId);
  return agg ? agg.winner : null;
}

function progressKnockout(t) {
  const koMatches = t.matches.filter(m => m.stage === "knockout");
  if (!koMatches.length) return;
  const maxRound = koMatches.reduce((m, x) => Math.max(m, x.round), 1);
  const roundMatches = koMatches.filter(m => m.round === maxRound);
  if (!roundMatches.length) return;

  const tieIds = [...new Set(roundMatches.map(m => m.tieId))];
  const ties = tieIds.map(tid => ({ tid, slot: roundMatches.find(m => m.tieId === tid).bracketSlot, agg: tieAggregate(t, tid) }));
  if (!ties.every(x => x.agg && x.agg.winner !== null)) return;

  const winners = ties
    .slice()
    .sort((a, b) => a.slot - b.slot)
    .map(x => x.agg.winner);

  if (winners.length === 1) {
    t.knockoutChampion = winners[0];
    const finalAgg = ties[0].agg;
    t.knockoutRunnerUp = finalAgg.teamA === winners[0] ? finalAgg.teamB : finalAgg.teamA;
    return;
  }
  const nextRoundExists = koMatches.some(m => m.round === maxRound + 1);
  if (nextRoundExists) return;
  for (let i = 0; i < winners.length; i += 2) {
    t.matches.push(...makeKoTie(winners[i], winners[i + 1], maxRound + 1, i / 2, t.legMode === "double"));
  }
}

function pruneKnockoutAfterRound(t, round) {
  t.matches = t.matches.filter(m => m.stage !== "knockout" || m.round <= round);
  t.knockoutChampion = null;
  t.knockoutRunnerUp = null;
}
