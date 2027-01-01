'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const gale='venomancer_venomous_gale',ward='venomancer_plague_ward',plague='venomancer_noxious_plague';
const of=(rows,key)=>rows.filter(r=>r.key===key);
const handles=rows=>Array.from(rows,x=>x.handle).sort((a,b)=>a-b);
const plain=x=>JSON.parse(JSON.stringify(x));
function synthetic(){
 const names=[gale,ward,plague,'npc_dota_'+ward,'venomancer_snakebite','venomancer_poison_sting'];
 const heroNames=['venomancer','meepo','axe'],teams=[2,3,3];
 const cast=(ms,k,j=-1,flags=0)=>[ms,k,0,j,15,10,50+k,j<0?0:11,ms/10|0,3,flags,j<0?8:6,0,12000,13000,0,j<0?0:3,13500,13000,ms];
 const state=(from,end,k,j,h,track=[])=>[from,end,k,j,0,h,100+h,4000,15,15,track.length?1:0,track,k===3?50:52];
 let id=10;
 const flight=(t,end,h,k,actor,target,cast=-1,mask=15)=>[t,end,2,actor,target,1,cast,h,k,++id,12000,13000,1200,
  [-t-1,12000,13000,end-t,300,0],mask,1,52];
 const frames=mask=>[[12000,13000,100,100,20,100,1,15,[],[]],[13500,13000,100,100,30,100,1,mask,[],[]],
  [14000,13000,100,100,30,100,1,15,[],[]]];
 const d={id:9576543211,duration:14,mapBuild:'dota_v7055',heroNames,teams,events:[],
  frames:[[0,0,frames(15)],[33,1.1,frames(14)],[90,3,frames(15)]],
  battle:{version:1,names,casts:[cast(200,1),cast(300,0,-1,4),cast(700,2,1,2),cast(6900,2,1),cast(7100,4),cast(7500,5)],
   paths:heroNames.map(()=>[]),life:[[0,1],[0,1],[0,1,2600,0,4000,1]],moves:[],channels:[],links:[],globals:[],
   regions:[[200,1500,0,99,13000,13100,0,40000,15,17,200,[],[],0,200,0,0,0,200,-1,0,0,200,1500,0,3]],
   plagueWards:[[500,3800,1,0,101,13200,13000,40000,15,11,[800,13200,13000,5,1400,13200,13000,15]],
    [500,14001,1,0,102,13400,13000,40000,5,11,[]]],
   hits:[[500,0,0,1,15,13500,13000,10,11,35,0,0,0,-1],[3500,0,0,1,15,13500,13000,11,11,35,0,0,0,-1]],
   flights:[[300,950,0,0,-1,2,1,10,0,8,12000,13000,1500,0,0,0,1000,0,125,125],
    flight(700,1067,10,11,0,1,2),flight(1800,2100,11,12,1,-1),flight(1800,2100,11,12,1,-1),
    flight(1800,2180,11,13,1,2),flight(2600,2800,13,14,2,-1),flight(2600,2800,12,14,-1,-1),
    flight(6900,7200,10,11,0,1,3),flight(9400,9550,11,17,1,-1)],
   venomancerStates:[state(500,7400,3,1,11),state(1000,1800,0,1,11),state(1000,1800,1,1,11),
    state(2100,2600,0,1,12,[2100,12600,13000,15,2400,12680,13000,14]),state(2180,2600,0,2,13),
    state(2800,6800,2,1,14,[2800,12800,13000,15]),state(7200,8000,0,1,11),state(8000,9400,0,1,11),
    state(9550,9700,2,-1,17,[9550,14100,13000,15])]
  }};
 const {at,index,run}=load(d),switchSkill=(k,on)=>index.p.overrides['skill:'+k]=on;
 require('./tracks.cjs').fixture(d,{at,index,run});
 assert.equal(of(at(.4,'rad').flights,gale)[0].width,125);
 assert.equal(of(at(.4,'dire').flights,gale).length,0);
 assert.equal(of(at(.5).hits,gale).length,1);
 assert.equal(of(at(3.5).hits,gale).length,0,'Gale DoT is not another contact');
 assert.deepEqual(handles(at(.5).plagueWards),[99,101,102]);
 assert.deepEqual(handles(at(.8,'dire').plagueWards),[99]);
 assert.deepEqual(handles(at(1.4,'dire').plagueWards),[99,101]);
 assert.deepEqual(handles(at(1.5).plagueWards),[101,102]);
 assert.deepEqual(handles(at(14).plagueWards),[102]);
 assert.equal(of(at(.9,'rad').flights,plague).length,1);
 assert.equal(of(at(1).flights,plague).length,0,'native impact clips predicted flight');
 assert.equal(of(at(1).hits,plague).length,1);
 assert.equal(at(1).plagues.size,1,'primary and contagious share a mark');
 assert.equal(at(1.2,'rad').plagues.size,0,'main in fog');
 assert.equal(at(1.8).plagues.size,0,'early purge');
 assert.deepEqual(handles(at(1.9).plagueLines),[12,13]);
 assert.equal(at(1.9,'rad').plagueLines.length,0,'hidden carrier');
 assert.deepEqual(handles(at(1.9,'dire').plagueLines),[12,13]);
 assert.equal(at(2.2,'rad').plagues.get(12).remaining,3900);
 assert.equal(at(2.45,'rad').plagues.has(12),false,'copy has its own mask');
 assert.equal(at(2.45).plagueLines.length,0);
 assert.equal(at(2.6).plagues.size,0,'death ends infection');
 assert.equal(at(2.8).plagueLines.length,0,'two simultaneous sources for one recipient are ambiguous');
 assert.equal(at(2.8).plagues.get(14).remaining,4000);
 assert.equal(at(6.8).plagues.size,0,'expiry without a launch');
 assert.equal(at(8.01).plagues.get(11).remaining,3990,'refresh resets its own timer');
 assert.equal(at(9.6).plagues.get(17).target,-1,'real non-hero carrier');
 assert.equal(at(9.6,'dire').plagueLines.length,0,'unselected carrier in transit');
 const prior=JSON.stringify([...at(2.2).plagues]);at(10);assert.equal(JSON.stringify([...at(2.2).plagues]),prior);
 for(const g of ['skill','state'])run('BattleIndex').select(index.p,g,'all');
 assert.equal(at(2.2).plagues.size,2);
 assert.equal(of(at(7.2).casts,names[4]).length,1);assert.equal(of(at(7.6).casts,names[5]).length,1);
 switchSkill(gale,false);assert.equal(of(at(.5).hits,gale).length,0);assert.equal(at(.5).plagueWards.length,3);
 switchSkill(ward,false);assert.equal(at(.5).plagueWards.length,0);
 switchSkill(plague,false);assert.equal(at(2.2).plagues.size,0);assert.equal(at(2.2).plagueLines.length,0);
 for(const [field,i,j,v] of [['venomancerStates',0,12,0],['venomancerStates',3,11,[]],
  ['plagueWards',0,2,0],['plagueWards',0,10,[3800,12300,13000,15]]]){
  const old=d.battle[field][i][j];d.battle[field][i][j]=v;
  assert.throws(()=>load(d),new RegExp(field));d.battle[field][i][j]=old;
 }
 delete d.battle.venomancerStates;delete d.battle.plagueWards;
 const legacy=load(d);
 assert.equal(legacy.at(.5).plagueWards.length,1);
 assert.equal(of(legacy.at(.9).flights,plague).length,1);
}
function checkLegacy(dir){
 const d=JSON.parse(fs.readFileSync(path.join(dir,'9169591966.json'))),{at}=load(d);
 const ids=[2247982,11029025,14241151,16681164];
 // These entities were all attributed to the manual cast at 33:54.
 // Preserve their real lifetimes, including the gap between the two pairs.
 const old=d.battle.regions.filter(z=>ids.includes(z[3]));
 assert.equal(old.length,4);
 assert.ok(old.every(z=>d.battle.casts[z[2]][0]===2034000));
 for(const [t,expected] of [[2034.1,[]],[2037.65,[2247982,14241151]],[2037.7,ids],
    [2077.633,[11029025,16681164]],[2077.7,[]],[2037.7,ids]]){
  const scene=at(t);
  assert.deepEqual(handles(scene.plagueWards).filter(h=>ids.includes(h)),expected);
  assert.equal(scene.plagueLines.length,0);
 }
 console.log('Legacy Gale ward lifetimes OK');
}
function audit(dir){
 for(const id of ['9169591966','9165559999','9169499895']){
  const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle,{at,index,run,slot}=load(d);
  const caster=slot('venomancer'),key=c=>b.names[c[1]],own=d.teams[caster]===2?'rad':'dire',enemy=own==='rad'?'dire':'rad';
  const casts=[gale,ward,plague].map(k=>b.casts.filter(c=>key(c)===k&&c[2]===caster));
  const wards=(b.plagueWards||[]).slice(),rows=b.venomancerStates;
  for(const z of b.regions)if(key(b.casts[z[2]])===ward){
   const c=b.casts[z[2]];
   assert.equal(z[0],c[0],id+' delayed ward incorrectly bound to manual cast');
   assert.equal(b.names[z[25]],'npc_dota_'+ward);
   wards.push([z[0],z[1],-1,c[2],z[3],z[4],z[5],z[7],z[8],0,z[11]]);
  }
  assert.ok(Array.isArray(rows)&&rows.length>0);
  const checks=new Set(),seen=new Set(),lines=new Set();
  for(const r of wards){
   assert.equal(r[3],caster);assert.ok(!seen.has(r[4]+':'+r[0]));seen.add(r[4]+':'+r[0]);
   if(r[2]>=0){
    const c=b.casts[r[2]];
    assert.equal(key(c),gale);assert.ok(c[10]&4);
    if(r[9])assert.ok(rows.some(s=>s[2]===3&&s[5]===r[9]&&s[12]===c[6]&&Math.abs(s[0]-r[0])<=70));
   }
   for(const ms of [r[0]-1,r[0],r[1]-1,r[1]])if(ms>=0)checks.add(ms);
   for(let i=0;i<r[10].length;i+=4)checks.add(r[10][i]);
  }
  let high=0;
  for(const ms of checks){
   const live=wards.filter(r=>r[0]<=ms&&ms<r[1]),all=at(ms/1000).plagueWards;
   high=Math.max(high,live.length);
   assert.deepEqual(handles(all),live.map(r=>r[4]).sort((a,b)=>a-b));
   assert.deepEqual(handles(at(ms/1000,own).plagueWards),handles(all));
   const mask=enemy==='dire'?10:5;
   const visible=live.filter(r=>{
    let m=r[8];for(let i=0;i<r[10].length&&r[10][i]<=ms;i+=4)m=r[10][i+3];
    return (m&mask)===mask;
   });
   assert.deepEqual(handles(at(ms/1000,enemy).plagueWards),visible.map(r=>r[4]).sort((a,b)=>a-b));
  }
  for(const r of rows){
   const scene=at(r[0]/1000);
   if(r[2]===3){
    assert.equal(of(scene.hits,gale).filter(h=>h.handle===r[5]&&h.at===r[0]).length,1);
    continue;
   }
   assert.ok(scene.plagues.has(r[5]),id+' carrier '+r[5]+' at '+r[0]);
   assert.ok(at(r[1]/1000).plagues.get(r[5])?.from!==r[0]||
    rows.some(q=>q[5]===r[5]&&q[0]===r[0]&&q[1]>r[1]));
   assert.equal(new Set(scene.plagueLines.map(l=>l.handle)).size,scene.plagueLines.length);
   for(const l of scene.plagueLines){
    lines.add([l.from,l.source,l.handle].join(':'));
    assert.ok(b.flights.some(f=>f[0]===l.from&&f[7]===l.source&&f[8]===l.handle&&b.names[f[2]]===plague));
   }
  }
  if(id==='9169591966'){
   const c=casts[0].find(c=>c[0]===2037400),i=b.casts.indexOf(c),shot=b.flights.find(f=>f[6]===i);
   assert.ok(c[10]&4);assert.equal(Math.round(Math.hypot(shot[12],shot[13])),1500);
   assert.deepEqual(shot.slice(16,20),[1000,0,125,125]);
   assert.equal(of(at(2037.6).flights,gale).length,1);
   assert.deepEqual(handles(of(at(2037.6).hits,gale)),[6473190]);
   assert.deepEqual(handles(of(at(2037.7).hits,gale)),[2064676,6473190]);
   assert.equal(of(at(2040.7).hits,gale).length,0);
   const last=casts[2].find(c=>c[0]===2168133);
   assert.equal(last[10]&6,6,'Scepter and Shard');
   assert.equal(of(at(2168.6).flights,plague).length,1);
   assert.equal(at(2169.067).plagues.get(2064676).remaining,4000);
   assert.equal(at(2173.1).plagues.size,0);
   assert.equal(at(2173.1).plagueLines.length,0,'expiry without another recipient');
   assert.ok(at(906.98).plagues.has(6473190),'primary still active after contagious ended');
   assert.ok(at(906.98).plagueLines.some(l=>l.source===6473190&&l.handle===14483819));
   const actual=wards.filter(r=>r[2]===i).map(r=>[r[4],r[0],r[1],r[5],r[6],r[9]]).sort((a,b)=>a[0]-b[0]);
   assert.deepEqual(actual,[[2247982,2037633,2077633,22714,19878,6473190],
    [11029025,2037700,2077700,22823,20008,2064676],[14241151,2037633,2077633,22614,19976,6473190],
    [16681164,2037700,2077700,22942,19997,2064676]]);
  }else if(id==='9165559999'){
   const z=wards.find(r=>r[4]===15157693);
   assert.deepEqual(z.slice(0,2),[274300,278867]);
   assert.ok(handles(at(278.866).plagueWards).includes(z[4]));
   assert.ok(!handles(at(278.867).plagueWards).includes(z[4]));
  }else{
   const atMs=ms=>at(ms/1000);
   assert.ok(of(at(2774.7).flights,plague).some(f=>f.targetHandle===4770041));
   assert.equal(atMs(2774933).plagues.get(4770041).remaining,4000);
   assert.equal(atMs(2778933).plagues.size,0);
   assert.deepEqual(handles(of(atMs(2774950).hits,plague)),[4770041]);
   assert.deepEqual(handles(atMs(2779210).plagueLines),[3211616,3278972,4457979,8832271,10551611,14567371]);
   assert.ok(atMs(2779210).plagueLines.every(l=>l.source===4770041));
   assert.equal(atMs(2779433).plagues.get(4457979).remaining,4000);
   assert.equal(atMs(2779700).plagues.get(10551611).remaining,4000);
   assert.equal(atMs(2779700).plagues.size,6);
   assert.equal(atMs(2783134).plagues.get(14567371).mode,2);
   assert.equal(atMs(2783134).plagues.get(4770041).mode,2);
   assert.ok(atMs(2783360).plagueLines.some(l=>l.source===3278972&&l.handle===4457979));
   assert.ok(atMs(2783920).plagueLines.some(l=>l.source===10551611&&l.handle===147844));
   assert.equal(atMs(2788500).plagueLines.length,0);
   assert.equal(run('statuses['+slot('meepo')+'].filter(s=>s.skill==="venomancer_noxious_plague"&&s.from<=2775&&s.end>2775).length'),0);
   for(const g of ['state','skill'])run('BattleIndex').select(index.p,g,'all');
   const before=plain([...atMs(2779760).plagues]);
   atMs(2788500);assert.deepEqual(plain([...atMs(2779760).plagues]),before);
   index.p.overrides['skill:'+plague]=false;assert.equal(atMs(2779760).plagues.size,0);
   assert.equal(atMs(2779210).plagueLines.length,0);
  }
  console.log({id,casts:casts.map(c=>c.length),upgraded:casts[2].filter(c=>c[10]&2).length,wards:wards.length,
   shard:wards.filter(r=>r[2]>=0).length,high,checks:checks.size,states:[0,1,2,3].map(k=>rows.filter(r=>r[2]===k).length),
   links:lines.size});
 }
}
module.exports={synthetic,audit,checkLegacy};

function runFromCli(){
 synthetic();
  if(process.argv[2]){audit(process.argv[2]);if(process.argv[3])checkLegacy(process.argv[3]);}
  else console.log('Venomancer projectile, summon, contagion, fog and legacy fixtures passed.');
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
