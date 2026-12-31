// node scripts/test-battle-night-stalker.cjs [directory-with-real-exports]
'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const N='night_stalker',F=N+'_crippling_fear',D=N+'_darkness',V=N+'_void',M=N+'_midnight_feast';
const aura='modifier_'+F+'_aura',silence='modifier_'+F,dark='modifier_'+D,stun='modifier_stunned',slow='modifier_'+V;
const area=(s,key)=>Array.from(s.areas).filter(z=>z.key===key);
const badge=(s,slot,detail)=>s.badges.get(slot)?.find(o=>o.detail===detail);
const hasStun=(s,slot)=>s.badges.get(slot)?.some(o=>o.rank===1);
const snapshot=s=>JSON.stringify({areas:s.areas,badges:[...s.badges],hits:s.hits,casts:s.casts});
function fixture(){
 const heroNames=[N,'muerta','rubick'],teams=[2,3,3],names=[F,D,V,M,aura,silence,dark,stun,slow];
 const row=(x,mask=15)=>[x,13000,100,100,100,100,1,mask,[],[]];
 names.push('modifier_black_king_bar_immune','item_black_king_bar');
 const casts=[],links=[],regions=[],events=[],hits=[];
 const ability=(t,k,target=-1,mask=15)=>{
  const r=[t,names.indexOf(k),0,target,mask,500,601,501+target,Math.round(t*.03),3,0,0,0,12000,13000,0,0,0,0,t,-1,0];
  casts.push(r);
  return casts.length-1;
 };
 const region=(t,end,cast,radius,bits,x=12000,mask=15)=>{
  regions.push([t,end,cast,777,x,13000,radius,end-t,mask,bits,t,[],[],0,t,-1,0,0,t]);
 };
 const modifier=(k,skill,target,t,end,nominal)=>{
  links.push([t,target,names.indexOf(k),0,700,links.length+5,500+target,500,names.indexOf(skill),end,nominal,601,15]);
 };
 region(1000,4000,ability(1000,F),425,13);
 modifier(silence,F,1,1000,1700,700);
 modifier(silence,F,1,3100,4500,1400);
 links.push([3600,1,names.indexOf('modifier_black_king_bar_immune'),1,700,43,501,501,names.indexOf('item_black_king_bar'),3900,300,603,15]);
 modifier(silence,F,2,3900,4030,130);
 ability(4500,V,1);
 events.push([135,4.5,'modifier_add',N,'muerta',slow,null,2,false,V,15,null,0]);
 region(5000,5275,ability(5000,V,2),400,2060,16000);
 hits.push([5000,names.indexOf(V),0,2,15,16000,13000,0]);
 modifier(stun,V,2,5000,5130,130);
 region(5400,5675,ability(5400,V,1),400,2060,15000,5);
 modifier(stun,V,1,5400,5534,134);
 ability(6200,M);
 ability(7000,D);
 modifier(dark,D,0,7000,7900,30000);
 return {id:'123',duration:10,mapBuild:'dota_v7053',heroNames,teams,events,
  frames:[[0,0,[row(12000),row(14000),row(16000)]],[60,2,[row(12300,5),row(14000),row(16000)]]],
  battle:{version:1,names,links,paths:[[],[],[]],life:[[0,1,7900,0,9000,1],[0,1],[0,1,5000,0]],
   moves:[],flights:[],globals:[],channels:[],regions,hits,casts,diagnostics:{nightStalkerEvidence:true}}};
}
function synthetic(){
 const replay=fixture(),{at,index}=load(replay),of=(s,slot=1)=>badge(s,slot,'night-silence'),ult=s=>badge(s,0,'night-darkness');
 assert.equal(area(at(.999),F).length,0);
 assert.equal(area(at(1),F)[0].radius,425);
 assert.ok(of(at(1)));assert.ok(!of(at(1.7)));
 assert.equal(area(at(3.5),F)[0].point[0],12300);
 assert.ok(of(at(3.1)),'actual re-silence');
 assert.ok(of(at(3.599)));assert.ok(!of(at(3.6)));assert.ok(!of(at(3.899)));assert.ok(of(at(3.9)));
 assert.equal(area(at(3.7),F).length,1,'a recipient immunity does not change the aura');
 assert.doesNotMatch(load(replay).run('seekTime=3.7;view="all";statusIcons(1)'),/伤残恐惧|沉默/);
 assert.ok(of(at(3.9),2),'another target has its own duration');
 assert.equal(area(at(4),F).length,0);
 assert.ok(of(at(4.01),2));assert.ok(!of(at(4.03),2));
 assert.ok(of(at(4.49)));assert.ok(!of(at(4.5)));
 assert.ok(!at(4.6).badges.get(1)?.some(o=>o.key===slow));
 assert.equal(area(at(4.51),V).length,0,'normal Void');
 assert.equal(area(at(5.01),V).length,1,'Shard footprint does not duplicate');
 assert.equal(area(at(5.01),V)[0].point[0],16000,'lethal primary target retains coordinate');
 assert.equal(at(5.01).hits.filter(h=>h.key===V).length,1);
 assert.ok(!hasStun(at(5.01),2),'no dead-target stun badge');
 assert.ok(hasStun(at(5.41),1));assert.ok(!hasStun(at(5.534),1));
 assert.ok(hasStun(at(5.41,'dire'),1));
 assert.equal(at(5.41,'dire').badges.get(1).find(o=>o.rank===1).skill,null,'no hidden Void source');
 assert.equal(area(at(5.41,'dire'),V).length,0);
 assert.equal(area(at(5.41,'rad'),V).length,1);
 assert.equal(at(6.21).casts.filter(c=>c.key===M).length,1);
 assert.ok(!at(6.21).casts.find(c=>c.key===M).aim);
 assert.equal(at(7).casts.filter(c=>c.key===M).length,0);
 assert.equal(ult(at(7)).remaining,'30.0');
 assert.equal(ult(at(7.8)).remaining,'29.2');
 assert.ok(!ult(at(6.999)));assert.ok(!ult(at(7.9)));assert.ok(!ult(at(9)));
 assert.ok(!ult(at(7.8,'dire')));
 assert.ok(!area(at(3.5,'dire'),F).length);
 assert.equal(at(3.5,'dire').badges.get(1)[0].key,null,'silenced player gets generic control if Night is hidden');
 assert.equal(at(3.5,'dire').badges.get(1)[0].rank,2);
 assert.ok(at(3.5,'rad').badges.get(1).some(o=>o.detail==='night-silence'));
 const before=snapshot(at(3.5));at(5.2);assert.equal(snapshot(at(3.5)),before);
 index.p.layers.areas=false;assert.equal(area(at(3.5),F).length,0);assert.ok(of(at(3.5)));
 index.p.layers.areas=true;
 index.p.overrides['state:'+silence]=false;assert.ok(!of(at(3.5)));assert.equal(area(at(3.5),F).length,1);
 delete index.p.overrides['state:'+silence];
 index.p.overrides['skill:'+F]=false;assert.ok(!of(at(3.5)));assert.equal(area(at(3.5),F).length,0);
 const old=fixture();old.battle.links=[];delete old.battle.diagnostics;
 old.battle.regions=[];old.events.push([210,7,'modifier_add',N,N,dark,null,30,true,D,15,null,0]);
 assert.equal(ult(load(old).at(7)).remaining,'30.0','legacy combat-log status remains available');
 // 9165679734 also contains a generic Spring channel without a terminal
 // outcome. It must not make the entire match unreadable.
 const legacyChannel=fixture(),battle=legacyChannel.battle,id=battle.casts.length;
 battle.casts.push(battle.casts[0].slice());battle.casts.at(-1)[1]=battle.names.length;
 battle.names.push('monkey_king_primal_spring');
 battle.channels.push([1000,1100,id,1750,6653377,0,0,0,35,0,0]);
 assert.doesNotThrow(()=>load(legacyChannel));
 battle.channels[0][9]=1;
 assert.throws(()=>load(legacyChannel),/channels/,'actual outcome must carry a valid proof time');
 console.log('PASS Night Stalker: verified transport, independent timers, fog, filters, rewind, legacy');
}
const immunityKeys=new Set(['modifier_black_king_bar_immune','modifier_item_black_king_bar_immune',
 'modifier_juggernaut_blade_fury','modifier_life_stealer_rage','modifier_lion_mana_drain_immunity']);
