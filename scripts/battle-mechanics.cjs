// Check the indices consumed by the actual map, one instance at a time.
// No string comparison against localized UI text. The tests only select
// already-exported observations. Actions and outcomes have different clocks.
'use strict';
const assert=require('node:assert/strict');
const buffs={
 item_black_king_bar:'modifier_black_king_bar_immune',
 item_phase_boots:'modifier_item_phase_boots_active',
 item_satanic:'modifier_item_satanic_unholy',
 item_blade_mail:'modifier_item_blade_mail_reflect',
 item_mask_of_madness:'modifier_item_mask_of_madness_berserk'
};
const controls={
 faceless_void_chronosphere:'modifier_faceless_void_chronosphere_freeze',
 enigma_black_hole:'modifier_enigma_black_hole_pull'
};
const wall=new Set(['invoker_ice_wall','dark_seer_wall_of_replica']);
const wards='shadow_shaman_mass_serpent_ward',rain='abyssal_underlord_firestorm';
const blink=new Set(['item_blink','item_swift_blink','item_arcane_blink','item_overwhelming_blink']);
const shrapnel='sniper_shrapnel',slash='pangolier_swashbuckle',staff='monkey_king_boundless_strike';
// Speeds from the 7.42 ability definitions and independent DEM launch
// samples. Additional projectile types need their own observation, not a
// guess based on icon, animation length or the cast-to-hit delta.
const tracking={
 abaddon_death_coil:1300,alchemist_unstable_concoction_throw:900,bounty_hunter_shuriken_toss:1000,
 brewmaster_earth_hurl_boulder:800,broodmother_spawn_spiderlings:1200,chaos_knight_chaos_bolt:900,
 chen_penitence:1400,dazzle_poison_touch:1300,
 naga_siren_ensnare:1500,necrolyte_death_pulse:400,ogre_magi_ignite:1000,
 oracle_fortunes_end:1200,phantom_assassin_stifling_dagger:1200,phantom_lancer_spirit_lance:1000,
 queenofpain_scream_of_pain:900,skeleton_king_hellfire_blast:1200,skywrath_mage_arcane_bolt:500,
 skywrath_mage_concussive_shot:800,snapfire_firesnap_cookie:1200,sven_storm_bolt:1000,
 vengefulspirit_magic_missile:1350,windrunner_shackleshot:1650,witch_doctor_paralyzing_cask:1200,
 item_brick:1400,item_crippling_crossbow:1400,item_ethereal_blade:1400,item_gungir:1900,
 item_harpoon:2000,item_nullifier:1800,item_rod_of_atos:1900
};
const directed=new Set(['windrunner_shackleshot','sven_storm_bolt','witch_doctor_paralyzing_cask',
 'naga_siren_ensnare','chaos_knight_chaos_bolt','chen_penitence','item_rod_of_atos',
 'item_ethereal_blade','item_harpoon','item_nullifier','brewmaster_earth_hurl_boulder']);
const lines={
 // speed, optional length, near and far half-width
 lion_impale:[2800,0,140,140],mirana_arrow:[900,3000,115,115],
 shadow_demon_shadow_poison:[1200,0,200,200],snapfire_scatterblast:[3000,0,250,400],
 windrunner_powershot:[3000,0,125,125],tinker_march_of_the_machines:[400,1800],
 puck_illusory_orb:[750,1950],drow_ranger_multishot:[1300],drow_ranger_wave_of_silence:[2000,900],
 kunkka_tidal_wave:[700,1800],clinkz_burning_barrage:[1200],nyx_assassin_impale:[1600],invoker_tornado:[1000],
 invoker_deafening_blast:[1100],morphling_waveform:[1250]
};
const zones=new Set(['ancient_apparition_ice_vortex','silencer_curse_of_the_silent','witch_doctor_maledict',
 'riki_smoke_screen','item_seeds_of_serenity','batrider_sticky_napalm','lina_light_strike_array',
 'sandking_scorpion_strike','brewmaster_cinder_brew','undying_decay','crystal_maiden_crystal_nova',
 'dark_seer_vacuum','death_prophet_silence','puck_waning_rift','tiny_avalanche',
 'disruptor_kinetic_field','disruptor_static_storm','abyssal_underlord_pit_of_malice','skywrath_mage_mystic_flare']);
const hammer='item_meteor_hammer';
// The independent UnitNames lookup must agree with the chosen ability.
// Each row also needs a full entity handle, a bounded lifetime and a
// visible start. Keep these assertions separate from the parser mapping.
const spawned={
 item_ward_dispenser:['observer_wards','sentry_wards'],item_ward_sentry:['sentry_wards'],item_ward_observer:['observer_wards'],
 item_demonicon:['necronomicon_warrior_3','necronomicon_archer_3'],
 lycan_summon_wolves:['lycan_wolf1','lycan_wolf2','lycan_wolf3','lycan_wolf4'],
 juggernaut_healing_ward:['juggernaut_healing_ward'],invoker_forge_spirit:['invoker_forged_spirit'],
 techies_land_mines:['techies_land_mine'],techies_sticky_bomb:['techies_remote_mine'],
 techies_minefield_sign:['techies_minefield_sign'],ember_spirit_fire_remnant:['ember_spirit_remnant'],
 earth_spirit_stone_caller:['earth_spirit_stone'],templar_assassin_psionic_trap:['templar_assassin_psionic_trap'],
 pugna_nether_ward:['pugna_nether_ward'],broodmother_spin_web:['broodmother_web'],
 warlock_rain_of_chaos:['warlock_golem'],witch_doctor_death_ward:['witch_doctor_death_ward'],
 rattletrap_power_cogs:['rattletrap_cog'],furion_force_of_nature:['furion_treant','furion_treant_large'],
 elder_titan_ancestral_spirit:['elder_titan_ancestral_spirit'],beastmaster_summon_razorback:['beastmaster_boar'],
 beastmaster_summon_raptor:['beastmaster_hawk'],venomancer_plague_ward:['venomancer_plague_ward'],
 enigma_demonic_conversion:['lesser_eidolon','eidolon','greater_eidolon','dire_eidolon','dire_eidolon2'],
 undying_tombstone:[1,2,3,4,5].map(n=>'unit_tombstone'+n),visage_summon_familiars:[1,2,3].map(n=>'visage_familiar'+n)
};
const many=new Set(['item_demonicon','invoker_forge_spirit','lycan_summon_wolves','warlock_rain_of_chaos',
 'rattletrap_power_cogs','furion_force_of_nature','beastmaster_summon_raptor','enigma_demonic_conversion',
 'visage_summon_familiars','venomancer_plague_ward']);
