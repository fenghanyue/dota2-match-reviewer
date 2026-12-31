// Orders, confirmed targets, launches and hits can disagree. Exercise each
// independently in the real playback index. Pass --extract DIR to reslice.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const file=path.join(__dirname,'fixtures/battle/aim.json');
const {specialists}=require('./battle-tests/specialists.cjs');
const registry=specialists('orders');
// Check each longer match against every raw input from that same unit.
// AimAudit --orders includes commands the spell matching code never keeps.
function checkOrders(d,raw){
 const b=d.battle,late=b.casts.filter(c=>c[15]>=0&&c[8]-c[15]>90);
 const bySource=new Map(late.map(c=>[c[5],[]])),inputs=new Set(),units=new Set();
 for(const line of raw.trim().split('\n')){
  const row=line.split(' ').map(Number);
  assert.ok(row.length===9&&row.every(Number.isSafeInteger),d.id+' malformed order');
  bySource.get(row[1])?.push(row);
  if(row[3]===5||row[3]===6)inputs.add(row.slice(0,4).join('/'));
  if(row[3]===6)units.add(row.slice(0,5).join('/'));
 }
 const delayed=late.map(c=>{
  const key=b.names[c[1]],rule=registry.byId.get(registry.byKey.get(key));
  assert.ok(rule?.keys.includes(key),'unregistered delayed order '+key);
  return rule.order(d,c,key,bySource.get(c[5]));
 });
 // Upgrades can change the available orders. Count what happened at
 // cast time, including all other modes and casts without a candidate.
 const usage=new Map();
 for(const c of b.casts){
  const key=b.names[c[1]],bits=c[10]&6,group=key+'/'+bits;
  if(!usage.has(group))usage.set(group,{key,bits,total:0,point:0,unit:0,other:0,missing:0,raw:0,bound:0,self:0});
  const r=usage.get(group);
  r.total++;
  if(c[11]!==5&&c[11]!==6){
   if(c[11]===0)r.missing++;else r.other++;
   continue;
  }
  if(inputs.has([c[15],c[5],c[6],c[11]].join('/')))r.raw++;
  if(c[11]===5){
   r.point++;r.firstPoint??=c[8];
  }else{
   r.unit++;r.firstUnit??=c[8];
   if(c[16]===3&&units.has([c[15],c[5],c[6],c[11],c[7]].join('/'))){
    r.bound++;
    if(c[7]===c[5])r.self++;
   }
  }
 }
 return {delayed,usage:[...usage.values()]};
}
const [flag,folder,ordersFile]=process.argv.slice(2);
if(flag==='--orders'){
 const d=JSON.parse(fs.readFileSync(folder));
 console.log('PASS',d.id,JSON.stringify(checkOrders(d,fs.readFileSync(ordersFile,'utf8'))));
 return;
}
const scenes=specialists('aim'),cases=[],handlers=[];
for(const [id,rule] of scenes.byId){
 assert.equal(scenes.byKey.get(rule.key),id,rule.key);
 for(const [n,row] of rule.cases.entries()){
  const index=rule.rank+n;
  assert.equal(row[2],rule.key);
  assert.ok(!cases[index],'duplicate aim fixture '+index);
  cases[index]=row;handlers[index]=rule;
 }
}
const slices=flag==='--extract'?cases.map((c,i)=>handlers[i].extract(folder,c)):JSON.parse(fs.readFileSync(file));
assert.equal(slices.length,cases.length);
slices.forEach((d,i)=>handlers[i].test(cases[i],d));
if(flag==='--extract')fs.writeFileSync(file,'[\n'+slices.map(d=>JSON.stringify(d)).join(',\n')+'\n]\n');
console.log('PASS',slices.length,'Earth Spike and Boundless Strike casts, order changes, delayed inputs, legacy playback, flight timing and hits');
