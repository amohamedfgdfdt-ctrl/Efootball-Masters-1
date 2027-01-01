const _remoteSync = {
  enabled:false, ref:null, justSavedLocally:false, onRemoteChange:null,
  baseJSON:null, pendingRemote:null, pendingLocal:null, offFn:null, writing:false, dirty:false,
};

let _sharedGroup = { code:null, ref:null, offFn:null, latest:null, writing:false };

const FIREBASE_CONFIG_KEY = "eftm_firebase_config";

const _cloud = { user: null, statusListener: null };

const DEFAULT_FIREBASE_CONFIG = Object.freeze({
  apiKey: "AIzaSyDUvIJi2xWrNnzNBirItA8M0sFM__qpXPo",
  authDomain: "efootball-masters-by-tacliz.firebaseapp.com",
  databaseURL: "https://efootball-masters-by-tacliz-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "efootball-masters-by-tacliz",
  storageBucket: "efootball-masters-by-tacliz.firebasestorage.app",
  messagingSenderId: "313363172541",
  appId: "1:313363172541:web:0dc5460b406676ad2f7bd4",
  measurementId: "G-7LNZ7RXCMV"
});

async function _ensureFirebaseApp() {
  const config = getFirebaseConfig();
  if (!config) throw new Error("no-config");
  await _loadScriptOnce("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
  await _loadScriptOnce("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js");
  await _loadScriptOnce("https://www.gstatic.com/firebasejs/10.14.1/firebase-database-compat.js");
  if (!_cloudAppInited) {
    firebase.initializeApp(config);
    _cloudAppInited = true;
  }
}

function makeGroupCode(){
  const bytes=new Uint8Array(10);
  if(window.crypto?.getRandomValues)window.crypto.getRandomValues(bytes);else for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);
  return Array.from(bytes,b=>GROUP_CODE_ALPHABET[b%GROUP_CODE_ALPHABET.length]).join("");
}

function getFirebaseConfig() {
  // Cloud sync is opt-in: without a config saved on this device the app stays
  // fully local and never loads any external script.
  try {
    const raw = localStorage.getItem(FIREBASE_CONFIG_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    if (!saved || typeof saved !== "object") return null;
    return saved.projectId === DEFAULT_FIREBASE_CONFIG.projectId
      ? { ...DEFAULT_FIREBASE_CONFIG, ...saved }
      : saved;
  } catch (e) { return null; }
}

function setFirebaseConfig(configObj) {
  localStorage.setItem(FIREBASE_CONFIG_KEY, JSON.stringify(configObj));
}

function clearFirebaseConfig() {
  localStorage.removeItem(FIREBASE_CONFIG_KEY);
}

function _loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
    const s = document.createElement("script");
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("تعذر تحميل مكتبة المزامنة — تحقق من الاتصال بالإنترنت"));
    document.head.appendChild(s);
  });
}

let _cloudAppInited = false;

function notifyCloudStatus(status) {
  if (_cloud.statusListener) { try { _cloud.statusListener(status); } catch (e) {} }
}

function onCloudStatusChange(fn) { _cloud.statusListener = fn; }

function getCloudUser() { return _cloud.user; }

async function signInWithGoogle() {
  await _ensureFirebaseApp();
  const provider = new firebase.auth.GoogleAuthProvider();
  const result = await firebase.auth().signInWithPopup(provider);
  return result.user;
}

async function signOutCloud() {
  detachSharedGroup();
  try {
    if (window.firebase && firebase.auth) await firebase.auth().signOut();
  } catch (e) { /* ignore */ }
  if (_remoteSync.ref && _remoteSync.offFn) { try { _remoteSync.offFn(); } catch (e) {} }
  _remoteSync.enabled = false;
  _remoteSync.ref = null;
  _cloud.user = null;
  notifyCloudStatus("signed-out");
}

