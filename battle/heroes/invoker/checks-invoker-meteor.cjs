// Use a directory of fresh exports of Valve DEMs; see docs/battle/invoker.tsv.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const dir=process.argv[2],key='invoker_chaos_meteor';
assert.ok(dir,'pass the directory containing fresh raw-replay exports');
const ids=fs.readFileSync(path.join(__dirname,'../../../docs/battle/invoker.tsv'),'utf8')
 .trim().split('\n').slice(1).map(line=>line.split('\t')[0]);
const anchors=new Map([[2364667,1],[2653500,3]]);
let matches=0,warnings=0,rolls=0;
for(const id of ids){
 const file=path.resolve(dir,id+'.json');
 if(!fs.existsSync(file))continue;
 matches++;
 const d=JSON.parse(fs.readFileSync(file)),b=d.battle,{at,slot,index}=load(d),actor=slot('invoker');
 const own=d.teams[actor]===2?'rad':'dire',enemy=own==='rad'?'dire':'rad';
 const castKey=c=>b.names[c?.[1]];
 const casts=b.casts.filter(c=>castKey(c)===key&&c[2]===actor);
 const drops=b.regions.filter(z=>castKey(b.casts[z[2]])===key&&b.casts[z[2]][2]===actor&&(z[9]&1024));
 const flights=b.flights.filter(f=>b.names[f[2]]===key&&f[3]===actor&&f[5]===2&&f[18]>0);
 const impacts=b.hits.filter(h=>b.names[h[1]]===key&&h[2]===actor);
 const area=(ms,side='all')=>at(ms/1000,side).areas.filter(z=>z.key===key);
 const roll=(ms,side='all')=>at(ms/1000,side).flights.filter(f=>f.key===key&&f.meteorRadius!==undefined);
 for(const [from,land,cid,,x,y,radius,,,,tick] of drops){
  assert.equal(tick,land,id+' recorded landing tick');
  assert.ok(land-from>=1100&&land-from<=1500,id+' warning length');
  const launch=flights.filter(f=>f[0]===land&&f[6]===cid&&Math.hypot(f[10]-x,f[11]-y)<=1);
  assert.equal(launch.length,1,id+' one actual projectile per landing point');
  const [f]=launch,which=z=>z.cast===cid&&z.point.every((v,j)=>v===[x,y][j]);
  const visible=roll(land).find(z=>z.handle===f[9]);
  assert.equal(f[18],radius,id+' area consistent across phases');
  assert.equal(visible?.meteorRadius,radius,id+' on-map rolling radius');
  assert.equal(area(from-1).some(which),false,id+' no early warning');
  assert.equal(area(from).find(which)?.warning,true,id+' warn on observed cast');
  assert.equal(area(from,own).find(which)?.warning,true,id+' ally warning');
  assert.equal(area(from,enemy).some(which),false,id+' no enemy location leak');
  assert.equal(area(land).find(which)?.impact,true,id+' actual landing');
  assert.ok(!area(land+275).some(which),id+' impact removed');
  assert.ok(!roll(land,enemy).some(z=>z.handle===f[9]),id+' enemy trajectory hidden');
  assert.ok(roll(land,own).some(z=>z.handle===f[9]),id+' ally trajectory shown');
  assert.ok(!roll(f[1]).some(z=>z.handle===f[9]),id+' projectile destroyed');
  assert.equal(area(from).find(which)?.warning,true,id+' seek backward restores');
 }
 for(const f of flights){
  assert.ok(Math.abs(Math.hypot(f[12],f[13])-300)<.01,id+' native speed');
  assert.ok(f[16]>0,id+' native distance');
  const midpoint=Math.trunc((f[0]+f[1])/2);
  const current=roll(midpoint).find(z=>z.handle===f[9]);
  assert.ok(current,id+' moving head');
  const walked=Math.hypot(current.head[0]-f[10],current.head[1]-f[11]);
  assert.ok(walked>0&&walked<=f[16]+.01,id+' recorded motion from true origin');
 }
 if(id==='9165034472')for(const [castTime,count] of anchors){
  // The log and particle use separate clocks. The triple's particles
  // arrive one tick after the 44:13.500 combat-log cast.
  const drop=drops.find(r=>b.casts[r[2]][0]===castTime);
  assert.ok(drop,'matched anchor '+castTime);
  const [ms,land]=drop;
  assert.equal(area(ms).filter(z=>z.warning).length,count,'warning '+ms);
  assert.equal(area(land).filter(z=>z.impact).length,count,'impact '+ms);
  const group=roll(land+600);
  assert.equal(group.length,count,'independent rolls '+ms);
  assert.equal(new Set(group.map(z=>z.head.join(','))).size,count,'distinct rolling centers '+ms);
  index.p.layers.areas=false;
  assert.ok(!area(ms).length&&roll(land+600).every(z=>z.meteorRadius===0),'area toggle');
  index.p.layers.areas=true;
  index.p.layers.flights=false;
  assert.ok(!roll(land+600).length&&area(ms).length===count,'projectile toggle');
  index.p.layers.flights=true;
 }
 rolls+=flights.length;warnings+=drops.length;
 const count=new Map();
 for(const f of flights)count.set(f[6],(count.get(f[6])??0)+1);
 console.log(id,'casts',casts.length,'warnings',drops.length,'rolls',flights.length,'multi',[...count.values()].filter(n=>n>1).length,
  'registered hero hits',impacts.length,'radius', [...new Set(flights.map(r=>r[18]))].sort().join(','),
  'distance', [...new Set(flights.map(r=>r[16]))].sort((a,b)=>a-b).join(','));
}
assert.ok(matches&&warnings&&rolls,'no real meteor exports');
console.log({matches,warnings,rolls});
