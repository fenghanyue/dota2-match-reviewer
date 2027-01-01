// node scripts/test-battle-largo.cjs [exports-directory [match IDs...]]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const lick='largo_catchy_lick',frog='largo_frogstomp',croak='largo_croak_of_genius',music='largo_amphibian_rhapsody';
const blue='largo_song_double_time',green='largo_song_good_vibrations',red='largo_song_fight_song';
const songs=[blue,green,red],aura='modifier_'+music+'_self',rune='dota_item_rune',stun='modifier_stunned';
const stomps=s=>s.areas.filter(z=>z.key===frog);
const stunned=(s,j)=>s.badges.get(j)?.some(m=>m.key===stun&&m.skill===frog)??false;
const playing=(s,j)=>s.skillTimers.has(j+':'+music);
const colors=(s,j)=>s.songs.find(b=>b.actor===j)?.keys??[];
function switches({index,at,run},t,key,check){
 for(const mode of ['default','all','none']){
  run("BattleIndex.select(battle.p,'skill','"+mode+"')");
  if(mode==='none')index.p.overrides['skill:'+key]=true;
  assert.ok(check(at(t)),key+' '+t+' '+mode);
  index.p.overrides['skill:'+key]=false;
  assert.ok(!check(at(t)),key+' off '+t);
  delete index.p.overrides['skill:'+key];
 }
 run("BattleIndex.select(battle.p,'skill','default')");
}
function synthetic(){
 const hp=(x,mask)=>[x,15000,100,100,100,100,1,mask,[],[]];
 const names=[lick,frog,music,blue,green,red,aura,rune,stun],id=k=>names.indexOf(k);
 const b={version:1,names,casts:[],paths:[[],[],[]],life:[[0,1,8000,0],[0,1],[0,1]],
  moves:[],flights:[],globals:[],channels:[],regions:[],hits:[],links:[]};
 const d={id:'123',mapBuild:'dota_v7057',duration:12,heroNames:['largo','lion','axe'],teams:[2,3,2],events:[],battle:b,
  frames:[[1,0,[hp(10000,15),hp(10600,15),hp(10050,15)]],[50,1.2,[hp(10000,15),hp(10600,10),hp(10050,15)]],
   [70,1.4,[hp(10000,15),hp(10600,15),hp(10050,15)]]]};
 function cast(at,k,target=-1,handle=0,order=8,flag=0,vis=15){
  return b.casts.push([at,id(k),0,target,vis,500,600+id(k),handle,at,4,flag,order,0,10000,15000,at])-1;
 }
 function tongue(t,target,handle,tracks,stop=1500){
  const c=cast(t,lick,target,handle,target<0?26:6);
  const r=[t,t+stop,c,handle,10000,15000,0,2000,15,11,t,tracks,[],3,t,57,10600,15000,t,-1,0,0,t,t+300,-1];
  if(target<0)r.push(id(rune),1);
  b.regions.push(r);
 }
 tongue(1000,1,501,[1000,10600,15000,15,1150,10500,15000,15,1200,10450,15000,10]);
 tongue(2000,-1,571,[2000,10600,15000,15,2100,10400,15000,15,2200,10200,15000,5],330);
 // A kill can give the same regeneration buff. No attributed removal.
 d.events.push([1000,1,'modifier_add','largo','largo','modifier_largo_catchy_lick_buff',0,8,null,lick,15,null]);
 function zone(start,count,gap){
  const c=cast(start,frog),waves=[];
  for(let i=0;i<count;i++)waves.push(start+500+i*gap,10600,15000,385);
  b.regions.push([start,waves.at(-4)+100,c,800+c,10600,15000,385,0,15,143,start+500,[],waves,0,start,90+c]);
 }
 zone(3000,14,500);zone(3100,7,1000);
 for(const [j,end] of [[1,3533],[2,3500]])b.links.push([3500,j,id(stun),0,0,800+j,500+j,500,id(frog),end,100,601,15]);
 cast(5000,music,-1,0,8,8);
 d.events.push([5000,5,'modifier_add','largo','largo',aura,0,-1,null,music,15,null]);
 function ring(t,key,vis=15){
  const c=cast(t,key,-1,0,8,2,vis);
  b.regions.push([t,t,c,500,10000,15000,838,0,vis,2062,t,[],[],1,t,0]);
 }
 ring(5200,blue);ring(5200,blue);ring(5200,red);cast(6200,blue);ring(7200,green,5);
 const m=load(d),{at}=m;
 assert.equal(at(1.15,'rad').licks[0].stage,'out');
 assert.equal(at(1.2,'rad').licks.length,0);
 assert.equal(at(1.3,'dire').licks[0].stage,'contact');
 assert.equal(at(1.5).licks[0].stage,'back');
 assert.equal(at(1.15).purges.size,0);
 assert.equal(at(1.7).licks.length,0);
 assert.equal(at(2.15).runes.get(571).point[0],10400);
 assert.equal(at(2.25,'dire').runes.size,0);
 assert.equal(at(2.25,'rad').runes.get(571).point[0],10200);
 assert.equal(at(2.33).runes.size,0);
 assert.equal(at(2.15).runes.size,1);
 assert.equal(stomps(at(3.2)).length,2);
 assert.ok(stomps(at(3.2)).every(z=>z.warning&&!z.stomping));
 assert.equal(stomps(at(3.5)).filter(z=>z.stomping).length,1);
 assert.ok(stunned(at(3.5),1)&&!stunned(at(3.533),1)&&!stunned(at(3.5),2));
 assert.equal(stomps(at(3.61)).filter(z=>z.stomping).length,2);
 assert.equal(stomps(at(3.85)).filter(z=>z.stomping).length,0);
 assert.equal(stomps(at(4)).filter(z=>z.stomping).length,1);
 assert.equal(stomps(at(10)).filter(z=>z.stomping).length,1);
 assert.equal(stomps(at(10.1)).length,0);
 assert.equal(at(5.25).songs.length,1);
 assert.equal(at(5.25).songs[0].radius,838);
 assert.deepEqual([...colors(at(5.25),0)],[blue,red]);
 assert.ok(playing(at(6.3),0)&&!at(6.3).songs.length);
 assert.ok(!at(7.25,'dire').songs.length&&at(7.25,'rad').songs.length);
 assert.ok(!playing(at(8),0));
 switches(m,5.25,blue,s=>colors(s,0).includes(blue));
 switches(m,3.5,frog,s=>stunned(s,1));
 switches(m,2.15,lick,s=>s.runes.has(571));
 // Map the network enum to the existing rune artwork. A missing symbol
 // uses a neutral rune silhouette, including future unknown types.
 for(const [type,kind] of [[0,'doubledamage'],[1,'haste'],[3,'invis'],[4,'regen'],[6,'arcane'],[9,'shield'],[-1,'unknown'],[255,'unknown']]){
  const regions=b.regions.map(r=>r[3]===571?[...r.slice(0,26),type]:r);
  const scene=load({...d,battle:{...b,regions}}).at(2.15);
  assert.equal(scene.runes.get(571).kind,'modifier_rune_'+kind);
 }
 // Old exports have no tongue, color or footfall evidence.
 const old=load({...d,battle:{...b,regions:b.regions.filter(r=>r[3]===802).map(r=>[...r.slice(0,12),[],...r.slice(13)])}});
 assert.ok(!old.at(1.1).licks.length&&!old.at(5.25).songs.length&&!stomps(old.at(4))[0].stomping);
}
module.exports={synthetic};

