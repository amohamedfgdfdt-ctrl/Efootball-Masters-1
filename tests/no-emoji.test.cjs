"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { stripEmoji } = require("../js/no-emoji.js");

test("removes pictographic emoji while preserving Arabic and Latin text", () => {
  assert.equal(stripEmoji("بطولة الأصدقاء 🏆 Efootball Masters"), "بطولة الأصدقاء كأس Efootball Masters");
});

test("converts regional-indicator flags to readable country codes", () => {
  assert.equal(stripEmoji("🇪🇬 🇧🇷"), "EG BR");
});

test("removes joined and skin-tone emoji sequences", () => {
  assert.equal(stripEmoji("👨‍👩‍👧‍👦 👍🏽"), " ");
});

test("removes keycap emoji and variation selectors", () => {
  assert.equal(stripEmoji("المرحلة 1️⃣ ✓"), "المرحلة 1 ✓");
});

test("keeps ordinary punctuation and mathematical symbols", () => {
  assert.equal(stripEmoji("3 - 0 | 90% | +2"), "3 - 0 | 90% | +2");
});


const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const appFiles = [
  "core/ui.js", "core/router.js", "core/bootstrap.js",
  "views/home.js", "views/tournament.js", "views/leaderboard.js",
  "views/statistics.js", "views/history.js", "views/settings.js",
  "views/halloffame.js", "views/player.js", "sidebar.js", "no-emoji.js"
];
const app = appFiles.map(file => fs.readFileSync(path.join(root, "js", file), "utf8")).join("\n");

test("all eight router destinations have matching view containers", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const views = ["home", "tournament", "leaderboard", "statistics", "history", "settings", "halloffame", "player"];
  for (const view of views) assert.match(html, new RegExp('data-view="' + view + '"'));
});

test("fixed theme has no visible theme switch", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.doesNotMatch(html, /id="theme-toggle"/);
  assert.doesNotMatch(app, /getElementById\("theme-toggle"\)/);
});

test("the cancelled APK flow is not present", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.doesNotMatch(html + app, /efootball-masters\.apk|download-apk|apk-download/i);
});

test("the static HTML shell contains no emoji glyphs", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.doesNotMatch(html, /[\p{Extended_Pictographic}\p{Regional_Indicator}]/u);
});

test("modular application scripts load in dependency order", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const required = [
    "./js/core/ui.js", "./js/core/router.js",
    "./js/views/home.js", "./js/views/tournament.js", "./js/views/leaderboard.js",
    "./js/views/statistics.js", "./js/views/history.js", "./js/views/settings.js",
    "./js/views/halloffame.js", "./js/views/player.js", "./js/core/bootstrap.js"
  ];
  let last = -1;
  for (const script of required) {
    const position = html.indexOf('src="' + script + '"');
    assert.ok(position > last, script + " must be loaded after its dependency");
    last = position;
  }
});
