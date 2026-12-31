'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const split='brewmaster_primal_split',rock='brewmaster_earth_hurl_boulder',
 cyclone='brewmaster_storm_cyclone',pull='brewmaster_fire_pull';
const kinds=['earth','storm','fire'];
const units=s=>Array.from(s.brewSpirits).flatMap(g=>g.units);
const controls=(s,key)=>s.brewControls.filter(c=>c.key===key);
function synthetic(){
 const names=[split,...kinds.map(k=>'npc_dota_brewmaster_'+k+'_1'),'modifier_'+split,rock,cyclone,'modifier_'+cyclone,pull];
 const d={id:1,duration:8,mapBuild:'dota_v7055',heroNames:['brewmaster','lion'],teams:[2,3],
  frames:[[0,0,[[12000,13000,500,500,20,100,6,15,[],[]],[12700,13000,500,500,50,100,6,15,[],[]]]]],
  events:[],battle:{version:1,names,paths:[[],[]],life:[[0,1],[0,1]],flights:[],channels:[],moves:[],hits:[],globals:[],
   casts:[[1000,0,0,-1,15,100,101,0,30,1,2,8,0,12000,13000,-1,0,0,0,1000],
    [2000,6,-1,1,15,201,102,110,60,1,0,6,0,12000,13000,60,3,12700,13000,2000,-1,-1,-1,2,0],
    [2700,8,-1,1,15,202,103,110,81,1,0,6,0,12000,13000,81,3,12700,13000,2700,-1,-1,-1,3,0]],
   links:[[1600,0,4,0,0,99,100,100,0,5000,16000,101,15,0],[2000,1,7,-1,0,98,110,201,6,2500,5250,102,15,1]],
   regions:[3000,4000,5000].map((end,i)=>[1600,end,0,200+i,12000,13000,0,16000,15,17,1600,
    [2200,12002,13000,13,2700,12012,13000,15],[],0,1600,0,0,0,1600,-1,0,0,1600,end,-1,i+1]),
   brewSpirits:[3000,4000,5000].map((end,i)=>[1600,end,0,200+i,i===2?3:1,[1600,100,1800,60]]),
   brewPulls:[[2700,3000,2,12,13,0,13000,13000,12900,13000,15,
    [2700,12000,13000,15,12700,13000,15,2800,12100,13000,13,12800,13000,15,2900,12200,13000,15,12850,13000,15]]]}};
 const {at,index}=load(d),p=index.p;
 assert.ok(index.hero(0,1599,'all'));
 assert.equal(index.hero(0,1600,'all'),null);
 assert.deepEqual(units(at(1.6)).map(u=>u.kind),kinds);
 assert.equal(units(at(1.799))[0].hp,100);
 assert.equal(units(at(1.8))[0].hp,60);
 assert.equal(at(2).brewSpirits[0].remaining,15600);
 assert.equal(at(2,'dire').brewCasts[0].handle,201);
 assert.equal(controls(at(2),cyclone)[0].remaining,5250);
 assert.equal(units(at(2.2,'dire')).length,0);
 assert.equal(at(2.2,'dire').brewCasts.length,0);
 assert.equal(at(2.2,'dire').brewControls[0].key,null);
 assert.equal(units(at(2.2,'rad')).length,3);
 assert.equal(at(2.5).brewControls.length,0,'early removal');
 assert.equal(units(at(2.7,'dire')).length,3);
 assert.equal(at(2.7,'dire').brewDrags[0].direction,null);
 assert.deepEqual([...at(2.7,'rad').brewDrags[0].direction],[1,0]);
 assert.equal(at(2.7).brewDrags[0].trail.length,1,'no future landing');
 assert.equal(at(2.9,'dire').brewDrags.length,0,'hidden intermediate sample');
 assert.deepEqual([...at(3).brewDrags[0].trail.at(-1)],[12900,13000]);
 assert.deepEqual(units(at(3)).map(u=>u.kind),['storm','fire']);
 assert.deepEqual(units(at(4)).map(u=>u.kind),['fire']);
 assert.equal(units(at(5)).length,0);
 assert.equal(controls(at(5),split)[0].label,'提前合体');
 assert.ok(index.hero(0,5000,'all'));
 assert.equal(controls(at(5,'dire'),split).length,0);
 p.skillMode=p.stateMode='all';
 assert.equal(at(2).brewCasts.length,1);
 p.overrides['skill:'+cyclone]=false;
 assert.equal(at(2).brewCasts.length,0);
 assert.equal(at(2).brewControls.length,0);
 p.overrides['skill:'+split]=false;
 assert.equal(units(at(2)).length,0);
 assert.equal(index.hero(0,2000,'all'),null,'filtering cannot resurrect the body');
 assert.equal(at(2.8).brewDrags.length,1);
 p.overrides['skill:'+pull]=false;
 assert.equal(at(2.8).brewDrags.length,0);
 const b=d.battle;
 b.life[0].push(5000,0,6200,1);b.brewSpirits[2][4]=1;
 const dead=load(d);
 assert.equal(units(dead.at(5)).length,0);
 assert.equal(dead.at(5).brewControls.length,0);
 assert.equal(dead.index.hero(0,5000,'all'),null);
 assert.ok(dead.index.hero(0,6200,'all'));
 b.life[0]=[0,1];b.brewSpirits[2][4]=0;b.links[0][9]=6000;
 const gap=load(d);
 assert.equal(gap.index.hero(0,5100,'all'),null,'lost track while split still active');
 assert.equal(gap.at(6).brewControls.length,0,'truncated track is not a confirmed return');
 for(const [field,col,i,bad] of [['brewSpirits',5,1,101],['brewSpirits',5,2,3000],
    ['brewPulls',11,3,16],['brewPulls',11,7,2700],['brewPulls',11,4,0]]){
  const row=b[field][0][col],old=row[i];row[i]=bad;
  assert.throws(()=>load(d),new RegExp(field));row[i]=old;
 }
 b.casts[2][24]=1;
 assert.equal(load(d).at(2.8).brewDrags.length,0,'wrong owner');
 delete b.brewSpirits;delete b.brewPulls;b.links=[];
 const legacy=load(d);
 assert.equal(units(legacy.at(2))[0].hp,null);
 assert.equal(legacy.at(2.8).brewDrags.length,0);
 console.log('PASS Brewmaster synthetic death, truncated tracks, early landing, filters, masks, validation and old format');
}
module.exports={synthetic};