function _attachAccountListener() {
  if (!_remoteSync.ref) return;
  if (_remoteSync.offFn) { try { _remoteSync.offFn(); } catch (e) {} }
  const handler = snap => {
    const raw = snap.val();
    if (!raw) return;
    const remote = normalizeDB(raw), remoteJSON = stableJSON(remote);
    if (_remoteSync.justSavedLocally) { _remoteSync.baseJSON = remoteJSON; return; }
    if (_remoteSync.baseJSON !== null && stableJSON(_db) !== _remoteSync.baseJSON && remoteJSON !== _remoteSync.baseJSON) {
      _remoteSync.pendingRemote = remote;
      _remoteSync.pendingLocal = normalizeDB(JSON.parse(JSON.stringify(_db)));
      _remoteSync.enabled = false;
      notifyCloudStatus("conflict");
      return;
    }
    _db = remote;
    _remoteSync.baseJSON = remoteJSON;
    if(_sharedGroup.latest)mergeSharedGroupIntoDB(_sharedGroup.latest);
    localStorage.setItem(DB_KEY, JSON.stringify(_db));
    notifyCloudStatus("synced");
    if (typeof renderRoute === "function") renderRoute();
  };
  _remoteSync.ref.on("value", handler);
  _remoteSync.offFn = () => _remoteSync.ref.off("value", handler);
}

function _startAccountSync(uid) {
  _remoteSync.ref = firebase.database().ref("eftm_users/" + uid + "/db");
  _remoteSync.ref.once("value").then(async snap => {
    const local = normalizeDB(_db || loadDB());
    const rawRemote = snap.val();
    const remote = rawRemote ? normalizeDB(rawRemote) : null;
    if (remote && hasUserData(remote) && hasUserData(local) && stableJSON(remote) !== stableJSON(local)) {
      _remoteSync.pendingRemote = remote;
      _remoteSync.pendingLocal = local;
      _remoteSync.baseJSON = stableJSON(remote);
      _remoteSync.enabled = false;
      _attachAccountListener();
      notifyCloudStatus("conflict");
      return;
    }
    if (remote && hasUserData(remote)) {
      _db = remote;
      localStorage.setItem(DB_KEY, JSON.stringify(_db));
      _remoteSync.baseJSON = stableJSON(remote);
    } else {
      _db = local;
      _remoteSync.baseJSON = stableJSON(rawRemote || null);
      if (hasUserData(local)) {
        // Finish the initial seed before attaching the listener, otherwise the
        // listener could read the old empty value and replace the local copy.
        _remoteSync.justSavedLocally = true;
        await _remoteSync.ref.set(local);
        _remoteSync.baseJSON = stableJSON(local);
        _remoteSync.justSavedLocally = false;
      }
    }
    _remoteSync.enabled = true;
    _attachAccountListener();
    notifyCloudStatus("synced");
    if (typeof renderRoute === "function") renderRoute();
  }).catch(err => {
    _remoteSync.justSavedLocally = false;
    console.error("Cloud sync read/seed failed:", err);
    notifyCloudStatus("error");
  });
}

const GROUP_CODE_ALPHABET="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function mergeSharedGroupIntoDB(group){
  if(!group||!group.tournament)return null;
  _db=normalizeDB(_db||{});
  const incomingPlayers=Array.isArray(group.players)?group.players:Object.values(group.players||{});
  const playerMap=new Map(_db.players.map(p=>[p.id,p]));
  incomingPlayers.forEach(p=>{if(p&&p.id)playerMap.set(p.id,p);});
  _db.players=Array.from(playerMap.values());
  const tournament=group.tournament;
  const index=_db.tournaments.findIndex(t=>t.id===tournament.id);
  if(index>=0)_db.tournaments[index]=tournament;else _db.tournaments.push(tournament);
  _db.tournaments.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  return tournament;
}

