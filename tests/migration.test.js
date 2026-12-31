const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const storage=new Map(),localStorage={getItem:k=>storage.has(k)?storage.get(k):null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
let db={players:[],tournaments:[],seasons:[],settings:{theme:"dark"},notifications:[]};
const EFTM_DB={loadDB:()=>db,saveDB:()=>localStorage.setItem("eftm_database_v1",JSON.stringify(db)),uid:p=>p+"_generated_"+Math.random().toString(36).slice(2)};
const context={localStorage,EFTM_DB,Date,Map,Set,JSON,Number,String,Array,Math,console};vm.runInNewContext(fs.readFileSync("js/migration/archive-v1.js","utf8"),context);
const migration=context.EFTM_ARCHIVE_MIGRATION;assert.equal(migration.preview().available,false);
const source={version:1,players:[{id:"p1",name:"أحمد",team:"A"},{id:"p2",name:"محمد",team:"B",archived:true}],tournaments:[
{id:"t1",name:"دوري تجريبي",type:"league",status:"active",players:["p1","p2"],withdrawn:[],settings:{legs:1,koLegs:1,bonus:true},groups:[],matches:[{id:"m1",stage:"league",round:0,home:"p1",away:"p2",hg:5,ag:1,status:"done"}]},
{id:"t2",name:"كأس العالم",type:"wc",status:"completed",players:["p1","p2"],withdrawn:[],settings:{legs:1,koLegs:1,bonus:false},groups:[["p1"],["p2"]],matches:[{id:"m2",stage:"group",group:0,round:0,home:"p1",away:"p2",hg:1,ag:0,status:"done"}],champion:"p1",runnerUp:"p2",endedAt:123}]};
localStorage.setItem("efm.db",JSON.stringify(source));assert.equal(migration.preview().available,true);
const result=migration.run();assert.equal(result.addedPlayers,2);assert.equal(result.addedTournaments,2);assert.equal(localStorage.getItem("efm.db.pre-migration.v1"),JSON.stringify(source));
assert.equal(db.tournaments[0].status,"ongoing");assert.equal(db.tournaments[0].matches[0].homeGoals,5);assert.equal(db.tournaments[1].type,"cup");assert.equal(db.tournaments[1].groups[0].playerIds[0],"p1");assert.equal(db.tournaments[1].awards.champion,"p1");
assert.equal(migration.run().skipped,true);assert.equal(db.tournaments.length,2);console.log("Migration tests passed.");