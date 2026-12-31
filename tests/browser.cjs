/* End-to-end browser checks + screenshots for Efootball Masters.
   Usage: node tests/browser.cjs --base http://127.0.0.1:8099/ --shots /workspace/shots */
const fs = require('fs');
const path = require('path');
const { launch, connect, sleep } = require('./cdp.cjs');

const args = process.argv.slice(2);
const getArg = (name, def) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : def;
};
const BASE = getArg('base', 'http://127.0.0.1:8099/');
const SHOTS = getArg('shots', '');
const PORT = 9333;

const SEED = `(() => {
  if (localStorage.getItem('eftm_database_v1')) return 'already-seeded';
  const roster = [
    ['عمر', 'epl', 'liverpool'],
    ['كريم', 'laliga', 'real_madrid'],
    ['يوسف', 'world_cup', 'brazil'],
    ['زياد', 'world_cup', 'argentina'],
    ['طارق', 'bundes', 'bayern'],
    ['أحمد', 'seriea', 'inter_milan'],
    ['سيف', 'egypt', 'al_ahly'],
    ['مبارك', 'roshn', 'al_hilal']
  ];
  const ids = roster.map(([name, cat, teamId]) => {
    const team = findTeam(cat, teamId);
    return createPlayer({ name: name, team: team ? team.name : '', teamCatalog: cat, teamId: teamId }).id;
  });
  const score = (i) => [ [3,1],[2,2],[0,4],[5,1],[1,0],[2,3],[4,4],[0,1] ][i % 8];
  // 1) league, mostly played
  const league = createTournament({ name: 'الدوري الصيفي', logo: 'icon:list', type: 'league', leagueId: 'epl', legMode: 'single', pointsSystem: { win: 3, draw: 1, loss: 0, bonusFiveGoals: true }, playerIds: ids });
  league.matches.forEach((m, i) => { if (i % 7 !== 3) { const s = score(i); recordResult(league.id, m.id, s[0], s[1]); } });
  // 2) knockout cup, finished
  const cup = createTournament({ name: 'كأس الأصدقاء', logo: 'icon:trophy', type: 'knockout', legMode: 'single', pointsSystem: { win: 3, draw: 1, loss: 0, bonusFiveGoals: true }, playerIds: ids });
  let guard = 0;
  while (!getTournament(cup.id).knockoutChampion && guard++ < 8) {
    getTournament(cup.id).matches.filter(m => !m.played && !m.isBye).forEach((m, i) => recordResult(cup.id, m.id, 3 + (i % 2), 1 + (i % 2)));
  }
  completeTournament(cup.id);
  // 3) world cup style with groups, in progress
  const wc = createTournament({ name: 'كأس العالم للأصدقاء', logo: 'icon:globe', type: 'cup', leagueId: 'world_cup', legMode: 'single', pointsSystem: { win: 3, draw: 1, loss: 0, bonusFiveGoals: true }, playerIds: ids, groupSize: 4, qualifiersPerGroup: 2 });
  wc.matches.filter(m => m.stage === 'group').forEach((m, i) => { const s = score(i + 2); recordResult(wc.id, m.id, s[0], s[1]); });
  const ko = getTournament(wc.id).matches.filter(m => m.stage === 'knockout' && !m.isBye);
  ko.slice(0, 2).forEach((m, i) => recordResult(wc.id, m.id, 2 + i, 1));
  return 'seeded:' + ids.length;
})()`;