function detachSharedGroup(){
  if(_sharedGroup.ref&&_sharedGroup.offFn){try{_sharedGroup.ref.off("value",_sharedGroup.offFn);}catch(e){}}
  _sharedGroup={code:null,ref:null,offFn:null,latest:null,writing:false};
}

function attachSharedGroupListener(code){
  detachSharedGroup();
  const ref=firebase.database().ref("eftm_groups/"+code);
  const handler=snap=>{
    const group=snap.val(),user=getCloudUser();
    if(!group||!user)return;
    if(group.ownerUid!==user.uid&&group.members?.[user.uid]!==true)return;
    _sharedGroup.latest=group;
    const tournament=mergeSharedGroupIntoDB(group);
    if(tournament){
      localStorage.setItem(DB_KEY,JSON.stringify(_db));
      if(typeof renderRoute==="function")renderRoute();
    }
  };
  _sharedGroup={code,ref,offFn:handler,latest:null,writing:false};
  ref.on("value",handler);
}

function pushSharedTournament(){
  if(!_sharedGroup.ref||!_db||!_cloud.user||_sharedGroup.writing)return;
  const group=_sharedGroup.latest,user=_cloud.user;
  if(!group||group.ownerUid!==user.uid)return;
  const tournament=_db.tournaments.find(t=>t.id===group.tournamentId&&t.groupCode===_sharedGroup.code);
  if(!tournament||tournament.organizerUid!==user.uid)return;
  const players=_db.players.filter(p=>tournament.playerIds.includes(p.id));
  _sharedGroup.writing=true;
  _sharedGroup.ref.transaction(current=>{
    if(!current||current.ownerUid!==user.uid)return;
    return {...current,tournament:JSON.parse(JSON.stringify(tournament)),players:JSON.parse(JSON.stringify(players)),updatedAt:Date.now()};
  },(error,committed,snapshot)=>{
    _sharedGroup.writing=false;
    if(error)console.error("Shared tournament update failed:",error);
    if(committed&&snapshot)_sharedGroup.latest=snapshot.val();
  },false);
}

async function createTournamentGroup(tournamentId){
  await _ensureFirebaseApp();
  const user=getCloudUser(),t=getTournament(tournamentId);
  if(!user)throw new Error("يجب تسجيل الدخول أولًا.");
  if(!t)throw new Error("البطولة غير موجودة.");
  if(t.organizerUid&&t.organizerUid!==user.uid)throw new Error("إنشاء المجموعة متاح لمنظم البطولة فقط.");
  if(t.groupCode)throw new Error("للبطولة كود مجموعة بالفعل.");
  let code,ref,exists=true;
  for(let attempt=0;attempt<5&&exists;attempt++){
    code=makeGroupCode();ref=firebase.database().ref("eftm_groups/"+code);
    const snap=await ref.once("value");exists=snap.exists();
  }
  if(exists)throw new Error("تعذر إنشاء كود فريد. حاول مرة أخرى.");
  t.organizerUid=user.uid;t.groupCode=code;
  const players=loadDB().players.filter(p=>t.playerIds.includes(p.id));
  const group={ownerUid:user.uid,tournamentId:t.id,members:{[user.uid]:true},tournament:JSON.parse(JSON.stringify(t)),players:JSON.parse(JSON.stringify(players)),createdAt:Date.now(),updatedAt:Date.now()};
  try{
    await ref.set(group);
    await firebase.database().ref("eftm_group_invites/"+code).set({ownerUid:user.uid,tournamentId:t.id,createdAt:Date.now()});
  }catch(error){
    try{await ref.remove();}catch(e){}
    t.groupCode=null;saveDB();throw error;
  }
  saveDB();attachSharedGroupListener(code);
  return {code,tournamentId:t.id};
}

