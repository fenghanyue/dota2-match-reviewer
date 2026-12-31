'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const wolves='lycan_summon_wolves',howl='lycan_howl',shift='lycan_shapeshift',bite='lycan_wolf_bite',
 form='modifier_'+shift,prep=form+'_transform',pack='lycan_pack_hunter',mark='modifier_'+pack+'_marked';
const units=s=>Array.from(s.areas).filter(z=>z.key===wolves);
const get=(s,id)=>units(s).find(z=>z.owner===id);
const forms=s=>Array.from(s.wolfForms,m=>[m.target,m.key,m.prep,m.remaining]).sort((a,b)=>a[0]-b[0]);
const howls=s=>Array.from(s.casts).filter(c=>c.key===howl).map(c=>c.scope);

function synthetic(){
 const names=[wolves,howl,shift,bite,prep,form,'npc_dota_lycan_wolf3'];
 const hero=mask=>[13100,19000,700,700,100,100,1,mask,[],[]];
 const cast=(t,key,target=-1,handle=0)=>[t,key,0,target,13,50,100+key,handle,t,3,0,6,0,13100,19000,t];
 const zone=(t,end,c,owner,mask,path,hp,kind=6,bits=17)=>
  [t,end,c,owner,13000,19000,0,kind===6?50000:kind===4?1100:25000,mask,bits,t,path,hp,0,t,10,0,0,t,-1,0,0,t,end,-1,kind];
 const change=(t,type,who,mod=form,duration=25)=>
  [t*30,t,'modifier_'+type,'lycan',who,mod,0,duration,null,mod===mark?pack:shift,15,null];
 const d={id:'1',mapBuild:'dota_v7055',duration:12,heroNames:['lycan','troll_warlord','lion'],teams:[2,2,3],
  frames:[[0,0,[hero(13),hero(13),hero(14)]],[90,3,[hero(13),hero(15),hero(15)]],[120,4,[hero(13),hero(15),hero(14)]]],
  events:[change(.5,'add','lion',mark,-1),change(2.1,'add','troll_warlord'),change(3.1,'add','lycan'),
   change(4.5,'remove','troll_warlord'),[150,5,'death','lion','lycan',null,null,null,null,null,15,null],
   change(5.5,'remove','lion',mark,-1)],
  battle:{version:1,names,paths:[[],[],[]],life:[[0,1,5000,0,6000,1],[0,1],[0,1]],hits:[],channels:[],moves:[],globals:[],flights:[],
   casts:[cast(0,0),cast(500,1),cast(1000,3,1,51),cast(2000,2),cast(4000,0),cast(6100,2),cast(8000,3,-1,201)],
   links:[[1000,1,4,0,0,12,51,50,3,2100,1100,103,13,2],[2000,0,4,0,0,13,50,50,2,3100,1100,102,13,3],
    [6100,0,4,0,0,14,50,50,2,6600,1100,102,13,5]],
   regions:[zone(0,4000,0,101,13,[1500,14000,19000,15,1700,14500,18000,13,2100,16000,18200,0],
      [0,100,100,1,1200,23,100,2,1600,13,100,2]),
    zone(0,2000,0,102,13,[],[0,60,100,1]),zone(4000,6000,4,101,13,[],[4000,200,200,1]),
    zone(8000,9100,6,201,13,[],[],4,32769),zone(9100,10000,6,201,13,[9400,14700,18000,13],[],5,32769)]}};
 const {at,index,run}=load(d);
 assert.deepEqual(units(at(1.4)).map(z=>[z.owner,z.hp,z.invisible]),[[101,23,true],[102,60,false]]);
 assert.equal(units(at(1.499,'dire')).length,0);
 const revealed=get(at(1.5,'dire'),101);
 assert.deepEqual([revealed.hp,revealed.invisible,...revealed.point,revealed.cast,revealed.from,revealed.actor],
  [23,true,14000,19000,null,null,-1]);
 assert.equal(get(at(1.6,'dire'),101).hp,13);
 for(const t of [1.7,2.2,4.01])assert.equal(units(at(t,'dire')).length,0);
 assert.equal(get(at(2),102),undefined);
 assert.equal(get(at(4),101).hp,100);
 assert.equal(get(at(3.999),101).hp,13);
 assert.equal(get(at(1.499),101).hp,23);
 assert.deepEqual(howls(at(.5)),['']);
 assert.deepEqual(howls(at(.5,'dire')),[]);
 assert.deepEqual(forms(at(1.5)),[[1,bite,true,600]]);
 assert.deepEqual(forms(at(2.1)),[[0,shift,true,1000],[1,bite,false,25000]]);
 assert.deepEqual(forms(at(3.1)),[[0,shift,false,25000],[1,bite,false,24000]]);
 assert.deepEqual(forms(at(3.1,'dire')),[]);
 assert.deepEqual(forms(at(4.5)),[[0,shift,false,23600]]);
 assert.deepEqual(forms(at(5)),[]);
 assert.deepEqual(forms(at(6.3)),[[0,shift,true,900]]);
 assert.deepEqual(forms(at(6.6)),[]);
 assert.deepEqual(forms(at(7.3)),[]);
 assert.deepEqual(forms(at(8.9)),[[-1,bite,true,200]]);
 assert.deepEqual([...at(9.7).wolfForms[0].point],[14700,18000]);
 assert.deepEqual(forms(at(9.7,'dire')),[]);
 assert.deepEqual(forms(at(10)),[]);
 for(const [t,visible] of [[2900,false],[3000,true],[4000,false]])assert.equal(!!index.hero(2,t,'rad'),visible);
 const api=run('BattleIndex');
 for(const k of ['skill','state'])api.select(index.p,k,'all');
 assert.ok(!at(3.5).badges.get(2)?.some(m=>m.key===mark));
 api.select(index.p,'skill','none');
 index.p.overrides['skill:'+bite]=true;
 assert.deepEqual(forms(at(3.1)),[[1,bite,false,24000]]);
 assert.deepEqual(units(at(1.5)),[]);
 index.p.overrides['skill:'+shift]=true;index.p.layers.states=false;
 assert.deepEqual(forms(at(2.1)),[]);
 d.battle.regions[0][12]=[];d.battle.links=[];
 d.battle.regions[2][0]=3950;d.battle.regions[2][14]=3950;d.battle.casts[4][0]=3950;
 const old=load(d);
 assert.equal(get(old.at(1.5),101).hp,null);
 assert.equal(units(old.at(3.999)).length,1);
 assert.equal(get(old.at(4),101).from,4000);
 assert.deepEqual(forms(old.at(1.9)),[]);
 assert.deepEqual(forms(old.at(2.1)),[[1,bite,false,25000]]);
 console.log('PASS Lycan synthetic wolf lives, vision, transformations, failure, reuse, filters and legacy');
}
module.exports={synthetic};


