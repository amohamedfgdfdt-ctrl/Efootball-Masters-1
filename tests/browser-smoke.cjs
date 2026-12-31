"use strict";
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const port = 4173;
const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1", "--directory", root], { stdio: "ignore" });
let browser;

(async () => {
  try {
    await new Promise(resolve => setTimeout(resolve, 900));
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce"
    });
    const pageErrors = [];
    await page.addInitScript(() => {
      localStorage.setItem("eftm_database_v1", JSON.stringify({ settings: { theme: "light" } }));
      localStorage.setItem("eftm_first_run_guide_v1", "1");
    });
    page.on("pageerror", error => pageErrors.push(error.message));

    await page.goto("http://127.0.0.1:" + port + "/", { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForFunction(() => {
      const home = document.querySelector('.eftm-view[data-view="home"]');
      return home && home.style.display === "block";
    }, null, { timeout: 15000 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, "home should not overflow horizontally on a 390px screen");
    assert.equal(await page.locator(".home-dashboard-heading").count(), 1, "home should show a clear dashboard heading");
    assert.equal(await page.locator(".home-topstrip").count(), 0, "duplicate status strip should not consume dashboard space");
    assert.equal(await page.locator(".home-empty-panel").count(), 1, "empty home should show a dedicated primary action panel");
    assert.equal(await page.locator(".home-shortcut-card").count(), 4, "home should separate tournament, player, history, and hall of fame shortcuts");
    assert.equal(await page.locator(".home-brand-banner").count(), 1, "home should show the branded gold hero banner");
    assert.equal(await page.locator(".topbar-brand-text").innerText(), "Efootball\nMasters", "header should use the supplied Efootball Masters brand lockup");
    assert.equal(await page.locator(".eftm-logo-badge img").getAttribute("src"), "./assets/brand-mark.svg", "header should use the new M brand mark");
    assert.equal((await page.locator("body").innerText()).includes("/div>"), false, "broken literal closing tag must not appear on the page");

    assert.equal(await page.locator("html").getAttribute("data-mode"), "dark", "saved light preference must not override the fixed theme");

    const menu = page.locator(".topbar-menu-btn");
    await menu.waitFor({ state: "visible" });
    await menu.click();
    await page.waitForFunction(() => document.querySelector(".eftm-drawer")?.classList.contains("is-open"));
    assert.equal(await page.locator(".eftm-drawer [data-view]").count(), 8, "sidebar should expose all eight destinations");

    await page.getByRole("button", { name: /النظام/ }).click();
    await page.locator('.eftm-drawer a[data-view="settings"]').click();
    await page.waitForFunction(() => document.querySelector('.eftm-view[data-view="settings"]')?.style.display === "block");

    for (const view of ["home", "tournament", "leaderboard", "statistics", "history", "settings", "halloffame", "player"]) {
      await page.evaluate(viewName => { location.hash = "/" + viewName; }, view);
      await page.waitForFunction(viewName => {
        const target = document.querySelector('.eftm-view[data-view="' + viewName + '"]');
        return target && target.style.display === "block";
      }, view, { timeout: 10000 });
    }

    await page.evaluate(() => { location.hash = "/tournament?action=new"; });
    await page.waitForFunction(() => {
      const form = document.querySelector("#view-create");
      return form && form.style.display === "block";
    }, null, { timeout: 10000 });
    assert.equal(await page.locator("#form-create-tournament").count(), 1, "new tournament form should be present");

    await page.locator("#t-name").fill("Automated Knockout Test");
    assert.equal(await page.locator("#form-create-tournament button[type=submit]").isVisible(), false, "create and draw action must stay hidden before all steps are complete");
    await page.locator('#type-grid [data-type="knockout"]').click();
    await page.locator("#wizard-next").click();
    await page.waitForFunction(() => !document.querySelector('[data-wizard-panel="2"]').hidden);

    for (let i = 1; i <= 4; i++) {
      await page.locator("#new-player-name").fill("CI Player " + i);
      await page.locator("#add-player-btn").click();
      await page.waitForFunction(count => Number(document.querySelector("#selected-count").textContent) === count, i);
    }

    await page.locator("#t-playercount").fill("4");
    await page.locator("#wizard-next").click();
    assert.equal(await page.locator("#form-create-tournament button[type=submit]").isVisible(), true, "create and draw action should appear only on the final review step");
    const egyptFlag = await page.evaluate(() => window.EFTM_UI.teamMarkSVG({ flag: "🇪🇬", seed: "egypt", colors: window.EFTM_DB.DEFAULT_THEME }, 28));
    assert.ok(egyptFlag.includes("https://flagcdn.com/w80/eg.png"), "national teams should render a real flag image");
    await page.locator('#form-create-tournament button[type="submit"]').click();
    await page.waitForFunction(() => /^#\/tournament\?id=/.test(location.hash), null, { timeout: 20000 });
    await page.waitForSelector(".bracket-viewer .bracket-round", { timeout: 10000 });
    assert.equal(await page.locator(".bracket-viewer .bracket-round").count(), 2, "four-player knockout should render semifinal and final rounds");

    const tournamentId = await page.evaluate(() => new URLSearchParams(location.hash.split("?")[1]).get("id"));
    const semifinalIds = await page.evaluate(id => window.EFTM_DB.getTournament(id).matches.filter(match => match.round === 1).map(match => match.id), tournamentId);
    assert.equal(semifinalIds.length, 2, "four-player knockout should start with two semifinals");
    for (const matchId of semifinalIds) {
      await page.locator("#hg-" + matchId).fill("2");
      await page.locator("#ag-" + matchId).fill("0");
      await page.locator('button.save-score-btn[data-mid="' + matchId + '"]').click();
      await page.waitForFunction(args => {
        const tournament = window.EFTM_DB.getTournament(args.tournamentId);
        return tournament.matches.some(match => match.id === args.matchId && match.played);
      }, { tournamentId, matchId }, { timeout: 10000 });
    }
    const finalCount = await page.evaluate(id => window.EFTM_DB.getTournament(id).matches.filter(match => match.round === 2).length, tournamentId);
    assert.equal(finalCount, 1, "deciding both semifinals should generate the final match");
    const finalState = await page.evaluate(id => {
      const DB = window.EFTM_DB;
      const tournament = DB.getTournament(id);
      const finalMatch = tournament.matches.find(match => match.round === 2);
      DB.recordResult(id, finalMatch.id, 2, 0);
      const completed = DB.completeTournament(id);
      const saved = DB.getTournament(id);
      return { champion: saved.knockoutChampion, status: saved.status, completed: !!completed };
    }, tournamentId);
    assert.ok(finalState.champion, "final result should decide the knockout champion");
    assert.equal(finalState.status, "completed", "finished knockout tournament should be completable");

    const secondaryChecks = await page.evaluate(id => {
      const DB = window.EFTM_DB;
      const playerIds = DB.getTournament(id).playerIds;
      const league = DB.createTournament({
        name: "Automated League Test", logo: "كأس", type: "league", legMode: "single",
        pointsSystem: { win: 3, draw: 1, loss: 0 }, playerIds
      });
      const leagueMatches = league.matches.slice();
      leagueMatches.forEach(match => DB.recordResult(league.id, match.id, 2, 0));
      const savedLeague = DB.getTournament(league.id);
      const standings = DB.computeStandings(savedLeague);

      const cup = DB.createTournament({
        name: "Automated Cup Test", logo: "كأس", type: "cup", leagueId: "custom_cup",
        legMode: "single", groupSize: 4, qualifiersPerGroup: 2,
        pointsSystem: { win: 3, draw: 1, loss: 0 }, playerIds
      });
      const groupMatches = cup.matches.filter(match => match.stage === "group");
      groupMatches.forEach(match => DB.recordResult(cup.id, match.id, 2, 0));
      const savedCup = DB.getTournament(cup.id);
      return {
        leagueId: league.id,
        leagueMatchCount: leagueMatches.length,
        standingsCount: standings.length,
        standingsPlayed: standings.every(row => row.played === 3),
        standingsSnapshots: savedLeague.standingsHistory.length,
        cupId: cup.id,
        cupGroupCount: groupMatches.length,
        cupKnockoutCount: savedCup.matches.filter(match => match.stage === "knockout").length
      };
    }, tournamentId);
    assert.equal(secondaryChecks.leagueMatchCount, 6, "four-player league should generate six round-robin matches");
    assert.equal(secondaryChecks.standingsCount, 4, "league standings should include all four players");
    assert.equal(secondaryChecks.standingsPlayed, true, "all league players should have three played matches");
    assert.equal(secondaryChecks.standingsSnapshots, 6, "league results should create standings snapshots");
    assert.equal(secondaryChecks.cupGroupCount, 6, "four-player cup group should generate six group matches");
    assert.equal(secondaryChecks.cupKnockoutCount, 1, "completed cup group should seed a final between two qualifiers");

    await page.evaluate(id => { location.hash = "/tournament?id=" + id; }, secondaryChecks.cupId);
    await page.waitForSelector(".bracket-viewer .bracket-round", { timeout: 10000 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, "bracket should stay inside the mobile viewport");

    await page.setViewportSize({ width: 360, height: 804 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, "mobile layout should not overflow at 360px");
    await page.setViewportSize({ width: 1440, height: 900 });
    assert.equal(await page.locator(".eftm-drawer").evaluate(el => getComputedStyle(el).left), "0px", "desktop navigation should sit on the left like the reference layout");
    const visibleText = await page.locator("body").innerText();
    assert.doesNotMatch(visibleText, /[\p{Extended_Pictographic}\p{Regional_Indicator}]/u, "visible UI must not contain emoji glyphs");
    assert.equal(pageErrors.length, 0, "browser should not report uncaught JavaScript errors: " + pageErrors.join("; "));

    process.stdout.write("Browser smoke passed: dashboard layout, M brand lockup, malformed HTML regression, sidebar, eight routes, knockout progression/completion, league standings, cup qualification, and emoji-free visible text.\\n");
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})().catch(error => {
  process.stderr.write(String(error.stack || error) + "\n");
  process.exitCode = 1;
});
