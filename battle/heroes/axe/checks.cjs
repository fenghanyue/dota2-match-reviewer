'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const call='axe_berserkers_call',taunt='modifier_'+call,cull='axe_culling_blade',execute=65536;
const ids=['9165559999','9167659854','9165149911'];
const calls=s=>s.areas.filter(x=>x.key===call);
const cuts=s=>s.hits.filter(x=>x.key===cull);
const taunts=s=>[...s.skillTimers.values()].filter(x=>x.key===call);
function synthetic(){
 const heroes=['axe','windrunner','luna','lone_druid'];
 const frame=(hidden=false)=>heroes.map((_,i)=>[12400+i*100,13000,100,100,20,100,1,hidden&&i===0?13:15,[],[]]);
 const cast=(t,k,target=-1)=>[t,k,0,target,15,51,61,Math.round(t/33),1,0,target<0?8:6,0,12400,13000,0,target<0?0:3,12500,13000,t];
 const hit=(t,target,id,flags)=>[t,2,0,target,15,12500,13000,1,Math.round(t/33),100,0,-1,flags,id];
 const link=(t,j,handle,end,serial=handle)=>[t,j,1,0,0,serial,handle,51,0,end,2000,61,15,0];
 const d={id:1,duration:8,mapBuild:'dota_v7055',heroNames:heroes,teams:[2,3,3,3],events:[],
  frames:[[0,0,frame(true)],[120,4,frame()]],
  battle:{version:1,names:[call,taunt,cull],paths:heroes.map(()=>[]),life:[[0,1],[0,1],[0,1],[0,1]],
   casts:[cast(1000,0),cast(2200,2,1),cast(2410,2,2),cast(2600,2,1)],
   regions:[[1000,1000,0,51,12400,13000,385,0,15,2057,1000,[],[],0,1000,0]],
   hits:[hit(2200,1,1,0),hit(2410,2,2,execute),hit(2600,2,3,execute)],
   links:[link(1000,1,33,2500),link(1000,1,33,2500,66),link(1000,-1,91,2500),link(1033,2,44,3033)],
   spiritBears:[[0,6000,3,91,[0,12475,13000,15],[0,100]]],flights:[],moves:[],channels:[],globals:[]}};
 const {at,index}=load(d);
 assert.equal(calls(at(.999)).length,0);
 assert.equal(calls(at(1))[0].radius,385);
 assert.equal(calls(at(1))[0].axeCount,1,'later targets cannot be revealed by the count');
 assert.equal(calls(at(1.04))[0].axeCount,2,'deduplicate modifiers and exclude Spirit Bear');
 assert.equal(at(1.04).axeBearTaunt.handle,91);
 assert.deepEqual(Array.from(taunts(at(1.04)),m=>m.target).sort(),[1,2]);
 assert.equal(taunts(at(2.49)).find(m=>m.target===1).remaining,510);
 assert.equal(taunts(at(2.5)).some(m=>m.target===1),false,'instant early removal');
 assert.equal(taunts(at(2.49)).find(m=>m.target===1).remaining,510,'backward seek recovers status');
 assert.equal(cuts(at(2.21))[0].executed,false);
 assert.equal(cuts(at(2.42)).find(c=>c.target===2).executed,true);
 assert.equal(cuts(at(2.61)).some(c=>c.cast===3),false,'reject mismatched fresh cast identity');
 for(const t of [1.04,2.42]){const s=at(t,'dire');assert.equal(calls(s).length||taunts(s).length||cuts(s).length||s.axeBearTaunt, null);}
 index.p.overrides['skill:'+call]=false;
 assert.equal(calls(at(1.04)).length+taunts(at(1.04)).length,0);
}
function audit(directory){
 const reports=[];
 for(const id of ids){
  const d=JSON.parse(fs.readFileSync(path.join(directory,id+'.json'))),{at,index}=load(d),b=d.battle;
  const rows=k=>b.casts.filter(r=>b.names[r[1]]===k&&d.heroNames[r[2]]==='axe');
  const callsRaw=rows(call),cullsRaw=rows(cull);
  const callIds=new Set(callsRaw.map(c=>b.casts.indexOf(c))),cullIds=new Set(cullsRaw.map(c=>b.casts.indexOf(c)));
  const areas=b.regions.filter(r=>callIds.has(r[2])&&(r[9]&2057)===2057);
  const links=b.links.filter(r=>callIds.has(r[13])&&b.names[r[2]]===taunt);
  const direct=b.hits.filter(r=>cullIds.has(r[13])&&b.names[r[1]]===cull);
  assert.ok(areas.length&&links.length&&direct.length&&direct.some(r=>r[12]&execute));
  for(const r of areas){
   const c=b.casts[r[2]],front=r[0];
   assert.ok(Math.hypot(c[13]-r[4],c[14]-r[5])<1,'area centered at native cast position');
   for(const side of ['all','rad','dire']){
    assert.equal(calls(at((front-1)/1000,side)).some(a=>a.cast===r[2]),false);
    const scene=at((front+33)/1000,side),area=calls(scene).find(a=>a.cast===r[2]);
    if(!area)continue;
    assert.ok(index.known(c[2],front,side));
    const actual=new Set(links.filter(m=>m[13]===r[2]&&m[1]>=0&&m[0]<=front+33&&
     index.known(m[1],m[0],side)&&index.known(m[1],front+33,side)).map(m=>m[1]));
    assert.ok(area.axeCount<=actual.size,'visible confirmed hero count only');
   }
  }
  for(const r of direct){
   const c=b.casts[r[13]];
   assert.deepEqual([c[0],c[2],c[3],c[7],c[8]],[r[0],r[2],r[3],r[8],r[7]]);
   for(const side of ['all','rad','dire'])for(const t of [r[0]-1,r[0],r[0]+33,r[0]+361,r[0]+761]){
    const x=cuts(at(t/1000,side)).find(h=>h.cast===r[13]);
    if(!x)continue;
    assert.ok(t>=r[0]&&t<r[0]+((r[12]&execute)?760:360));
    assert.equal(x.executed,Boolean(r[12]&execute));
    assert.ok(index.known(x.target,t,side)&&index.known(x.actor,t,side));
   }
  }
  if(id===ids[0]){
   const observed=at(2469.2),circle=calls(observed).find(a=>a.from===2469167);
   assert.equal(circle.radius,315);
   assert.equal(circle.axeCount,4);
   assert.ok(observed.axeBearTaunt);
   assert.equal(cuts(at(525.3)).find(h=>h.at===525267).executed,false);
   const wr=d.heroNames.indexOf('windrunner'),hasGrave=s=>[...s.dazzleStates.values()].some(x=>x.mode==='grave'&&x.target===wr);
   assert.equal(hasGrave(at(626.399)),true);
   assert.equal(cuts(at(626.4)).filter(h=>h.at===626400&&h.target===wr&&h.executed).length,1);
   assert.equal(hasGrave(at(626.4)),false);
   assert.equal(hasGrave(at(626.399)),true);
  }else if(id===ids[1]){
   const blink=at(1163.7),circle=calls(blink).find(a=>a.from===1163667),axe=d.heroNames.indexOf('axe');
   const before=d.frames.findLast(f=>f[1]<1163.4)[2][axe],after=d.frames.findLast(f=>f[1]<=1163.4)[2][axe];
   assert.ok(Math.hypot(circle.point[0]-before[0],circle.point[1]-before[1])>1200);
   assert.ok(Math.hypot(circle.point[0]-after[0],circle.point[1]-after[1])<1);
   assert.equal(circle.axeCount,3);
   for(const [t,key] of [[1435233,'phantom_assassin'],[1436667,'necrolyte']])
    assert.equal(cuts(at(t/1000)).filter(x=>x.at===t&&x.executed&&d.heroNames[x.target]===key).length,1);
  }else{
   const c=calls(at(2327.7)).find(a=>a.from===2327667);
   assert.equal(c.radius,385,'talent radius');
  }
  reports.push({id,calls:callsRaw.length,regions:areas.length,taunts:links.filter(r=>r[1]>=0).length,
   bearTaunts:links.filter(r=>r[1]<0).length,culls:cullsRaw.length,directHits:direct.length,executes:direct.filter(r=>r[12]&execute).length});
 }
 console.log(JSON.stringify(reports,null,2));
}
module.exports={synthetic,audit};

function runFromCli(){
 synthetic();if(process.argv[2])audit(process.argv[2]);else console.log('Axe state, count, execute, seeking, fog and filter passed');
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