const connections=new Set(['spirit_breaker_charge_of_darkness','wisp_tether','huskar_life_break']);
const orbs=['invoker_quas','invoker_wex','invoker_exort'];
const switches=new Set(['pudge_rot','morphling_morph_str','morphling_morph_agi','leshrac_pulse_nova',
 'largo_amphibian_rhapsody','winter_wyvern_arctic_burn','muerta_gunslinger','doom_bringer_scorched_earth',
 'item_armlet','item_berserkers_sabatons','witch_doctor_voodoo_restoration','medusa_split_shot','troll_warlord_switch_stance']);
// Independent of the player's modifier queue: the third following orb
// cast displaces this one. A repeated Invoke still consumes a log entry.
function checkElements(d,run,scene){
 const {casts,names}=d.battle,j=d.heroNames.indexOf('invoker');
 const states=run('statuses')[j]?.filter(s=>s.orb)||[];
 const status=new Map(states.filter(s=>s.cast!=null).map(s=>[s.cast,s]));
 const sequence=states.filter(s=>s.from<0&&s.end>0).map(s=>s.skill);
 const spells=['cold_snap','ghost_walk','ice_wall','tornado','deafening_blast','forge_spirit','emp','alacrity','chaos_meteor','sun_strike'];
 const combinations=['000','001','002','011','012','022','111','112','122','222'];
 const times=casts.filter(c=>c[2]===j&&orbs.includes(names[c[1]])).map(c=>c[0]);
 let n=0;
 return (i,c,k)=>{
  if(c[2]!==j||j<0||(c[10]&33))return '非主英雄';
  if(k==='invoker_invoke'){
   const combo=sequence.slice(-3).map(s=>orbs.indexOf(s)).sort().join('');
   const result=spells[combinations.indexOf(combo)];
   if(!result||scene(c[0]).casts.find(v=>v.cast===i)?.invoked!=='invoker_'+result)return '祈唤结果';
   return;
  }
  sequence.push(k);
  const s=status.get(i),until=times[n+3];
  n++;
  if(!s||s.skill!==k||s.from!==c[0]/1000||s.kind!=='modifier_'+k+'_instance')return '元素施加';
  if(until==null?s.removed!=null||s.end<=d.duration:s.end!==until/1000||s.removed!==s.end)return '元素替换时刻';
 };
}
const signatures={
 ...Object.fromEntries([...switches].map(k=>[k,'开关型施放、自身状态和持续图标的起止'])),
 ...Object.fromEntries(orbs.map(k=>[k,'每个元素的生效与替换，含终场保留'])),
 invoker_invoke:'按施放先后核对三个元素和祈唤结果',
 ...Object.fromEntries([...connections].map(k=>[k,'自身状态、每段目标和连线起止'])),
 ...Object.fromEntries(Object.keys(spawned).map(k=>[k,k==='item_ward_dispenser'?'切换或放置，守卫类型与显示时段':'生成单位名、句柄、位置与独立区间'])),
 ...Object.fromEntries([...blink].map(k=>[k,'实际移动起点与终点'])),
 ...Object.fromEntries([...zones].map(k=>[k,'位置、粒子尺寸与实测时刻'])),
 ...Object.fromEntries(Object.keys(tracking).map(k=>[k,directed.has(k)?'首目标、各段速度与终止依据':'各段目标、速度与终止依据'])),
 ...Object.fromEntries(Object.keys(lines).map(k=>[k,'弹道来源、速度与行程'])),
 snapfire_firesnap_cookie:'本人起跳与落地，其他目标追踪段及英雄位移',
 puck_illusory_orb:'直线速度与射程或逐包曲线与销毁',
 grimstroke_ink_creature:'幻影实体与成功返回的追踪弹',
 hoodwink_bushwhack:'发射方向、销毁时刻、落地粒子与尺寸',
 broodmother_sticky_snare:'两端、矢量、预警与生效粒子、独立寿命',
 [hammer]:'引导边界、打断或落点和尺寸',
 [slash]:'位移与每次实测刺击方向、长度和宽度',
 [staff]:'同帧落棍的两端、长度、半宽与显示起止',
 [shrapnel]:'落点、粒子尺寸与预警时序',
 [wards]:'首批十根蛇棒独立单位',
 [rain]:'初始区域、逐波位置与半径',
 ...Object.fromEntries([...wall].map(k=>[k,'两端、直线与寿命'])),
 ...Object.fromEntries(Object.keys(buffs).map(k=>[k,'本人状态生效与移除'])),
 ...Object.fromEntries(Object.keys(controls).map(k=>[k,'区域、来源与存活受控者']))
};
const columns=['施放','图标候选','区域','按时可查区域','有时长飞行','按时可查飞行','零时长飞行',
 '位移','可查位移','引导','可查引导','位置反馈','可查位置反馈','专项目标','专项符合','仅供落雷核查'];
