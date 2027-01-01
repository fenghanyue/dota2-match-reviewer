// The unit can die before its modifier is removed. Preserve both clocks.
// The sixteen earlier endpoints are tied to the actual source/target serials,
// entity HP, lifetime and death log from the fixed 13d3fb0 replays.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const rows=fs.readFileSync(path.join(__dirname,'health.tsv'),'utf8').trimEnd().split('\n');
const header='match\ttick\tcaster\ttarget\tserial\trecipient\tfirstZero\tmodifierEnd\tslot\tdeathTick\tlifeEnd';
assert.equal(rows.shift(),header);
assert.equal(rows.length,16);
const deaths=new Map();
for(const row of rows){
 const values=row.split('\t').map(Number);
 assert.ok(values.length===11&&values.every(Number.isInteger));
 const id=values.slice(0,6).join('/');
 assert.ok(!deaths.has(id));
 deaths.set(id,values.slice(6));
}

function tetherEnd(d,c,r,owner,target,natural,unit){
 const [,,i,handle,slot,serial,recipient,tick]=r;
 const trace=deaths.get([d.id,tick,c[5],handle,serial,recipient].join('/'));
 if(!trace)return natural;
 const [time,modifierEnd,dead,deathTick,lifeEnd]=trace;
 const label=d.id+' Io death '+tick;
 assert.equal(natural,modifierEnd,label+' original endpoint');
 assert.equal(c[8],tick,label+' activation');
 assert.equal(d.battle.casts[i],c,label);
 assert.ok(r[0]<time&&time<natural,label);
 assert.equal(dead===c[2]?owner.endHealth:target.endHealth,0,label+' HP');
 if(dead<0){
  assert.equal(slot,-1,label);
  assert.equal(deathTick,-1,label);
  assert.equal(unit?.[0],handle,label);
  assert.equal(unit[4],lifeEnd,label+' creep lifetime');
  assert.equal(time,lifeEnd,label);
 }else{
  assert.ok(dead===c[2]||dead===slot,label);
  const life=d.battle.life[dead];
  assert.ok(life.some((t,j)=>j%2===0&&t===lifeEnd&&life[j+1]===0),label+' hero lifetime');
  const log=d.events.filter(e=>e[0]===deathTick&&e[2]==='death'&&e[4]===d.heroNames[dead]);
  assert.equal(log.length,1,label+' unique death');
  assert.equal(Math.round(1000*log[0][1]),lifeEnd,label+' logged time');
 }
 return time;
}
function testTetherHealth(){
 // 9168299964, target dies before the status leaves the table.
 const c=[1199300,0,4,3,15,7833031,13813192,5424538,42990];
 const r=[1199300,1202267,0,5424538,3,45859,45861,42990];
 const log=[43080,1202.3,'death','npc_dota_lycan_wolf4','antimage'];
 const life=[0,1,1202300,0];
 const d={id:'9168299964',heroNames:[,,, 'antimage','wisp'],events:[log],
  battle:{life:[,,,life],casts:[c]}};
 const target={endHealth:0};
 const read=(ms=1202333)=>tetherEnd(d,c,r,{endHealth:1137},target,ms);
 assert.equal(read(),1202267);
 for(const [a,i,v] of [[life,2,1202301],[life,3,1],[log,1,1202.301],[log,0,43081],
  [log,4,'wisp'],[target,'endHealth',1],[r,4,4]]){
  const saved=a[i];
  try{a[i]=v;assert.throws(()=>read(),/Io death/)}finally{a[i]=saved}
 }
 assert.throws(()=>read(1202334),/original endpoint/);
 d.events.push(log);
 assert.throws(()=>read(),/unique death/);
 d.events.pop();
 // A different entity must not inherit this early endpoint.
 r[3]++;
 assert.equal(read(),1202333);
}
module.exports={tetherEnd,testTetherHealth};
