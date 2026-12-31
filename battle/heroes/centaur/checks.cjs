'use strict';
// Synthetic edge cases plus additional optional original production exports.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const champ='centaur',stomp=champ+'_hoof_stomp',edge=champ+'_double_edge',stamp=champ+'_stampede',
 cart=champ+'_work_horse',mount=champ+'_mount',stun='modifier_stunned',trample='modifier_'+stamp,
 hitched='modifier_centaur_hitched_into_cart',ridden='modifier_centaur_mounted',windup='modifier_'+stomp+'_windup';
const of=(rows,k)=>rows.filter(r=>r.key===k);
const badge=(s,j,d)=>s.badges.get(j)?.find(o=>o.detail==='centaur-'+d);
const sort=x=>Array.from(x).sort((a,b)=>a-b);
function fixture(){
 const names=[stomp,edge,stamp,cart,mount,stun,trample,hitched,ridden,windup,'modifier_black_king_bar_immune','item_black_king_bar'],nm=k=>names.indexOf(k),
  heroNames=[champ,'lion','shredder','lich'],teams=[2,3,2,3],casts=[],links=[],regions=[],connections=[],hits=[];
 const cast=(t,k,target=-1,flags=0,mask=15)=>{
  casts.push([t,nm(k),0,target,mask,500,601+nm(k),target<0?0:500+target,
   Math.round(t*.03),1,flags,target<0?0:6,0,12000,13000,0,target<0?0:2,target<0?0:14200,target<0?0:13000,t]);
  return casts.length-1;
 };
 const mod=(t,end,kind,skill,j,expected=end-t,mask=15)=>{
  const serial=links.length+1;
  links.push([t,j,nm(kind),0,0,serial,500+j,500,nm(skill),end,expected,601+nm(skill),mask]);
  return serial;
 };
 const pad=(t,end,id,flags,x=12000)=>regions.push([t,end,id,500,x,13000,400,500,15,flags,
   end,[],[],0,t,1,0,0,t]);
 const dmg=(time,k,j)=>hits.push([time,nm(k),0,j,15,13000+100*j,13000,Math.round(time*.03),500+j,30,0,5,512,-1]);
 const active=cast(1000,stomp);
 pad(1000,1500,active,46);
 pad(1500,1500,active,2062,12500);
 mod(1500,4100,stun,stomp,1,2600); // Learned talent, no client-side duration override.
 mod(1500,1800,stun,stomp,3,1600,5); // Early state removal.
 links.push([2000,1,nm('modifier_black_king_bar_immune'),1,0,100,501,501,nm('item_black_king_bar'),2100,100,750,15]);
 dmg(1500,stomp,1);dmg(1500,stomp,3);
 const canceled=cast(4200,stomp);
 pad(4200,4380,canceled,46); // No native impact after interruption.
 const dbl=cast(4700,edge,1,4);
 pad(4700,4700,dbl,2062); // Suppress even if a legacy region was present.
 dmg(4700,edge,1);dmg(4700,edge,0);dmg(4700,edge,1);
 cast(5000,stamp);mod(5000,8200,trample,stamp,0,4500);mod(5000,6200,trample,stamp,2,4500);
 dmg(5200,stamp,3);dmg(5200,stamp,2);
 cast(8400,cart,-1,2);mod(8400,11900,hitched,cart,0,6000);
 const ride=cast(8600,mount,2,2);const serial=mod(8600,9900,ridden,mount,2,5800);
 connections.push([8600,9900,ride,502,2,serial,serial,258,0,0]);
 cast(10200,mount,2,2); // unrelated command: never assume a new ride.
 const frame=(x0,mask=15)=>[[x0,13000,100,100,100,100,1,mask,[],[]],
 [14200,13000,100,100,100,100,1,15,[],[]],[12150,13000,100,100,100,100,1,15,[],[]],
 [13000,13000,100,100,100,100,1,15,[],[]]];
 return {id:'9576543210',duration:12,mapBuild:'dota_v7055',heroNames,teams,events:[],
  frames:[[0,0,frame(12000)],[42,1.4,frame(12370,5)],[45,1.5,frame(12500,5)],[150,5,frame(12600)],
   [260,8.7,frame(12700)]],battle:{version:1,names,casts,links,regions,hits,connections,life:heroNames.map(()=>[0,1]),
    paths:heroNames.map(()=>[]),moves:[],flights:[],globals:[],channels:[],diagnostics:{centaurEvidence:1}}};
}
function synthetic(){
 const data=fixture(),{at,index,run}=load(data);
 assert.equal(of(at(.999).areas,stomp).length,0);
 assert.equal(of(at(1).areas,stomp)[0].radius,400);
 assert.equal(of(at(1.4).areas,stomp)[0].point[0],12370,'moving warning uses current entity position');
 assert.equal(of(at(1.4,'dire').areas,stomp).length,0,'visible history cannot reveal current hidden caster');
 const land=of(at(1.5).areas,stomp);assert.equal(land.length,1);assert.equal(land[0].impact,true);
 assert.equal(land[0].point[0],12500);assert.equal(of(at(1.5,'dire').areas,stomp).length,0);
 assert.equal(badge(at(1.5),1,'stun').remaining,'2.6');
 assert.equal(badge(at(1.5),3,'stun').remaining,'1.6');
 assert.equal(badge(at(1.8),3,'stun'),undefined);assert.ok(badge(at(1.8),1,'stun'));
 assert.equal(badge(at(1.51,'dire'),1,'stun'),undefined,'generic control when the enemy source cannot be known');
 assert.ok(at(1.51,'dire').badges.get(1).some(o=>o.key===null&&o.rank===1));
 assert.equal(of(at(1.775).areas,stomp).length,0);
 assert.ok(badge(at(1.999),1,'stun'));
 assert.equal(badge(at(2),1,'stun'),undefined);
 assert.ok(!at(2,'dire').badges.get(1)?.some(o=>o.rank===1),'do not show even generic stun while immune');
 assert.ok(badge(at(2.1),1,'stun'),'restore still-active stun after actual immunity ends');
 assert.equal(badge(at(2.1,'dire'),1,'stun'),undefined,'restored generic stun still uses fog redaction');
 assert.equal(of(at(4.3).areas,stomp).length,1);
 assert.equal(of(at(4.38).areas,stomp).length,0);
 const e=at(4.701),h=of(e.hits,edge);
 assert.ok(of(e.casts,edge)[0].aim);assert.equal(h.length,1);assert.equal(h[0].target,1);
 assert.equal(of(e.areas,edge).length,0);
 assert.deepEqual(sort([...at(5).badges].filter(([,r])=>r.some(o=>o.detail==='centaur-stampede')).map(([j])=>j)),[0,2]);
 assert.equal(of(at(5.2).hits,stamp).length,1);
 assert.equal(badge(at(6.2),2,'stampede'),undefined);assert.ok(badge(at(6.2),0,'stampede'));
 assert.equal(badge(at(8.2),0,'stampede'),undefined);
 assert.equal(badge(at(8.4),0,'cart').remaining,'6.0');assert.equal(badge(at(8.4),0,'stampede'),undefined);
 assert.equal(badge(at(8.599),2,'passenger'),undefined);
 assert.ok(badge(at(8.7),2,'passenger'));assert.equal(of(at(8.7).connections,mount)[0].origin[0],12700);
 assert.equal(of(at(8.7,'dire').connections,mount).length,0);assert.equal(badge(at(8.7,'dire'),2,'passenger'),undefined);
 assert.equal(of(at(9.9).connections,mount).length,0);assert.ok(!badge(at(9.9),2,'passenger'));
 assert.equal(of(at(10.25).connections,mount).length,0);assert.ok(badge(at(10.25),0,'cart'));assert.ok(!badge(at(11.9),0,'cart'));
 const saved=JSON.stringify([...at(8.7).badges]);at(11);assert.equal(JSON.stringify([...at(8.7).badges]),saved);
 index.p.layers.states=false;assert.equal(of(at(8.7).connections,mount).length,0);
 index.p.layers.states=true;index.p.overrides['skill:'+stamp]=false;assert.equal(badge(at(5),0,'stampede'),undefined);
 assert.equal(of(at(5.2).hits,stamp).length,0);
 index.p.overrides['skill:'+stomp]=false;assert.equal(of(at(1.5).areas,stomp).length,0);
 assert.equal(badge(at(1.5),1,'stun'),undefined);
 assert.match(run('seekTime=8.7;view="all";statusIcons(2)'),/便车/);
 delete data.battle.diagnostics;assert.doesNotThrow(()=>load(data));
}
function audit(dir){
 const groups=[
  ['9166399965',[112567,113067,167967,605000,1298067,1976934]],
  ['9167530986',[1628900,1629400,1915700,1916200,2341067,2341100,2350100]],
  ['9167659908',[2032867]],
  ['9168709901',[2791167,2791667]],
  ['9169199959',[]],
  ['9168162408',[1879333,1880700,1885333]],
  ['9166966955',[2300900,2301100,2302300,2304634]],
  ['9164874958',[2511534,2511867,2516600,2564000,2564200,2569467]],
  ['9169299987',[2203567,2203634,2579367,2579400]]
 ];
 const results=[];
 for(const [id,times] of groups){
  if(!fs.existsSync(path.join(dir,id+'.json'))&&['9168162408','9166966955','9164874958','9169299987'].includes(id))continue;
  const raw=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))), b=raw.battle;
  const {at,slot}=load(raw),actor=slot(champ),keys=r=>b.names[r[1]];
  const by=k=>b.casts.filter(c=>c[2]===actor&&keys(c)===k), castId=r=>r[2], areaKey=r=>keys(b.casts[castId(r)]);
  assert.equal(b.diagnostics.centaurEvidence,1);
  const warning=b.regions.filter(r=>areaKey(r)===stomp&&(r[9]&64)&&(r[9]&8));
  const impact=b.regions.filter(r=>areaKey(r)===stomp&&(r[9]&2048)&&(r[9]&8));
  const statuses=k=>b.links.filter(r=>r[3]===actor&&b.names[r[8]]===k&&r.length>=13&&r[9]>r[0]);
  const team=statuses(stamp),cartBuffs=statuses(cart),stuns=statuses(stomp);
  assert.equal(new Set(impact.map(castId)).size,impact.length);
  assert.equal(new Set(warning.map(castId)).size,warning.length);
  assert(impact.every(r=>r[9]&2&&r[6]>=325&&warning.some(z=>z[2]===r[2]&&z[1]===r[0])));
  const counts=by(stamp).map(c=>team.filter(s=>Math.abs(s[0]-c[0])<=100).length);
  assert(counts.every(n=>n>=1&&n<=5));
  for(const t of times){
   const report=at(t/1000);
   for(const a of report.areas.filter(r=>r.key===stomp))assert(a.point.every(Number.isFinite));
   if(times.length===6){
    if(t===112567)assert.equal(of(report.areas,stomp).filter(z=>!z.impact).length,1);
    if(t===113067){
     assert.equal(of(report.areas,stomp).filter(z=>z.impact).length,1);
     assert.deepEqual(sort([...report.badges].filter(([j])=>badge(report,j,'stun')).map(([j])=>j)),
      sort([slot('dawnbreaker'),slot('keeper_of_the_light')]));
    }
    if(t===167967){assert.equal(of(report.hits,edge).length,1);assert.ok(of(report.casts,edge)[0].aim);}
    if(t===605000||t===1298067)assert.equal([...report.badges].filter(([j])=>badge(report,j,'stampede')).length,t===605000?5:3);
    if(t===1976934){assert.equal(badge(report,actor,'cart').remaining,'6.0');assert.ok(!badge(report,actor,'stampede'));}
   }
   if(id==='9168709901'&&t===2791667){
    const marks=[...report.badges].filter(([j])=>badge(report,j,'stun')).map(([j])=>j);
    assert.deepEqual(sort(marks),sort(['viper','faceless_void','necrolyte','alchemist'].map(slot)));
   }
   if(id==='9167530986'&&(t>=2341067)){
    const j=slot('bristleback');
    assert(stuns.some(r=>r[1]===j&&r[0]===2341067&&r[9]===2342934));
    assert(!badge(report,j,'stun'),
     'BKB native starts with Stomp one frame before the later combat-log immunity; expired stun does not resume');
   }
   if(id==='9168162408'){
    if(t<1885333){assert.ok(badge(report,actor,'cart'));assert.equal(report.connections.filter(c=>c.key===mount).length,0)}
    else assert.ok(!badge(report,actor,'cart'));
   }
   if(id==='9166966955'){
    const c=report.connections.find(c=>c.key===mount),passenger=slot('kez');
    if(t>=2301100&&t<2304634){
     assert.equal(c?.target,passenger);
     assert.ok(badge(report,passenger,'passenger'));
     assert.ok(badge(report,actor,'cart'));
     assert.notDeepEqual(c.origin,c.dest);
     assert.equal(at(t/1000,'dire').connections.filter(c=>c.key===mount).length,0);
    }else {assert.ok(!c);assert.ok(!badge(report,passenger,'passenger'));}
   }
   if(id==='9164874958'){
    const link=report.connections.find(c=>c.key===mount);
    if(t===2511867||t===2564200){
     const j=slot(t===2511867?'slark':'windrunner');
     assert.equal(link?.target,j);
     assert.ok(badge(report,j,'passenger'));
    }else assert.ok(!link);
   }
   if(id==='9169299987'){
    if(t===2203567||t===2579367)assert.ok(badge(report,actor,'cart'));
    else assert.ok(!badge(report,actor,'cart'));
    assert.equal(report.connections.filter(c=>c.key===mount).length,0);
   }
   if(id==='9167659908')assert.ok(of(report.hits,edge).some(h=>h.target===slot('phantom_lancer')));
  }
  results.push({id,stomp:by(stomp).length,warning:warning.length,impact:impact.length,stuns:stuns.length,
   edge:by(edge).length,stamp:counts.length,full:counts.filter(n=>n===5).length,partial:counts.filter(n=>n<5).length,
   recipients:team.length,workHorse:cartBuffs.length,rides:statuses(mount).length,
   hits:Object.fromEntries([stomp,edge,stamp].map(k=>[k,b.hits.filter(r=>r[2]===actor&&r[3]>=0&&
    raw.teams[r[3]]!==raw.teams[actor]&&keys(r)===k&&r[9]>0&&!(r[12]&(32|128))).length]))});
 }
 console.log(JSON.stringify(results,null,2));
}
synthetic();
console.log('Centaur: independent controls, evidence-gated ride, early cutoff, fog, rewind and filters pass');
if(process.argv[2])audit(process.argv[2]);