function verify(dir,id){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle;
 const {at,index,slot,run}=load(d),actor=slot('lycan'),team=d.teams[actor]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
 const casts=key=>b.casts.filter(c=>c[2]===actor&&b.names[c[1]]===key);
 const summons=casts(wolves),shards=summons.filter(c=>c[10]&4).length;
 for(const key of [wolves,howl,shift,bite]){
  const log=d.events.filter(e=>e[2]==='ability'&&e[3]==='lycan'&&e[5]===key&&e[1]>=0);
  assert.equal(casts(key).length,log.length,id+' '+key+' combat log');
 }
 const rows=b.regions.filter(r=>b.names[b.casts[r[2]][1]]===wolves&&b.casts[r[2]][2]===actor);
 const groups=new Map();
 assert.equal(rows.length,new Set(rows.map(r=>r[3]+':'+r[0])).size);
 const live=(t,side)=>at(t/1000,side);
 const ids=t=>units(live(t)).map(z=>z.owner).sort((a,b)=>a-b);
 const sample=(path,t)=>{let i=-4;while(i+4<path.length&&path[i+4]<=t)i+=4;return i<0?null:path.slice(i+1,i+4)};
 let detected=0,lastEnd=0;
 for(const r of rows){
  const c=b.casts[r[2]];
  if(!groups.has(c))groups.set(c,[]);
  groups.get(c).push(r);
  assert.ok(r[0]>=c[0]&&r[1]>r[0]&&r[3]>0&&(r[9]&17)===17);
  assert.match(b.names[r[25]],/^npc_dota_lycan_wolf[1-4]$/);
  assert.equal(r[12][0],r[0]);
  for(const list of [r[11],r[12]])for(let i=0;i<list.length;i+=4)assert.ok(list[i]>=r[0]&&list[i]<r[1]);
  for(const t of [r[0],(r[0]+r[1])>>1,r[1]-1]){
   const [x,y,mask]=sample(r[11],t)??[r[4],r[5],r[8]];
   const [hp,max,stealth]=sample(r[12],t);
   assert.ok(hp>0&&max>=hp&&[1,2].includes(stealth));
   const visible=enemy==='rad'?(mask&5)===5:(mask&10)===10;
   const u=get(live(t),r[3]),v=get(live(t,team),r[3]),e=get(live(t,enemy),r[3]);
   assert.ok(u&&v,id+' missing wolf at '+t);
   assert.deepEqual([u.cast,u.actor,u.from,...u.point,u.hp,u.invisible],
    [r[2],actor,r[0],x,y,Math.max(1,Math.round(100*hp/max)),stealth===2]);
   assert.deepEqual(v,u);
   assert.equal(!!e,visible);
   if(e){
    if(e.invisible)detected++;
    assert.deepEqual([e.actor,e.cast,e.from,...e.point,e.hp,e.invisible],[-1,null,null,x,y,u.hp,u.invisible]);
   }
  }
  assert.notEqual(get(live(r[1]),r[3])?.from,r[0]);
 }
 for(const c of summons){
  const batch=groups.get(c);
  assert.equal(batch.length,c[10]&4?3:2);
  assert.equal(new Set(batch.map(r=>r[3])).size,batch.length);
  assert.ok(batch.every(r=>r[0]>=lastEnd),id+' overlap at '+c[0]);
  lastEnd=Math.max(...batch.map(r=>r[1]));
 }
 const calls=casts(howl);
 for(const c of calls){
  const scope=(c[10]>>24)&3;
  assert.ok(scope===1||scope===2);
  assert.deepEqual(howls(live(c[0])),[scope===1?'局部':'全图']);
  assert.equal(howls(live(c[0]+1200)).length,0);
 }
 const transitions=b.links.filter(r=>b.names[r[2]]===prep&&r[3]===actor);
 for(const r of transitions){
  const c=b.casts[r[13]],key=b.names[c[1]];
  assert.equal(c[0],r[0]);
  assert.ok(live(r[0]).wolfForms.some(m=>m.key===key&&m.prep&&m.target===r[1]&&m.elapsed===0));
  if(r[9]>0)assert.ok(!live(r[9]).wolfForms.some(m=>m.key===key&&m.prep&&m.target===r[1]));
 }
 const added=d.events.filter(e=>e[2]==='modifier_add'&&e[3]==='lycan'&&e[5]===form);
 for(const e of added){
  const key=e[4]==='lycan'?shift:bite;
  assert.ok(at(e[1]).wolfForms.some(m=>m.key===key&&!m.prep&&m.target===slot(e[4])&&m.remaining===e[7]*1000));
 }
 if(id==='9166799960'){
  assert.deepEqual(ids(14532),[]);
  assert.deepEqual(ids(14533),[5195446,13289140]);
  assert.deepEqual(units(at(46.9)).map(z=>z.hp).sort(),[2,89]);
  assert.deepEqual(ids(47133),[5195446]);
  assert.deepEqual(ids(58066),[5195446]);
  assert.deepEqual(ids(58067),[6129419,15615757]);
  assert.deepEqual(ids(108067),[]);
  assert.deepEqual(ids(1151067),[2213525,6556613,7323893]);
  assert.deepEqual(ids(1173732),[2213525,6556613,7323893]);
  assert.deepEqual(ids(1173733),[6556613]);
  assert.deepEqual(ids(1182332),[6556613]);
  assert.deepEqual(ids(1182333),[2247241,4180775,13503364]);
  assert.deepEqual(forms(at(1384)),[[actor,shift,false,25000]]);
  assert.ok(d.events.some(e=>e[1]===1389.7&&e[2]==='death'&&e[4]==='lycan'));
  assert.deepEqual(forms(at(1389.7)),[]);
  const techies=slot('techies');
  for(const [time,mod,kind] of [[1232.533,mark,'add'],[1237.3,'modifier_invisible','add'],
    [1238.533,mark,'remove'],[1241.767,'modifier_invisible','remove']])
   assert.ok(d.events.some(e=>e[1]===time&&e[2]==='modifier_'+kind&&e[4]==='techies'&&e[5]===mod));
  assert.ok(index.hero(techies,1238532,team));
  assert.equal(index.hero(techies,1238533,team),null);
  assert.ok(index.hero(techies,1238533,enemy));
  assert.deepEqual(ids(1173733),[6556613]);
  for(const [t,scope,n] of [[287.933,'局部',2],[364.167,'全图',5]]){
   assert.deepEqual(howls(at(t)),[scope]);
   assert.equal(d.events.filter(e=>e[1]===t&&e[2]==='modifier_add'&&e[5]==='modifier_'+howl).length,n);
   assert.ok(!at(t).areas.some(z=>z.key===howl));
  }
 }
 if(id==='9167647966'){
  for(const t of [989199,989200,989266,989267]){
   const own=get(live(t,team),7621545),seen=get(live(t,enemy),7621545);
   assert.ok(own.invisible);
   assert.equal(!!seen,t>=989200&&t<989267);
  }
  const dark=calls.find(c=>c[0]===1390133);
  assert.ok(dark[10]&(1<<26));
  assert.deepEqual(howls(live(dark[0])),['全图']);
  const troll=slot('troll_warlord');
  assert.deepEqual(forms(at(2150.5)),[[troll,bite,true,567]]);
  assert.deepEqual(forms(at(2151.1)),[[troll,bite,false,25000]]);
  assert.deepEqual(forms(at(2157.067)),[[troll,bite,false,19033],[actor,shift,true,1100]]);
  assert.deepEqual(forms(at(2158.167)),[[troll,bite,false,17933],[actor,shift,false,25000]]);
  assert.deepEqual(forms(at(2176.1)),[[actor,shift,false,7067]]);
  assert.deepEqual(forms(at(2183.167)),[]);
  assert.deepEqual(forms(at(2220.733)),[[troll,bite,true,1100]]);
  assert.deepEqual(forms(at(2221.834)),[[troll,bite,false,32000]]);
  const night=slot('night_stalker');
  for(const [t,vis] of [[1861267,false],[1861600,true],[1862333,false],[1863200,true]])
   assert.equal(!!index.hero(night,t,team),vis);
  run('BattleIndex.select(battle.p,"skill","none")');
  index.p.overrides['skill:'+shift]=true;
  assert.deepEqual(forms(at(2158.167)),[[actor,shift,false,25000]]);
  index.p.overrides['skill:'+shift]=false;index.p.overrides['skill:'+bite]=true;
  assert.deepEqual(forms(at(2158.167)),[[troll,bite,false,17933]]);
 }
 if(id==='9167618065'){
  assert.ok(d.events.some(e=>e[1]===1996.634&&e[2]==='ability'&&e[5]==='luna_eclipse'));
  assert.ok(calls.find(c=>c[0]===1997500)[10]&(1<<26));
  assert.deepEqual(howls(at(1997.5)),['全图']);
 }
 if(id==='9167599490'){
  const weaver=slot('weaver');
  assert.ok(d.events.some(e=>e[1]===1073.733&&e[2]==='modifier_add'&&e[4]==='weaver'&&e[5]===mark));
  assert.ok(d.events.some(e=>e[1]===1075.1&&e[2]==='modifier_add'&&e[4]==='weaver'&&e[5]==='modifier_weaver_shukuchi'));
  assert.ok(index.hero(weaver,1078400,team));
  assert.equal(index.hero(weaver,1080333,team),null);
 }
 const counts=[summons.length-shards,shards,rows.length,calls.length,calls.filter(c=>c[10]&(1<<26)).length,
  casts(shift).length,casts(bite).length,transitions.length,added.length,detected];
 console.log('PASS',id,'regular, shard, wolves, howls, overrides, shift, bite, prep, transformed, visible stealth samples:',counts.join(' '));
 return counts;
}

function runFromCli(){
 synthetic();
 if(process.argv[2]){
  const ids=['9166799960','9167647966','9167599490','9168299964','9167229937','9169129975','9167618065'];
  const sum=[];
  for(const id of ids)verify(process.argv[2],id).forEach((x,i)=>sum[i]=(sum[i]||0)+x);
  assert.deepEqual(sum.slice(0,9),[175,206,968,298,7,91,2,93,93]);
  console.log('PASS 381 Lycan summons in 7 replays:',sum.join(' '));
 }
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
