// node scripts/test-battle-marci-enchantress-enigma.cjs [exports-directory [match IDs...]]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('./test-battle.cjs');
const dispose='marci_grapple',rebound='marci_companion_run',guard='marci_bodyguard',unleash='marci_unleash',
 enchant='enchantress_enchant',hop='enchantress_bunny_hop',friends='enchantress_little_friends',impetus='enchantress_impetus',
 malefice='enigma_malefice',pulse='enigma_midnight_pulse',hole='enigma_black_hole',stun='modifier_stunned',
 silence='modifier_marci_unleash_pulse_silence',root='modifier_rooted_undispellable',swarm='modifier_enchantress_little_friends_aura';
const by=(s,field,k)=>Array.from(s[field].values()).filter(r=>r.key===k);
const moves=(s,k)=>by(s,'moves',k),areas=(s,k)=>by(s,'areas',k);
const timers=(s,k,label)=>by(s,'skillTimers',k).filter(m=>!label||m.label===label);
function switches({at,index,run},t,key,check){
 for(const mode of ['default','all','none']){
  run("BattleIndex.select(battle.p,'skill','"+mode+"')");
  const option='skill:'+key;
  if(mode==='none')index.p.overrides[option]=true;
  assert.ok(check(at(t)),key+' missing in '+mode+' at '+t);
  index.p.overrides[option]=false;
  assert.ok(!check(at(t)),key+' still visible in '+mode);
 }
 run("BattleIndex.select(battle.p,'skill','default')");
}
function fixture(){
 const names=[dispose,rebound,guard,unleash,enchant,hop,friends,impetus,malefice,pulse,hole,stun,silence,root,swarm,
  'modifier_'+malefice,'modifier_'+unleash,'modifier_enchantress_enchant_slow','modifier_enigma_black_hole_pull_scepter'],
  key=k=>names.indexOf(k),heroNames=['marci','enchantress','enigma','lion','axe'],teams=[2,2,2,3,3];
 const casts=[],links=[],regions=[],flights=[],hits=[],moves=[],channels=[];
 const frame=(source=15,target=15)=>heroNames.map((_,j)=>[12000+200*j,13000,100,100,100,100,1,j===3?target:j<3?source:15,[],[]]);
 function cast(t,k,j,target=-1,flags=0){
  const h=target<0?0:101+target;
  casts.push([t,key(k),j,target,15,101+j,301+key(k),h,t,1,flags,h?6:8,0,12000+j*200,13000,t,h?3:0,
   h?12000+target*200:0,h?13000:0,t]);
  return casts.length-1;
 }
 function effect(t,end,j,kind,skill,actor,normal=end-t){
  links.push([t,j,key(kind),actor,0,links.length+1,101+j,101+actor,key(skill),end,normal,301+key(skill),15]);
 }
 const a=cast(1000,dispose,0,3);
 moves.push([1000,1500,a,3,12600,13000,11600,13000,15,104,1,1]);
 regions.push([1500,1500,a,101,11600,13000,300,0,15,2062,1500,[],[],0,1500,41]);
 const b=cast(2000,rebound,0,1);
 moves.push([2000,2300,b,0,12000,13000,12200,13000,15,101,2,2],
  [2300,2730,b,0,12200,13000,12900,13000,15,101,3,3],
  [2300,2730,b,1,12220,13000,12970,13000,15,102,4,4]);
 regions.push([2730,2730,b,101,12900,13000,350,0,15,2062,2730,[],[],0,2730,42]);
 effect(2730,3430,3,stun,rebound,0,1700);
 effect(2730,4200,4,stun,rebound,0);
 cast(3500,guard,0,1);const u=cast(4000,unleash,0);
 effect(4000,8500,0,'modifier_'+unleash,unleash,0,16000);
 for(const t of [4500,5100])regions.push([t,t,u,101,12280,13340,800,0,15,2062,t,[],[],0,t,t]);
 effect(4500,5100,3,silence,unleash,0,1000);effect(5100,6100,3,silence,unleash,0);
 cast(6000,enchant,1,3);effect(6000,6850,3,'modifier_enchantress_enchant_slow',enchant,1,4500);
 cast(7000,enchant,1);
 cast(7500,friends,1,4,2);effect(7500,13500,4,swarm,friends,1);effect(7500,10000,4,root,friends,1);
 const h=cast(8000,hop,1,-1,4);
 moves.push([8000,8400,h,1,12200,13000,11700,13000,15,102,5,61]);
 flights.push([8200,8900,key(impetus),1,3,0,h,102,104,999,11950,13000,900,[-8201,11950,13000,700,650,0],15,4,16777215]);
 const hit=(t,j,ref,damage=100)=>[t,key(impetus),1,j,15,12000+200*j,13000,t,101+j,damage,0,1,512,ref];
 hits.push(hit(8560,4,-1),hit(8900,3,h),hit(8900,4,h),hit(8900,3,h,0));
 cast(11000,malefice,2,3);effect(11000,15000,3,'modifier_'+malefice,malefice,2);
 for(const t of [11000,13000,15000])effect(t,t+300,3,stun,malefice,2);
 const p=cast(15300,pulse,2),pit=cast(16000,hole,2,-1,2),normal=cast(20000,hole,2);
 regions.push([15300,24300,p,900,12700,13000,600,9000,15,7,15300,[],[],0,15300,44],
  [16000,18500,pit,901,12400,13000,420,0,15,11,16000,[],[],0,16000,45],
  [20000,24000,normal,902,12400,13000,420,0,15,11,20000,[],[],0,20000,46]);
 channels.push([16000,18500,pit,4000,301+key(hole),0,0],[20000,24000,normal,4000,301+key(hole),0,0]);
 cast(26000,hole,2);
 return {id:'9500000000',duration:30,mapBuild:'dota_v7055',heroNames,teams,events:[],
  frames:[[0,0,frame()],[36,1.2,frame(5)],[44,1.46,frame()],[74,2.46,frame(5)],[76,2.53,frame()],
   [89,2.96,frame(15,10)],[102,3.4,frame()],[154,5.14,frame(5)],[164,5.46,frame()]],
  battle:{version:1,names,casts,links,regions,flights,hits,moves,channels,globals:[],
   paths:heroNames.map(()=>[]),life:heroNames.map(()=>[0,1])}};
}
function synthetic(){
 const data=fixture(),model=load(data),{at,index}=model;
 assert.equal(moves(at(.999),dispose).length,0);
 assert.deepEqual(Array.from(moves(at(1.21),dispose)[0].dest),[12600,13000]);
 assert.equal(areas(at(1.499),dispose).length,0);
 assert.deepEqual(Array.from(moves(at(1.5),dispose)[0].dest),[11600,13000]);
 assert.equal(areas(at(1.5),dispose)[0].radius,300);
 assert.equal(moves(at(1.21,'dire'),dispose).length,0);
 assert.deepEqual(moves(at(2.18),rebound).map(m=>m.arc),[2]);
 assert.deepEqual(moves(at(2.5),rebound).map(m=>m.arc),[2,3,4]);
 assert.equal(moves(at(2.5,'dire'),rebound).length,0);
 assert.equal(areas(at(2.729),rebound).length,0);
 assert.equal(areas(at(2.73),rebound)[0].radius,350);
 assert.equal(timers(at(2.97,'rad'),rebound).length,1);
 assert.equal(timers(at(3),rebound).find(m=>m.target===3).remaining,1430);
 assert.equal(timers(at(3.43),rebound).length,1);
 assert.equal(by(at(3.7),'casts',guard)[0].guardTarget,1);
 assert.equal(by(at(4.4),'casts',guard).length+timers(at(4.4),guard).length,0);
 assert.equal(timers(at(4.55),unleash,'怒拳破')[0].remaining,15450);
 assert.equal(timers(at(5.099),unleash,'沉默')[0].remaining,401);
 assert.equal(timers(at(5.1),unleash,'沉默')[0].remaining,1000);
 assert.equal(timers(at(5.2,'dire'),unleash).length,0);
 assert.ok([...at(5.2,'dire').skillTimers.values()].some(m=>m.label==='沉默'&&!m.key));
 assert.equal(areas(at(5.1),unleash).length,1);
 assert.equal(timers(at(6.85),enchant).length,0);
 assert.equal(by(at(7.2),'casts',enchant).length,0);
 assert.equal(timers(at(9.999),friends).length,2);
 assert.deepEqual(timers(at(10),friends).map(m=>m.label),['围攻']);
 assert.equal(timers(at(13.5),friends).length,0);
 assert.equal(by(at(8.6),'hits',hop).length,0);
 assert.deepEqual(by(at(8.901),'hits',hop).map(m=>m.target),[3]);
 assert.equal(timers(at(11.1),malefice).length,2);
 assert.equal(timers(at(11.3),malefice,'眩晕').length,0);
 assert.equal(timers(at(13),malefice,'眩晕').length,1);
 assert.deepEqual(timers(at(15.1),malefice).map(m=>m.label),['眩晕']);
 assert.equal(timers(at(15.3),malefice).length,0);
 assert.equal(areas(at(16.3),pulse)[0].remaining,8000);
 assert.equal(areas(at(16.3),hole)[0].pullRadius,1000);
 assert.equal(areas(at(18.5),hole).length,0);
 assert.ok(by(at(18.5),'channels',hole)[0].interrupted);
 assert.equal(areas(at(20.3),hole)[0].pullRadius,undefined);
 assert.equal(by(at(24),'channels',hole).length,0);
 assert.equal(areas(at(24.3),pulse).length,0);
 assert.equal(by(at(26.1),'casts',hole)[0].interrupted,undefined);
 for(const [t,k,active] of [
  [1.5,dispose,s=>areas(s,dispose).length],[2.5,rebound,s=>moves(s,rebound).length],
  [3.7,guard,s=>by(s,'casts',guard).length],[5.15,unleash,s=>timers(s,unleash).length],
  [6.1,enchant,s=>timers(s,enchant).length],[8.2,hop,s=>moves(s,hop).length],[8.901,hop,s=>by(s,'hits',hop).length],
  [10.2,friends,s=>timers(s,friends).length],[11.1,malefice,s=>timers(s,malefice).length],
  [16.3,pulse,s=>areas(s,pulse).length],[16.3,hole,s=>areas(s,hole).length]
 ])switches(model,t,k,active);
 index.p.layers.flights=false;
 assert.equal(moves(at(2.5),rebound).length+by(at(8.901),'hits',hop).length,0);
 index.p.layers.states=false;assert.equal(timers(at(11.1),malefice).length,0);
 index.p.layers.areas=false;assert.equal(areas(at(16.3),hole).length+areas(at(5.1),unleash).length,0);
 const missing=fixture();
 missing.battle.moves.splice(3,1);missing.battle.flights[0][15]=2;
 missing.battle.moves[0][9]=197;
 missing.battle.regions[0][9]=2048;
 missing.battle.life[4]=[0,1,9600,0,9800,1];
 const reduced=load(missing);
 assert.equal(moves(reduced.at(1.4),dispose).length+areas(reduced.at(1.5),dispose).length,0);
 assert.ok(!moves(reduced.at(2.5),rebound).some(m=>m.arc===4));
 assert.equal(by(reduced.at(8.9),'hits',hop).length,0);
 assert.equal(timers(reduced.at(10.2),friends).length,0);
 const partial=fixture(),b=partial.battle;
 const immune=b.names.push('modifier_black_king_bar_immune')-1,item=b.names.push('item_black_king_bar')-1;
 b.links.push([5700,3,immune,3,0,501,104,104,item,6300,600,409,15]);
 b.links=b.links.filter(r=>r[0]!==13000);
 partial.events.push([390,13,'modifier_add','enigma','lion',stun,1,.3,null,malefice,15,null,1],
  [399,13.3,'modifier_remove','enigma','lion',stun,0,.3,null,malefice,15,null,1]);
 const mix=load(partial);
 assert.equal(timers(mix.at(6.299),enchant).length,0);
 assert.equal(timers(mix.at(6.3),enchant)[0].remaining,4200);
 assert.equal(timers(mix.at(6.85),enchant).length,0);
 assert.equal(timers(mix.at(13.1),malefice,'眩晕').length,1);
 assert.equal(timers(mix.at(13.3),malefice,'眩晕').length,0);
 console.log('PASS Marci, Enchantress and Enigma controls, separate clocks, visibility, filters and partial evidence');
}
module.exports={synthetic};
if(require.main===module)synthetic();