function exportedImmune(d,slot,ms){
 const b=d.battle,at=ms/1000,key=k=>k?.replace(/^npc_dota_hero_/,'');
 if(b.links.some(l=>l[1]===slot&&l[0]<=ms&&ms<l[9]&&immunityKeys.has(b.names[l[2]])))return true;
 let added=null;
 for(const e of d.events){
  if(e[1]>at)break;
  if(key(e[4])!==d.heroNames[slot]||!immunityKeys.has(e[5]))continue;
  if(e[2]==='modifier_add')added=e;
  if(e[2]==='modifier_remove'&&e[5]===added?.[5])added=null;
 }
 return !!added&&added[7]>0&&at<added[1]+added[7];
}
function real(d){
 const b=d.battle, m=load(d),actor=m.slot(N),key=r=>b.names[r?.[1]];
 assert.ok(actor>=0&&b.diagnostics?.nightStalkerEvidence);
 const casts=b.casts.filter(c=>c[2]===actor&&[V,F,D,M].includes(key(c)));
 const zones=b.regions.filter(r=>b.casts[r[2]]?.[2]===actor&&[V,F].includes(key(b.casts[r[2]])));
 const seen=new Set();
 for(const r of zones){
  const k=key(b.casts[r[2]]),ms=Math.max(r[0],b.casts[r[2]][0]),s=m.at(ms/1000);
  assert.ok(!seen.has(r[2]),'one exact region per cast');
  seen.add(r[2]);
  const z=area(s,k).find(z=>z.cast===r[2]);
  assert.ok(z,'rendered real region at '+ms);
  assert.equal(z.radius,r[6]);
  if(k===V){
   assert.equal(z.radius,400);assert.equal(z.impact,true);
   assert.deepEqual(Array.from(z.point),r.slice(4,6));
  }else{
   for(const ts of [ms,Math.floor((ms+r[1])/2),r[1]-1]){
    const p=m.index.hero(actor,ts,'all'),q=area(m.at(ts/1000),F).find(z=>z.cast===r[2]);
    if(p){assert.ok(q);assert.equal(JSON.stringify(q.point),JSON.stringify(p));}
   }
   assert.ok(!area(m.at(r[1]/1000),F).some(z=>z.cast===r[2]));
  }
 }
 const states=b.links.filter(l=>l[3]===actor&&[silence,dark,stun].includes(b.names[l[2]])&&[V,F,D].includes(b.names[l[8]]));
 for(const r of states){
  const [from,target,,source,,,,,skill,end]=r,k=b.names[skill],mod=b.names[r[2]];
  if(!(end>from)||source!==actor)continue;
  const matching=ms=>m.at(ms/1000).badges.get(target)?.find(o=>o.key===mod&&o.skill===k);
  for(const ms of [from,Math.floor((from+end-1)/2),end-1]){
   const immune=k===F&&exportedImmune(d,target,ms);
   if(immune)assert.ok(!matching(ms),'non-piercing Fear while immune at '+ms);
   else if(m.index.alive(target,ms))assert.ok(matching(ms),mod+' missing active state at '+ms);
  }
  for(const ms of [from-1,end]){
   if(!states.some(l=>l[1]===target&&l[2]===r[2]&&l[0]<=ms&&ms<l[9]))
    assert.ok(!matching(ms),mod+' appears outside actual linked interval at '+ms);
  }
 }
 if(d.id==='9165679734'){
  const muerta=m.slot('muerta'),spirit=m.slot('void_spirit');
  assert.ok(area(m.at(234.599),F).length);assert.ok(!area(m.at(234.6),F).length);
  assert.ok(badge(m.at(234.9),muerta,'night-silence'));assert.ok(!badge(m.at(235.067),muerta,'night-silence'));
  assert.ok(badge(m.at(1559.399),spirit,'night-silence'));assert.ok(!badge(m.at(1559.4),spirit,'night-silence'));
  assert.ok(badge(m.at(1559.6),spirit,'night-silence'));assert.ok(!badge(m.at(1560.333),spirit,'night-silence'));
 }
 if(d.id==='9166399977'){
  const marci=m.slot('marci'),isSilenced=ms=>badge(m.at(ms/1000),marci,'night-silence');
  assert.ok(isSilenced(1719399));assert.ok(!isSilenced(1719400));assert.ok(!isSilenced(1722866));
  assert.ok(!isSilenced(2150700));
  assert.ok(area(m.at(2150.7),F).length,'Fear radius continues during immunity');
 }
 if(d.id==='9169591966'){
  const furion=m.slot('furion');
  assert.ok(badge(m.at(2186.966),furion,'night-silence'));
  assert.ok(exportedImmune(d,furion,2187200),'combat log confirms BKB survives until match ends without a bounded link');
  assert.ok(!badge(m.at(2187.2),furion,'night-silence'));
 }
 const statistics=Object.fromEntries([V,F,D,M].map(k=>[k,casts.filter(c=>key(c)===k).length]));
 console.log(JSON.stringify({id:d.id,casts:statistics,fear:zones.filter(r=>key(b.casts[r[2]])===F).length,shard:zones.filter(r=>key(b.casts[r[2]])===V).length,
  silence:states.filter(l=>b.names[l[2]]===silence).length,darkness:states.filter(l=>b.names[l[2]]===dark).length,stun:states.filter(l=>b.names[l[2]]===stun).length}));
}
synthetic();
if(process.argv[2])for(const file of fs.readdirSync(process.argv[2]))if(/^\d+\.json$/.test(file))
 real(JSON.parse(fs.readFileSync(path.join(process.argv[2],file),'utf8')));
