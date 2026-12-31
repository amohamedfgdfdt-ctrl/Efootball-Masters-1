/* Loads the classic-script data layer into a Node VM with a fake browser. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILES = [
  'js/db/catalog.js', 'js/db/storage.js', 'js/db/cloud.js', 'js/db/players.js',
  'js/logic/draw.js', 'js/logic/league.js', 'js/logic/groups.js', 'js/logic/cup.js',
  'js/logic/stats.js', 'js/db/tournaments.js', 'js/core/share.js', 'js/core/resultcard.js',
];

function makeContext() {
  const store = new Map();
  const localStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
    clear: () => store.clear(),
  };
  const sandbox = {
    console, setTimeout, clearTimeout, Math, Date, JSON, Intl, Promise,
    localStorage,
    window: {},
    document: { createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }) },
    location: { pathname: '/', href: 'http://localhost/', origin: 'http://localhost' },
    navigator: { onLine: true },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  for (const f of FILES) {
    const code = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    vm.runInContext(code, ctx, { filename: f });
  }
  return ctx;
}

module.exports = { makeContext, FILES };
