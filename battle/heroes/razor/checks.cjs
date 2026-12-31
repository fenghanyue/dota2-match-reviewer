// node scripts/test-battle-razor.cjs [directory of 7.42 exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const field='razor_plasma_field',link='razor_static_link',eye='razor_eye_of_the_storm',buff='modifier_'+eye;
const rings=s=>s.areas.filter(a=>a.key===field),beams=s=>s.connections.filter(c=>c.key===link);
const timers=s=>[...s.skillTimers.values()].filter(m=>m.key===eye);
const hits=s=>s.hits.filter(h=>h.key===field);
const frame=mask=>[[12000,13000,100,100,0,0,1,15,[],[]],[12300,13000,100,100,0,0,1,mask,[],[]]];
const fixture=()=>({id:'9500000000',duration:45,mapBuild:'dota_v7055',heroNames:['razor','lich'],teams:[2,3],events:[],
 frames:[[0,0,frame(15)],[90,3,frame(10)],[150,5,frame(15)]],
 battle:{version:1,names:[link,field,eye,buff],
  casts:[[1000,0,0,1,15,500,600,501,30,4,0,6,0,12000,13000,30]],
  phases:[[1000,6000,0,0,501,1,12000,13000,12300,13000,15,1000,0]],
  links:[1000,4000].map((t,i)=>[t,0,3,0,0,i+1,500,500,2,t+30000,30000,602,15]),
  life:[[0,1],[0,1]],paths:[[],[]],hits:[],regions:[],flights:[],moves:[],channels:[],globals:[],shields:[]}});