const targetColumns=['仅日志目标','日志与指令同名','仅弹道目标','弹道目标冲突','首发可比','首发与候选不同','已隐去存疑指向'];
function auditMap(d,model,group,out,tested){
 const b=d.battle,{index,run}=model,p=index.p,saved=JSON.stringify(p);
 const api=run('BattleIndex');
 for(const g of ['global','skill','item','state'])api.select(p,g,'all');
 p.layers.attacks=true;
 const rows=new Map(),n=b.casts.length;
 const cells=Array.from({length:n},()=>({areas:[],channels:[],moves:[],flights:[],errors:[]}));
 const name=c=>b.names[c?.[1]],point=(a,x,y)=>a?.[0]===x&&a?.[1]===y;
 const row=k=>{
  if(!rows.has(k))rows.set(k,{k,counts:Array(columns.length).fill(0),targets:{},failures:new Map()});
  return rows.get(k);
 };
 const fail=(r,t,reason)=>{
  const example=r.failures.get(reason);
  if(example)example.n++;
  else r.failures.set(reason,{n:1,t});
 };
 const memo=new Map();
 const scene=t=>{
  if(!memo.has(t)){
   if(memo.size>48)memo.clear();
   memo.set(t,index.at(t/1000,'all'));
  }
  return memo.get(t);
 };
 const links=new Map(),status=new Map(),starts=new Map();
 function add(m,k,x){
  if(!m.has(k))m.set(k,[]);
  m.get(k).push(x);
 }
 for(const l of b.links){
  const k=b.names[l[8]],effect=b.names[l[2]];
  if(controls[k]===effect&&effect)add(links,k+'/'+l[4],l);
  if(buffs[k]===effect&&effect)add(links,k+'/'+l[11],l);
 }
 for(const list of run('statuses'))for(const s of list){
  if(Object.hasOwn(buffs,s.skill)&&buffs[s.skill]===s.kind)add(status,s.skill+'/'+s.target,s);
  if(s.switchCast!=null)starts.set(s.switchCast,s);
 }
 // Native drawings replace the generic icon and movement arrow. Check
 // the same cast and victim, including an instant handover to a pin.
 const bulwark='mars_bulwark',spear='mars_spear',fan='mars_gods_rebuke',rp='magnataur_reverse_polarity';
 const shieldEdges=new Set(),pinCasts=new Set();
 for(const l of b.links){
  if(b.names[l[2]]==='modifier_mars_spear_stun')pinCasts.add(l[13]);
  if(b.names[l[2]]!=='modifier_mars_bulwark_active')continue;
  const up=ms=>scene(ms).mars?.some(m=>m.kind==='shield'&&m.actor===l[1]);
  if(up(l[0])&&!up(l[0]-1))shieldEdges.add(l[0]);
  if(l[9]>l[0]&&up(l[9]-1)&&!up(l[9]))shieldEdges.add(l[9]);
 }
 for(const [i,c] of b.casts.entries()){
  const k=name(c),r=row(k);
  r.counts[0]++;
  // Some spells use the actual movement, channel or status in place of a text label.
  const start=scene(c[0]);
  if(k==='rattletrap_jetpack_toggle'){
   const edge=b.links.find(l=>l[1]===c[2]&&b.names[l[2]]==='modifier_rattletrap_jetpack'&&
    [l[0],l[9]].some(t=>t>=c[0]&&t<=c[0]+70));
   const flying=ms=>[...scene(ms).clockStates.values()].some(x=>x.target===c[2]&&x.key==='rattletrap_jetpack');
   if(edge&&flying(c[0]-1)!==flying(c[0]+70))r.counts[1]++;
   else fail(r,c[0],'飞行切换');
   continue;
  }
  if(start.casts.some(x=>x.cast===i&&x.key===k&&x.actor===c[2])||
     start.phoenixCues?.some(x=>x.cast===i&&x.key===k&&x.actor===c[2])||
     start.magnus?.some(x=>x.cast===i&&x.key===k&&x.actor===c[2])||
     start.mars?.some(x=>x.cast===i&&x.key===k&&x.actor===c[2])||
     start.flights.some(x=>x.cast===i&&x.key===k&&(x.mars||x.magnusWave||
      k==='kunkka_tidal_wave'&&x.actor===c[2]&&x.origin&&x.dest))||
     start.areas.some(x=>x.cast===i&&x.key===k&&x.mars)||
     k===bulwark&&d.heroNames[c[2]]==='mars'&&shieldEdges.has(c[0])||
     k==='antimage_blink'&&start.moves.some(x=>x.cast===i&&x.actor===c[2])||
     k==='antimage_counterspell'&&(c[10]&256?start.reflections.some(x=>x.cast===i):start.shields.get(c[2])?.since===c[0])||
     k==='lone_druid_spirit_bear_return'&&start.channels.some(x=>x.cast===i&&x.key===k)||
     k==='rattletrap_jetpack'&&[...start.clockStates.values()].some(x=>x.target===c[2]&&x.key===k&&x.from===c[0]))
   r.counts[1]++;
  else{fail(r,c[0],'施放点未知');cells[i].errors.push('施放点未知')}
 }
 for(const z of b.regions){
  const [a,end,i]=z,k=name(b.casts[i]),r=row(k),cell=cells[i];
  cell.areas.push(z);
  // Helper entities have no visible body. Cogs and flare illumination
  // are represented separately by summon and particle rows.
  if((k==='rattletrap_rocket_flare'||k==='rattletrap_power_cogs')&&!(z[9]&(8|16))&&z[6]===0){
   assert.ok(!scene(z[14]).areas.some(x=>x.cast===i&&x.owner===z[3]),k+' duplicate helper');
   continue;
  }
  // Zeus spawns several observer effects. Only independent positive
  // damage produces a lightning flash. None of these are lasting areas.
  if(k==='zuus_thundergods_wrath'){
   r.counts[15]++;
   assert.ok(!scene(z[14]).areas.some(a=>a.key===k));
   continue;
  }
  if(z[9]&(1024|2048)){
   const ms=z[9]&2048?a:z[18];
   // Collisions with non-heroes also have a tip particle. Only a
   // confirmed hero pin may put an impact marker on the hero map.
   if(k===spear&&!pinCasts.has(i)){
    assert.ok(!scene(ms).mars?.some(x=>x.cast===i&&x.kind==='impact'),d.id+' false spear pin '+i);
    continue;
   }
   r.counts[11]++;
   const shown=x=>x.cast===i&&x.key===k&&point(x.point,z[4],z[5]);
   if(scene(ms).areas.some(x=>x.impact&&shown(x))||
      k===rp&&scene(ms).magnus?.some(x=>x.kind==='ring'&&shown(x)&&x.radius===z[6])||
      k===fan&&scene(ms).mars?.some(x=>x.kind==='fan'&&shown(x)&&x.radius===z[6]&&point(x.axis,z[16],z[17]))||
      k===spear&&scene(ms).mars?.some(x=>x.kind==='impact'&&shown(x)))r.counts[12]++;
   else fail(r,ms,'瞬发落点');
  }
  if(z[9]&2048)continue;
  const t=Math.max(a,z[14]);
  r.counts[2]++;
  if(k==='lone_druid_spirit_bear'&&(z[9]&16)){
   const live=ms=>{const u=scene(ms).spiritBear;return u?.handle===z[3]&&u.from===a&&u.owner===b.casts[i][2]};
   if(t<end&&live(t))r.counts[3]++;
   else{fail(r,t,'熊灵起点');cell.errors.push('熊灵起点')}
   assert.ok(!live(end),d.id+' Spirit Bear survives its interval');
   continue;
  }
  // Simultaneous slashes can share their start and cast. Gorgon's three
  // circles share both too, but have distinct centres and end times.
  const same=v=>v.cast===i&&v.owner===z[3]&&!v.impact&&v.from===a&&
   (k!=='medusa_gorgon_grasp'||point(v.point,z[4],z[5]))&&
   (!(z[9]&512)||point(v.axis,z[16],z[17])&&point(v.point,z[4],z[5]));
  const x=scene(t).areas.find(same);
  if(k==='medusa_gorgon_grasp')assert.equal(x?.radius,z[6],d.id+' Gorgon circle '+i);
  // An Orbit blade can already have moved on the first visible tick.
  let radius=z[6];
  if(k==='luna_lunar_orbit')for(let j=0;j<z[12].length&&z[12][j]<=t;j+=4)radius=z[12][j+3];
  if(x&&t<end&&(x.luna?x.shape===1&&x.radius===radius&&x.remaining===z[7]-(t-a):x.shape===z[13]))r.counts[3]++;
  else{fail(r,t,'区域起点');cell.errors.push('区域起点')}
  if(scene(end).areas.some(same))
   throw Error(d.id+' '+k+' region survives its end '+end);
 }
 for(const f of b.flights){
  if(f[5]===0)continue;
  const k=b.names[f[2]],r=row(k);
  if(f[6]>=0)cells[f[6]].flights.push(f);
  if(f[1]===f[0]){r.counts[6]++;continue}
  r.counts[4]++;
  const t=Math.floor((f[0]+f[1])/2);
  const leg=scene(t).flights.find(x=>x.key===k&&x.cast===f[6]&&x.handle===f[9]);
  if(leg&&[...leg.head,...leg.tail].every(Number.isFinite))r.counts[5]++;
  else{
   fail(r,t,'弹道中点');
   if(f[6]>=0)cells[f[6]].errors.push('弹道中点');
  }
  if(f[5]===2&&f[16]>0&&leg){
   // Ships and waves use the launch point and the full sailing line.
   // Only a wave with a measured constant width draws a crest.
   if(k==='kunkka_tidal_wave'||k==='kunkka_ghostship'){
    const speed=Math.hypot(f[12],f[13]);
    assert.ok(speed>0&&point(leg.origin,f[10],f[11])&&
     point(leg.dest,f[10]+f[12]*f[16]/speed,f[11]+f[13]*f[16]/speed),k+' sailing line');
    const crest=k==='kunkka_tidal_wave'&&f[18]===f[19]&&f[18]>=750&&f[18]<2000;
    assert.equal(leg.width,crest?f[18]:undefined,k+' wave width');
    assert.equal(leg.cone,undefined,k+' duplicate cone');
    continue;
   }
   if(k==='keeper_of_the_light_illuminate'||k==='shredder_chakram'){
    if(k==='keeper_of_the_light_illuminate')assert.equal(leg.width,f[18],k+' wave width');
    else{
     const radius=f[18]||200;
     assert.equal(leg.radius,radius>0&&radius<=4000?radius:undefined,k+' disc radius');
    }
    assert.equal(leg.cone,undefined,k+' duplicate cone');
    continue;
   }
   if(!(f[18]>0&&f[19]>0))continue;
   // A rolling meteor is a circle at the head, not a cone along the path.
   if(k==='invoker_chaos_meteor'&&f[18]===f[19]){
    assert.equal(leg.meteorRadius,f[18],k+' rolling radius');
    assert.equal(leg.cone,undefined,k+' duplicate cone');
    continue;
   }
   const progress=Math.min(1,Math.hypot(leg.head[0]-f[10],leg.head[1]-f[11])/f[16]);
   assert.ok(point(leg.cone,f[10],f[11])&&leg.cone[2]===f[18]&&
    Math.abs(leg.cone[3]-((1-progress)*f[18]+progress*f[19]))<.01,k+' projected half-width');
   if(leg.mars||k==='venomancer_venomous_gale')assert.equal(leg.width,f[18],k+' drawn half-width');
  }
 }
 for(const m of b.moves){
  const i=m[2],k=name(b.casts[i]),r=row(k);
  cells[i].moves.push(m);r.counts[7]++;
  // The first visible result must have both the log and packet.
  const arrival=Math.max(m[0],m[1],b.casts[i][0]);
  const actor=k==='lone_druid_spirit_bear_return'&&m[3]===-1?b.casts[i][24]:m[3];
  const x=scene(arrival).moves.find(v=>v.cast===i&&v.actor===actor&&point(v.origin,m[4],m[5])&&point(v.dest,m[6],m[7]));
  const stop=scene(arrival),ends=v=>v.cast===i&&v.target===actor&&v.ended&&point(v.dest,m[6],m[7]);
  // Death ends a carry or push at once. Check the actual destination
  // before death and that no movement survives it.
  const layer=k===fan?'mars':k==='magnataur_skewer'?'magnus':null;
  const same=v=>v.cast===i&&v.target===actor&&v.key===k;
  const killed=layer&&arrival>m[0]&&index.alive(actor,arrival-1)&&!index.alive(actor,arrival)&&
   scene(arrival-1)[layer]?.some(v=>same(v)&&!v.ended&&point(v.dest,m[6],m[7]))&&
   !stop[layer]?.some(same);
  if(x||killed||stop.magnus?.some(ends)||stop.mars?.some(ends)||
     k==='magnataur_horn_toss'&&stop.magnus?.some(v=>v.kind==='carry'&&v.target===actor&&point(v.landing,m[6],m[7]))||
     k===spear&&stop.mars?.some(v=>v.kind==='pin'&&v.cast===i&&v.target===actor)&&
      scene(arrival-1).mars?.some(v=>v.kind==='drag'&&v.cast===i&&v.target===actor))r.counts[8]++;
  else{fail(r,arrival,'位移终点');cells[i].errors.push('位移终点')}
 }
 for(const h of b.channels){
  const i=h[2],k=name(b.casts[i]),r=row(k);
  cells[i].channels.push(h);r.counts[9]++;
  const instant=h[0]===h[1]&&h[7]===-1;
  if(scene(h[0]).channels.some(x=>x.cast===i&&!!x.interrupted===instant)&&
     !scene(h[1]).channels.some(x=>x.cast===i&&!x.interrupted))r.counts[10]++;
  else{fail(r,h[0],'引导边界');cells[i].errors.push('引导边界')}
 }
 const segments=new Map();
 for(const r of b.connections||[]){
  if(!segments.has(r[2]))segments.set(r[2],[]);
  segments.get(r[2]).push(r);
 }
 const checkOrbs=d.heroNames.includes('invoker')?checkElements(d,run,scene):null;
 function check(i,c,k){
  const {areas,channels,moves,errors}=cells[i],z=areas[0];
  // Shard launches an extra linear fireball, independently of the cookie delivery.
  const flights=k==='snapfire_firesnap_cookie'?cells[i].flights.filter(f=>f[5]!==2):cells[i].flights;
  if(errors.length)return errors[0];
  if(!c[5]||!c[6])return '缺少行为实体';
  if(switches.has(k)){
   if(c[2]<0||c[10]&32)return '非主英雄';
   const mode=c[10]&24;
   if(mode!==8&&mode!==16)return '普通施放形态另查';
   if(scene(c[0]).casts.find(x=>x.cast===i)?.toggle!==mode)return '开关方向';
   if(mode===16){
    if(scene(c[0]).toggles.some(x=>b.casts[x.cast]?.[6]===c[6]))return '关闭后持续图标残留';
    return;
   }
   const s=starts.get(i);
   if(!s||s.skill!==k||s.target!==c[2]||Math.round(s.from*1000)!==c[0])return '自身开关状态';
   const a=c[0]+(k.startsWith('item_')?1450:760),end=Math.round(s.end*1000);
   const shown=t=>scene(t).toggles.some(x=>x.cast===i&&x.actor===c[2]&&x.key===k);
   if(end<c[0]||shown(a-1)||shown(end))return '持续图标越界';
   if(end>a&&index.alive(c[2],a)&&!shown(a))return '缺少持续图标';
   return;
  }
  if(orbs.includes(k)||k==='invoker_invoke')return checkOrbs?checkOrbs(i,c,k):'非主英雄';
  if(connections.has(k)){
   const parts=segments.get(i);
   if(!parts)return '缺少持续连线';
   if(c[8]!==parts[0][7]||c[7]>0&&c[7]!==parts[0][3])return '首段目标或起始帧';
   for(const [j,a] of parts.entries()){
    if(a[9])return '终场截断';
    if(!a[5]||a[5]!==parts[0][5]||!a[6]&&!a[8])return '缺少连线依据';
    if(j&&parts[j-1][1]>a[0])return '目标重叠';
    const active=t=>scene(t).connections.filter(v=>v.cast===i&&v.from===a[0]);
    if(active(a[0]-1).length||active(a[1]).length)return '连线边界';
    const mid=active(Math.floor((a[0]+a[1]-1)/2));
    if(mid.length!==1||mid[0].handle!==a[3])return '连线目标不可见';
   }
   return;
  }
  if(Object.hasOwn(spawned,k)){
   if(k==='item_ward_dispenser'&&c[11]===9){
    if(areas.length||!scene(c[0]).casts.some(x=>x.cast===i&&x.switchWard))return '切换与放置冲突';
    return;
   }
   const units=areas.filter(z=>z[9]&16);
   if(!units.length||!many.has(k)&&units.length!==1)return '召唤物数量';
   if(new Set(units.map(z=>z[3])).size!==units.length)return '重复召唤物句柄';
   const types=units.map(z=>b.names[z[25]]);
   if(k==='item_demonicon'&&(units.length!==4||spawned[k].some(v=>types.filter(s=>s==='npc_dota_'+v).length!==2)))
    return '冥灵书单位组合';
   if(k==='lycan_summon_wolves'&&(units.length!==((c[10]&4)?3:2)||new Set(types).size!==1))return '狼群数量或等级';
   let clipped=false;
   for(const u of units){
    const type=b.names[u[25]];
    if(!(u[9]&1)||!(u[3]>0)||!spawned[k].some(v=>type==='npc_dota_'+v))return '单位类型或实体';
    if(u[9]&4096)clipped=true;
    const t=Math.max(u[0],u[14]);
    const visible=ms=>scene(ms).areas.find(a=>a.cast===i&&a.owner===u[3]&&a.unitKey===type);
    if(!visible(t)||visible(t-1)||visible(u[1]))return '单位时段';
    const changes=u[11];
    if(changes.length){
     const j=changes.length-4,at=changes[j];
     if(at>=t&&at<u[1]&&!point(visible(at)?.point,changes[j+1],changes[j+2]))return '单位轨迹';
    }else if(!point(visible(t).point,u[4],u[5]))return '单位坐标';
   }
   if(clipped)return '单位终局截断';
   return;
  }
  if(k==='broodmother_sticky_snare'){
   const a=areas.find(v=>v[9]&512),b=areas.find(v=>v[9]&256);
   if(areas.length!==2||!a||!b||a[3]===b[3]||a[15]===b[15]||a[22]!==b[22])return '网线锚点';
   if(!(c[10]&2)||areas.some(v=>(v[9]&131075)!==131075||v[19]<0||v[19]>=1000||v[9]&4096)||
      Math.hypot(a[16]-b[4],a[17]-b[5])>=1||Math.hypot(a[16]-a[4],a[17]-a[5])>901)return '网线矢量';
   if(Math.abs(a[10]-a[22]-2000)>100||a[10]>=a[1])return '网线生效粒子';
   const line=ms=>scene(ms).areas.find(r=>r.cast===i&&r.thread&&!r.secondary&&point(r.axis,a[16],a[17]));
   if(line(a[14]-1)||!line(a[14])?.warning||!line(a[10]-1)?.warning||line(a[10])?.warning!==false||
      line(a[1]-1)?.warning!==false||line(a[1]))return '网线显示时段';
   return;
  }
  if(k==='grimstroke_ink_creature'){
   if(!areas.length||areas.some(z=>!(z[9]&16)||z[9]&4096||!z[3]))return '幻影实体';
   for(const f of flights){
    if(!areas.some(z=>z[3]===f[7]&&z[0]<=f[0]&&z[1]>=f[0])||!f[16]||
       f[8]!==c[5]||f[5]!==1||f[12]!==1150||![1,2,4].includes(f[15]))return '幻影返回';
   }
   return;
  }
  if(k==='hoodwink_bushwhack'){
   if(flights.length!==1||areas.length!==1)return '发射或落地数';
   const f=flights[0],speed=Math.hypot(f[12],f[13]);
   if(f[5]!==2||f[7]!==c[5]||f[1]!==z[0]||!(z[9]&65536)||Math.abs(speed-1200)>.1)return '飞网发射';
   const dx=z[4]-f[10],dy=z[5]-f[11];
   if(Math.abs(dx*f[13]-dy*f[12])/speed>=1||Math.abs(Math.hypot(dx,dy)-f[16])>41)return '飞网方向或距离';
   if(!z[6]||z[6]!==z[20]||z[6]!==z[21]||!scene(z[0]).areas.some(x=>x.cast===i&&x.impact&&x.radius===z[6]))
    return '飞网尺寸或落地';
   return;
  }
  if(Object.hasOwn(tracking,k)||Object.hasOwn(lines,k)){
   if(k==='snapfire_firesnap_cookie'){
    const self=c[5]===c[7]&&c[2]>=0&&c[2]===c[3];
    if(self&&flights.length)return '自身额外弹道';
    if(c[3]>=0){
     const delivery=flights.find(f=>f[5]===1&&f[8]===c[7]&&f[7]===c[5]);
     if(!moves.length&&delivery&&!areas.length){
      const died=b.globals.some(g=>g[1]===0&&g[2]===c[3]&&g[0]>=c[0]&&g[0]<delivery[1]);
      const channel=b.channels.some(h=>b.casts[h[2]][5]===c[7]&&h[0]<=delivery[1]&&delivery[1]<h[1]);
      if(!died&&!channel)return '饼干位移';
     }else{
      const m=moves[0];
      if(moves.length!==1||m[3]!==c[3]||m[0]<c[0]||m[0]>=m[1]||
         m.slice(4,8).some(x=>x<=0)||Math.hypot(m[6]-m[4],m[7]-m[5])<1)return '饼干位移';
      if(self)return;
     }
    }
   }
   if((k==='drow_ranger_multishot'||k==='clinkz_burning_barrage')&&channels.length!==1)return '连射引导';
   if(!flights.length){
    if(k==='drow_ranger_multishot'&&channels.length===1&&channels[0][7]===-1&&
       channels[0][1]===channels[0][0]&&scene(channels[0][0]).channels.some(x=>x.cast===i&&x.interrupted))return;
    return '缺关联发射';
   }
   if(directed.has(k)){
    const first=Math.min(...flights.map(f=>f[0]));
    if(!c[7]||c[16]<=0||!flights.some(f=>f[0]===first&&f[8]===c[7]))return '首目标';
   }
   for(const f of flights){
    if(f[0]+100<c[0]||f[1]<f[0]||!f[10]||!f[11])return '发射时刻或位置';
    if(Object.hasOwn(tracking,k)){
     if(f[5]!==1||!f[8]||!f[13]?.length)return '追踪目标或路径';
     if(f[12]!==tracking[k])return '追踪速度';
     if(![1,2,4].includes(f[15]))return '追踪终点待查';
     if(f[7]&&f[7]!==c[5]&&k!=='naga_siren_ensnare'){
      // A shard missile launches its second leg from the first victim.
      // Require one matching arrival on this cast, not just a shared name.
      const bounce=k==='vengefulspirit_magic_missile'&&f[7]===c[7]&&f[8]!==f[7]&&f[16]===c[6]&&
       flights.filter(a=>a[7]===c[5]&&a[8]===f[7]&&a[16]===c[6]&&a[1]===f[0]&&a[9]!==f[9]).length===1;
      if(!bounce)return '弹道来自其他单位';
     }
     if(k==='naga_siren_ensnare'&&f[7]!==c[5]&&f[8]!==c[7])return '幻象网目标';
     continue;
    }
    if(f[7]!==c[5])return '发射实体';
    if(k==='puck_illusory_orb'&&f[5]===1){
     if(f[17]!==2||f[15]!==6||f[13].length<6||f[16]!==c[6])return '曲线观测';
     continue;
    }
    const [speed,range,near,far]=lines[k];
    if(f[5]!==2||Math.abs(Math.hypot(f[12],f[13])-speed)>.5)return '直线速度';
    if(f[16]<=0||range&&Math.abs(f[16]-range)>.5)return '直线距离';
    if(near&&(f[18]<near||f[18]-near!==f[19]-far))return '宽度或变体';
    if(f[20]&4096)return '弹道终局截断';
    if(k==='tinker_march_of_the_machines'){
     const dx=z?.[4]-f[10],dy=z?.[5]-f[11];
     if(!z||f[0]<z[0]||f[0]>z[1]||Math.abs((dx*f[12]+dy*f[13])/speed-900)>1||
        Math.abs(dx*f[13]-dy*f[12])/speed>901)return '机械行进区域';
    }
   }
   return;
  }
  if(k===hammer){
   if(channels.length!==1||channels[0][4]!==c[6])return '引导句柄';
   const h=channels[0];
   if(h[3]<=0||h[1]<=h[0])return '引导时长';
   if(h[1]-h[0]<h[3]-80){
    if(areas.length||!scene(h[1]).channels.some(x=>x.cast===i&&x.interrupted))return '提前结束';
    return;
   }
   if(areas.length!==1||!h[7]||z[6]!==h[7]||z[20]!==z[21]||Math.abs(z[0]-h[1])>70||
      Math.hypot(z[4]-h[5],z[5]-h[6])>1)return '预警与落地';
   if(!scene(h[8]).areas.some(x=>x.cast===i&&x.warning&&x.radius===h[7]))return '引导预警';
   return;
  }
  if(blink.has(k)){
   if(moves.length!==1||!moves[0][10])return '缺少起点';
   const m=moves[0];
   if(m[3]!==c[2]||m.slice(4,8).some(v=>v<=0)||Math.hypot(m[4]-m[6],m[5]-m[7])<=1)return '位移或主体';
   return;
  }
  if(Object.hasOwn(buffs,k)){
   if(c[2]<0){
    const bear=/^npc_dota_lone_druid_bear[1-4]?$/.test(b.names[c[23]]),who=bear?'熊灵':'分身';
    if(bear&&d.heroNames[c[24]]!=='lone_druid')return '熊灵归属';
    if(areas.length!==1||!(z[9]&32768)||z[3]!==c[5]||b.names[z[25]]!==buffs[k])return who+'身份';
    if((z[9]&4096)||Math.abs(c[0]-z[0])>70||z[0]>=z[1])return who+'状态起止';
    if(!scene(z[14]).areas.some(x=>x.cast===i&&x.owner===c[5]&&x.replica===buffs[k]&&x.bearer===who))
     return who+'本人状态';
    return;
   }
   const ls=(links.get(k+'/'+c[6])||[]).filter(l=>l[6]===c[5]&&l[7]===c[5]&&Math.abs(l[0]-c[0])<=70);
   const xs=(status.get(k+'/'+c[2])||[]).filter(s=>Math.abs(Math.round(s.from*1000)-c[0])<=70);
   if(ls.length!==1||xs.length!==1)return '唯一来源或目标';
   const [l]=ls,[s]=xs;
   // The replay stops while the self buff is still active. Keep the
   // instance in the denominator and distinguish it from lost removals.
   const end=Math.round(d.duration*1000);
   if(l[9]<0&&!Number.isFinite(s.removed)&&l[0]<=end&&l[0]+l[10]>end)return '终场截断';
   if(l[9]<0||!Number.isFinite(s.removed))return '缺移除';
   if(Math.abs(l[0]-Math.round(s.from*1000))>70||Math.abs(l[9]-Math.round(s.removed*1000))>70||
      Math.abs(l[9]-Math.round(s.end*1000))>70)return '状态起止差';
   const t=Math.max(l[0],Math.round(s.from*1000));
   // Merge use and buff at first. Disable only the item layer to
   // prove the simultaneous independent status survives filtering.
   if(t<l[9]&&index.alive(c[2],t)){
    const badge=x=>x.badges.get(c[2])?.some(v=>v.key===buffs[k]);
    if(!scene(t).casts.some(x=>x.cast===i)||badge(scene(t)))return '起始合并';
    p.layers.items=false;
    const separate=index.at(t/1000,'all');
    p.layers.items=true;
    if(!badge(separate))return '本人状态';
    const held=c[0]+1450;
    if(held<l[9]&&held<Math.round(s.end*1000)&&index.alive(c[2],held)&&
       !scene(held).casts.some(x=>x.key===k&&x.actor===c[2])&&!badge(scene(held)))return '持续状态';
   }
   return;
  }
  if(k===slash){
   if(moves.length!==1||!areas.length)return '位移或刺击';
   for(const a of areas){
    if(a[13]!==3||!(a[9]&512)||(a[9]&256)||a[20]!==a[6]||a[21]!==a[6]||a[6]<155)return '方向或宽度';
    const span=Math.hypot(a[16]-a[4],a[17]-a[5]);
    if(![850,1050].some(n=>Math.abs(span-n)<2))return '刺击长度';
   }
   return;
  }
  if(k===wards){
   const first=areas.filter(z=>(z[9]&16)&&!(z[9]&256));
   if(first.length!==10||new Set(first.map(z=>z[3])).size!==10)return '首批数量或身份';
   if(first.some(z=>z[1]<=z[0]||z[9]&4096))return '单位寿命截断';
   return;
  }
  if(areas.length!==1||!z)return '多区域或缺区域';
  if(k===staff){
   if(z[0]!==z[1]||z[0]<c[0]||z[13]!==3||!(z[9]&2048)||!(z[9]&512))return '落棍时刻或形状';
   if(Math.abs(Math.hypot(z[16]-z[4],z[17]-z[5])-1100)>=1)return '棍长';
   if(!(z[9]&4)||z[6]<150||z[6]!==z[20]||z[6]!==z[21])return '半宽缺少交叉证据';
   const visible=t=>scene(t).areas.some(x=>x.cast===i&&x.impact&&x.radius===z[6]&&
    point(x.point,z[4],z[5])&&point(x.axis,z[16],z[17]));
   if(visible(z[0]-1)||!visible(z[0])||!visible(z[0]+274)||visible(z[0]+275))return '落棍显示边界';
   return;
  }
  if(z[9]&4096)return '区域终局截断';
  if(zones.has(k)){
   if(!(z[19]>=0&&z[19]<1000||z[24]>=0&&z[24]<1000))return '中心缺少交叉证据';
   if(!(z[20]>0&&z[21]>0&&Math.abs(z[20]-z[21])<.05&&Math.abs(z[6]-z[20])<.05))return '尺寸交叉';
   const t=z[9]&2048?z[0]:z[18];
   if(!scene(t).areas.some(x=>x.cast===i&&point(x.point,z[4],z[5])&&x.radius===z[6]))return '位置或半径呈现';
   return;
  }
  if(wall.has(k)){
   if(z[13]!==2||!z[16]||!z[17]||Math.hypot(z[16]-z[4],z[17]-z[5])<1)return '墙端点';
   const x=scene(z[14]).areas.find(v=>v.cast===i);
   if(!point(x?.axis,z[16],z[17])||!point(x?.point,z[4],z[5]))return '轴线';
   if(z[9]&8192){
    if(!(c[10]&2)||!(z[9]&64)||!x.warning||Math.abs(z[10]-z[0]-1300)>100||
       z[20]!==z[21]||z[6]!==z[20]||z[10]>=z[1])return '浮冰预警或尺寸';
    const active=scene(z[10]).areas.find(v=>v.cast===i&&!v.warning);
    if(!active||active.formation!==0)return '浮冰开始';
    if(z[1]-z[10]>500&&!scene(z[10]+500).areas.some(v=>v.cast===i&&v.formation===300))return '浮冰形成速度';
   }
   return;
  }
  if(k===rain){
   if(!(z[9]&1)||!!(z[9]&32)!==!!c[7]||z[12].length<4)return '单位目标或波次';
   for(let j=0;j<z[12].length;j+=4){
    const [t,x,y,r]=z[12].slice(j,j+4);
    if(!scene(t).areas.some(a=>a.cast===i&&point(a.point,x,y)&&a.radius===r&&r>0))return '波次位置或尺寸';
   }
   return;
  }
  if(k===shrapnel||k==='faceless_void_chronosphere'){
   // Shrapnel can use the launch particle's endpoint confirmed by the
   // order. Its activation particle then supplies the effective radius.
   const center=z[19]>=0&&z[19]<1000||k===shrapnel&&z[24]>=0&&z[24]<1000;
   if((z[9]&7)!==7||!center||z[20]<=0||Math.abs(z[20]-z[21])>.05)return '中心或尺寸交叉';
   const t=z[18],x=scene(t).areas.find(v=>v.cast===i&&v.owner===z[3]);
   if(!x||x.radius!==z[6]||!point(x.point,z[4],z[5]))return '实测尺寸生效点';
   if(k===shrapnel){
    if(!(z[9]&64)||z[10]<=z[0])return '缺少预警';
    if(z[14]<z[10]&&!scene(z[14]).areas.some(v=>v.cast===i&&v.warning))return '预警开始';
    if(z[10]<z[1]&&!scene(z[10]).areas.some(v=>v.cast===i&&!v.warning))return '预警结束';
    return;
   }
  }
  if(k==='enigma_black_hole'&&(channels.length!==1||channels[0][1]!==z[1]||z[6]<=0))return '引导或半径';
  const ls=(links.get(k+'/'+z[3])||[]).filter(l=>l[7]===c[5]&&l[0]+70>=z[0]&&l[0]<z[1]);
  for(const l of ls){
   if(l[9]<0)return '缺少独立移除';
   const t=Math.floor((Math.max(l[0],z[0])+Math.min(l[9],z[1]))/2);
   if(!index.alive(l[1],t)||t>=l[9])continue;
   if(!scene(t).badges.get(l[1])?.some(x=>x.key===controls[k]))return '存活受控配对';
  }
 }
 // Verify the order/first-shot comparison from the raw handles. Exclude
 // targets derived solely from the flight itself, echoes from another
 // unit, and secondary legs. A first volley can have multiple targets.
 function auditTarget(i,c,r){
  const add=column=>r.targets[column]=(r.targets[column]||0)+1;
  if(c[16]===-1)return add('弹道目标冲突');
  if(!c[16])return;
  assert.ok(c[7]>0&&[1,3,4].includes(c[16]),d.id+' target provenance '+i);
  if(c[16]===4)return add('仅弹道目标');
  add(c[16]===1?'仅日志目标':'日志与指令同名');
  if(!c[6]||c[6]===16777215)return;
  const direct=cells[i].flights.filter(f=>f[5]===1&&f[2]===c[1]&&f[7]===c[5]&&f[16]===c[6]&&Math.abs(c[0]-f[0])<=70);
  if(!direct.length)return;
  const t=Math.min(...direct.map(f=>f[0]));
  const agrees=direct.some(f=>f[0]===t&&f[8]===c[7]);
  add('首发可比');
  if(!agrees){
   add('首发与候选不同');
   fail(r,c[0],'首发与候选不同');
  }
  if(c[16]!==3||c[3]>=0||c[2]<0||!c[17]||!c[18])return;
  const cue=ms=>scene(ms).casts.find(v=>v.cast===i);
  if(t>c[0])assert.equal(cue(t-1)?.aim??null,null,d.id+' premature aim '+i);
  const ms=Math.max(t,c[0]),icon=cue(ms),arrow=icon?.aim??null,k=name(c);
  // For a non-hero target the first shot can be the movement controller
  // itself. Check the same actor and cast on the map at launch.
  if(k==='tusk_snowball'||k==='marci_companion_run'){
   const frame=scene(ms);
   const motion=k==='tusk_snowball'?
    frame.snowballs.some(x=>x.cast===i&&x.actor===c[2]&&x.passengers[0]?.handle===c[5]):
    frame.moves.some(x=>x.cast===i&&x.actor===c[2]&&x.handle===c[5]&&[2,3].includes(x.arc));
   if(motion){
    assert.equal(arrow,null,d.id+' duplicate motion aim '+i);
    assert.ok(!frame.flights.some(x=>x.cast===i),d.id+' duplicate motion shot '+i);
    if(!agrees)add('已隐去存疑指向');
    return;
   }
  }
  // Plague and Assassinate keep the icon, with the tracking shot alone
  // showing direction. Other dedicated shots can replace the icon too.
  // Match the first volley by its own handles, never a secondary bounce.
  const plague=k==='venomancer_noxious_plague';
  const keepIcon=plague||k==='sniper_assassinate';
  if(keepIcon||k==='phantom_assassin_stifling_dagger'||
     k==='winter_wyvern_splinter_blast'||k==='kez_grappling_claw'){
   if(keepIcon)assert.ok(icon,d.id+' missing cast at launch '+i+' '+k);
   assert.equal(arrow,null,d.id+' duplicate aim '+i);
   const frame=scene(ms);
   const same=x=>x.cast===i&&x.key===k&&x.actor===c[2];
   const first=direct.filter(f=>f[0]===t&&(!agrees||f[8]===c[7]));
   // Native infection can cut a point-blank projectile short before
   // the cast log arrives. Require its actual victim and impact time.
   const infected=f=>plague&&(b.venomancerStates||[]).some(s=>s[4]===c[2]&&s[5]===f[8]&&
    s[12]===c[6]&&t<=s[0]&&s[0]<=ms&&ms<s[1]&&s[0]>=f[1]-135&&s[0]<=f[1]+70&&
    frame.hits.some(h=>h.key===k&&h.actor===c[2]&&h.handle===s[5]&&h.at===s[0]));
   // An immediate split can have only a burst, and a grappling hook
   // follows its measured tether instead of drawing the generic shot.
   const found=first.some(f=>frame.flights.some(x=>same(x)&&x.handle===f[9]&&x.from===t&&
    (f[4]<0?x.targetHandle===f[8]:x.target===f[4]))||
    infected(f)||k==='winter_wyvern_splinter_blast'&&frame.iceRings.some(x=>same(x)&&x.handle===f[9]))||
    k==='kez_grappling_claw'&&frame.kez?.some(x=>same(x)&&x.kind==='hook');
   assert.ok(found,d.id+' missing first shot '+i+' '+k);
   if(!agrees)add('已隐去存疑指向');
   return;
  }
  assert.ok(icon,d.id+' missing cast at launch '+i+' '+k);
  if(agrees)assert.ok(point(arrow,c[17],c[18]),d.id+' missing aim '+i);
  else{
   assert.equal(arrow,null,d.id+' disputed aim '+i);
   add('已隐去存疑指向');
  }
 }
 for(const [i,c] of b.casts.entries()){
  const k=name(c);
  auditTarget(i,c,row(k));
  if(!Object.hasOwn(signatures,k))continue;
  const r=row(k),reason=check(i,c,k);
  r.counts[13]++;
  if(tested)tested[i]=reason?1:2;
  if(reason)fail(r,c[0],'专项/'+reason);
  else r.counts[14]++;
 }
 Object.assign(p,JSON.parse(saved));
 for(const k of [...rows.keys()].sort()){
  const {counts,targets,failures}=rows.get(k);
  const detail=[...failures].map(([reason,{n,t}])=>reason+'×'+n+'@'+t).join('|');
  assert.ok(k&&counts.every(x=>Number.isSafeInteger(x)&&x>=0));
  out.push([d.id,group,k,...counts,...targetColumns.map(col=>targets[col]||0),signatures[k]||'',detail]);
 }
 return rows;
}
module.exports={auditMap,signatures,mapColumns:['比赛','分组','内部名',...columns,...targetColumns,'专项','待查次数和首次毫秒']};
