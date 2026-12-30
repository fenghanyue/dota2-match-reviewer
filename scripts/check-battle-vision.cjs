// Read the masks in the actual exported rows independently of BattleIndex.
// Compare both teams with observer mode with every filter enabled.
// REPLAY_BOUNDARY_VISION=1 includes each visibility and effect boundary
// together with its preceding millisecond, not just a deterministic spread.
'use strict';
const assert=require('node:assert/strict');
function checkVision(d,model,boundaries=process.env.REPLAY_BOUNDARY_VISION==='1'){
 const {index,run,at}=model,{p}=index,b=d.battle;
 const saved=JSON.stringify(p);
 const api=run('BattleIndex'),frameIndex=run('Replay.frameIndex');
 for(const g of ['global','state','skill','item'])api.select(p,g,'all');
 p.layers.attacks=true;
 const atMs=t=>Math.floor(t*1000+.000001);
 const log=run('highlights.filter(e=>["death","tower","aegis","roshan","barracks","buyback"].includes(e[2]))');
 const times=new Set([0,atMs(d.duration)]);
 const moments=(list,n)=>{
  for(let i=0;i<list.length;i+=Math.max(1,Math.ceil(list.length/n))){
   const start=list[i][0];
   times.add(start);
   if(start>0)times.add(start-1);
   if(start+275<=atMs(d.duration))times.add(start+275);
  }
 };
 const tongues=new Map(),pulses=new Map();
 for(const row of b.regions){
  const c=b.casts[row[2]],key=b.names[c[1]];
  if(key==='largo_catchy_lick')tongues.set(row[2],row);
  if(key.startsWith('largo_song_'))pulses.set([c[0],c[2],key].join(':'),row);
 }
 moments([...tongues.values()],16);
 moments([...pulses.values()],16);
 moments((b.phases??[]).filter(r=>b.names[r[3]].startsWith('leshrac_')),20);
 moments(b.regions.filter(r=>b.names[b.casts[r[2]][1]]==='leshrac_split_earth'),20);
 moments(b.seerUnits||[],24);
 if(d.heroNames.some(k=>k==='luna'||k==='magnataur'||k==='mars')){
  moments(b.links.filter(r=>/^(luna_|magnataur_|mars_)/.test(b.names[r[8]])),32);
  moments(b.moves.filter(r=>/^(magnataur_|mars_)/.test(b.names[b.casts[r[2]][1]])),24);
  moments((b.phases||[]).filter(r=>b.names[r[3]]==='mars_bulwark'),12);
 }
 moments(b.actions||[],20);moments(b.casts,60);moments(b.regions,32);moments(b.channels,24);moments(b.flights,24);moments(b.hits,30);
 const venge='vengefulspirit_',vengeWave=venge+'wave_of_terror',vengeMissile=venge+'magic_missile',
  vengeSwap=venge+'nether_swap',vengeShade=venge+'command_aura';
 const shadeRows=(b.replicas||[]).filter(r=>b.names[r[7]]===vengeShade);
 const jumps=new Set(['marci_grapple','marci_companion_run','enchantress_bunny_hop']);
 for(const r of b.moves)if(jumps.has(b.names[b.casts[r[2]][1]])){
  times.add(r[0]);times.add(Math.floor((r[0]+r[1])/2));times.add(r[1]);
 }
 for(const r of b.links)if(/^(marci|enchantress|enigma)_/.test(b.names[r[8]])){
  times.add(r[0]);if(r[9]>=0)times.add(r[9]);
 }
 for(const r of b.hits)if(b.names[b.casts[r[13]]?.[1]]==='enchantress_bunny_hop')times.add(r[0]);
 // In 9166565166 a single Shadow Wave can log two heals at the
 // same position and time, with different masks. Exercise both teams.
 for(const r of b.hits)if(b.names[r[1]]==='dazzle_shadow_wave'&&(r[12]&(1<<20)))times.add(r[0]);
 // Include the last live packet and the removal, even in the short run.
 for(const r of b.windTargets||[])for(const ms of [r[0]-1,r[0],r[1]-1,r[1]])if(ms>=0)times.add(ms);
 const wards=[...(b.plagueWards||[])];
 const tombs=[...(b.deathTombs||[])];
 for(const z of b.regions){
  const c=b.casts[z[2]];
  if(b.names[c?.[1]]==='venomancer_plague_ward'&&(z[9]&17)===17)
   wards.push([z[0],z[1],null,c[2],z[3],z[4],z[5],z[7],z[8],0,z[11]]);
  if(b.names[c?.[1]]==='undying_tombstone'&&(z[9]&17)===17)
   tombs.push([Math.max(z[0],z[14],c[0]),z[1],null,c[2],z[3],z[4],z[5],z[7],z[8],0,z[11]]);
 }
 const missiles=new Map();
 for(const r of b.regions)if((r[9]&17)===17&&b.names[b.casts[r[2]]?.[1]]==='gyrocopter_homing_missile')
  (missiles.get(r[3])??missiles.set(r[3],[]).get(r[3])).push(r);
 const eligible=ms=>Number.isSafeInteger(ms)&&ms>=0&&ms<=Math.round(d.duration*1000)+1;
 const boundary=ms=>{
  if(!eligible(ms))return;
  times.add(ms);if(ms>0)times.add(ms-1);
 };
 for(const r of shadeRows){boundary(r[0]);boundary(r[1]);}
 for(const r of b.moves)if(b.names[b.casts[r[2]]?.[1]]===vengeSwap){boundary(r[0]);boundary(r[0]+649);boundary(r[0]+650);}
 for(const r of b.links)if(b.names[r[8]]===vengeMissile){boundary(r[0]);boundary(r[9]);}
 for(const r of b.venomancerStates||[]){boundary(r[0]);boundary(r[1]);}
 for(const r of wards){boundary(r[0]);boundary(r[1]);}
 for(const e of log)boundary(atMs(e[1]));
 // Check once on either side of the lock, boarding and launch packets.
 // A team can see the caster without knowing the target or each passenger.
 for(const r of b.links)if(['sniper_assassinate','sniper_concussive_grenade','tusk_snowball',
    'tusk_walrus_punch','tusk_walrus_kick','tusk_drinking_buddies'].includes(b.names[r[8]])){
  boundary(r[0]);boundary(r[9]);
  if(b.names[r[2]]==='modifier_tusk_snowball_movement')boundary(r[13]);
 }
 for(const r of b.flights)if(['sniper_assassinate','sniper_concussive_grenade'].includes(b.names[r[2]])){
  boundary(r[0]);boundary(r[1]);
 }
 for(const z of b.regions)if(['sniper_shrapnel','sniper_assassinate','sniper_concussive_grenade','tusk_ice_shards','tusk_walrus_kick'].includes(b.names[b.casts[z[2]]?.[1]])){
  boundary(z[0]);boundary(z[1]);boundary(z[14]);
 }
 for(const r of b.sunders||[]){boundary(r[0]);boundary(r[0]+1200)}
 for(const r of b.links)if(b.names[r[8]]?.startsWith('terrorblade_')){boundary(r[0]);boundary(r[9])}
 for(const [field,span] of [['spellSteals',760],['fadeBolts',470]]){
  const rows=b[field]||[];
  moments(rows,16);
  if(boundaries)for(const r of rows){boundary(r[0]);boundary(r[0]+span)}
 }
 const records=run('statuses').map(xs=>{
  const rows=new Map();
  for(const x of xs){
   if(!rows.has(x.kind))rows.set(x.kind,[]);
   rows.get(x.kind).push({from:atMs(x.from),end:atMs(x.end),mask:x.mask,actor:d.heroNames.indexOf(x.actor),source:x.vengeSource});
  }
  return rows;
 });
 if(boundaries){
  let previous=[];
  for(const [,t,heroes] of d.frames){
   if(heroes.some((r,j)=>r?.[7]!==previous[j]?.[7]))boundary(atMs(t));
   previous=heroes;
  }
  for(const rows of records)for(const xs of rows.values())for(const s of xs){boundary(s.from);boundary(s.end)}
  for(const list of b.life)for(let j=0;j<list.length;j+=2)boundary(list[j]);
  for(const a of b.actions||[]){boundary(a[0]);boundary(a[0]+760)}
  for(const c of b.casts){boundary(c[0]);boundary(c[19]);boundary(c[0]+(b.names[c[1]].startsWith('item_')?1450:760))}
  for(const r of b.links)if(/^(rattletrap|alchemist|spirit_breaker|dragon_knight|luna|magnataur|mars)_/.test(b.names[r[8]])){boundary(r[0]);boundary(r[9]);}
  for(const r of b.phases||[])if(['spirit_breaker_nether_strike','mars_bulwark'].includes(b.names[r[3]])){boundary(r[0]);boundary(r[1]);}
  for(const z of b.regions){
   for(const col of [0,1,10,14,18])boundary(z[col]);
   for(const col of [11,12])for(let j=0;j<z[col].length;j+=4)boundary(z[col][j]);
  }
  for(const list of [b.channels,b.flights,b.moves,b.connections||[]])for(const r of list){boundary(r[0]);boundary(r[1])}
  for(const h of b.hits){
   boundary(h[0]);boundary(h[0]+360);
   if(b.names[h[1]]==='luna_lucent_beam')boundary(h[0]+260);
  }
  for(const rows of missiles.values())for(const r of rows)boundary(r[22]);
  for(const r of b.ioSpirits||[]){
   boundary(r[0]);boundary(r[1]);
   for(let i=0;i<r[5].length;i+=3)boundary(r[5][i]);
  }
  for(const r of b.ioTethers||[])for(const t of r[5])boundary(t);
  for(const r of b.relocates||[]){boundary(r[0]);boundary(r[1]);if(r[3]===1||r[3]===3)boundary(r[0]+1040);}
  for(const row of b.globals)boundary(row[0]);
  for(const row of b.shields)boundary(row[0]);
  for(const r of b.venomancerStates||[])for(let i=0;i<r[11].length;i+=4)boundary(r[11][i]);
  for(const r of [...(b.deathWards||[]),...tombs,...wards]){
   boundary(r[0]);boundary(r[1]);
   if(Array.isArray(r[10]))for(let i=0;i<r[10].length;i+=4)boundary(r[10][i]);
  }
  for(const row of b.windTargets||[])for(let j=0;j<row[10].length;j+=7)boundary(row[10][j]);
  for(const [from,end,,,track,hp] of b.spiritBears||[]){
   boundary(from);boundary(end);
   for(let i=0;i<track.length;i+=4)boundary(track[i]);
   for(let i=0;i<hp.length;i+=2)boundary(hp[i]);
  }
  for(const row of b.dazzleProjection||[]){
   boundary(row[0]);boundary(row[1]);
   for(let j=0;j<row[7].length;j+=7)boundary(row[7][j]);
  }
  for(const row of [...(b.silencerStates||[]),...(b.brewStates||[])]){
   boundary(row[0]);boundary(row[1]);
   for(let j=0;j<row[11].length;j+=4)boundary(row[11][j]);
  }
  // Test both sides of every effect lifetime plus each recorded change of
  // visibility. Positions are audited against the raw row at each sample.
  for(const row of b.phoenixCues||[]){
   boundary(row[0]);boundary(row[1]);
   let prior=-1;
   for(let j=0;j<row[10].length;j+=6){
    const mask=row[10][j+3];if(mask!==prior)boundary(row[10][j]);prior=mask;
   }
  }
  for(const row of b.earthSpiritStates||[]){
   boundary(row[0]);boundary(row[1]);
   for(let j=0;j<row[11].length;j+=4)boundary(row[11][j]);
  }
  for(const row of b.earthSpiritFlows||[]){
   boundary(row[0]);boundary(row[1]);
   if(row[3]===0){boundary(row[6]);if(row[7]>=0)boundary(row[7]);}
   for(let j=0;j<row[14].length;j+=4)boundary(row[14][j]);
  }
  for(const row of b.medusaGaze||[]){
   boundary(row[0]);boundary(row[1]);
   if(Array.isArray(row[13]))for(let j=0;j<row[13].length;j+=4)boundary(row[13][j]);
  }
  for(const row of b.links)if(b.names[row[2]]?.startsWith('modifier_troll_warlord_')){
   boundary(row[0]);boundary(row[9]);
  }
  for(const row of b.links){
   const m=b.names[row[2]];
   if(m==='tidehunter_kraken_shell_purge'){boundary(row[0]);boundary(row[0]+900);}
   else if(m==='tidehunter_anchor_hero'){boundary(row[0]);boundary(row[0]+275);}
   else if(m==='modifier_tidehunter_kraken_shell_boost'||m==='modifier_tidehunter_ravage'){boundary(row[0]);boundary(row[9]);}
  }
  for(const row of b.tideAnchors||[]){
   boundary(row[0]);boundary(row[1]);
   if(Array.isArray(row[11]))for(let j=0;j<row[11].length;j+=5)boundary(row[11][j]);
  }
 }
 let globals=0,pins=0,marks=0,cues=0,hidden=0,redacted=0;
 const visible=(mask,team)=>Number.isInteger(mask)&&((team===2?5:10)&mask)===(team===2?5:10);
 const conceal=b.links.filter(r=>b.names[r[2]]==='modifier_phantom_assassin_blurred');
 for(const r of conceal){boundary(r[0]);boundary(r[9])}
 const known=(slot,t,team)=>slot>=0&&(d.teams[slot]===team||
   !conceal.some(r=>r[1]===slot&&r[0]<=t&&(r[9]<0||r[9]>t))&&
   visible(d.frames[frameIndex(d.frames,t/1000)]?.[2]?.[slot]?.[7],team));
 // Check the count against independent victim records, including
 // same-packet dispels that have a movement but no surviving stun.
 const gathered=new Map(),eclipses=[];
 function gather(cast,target,start,mask){
  const c=b.casts[cast];
  if(b.names[c?.[1]]!=='magnataur_reverse_polarity'||target<0||d.teams[c[2]]===d.teams[target])return;
  if(!gathered.has(cast))gathered.set(cast,[]);
  gathered.get(cast).push({target,start,mask});
 }
 for(const r of b.links)if(b.names[r[2]]==='modifier_magnataur_reverse_polarity_stun')gather(r[13],r[1],r[0],r[12]);
 for(const m of b.moves)if(m[11]===0&&m[0]===m[1])gather(m[2],m[3],m[0],m[8]);
 for(const z of b.regions){
  const c=b.casts[z[2]];
  if(b.names[c?.[1]]==='luna_eclipse'&&d.heroNames[c[2]]==='luna'&&!(c[10]&33))eclipses.push(z);
 }
 const summons=b.regions.filter(r=>(r[9]&16)&&b.names[b.casts[r[2]][1]]==='lone_druid_spirit_bear');
 function visibleBear(t,team){
  const life=b.spiritBears?.find(r=>r[0]<=t&&t<r[1]);
  if(!life)return null;
  const [from,,owner,handle,path,hp]=life;
  const z=path.length?null:summons.find(r=>r[0]===from&&r[3]===handle);
  const sample=(a,n)=>{
   let l=0,h=a.length/n;
   while(l<h){const m=(l+h)>>>1;if(a[m*n]<=t)l=m+1;else h=m;}
   return l?a.slice((l-1)*n+1,l*n):null;
  };
  const [x,y,mask]=z?sample(z[11],4)??[z[4],z[5],z[8]]:sample(path,4);
  if(d.teams[owner]!==team&&!visible(mask,team))return null;
  return {handle,owner,from,point:[x,y],hp:sample(hp,2)[0]};
 }
 // Dance immunity starts before the formal cast. Check its actual
 // modifier packet and both visibility samples rather than a future cast.
 const observedDance=(item,t,team)=>{
  if(item.key!=='kez_raptor_dance'||item.cast!=null||!item.bar)return false;
  const from=t-item.elapsed,j=item.actor;
  const matches=b.links.filter(r=>r[1]===j&&r[3]===j&&r[0]===from&&
   b.names[r[2]]==='modifier_kez_raptor_dance_immune'&&b.names[r[8]]===item.key);
  const seen=mask=>team==null||d.teams[j]===team||visible(mask,team)&&known(j,from,team)&&known(j,t,team);
  if(matches.length)return matches.some(r=>(r[9]<0||r[9]>t)&&seen(r[12]));
  return records[j].get('modifier_kez_raptor_dance_immune')?.some(r=>
   r.actor===j&&r.from===from&&t<r.end&&seen(r.mask));
 };
 // Gaze is indexed as an active self state rather than inferred from
 // the cast log. Require that exact state row and independently compare its
 // live location; the opposing team must know the owner from start to now.
 const observedGaze=(item,t,team)=>{
  if(item.key!=='medusa_stone_gaze'||item.cast!==-1||item.from==null)return false;
  const point=index.hero(item.actor,t,team==null?'all':team===2?'rad':'dire');
  if(!point||point[0]!==item.point?.[0]||point[1]!==item.point?.[1])return false;
  return (b.medusaGaze||[]).some(r=>r[2]===0&&r[0]===item.from&&r[0]<=t&&t<r[1]&&
   r[3]===item.actor&&r[4]===item.actor&&r[5]===r[6]&&r[12]===item.radius&&
   (team==null||d.teams[item.actor]===team||visible(r[11],team)&&known(item.actor,r[0],team)&&known(item.actor,t,team)));
 };
 const observedTideAuto=(item,t,team)=>{
  if(item.key!=='tidehunter_anchor_smash'||!item.auto||item.cast!==-1||item.from==null)return false;
  return (b.links||[]).some(r=>b.names[r[2]]==='tidehunter_anchor_hero'&&b.names[r[8]]==='tidehunter_anchor_smash'&&
   r[0]===item.from&&r[0]<=t&&t<r[0]+275&&r[1]===item.actor&&r[3]===item.actor&&r[6]===item.owner&&r[13]===item.radius&&
   (team==null||d.teams[item.actor]===team||visible(r[12],team)&&known(item.actor,r[0],team)&&known(item.actor,t,team)));
 };
 // Some Monkey King facts are observed by an entity/particle in the
 // packet clock one tick before the combat log. Require the matching
 // active source row; no exception for an opponent or future outcome.
 const observedOrbit=(item,t,team)=>{
  if(item.key!=='wisp_spirits'||!item.orbit)return false;
  const own=team==null||team===d.teams[item.actor],side=team==null?'all':team===2?'rad':'dire';
  const p=index.hero(item.actor,t,side);
  if(!p||p[0]!==item.point[0]||p[1]!==item.point[1])return false;
  const r=(b.ioSpirits||[]).find(r=>r[0]===item.from&&r[0]<=t&&t<r[1]&&r[2]===item.actor&&r[3]===item.owner);
  if(!r)return false;
  const track=r[5];
  let lo=0,hi=track.length/3;
  while(lo<hi){const mid=(lo+hi)>>>1;if(track[3*mid]<=t)lo=mid+1;else hi=mid;}
  if(!lo||item.radius<=0)return false;
  const i=3*(lo-1),r0=track[i+1];
  if(!own)return track[i+2]>0&&track[i+2]===item.radius;
  if(i+3>=track.length||track[i+3]-track[i]>70||Math.abs(track[i+4]-r0)>25)return item.radius===r0;
  const fraction=(t-track[i])/(track[i+3]-track[i]);
  return Math.abs(item.radius-(r0*(1-fraction)+track[i+4]*fraction))<1e-6;
 };
 const observedBeforeCast=(item,c,t,team)=>{
  if(c&&item.key==='tusk_ice_shards'&&b.names[c[1]]===item.key&&item.from<=t&&c[0]-item.from<=70&&
     (team==null||d.teams[c[2]]===team)&&item.stones?.length===7)
   return b.regions.some(r=>r[2]===item.cast&&r[0]===item.from&&r[1]>t&&(r[9]&10)===10&&r[15]===item.owner)&&
    b.flights.some(f=>f[6]===item.cast&&f[5]===2&&f[7]===c[5]&&f[1]===item.from);
  if(c&&item.key==='wisp_relocate'&&d.heroNames[c[2]]==='wisp'&&
     (team==null||d.teams[c[2]]===team)&&c[0]-t<=100&&item.elapsed!=null)
   return (b.relocates||[]).some(r=>r[2]===item.cast&&r[3]===0&&r[0]<=t&&t<r[1]&&t-r[0]===item.elapsed);
  if(c&&item.key==='witch_doctor_death_ward'&&c[0]-t<=70&&item.elapsed!=null&&
     d.heroNames[c[2]]==='witch_doctor'&&(team==null||d.teams[c[2]]===team))
   return b.channels.some(r=>r[2]===item.cast&&r[0]<=t&&t<r[1]&&t-r[0]===item.elapsed);
  if(!c||c[0]-t>70||!b.heroMarks||team!=null&&d.teams[c[2]]!==team)return false;
  const hero=d.heroNames[c[2]];
  const stolen=hero==='rubick'&&(c[10]&33)===1&&c[5]>0&&c[6]>0&&b.names[c[1]]===item.key;
  if(!stolen&&hero!=='monkey_king'&&!(hero==='morphling'&&item.key==='monkey_king_primal_spring'))return false;
  if(item.key==='monkey_king_primal_spring'&&item.elapsed!=null&&item.outcome==null)
   return b.channels.some(r=>r[2]===item.cast&&r.length>=11&&(!stolen||r[4]===c[6]&&r[8]===c[8])&&r[0]<=t&&t<r[1]&&t-r[0]===item.elapsed);
  return item.key==='monkey_king_wukongs_command'&&item.from!=null&&
   b.regions.some(r=>r[2]===item.cast&&(r[9]&10)===10&&r[0]<=t&&t<r[1]&&r[14]<=t);
 };
 const kez=d.heroNames.indexOf('kez'),clinkz=d.heroNames.indexOf('clinkz');
 const archers=new Map();
 for(const r of b.regions)if(b.names[r[25]]==='npc_dota_clinkz_skeleton_archer'){
  if(!archers.has(r[3]))archers.set(r[3],[]);
  archers.get(r[3]).push(r);
 }
 const breaker=d.heroNames.indexOf('spirit_breaker');
 function observedBreaker(item,t,team){
  if(item.sbPrep){
   const row=(b.phases||[]).find(r=>r[0]===item.from&&r[0]<=t&&t<r[1]&&r[2]===breaker&&
    b.names[r[3]]==='spirit_breaker_nether_strike'&&r[12]===0);
   assert.ok(row&&item.elapsed===t-row[0]&&item.actor===breaker,d.id+' unobserved Nether Strike wind-up');
   if(team)assert.ok(d.teams[breaker]===team&&known(breaker,t,team),d.id+' private Nether Strike wind-up');
   return true;
  }
  if(item.key==='spirit_breaker_greater_bash'&&item.source===breaker&&item.origin){
   const row=b.links.find(r=>r[0]===item.from&&r[1]===item.actor&&r[3]===breaker&&
    b.names[r[2]]==='modifier_spiritbreaker_greater_bash_knockback');
   const hit=b.hits.find(r=>Math.abs(r[0]-item.from)<=35&&r[2]===breaker&&r[3]===item.actor&&
    b.names[r[1]]==='spirit_breaker_greater_bash'&&!(r[12]&(32|128)));
   assert.ok((row||hit)&&item.from<=t,d.id+' unobserved Greater Bash');
   if(team)assert.ok(d.teams[breaker]===team&&known(item.actor,item.from,team)&&known(item.actor,t,team),d.id+' hidden Bash movement');
   return true;
  }
  return false;
 }
 for(const t of [...times].sort((a,b)=>a-b)){
  const all=at(t/1000);
  for(const item of [...all.casts,...all.toggles,...all.channels,...all.areas,...all.moves,...all.connections]){
   if(item.cast===null&&all.toggles.includes(item)){
    assert.ok(b.links.some(l=>l[0]===0&&l[1]===item.actor&&b.names[l[8]]===item.key),d.id+' opening source');
    continue;
   }
   if(observedBreaker(item,t)||observedDance(item,t)||observedGaze(item,t)||observedOrbit(item,t)||observedTideAuto(item,t))continue;
   const c=b.casts[item.cast];
   assert.ok(c&&(c[0]<=t||observedBeforeCast(item,c,t)),d.id+' early observer cue at '+t);
   if(item.aim)assert.ok((c[19]??c[0])<=t,d.id+' early observer target');
  }
  for(const a of all.actions)assert.ok(a.at<=t&&t<a.at+760,d.id+' action time');
   for(const f of all.phoenixCues||[])assert.ok(f.from<=t,d.id+' future Phoenix cue');
  const expected=JSON.stringify(all.globals);
  for(const e of all.globals){
   assert.ok(e.at<=t,d.id+' early public cue');
   assert.equal(all.globals.filter(g=>g.eventId===e.eventId).length,1,d.id+' repeated event');
  }
  globals+=all.globals.length;
  for(const [side,team] of [['rad',2],['dire',3]]){
   const s=at(t/1000,side);
   assert.equal(JSON.stringify(s.globals),expected,d.id+' public mismatch at '+t);
   for(const cue of s.phoenixCues||[]){
    if(cue.kind===6){assert.ok(known(cue.target,t,team),d.id+' hidden supernova stun');continue;}
    const row=(b.phoenixCues||[]).find(r=>r[0]===cue.from&&r[2]===cue.kind&&r[4]===cue.actor&&r[5]===cue.handle&&r[3]===cue.cast);
    assert.ok(row&&row[0]<=t,d.id+' unbound Phoenix cue');
    const track=row[10],ally=d.teams[cue.actor]===team;
    let i=-6;while(i+6<track.length&&track[i+6]<=t)i+=6;
    assert.ok(i>=0&&(ally||visible(track[i+3],team)),d.id+' Phoenix effect through fog');
    assert.deepEqual(Array.from(cue.point),track.slice(i+1,i+3));
    if(cue.kind===3)assert.ok(ally,d.id+' observer-only fire impact shared');
    if(cue.kind===0){
     if(t<row[1])assert.equal(cue.result,-1);
     let first=0;if(!ally)for(let j=0;j<=i;j+=6)if(!visible(track[j+3],team))first=j+6;
     const trail=[];
     for(let j=first;j<=i;j+=6){
      const point=track.slice(j+1,j+3);
      if(!trail.length||point.some((v,k)=>v!==trail.at(-1)[k]))trail.push(point);
     }
     assert.deepEqual(Array.from(cue.points,p=>Array.from(p)),trail,d.id+' Phoenix trail crossed hidden interval');
    }
    if(cue.passenger>=0)assert.ok(cue.passenger===row[8]&&(ally||known(cue.passenger,row[0],team)),
     d.id+' hidden egg passenger');
   }
   for(const ball of s.snowballs||[]){
    const c=b.casts[ball.cast];
    assert.ok(c&&b.names[c[1]]==='tusk_snowball'&&c[0]<=t&&known(ball.actor,c[0],team)&&
     known(ball.actor,t,team)&&all.snowballs.some(x=>x.cast===ball.cast),d.id+' hidden Snowball at '+t);
    if(ball.target!=null)assert.ok(ball.target===c[3]&&known(ball.target,t,team),d.id+' hidden Snowball target');
    for(const seat of ball.passengers){
     assert.ok(known(seat.target,t,team)&&(!seat.copy||d.teams[seat.target]===team),d.id+' hidden Snowball passenger');
     assert.ok(all.snowballs.find(x=>x.cast===ball.cast).passengers.some(v=>v.handle===seat.handle));
    }
   }
   for(const hero of ['luna','magnus','mars'])for(const cue of s[hero]||[]){
    const c=b.casts[cue.cast];
    assert.ok(known(cue.actor,t,team),d.id+' hidden '+hero+' source at '+t);
    if(c)assert.ok(c[0]<=t&&known(c[2],c[0],team),d.id+' hidden '+hero+' cast at '+t);
    if(cue.target!=null&&cue.target>=0)
     assert.ok(known(cue.target,t,team),d.id+' hidden '+hero+' target at '+t);
    if(cue.kind==='ring'){
     const whole=all.magnus.find(v=>v.kind==='ring'&&v.cast===cue.cast);
     const seen=new Set();
     for(const {target,start,mask} of gathered.get(cue.cast)||[])if(start<=t&&known(target,start,team)&&
      known(target,t,team)&&(d.teams[target]===team||visible(mask,team)))seen.add(target);
     assert.ok(cue.partial&&whole&&cue.count<=whole.count&&cue.count<=seen.size,d.id+' hidden Reverse Polarity count');
    }
    if(cue.luna&&cue.cast===-1){
     const candidates=eclipses.filter(z=>z[0]<=cue.at&&cue.at<z[1]);
     assert.ok(candidates.length>=2&&candidates.every(z=>{
      const spell=b.casts[z[2]];
      return spell[2]===cue.actor&&(d.teams[spell[2]]===team||visible(spell[4],team)&&known(spell[2],spell[0],team));
     }),d.id+' hidden overlapping Eclipse at '+t);
    }
    if(cue.luna&&cue.radius&&!(cue.target!=null&&cue.target>=0))
     assert.equal(d.teams[cue.actor],team,d.id+' hidden Eclipse centre');
   }
   for(const cue of s.legion||[]){
    for(const slot of [cue.actor,cue.target])if(slot!=null)
     assert.ok(known(slot,t,team),d.id+' hidden Legion participant at '+t);
   }
   for(const cue of s.kez||[]){
    if(cue.target>=0)assert.ok(known(cue.target,t,team),d.id+' hidden Kez target at '+t);
    if(cue.kind==='weapon')assert.ok(known(kez,t,team),d.id+' hidden weapon at '+t);
    else if(cue.kind==='state'){
     if(cue.key)assert.ok(known(kez,t,team)&&known(kez,cue.from,team),d.id+' hidden state source at '+t);
     if(cue.text==='隐身')assert.equal(d.teams[kez],team,d.id+' private invisibility');
    }else assert.equal(d.teams[kez],team,d.id+' private Kez geometry at '+t);
   }
   if(d.teams[clinkz]!==team){
    assert.ok(!s.flights.some(f=>f.barrage)&&!s.clinkzUnitHits?.length,d.id+' private barrage at '+t);
    for(const a of s.clinkzArchers||[]){
     const row=archers.get(a.handle)?.find(r=>r[0]<=t&&r[14]<=t&&t<r[1]);
     assert.ok(row,d.id+' absent archer at '+t);
     let mask=row[8];
     for(let i=0;i<row[11].length&&row[11][i]<=t;i+=4)mask=row[11][i+3];
     assert.ok(visible(mask,team),d.id+' hidden archer at '+t);
     if(a.key)assert.ok(visible(row[8],team)&&a.cast===row[2]&&known(clinkz,t,team)&&
      known(clinkz,b.casts[row[2]][0],team),d.id+' hidden archer source at '+t);
    }
   }
   for(const m of s.skillTimers?.values()||[]){
    assert.ok(known(m.target,t,team),d.id+' hidden timer at '+t);
    if(/^(marci|enchantress|enigma)_/.test(m.key)){
     const source=d.heroNames.indexOf(m.key.split('_')[0]);
     assert.ok(known(source,m.from,team)&&known(source,t,team)&&known(m.target,m.from,team),
      d.id+' hidden skill timer source or target at '+t);
    }
   }
   for(const a of s.aimBars||[]){
    assert.ok(known(a.actor,a.from,team)&&known(a.actor,t,team)&&a.elapsed===t-a.from&&
     all.aimBars.some(v=>v.actor===a.actor&&v.from===a.from),d.id+' hidden aim at '+t);
   }
   const verifyCopy=(a,modifier)=>{
    const row=b.regions.find(r=>r[3]===a.handle&&r[0]<=t&&t<r[1]&&b.names[r[25]]===modifier);
    assert.ok(row&&visible(row[8],team),d.id+' hidden '+modifier+' at '+t);
    let sample=[row[4],row[5],row[8]];
    for(let i=0;i<row[11].length&&row[11][i]<=t;i+=4)sample=row[11].slice(i+1,i+4);
    assert.ok(visible(sample[2],team),d.id+' hidden unit at '+t);
    assert.deepEqual(Array.from(a.point),sample.slice(0,2));
   };
   for(const a of s.crosshairs||[]){
    if(a.target===-1){
     assert.equal(d.teams[a.actor],team,d.id+' private copy crosshair');
     verifyCopy(a,'modifier_sniper_assassinate');
     continue;
    }
    // Combat log timestamps and the network packet may be two ticks apart.
    const lock=b.links.find(r=>Math.abs(r[0]-a.from)<=70&&r[1]===a.target&&r[3]===a.actor&&
     b.names[r[2]]==='modifier_sniper_assassinate'&&(r[9]===-1||r[9]+70>t));
    assert.ok(lock&&d.teams[a.actor]===team&&visible(lock[12],team)&&known(a.target,a.from,team)&&
     known(a.target,t,team)&&index.alive(a.target,t),d.id+' private crosshair at '+t);
    assert.deepEqual(Array.from(a.point),Array.from(index.hero(a.target,t,side)));
   }
   for(const a of s.copyDisarms||[])verifyCopy(a,'modifier_sniper_concussive_grenade_slow');
   for(const m of s.spellSteals){
    const r=b.spellSteals.find(r=>r[1]===m.cast&&b.names[r[2]]===m.key);
    assert.ok(r&&d.teams[m.actor]===team&&r[0]<=t&&t<r[0]+760,d.id+' hidden or expired steal at '+t);
   }
   for(const m of s.lifts){
    const c=b.casts[m.cast];
    assert.ok(known(m.actor,c[0],team)&&known(m.actor,t,team),d.id+' hidden lift at '+t);
    if(m.target>=0)assert.ok(known(m.target,t,team),d.id+' hidden lifted unit at '+t);
    if(m.aim||m.origin)assert.equal(d.teams[m.actor],team,d.id+' private throw direction at '+t);
   }
   for(const m of s.fadeBolts){
    const r=b.fadeBolts.find(r=>r[1]===m.cast&&r[0]===m.at&&r[2]===m.source&&r[3]===m.target);
    assert.ok(r&&r[0]<=t&&t<r[0]+470&&known(m.actor,m.at,team)&&known(m.actor,t,team),
     d.id+' hidden or expired Fade Bolt at '+t);
    for(const i of [0,1]){
     const j=r[4+i];
     assert.ok(d.teams[j]===team||visible(r[10+i],team),d.id+' hidden bolt endpoint at '+t);
     if(j>=0)assert.ok(known(j,m.at,team)&&known(j,t,team),d.id+' hidden bolt hero at '+t);
     else assert.ok(d.creeps?.tracks.some(u=>u[0]===r[2+i]&&u[5]<=m.at&&u[4]>=m.at-350),
      d.id+' unverified bolt unit at '+t);
    }
   }
   for(const l of s.curseLines||[])
    assert.ok(known(l.source,t,team)&&known(l.target,t,team),d.id+' hidden forced attack at '+t);
   for(const z of s.iceRings||[])assert.ok(z.target!=null?known(z.target,t,team):d.teams[z.actor]===team);
   const visibleShade=(r,ms)=>{
    if(!r||ms<r[0]||ms>=r[1])return false;
    if(d.teams[r[3]]===team)return true;
    let i=0;while(i+4<r[10].length&&r[10][i+4]<=ms)i+=4;
    return r[10][i]<=ms&&!(r[10][i+3]&16)&&visible(r[10][i+3]&15,team);
   };
   const shadeAt=(handle,ms)=>shadeRows.find(r=>r[5]===handle&&r[0]<=ms&&ms<r[1]);
   for(const f of s.flights){
    if(f.key===vengeWave||f.key===vengeMissile){
     const c=b.casts[f.cast],r=b.flights.find(a=>a[6]===f.cast&&a[9]===f.handle&&a[0]<=t&&t<a[1]);
     const shade=c?.[2]===-1?shadeAt(c[5],c[0]):null,owner=shade?.[3]??c?.[2];
     assert.ok(c&&r&&b.names[c[1]]===f.key&&b.names[r[2]]===f.key&&d.heroNames[owner]==='vengefulspirit'&&
      d.teams[owner]===team&&c[0]<=t,d.id+' hidden Venge trajectory at '+t);
     if(f.key===vengeWave)assert.ok(r[5]===2&&r[7]===c[5]&&f.target===-1&&!f.targetHandle);
     else {
      assert.ok(r[5]===1&&r[16]===c[6]&&f.target>=0&&!f.targetHandle&&visible(r[14],team)&&
       known(f.target,r[0],team)&&known(f.target,t,team),d.id+' hidden Magic Missile target at '+t);
      for(let i=frameIndex(d.frames,r[0]/1000);i<=frameIndex(d.frames,t/1000);i++)
       assert.ok(d.teams[f.target]===team||visible(d.frames[i][2]?.[f.target]?.[7],team));
      if(r[7]!==c[5])assert.ok(b.flights.some(a=>a[6]===f.cast&&a[7]===c[5]&&a[8]===r[7]&&a[1]===r[0]&&known(a[4],r[0],team)));
     }
     continue;
    }
    if(f.key==='kunkka_ghostship'||f.key==='kunkka_tidal_wave'){
     const c=b.casts[f.cast],r=b.flights.find(a=>a[6]===f.cast&&a[9]===f.handle&&a[0]<=t&&t<a[1]);
     assert.ok(r&&r[5]===2&&c&&c[0]<=t+70&&c[5]===r[7]&&c[2]===f.actor&&d.teams[f.actor]===team);
     assert.equal(f.target,-1);
     assert.ok(!f.targetHandle);
     if(f.key==='kunkka_ghostship')assert.equal(r[16],2000,d.id+' unwanted cannonball');
     continue;
    }
    if(f.key==='winter_wyvern_splinter_blast'){
     const c=b.casts[f.cast],r=b.flights.find(a=>a[6]===f.cast&&a[9]===f.handle&&a[0]<=t);
     assert.ok(r&&d.teams[f.actor]===team&&r[4]===f.target&&b.names[r[2]]===f.key);
     if(f.target>=0)assert.ok(visible(r[14],team)&&known(f.target,r[0],team)&&known(f.target,t,team));
     if(c[3]<0){
      const first=b.flights.find(a=>a[6]===f.cast&&a[7]===c[5]&&a[16]===c[6]);
      const when=f.shard?r[0]:t;
      assert.ok(first&&d.creeps?.tracks.some(u=>u[0]===first[8]&&u[5]<=first[0]&&when<u[4]),
       d.id+' missing public pivot at '+t);
     }else if(f.shard)assert.ok(known(c[3],r[0],team));
     continue;
    }
    if(f.key==='brewmaster_earth_hurl_boulder'){
     const c=b.casts[f.cast],row=b.flights.find(r=>r[6]===f.cast&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
     assert.ok(c&&row&&row[7]===c[5]&&row[8]===c[7]&&row[16]===c[6]&&c[3]===f.target&&
      d.teams[c[24]]===team&&visible(row[14],team)&&known(f.target,t,team),d.id+' hidden Brewling flight');
     for(let i=frameIndex(d.frames,row[0]/1000);i<=frameIndex(d.frames,t/1000);i++)
      assert.ok(d.teams[f.target]===team||visible(d.frames[i][2]?.[f.target]?.[7],team),d.id+' hidden boulder target');
     continue;
    }
    if(f.key==='shredder_timber_chain'||f.key==='shredder_chakram'){
     const c=b.casts[f.cast];
     const r=b.flights.find(a=>a[9]===f.handle&&a[6]===f.cast&&a[3]===f.actor&&a[0]<=t&&t<a[1]);
     assert.ok(c&&r&&b.names[c[1]]===f.key&&b.names[r[2]]===f.key&&c[0]<=t&&
      c[5]===r[7]&&c[2]===f.actor&&d.teams[f.actor]===team,d.id+' hidden or unbound saw at '+t);
     if(f.retract)assert.ok(r[5]===1&&r[8]===c[5]&&r[16]===c[6]&&f.target===f.actor,d.id+' wrong return');
     else assert.ok(r[5]===2&&f.target===-1&&!f.targetHandle,d.id+' unverified outgoing saw');
     continue;
    }
    if(f.key==='alchemist_unstable_concoction_throw'||f.key==='dragon_knight_dragon_tail'||f.key==='phantom_lancer_spirit_lance'||f.key==='chaos_knight_chaos_bolt'||f.key==='venomancer_noxious_plague'||f.key==='sniper_assassinate'||f.key==='phantom_assassin_stifling_dagger'||f.key==='dazzle_poison_touch'&&d.heroNames[f.actor]==='dazzle'||f.reflected&&d.heroNames[f.actor]==='antimage'){
     const row=b.flights.find(r=>b.names[r[2]]===f.key&&r[5]===1&&r[3]===f.actor&&r[4]===f.target&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
     assert.ok(row&&d.teams[f.actor]===team&&f.target>=0&&!f.targetHandle&&visible(row[14],team),
      d.id+' hidden tracking projectile source');
     assert.ok(known(f.target,row[0],team)&&known(f.target,t,team),d.id+' hidden tracking projectile destination');
     for(let i=frameIndex(d.frames,row[0]/1000);i<=frameIndex(d.frames,t/1000);i++)
      assert.ok(d.teams[f.target]===team||visible(d.frames[i][2]?.[f.target]?.[7],team),
       d.id+' tracking flight through an unseen target at '+t);
     continue;
    }
    if(['snapfire_scatterblast','snapfire_firesnap_cookie','snapfire_mortimer_kisses'].includes(f.key)){
     const row=b.flights.find(r=>b.names[r[2]]===f.key&&r[9]===f.handle&&r[3]===f.actor&&r[0]<=t&&t<r[1]);
     const cast=b.casts[row?.[6]];
     assert.ok(row&&cast&&d.teams[f.actor]===team&&cast[2]===f.actor&&row[7]===cast[5]&&cast[0]<=t,
      d.id+' hidden Snapfire launch');
     if(row[5]===1)assert.ok(f.key==='snapfire_firesnap_cookie'&&d.teams[f.target]===team&&cast[3]===f.target&&
       cast[7]===row[8],d.id+' hidden Cookie target');
     else assert.ok(row[5]===2&&f.target===-1&&!f.targetHandle,d.id+' hidden fireball target');
     continue;
    }
    if(f.key==='mars_spear'||f.key==='magnataur_shockwave')
     assert.equal(d.heroNames[f.actor],f.key==='mars_spear'?'mars':'magnataur',d.id+' copied flight');
    if(f.key==='mars_spear'||f.key==='magnataur_shockwave'||f.key==='clinkz_burning_barrage'||f.key==='venomancer_venomous_gale'||f.key==='tusk_ice_shards'||f.key==='sniper_concussive_grenade'||f.key==='keeper_of_the_light_illuminate'||f.key==='rattletrap_rocket_flare'||f.key==='rattletrap_hookshot'){
     const r=b.flights.find(r=>r[5]===2&&r[3]===f.actor&&r[6]===f.cast&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
     assert.ok(r&&b.names[r[2]]===f.key&&b.casts[r[6]]?.[5]===r[7]&&d.teams[f.actor]===team&&
      f.target===-1&&!f.targetHandle,d.id+' hidden linear flight or latch');
     continue;
    }
    if(['ringmaster_impalement','ringmaster_wheel','ringmaster_strongman_tonic'].includes(f.key)){
     assert.equal(d.teams[f.actor],team,d.id+' hidden Ringmaster flight source');
     const row=b.flights.find(r=>b.names[r[2]]===f.key&&r[9]===f.handle&&r[3]===f.actor&&r[0]<=t&&t<r[1]);
     assert.ok(row,d.id+' missing native Ringmaster flight');
     if(f.key==='ringmaster_strongman_tonic')assert.ok(row[5]===1&&d.teams[f.target]===team,d.id+' hidden tonic recipient');
     else assert.ok(row[5]===2&&f.target===-1&&!f.targetHandle,d.id+' unverified Ringmaster trajectory');
     if(f.boxDagger)assert.ok(row[20]&8192&&d.teams[b.casts[row[6]][3]]===team,d.id+' hidden Box flight recipient');
     continue;
    }
    if((f.key==='tidehunter_gush'||f.key==='tidehunter_dead_in_the_water')&&f.target>=0){
     assert.equal(d.teams[f.actor],team,d.id+' hidden Tidehunter tracking source');
     const row=b.flights.find(r=>r[5]===1&&b.names[r[2]]===f.key&&r[9]===f.handle&&r[3]===f.actor&&r[4]===f.target&&r[0]<=t&&t<r[1]);
     assert.ok(row&&b.casts[row[6]]?.[0]<=t&&visible(row[14],team)&&known(f.target,row[0],team)&&known(f.target,t,team)&&index.alive(f.target,t),
      d.id+' hidden Tidehunter tracking target at '+t);
     continue;
    }
    const flight=b.flights.find(r=>r[5]===2&&r[9]===f.handle&&r[3]===f.actor&&r[0]<=t&&t<r[1]);
    const ownJar=f.key==='shadow_shaman_urnaconda'&&flight&&b.names[flight[2]]===f.key&&
      b.casts[flight[6]]?.[2]===f.actor&&b.casts[flight[6]]?.[5]===flight[7];
    const ownSwarm=f.key==='weaver_the_swarm'&&flight&&b.names[flight[2]]===f.key&&d.heroNames[f.actor]==='weaver'&&
      b.casts[flight[6]]?.[2]===f.actor&&b.casts[flight[6]]?.[5]===flight[7]&&b.casts[flight[6]][0]<=t;
    const ownThrown=['batrider_flamebreak','brewmaster_cinder_brew'].includes(f.key)&&flight&&b.names[flight[2]]===f.key&&
      b.names[b.casts[flight[6]]?.[1]]===f.key&&b.casts[flight[6]][2]===f.actor&&
      b.casts[flight[6]][5]===flight[7]&&b.casts[flight[6]][0]<=t;
    const ownGush=(f.key==='tidehunter_gush'||f.key==='lina_dragon_slave'||f.key==='dragon_knight_breathe_fire')&&flight&&b.names[flight[2]]===f.key&&
      b.names[b.casts[flight[6]]?.[1]]===f.key&&b.casts[flight[6]][2]===f.actor&&
      b.casts[flight[6]][5]===flight[7]&&b.casts[flight[6]][0]<=t;
    const ownInvoker=['invoker_chaos_meteor','invoker_deafening_blast'].includes(f.key)&&d.heroNames[f.actor]==='invoker';
    assert.ok((ownInvoker||ownJar||ownSwarm||ownThrown||ownGush)&&d.teams[f.actor]===team&&f.target===-1&&!f.targetHandle&&flight,
      d.id+' observer trajectory in '+side);
   }
   for(const a of s.actions){
    assert.ok(a.at<=t&&d.teams[a.actor]===team&&!('target' in a),d.id+' private action');
   }
   for(let j=0;j<d.heroNames.length;j++){
    if(known(j,t,team))continue;
    assert.equal(index.hero(j,t,side),null,d.id+' hidden pin at '+t);
    pins++;
   }
   for(const [target,badges] of s.badges){
    assert.ok(known(target,t,team)&&index.alive(target,t),d.id+' hidden/dead badge '+target+' at '+t);
    marks+=badges.length;
    for(const m of badges){
     if(m.key===null){assert.equal(m.skill,null);redacted++;continue}
     if(m.detail==='riki-fade'){
      assert.ok(d.heroNames[target]==='riki'&&index.hero(target,t,side)&&
       records[target].get('modifier_invisible')?.some(r=>r.from<=t&&t<r.end),d.id+' unobserved cloak');
      continue;
     }
     if(m.detail==='pl-invisible'||m.detail==='flame-guard'){
      const row=b.phases.find(r=>r[2]===target&&b.names[r[3]]===m.skill&&r[0]<=t&&t<r[1]);
      assert.ok(row&&(d.teams[target]===team||m.detail==='flame-guard'&&visible(row[10],team)&&known(target,row[0],team)));
      continue;
     }
     if(m.detail==='tb-form'){
      assert.ok(!s.anonymous.has(target)&&b.links.some(r=>b.names[r[2]]==='modifier_terrorblade_metamorphosis'&&
       r[1]===target&&r[0]<=t&&(r[9]<0||t<r[9])&&(d.teams[target]===team||visible(r[12],team)&&known(target,r[0],team))),
       d.id+' unobserved transformed hero');
      continue;
     }
     if(m.detail==='pa-blur'){
      assert.equal(d.teams[target],team);
      if(conceal.length)assert.ok(conceal.some(r=>r[1]===target&&r[0]<=t&&(r[9]<0||r[9]>t)));
      continue;
     }
     if(m.skill==='shadow_shaman_fowl_play')assert.equal(d.teams[target],team,d.id+' true chicken in enemy view');
     const options=records[target].get(m.key)||[];
     if(m.detail==='venge-stun'){
      assert.ok(options.some(r=>{
       if(r.from>t||t>=r.end||!(d.teams[target]===team||visible(r.mask,team)&&known(target,r.from,team)))return false;
       if(d.teams[r.actor]===team)return true;
       const shade=shadeAt(r.source,r.from);
       return visible(r.mask,team)&&(shade?visibleShade(shade,r.from)&&visibleShade(shade,t):
        known(r.actor,r.from,team)&&known(r.actor,t,team));
      }),d.id+' hidden Venge stun source at '+t);
      continue;
     }
     assert.ok(options.some(r=>r.from<=t&&t<r.end&&
        (d.teams[target]===team||visible(r.mask,team)&&known(target,r.from,team))&&
        ((['tb-slow','tb-fear','weaver-swarm','spear','bat-oil','bat-lasso','storm-pull','storm-immune'].includes(m.detail)||m.detail==='undying-bite'&&m.key==='modifier_undying_bite_zombie')&&d.teams[target]===team||d.teams[r.actor]===team||
          visible(r.mask,team)&&known(r.actor,r.from,team)&&known(r.actor,t,team))),
      d.id+' hidden status source at '+t+' '+m.key);
    }
   }
   for(const m of s.sunders||[]){
    const r=b.sunders.find(r=>r[1]===m.cast&&r[0]===m.from),c=b.casts[m.cast];
    assert.ok(r&&r[0]<=t&&t<r[0]+1200,d.id+' stale Sunder');
    for(const [end,j,mask] of [[m.source,c[2],r[4]],[m.dest,c[3],r[5]]]){
     if(!end)continue;
     if(end.handle){
      assert.ok(end.handle===r[2]&&s.replicas.some(q=>q.handle===r[2]&&q.serial===r[3]&&d.teams[q.owner]===team),
       d.id+' hidden or wrong Sunder replica');
      continue;
     }
     assert.ok(end.actor===j&&!s.anonymous.has(j)&&known(j,t,team)&&index.alive(j,t)&&
      (d.teams[j]===team||visible(mask,team)&&visible(c[4],team)&&known(j,r[0],team)),d.id+' hidden Sunder health');
    }
   }
   for(const [id,m] of s.trollStates||[]){
    assert.ok(known(m.target,t,team)&&index.alive(m.target,t),d.id+' hidden/dead Troll state');
    const active=all.trollStates.get(id);
    assert.ok(active,d.id+' Troll state without observer evidence');
    if(!m.reveal){assert.equal(m.key,null);assert.equal(m.remaining,0);continue}
    assert.ok(b.links.some(r=>r[0]===m.from&&r[1]===m.target&&b.names[r[8]]===m.key&&
      (r[9]<0||t<r[9])&&known(r[3],m.from,team)&&known(r[3],t,team)),d.id+' hidden Troll skill source');
   }
   for(const m of s.missiles??[]){
    const r=missiles.get(m.handle)?.find(r=>t>=Math.max(r[0],r[14],r[22]??0)&&t<r[1]);
    assert.ok(r,d.id+' missile without an active observed handle');
    let x=r[4],y=r[5],mask=r[8];
    for(let i=0;i<r[11].length&&r[11][i]<=t;i+=4)[x,y,mask]=r[11].slice(i+1,i+4);
    const cast=b.casts[r[2]],own=d.teams[cast[2]]===team;
    assert.ok(own||visible(mask,team),d.id+' hidden missile unit');
    assert.deepEqual(Array.from(m.point),[x,y],d.id+' missile is not at current observed position');
    if(!own)assert.equal(m.tail,null,d.id+' unseen enemy flight tail');
    if(m.cast!==null)assert.ok(m.cast===r[2]&&(own||visible(cast[4],team)&&
     known(cast[2],cast[0],team)&&known(cast[2],t,team)),d.id+' inferred enemy missile caster');
    if(m.dest){
     assert.ok(m.cast===r[2]&&known(cast[3],t,team)&&(own||known(cast[3],cast[0],team)),d.id+' hidden missile endpoint');
     assert.deepEqual(Array.from(m.dest),Array.from(index.hero(cast[3],t,side)),d.id+' wrong missile target');
    }
   }
   const visibleTomb=(id,at)=>{
    const row=tombs.find(r=>r[4]===id&&r[0]<=at&&at<r[1]);
    if(!row)return null;
    let point=row.slice(5,7),mask=row[8];
    for(let i=0;i<row[10].length&&row[10][i]<=at;i+=4){
     point=row[10].slice(i+1,i+3);mask=row[10][i+3];
    }
    return d.teams[row[3]]===team||visible(mask,team)?{row,point}:null;
   };
   for(const z of s.tombstones||[]){
    const seen=visibleTomb(z.handle,t);
    assert.ok(seen,d.id+' hidden tombstone at '+t);
    assert.deepEqual(Array.from(z.point),seen.point);
    const row=seen.row,own=d.teams[row[3]]===team;
    if(row[2]!=null)assert.ok(b.globals.some(g=>g[1]===0&&g[2]===row[3]&&g[5]===row[2]),d.id+' missing death talent origin');
    if(!own&&!visible(row[8],team))assert.equal(z.remaining,0,d.id+' hidden tombstone timer');
    if(z.occupant!=null)assert.ok(own&&d.teams[z.occupant]===team&&b.links.some(l=>l[1]===z.occupant&&l[13]===z.handle&&
     l[0]<=t&&(l[9]===-1||t<l[9])&&b.names[l[8]]==='undying_tombstone'),d.id+' private tombstone guest');
   }
   for(const r of s.revivals||[]){
    assert.ok(!index.alive(r.actor,t)&&d.events.some(e=>e[5]==='modifier_undying_ceaseless_dirge_buff'&&
     e[2]==='modifier_add'&&atMs(e[1])===r.at&&(d.teams[r.actor]===team||visible(e[10],team)&&
      known(r.actor,r.at,team)&&known(r.actor,t,team))),d.id+' hidden or unsupported innate revival');
   }
   for(const z of s.tideAnchors||[]){
    const row=(b.tideAnchors||[]).find(r=>r[5]===z.handle&&r[0]===z.from&&r[0]<=t&&t<r[1]);
    assert.ok(row,d.id+' Tidehunter anchor without active entity at '+t);
    const track=row[11];let i=0;
    while(i+5<track.length&&track[i+5]<=t)i+=5;
    const ownCast=d.teams[row[3]]===team,ownTarget=d.teams[row[4]]===team;
    assert.ok(ownCast||visible(track[i+3],team),d.id+' hidden Tidehunter anchor at '+t);
    assert.deepEqual(Array.from(z.point),[track[i+1],track[i+2]],d.id+' Tidehunter anchor point mismatch');
    assert.equal(z.hp,track[i+4],d.id+' Tidehunter anchor hp mismatch');
    if(z.targetPoint){
     assert.ok(z.target===row[4]&&known(row[4],t,team)&&index.alive(row[4],t),d.id+' hidden anchor target at '+t);
     assert.deepEqual(Array.from(z.targetPoint),Array.from(index.hero(row[4],t,side)),d.id+' wrong anchor target point');
    }else assert.equal(z.target,-1,d.id+' target slot leaked without visible target');
    if(!ownCast&&!ownTarget&&!(visible(row[9],team)&&visible(row[10],team)))
     assert.equal(z.remaining,0,d.id+' hidden anchor timer at '+t);
   }
   for(const q of s.krakenPurges||[]){
    assert.ok(known(q.actor,t,team)&&index.alive(q.actor,t),d.id+' hidden/dead Kraken purge at '+t);
    assert.ok((b.links||[]).some(r=>b.names[r[2]]==='tidehunter_kraken_shell_purge'&&r[0]===q.at&&
     r[1]===q.actor&&r[0]<=t&&t<r[0]+900&&(d.teams[q.actor]===team||visible(r[12],team)&&known(q.actor,q.at,team))),
     d.id+' hidden or unsupported Kraken purge at '+t);
   }
   const wardTrack=r=>{
    let i=-4;
    for(let j=0;j<r[10].length&&r[10][j]<=t;j+=4)i=j;
    return i<0?[r[5],r[6],r[8]]:r[10].slice(i+1,i+4);
   };
   for(const w of s.plagueWards||[]){
    const row=wards.find(r=>r[4]===w.handle&&r[0]<=t&&t<r[1]);
    assert.ok(row&&w.actor==null,d.id+' inactive ward or leaked owner');
    const [x,y,mask]=wardTrack(row);
    assert.ok(d.teams[row[3]]===team||visible(mask,team),d.id+' ward in fog');
    assert.deepEqual(Array.from(w.point),[x,y]);
   }
   for(const m of s.plagues?.values()??[]){
    const r=b.venomancerStates.find(r=>r[5]===m.handle&&r[0]===m.from&&r[2]===m.mode);
    assert.ok(r&&r[0]<=t&&t<r[1]&&m.actor==null,d.id+' inactive infection or leaked caster');
    if(d.teams[m.target]!==team){
     assert.ok(visible(r[8],team),d.id+' hidden infection onset');
     if(r[10]){
      const samples=r[11];let i=0;while(i+4<samples.length&&samples[i+4]<=t)i+=4;
      assert.ok(samples[i]<=t&&visible(samples[i+3],team),d.id+' hidden infection carrier');
      assert.deepEqual(Array.from(m.point),samples.slice(i+1,i+3));
     }else assert.ok(known(m.target,m.from,team)&&known(m.target,t,team),d.id+' hidden infection');
    }
   }
   for(const l of s.plagueLines||[]){
    const f=b.flights.find(f=>f[7]===l.source&&f[8]===l.handle&&f[0]===l.from&&b.names[f[2]]==='venomancer_noxious_plague');
    assert.ok(f&&visible(f[14],team),d.id+' unseen spread');
    for(const i of [3,4])if(f[i]<0){
     assert.ok(b.venomancerStates.some(r=>r[5]===f[i+4]&&r[10]&&d.teams[r[3]]===team),d.id+' unverified carrier');
    }else assert.ok(known(f[i],l.from,team)&&known(f[i],t,team),d.id+' spread through fog');
   }
   for(const w of s.deathWards||[]){
    const row=(b.deathWards||[]).find(r=>r[4]===w.handle&&r[0]<=t&&t<r[1]);
    assert.ok(row,d.id+' ward without active entity '+t);
    const [x,y,mask]=wardTrack(row),actor=row[3];
    const own=d.teams[actor]===team;
    assert.ok(own||visible(mask,team),d.id+' hidden active ward');
    assert.deepEqual(Array.from(w.point),[x,y],d.id+' ward point mismatch');
    if(w.actor===-1)assert.ok(!w.form&&w.remaining===0&&w.key==='witch_doctor_death_ward');
    else assert.ok(w.actor===actor&&(own||visible(row[9],team)&&known(actor,row[0],team)),d.id+' hidden ward owner');
   }
   for(const [slot,form] of s.wardForms||[]){
    if(!form.point){
     assert.deepEqual([form.enabled,form.key,form.handle,form.remaining],[false,null,0,0],d.id+' hidden transformation details');
     continue;
    }
    const row=(b.deathWards||[]).find(r=>r[2]===1&&r[3]===slot&&r[4]===form.handle&&r[0]<=t&&t<r[1]);
    assert.ok(row,d.id+' Shard form without exact ward');
    const [x,y,mask]=wardTrack(row);
    assert.ok(d.teams[slot]===team||visible(mask,team)&&visible(row[9],team)&&known(slot,row[0],team),
     d.id+' hidden transform');
    assert.deepEqual(Array.from(form.point),[x,y],d.id+' wrong transformed position');
    assert.ok(!s.deathWards.some(x=>x.handle===form.handle),d.id+' duplicate transformed ward');
   }
   for(const [id,m] of s.medusaStates||[]){
    const row=(b.medusaGaze||[]).find(r=>r[0]===m.from&&r[0]<=t&&t<r[1]&&r[3]===m.target&&r[5]===m.handle&&
     (r[2]===2)===m.copy&&(r[2]===0)===(m.state==='modifier_medusa_stone_gaze'));
    assert.ok(row&&all.medusaStates.get(id),d.id+' Medusa marker without live entity');
    if(m.copy){
     const track=row[13];
     let i=-4;
     for(let j=0;j<track.length&&track[j]<=t;j+=4)i=j;
     assert.ok(i>=0&&(d.teams[m.target]===team||visible(row[10],team)&&visible(track[i+3],team)),d.id+' hidden clone stone marker');
     assert.deepEqual(Array.from(m.point),track.slice(i+1,i+3),d.id+' clone shown at main hero');
    }else{
     assert.ok(known(m.target,t,team)&&index.alive(m.target,t),d.id+' hidden/dead Medusa marker');
     assert.ok(d.teams[m.target]===team||visible(row[10],team)&&known(m.target,m.from,team),d.id+' unknown target at onset');
    }
    if(!m.reveal)assert.equal(m.key,null,d.id+' hidden source');
    else assert.ok(m.key===b.names[row[8]]&&(d.teams[row[4]]===team||visible(row[11],team)&&
     known(row[4],m.from,team)&&known(row[4],t,team)),d.id+' hidden Medusa source');
   }
   for(const c of s.channels)if(c.key==='shadow_shaman_shackles'&&c.targetPoint){
    if(c.target>=0)assert.ok(known(c.target,t,team)&&index.alive(c.target,t),d.id+' hidden Shackles target');
    else{
     const row=b.channels.find(r=>r[2]===c.cast&&r[0]<=t&&t<r[1]);
     if(Array.isArray(row?.[10])){
      const track=row[10];let i=0;
      while(i+4<track.length&&track[i+4]<=t)i+=4;
      assert.ok(track[i]<=t&&visible(track[i+3],team)&&track[i+1]===c.targetPoint[0]&&
       track[i+2]===c.targetPoint[1],d.id+' hidden Shackles unit');
     }
    }
   }
   if(b.spiritBears){
    const observed=visibleBear(t,team);
    assert.equal(!!s.spiritBear,!!observed,d.id+' bear visibility '+t);
    if(observed){
     assert.equal(s.spiritBear.handle,observed.handle);
     assert.deepEqual(Array.from(s.spiritBear.point),observed.point);
     assert.equal(s.spiritBear.hp,observed.hp);
    }
   }
   for(const [id,m] of s.druidStates||[]){
    assert.ok(known(m.target,t,team)&&index.alive(m.target,t)&&all.druidStates.has(id),d.id+' hidden druid target');
    const rows=records[m.target].get(id.split(':')[1]);
    assert.ok(rows.some(r=>r.from===m.from&&t<r.end&&(d.teams[m.target]===team||
     visible(r.mask,team)&&known(m.target,r.from,team))),d.id+' missing druid status');
   }
   for(const z of s.dazzleSpirits||[]){
    const row=b.dazzleProjection?.find(r=>r[0]===z.from&&r[2]===z.actor&&r[4]===z.soul&&r[5]===z.phase&&r[0]<=t&&t<r[1]);
    assert.ok(row&&row[3]!==row[4],d.id+' inferred Dazzle entity');
    if(d.teams[z.actor]!==team){
     let k=0;while(k+7<row[7].length&&row[7][k+7]<=t)k+=7;
     assert.ok(z.phase===0&&!z.start&&visible(row[7][k+6],team),d.id+' hidden Dazzle spirit or transit');
     if(z.body)assert.ok(visible(row[7][k+3],team)&&known(z.actor,t,team),d.id+' hidden Dazzle body');
    }
   }
   for(const [j,m] of s.shields||[]){
    assert.ok(known(j,t,team)&&index.alive(j,t)&&all.shields.has(j)&&m.since<=t,d.id+' hidden Counterspell');
   }
   for(const m of s.reflections||[]){
    const c=b.casts[m.cast];
    assert.ok(b.names[c[1]]==='antimage_counterspell'&&c[10]&256&&known(m.actor,t,team)&&known(m.actor,c[0],team));
    if(m.aim||m.spell)assert.ok(visible(c[4],team)&&known(c[3],t,team)&&known(c[3],c[0],team),d.id+' hidden reflected spell');
   }
   for(const m of s.brewStates?.values()??[]){
    if(!m.copy)assert.ok(known(m.target,m.from,team)&&known(m.target,t,team),d.id+' hidden brew target');
    if(!m.handle)continue;
    const r=b.brewStates.find(r=>r[0]===m.from&&r[1]>t&&r[5]===m.handle&&r[2]===Number(m.burning));
    assert.ok(r&&r[0]<=t&&(d.teams[m.target]===team||visible(r[8],team)),d.id+' unverified brew mark');
    if(m.copy){
     let i=-1;for(let j=0;j<r[11].length&&r[11][j]<=t;j+=4)i=j;
     assert.ok(i>=0&&(d.teams[m.target]===team||visible(r[11][i+3],team)),d.id+' hidden brew clone');
     assert.deepEqual(Array.from(m.point),r[11].slice(i+1,i+3));
    }
   }
   for(const m of s.clockStates?.values()??[]){
    // A generic truesight row may share a rocket's skill, target and start.
    const source=b.links.find(r=>Number.isInteger(r[12])&&r[1]===m.target&&r[0]===m.from&&r[0]<=t&&(r[9]<0||t<r[9])&&
     b.names[r[8]]?.startsWith('rattletrap_')&&(!m.key||b.names[r[8]]===m.key));
    assert.ok(source&&known(m.target,t,team)&&index.alive(m.target,t)&&
     (d.teams[m.target]===team||visible(source[12],team)&&known(m.target,m.from,team)),d.id+' hidden Clockwerk state');
    if(m.key)assert.ok(d.teams[source[3]]===team||visible(source[12],team)&&
     known(source[3],m.from,team)&&known(source[3],t,team),d.id+' hidden Clockwerk state owner');
   }
   for(const m of s.dazzleStates?.values()??[]){
    const rows=records[m.target].get(m.mode==='grave'?'modifier_dazzle_shallow_grave':'modifier_hexxed')||[];
    assert.ok(known(m.target,t,team)&&index.alive(m.target,t)&&rows.some(r=>
     Math.abs(r.from-m.since)<=1&&r.from<=t&&t<r.end&&
     (d.teams[m.target]===team||visible(r.mask,team)&&known(m.target,r.from,team))),d.id+' hidden Dazzle badge');
   }
   for(const h of s.hits){
    if(h.key==='enchantress_bunny_hop'){
     const hit=b.hits.find(r=>b.names[r[1]]==='enchantress_impetus'&&r[0]===h.at&&r[2]===h.actor&&
      r[3]===h.target&&r[9]>0&&b.names[b.casts[r[13]]?.[1]]===h.key);
     assert.ok(hit&&visible(hit[4],team)&&b.flights.some(f=>f[6]===hit[13]&&f[7]===b.casts[f[6]][5]&&
      f[8]===hit[8]&&f[1]===h.at&&f[15]===4&&known(h.target,f[0],team)&&
      (d.teams[h.target]===team||visible(f[14],team))),d.id+' hidden hop hit at '+t);
    }
    if(h.dazzle){
     const own=d.teams[h.target]===team;
     const r=b.hits.find(r=>b.names[r[1]]===h.key&&r[0]===h.at&&r[2]===h.actor&&r[3]===h.target&&
        !(r[12]&(1|32|128))&&(own||visible(r[4],team))&&r[5]===h.point[0]&&r[6]===h.point[1]&&
        (h.key==='dazzle_poison_touch'?r[12]&(1<<21):r[9]>0&&h.heal===!!(r[12]&(1<<20))));
     assert.ok(r&&h.at<=t&&h.target>=0&&(own||known(h.target,h.at,team)&&known(h.target,t,team)),
      d.id+' hidden or unsupported Dazzle hit at '+t);
     continue;
    }
    if(h.target===-1&&['venomancer_noxious_plague','venomancer_venomous_gale'].includes(h.key)){
     const r=b.venomancerStates.find(r=>r[0]===h.at&&r[4]===h.actor&&r[5]===h.handle&&r[10]);
     assert.ok(r&&known(h.actor,h.at,team)&&known(h.actor,t,team));
     const samples=r[11];let i=0;while(i+4<samples.length&&samples[i+4]<=t)i+=4;
     assert.ok(d.teams[r[3]]===team||visible(r[8],team)&&visible(samples[i+3],team),d.id+' hidden carrier hit');
     continue;
    }
    if(h.target===-1&&['silencer_last_word','silencer_curse_of_the_silent','brewmaster_thunder_clap'].includes(h.key)){
     const clap=h.key==='brewmaster_thunder_clap',mode=clap?2:h.key==='silencer_last_word'?1:3;
     const row=(clap?b.brewStates:b.silencerStates)?.find(r=>r[2]===mode&&r[4]===h.actor&&r[5]===h.handle&&
      !!r[10]&&Math.abs(r[0]-h.at)<=35);
     assert.ok(row&&h.at<=t&&known(h.actor,h.at,team)&&known(h.actor,t,team),d.id+' unconfirmed clone hit');
     if(d.teams[row[3]]!==team){
      let i=-1;for(let j=0;j<row[11].length&&row[11][j]<=t;j+=4)i=j;
      assert.ok(i>=0&&visible(row[8],team)&&visible(row[11][i+3],team),d.id+' hidden clone hit');
     }
     continue;
    }
    if(h.burst)assert.ok(b.hits.some(r=>r[0]===h.at&&r[2]===h.actor&&r[3]===h.target&&
     b.names[r[1]]==='witch_doctor_maledict'&&(r[12]&2048)!==0),d.id+' unproven curse burst');
    assert.ok(h.at<=t&&known(h.actor,h.at,team)&&known(h.actor,t,team)&&
      (h.key==='undying_soul_rip'&&h.target===-1?visibleTomb(h.handle,h.at)&&visibleTomb(h.handle,t):
       known(h.target,h.at,team)&&known(h.target,t,team)),d.id+' hidden hit at '+t);
   }
   for(const c of s.cards)assert.ok(c.count<=s.badges.size,d.id+' inferred group size');
   for(const z of s.areas){
    if(z.key==='lina_laguna_blade'){
     const row=b.regions.find(r=>r[2]===z.cast&&r[3]===z.owner&&r[13]===3);
     assert.ok(row&&visible(row[8],team)&&z.target>=0&&known(z.target,z.from,team)&&known(z.target,t,team)&&
      known(z.actor,z.from,team)&&known(z.actor,t,team),d.id+' hidden Laguna Blade endpoint');
     assert.deepEqual(Array.from(z.axis),row.slice(16,18));
    }
    if(z.key==='lina_light_strike_array'&&d.teams[z.actor]!==team){
     const row=b.regions.find(r=>r[2]===z.cast&&r[3]===z.owner);
     assert.ok(row&&visible(row[8],team)&&!z.warning&&row[18]<=t&&(row[9]&1024),d.id+' private LSA warning');
    }
    if(z.key==='riki_tricks_of_the_trade'){
     const row=b.regions.find(r=>r[2]===z.cast&&r[3]===z.owner),c=b.casts[z.cast];
     assert.ok(row&&row[0]<=t&&t<row[1],d.id+' expired Tricks area');
     if(row[9]&32&&c[3]>=0)assert.deepEqual(Array.from(z.point),Array.from(index.hero(c[3],t,side)));
    }
    if(z.key==='lycan_summon_wolves'&&z.unit){
     const row=b.regions.find(r=>r[3]===z.owner&&r[0]<=t&&t<r[1]&&(r[9]&17)===17&&
      b.names[b.casts[r[2]][1]]===z.key);
     assert.ok(row,d.id+' missing wolf life at '+t);
     const path=row[11],actor=b.casts[row[2]][2];
     let i=-4;while(i+4<path.length&&path[i+4]<=t)i+=4;
     assert.deepEqual(Array.from(z.point),i<0?row.slice(4,6):path.slice(i+1,i+3));
     if(d.teams[actor]!==team){
      assert.ok(visible(i<0?row[8]:path[i+3],team),d.id+' hidden wolf at '+t);
      assert.deepEqual([z.cast,z.actor,z.from],[null,-1,null]);
      assert.ok(all.areas.some(a=>a.cast===row[2]&&a.owner===z.owner&&a.hp===z.hp&&a.invisible===z.invisible));
      continue;
     }
    }
    if(observedOrbit(z,t,team)||observedTideAuto(z,t,team))continue;
    assert.ok(!z.replica,d.id+' clone in team view');
    if(z.key==='kunkka_torrent'&&z.warning||z.key==='kunkka_ghostship')
     assert.equal(d.teams[z.actor],team,d.id+' hidden Torrent warning or ship impact');
    if(z.key==='kunkka_x_marks_the_spot'){
     const c=b.casts[z.cast],zone=b.regions.find(r=>r[2]===z.cast&&r[0]===z.from);
     assert.ok(zone&&zone[3]===c[7]&&known(c[3],z.from,team)&&known(c[3],t,team)&&
      (d.teams[c[3]]===team||visible(zone[8],team)),d.id+' hidden X anchor or target');
    }
    if(z.key==='rattletrap_rocket_flare'||z.key==='rattletrap_hookshot'&&(z.impact||z.latch)){
     assert.equal(d.teams[z.actor],team,d.id+' hidden Clockwerk endpoint');
     if(z.latch&&z.target>=0)assert.ok(known(z.target,z.from,team)&&known(z.target,t,team),d.id+' hidden anchor');
    }
    if(z.key==='dragon_knight_fireball'){
     const row=b.regions.find(r=>r[2]===z.cast&&r[3]===z.owner&&(r[9]&15)===15&&r[0]<=t&&t<r[1]);
     assert.ok(row&&d.teams[z.actor]===team,d.id+' unverified Fireball point');
     assert.deepEqual(Array.from(z.point),row.slice(4,6));
    }
    if(z.key==='tusk_ice_shards')assert.equal(d.teams[z.actor],team,d.id+' hidden ice wall');
    if(z.key==='tusk_walrus_kick'){
     const row=b.moves.find(r=>r[2]===z.cast&&r[9]===z.owner&&Math.abs(r[1]-z.from)<=70);
     assert.ok(row&&t>=z.from&&known(row[3],t,team)&&known(row[3],z.from,team)&&visible(row[8],team),
      d.id+' hidden kick landing');
    }
    if(z.key==='night_stalker_void'){
     const row=b.regions.find(r=>r[2]===z.cast&&r[0]===z.from&&(r[9]&2056)===2056);
     assert.ok(row&&z.radius===400&&z.impact&&z.from<=t&&t<z.from+275,d.id+' no confirmed Shard impact');
     if(d.teams[z.actor]!==team){
      const target=b.casts[z.cast][3];
      assert.ok(visible(row[8],team)&&known(target,z.from,team)&&known(target,t,team),
       d.id+' hidden Void primary target');
     }
    }else if(z.key==='night_stalker_crippling_fear'){
     const row=b.regions.find(r=>r[2]===z.cast&&r[0]===z.from&&(r[9]&8)&&r[0]<=t&&t<r[1]);
     assert.ok(row,d.id+' no live Fear modifier region');
     assert.deepEqual(Array.from(z.point),Array.from(index.hero(z.actor,t,side)),d.id+' displaced Fear region');
     if(d.teams[z.actor]!==team){
      let mask=row[8];for(let i=0;i<row[11].length&&row[11][i]<=t;i+=4)mask=row[11][i+3];
      assert.ok(visible(row[8],team)&&visible(mask,team),d.id+' hidden Fear aura');
     }
    }
    if(z.key==='broodmother_sticky_snare'||z.key.startsWith('item_ward_'))
     assert.equal(d.teams[z.actor],team,d.id+' concealed object at '+t);
    if(z.key==='earth_spirit_magnetize'||z.key==='earth_spirit_petrify'){
     const row=b.regions.find(r=>r[2]===z.cast&&r[0]===z.from&&r[6]===z.radius&&(r[9]&2048));
     assert.ok(row&&z.impact&&z.from<=t&&t<z.from+420,d.id+' unconfirmed Earth Spirit ring');
     if(d.teams[z.actor]!==team){
      assert.ok(visible(row[8],team)&&known(z.actor,z.from,team)&&known(z.actor,t,team),d.id+' hidden ES ring');
      if(z.key==='earth_spirit_petrify'&&b.casts[z.cast][3]>=0)
       assert.ok(known(b.casts[z.cast][3],z.from,team)&&known(b.casts[z.cast][3],t,team),d.id+' hidden Petrify target');
     }
    }
    // A following circle must use the carrier's position in this view.
    // The observer can interpolate toward a sample hidden from this team.
    const follows=z.luna&&Number.isInteger(z.target)&&z.target>=0;
    const carrier=follows&&index.hero(z.target,t,side);
    assert.ok(all.areas.some(a=>a.cast===z.cast&&a.owner===z.owner&&a.from===z.from&&a.radius===z.radius&&
     (follows?a.luna&&a.key===z.key&&a.actor===z.actor&&a.target===z.target&&carrier&&
      carrier[0]===z.point[0]&&carrier[1]===z.point[1]:a.point[0]===z.point[0]&&a.point[1]===z.point[1])),
     d.id+' unknown area at '+t);
   }
   for(const m of s.earthSpiritStates?.values()||[]){
    const row=(b.earthSpiritStates||[]).find(r=>r[0]===m.from&&r[0]<=t&&t<r[1]&&r[2]===m.mode&&r[5]===m.handle);
    assert.ok(row&&all.earthSpiritStates.has((m.stone?'stone:'+m.handle:'hero:'+m.target)+':'+m.mode),d.id+' unsupported ES state');
    if(m.stone){
     let j=-4;for(let q=0;q<row[11].length&&row[11][q]<=t;q+=4)j=q;
     assert.ok(j>=0&&(d.teams[m.actor]===team||visible(row[8],team)&&visible(row[11][j+3],team)&&
      known(m.actor,m.from,team)&&known(m.actor,t,team)),d.id+' hidden petrified stone');
     assert.deepEqual(Array.from(m.point),row[11].slice(j+1,j+3));
    }else{
     assert.ok(known(m.target,t,team)&&index.alive(m.target,t)&&
      (d.teams[m.target]===team||visible(row[8],team)&&known(m.target,m.from,team)),d.id+' hidden ES state');
    }
   }
   for(const f of s.earthSpiritFlows||[]){
    const c=b.casts[f.cast];
    const row=(b.earthSpiritFlows||[]).find(r=>r[2]===f.cast&&r[3]===f.mode&&r[0]===f.from&&r[5]===f.handle);
    assert.ok(row&&c&&c[0]<=t&&known(c[2],c[0],team)&&known(c[2],t,team),d.id+' hidden ES flow');
    if(d.teams[f.actor]!==team)assert.ok(visible(c[4],team)&&visible(row[9],team),d.id+' hidden ES flow mask');
    if(f.mode===0){
     assert.equal(f.enhanced,row[7]>=0&&t>=row[7],d.id+' future stone enhancement leaked');
     assert.equal(f.outcome,t>=row[1]?row[8]:-1,d.id+' future roll outcome leaked');
    }else assert.equal(f.outcome,t>=row[1]?row[8]:-1,d.id+' future stone flow outcome leaked');
   }
   for(const z of s.relocates||[]){
    assert.equal(d.teams[z.actor],team,d.id+' enemy Relocate private coordinates');
    const proved=(b.relocates||[]).find(r=>r[2]===z.cast&&r[3]===z.phase&&r[0]===z.at&&r[0]<=t&&t<(r[3]===1||r[3]===3?r[0]+1040:r[1]));
    assert.ok(proved&&all.relocates.some(r=>r.cast===z.cast&&r.phase===z.phase&&r.at===z.at),d.id+' unsupported Relocate');
    if(z.passenger!=null)assert.ok(proved[5]===z.passenger&&d.teams[z.passenger]===team,d.id+' hidden passenger');
   }
   for(const u of s.seerUnits||[]){
    const typeKey=u.copy?u.key==='dark_seer_wall_of_replica'?1:2:u.radius?4:u.origin?3:0;
    // A refreshed Ion Shell can overlap the previous track on the same unit.
    const r=b.seerUnits.find(r=>r[2]===typeKey&&r[5]===u.handle&&r[0]<=t&&t<r[1]&&
     (typeKey!==0||r[0]===u.from));
    assert.ok(r&&r[2]<=4,d.id+' unverified copy');
    const [from,,type,actor,target,,,,,,path]=r;
    let i=0;while(i+4<path.length&&path[i+4]<=t)i+=4;
    assert.deepEqual(Array.from(u.point),path.slice(i+1,i+3));
    if(type===0||type===3){
     assert.ok(known(actor,from,team)&&known(actor,t,team));
     if(type===0||d.teams[target]!==team)assert.ok(visible(path[i+3],team));
     if(type===3)assert.ok(known(target,from,team)&&known(target,t,team));
    }else assert.equal(d.teams[actor],team,d.id+' private replica or trail');
   }
   for(const m of s.moves){
    if(observedBreaker(m,t,team))continue;
    if(m.key===vengeSwap){
     const c=b.casts[m.cast],pair=b.moves.filter(r=>r[2]===m.cast),r=pair.find(r=>r[3]===m.actor);
     const shade=c?.[2]===-1?shadeAt(c[5],c[0]):null;
     assert.ok(r&&pair.length===2&&r[0]<=t&&t<r[0]+650&&r[0]===r[1]&&visible(r[8],team)&&
      known(c[3],r[0]-1,team)&&known(c[3],t,team)&&
      (shade?visibleShade(shade,c[0])&&(d.teams[shade[3]]===team||visible(c[4],team)&&visibleShade(shade,t)):
       known(c[2],r[0]-1,team)&&known(c[2],t,team)),d.id+' hidden Swap endpoint at '+t);
     assert.equal(s.moves.filter(q=>q.cast===m.cast&&q.key===vengeSwap).length,2);
     assert.deepEqual(Array.from(m.origin),r.slice(4,6));assert.deepEqual(Array.from(m.dest),r.slice(6,8));
     continue;
    }
    if(jumps.has(m.key)){
     const c=b.casts[m.cast],r=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[9]===m.handle&&r[10]===m.arc);
     assert.ok(r&&r[0]<=t&&known(c[2],r[0],team)&&m.ended===(t>=r[1]),d.id+' wrong jump leg');
     assert.deepEqual(Array.from(m.origin),r.slice(4,6));
     if(m.actor<0){
      const track=b.regions.find(z=>z[2]===m.cast&&z[3]===m.handle&&z[15]===r[11]);
      assert.ok(track&&d.teams[c[2]]===team,d.id+' private non-hero motion');
      let i=-4;while(i+4<track[11].length&&track[11][i+4]<=t)i+=4;
      assert.deepEqual(Array.from(m.dest),m.ended?r.slice(6,8):i<0?r.slice(4,6):track[11].slice(i+1,i+3));
     }else{
      assert.ok(known(m.actor,r[0],team)&&known(m.actor,t,team),d.id+' hidden jump target');
      if(m.ended)assert.ok(known(m.actor,r[1],team)&&(d.teams[m.actor]===team||visible(r[8],team)));
      assert.deepEqual(Array.from(m.dest),m.ended?r.slice(6,8):Array.from(index.hero(m.actor,t,side)));
     }
    }else if(m.key==='riki_blink_strike'){
     const row=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[0]+420);
     assert.ok(row&&known(m.actor,row[0],team)&&known(m.actor,t,team)&&
      (d.teams[m.actor]===team||visible(row[8],team)),d.id+' hidden Blink Strike');
     assert.deepEqual(Array.from(m.dest),row.slice(6,8));
    }else if(m.key==='kunkka_x_marks_the_spot'||m.key==='kunkka_tidal_wave'){
     const row=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[1]+650);
     assert.ok(row&&known(m.actor,row[0],team)&&known(m.actor,t,team));
     if(m.ended)assert.ok(row[1]<=t&&(d.teams[m.actor]===team||visible(row[8],team))&&known(m.actor,row[1],team));
     else assert.deepEqual(Array.from(m.dest),Array.from(index.hero(m.actor,t,side)));
    }else if(m.key==='dark_seer_vacuum'){
     const row=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[1]);
     assert.ok(row&&(d.teams[m.actor]===team||visible(row[8],team))&&known(m.actor,row[0],team)&&known(m.actor,t,team));
     assert.deepEqual(Array.from(m.dest),Array.from(index.hero(m.actor,t,side)));
    }else if(m.key==='tusk_walrus_kick'||m.key==='tusk_drinking_buddies'){
     const r=b.moves.find(r=>r[2]===m.cast&&r[9]===m.handle&&r[3]===m.actor);
     assert.ok(r&&known(m.actor,t,team)&&known(m.actor,r[0],team)&&
      (!m.ended||visible(r[8],team)&&known(m.actor,r[1],team)),d.id+' hidden Tusk move');
     assert.deepEqual(Array.from(m.dest),m.ended?r.slice(6,8):Array.from(index.hero(m.actor,t,side)));
    }else if(m.key==='storm_spirit_ball_lightning'||m.key==='storm_spirit_electric_vortex'){
     const ball=m.key==='storm_spirit_ball_lightning';
     const row=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[1]+(ball?320:0));
     assert.ok(row&&(d.teams[m.actor]===team||visible(row[8],team))&&known(m.actor,row[0],team)&&
       known(m.actor,t,team),d.id+' Storm Spirit movement in fog at '+t);
     if(ball){
      if(d.teams[m.actor]!==team)assert.ok(!m.trail?.length,d.id+' private ball trail');
      if(m.ended)assert.ok(row[1]<=t&&known(m.actor,row[1],team),d.id+' premature ball endpoint');
     }else assert.ok(s.badges.get(m.actor)?.some(v=>v.detail==='storm-pull'),d.id+' unconfirmed vortex');
     if(!m.ended)assert.deepEqual(Array.from(m.dest),Array.from(index.hero(m.actor,t,side)));
    }else if(m.key==='sniper_concussive_grenade'||m.key==='huskar_inner_fire'||m.key==='keeper_of_the_light_blinding_light'||m.key==='rattletrap_power_cogs'||m.key==='invoker_deafening_blast'||m.key==='morphling_adaptive_strike_agi'||m.key==='batrider_flamebreak'||
       m.key==='earth_spirit_boulder_smash'||m.key==='earth_spirit_geomagnetic_grip'){
     const r=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[1]+1450&&
       r[4]===m.origin[0]&&r[5]===m.origin[1]);
     assert.ok(r&&visible(r[8],team)&&known(m.actor,r[0],team)&&known(m.actor,t,team)&&
       (t<r[1]||known(m.actor,r[1],team)),d.id+' unknown knockback path');
     if(m.key==='morphling_adaptive_strike_agi')assert.equal(b.casts[m.cast][3],m.actor,d.id+' wrong adaptive target');
    }else assert.ok(d.teams[m.actor]===team,d.id+' hidden movement path');
   }
   for(const m of [...(s.focusTargets||[]),...s.connections.filter(z=>z.key==='windrunner_shackleshot')]){
    const r=b.windTargets?.find(a=>a[2]===m.cast&&a[7]===m.handle&&a[0]<=t&&t<a[1]);
    const c=b.casts[m.cast];
    assert.ok(r&&c&&b.names[c[1]]===m.key&&c[2]===m.actor&&c[0]<=r[0]&&
      known(m.actor,c[0],team)&&known(m.actor,t,team)&&
      (d.teams[m.actor]===team||visible(c[4],team)),d.id+' unobserved Windranger cast at '+t);
    const [start,,,type,,a,,,bSlot,,path]=r;
    let i=0;
    while(i+7<path.length&&path[i+7]<=t)i+=7;
    const point=(j,offset)=>{
     if(d.teams[j]!==team){
      assert.ok(visible(path[offset+2],team)&&visible(path[i+offset+2],team),d.id+' hidden endpoint at '+t);
      if(j>=0)assert.ok(known(j,start,team)&&known(j,t,team),d.id+' hidden hero endpoint at '+t);
     }
     return j>=0?Array.from(index.hero(j,t,side)):path.slice(i+offset,i+offset+2);
    };
    assert.equal(m.target,bSlot);
    if(type===2){
     assert.equal(m.key,'windrunner_focusfire');
     assert.deepEqual(Array.from(m.point),point(bSlot,4));
     assert.ok(all.focusTargets.some(v=>v.cast===m.cast&&v.handle===m.handle));
    }else{
     assert.equal(m.source,a);
     assert.deepEqual(Array.from(m.origin),point(a,1));
     if(type===0)assert.ok(m.tree&&d.teams[m.actor]===team,d.id+' private tree endpoint');
     assert.deepEqual(Array.from(m.dest),type===0?path.slice(4,6):point(bSlot,4));
    }
   }
   for(const m of s.connections){
    if(m.key==='troll_warlord_battle_trance')assert.ok(m.target>=0,d.id+' unseen nonhero target');
    if(m.key==='razor_static_link'){
     assert.ok(b.phases.some(r=>r[12]===m.cast&&r[4]===m.handle&&r[11]===m.from&&
      r[0]<=t&&t<r[1]&&visible(r[10],team)),d.id+' hidden static link at '+t);
     assert.ok(known(m.actor,m.from,team)&&known(m.actor,t,team));
    }else if(m.key!=='windrunner_shackleshot')assert.equal(d.teams[m.actor],team,d.id+' other team connection at '+t);
    if(m.target>=0)assert.ok(known(m.target,m.from,team)&&known(m.target,t,team),d.id+' hidden endpoint at '+t);
    if(m.key==='batrider_flaming_lasso'){
     assert.ok(known(m.source,m.from,team)&&known(m.source,t,team),d.id+' hidden lasso anchor');
     if(m.source!==m.actor)assert.ok(s.connections.some(v=>v.cast===m.cast&&v.target===m.source),
       d.id+' second leash without primary target');
    }
    if(m.overcharged){
     const r=(b.ioTethers||[]).find(r=>r[2]===m.cast&&r[3]===m.handle&&r[0]===m.from&&r[0]<=t&&t<r[1]);
     assert.ok(m.key==='wisp_tether'&&r&&r[5].some((a,i)=>i%2===0&&a<=t&&t<r[5][i+1]),d.id+' boost from wrong recipient');
    }
    assert.ok(all.connections.some(v=>v.cast===m.cast&&v.handle===m.handle&&v.from===m.from),
     d.id+' absent global connection at '+t);
   }
   for(const z of s.splitEarth){
    if(!z.secondary)assert.equal(d.teams[d.heroNames.indexOf('leshrac')],team,d.id+' private Split Earth at '+t);
    assert.ok(z.from<=t&&all.splitEarth.some(a=>a.from===z.from&&a.radius===z.radius&&a.impact===z.impact));
    assert.ok(!('actor' in z)&&!('target' in z)&&!('cast' in z),'ground telegraph exposed a hero');
   }
   for(const a of s.leshAuras){
    if(a.frozen)assert.equal(d.teams[a.actor],team,d.id+' hidden death location');
    else assert.ok(known(a.actor,a.from,team)&&known(a.actor,t,team),d.id+' hidden moving aura');
   }
   for(const z of s.stormBolts){
    for(const slot of [z.actor,z.previous,z.target])if(slot>=0)
     assert.ok(known(slot,z.from,team)&&known(slot,t,team),d.id+' hidden lightning endpoint at '+t);
    assert.ok(all.stormBolts.some(a=>a.handle===z.handle&&a.from===z.from));
   }
   for(const z of s.licks){
    const row=tongues.get(z.cast);
    assert.ok(row&&row[3]===z.handle&&row[0]===z.from&&known(z.actor,z.from,team)&&known(z.actor,t,team),
     d.id+' unseen Lick caster at '+t);
    if(z.target>=0)assert.ok(known(z.target,z.from,team)&&known(z.target,t,team),d.id+' hidden Lick target at '+t);
    if(d.teams[z.target]!==team){
     let mask=row[8];
     for(let i=0;i<row[11].length&&row[11][i]<=t;i+=4)mask=row[11][i+3];
     assert.ok(visible(row[8],team)&&visible(mask,team),d.id+' hidden tongue endpoint at '+t);
    }
   }
   for(const [handle,rune] of s.runes)assert.deepEqual(rune,all.runes.get(handle),d.id+' unexpected rune position');
   for(const beat of s.songs){
    assert.ok(known(beat.actor,beat.from,team)&&known(beat.actor,t,team),d.id+' unseen performer');
    for(const key of beat.keys){
     const row=pulses.get([beat.from,beat.actor,key].join(':'));
     assert.ok(row&&(d.teams[beat.actor]===team||visible(row[8],team)),d.id+' hidden song at '+t);
    }
   }
   for(const m of s.wolfForms??[]){
    if(m.point)assert.equal(d.teams[d.heroNames.indexOf('lycan')],team,d.id+' hidden bite recipient');
    else assert.ok(known(m.target,t,team)&&index.alive(m.target,t),d.id+' hidden wolf form');
    assert.ok(all.wolfForms.some(w=>w.key===m.key&&w.target===m.target&&w.prep===m.prep&&w.remaining===m.remaining));
   }
   for(const item of [...s.casts,...s.toggles,...s.channels,...s.areas,...s.moves,...s.connections]){
    if(item.key==='lycan_summon_wolves'&&item.unit&&item.cast===null){cues++;continue}
    if(item.cast===null&&s.toggles.includes(item)){
     assert.equal(d.teams[item.actor],team,d.id+' enemy opening switch');
     continue;
    }
    if(observedBreaker(item,t,team)||observedDance(item,t,team)||observedGaze(item,t,team)||observedOrbit(item,t,team)||observedTideAuto(item,t,team)){cues++;continue}
    const c=b.casts[item.cast];
    assert.ok(c&&(c[0]<=t||observedBeforeCast(item,c,t,team)),d.id+' early cue at '+t);
    const bearCast=c[2]===-1&&/^npc_dota_lone_druid_bear[1-4]?$/.test(b.names[c[23]]);
    const vengeCast=c[2]===-1&&[vengeWave,vengeSwap,vengeMissile].includes(item.key)?shadeAt(c[5],c[0]):null;
    if(item.key===vengeSwap&&s.moves.includes(item)){cues++;continue;} // the full pair was checked above
    if(vengeCast){
     assert.ok(vengeCast[3]===c[24]&&visibleShade(vengeCast,c[0])&&
      (d.teams[c[24]]===team||visible(c[4],team)&&visibleShade(vengeCast,t)),d.id+' hidden Venge illusion cast at '+t);
     assert.deepEqual(Array.from(item.point),c.slice(13,15));
    }else if(bearCast){
     const before=visibleBear(c[0],team),now=visibleBear(t,team);
     assert.ok(before&&now&&before.handle===c[5]&&before.from===now.from&&before.owner===c[24],d.id+' hidden bear cast');
     if(s.casts.includes(item)||s.channels.includes(item)&&item.key==='lone_druid_spirit_bear_return')assert.deepEqual(Array.from(item.point),now.point);
    }else if(item.spirit){
     const row=b.dazzleProjection?.find(r=>r[2]===c[2]&&r[4]===c[5]&&r[0]<=c[0]&&c[0]<r[1]&&r[5]!==1);
     assert.ok(row&&d.heroNames[c[2]]==='dazzle',d.id+' unbound projection cast');
     if(d.teams[c[2]]!==team)for(const at of [c[0],t]){
      let k=0;while(k+7<row[7].length&&row[7][k+7]<=at)k+=7;
      assert.ok(at<row[1]&&visible(row[7][k+6],team),d.id+' hidden projection cast');
     }
     assert.deepEqual(Array.from(item.point),c.slice(13,15),d.id+' projection cast origin');
    }else assert.ok(known(c[2],c[0],team)&&known(c[2],t,team),d.id+' hidden caster at '+t);
    if(d.teams[bearCast||vengeCast?c[24]:c[2]]!==team)assert.ok(visible(c[4],team),d.id+' unknown cast mask');
    if(item.key==='batrider_firefly'&&item.trails)assert.equal(d.teams[item.actor],team,d.id+' private fire path');
    if(item.aim){
     const click=c[19]??c[0];
     if(item.key==='clinkz_burning_barrage'){
      assert.ok(s.channels.includes(item)&&d.teams[c[2]]===team&&c[3]===-1,d.id+' private barrage direction');
      const arrow=b.flights.find(r=>r[6]===item.cast&&r[5]===2&&r[0]<=t);
      const channel=b.channels.find(r=>r[2]===item.cast&&r[0]<=t&&t<r[1]);
      assert.ok(arrow||channel?.[8]>0&&channel[9]>0,d.id+' unobserved direction');
     }else if(item.key==='undying_soul_rip'&&c[3]===-1){
      const tomb=visibleTomb(c[7],t);
      assert.ok(c[16]===3&&click<=t&&visibleTomb(c[7],click)&&tomb,d.id+' hidden Soul Rip tombstone');
      assert.deepEqual(Array.from(item.aim),tomb.point);
     }else assert.ok(click<=t&&known(c[3],click,team)&&known(c[3],t,team),d.id+' target at '+t);
    }
    cues++;
   }
   for(const c of s.toggles)assert.ok(index.alive(c.actor,t)&&
    all.toggles.some(q=>q.cast===c.cast&&q.actor===c.actor&&q.key===c.key),d.id+' hidden switch at '+t);
   for(const c of [...all.casts,...all.toggles])if(!known(c.actor,t,team))hidden++;
  }
 }
 Object.assign(p,JSON.parse(saved));
 return [d.id,d.mapBuild,times.size,log.length,globals,pins,marks,redacted,cues,hidden];
}
module.exports={checkVision};
if(require.main===module){
 const fs=require('node:fs'),{load}=require('./test-battle.cjs');
 for(const path of process.argv.slice(2)){
  const d=JSON.parse(fs.readFileSync(path));
  const counts=checkVision(d,load(d),true);
  console.log('PASS',d.id,counts[2],'visibility and effect boundary samples');
 }
}
