function computeGroupStandings(t, groupIndex) {
  if (!t.groups || !t.groups[groupIndex]) return [];
  const group = t.groups[groupIndex];
  const groupMatches = t.matches.filter(m => m.stage === "group" && m.groupIndex === groupIndex);
  return computeStandingsFromMatches(group.playerIds, groupMatches, t.pointsSystem);
}

function isGroupStageComplete(t) {
  if (t.type !== "cup") return true;
  const groupMatches = t.matches.filter(m => m.stage === "group");
  return groupMatches.length > 0 && groupMatches.every(m => m.played);
}

function progressCupFromGroupsToKnockout(t) {
  if (t.type !== "cup" || !isGroupStageComplete(t)) return;
  if (t.matches.some(m => m.stage === "knockout")) return;
  let qualifiers = [];
  t.groups.forEach((g, gi) => {
    const standings = computeGroupStandings(t, gi);
    qualifiers.push(...standings.slice(0, t.qualifiersPerGroup || 2).map(r => r.id));
  });
  const koMatches = generateKnockout(qualifiers, t.legMode === "double");
  t.matches.push(...koMatches);
  pushNotification(`انتهى دور المجموعات! بدأ الدور الإقصائي`, "⚔");
}