const matches=[
 ['9169039960',9,1,6,10,10,0,6,1,5],
 ['9169999913',8,3,4,15,12,1,7,0,7],
 ['9169799865',9,2,3,15,14,1,10,2,6],
];

function runFromCli(){
 synthetic();
 for(const [id,count,cancel,deaths,rocks,stuns,cyclones,pulls,allies,hits] of process.argv[2]?matches:[]){
  const d=JSON.parse(fs.readFileSync(path.join(process.argv[2],id+'.json'))),b=d.battle;
  const {at,slot,index,run}=load(d),owner=slot('brewmaster');
  const own=d.teams[owner]===2?'rad':'dire',foe=own==='rad'?'dire':'rad',mask=foe==='dire'?10:5;
  const statuses=run('statuses.flat()'),samples=t=>units(at(t/1000)),byKey=k=>b.casts.filter(c=>b.names[c[1]]===k);
  const bodies=b.links.filter(l=>b.names[l[8]]===split&&l[7]===l[6]&&l[1]===owner);
  assert.equal(bodies.length,count);
  assert.equal(byKey(split).length,count);
  assert.equal(b.brewSpirits.length,3*count);
  assert.equal(b.brewSpirits.filter(r=>r[4]===1).length,deaths);
  assert.equal(new Set(b.brewSpirits.filter(r=>r[4]===3).map(r=>r[2])).size,cancel);
  for(const body of bodies){
   const [from,,,,,,,,,end,normal,,,cid]=body,c=b.casts[cid],prior=samples(end-1);
   assert.equal(c[2],owner);
   assert.ok(index.hero(owner,from-1,'all'));
   assert.equal(index.hero(owner,from,'all'),null);
   assert.equal(index.hero(owner,end-1,'all'),null);
   assert.deepEqual(samples(from).map(u=>u.kind),kinds);
   assert.equal(at(from/1000).brewSpirits[0].remaining,normal);
   assert.equal(samples(end).length,0);
   const point=index.hero(owner,end,'all'),earth=prior.find(u=>u.kind==='earth');
   assert.ok(earth&&point&&Math.hypot(earth.point[0]-point[0],earth.point[1]-point[1])<100);
   const early=b.brewSpirits.some(r=>r[2]===cid&&r[4]===3);
   if(early)assert.ok(c[10]&2&&end-from<normal);
   else assert.ok(Math.abs(end-from-normal)<=1);
   assert.equal(controls(at(end/1000),split)[0].label,early?'提前合体':'合体');
   for(const [a,z,i,handle,why,hp] of b.brewSpirits.filter(r=>r[2]===cid)){
    const area=b.regions.find(r=>r[2]===i&&r[3]===handle);
    assert.deepEqual([a,z],[area[0],area[1]]);
    assert.equal(a,from);
    assert.equal(why,z<end?1:early?3:2);
    for(const t of [a,z-1]){
     const u=units(at(t/1000,own)).find(v=>v.handle===handle);
     assert.equal(u.owner,owner);
     assert.equal(u.hp,t===a?hp[1]:hp.at(-1));
    }
    assert.ok(!samples(z).some(u=>u.handle===handle));
    const check=(t,m)=>assert.equal(units(at(t/1000,foe)).some(v=>v.handle===handle),(m&mask)===mask,id+' mask at '+t);
    const track=area[11];
    check(a,track[0]===a?track[3]:area[8]);
    for(let n=0,prev=area[8];n<track.length;n+=4)if(track[n]<z&&track[n+3]!==prev)
     check(track[n],prev=track[n+3]);
   }
   const mid=(from+end)/2000,first=JSON.stringify(at(mid).brewSpirits);
   at(end/1000,own);at(c[0]/1000,foe);
   assert.equal(JSON.stringify(at(mid).brewSpirits),first,'rewind');
  }
  for(const [k,total,kind] of [[rock,rocks,'earth'],[cyclone,cyclones,'storm'],[pull,pulls,'fire']]){
   const casts=byKey(k);
   assert.equal(casts.length,total);
   for(const c of casts){
    const i=b.casts.indexOf(c),launch=at(c[0]/1000);
    assert.equal(c[2],-1);assert.equal(c[24],owner);
    const unit=units(launch).find(u=>u.handle===c[5]);
    assert.equal(unit.kind,kind);
    assert.equal(launch.brewCasts.find(x=>x.cast===i).handle,c[5]);
    if(k===rock){
     const f=b.flights.find(r=>r[6]===i&&r[5]===1);
     assert.deepEqual([f[7],f[8],f[16]],[c[5],c[7],c[6]]);
     const hit=statuses.find(s=>s.skill===rock&&s.actor===b.names[c[23]]&&s.target===c[3]&&
      s.from>=c[0]/1000&&s.from<=(f[1]+70)/1000);
     const stop=hit?Math.min(f[1],Math.round(hit.from*1000)):f[1];
     const flying=t=>at(t/1000).flights.some(x=>x.key===rock&&x.cast===i);
     if(stop>f[0])assert.ok(flying(Math.floor((f[0]+stop)/2)),id+' rock at '+c[0]);
     assert.equal(flying(stop),false);
    }
    if(k===pull){
     const r=b.brewPulls.find(v=>v[2]===i),drag=launch.brewDrags.find(x=>x.handle===c[5]);
     assert.equal(drag.target,c[3]);
     assert.equal(drag.ally,d.teams[c[3]]===d.teams[owner]);
     assert.deepEqual([...drag.trail[0]],r[11].slice(4,6));
     assert.ok(Math.abs(Math.hypot(...drag.direction)-1)<1e-6);
     const stop=at((r[1]+70)/1000).brewDrags.find(x=>x.handle===c[5]&&x.landed);
     if(r[8])assert.deepEqual([...stop.trail.at(-1)],r.slice(8,10));
     else assert.equal(stop,undefined);
    }
   }
   if(k===pull)continue;
   const rows=b.links.filter(l=>l.length===14&&b.names[l[8]]===k);
   assert.equal(rows.length,k===rock?stuns:cyclones);
   for(const l of rows){
    const c=b.casts[l[13]],s=statuses.find(r=>r.skill===k&&r.actor===b.names[c[23]]&&
     r.target===l[1]&&Math.abs(r.from*1000-l[0])<=70);
    assert.deepEqual([l[6],l[7],l[11]],[c[7],c[5],c[6]]);
    const start=Math.max(c[0],Math.round(s.from*1000)),end=Math.round(s.end*1000);
    const seen=t=>controls(at(t/1000),k).find(x=>x.target===l[1]);
    assert.equal(seen(start).remaining,l[10]);
    assert.equal(seen(end),undefined);
   }
  }
  assert.equal(b.brewPulls.length,pulls);
  assert.equal(b.brewPulls.filter(r=>r[5]).length,allies);
  const impacts=b.hits.filter(h=>b.names[h[1]]===pull);
  assert.equal(impacts.length,hits);
  assert.ok(impacts.every(h=>b.brewPulls.some(r=>!r[5]&&b.casts[r[2]][3]===h[3]&&h[0]>=r[0]&&h[0]<=r[1]+70)));
  if(id==='9169039960'){
   assert.ok(at(1663.7).flights.some(f=>f.key===rock&&f.cast===-1));
   assert.equal(at(1663.733).flights.some(f=>f.key===rock),false);
   assert.equal(controls(at(1663.733),rock)[0].target,slot('chaos_knight'));
   assert.equal(controls(at(1665.333),rock).length,0);
   assert.equal(samples(695433).length,0);
   assert.equal(samples(696067).length,3);
   assert.equal(controls(at(697.967),rock)[0].target,slot('chaos_knight'));
   assert.equal(controls(at(699.567),rock).length,0);
   assert.equal(at(702.967).brewDrags[0].target,slot('crystal_maiden'));
   assert.deepEqual([...index.hero(owner,712067,'all')],[11317,21316]);
   assert.equal(at(1895.32).brewDrags[0].ally,true);
   assert.equal(controls(at(1899.333),split)[0].label,'提前合体');
  }else if(id==='9169999913'){
   assert.equal(controls(at(2748.8),cyclone)[0].target,slot('alchemist'));
   assert.equal(at(2750.634).brewDrags[0].target,slot('dark_seer'));
   assert.equal(at(2751.134).brewDrags[0].landed,true);
   assert.deepEqual(samples(2751434).map(u=>u.kind),['earth','storm']);
   assert.deepEqual(samples(2759700).map(u=>u.kind),['earth']);
   assert.equal(samples(2764134).length,1,'cancel command alone');
   assert.deepEqual([...index.hero(owner,2766434,'all')],[21268,22470]);
  }else{
   assert.equal(controls(at(1867.534),cyclone)[0].target,slot('alchemist'));
   assert.equal(controls(at(1872.8),cyclone).length,0);
   assert.equal(at(662.333).brewDrags.length,0);
   assert.equal(at(877.7).brewDrags[0].trail.length,1,'discontinuous release');
  }
  console.log('PASS',id,count,'splits,',deaths,'Brewling deaths,',cancel,'early returns,',rocks,'rocks,',cyclones,'cyclones,',pulls,'pulls');
 }
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
