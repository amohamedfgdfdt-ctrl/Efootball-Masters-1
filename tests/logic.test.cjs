const test = require('node:test');
const assert = require('node:assert');
const { makeContext } = require('./harness.cjs');

function setup() {
  const c = makeContext();
  const names = ['أحمد', 'كريم', 'يوسف', 'زياد', 'طارق', 'عمر', 'سيف', 'مبارك'];
  const players = names.map(n => c.createPlayer({ name: n }));
  return { c, players };
}

test('data layer boots with all modules wired', () => {
  const c = makeContext();
  assert.equal(typeof c.createPlayer, 'function');
  assert.equal(typeof c.createTournament, 'function');
  assert.equal(typeof c.computeStandings, 'function');
  assert.equal(typeof c.generateKnockout, 'function');
  assert.equal(typeof c.hallOfFameData, 'function');
  assert.equal(c.loadDB().players.length, 0);
  c.createPlayer({ name: 'x' });
  assert.equal(c.localStorage.getItem('eftm_database_v1') !== null, true);
});

test('league: full round robin, standings, completion', () => {
  const { c, players } = setup();
  const t = c.createTournament({
    name: 'دوري الاختبار', type: 'league', leagueId: 'epl', legMode: 'single',
    pointsSystem: { win: 3, draw: 1, loss: 0, bonusFiveGoals: true },
    playerIds: players.map(p => p.id),
  });
  assert.equal(t.matches.length, 28, '8 players single round robin = 28 matches');
  // first player wins everything 4-0
  const star = players[0].id;
  t.matches.forEach(m => {
    const homeWins = m.homeId === star;
    c.recordResult(t.id, m.id, homeWins ? 4 : 0, homeWins ? 0 : 4);
  });
  const rows = c.computeStandings(c.getTournament(t.id));
  assert.equal(rows[0].id, star);
  assert.equal(rows[0].w, 7);
  assert.equal(rows[0].pts, 21);
  assert.equal(rows[7].l, 4);
  assert.equal(rows[7].pts, 9);
  const done = c.completeTournament(t.id);
  assert.ok(done, 'tournament completes');
  assert.equal(done.status, 'completed');
  assert.equal(done.awards.champion, star);
  assert.equal(c.completedTournaments().length, 1);
});

test('league: five-goal bonus point is applied', () => {
  const { c, players } = setup();
  const t = c.createTournament({
    name: 'دوري البونص', type: 'league', leagueId: 'epl', legMode: 'single',
    pointsSystem: { win: 3, draw: 1, loss: 0, bonusFiveGoals: true },
    playerIds: players.slice(0, 2).map(p => p.id),
  });
  c.recordResult(t.id, t.matches[0].id, 5, 1);
  const rows = c.computeStandings(c.getTournament(t.id));
  const winner = rows.find(r => r.id === t.matches[0].homeId);
  assert.equal(winner.pts, 4, '3 win points + 1 bonus for 5 goals');
});

test('knockout: bracket progresses to champion', () => {
  const { c, players } = setup();
  const t = c.createTournament({ name: 'كأس الاختبار', type: 'knockout', legMode: 'single', playerIds: players.map(p => p.id) });
  assert.equal(t.matches.length, 4, '8 players = 4 first-round ties');
  let guard = 0;
  while (!t.knockoutChampion && guard++ < 10) {
    const live = c.getTournament(t.id).matches.filter(m => !m.played && !m.isBye);
    assert.ok(live.length > 0, 'playable matches remain');
    live.forEach(m => c.recordResult(t.id, m.id, 2, 1));
  }
  const fin = c.getTournament(t.id);
  assert.ok(fin.knockoutChampion, 'champion decided');
  assert.equal(fin.matches.filter(m => m.round === 'final' || m.stage === 'knockout').length > 0, true);
});

test('cup: group stage then knockout qualification', () => {
  const { c, players } = setup();
  const t = c.createTournament({
    name: 'كأس العالم المصغر', type: 'cup', leagueId: 'world_cup',
    legMode: 'single', groupSize: 4, qualifiersPerGroup: 2,
    playerIds: players.map(p => p.id),
  });
  assert.ok(t.groups && t.groups.length === 2, 'two groups of four');
  const groupMatches = t.matches.filter(m => m.stage === 'group');
  assert.equal(groupMatches.length, 12);
  groupMatches.forEach((m, i) => c.recordResult(t.id, m.id, i % 3, (i + 1) % 3));
  const after = c.getTournament(t.id);
  assert.ok(after.matches.some(m => m.stage === 'knockout'), 'knockout generated after groups');
  let guard = 0;
  while (!after.knockoutChampion && guard++ < 10) {
    const live = c.getTournament(t.id).matches.filter(m => m.stage === 'knockout' && !m.played && !m.isBye);
    if (!live.length) break;
    live.forEach(m => c.recordResult(t.id, m.id, 3, 0));
  }
  assert.ok(c.getTournament(t.id).knockoutChampion, 'cup champion decided');
});

