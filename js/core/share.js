/* ==========================================================================
   share.js — read-only tournament links (no server, no accounts)
   The whole tournament is packed into the URL hash, compressed inline.
   Opening the link renders the same numbers (matches / bracket / table /
   stats) with every edit control removed.
   ========================================================================== */
(function (root) {
  "use strict";
  const EFTM = root.EFTM = root.EFTM || {};

  /* ---------------- LZ-string (inline, no CDN) ---------------- */
  const LZ = (function () {
    const f = String.fromCharCode;
    const keyStrUriSafe = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-$";
    const baseReverseDic = {};

    function getBaseValue(alphabet, character) {
      if (!baseReverseDic[alphabet]) {
        baseReverseDic[alphabet] = {};
        for (let i = 0; i < alphabet.length; i++) baseReverseDic[alphabet][alphabet.charAt(i)] = i;
      }
      return baseReverseDic[alphabet][character];
    }

    function compress(uncompressed, bitsPerChar, getCharFromInt) {
      if (uncompressed == null) return "";
      let i, value;
      const dictionary = {};
      const dictionaryToCreate = {};
      let c = "", wc = "", w = "";
      let enlargeIn = 2, dictSize = 3, numBits = 2;
      const data = [];
      let dataVal = 0, dataPosition = 0;

      const pushBit = bit => {
        dataVal = (dataVal << 1) | bit;
        if (dataPosition === bitsPerChar - 1) {
          dataPosition = 0;
          data.push(getCharFromInt(dataVal));
          dataVal = 0;
        } else dataPosition++;
      };
      const pushBits = (val, count) => {
        for (let k = 0; k < count; k++) { pushBit(val & 1); val = val >> 1; }
      };

      for (let ii = 0; ii < uncompressed.length; ii += 1) {
        c = uncompressed.charAt(ii);
        if (!Object.prototype.hasOwnProperty.call(dictionary, c)) {
          dictionary[c] = dictSize++;
          dictionaryToCreate[c] = true;
        }
        wc = w + c;
        if (Object.prototype.hasOwnProperty.call(dictionary, wc)) {
          w = wc;
        } else {
          if (Object.prototype.hasOwnProperty.call(dictionaryToCreate, w)) {
            if (w.charCodeAt(0) < 256) {
              pushBits(0, numBits);
              value = w.charCodeAt(0);
              pushBits(value, 8);
            } else {
              pushBits(1, numBits);
              value = w.charCodeAt(0);
              pushBits(value, 16);
            }
            enlargeIn--;
            if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
            delete dictionaryToCreate[w];
          } else {
            value = dictionary[w];
            pushBits(value, numBits);
          }
          enlargeIn--;
          if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
          dictionary[wc] = dictSize++;
          w = String(c);
        }
      }

      if (w !== "") {
        if (Object.prototype.hasOwnProperty.call(dictionaryToCreate, w)) {
          if (w.charCodeAt(0) < 256) {
            pushBits(0, numBits);
            value = w.charCodeAt(0);
            pushBits(value, 8);
          } else {
            pushBits(1, numBits);
            value = w.charCodeAt(0);
            pushBits(value, 16);
          }
          enlargeIn--;
          if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
          delete dictionaryToCreate[w];
        } else {
          value = dictionary[w];
          pushBits(value, numBits);
        }
        enlargeIn--;
        if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
      }

      pushBits(2, numBits);
      while (true) {
        dataVal = dataVal << 1;
        if (dataPosition === bitsPerChar - 1) { data.push(getCharFromInt(dataVal)); break; }
        dataPosition++;
      }
      return data.join("");
    }

    function decompress(length, resetValue, getNextValue) {
      const dictionary = [];
      let enlargeIn = 4, dictSize = 4, numBits = 3;
      let entry = "", w, c;
      const result = [];
      const data = { val: getNextValue(0), position: resetValue, index: 1 };

      const readBits = count => {
        let bits = 0, power = 1, maxpower = Math.pow(2, count);
        while (power !== maxpower) {
          const resb = data.val & data.position;
          data.position >>= 1;
          if (data.position === 0) { data.position = resetValue; data.val = getNextValue(data.index++); }
          bits |= (resb > 0 ? 1 : 0) * power;
          power <<= 1;
        }
        return bits;
      };

      for (let i = 0; i < 3; i += 1) dictionary[i] = i;

      let next = readBits(2);
      switch (next) {
        case 0: c = f(readBits(8)); break;
        case 1: c = f(readBits(16)); break;
        case 2: return "";
      }
      dictionary[3] = c;
      w = c;
      result.push(c);
      while (true) {
        if (data.index > length) return "";
        c = readBits(numBits);
        switch (c) {
          case 0: dictionary[dictSize++] = f(readBits(8)); c = dictSize - 1; enlargeIn--; break;
          case 1: dictionary[dictSize++] = f(readBits(16)); c = dictSize - 1; enlargeIn--; break;
          case 2: return result.join("");
        }
        if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
        if (dictionary[c] !== undefined) entry = dictionary[c];
        else if (c === dictSize) entry = w + w.charAt(0);
        else return null;
        result.push(entry);
        dictionary[dictSize++] = w + entry.charAt(0);
        enlargeIn--;
        w = entry;
        if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
      }
    }

    return {
      compressToEncodedURIComponent: function (input) {
        if (input == null) return "";
        return compress(input, 6, a => keyStrUriSafe.charAt(a));
      },
      decompressFromEncodedURIComponent: function (input) {
        if (input == null) return "";
        if (input === "") return null;
        input = input.replace(/ /g, "+");
        return decompress(input.length, 32, index => getBaseValue(keyStrUriSafe, input.charAt(index)));
      }
    };
  })();

  /* ---------------- payload ---------------- */
  const VERSION = 1;
  const ID_TOKEN = /^~\d+~$/;

  function remap(json, ids) {
    const safe = ids.every(id => typeof id === "string" && id.length > 2 && !ID_TOKEN.test(id));
    if (!safe) return json;
    let out = json;
    ids.forEach((id, k) => { out = out.split(JSON.stringify(id)).join(JSON.stringify("~" + k + "~")); });
    return out;
  }

  function unmap(json, ids) {
    if (!Array.isArray(ids)) return json;
    let out = json;
    ids.forEach((id, k) => { out = out.split(JSON.stringify("~" + k + "~")).join(JSON.stringify(id)); });
    return out;
  }

  /* Matches are stored as positional arrays: same data, a third of the bytes. */
  const M_FIELDS = ["id", "round", "homeId", "awayId", "homeGoals", "awayGoals", "played", "isBye",
    "leg", "stage", "groupIndex", "tieId", "playedAt", "penaltyHome", "penaltyAway", "penaltyWinner", "lateJoin"];
  const M_BOOL = { played: 1, isBye: 1, lateJoin: 1 };

  function encMatch(m) {
    const row = M_FIELDS.map(k => {
      const v = m[k];
      if (v === undefined || v === null) return null;
      if (M_BOOL[k]) return v ? 1 : 0;
      return v;
    });
    while (row.length && row[row.length - 1] === null) row.pop();
    const extra = {};
    let hasExtra = false;
    Object.keys(m).forEach(k => { if (M_FIELDS.indexOf(k) === -1) { extra[k] = m[k]; hasExtra = true; } });
    if (hasExtra) row.push(extra);
    return row;
  }

  function decMatch(row) {
    const copy = row.slice();
    let extra = null;
    const tail = copy[copy.length - 1];
    if (tail && typeof tail === "object" && !Array.isArray(tail)) extra = copy.pop();
    const m = {};
    M_FIELDS.forEach((k, i) => {
      const v = copy[i];
      if (v === undefined || v === null) return;
      m[k] = M_BOOL[k] ? !!v : v;
    });
    if (extra) Object.assign(m, extra);
    return m;
  }

  function encGroup(g) {
    const extra = {};
    let hasExtra = false;
    Object.keys(g).forEach(k => { if (k !== "name" && k !== "playerIds") { extra[k] = g[k]; hasExtra = true; } });
    const row = [g.name, g.playerIds || []];
    if (hasExtra) row.push(extra);
    return row;
  }

  function decGroup(row) {
    const g = { name: row[0], playerIds: row[1] || [] };
    if (row[2] && typeof row[2] === "object") Object.assign(g, row[2]);
    return g;
  }

  function encTeams(pt) {
    if (!pt) return null;
    return Object.keys(pt).map(k => [k, (pt[k] && pt[k].catalog) || null, (pt[k] && pt[k].id) || null]);
  }

  function decTeams(rows) {
    if (!Array.isArray(rows)) return null;
    const out = {};
    rows.forEach(r => { out[r[0]] = { catalog: r[1], id: r[2] }; });
    return out;
  }

  function pack(t) {
    const ids = (t.playerIds || []).slice();
    const players = ids.filter(id => id !== "__BYE__").map(id => {
      const p = (typeof getPlayer === "function" ? getPlayer(id) : null) || { id: id, name: "—" };
      return [p.id, p.name, p.team || "", p.teamCatalog || null, p.teamId || null];
    });
    const compact = {
      i: t.id, n: t.name, l: t.logo, ty: t.type, lg: t.leagueId || null, cl: t.customLeagueName || null,
      lm: t.legMode || "single", ps: t.pointsSystem || null, ids: ids, pt: encTeams(t.playerTeams),
      m: (t.matches || []).map(encMatch), g: t.groups ? t.groups.map(encGroup) : null,
      q: t.qualifiersPerGroup == null ? null : t.qualifiersPerGroup,
      ch: t.knockoutChampion || null, ru: t.knockoutRunnerUp || null, st: t.status || "ongoing",
      aw: t.awards || null, c: t.createdAt || null, cc: t.completedAt || null,
      wd: t.withdrawnPlayerIds || [], sh: t.standingsHistory || []
    };
    // Only the latest rank snapshot matters for the trend arrows.
    compact.sh = (compact.sh || []).slice(-1);

    // Short ids keep the link small: every long id becomes a ~n~ token.
    const tokens = [];
    const addToken = id => {
      if (typeof id !== "string" || !id || ID_TOKEN.test(id)) return;
      if (tokens.indexOf(id) === -1) tokens.push(id);
    };
    players.forEach(p => addToken(p[0]));
    (compact.m || []).forEach(m => { addToken(m.id); addToken(m.tieId); });

    const json = remap(JSON.stringify(compact), tokens);
    return LZ.compressToEncodedURIComponent(JSON.stringify({ v: VERSION, p: players, k: tokens, t: json }));
  }

  function unpack(code) {
    if (!code || typeof code !== "string") return null;
    let outer;
    try {
      const json = LZ.decompressFromEncodedURIComponent(code);
      if (!json) return null;
      outer = JSON.parse(json);
    } catch (err) { return null; }
    if (!outer || outer.v !== VERSION || !Array.isArray(outer.p) || typeof outer.t !== "string") return null;
    let c;
    try {
      c = JSON.parse(unmap(outer.t, Array.isArray(outer.k) ? outer.k : outer.p.map(row => row[0])));
    } catch (err) { return null; }
    if (!c || !c.n || !Array.isArray(c.m) || !Array.isArray(c.ids)) return null;

    const players = outer.p.map(row => ({
      id: row[0], name: row[1], team: row[2] || "", teamCatalog: row[3] || null, teamId: row[4] || null,
      avatar: "", level: 1, xp: 0,
      career: {
        tournamentsPlayed: 0, tournamentsWon: 0, matchesPlayed: 0, wins: 0, draws: 0, losses: 0,
        goals: 0, goalsConceded: 0, cleanSheets: 0, hattricks: 0, fiveStars: 0, biggestWin: null,
        currentWinStreak: 0, bestWinStreak: 0, currentUnbeatenStreak: 0, bestUnbeatenStreak: 0,
        bonusCount: 0, achievements: []
      }
    }));

    const t = {
      id: c.i, name: c.n, logo: c.l, type: c.ty, leagueId: c.lg || null, customLeagueName: c.cl || null,
      legMode: c.lm || "single",
      pointsSystem: c.ps || { win: 3, draw: 1, loss: 0, bonusFiveGoals: false, bonusCleanSheet: false },
      playerIds: c.ids, playerTeams: decTeams(c.pt),
      matches: (c.m || []).map(decMatch), groups: c.g ? c.g.map(decGroup) : null,
      qualifiersPerGroup: c.q == null ? null : c.q,
      knockoutChampion: c.ch || null, knockoutRunnerUp: c.ru || null,
      status: c.st || "ongoing", awards: c.aw || null,
      createdAt: c.c || Date.now(), completedAt: c.cc || null,
      withdrawnPlayerIds: c.wd || [], standingsHistory: c.sh || [],
      organizerUid: null, groupCode: null, seasonId: null
    };
    return { t: t, players: players };
  }

  /* ---------------- link ---------------- */
  function linkFor(t) {
    const base = location.origin + location.pathname;
    return base + "#/s/" + pack(t);
  }

  /* ---------------- read-only globals ---------------- */
  let saved = null;

  function applyGlobals(players) {
    if (!saved) saved = { getPlayer: root.getPlayer, allPlayers: root.allPlayers };
    const map = new Map(players.map(p => [p.id, p]));
    root.getPlayer = function (id) { return map.get(id); };
    root.allPlayers = function () {
      return players.slice().sort((a, b) => a.name.localeCompare(b.name, "ar"));
    };
  }

  function restoreGlobals() {
    if (!saved) return;
    if (saved.getPlayer) root.getPlayer = saved.getPlayer;
    if (saved.allPlayers) root.allPlayers = saved.allPlayers;
    saved = null;
  }

  /* ---------------- share sheet ---------------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      const el = document.createElement("textarea");
      el.value = text;
      el.setAttribute("readonly", "");
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      try { document.execCommand("copy"); resolve(); } catch (err) { reject(err); }
      finally { el.remove(); }
    });
  }

  function openSheet(t) {
    const ui = EFTM.ui;
    const icons = EFTM.icons;
    const link = linkFor(t);
    ui.modal({
      title: "مشاركة البطولة",
      body:
        '<p class="hint" style="margin-bottom:10px">لينك واحد للبطولة دي بس — يفتح عرضًا للقراءة فقط: نفس المباريات والترتيب والشجرة والإحصائيات، من غير أي تعديل.</p>' +
        '<div class="field"><label class="label" for="shareLink">اللينك</label>' +
          '<input class="input" id="shareLink" type="text" readonly value="' + ui.esc(link) + '" style="direction:ltr;text-align:left;font-size:12px"></div>' +
        '<div class="row gap-8 wrap" style="margin-top:10px">' +
          '<span class="badge badge--gold">' + icons.get("lock", 11) + "عرض للقراءة فقط</span>" +
          '<span class="badge badge--muted">' + ui.num(link.length) + " حرف</span>" +
        "</div>",
      footer:
        '<button class="btn btn--gold" type="button" data-act="copy">' + icons.get("copy", 15) + "نسخ اللينك</button>" +
        '<button class="btn btn--ghost" type="button" data-act="native" hidden>' + icons.get("share", 15) + "مشاركة</button>" +
        '<button class="btn btn--quiet" type="button" data-act="close">إغلاق</button>',
      onMount: (el, close) => {
        const input = el.querySelector("#shareLink");
        input.addEventListener("focus", () => input.select());
        el.querySelector('[data-act="close"]').addEventListener("click", close);
        el.querySelector('[data-act="copy"]').addEventListener("click", () => {
          copyText(link).then(() => ui.toast("تم نسخ اللينك", "success")).catch(() => {
            input.select();
            ui.toast("انسخ اللينك يدويًا من الحقل", "error");
          });
        });
        const nativeBtn = el.querySelector('[data-act="native"]');
        if (navigator.share) {
          nativeBtn.hidden = false;
          nativeBtn.addEventListener("click", () => {
            navigator.share({ title: t.name, text: "بطولة " + t.name + " — عرض للقراءة فقط", url: link }).catch(() => {});
          });
        }
      }
    });
  }

  EFTM.share = {
    pack: pack,
    unpack: unpack,
    linkFor: linkFor,
    applyGlobals: applyGlobals,
    restoreGlobals: restoreGlobals,
    openSheet: openSheet,
    _lz: LZ
  };
})(window);