function real(d){
 const m=load(d),{at,slot}=m,b=d.battle,cast=i=>b.casts[i],key=i=>b.names[cast(i)?.[1]],
  who=i=>d.heroNames[cast(i)?.[2]],native=i=>key(i)?.startsWith(who(i)+'_')&&!(cast(i)[10]&33);
 const stats={};
 const immunity=m.run('recordedDebuffImmunity(data.battle)');
 function count(tag,n=1){stats[tag]=(stats[tag]||0)+n}
 for(const hero of ['marci','enchantress','enigma'])if(slot(hero)>=0)count(hero);
 for(const [i,c] of b.casts.entries()){
  const k=key(i);
  if(!native(i)||![dispose,rebound,guard,unleash,enchant,hop,friends,malefice,pulse,hole].includes(k))continue;
  count(k);
  if(k===enchant&&c[3]===-1||k===guard&&c[3]>=0){
   const q=by(at((c[0]+80)/1000),'casts',k).find(q=>q.cast===i);
   if(k===enchant)assert.ok(!q,'neutral Enchant leaked into recommended mode');
   else if(q?.guardTarget!=null)assert.equal(q.guardTarget,c[3]);
  }
 }
 for(const r of b.moves){
  const k=key(r[2]),stage=r[10];
  if(![dispose,rebound,hop].includes(k)||!native(r[2]))continue;
  const c=cast(r[2]),t=Math.floor((r[0]+r[1])/2);
  assert.ok(r[0]>=c[0]&&r[1]>r[0]&&r[11]>0);
  if(stage===1||stage===4){
   assert.equal(r[3],c[3]);if(c[7]>0)assert.equal(r[9],c[7]);
  }else{
   assert.equal(r[3],c[2]);assert.equal(r[9],c[5]);
  }
  const leg=t=>moves(at(t/1000),k).find(q=>q.cast===r[2]&&q.arc===stage);
  const live=leg(t),end=leg(r[1]);
  if(r[3]>=0){
   const current=m.index.hero(r[3],t,'all');
   if(current)assert.deepEqual(Array.from(live?.dest||[]),Array.from(current),d.id+' '+t+' motion');
  }else assert.ok(live,'missing unit motion '+d.id+' '+t);
  assert.ok(end?.ended,d.id+' '+r[1]+' endpoint');
  assert.deepEqual(Array.from(end.dest),r.slice(6,8));
  assert.ok(!leg(r[0]-1),'early move');
  count(['','throw','approach','bounce','passenger','hop'][stage]);
  if(stage===4&&r[3]>=0)count('allyHero');
 }
 for(const r of b.regions){
  if(!native(r[2]))continue;
  const k=key(r[2]),c=cast(r[2]);
  if([dispose,rebound,unleash].includes(k)&&r[9]&2048){
   assert.ok((r[9]&2062)===2062&&r[6]>0&&r[0]===r[1]&&r[3]===c[5]);
   const mark=areas(at(r[0]/1000),k).find(z=>z.cast===r[2]&&z.marciImpact&&z.phase===0);
   assert.equal(mark?.radius,r[6],d.id+' '+k+' '+r[0]);
   assert.deepEqual(Array.from(mark.point),r.slice(4,6));
   count(k+'_impact');
  }else if(k===pulse||k===hole){
   const mid=Math.floor((Math.max(r[0],r[14],c[0])+r[1])/2);
   const area=t=>areas(at(t/1000),k).find(z=>z.cast===r[2]);
   const z=area(mid);
   assert.ok(z&&z.radius===r[6]&&r[6]>0,d.id+' '+k+' area '+mid);
   assert.ok(!area(r[1]));
   if(k===pulse)assert.equal(z.remaining,r[0]+r[7]-mid);
   if(k===hole){
    assert.equal(z.pullRadius,c[10]&2?1000:undefined);
    if(c[10]&2)count('scepter');
   }
   count(k+'_areas');
  }
 }
 for(const r of b.links){
  const kind=b.names[r[2]],k=b.names[r[8]];
  if(!k?.startsWith(d.heroNames[r[3]]+'_')||r[1]<0)continue;
  const label=kind===stun&&[rebound,malefice].includes(k)?'眩晕':
   ({[silence]:'沉默',['modifier_'+unleash]:'怒拳破',['modifier_'+malefice]:'憎恶',
    [swarm]:'围攻',[root]:'缠绕',modifier_enchantress_enchant_slow:'减速'})[kind];
  if(!label||kind===root&&k!==friends)continue;
  count(k+'_'+label);
  const t=r[0],target=r[1];
  if(r[9]===t||!m.index.hero(target,t,'all'))continue;
  const row=timers(at(t/1000),k,label).find(q=>q.target===target);
  if(label!=='怒拳破'&&immunity[target].some(([a,b])=>a<=t&&t<b)){
   assert.ok(!row,d.id+' '+t+' ignored debuff immunity for '+label);
   count('immuneAtStart');
   continue;
  }
  assert.ok(row&&row.from===t&&row.remaining===r[10],d.id+' '+t+' '+k+' '+label);
 }
 for(const r of b.hits)if(b.names[r[1]]===impetus&&key(r[13])===hop){
  const f=b.flights.find(f=>f[6]===r[13]&&f[8]===r[8]&&f[1]===r[0]&&f[15]===4);
  assert.ok(f&&r[9]>0&&f[4]===r[3]&&f[7]===cast(r[13])[5]);
  assert.ok(by(at(r[0]/1000),'hits',hop).some(q=>q.target===r[3]&&q.amount===r[9]));
  count('hopHits');
 }
 if(d.id==='9166522960'){
  assert.equal(moves(at(975.3),rebound).find(q=>q.arc===4).actor,slot('phantom_assassin'));
  assert.equal(areas(at(1263.92),rebound).length,0);
  assert.equal(areas(at(1335.566),rebound).length,0);
  assert.equal(areas(at(1335.567),rebound)[0].radius,350);
  assert.equal(timers(at(1335.65),rebound,'眩晕').length,2);
  assert.equal(timers(at(1336.4),unleash,'沉默').length,3);
  assert.equal(timers(at(1336.4),unleash,'沉默').find(q=>q.target===slot('omniknight')).remaining,933);
 }
 if(d.id==='9166159915'){
  // Tusk's BKB expires 300 ms after Enchant lands. Resume the
  // partially elapsed slow, then remove it on the actual early end.
  const slow=t=>timers(at(t),enchant).find(q=>q.target===slot('tusk'));
  assert.equal(slow(2883.733),undefined);
  assert.equal(slow(2883.734).remaining,4700);
  assert.equal(slow(2885.767),undefined);
 }
 if(d.id==='9166189874'){
  assert.equal(timers(at(984.899),friends,'缠绕').length,1);
  assert.deepEqual(timers(at(984.9),friends).map(q=>q.label),['围攻']);
  assert.equal(timers(at(988.4),friends).length,0);
 }
 if(d.id==='9167699894'){
  assert.deepEqual(by(at(1658.88),'hits',hop).map(q=>q.target),[slot('tiny')]);
  assert.equal(by(at(1705.81),'hits',hop).length,0);
  assert.deepEqual(by(at(1706.63),'hits',hop).map(q=>q.target).sort(),[slot('tiny'),slot('lich')].sort());
  assert.equal(by(at(1721.47),'hits',hop).length,0);
  assert.deepEqual(by(at(2480.1),'hits',hop).map(q=>q.target),[slot('void_spirit')]);
 }
 if(d.id==='9167099938'){
  const s=at(1969.55);
  assert.ok(by(s,'casts',hole).some(q=>q.interrupted));
  assert.equal(areas(s,hole).length+by(s,'channels',hole).length,0);
 }
 if(d.id==='9166749868'){
  for(const t of [3.01,5.04,7.04])assert.equal(timers(at(t),malefice,'眩晕').length,1);
  for(const t of [3.31,5.34,7.34])assert.equal(timers(at(t),malefice,'眩晕').length,0);
  assert.equal(timers(at(7.04),malefice,'憎恶').length,0);
  const countAt=t=>at(t).cards.find(q=>q.key===hole)?.count;
  assert.equal(countAt(1294.4),2);assert.equal(countAt(1296.43),3);
  assert.equal(countAt(1296.533),undefined);
 }
 if(d.id==='9168709901'){
  assert.equal(at(2789.9).cards.find(q=>q.key===hole).count,4);
  assert.equal(timers(at(2789.9),hole,'牵引').length,0);
  assert.equal(at(3079.15).cards.find(q=>q.key===hole).count,1);
  assert.equal(timers(at(3079.15),hole,'牵引').length,3);
 }
 return stats;
}
if(require.main===module&&process.argv[2]){
 const [dir,...ids]=process.argv.slice(2),total={};
 const files=ids.length?ids.map(i=>i+'.json'):fs.readdirSync(dir).filter(f=>/^\d+\.json$/.test(f));
 for(const file of files){
  const d=JSON.parse(fs.readFileSync(path.join(dir,file)));
  if(!d.heroNames.some(k=>['marci','enchantress','enigma'].includes(k)))continue;
  const stats=real(d);
  for(const [k,v] of Object.entries(stats))total[k]=(total[k]||0)+v;
  console.log('PASS',d.id,JSON.stringify(stats));
 }
 assert.ok(total.marci||total.enchantress||total.enigma,'no matching replays');
 console.log('TOTAL',JSON.stringify(total));
}