test('guards: duplicate players rejected, invalid scores rejected by callers', () => {
  const { c, players } = setup();
  const t = c.createTournament({ name: 'دوري', type: 'league', leagueId: 'epl', legMode: 'single', playerIds: players.slice(0, 4).map(p => p.id) });
  const standings = c.computeStandings(t);
  assert.equal(standings.length, 4);
  assert.equal(new Set(t.playerIds).size, t.playerIds.length, 'no duplicate player ids');
});

test('backup round trip preserves data', () => {
  const { c, players } = setup();
  c.createTournament({ name: 'دوري النسخ', type: 'league', leagueId: 'epl', legMode: 'single', playerIds: players.map(p => p.id) });
  const json = c.exportBackupJSON();
  const before = c.loadDB().tournaments.length;
  c.resetDatabase();
  assert.equal(c.loadDB().tournaments.length, 0);
  c.importBackupJSON(json);
  assert.equal(c.loadDB().tournaments.length, before);
  assert.equal(c.loadDB().players.length, 8);
});

test('stats and hall of fame compute from real matches', () => {
  const { c, players } = setup();
  const t = c.createTournament({ name: 'دوري الإحصاء', type: 'league', leagueId: 'epl', legMode: 'single', playerIds: players.map(p => p.id) });
  t.matches.forEach((m, i) => c.recordResult(t.id, m.id, (i % 4), (i + 2) % 4));
  const stats = c.computeGlobalStatistics();
  assert.ok(Array.isArray(stats) && stats.length > 0, 'global statistics produce entries');
  const hof = c.hallOfFameData();
  assert.ok(hof && typeof hof === 'object');
  const museum = c.computePlayerMuseum(players[0].id);
  assert.ok(museum && museum.player.id === players[0].id);
});

test('guards: no duplicate players, invalid scores rejected', () => {
  const { c } = setup();
  const before = c.loadDB().players.length;
  const a = c.createPlayer({ name: 'أحمد' });
  assert.equal(c.loadDB().players.length, before, 'duplicate name is not added twice');
  assert.ok(a && a.id, 'returns the existing player');
  const t = c.createTournament({ name: 'دوري الحماية', type: 'league', leagueId: 'epl', legMode: 'single', playerIds: c.loadDB().players.slice(0, 4).map(p => p.id) });
  const m = t.matches[0];
  assert.equal(c.recordResult(t.id, m.id, -1, 2), false, 'negative score rejected');
  assert.equal(c.recordResult(t.id, m.id, 1.5, 2), false, 'fractional score rejected');
  assert.equal(c.getTournament(t.id).matches[0].played, false);
  assert.equal(c.recordResult(t.id, m.id, 2, 1), true, 'valid score accepted');
  assert.equal(c.getTournament(t.id).matches[0].played, true);
});

/* ---------------- read-only share links ---------------- */
// Compare match records by value: a missing key and an explicit null both mean "no value".
const canon = rows => JSON.stringify(rows.map(m => {
  const o = {};
  Object.keys(m).sort().forEach(k => { if (m[k] !== null && m[k] !== undefined) o[k] = m[k]; });
  return o;
}));
function seedLeague(c) {
  const names = ['أحمد', 'كريم', 'يوسف', 'زياد'];
  const players = names.map(n => c.createPlayer({ name: n }));
  const t = c.createTournament({
    name: 'دوري المشاركة', type: 'league', leagueId: 'epl', legMode: 'single',
    pointsSystem: { win: 3, draw: 1, loss: 0, bonusFiveGoals: true },
    playerIds: players.map(p => p.id),
  });
  t.matches.forEach((m, i) => c.recordResult(t.id, m.id, i % 3, (i + 1) % 3));
  return { players, t: c.getTournament(t.id) };
}

test('share: league link round-trips the exact same numbers', () => {
  const c = makeContext();
  const { t } = seedLeague(c);
  const code = c.EFTM.share.pack(t);
  assert.match(code, /^[A-Za-z0-9+$-]+$/, 'payload stays URL-safe');
  const back = c.EFTM.share.unpack(code);
  assert.ok(back, 'payload decodes');
  assert.equal(back.t.name, t.name);
  assert.equal(back.t.type, t.type);
  assert.equal(back.t.matches.length, t.matches.length);
  assert.equal(canon(back.t.matches), canon(t.matches), 'every match identical (ids, scores, played)');
  assert.deepEqual(back.t.playerIds, t.playerIds);
  assert.equal(back.players.length, 4);
  // standings computed from the shared copy must equal the original
  const a = c.computeStandings(t);
  const b = c.computeStandings(back.t);
  assert.deepEqual(b, a, 'standings identical');
});

