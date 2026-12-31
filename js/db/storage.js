const DB_KEY = "eftm_database_v1";

let _db = null;

function emptyDB() {
  return {
    players: [],
    tournaments: [],
    seasons: [],
    archivedTournaments: [],
    settings: { theme: "dark", sound: true, effects: true },
    notifications: [],
    createdAt: Date.now(),
  };
}

function normalizeDB(data) {
  const source = data && typeof data === "object" && !Array.isArray(data) ? data : {};
  const asArray = value => {
    if (Array.isArray(value)) return value;
    if (value && typeof value === "object") {
      return Object.keys(value).filter(key => /^(0|[1-9]\d*)$/.test(key))
        .sort((a,b) => Number(a)-Number(b)).map(key => value[key]);
    }
    return [];
  };
  return {
    ...emptyDB(), ...source,
    players: asArray(source.players),
    tournaments: asArray(source.tournaments),
    seasons: asArray(source.seasons),
    archivedTournaments: asArray(source.archivedTournaments),
    notifications: asArray(source.notifications),
    settings: { theme: "dark", sound: true, effects: true, ...(source.settings && typeof source.settings === "object" ? source.settings : {}) },
    createdAt: source.createdAt || Date.now(),
  };
}

function loadDB() {
  if (_db) { _db = normalizeDB(_db); return _db; }
  try {
    const raw = localStorage.getItem(DB_KEY);
    _db = normalizeDB(raw ? JSON.parse(raw) : emptyDB());
  } catch (e) {
    console.error("DB load failed, resetting.", e);
    _db = emptyDB();
  }
  return _db;
}

function saveDB() {
  if (!_db) return;
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(_db));
  } catch (err) {
    console.error("Save failed:", err);
    if (typeof window !== "undefined" && window.EFTM_UI && window.EFTM_UI.toast) {
      window.EFTM_UI.toast("مساحة التخزين ممتلئة — احفظ نسخة احتياطية وامسح بيانات قديمة", "⚠️");
    }
  }
  pushRemoteDB(); // no-op if remote sync isn't configured
  pushSharedTournament(); // publish only organizer-owned group tournament data
}

function stableJSON(value) {
  if (Array.isArray(value)) return "[" + value.map(stableJSON).join(",") + "]";
  if (value && typeof value === "object") return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + stableJSON(value[key])).join(",") + "}";
  return JSON.stringify(value);
}

function hasUserData(data) {
  return !!(data && ((data.players && data.players.length) || (data.tournaments && data.tournaments.length) || (data.seasons && data.seasons.length)));
}

function uid(prefix) {
  return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function pushNotification(text, icon) {
  const db = loadDB();
  db.notifications.unshift({ id: uid("ntf"), text, icon: icon || "🔔", time: Date.now(), read: false });
  db.notifications = db.notifications.slice(0, 100);
  saveDB();
  if (typeof window !== "undefined" && window.EFTM_UI && window.EFTM_UI.toast) {
    window.EFTM_UI.toast(text, icon);
  }
}

function exportBackupJSON() {
  return JSON.stringify(loadDB(), null, 2);
}

function importBackupJSON(json) {
  const parsed = JSON.parse(json);
  if (!parsed || typeof parsed !== "object") throw new Error("ملف غير صالح");
  if (!Array.isArray(parsed.players) || !Array.isArray(parsed.tournaments) || !Array.isArray(parsed.seasons)) {
    throw new Error("الملف مش نسخة احتياطية صحيحة من eFootball Tournament Master");
  }
  if (!parsed.settings) parsed.settings = { theme: "dark", sound: true, effects: true };
  if (!parsed.notifications) parsed.notifications = [];
  _db = parsed;
  saveDB();
}

function resetDatabase() {
  _db = emptyDB();
  saveDB();
}