async function main() {
  const { proc, profile } = await launch(PORT);
  const cdp = await connect(PORT);
  const errors = [];
  let step = 'boot';
  const mark = (s) => { step = s; global.__step = s; };
  cdp.on(msg => {
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      errors.push('[' + step + '] exception: ' + (d.exception && d.exception.description ? d.exception.description.split('\n')[0] : d.text));
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push('[' + step + '] console.error: ' + msg.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 200));
    }
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
      errors.push('[' + step + '] log: ' + msg.params.entry.text.slice(0, 200));
    }
  });
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Page.enable');

  const evaluate = async (expression) => {
    const res = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error('eval failed: ' + (res.exceptionDetails.exception && res.exceptionDetails.exception.description || res.exceptionDetails.text));
    return res.result.value;
  };

  const setViewport = async (width, height, mobile) => {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor: mobile ? 2 : 1, mobile: !!mobile
    });
  };

  const goto = async (hash) => {
    await evaluate('location.hash = ' + JSON.stringify(hash));
    await sleep(320);
  };

  const results = { routes: [], shots: [], interactions: {}, errors };

  await setViewport(1440, 900, false);
  await cdp.send('Page.navigate', { url: BASE });
  await sleep(900);

  const title = await evaluate('document.title');
  const dir = await evaluate('document.documentElement.getAttribute("dir")');
  results.title = title;
  results.dir = dir;

  mark('seed');
  results.seed = await evaluate(SEED);
  await sleep(200);

  const checkRoute = async (hash, label) => {
    step = label;
    const before = errors.length;
    await goto(hash);
    const info = await evaluate(`(() => {
      const de = document.documentElement;
      const emoji = /[\\u{1F000}-\\u{1FAFF}\\u{2190}-\\u{21FF}\\u{2600}-\\u{27BF}\\u{FE0F}\\u{1F1E6}-\\u{1F1FF}]/u;
      const text = document.body.innerText || '';
      const hit = emoji.test(text) ? (text.match(emoji) || [])[0] : null;
      return {
        overflow: de.scrollWidth - de.clientWidth,
        emoji: hit,
        nodes: document.querySelectorAll('#view *').length,
        empty: (document.querySelector('#view').innerText || '').trim().length,
        activeNav: document.querySelectorAll('.nav-item.is-active').length,
        badLinks: Array.from(document.querySelectorAll('a[href^="#/"]')).map(a => a.getAttribute('href')).filter(h => !/^#\\/($|tournaments|create|t\\/|standings|history|halloffame|players|p\\/|settings|about)/.test(h))
      };
    })()`);
    results.routes.push({ hash, label, ...info, newErrors: errors.slice(before) });
    return info;
  };

  const pages = [
    ['/', 'home'],
    ['/tournaments', 'tournaments'],
    ['/create', 'create'],
    ['/standings', 'standings'],
    ['/history', 'history'],
    ['/halloffame', 'halloffame'],
    ['/players', 'players'],
    ['/settings', 'settings'],
    ['/about', 'about']
  ];
  for (const [hash, label] of pages) await checkRoute(hash, label);

  mark('tournament-detail');
  const tId = await evaluate("(ongoingTournaments()[0] || {}).id");
  await checkRoute('/t/' + tId, 'tournament');
  // bracket tab on the cup
  const cupId = await evaluate("(loadDB().tournaments.find(t => t.type === 'cup') || {}).id");
  await checkRoute('/t/' + cupId, 'cup-detail');
  await evaluate("document.querySelector('[data-tab=\"bracket\"]') && document.querySelector('[data-tab=\"bracket\"]').click()");
  await sleep(250);
  results.bracketVisible = await evaluate("!!document.querySelector('.bracket .tie')");
  await evaluate("document.querySelector('[data-tab=\"groups\"]') && document.querySelector('[data-tab=\"groups\"]').click()");
  await sleep(250);
  results.groupsVisible = await evaluate("document.querySelectorAll('.group-block').length");
  await evaluate("document.querySelector('[data-tab=\"stats\"]') && document.querySelector('[data-tab=\"stats\"]').click()");
  await sleep(250);
  results.statsVisible = await evaluate("document.querySelectorAll('#view .stat').length");

  mark('player-museum');
  const pId = await evaluate("(allPlayers()[0] || {}).id");
  await checkRoute('/p/' + pId, 'player');

  /* ---------------- interactions ---------------- */
  mark('wizard');
  await goto('/create');
  await evaluate(`(() => {
    const name = document.querySelector('[data-role="name"]');
    name.value = 'كأس الاختبار الآلي';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    const typeBtn = document.querySelector('[data-type="knockout"]');
    typeBtn.click();
    return true;
  })()`);
  await sleep(150);
  await evaluate("document.querySelector('[data-role=\"next\"]').click()");
  await sleep(200);
  results.wizardStep2 = await evaluate("!!document.querySelector('.player-pool')");
  await evaluate(`(() => {
    const rows = document.querySelectorAll('[data-player]');
    for (let i = 0; i < 4; i++) rows[i].click();
    return true;
  })()`);
  await sleep(200);
  results.wizardSelected = await evaluate("document.querySelectorAll('.selected-item').length");
  await evaluate("document.querySelector('[data-role=\"next\"]').click()");
  await sleep(200);
  await evaluate("document.querySelector('[data-role=\"next\"]').click()");
  await sleep(200);
  results.wizardReview = await evaluate("!!document.querySelector('[data-role=\"create\"]')");
  const tournamentsBefore = await evaluate("loadDB().tournaments.length");
  await evaluate("document.querySelector('[data-role=\"create\"]').click()");
  await sleep(600);
  const tournamentsAfter = await evaluate("loadDB().tournaments.length");
  results.wizardCreated = tournamentsAfter === tournamentsBefore + 1;
  results.wizardHash = await evaluate("location.hash");

  mark('record-result');
  const newT = await evaluate("(loadDB().tournaments[loadDB().tournaments.length - 1] || {}).id");
  await goto('/t/' + newT);
  await evaluate("document.querySelector('[data-act=\"edit\"]').click()");
  await sleep(250);
  results.scoreModal = await evaluate("!!document.querySelector('.modal')");
  await evaluate(`(() => {
    const h = document.querySelector('[data-side="home"]');
    const a = document.querySelector('[data-side="away"]');
    h.value = '3'; h.dispatchEvent(new Event('input', { bubbles: true }));
    a.value = '1'; a.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('[data-act="save"]').click();
    return true;
  })()`);
  await sleep(400);
  results.resultSaved = await evaluate("(getTournament('" + newT + "').matches.filter(m => m.played).length) > 0");

  mark('guards');
  results.guardDuplicates = await evaluate(`(() => {
    const before = loadDB().players.length;
    createPlayer({ name: 'عمر' });
    return loadDB().players.length === before;
  })()`);
  results.guardInvalidScore = await evaluate(`(() => {
    const t = loadDB().tournaments[0];
    const m = t.matches.find(x => !x.isBye);
    const ok = recordResult(t.id, m.id, -3, 2);
    return ok === false;
  })()`);

  mark('backup');
  results.backupRoundTrip = await evaluate(`(() => {
    const json = exportBackupJSON();
    const before = loadDB().players.length + '/' + loadDB().tournaments.length;
    importBackupJSON(json);
    const after = loadDB().players.length + '/' + loadDB().tournaments.length;
    return before === after ? before : 'mismatch ' + before + ' -> ' + after;
  })()`);

  mark('delete-guard');
  await goto('/t/' + newT);
  await evaluate("document.querySelector('[data-act=\"delete\"]').click()");
  await sleep(250);
  results.confirmDialog = await evaluate("!!document.querySelector('.modal')");
  await evaluate("document.querySelector('[data-act=\"yes\"]').click()");
  await sleep(400);
  results.archivedAfterDelete = await evaluate("(loadDB().archivedTournaments || []).length");
  results.deletedGone = await evaluate("!getTournament('" + newT + "')");

  /* ---------------- read-only share link ---------------- */
  mark('share');
  const shareErrorsBefore = errors.length;
  const shareLeague = await evaluate("(loadDB().tournaments.find(t => t.type === 'league') || {}).id");
  await goto('/t/' + shareLeague);
  await evaluate("document.querySelector('[data-tab=\"table\"]') && document.querySelector('[data-tab=\"table\"]').click()");
  await sleep(320);
  const srcTableRows = await evaluate("Array.from(document.querySelectorAll('.table tbody tr')).map(r => r.innerText.replace(/\\s+/g, ' ').trim())");
  const shareLink = await evaluate("EFTM.share.linkFor(getTournament('" + shareLeague + "'))");
  results.shareLinkLength = shareLink.length;
  await cdp.send('Page.navigate', { url: shareLink });
  await sleep(900);
  results.shareView = await evaluate(`(() => {
    const has = s => !!document.querySelector(s);
    return {
      badge: (document.querySelector('.ro-badge') || {}).textContent || null,
      readonlyMode: document.body.classList.contains('mode-share'),
      canWrite: has('[data-act="edit"]') || has('[data-act="clear"]') || has('[data-act="delete"]') ||
                has('[data-act="duplicate"]') || has('[data-act="add-player"]') || has('[data-act="manage"]') ||
                has('[data-act="complete"]'),
      chrome: (() => { const a = document.querySelector('.sidebar'); return a ? a.getClientRects().length > 0 : false; })(),
      matches: document.querySelectorAll('[data-match]').length,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      title: document.title
    };
  })()`);
  await evaluate("document.querySelector('[data-tab=\"table\"]') && document.querySelector('[data-tab=\"table\"]').click()");
  await sleep(320);
  const roTableRows = await evaluate("Array.from(document.querySelectorAll('.table tbody tr')).map(r => r.innerText.replace(/\\s+/g, ' ').trim())");
  results.shareTableMatches = srcTableRows.length > 0 && JSON.stringify(srcTableRows) === JSON.stringify(roTableRows);
  results.shareErrors = errors.slice(shareErrorsBefore);

  /* ---------------- result card (شارك نتيجتك) ---------------- */
  mark('result-card');
  await cdp.send('Page.navigate', { url: BASE + '#/p/' + pId });
  await sleep(800);
  const rcButton = await evaluate("!!document.querySelector('[data-act=\"result-card\"]')");
  await evaluate("document.querySelector('[data-act=\"result-card\"]').click()");
  await sleep(800);
  results.resultCard = await evaluate(`(() => {
    const img = document.querySelector('.share-preview img');
    if (!img || !img.naturalWidth) return { ok: false };
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let bright = 0;
    for (let i = 0; i < d.length; i += 4000) if (d[i] > 60 || d[i + 1] > 60 || d[i + 2] > 60) bright++;
    return { ok: true, button: ${rcButton}, w: img.naturalWidth, h: img.naturalHeight, bright: bright };
  })()`);
  await evaluate("document.querySelector('.modal [data-act=\"close\"]') && document.querySelector('.modal [data-act=\"close\"]').click()");
  await sleep(250);

  /* ---------------- persistence ---------------- */
  mark('reload');
  await cdp.send('Page.navigate', { url: BASE });
  await sleep(900);
  results.persisted = await evaluate("loadDB().players.length + '/' + loadDB().tournaments.length");

  /* ---------------- screenshots ---------------- */
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const shotPages = [
      ['/', 'home'],
      ['/tournaments', 'tournaments'],
      ['/create', 'create'],
      ['/t/' + cupId, 'tournament'],
      ['/standings', 'standings'],
      ['/history', 'history'],
      ['/halloffame', 'halloffame'],
      ['/players', 'players'],
      ['/p/' + pId, 'player'],
      ['/settings', 'settings'],
      ['/about', 'about']
    ];
    for (const [w, h, mobile, suffix] of [[1440, 900, false, 'desktop'], [390, 844, true, 'mobile']]) {
      await setViewport(w, h, mobile);
      for (const [hash, label] of shotPages) {
        await setViewport(w, h, mobile);
        await goto(hash);
        await sleep(300);
        const metrics = await cdp.send('Page.getLayoutMetrics');
        const size = metrics.cssContentSize || metrics.contentSize;
        const fullH = Math.min(Math.max(h, Math.ceil(size.height)), 8000);
        await setViewport(w, fullH, mobile);
        await evaluate('window.scrollTo(0,0)');
        await sleep(220);
        const shot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
        const file = path.join(SHOTS, label + '-' + suffix + '.png');
        fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
        results.shots.push(file);
        await setViewport(w, h, mobile);
      }
    }
  }

  console.log(JSON.stringify(results, null, 2));
  cdp.close();
  proc.kill('SIGKILL');
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
}

main().catch(err => {
  console.error('FAILED at step', global.__step, ':', err.message);
  process.exit(1);
});
