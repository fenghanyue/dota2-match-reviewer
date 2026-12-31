// Production scene model tests for Tidehunter: deterministic synthetic edge
// cases plus optional audit over all 10 real 7.42 DEM exports.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const tide='tidehunter',
 gush='tidehunter_gush',
 kraken='tidehunter_kraken_shell',
 anchor='tidehunter_anchor_smash',
 ravage='tidehunter_ravage',
 dead='tidehunter_dead_in_the_water',
 innate='tidehunter_leviathans_catch',
 fish='item_tidehunter_fish',
 krakenBoost='modifier_'+kraken+'_boost',
 krakenPurge='tidehunter_kraken_shell_purge',
 anchorAuto='tidehunter_anchor_hero',
 ravageMod='modifier_'+ravage,
 gushMod='modifier_'+gush,
 anchorMod='modifier_'+anchor,
 deadMod='modifier_'+dead,
 bkbMod='modifier_black_king_bar_immune',
 bkb='item_black_king_bar',
 lotus='item_lotus_orb';
const of=(rows,k)=>rows.filter(r=>r.key===k);
const badge=(s,j,d)=>s.badges.get(j)?.find(m=>m.detail==='tide-'+d);
function fixture(){
 const heroNames=[tide,'sven','viper','oracle','furion'],teams=[2,3,3,3,3];
 const names=[gush,kraken,anchor,ravage,dead,innate,fish,krakenBoost,krakenPurge,anchorAuto,ravageMod,gushMod,anchorMod,deadMod,bkbMod,bkb,lotus,'modifier_stunned','sven_storm_bolt'];
 const nm=k=>names.indexOf(k),tick=t=>Math.round(t*.03);
 const casts=[],hits=[],links=[],regions=[],flights=[],events=[];
 const cast=(t,k,target=-1,flags=0,mask=15,x=12000,y=13000)=>{
  casts.push([t,nm(k),0,target,mask,500,601+nm(k),target<0?0:500+target,
   tick(t),4,flags,target<0?5:6,0,x,y,0,target<0?0:1,target<0?14000:13200,13000,t]);
  return casts.length-1;
 };
 const dmg=(t,k,target,amount=120,flags=0,mask=15)=>hits.push([t,nm(k),0,target,mask,13000+target*100,13000,tick(t),500+target,amount,0,0,flags,-1]);
 const mod=(t,end,kind,skill,target,normal=end-t,mask=15,source=0)=>{
  const serial=links.length+1;
  links.push([t,target,nm(kind),source,0,serial,500+target,500+source,nm(skill),end,normal,601+nm(skill),mask]);
  return serial;
 };
 // 0.4s: Normal Gush tracking projectile to Sven, hits at 0.7s, debuff stays off map.
 const gushCast=cast(400,gush,1,0,15);
 flights.push([400,700,nm(gush),0,1,1,gushCast,500,501,8001,12000,13000,2500,[0,12000,13000,300,13200,13000],15,4,601+nm(gush)]);
 dmg(700,gush,1,240);
 events.push([tick(700),.7,'modifier_add',tide,'sven',gushMod,0,4.5,null,gush,15,null,0]);
 // 1.0s: Scepter linear Gush wave (width 320 with AoE bonus), hits Viper at 1.2s.
 const scepterCast=cast(1000,gush,-1,2,15);
 flights.push([1000,2700,nm(gush),0,-1,2,scepterCast,500,0,8002,12000,13000,1500,0,0,0,2600,1500,320,320,0]);
 dmg(1200,gush,2,260);
 // 2.0s: Kraken Shell active (4s -> early end at 5.2s) + simultaneous passive strong dispel at 2.6s.
 cast(2000,kraken,-1,0,15);
 mod(2000,5200,krakenBoost,kraken,0,4000,15);
 // Unrelated BKB dispel at 1.6s must NOT create krakenPurges (shows generic purge instead).
 events.push([tick(1500),1.5,'modifier_add','sven',tide,'modifier_stunned',0,2,null,'sven_storm_bolt',15,null,0]);
 events.push([tick(1600),1.6,'modifier_remove','sven',tide,'modifier_stunned',0,2,null,'sven_storm_bolt',15,null,1,bkb]);
 // Real Kraken Shell strong dispel at 2.6s while active Kraken Shell is live.
 links.push([2600,0,nm(krakenPurge),0,0,0,500,500,nm(kraken),2600,0,601+nm(kraken),15,1]);
 events.push([tick(2500),2.5,'modifier_add','sven',tide,'modifier_stunned',0,2,null,'sven_storm_bolt',15,null,0]);
 events.push([tick(2600),2.6,'modifier_remove','sven',tide,'modifier_stunned',0,2,null,'sven_storm_bolt',15,null,1,kraken]);
 // 3.0s: Manual Anchor Smash (radius 445 with Leviathan's Catch stacks) + same-tick talent auto smash (dedup).
 const smashManual=cast(3000,anchor,-1,0,15,12100,13000);
 regions.push([3000,3000,smashManual,500,12100,13000,445,0,15,2063,3000,[],[],0,3000,0,0,0,3000]);
 links.push([3000,0,nm(anchorAuto),0,0,0,500,500,nm(anchor),3000,0,601+nm(anchor),15,445]);
 dmg(3000,anchor,1,190);
 events.push([tick(3000),3.0,'modifier_add',tide,'sven',anchorMod,0,6,null,anchor,15,null,0]);
 // 3.8s: Standalone level-20 talent cleanse auto Anchor Smash (no manual cast).
 links.push([3800,0,nm(krakenPurge),0,0,0,500,500,nm(kraken),3800,0,601+nm(kraken),15,1]);
 links.push([3800,0,nm(anchorAuto),0,0,0,500,500,nm(anchor),3800,0,601+nm(anchor),15,465]);
 dmg(3800,anchor,1,190);
 // 4.5s: Leviathan's Catch innate stack + eating fish (must stay off map!).
 cast(4500,fish,-1,0,15);
 cast(4500,innate,-1,0,15);
 events.push([tick(4500),4.5,'modifier_add',tide,tide,'modifier_'+fish,0,.3,null,fish,15,null,0],
             [tick(4800),4.8,'modifier_remove',tide,tide,'modifier_'+fish,0,.3,null,fish,15,null,0]);
 // 6.0s: Ravage fixed center (12000,13000), radius 1310 (Shiva's), travel 1807ms (6000..7807).
 // Tidehunter walks to (12800,13000) by 6.5s — shockwave center MUST remain (12000,13000).
 const ravCast=cast(6000,ravage,-1,0,15,12000,13000);
 regions.push([6000,7807,ravCast,500,12000,13000,1310,1807,15,142,6000,[],[],1,6000,0,0,0,6000]);
 // Staggered real hero stuns:
 // Sven at 6.000s (normal 2.4s -> BKB immune 6.6..7.0s -> resumes until 8.4s).
 mod(6000,8400,ravageMod,ravage,1,2400,15);
 links.push([6600,1,nm(bkbMod),1,0,501,501,501,nm(bkb),7000,400,750,15]);
 // Viper at 6.500s with level-25 +1s talent (3.4s), dispelled early at 7.400s.
 mod(6500,7400,ravageMod,ravage,2,3400,15);
 // Oracle at 7.100s with status resistance (1.2s, 7.1..8.3s).
 mod(7100,8300,ravageMod,ravage,3,1200,15);
 // Furion (slot 4) has NO modifier_tidehunter_ravage even though nearby -> must NEVER show stun.
 // 8.5s: Dead in the Water cast & flight (8.5..8.8s), lands at 8.8s on Sven.
 // Dragged from (13200,13000) -> (13500,13200), HP drops 16 -> 12 -> 4, destroyed early at 11.0s.
 const deadCast=cast(8500,dead,1,4,15,12800,13000);
 flights.push([8500,8800,nm(dead),0,1,1,deadCast,500,501,8003,12800,13000,1400,[0,12800,13000,300,13200,13000],15,1,601+nm(dead)]);
 // Second cast at 9.2s blocked/dodged -> flight ends at 9.4s with NO tideAnchors entry.
 const blockedDead=cast(9200,dead,2,4,15,12800,13000);
 flights.push([9200,9400,nm(dead),0,2,1,blockedDead,500,502,8004,12800,13000,1400,[0,12800,13000,200,13800,13000],15,2,601+nm(dead)]);
 // Fog-isolated Ravage & Anchor at 11.5s: Tidehunter hidden from Dire (mask=5).
 const fogRav=cast(11500,ravage,-1,0,5,11000,12000);
 regions.push([11500,13224,fogRav,500,11000,12000,1250,1724,5,142,11500,[],[],1,11500,0,0,0,11500]);
 mod(11600,13000,ravageMod,ravage,1,2400,5);
 // Fog-created anchor at 11.5s (anchorMask=5, targetMask=5), discovered by Dire at 12.2s (mask=15) while target Oracle stays fogged.
 const fogDead=cast(11500,dead,3,4,5,11000,12000);
 const tideAnchors=[
  [8800,11000,deadCast,0,1,9001,13200,13000,10000,15,15,[8800,13200,13000,15,16,9500,13500,13200,15,12,10200,13600,13300,15,4]],
  [11500,13500,fogDead,0,3,9002,11200,12100,10000,5,5,[11500,11200,12100,5,16,12200,11250,12150,15,16]]
 ];
 const frame=(tx,tMask,oMask=15)=>[
  [tx,13000,100,100,100,100,1,tMask,[],[]],
  [13200,13000,100,100,100,100,1,15,[],[]],
  [13800,13000,100,100,100,100,1,15,[],[]],
  [12400,13000,100,100,100,100,1,oMask,[],[]],
  [12100,13000,100,100,100,100,1,15,[],[]]
 ];
 return {id:'9588888888',duration:14,mapBuild:'dota_v7055',heroNames,teams,events,
  frames:[[0,0,frame(12000,15)],[90,3,frame(12100,15)],[180,6,frame(12000,15)],[195,6.5,frame(12800,15)],
   [255,8.5,frame(12800,15)],[345,11.5,frame(11000,5,5)],[366,12.2,frame(11000,5,5)]],
  battle:{version:1,names,casts,hits,links,regions,flights,tideAnchors,
   innates:[[0,14000,0,500,601+nm(innate),nm(innate),nm(innate),1,5]],
   life:heroNames.map(()=>[0,1]),paths:heroNames.map(()=>[]),moves:[],connections:[],globals:[],channels:[],shields:[],
   diagnostics:{tidehunterEvidence:1}}};
}
function synthetic(){
 const data=fixture(),{at,index,run}=load(data),p=index.p;
 // 1. Gush normal tracking + Scepter linear wave; debuff stays off map.
 assert.equal(of(at(.5).flights,gush).length,1);
 assert.equal(of(at(.5,'rad').flights,gush).length,1,'own tracking Gush visible to caster side');
 assert.equal(of(at(.5,'dire').flights,gush).length,0,'observer tracking flight hidden to enemy');
 assert.equal(of(at(.7).hits,gush).length,1);
 assert.equal(at(.8).badges.get(1),undefined,'Gush debuff stays in hero detail only');
 const wave=of(at(1.2).flights,gush)[0];
 assert.ok(wave&&wave.cone&&wave.cone[2]===320&&wave.cone[3]===320,'Scepter Gush linear wave width');
 assert.equal(of(at(1.2,'rad').flights,gush).length,1,'Scepter Gush wave visible to caster side');
 assert.equal(of(at(1.2,'dire').flights,gush).length,0);
 assert.equal(of(at(1.2).hits,gush).length,1);
 // 2. Kraken Shell active 4s countdown + passive strong dispel + simultaneous display + BKB exclusion.
 assert.equal(badge(at(2.0),0,'kraken')?.remaining,'4.0');
 assert.equal(badge(at(5.199),0,'kraken')?.remaining,'0.8');
 assert.equal(badge(at(5.2),0,'kraken'),undefined,'active Kraken Shell clears immediately on early end');
 assert.equal(at(1.6).krakenPurges.length,0,'BKB dispel must NOT trigger Kraken Shell strong dispel');
 assert.ok(at(1.6).purges.has(0),'BKB dispel still uses generic purge cue');
 assert.equal(at(2.6).krakenPurges.length,1,'passive strong dispel fires');
 assert.equal(badge(at(2.6),0,'kraken')?.remaining,'3.4','active Kraken Shell and passive strong dispel coexist');
 assert.ok(!at(2.6).purges.has(0),'quietPurge prevents duplicate generic purge badge for Kraken Shell');
 assert.equal(at(3.499).krakenPurges.length,1,'strong dispel cue stays visible during 900ms');
 assert.equal(at(3.5).krakenPurges.length,0,'strong dispel cue fades after 900ms');
 // 3. Anchor Smash manual + level-20 talent auto + same-tick dedup + debuff off map.
 const m3=of(at(3.0).areas,anchor);
 assert.equal(m3.length,1,'same-tick manual and auto Anchor Smash deduplicate to one circle');
 assert.equal(m3[0].radius,445);assert.ok(!m3[0].auto,'manual Anchor Smash takes priority over same-tick auto');
 assert.equal(of(at(3.0).hits,anchor).length,1);
 assert.equal(at(3.1).badges.get(1),undefined,'Anchor Smash attack-reduction debuff stays in hero detail only');
 const auto38=of(at(3.8).areas,anchor);
 assert.equal(auto38.length,1,'standalone level-20 auto Anchor Smash renders AoE ring');
 assert.equal(auto38[0].radius,465);assert.equal(auto38[0].auto,true);
 assert.equal(at(3.8).krakenPurges.length,1,'cleanse purge and auto smash both show');
 // 4. Leviathan's Catch & fish stay off map and filter menu.
 assert.equal(of(at(4.5).casts,fish).length,0,'eating fish stays off map');
 assert.equal(of(at(4.5).casts,innate).length,0,'innate stays off map');
 const menu=index.choices(5,'all');
 assert.ok(!menu.items.has(fish),'fish excluded from item filter');
 assert.ok(!menu.groups.get(0)?.has(innate),'innate excluded from skill filter');
 const saved=JSON.stringify(p);
 for(const kind of ['state','item','skill'])run('BattleIndex').select(p,kind,'all');
 for(const side of ['all','rad','dire'])for(const t of [4.5,4.799,4.8,4.5]){
  const choices=index.choices(t,side);
  assert.ok(!choices.items.has(fish)&&!choices.states.has('modifier_'+fish),'eating fish stays out of filters');
  assert.ok(!at(t,side).badges.get(0)?.some(b=>b.kind==='modifier_'+fish||b.key===fish),'fish state stays off map');
 }
 Object.assign(p,JSON.parse(saved));
 // 5. Ravage fixed-center shockwave + per-hero staggered stuns + BKB immunity + early dispel + no geometric inference.
 const r6=of(at(6.0).areas,ravage);
 assert.equal(r6.length,1);assert.equal(r6[0].ravage,true);assert.equal(r6[0].radius,1310);
 assert.deepEqual(Array.from(r6[0].point),[12000,13000]);
 assert.deepEqual(Array.from(of(at(6.5).areas,ravage)[0].point),[12000,13000],'shockwave stays anchored at cast center after Tidehunter moves');
 assert.equal(of(at(6.0).casts,ravage).length,1,'Ravage cast cue retained');
 assert.equal(of(at(7.807).areas,ravage).length,0,'Ravage shockwave ends at travel completion');
 assert.equal(badge(at(6.0),1,'ravage')?.remaining,'2.4');
 assert.equal(badge(at(6.0),2,'ravage'),undefined,'Viper not stunned yet at 6.0s');
 assert.equal(badge(at(6.5),2,'ravage')?.remaining,'3.4','Viper stunned at 6.5s with level-25 +1s talent');
 assert.equal(badge(at(7.4),2,'ravage'),undefined,'Viper early dispel clears stun immediately');
 assert.equal(badge(at(7.1),3,'ravage')?.remaining,'1.2','Oracle stunned at 7.1s with status resistance');
 assert.equal(badge(at(6.5),4,'ravage'),undefined,'nearby hero without modifier never gets inferred stun');
 assert.equal(badge(at(6.6),1,'ravage'),undefined,'BKB debuff immunity hides Ravage stun');
 assert.ok(!at(6.6,'dire').badges.get(1)?.some(m=>m.rank===1),'BKB hides even generic stun in enemy view');
 assert.ok(badge(at(7.0),1,'ravage'),'remaining Ravage stun resumes when BKB ends');
 // 6. Dead in the Water flight -> post-landing anchor/chain/HP/timer -> drag -> destroy; blocked cast has no anchor.
 assert.equal(of(at(8.6).flights,dead).length,1);
 assert.equal(of(at(8.6).casts,dead).length,1,'Dead in the Water cast cue retained');
 assert.equal(at(8.799).tideAnchors.length,0,'no premature anchor before projectile lands');
 const a88=at(8.8).tideAnchors;
 assert.equal(a88.length,1);assert.deepEqual(Array.from(a88[0].point),[13200,13000]);assert.equal(a88[0].hp,16);assert.equal(a88[0].remaining,10000);
 assert.equal(of(at(8.8).areas,dead).length,0,'no extra persistent range circle for anchor');
 const a95=at(9.5).tideAnchors[0];
 assert.deepEqual(Array.from(a95.point),[13500,13200],'dragged anchor position updates');assert.equal(a95.hp,12,'4-bar HP updates');
 assert.equal(at(9.5).tideAnchors.length,1,'blocked cast at 9.2s creates no second anchor');
 assert.equal(at(10.2).tideAnchors[0].hp,4);
 assert.equal(at(11.0).tideAnchors.length,0,'destroyed anchor clears immediately');
 // 7. Strict fog isolation (Ravage cast in fog, anchor created in fog, hidden victim).
 assert.equal(of(at(11.6,'dire').areas,ravage).length,0,'fogged Ravage shockwave hidden from enemy');
 assert.equal(badge(at(11.6,'dire'),1,'ravage'),undefined,'fogged Ravage hides Tidehunter identity');
 assert.ok(at(11.6,'dire').badges.get(1)?.some(m=>m.key===null&&m.rank===1),'fogged Ravage falls back to generic stun');
 assert.equal(at(11.6,'dire').tideAnchors.length,0,'fogged anchor hidden from enemy');
 const disc=at(12.2,'dire').tideAnchors;
 assert.equal(disc.length,1,'discovered anchor appears once visible');
 assert.equal(disc[0].target,3,'tethered ally Oracle is visible to own team Dire');
 assert.equal(disc[0].remaining,10000-700,'tethered victim own team knows remaining duration');
 // When neither caster nor target belongs to observer (Oracle on Radiant, fogged from Dire):
 const third=fixture();third.teams[3]=2;
 const thirdDisc=load(third).at(12.2,'dire').tideAnchors;
 assert.equal(thirdDisc.length,1);assert.equal(thirdDisc[0].target,-1,'fogged target does not leak chain endpoint');
 assert.equal(thirdDisc[0].targetPoint,null);
 assert.equal(thirdDisc[0].remaining,0,'fog-discovered enemy anchor hides creation clock');
 // 8. Backward seek purity, filter overrides and layer toggles.
 const snap=JSON.stringify({a:at(6.5).areas,b:[...at(6.5).badges],c:at(9.5).tideAnchors});
 at(12.5);at(.5);
 assert.equal(JSON.stringify({a:at(6.5).areas,b:[...at(6.5).badges],c:at(9.5).tideAnchors}),snap,'backward seek parity');
 p.overrides['skill:'+ravage]=false;assert.equal(of(at(6.5).areas,ravage).length,0);assert.equal(badge(at(6.5),2,'ravage'),undefined);
 p.overrides['skill:'+dead]=false;assert.equal(at(9.5).tideAnchors.length,0);assert.equal(of(at(8.6).flights,dead).length,0);
 p.overrides['skill:'+kraken]=false;assert.equal(badge(at(2.6),0,'kraken'),undefined);assert.equal(at(2.6).krakenPurges.length,0);
 p.overrides['skill:'+anchor]=false;assert.equal(of(at(3.0).areas,anchor).length,0);assert.equal(of(at(3.8).areas,anchor).length,0);
 p.overrides['skill:'+gush]=false;assert.equal(of(at(1.2).flights,gush).length,0);assert.equal(of(at(.7).hits,gush).length,0);
 Object.keys(p.overrides).forEach(k=>delete p.overrides[k]);
 p.layers.areas=false;assert.equal(of(at(6.5).areas,ravage).length,0);assert.equal(at(9.5).tideAnchors.length,0);assert.equal(of(at(3.8).areas,anchor).length,0);
 p.layers.areas=true;p.layers.states=false;assert.equal(at(2.6).krakenPurges.length,0);assert.equal(badge(at(6.5),2,'ravage'),undefined);
 p.layers.states=true;p.layers.flights=false;assert.equal(of(at(1.2).flights,gush).length,0);assert.equal(of(at(8.6).flights,dead).length,0);
 // 9. Status icons in hero detail still expose Gush / Anchor Smash / Kraken Shell.
 assert.match(run('seekTime=0.8;view="all";statusIcons(1)'),/spell-tidehunter_gush/);
 assert.match(run('seekTime=3.1;view="all";statusIcons(1)'),/spell-tidehunter_anchor_smash/);
 assert.match(run('seekTime=2.6;view="all";statusIcons(0)'),/海妖外壳/);
 // 10. Malformed tideAnchors validation & legacy backwards compatibility.
 for(const [col,val] of [[1,14002],[5,0],[8,-1],[9,16],[10,16],[11,[8800,1,1,15]],[11,[8800,1,1,15,0]],[11,[8700,1,1,15,16]]]){
  const bad=fixture();bad.battle.tideAnchors[0][col]=val;
  assert.throws(()=>load(bad),/tideAnchors/,'invalid tideAnchors col '+col);
 }
 const legacy=fixture();delete legacy.battle.tideAnchors;delete legacy.battle.diagnostics;
 assert.doesNotThrow(()=>load(legacy),'legacy replay without tideAnchors or tidehunterEvidence loads cleanly');
}
function audit(dir){
 const total={games:0,gushNormal:0,gushScepter:0,gushHits:0,krakenActive:0,krakenPurges:0,krakenOverlap:0,
  anchorManual:0,anchorAuto:0,anchorSameTick:0,anchorRadiusMin:Infinity,anchorRadiusMax:0,
  ravages:0,ravageStuns:0,ravageStunMin:Infinity,ravageStunMax:0,
  deadCasts:0,anchors:0,anchorsDragged:0,anchorsDamaged:0,anchorsEarly:0,boundaries:0};
 const files=fs.readdirSync(dir).filter(f=>/^\d{10}\.json$/.test(f)).sort();
 for(const file of files){
  const d=JSON.parse(fs.readFileSync(path.join(dir,file))),tSlot=d.heroNames.indexOf(tide);
  if(tSlot<0)continue;
  total.games++;
  const {at,index,slot}=load(d),b=d.battle,nm=i=>b.names[i],own=d.teams[tSlot]===2?'rad':'dire';
  assert.equal(b.diagnostics?.tidehunterEvidence,1,file+' missing tidehunterEvidence');
  if(b.tideAnchors!=null)assert.ok(Array.isArray(b.tideAnchors),file+' malformed tideAnchors');
  const times=new Set(),sample=t=>{for(const m of [t-1,t,t+1])if(m>=0&&m<=d.duration*1000)times.add(m)};
  const casts=b.casts.map((c,i)=>({c,i,k:nm(c[1])})).filter(x=>x.c[2]===tSlot);
  const gushes=casts.filter(x=>x.k===gush),krakens=casts.filter(x=>x.k===kraken),
   anchorsC=casts.filter(x=>x.k===anchor),ravs=casts.filter(x=>x.k===ravage),deads=casts.filter(x=>x.k===dead);
  for(const {c,i} of gushes){
   if(c[10]&2)total.gushScepter++;else total.gushNormal++;
   const fl=b.flights.filter(f=>f[6]===i&&nm(f[2])===gush);
   if(c[10]&2&&fl.length){
    assert.equal(fl[0][5],2,file+' Scepter Gush must be linear '+c[0]);
    assert.ok(fl[0][18]>=260&&fl[0][18]===fl[0][19],file+' Scepter Gush width '+fl[0][18]);
   }
   sample(c[0]);
  }
  total.gushHits+=b.hits.filter(r=>r[2]===tSlot&&r[3]>=0&&d.teams[r[3]]!==d.teams[tSlot]&&nm(r[1])===gush&&r[9]>0&&!(r[12]&(32|128))).length;
  total.krakenActive+=krakens.length;
  const boostLinks=b.links.filter(l=>l[1]===tSlot&&l[3]===tSlot&&nm(l[2])===krakenBoost&&l[9]>l[0]);
  const purgeLinks=b.links.filter(l=>l[1]===tSlot&&l[3]===tSlot&&nm(l[2])===krakenPurge);
  assert.ok(boostLinks.length>=krakens.length,file+' active Kraken Shell missing modifier');
  total.krakenPurges+=purgeLinks.length;
  for(const l of purgeLinks){
   sample(l[0]);sample(l[0]+900);
   if(boostLinks.some(m=>m[0]<=l[0]&&l[0]<m[9])){
    total.krakenOverlap++;
    const s=at(l[0]/1000);
    assert.ok(badge(s,tSlot,'kraken')&&s.krakenPurges.some(q=>q.actor===tSlot),file+' overlap kraken+purge '+l[0]);
   }
  }
  const manualRegions=b.regions.filter(r=>nm(b.casts[r[2]][1])===anchor&&b.casts[r[2]][2]===tSlot&&(r[9]&2048));
  const autoLinks=b.links.filter(l=>l[1]===tSlot&&l[3]===tSlot&&nm(l[2])===anchorAuto);
  total.anchorManual+=anchorsC.length;total.anchorAuto+=autoLinks.length;
  assert.equal(manualRegions.length,anchorsC.length,file+' manual Anchor Smash region count');
  for(const r of manualRegions){
   assert.ok(r[6]>=350&&r[6]<=900,file+' manual Anchor radius '+r[6]);
   total.anchorRadiusMin=Math.min(total.anchorRadiusMin,r[6]);
   total.anchorRadiusMax=Math.max(total.anchorRadiusMax,r[6]);
   sample(r[0]);
  }
  for(const l of autoLinks){
   assert.ok(l[13]>=350&&l[13]<=900,file+' auto Anchor radius '+l[13]);
   total.anchorRadiusMin=Math.min(total.anchorRadiusMin,l[13]);
   total.anchorRadiusMax=Math.max(total.anchorRadiusMax,l[13]);
   sample(l[0]);
   if(manualRegions.some(r=>Math.abs(r[0]-l[0])<=70)){
    total.anchorSameTick++;
    const areas=of(at(l[0]/1000).areas,anchor).filter(a=>a.actor===tSlot);
    assert.equal(areas.length,1,file+' same-tick manual+auto Anchor Smash must deduplicate '+l[0]);
   }
  }
  const ravRegions=b.regions.filter(r=>nm(b.casts[r[2]][1])===ravage&&b.casts[r[2]][2]===tSlot);
  const ravStuns=b.links.filter(l=>l[3]===tSlot&&nm(l[2])===ravageMod&&l[9]>l[0]);
  assert.equal(ravRegions.length,ravs.length,file+' Ravage region count');
  total.ravages+=ravs.length;total.ravageStuns+=ravStuns.length;
  for(const r of ravRegions){
   assert.ok(r[6]>=1250,file+' Ravage 7.42 radius '+r[6]);
   assert.equal(r[1]-r[0],Math.round(r[6]*1000/725),file+' Ravage travel time');
   sample(r[0]);sample(r[1]);
  }
  for(const l of ravStuns){
   total.ravageStunMin=Math.min(total.ravageStunMin,l[10]);
   total.ravageStunMax=Math.max(total.ravageStunMax,l[10]);
   sample(l[0]);sample(l[9]);
  }
  total.deadCasts+=deads.length;
  for(const r of b.tideAnchors||[]){
   total.anchors++;
   const [from,end,,actor,target,handle,ix,iy,normal,,,track]=r;
   sample(from);sample(end);
   if(end-from<normal-100&&end<d.duration*1000)total.anchorsEarly++;
   let dragged=false,damaged=false;
   for(let j=0;j<track.length;j+=5){
    if(Math.hypot(track[j+1]-ix,track[j+2]-iy)>20)dragged=true;
    if(track[j+4]<16)damaged=true;
   }
   if(dragged)total.anchorsDragged++;
   if(damaged)total.anchorsDamaged++;
   for(const side of ['all',d.teams[actor]===2?'rad':'dire']){
    assert.ok(at(from/1000,side).tideAnchors.some(a=>a.handle===handle),file+' anchor present at '+from);
    assert.ok(!at(end/1000,side).tideAnchors.some(a=>a.handle===handle),file+' anchor gone at '+end);
   }
  }
  // Key clip audit: 9169339888 36:02.867 five-hero staggered Ravage (1.433s spread).
  if(file==='9169339888.json'){
   const f=slot('furion'),s=slot('sven'),o=slot('oracle'),w=slot('weaver'),v=slot('viper');
   const rav=of(at(2162.867).areas,ravage)[0];
   assert.ok(rav&&rav.ravage&&rav.radius===1310,'9169339888 36:02.867 Ravage radius 1310');
   const c0=rav.point.slice();
   assert.deepEqual(of(at(2164.3).areas,ravage)[0].point,c0,'9169339888 Ravage center remains fixed');
   assert.ok(badge(at(2162.867),f,'ravage'),'36:02.867 Furion stunned');
   assert.ok(!badge(at(2162.867),s,'ravage'),'36:02.867 Sven not stunned yet');
   assert.ok(badge(at(2163.0),s,'ravage'),'36:03.000 Sven stunned');
   assert.ok(!badge(at(2163.0),o,'ravage'),'36:03.000 Oracle not stunned yet');
   assert.ok(badge(at(2163.667),o,'ravage')&&badge(at(2163.7),o,'ravage'),'36:03.667/36:03.700 Oracle stunned');
   assert.ok(!badge(at(2163.667),w,'ravage'),'36:03.667 Weaver not stunned yet');
   assert.ok(badge(at(2163.733),w,'ravage')&&badge(at(2163.767),w,'ravage'),'36:03.733/36:03.767 Weaver stunned');
   assert.ok(!badge(at(2163.767),v,'ravage'),'36:03.767 Viper not stunned yet');
   assert.ok(badge(at(2164.267),v,'ravage')&&badge(at(2164.3),v,'ravage'),'36:04.267/36:04.300 Viper stunned');
   // Radiant view must NOT show fogged enemy heroes Oracle/Weaver/Viper!
   for(const h of [o,w,v])assert.equal(index.hero(h,2164300,'rad'),null,'Radiant fog hides enemy hero '+h);
   assert.equal(at(2164.3,'rad').badges.get(v),undefined,'Radiant fog hides Viper Ravage badge');
  }
  for(const ms of times){
   const s=at(ms/1000);
   assert.ok(!s.areas.some(a=>a.key===dead),file+' no persistent Dead in the Water range ring');
   assert.ok(!s.casts.some(c=>c.key===innate||c.key===fish),file+' no Leviathan fish/innate map cast');
  }
  total.boundaries+=times.size;
  console.log('PASS',file,times.size,'Tidehunter boundary checks');
 }
 assert.ok(total.games>0,'expected at least one Tidehunter game');
 console.log(JSON.stringify(total));
}
module.exports={synthetic};

function runFromCli(){
 synthetic();
  console.log('PASS Tidehunter synthetic fixture');
  if(process.argv[2])audit(process.argv[2]);
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