async function joinTournamentGroup(rawCode){
  await _ensureFirebaseApp();
  const user=getCloudUser();
  if(!user)throw new Error("يجب تسجيل الدخول أولًا.");
  const code=String(rawCode||"").trim().toUpperCase();
  if(!/^[A-HJ-NP-Z2-9]{10}$/.test(code))throw new Error("كود المجموعة غير صحيح.");
  const inviteSnap=await firebase.database().ref("eftm_group_invites/"+code).once("value"),invite=inviteSnap.val();
  if(!invite?.ownerUid||!invite?.tournamentId)throw new Error("الكود غير موجود أو انتهت صلاحيته.");
  const ref=firebase.database().ref("eftm_groups/"+code);
  await ref.child("members/"+user.uid).set(true);
  const snap=await ref.once("value"),group=snap.val();
  if(!group||group.ownerUid!==invite.ownerUid||group.tournamentId!==invite.tournamentId||!group.tournament){
    try{await ref.child("members/"+user.uid).remove();}catch(e){}
    throw new Error("بيانات المجموعة غير متطابقة.");
  }
  mergeSharedGroupIntoDB(group);localStorage.setItem(DB_KEY,JSON.stringify(_db));
  attachSharedGroupListener(code);
  return {code,tournament:group.tournament,ownerUid:group.ownerUid,members:Object.keys(group.members||{}).length};
}

function watchTournamentGroup(tournamentId){
  const t=getTournament(tournamentId);
  if(!t?.groupCode)return false;
  if(_sharedGroup.code!==t.groupCode)attachSharedGroupListener(t.groupCode);
  return true;
}

function getTournamentGroupInfo(tournamentId){
  const t=getTournament(tournamentId),user=getCloudUser();
  if(!t?.groupCode)return null;
  const group=_sharedGroup.code===t.groupCode?_sharedGroup.latest:null;
  return {code:t.groupCode,ownerUid:t.organizerUid||group?.ownerUid||null,isOwner:!!user&&user.uid===(t.organizerUid||group?.ownerUid),members:Object.keys(group?.members||{}).length||0};
}

async function leaveTournamentGroup(code){
  const user=getCloudUser();
  if(!user||!code||_sharedGroup.latest?.ownerUid===user.uid)return false;
  await firebase.database().ref("eftm_groups/"+code+"/members/"+user.uid).remove();
  if(_sharedGroup.code===code)detachSharedGroup();
  return true;
}

function resolveCloudConflict(choice) {
  if (!_remoteSync.ref || !_remoteSync.pendingRemote || !_remoteSync.pendingLocal) return false;
  const local = _remoteSync.pendingLocal, remote = _remoteSync.pendingRemote;
  try { localStorage.setItem("eftm_pre_sync_backup_" + Date.now(), JSON.stringify(local)); }
  catch (e) { notifyCloudStatus("error"); return false; }
  if (choice === "cloud") {
    _db = normalizeDB(remote);
    localStorage.setItem(DB_KEY, JSON.stringify(_db));
    _remoteSync.baseJSON = stableJSON(remote);
    _remoteSync.enabled = true;
    _remoteSync.pendingRemote = _remoteSync.pendingLocal = null;
    _attachAccountListener();
    notifyCloudStatus("synced");
    return true;
  }
  if (choice === "device") {
    _db = normalizeDB(local);
    const chosenSnapshot = normalizeDB(JSON.parse(JSON.stringify(_db)));
    _remoteSync.enabled = false;
    localStorage.setItem(DB_KEY, JSON.stringify(_db));
    _remoteSync.ref.transaction(current => {
      if (stableJSON(current || null) !== stableJSON(remote)) return;
      return chosenSnapshot;
    }, (error, committed, snapshot) => {
      if (error) {
        console.error("Cloud conflict resolution failed:", error);
        notifyCloudStatus("error");
        return;
      }
      if (!committed) {
        _remoteSync.pendingRemote = normalizeDB(snapshot && snapshot.val());
        _remoteSync.pendingLocal = normalizeDB(JSON.parse(JSON.stringify(_db)));
        notifyCloudStatus("conflict");
        return;
      }
      _remoteSync.pendingRemote = _remoteSync.pendingLocal = null;
      _remoteSync.baseJSON = stableJSON(snapshot.val());
      _remoteSync.enabled = true;
      _attachAccountListener();
      if (stableJSON(_db) !== _remoteSync.baseJSON) pushRemoteDB();
      notifyCloudStatus("synced");
    }, false);
    return true;
  }
  return false;
}

