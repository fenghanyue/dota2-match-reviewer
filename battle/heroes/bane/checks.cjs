'use strict';
// node scripts/test-battle-bane.cjs [directory of new exports] [directory of old exports]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const sleep='bane_nightmare',grip='bane_fiends_grip',shield='modifier_'+sleep+'_invulnerable';
const marks=(s,type)=>Array.from(s.baneStates.values()).filter(m=>m.type===type);
const mark=(s,type)=>marks(s,type)[0];
const snapshot=s=>JSON.stringify([[...s.baneStates],s.baneWakes,s.baneTransfers,s.grips,s.channels.filter(c=>c.key===grip)]);
const plain=v=>JSON.parse(JSON.stringify(v));

function fixture(){
 const heroNames=['bane','axe','lina'],teams=[2,3,2],names=[sleep,grip,sleep+'_end'];
 const cast=(t,k,order=6)=>[t,k,0,1,15,10,40+k,11,t/10,1,k===1?2:0,order,0,12000,13000,t/10-1,3,13500,13000,t];
 const point=(t,j,mask=15,source=10,emitter=15,x=13500)=>[t,x,13000,mask,12000+source,13000,emitter];
 const row=(from,end,id,kind,target,source,duration,old=0)=>
  [from,end,id,kind,target,target+10,source,kind===3?source+40:40+id,from+source,duration,
   kind===0?14000:0,kind===0?13000:0,old,point(from,target,15,source)];
 const sleepRow=row(500,1200,0,0,1,10,4000);
 sleepRow[13].push(...point(560,1,15,10,15,13507),...point(620,1,15,10,15,13513));
 const hiddenCopy=row(2230,3200,1,3,1,21,5500);
 hiddenCopy[13].push(...point(2500,1,14,21,13),...point(2800,1,15,21,15));
 const frames=mask=>heroNames.map((_,i)=>[12000+i*1500,13000,100,100,20,100,1,i===1?mask:15,[],[]]);
 return {id:9000000000,duration:5,mapBuild:'dota_v7055',heroNames,teams,
  frames:[[0,0,frames(15)],[75,2.5,frames(14)],[84,2.8,frames(15)]],
  events:[[57,1.9,'damage','axe','lina','axe_battle_hunger',92]],
  battle:{version:1,names,casts:[cast(500,0),cast(2200,1),cast(1900,2,8)],
   paths:heroNames.map(()=>[]),life:heroNames.map(()=>[0,1]),regions:[],flights:[],moves:[],links:[],globals:[],hits:[],
   actions:[[50,0,0,10,40,1,-1,1,0]],channels:[[2200,2600,1,5000,41,0,0]],
   baneStates:[sleepRow,row(500,850,0,1,1,10,1000),row(1200,1900,0,0,2,10,3900,11),
    row(1200,1600,0,1,2,10,880),row(2200,2600,1,2,1,10,4800),row(2230,2480,1,3,1,20,5300),hiddenCopy]}};
}
function synthetic(){
 const d=fixture(),{at,index,run}=load(d);
 assert.equal(at(.05).actions[0].type,1);
 assert.equal(at(.05,'dire').actions.length,0);
 assert.equal(at(.05).baneStates.size,0,'a mode change does not apply Nightmare');
 assert.deepEqual(plain(mark(at(.63),'sleep').direction),[1,0]);
 assert.equal(mark(at(.85),'shield'),undefined);
 assert.equal(mark(at(1.199),'sleep').target,1);
 assert.equal(mark(at(1.2),'sleep').role,'友军');
 assert.equal(mark(at(1.2),'shield').remaining,880);
 assert.equal(at(1.2).baneTransfers[0].old,1);
 assert.equal(at(1.7).baneTransfers.length,0);
 assert.equal(at(1.9).baneWakes[0].reason,'受伤醒来','a toggle log is not an explicit end');
 const s=at(2.23);
 assert.equal(s.grips.length,3);
 assert.equal(new Set(s.grips.map(q=>q.origin[0])).size,3);
 assert.equal(s.channels[0].normal,5000);
 assert.equal(marks(s,'grip').length,1);
 assert.equal(mark(s,'grip').remaining,5500,'use only the longest active deadline');
 assert.equal(at(2.48).grips.length,2);
 assert.ok(at(2.51,'rad').grips.every(q=>!q.point),'hidden victim');
 assert.equal(at(2.51,'rad').baneStates.size,0);
 assert.ok(!at(2.51,'dire').grips.some(q=>q.copy),'hidden illusion');
 assert.equal(mark(at(2.51,'dire'),'grip').target,1);
 assert.equal(at(2.61).grips[0].source,21);
 assert.equal(at(2.8,'rad').grips[0].source,21);
 assert.equal(at(3.2).grips.length,0);
 assert.equal(at(3.2).baneStates.size,0);
 assert.equal(run('seekTime=2.24;(statusIcons(1).match(/class="statusTimer"/g)||[]).length'),1);
 assert.match(run('seekTime=2.9;statusIcons(1)'),/魔爪/);
 assert.equal(snapshot(at(2.23)),snapshot(s));
 index.p.overrides['state:'+shield]=false;
 assert.equal(at(.61).baneStates.size,1);
 index.p.overrides['skill:'+sleep]=false;
 assert.equal(at(1.21).baneStates.size+at(1.21).baneTransfers.length,0);
 index.p.overrides['skill:'+grip]=false;
 assert.equal(at(2.31).grips.length+at(2.31).channels.length+at(2.31).baneStates.size,0);
 run('for(const g of ["skill","state"])BattleIndex.select(battle.p,g,"all")');
 assert.equal(at(2.31).grips.length,3);
 index.p.layers.states=false;
 assert.equal(at(2.31).grips.length+at(2.31).channels.length+at(2.31).baneStates.size,0);
 const change=f=>{const a=fixture();f(a.battle.baneStates,a.battle,a);return load(a)};
 assert.equal(change(rows=>{rows[2][4]=0;rows[2][5]=10}).at(1.25).baneTransfers.length,0,'own attack cannot transfer to caster');
 assert.equal(change(rows=>rows[0][13][3]=0).at(.65,'rad').baneStates.has('11:sleep'),false,'unknown vision mask');
 assert.equal(change((_,b)=>b.life[0].push(2380,0)).at(2.4).grips.length,2,'copies continue after main channel ends');
 assert.equal(change(rows=>rows[4][1]=2300).at(2.4).channels[0].bar,true,'channel independent of removed target control');
 assert.equal(change(rows=>rows[2][12]=0).at(1.25).baneTransfers.length,0,'no attack proof');
 assert.equal(change(rows=>rows[0][13][3]=14).at(1.25,'rad').baneTransfers.length,0,'hidden old target');
 assert.equal(change(rows=>rows[0][10]=rows[0][11]=0).at(.63).baneStates.get('11:sleep').direction,null);
 assert.equal(change(rows=>rows[0][13][8]+=50).at(.63).baneStates.get('11:sleep').direction,null,'slide');
 assert.equal(change((_,b)=>b.moves.push([540,630,0,1,10000,10000,10400,10000,15])).at(.63).baneStates.get('11:sleep').direction,null);
 assert.equal(change((_,b,a)=>a.events.unshift([16,.54,'modifier_add','bane','axe','modifier_knockback',1,1,false,grip,15,null,16]))
  .at(.63).baneStates.get('11:sleep').direction,null);
 assert.equal(change((_,b)=>b.casts[2][11]=9).at(1.9).baneWakes[0].reason,'主动解除');
 assert.equal(change((_,b,a)=>a.events.push([57,1.9,'modifier_remove','bane','lina','modifier_'+sleep,1,4,null,sleep,15,null,1])).at(1.9).baneWakes[0].reason,'驱散');
 assert.equal(change((_,b,a)=>{b.life[2].push(1900,0);a.events.push([57,1.9,'death','axe','lina'])}).at(1.9).baneWakes[0].reason,'阵亡');
 assert.equal(change(rows=>rows[2][9]=700).at(1.9).baneWakes[0].reason,'醒来');
 for(const edit of [r=>r[0][13][3]=17,r=>r[1][2]=1,r=>r[5][6]=10,r=>r[2][12]=12,r=>r[0][13].push(0)])
  assert.throws(()=>change(edit),/baneStates/);
 delete d.battle.baneStates;
 d.events=[[15,.5,'modifier_add','bane','axe','modifier_'+sleep,1,1,false,sleep,15,null]];
 const old=load(d);
 assert.match(old.run('seekTime=.61;statusIcons(1)'),/噩梦/);
 assert.equal(old.at(2.3).grips.length+old.at(.8).baneStates.size,0);
}


