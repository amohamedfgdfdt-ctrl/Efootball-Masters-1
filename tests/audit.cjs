/* Full interactive audit for Efootball Masters.
   Usage: node tests/audit.cjs --base http://127.0.0.1:8099/ --out report.json
   Clicks every visible button/tab/switch/select/input/modal control on every
   page at 390x844 and 1440x900, records dead controls, reloads and console errors. */
const fs = require('fs');
const { launch, connect, sleep } = require('./cdp.cjs');

const args = process.argv.slice(2);
const getArg = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const BASE = getArg('base', 'http://127.0.0.1:8099/');
const OUT = getArg('out', '/tmp/audit-report.json');
const PORT = 9345;

const SEED = `(() => {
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
  const league = createTournament({ name: 'الدوري الصيفي', logo: 'icon:list', type: 'league', leagueId: 'epl', legMode: 'single', pointsSystem: { win: 3, draw: 1, loss: 0, bonusFiveGoals: true }, playerIds: ids });
  league.matches.forEach((m, i) => { if (i % 7 !== 3) { const s = score(i); recordResult(league.id, m.id, s[0], s[1]); } });
  const cup = createTournament({ name: 'كأس الأصدقاء', logo: 'icon:trophy', type: 'knockout', legMode: 'single', pointsSystem: { win: 3, draw: 1, loss: 0, bonusFiveGoals: true }, playerIds: ids });
  let guard = 0;
  while (!getTournament(cup.id).knockoutChampion && guard++ < 8) {
    getTournament(cup.id).matches.filter(m => !m.played && !m.isBye).forEach((m, i) => recordResult(cup.id, m.id, 3 + (i % 2), 1 + (i % 2)));
  }
  completeTournament(cup.id);
  const wc = createTournament({ name: 'كأس العالم للأصدقاء', logo: 'icon:globe', type: 'cup', leagueId: 'world_cup', legMode: 'single', pointsSystem: { win: 3, draw: 1, loss: 0, bonusFiveGoals: true }, playerIds: ids, groupSize: 4, qualifiersPerGroup: 2 });
  wc.matches.filter(m => m.stage === 'group').forEach((m, i) => { const s = score(i + 2); recordResult(wc.id, m.id, s[0], s[1]); });
  const ko = getTournament(wc.id).matches.filter(m => m.stage === 'knockout' && !m.isBye);
  ko.slice(0, 2).forEach((m, i) => recordResult(wc.id, m.id, 2 + i, 1));
  const six = createTournament({ name: 'كأس الستة', logo: 'icon:medal', type: 'knockout', legMode: 'single', playerIds: ids.slice(0, 6) });
  const tmp = createTournament({ name: 'بطولة مؤقتة', logo: 'icon:star', type: 'league', leagueId: 'laliga', legMode: 'single', playerIds: ids.slice(0, 4) });
  deleteTournament(tmp.id);
  pushNotification('إشعار تجريبي', 'icon:trophy');
  return { league: league.id, cup: cup.id, wc: wc.id, six: six.id, player: ids[0] };
})()`;

