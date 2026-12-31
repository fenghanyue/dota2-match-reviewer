// The production scene model is also used for deterministic fog/seek checks.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const decay='undying_decay',rip='undying_soul_rip',tomb='undying_tombstone',golem='undying_flesh_golem',
 bite='undying_bite',dirge='undying_ceaseless_dirge',golemMod='modifier_'+golem,biteMod='modifier_'+bite+'_zombie',
 dirgeMod='modifier_'+dirge+'_buff',bunker='modifier_'+tomb+'_bunker',heal=32768;
const hit=(s,k)=>s.hits.filter(h=>h.key===k),cast=(s,k)=>s.casts.find(c=>c.key===k);
const mark=(s,j,k)=>s.badges.get(j)?.find(m=>m.skill===k);
function fixture(){
 const heroNames=['undying','lion','bristleback'],teams=[2,3,2];
 const names=[decay,rip,tomb,golem,bite,dirge,bunker,bunker+'_friendly',bunker+'_cooldown','npc_dota_unit_tombstone4'];
 const n=k=>names.indexOf(k),casts=[],hits=[],events=[];
 const tick=t=>Math.round(t*.03);
 const use=(t,k,j=-1,h=j<0?0:500+j)=>casts.push([t,n(k),0,j,15,500,600+n(k),h,tick(t),4,0,h?6:5,
  0,12000,13000,0,h?3:0,h?14000:0,h?13000:0,t])-1;
 const impact=(t,k,j,flags=0,h=500+j,amount=120)=>hits.push([t,n(k),0,j,15,14000,13000,tick(t),h,amount,0,0,flags,-1]);
 const state=(t,k,mod,j,normal,remove=false)=>events.push([tick(t),t/1000,remove?'modifier_remove':'modifier_add',
  'undying',heroNames[j],mod,0,normal,null,k,15,null,mod===biteMod?4:0]);
 const death=t=>events.push([tick(t),t/1000,'death','lion','undying',null,100,null,null,null,15,null]);
 const aoe=use(200,decay);
 impact(200,decay,1);impact(550,decay,1);
 use(700,rip,0);impact(700,rip,1);impact(700,rip,0,heal);
 const main=use(1000,tomb);
 use(1200,golem);state(1200,golem,golemMod,0,40);
 state(1300,decay,'modifier_undying_decay_buff_counter',0,60);
 use(2200,rip,2);impact(2200,rip,0);impact(2200,rip,1);impact(2200,rip,2,heal);
 use(2600,bite);state(2800,bite,biteMod,1,3);
 use(3100,rip,1);impact(3100,rip,0);impact(3100,rip,1);impact(3100,rip,1);impact(3100,rip,2);
 state(3900,bite,biteMod,1,3,true);
 use(4400,rip,-1,701);impact(4400,rip,1);impact(4400,rip,-1,heal,701,4);
 use(4800,rip,2);impact(4800,rip,0);impact(4800,rip,1);impact(4800,rip,2,heal,502,0);
 death(5600);state(5600,dirge,dirgeMod,0,2);state(7600,dirge,dirgeMod,0,2,true);death(8200);
 const frame=mask=>heroNames.map((k,j)=>[12000+j*1000,13000,100,100,100,100,1,j?15:mask,[],[]]);
 const guest=(from,end,kind,h)=>[from,2,n(kind),0,0,from,502,500,n(tomb),end,-1,602,15,h];
 return {id:'9566666666',duration:10,mapBuild:'dota_v7055',teams,heroNames,events,
  frames:[[0,0,frame(15)],[85,2.84,frame(5)],[108,3.6,frame(15)],[168,5.6,frame(5)],[228,7.6,frame(15)]],
  battle:{version:1,names,casts,hits,paths:heroNames.map(()=>[]),life:[[0,1,5600,0,7600,1,8200,0,8300,1],[0,1],[0,1]],
   regions:[[200,200,aoe,0,12000,13000,325,0,0,2062,200,[],[],0,200,0],
    [1000,5400,main,701,14000,13000,0,30000,15,17,1000,[3000,14000,13000,5,3600,14000,13000,15],[],0,1000,0,
     0,0,1000,-1,0,0,1000,5400,-1,n('npc_dota_unit_tombstone4')]],
   links:[guest(1500,2000,bunker,701),guest(2000,3000,bunker+'_cooldown',701),guest(2400,3800,bunker,999),
    guest(5000,9000,bunker+'_friendly',701)],
   globals:[[5600,0,0,12000,13000,168],[8200,0,0,12000,13000,246]],shields:[],channels:[],flights:[],moves:[],
   deathTombs:[[5633,9000,168,0,702,12000,13000,30000,5,11,[6650,12000,13000,15]]]}};
}
function synthetic(){
 const d=fixture(),{at,index}=load(d),p=index.p;
 assert.equal(at(.2).areas[0].radius,325);assert.equal(hit(at(.2),decay).length,1);
 assert.equal(hit(at(.65),decay).length,0,'a periodic tick is not another casting impact');
 const result=(time,target,healed)=>{
  const hs=hit(at(time),rip);
  assert.equal(hs.length,1);assert.equal(hs[0].target,target);assert.equal(hs[0].heal,healed);
 };
 result(.75,0,true);result(2.3,2,true);result(3.12,1,false);result(4.45,-1,true);
 assert.equal(cast(at(.75),rip).aim,null);
 assert.equal(hit(at(4.81),rip).length,0,'cast and siphoning do not prove a heal');
 assert.equal(hit(at(3.12,'dire'),rip).length,0);
 assert.deepEqual(Array.from(cast(at(4.45,'rad'),rip).aim),[14000,13000]);
 assert.equal(at(1).tombstones[0].remaining,30000);
 assert.equal(at(5.399).tombstones[0].remaining,25601);
 assert.equal(at(5.4).tombstones.length,0);assert.ok(!at(1).areas.some(a=>a.key===tomb));
 assert.equal(at(3.2,'dire').tombstones.length,0);assert.equal(at(3.6,'dire').tombstones.length,1);
 assert.equal(at(1.499).tombstones[0].occupant,null);
 for(const side of ['all','rad']){
  assert.equal(at(1.5,side).tombstones[0].occupant,2);assert.equal(index.hero(2,1500,side),null);
  assert.ok(index.hero(2,2000,side));assert.equal(at(2,side).tombstones[0].occupant,null);
  assert.equal(at(2.45,side).tombstones[0].occupant,null,'cooldown and other handles are not shelter');
  assert.equal(index.hero(2,5000,side),null);assert.ok(index.hero(2,5400,side),'destroyed tomb ejects the occupant');
 }
 assert.equal(at(1.6,'dire').tombstones[0].occupant,null);assert.equal(index.hero(2,1600,'dire'),null);
 assert.equal(mark(at(1.5),0,golem).remaining,'39.7');
 assert.equal(mark(at(2.9),1,bite).remaining,'2.9');assert.ok(mark(at(2.9,'dire'),1,bite));
 assert.equal(mark(at(3.9),1,bite),undefined);assert.equal(mark(at(7.6),0,golem),undefined);
 assert.equal(at(5.599).revivals.length,0);assert.equal(at(5.6).revivals.length,1);assert.equal(at(5.6,'dire').revivals.length,0);
 assert.equal(at(7.6).revivals.length,0);assert.ok(index.hero(0,7600,'all'));assert.equal(at(8.21).revivals.length,0);
 assert.equal(at(5.633).tombstones[0].handle,702);assert.equal(at(5.633,'dire').tombstones.length,0);
 assert.equal(at(6.65,'dire').tombstones[0].remaining,0);assert.equal(at(9).tombstones.length,0);
 assert.equal(at(1.6).tombstones[0].occupant,2,'backward seek');
 p.overrides['skill:'+tomb]=false;assert.equal(at(1.6).tombstones.length,0);assert.equal(at(6).tombstones.length,0);
 p.overrides['skill:'+rip]=false;assert.equal(hit(at(2.3),rip).length,0);assert.equal(cast(at(2.3),rip),undefined);
 p.overrides['state:'+biteMod]=false;assert.equal(mark(at(2.9),1,bite),undefined);
 p.layers.states=false;assert.equal(mark(at(2.5),0,golem),undefined);assert.equal(at(5.6).revivals.length,0);
 p.layers.areas=false;assert.equal(hit(at(.2),decay).length,0);assert.equal(at(.2).areas.length,0);
 const old=fixture();delete old.battle.deathTombs;old.battle.links=[];
 old.battle.hits=old.battle.hits.filter(r=>!(r[12]&heal));
 const legacy=load(old);assert.equal(hit(legacy.at(2.3),rip).length,0);assert.equal(hit(legacy.at(3.12),rip).length,1);
 assert.equal(legacy.at(1.6).tombstones[0].occupant,null);
 for(const [col,value] of [[1,10002],[4,0],[7,-1],[8,16],[10,[9000,1,1,15]],[10,[6000,1,1]]]){
  const bad=fixture();bad.battle.deathTombs[0][col]=value;assert.throws(()=>load(bad),/deathTombs/);
 }
}
// Compare the visible result with the real spell, handles, times and masks.
// A directory may also contain unrelated matches from a larger regression.
function audit(dir){
 const total={games:0,decay:0,areas:0,decayHits:0,rip:0,ripRows:0,heal:0,damage:0,tombHeal:0,
  tombs:0,early:0,deathTombs:0,guests:0,golem:0,bites:0,zombies:0,revivals:0,boundaries:0};
 for(const file of fs.readdirSync(dir).filter(f=>/^\d{10}\.json$/.test(f)).sort()){
  const d=JSON.parse(fs.readFileSync(path.join(dir,file))),u=d.heroNames.indexOf('undying');
  if(u<0)continue;
  const {at,index,run}=load(d),b=d.battle,k=c=>b.names[c[1]],own=d.teams[u]===2?'rad':'dire';
  const times=new Set(),sample=t=>{for(const m of [t-1,t,t+1])if(m>=0&&m<=d.duration*1000)times.add(m)};
  // The orders preceded the actual Decay particles by 108 and 132 ticks.
  // Only the observed impact, never the earlier click, should show a circle.
  const delayed={'9167091610.json':[982267,22804.215,16009.633],'9168899930.json':[1002300,16633.906,17141.395]}[file];
  if(delayed){
   const [t,x,y]=delayed,ring=ms=>at(ms/1000).areas.find(a=>a.actor===u&&a.key===decay&&a.impact);
   assert.ok(!ring(t-1),file+' premature Decay');
   const a=ring(t);
   assert.ok(a&&a.radius===325&&Math.hypot(a.point[0]-x,a.point[1]-y)<.01,file+' missing delayed Decay');
  }
  const nativeTombs=[];
  total.games++;
  for(const c of b.casts){
   if(c[2]!==u)continue;
   const skill=k(c),t=c[0];
   if(skill===bite)total.bites++;
   if(skill===decay||skill===rip){
    sample(t);sample(t+360);
    const s=at(t/1000),records=b.hits.filter(h=>h[2]===u&&h[7]===c[8]&&h[0]===t&&k(h)===skill);
    const hits=hit(s,skill).filter(h=>h.at===t&&h.actor===u);
    if(skill===decay){
     total.decay++;total.decayHits+=hits.length;
     for(const h of hits)assert.ok(records.some(r=>r[3]===h.target&&r[9]>0),file+' stray Decay');
     continue;
    }
    total.rip++;total.ripRows+=records.length;
    assert.ok(hits.length<=1,file+' siphons must not appear as Soul Rip targets');
    const target=records.filter(r=>r[8]===c[7]&&r[3]===c[3]&&r[9]>0&&!(r[12]&(32|128)));
    if(target.length&&!(c[10]&(32|128))&&c[7]>0&&(c[3]===-1||
      !!(target[0][12]&heal)===(d.teams[u]===d.teams[c[3]])))assert.equal(hits.length,1,file+' missing confirmed result '+t);
    for(const h of hits){
     assert.ok(target.some(r=>!!(r[12]&heal)===h.heal&&r[5]===h.point[0]&&r[6]===h.point[1]));
     assert.equal(h.handle,c[7]);assert.equal(h.target,c[3]);
     if(h.heal){
      total.heal++;
      if(c[3]===-1&&s.tombstones.some(z=>z.handle===c[7]))total.tombHeal++;
     }else total.damage++;
    }
   }
  }
  for(const z of b.regions){
   const c=b.casts[z[2]];
   if(c[2]!==u)continue;
   if(k(c)===decay&&(z[9]&2048)&&z[6]>0){
    const event=at(z[0]/1000).areas.find(a=>a.cast===z[2]&&a.impact);
    assert.ok(event&&event.radius===z[6]&&event.point[0]===z[4]&&event.point[1]===z[5],file+' Decay shape');
    total.areas++;sample(z[0]);sample(z[0]+275);
   }
   if(k(c)===tomb&&(z[9]&17)===17){
    total.tombs++;nativeTombs.push([Math.max(z[0],z[14],c[0]),z[1],z[3],z[7]]);
   }
  }
  for(const r of b.deathTombs||[]){
   if(r[3]!==u)continue;
   assert.ok(b.globals.some(g=>g[1]===0&&g[2]===u&&g[5]===r[2]),'missing death');
   nativeTombs.push([r[0],r[1],r[4],r[7]]);total.deathTombs++;
  }
  for(const [a,end,h,normal] of nativeTombs){
   sample(a);sample(end);
   if(end-a<normal-100&&end<d.duration*1000)total.early++;
   for(const side of ['all',own]){
    const z=t=>at(t/1000,side).tombstones.find(m=>m.handle===h);
    assert.equal(z(a)?.remaining,normal,file+' tomb appearance '+a);
    assert.equal(z(end-1)?.remaining,Math.max(0,normal-(end-a-1)));
    assert.equal(z(end),undefined,file+' tomb destruction');
   }
  }
  for(const l of b.links)if([bunker,bunker+'_friendly'].includes(b.names[l[2]])&&l[3]===u){
   total.guests++;sample(l[0]);sample(l[9]);
   assert.ok(nativeTombs.some(([a,end,h])=>h===l[13]&&a<=l[0]+70&&end>l[0]));
  }
  for(const z of run('statuses').flat()){
   if(z.actor!=='undying'||![golemMod,biteMod].includes(z.kind)||z.end<=z.from)continue;
   const key=z.kind===golemMod?golem:bite,a=Math.round(z.from*1000),end=Math.round(z.end*1000);
   sample(a);sample(end);
   if(!index.alive(z.target,a))continue;
   assert.ok(mark(at(a/1000),z.target,key),file+' '+key+' missing status '+a);
   if(key===bite)total.zombies++;else total.golem++;
  }
  for(const e of d.events)if(e[2]==='modifier_add'&&e[5]===dirgeMod&&e[3]==='undying'&&e[4]==='undying'){
   const death=b.globals.find(g=>g[1]===0&&g[2]===u&&g[5]===e[0]);
   if(!death)continue;
   const from=Math.max(death[0],Math.round(e[1]*1000));sample(from);sample(from+2000);
   if(!index.alive(u,from)){
    assert.ok(at(from/1000).revivals.some(r=>r.actor===u),file+' missing innate revival '+from);total.revivals++;
   }
  }
  for(const ms of times){
   const scene=at(ms/1000),team=at(ms/1000,own),enemy=at(ms/1000,own==='rad'?'dire':'rad');
   assert.ok(!scene.areas.some(a=>a.key===tomb),file+' tomb radius');
   for(const side of [team,enemy])for(const z of side.tombstones){
    assert.ok(scene.tombstones.some(t=>t.handle===z.handle&&t.point[0]===z.point[0]&&t.point[1]===z.point[1]));
    if(z.occupant!=null)assert.equal(d.teams[z.occupant]===d.teams[u],side===team);
   }
   for(const r of scene.revivals)assert.ok(!index.alive(r.actor,ms)&&ms>=r.at&&ms<r.at+2000);
   for(const h of hit(scene,decay))assert.ok(b.casts.some(c=>c[2]===h.actor&&c[0]===h.at&&k(c)===decay),file+' delayed damage');
  }
  total.boundaries+=times.size;
  console.log('PASS',file,times.size,'three-view samples');
 }
 assert.ok(total.games>0,'expected at least one Undying game');
 console.log(JSON.stringify(total));
}
module.exports={synthetic};

function runFromCli(){
 synthetic();console.log('PASS Undying fixture');
  if(process.argv[2])audit(process.argv[2]);
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
