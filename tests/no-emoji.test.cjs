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