function runFromCli(){
 synthetic();
 const expected={
  // Licks, confirmed endpoints, knockbacks, dispels, areas, impacts, stun links,
  // activations, deactivations, blue, green, red, confirmed rings, beats, duets.
  '9168999782':[70,70,52,18,45,294,129,58,53,171,91,0,261,261,0],
  '9169723650':[53,52,37,11,68,444,79,38,35,152,115,44,309,284,25],
  '9169799958':[59,59,44,20,45,289,100,81,77,134,336,37,495,495,0]
 };
 // Compare visible effects with release and playhead masks. The ordinary
 // lane/neutral layer is public, but never grants sight to a tongue endpoint.
 function vision(d,{at,index},j,regions){
  const b=d.battle;
  let checked=0;
  for(const r of regions){
   const c=b.casts[r[2]],k=b.names[c[1]],start=r[0],track=r[11];
   const times=k===lick?[20,120,210,310,430,570,730]:songs.includes(k)?[1,340]:k===frog?[110,530,1600]:[];
   const seen=s=>k===lick?s.licks.some(l=>l.cast===r[2]):k===frog?s.areas.some(z=>z.cast===r[2]):
    s.songs.some(v=>v.from===start&&v.actor===j&&v.keys.includes(k));
   for(const dt of times){
    const t=start+dt;
    if(!seen(at(t/1000)))continue;
    let mask=r[8];
    for(let i=0;i<track.length&&track[i]<=t;i+=4)mask=track[i+3];
    for(const side of ['rad','dire']){
     const team=side==='rad'?2:3,bits=side==='rad'?5:10;
     const known=a=>index.known(a,start,side)&&index.known(a,t,side);
     const visible=n=>(n&bits)===bits;
     const source=d.teams[j]===team||visible(c[4])&&known(j);
     const endpoint=d.teams[k===lick?c[3]:j]===team||visible(r[8])&&visible(mask);
     const target=k!==lick||c[3]<0||known(c[3]);
     if(!source||!endpoint||!target)assert.ok(!seen(at(t/1000,side)),d.id+' '+side+' '+k+' '+t);
     checked++;
    }
   }
  }
  return checked;
 }
 function check(d){
  const b=d.battle,m=load(d),{at,slot,index}=m,j=slot('largo'),id=String(d.id);
  const key=c=>b.names[c[1]],ref=r=>key(b.casts[r[2]]);
  const casts=k=>b.casts.filter(c=>c[2]===j&&key(c)===k);
  const regions=b.regions.filter(r=>b.casts[r[2]][2]===j),tongues=regions.filter(r=>ref(r)===lick);
  const checked=vision(d,m,j,regions);
  assert.equal(checked,{'9168999782':2042,'9169723650':2172,'9169799958':2786,'9165935939':2224}[id]);
  if(id==='9165935939'){
   const r=tongues.find(r=>b.names[r[25]]===rune),c=b.casts[r[2]];
   assert.deepEqual([c[11],c[15],c[8],c[7],r[3],r[26]],[26,53932,53938,9947449,9947449,1]);
   const i=r[2],test=(cast,areas)=>require('./mechanics.cjs')
    .begin({b,run:()=>[],cells:{[i]:{areas}}}).targetEvidence(i,cast);
   assert.deepEqual([i,c[16],c[3],c[17],c[18]],[1943,2,-1,17596,15142]);
   assert.ok(test(c,[r]));
   // The same entity index with a different serial is not the same rune.
   for(const bad of [{1:b.names.indexOf(frog)},{3:j},{5:0},{6:0},{7:c[7]+16384},
    {11:6},{15:c[8]+1},{15:c[8]-91},{16:3},{17:c[17]+1},{18:c[18]-1}]){
    assert.equal(test({...c,...bad},[r]),false);
   }
   for(const bad of [{0:r[0]+1},{1:r[0]},{2:i+1},{3:r[3]+16384},{9:1},{11:[]},{25:c[1]},{26:-1}]){
    assert.equal(test(c,[{...r,...bad}]),false);
   }
   assert.equal(test(c,[]),false);
   assert.equal(test(c,[r,r]),false);
   assert.equal(r[0],1082800);
   assert.equal(r[1],1083133);
   const pos=t=>at(t).runes.get(r[3])?.point.join(',');
   assert.equal(pos(1082.799),undefined);
   assert.equal(pos(1082.82),'17596,15142');
   assert.equal(pos(1083.02),'17791,14985');
   assert.equal(pos(1083.1),'17856,14933');
   assert.equal(pos(1083.133),undefined);
   assert.equal(pos(1082.82),'17596,15142');
   for(const side of ['rad','dire']){
    assert.equal(at(1082.82,side).runes.size,0);
    assert.equal(at(1082.82,side).licks.length,0);
   }
   assert.ok(d.events.some(e=>e[0]===53948&&e[2]==='modifier_add'&&e[4]==='largo'&&e[5]==='modifier_rune_haste'));
   console.log('PASS',id,'rune',r[3],r[0],r[1],r[11].length/4,'samples');
   return;
  }
  const zones=regions.filter(r=>ref(r)===frog),waves=zones.flatMap(r=>r[12].filter((_,i)=>i%4===0));
  const controls=b.links.filter(l=>l[3]===j&&b.names[l[8]]===frog&&b.names[l[2]]===stun);
  const purges=d.events.filter(e=>e[2]==='modifier_remove'&&(e[12]&1)&&e[13]===lick&&
   casts(lick).some(c=>c[8]===e[0]&&c[3]===slot(e[4])));
  const rings=regions.filter(r=>songs.includes(ref(r))),beats=new Map();
  for(const r of rings){
   if(!beats.has(r[0]))beats.set(r[0],[]);
   beats.get(r[0]).push(ref(r));
  }
  const totals=[casts(lick).length,tongues.length,tongues.filter(r=>r[15]>0).length,
   new Set(purges.map(e=>e[0]+':'+e[4])).size,zones.length,waves.length,controls.length,
   ...[8,16].map(flag=>casts(music).filter(c=>(c[10]&24)===flag).length),...songs.map(k=>casts(k).length),
   rings.length,beats.size,[...beats.values()].filter(keys=>keys.length===2).length];
  assert.deepEqual(totals,expected[id],id);
  assert.ok(zones.every(r=>r[6]===350&&r[12].length===(3+b.casts[r[2]][9])*4));
  assert.ok(controls.every(l=>l[9]>l[0]&&waves.some(w=>Math.abs(w-l[0])<=70)));
  assert.equal(waves.filter(t=>!controls.some(l=>Math.abs(l[0]-t)<=70)).length,
   {'9168999782':179,'9169723650':379,'9169799958':196}[id]);
  assert.ok(tongues.every(r=>r[3]===b.casts[r[2]][7]&&r[7]===2000));
  let draw=0;
  for(const [start,keys] of beats){
   const scene=at(start/1000),seen=scene.songs.filter(s=>s.actor===j&&s.from===start);
   assert.equal(seen.length,1,'missing or duplicate beat '+id+' '+start);
   assert.deepEqual([...seen[0].keys].sort(),keys.sort());
   assert.equal(seen[0].radius,800);
   assert.ok(!scene.hits.some(h=>songs.includes(h.key)));
   draw+=seen.length;
  }
  for(const k of songs)for(const c of casts(k))if(!beats.has(c[0]))
   assert.ok(!at(c[0]/1000).songs.some(r=>r.actor===j&&r.from===c[0]));
  if(id==='9168999782'){
   switches(m,38.47,lick,s=>s.licks.some(u=>u.stage==='self')&&s.purges.has(j));
   switches(m,739.6,frog,s=>stomps(s).some(z=>z.stomping)&&stunned(s,slot('ringmaster')));
   switches(m,747.65,music,s=>playing(s,j));
   switches(m,747.96,blue,s=>colors(s,j).includes(blue));
   switches(m,867.44,green,s=>colors(s,j).includes(green));
   assert.ok(colors(at(867.44,'rad'),j).includes(green));
   assert.ok(!colors(at(867.44,'dire'),j).length&&!playing(at(867.44,'dire'),j));
   const enemy=at(75.46).licks[0],ally=at(408.47).licks[0];
   assert.equal(enemy.target,slot('morphling'));
   assert.ok(!enemy.ally&&enemy.stage==='out'&&enemy.trail.length>=2);
   assert.equal(at(75.65).licks[0].stage,'contact');
   assert.equal(at(75.82).licks[0].stage,'back');
   assert.equal(at(76.12).licks.length,0);
   assert.ok(ally.ally&&ally.target===slot('bristleback')&&at(408.47).purges.has(ally.target));
   assert.ok(stomps(at(739.4)).some(z=>z.warning&&!z.stomping));
   for(let n=0;n<6;n++){
    const t=(739567+n*1000)/1000;
    assert.equal(stomps(at(t)).filter(z=>z.stomping).length,1);
    assert.ok(stunned(at(t),slot('ringmaster')));
   }
   assert.ok(!stunned(at(739.667),slot('ringmaster')));
   assert.ok(!stunned(at(1561.633),slot('dawnbreaker')));
   assert.ok(stunned(at(1813.367),slot('slark'))&&!stunned(at(1813.4),slot('slark')));
   assert.ok(playing(at(752.65),j)&&!at(752.65).songs.length&&!playing(at(752.833),j));
   assert.equal(d.events.filter(e=>e[2]==='modifier_add'&&e[1]===1198.233&&e[9]===croak).length,2);
   assert.ok(![...at(1198.32).badges.values()].flat().some(v=>v.skill===croak));
  }else if(id==='9169723650'){
   assert.equal(at(259.99).licks[0].handle,1705690);
   assert.equal(at(259.99).licks[0].trail.length,0);
   assert.ok(at(822.48).licks[0].trail.length>1);
   for(const t of [822.48,1622.538]){
    assert.equal(at(t,'rad').licks.length,0);
    assert.equal(at(t,'dire').licks.length,1);
   }
   assert.equal(at(1622.538).licks[0].trail.length,0);
   assert.equal(at(1637.2).licks.length,0);
   switches(m,1844.18,red,s=>colors(s,j).includes(red));
   for(const [t,k] of [[1845.25,green],[1846.25,green],[1847.25,blue]]){
    assert.deepEqual([...colors(at(t),j)].sort(),[red,k].sort());
    index.p.overrides['skill:'+red]=false;
    assert.deepEqual([...colors(at(t),j)],[k]);
    delete index.p.overrides['skill:'+red];
   }
  }
  console.log('PASS',id,totals.join('/'),'rendered beats',draw);
 }
 if(process.argv[2]){
  const dir=process.argv[2],ids=process.argv.slice(3);
  if(!ids.length){
   ids.push(...Object.keys(expected));
   if(fs.existsSync(path.join(dir,'9165935939.json')))ids.push('9165935939');
  }
  for(const id of ids)check(JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))));
 }
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