async function main() {
  const { proc, profile } = await launch(PORT);
  const cdp = await connect(PORT);
  let step = 'boot';
  const errors = [];
  const mark = s => { step = s; };
  cdp.on(msg => {
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      errors.push({ step, kind: 'exception', text: (d.exception && d.exception.description ? d.exception.description.split('\n')[0] : d.text) });
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push({ step, kind: 'console.error', text: msg.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 240) });
    }
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
      errors.push({ step, kind: 'log', text: msg.params.entry.text.slice(0, 240) });
    }
  });
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Page.enable');

  const ev = async expression => {
    const res = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error('eval failed: ' + ((res.exceptionDetails.exception && res.exceptionDetails.exception.description) || res.exceptionDetails.text));
    return res.result.value;
  };
  const setViewport = async (width, height, mobile) => {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile: !!mobile });
  };

  const report = { base: BASE, startedAt: new Date().toISOString(), viewports: {}, pages: [], scripted: [], errors };

  await setViewport(1440, 900, false);
  await cdp.send('Page.navigate', { url: BASE });
  await sleep(900);
  mark('seed');
  report.seed = await ev(SEED);
  const ids = report.seed;

  /* ---------- scripted functional checks ---------- */
  const checks = [];
  const SKIP_SCRIPTED = !!process.env.AUDIT_SKIP_SCRIPTED;
  const check = async (name, fn) => {
    if (SKIP_SCRIPTED) return;
    mark(name);
    const before = errors.length;
    let ok = false, detail = '';
    try {
      const r = await fn();
      ok = !!(r && r.ok);
      detail = r && r.detail != null ? String(r.detail) : '';
    } catch (err) { detail = 'THREW: ' + err.message; }
    checks.push({ name, ok, detail, errors: errors.slice(before).map(e => e.kind + ': ' + e.text) });
  };
  const go = async hash => { await ev('location.hash = ' + JSON.stringify(hash)); await sleep(350); };
  const clickSel = async sel => { await ev('(()=>{const e=document.querySelector(' + JSON.stringify(sel) + '); if(e) e.click(); return !!e;})()'); await sleep(280); };

  await check('home loads', async () => {
    await go('/');
    const r = await ev('({h1: !!document.querySelector(".hero"), active: document.querySelectorAll(".nav-item.is-active").length})');
    return { ok: r.h1 && r.active === 1, detail: JSON.stringify(r) };
  });
  await check('home CTA navigates to create', async () => {
    await go('/'); await clickSel('.hero__actions a[href="#/create"]');
    return { ok: (await ev('location.hash')) === '#/create' };
  });
  await check('notifications popover opens + read-all', async () => {
    await go('/'); await clickSel('#notifBtn');
    const open = await ev('!document.getElementById("notifPopover").hidden');
    const hasBtn = await ev('!!document.querySelector(\'[data-act="read-all"]\')');
    if (hasBtn) await clickSel('[data-act="read-all"]');
    const unread = await ev('loadDB().notifications.filter(n => !n.read).length');
    await clickSel('#notifBtn');
    return { ok: open && unread === 0, detail: JSON.stringify({ open, hasBtn, unread }) };
  });
  await check('mobile drawer opens + nav works', async () => {
    await setViewport(390, 844, true); await go('/');
    await clickSel('#menuBtn');
    const open = await ev('document.getElementById("app").classList.contains("is-menu-open")');
    await clickSel('.sidebar .nav-item[data-nav="tournaments"]');
    await sleep(200);
    const closed = await ev('!document.getElementById("app").classList.contains("is-menu-open")');
    const hash = await ev('location.hash');
    await setViewport(1440, 900, false);
    return { ok: open && closed && hash === '#/tournaments', detail: JSON.stringify({ open, closed, hash }) };
  });
  await check('tournaments tabs + search', async () => {
    await go('/tournaments');
    await clickSel('[data-tab="completed"]');
    const c = await ev('document.querySelectorAll(".tournament-card").length');
    await clickSel('[data-tab="all"]');
    const a = await ev('document.querySelectorAll(".tournament-card").length');
    await ev('(()=>{const s=document.querySelector(\'[data-role="search"]\'); s.value="كأس"; s.dispatchEvent(new Event("input",{bubbles:true}));})()');
    await sleep(400);
    const f = await ev('document.querySelectorAll(".tournament-card").length');
    await ev('(()=>{const s=document.querySelector(\'[data-role="search"]\'); s.value=""; s.dispatchEvent(new Event("input",{bubbles:true}));})()');
    await sleep(400);
    return { ok: c >= 1 && a >= c && f >= 1, detail: JSON.stringify({ c, a, f }) };
  });
  await check('create wizard league: all steps + create', async () => {
    await go('/create');
    const leagueOptions = await ev('document.querySelectorAll(\'[data-role="league"]\').length ? document.querySelector(\'[data-role="league"]\').closest(".dd").querySelectorAll(".dd__opt").length : 0');
    await ev('(()=>{const n=document.querySelector(\'[data-role="name"]\'); n.value="دوري الاختبار"; n.dispatchEvent(new Event("input",{bubbles:true}));})()');
    await clickSel('[data-emblem="crown"]');
    await clickSel('[data-role="next"]');
    const step2 = await ev('!!document.querySelector(".player-pool")');
    await ev('(()=>{document.querySelectorAll("[data-player]").forEach((b,i)=>{ if(i<4) b.click(); });})()');
    await sleep(300);
    const selected = await ev('document.querySelectorAll(".selected-item").length');
    await clickSel('[data-role="next"]');
    const step3 = await ev('!!document.querySelector(\'[data-leg="double"]\')');
    await clickSel('[data-leg="double"]');
    await clickSel('[data-role="next"]');
    const step4 = await ev('!!document.querySelector(\'[data-role="create"]\')');
    const before = await ev('loadDB().tournaments.length');
    await clickSel('[data-role="create"]');
    await sleep(500);
    const after = await ev('loadDB().tournaments.length');
    const hash = await ev('location.hash');
    return { ok: leagueOptions >= 10 && step2 && selected === 4 && step3 && step4 && after === before + 1 && hash.startsWith('#/t/'), detail: JSON.stringify({ leagueOptions, step2, selected, step3, step4, after, hash }) };
  });
  await check('create wizard cup: type switch, groups settings, create', async () => {
    await go('/create');
    await ev('(()=>{const n=document.querySelector(\'[data-role="name"]\'); n.value="كأس الاختبار"; n.dispatchEvent(new Event("input",{bubbles:true}));})()');
    await clickSel('[data-type="custom_cup"]');
    await clickSel('[data-role="next"]');
    await ev('(()=>{document.querySelectorAll("[data-player]").forEach((b,i)=>{ if(i<6) b.click(); });})()');
    await sleep(300);
    await clickSel('[data-role="next"]');
    const hasGroups = await ev('!!document.querySelector(\'[data-role="groupSize"]\')');
    await ev('(()=>{const s=document.querySelector(\'[data-role="groupSize"]\'); s.value="3"; s.dispatchEvent(new Event("change",{bubbles:true}));})()');
    await sleep(250);
    const groupsTxt = await ev('document.querySelector(".review-row .v") ? document.querySelector(".review-row .v").textContent : ""');
    await clickSel('[data-role="next"]');
    const step4 = await ev('!!document.querySelector(\'[data-role="create"]\')');
    const before = await ev('loadDB().tournaments.length');
    await clickSel('[data-role="create"]');
    await sleep(500);
    const after = await ev('loadDB().tournaments.length');
    return { ok: hasGroups && step4 && after === before + 1, detail: JSON.stringify({ hasGroups, groupsTxt, step4, after }) };
  });
  await check('create wizard national team picker (world_cup)', async () => {
    await go('/create');
    await ev('(()=>{const n=document.querySelector(\'[data-role="name"]\'); n.value="كأس العالم اختبار"; n.dispatchEvent(new Event("input",{bubbles:true}));})()');
    await clickSel('[data-type="world_cup"]');
    await clickSel('[data-role="next"]');
    await ev('(()=>{document.querySelectorAll("[data-player]").forEach((b,i)=>{ if(i<4) b.click(); });})()');
    await sleep(300);
    const sels = await ev('document.querySelectorAll("[data-team-for]").length');
    const nextDisabled = await ev('document.querySelector(\'[data-role="next"]\').disabled');
    if (sels) {
      await ev('(()=>{const s=document.querySelector("[data-team-for]"); const dd=s.closest(".dd"); const opt=Array.from(dd.querySelectorAll(".dd__opt")).find(o=>o.getAttribute("data-val")); opt.click();})()');
      await sleep(200);
    }
    return { ok: sels >= 1 && nextDisabled === true, detail: JSON.stringify({ sels, nextDisabled }) };
  });
  await check('league tournament page: tabs + filters', async () => {
    await go('/t/' + ids.league);
    const tabs = await ev('document.querySelectorAll("[data-tab]").length');
    await clickSel('[data-tab="table"]');
    const rows = await ev('document.querySelectorAll(".table tbody tr").length');
    await clickSel('[data-tab="stats"]');
    const stats = await ev('document.querySelectorAll("#view .stat").length');
    await clickSel('[data-tab="matches"]');
    await clickSel('[data-filter="pending"]');
    const pending = await ev('document.querySelectorAll("[data-match]").length');
    await clickSel('[data-filter="played"]');
    const played = await ev('document.querySelectorAll("[data-match]").length');
    await clickSel('[data-filter="all"]');
    return { ok: tabs >= 3 && rows === 8 && stats >= 4 && pending >= 1 && played >= 1, detail: JSON.stringify({ tabs, rows, stats, pending, played }) };
  });
  await check('score modal: open, validate, save, clear', async () => {
    await go('/t/' + ids.league);
    await clickSel('[data-filter="pending"]');
    await clickSel('[data-match] [data-act="edit"]');
    const modal = await ev('!!document.querySelector(".modal")');
    await ev('(()=>{document.querySelector(\'[data-side="home"]\').value="2"; document.querySelector(\'[data-side="away"]\').value="1"; document.querySelector(\'[data-act="save"]\').click();})()');
    await sleep(350);
    const pendingAfter = await ev('document.querySelectorAll("[data-match]").length');
    await clickSel('[data-filter="played"]');
    await clickSel('[data-match] [data-act="clear"]');
    const confirmOpen = await ev('!!document.querySelector(".modal")');
    await clickSel('.modal [data-act="yes"]');
    await sleep(350);
    return { ok: modal && pendingAfter < 10 && confirmOpen, detail: JSON.stringify({ modal, pendingAfter, confirmOpen }) };
  });
  await check('tournament share modal + copy', async () => {
    await go('/t/' + ids.league);
    await clickSel('[data-act="share"]');
    const modal = await ev('!!document.querySelector(".modal #shareLink")');
    const len = await ev('document.querySelector("#shareLink").value.length');
    await clickSel('.modal [data-act="copy"]');
    await sleep(300);
    const toast = await ev('document.querySelectorAll(".toast").length');
    await clickSel('.modal__close');
    return { ok: modal && len > 100 && toast >= 1, detail: JSON.stringify({ modal, len, toast }) };
  });
  await check('tournament result card modal', async () => {
    await go('/t/' + ids.league);
    await clickSel('[data-act="result-card"]');
    await sleep(400);
    const img = await ev('(()=>{const i=document.querySelector(".share-preview img"); return i ? i.naturalWidth : 0;})()');
    await clickSel('.modal [data-act="close"]');
    return { ok: img === 1080, detail: JSON.stringify({ img }) };
  });
  await check('tournament add player modal + manage modal', async () => {
    await go('/t/' + ids.six);
    await clickSel('[data-act="add-player"]');
    const addModal = await ev('!!document.querySelector(".modal .dd")');
    const opts = await ev('document.querySelector(".modal .dd") ? document.querySelectorAll(".modal .dd__opt").length : 0');
    await clickSel('.modal [data-act="cancel"]');
    await clickSel('[data-act="manage"]');
    const manage = await ev('document.querySelectorAll(".modal [data-withdraw]").length');
    await clickSel('.modal [data-act="close"]');
    return { ok: addModal && opts >= 1 && manage >= 1, detail: JSON.stringify({ addModal, opts, manage }) };
  });
  await check('cup tournament: groups + bracket tabs', async () => {
    await go('/t/' + ids.wc);
    const tabKeys = await ev('Array.from(document.querySelectorAll("[data-tab]")).map(b => b.getAttribute("data-tab"))');
    await clickSel('[data-tab="groups"]');
    const groups = await ev('document.querySelectorAll(".group-block").length');
    await clickSel('[data-tab="bracket"]');
    const ties = await ev('document.querySelectorAll(".bracket .tie").length');
    await clickSel('[data-tab="table"]');
    const gTables = await ev('document.querySelectorAll(".group-block").length');
    return { ok: groups === 2 && ties >= 2 && gTables === 2, detail: JSON.stringify({ tabKeys, groups, ties, gTables }) };
  });
  await check('knockout with byes (6 players) renders bracket', async () => {
    await go('/t/' + ids.six);
    await clickSel('[data-tab="bracket"]');
    const ties = await ev('document.querySelectorAll(".bracket .tie").length');
    const byeText = await ev('document.body.innerText.indexOf("تأهل مباشر") >= 0');
    return { ok: ties >= 3, detail: JSON.stringify({ ties, byeText }) };
  });
  await check('standings scope select + search', async () => {
    await go('/standings');
    const rowsAll = await ev('document.querySelectorAll(".table tbody tr").length');
    await ev('(()=>{const s=document.querySelector(\'[data-role="scope"]\'); s.value=' + JSON.stringify(ids.league) + '; s.dispatchEvent(new Event("change",{bubbles:true}));})()');
    await sleep(300);
    const rowsLeague = await ev('document.querySelectorAll(".table tbody tr").length');
    await ev('(()=>{const s=document.querySelector(\'[data-role="search"]\'); s.value="عمر"; s.dispatchEvent(new Event("input",{bubbles:true}));})()');
    await sleep(350);
    const rowsSearch = await ev('document.querySelectorAll(".table tbody tr").length');
    return { ok: rowsAll >= 8 && rowsLeague === 8 && rowsSearch === 1, detail: JSON.stringify({ rowsAll, rowsLeague, rowsSearch }) };
  });
  await check('history tabs + archived modal', async () => {
    await go('/history');
    const completed = await ev('document.querySelectorAll(".history-row").length');
    await clickSel('[data-tab="deleted"]');
    const archived = await ev('document.querySelectorAll(".history-row").length');
    await clickSel('[data-open]');
    const modal = await ev('!!document.querySelector(".modal")');
    await clickSel('.modal [data-act="close"]');
    return { ok: completed >= 1 && archived >= 1 && modal, detail: JSON.stringify({ completed, archived, modal }) };
  });
  await check('hall of fame renders', async () => {
    await go('/halloffame');
    const podium = await ev('document.querySelectorAll(".podium").length');
    const rows = await ev('document.querySelectorAll(".table tbody tr").length');
    return { ok: podium >= 1 && rows >= 1, detail: JSON.stringify({ podium, rows }) };
  });
  await check('players page: add + edit player modal (catalog select)', async () => {
    await go('/players');
    const cards = await ev('document.querySelectorAll(".player-card").length');
    await clickSel('[data-act="add"]');
    const catOpts = await ev('document.querySelector(\'[data-role="catalog"]\').closest(".dd").querySelectorAll(".dd__opt").length');
    const teamOpts = await ev('document.querySelector(\'[data-role="team"]\').closest(".dd").querySelectorAll(".dd__opt").length');
    await ev('(()=>{const n=document.querySelector(\'[data-role="name"]\'); n.value="لاعب جديد"; n.dispatchEvent(new Event("input",{bubbles:true})); const dd=document.querySelector(\'[data-role="catalog"]\').closest(".dd"); const opts=dd.querySelectorAll(".dd__opt"); if(opts[1]) opts[1].click();})()');
    await sleep(250);
    const teamOpts2 = await ev('document.querySelector(\'[data-role="team"]\').closest(".dd").querySelectorAll(".dd__opt").length');
    await clickSel('.modal [data-act="save"]');
    await sleep(300);
    const cardsAfter = await ev('document.querySelectorAll(".player-card").length');
    await clickSel('[data-act="edit"]');
    const editModal = await ev('!!document.querySelector(".modal")');
    const editCat = await ev('document.querySelector(\'[data-role="catalog"]\').value');
    await clickSel('.modal [data-act="cancel"]');
    return { ok: cards >= 8 && catOpts >= 15 && teamOpts >= 1 && cardsAfter === cards + 1 && editModal && !!editCat, detail: JSON.stringify({ cards, catOpts, teamOpts, teamOpts2, cardsAfter, editModal, editCat }) };
  });
  await check('player page: h2h select + result card', async () => {
    await go('/p/' + ids.player);
    const opts = await ev('document.querySelector(\'[data-role="opponent"]\').closest(".dd").querySelectorAll(".dd__opt").length');
    await ev('(()=>{const dd=document.querySelector(\'[data-role="opponent"]\').closest(".dd"); dd.querySelectorAll(".dd__opt")[1].click();})()');
    await sleep(300);
    const h2h = await ev('document.querySelector(\'[data-role="h2h"]\').innerText.length');
    await clickSel('[data-act="result-card"]');
    await sleep(300);
    const card = await ev('!!document.querySelector(".share-preview img")');
    await clickSel('.modal [data-act="close"]');
    return { ok: opts >= 2 && h2h > 10 && card, detail: JSON.stringify({ opts, h2h, card }) };
  });
  await check('settings: motion switch, clear notifications, reset confirm', async () => {
    await go('/settings');
    const before = await ev('document.documentElement.getAttribute("data-motion")');
    await clickSel('[data-role="motion"]');
    const after = await ev('document.documentElement.getAttribute("data-motion")');
    await clickSel('[data-act="clearnotif"]');
    const notif = await ev('loadDB().notifications.length');
    await clickSel('[data-act="reset"]');
    const confirm = await ev('!!document.querySelector(".modal")');
    await clickSel('.modal [data-act="no"]');
    const still = await ev('loadDB().tournaments.length');
    return { ok: before === "full" && after === "reduced" && notif === 0 && confirm && still >= 3, detail: JSON.stringify({ before, after, notif, confirm, still }) };
  });
  await check('about page links', async () => {
    await go('/about');
    const links = await ev('document.querySelectorAll("#view a").length');
    return { ok: links >= 3, detail: JSON.stringify({ links }) };
  });
  await check('share link: read-only page + tabs + share modal', async () => {
    await go('/t/' + ids.league);
    const link = await ev('EFTM.share.linkFor(getTournament(' + JSON.stringify(ids.league) + '))');
    await ev('location.href = ' + JSON.stringify('about:blank'));
    await sleep(200);
    await cdp.send('Page.navigate', { url: link });
    await sleep(900);
    const ro = await ev('({mode: document.body.classList.contains("mode-share"), badge: !!document.querySelector(".ro-badge"), editable: !!document.querySelector("[data-act=edit]")})');
    await clickSel('[data-tab="table"]');
    const rows = await ev('document.querySelectorAll(".table tbody tr").length');
    await clickSel('[data-act="share"]');
    const modal = await ev('!!document.querySelector(".modal #shareLink")');
    await clickSel('.modal [data-act="close"]');
    await clickSel('[data-act="result-card"]');
    await sleep(300);
    const card = await ev('!!document.querySelector(".share-preview img")');
    await clickSel('.modal [data-act="close"]');
    await go('/');
    const restored = await ev('loadDB().players.length');
    return { ok: ro.mode && ro.badge && !ro.editable && rows === 8 && modal && card && restored >= 8, detail: JSON.stringify({ ro, rows, modal, card, restored }) };
  });
  await check('invalid share link shows error state', async () => {
    await cdp.send('Page.navigate', { url: BASE + '#/s/garbage' });
    await sleep(600);
    const txt = await ev('document.getElementById("view").innerText');
    await go('/');
    return { ok: txt.indexOf('غير صالح') >= 0, detail: txt.slice(0, 60) };
  });

  await check('custom dropdown: opens, selects, closes, keyboard', async () => {
    await go('/create');
    const btn = '.dd__btn';
    await clickSel(btn);
    const open = await ev('!!document.querySelector(".dd__menu:not([hidden])")');
    const opts = await ev('document.querySelectorAll(".dd__menu:not([hidden]) .dd__opt").length');
    const imgs = await ev('Array.from(document.querySelectorAll(".dd__menu:not([hidden]) .dd__opt img")).filter(i => i.complete && i.naturalWidth > 0).length');
    await ev('(()=>{const o=document.querySelectorAll(".dd__menu:not([hidden]) .dd__opt"); o[2].click();})()');
    await sleep(250);
    const picked = await ev('document.querySelector(\'[data-role="league"]\').value');
    const closed = await ev('!document.querySelector(".dd__menu:not([hidden])")');
    const label = await ev('document.querySelector(".dd__label").textContent');
    await clickSel(btn);
    await ev('document.querySelector(".dd__btn").focus()');
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
    await sleep(150);
    const focusedOpt = await ev('!!document.activeElement.closest(".dd__opt")');
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await sleep(200);
    const afterKey = await ev('document.querySelector(\'[data-role="league"]\').value');
    await clickSel(btn);
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await sleep(150);
    const escClosed = await ev('!document.querySelector(".dd__menu:not([hidden])")');
    return { ok: open && opts >= 11 && imgs >= 10 && picked === 'seriea' && closed && label.length > 3 && focusedOpt && afterKey && escClosed, detail: JSON.stringify({ open, opts, imgs, picked, closed, label, focusedOpt, afterKey, escClosed }) };
  });
  await check('no broken images on every page', async () => {
    const pages = ['/', '/tournaments', '/create', '/standings', '/players', '/p/' + ids.player, '/t/' + ids.league, '/halloffame'];
    const bad = [];
    for (const h of pages) {
      await go(h);
      const broken = await ev('Array.from(document.images).filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute("src"))');
      if (broken.length) bad.push({ page: h, broken });
    }
    return { ok: bad.length === 0, detail: JSON.stringify(bad) };
  });
  report.scripted = process.env.AUDIT_SKIP_SCRIPTED ? [] : checks;

  /* ---------- generic sweep of every visible control ---------- */
  const sweep = async (viewName, width, height, mobile, hash, prep) => {
    mark('sweep:' + viewName + ':' + width);
    const pageRes = { view: viewName, width, height, controls: 0, dead: [], reloads: [], errors: [], overflow: 0 };
    const errBefore = errors.length;
    await setViewport(width, height, mobile);
    await go(hash);
    if (prep) { await ev(prep); await sleep(300); }
    const saved = await ev('localStorage.getItem("eftm_database_v1")');
    const overflow = await ev('document.documentElement.scrollWidth - document.documentElement.clientWidth');
    pageRes.overflow = overflow;
    // collect visible interactive elements
    const list = await ev(`(() => {
      const sel = 'button, a[href], select, input, textarea, [role="tab"], [data-act], [data-tab], [data-filter], [data-type], [data-emblem], [data-player], [data-leg], [data-open], [data-team-for], .switch';
      const all = Array.from(document.querySelectorAll(sel));
      const out = [];
      all.forEach((el, i) => {
        if (el.closest('[hidden]')) return;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0') return;
        el.setAttribute('data-audit-id', String(out.length));
        const label = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || el.value || '').trim().replace(/\\s+/g, ' ').slice(0, 48);
        out.push({ id: String(out.length), tag: el.tagName.toLowerCase(), type: el.type || '', label, cls: (el.className && el.className.baseVal === undefined ? el.className : '').toString().slice(0, 40), href: el.getAttribute('href') || '' });
      });
      return out;
    })()`);
    pageRes.controls = list.length;
    console.error('[sweep] ' + viewName + ' ' + width + ' controls=' + list.length);
    for (const item of list) {
      console.error('[click] ' + item.id + ' ' + item.tag + ' ' + item.label);
      mark('sweep:' + viewName + ':' + width + ':' + item.label);
      const errN = errors.length;
      const res = await ev(`(async () => {
        const el = document.querySelector('[data-audit-id="${item.id}"]');
        if (!el) return { skip: true };
        window.__auditToken = window.__auditToken || Math.random();
        const token = window.__auditToken;
        window.__auditMut = 0;
        if (window.__auditObs) window.__auditObs.disconnect();
        window.__auditObs = new MutationObserver(m => { window.__auditMut += m.length; });
        window.__auditObs.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
        const before = { hash: location.hash, modal: document.querySelectorAll('.modal').length, toast: document.querySelectorAll('.toast').length, expanded: el.getAttribute('aria-expanded') };
        el.scrollIntoView({ block: 'center' });
        try {
          if (el.tagName === 'SELECT') {
            if (el.options.length > 1) { el.selectedIndex = el.selectedIndex === 0 ? 1 : 0; el.dispatchEvent(new Event('change', { bubbles: true })); }
            else el.dispatchEvent(new Event('change', { bubbles: true }));
          } else if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
            if (el.type === 'checkbox' || el.type === 'radio') el.click();
            else if (el.type !== 'file') { el.value = (el.value || '') + 'x'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
          } else if (el.classList.contains('switch')) {
            const inp = el.querySelector('input'); if (inp) inp.click(); else el.click();
          } else {
            el.click();
          }
        } catch (e) { return { error: String(e && e.message || e) }; }
        await new Promise(r => setTimeout(r, 120));
        const samePage = window.__auditToken === token;
        const after = { hash: location.hash, modal: document.querySelectorAll('.modal').length, toast: document.querySelectorAll('.toast').length, expanded: el.getAttribute ? el.getAttribute('aria-expanded') : null };
        return {
          samePage,
          hashChanged: after.hash !== before.hash,
          modalOpened: after.modal > before.modal,
          toastAdded: after.toast > before.toast,
          expandedChanged: after.expanded !== before.expanded,
          mutated: window.__auditMut > 0,
          active: document.activeElement !== document.body
        };
      })()`);
      if (res.skip) continue;
      const selfLink = item.tag === 'a' && item.href && ('#' + item.href.replace(/^#/, '')) === await ev('location.hash');
      const responded = res.error || res.hashChanged || res.modalOpened || res.toastAdded || res.expandedChanged || res.mutated || selfLink;
      if (res.error) pageRes.dead.push({ ...item, reason: 'error:' + res.error });
      else if (!res.samePage) pageRes.reloads.push({ ...item, reason: 'page reloaded' });
      else if (!responded) pageRes.dead.push({ ...item, reason: 'no response' });
      if (errors.length > errN) pageRes.errors.push({ control: item.label, errors: errors.slice(errN).map(e => e.kind + ': ' + e.text) });
      // cleanup: close modals, restore state, go back to page
      await ev(`(() => {
        document.querySelectorAll('.modal-overlay').forEach(m => m.remove());
        const mr = document.getElementById('modalRoot'); if (mr) mr.innerHTML = '';
        document.body.style.overflow = '';
        document.getElementById('notifPopover').hidden = true;
        if (localStorage.getItem('eftm_database_v1') !== ${JSON.stringify(saved)}) {
          localStorage.setItem('eftm_database_v1', ${JSON.stringify(saved)});
          _db = null; loadDB();
        }
      })()`);
      if (await ev('location.hash') !== hash) await go(hash);
      else if (prep) { await ev(prep); await sleep(150); }
    }
    pageRes.errors = pageRes.errors.concat(errors.slice(errBefore).filter(e => !pageRes.errors.some(x => x.errors.includes(e.kind + ': ' + e.text))).map(e => ({ control: '*', errors: [e.kind + ': ' + e.text] })));
    report.pages.push(pageRes);
    await setViewport(1440, 900, false);
  };

  const shareLink = await ev('EFTM.share.linkFor(getTournament(' + JSON.stringify(ids.league) + '))');
  const views = [
    ['home', '/', null],
    ['tournaments', '/tournaments', null],
    ['create', '/create', null],
    ['league', '/t/' + ids.league, null],
    ['cup', '/t/' + ids.wc, null],
    ['knockout', '/t/' + ids.six, null],
    ['standings', '/standings', null],
    ['history', '/history', null],
    ['halloffame', '/halloffame', null],
    ['players', '/players', null],
    ['player', '/p/' + ids.player, null],
    ['settings', '/settings', null],
    ['about', '/about', null],
    ['tournaments-completed', '/tournaments', `document.querySelector('[data-tab="completed"]').click()`],
    ['tournament-table', '/t/' + ids.league, `document.querySelector('[data-tab="table"]').click()`],
    ['tournament-stats', '/t/' + ids.league, `document.querySelector('[data-tab="stats"]').click()`],
    ['cup-groups', '/t/' + ids.wc, `document.querySelector('[data-tab="groups"]').click()`],
    ['cup-bracket', '/t/' + ids.wc, `document.querySelector('[data-tab="bracket"]').click()`],
    ['history-deleted', '/history', `document.querySelector('[data-tab="deleted"]').click()`],
    ['share', '#/s/' + shareLink.split('#/s/')[1], null],
    ['share-modal', '/t/' + ids.league, `document.querySelector('[data-act="share"]').click()`],
    ['result-card-modal', '/t/' + ids.league, `document.querySelector('[data-act="result-card"]').click()`],
    ['player-modal', '/players', `document.querySelector('[data-act="add"]').click()`],
    ['score-modal', '/t/' + ids.league, `document.querySelector('[data-act="edit"]').click()`],
    ['notif-popover', '/', `document.getElementById('notifBtn').click()`],
    ['drawer', '/', `document.getElementById('menuBtn').click()`],
    ['league-dd', '/create', `(()=>{const d=document.querySelector('.dd'); d.scrollIntoView({block:'center'}); d.querySelector('.dd__btn').click();})()`],
    ['player-dds', '/players', `(()=>{document.querySelector('[data-act="add"]').click(); setTimeout(()=>{const d=document.querySelectorAll('.modal .dd')[0]; d.querySelector('.dd__btn').click();},60);})()`],
    ['team-dd', '/players', `(()=>{document.querySelector('[data-act="add"]').click(); setTimeout(()=>{const d=document.querySelectorAll('.modal .dd')[1]; d.querySelector('.dd__btn').click();},60);})()`]
  ];
  const only = process.env.AUDIT_VIEWS ? process.env.AUDIT_VIEWS.split(',') : null;
  if (!process.env.AUDIT_SCRIPTED_ONLY) {
  for (const [name, hash, prep] of views) {
    if (only && !only.includes(name)) continue;
    for (const [w, h, mobile] of [[1440, 900, false], [390, 844, true]]) {
      await sweep(name, w, h, mobile, hash, prep);
    }
  }
  }

  report.errors = errors;
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  const summary = {
    scripted: { total: checks.length, failed: checks.filter(c => !c.ok).map(c => ({ name: c.name, detail: c.detail, errors: c.errors })) },
    pages: report.pages.map(p => ({ view: p.view, width: p.width, controls: p.controls, dead: p.dead.length, reloads: p.reloads.length, errors: p.errors.length, overflow: p.overflow })),
    totalControls: report.pages.reduce((s, p) => s + p.controls, 0),
    totalDead: report.pages.reduce((s, p) => s + p.dead.length, 0),
    totalReloads: report.pages.reduce((s, p) => s + p.reloads.length, 0),
    totalErrors: errors.length
  };
  console.log(JSON.stringify(summary, null, 2));
  cdp.close();
  proc.kill('SIGKILL');
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
}

main().catch(err => { console.error('AUDIT FAILED:', err); process.exit(1); });
