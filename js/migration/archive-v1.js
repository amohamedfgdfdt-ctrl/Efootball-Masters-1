/* Safe one-time importer for data created by the archived EFM v1 engine.
   The source key and a byte-for-byte backup are intentionally retained. */
(function (root) {
  "use strict";
  const SOURCE_KEY = "efm.db", SOURCE_BACKUP_KEY = "efm.db.pre-migration.v1";
  const DONE_KEY = "eftm_archive_migration_v1", DB_KEY = "eftm_database_v1";
  const DB = root.EFTM_DB;
  const list = v => Array.isArray(v) ? v : [];
  const clean = v => String(v == null ? "" : v).trim().replace(/\s+/g, " ");
  const norm = v => clean(v).toLocaleLowerCase("ar");
  const number = (v, fallback = 0) => Number.isFinite(Number(v)) ? Number(v) : fallback;
  const career = () => ({ tournamentsPlayed:0,tournamentsWon:0,matchesPlayed:0,wins:0,draws:0,losses:0,goals:0,goalsConceded:0,cleanSheets:0,hattricks:0,fiveStars:0,biggestWin:null,currentWinStreak:0,bestWinStreak:0,currentUnbeatenStreak:0,bestUnbeatenStreak:0,bonusCount:0,achievements:[] });
  const validSource = d => !!d && typeof d === "object" && Array.isArray(d.players) && Array.isArray(d.tournaments) &&
    d.players.every(p => p && typeof p === "object" && p.id && clean(p.name)) &&
    d.tournaments.every(t => t && typeof t === "object" && t.id && Array.isArray(t.players) && Array.isArray(t.matches));
  function preview() {
    let raw=null,data=null,error=null;
    try { raw=root.localStorage && root.localStorage.getItem(SOURCE_KEY); if(raw)data=JSON.parse(raw); if(raw&&!validSource(data))error="صيغة بيانات النسخة القديمة غير مكتملة."; }
    catch(e){error="تعذر قراءة بيانات النسخة القديمة.";}
    return {available:!!raw&&!error&&!root.localStorage.getItem(DONE_KEY),alreadyDone:!!(root.localStorage&&root.localStorage.getItem(DONE_KEY)),players:data&&Array.isArray(data.players)?data.players.length:0,tournaments:data&&Array.isArray(data.tournaments)?data.tournaments.length:0,error};
  }
  function run() {
    if(!DB||!root.localStorage)throw new Error("طبقة قاعدة البيانات غير جاهزة.");
    if(root.localStorage.getItem(DONE_KEY))return {skipped:true,reason:"already-done"};
    const raw=root.localStorage.getItem(SOURCE_KEY); if(!raw)throw new Error("لا توجد بيانات قديمة للاستيراد على هذا الجهاز.");
    let source; try{source=JSON.parse(raw);}catch(e){throw new Error("ملف البيانات القديمة غير صالح.");}
    if(!validSource(source))throw new Error("بنية بيانات النسخة القديمة غير مدعومة؛ لم يتم تغيير أي بيانات.");
    const db=DB.loadDB(),oldPlayers=db.players.slice(),oldTournaments=db.tournaments.slice(),existingDBRaw=root.localStorage.getItem(DB_KEY);
    const playerMap=new Map(),existingByName=new Map(db.players.map(p=>[norm(p.name),p])),usedIds=new Set(db.players.map(p=>p.id));
    let addedPlayers=0,reusedPlayers=0,addedTournaments=0,skippedTournaments=0;
    const makeId=prefix=>{let id=DB.uid(prefix);while(usedIds.has(id))id=DB.uid(prefix);usedIds.add(id);return id;};
    source.players.forEach(p=>{
      const existing=db.players.find(x=>x.id===String(p.id))||existingByName.get(norm(p.name));
      if(existing){playerMap.set(String(p.id),existing.id);reusedPlayers++;if(p.archived&&!existing.archivedAt){existing.status="archived";existing.archivedAt=number(p.archivedAt,Date.now());}return;}
      const id=usedIds.has(String(p.id))?makeId("plr"):String(p.id);usedIds.add(id);
      const player={id,name:clean(p.name).slice(0,40),team:clean(p.team).slice(0,40),teamCatalog:null,teamId:null,avatar:p.avatar||"👤",level:Math.max(1,number(p.level,1)),xp:Math.max(0,number(p.xp,0)),career:career(),createdAt:number(p.createdAt,Date.now()),...(p.archived?{status:"archived",archivedAt:number(p.archivedAt,Date.now())}:{})};
      db.players.push(player);existingByName.set(norm(player.name),player);playerMap.set(String(p.id),id);addedPlayers++;
    });
    const mapPlayer=id=>{
      if(id==null)return "__BYE__";const key=String(id);if(playerMap.has(key))return playerMap.get(key);
      const existing=db.players.find(x=>x.id===key);if(existing)return existing.id;
      const placeholderId=usedIds.has(key)?makeId("plr"):key;usedIds.add(placeholderId);
      db.players.push({id:placeholderId,name:"لاعب مستورد غير معروف",team:"",teamCatalog:null,teamId:null,avatar:"👤",level:1,xp:0,career:career(),createdAt:Date.now()});
      playerMap.set(key,placeholderId);addedPlayers++;return placeholderId;
    };
    const existingTournamentIds=new Set(db.tournaments.map(t=>t.id));
    source.tournaments.forEach(old=>{
      if(existingTournamentIds.has(String(old.id))){skippedTournaments++;return;}
      const oldType=old.type,type=oldType==="cup"?"knockout":(oldType==="wc"||oldType==="euro")?"cup":"league";
      const players=old.players.map(mapPlayer);
      const groups=list(old.groups).map((g,i)=>({name:"المجموعة "+String.fromCharCode(65+i),playerIds:list(g).map(mapPlayer)}));
      const matches=old.matches.map(m=>{
        const homeId=mapPlayer(m.home),awayId=mapPlayer(m.away),et=Array.isArray(m.et)?m.et:null,played=m.status==="done"||m.played===true;
        const rgH=number(m.hg,0),rgA=number(m.ag,0),pen=Array.isArray(m.pen)?m.pen:null,forfeit=m.forfeit==="home"||m.forfeit==="away"?m.forfeit:null;
        return {id:String(m.id||DB.uid("m")),round:number(m.round,0),homeId,awayId,homeGoals:played?rgH+(et?number(et[0]):0):null,awayGoals:played?rgA+(et?number(et[1]):0):null,played,playedAt:number(m.playedAt,played?Date.now():0)||null,leg:number(m.leg,1),stage:m.stage==="ko"?"knockout":(m.stage||"league"),groupIndex:Number.isInteger(m.group)?m.group:null,tieId:m.tie||null,bracketSlot:number(m.bracketSlot,0),isBye:!m.home||!m.away,byeWinner:!m.home?awayId:(!m.away?homeId:null),penaltyHome:pen?number(pen[0]):null,penaltyAway:pen?number(pen[1]):null,penaltyWinner:pen?(number(pen[0])>number(pen[1])?homeId:number(pen[1])>number(pen[0])?awayId:null):null,forfeit,legacyExtraTime:et,legacyForfeit:forfeit};
      });
      const settings=old.settings||{};
      const tournament={id:String(old.id),name:clean(old.name)||"بطولة مستوردة",logo:"🏆",type,archiveType:oldType,archiveQualifiers:number(settings.qualifiers,8),archiveKoLegs:number(settings.koLegs,1),archiveSettings:JSON.parse(JSON.stringify(settings)),legMode:number(settings.legs,1)>1||number(settings.koLegs,1)>1?"double":"single",pointsSystem:{win:3,draw:1,loss:0,bonusFiveGoals:settings.bonus!==false,bonusCleanSheet:false},playerIds:players,matches,groups:groups.length?groups:null,qualifiersPerGroup:2,standingsHistory:[],status:old.status==="completed"?"completed":"ongoing",organizerUid:null,groupCode:null,withdrawnPlayerIds:list(old.withdrawn).map(mapPlayer),createdAt:number(old.createdAt,Date.now()),completedAt:old.status==="completed"?number(old.endedAt,Date.now()):null,awards:old.champion?{champion:mapPlayer(old.champion),runnerUp:old.runnerUp?mapPlayer(old.runnerUp):null,third:old.third?mapPlayer(old.third):null,topScorer:null,bestDefense:null,bestGK:null,fiveStarKing:null}:null,knockoutChampion:old.champion?mapPlayer(old.champion):null,knockoutRunnerUp:old.runnerUp?mapPlayer(old.runnerUp):null,legacyUndo:list(old.undo)};
      db.tournaments.push(tournament);existingTournamentIds.add(tournament.id);addedTournaments++;
    });
    if(!root.localStorage.getItem(SOURCE_BACKUP_KEY))root.localStorage.setItem(SOURCE_BACKUP_KEY,raw);
    try {
      DB.saveDB();const saved=root.localStorage.getItem(DB_KEY);
      if(!saved||saved===existingDBRaw)throw new Error("لم يتم تأكيد حفظ البيانات المستوردة.");
      root.localStorage.setItem(DONE_KEY,JSON.stringify({at:Date.now(),addedPlayers,reusedPlayers,addedTournaments,skippedTournaments}));
    } catch(e) {
      db.players=oldPlayers;db.tournaments=oldTournaments;
      if(existingDBRaw==null)root.localStorage.removeItem(DB_KEY);else root.localStorage.setItem(DB_KEY,existingDBRaw);
      throw e;
    }
    return {addedPlayers,reusedPlayers,addedTournaments,skippedTournaments,backupKept:true};
  }
  root.EFTM_ARCHIVE_MIGRATION={preview,run,sourceKey:SOURCE_KEY};
})(typeof window!=="undefined"?window:globalThis);