async function initCloudSyncIfConfigured() {
  const config = getFirebaseConfig();
  if (!config) { notifyCloudStatus("not-configured"); return; }
  try {
    await _ensureFirebaseApp();
  } catch (e) {
    console.error("Cloud sync init failed:", e);
    notifyCloudStatus("error");
    return;
  }
  notifyCloudStatus("signed-out");
  firebase.auth().onAuthStateChanged(user => {
    _cloud.user = user;
    if (user) {
      notifyCloudStatus("connecting");
      _startAccountSync(user.uid);
    } else {
      if (_remoteSync.offFn) { try { _remoteSync.offFn(); } catch (e) {} }
      _remoteSync.enabled = false;
      _remoteSync.ref = null;
      notifyCloudStatus("signed-out");
    }
  });
}

function pushRemoteDB() {
  if (!_remoteSync.enabled || !_remoteSync.ref || _remoteSync.baseJSON === null) return;
  if (_remoteSync.writing) { _remoteSync.dirty = true; return; }
  _remoteSync.writing = true;
  const localSnapshot = normalizeDB(JSON.parse(JSON.stringify(_db)));
  const expected = _remoteSync.baseJSON;
  _remoteSync.justSavedLocally = true;
  _remoteSync.ref.transaction(current => {
    if (stableJSON(current || null) !== expected) return;
    return localSnapshot;
  }, (error, committed, snapshot) => {
    _remoteSync.justSavedLocally = false;
    _remoteSync.writing = false;
    if (error) { console.error("Remote save failed:", error); notifyCloudStatus("error"); return; }
    if (!committed) {
      _remoteSync.dirty = false;
      _remoteSync.pendingRemote = normalizeDB(snapshot && snapshot.val());
      _remoteSync.pendingLocal = normalizeDB(JSON.parse(JSON.stringify(_db)));
      _remoteSync.enabled = false;
      notifyCloudStatus("conflict");
      return;
    }
    _remoteSync.baseJSON = stableJSON(snapshot.val());
    if (_remoteSync.dirty) { _remoteSync.dirty = false; pushRemoteDB(); }
  }, false);
}

function initRemoteSync(firebaseConfig, onReady, onRemoteChange) {
  try {
    firebase.initializeApp(firebaseConfig);
    _remoteSync.ref = firebase.database().ref("eftm_shared_db");
    _remoteSync.onRemoteChange = onRemoteChange;

    _remoteSync.ref.once("value").then(snap => {
      const remote = snap.val();
      if (remote) {
        _db = remote;
        if (!_db.settings) _db.settings = { theme: "dark", sound: true, effects: true };
        if (!_db.seasons) _db.seasons = [];
        if (!_db.notifications) _db.notifications = [];
      } else {
        _db = loadDB(); // nothing on the server yet — seed it with local/empty state
        _remoteSync.ref.set(_db);
      }
      _remoteSync.enabled = true;
      onReady();

      _remoteSync.ref.on("value", snap2 => {
        const data = snap2.val();
        if (!data) return;
        _db = data;
        localStorage.setItem(DB_KEY, JSON.stringify(_db));
        if (!_remoteSync.justSavedLocally && _remoteSync.onRemoteChange) {
          _remoteSync.onRemoteChange();
        }
      });
    }).catch(err => {
      console.error("Firebase initial read failed:", err);
      onReady(); // fall back to local-only mode so the app still opens
    });
  } catch (err) {
    console.error("Firebase init failed:", err);
    onReady();
  }
}
