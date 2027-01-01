function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateRoundRobin(playerIds, doubleLeg) {
  let ids = playerIds.slice();
  let bye = null;
  if (ids.length % 2 !== 0) { bye = "__BYE__"; ids.push(bye); }
  const n = ids.length;
  const rounds = n - 1;
  const half = n / 2;
  let arr = ids.slice();
  const matches = [];
  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < half; i++) {
      const home = arr[i];
      const away = arr[n - 1 - i];
      if (home !== bye && away !== bye) {
        matches.push({ id: uid("m"), round: r + 1, homeId: home, awayId: away, homeGoals: null, awayGoals: null, played: false, leg: 1 });
      }
    }
    // rotate (keep first fixed)
    const fixed = arr[0];
    const rest = arr.slice(1);
    rest.unshift(rest.pop());
    arr = [fixed, ...rest];
  }
  if (doubleLeg) {
    const secondLeg = matches.map(m => ({
      id: uid("m"), round: m.round + rounds, homeId: m.awayId, awayId: m.homeId,
      homeGoals: null, awayGoals: null, played: false, leg: 2,
    }));
    return matches.concat(secondLeg);
  }
  return matches;
}

function defaultCupSettings() {
  return { groupSize: 4, qualifiersPerGroup: 2 };
}

function generateCupGroups(playerIds, groupSize, qualifiersPerGroup) {
  const real = playerIds.filter(id => id !== "__BYE__");
  const gs = Math.max(2, Math.min(5, groupSize || 4));
  const qpg = Math.max(1, Math.min(4, Math.min(qualifiersPerGroup || 2, gs)));
  const numGroups = Math.max(1, Math.ceil(real.length / gs));
  const shuffled = shuffle(real);
  const groups = Array.from({ length: numGroups }, (_, i) => ({
    name: `المجموعة ${String.fromCharCode(65 + i)}`,
    playerIds: [],
  }));
  shuffled.forEach((id, idx) => groups[idx % numGroups].playerIds.push(id));
  return { groups, qualifiersPerGroup: qpg };
}

function generateCupMatches(groups) {
  const matches = [];
  groups.forEach((g, gi) => {
    const groupMatches = generateRoundRobin(g.playerIds, false);
    groupMatches.forEach(m => { m.stage = "group"; m.groupIndex = gi; });
    matches.push(...groupMatches);
  });
  return matches;
}

function makeKoTie(homeId, awayId, round, slot, doubleLeg) {
  const isBye = !homeId || !awayId;
  const tieId = uid("tie");
  if (isBye) {
    return [{
      id: uid("m"), tieId, round, homeId, awayId,
      homeGoals: null, awayGoals: null, played: true, leg: 1,
      bracketSlot: slot, isBye: true, byeWinner: (homeId || awayId),
      penaltyWinner: null, penaltyHome: null, penaltyAway: null, stage: "knockout",
    }];
  }
  const leg1 = {
    id: uid("m"), tieId, round, homeId, awayId,
    homeGoals: null, awayGoals: null, played: false, leg: 1,
    bracketSlot: slot, isBye: false, byeWinner: null,
    penaltyWinner: null, penaltyHome: null, penaltyAway: null, stage: "knockout",
  };
  if (!doubleLeg) return [leg1];
  const leg2 = {
    id: uid("m"), tieId, round, homeId: awayId, awayId: homeId,
    homeGoals: null, awayGoals: null, played: false, leg: 2,
    bracketSlot: slot, isBye: false, byeWinner: null,
    penaltyWinner: null, penaltyHome: null, penaltyAway: null, stage: "knockout",
  };
  return [leg1, leg2];
}

function generateKnockout(playerIds, doubleLeg) {
  // simple single-elimination bracket, byes if not power of 2.
  // Every bye gets its own tie (one player + a direct pass) so no tie is
  // ever empty — an empty tie has no winner and stalls the whole bracket.
  const ids = shuffle(playerIds.filter(id => id && id !== "__BYE__"));
  if (ids.length < 2) return [];
  let size = 1;
  while (size < ids.length) size *= 2;
  const byes = size - ids.length;
  const ties = size / 2;
  const slots = new Array(size).fill(null);
  let pi = 0;
  for (let t = 0; t < ties; t++) {
    slots[t * 2] = ids[pi++];
    if (t >= byes) slots[t * 2 + 1] = ids[pi++];
  }
  const matches = [];
  for (let i = 0; i < size; i += 2) {
    matches.push(...makeKoTie(slots[i], slots[i + 1], 1, i / 2, !!doubleLeg));
  }
  return matches;
}