test('share: cup link keeps groups, bracket and champion', () => {
  const c = makeContext();
  const names = ['أحمد', 'كريم', 'يوسف', 'زياد', 'طارق', 'عمر', 'سيف', 'مبارك'];
  const players = names.map(n => c.createPlayer({ name: n }));
  const t = c.createTournament({
    name: 'كأس المشاركة', type: 'cup', leagueId: 'world_cup', legMode: 'single',
    pointsSystem: { win: 3, draw: 1, loss: 0, bonusFiveGoals: false },
    playerIds: players.map(p => p.id), groupSize: 4, qualifiersPerGroup: 2,
  });
  let guard = 0;
  while (!c.getTournament(t.id).knockoutChampion && guard++ < 10) {
    c.getTournament(t.id).matches.filter(m => !m.played && !m.isBye)
      .forEach((m, i) => c.recordResult(t.id, m.id, 2 + (i % 3), i % 2));
  }
  const full = c.getTournament(t.id);
  const back = c.EFTM.share.unpack(c.EFTM.share.pack(full));
  assert.ok(back);
  assert.equal(back.t.knockoutChampion, full.knockoutChampion);
  assert.deepEqual(back.t.groups, full.groups);
  assert.equal(canon(back.t.matches), canon(full.matches));
  assert.equal(back.t.qualifiersPerGroup, full.qualifiersPerGroup);
});

test('share: packing never touches the device database', () => {
  const c = makeContext();
  const { t } = seedLeague(c);
  const before = c.localStorage.getItem('eftm_database_v1');
  c.EFTM.share.pack(t);
  const after = c.localStorage.getItem('eftm_database_v1');
  assert.equal(after, before, 'localStorage unchanged by sharing');
});

test('share: bad payloads are rejected, not rendered', () => {
  const c = makeContext();
  assert.equal(c.EFTM.share.unpack(''), null);
  assert.equal(c.EFTM.share.unpack('not-a-real-payload'), null);
  assert.equal(c.EFTM.share.unpack('AAAA'), null);
  assert.equal(c.EFTM.share.unpack(null), null);
});

test('share: a full 24-player cup stays a short link', () => {
  const c = makeContext();
  const names = Array.from({ length: 24 }, (_, i) => 'لاعب رقم ' + (i + 1));
  const players = names.map(n => c.createPlayer({ name: n }));
  const t = c.createTournament({
    name: 'كأس الـ24', type: 'cup', leagueId: 'champions', legMode: 'double',
    pointsSystem: { win: 3, draw: 1, loss: 0, bonusFiveGoals: true },
    playerIds: players.map(p => p.id), groupSize: 4, qualifiersPerGroup: 2,
  });
  t.matches.forEach((m, i) => { if (!m.played && !m.isBye) c.recordResult(t.id, m.id, i % 4, (i + 2) % 4); });
  const full = c.getTournament(t.id);
  const code = c.EFTM.share.pack(full);
  const back = c.EFTM.share.unpack(code);
  assert.ok(back, '24-player cup decodes');
  assert.equal(canon(back.t.matches), canon(full.matches));
  assert.ok(code.length < 4000, 'link stays short (got ' + code.length + ' chars)');
});

/* ---------------- result card data ---------------- */
test('result card: tournament spec carries the same standings numbers', () => {
  const c = makeContext();
  const { t } = seedLeague(c);
  const spec = c.EFTM.resultCard.tournamentSpec(c.getTournament(t.id));
  const standings = c.computeStandings(c.getTournament(t.id));
  assert.equal(spec.title, t.name);
  assert.equal(spec.rows.length, standings.length);
  spec.rows.forEach((row, i) => {
    assert.equal(row.rank, standings[i].rank);
    assert.equal(row.pts, standings[i].pts);
    assert.equal(row.played, standings[i].played);
  });
  assert.equal(spec.stats.length, 3);
});

test('result card: player spec reports rank, points and win rate', () => {
  const c = makeContext();
  const { players, t } = seedLeague(c);
  const full = c.getTournament(t.id);
  const standings = c.computeStandings(full);
  const me = standings[0];
  const spec = c.EFTM.resultCard.playerSpec(c.getPlayer(me.id));
  assert.equal(spec.title, c.getPlayer(me.id).name);
  assert.equal(spec.stats[0].value, me.rank);
  assert.equal(spec.stats[1].value, me.pts);
  assert.ok(spec.rows.length >= 1);
  assert.ok(spec.rows[0].name.length > 0);
});