function audit(dir,id){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle,R=b.baneStates;
 const {at,run,index}=load(d);
 const first=id==='9166249957',counts=[0,0,0,0],times=new Set(),serials=new Set();
 const key=c=>b.names[c[1]],events=(ms,type)=>marks(at(ms/1000),type);
 for(const r of R){
  counts[r[3]]++;
  assert(!serials.has(r[8]));serials.add(r[8]);
  [r[0]-1,r[0],r[0]+1,r[0]+315,r[1]-1,r[1]].forEach(t=>times.add(t));
  const a=r[13];
  for(let i=7;i<a.length;i+=7)if(a[i+3]!==a[i-4]||a[i+6]!==a[i-1]){
   times.add(a[i]-1);times.add(a[i]);
  }
  if(r[12]){
   const old=R.find(q=>q[2]===r[2]&&q[3]===0&&q[5]===r[12]&&q[1]===r[0]);
   assert.ok(old&&old[7]===r[7]&&old[6]===r[6]&&old[6]!==r[5]);
   assert.equal(at(r[0]/1000).baneTransfers[0].old,old[4]);
   assert(!events(r[0],'sleep').some(m=>m.unit===old[5]));
  }
 }
 assert.deepEqual(counts,first?[16,16,25,36]:[20,20,7,2]);
 assert.equal(R.filter(r=>r[12]).length,2);
 assert.equal(b.actions.filter(r=>key(r)===sleep).length,first?10:31);
 if(first){
  for(const [ms,total] of [[3610099,0],[3610100,1],[3610166,1],[3610167,3],[3610766,3],[3610767,2],
   [3612299,2],[3612300,1],[3616166,1],[3616167,0]]){
   const s=at(ms/1000);
   assert.equal(s.grips.length,total,ms+' emitters');
   assert.equal(new Set(s.grips.map(q=>q.source)).size,total);
   assert.equal(marks(s,'grip').length,total?1:0);
   if(total)assert.equal(mark(s,'grip').target,9);
  }
  assert.equal(mark(at(3610.167),'grip').remaining,5980);
  assert.equal(mark(at(3612.3),'grip').remaining,3847);
  assert.match(run('seekTime=3613.4;statusIcons(9)'),/魔爪/);
  assert.doesNotMatch(run('seekTime=3616.167;statusIcons(9)'),/魔爪/);
  for(const [ms,target,protectedNow] of [[3928734,8,true],[3929966,8,true],[3929967,8,false],[3932999,8,false],
   [3933000,2,true],[3933999,2,true],[3934000,2,false],[3935233,2,false],[4056467,0,true],[4057467,0,false],[4062466,0,false]]){
   const s=at(ms/1000);assert.equal(mark(s,'sleep').target,target);
   assert.equal(!!mark(s,'shield'),protectedNow,ms+' invulnerability');
  }
  assert.equal(mark(at(3928.734),'shield').remaining,1200);
  assert.equal(mark(at(3933),'shield').remaining,1000);
  assert.ok(d.events.some(e=>e[1]===3100.167&&e[2]==='damage'&&e[3]==='bane'&&e[4]==='slardar'&&!e[5]));
  assert.equal(mark(at(3100.21),'sleep').target,8,'caster attack keeps the original sleeper');
  assert.equal(at(3100.21).baneTransfers.length,0);
  assert.ok(mark(at(3123.5),'sleep').direction,'vector and target orders spanning two ticks');
  assert.ok(mark(at(3932.94),'sleep').direction[0]<-.9);
  assert.ok(mark(at(3934.16),'sleep').direction[0]<-.9,'a prior zero-duration push must not cancel a later walk');
  assert.equal(at(3935.234).baneWakes[0].reason,'受伤醒来');
  assert.equal(mark(at(4056.8),'sleep').role,'友军');
  assert.ok(mark(at(4057.61),'sleep').direction[0]<-.9);
  assert.equal(at(4062.467).baneWakes[0].reason,'醒来');
  assert.equal(at(2405.617).baneTransfers.length,0);
  assert.equal(marks(at(2405.617),'sleep').length,2);
  const actors=R.filter(r=>r[3]===0&&r[0]<=2405617&&r[1]>2405617).map(r=>d.heroNames[b.casts[r[2]][2]]).sort();
  assert.deepEqual(actors,['bane','rubick']);
  assert.equal(at(2408.667).baneWakes[0].reason,'主动解除');
  assert.equal(at(4619.3).grips.length,0,'cast without channel or target modifier');
 }else{
  assert.equal(mark(at(781.345),'sleep').role,'自救');
  assert.equal(at(781.467).baneWakes[0].reason,'主动解除');
  assert.equal(mark(at(936.7),'sleep').direction,null);
  assert.equal(at(859.5).baneTransfers[0].target,3);
 }
 // Compare both teams against native masks at every status and vision edge.
 // Full-map replay from a reverse seek must reconstruct the same emitters.
 const seen=(m,side)=>side==='all'||(m&(side==='rad'?5:10))===(side==='rad'?5:10);
 const own=(j,side)=>j>=0&&d.teams[j]===(side==='rad'?2:3);
 const expected=new Map();
 for(const t of times)for(const side of ['all','rad','dire']){
  const s=at(t/1000,side);
  if(side==='all')expected.set(t,snapshot(s));
  for(const m of s.baneStates.values()){
   const r=R.find(r=>r[5]===m.unit&&r[0]<=t&&t<r[1]&&['sleep','shield','grip','grip'][r[3]]===m.type&&r[0]+r[9]-t<=m.remaining);
   assert(r,'orphan control at '+t);
   if(!own(r[4],side)){
    const a=r[13];let i=0;while(i+7<a.length&&a[i+7]<=t)i+=7;
    assert(seen(a[3],side)&&seen(a[i+3],side));
    if(r[4]>=0)assert(index.known(r[4],t,side)&&index.known(r[4],r[0],side));
   }
  }
  for(const q of s.grips){
   const r=R.find(r=>r[6]===q.source&&r[0]<=t&&t<r[1]&&r[3]===(q.copy?3:2));
   assert.ok(r);const c=b.casts[r[2]],a=r[13];let i=0;
   while(i+7<a.length&&a[i+7]<=t)i+=7;
   if(!own(c[2],side))assert(seen(a[6],side)&&seen(a[i+6],side)&&seen(c[4],side));
   if(q.copy)assert.deepEqual(plain(q.origin),a.slice(i+4,i+6));
   if(q.point)assert(marks(s,'grip').some(m=>m.unit===r[5]));
  }
  for(const q of s.baneTransfers)assert(index.known(q.old,t,side)&&index.known(q.target,t,side));
 }
 for(const [t,s] of [...expected].reverse())assert.equal(snapshot(at(t/1000)),s);
 run('for(const g of ["skill","state"])BattleIndex.select(battle.p,g,"all")');
 if(first)assert.equal(at(3610.45).grips.length,3);
 index.p.overrides['skill:'+grip]=false;
 if(first)assert.equal(at(3610.45).grips.length,0);
 index.p.overrides['skill:'+sleep]=false;
 assert.equal(at(first?3933.17:781.3).baneStates.size,0);
 console.log('PASS',id,'states',counts,'views',times.size*3,'rewinds',times.size,'bytes',JSON.stringify(R).length);
}
module.exports={synthetic,audit};

function runFromCli(){
 synthetic();
  console.log('PASS Bane synthetic, controls, motion, filters, fog, interrupted channels and legacy replay');
  for(const id of ['9166249957','9166799954']){
   if(process.argv[2])audit(process.argv[2],id);
   if(process.argv[3]){
    const old=JSON.parse(fs.readFileSync(path.join(process.argv[3],id+'.json')));
    assert.equal(old.battle.baneStates,undefined);
    const {at}=load(old);
    assert.equal(at(id==='9166249957'?3610.45:781.3).grips.length,0);
    console.log('PASS legacy',id);
   }
  }
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