function synthetic(){
 const {at,index}=load(fixture());
 assert.equal(beams(at(2,'rad')).length,1);
 assert.equal(beams(at(3,'rad')).length,0);
 assert.equal(beams(at(6)).length,0);
 assert.equal(timers(at(4)).length,1);
 assert.deepEqual(Array.from(timers(at(4))[0].clocks),[27000,30000]);
 assert.equal(timers(at(31))[0].remaining,3000);
 assert.equal(timers(at(34)).length,0);
 index.p.overrides['skill:'+eye]=false;
 assert.equal(timers(at(4)).length,0);
 index.p.overrides['skill:'+link]=false;
 assert.equal(beams(at(2)).length,0);
 const old=fixture();delete old.battle.phases;old.battle.links=[];
 assert.equal(beams(load(old).at(2)).length,0);
}
function check(dir){
 const counts={casts:0,rings:0,double:0,links:0,storms:0,hits:0,checks:0};
 for(const id of ['9166249949','9169339972','9166639742','9168115922','9168899930']){
  const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle,j=d.heroNames.indexOf('razor');
  const {index,at}=load(d),name=c=>b.names[c[1]],mine=(i,k)=>b.casts[i][2]===j&&name(b.casts[i])===k;
  const moments=new Set(),mark=(...ts)=>ts.forEach(t=>{moments.add(t);if(t>0)moments.add(t-1)});
  for(const [i,c] of b.casts.entries()){
   if(mine(i,link))counts.links++;
   if(mine(i,eye))counts.storms++;
   if(!mine(i,field))continue;
   counts.casts++;
   const zones=b.regions.filter(z=>z[2]===i).sort((a,b)=>a[10]-b[10]);
   assert.ok(zones.length===1||zones.length===2);
   if(zones.length===2){
    counts.double++;
    assert.ok(Math.abs(zones[1][10]-zones[0][10]-800)<=70);
   }
   for(const z of zones){
    counts.rings++;const start=z[10],turn=z[12][0],end=z[1];
    assert.ok(start>=c[0]&&start<turn&&turn<end,id+' missing plasma timing '+c[0]);
    assert.equal(z[6],800);mark(start,turn,end);
    const ring=t=>rings(at(t/1000)).find(a=>a.owner===z[3]&&a.cast===i);
    if(index.hero(j,turn,'all')){
     assert.equal(ring(turn)?.radius,z[6]);assert.equal(ring(turn).returning,true);
     assert.deepEqual(ring(turn).point,index.hero(j,turn,'all'));
    }
    assert.ok(!ring(end)&&!ring(start-1));
   }
  }
  for(const r of b.links)if(b.names[r[2]]===buff&&r[1]===j){
   mark(r[0],r[9]);assert.ok(timers(at(r[0]/1000)).length,id+' no eye '+r[0]);
  }
  for(const r of b.phases||[])if(b.names[r[3]]===link)mark(r[0],r[1]);
  for(const r of b.hits)if(b.names[r[1]]===field&&r[2]===j&&r[3]>=0&&r[9]>0&&!(r[12]&(32|128))){
   mark(r[0]);counts.hits++;
   assert.equal(hits(at(r[0]/1000)).filter(h=>h.target===r[3]&&h.at===r[0]).length,1);
  }
  for(const t of moments)for(const side of ['all','rad','dire']){
   const s=at(t/1000,side);counts.checks++;
   assert.ok(!s.hits.some(h=>h.key===eye));
   for(const c of beams(s)){
    assert.deepEqual(c.origin,index.hero(c.actor,t,side));
    if(c.target>=0)assert.deepEqual(c.dest,index.hero(c.target,t,side));
   }
   for(const z of rings(s))assert.deepEqual(z.point,index.hero(z.actor,t,side));
  }
  if(id==='9166249949'){
   assert.equal(beams(at(53.332)).length,1);assert.equal(beams(at(53.333)).length,0);
   assert.ok(rings(at(136.8))[0]&&!rings(at(136.8))[0].returning&&rings(at(137.9))[0].returning);
   assert.equal(timers(at(548.4))[0].remaining,22000);assert.equal(timers(at(570.4)).length,0);
  }
  if(id==='9169339972'){
   for(const t of [2540233,2541300,2541700,2542367])
    assert.ok(hits(at(t/1000)).some(h=>h.at===t&&d.heroNames[h.target]==='life_stealer'));
   assert.deepEqual([2540.233,2541.3,2542.467,2543.267].map(t=>rings(at(t)).length),[1,2,1,0]);
  }
 }
 assert.deepEqual([counts.casts,counts.rings,counts.double],[448,470,22]);
 console.log(counts);
}
// This extra replay is outside the 147-match corpus. Keep its counts separate.
function refresher(dir){
 const d=JSON.parse(fs.readFileSync(path.join(dir,'9168772455.json'))),b=d.battle,j=d.heroNames.indexOf('razor');
 const rows=b.links.filter(r=>r[1]===j&&b.names[r[2]]===buff&&r[0]>=3300000);
 assert.equal(rows.length,2);
 const [first,second]=rows;
 assert.notEqual(first[5],second[5]);
 assert.equal(first[7],second[7]);
 assert.deepEqual(rows.map(r=>[r[0],r[9],r[10]]),[[3302300,3332300,30000],[3307767,3335167,30000]]);
 assert.ok(b.casts.some(r=>r[2]===j&&r[0]===3307367&&b.names[r[1]]==='item_refresher_shard'));
 const {at}=load(d);
 const times=[first[0]-1,first[0],second[0]-1,second[0],3307800,3310000,
  first[9]-1,first[9],3332334,second[9]-1,second[9],second[0]];
 for(const t of times)for(const side of ['all','rad','dire']){
  const list=timers(at(t/1000,side)),active=rows.filter(r=>r[0]<=t&&t<r[9]);
  assert.ok(list.length<=1);
  const clocks=list.length?Array.from(list[0].clocks||[list[0].remaining]):[];
  assert.deepEqual(clocks,active.map(r=>r[0]+r[10]-t),t+' '+side);
 }
}
module.exports={synthetic};

function runFromCli(){
 synthetic();
  if(process.argv[3]==='--refresher')refresher(process.argv[2]);
  else if(process.argv[2])check(process.argv[2]);
  console.log('Razor OK');
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
