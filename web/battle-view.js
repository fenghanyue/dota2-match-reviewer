// Canvas owns world geometry. DOM pins stay tangible and labels always have
// a separate anchor, even when a crowded pin moved away from its position.
const BattleView=(()=>{
 'use strict';
 const {esc,img,name,spell,item}=Replay;
 const {layers,unitLayers,groupKeys,categories,globalNames,targetedChannels,chosen,select}=BattleIndex;
 const tau=2*Math.PI,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const blast='invoker_deafening_blast',deathWard='witch_doctor_death_ward',switcheroo='witch_doctor_voodoo_switcheroo';
 const wyvern='winter_wyvern_',burn=wyvern+'arctic_burn',ice=wyvern+'cold_embrace',
  curse=wyvern+'winters_curse',splinter=wyvern+'splinter_blast';
 const inner='huskar_inner_fire',leap='huskar_life_break',spear='huskar_burning_spear';
 const light='keeper_of_the_light_',illuminate=light+'illuminate',blind=light+'blinding_light',
  form=light+'spirit_form',ignis=light+'will_o_wisp';
 const napalm='batrider_sticky_napalm',flame='batrider_flamebreak',firefly='batrider_firefly',lasso='batrider_flaming_lasso';
 const lapse='weaver_time_lapse',allyLapse=lapse+'_ally';
 const breath='jakiro_dual_breath',icePath='jakiro_ice_path',pyre='jakiro_macropyre';
 const waveform='morphling_waveform',adaptive='morphling_adaptive_strike_agi';
 const lift='rubick_telekinesis',bolt='rubick_fade_bolt',steal='rubick_spell_steal';
 const timber='shredder_timber_chain',whirl='shredder_whirling_death',chakram='shredder_chakram';
 const ball='storm_spirit_ball_lightning',remnant='storm_spirit_static_remnant',vortex='storm_spirit_electric_vortex';
 const wrShackle='windrunner_shackleshot',powershot='windrunner_powershot',windrun='windrunner_windrun',
  gale='windrunner_gale_force',focus='windrunner_focusfire';
 const snow='tusk_snowball',iceShards='tusk_ice_shards',walrusPunch='tusk_walrus_punch',kick='tusk_walrus_kick',buddies='tusk_drinking_buddies';
 const venomGale='venomancer_venomous_gale',plague='venomancer_noxious_plague',plagueWard='venomancer_plague_ward';
 const relocate='wisp_relocate';
 const assassinate='sniper_assassinate',grenade='sniper_concussive_grenade';
 const brewSplit='brewmaster_primal_split',brewRock='brewmaster_earth_hurl_boulder',
  brewCyclone='brewmaster_storm_cyclone',brewPull='brewmaster_fire_pull';
 const wolves='lycan_summon_wolves',howl='lycan_howl',wolfShift='lycan_shapeshift',wolfBite='lycan_wolf_bite';
 const bear='lone_druid_spirit_bear',bearReturn=bear+'_return',roar='lone_druid_savage_roar';
 const cgHook='rattletrap_hookshot',cgCogs='rattletrap_power_cogs',cgFlare='rattletrap_rocket_flare';
 const dzPoison='dazzle_poison_touch',dzGrave='dazzle_shallow_grave',dzSpirit='dazzle_nothl_projection';
 const cinder='brewmaster_cinder_brew',clap='brewmaster_thunder_clap';
 const silLast='silencer_last_word',silGlobal='silencer_global_silence',silCurse='silencer_curse_of_the_silent';
 const esStone='earth_spirit_stone_caller',esSmash='earth_spirit_boulder_smash',
  esRoll='earth_spirit_rolling_boulder',esGrip='earth_spirit_geomagnetic_grip',
  esMag='earth_spirit_magnetize',esPetrify='earth_spirit_petrify';
 const decay='undying_decay',soulRip='undying_soul_rip',tombstone='undying_tombstone',fleshGolem='undying_flesh_golem';
 const callDown='gyrocopter_call_down',flak='gyrocopter_flak_cannon',gyroHoming='gyrocopter_homing_missile';
 const cookie='snapfire_firesnap_cookie',kisses='snapfire_mortimer_kisses',spit='snapfire_spit_creep';
 const lick='largo_catchy_lick',frog='largo_frogstomp',rhapsody='largo_amphibian_rhapsody';
 const songLines={
  largo_song_fight_song:['#ff676a',[]],largo_song_double_time:['#65caff',[8,4]],
  largo_song_good_vibrations:['#7bffac',[2,3]]
 };
 const dkBreath='dragon_knight_breathe_fire',dkTail='dragon_knight_dragon_tail',dkGround='dragon_knight_fireball';
 const dkInk=['','#a8eb86','#ff8274','#83caff','#c4a9ff'];
 const sbCharge='spirit_breaker_charge_of_darkness',sbBash='spirit_breaker_greater_bash',
  sbNet='spirit_breaker_nether_strike',sbPocket='spirit_breaker_planar_pocket';
 const alchAcid='alchemist_acid_spray',alchMix='alchemist_unstable_concoction',alchThrow=alchMix+'_throw';
 const stomp='centaur_hoof_stomp',cartRide='centaur_mount';
 const dragon='lina_dragon_slave',strikeArray='lina_light_strike_array',laguna='lina_laguna_blade',flameCloak='lina_flame_cloak';
 const plasma='razor_plasma_field',staticLink='razor_static_link',eye='razor_eye_of_the_storm';
 const tideGush='tidehunter_gush',tideKraken='tidehunter_kraken_shell',tideAnchor='tidehunter_anchor_smash',
  tideRavage='tidehunter_ravage',tideDead='tidehunter_dead_in_the_water';
 const nightVoid='night_stalker_void',nightFear='night_stalker_crippling_fear',nightDark='night_stalker_darkness',nightFeast='night_stalker_midnight_feast';
 const chrono='faceless_void_chronosphere',hole='enigma_black_hole',cloud='zuus_cloud',
  shrapnel='sniper_shrapnel',poison='shadow_demon_shadow_poison',wrath='zuus_thundergods_wrath';
 const spring='monkey_king_primal_spring',springEarly='monkey_king_primal_spring_early',
  army='monkey_king_wukongs_command',transfigure='monkey_king_transfiguration',perch='monkey_king_tree_dance';
 const heroMarkArt=[
  ['树上','#a5efaa','<path d="M7 2 3.9 6.2h1.5L2.3 10h9.4L8.6 6.2h1.5L7 2ZM7 10v2"/>'],
  ['出神入化','#f5d690','<path d="M2 5h9.5M9 2.5 11.5 5 9 7.5M12 9H2.5M5 6.5 2.5 9 5 11.5"/>']
 ];
 const channelOutcomes={early:'提前跃出',complete:'蓄满跃出',interrupted:'蓄力打断'};
 const names={item_blink:'跳刀',item_mask_of_madness:'疯脸',item_black_king_bar:'黑皇杖',
  item_force_staff:'推推',item_cyclone:'吹风',item_wind_waker:'大吹风',item_sheepstick:'羊刀',item_tpscroll:'回城',
  item_hurricane_pike:'长戟',item_power_treads:'假腿',item_meteor_hammer:'陨星锤',item_diffusal_blade:'净魂之刃',sniper_shrapnel:'榴霰弹',zuus_cloud:'雷云',
  zuus_thundergods_wrath:'雷神之怒',invoker_sun_strike:'天火',abyssal_underlord_firestorm:'火焰风暴',
  [wolves]:'召狼',[howl]:'嗥叫',[wolfShift]:'变身',[wolfBite]:'饿狼撕咬',
  [nightVoid]:'虚空',[nightFear]:'伤残恐惧',[nightDark]:'黑暗飞升',[nightFeast]:'午夜盛宴',
  [callDown]:'召唤飞弹',[flak]:'高射火炮',[gyroHoming]:'追踪导弹',[spring]:'乾坤之跃',[springEarly]:'马上跃出'};
 const title=k=>Object.hasOwn(names,k)?names[k]:k.startsWith('item_')?item(k):spell(k);
 // Reserve the final characters of the ten-character map label for 开/关.
 const switchNames={item_armlet:'臂章',item_berserkers_sabatons:'护足',
  morphling_morph_str:'转力量',morphling_morph_agi:'转敏捷'};
 const switchName=k=>Object.hasOwn(switchNames,k)?switchNames[k]:title(k);
 const switchText=(k,on)=>k==='troll_warlord_switch_stance'?(on?'近战':'远程'):(on?'开':'关');
 const art=k=>img(k.startsWith('item_')?'item':'spell',k===allyLapse?lapse:k);
 const vacuum='dark_seer_vacuum',wall='dark_seer_wall_of_replica',shell='dark_seer_ion_shell',
  surge='dark_seer_surge',punch='dark_seer_normal_punch';
 const strike='phantom_assassin_phantom_strike',fan='phantom_assassin_fan_of_knives',dagger='phantom_assassin_stifling_dagger';
 const torrent='kunkka_torrent',xMark='kunkka_x_marks_the_spot',ship='kunkka_ghostship',tidal='kunkka_tidal_wave';
 const fissure='earthshaker_fissure',shock='earthshaker_aftershock',totem='earthshaker_enchant_totem',echo='earthshaker_echo_slam';
 const blinkStrike='riki_blink_strike',tricks='riki_tricks_of_the_trade';
 const amBlink='antimage_blink',counter='antimage_counterspell',manaVoid='antimage_mana_void';
 const avalanche='tiny_avalanche',nova='crystal_maiden_crystal_nova',smoke='riki_smoke_screen',
  voodoo='lion_voodoo',drain='lion_mana_drain',finger='lion_finger_of_death',
  hook='pudge_meat_hook',dismember='pudge_dismember';
 const earth='leshrac_split_earth',edict='leshrac_diabolic_edict',nihil='leshrac_greater_lightning_storm';
 const color=k=>k===earth?'#a7f4ff':k===edict?'#ff9976':k===nihil?'#cf9cff':
  Object.hasOwn(targetedChannels,k)?targetedChannels[k].color:k===hook?'#ff8c5a':
  k===assassinate?'#ff8073':k===grenade?'#ffce77':
  k===torrent?'#67dcff':k===xMark?'#ff6966':k===ship?'#7effd2':k===tidal?'#6ce6ff':
  k===wrShackle?'#ffd772':k===powershot||k===windrun?'#9df587':k===gale?'#8df9e4':k===focus?'#ff7160':
  k===cgHook?'#ffb85e':k===cgCogs?'#67f5ff':k===cgFlare?'#ffd574':
  k===cookie?'#ffcd72':k===kisses||k===spit?'#ff8651':k==='snapfire_scatterblast'?'#ffda96':
  k===counter||k===manaVoid?'#dc9cff':k===dzPoison?'#a7e876':k===dzGrave||k===dzSpirit?'#cd9df7':
  k===brewRock?'#ffce7a':k===brewCyclone?'#82dbff':k===brewPull?'#ff9665':
  k===wolfBite||k===wolfShift||k===howl?'#ffbd8c':
  k===roar||k===roar+'_bear'?'#ffbd75':k==='lone_druid_entangle'?'#b9f685':k==='lone_druid_true_form'?'#ffdc81':
  k===silLast?'#e6a3ff':k===silGlobal?'#ff9fc7':k===silCurse?'#be9dff':
  k===esStone?'#79e8b8':k===esSmash?'#ffd07a':k===esRoll?'#4dffb8':k===esGrip?'#72e6ff':k===esMag?'#6bff9e':k===esPetrify?'#9af5d4':
  k===waveform?'#58e3ff':k===adaptive?'#93d7ff':
  k===vacuum?'#91eaff':k===wall?'#c595ff':k===surge?'#c0ff95':k===punch?'#ffbe67':
  k===lift?'#baff77':k===bolt?'#5aff86':k===steal?'#c3ff91':
  k===timber?'#ffd483':k===whirl?'#f7f49d':k===chakram?'#ff965a':
  k===ball?'#8fddff':k===remnant?'#66f7fe':k===vortex?'#b9a5ff':
  k===tricks?'#ecb5ff':k===blinkStrike?'#87eeff':
  k===dragon?'#ff742e':k===strikeArray?'#ffbf57':k===laguna?'#ff343f':k===flameCloak?'#ff883a':
  k===plasma?'#63dcff':k===staticLink?'#9cd9ff':k===eye?'#90bbff':
  k===tideGush?'#4ce4ff':k===tideKraken?'#6af2dd':k===tideAnchor?'#7ee8c4':k===tideRavage?'#46f0de':k===tideDead?'#8ecad8':
  k===decay?'#caef7b':k===tombstone?'#d8e4a2':k===soulRip?'#b7e897':k==='ringmaster_wheel'?'#ffc16e':k==='ringmaster_the_box'?'#dea6fa':
  k==='ringmaster_impalement'?'#ffc78e':k==='ringmaster_spotlight'?'#e8f7ca':
  k===cinder?'#78e6eb':k===clap?'#ffd763':
  k===curse?'#dc9dff':k===ice?'#6cf7ed':k===splinter||k===burn?'#91daff':
  k===snow||k===iceShards?'#87eaff':k===buddies?'#85ffc3':k===walrusPunch||k===kick?'#ffc371':
  k===venomGale?'#bdf46b':k===plague?'#b0ff35':k===plagueWard?'#dbff88':
  k===inner||k===leap||k===spear?'#ff964a':k===illuminate||k===blind||k===form?'#ffe89a':k===ignis?'#87efff':
  k===napalm?'#f5d56b':k===flame?'#ff9350':k===firefly?'#ff6e3d':k===lasso?'#ffac42':
  k===lapse||k===allyLapse?'#66f2ce':k==='weaver_the_swarm'?'#d9ec79':k==='weaver_shukuchi'?'#8ceee8':k===stomp?'#e9a96b':k===nightVoid?'#b5a1ff':k===nightFear?'#e0a2f0':k===callDown?'#ffba62':k===gyroHoming?'#9ce7f8':k==='medusa_cold_blooded'?'#b6e97a':k==='invoker_chaos_meteor'?'#ff9c52':k===avalanche?'#f4bc9c':k===nova?'#91d6ff':k===smoke?'#d9b2ff':k===voodoo?'#e7a6ff':
  k==='shadow_shaman_ether_shock'?'#ead76e':k==='shadow_shaman_urnaconda'?'#b8ef79':
  k==='shadow_demon_shadow_poison_release'||k==='shadow_demon_demonic_cleanse'?'#82fa82':
  k==='shadow_demon_demonic_purge'||k==='shadow_demon_disruption'?'#ca8bff':
  k===blast?'#5aebdc':k===drain?'#5cf2ff':k===finger?'#ff5e7e':k===chrono||k===hole?'#ccb1ff':k===poison?'#c3ff70':k===shrapnel?'#ffb660':
  k===cloud||k===wrath?'#8bdeff':k==='monkey_king_boundless_strike'?'#ffce70':k===spring?'#ffe096':
  k===transfigure?'#f5d690':k.startsWith('item_')?'#ffcf79':'#99e9e6';
 const reverse='faceless_void_time_walk_reverse',trollTrance='troll_warlord_battle_trance',trollAxes='troll_warlord_whirling_axes_melee';
 const gaze='medusa_stone_gaze',gazeSelf='modifier_'+gaze;
 const stoneGlyph='<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.2 7.3 4.6 3l4.1-1 3.4 4.7-1.8 4.8H4zM4.6 3l2.5 4.8 5-1.1M7.1 7.8 4 11.5"/></svg>';
 const symbols=['Ⅱ','✦','×','⌁','◆','•'];
 function badge(marks,scene,pin,points,size,width,height){
  if(!marks?.length)return '';
  const regular=marks.filter(m=>!m.detail),m=regular[0];
  const blocked=dir=>pin.u+dir*(size/2+28)<0||pin.u+dir*(size/2+28)>width||
   points.some(p=>p!==pin&&(p.u-pin.u)*dir>0&&(p.u-pin.u)*dir<size+28&&Math.abs(p.v-pin.v)<size);
  const details=marks.filter(m=>m.detail).map(r=>{
   const freeze=r.detail==='cold-freeze';
   const extra=freeze?' state1 mapStateFreeze'+(m?' mapStateFreezeShift':''):' mapStateIcon mapStateDetail mapStateDetail-'+r.detail;
   const label=(r.label|| ((r.detail==='sd-break'||r.detail==='ss-break'||r.detail==='pa-break')?'破坏':r.detail==='gorgon-root'?Replay.spell(r.skill)+' · 缠绕':r.detail==='night-silence'?title(r.skill)+' · 沉默':r.detail==='night-darkness'?title(r.skill):Replay.spell(r.skill)))+(freeze?' · 短暂眩晕':r.remaining?' · 剩余 '+r.remaining+' 秒':r.count?' · '+r.count+' 层':'');
   const icon=r.detail==='jakiro-slow'?'❄':r.detail==='morph-str'?'力':r.detail==='morph-agi'?'敏':r.copy?img('hero',r.copy):
    freeze||r.detail==='venge-stun'&&!r.skill||r.detail==='lina-stun'||r.detail==='luna-stun'||r.detail==='earth-stun'||r.detail==='wr-stun'||r.detail==='shaker-stun'||r.detail==='punch-stun'?symbols[1]:(r.detail==='sd-break'||r.detail==='ss-break'||r.detail==='pa-break')?'⊘':art(r.skill);
   // A short rope can be completely hidden by a timer on the same side.
   const right=!m&&pin&&((r.detail==='wr-focus'||r.detail==='wr-run')&&blocked(-1)&&!blocked(1)||
    r.detail==='wr-shackle'&&scene?.connections.some(c=>c.key===wrShackle&&
     (c.source===pin.i&&c.origin[0]>c.dest[0]||c.target===pin.i&&c.dest[0]>c.origin[0])));
   let placement=right?' wrRight':'';
   if(pin&&(r.detail==='venge-stun'||r.detail==='lina-stun'||r.detail==='luna-stun'||r.detail==='earth-stun'||r.detail==='searing-chains'||r.detail==='chaos-stun'||r.detail==='flame-guard'||r.detail==='shaker-stun'||r.detail==='storm-pull'||r.detail==='storm-immune'||r.detail==='tb-slow'||r.detail==='jakiro-stun')&&blocked(-1)){
    // The portraits can be a single pin-width apart. Try the other
    // corner first, then the spaces above and below the health bar.
    const half=size/2,offset=half+7;
    const options=[['',-offset,4-half],[' wrRight'+(m?' stormLower':''),offset,(m?22:4)-half],
     [' stormAbove',0,-half-11],[' stormBelow',0,half+14]];
    let best=Infinity;
    for(const [cls,dx,dy] of options){
     const x=pin.u+dx,y=pin.v+dy;
     let cost=x<17||x>width-17||y<8||y>height-8?1000:0;
     for(const other of points)if(other!==pin){
      const gap=Math.hypot(Math.max(0,Math.abs(other.u-x)-17),Math.max(0,Math.abs(other.v-y)-8));
      cost+=Math.max(0,half+3-gap);
     }
     if(cost<best){best=cost;placement=cls}
     if(!cost)break;
    }
   }
   return '<span class="mapState'+extra+placement+'" aria-label="'+esc(label)+'">'+icon+
    (r.remaining?'<small>'+esc(r.remaining)+'</small>':r.count?'<small>'+esc(r.count)+'</small>':'')+'</span>';
  }).join('');
  if(!m)return details;
  const label=Replay.effect[m.key]?.[0]||BattleIndex.generic(m.rank);
  return details+'<span class="mapState state'+m.rank+(m.icon?' mapStateIcon':'')+'" aria-label="'+esc(label)+'">'+
   (m.icon?art(m.icon):symbols[m.rank])+
   (regular.length>1?'<sup>+'+(regular.length-1)+'</sup>':'')+'</span>';
 }
 function mount(model,data,review,render,clock){
  const water=actor=>Replay.key(data.heroNames[actor])==='morphling';
  const monkey=actor=>model.hasMonkeyKing&&Replay.key(data.heroNames[actor])==='monkey_king';
  const monkeyBasics=(actor,id)=>monkey(actor)||model.hasMonkeyKing&&
   (water(actor)||model.stolen(data.battle.casts[id]));
  const shift=(actor,key)=>water(actor)&&(key==='morphling_morph_str'||key==='morphling_morph_agi');
  const $=s=>document.querySelector(s),canvas=$('#battleCanvas'),ctx=canvas.getContext('2d');
  const labels=$('#battleLabels'),quick=$('#quickLayers'),button=$('#mapLayers'),p=model.p;
  let activeGroup='global';
  // Retain buttons across playback frames. Replacing a pressed DOM node
  // can turn a tap into a background click before pointerup.
  const dots=$('#dots'),bases=document.createElement('div'),pins=new Map();
  dots.appendChild(bases);
  function updatePins(background,rows){
   if(bases.markup!==background){bases.innerHTML=background;bases.markup=background}
   const live=new Set(rows.map(r=>r.id??r.i));
   for(const [i,pin] of pins)if(!live.has(i)){pin.remove();pins.delete(i)}
   for(const r of rows){
    const id=r.id??r.i;
    let pin=pins.get(id);
    if(!pin){
     pin=document.createElement('button');
     pins.set(id,pin);
     dots.appendChild(pin);
    }
    if(pin.dataset.pick!==String(r.i))pin.dataset.pick=r.i;
    if(pin.className!==r.cls)pin.className=r.cls;
    if(pin.getAttribute('aria-label')!==r.label)pin.setAttribute('aria-label',r.label);
    if(pin.markup!==r.html){pin.innerHTML=r.html;pin.markup=r.html}
    if(pin.layout!==r.layout){pin.style.cssText=r.layout;pin.layout=r.layout}
   }
  }
  const persist=()=>{if(!BattleIndex.save(p))review.toast('设置仅在本次查看生效');render()};
  function quickOptions(){
   button.setAttribute('aria-expanded',String(!quick.hidden));
   const options=model.hasCreeps?{...layers,...unitLayers}:layers;
   quick.innerHTML=Object.entries(options).map(([k,t])=>'<button data-layer="'+k+'" aria-pressed="'+p.layers[k]+'">'+t+'</button>').join('')+
    '<button aria-label="地图事件设置" data-a="mapOptions">'+review.I('settings')+'</button>';
  }
  button.onclick=()=>{quick.hidden=!quick.hidden;quickOptions();render()};
  quick.onclick=e=>{
   const key=e.target.closest('button')?.dataset.layer;
   if(!key)return;
   p.layers[key]=!p.layers[key];quickOptions();persist();
  };
  function reset(){
   labels.replaceChildren();
   updatePins('',[]);
   ctx.clearRect(0,0,canvas.width,canvas.height);
  }
  function settings(group=activeGroup,offset=0){
   activeGroup=group;
   quick.hidden=true;quickOptions();
   const choices=group==='global'?null:model.choices(...clock());
   const check=(k,label,icon='',owner)=>'<button class="mapCheck" data-choice="'+esc(k)+'" aria-pressed="'+chosen(p,group,k,choices?.flags.get(group==='skill'?owner+':'+k:k))+'">'+
    icon+'<span>'+esc(label)+'</span>'+review.I('check')+'</button>';
   let list='';
   if(group==='global')list=Object.entries(globalNames).map(([k,v])=>check(k,v)).join('');
   if(group==='skill'){
    for(const [i,keys] of choices.groups) {
     const hero=data.heroNames[i];
     list+='<h3>'+(hero?img('hero',hero)+esc(name(hero)):'其他单位')+'</h3>';
     list+=[...keys].map(k=>check(k,k===roar+'_bear'?'野蛮咆哮（熊灵）':k===roar?'野蛮咆哮（本体）':spell(k),art(k),i)).join('');
    }
   }
   if(group==='item'){
    list='<p class="battleHelp">完整版本目录 · 使用物品时显示，购买记录见战报。</p>'+
     '<input type="search" id="findItem" placeholder="搜索物品名称" aria-label="搜索物品名称">';
    const items=[...choices.items].filter(k=>!k.startsWith('item_recipe_'));
    items.sort((a,b)=>item(a).localeCompare(item(b),'zh-Hans'));
    list+=items.map(k=>check(k,item(k),art(k))).join('');
   }
   if(group==='state'){
    const states=[...choices.states];
    for(const [cat,label] of Object.entries(categories)){
     const rows=states.filter(([k])=>BattleIndex.category(k,choices.flags.get(k))===cat);
     const enabled=rows.length>0&&rows.every(([k])=>chosen(p,group,k,choices?.flags.get(k)));
     list+='<button class="categoryCheck" data-category="'+cat+'" aria-pressed="'+enabled+'">'+label+
      '<span>'+(enabled?'清空':'全选')+'</span></button>';
     list+=rows.map(([k,[t,s,b]])=>check(k,t||(s?title(s):k),Replay.statusArtwork(k,s,b))).join('');
    }
   }
   const toggle=(label,key,on)=>'<button class="battleToggle" data-switch="'+key+'" aria-pressed="'+on+'">'+label+'<i></i></button>';
   const tabs=Object.entries(groupKeys).map(([k,t])=>'<button data-group="'+k+'" aria-pressed="'+(k===group)+'">'+t+'</button>').join('');
   const controls=[['all','全选'],['none','清空'],...(group==='skill'?[['ultimate','仅大招']]:[]),['default','恢复推荐']];
   const note=model.hasCreeps?'':'<p class="battleHelp">重新解析原始录像，可查看'+(model.enhanced?'':'范围、弹道、位移、受控标记、')+'兵线和野怪。</p>';
   const units=group==='global'&&model.hasCreeps?
    '<p class="battleHelp">三个视角共用兵线和野怪。圆点是小兵，方块是攻城车，金色菱形是野怪，双菱形是远古野怪。放大可看血量，白圈标出弹道追踪的目标。</p>'+
    Object.entries(unitLayers).map(([key,label])=>toggle('显示'+label,key,p.layers[key])).join(''):'';
   review.show('地图事件',note+'<div class="mapPrefs"><div class="mapTabs">'+tabs+'</div>'+
    units+
    toggle('显示'+groupKeys[group],'group',p[group])+
    (group==='skill'?toggle('普通攻击弹道','attacks',p.layers.attacks):'')+
    '<div class="mapModes">'+controls.map(([m,t])=>'<button data-mode="'+m+'">'+t+'</button>').join('')+'</div>'+
    '<div class="mapChoices">'+list+'</div></div>');
   const root=$('.mapPrefs'),sheet=$('#sheet');
   const search=$('#findItem');
   if(search)search.oninput=()=>{
    const term=search.value.toLowerCase().trim();
    for(const b of root.querySelectorAll('[data-choice]'))
     b.hidden=!!term&&!b.textContent.toLowerCase().includes(term)&&!b.dataset.choice.includes(term)&&
      !names[b.dataset.choice]?.includes(term);
   };
   sheet.scrollTop=offset;
   root.onclick=e=>{
    const el=e.target.closest('button');
    if(!el)return;
    const d=el.dataset,on=el.getAttribute('aria-pressed')!=='true';
    if(d.group){settings(d.group);return}
    if(d.choice){
     p.overrides[group+':'+d.choice]=on;
     // Manual overrides use the internal spell key for every caster.
     for(const row of root.querySelectorAll('[data-choice]'))
      if(row.dataset.choice===d.choice)row.setAttribute('aria-pressed',String(on));
     persist();
     if(group!=='state')return;
    }
    if(d.mode)select(p,group,d.mode);
    if(d.switch==='group')p[group]=on;
    if(d.switch==='attacks')p.layers.attacks=on;
    if(Object.hasOwn(unitLayers,d.switch)){p.layers[d.switch]=on;quickOptions()}
    if(d.category){
     p.categories[d.category]=on;
     for(const key of Object.keys(p.overrides))if(key.startsWith('state:')&&BattleIndex.category(key.slice(6),choices.flags.get(key.slice(6)))===d.category)
      delete p.overrides[key];
    }
    if(!d.choice)persist();
    settings(group,sheet.scrollTop);
   };
  }

  function draw(scene,points,project,w,h,size,zoom,time,copies=[]){
   const scale=clamp(window.devicePixelRatio||1,1,3);
   const cw=Math.round(w*scale),ch=Math.round(h*scale);
   if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
   ctx.setTransform(cw/w,0,0,ch/h,0,0);
   ctx.clearRect(0,0,w,h);
   const px=([x,y])=>{const [u,v]=project(x,y);return [u*w/100,v*h/100]};
   const unit=Math.abs(px([1000,0])[0]-px([0,0])[0])/1000;
   const inView=([x,y],r=0)=>x>=-r&&x<=w+r&&y>=-r&&y<=h+r;
   const markups=[],occupied=[],requests=[],guides=[];
   const reserve=(x,y,bw,bh)=>occupied.push([x,y,bw,bh]);
   const free=(x,y,bw,bh)=>x>=3&&x+bw<=w-3&&y>=3&&y+bh<=h-3&&
    !occupied.some(([a,b,c,d])=>x<a+c+2&&x+bw+2>a&&y<b+d+2&&y+bh+2>b);
   const place=(cls,x,y,html,style='')=>markups.push({
    cls,html,layout:'left:'+Math.round(x)+'px;top:'+Math.round(y)+'px;'+style
   });
   for(const {u,v} of points)reserve(u-size/2-1,v-size/2-4,size+6,size+10);
   for(const r of scene.rifts||[]){
    const [x,y]=px(r.dest);reserve(x-10,y-10,20,20);
   }
   for(const r of scene.replicas||[]){
    const [x,y]=px(r.point);if(inView([x,y],10))reserve(x-6,y-6,12,12);
   }
   for(const {u,v,small=size} of copies)reserve(u-small/2-1,v-small/2-4,small+6,small+10);
   // Keep labels off the ship itself, especially when the two teams'
   // routes cross. Leave the full route available for status labels.
   for(const f of scene.flights)if(f.key===ship){
    const [x,y]=px(f.head),r=15*clamp(unit*115,.64,1.3);
    if(inView([x,y],r))reserve(x-r,y-r,r*2,r*2);
   }
   for(const z of scene.areas)if(z.key===cgCogs&&z.unit){
    const [x,y]=px(z.point),r=clamp(unit*54,2.8,8)+2;
    if(inView([x,y],r))reserve(x-r,y-r,2*r,2*r);
   }
   reserve(0,0,109,39);reserve(w-81,0,81,40);
   if(!quick.hidden)reserve(quick.offsetLeft,quick.offsetTop,quick.offsetWidth,quick.offsetHeight);
   // Keep pin annotations outside every portrait, its health bar and any
   // control mark. Alternate sides when multiple heroes are close together.
   function pinAnnotation(pin,bw,bh,cls,html,style,bar=false,diagonal=false){
    const {u,v}=pin,edge=size/2;
    const offsets=bar?[[0,-edge-bh/2-15],[0,edge+bh/2+11],[-edge-bw/2-5,0],[edge+bw/2+8,0]]:
     [[-edge-bw/2-4,0],[0,-edge-bh/2-15],[edge+bw/2+8,0],[0,edge+bh/2+11]];
    // Tight stone clusters can use an adjacent corner instead of dropping
    // a countdown. Keep the candidate close and apply the same no-overlap test.
    if(diagonal)for(const dy of [-edge-bh/2-11,edge+bh/2+9])
     for(const dx of [-edge-bw/2-2,edge+bw/2+4])offsets.push([dx,dy]);
    if(pin.reticle){
     // Stay just above the target ring. If the centre is occupied,
     // try both shoulders before a lateral or lower placement.
     const gap=pin.reticle+bh/2+3;
     offsets.unshift([0,-gap],[gap,-gap*.7],[-gap,-gap*.7],[gap+6,-gap],[-gap-6,-gap]);
    }
    for(const step of [0,9,18]){
     for(const [dx,dy] of offsets){
      const x=Math.round(u+dx+Math.sign(dx)*step-bw/2),y=Math.round(v+dy+Math.sign(dy)*step-bh/2);
      if(!free(x,y,bw,bh)||points.some(({i,u,v})=>scene.badges.get(i)?.length&&
       x<u+edge+16&&x+bw>u+edge-9&&y<v-edge+12&&y+bh>v-edge-9))continue;
      if(pin.anchorColor)path([[u,v],[clamp(u,x,x+bw),clamp(v,y,y+bh)]],pin.anchorColor,1.3);
      place(cls,x,y,html,'width:'+bw+'px;height:'+bh+'px;'+style);
      reserve(x,y,bw,bh);
      return true;
     }
    }
    return false;
   }
   // Reserve the group count before individual timers fill the fight cluster.
   // The compact label still has a useful count when the full one cannot fit.
   for(const z of scene.areas)if(z.key==='axe_berserkers_call'&&z.axeCount>0){
    const [u,v]=px(z.point);if(!inView([u,v],16))continue;
    const pin=points.find(p=>p.i===z.actor)??{u,v},label='吼中 '+z.axeCount+' 人';
    const cls='battleHeroMark battleStatusTimer axe-call-count',style='--mark-color:#ffbc92;';
    pinAnnotation(pin,68,20,cls,'<span>'+art(z.key)+'<b>'+label+'</b></span>',style,true,true)||
     pinAnnotation(pin,35,18,cls,'<span aria-label="'+label+'"><b>吼 '+z.axeCount+'</b></span>',style,true,true);
   }
   function wardTimer(pin,c,label,tint,form=false){
    const remaining=c.remaining>0?(Math.max(100,c.remaining)/1000).toFixed(1):'';
    const percent=c.normal>0?Math.round(clamp((form?c.remaining:c.elapsed)/c.normal,0,1)*100):0;
    const caption=label+(remaining?' · '+remaining+'秒':'');
    const cls='battleWardTimer'+(form?' battleStatusTimer':'');
    const content='<span role="progressbar" aria-label="'+esc(caption)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'">'+
     (remaining?'<b>'+remaining+'秒</b>':'')+'<i></i></span>';
    const ink='--mark-color:'+tint+';--channel-progress:'+percent+'%;';
    return pinAnnotation(pin,form?42:72,form?18:19,cls,content,ink,!form,true)||
     pinAnnotation(pin,form?34:49,18,cls,content,ink,!form,true);
   }
   function channelBar(pin,c){
    const state=c.outcome||(c.interrupted?'interrupted':null);
    const end=Object.hasOwn(channelOutcomes,state)?channelOutcomes[state]:c.truncated?'录像结束':'';
    if(end){
     const tint=state==='interrupted'?'#ffaaa4':color(c.key);
     return pinAnnotation(pin,65,17,'battleChannelResult','<span data-outcome="'+esc(state||'truncated')+'">'+end+'</span>',
      '--channel-color:'+tint+';',true);
    }
    const known=c.normal>0,percent=known?Math.round(clamp(c.elapsed/c.normal,0,1)*100):0;
    const value=known?' aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'"':'';
    return pinAnnotation(pin,Math.round(size*1.45),8,'battleChannelBar',
     '<span role="progressbar" aria-label="'+esc(title(c.key)+'蓄力')+'"'+value+'><i></i></span>',
     '--channel-color:'+color(c.key)+';--channel-progress:'+(known?percent:35)+'%;',true);
   }
   for(const {source,dest} of scene.sunders||[]){
    const pinFor=end=>end&&(end.handle?copies.find(q=>q.copy.handle===end.handle):points.find(q=>q.i===end.actor));
    const a=pinFor(source),b=pinFor(dest);
    if(a&&b){
     const dx=b.u-a.u,dy=b.v-a.v,length=Math.hypot(dx,dy)||1;
     const at=(d,s)=>[a.u+(d*dx-s*dy)/length,a.v+(d*dy+s*dx)/length];
     const edgeA=size/2+2,edgeB=(b.small||size)/2+2;
     for(const sign of [-1,1]){
      // At melee distance a straight shaft disappears under both
      // portraits. Run the arrows around the two clear shoulders.
      const route=length<edgeA+edgeB+13?
       [at(0,sign*edgeA),at(length/2,sign*(edgeA+7)),at(length,sign*edgeB)]:
       [at(edgeA,sign*3),at(length-edgeB,sign*3)];
      if(sign===1)route.reverse();
      const tint=sign===1?'#68f9ff':'#ffa9ed';
      for(const [x,y] of route)reserve(x-4,y-4,8,8);
      path(route,'#071519',4.5);
      if(route.length===3)path(route.slice(0,2),tint,2.3);
      arrow(route.at(-2),route.at(-1),tint,2.3);
     }
    }
    for(const [end,pin] of [[source,a],[dest,b]])if(pin&&end.health){
     const [pre,post]=end.health;
     const value=pre+'% → '+post+'%';
     pinAnnotation({...pin,anchorColor:'#bce8e7'},88,17,'battleSunder',
      '<span aria-label="魂断 '+value+'">'+value+'</span>','--sunder:'+(post>=pre?'#99ffff':'#ffb7ec'),true,true);
    }
   }
   for(const c of scene.aimBars??[]){
    const pin=points.find(p=>p.i===c.actor);
    if(pin)channelBar(pin,c);
   }
   for(const m of [...scene.focusTargets??[],...scene.crosshairs??[]]){
    const pin=points.find(p=>p.i===m.target),[x,y]=pin?[pin.u,pin.v]:px(m.point);
    if(!inView([x,y],8))continue;
    const radius=pin?size/2+3:10;
    circle(x,y,radius,null,'#281015',3);
    circle(x,y,radius,null,color(m.key),1.7);
    const caption=m.key===assassinate?'暗杀锁定':'集中火力目标';
    const reticle='<svg viewBox="0 0 24 24" role="img" aria-label="'+caption+'"><circle cx="12" cy="12" r="8" fill="#351718" stroke="#ff7361" stroke-width="2.5"/>'+
     '<path d="M12 1v7m0 8v7M1 12h7m8 0h7" stroke="#fff9d9" stroke-width="2"/><circle cx="12" cy="12" r="2.4" fill="#ff524d"/></svg>';
    pinAnnotation({u:x,v:y,reticle:radius},24,24,'battleFocusTarget',reticle,'',true,true);
   }
   for(const m of scene.snowballs??[]){
    const pin=points.find(p=>p.i===m.actor),ink=color(snow);
    if(!pin)continue;
    const {u,v}=pin,rad=size/2+2;
    for(const trail of m.trails)if(trail.length>1){
     path(trail.map(px),'#70dfff4d',size*.7);
     path(trail.map(px),'#e6feffdd',2,[4,4]);
    }
    circle(u,v,rad,null,ink,2,m.rolling?[]:[4,3]);
    const target=points.find(p=>p.i===m.target);
    if(target){
     const d=Math.hypot(target.u-u,target.v-v);
     if(d>rad*2+5)arrow([u,v],[target.u-(target.u-u)*(rad+2)/d,target.v-(target.v-v)*(rad+2)/d],ink,1.6,true);
     circle(target.u,target.v,rad,null,'#ffe59b',1.5,[4,2]);
    }
    const passengers=m.passengers.map(x=>data.heroNames[x.target]);
    const faces=passengers.map(k=>img('hero',k)).join('');
    const phase=m.breaking?'出球':m.rolling?'滚动':'蓄球';
    const text=phase+(!m.breaking&&m.remaining?' '+(Math.max(100,m.remaining)/1000).toFixed(1):'');
    const body=t=>'<span aria-label="'+esc(text+' · '+passengers.map(name).join('、'))+'">'+faces+(t?'<b>'+text+'</b>':'')+'</span>';
    const cls='battleHeroMark battleStatusTimer',style='--mark-color:'+ink+';';
    const anchor={...pin,anchorColor:ink};
    if(!pinAnnotation(anchor,17*passengers.length+53,21,cls,body(true),style,true,true))
     pinAnnotation(anchor,17*passengers.length+4,21,cls,body(false),style,true,true);
   }
   for(const m of scene.passengers??[]){
    const pin=points.find(p=>p.i===m.actor);
    if(!pin)continue;
    const guest=data.heroNames[m.target],who=guest?name(guest):'小兵';
    const clock=(Math.max(100,m.remaining)/1000).toFixed(1)+'秒';
    const desc='吞入'+who+' · '+clock,glyph=guest?img('hero',guest):'<b>兵</b>';
    const body=show=>'<span aria-label="'+esc(desc)+'">'+art(m.key)+glyph+(show?'<b>'+clock+'</b>':'')+'</span>';
    const anchor={...pin,anchorColor:'#ffbe65'},cls='battleHeroMark battleStatusTimer snapPassenger',ink='--mark-color:#ffbe65;';
    if(!pinAnnotation(anchor,72,20,cls,body(true),ink,true,true))
     pinAnnotation(anchor,38,20,cls,body(false),ink,false,true);
   }
   const brewPins=new Map();
   for(const group of scene.brewSpirits??[]){
    let clockPin;
    for(const u of group.units){
     const [x,y]=px(u.point),r=Math.round(size*.39);
     if(!inView([x,y],r))continue;
     const [word,ink]={earth:['大地','#ffce7a'],storm:['狂风','#82dbff'],fire:['烈火','#ff8062']}[u.kind];
     // The anchor stays at the unit's true position. Only its portrait
     // moves out of the way of a hero or another elemental.
     let a=x,b=y;
     find:for(let ring=0;ring<=4;ring++)for(let i=0;i<Math.max(1,ring*8);i++){
      const angle=Math.PI*2*i/(ring*8||1),d=ring*(r*2+9);
      const h=x+Math.cos(angle)*d,v=y+Math.sin(angle)*d;
      if(free(h-r,v-r-6,r*2+5,r*2+10)){a=h;b=v;break find}
     }
     if(a!==x||b!==y){
      path([[x,y],[a,b]],ink,1.3,[3,2]);circle(x,y,2.2,ink,'#101820',1);
     }
     const hp=u.hp==null?'':'<i style="--hp:'+u.hp+'%"></i>',hero=data.heroNames[u.owner];
     const desc=esc(name(hero)+' · '+word+(hp?' · 生命 '+u.hp+'%':''));
     const mark='<span aria-label="'+desc+'">'+Replay.minimapIcon(hero)+hp+'<b>'+word[1]+'</b></span>';
     const team=data.teams[u.owner]===2?'#78edaa':'#ff9288';
     place('spiritBearPortrait brewSpirit',a-r,b-r,mark,
      'width:'+r*2+'px;height:'+r*2+'px;--team:'+team+';--element:'+ink+';');
     reserve(a-r,b-r-6,r*2+5,r*2+10);
     const pin={u:a,v:b};
     brewPins.set(u.handle,pin);
     if(!clockPin||u.kind==='earth')clockPin=pin;
    }
    if(clockPin&&group.remaining>0){
     const time=(Math.max(100,group.remaining)/1000).toFixed(1);
     pinAnnotation(clockPin,48,18,'battleHeroMark battleStatusTimer brewClock',
      '<span aria-label="元素分离剩余 '+time+' 秒">'+art(brewSplit)+'<b>'+time+'</b></span>','--mark-color:#ffe3af;',true,true);
    }
   }
   for(const m of scene.brewControls??[]){
    const pin=points.find(q=>q.i===m.target);
    if(!pin)continue;
    const time=m.remaining>0?' '+(Math.max(100,m.remaining)/1000).toFixed(1):'';
    const mark='<span>'+(m.key?art(m.key):'')+'<b>'+m.label+time+'</b></span>';
    pinAnnotation(pin,m.key?65:48,19,'battleHeroMark battleStatusTimer brewControl',mark,
     '--mark-color:'+(m.key===brewCyclone?'#82dbff':'#ffe3af')+';',true,true);
   }
   let bearPin;
   if(scene.spiritBear){
    const unit=scene.spiritBear,[u,v]=px(unit.point),r=Math.round(size*.41);
    if(inView([u,v],r)){
     const ink=data.teams[unit.owner]===2?'#78edaa':'#ff9288',d=size+3;
     // Keep the observed anchor visible when a hero covers it.
     const offsets=[[0,0],[d,0],[-d,0],[0,d],[0,-d],[d,d],[-d,d],[d,-d],[-d,-d]];
     const [dx,dy]=offsets.find(([x,y])=>free(u+x-r,v+y-r-5,r*2,r*2+5))??[0,0];
     if(dx||dy){
      circle(u,v,2.4,ink,'#10181e',1);
      path([[u,v],[u+dx,v+dy]],ink,1.1,[2,2]);
     }
     bearPin={u:u+dx,v:v+dy};
     const hp=unit.hp==null?'':'<i style="--hp:'+unit.hp+'%"></i>';
     const mark='<span aria-label="熊灵'+(hp?' · 生命 '+unit.hp+'%':'')+'">'+art(bear)+hp+'</span>';
     place('spiritBearPortrait',bearPin.u-r,bearPin.v-r,mark,'width:'+r*2+'px;height:'+r*2+'px;--team:'+ink+';');
     reserve(bearPin.u-r,bearPin.v-r-5,r*2,r*2+5);
    }
   }
   if(bearPin&&scene.axeBearTaunt&&scene.axeBearTaunt.handle===scene.spiritBear?.handle){
    const seconds=(Math.max(100,scene.axeBearTaunt.remaining)/1000).toFixed(1);
    pinAnnotation(bearPin,60,19,'battleHeroMark battleStatusTimer axe-taunt-bear',
     '<span aria-label="熊灵嘲讽 '+seconds+' 秒">'+art('axe_berserkers_call')+'<b>嘲讽 '+seconds+'</b></span>',
     '--mark-color:#ffbc92;',true,true);
   }
   for(const m of scene.wolfForms??[]){
    const [u,v]=m.point?px(m.point):[];
    const pin=m.point?(inView([u,v])?{u,v,anchorColor:color(m.key)}:null):points.find(p=>p.i===m.target);
    if(!pin)continue;
    if(m.prep){channelBar(pin,m);continue}
    const clock=m.remaining>0?Math.max(.1,m.remaining/1000).toFixed(1):'';
    const cls='battleHeroMark battleStatusTimer wolfTimer',ink='--mark-color:'+color(m.key)+';';
    const mark=show=>'<span aria-label="'+esc(title(m.key)+(clock?' '+clock+'秒':''))+'">'+art(wolfShift)+
      (show&&clock?'<b>'+clock+'</b>':'')+'</span>';
    if(!pinAnnotation(pin,clock?42:18,18,cls,mark(true),ink,true,true))
     pinAnnotation(pin,18,18,cls,mark(false),ink,false,true);
   }
   for(const m of scene.druidStates?.values()??[]){
    const pin=points.find(p=>p.i===m.target);
    if(!pin)continue;
    const clock=m.remaining>0?Math.max(.1,m.remaining/1000).toFixed(1):'';
    const cls='battleHeroMark battleStatusTimer druidTimer',ink='--mark-color:'+color(m.key)+';';
    const mark=show=>'<span aria-label="'+esc(m.label+(clock?' '+clock+'秒':''))+'">'+art(m.key)+
      (show&&clock?'<b>'+clock+'</b>':'')+'</span>';
    if(!pinAnnotation(pin,clock?42:18,18,cls,mark(true),ink,true,true))
     pinAnnotation(pin,18,18,cls,mark(false),ink,false,true);
   }
   for(const z of scene.tombstones??[]){
    const [x,y]=px(z.point);
    if(!inView([x,y],10))continue;
    const clock=z.remaining>0?(Math.max(100,z.remaining)/1000).toFixed(1)+'秒':'';
    const guest=z.occupant==null?null:data.heroNames[z.occupant];
    const desc='墓碑'+(clock?' · '+clock:'')+(guest?' · '+name(guest)+' 躲入':'');
    const content='<span aria-label="'+esc(desc)+'">'+art(tombstone)+(guest?img('hero',guest):'')+(clock?'<b>'+clock+'</b>':'')+'</span>';
    const width=21+(guest?17:0)+(clock?35:0),height=20,ink='--mark-color:'+color(tombstone)+';';
    const cls='battleHeroMark battleStatusTimer battleTombstone';
    // The icon is anchored at the summoned entity. If a portrait covers
    // it, keep a small world-space dot and place the card beside that dot.
    if(free(x-10,y-10,width,height)){
     place(cls,x-10,y-10,content,'width:'+width+'px;height:'+height+'px;'+ink);
     reserve(x-10,y-10,width,height);
    }else{
     const anchor={u:x,v:y,anchorColor:color(tombstone)};
     if(!pinAnnotation(anchor,width,height,cls,content,ink,false,true))
      pinAnnotation(anchor,guest?38:21,height,cls,'<span aria-label="'+esc(desc)+'">'+art(tombstone)+(guest?img('hero',guest):'')+'</span>',ink,false,true);
     circle(x,y,4,'#273427',color(tombstone),1.7);
    }
   }
   for(const z of scene.tideAnchors??[]){
    const a=px(z.point),tint=color(tideDead);
    const tPin=z.target>=0?points.find(q=>q.i===z.target):null;
    const b=tPin?[tPin.u,tPin.v]:z.targetPoint?px(z.targetPoint):null;
    if(b&&(inView(a,14)||inView(b,14))){
     const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
     if(len>1){
      const line=len<size+10?Array.from({length:9},(_,i)=>{
       const f=i/8,bend=size*.55*Math.sin(f*Math.PI)/len;
       return [a[0]+dx*f-dy*bend,a[1]+dy*f+dx*bend];
      }):[a,b];
      path(line,'#0e1b22d8',4.2);
      path(line,tint+'d8',1.9);
      const step=6.5,n=Math.floor(len/step),ux=dx/len,uy=dy/len,pxv=-uy,pyv=ux;
      for(let i=1;i<n;i++){
       const f=i/n,bend=len<size+10?size*.55*Math.sin(f*Math.PI)/len:0;
       const cx=a[0]+dx*f-dy*bend,cy=a[1]+dy*f+dx*bend,lw=i%2?2.2:1.2;
       path([[cx-pxv*lw,cy-pyv*lw],[cx+pxv*lw,cy+pyv*lw]],i%2?'#dcf9ffd8':tint,i%2?1.2:1);
      }
     }
     circle(...b,size/2+2.5,null,tint+'cc',1.6);
     guides.push({a,b,r:size/2+2.5});
    }
    if(!inView(a,14))continue;
    circle(a[0],a[1],4.6,'#11232b',tint,1.8);
    circle(a[0],a[1],1.8,'#dcf9ff');
    const clock=z.remaining>0?(Math.max(100,z.remaining)/1000).toFixed(1)+'秒':'';
    const bars=Array.from({length:4},(_,i)=>{
     const rem=z.hp-i*4;
     return '<i class="'+(rem>=4?'on':rem>0?'half':'')+'"></i>';
    }).join('');
    const pips=Math.ceil(z.hp/4);
    const desc='重如铁锚 · '+pips+'/4格生命'+(clock?' · 剩余 '+clock:'');
    const content='<span aria-label="'+esc(desc)+'">'+art(tideDead)+'<em class="battleTideAnchorHp">'+bars+'</em>'+(clock?'<b>'+clock+'</b>':'')+'</span>';
    const width=48+(clock?40:0),height=21,ink='--mark-color:'+tint+';';
    const cls='battleHeroMark battleStatusTimer battleTideAnchor';
    const anchor={u:a[0],v:a[1],anchorColor:tint};
    if(!pinAnnotation(anchor,width,height,cls,content,ink,false,true))
     pinAnnotation(anchor,48,height,cls,'<span aria-label="'+esc(desc)+'">'+art(tideDead)+'<em class="battleTideAnchorHp">'+bars+'</em></span>',ink,false,true);
   }
   for(const q of scene.krakenPurges??[]){
    const pin=points.find(p=>p.i===q.actor);
    if(!pin||!inView([pin.u,pin.v],24))continue;
    const tint=color(tideKraken);
    ctx.save();ctx.globalAlpha=1-clamp(q.phase,0,1)*.85;
    circle(pin.u,pin.v,size/2+3+clamp(q.phase,0,1)*8,null,tint,1.8);
    ctx.restore();
    const content='<span aria-label="海妖外壳 · 强驱散">'+art(tideKraken)+'<b>强驱散</b></span>';
    pinAnnotation(pin,66,20,'battleHeroMark battleStatusTimer battleKrakenPurge',content,'--mark-color:'+tint+';',false,true)||
     pinAnnotation(pin,48,19,'battleHeroMark battleStatusTimer battleKrakenPurge','<span aria-label="海妖外壳 · 强驱散"><b>强驱散</b></span>','--mark-color:'+tint+';',false,true);
   }
   for(const w of scene.deathWards??[]){
    const [x,y]=px(w.point);
    if(!inView([x,y],11))continue;
    const ink=w.form?'#91dfd1':'#efbd86',angle=w.form?45:0;
    // A summon icon belongs to its observed world point, not a hero's pin.
    const body='<span aria-label="'+(w.form?'魔晶守卫':'死亡守卫')+'">'+art(deathWard)+'</span>';
    const placeAt=(a,b)=>place('battleWardMarker',a,b,body,'--ward-ink:'+ink+';--ward-angle:'+angle+'deg;');
    if(free(x-10,y-10,20,20)){placeAt(x-10,y-10);reserve(x-10,y-10,20,20);}
    else {
     const anchor={u:x,v:y};
     ctx.beginPath();ctx.arc(x,y,4,0,tau);ctx.strokeStyle=ink;ctx.lineWidth=1.5;ctx.stroke();
     pinAnnotation(anchor,20,20,'battleWardMarker',body,'--ward-ink:'+ink+';--ward-angle:'+angle+'deg;',false,true);
    }
   }
   for(const pin of points)if(pin.ward)wardTimer(pin,pin.ward,'魔晶守卫','#91dfd1',true);
   for(const m of scene.medusaStates?.values()??[]){
    const pin=m.copy?(()=>{const [u,v]=px(m.point);return {u,v}})():points.find(p=>p.i===m.target);
    if(!pin||!inView([pin.u,pin.v],20))continue;
    const own=m.state===gazeSelf,tint=own?'#e2cfa2':'#d4cfbf';
    const clock=m.remaining>0?(Math.max(100,m.remaining)/1000).toFixed(1):'';
    const glyph=own?art(gaze):stoneGlyph,desc=m.label+(m.copy?' · 米波分身':'')+(clock?' '+clock+'秒':'');
    const markup=(show)=>'<span aria-label="'+esc(desc)+'">'+glyph+(show&&clock?'<b>'+clock+'</b>':'')+'</span>';
    if(m.copy){
     ctx.beginPath();ctx.arc(pin.u,pin.v,5,0,tau);ctx.strokeStyle=tint;ctx.lineWidth=1.5;ctx.stroke();
    }
    const timerClass='battleHeroMark battleStatusTimer',ink='--mark-color:'+tint+';';
    if(!pinAnnotation(pin,clock?34:18,18,timerClass,markup(true),ink,false,true))
     pinAnnotation(pin,18,18,timerClass,markup(false),ink,false,true);
    if(own&&m.normal>0&&m.remaining>0){
     ctx.beginPath();ctx.arc(pin.u,pin.v,size/2+4,-tau/4,tau*(m.remaining/m.normal-.25));
     ctx.strokeStyle=tint;ctx.lineWidth=1.8;ctx.stroke();
    }
   }
   const trollMarks=[...(scene.trollStates?.values()??[])].sort((a,b)=>Number(b.key===trollTrance)-Number(a.key===trollTrance));
   for(const m of trollMarks){
    const pin=points.find(p=>p.i===m.target);
    if(!pin)continue;
    const tint=m.key===trollTrance?'#ffab60':'#ffd593',clock=m.remaining>0?(Math.max(100,m.remaining)/1000).toFixed(1):'';
    const glyph=m.reveal?art(m.key):'⌁';
    const drawn=pinAnnotation(pin,clock?42:18,18,'battleHeroMark battleStatusTimer',
     '<span aria-label="'+m.label+(clock?' '+clock+'秒':'')+'">'+glyph+(clock?'<b>'+clock+'</b>':'')+'</span>',
     '--mark-color:'+tint+';');
    if(!drawn&&m.key===trollTrance){
     pinAnnotation(pin,18,18,'battleHeroMark battleStatusTimer',
      '<span aria-label="'+m.label+(clock?' '+clock+'秒':'')+'">'+glyph+'</span>','--mark-color:'+tint+';');
    }
    // Keep the remaining-duration ring even when a crowded fight
    // leaves no room for the textual timer beside a portrait.
    if(m.normal>0&&m.remaining>0){
     ctx.beginPath();ctx.arc(pin.u,pin.v,size/2+4,-tau/4,tau*(m.remaining/m.normal-.25));
     ctx.strokeStyle=tint;ctx.lineWidth=1.8;ctx.stroke();
    }
   }
   for(const [actor,marks] of scene.heroMarks??[]){
    const pin=points.find(q=>q.i===actor);
    if(!pin)continue;
    for(const kind of marks){
     const mark=heroMarkArt[kind];
     if(!mark)continue;
     const [title,ink,glyph]=mark;
     pinAnnotation(pin,16,16,'battleHeroMark',
      '<svg viewBox="0 0 14 14" role="img" aria-label="'+title+'">'+glyph+'</svg>','--mark-color:'+ink+';');
    }
   }
   // A non-positional announcement stays at the top of the viewport,
   // independent of camera zoom, and does not carry hero coordinates.
   for(const notice of scene.spellAlerts??[]){
    const bw=130,bh=29,x=(w-bw)/2,y=8;
    place('battleLabel battleSpellAlert',x,y,art(notice.key)+'<b>'+esc(title(notice.key))+'</b>',
     'width:'+bw+'px;height:'+bh+'px;--accent:'+color(notice.key));
    reserve(x,y,bw,bh);
   }
   for(const [actor,m] of scene.shields??[]){
    const pin=points.find(q=>q.i===actor);
    if(!pin)continue;
    const ink='#cf92ff',clock=(Math.max(m.remaining,100)/1000).toFixed(1);
    circle(pin.u,pin.v,size/2+4,'#bf71ff30',ink,2.3);
    const mark='<span aria-label="法术反制 '+clock+' 秒">'+art(counter)+'<b>'+clock+'</b></span>';
    pinAnnotation(pin,42,18,'battleHeroMark battleStatusTimer counterTimer',mark,'--mark-color:'+ink+';',true,true);
   }
   for(const m of scene.dazzleStates?.values()??[]){
    const pin=points.find(q=>q.i===m.target);
    if(!pin||!inView([pin.u,pin.v],22))continue;
    const grave=m.mode==='grave',ink=grave?'#dc9dff':'#eac288';
    if(grave)circle(pin.u,pin.v,size/2+4,'#bd79ea19',ink,2.2);
    const clock=m.remaining>0?(Math.max(100,m.remaining)/1000).toFixed(1):'';
    const desc=(grave?'薄葬':'剧毒之触 · 妖术')+(clock?' '+clock+'秒':'');
    const markup=show=>'<span aria-label="'+esc(desc)+'">'+(grave?art(dzGrave):img('item','item_sheepstick','','妖术'))+(show&&clock?'<b>'+clock+'</b>':'')+'</span>';
    const cls='battleHeroMark battleStatusTimer dazzleTimer dazzleTimer-'+m.mode,sty='--mark-color:'+ink+';';
    if(!pinAnnotation(pin,clock?42:18,18,cls,markup(true),sty,true,true))
     pinAnnotation(pin,18,18,cls,markup(false),sty,true,true);
   }
   for(const m of scene.dazzleSpirits??[]){
    const q=px(m.point),b=m.body?px(m.body):null,from=m.start?px(m.start):null;
    if(m.phase===0&&b&&Math.hypot(q[0]-b[0],q[1]-b[1])>8)path([b,q],'#d2a6f7ad',1.35);
    if(from&&m.trail.length>1){
     const curve=m.trail.map(px),head=curve.at(-1),ink=m.phase===1?'#cda1fa':'#83ead0';
     if(Math.hypot(head[0]-from[0],head[1]-from[1])>4){
      path(curve,'#1b1427c0',4);
      path(curve,ink,2,m.phase===1?[4,3]:[]);
      let i=curve.length-2;
      while(i>0&&Math.hypot(head[0]-curve[i][0],head[1]-curve[i][1])<5)i--;
      arrow(curve[i],head,ink,2,m.phase===1);
     }
    }
    if(!inView(q,20))continue;
    const clock=m.remaining>0?(Math.max(100,m.remaining)/1000).toFixed(1):'';
    const ink=m.phase===2?'#83ead0':'#cda1fa',r=Math.round(size*.42);
    circle(...q,r+2,'#49246c55',ink,1.5,[3,2]);
    if(m.phase===0||m.phase===2){
     const mark='<span aria-label="戴泽灵魂'+(clock?' · '+clock+'秒':'')+'">'+img('hero','dazzle')+'</span>';
     let anchor=q;
     if(!free(q[0]-r,q[1]-r,r*2,r*2)){
      const d=size*.88;
      anchor=[[q[0]+d,q[1]-d*.4],[q[0]-d,q[1]-d*.4],[q[0],q[1]+d],[q[0],q[1]-d]]
       .find(([x,y])=>free(x-r,y-r,r*2,r*2))??q;
      if(anchor!==q)path([q,anchor],ink+'a0',1.1,[2,2]);
     }
     place('dazzleSpiritPortrait',anchor[0]-r,anchor[1]-r,mark,'width:'+(r*2)+'px;height:'+(r*2)+'px;');
     reserve(anchor[0]-r,anchor[1]-r,r*2,r*2);
     if(clock){
      const content='<span aria-label="虚无投影 '+clock+'秒">'+art(dzSpirit)+'<b>'+clock+'</b></span>';
      pinAnnotation({u:q[0],v:q[1]},42,18,'battleHeroMark battleStatusTimer dazzleSpiritTimer',
         content,'--mark-color:'+ink+';',true,true);
     }
    }
   }
   const copyAnchors=new Set();
   for(const m of scene.spellSteals||[]){
    const hero=points.find(p=>p.i===m.actor);
    if(!hero)continue;
    const name=title(m.key),tint=color(steal),pin={u:hero.u,v:hero.v,anchorColor:tint+'a8'};
    // Miner's Slam has a local pickaxe symbol but no 7.42 spell texture.
    const icon=m.key==='eimermole_miners_slam'?Replay.statusArtwork('modifier_'+m.key+'_slow',m.key):art(m.key);
    const text='<span>'+icon+'<b>'+esc(name)+'</b></span>';
    if(!pinAnnotation(pin,Math.min(148,27+name.length*11),22,'battleHeroMark battleStatusTimer spellAcquired',
     text,'--mark-color:'+tint+';',true,true))label(m.key,[pin.u,pin.v],1,-1.57,icon,name,tint);
   }
   // Keep each displaced Meepo visible under the cluster of timers.
   for(const m of scene.copyDisarms??[]){
    const [x,y]=px(m.point);
    if(!inView([x,y],5))continue;
    copyAnchors.add(m.handle);
    circle(x,y,4,'#4b331a',color(grenade),1.5);
    reserve(x-5,y-5,10,10);
   }
   for(const m of [...scene.skillTimers?.values()??[],...scene.clockStates?.values()??[],...scene.copyDisarms??[]]){
    const copy=m.point&&m.key===grenade;
    if(copy&&!copyAnchors.has(m.handle))continue;
    const pin=copy?{u:px(m.point)[0],v:px(m.point)[1],anchorColor:color(grenade)+'a8'}:points.find(p=>p.i===m.target);
    if(!pin)continue;
    const tint=m.level&&dkInk[m.level]?dkInk[m.level]:m.hot?'#ff7459':m.key?color(m.key):'#bec6dc';
    const clock=(m.clocks||[m.remaining]).filter(n=>n>0).map(n=>(Math.max(100,n)/1000).toFixed(1)).join(' / ');
    const markup=withTime=>'<span aria-label="'+esc((copy?'米波分身 · ':'')+m.label+(clock?' '+clock+'秒':''))+'">'+
     (m.level&&dkInk[m.level]?'<i class="dkFormMark" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M2 5l1-4 4 3 4-3 1 4 3 2-2 4-4-1-2 4-1-4-3-1z"/><circle cx="10.5" cy="6.5" r="1"/></svg><small>'+['','Ⅰ','Ⅱ','Ⅲ','Ⅳ'][m.level]+'</small></i>':m.key?art(m.key):'✦')+(withTime&&(clock||m.hot||m.caption)?'<b>'+(m.hot?'过热 ':m.caption?esc(m.label)+' ':'')+clock+'</b>':'')+'</span>';
    const cls='battleHeroMark battleStatusTimer clockTimer',ink='--mark-color:'+tint+';';
    if(!pinAnnotation(pin,m.clocks?77:m.caption?(clock?66:43):m.hot?63:clock?42:18,18,cls,markup(true),ink,false,true))
     pinAnnotation(pin,18,18,cls,markup(false),ink,false,true);
   }
   for(const m of scene.brewStates?.values()??[]){
    const tint=m.burning?'#ffae5e':'#78e6eb';
    const pin=m.copy?(()=>{const [u,v]=px(m.point);return {u,v,anchorColor:tint+'a8'}})():points.find(p=>p.i===m.target);
    if(!pin||!inView([pin.u,pin.v],19))continue;
    if(m.copy&&!copyAnchors.has(m.handle)){
     copyAnchors.add(m.handle);
     circle(pin.u,pin.v,5,'#0d213be0',tint,1.5);
    }
    const clock=m.remaining>0?(Math.max(100,m.remaining)/1000).toFixed(1):'';
    const desc=(m.burning?'余烬佳酿 · 已点燃':'浸酒')+(m.copy?' · 米波分身':'')+(clock?' '+clock+'秒':'');
    const shape=m.burning?'M7 0Q13 5 10 8L13 6C17 19 -2 19 2 7L4 10Q8 7 7 0':'M7 0Q13 8 13 10A6 6 0 0 1 1 10Q1 8 7 0';
    const icon='<svg aria-hidden="true" width="14" height="15" viewBox="0 0 14 16"><path fill="currentColor" d="'+shape+
     '"/><path fill="none" stroke="#fff" stroke-width="1.5" d="M4 10q0 3 3 3"/></svg>';
    const markup=show=>'<span aria-label="'+esc(desc)+'">'+icon+(show&&clock?'<b>'+clock+'</b>':'')+'</span>';
    const cls='battleHeroMark battleStatusTimer brewTimer',ink='--mark-color:'+tint+';';
    if(!pinAnnotation(pin,clock?42:18,18,cls,markup(true),ink,true,true))
     pinAnnotation(pin,18,18,cls,markup(false),ink,true,true);
   }
   if(scene.plagues?.size)for(const {i,u,v} of points)
    if(scene.badges.get(i)?.some(m=>m.detail))reserve(u-size/2-39,v-size/2-7,43,37);
   for(const marks of [scene.silencerStates,scene.plagues])for(const m of marks?.values()??[]){
    const plagueMark=m.key===plague,tint=plagueMark?color(plague):['#f2d49a','#e6a3ff','#ff9fc7'][m.mode];
    const pin=m.copy?(()=>{const [u,v]=px(m.point);return {u,v,anchorColor:tint+'a8'}})():points.find(p=>p.i===m.target);
    if(!pin||!inView([pin.u,pin.v],19))continue;
    const clock=m.remaining>0?(Math.max(100,m.remaining)/1000).toFixed(1):'';
    if(plagueMark&&m.target<0&&zoom<4){
     circle(pin.u,pin.v,4,'#557319',tint,1.5);
     continue;
    }
    const desc=m.label+(m.copy?m.target<0?' · 单位':' · 米波分身':'')+(clock?' '+clock+'秒':'');
    const glyph=plagueMark?'':m.mode===0?'◷':m.mode===1?'×':'';
    const markup=show=>'<span aria-label="'+esc(desc)+'">'+art(m.key)+(glyph?'<em aria-hidden="true">'+glyph+'</em>':'')+
      (show&&clock?'<b>'+clock+'</b>':'')+'</span>';
    const cls='battleHeroMark battleStatusTimer '+(plagueMark?'plagueTimer':'silencerTimer silencerTimer'+m.mode),ink='--mark-color:'+tint+';';
    if(m.copy&&!copyAnchors.has(m.handle)){
     copyAnchors.add(m.handle);
     circle(pin.u,pin.v,5,plagueMark?'#355015':'#281938dd',tint,1.5);
    }
    if(!pinAnnotation(pin,clock?42:18,18,cls,markup(true),ink,true,true))
     pinAnnotation(pin,18,18,cls,markup(false),ink,true,true);
   }
   const esMarks=[...(scene.earthSpiritStates?.values()??[])].sort((a,b)=>a.mode-b.mode);
   for(const m of esMarks){
    const tint=m.mode===0?(m.flags&2?'#b8ff9e':'#6bff9e'):m.mode===1?'#e2a6ff':m.mode===2?'#9af5d4':'#ffd97d';
    const pin=m.stone?(()=>{const [u,v]=px(m.point);return {u,v,anchorColor:tint+'b8'}})():points.find(p=>p.i===m.target);
    if(!pin||!inView([pin.u,pin.v],19))continue;
    const clock=m.remaining>0?(Math.max(100,m.remaining)/1000).toFixed(1):'';
    const desc=m.label+(clock?' '+clock+'秒':'');
    const glyph=m.mode===0?(m.flags&2?'自':''):m.mode===1?(m.flags&1?'磁':'×'):m.mode===2?(m.stone?'石':''):'✦';
    const markup=show=>'<span aria-label="'+esc(desc)+'">'+art(m.key)+(glyph?'<em aria-hidden="true">'+glyph+'</em>':'')+
     (show&&clock?'<b>'+clock+'</b>':'')+'</span>';
    const cls='battleHeroMark battleStatusTimer esTimer esTimer'+m.mode,ink='--mark-color:'+tint+';';
    if(m.stone)circle(pin.u,pin.v,8.5,'#7ef7c824',tint,1.8);
    if(m.mode===2&&!m.stone&&m.normal>0&&m.remaining>0){
     ctx.beginPath();ctx.arc(pin.u,pin.v,size/2+4,-tau/4,tau*(m.remaining/m.normal-.25));
     ctx.strokeStyle=tint;ctx.lineWidth=2;ctx.stroke();
    }else if(m.mode===3&&m.normal>0&&m.remaining>0){
     ctx.beginPath();ctx.arc(pin.u,pin.v,size/2+4,-tau/4,tau*(m.remaining/m.normal-.25));
     ctx.strokeStyle=tint;ctx.lineWidth=1.9;ctx.stroke();
    }
    if(!pinAnnotation(pin,clock?42:18,18,cls,markup(true),ink,true,true))
     pinAnnotation(pin,18,18,cls,markup(false),ink,true,true);
   }
   for(const f of scene.earthSpiritFlows??[]){
    if(f.mode!==0)continue;
    const pin=points.find(p=>p.i===f.actor);
    if(!pin||!inView([pin.u,pin.v],24))continue;
    if(f.phase==='prep'){
     const clock=(Math.max(100,f.prepRemaining)/1000).toFixed(1),tint='#9be0ff';
     const pct=Math.round(clamp(f.prepProgress,0,1)*100);
     const desc='巨石翻滚准备 '+clock+'秒';
     const markup='<span aria-label="'+esc(desc)+'">'+art(esRoll)+'<b>'+clock+'</b><i></i></span>';
     pinAnnotation(pin,46,20,'battleHeroMark battleEsPrep',markup,
      '--mark-color:'+tint+';--channel-progress:'+pct+'%;',true,true);
    }else if(f.phase==='done'&&(f.outcome===2||f.outcome===3)){
     const tint='#ff9d7e',text=f.outcome===2?'翻滚打断':'翻滚中断';
     pinAnnotation(pin,54,19,'battleChannelResult','<span aria-label="'+text+'">'+text+'</span>',
      '--channel-color:'+tint+';',true,true);
    }
   }
   function path(coords,tint,width=1,dash=[]){
    ctx.beginPath();ctx.setLineDash(dash);
    ctx.moveTo(...coords[0]);for(let i=1;i<coords.length;i++)ctx.lineTo(...coords[i]);
    ctx.lineWidth=width;ctx.strokeStyle=tint;ctx.stroke();ctx.setLineDash([]);
   }
   function circle(x,y,r,fill,stroke,width=1,dash=[]){
    ctx.beginPath();ctx.arc(x,y,r,0,tau);
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])}
   }
   function arrow(a,b,tint,width,dashed=false){
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    path([a,b],tint,width,dashed?[4,3]:[]);
    const e=width*1.6+2;
    const wing=d=>[b[0]-e*Math.cos(angle+d),b[1]-e*Math.sin(angle+d)];
    path([wing(-.65),b,wing(.65)],tint,width);
   }
   function band(a,b,start,end,tint,wall=false,warning=false,formation=null){
    const d=Math.atan2(b[1]-a[1],b[0]-a[0]),u=-Math.sin(d),v=Math.cos(d);
    const offset=([x,y],r)=>[x+u*r,y+v*r];
    const polygon=[offset(a,start),offset(b,end),offset(b,-end),offset(a,-start)];
    ctx.beginPath();ctx.moveTo(...polygon[0]);
    for(const xy of polygon.slice(1))ctx.lineTo(...xy);
    ctx.closePath();ctx.fillStyle=tint+(warning?'15':'28');ctx.fill();
    ctx.strokeStyle=tint+'b0';ctx.lineWidth=1.2;
    if(warning)ctx.setLineDash([4,3]);
    ctx.stroke();
    if(warning){ctx.setLineDash([]);return}
    if(!wall){arrow(a,b,tint,1.5);return}
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(formation!==null&&length>0){
     const f=Math.min(.5,formation*unit/length);
     const mid=a.map((x,i)=>(x+b[i])/2);
     a=a.map((x,i)=>mid[i]+(x-mid[i])*2*f);
     b=b.map((x,i)=>mid[i]+(x-mid[i])*2*f);
    }
    path([a,b],tint,1.7);
    const n=Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/8);
    for(let i=0;i<n;i++){
     const mid=a.map((x,j)=>x+(b[j]-x)*(i+.5)/n);
     path([offset(mid,-start*.7),offset(mid,start*.7)],'#e1f9fece',1.5);
    }
   }
   function drawJakiro(z){
    const a=px(z.point),b=px(z.front),axis=px(z.axis),k=z.key;
    const angle=Math.atan2(axis[1]-a[1],axis[0]-a[0]),ux=Math.cos(angle),uy=Math.sin(angle);
    const offset=([x,y],across,along=0)=>[x+ux*along-uy*across,y+uy*along+ux*across];
    const start=z.radius*unit,r=z.frontRadius*unit,len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const cone=k===breath,ice=k===icePath,edge=k===pyre&&z.secondary;
    const tint=cone?z.secondary?'#ff6844':'#64caff':edge?'#a5ffee':ice?'#86e6ff':'#ff7134';
    const polygon=[offset(a,start),offset(b,r),offset(b,-r),offset(a,-start)];
    path([...polygon,polygon[0]],tint+'c0',1.15,z.warning?[4,3]:[]);
    ctx.fillStyle=tint+(z.warning?'13':cone?'36':ice?'2d':'26');ctx.fill();
    if(cone){
     // Both cones share a bearing. Keep each advancing rim distinct
     // even when the later fire has swept over most of the ice.
     const rim=[offset(b,-r),offset(b,0,Math.min(4,r*.25)),offset(b,r)];
     path(rim,'#122234',3.7);path(rim,tint,2.3);
     if(len>6)arrow(offset(b,0,-Math.min(18,len)),b,z.secondary?'#ffbd85':'#caf4ff',1.7);
     if(zoom>=2.1&&(!z.secondary||!scene.areas.some(q=>q.cast===z.cast&&!q.secondary)))
      label(k,offset(b,r*.7),4,.7,art(k),title(k),tint,z.cast);
     return;
    }
    if(ice||edge){
     path([a,b],'#102c45',3,z.warning?[5,4]:[]);
     path([a,b],tint,1.7,z.warning?[5,4]:[]);
     if(!z.warning&&r>0)for(let d=5;d<len;d+=edge?11:9){
      const mid=offset(a,0,d);
      path([offset(mid,-.72*r),offset(mid,.72*r)],edge?'#d8ffff':'#b2eaffaa',1.25);
     }
    }else{
     // Dark underlay keeps the burning lane legible on river and grass.
     path([a,b],'#602118b0',3.5);path([a,b],'#ffad53',1.6);
     for(let d=8;d<len;d+=15){
      const mid=offset(a,0,d),rise=Math.min(r*.55,8)*(1+.22*Math.sin(time*.007+d));
      path([offset(mid,-rise,-3),offset(mid,0,3),offset(mid,rise,-3)],'#ffad53c0',1.55);
     }
    }
    if(!edge&&zoom>=2.1){
     const caption=z.warning?'冰封路径 · 预警':title(k)+' '+(Math.max(100,z.remaining)/1000).toFixed(1)+'秒';
     label(k,b,4,ice?-.75:.75,art(k),caption,tint,z.cast);
    }
   }
   function drawChain(a,b,tint){
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
    if(len<1)return;
    path([a,b],'#130d0ecc',3.4);
    path([a,b],tint+'c4',1.25);
    const step=7,n=Math.floor(len/step),ux=dx/len,uy=dy/len,pxv=-uy,pyv=ux;
    for(let i=1;i<n;i++){
     const cx=a[0]+ux*i*step,cy=a[1]+uy*i*step,lw=i%2?2.1:1.3;
     path([[cx-pxv*lw,cy-pyv*lw],[cx+pxv*lw,cy+pyv*lw]],i%2?'#ffe6d2d8':tint,i%2?1.25:1.05);
    }
   }
   // Animate from elapsed game time. Keep a small readable hub at low
   // zoom without inflating the hit radius in world space.
   function saw(point,r,retract=false){
    const [x,y]=point,ink=retract?'#ffcd72':color(chakram);
    if(!inView(point,r+10))return;
    if(r>0){
     circle(x,y,r,null,'#251611',3);
     circle(x,y,r,ink+'2d',ink,1.45);
    }
    const edge=clamp(r*.78,6,18),teeth=[];
    for(let j=0;j<10;j++){
     const angle=time*.005+j*tau/10;
     for(const [a,d] of [[angle,edge],[angle+.06,edge*.69],[angle+.46,edge*.72]])
      teeth.push([x+d*Math.cos(a),y+d*Math.sin(a)]);
    }
    path([...teeth,teeth[0]],'#211710',2.5);
    ctx.fillStyle=ink;ctx.fill();
    circle(x,y,edge*.53,'#4c2c1e','#ffedcc',1);
    circle(x,y,edge*.19,'#fff5d3');
   }
   function drawHookHead(tip,angle,tint){
    const c=Math.cos(angle),s=Math.sin(angle);
    const pt=(x,y)=>[tip[0]+x*c-y*s,tip[1]+x*s+y*c];
    const spine=[pt(-7,0),pt(3.5,0)];
    const sickle=[pt(3.5,0),pt(1,5.2),pt(-4.8,6.2),pt(-6.2,3.1)];
    const barb=[pt(1.2,0),pt(-2.8,-3.8)];
    for(const [stroke,lw] of [['#140d0e',3.6],[tint,1.85]]){
     path(spine,stroke,lw);path(sickle,stroke,lw);path(barb,stroke,lw*.9);
    }
    circle(...pt(3.5,0),1.5,'#fff4eb');
   }
   function hookUnitLabel(catchUnit,ally,target){
    if(target>=0)return ally?'肉钩 · 救队友':'肉钩拉回';
    if(catchUnit==='dota_item_rune')return '肉钩 · 神符';
    if(catchUnit==='npc_dota_creep_siege')return '肉钩 · 攻城车';
    if(catchUnit==='npc_dota_creep_lane')return '肉钩 · 小兵';
    if(catchUnit==='npc_dota_creep_neutral')return '肉钩 · 野怪';
    if(catchUnit&&!catchUnit.startsWith('npc_dota_'))return '肉钩 · 幻象';
    if(catchUnit)return '肉钩 · 单位';
    return '肉钩命中';
   }
   function drawChannelBar(c,pin){
    const tint=color(c.key),spec=targetedChannels[c.key],nameText=spec?.label||title(c.key);
    if(c.interrupted){
     const dead=c.reason==='target_dead';
     label(c.key,[pin.u,pin.v],2,-1.2,art(c.key),nameText+' · '+(dead?'目标阵亡':'提前中断'),dead?'#ffc299':tint);
     return;
    }
    circle(pin.u,pin.v,size/2+3,null,tint+'cc',1.9);
    const frac=c.normal>0?clamp(c.elapsed/c.normal,0,1):.33;
    const timeText=c.normal>0?(c.elapsed/1000).toFixed(1)+'/'+(c.normal/1000).toFixed(1)+'秒':(c.elapsed/1000).toFixed(1)+'秒';
    const caption=nameText+' '+timeText;
    ctx.font='bold 11px sans-serif';
    const bw=Math.max(100,Math.ceil(ctx.measureText(caption).width)+40),bh=28,at=[pin.u,pin.v];
    let placedBar=false;
    for(const dist of [26,42,60,82]){
     for(const delta of [0,.6,-.6,1.2,-1.2,2.1,-2.1,Math.PI]){
      const ang=-Math.PI/2+delta;
      const x=clamp(at[0]+(dist+bw*.22)*Math.cos(ang)-bw/2,4,w-bw-4);
      const y=clamp(at[1]+(dist+bh*.45)*Math.sin(ang)-bh/2,4,h-bh-4);
      if(!free(x,y,bw,bh))continue;
      const b=[clamp(at[0],x+4,x+bw-4),clamp(at[1],y+4,y+bh-4)];
      path([at,b],tint+'c8',1);
      reserve(x,y,bw,bh);
      place('battleLabel channelBar',x,y,
       art(c.key)+'<span>'+esc(caption)+'</span><em class="channelTrack"><i style="width:'+Math.round(frac*100)+'%"></i></em>',
       '--accent:'+tint+';width:'+bw+'px;height:'+bh+'px');
      placedBar=true;break;
     }
     if(placedBar)break;
    }
    if(c.truncated)label(c.key,at,1,1.1,art(c.key),'录像结束',tint);
   }
   function drawChannelTarget(c,pin){
    if(!c.targetPoint)return;
    const tint=color(c.key),tPin=c.target>=0?points.find(q=>q.i===c.target):null;
    const b=tPin?[tPin.u,tPin.v]:px(c.targetPoint);
    if(!inView(b,20))return;
    const a=pin?[pin.u,pin.v]:null;
    if(a){
     const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),r=tPin?size/2+4:7;
     if(len>r+size/2-2){
      const pt=d=>[a[0]+dx*d/len,a[1]+dy*d/len];
      const start=pt(Math.min(size/2,len*.35)),end=pt(Math.max(len-r,len*.65));
      path([start,end],'#140b12b8',3.4);
      path([start,end],tint,1.7,[4,3]);
      guides.push({a,b,r});
     }
    }
    if(c.target<0){
     circle(...b,7.5,tint+'28',tint,1.8);
     for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]])
      path([[b[0]+dx*6,b[1]+dy*6],[b[0]+dx*10.5,b[1]+dy*10.5]],tint,1.5);
    }
   }
   function label(k,at,priority,tilt,icon='',text=title(k),tint=color(k),cast=null){
    if(inView(at,8))requests.push({k,at,priority,tilt,icon,text,tint,cast});
   }
   ctx.lineCap='round';ctx.lineJoin='round';
   // Keep units below casts, controls and hero pins. Project true positions,
   // including pulls and stacked camps, through the same camera as the map.
   for(const z of scene.areas)if(z.key===firefly&&z.trails){
    // Draw the real burn width below the units. Never bridge two
    // segments separated by a blink or a discontinuity in the replay.
    const width=2*z.radius*unit;
    for(const track of z.trails){
     const line=track.map(px);
     if(line.length===1)line.push(line[0]);
     path(line,'#fe542840',width);
     path(line,'#ee442592',clamp(width*.22,2,8));
     path(line,'#ffc277d6',clamp(width*.08,1,2.8));
    }
   }
   for(const z of scene.seerUnits||[])if(z.key===surge){
    const [x,y]=px(z.point),r=z.radius*unit;
    if(!inView([x,y],r))continue;
    ctx.save();ctx.globalAlpha=Math.min(1,z.fade*2);
    circle(x,y,r,'#8a51f433','#b688fe73',1);
    circle(x,y,Math.max(1,r*.09),'#c0ff95');ctx.restore();
   }
   const targets=[],units=model.unitsAt(time,scene.flights);
   for(const creep of units){
    if(scene.passengers?.some(m=>m.handle===creep.handle))continue;
    const [x,y]=px([creep.x,creep.y]);
    if(!inView([x,y],14))continue;
    const {kind,team,hp}=creep,wild=kind>=4,boss=kind>=6;
    const tint=team===2?'#53f5b1':team===3?'#ff696c':kind===5?'#ffb351':'#ffda76';
    const r=boss?clamp(unit*80,7.5,11):clamp(unit*42,wild?2.65:2.15,5)+(kind===5||kind===3?1:0);
    const edge='#10161f';
    if(scene.seerUnits?.some(z=>z.key===shell&&z.handle===creep.handle)){
     circle(x,y,r+3,'#a049dd65','#d596ff',1.7);
     circle(x+r+2,y-r-2,3,'#ad47f9','#f7dfff',1.4);
    }
    if(creep.targeted)targets.push([x,y,r+2.5]);
    if(boss){
     circle(x,y,r,edge,tint,1.3);
     ctx.fillStyle=tint;ctx.font='bold '+Math.round(r*1.35)+'px sans-serif';
     ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(kind===6?'肉':'魔',x,y);
    }else if(wild){
     ctx.beginPath();
     ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();
     ctx.fillStyle=tint;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=.9;ctx.stroke();
     if(kind===5){
      path([[x,y-r*.5],[x+r*.5,y],[x,y+r*.5],[x-r*.5,y],[x,y-r*.5]],edge,1);
     }
    }else if(kind===3){
     ctx.fillStyle=edge;ctx.fillRect(x-r-1,y-r*.75-1,r*2+2,r*1.5+2);
     ctx.fillStyle=tint;ctx.fillRect(x-r,y-r*.75,r*2,r*1.5);
     if(zoom>=2)path([[x-r*.52,y],[x+r*.52,y]],edge,1.4);
    }else{
     circle(x,y,r,tint,edge,1);
     if(kind===1)circle(x,y,r*.45,edge);
     if(kind===2){
      path([[x,y-r*.5],[x,y-r*2.4],[x+r*1.3,y-r*1.9],[x,y-r*1.5]],edge,2.5);
      path([[x,y-r*.5],[x,y-r*2.4],[x+r*1.3,y-r*1.9],[x,y-r*1.5]],tint,1.25);
     }
    }
    const air=scene.tuskCreeps?.find(m=>m.handle===creep.handle);
    if(air){
     circle(x,y,r+3,null,color(air.key),1.4);
     if(zoom>=3&&air.key!==snow)label(air.key,[x,y],3,-1,art(air.key),air.label+' '+(air.remaining/1000).toFixed(1));
    }
    if(scene.snapStuns?.includes(creep.handle)){
     circle(x,y,r+2.5,null,'#ffda83',1.4);
     circle(x,y-r-6,2.2,'#fff2a8','#61443a',.9);
    }
    if(zoom>=3||boss&&zoom>=1.8){
     const width=boss?26:Math.round(r*2+4);
     ctx.fillStyle=edge;ctx.fillRect(x-width/2-1,y+r+1,width+2,3.5);
     ctx.fillStyle=tint;ctx.fillRect(x-width/2,y+r+2,Math.max(1,width*hp/100),1.5);
    }
   }
   for(const [x,y,r] of targets){
    circle(x,y,r,null,'#09141dc9',2.8);
    circle(x,y,r,null,'#fff',1.2);
   }
   function displacement(a,b,ink){
    if(Math.hypot(a[0]-b[0],a[1]-b[1])<1)return;
    path([a,b],'#16142f',4);arrow(a,b,ink,2.4);circle(...a,2.3,ink,'#16142f',1);
   }
   for(const z of scene.leshAuras||[]){
    const [u,v]=px(z.point),tint=color(z.key),r=z.radius*unit;
    if(r>0&&inView([u,v],r+3)){
     circle(u,v,r,tint+'10',tint+'bd',1.6,z.key===edict?[5,3]:[]);
     if(z.frozen)circle(u,v,3,tint,'#2e1b20',1);
    }
    if(!z.remaining||!inView([u,v],16))continue;
    const anchor=z.frozen?{u,v,anchorColor:tint}:points.find(p=>p.i===z.actor);
    if(!anchor)continue;
    const clock=(Math.max(100,z.remaining)/1000).toFixed(1);
    const content='<span aria-label="'+esc(title(z.key)+' · 剩余 '+clock+' 秒')+'">'+art(z.key)+'<b>'+clock+'</b></span>';
    pinAnnotation(anchor,42,18,'battleHeroMark battleStatusTimer clockTimer',content,'--mark-color:'+tint+';',false,true);
   }
   for(const z of scene.splitEarth||[]){
    const [x,y]=px(z.point),r=z.radius*unit;
    if(!inView([x,y],r+3))continue;
    if(z.warning){
     circle(x,y,r,'#86deff12','#a7f4ffce',1.6,[4,3]);
    }else{
     ctx.save();ctx.globalAlpha=clamp(1-(time-z.from)/275,0,1);
     circle(x,y,r,'#a3f5ff73','#f4ffff',2);
     for(let j=0;j<7;j++){
      const a=tau*j/7,pt=(d,b)=>[x+r*d*Math.cos(b),y+r*d*Math.sin(b)];
      path([pt(.14,a),pt(.58,a-.23),pt(.91,a)],'#eeffff',1.7);
     }
     ctx.restore();
    }
   }
   for(const beat of scene.songs||[]){
    const [x,y]=px(beat.point),r=beat.radius*unit;
    if(!inView([x,y],r+3))continue;
    ctx.save();
    ctx.globalAlpha=.68*(1-beat.phase*beat.phase);
    const front=r*(1-.78*(1-beat.phase)**2);
    beat.keys.forEach((key,i)=>{
     const [ink,dash]=songLines[key];
     circle(x,y,Math.max(0,front-3*i),null,ink,1.9,dash);
    });
    ctx.restore();
   }
   for(const m of scene.lifts||[]){
    const at=px(m.point),[x,y]=at,tint=color(lift);
    if(m.radius){
     const r=m.radius*unit;
     circle(x,y,r,'#7bff4d25',tint,1.65);
     circle(x,y,r*(.35+.65*m.phase),null,'#dfffcba0',1);
    }
    if(m.origin)displacement(px(m.origin),at,tint);
    if(m.aim){
     const [u,v]=px(m.aim),length=Math.hypot(u-x,v-y),ratio=Math.min(1,54/length);
     if(length>5)arrow(at,[x+(u-x)*ratio,y+(v-y)*ratio],tint,2,true);
    }
    if(m.remaining&&inView(at,10)){
     circle(x,y,7,'#99ff5026',tint,1.5);
     const mark='<span>'+art(lift)+'<b>升空 '+(Math.max(100,m.remaining)/1000).toFixed(1)+'</b></span>';
     pinAnnotation({u:x,v:y,anchorColor:tint},66,18,'battleHeroMark battleStatusTimer',mark,'--mark-color:'+tint+';',true,true);
    }
   }
   if(scene.fadeBolts?.length){
    const anchors=new Map(),tint=color(bolt);
    // Follow the same visual separation as the hero pins. A neutral
    // killed by a bolt may already be gone, or hidden under a portrait.
    function endpoint(handle,slot,wild,point){
     const at=px(point);
     if(slot>=0){
      const pin=points.find(p=>p.i===slot&&Math.hypot(p.x-at[0],p.y-at[1])<size);
      return pin?[pin.u,pin.v]:at;
     }
     if(anchors.has(handle))return anchors.get(handle);
     let [x,y]=at;
     if(inView(at,8)&&!free(x-7,y-7,14,14)){
      search:for(let r=14;r<=42;r+=7)for(let i=0;i<12;i++){
       const u=x+r*Math.cos(i*tau/12),v=y+r*Math.sin(i*tau/12);
       if(free(u-7,v-7,14,14)){x=u;y=v;break search}
      }
      path([at,[x,y]],tint+'a0',1,[2,2]);
     }
     reserve(x-7,y-7,14,14);
     anchors.set(handle,[x,y]);
     if(wild)path([[x,y-5],[x+5,y],[x,y+5],[x-5,y],[x,y-5]],'#ffca60',2);
     return [x,y];
    }
    for(const hop of scene.fadeBolts){
     ctx.save();ctx.globalAlpha=Math.min(1,(1-hop.phase)*2);
     const a=endpoint(hop.source,hop.sourceSlot,hop.sourceWild,hop.origin);
     const b=endpoint(hop.target,hop.targetSlot,hop.targetWild,hop.dest);
     const radius=hop.targetSlot>=0?size/2+2:7;
     // Touching portraits would cover the complete segment. Bend
     // the pulse through the nearest clear shoulder of the two pins.
     const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;
     const mid=shift=>[(a[0]+b[0])/2-shift*dy/d,(a[1]+b[1])/2+shift*dx/d];
     const via=[0,size,-size,size*1.5,-size*1.5].map(mid).find(q=>inView(q)&&
      points.every(p=>Math.hypot(p.u-q[0],p.v-q[1])>size*.75))??mid(0);
     guides.push({a,b:via,r:4},{a:via,b,r:radius});
     const line=[a,via,b];
     path(line,'#0a2114dc',4.6);
     path(line,tint,2.5);
     path(line,'#eeffd2',.85);
     const step=Math.min(2,hop.phase*6),i=step<1?0:1;
     const pulse=line[i].map((v,j)=>v+(line[i+1][j]-v)*(step-i));
     circle(...pulse,3,'#eaffba',tint,1.5);
     circle(...b,radius,null,tint,1.6);
     ctx.restore();
    }
   }
   for(const z of scene.iceRings||[]){
    const [x,y]=px(z.point),r=z.radius*unit;
    if(!inView([x,y],r+3))continue;
    if(z.key===curse){
     circle(x,y,r,'#942aff21','#de9affc4',1.6,[5,3]);
    }else{
     circle(x,y,r,null,'#afe3ff95',1,[3,3]);
     circle(x,y,r*(.15+.85*z.phase),null,'#defbffba',1.4);
    }
   }
   for(const m of scene.skillTimers?.values()||[]){
    if(m.key===walrusPunch||m.key===kick){
     const pin=points.find(p=>p.i===m.target);
     if(pin){
      const x=pin.u,y=pin.v-size/2-4;
      for(const dy of [0,-6]){
       const up=[[x-6,y+dy],[x,y-4+dy],[x+6,y+dy]];
       path(up,'#1a1327',4.3);
       path(up,color(m.key),2.4);
      }
     }
     continue;
    }
    if(m.key!==ice&&!(m.key===curse&&m.label==='冰冻'))continue;
    const pin=points.find(p=>p.i===m.target);
    if(!pin)continue;
    const {u,v}=pin,tint=color(m.key),r=size*.55+3;
    const vertex=(a,d)=>[u+Math.cos(a)*d,v+Math.sin(a)*d];
    const edge=Array.from({length:7},(_,j)=>vertex(j*tau/6,r));
    path(edge,'#071a35',4);
    path(edge,tint,2);
    for(let j=0;j<6;j++){
     const a=j*tau/6;
     path([vertex(a-.14,r),vertex(a,r+4),vertex(a+.14,r)],tint,1.7);
    }
   }
   for(const line of scene.curseLines||[]){
    const a=points.find(p=>p.i===line.source),b=points.find(p=>p.i===line.target);
    if(!a||!b)continue;
    const dx=b.u-a.u,dy=b.v-a.v,len=Math.hypot(dx,dy);
    if(len<1)continue;
    const offset=Math.max(0,size+20-len)*.65;
    const step=t=>[a.u+dx*t-dy*offset*Math.sin(t*Math.PI)/len,a.v+dy*t+dx*offset*Math.sin(t*Math.PI)/len];
    const curve=Array.from({length:13},(_,j)=>step(j/12));
    path(curve,'#230c33',3.8);
    path(curve,color(curse),1.8);
    arrow(step(.43),step(Math.max(.58,1-(size/2+6)/len)), '#ffedff',2);
   }
   const unitGroups=new Set(),rainCenters=new Map();
   for(const rule of BattleIndex.heroRules)rule.draw({
    scene,points,ctx,path,circle,px,unit,size,pinAnnotation,art,label,clamp,inView,
    arrow,band,place,reserve,zoom,time,free,w,h,drawHookHead,drawChain
   });
   for(const z of scene.areas){
    if(z.marciImpact||z.key==='enigma_midnight_pulse'&&z.remaining!=null)continue;
    if(z.luna||z.mars)continue;
    if(z.key===breath||z.key===icePath||z.key===pyre){
     if(z.front)drawJakiro(z);
     continue;
    }
    // The second anchor is already drawn on the primary trap.
    if(z.thread&&z.secondary)continue;
    const k=z.key,[x,y]=px(z.point),r=z.radius*unit,tint=z.stolen&&(k===torrent||k===ship)?'#bdfb79':color(k);
    if(k==='axe_berserkers_call'&&z.axeCount!=null){
     if(!inView([x,y],r))continue;
     const a=Math.round(255*clamp(1-z.phase,0,1)).toString(16).padStart(2,'0');
     circle(x,y,r,'#ff8e5120','#ffb47c'+a,2.2);
     circle(x,y,r*(.72+.28*z.phase),null,'#ffcb9d'+a,1.2,[4,3]);
     continue;
    }
    if(k===wolves&&z.unit){
     if(!inView([x,y]))continue;
     const d=Math.round(clamp(size*.65,14,22)),ink=z.team===2?'#78edaa':'#ff9288';
     const cls='spiritBearPortrait wolfPortrait'+(z.invisible?' concealed':'');
     const hp=z.hp==null?'':'<i style="--hp:'+z.hp+'%"></i>';
     const mark='<span aria-label="精灵狼'+(z.invisible?' · 隐身':'')+
      (hp?' · 生命 '+z.hp+'%':'')+'">'+art(wolves)+hp+'</span>';
     const style='--team:'+ink+';';
     if(free(x-d/2,y-d/2-6,d,d+6)){
      reserve(x-d/2,y-d/2-6,d,d+6);
      place(cls,x-d/2,y-d/2-6,mark,'width:'+d+'px;height:'+(d+6)+'px;'+style);
     }else{
      circle(x,y,2.4,ink,'#10181e',1);
      pinAnnotation({u:x,v:y,anchorColor:ink},d,d+6,cls,mark,style,false,true);
     }
     continue;
    }
    if(k===frog&&r>0){
     circle(x,y,r,z.stomping?'#a9ff9b42':'#73ebbe0e',z.stomping?'#d9ffae':'#84d9b4bc',1.6,z.warning?[5,4]:[]);
     if(z.stomping)circle(x,y,r*(.25+.75*z.phase/.22),null,'#efffb5be',2.3);
     label(k,[x,y],3,1.85,art(k),zoom>=2?title(k):'','#b3ffbe',z.cast);
     continue;
    }
    if(k===xMark){
     const pos=z.dest&&px(z.dest),distance=pos&&Math.hypot(pos[0]-x,pos[1]-y);
     if(distance>size*.6+9){
      path([[x,y],pos],'#220808bb',3.6);
      path([[x,y],pos],tint,1.9,[4,3]);
     }
     // Keep the ends of the X outside a portrait still on its mark.
     const extent=distance!=null&&distance<size*.6?size*.46:6;
     for(const sign of [-1,1]){
      const bar=[[x-extent,y-extent*sign],[x+extent,y+extent*sign]];
      path(bar,'#350e1a',5.4);path(bar,tint,3);
     }
     continue;
    }
    if(k===torrent){
     if(!inView([x,y],r+5))continue;
     if(r>0){
      circle(x,y,r,tint+(z.warning?'22':'50'),tint,z.warning?1.6:2.5,z.warning?[5,3]:[]);
      if(z.warning){
       for(const [dx,dy,s] of [[-.4,.12,2],[.3,.34,2.4],[.1,-.4,1.7]])
        circle(x+dx*r,y+dy*r,s,'#51d6f866','#dbffff',1.1);
      }else for(const dx of [-.58,0,.58]){
       arrow([x+r*dx,y+r*.48],[x+r*dx,y-r*(dx?.42:.72)],'#defcff',2);
      }
     }else circle(x,y,3,tint);
     const countdown=z.remaining?' '+(Math.max(100,z.remaining)/1000).toFixed(1)+'秒':'';
     label(k,[x,y],3,-.9,art(k),z.warning?'洪流'+countdown:'喷发',tint,z.cast);
     continue;
    }
    if(k===ship&&z.impact){
     circle(x,y,r,tint+'33',tint,3-z.phase);
     continue;
    }
    if(k===fissure&&z.axis){
     const b=px(z.axis),d=Math.hypot(b[0]-x,b[1]-y),width=clamp(unit*112,4,18);
     ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(b[1]-y,b[0]-x));
     path([[0,0],[d,0]],z.glow?'#ffae24':'#291a16',width+3);
     const count=Math.max(1,Math.ceil(d/width)),step=d/count;
     for(let i=0;i<count;i++){
      const a=i*step,h=width*(i%3===1?.38:.5);
      path([[a,-h*.35],[a+step*.38,-h*.46],[a+step*.85,0]],z.glow?'#fff9b8':'#f3bc6a',width*.54);
      path([[a,h*.34],[a+step*.52,h*.5],[a+step*.85,h*.2]],z.glow?'#ffcb54':'#936042',width*.44);
     }
     ctx.restore();continue;
    }
    if(k==='terrorblade_terror_wave'&&z.impact){
     const d=r*z.phase;
     circle(x,y,d,'#8a67ff22','#433886',5);
     circle(x,y,d,null,'#a4ffff',2.4);
     circle(x,y,Math.max(0,d-7),null,'#ae87ff',1.5,[6,4]);
     continue;
    }
    if(k==='terrorblade_reflection'&&z.impact){
     circle(x,y,r,'#71d2ff24','#87dbff',2,[5,3]);
     circle(x,y,r*.94,null,'#9482ff',1.3);
     continue;
    }
    if(k===fan&&z.impact){
     const d=r*z.phase;
     circle(x,y,d,'#bdf7ff17','#b6efff9c',1.4);
     for(let i=0;i<14;i++){
      const a=i*Math.PI/7,dx=Math.cos(a),dy=Math.sin(a),l=Math.min(d*.45,11);
      const tip=[x+d*dx,y+d*dy],base=[x+(d-l)*dx,y+(d-l)*dy];
      path([base,tip,[base[0]-dy*l*.3,base[1]+dx*l*.3]],'#d1fcff',1.7);
     }
     continue;
    }
    if((k===shock||k===echo)&&z.impact){
     const slam=k===echo;
     if(z.phase<1){
      circle(x,y,r,slam?'#ff812522':'#ffdf6644',slam?'#ff9856':'#ffef9e',1.8,slam?[]:[4,3]);
      circle(x,y,r*(.15+.85*z.phase),null,slam?'#ff762d':'#fff5a3',3);
     }
     if(slam&&z.count)label(k,[x,y],0,-1,'','回音击命中 '+z.count+' 人','#ffc479',z.cast);
     continue;
    }
    if(k===iceShards&&z.stones){
     const line=z.stones.map(px),d=clamp(unit*40,1.35,6.5);
     if(!line.some(p=>inView(p,10)))continue;
     path(line,'#092541',d*1.6+3);
     path(line,'#71cdff',d*1.6);
     path(line,'#dcfbff',1.2);
     for(const [u,v] of line){
      const gem=[[u-d,v],[u,v-d*1.6],[u+d,v],[u,v+d],[u-d,v]];
      path(gem,'#0b4966',1.8);
      ctx.fillStyle='#b3f4ff';ctx.fill();
      path([[u-d,v],[u,v-d*1.6],[u,v+d]],'#fff',1.1);
      reserve(u-d-1,v-d*1.6-1,d*2+2,d*2.6+2);
     }
     label(k,line[3],2,-1.3,art(k),'冰墙 '+(Math.max(100,z.remaining)/1000).toFixed(1)+'秒',tint,z.cast);
     continue;
    }
    if(k===ignis&&z.pips){
     if(!inView([x,y],r+6))continue;
     circle(x,y,r,z.lit?'#74eaff2e':'#376caa12',z.lit?'#aefbff':'#93c4ea88',z.lit?2:1.2,z.lit?[]:[4,4]);
     if(z.lit){
      circle(x,y,r-3>0?r-3:r,null,'#4cdcff99',2.5);
      circle(x,y,14,'#74eeff35');
     }
     circle(x,y,7,z.lit?'#abfaff':'#445c85','#b8e1ff',1.6);
     circle(x,y,3,z.lit?'#fff':'#96b4ce');
     ctx.fillStyle='#0b1929';ctx.fillRect(x-17,y-16,34,6);
     for(let i=0;i<8;i++){
      ctx.fillStyle=i<z.pips?'#a3ffc1':'#3a4964';
      ctx.fillRect(x-15.5+i*4,y-15,3,4);
     }
     reserve(x-17,y-16,34,26);
     continue;
    }
    if((k===blind||k===inner||k===kick)&&z.impact){
     circle(x,y,r,tint+'26',tint,1.8);
     circle(x,y,r*(.6+z.phase*.4),null,tint+'ae',1.1);
     continue;
    }
    if((k===cookie||k===spit||k===kisses)&&r>0){
     if(!inView([x,y],r+6))continue;
     ctx.save();
     if(!z.impact){
      circle(x,y,r,'#e746223c','#ff7548b0',1.5);
      const remaining=clamp(1-z.phase*1000/z.normal,0,1);
      ctx.beginPath();ctx.arc(x,y,r,-tau/4,tau*(remaining-.25));
      ctx.strokeStyle='#ffcd77';ctx.lineWidth=1.6;ctx.stroke();
      circle(x,y,2.8,'#ffac47','#ac3c20',1);
     }
     const burst=z.impact?z.phase:z.phase/.3;
     if(burst<1){
      ctx.globalAlpha=(1-burst)*.95;
      circle(x,y,r,z.impact?'#ffce6848':'#ff6a3666',z.impact?'#ffdf89':'#ff924b',2.2);
      circle(x,y,r*(.38+.62*burst),null,'#fff2cb',1.6);
     }
     ctx.restore();
     continue;
    }
    if(k===cgCogs||k===cgHook&&(!z.impact||z.latch)){
     if(!inView([x,y],20))continue;
     if(z.latch){
      const pin=points.find(p=>p.i===z.target),tip=pin?[pin.u,pin.v]:[x,y];
      const ink=z.ally?'#67ffc1':z.owner?tint:'#c4cbd3';
      const text=!z.owner?'钩空':z.target>=0?(z.ally?'友军 · ':'钩中 ')+name(data.heroNames[z.target]):
       /neutral/.test(z.unitKey)?'钩中野怪':/creep/.test(z.unitKey)?'钩中小兵':'钩中单位';
      circle(...tip,pin?size/2+4:8,null,ink,2.1);
      if(zoom>=1.8)label(k,tip,3,-.7,art(k),text,ink,z.cast);
      continue;
     }
     if(z.trail)path([px(z.trail),[x,y]],tint,2.8);
     if(!z.unit){
      circle(x,y,6,null,tint,1.6);
      if(zoom>=3)circle(x,y-8,2,tint);
      continue;
     }
     const d=clamp(unit*54,2.8,8),ink=z.charged===false?'#97a1aa':z.charged?(z.enhanced?'#ff9a4e':tint):'#d2d8e5';
     circle(x,y,d+1,'#101b24',ink,1.3);
     if(d>=4)for(let i=0;i<8;i++){
      const u=Math.cos(i*tau/8),v=Math.sin(i*tau/8);
      path([[x+u*d,y+v*d],[x+u*(d+2),y+v*(d+2)]],ink,2);
     }
     if(z.charged)circle(x,y,d*.58,'#fff474');
     else if(z.charged===false)path([[x-d*.6,y+d*.6],[x+d*.6,y-d*.6]],ink,1.6);
     continue;
    }
    if(k===cgFlare){
     if(!inView([x,y],r+5))continue;
     const ink=z.normal>6000?'#ff9c4f':tint;
     circle(x,y,r,ink+'1c',ink,1.6,[6,3]);
     if(z.phase<.4)circle(x,y,r*(.25+1.8*z.phase),ink+'48','#fff0ad',2);
     circle(x,y,3,'#fffad5',ink,1.7);
     if(zoom>=2)label(k,[x,y],5,.85,art(k),(Math.max(100,z.normal-time+z.from)/1000).toFixed(1)+'秒',ink);
     continue;
    }
    if(k===firefly&&z.trails)continue;
    if(k===chakram&&r>0){
     saw([x,y],r);
     if(zoom>=2)label(k,[x,y],4,-1,art(k),title(k),tint,z.cast);
     continue;
    }
    if((k===cinder||k===clap)&&z.impact&&r>0){
     ctx.save();ctx.globalAlpha=1-z.phase*z.phase;
     circle(x,y,r,tint+'26','#162330c0',3.4);
     circle(x,y,r,null,tint,1.8);
     if(k===clap)circle(x,y,r*(.2+.8*z.phase),null,'#fff5ad',1.4);
     else for(let j=0;j<8;j++){
      const a=tau*j/8,reach=r*(.36+.6*z.phase);
      circle(x+Math.cos(a)*reach,y+Math.sin(a)*reach,1.5,tint);
     }
     ctx.restore();
     continue;
    }
    if((k===napalm||k===flame)&&z.impact&&r>0){
     ctx.save();ctx.globalAlpha=1-z.phase*z.phase;
     circle(x,y,r,tint+(k===flame?'4b':'26'),tint,1.8);
     if(k===flame)circle(x,y,r*(.32+.68*z.phase),null,'#ffe499',1.3);
     else circle(x,y,2.5,tint);
     ctx.restore();
     continue;
    }
    if((k===esMag||k===esPetrify)&&z.impact&&r>0){
     if(!inView([x,y],r+6))continue;
     const ph=clamp(z.phase,0,1);
     ctx.save();ctx.globalAlpha=1-ph*.90;
     if(k===esMag){
      const spread=!!z.secondary,edge=spread?'#4fffe0':'#6bff9e';
      circle(x,y,r,spread?'#4fffe01c':'#6bff9e28',edge,spread?1.75:2.1,spread?[6,4]:[]);
      circle(x,y,r*(.35+.65*ph),null,'#d9fff0',1.25);
      if(spread)circle(x,y,4.5,'#a8ffdf','#0c241d',1.3);
     }else{
      circle(x,y,r,'#8ef7d234','#b9ffe6',2.1);
      circle(x,y,r*(.30+.70*ph),null,'#ecfff7',1.4);
      circle(x,y,5,'#d9fff0','#1b3b32',1.3);
     }
     ctx.restore();
     continue;
    }
    if(z.orbit&&k==='wisp_spirits'){
     if(inView([x,y],r+4))circle(x,y,r,null,'#9fe6ff86',1.35);
     continue;
    }
    if(z.wheel||z.spotlight){
     if(!inView([x,y],r+5))continue;
     if(r>0)circle(x,y,r,tint+(z.wheel?'17':'0c'),tint+(z.wheel?'cb':'90'),1.45,z.spotlight?[4,4]:[]);
     if(z.wheel){
      circle(x,y,5,'#30201b',tint,1.45);
      circle(x,y,2,tint);
     }
     if(z.remaining>0)label(k,[x,y],4,-.85,art(k),(z.wheel?'爆炸':'聚光灯')+' · '+(z.remaining/1000).toFixed(1)+'秒',tint,z.cast);
     continue;
    }
    if(k===tricks){
     circle(x,y,r,'#8b56f52b','#331451',3.8);
     circle(x,y,r,null,tint,1.8);
     if(r>14)for(let j=0;j<8;j++){
      const a=j*tau/8;
      const pt=(radius,angle)=>[x+Math.cos(angle)*radius,y+Math.sin(angle)*radius];
      path([pt(r-6,a-.09),pt(r,a),pt(r-3,a+.09)],'#ffdefc',1.6);
     }
     continue;
    }
    if(k===strikeArray){
     if(z.warning){
      circle(x,y,r,'#ff83121e','#51220c',3.6,[5,3]);
      circle(x,y,r,null,tint,1.9,[5,3]);
     }else{
      ctx.save();ctx.globalAlpha=1-z.phase*z.phase;
      circle(x,y,r,'#ff5b1777','#ff792a',3);
      circle(x,y,r*(.6+.4*z.phase),'#ffe58249','#fff9b4',2.1);
      ctx.restore();
     }
     continue;
    }
    if(k===smoke){
     circle(x,y,r,'#b37ee223',tint,1.5,[3,4]);
     const text=z.remaining>0?(Math.max(100,z.remaining)/1000).toFixed(1)+'秒':'';
     const caption=zoom>=2.1?title(k)+' '+text:text;
     if(caption)label(k,[x+.7*r,y-.7*r],4,-.7,'',caption,tint,z.cast);
     continue;
    }
    if(k===plasma){
     if(r<1)continue;
     const ink=z.returning?'#b6a4ff':tint,sign=z.returning?-1:1;
     circle(x,y,r,null,'#091830cc',4);
     circle(x,y,r,null,ink,2.5);
     circle(x,y,r,null,'#efffff',1,[5,7]);
     // The chevrons distinguish outgoing and returning fronts even paused.
     if(r>22)for(let i=0;i<8;i++){
      const a=i*tau/8,u=Math.cos(a),v=Math.sin(a);
      const p=(d,e)=>[x+(r+d*sign)*u-e*v,y+(r+d*sign)*v+e*u];
      path([p(-3,-3),p(2,0),p(-3,3)],'#efffff',1.5);
     }
     continue;
    }
    if(k===tideRavage&&z.ravage&&r>0){
     if(!inView([x,y],r+6))continue;
     const dt=Math.max(0,z.phase);
     const outerW=Math.min(z.radius,250+725*dt),innerW=Math.max(0,Math.min(z.radius,725*dt));
     const outerR=outerW*unit,innerR=innerW*unit;
     const fade=clamp((z.radius-innerW)/250,0,1);
     ctx.save();
     ctx.globalAlpha=fade;
     circle(x,y,r,null,tint+'4c',1.1,[5,5]);
     if(outerR>1){
      ctx.beginPath();
      ctx.arc(x,y,outerR,0,tau);
      if(innerR>1)ctx.arc(x,y,innerR,0,tau,true);
      const grad=ctx.createRadialGradient(x,y,innerR,x,y,Math.max(outerR,innerR+1));
      grad.addColorStop(0,'#17a89c18');
      grad.addColorStop(.62,'#3be3d445');
      grad.addColorStop(1,'#96fff47c');
      ctx.fillStyle=grad;
      ctx.fill('evenodd');
      circle(x,y,outerR,null,'#90fff4',2.4);
      if(innerR>2)circle(x,y,innerR,null,'#33c7ba99',1.2);
     }
     circle(x,y,3.2,'#0c272c','#7efaf0',1.4);
     ctx.restore();
     continue;
    }
    if((k===dkGround||k===dkTail)&&r>0){
     if(!inView([x,y],r+5))continue;
     const impact=k===dkTail,ink=impact?'#ffe4a6':'#ff955e';
     ctx.save();
     if(impact)ctx.globalAlpha=1-clamp(z.phase,0,1)*.88;
     circle(x,y,Math.max(impact?3:0,r),ink+(impact?'3d':'18'),ink,impact?2.2:1.5,impact?undefined:[5,3]);
     if(!impact&&r>12)circle(x,y,r*.95,null,'#ffbc8b61',1,[2,5]);
     ctx.restore();
     if(z.remaining>0)label(k,[x,y],4,-.85,art(k),(z.remaining/1000).toFixed(1)+'秒',ink,z.cast);
     continue;
    }
    if((k===alchAcid||k===alchMix||k===alchThrow)&&r>0){
     if(!inView([x,y],r+4))continue;
     const ink=z.self?'#ff975a':k===alchAcid?'#aff388':'#f4db79';
     ctx.save();
     if(z.impact)ctx.globalAlpha=1-clamp(z.phase,0,1)*.92;
     circle(x,y,r,ink+(z.impact?'42':'14'),ink,z.impact?2.2:1.3,z.impact?undefined:[5,3]);
     if(z.impact)circle(x,y,r*(.55+.45*clamp(z.phase,0,1)),null,ink,1.2);
     ctx.restore();
     if(k===alchAcid&&z.remaining>0)label(k,[x,y],4,-.85,art(k),(z.remaining/1000).toFixed(1)+'秒',ink,z.cast);
     continue;
    }
    if((k===nightFear||k===nightVoid||k===stomp||k===tideAnchor)&&r>0){
     if(!inView([x,y],r+4))continue;
     ctx.save();
     if(z.impact)ctx.globalAlpha=1-clamp(z.phase,0,1)*.90;
     circle(x,y,r,tint+(z.impact?(k===stomp?'42':k===tideAnchor?'34':'32'):'16'),tint,z.impact?2:1.35,k===stomp&&!z.impact?[5,3]:undefined);
     if(k===stomp&&z.impact)circle(x,y,r*(.55+.45*clamp(z.phase,0,1)),null,'#ffe2ad',1.2);
     if(k===tideAnchor&&z.impact)circle(x,y,r*(.45+.55*clamp(z.phase,0,1)),null,'#d4fff2',1.25);
     ctx.restore();
     continue;
    }
    if(k===callDown&&r>0){
     if(!inView([x,y],r+4))continue;
     ctx.save();
     if(z.warning){
      circle(x,y,r,'#ffab5315','#ffbf77',1.35,[5,4]);
      if(r>14)circle(x,y,2,'#ffcf85');
     }else{
      const phase=clamp(z.phase/.48,0,1);
      ctx.globalAlpha=1-phase*.94;
      circle(x,y,r,'#ff95484e','#ffd294',2);
      circle(x,y,r*(.40+.60*phase),null,'#ffe9bf',1.3);
     }
     ctx.restore();
     continue;
    }
    if(k==='medusa_gorgon_grasp'&&r>0){
     if(!inView([x,y],r+4))continue;
     ctx.save();
     if(!z.warning)ctx.globalAlpha=Math.max(.1,1-z.phase/.42);
     circle(x,y,r,z.warning?'#88de8313':'#aeea8755','#bbea7d',z.warning?1.25:2,z.warning?[4,4]:[]);
     ctx.restore();
     continue;
    }
    if(k==='invoker_chaos_meteor'&&r>0){
     if(!inView([x,y],r+4))continue;
     ctx.save();
     ctx.globalAlpha=z.impact?1-z.phase*.85:1;
     circle(x,y,r,tint+(z.impact?'4a':'13'),tint,z.impact?2:1.4,z.warning?[4,4]:[]);
     if(z.impact)circle(x,y,r*Math.max(.1,z.phase),null,'#ffe4a3',1.25);
     ctx.restore();
     continue;
    }
    if(k===gaze){
     if(inView([x,y],r+2))circle(x,y,r,'#e2cfa219','#e2cfa2b0',1.3);
     continue;
    }
    if(k===trollAxes){
     circle(x,y,r,'#ffd59318','#ffd593',1.5);
     continue;
    }
    if(k===gale&&r>0){
     if(!inView([x,y],r+4))continue;
     circle(x,y,r,tint+'1d',tint,1.7);
     if(z.axis){
      const [u,v]=px(z.axis),len=Math.hypot(u-x,v-y);
      if(len>0){
       const dx=(u-x)/len,dy=(v-y)/len,span=.38*r;
       for(const lane of [-.47,0,.47]){
        const offset=(lane===0?.1:-.12)*r,cx=x-lane*r*dy+offset*dx,cy=y+lane*r*dx+offset*dy;
        const start=[cx-span*dx,cy-span*dy],end=[cx+span*dx,cy+span*dy];
        arrow(start,end,'#0d353f',3.4);arrow(start,end,'#b1ffeb',2);
       }
      }
     }
     if(zoom>=2.1)label(k,[x+r*.71,y+r*.64],4,.7,art(k),'狂风之力',tint,z.cast);
     continue;
    }
    if(z.axis){
     const end=px(z.axis);
     if(k===finger||k===laguna){
      if(!inView([x,y],r+16)&&!inView(end,r+16))continue;
      const beam=z.reflected&&k===finger?'#ff86a4':tint;
      if(!z.secondary&&r>0)circle(...end,r,beam+'1f',beam,1.4,[5,3]);
      ctx.save();
      if(z.secondary){
       path([[x,y],end],'#420d1c99',3.8);
       path([[x,y],end],'#ff88a6',1.6,[5,2]);
       circle(...end,2.8,'#ffe3eb',beam,1.1);
      }else{
       ctx.shadowBlur=8;ctx.shadowColor=beam;
       path([[x,y],end],beam+'55',6.2);
       arrow([x,y],end,beam,2.4);
       path([[x,y],end],'#ffe4ec',1.1);
       circle(...end,3.4,'#fff0f4',beam,1.3);
       if(zoom>=2)label(k,z.reflected?[(x+end[0])/2,(y+end[1])/2]:end,4,-.65,art(k),
        z.reflected?'反弹 · '+title(k):title(k),beam,z.reflected?null:z.cast);
      }
      ctx.restore();
      continue;
     }
     if(z.impact){
      // The staff lands in one instant. Keep the two endpoints fixed
      // while the impact fades, even if the caster jumps away.
      ctx.save();ctx.globalAlpha=1-z.phase*z.phase;
      if(r>0){
       const normal=Math.atan2(end[1]-y,end[0]-x)+Math.PI/2;
       ctx.beginPath();
       ctx.arc(x,y,r,normal,normal+Math.PI);
       ctx.arc(...end,r,normal-Math.PI,normal);
       ctx.closePath();ctx.fillStyle=tint+'39';ctx.fill();
       ctx.strokeStyle=tint+'c9';ctx.lineWidth=1.25;ctx.stroke();
      }
      path([[x,y],end],'#512414',4.5);
      path([[x,y],end],tint,2.5);
      circle(...end,3.2,'#fff0b6','#b76622',1.2);
      ctx.restore();
      continue;
     }
     if(z.thread){
      const ink='#bcf9ca';
      path([[x,y],end],'#101c24',3.5);
      path([[x,y],end],ink,1.8,z.warning?[4,4]:[]);
      for(const [u,v] of [[x,y],end])circle(u,v,3,'#182b25',ink,1.4);
      if(zoom>=2.1)label(k,[(x+end[0])/2,(y+end[1])/2],5,-.65,art(k),z.warning?'预警':title(k),ink,z.warning?null:z.cast);
      continue;
     }
     if(r>0)band([x,y],end,r,r,z.shape===2?'#a0e8ff':tint,z.shape===2,z.warning,z.formation);
     else path([[x,y],end],'#ccacff',2.5);
     if(zoom>=2.1)label(k,end,5,-.65,art(k),title(k),tint,z.cast);
     continue;
    }
    if(!inView([x,y],r+3))continue;
    if(k===spring&&monkeyBasics(z.actor,z.cast)){
     if(z.warning||r<=0)continue;
     // The jump has landed. Contrast the boundary against the terrain
     // without adding a second cast caption or a fake airborne arc.
     ctx.save();
     ctx.globalAlpha=z.impact?1-z.phase*z.phase:1;
     circle(x,y,r,null,'#162019',3.1);
     circle(x,y,r,tint+'17',tint,1.5);
     ctx.restore();
     continue;
    }
    if(z.impact){
     ctx.save();ctx.globalAlpha=1-z.phase*z.phase;
     if(k===cgHook){
      circle(x,y,r,tint+'3b',tint,2.25);
      ctx.restore();continue;
     }
     if(k===hook){
      const ink=z.ally?'#74ffb8':z.catchUnit==='dota_item_rune'?'#ffd866':z.target>=0?tint:'#f5be78';
      const br=6+z.phase*13;
      circle(x,y,br,ink+'28',ink,1.8);
      circle(x,y,4.5,'#140d0e',ink,1.4);
      path([[x-5,y-5],[x+5,y+5]],'#fff2e4',1.5);
      path([[x-5,y+5],[x+5,y-5]],'#fff2e4',1.5);
      ctx.restore();
      if(zoom>=1.8&&!scene.flights.some(f=>f.key===hook&&f.retract&&f.cast===z.cast)&&
         !scene.connections.some(c=>c.key===hook&&c.cast===z.cast))
       label(k,[x,y],4,-.75,art(k),hookUnitLabel(z.catchUnit,z.ally,z.target),ink,z.cast);
      continue;
     }
     if(r>0){
      circle(x,y,r,tint+'36',tint,1.8,k===avalanche?[7,2]:[]);
      circle(x,y,r*(.45+.55*z.phase),null,tint,1.2);
      if(k===nova&&r>18)for(let j=0;j<12;j++){
       const a=j*tau/12,u=Math.cos(a),v=Math.sin(a);
       path([[x+(r-4)*u,y+(r-4)*v],[x+r*u,y+r*v]],tint,1.4);
      }
     }else{
      path([[x-4,y],[x+4,y]],tint,2);path([[x,y-4],[x,y+4]],tint,2);
     }
     ctx.restore();
     if(zoom>=2.1&&k!==manaVoid)label(k,[x,y],5,-.6,art(k),title(k),tint,z.cast);
     continue;
    }
    if(z.replica){
     circle(x,y,7,'#1f2633','#ffda8a',1.7);
     if(!scene.casts.some(c=>c.cast===z.cast))label(k,[x,y],2,1.95,art(k),zoom>=2?z.bearer+' · '+title(k):'');
     continue;
    }
    if(z.unit){
     const observer=z.unitKey==='npc_dota_observer_wards',sentry=z.unitKey==='npc_dota_sentry_wards';
     if(observer||sentry){
      const ink=sentry?'#78dcff':'#ffd873',icon=sentry?'item_ward_sentry':'item_ward_observer';
      circle(x,y,5.2,'#111e29',ink,1.2);
      if(sentry)path([[x,y-3],[x+3,y],[x,y+3],[x-3,y],[x,y-3]],ink,1.4);
      else circle(x,y,2.4,ink);
      if(zoom>=2.1)label(icon,[x,y],8,-.6,art(icon),sentry?'岗哨守卫':'侦察守卫',ink);
      continue;
     }
     if(k===esStone){
      if(!inView([x,y],14))continue;
      const sr=clamp(unit*48,5.4,8.6),mag=!!z.magnetized;
      if(mag)circle(x,y,sr+3.2,'#6bff9e28','#6bff9ed8',1.5);
      const pts=[[x,y-sr],[x+sr*.86,y-sr*.42],[x+sr*.72,y+sr*.76],[x-sr*.18,y+sr],[x-sr*.86,y+sr*.46],[x-sr*.72,y-sr*.58]];
      ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);ctx.closePath();
      ctx.fillStyle=mag?'#267c5c':'#2e5c4e';ctx.fill();
      ctx.lineWidth=1.5;ctx.strokeStyle='#0a1714';ctx.stroke();
      ctx.beginPath();ctx.moveTo(...pts[0]);ctx.lineTo(...pts[1]);ctx.lineTo(x+sr*.1,y+sr*.08);ctx.lineTo(...pts[5]);ctx.closePath();
      ctx.fillStyle=mag?'#8dffcc':'#7de0b7';ctx.fill();
      path([[x,y-sr],[x+sr*.1,y+sr*.08],[x-sr*.18,y+sr]],'#0e241d',.9);
      path([pts[5],[x+sr*.1,y+sr*.08],pts[2]],mag?'#d9fff0':'#b3f5d9',.85);
      continue;
     }
     if(k==='shadow_shaman_mass_serpent_ward'||k==='shadow_shaman_urnaconda'){
      const big=k==='shadow_shaman_urnaconda',rr=big?8:4.6,ink=big?'#d0fd99':'#a8dc78';
      circle(x,y,rr,'#183019',ink,big?2:1.35);
      path([[x-rr*.58,y+rr*.48],[x,y-rr*.55],[x+rr*.58,y+rr*.48]],ink,1.45);
      if(zoom>=2.5&&inView([x,y],12)&&!unitGroups.has(z.cast)){
       unitGroups.add(z.cast);label(k,[x,y],8,-.6,art(k),big?'巨蛇守卫':'群蛇守卫',ink);
      }
      continue;
     }
     if(r>0)circle(x,y,r,null,tint,1.1,[4,4]);
     circle(x,y,4,'#111e29',tint,1.3);
     path([[x-2,y],[x+2,y]],tint);path([[x,y-2],[x,y+2]],tint);
     if(zoom>=2.5&&z.unitKey&&inView([x,y],8)&&!unitGroups.has(z.cast)){
      // Keep at most one secondary caption for a group such as ten wards.
      unitGroups.add(z.cast);
      label(k,[x,y],8,-.6,art(k),title(k));
     }
     continue;
    }
    if(k===shrapnel&&z.remaining>0){
     // Consecutive charges can use the exact same centre. Give each
     // boundary a distinct label anchor, even at the minimum zoom.
     const token=Math.round(x/20)+':'+Math.round(y/20),n=rainCenters.get(token)||0;
     rainCenters.set(token,n+1);
     const a=-.75+n*2.4,edge=Math.max(6,r);
     const tag=zoom>=2?(z.warning?'预警 ':'弹雨 '):z.warning?'! ':'';
     label(k,[clamp(x+edge*Math.cos(a),0,w),clamp(y+edge*Math.sin(a),0,h)],2,a,'',
      tag+(Math.max(100,z.remaining)/1000).toFixed(1)+'秒',tint,z.cast);
    }
    if(!z.radius){
     circle(x,y,4,tint+'88',tint,1.2);
     if(k!==shrapnel&&zoom>=2.1)label(k,[x,y],5,-.6,art(k),z.warning?'预警':title(k),tint,z.warning?null:z.cast);
     continue;
    }
    if(k===chrono||k===hole){
     const g=ctx.createRadialGradient(x,y,0,x,y,r);
     g.addColorStop(0,k===hole?'#030012ef':'#623ee899');g.addColorStop(.8,'#8050e883');g.addColorStop(1,'#b685ffbd');
     ctx.save();ctx.shadowBlur=12;ctx.shadowColor='#b182ff';
     circle(x,y,r,null,'#e0bdff',2.6);
     ctx.shadowBlur=0;circle(x,y,r,g,'#f3dfff',1.8);
     ctx.restore();
     if(r>12){
      circle(x,y,r-4,null,'#d0adff',1);circle(x,y,r+4,null,'#b283ff99',.9);
      for(let j=0;j<60;j++){
       const a=tau*j/60,c=Math.cos(a),s=Math.sin(a),d=r-(j%5?4:7);
       path([[x+r*c,y+r*s],[x+d*c,y+d*s]],j%5?'#ddbaff9e':'#ffecff',j%5?.7:1.4);
      }
      if(k===hole){
       for(let j=0;j<4;j++){
        const curve=[];
        for(let i=0;i<50;i++){
         const a=tau*(j/4+z.phase*.29+i/56);
         curve.push([x+r*i/58*Math.sin(a),y+r*i/58*Math.cos(a)]);
        }
        path(curve,'#bc89ffbb',1.4);
       }
      }else for(let j=1;j<=27;j++){
       const a=j*2.4+z.phase*.12,l=r*.8*Math.sqrt(j/27);
       const cx=x+l*Math.sin(a),cy=y+l*Math.cos(a);
       circle(cx,cy,.5+Math.sin(4*z.phase+j)*.33,'#ffffffd9');
       if(j%6===0){
        path([[cx-2,cy],[cx+2,cy]],'#fff9');path([[cx,cy-2],[cx,cy+2]],'#fff9');
       }
      }
     }
    }else{
     const band=z.shape===1;
     circle(x,y,r,band?null:tint+(z.warning?'0b':'20'),tint,z.warning?1:1.4,z.warning?[2,5]:[6,4]);
     if(band&&r>4)circle(x,y,r-4,null,tint+'aa',1);
     if(k===shrapnel&&!z.warning)for(let j=0;j<18;j++){
      const a=2.4*j,l=r*.84*Math.sqrt(j/18),t=(j*.37+z.phase*1.8)%1;
      const bx=x+Math.sin(a)*l,by=y+Math.cos(a)*l;
      path([[bx+2,by-6+t*7],[bx,by+t*7]],'#ffd28d77',.9);circle(bx,by+t*7,.9,'#ffda97');
     }
     const a=k===cloud?-.62:-.55;
     if(k!==shrapnel&&zoom>=2.1&&!(k===army&&monkey(z.actor)))label(k,[x+Math.cos(a)*r*.94,y+Math.sin(a)*r*.94],4,a,'',(z.warning?'预警 · ':'')+title(k),tint,z.cast);
    }
   }
   const drainCounts=new Map();
   for(const c of scene.connections)if(c.key===drain)drainCounts.set(c.cast,(drainCounts.get(c.cast)||0)+1);
   for(const c of scene.connections){
    const hookPull=c.key===hook;
    if(hookPull&&scene.flights.some(f=>f.key===hook&&f.retract&&f.cast===c.cast))continue;
    const a=px(c.origin),b=px(c.dest),rope=c.key==='wisp_tether',siphon=c.key===drain;
    if(!inView(a,12)&&!inView(b,12))continue;
    if(c.key===leap)for(const trail of c.trails||[])if(trail.length>1){
     path(trail.map(q=>px(q)),'#451f18',4.5);
     path(trail.map(q=>px(q)),color(leap),2.4);
    }
    if(c.key===lasso||c.key===wrShackle||c.key===staticLink){
     const from=points.find(p=>p.i===c.source),to=points.find(p=>p.i===c.target);
     const start=from?[from.u,from.v]:a,end=to?[to.u,to.v]:b,tint=color(c.key);
     // Bend the rope around two touching portraits to keep it legible.
     const dx=end[0]-start[0],dy=end[1]-start[1],len=Math.hypot(dx,dy);
     const line=len>0&&len<size+10?Array.from({length:9},(_,i)=>{
      const a=i/8,b=size*.7*Math.sin(a*Math.PI)/len;
      return [start[0]+dx*a-dy*b,start[1]+dy*a+dx*b];
     }):[start,end];
     path(line,c.key===staticLink?'#162353':'#37150e',4.4);
     path(line,tint,2.7);
     path(line,'#fff3cc',1.1,[3,4]);
     if(c.key===staticLink)continue;
     const radius=c.key===wrShackle&&!to?5:size/2+2;
     circle(...end,radius,null,tint,1.8);
     if(c.key===wrShackle){
      if(!from)circle(...start,5,null,tint,1.8);
      if(c.tree){
       const [x,y]=end;
       circle(x,y,7,'#15351c',tint,1.5);
       path([[x,y-4],[x-3,y+1],[x+3,y+1],[x,y-4]],'#bdffa5',1.4);
       path([[x,y+1],[x,y+4]],'#bdffa5',1.4);
      }
     }
     guides.push({a:start,b:end,r:radius});
     continue;
    }
    if(c.redirect&&c.key===sbPocket){
     arrow(a,b,'#bfa1ff',2.4,true);circle(...a,5,null,'#c3b2ff',1.4);
     continue;
    }
    if(c.pursuit&&c.key===sbCharge)circle(...b,c.target>=0?size/2+3:6,null,'#ffd078',1.5,[3,3]);
    if(c.key===cartRide){
     // Ride endpoints are usually closer than two portraits; retain a
     // small dashed tie without displaying another label or fake aim.
     path([a,b],'#f3c382',2,[4,3]);guides.push({a,b,r:4});
     continue;
    }
    const boost=rope&&c.overcharged;
    const tint=hookPull?(c.ally?'#74ffb8':color(hook)):siphon?(c.ally?'#74ffb8':'#5cf2ff'):boost?'#e1f9ff':rope?'#71eeff':'#ffbd64';
    const r=c.target<0?clamp(unit*58,5,8):size/2+3;
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
    if(hookPull){
     if(length>1){
      drawChain(a,b,tint);
      drawHookHead(b,Math.atan2(dy,dx),tint);
     }
     circle(...b,r,null,tint,1.8);
     guides.push({a,b,r});
     if(zoom>=1.8)label(c.key,b,3,-.9,art(c.key),c.ally?'肉钩 · 救队友':'肉钩拉回',tint,c.cast);
     continue;
    }
    if(length>r+size/2){
     const point=d=>[a[0]+dx*d/length,a[1]+dy*d/length];
     const start=point(size/2),end=point(length-r);
     path([start,end],'#081529a8',3.5);
     if(siphon){
      path([start,end],tint,1.8);
      if(c.ally)arrow(start,end,tint,1.6);
      else arrow(end,start,tint,1.6);
     }else if(rope){
      if(boost)path([start,end],'#58cfff88',4.7);
      path([start,end],tint,boost?2.55:1.7);
     }
     else arrow(start,end,tint,1.5,true);
    }else if(c.key===trollTrance&&length>0.1){
     // At melee range the portrait circles can occlude the whole
     // shaft. Draw the same observed bearing on the outside of both pins.
     const anchor=[b[0]+dx*r/length,b[1]+dy*r/length];
     const tip=[anchor[0]+dx*8/length,anchor[1]+dy*8/length];
     arrow(anchor,tip,'#101a21',3);
     arrow(anchor,tip,tint,1.65);
    }
    circle(...b,r,null,tint,1.6);
    guides.push({a,b,r});
    if(c.key!==trollTrance&&(siphon||!scene.casts.some(z=>z.cast===c.cast))){
     const n=siphon?drainCounts.get(c.cast):1;
     const text=siphon?(c.ally?'法力吸取 · 传蓝':n>1?title(c.key)+' ×'+n:title(c.key)):title(c.key);
     label(c.key,a,6,-1.1,art(c.key),zoom>=2?text:'',tint,c.cast);
    }
   }
   // A short, deterministic arc. Each segment is taken from the current
   // flight, clipped to the playhead. Use the displaced pin for the halo
   // only; the start, trail and stop stay in world coordinates.
   function lightning(m,start,head){
    const ink=color(ball),pin=points.find(p=>p.i===m.actor);
    ctx.save();
    ctx.globalAlpha=1-m.fade;
    const arc=[];
    for(const point of m.trail){
     const q=px(point),prev=arc.at(-1);
     if(prev){
      const dx=q[0]-prev[0],dy=q[1]-prev[1],n=Math.hypot(dx,dy);
      if(n>5){
       const d=(arc.length%4===1?1:-1)*Math.min(3,n/4)/n;
       arc.push([prev[0]+dx*.48-dy*d,prev[1]+dy*.48+dx*d]);
      }
     }
     arc.push(q);
    }
    if(arc.length>1){
     path(arc,'#126fea97',6);path(arc,'#55bbff',3);path(arc,'#e2fbff',1.3);
    }
    if(m.elapsed<450)circle(...start,4,'#145fa3',ink,1.4);
    if(m.ended){
     circle(...head,6+m.fade*18,'#68beff30',ink,1.8);
    }else if(pin){
     const r=size/2+3,angle=time/140;
     circle(pin.u,pin.v,r+2,'#398dff54','#248fff',2.4);
     for(let j=0;j<3;j++){
      const a=angle+j*tau/3;
      const orbit=(t,d)=>[pin.u+Math.cos(t)*d,pin.v+Math.sin(t)*d];
      path([orbit(a,r),orbit(a+.42,r+4),orbit(a+.49,r),orbit(a+1.2,r+2)],'#c1f5ff',1.8);
     }
    }
    ctx.restore();
   }
   if(scene.earthWindup){
    const pin=points.find(p=>p.i===scene.earthWindup.actor);
    if(pin)channelBar(pin,scene.earthWindup);
   }
   for(const b of scene.stormBolts||[]){
    const a=px(b.origin),dest=px(b.dest);
    const mid=b.origin.map((v,i)=>(v+b.dest[i])/2);
    lightning({trail:[b.origin,mid,b.dest],fade:b.fade,elapsed:0,ended:true},a,dest);
   }
   if(scene.windup){
    const pin=points.find(p=>p.i===scene.windup.actor);
    if(pin)channelBar(pin,scene.windup);
   }
   for(const r of (scene.rifts||[]).sort((a,b)=>b.role-a.role)){
    const a=px(r.origin),b=px(r.dest),ink=['#ff9a4f','#72edff','#ffe6bc'][r.role];
    if(r.role===2)arrow(a,b,ink+'c0',1.4,true);
    else{
     arrow(a,b,'#211821',4.6);arrow(a,b,ink,2.8);
     circle(...a,3,'#1e1e23',ink,1.6);
    }
   }
   for(const r of scene.remnants||[]){
    const a=px(r.point);
    if(r.trail.length>1){path(r.trail.map(px),'#ec4d20a8',5);path(r.trail.map(px),'#ffce7b',2)}
    if(!inView(a,12))continue;
    const [x,y]=a;
    circle(x,y,10,'#3c1913ef','#ff9a44',1.7,r.death?[3,2]:[]);
    ctx.fillStyle='#ffac47';ctx.beginPath();ctx.moveTo(x-5,y+2);
    ctx.quadraticCurveTo(x-6,y-2,x+1,y-8);ctx.quadraticCurveTo(x+2,y-4,x+5,y+1);
    ctx.bezierCurveTo(x+7,y+7,x-4,y+9,x-5,y+2);ctx.fill();
    circle(x,y+3,2.6,'#fff3bb');
    const clock=Math.max(.1,r.remaining/1000).toFixed(1);
    if(zoom>=1.8)pinAnnotation({u:x,v:y},42,16,'fireClock',(r.death?'† ':'')+clock+'s','',false,true);
   }
   for(const r of scene.bursts||[]){
    const a=px(r.point),rad=r.radius*unit;
    circle(...a,rad,'#ff682424','#ffb147',1.8);
    circle(...a,rad*(time-r.at)/350,null,'#ffdd98',1.5);
   }
   if(scene.sleight&&scene.sleight.origin[0])circle(...px(scene.sleight.origin),5,'#482313','#ffb865',1.5,[2,2]);
   if(scene.strike){
    const [x,y]=px(scene.strike.point),kind=scene.strike.kind;
    // Hero / copy / lane / camp. Unknown targets keep a plain spark.
    if(kind===4)path([[x-4,y-4],[x+4,y-4],[x+4,y+4],[x-4,y+4],[x-4,y-4]],'#ffd36b',1.6);
    else if(kind===5)path([[x,y-6],[x+6,y+4],[x-6,y+4],[x,y-6]],'#ffd36b',1.6);
    else circle(x,y,kind===6?3:7,'#ff962236','#ffd36b',1.6,kind===3?[3,3]:[]);
   }
   for(const r of scene.chains||[]){
    const a=px(r.origin),b=px(r.dest);
    path([a,b],'#4a180b',5);path([a,b],'#ff7e31',3.4);path([a,b],'#fff3ab',2,[4,3]);
    circle(...b,4,'#ff6e30','#ffdc7e',1.5);
   }
   for(const m of scene.blinks||[]){
    const [x,y]=px(m.point),ink=m.key==='phantom_lancer_doppelwalk'?'#80edff':'#ff995d';
    circle(x,y,m.arrival?size*.67:10,ink+'24',ink,1.8,m.arrival?[]:[3,3]);
    if(!m.arrival)circle(x,y,3,ink);
   }
   for(const m of scene.trails||[]){
    const trail=m.trail.map(px),tint=m.key==='phantom_lancer_phantom_edge'?'#8af5ff':'#ffad53';
    if(m.handle){path(trail,'#ffe7c6c4',1.2,[3,3]);continue}
    path(trail,'#211c26',5);path(trail,tint,2.6);circle(...trail[0],2.5,tint);
   }
   for(const z of scene.seerUnits||[]){
    const [x,y]=px(z.point);
    if(!inView([x,y],22))continue;
    if(z.origin){
     displacement(px(z.origin),px(z.endPoint),'#ffbd5f');
     circle(x,y,size*.64,null,'#ffbc54',2.4,[4,3]);
    }else if(z.copy){
     const ink=data.teams[z.actor]===2?'#51edbb':'#ff847e';
     const icon='<span aria-label="'+esc(title(z.key)+' · '+name(z.copy)+'幻象')+'">'+
      Replay.minimapIcon(z.copy)+'<b>幻象</b>'+(z.stun?'<small>晕 '+z.stun+'</small>':'')+'</span>';
     const pin={u:x,v:y,anchorColor:ink},style='--team:'+ink;
     if(free(x-11,y-13,22,29)){
      place('seerCopy',x-11,y-13,icon,style);reserve(x-11,y-13,22,29);
     }else if(!pinAnnotation(pin,22,29,'seerCopy',icon,style,false,true))
      place('seerCopy',x-11,y-13,icon,style);
     circle(x,y,2.5,ink,'#321657',1.2);
    }else if(z.key===shell&&!units.some(u=>u.handle===z.handle)){
     circle(x,y,5,'#a049dd65','#d596ff',1.7);
    }
   }
   for(const m of scene.moves){
    if(m.arc)continue;
    const a=px(m.origin),b=px(m.dest),dist=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if(m.key==='vengefulspirit_nether_swap'){
     const ink=m.ally?'#76e8ad':'#ff7679',age=1-m.phase;
     ctx.save();ctx.globalAlpha=Math.max(0,age);
     if(dist>=4){
      // Each leg goes to the real endpoint. Offset each path to its
      // own left so the opposing directions can be read on overlap.
      const dx=(b[0]-a[0])/dist,dy=(b[1]-a[1])/dist,gap=Math.min(5,dist*.12);
      const start=[a[0]-dy*gap,a[1]+dx*gap],tip=[b[0]-dy*gap,b[1]+dx*gap];
      path([start,tip],'#1e1625',4.5);arrow(start,tip,ink,2.2);
     }
     circle(...b,4+(1-age)*12,ink+'25',ink,1.5);
     ctx.restore();
     continue;
    }
    if(m.key===xMark||m.key===tidal){
     if(dist<1)continue;
     const ink=color(m.key),gap=Math.min(.4,(size*.75+3)/dist);
     const tip=b.map((v,i)=>v+(a[i]-v)*gap);
     path([a,b],'#171429',4.8);
     path([a,b],ink,2.5);
     arrow(a,tip,ink,2.5);
     circle(...a,3.6,ink,'#171429',1.6);
     if(m.key===xMark)label(xMark,a,2,-1.2,art(xMark),m.manual?'手动送回':'送回',ink,m.cast);
     continue;
    }
    if(m.key===strike){
     const ink=m.relation==='ally'?'#66ff9a':m.relation==='enemy'?'#ff554f':'#e5ded0';
     if(dist>1){
      const gap=Math.min(dist*.36,size*.55)/dist;
      const tip=[b[0]+(a[0]-b[0])*gap,b[1]+(a[1]-b[1])*gap];
      path([a,tip],'#15131d',5);
      arrow(a,tip,ink,3);
      circle(...a,3.2,ink,'#15131d');
     }
     continue;
    }
    if(m.key===timber){
     const pin=points.find(q=>q.i===m.actor),anchor=pin?[pin.u,pin.v]:b;
     if(m.ended){
      const ink=m.missed?'#d0d5dc':'#ff9f86';
      label(m.key,anchor,3,-1,art(m.key),m.missed?'锯链放空':'牵引中断',ink,m.cast);
      continue;
     }
     const tip=px(m.tree),ink=color(timber);
     if(dist>3)path([a,b],ink+'a0',2,[3,2]);
     drawChain(anchor,tip,ink);
     circle(...tip,6,'#26492c','#b1fc94',1.6);
     const [x,y]=tip;
     path([[x-3,y+1],[x,y-3],[x+3,y+1],[x-3,y+1]],'#c6ffac',1.4);
     path([[x,y+1],[x,y+4]],'#c6ffac',1.4);
     if(zoom>=1.8)label(m.key,tip,4,-1,art(m.key),'挂树牵引',ink,m.cast);
     continue;
    }
    if(m.key===ball){lightning(m,a,b);continue}
    if(m.key===waveform||m.key===adaptive||m.key===vortex){
     const ink=color(m.key),wave=m.key===waveform,pin=points.find(p=>p.i===m.actor);
     const occupied=pin&&(m.key===vortex||Math.hypot(pin.u-b[0],pin.v-b[1])<=size*.6);
     if(dist>.2){
      const dx=(b[0]-a[0])/dist,dy=(b[1]-a[1])/dist;
      path([a,b],wave?'#0d748eaa':'#15374c',wave?5:3);
      const trim=occupied?size/2+3:0;
      if(dist>trim+5)arrow(a,[b[0]-dx*trim,b[1]-dy*trim],ink,wave?2.1:1.7);
      else if(occupied){
       // The real push can be smaller than a pin. Keep its world line
       // to scale and put only the directional chevron outside the pin.
       const x=pin.u+dx*(trim+6),y=pin.v+dy*(trim+6);
       const chevron=[[x-dy*4,y+dx*4],[x+dx*5,y+dy*5],[x+dy*4,y-dx*4]];
       path(chevron,'#0a1724',4);path(chevron,ink,2);
      }
      if(wave)circle(...a,3,null,ink+'c0',1.25);
     }
     if(wave&&m.ended)circle(...b,occupied?size/2+3:6,ink+'20',ink,1.7);
     continue;
    }
    if(m.rewind){
     const ink=color(m.key),age=time-m.at;
     if(Math.hypot(m.origin[0]-m.dest[0],m.origin[1]-m.dest[1])>=48&&dist>=4){
      const occupied=points.some(p=>p.i===m.actor&&Math.hypot(p.u-b[0],p.v-b[1])<=size*.6);
      const q=occupied?Math.min(size/2+3,dist*.4)/dist:0;
      const tip=[b[0]+(a[0]-b[0])*q,b[1]+(a[1]-b[1])*q];
      ctx.save();
      ctx.globalAlpha=1-.55*m.phase;
      path([a,tip],'#132c26',4);
      arrow(a,tip,ink,2.15);
      if(inView(a,9))circle(...a,4,null,ink+'b0',1.3);
      ctx.restore();
     }
     if(age<480&&inView(b,24)){
      ctx.save();
      ctx.globalAlpha=1-age/550;
      circle(...b,5+age/40,ink+'30',ink,1.6);
      ctx.restore();
     }
     if(m.ally&&age<700&&inView(b,24)){
      const pin=points.find(p=>p.i===m.actor);
      const point=pin?[pin.u,pin.v]:b;
      label(m.key,point,4,1.05,art(m.key),'',ink);
     }
     continue;
    }
    if(dist<(m.key===dismember?2.5:4))continue;
    if(m.key===cgHook&&!m.ended){
     const z=scene.areas.find(z=>z.cast===m.cast&&z.latch);
     if(z){
      const pin=points.find(p=>p.i===z.target);
      drawChain(b,pin?[pin.u,pin.v]:px(z.point),z.ally?'#67ffc1':color(m.key));
     }
    }
    if(m.key===buddies){
     // At the meeting point two overlapping portraits move apart in
     // screen space. Offset the short shaft, keeping both world anchors.
     const normal=(b[0]>=a[0]?1:-1)*size*.91/dist;
     const lift=p=>[p[0]+(b[1]-a[1])*normal,p[1]-(b[0]-a[0])*normal];
     const tail=lift(a),tip=lift(b),ink=color(m.key);
     for(const p of [a,b])path([p,lift(p)],ink,1.2,[2,2]);
     circle(...a,2.5,'#0f1a24',ink,1.5);
     if(m.ended)circle(...b,3,'#0f1a24',ink,1.5);
     arrow(tail,tip,'#07172a',4.5);
     arrow(tail,tip,ink,2.6);
     continue;
    }
    if(m.key===kick){
     const trim=points.some(p=>p.i===m.actor&&Math.hypot(p.u-b[0],p.v-b[1])<=size*.55)?Math.min(size/2+3,dist*.55):0;
     const tip=b.map((v,i)=>v+(a[i]-v)*trim/(dist||1));
     circle(...a,3,'#0f1a24',color(m.key),1.6);
     if(dist>4){arrow(a,tip,'#07172a',4.5);arrow(a,tip,color(m.key),2.6)}
     if(m.ended)circle(...b,size*.56,null,color(m.key),1.7);
     else if(m.airborne){
      circle(...b,5,'#1e2432',color(m.key),2);
      if(zoom>=3)label(kick,b,3,-1,art(kick),'飞踢 '+(Math.max(100,m.remaining)/1000).toFixed(1));
     }
     continue;
    }
    if(m.key===grenade||m.key===inner||m.key===blind||m.key===flame||m.key===cookie||m.key===spit||m.key===cgCogs||m.key===cgHook){
     const trim=points.some(p=>p.i===m.actor&&Math.hypot(p.u-b[0],p.v-b[1])<=size*.55)?Math.min(size/2+3,dist*.45)/dist:0;
     const tip=[b[0]+(a[0]-b[0])*trim,b[1]+(a[1]-b[1])*trim];
     path([a,tip],'#341614',3.7);
     const tint=m.key===grenade&&m.ally?'#99f7ce':color(m.key);
     arrow(a,tip,tint,2);
     if(m.key===grenade&&m.ended)circle(...b,trim?size*.5+2:5,tint+'20',tint,1.5);
     continue;
    }
    if(m.key===esSmash||m.key===esGrip){
     const tint=m.key===esGrip?'#7bffc4':m.ally?'#78f5c8':'#ffd07a';
     const occupied=points.some(p=>p.i===m.actor&&Math.hypot(p.u-b[0],p.v-b[1])<=size*.6);
     const trim=occupied?Math.min(size/2+3,dist*.45)/dist:0;
     const tip=[b[0]+(a[0]-b[0])*trim,b[1]+(a[1]-b[1])*trim];
     circle(...a,m.self&&m.castType===8?5.5:3.8,'#0d1e1b',tint,1.4);
     path([a,tip],'#101d21',4.2);
     arrow(a,tip,tint,2.15,m.key===esGrip);
     if(m.ended)circle(...b,occupied?size/2+3:4.5,tint+'24',tint,1.5);
     if(m.key===esSmash&&m.self&&m.castType===8&&zoom>=2)
      label(esSmash,a,5,-.9,art(esSmash),'自踢',tint,m.cast);
     continue;
    }
    if(m.key===hook){
     const tint=m.ally?'#74ffb8':color(hook);
     circle(...a,4,null,tint+'c0',1.3);
     arrow(a,b,tint+'d4',1.6,true);
     if(m.ended){
      circle(...b,5.5,tint+'38',tint,1.8);
      circle(...b,2,'#fff');
      if(zoom>=2)label(m.key,b,4,.85,'',m.ally?'救回落点':'拉回落点',tint);
     }else circle(...b,4,tint+'55',tint);
     continue;
    }
    if(m.key===dismember){
     const tint=color(dismember);
     circle(...a,3,null,tint+'a0',1.1);
     arrow(a,b,tint+'cc',1.4,true);
     circle(...b,3.2,tint+'44',tint);
     continue;
    }
    if(m.key===bearReturn){
     const ink=color(bearReturn);
     circle(...a,5,null,ink,1.6,[2,2]);
     if(dist>5)arrow(a,b,ink,1.65,true);
     circle(...b,size*.5+2,ink+'22',ink,1.6);
     if(inView(b,20))label(m.key,b,3,-1,art(m.key),zoom>=2?'回归':'',ink);
     continue;
    }
    if(m.key===vacuum){displacement(a,b,'#abfaff');continue;}
    if(m.key===totem){
     if(m.trail.length>1)path(m.trail.map(px),'#ffc468',2.6,[4,3]);
     circle(...b,size*.62,null,'#ffda85',2.2,[6,3]);continue;
    }
    if(m.key===blinkStrike){
     // Separate stationary marks. Neither endpoint follows the victim.
     ctx.save();ctx.globalAlpha=1-m.phase*.8;
     const [x,y]=a,d=8+m.phase*3;
     const diamond=[[x-d,y],[x,y-d],[x+d,y],[x,y+d],[x-d,y]];
     path(diamond,'#29183a',4);path(diamond,'#e8a5ff',2,[5,2]);
     circle(...b,size/2+4+m.phase*5,null,'#14374e',4);
     circle(...b,size/2+4+m.phase*5,null,color(m.key),2);
     ctx.restore();continue;
    }
    if(m.key===amBlink){
     const ink='#dc9aff',cut=Math.min(size/2+8,dist*.65);
     circle(...a,4,'#bf72ff50',ink,1.5);
     if(dist>1){
      const tip=b.map((v,i)=>v+(a[i]-v)*cut/dist);
      path([a,tip],'#271331',3.5);
      arrow(a,tip,ink,2,true);
     }
     ctx.save();ctx.globalAlpha=1-m.phase;
     circle(...b,size/2+3+m.phase*10,'#b756ff42','#efcaff',2.3);ctx.restore();
     continue;
    }
    const retreat=m.key===reverse, stroke=retreat?'#dfbdfb':m.key===blast?color(blast):'#ffda8a';
    circle(...a,4,null,stroke,1.2);
    if(retreat){
     const length=Math.hypot(a[0]-b[0],a[1]-b[1]);
     const occupied=points.some(p=>p.i===m.actor&&Math.hypot(p.u-b[0],p.v-b[1])<=size*.6);
     const trim=occupied?Math.min(size/2+4,length*.45):0;
     const tip=[b[0]+(a[0]-b[0])*trim/length,b[1]+(a[1]-b[1])*trim/length];
     path([a,tip],'#161928',3.4);
     arrow(a,tip,'#e0bdfb',1.65,true);
    }else arrow(a,b,m.key===blast?stroke+'ad':'#ffd282ad',1.3,true);
    circle(...b,4,stroke+'55',stroke);
   }
   for(const f of scene.earthSpiritFlows??[]){
    ctx.save();
    ctx.globalAlpha=1-clamp(f.fade??0,0,1)*.88;
    if(f.mode===0){
     const pin=points.find(p=>p.i===f.actor);
     const pts=f.points.map(px);
     if(f.phase==='prep'&&f.aim){
      const origin=pin?[pin.u,pin.v]:pts[0],target=px(f.aim);
      const dx=target[0]-origin[0],dy=target[1]-origin[1],d=Math.hypot(dx,dy);
      if(d>2&&inView(origin,24)){
       const reach=Math.min(d,clamp(unit*380,28,48));
       const tip=[origin[0]+dx*reach/d,origin[1]+dy*reach/d];
       path([origin,tip],'#0d1e2b',4);
       arrow(origin,tip,'#9be0ff',2,true);
      }
     }
     if(pts.length>=2){
      const enh=!!f.enhanced;
      const head=pts.at(-1),prev=pts.at(-2),seg=Math.hypot(head[0]-prev[0],head[1]-prev[1]);
      if(enh){
       path(pts,'#0a2c22',6.8);
       path(pts,'#4dffb8',3.4);
       path(pts,'#e6fff5',1.2);
       if(seg>2)arrow(prev,head,'#4dffb8',2.4);
       if(f.phase==='roll'&&pin)circle(pin.u,pin.v,size/2+4,'#4dffb828','#8effd2',2.2);
      }else{
       path(pts,'#122333',4.4);
       path(pts,'#9be0ff',2.2);
       if(seg>2)arrow(prev,head,'#9be0ff',1.9);
      }
      circle(...pts[0],3.2,'#0d1c22',enh?'#4dffb8':'#9be0ff',1.2);
     }
     if(f.enhanced&&f.stonePoint&&f.stoneAt>=0&&time-f.stoneAt<=420){
      const sp=px(f.stonePoint),ph=clamp((time-f.stoneAt)/420,0,1);
      if(inView(sp,20)){
       ctx.globalAlpha=1-ph*.92;
       circle(sp[0],sp[1],5+ph*11,'#4dffb834','#bfffdf',1.8);
       for(let i=0;i<4;i++){
        const a=i*Math.PI/2+.4,r0=3+ph*4,r1=7+ph*12;
        path([[sp[0]+Math.cos(a)*r0,sp[1]+Math.sin(a)*r0],[sp[0]+Math.cos(a)*r1,sp[1]+Math.sin(a)*r1]],'#d9fff0',1.4);
       }
      }
     }
    }else{
     const pts=f.points.map(px),origin=px(f.origin),tint=f.mode===1?'#ffd07a':'#72e6ff';
     if(pts.length>=2){
      path(pts,'#0f1c22',4.4);
      path(pts,tint,2.2,f.mode===2?[5,3]:[]);
      const head=pts.at(-1),prev=pts.at(-2);
      if(Math.hypot(head[0]-prev[0],head[1]-prev[1])>2)arrow(prev,head,tint,2);
     }
     if(inView(origin,12))circle(...origin,3.5,'#111e24',tint,1.3);
    }
    ctx.restore();
   }
   for(const m of scene.swaps??[]){
    const a=px(m.origin),b=px(m.dest);
    if(!inView(a,12)&&!inView(b,12))continue;
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy),tint=color(m.key);
    if(length<3)continue;
    // Stop the arrowhead just outside the real destination portrait when
    // there is room, but always keep the measured endpoints on the map.
    const trim=points.some(p=>p.i===m.actor&&Math.hypot(p.u-b[0],p.v-b[1])<=size/2)?
     Math.min(size/2+2,Math.max(0,length-6)):0;
    const tip=[b[0]-dx*trim/length,b[1]-dy*trim/length];
    path([a,b],tint+'80',1,[3,3]);
    path([a,tip],'#151e24',3.2);
    arrow(a,tip,tint,1.45,true);
    circle(...a,3.4,'#192627',tint,1.1);
   }
   // The use remains on the caster. The timed ring and caption follow
   // each affected hero, including extra targets and reflected effects.
   for(const m of scene.itemControls){
    if(scene.itemControls.some(n=>n.target===m.target&&n.key===m.key&&!n.ended&&
       (m.ended||n.remaining>m.remaining)))continue;
    const pin=points.find(p=>p.i===m.target),targeted=Object.hasOwn(targetedChannels,m.key);
    const lionHex=m.key===voodoo,hex=m.key==='item_sheepstick'||lionHex;
    const a=pin&&!m.ended?[pin.u,pin.v]:px(m.point);
    const tint=m.purged?'#b3ffe3':targeted?targetedChannels[m.key].color:lionHex?'#e7a6ff':hex?'#f3c1ff':'#90e6ff';
    for(const leg of m.trails)if(leg.length>1){
     const trail=leg.map(px);
     path(trail,'#113546cf',4);path(trail,tint,1.8);
     if(leg===m.trails[0])circle(...trail[0],3,'#113546',tint);
    }
    if(!inView(a,24))continue;
    const effect=targeted?targetedChannels[m.key].label:lionHex?'妖术':hex?'变羊':m.role==='self'?'自吹':m.role==='ally'?'队友吹起':'吹起';
    if(m.ended){
     circle(...a,7,null,tint,1.5);
     label(m.key,a,2,-1.4,art(m.key),m.purged?'已驱散':targeted||hex?effect+'结束':'落地',tint);
     continue;
    }
    const r=size/2+4;
    circle(...a,r,null,tint+'66',2);
    if(m.normal>0&&m.remaining>0){
     ctx.beginPath();ctx.arc(...a,r,-tau/4,tau*(m.remaining/m.normal-.25));
     ctx.strokeStyle=tint;ctx.lineWidth=2.3;ctx.stroke();
    }
    if(targeted){
     for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]])
      path([[a[0]+dx*(r-1.5),a[1]+dy*(r-1.5)],[a[0]+dx*(r+3.5),a[1]+dy*(r+3.5)]],tint,1.6);
    }
    const tight=w<260&&scene.itemControls.length>1;
    const timer=m.remaining>0?(tight?'':' ')+Math.max(.1,m.remaining/1000).toFixed(1)+'秒':'';
    label(m.key,a,2,targeted?1.15:-1.4,tight&&hex?'':art(m.key),(m.role==='reverse'?'反弹':'')+effect+timer,tint);
   }
   for(const m of scene.reflections??[]){
    const pin=points.find(q=>q.i===m.actor),phase=(time-m.at)/430;
    if(pin&&m.flash){
     ctx.save();ctx.globalAlpha=1-phase;
     circle(pin.u,pin.v,size/2+5+phase*18,'#e6baff50','#fff0ff',2.6);ctx.restore();
    }
    if(!m.aim)continue;
    const a=px(m.origin),b=px(m.aim),d=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(d>1){
     // A brief direction cue can bend around a third hero. This
     // never changes a projectile path or follows a subsequent blink.
     const dx=(b[0]-a[0])/d,dy=(b[1]-a[1])/d;
     const room=q=>Math.min(...points.map(p=>Math.hypot(p.u-q[0],p.v-q[1])));
     const mid=offset=>[(a[0]+b[0])/2-dy*offset,(a[1]+b[1])/2+dx*offset];
     const via=[0,size,-size,1.55*size,-1.55*size].map(mid).find(q=>room(q)>size*.6)??mid(0);
     const length=Math.hypot(via[0]-b[0],via[1]-b[1]);
     const tip=b.map((v,i)=>v+(via[i]-v)*Math.min(.7,(size/2+4)/length));
     path([a,via,tip],'#3c1c57',4.5);
     path([a,via],'#f2beff',2.3);
     arrow(via,tip,'#f2beff',2.3);
    }
    const hit=scene.hits.find(h=>h.countered&&h.target===m.target&&h.key===m.spell&&h.at===m.at);
    label(m.spell,b,1,-.85,art(m.spell),hit?'反弹 −'+hit.amount:'反弹','#f2beff');
   }
   // Illusions own their positions and progress bars. Displace the small
   // portrait only; all three channel lines stay anchored to the true units.
   for(const m of scene.grips??[]){
    const a=px(m.origin),ink=m.copy?'#c494ff':'#ffd4fa';
    if(m.point){
     const b=px(m.point);
     path([a,b],'#160e21d6',4);
     path([a,b],ink,2,m.copy?[6,3]:[]);
    }
    if(!m.copy||!inView(a,12))continue;
    const percent=Math.round(clamp(m.elapsed/m.normal,0,1)*100);
    const desc=name(m.portrait)+'幻象 · 魔爪引导';
    const body='<span aria-label="'+esc(desc)+'">'+img('hero',m.portrait)+'<em>幻</em>'+
     '<i role="progressbar" aria-label="'+esc(desc)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'"></i></span>';
    const style='--channel-progress:'+percent+'%;';
    if(free(a[0]-10,a[1]-10,20,25)){
     place('baneCopy',a[0]-10,a[1]-10,body,style);reserve(a[0]-10,a[1]-10,20,25);
    }else{
     circle(...a,3,'#291838',ink,1.6);
     pinAnnotation({u:a[0],v:a[1],anchorColor:ink},20,25,'baneCopy',body,style,false,true);
    }
   }
   for(const m of scene.baneTransfers??[]){
    const a=px(m.origin),b=px(m.point),len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(len<3)continue;
    const pt=d=>a.map((v,i)=>v+(b[i]-v)*d/len);
    const start=pt(Math.min(size/2,len*.2)),tip=pt(len-Math.min(size/2+4,len*.25));
    arrow(start,tip,'#241939',4);arrow(start,tip,'#ffdf92',2.6);
    guides.push({a:start,b:tip,r:7});
    label(m.key,pt(len*.5),1,-1.45,art(m.key),'转移','#ffdf92');
   }
   for(const m of scene.baneWakes??[])label(m.key,px(m.point),2,-1.3,art(m.key),m.reason,'#9ef3d4');
   for(const m of scene.baneStates?.values()??[]){
    const [u,v]=px(m.point),pin=points.find(p=>p.i===m.target)??{u,v};
    if(!inView([u,v],12))continue;
    const shield=m.type==='shield',sleep=m.type==='sleep';
    const text=shield?'无敌':sleep?m.role==='自救'?'自救':m.role==='友军'?'友军':'睡眠':'魔爪';
    const tint=shield?'#ffe39f':sleep?(m.role==='自救'||m.role==='友军'?'#8efade':'#d4bcff'):'#ffb0fa';
    const icon=shield?'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1 14 3v4q0 5-6 8Q2 12 2 7V3Z"/></svg>':art(m.key);
    const clock=(Math.max(100,m.remaining)/1000).toFixed(1);
    const caption=(sleep?m.role+'噩梦':text)+' · 剩余 '+clock+' 秒';
    const content='<span aria-label="'+esc(caption)+'">'+icon+'<b>'+text+' '+clock+'</b></span>';
    const mark='battleHeroMark battleStatusTimer baneTimer',style='--mark-color:'+tint+';';
    if(m.target<0)circle(u,v,6,'#221732b0',tint,1.5);
    if(shield)circle(u,v,m.target<0?8:size/2+4,null,tint,2.1);
    if(m.direction){
     const q=px(m.direction.map((x,i)=>m.point[i]+x*100)),len=Math.hypot(q[0]-u,q[1]-v);
     const start=m.target<0?9:size/2+7,pt=d=>[u+(q[0]-u)*d/len,v+(q[1]-v)*d/len];
     arrow(pt(start),pt(start+17),'#170e22',3.7);arrow(pt(start),pt(start+17),tint,2.1);
     const [x,y]=pt(start+10);reserve(x-8,y-8,16,16);
    }
    if(!pinAnnotation(pin,62,19,mark,content,style,!shield,true))
     pinAnnotation(pin,40,18,mark,'<span aria-label="'+esc(caption)+'">'+icon+'<b>'+clock+'</b></span>',style,shield,true);
   }
   for(const c of scene.casts){
    if(c.superseded||c.key===plagueWard&&scene.plagueWards?.length||scene.leshAuras?.some(z=>z.actor===c.actor&&z.key===c.key&&z.remaining>0))continue;
    const pin=points.find(q=>q.i===c.actor),k=c.key;
    if(k===rhapsody||k===frog&&scene.areas.some(z=>z.cast===c.cast&&z.radius>0))continue;
    if((k===walrusPunch||k===kick)&&[...scene.skillTimers.values()].some(m=>m.key===k)||k===buddies&&scene.moves.some(m=>m.cast===c.cast))continue;
    if(k===illuminate&&scene.channels.some(q=>q.cast===c.cast)||(k===inner||k===blind||k===ignis)&&scene.areas.some(q=>q.cast===c.cast))continue;
    if(k===kisses&&scene.channels.some(q=>q.cast===c.cast)||k==='snapfire_gobble_up'&&scene.passengers?.some(m=>m.actor===c.actor))continue;
    if(shift(c.actor,k)||k===waveform&&scene.moves.some(m=>m.cast===c.cast)||
       k==='morphling_morph_replicate'&&scene.badges.get(c.actor)?.some(m=>m.copy))continue;
    if((k===perch||k===spring||k===springEarly)&&monkeyBasics(c.actor,c.cast)&&
       (monkey(c.actor)||water(c.actor)||scene.heroMarks.get(c.actor)?.includes(0)||
        scene.channels.some(q=>q.cast===c.cast)||scene.areas.some(z=>z.cast===c.cast)))continue;
    if(k===army&&(monkey(c.actor)||scene.areas.some(z=>z.cast===c.cast)))continue;
    if(k==='axe_berserkers_call'&&scene.areas.some(z=>z.cast===c.cast&&z.axeCount>0))continue;
    if((k===breath||k===icePath||k===pyre)&&scene.areas.some(z=>z.cast===c.cast))continue;
    if(k===powershot&&scene.channels.some(q=>q.key===k&&q.cast===c.cast))continue;
    if((k===roar||k===roar+'_bear'||k==='lone_druid_entangle')&&scene.areas.some(z=>z.cast===c.cast))continue;
    if((k==='shadow_shaman_shackles'||k==='bane_fiends_grip')&&scene.channels.some(q=>q.key===k&&q.cast===c.cast&&q.bar&&!q.interrupted))continue;
    if(k===transfigure&&monkey(c.actor))continue;
    if(k===esRoll&&scene.earthSpiritFlows?.some(f=>f.cast===c.cast))continue;
    if((k===esSmash||k===esGrip)&&(scene.earthSpiritFlows?.some(f=>f.cast===c.cast)||scene.moves.some(m=>m.cast===c.cast)))continue;
    if(k===esMag&&(scene.areas.some(z=>z.cast===c.cast&&z.key===esMag)||[...scene.earthSpiritStates?.values()??[]].some(m=>m.mode===0&&m.actor===c.actor)))continue;
    if(k===esPetrify&&(scene.areas.some(z=>z.cast===c.cast&&z.key===esPetrify)||[...scene.earthSpiritStates?.values()??[]].some(m=>m.mode===2&&m.actor===c.actor)))continue;
    const unit=scene.areas.find(z=>z.replica&&z.cast===c.cast);
    const a=pin&&!c.spirit&&!c.inFlight?[pin.u,pin.v]:px(unit?.point??c.point);
    if(k===howl){
     label(k,a,1,-1,art(k),title(k)+(c.scope?' · '+c.scope:''));
     continue;
    }
    if(k===wolves&&scene.areas.some(z=>z.unit&&z.cast===c.cast)||
       (k===wolfBite||k===wolfShift)&&scene.wolfForms?.some(m=>m.key===k&&m.prep))continue;
    if(c.aim&&c.origin[0]>0&&time-c.at<500&&!(k===steal&&scene.flights.some(f=>f.cast===c.cast)))arrow(px(c.origin),px(c.aim),'#e1f7ffbb',1.1,true);
    if(c.item&&scene.itemControls.some(m=>m.cast===c.cast&&m.target===c.actor))continue;
    if(k!=='ringmaster_wheel'&&k!==dzPoison&&k!==cookie&&k!==steal&&k!==tideGush&&k!==tideDead&&scene.flights.some(f=>f.cast===c.cast&&f.key===k))continue;
    if((k===cgHook||k===cgFlare)&&scene.areas.some(z=>z.cast===c.cast)||
       k.startsWith('rattletrap_')&&[...scene.clockStates?.values()??[]].some(m=>m.target===c.actor&&m.key===k))continue;
    if(k===tombstone&&c.deployed)continue;
    if(k===fleshGolem&&scene.badges.get(c.actor)?.some(m=>m.detail==='undying-golem'))continue;
    if(k===tideKraken&&scene.badges.get(c.actor)?.some(m=>m.detail==='tide-kraken'))continue;
    if(k===deathWard&&scene.channels.some(q=>q.key===k&&q.actor===c.actor))continue;
    if(k===switcheroo&&scene.wardForms.has(c.actor))continue;
    if(k===nightDark&&scene.badges.get(c.actor)?.some(m=>m.detail==='night-darkness'))continue;
    if(k===gaze&&[...scene.medusaStates?.values()??[]].some(m=>m.state===gazeSelf&&m.target===c.actor))continue;
    if(k===trollTrance&&[...scene.trollStates.values()].some(m=>m.key===k&&m.target===c.actor))continue;
    if((k===drain||k===hook||k===lasso)&&scene.connections.some(z=>z.cast===c.cast))continue;
    if(scene.channels.some(ch=>ch.bar&&!ch.interrupted&&ch.cast===c.cast&&ch.key===k))continue;
    if(c.item&&pin){
     circle(...a,size/2+3,'#e7be5720','#ffdb79aa',1.1);
    }
    const stat=k==='item_power_treads'&&['力量','智力','敏捷'][c.stat];
    const suffix=c.interrupted?' · 中断':stat?' · '+stat:c.switchWard?' · 切换':c.toggle===8||c.toggle===16?' · '+switchText(k,c.toggle===8):c.trigger?' · 触发':'';
    const caption=c.fed!=null?(c.fed===c.actor?'自己吃饼干':'饼干 · '+name(data.heroNames[c.fed])):c.invoked?'祈唤 · '+title(c.invoked):(c.bearer?c.bearer+' · ':'')+(c.toggle?switchName(k):title(k))+suffix;
    label(k,a,c.item?2:6,c.item?1.95:-1.1,art(k),zoom>=2||c.interrupted||k===callDown||k===flak||k===gyroHoming||k===nightFeast||(k==='medusa_split_shot'||k==='witch_doctor_voodoo_restoration')&&!!c.toggle?caption:'',
     color(k),c.item||suffix||unit?null:c.cast);
   }
   for(const c of scene.toggles){
    if(c.key===rhapsody)continue;
    if(shift(c.actor,c.key))continue;
    const pin=points.find(q=>q.i===c.actor),k=c.key;
    const a=pin?[pin.u,pin.v]:px(c.point);
    label(k,a,c.item?3:7,c.item?1.95:-1.1,art(k),(zoom>=2?switchName(k)+' · ':'')+switchText(k,true),'#93ffcb');
   }
   for(const action of scene.actions){
    const pin=points.find(q=>q.i===action.actor),k=action.key;
    const a=pin?[pin.u,pin.v]:px(action.point);
    const block=k==='item_sphere'&&action.type===2;
    const note=k==='bane_nightmare'?(action.type?'原地':'梦游'):block?'抵挡':['自动关','自动开','触发','飞镖触发'][action.type];
    label(k,a,block?2:7,block?1.95:-1.38,art(k),zoom>=2?title(k)+' · '+note:note);
   }
   for(const m of scene.missiles??[]){
    const a=px(m.point),ink=color(m.key);
    if(m.dest){
     const b=px(m.dest);
     if(Math.hypot(a[0]-b[0],a[1]-b[1])>=8)path([a,b],ink+'b8',1.5,[5,4]);
    }
    if(!inView(a,22))continue;
    if(m.moving&&m.tail){
     const past=px(m.tail);
     if(Math.hypot(a[0]-past[0],a[1]-past[1])>1)path([past,a],ink+'80',2.7);
    }
    circle(...a,6.5,'#0e242b',ink,1.7,m.moving?[]:[3,2]);
    circle(...a,2.7,m.moving?'#e6faff':'#78c6dd');
    if(!scene.casts.some(c=>c.cast===m.cast))label(m.key,a,2,-1.1,art(m.key),m.moving?'追踪中':'蓄势中',ink,m.cast);
   }
   for(const c of scene.brewCasts??[]){
    if(c.key===brewPull&&scene.brewDrags.some(d=>d.handle===c.handle))continue;
    const pin=brewPins.get(c.handle),a=pin?[pin.u,pin.v]:px(c.point);
    const tint=color(c.key),target=points.find(q=>q.i===c.target);
    if(c.aim&&c.key!==brewRock)arrow(a,target?[target.u,target.v]:px(c.aim),tint,1.6,true);
    if(pin)circle(...a,size*.39+3,null,tint,1.7);
    label(c.key,a,2,-1,art(c.key),zoom>=2?title(c.key):'',tint,c.cast);
   }
   for(const d of scene.brewDrags??[]){
    const tint=d.ally?'#83f5ce':'#ff9665',trail=d.trail.map(px),fire=d.fire.map(px),tip=trail.at(-1);
    const pin=points.find(q=>q.i===d.target),unit=brewPins.get(d.handle);
    if(trail.length>1){
     path(trail,'#381d18',5);path(trail,tint,2.7);
     path(fire,'#ffe47a',1.6,[3,2]);
    }
    if(d.direction){
     const [dx,dy]=d.direction,start=fire.at(-1);
     arrow(start,[start[0]+dx*38,start[1]-dy*38],'#fff4ce',2,true);
    }
    if(!d.landed&&pin&&unit)path([[unit.u,unit.v],[pin.u,pin.v]],tint,2.5);
    const cue=pin&&!d.landed?[pin.u,pin.v]:tip;
    circle(...cue,pin?size/2+3:7,d.landed?tint+'40':null,tint,2);
    const text=d.landed?'松开':d.ally?'冲刺 · 友军':'冲刺 · 敌军';
    label(brewPull,cue,1,-1,art(brewPull),text,tint);
   }
   const trails=[];
   // Dense Shard clusters use one small eye per actual ward. Keep
   // the larger art and its leader clear of portraits and moving shots.
   const wardPoints=(scene.plagueWards??[]).map(w=>px(w.point)).filter(q=>inView(q,10));
   if(wardPoints.length)for(const link of scene.plagueLines??[]){
    const [x,y]=px(link.origin),[u,v]=px(link.head);
    const steps=clamp(Math.ceil(Math.hypot(u-x,v-y)/12),1,24);
    for(let i=0;i<=steps;i++)reserve(x+(u-x)*i/steps-3,y+(v-y)*i/steps-3,6,6);
   }
   for(const [u,v] of wardPoints){
    const tint=color(plagueWard),r=zoom<2?2.5:4;
    const compact=zoom<2||wardPoints.filter(([x,y])=>Math.hypot(x-u,y-v)<40).length>4||
     scene.flights.some(f=>{const [x,y]=px(f.head);return !f.attack&&f.key!==venomGale&&Math.hypot(x-u,y-v)<18});
    const cls='battleHeroMark battleStatusTimer plagueWard',ink='--mark-color:'+tint+';';
    if(!compact&&free(u-9,v-9,18,18)){
     place(cls,u-9,v-9,'<span aria-label="瘟疫守卫">'+art(plagueWard)+'</span>','width:18px;height:18px;'+ink);
     reserve(u-9,v-9,18,18);
     continue;
    }
    const diamond=[[u,v-r],[u+r,v],[u,v+r],[u-r,v],[u,v-r]];
    path(diamond,'#17220e',3.5);ctx.fillStyle='#385510';ctx.fill();path(diamond,tint,1.3);
    if(zoom>=2)circle(u,v,1,'#fff8a2');
    if(!compact&&zoom>=4)
     pinAnnotation({u,v,anchorColor:tint+'b0'},18,18,cls,'<span aria-label="瘟疫守卫">'+art(plagueWard)+'</span>',ink,false,true);
   }
   for(const link of scene.plagueLines??[]){
    const a=px(link.origin),b=px(link.head);
    path([a,b],'#1e300be0',4.5);
    arrow(a,b,'#adff56',2.2,true);
    circle(...a,3,'#23400a','#dcff96',1.5);
    if(!link.arrived)circle(...b,4,'#e5ff72','#70a925',1.5);
   }
   for(const f of scene.flights){
    if(f.magnusWave||f.mars||f.key==='clinkz_burning_barrage'&&f.barrage)continue;
    if(f.key===waveform&&scene.moves.some(m=>m.cast===f.cast))continue;
    const a=px(f.tail),b=px(f.head),tint=f.attack?'#f8e5c7':f.stolen&&f.key===ship?'#bdfb79':color(f.key);
    if(f.key===ship||f.key===tidal){
     const origin=px(f.origin),end=px(f.dest),angle=Math.atan2(end[1]-origin[1],end[0]-origin[0]);
     ctx.save();
     if(f.key===ship){
      // The wake ends exactly at this hull. Its sailing line can overlap
      // that of a later launch, including another caster's stolen ship.
      path([origin,b],'#194b57',4);
      path([origin,b],tint,1.9);
      path([b,end],tint+'d9',1.4,[5,4]);
      ctx.translate(...b);ctx.rotate(angle);
      const scale=clamp(unit*115,.64,1.3);
      ctx.scale(scale,scale);
      const hull=[[-13,-6],[4,-6],[15,0],[4,6],[-13,6],[-11,0],[-13,-6]];
      path(hull,'#0c2639',4);ctx.fillStyle='#087d78';ctx.fill();path(hull,tint,1.8);
      for(const dx of [-6,2]){
       path([[dx,-7],[dx+3,0],[dx,7]],'#ebfff7',3);
      }
      arrow([18,0],[25,0],tint,1.8);
     }else{
      ctx.translate(...b);ctx.rotate(angle);
      const r=(f.width||0)*unit;
      if(r){
       const crest=Array.from({length:41},(_,i)=>[Math.sin(i*Math.PI/4)*Math.min(3,r*.12),r*(i/20-1)]);
       path(crest,'#146daa99',12);path(crest,tint,5);path(crest,'#efffff',1.7);
       for(const y of [-.7,0,.7])arrow([-12,r*y],[8,r*y],'#bfffff',1.8);
      }else arrow([-12,0],[3,0],tint,2);
     }
     ctx.restore();
     continue;
    }
    if(f.key===cinder){
     path([a,b],'#12222d',5);arrow(a,b,tint,2.4);
     circle(...b,6,'#75442a',tint,1.8);
     path([[b[0]-3,b[1]-2],[b[0]+3,b[1]-2]],'#ffd084',1.5);
     path([[b[0]-3,b[1]+2],[b[0]+3,b[1]+2]],'#ffd084',1.5);
     continue;
    }
    if(f.key===dagger){
     path([a,b],'#16263d',4);
     arrow(a,b,'#aefffc',2);
     continue;
    }
    if(f.key===grenade||f.key===assassinate){
     path([a,b],'#3d1914',4);
     path([a,b],tint,2);
     circle(...b,f.key===grenade?5:3,'#fff6d1',tint,1.8);
     if(zoom>=2)label(f.key,b,3,-1,art(f.key),title(f.key),tint,f.cast);
     continue;
    }
    if(f.key===iceShards){
     path([a,b],'#103953',4);
     arrow(a,b,tint,2.3);
     circle(...b,5,'#f2ffff',tint,2);
     continue;
    }
    if(f.key===splinter){
     path([a,b],'#092741',4);
     path([a,b],tint,2);
     if(f.shard)arrow(a,b,'#ddfaff',1.6);
     else circle(...b,5,'#dcfcff','#58bdf9',2);
     continue;
    }
    if(f.key===brewRock){
     path([a,b],'#372519',4);arrow(a,b,tint,2);
     circle(...b,5,'#8d5d33','#ffdb9c',1.5);circle(b[0]-1.2,b[1]-1.2,1.8,'#eed39c');
     continue;
    }
    if(f.imitation){
     path([a,b],tint+'9a',1.3,[3,3]);circle(...b,2,tint+'ac');continue;
    }
    if(f.key===timber){
     const pin=points.find(q=>q.i===f.actor),anchor=pin?[pin.u,pin.v]:f.casterPoint?px(f.casterPoint):a;
     drawChain(anchor,b,tint);
     drawHookHead(b,Math.atan2(b[1]-anchor[1],b[0]-anchor[0]),tint);
     if(zoom>=1.8&&inView(b,8))label(f.key,b,3,-.9,art(f.key),title(f.key),tint,f.cast);
     continue;
    }
    if(f.key===chakram){
     path([a,b],'#372519',3);
     arrow(a,b,'#ffe29a',1.6);
     saw(b,(f.radius||0)*unit,f.retract);
     if(zoom>=2&&inView(b,8))label(f.key,b,3,-1,art(f.key),f.retract?'收回飞轮':'锯齿飞轮',tint,f.cast);
     continue;
    }
    if(f.key===venomGale){
     if(f.width)band(a,b,f.width*unit,f.width*unit,tint);
     path([a,b],'#223905',5);arrow(a,b,tint,2.6);
     circle(...b,4,'#eeffab','#5d8d0a',1.6);
     continue;
    }
    if(f.key===plague){
     path([a,b],'#365600',6);path([a,b],tint,3);
     circle(...b,6,'#d7fd5b','#4d6615',2);
     circle(...b,2.5,'#fffcd1');
     continue;
    }
    if(f.key===illuminate){
     const d=Math.atan2(b[1]-a[1],b[0]-a[0]),r=Math.max(5,(f.width||0)*unit);
     const edge=(x,y,l)=>[x-Math.sin(d)*l,y+Math.cos(d)*l];
     const crest=[edge(...b,r),b,edge(...b,-r)];
     path([edge(...a,r*.8),...crest,edge(...a,-r*.8)],'#ffcc5d50',5);
     path(crest,'#fff6c5',2.7);
     arrow(a,b,'#ffe17b',2.1);
     continue;
    }
    if(f.reflected){
     arrow(a,b,'#f2beff',2.4);circle(...b,4,'#f2beff','#844bd1');
     label(f.key,b,1,-.85,art(f.key),'反弹','#f2beff');
     continue;
    }
    if(f.fireball||f.key===cookie){
     const fire=f.fireball;
     path([a,b],fire?'#a13019':'#4d2b1b',5);
     path([a,b],fire?'#ff853f':'#ffce86',2.6);
     circle(...b,fire?5:4,fire?'#ffe784':'#ffc866',fire?'#ed542d':'#69351f',2);
     if(fire)circle(...b,2.2,'#fffde0');
     continue;
    }
    if(f.key===cgHook){
     const origin=px(f.origin);
     reserve(b[0]-10,b[1]-10,20,20);
     drawChain(origin,b,tint);
     drawHookHead(b,Math.atan2(b[1]-origin[1],b[0]-origin[0]),tint);
     if(zoom>=2)label(f.key,b,3,-1,art(f.key));
     continue;
    }
    if(f.key===cgFlare){
     path([px(f.origin),b],'#fcab6377',1.4,[4,4]);
     path([a,b],'#fa8b4b',3);
     arrow(a,b,tint,1.5);circle(...b,3.7,'#fffde7','#ff8846',1.8);
     if(points.some(p=>Math.hypot(p.u-b[0],p.v-b[1])<size/2+4)){
      circle(...b,size/2+3,tint+'22',tint,1.8);
      if(zoom>=2)label(f.key,b,3,-1,art(f.key));
     }
     continue;
    }
    if(f.key===flame){
     path([a,b],'#ff653fa6',3);
     circle(...b,4.5,'#ffe273',tint,2);
     continue;
    }
    if((f.key===blast||f.key===tideGush||f.key===dragon||f.key===dkBreath)&&f.cone){
     // A forward-moving band with a bright front. Keep the world
     // dimensions at all zooms and leave the swept area unfilled.
     const origin=f.cone.slice(0,2), dx=f.head[0]-origin[0],dy=f.head[1]-origin[1];
     const travelled=Math.hypot(dx,dy);
     if(travelled>1){
      const d=Math.atan2(b[1]-px(origin)[1],b[0]-px(origin)[0]),u=-Math.sin(d),v=Math.cos(d);
      const far=f.cone[3]*unit,tailDist=Math.hypot(f.head[0]-f.tail[0],f.head[1]-f.tail[1]);
      const near=(f.cone[3]-(f.cone[3]-f.cone[2])*Math.min(1,tailDist/travelled))*unit;
      const offset=([x,y],r)=>[x+u*r,y+v*r],front=[offset(b,-far),offset(b,far)];
      ctx.beginPath();ctx.moveTo(...front[0]);ctx.lineTo(...front[1]);
      ctx.lineTo(...offset(a,near));ctx.lineTo(...offset(a,-near));ctx.closePath();
      if(f.key===dragon||f.key===dkBreath){
       const heat=ctx.createLinearGradient(...a,...b);
       heat.addColorStop(0,'#f82f0908');heat.addColorStop(.8,'#ff6613ae');heat.addColorStop(1,'#ffe57fd9');
       ctx.fillStyle=heat;ctx.fill();
       path(front,tint,5);path(front,'#fff4b5',2);
       for(let i=-2;i<=2;i++){
        const mid=[a[0]+(b[0]-a[0])*.4,a[1]+(b[1]-a[1])*.4];
        path([offset(i%2?mid:a,i*near/3),offset(b,i*far/3)],'#ffb030d9',1.6);
       }
      }else{
       ctx.fillStyle=tint+(f.key===tideGush?'36':'29');ctx.fill();
       path(front,f.key===tideGush?'#aaf6ff':tint,2.5);
      }
      path([offset(a,-near),front[0]],tint+'8c',1.1);
      path([offset(a,near),front[1]],tint+'8c',1.1);
      if(f.key!==dragon&&f.key!==dkBreath&&Math.hypot(a[0]-b[0],a[1]-b[1])>4)arrow(a,b,tint,1.6);
     }
     continue;
    }
    if(f.meteorRadius!==undefined){
     const r=f.meteorRadius*unit;
     if(!inView(b,r+8))continue;
     if(r>0)circle(...b,r,tint+'2c',tint+'dc',1.5);
     path([a,b],tint+'8a',3.5);
     arrow(a,b,'#ffd09b',1.35);
     circle(...b,2.8,'#ffeead',tint,1);
     continue;
    }
    if(f.key===hook){
     const origin=px(f.origin??f.tail);
     const cPin=points.find(q=>q.i===f.actor);
     const anchor=cPin?[cPin.u,cPin.v]:f.casterPoint?px(f.casterPoint):origin;
     if(!f.retract){
      if(Math.hypot(anchor[0]-origin[0],anchor[1]-origin[1])>3)path([origin,b],tint+'66',1.1,[3,3]);
      drawChain(anchor,b,tint);
      if(f.cone&&zoom>=1.5&&Math.hypot(b[0]-origin[0],b[1]-origin[1])>.5){
       const d=Math.atan2(b[1]-origin[1],b[0]-origin[0]),rad=f.cone[3]*unit;
       const ox=Math.sin(d)*rad,oy=Math.cos(d)*rad;
       path([[b[0]-ox,b[1]+oy],[b[0]+ox,b[1]-oy]],tint+'b0',1.3,[3,3]);
      }
      const ang=Math.atan2(b[1]-origin[1],b[0]-origin[0]);
      drawHookHead(b,ang,tint);
      if(zoom>=1.8&&inView(b,8))label(f.key,b,3,-.9,art(f.key),title(f.key),tint,f.cast);
     }else{
      const caught=f.target>=0||f.targetHandle>0;
      const tPin=f.target>=0?points.find(q=>q.i===f.target):null;
      const deadHero=f.target>=0&&!tPin&&!f.targetPoint;
      const ink=deadHero?'#b9c8d8':f.ally?'#74ffb8':f.catchUnit==='dota_item_rune'?'#ffd866':caught?tint:'#b9c8d8';
      let tip=b;
      if(f.target>=0){
       if(tPin)tip=[tPin.u,tPin.v];
       else if(f.targetPoint)tip=px(f.targetPoint);
      }else if(f.targetHandle>0){
       const creep=units.find(u=>u.handle===f.targetHandle);
       if(creep)tip=px([creep.x,creep.y]);
      }
      if(Math.hypot(origin[0]-tip[0],origin[1]-tip[1])>3)path([origin,tip],ink+'55',1.1,[3,3]);
      drawChain(anchor,tip,ink);
      const ang=Math.hypot(tip[0]-anchor[0],tip[1]-anchor[1])>1?Math.atan2(tip[1]-anchor[1],tip[0]-anchor[0])
       :Math.atan2(origin[1]-anchor[1],origin[0]-anchor[0]);
      drawHookHead(tip,ang,ink);
      if(caught&&!deadHero){
       const lr=f.target>=0?size/2+3:7;
       circle(...tip,lr,null,ink,1.8);
       guides.push({a:anchor,b:tip,r:lr});
      }
      if(zoom>=1.8&&inView(tip,8)){
       label(f.key,tip,3,-.9,art(f.key),deadHero?'肉钩收回':caught?hookUnitLabel(f.catchUnit,f.ally,f.target):'空钩收回',ink,f.cast);
      }
     }
     continue;
    }
    if(f.cone){
     const near=f.cone[2]*unit,far=f.cone[3]*unit;
     if(near!==far)band(px(f.cone.slice(0,2)),b,near,far,tint);
     else if(zoom>=2&&Math.hypot(b[0]-a[0],b[1]-a[1])>.5){
      // A narrow projectile only affects its moving front. Leave the
      // space it has already passed clear, even on a long-range shot.
      const d=Math.atan2(b[1]-a[1],b[0]-a[0]),x=Math.sin(d)*far,y=Math.cos(d)*far;
      path([[b[0]-x,b[1]+y],[b[0]+x,b[1]-y]],tint+'95',1.2,[3,3]);
     }
    }
    if(f.boxDagger){
     // Eight native rays may share a tick. Avoid per-dagger blur layers
     // and repeated captions while keeping them distinct from a manual throw.
     path([a,b],'#241936',2.7);arrow(a,b,'#e4acff',1.55);circle(...b,1.5,'#f4dfff');
     continue;
    }
    if(f.attack){path([a,b],tint+'88',.95);circle(...b,1.4,tint);continue}
    if(f.key==='luna_moon_glaive'){
     // Many bounces can share one target. Keep the paths thin enough
     // to see the unit and the individual arrowheads under the label.
     path([a,b],'#17254bd9',3.2);arrow(a,b,tint,1.35);circle(...b,1.5,'#fff');
    }else{
     ctx.save();ctx.shadowBlur=6;ctx.shadowColor=tint;
     path([a,b],tint+'50',6);
     arrow(a,b,tint,2.1);circle(...b,2.3,'#fff');ctx.restore();
    }
    const hasTideCast=(f.key===tideGush||f.key===tideDead)&&scene.casts.some(c=>c.cast===f.cast&&c.key===f.key);
    if(!f.wardFlight&&!hasTideCast&&zoom>=2&&inView(b,8)&&!(f.key===steal&&scene.casts.some(c=>c.cast===f.cast))){
     const group=trails.find(g=>g.key===f.key&&g.cast===f.cast&&g.actor===f.actor&&
      Math.hypot(g.point[0]-b[0],g.point[1]-b[1])<=64);
     if(group)group.count++;
     else trails.push({key:f.key,cast:f.cast,actor:f.actor,point:b,count:1});
    }
   }
   for(const g of trails)if(g.key!==echo)label(g.key,g.point,3,-.9,'',title(g.key)+(g.count>1?' ×'+g.count:''));
   for(const d of scene.daggerEnds||[]){
    const a=px(d.point);
    if(inView(a,8))label(dagger,a,2,-1,art(dagger),d.dodged?'短匕被躲避':'短匕失效','#bce9f9',d.handle);
   }
   for(const hit of scene.hits){
    if(hit.luna)continue;
    const pin=(hit.kezFlash||hit.key===dragon||hit.key===laguna||hit.key===tricks||hit.key===plasma||hit.key===soulRip||hit.key===cookie&&hit.heal||hit.key===ball||hit.key===remnant||hit.key===powershot||hit.key===venomGale||hit.key===clap||hit.key===timber||hit.key===whirl||hit.key===chakram)&&hit.target>=0?points.find(q=>q.i===hit.target):null;
    const [x,y]=pin&&!hit.axeCut?[pin.u,pin.v]:px(hit.point),tint=color(hit.key);
    if(!inView([x,y],20))continue;
    ctx.save();ctx.globalAlpha=1-hit.phase*.9;
    if(hit.axeCut){
     const ink=hit.executed?'#ff6057':'#ffb984',r=hit.executed?13+5*hit.phase:9;
     circle(x,y,r,hit.executed?'#ff2b1b36':null,ink,hit.executed?3:1.55);
     path([[x-r*.75,y+r*.7],[x+r*.77,y-r*.7]],ink,hit.executed?4:2.2);
     if(hit.executed){
      path([[x-r*.2,y-r*.7],[x+r*.5,y+r*.05]],'#fff5cc',1.8);
      pinAnnotation({u:x,v:y},57,20,'battleHeroMark battleStatusTimer axe-execute',
       '<span>'+art(hit.key)+'<b>斩杀</b></span>','--mark-color:#ff8171;',false,true);
     }
    }else if(hit.key==='enchantress_bunny_hop'){
     circle(x,y,size/2+4+hit.phase*8,'#65ffb42c','#97ffca',2.4);
     if(zoom>=2)label(hit.key,[x,y],3,1.3,art('enchantress_impetus'),'推进命中','#97ffca');
    }else if(hit.key===dragon||hit.key===laguna){
     const radius=(pin?size/2+3:7)+hit.phase*11;
     circle(x,y,radius,tint+'55',tint,3.6);
     circle(x,y,radius,null,'#fff7ba',1.75);
     if(hit.key===laguna&&zoom>=2)label(hit.key,[x,y],3,1.3,'','−'+hit.amount,'#ffb9ae');
    }else if(hit.key===tricks){
     const r=size/2+3+hit.phase*7;
     circle(x,y,r,'#e1baff38','#ffe8ff',2.5);
     path([[x-r,y+r],[x+r,y-r]],tint,2.6);
    }else if(hit.key===plasma){
     circle(x,y,size/2+3+hit.phase*9,'#ccffff33','#e8ffff',2.5);
     circle(x,y,size/2+6+hit.phase*9,null,tint,1.5,[5,3]);
    }else if(hit.key===clap||hit.key===timber||hit.key===whirl||hit.key===chakram){
     const r=Math.max(size/2+3,10)+hit.phase*12;
     circle(x,y,r,null,'#30140d',3);
     circle(x,y,r,null,'#fff186',1.8);
     for(let j=0;j<4;j++){
      const d=.75+j*tau/4,u=Math.cos(d),v=Math.sin(d);
      path([[x+r*u,y+r*v],[x+(r+5)*u,y+(r+5)*v]],tint,2);
     }
    }else if(hit.key===ball||hit.key===remnant){
     const r=size/2+2+hit.phase*12;
     circle(x,y,r,tint+'20','#0b5dd4',3.8);
     circle(x,y,r,null,'#deffff',1.9,[5,2]);
    }else if(hit.amount>0&&(hit.key===manaVoid||hit.countered)){
     circle(x,y,size/2+4+hit.phase*13,'#d072ff28','#ffbcfb',2.2);
     if(zoom>=2&&!scene.reflections?.some(m=>m.aim&&m.target===hit.target&&m.spell===hit.key&&m.at===hit.at))label(hit.key,[x,y],2,1.4,'','−'+hit.amount,'#ffbacb');
    }else if(hit.key===cgHook){
     circle(x,y,8+hit.phase*15,null,tint,2.3);
     if(zoom>=2)label(hit.key,[x,y],2,.9,'',(hit.collision?'途中 ':hit.arrival?'到达 ':'命中 ')+hit.amount,tint);
    }else if((hit.dazzle||hit.key===cookie)&&hit.heal){
     const ink='#72efa1',r=Math.max(size/2,9)+hit.phase*12;
     if(hit.key===cookie&&hit.amount>0)label(cookie,[x,y],1,-.9,'','+'+hit.amount,ink);
     circle(x,y,r,ink+'24',ink,2.1);
     path([[x-3,y],[x+3,y]],ink,1.5);path([[x,y-3],[x,y+3]],ink,1.5);
    }else if(hit.key===powershot||hit.key===venomGale){
     circle(x,y,size/2+3+hit.phase*13,null,tint,2.25);
    }else if(hit.key===soulRip){
     const ink=hit.heal?'#6bff99':'#ff7075',r=(hit.target>=0?size/2+4:12)+hit.phase*13;
     ctx.shadowBlur=7;ctx.shadowColor=ink;
     circle(x,y,r,ink+'1c',ink,2.5);
     ctx.shadowBlur=0;
     const u=x-r*.72,v=y-r*.72;
     circle(u,v,5,'#111d24',ink,1);
     path([[u-3,v],[u+3,v]],ink,1.6);
     if(hit.heal)path([[u,v-3],[u,v+3]],ink,1.6);
    }else if(hit.pulse){
     const r=7+hit.phase*13;circle(x,y,r,null,'#ffd18a',1.7,[3,2]);
    }else if(hit.flash){
     const r=Math.max(size/2+3,10)+hit.phase*15;
     ctx.shadowBlur=7;ctx.shadowColor=tint;
     circle(x,y,r,null,tint,2.2);
     ctx.shadowBlur=0;
     circle(x,y,r*.68,'#80ff7730','#beffad',1.15);
    }else if(hit.burst){
     const r=Math.max(size/2+3,10)+hit.phase*16;
     ctx.shadowBlur=7;ctx.shadowColor='#9d52e8';
     circle(x,y,r,null,'#d996ff',2.2);
     ctx.shadowBlur=0;
     circle(x,y,r*.66,null,'#9e5acc',1.2);
    }else if(hit.key===earth){
     circle(x,y,size/2+3+hit.phase*6,null,tint,1.7);
    }else if(hit.key===callDown){
     // A target flash is keyed to an observed damage event, not to the
     // blast timer. The ground ring has its own, independent lifetime.
     circle(x,y,8+hit.phase*13,null,'#ffcf85',2);
    }else if(hit.key===wrath||hit.key==='zuus_lightning_bolt'){
     const s=(hit.target%2?-1:1),l=hit.key===wrath?1:.7;
     const bolt=[[0,0],[-7,-20],[3,-29],[-10,-40],[-5,-51],[-13,-57],[-7,-74]].map(([a,b])=>[x+s*a*l,y+b*l]);
     ctx.shadowBlur=8;ctx.shadowColor='#83c3ff';path(bolt,'#81b9ff99',4);path(bolt,'#e8faff',1.7);
    }else circle(x,y,5+hit.phase*15,null,tint,1.4);
    ctx.restore();
   }
   for(const {point,kind} of scene.runes?.values()||[]){
    const [x,y]=px(point);
    if(!inView([x,y],10))continue;
    reserve(x-9,y-9,18,18);
    place('battleHeroMark battleStatusTimer',x-9,y-9,'<span aria-label="神符">'+
     Replay.statusArtwork(kind)+'</span>','width:18px;height:18px;--mark-color:#ffd866;');
   }
   for(const m of scene.licks||[]){
    const a=px(m.origin),b=px(m.head),q=px(m.point),ink=m.rune?'#ffd866':m.ally?'#85ffcb':'#ff99a2';
    if(m.stage==='self'){
     circle(...q,size*.56+6*m.phase,'#ffc8ce1f','#ffacbe',2);
    }else{
     if(m.trail.length>1)path(m.trail.map(px),ink,2,[3,3]);
     path([a,b],'#451326df',5.5);
     path([a,b],'#ea607c',3.6);
     path([a,b],'#ffced8',1.1);
     circle(...b,3.3,'#ff9aaa','#842645',1);
     if(m.stage==='contact')circle(...q,m.target>=0?size*.6+1:8,null,ink,2);
    }
    const stage={self:'自放',out:'伸舌',contact:'接触',back:'收回'}[m.stage];
    label(lick,m.stage==='self'?q:a,3,1.45,art(lick),zoom>=2?title(lick)+' · '+stage:'',ink,m.cast);
   }
   for(const who of scene.purges){
    if(scene.itemControls.some(m=>m.purged&&m.target===who)||scene.krakenPurges?.some(q=>q.actor===who))continue;
    const pin=points.find(p=>p.i===who);
    if(pin)label('purge',[pin.u,pin.v],2,-1.4,'','驱散','#b3ffe3');
   }
   for(const m of scene.relocates??[]){
    const a=px(m.origin),b=px(m.dest),returning=m.phase===3;
    if(m.phase===2){
     if(!inView(a,11))continue;
     circle(...a,10,'#a2d7ff15','#b8dcfbc6',1.35,[4,3]);
     const text=m.remaining!=null?'返回 '+(m.remaining/1000).toFixed(1)+'秒':'返回点';
     label(relocate,a,7,-1.35,'',text,'#b8dcfb');
     continue;
    }
    const distance=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const ink=returning?'#b9d9ff':'#89f9e8';
    if(inView(a,7))circle(...a,6,null,ink+'b5',1.4,returning?[3,2]:[]);
    if(!inView(b,14))continue;
    circle(...b,7,ink+'20',ink,1.6,returning?[3,2]:[]);
    // The direction reflects both measured endpoints, but it is only a
    // brief local arrow at the arrival, never a map-spanning path.
    if(distance>=4){
     const trim=Math.min(25,distance*.40),tail=Math.min(56,distance);
     const local=d=>[b[0]+(a[0]-b[0])*d/distance,b[1]+(a[1]-b[1])*d/distance];
     const pathStart=local(tail),tip=local(trim);
     path([pathStart,tip],'#101a21',3.4);
     arrow(pathStart,tip,ink,1.9,returning);
    }
    const passenger=m.passenger==null?null:data.heroNames[m.passenger];
    const caption=(returning?'返回':'传送到达')+(passenger?' · '+name(passenger):'');
    label(relocate,b,3,-1.85,passenger?img('hero',passenger):'',caption,ink);
   }
   for(const c of scene.channels){
    const pin=points.find(q=>q.i===c.actor);
    if(c.key===illuminate&&c.point){
     const [u,v]=px(c.point),s=Math.round(size*.4);
     if(c.direction){
      const [x,y]=px(c.direction),d=Math.atan2(y-v,x-u);
      const at=l=>[u+Math.cos(d)*l,v+Math.sin(d)*l];
      arrow(at(s),at(Math.max(s+20,Math.min(78,850*unit))),color(c.key),1.7,true);
     }
     if(!inView([u,v],s))continue;
     if(c.detached){
      circle(u,v,s+1,'#fdcf5f35','#fff1ad',1.4,[4,2]);
      place('dazzleSpiritPortrait',u-s,v-s,'<span aria-label="光法灵魂">'+img('hero','keeper_of_the_light')+'</span>',
       'width:'+s*2+'px;height:'+s*2+'px;opacity:.62');
      reserve(u-s,v-s,s*2,s*2);
     }
     channelBar(c.detached||!pin?{u,v}:pin,c);
     continue;
    }
    if(c.key===tricks&&c.point){
     const [u,v]=px(c.point);
     if(inView([u,v],18))wardTimer({u,v},c,'绝杀秘技引导',color(c.key));
     continue;
    }
    if(c.key===bearReturn&&c.point){
     const [u,v]=px(c.point);
     if(inView([u,v],18))channelBar(bearPin??{u,v},c);
     continue;
    }
    if(c.key===relocate&&Object.hasOwn(c,'remaining')){
     const ink='#9af5eb';
     if(pin){
      const remaining=c.remaining!=null?(c.remaining/1000).toFixed(1)+'秒':'';
      const percent=c.normal>0?Math.round(clamp(c.elapsed/c.normal,0,1)*100):null;
      const label='重定位准备'+(remaining?' · '+remaining:'');
      const a=percent==null?'':' aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'"';
      const content='<span role="progressbar" aria-label="'+esc(label)+'"'+a+'>'+art(relocate)+
       '<b>'+esc(remaining)+'</b><i></i></span>';
      const style='--mark-color:'+ink+';--channel-progress:'+(percent??35)+'%;';
      pinAnnotation(pin,62,21,'battleWardTimer battleRelocatePrep',content,style,true,true)||
       pinAnnotation(pin,45,20,'battleWardTimer battleRelocatePrep',content,style,false,true);
     }
     if(c.dest){
      const a=px(c.dest);
      if(inView(a,14)){
       circle(...a,9,'#9af5eb23',ink,1.5,[3,2]);
       label(relocate,a,9,-1.1,'','目的地',ink);
      }
     }
     continue;
    }
    if(c.sbPrep){if(pin)wardTimer(pin,c,'幽冥一击','#cbb8ff');continue;}
    if(c.alch){
     const pct=Math.round(clamp(c.elapsed/c.normal,0,1)*100),ink=c.danger?'#ff8880':'#f4db79';
     const time=(c.remaining/1000).toFixed(1)+'秒';
     const name=c.danger?'满蓄 · 自爆 '+time:'摇药 '+time;
     if(pin)pinAnnotation(pin,82,21,'battleWardTimer battleRelocatePrep',
      '<span role="progressbar" aria-label="'+esc(name)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'">'+
      art(c.key)+'<b>'+esc(name)+'</b><i></i></span>','--mark-color:'+ink+';--channel-progress:'+pct+'%;',true,true);
     continue;
    }
    if(c.key===kisses){
     if(pin)wardTimer(pin,c,'蜥蜴绝吻','#ffd08b');
     continue;
    }
    if(c.key===deathWard&&c.remaining!=null){
     if(pin&&!c.interrupted)wardTimer(pin,c,'死亡守卫引导','#efbd86');
     continue;
    }
    if(c.key===spring&&monkeyBasics(c.actor,c.cast)||c.charge){
     if(pin)channelBar(pin,c);
     continue;
    }
    if(c.bar){
     if(pin)drawChannelBar(c,pin);
     if(!c.interrupted)drawChannelTarget(c,pin);
     continue;
    }
    if(c.interrupted){
     if(pin)label(c.key,[pin.u,pin.v],2,-1,art(c.key),'提前结束');
     continue;
    }
    if(pin){
     if(c.truncated)label(c.key,[pin.u,pin.v],1,-1,art(c.key),'录像结束');
     const frac=c.normal>0?Math.min(1,c.elapsed/c.normal):.33;
     const a=c.normal>0?-Math.PI/2:c.elapsed/200;
     ctx.beginPath();ctx.arc(pin.u,pin.v,size/2+3,a,a+tau*frac);
     ctx.strokeStyle=color(c.key);ctx.lineWidth=2.5;ctx.stroke();
    }
    if(c.dest){
     const a=px(c.dest);circle(...a,10,'#7de9fb26','#9cf1ff',1.4,[3,3]);label(c.key,a,5,-1,'','传送');
    }
   }

   // Place the summary only on a clear edge. Never cover live pins.
   let floor=h;
   for(const card of scene.cards){
    const anchor=px(card.point);
    if(!inView(anchor,120))continue;
    const bw=Math.min(w-14,358),bh=h<240?36:44;
    let y=floor-bh-7;
    if(!free((w-bw)/2,y,bw,bh)){
     const narrow=Math.min(bw,194);
     const at=[7,w-narrow-7].find(x=>free(x,y,narrow,bh));
     if(at===undefined){
      label(card.key,anchor,0,1.35,art(card.key),card.count+' 人受控');
      continue;
     }
     place('battleCard compact',at,y,art(card.key)+'<b>'+esc(title(card.key))+'</b><strong>'+card.count+' 人受控</strong>','width:'+narrow+'px;height:'+bh+'px');
     reserve(at,y,narrow,bh);
    }else{
     const timer=card.remaining>0?'<small>剩余 '+(card.remaining/1000).toFixed(1)+' 秒</small>'+
      '<i style="width:'+clamp(card.remaining/card.normal*100,0,100)+'%"></i>':'';
     place('battleCard',(w-bw)/2,y,art(card.key)+'<b>'+esc(title(card.key))+'</b><strong>'+card.count+' 人受控</strong>'+timer,
      'width:'+bw+'px;height:'+bh+'px');
     reserve((w-bw)/2,y,bw,bh);
    }
    floor=y;
   }
   if(zoom>1.01){
    const length=[100,250,500,1000,2000,3000,5000].find(n=>n*unit>=32)||5000;
    const bw=length*unit;
    const x=w-10-Math.max(52,bw),y=floor-28;
    if(free(x,y,Math.max(52,bw),22)){
     reserve(x,y,Math.max(52,bw),22);
     place('battleScale',x,y,length+' 单位<i style="width:'+bw+'px"></i>','width:'+Math.max(52,bw)+'px');
    }
   }
   for(const ground of scene.ground)label('item_aegis',px(ground),3,.5,art('item_aegis'),'落地');
   for(const r of scene.revivals??[]){
    const a=px(r.point);
    label(r.key,inView(a)?a:[w/2,1],1,-Math.PI/2,art(r.key),'先天复活','#98efb4');
   }
   for(const g of scene.globals){
    const a=g.point&&px(g.point),pic=g.h>=0&&['death','shield','buyback','aegis'].includes(g.g)?img('hero',data.heroNames[g.h]):'';
    const text=g.g==='roshan'?'肉山被击杀':g.title;
    if(a&&inView(a,2)){
     circle(...a,7,'#181421d9','#ffe7b1',1.3);
     path([[a[0]-3,a[1]-3],[a[0]+3,a[1]+3]],'#ffe7b1',1.3);
     path([[a[0]-3,a[1]+3],[a[0]+3,a[1]-3]],'#ffe7b1',1.3);
    }
    label(g.g,a&&inView(a)?a:[w/2,1],1,Math.PI/2,pic,text,'#ffe5af');
   }
   if(!model.enhanced&&zoom===1)place('battleLegacy',7,h-25,'重新解析原始录像可看战斗效果');
   // Leave the ring and connecting line clear of skill labels. Sample
   // from a visible end so even a cross-map charge costs one screenful.
   for(const {a,b,r} of guides){
    reserve(b[0]-r,b[1]-r,2*r,2*r);
    const [start,end]=inView(a,12)?[a,b]:[b,a];
    const dx=end[0]-start[0],dy=end[1]-start[1],length=Math.hypot(dx,dy);
    for(let d=0;d<length;d+=10){
     const pt=[start[0]+dx*d/length,start[1]+dy*d/length];
     if(!inView(pt,12))break;
     reserve(pt[0]-5,pt[1]-5,10,10);
    }
   }
   const placed=new Set(),named=new Set();
   for(const {k,at,priority,tilt,icon,text,tint,cast} of requests.sort((a,b)=>a.priority-b.priority)){
    const token=k+':'+Math.round(at[0])+':'+Math.round(at[1]);
    if(placed.has(token)&&priority>1)continue;
    let done=false;
    // When an effect already has a caption, retain the icon at its
    // caster. Separate casts of the same spell still get their own labels.
    const compact=cast!=null&&named.has(cast)&&icon;
    for(const caption of compact?['']:icon&&text&&priority>1?[text,'']:[text]){
     const s=Array.from(caption).slice(0,10).join('');
     ctx.font='bold 11px sans-serif';
     const bw=Math.ceil(ctx.measureText(s).width)+(icon?21:0)+(s?13:3),bh=icon?23:20;
     for(const distance of [32,49,66,88,115]){
      for(const delta of [0,.55,-.55,1.1,-1.1,1.65,-1.65,2.2,-2.2,2.75,-2.75,Math.PI]){
       const a=tilt+delta;
       const x=clamp(at[0]+(distance+bw*.37)*Math.cos(a)-bw/2,4,w-bw-4);
       const y=clamp(at[1]+(distance+bh*.37)*Math.sin(a)-bh/2,4,h-bh-4);
       if(!free(x,y,bw,bh))continue;
       const b=[clamp(at[0],x+3,x+bw-3),clamp(at[1],y+3,y+bh-3)];
       if(priority!==1||at[1]!==1)path([at,b],tint+'b8',.95);
       reserve(x,y,bw,bh);
       place('battleLabel',x,y,icon+esc(s),'--accent:'+tint+';height:'+bh+'px;width:'+bw+'px');
       if(cast!=null&&s)named.add(cast);
       placed.add(token);done=true;break;
      }
      if(done)break;
     }
     if(done)break;
    }
   }
   while(labels.children.length>markups.length)labels.lastChild.remove();
   for(const [i,m] of markups.entries()){
    const el=labels.children[i]||labels.appendChild(document.createElement('span'));
    if(el.className!==m.cls)el.className=m.cls;
    if(el.layout!==m.layout){el.style.cssText=m.layout;el.layout=m.layout}
    if(el.markup!==m.html){el.innerHTML=m.html;el.markup=m.html}
   }
  }
  return {draw,settings,reset,updatePins};
 }
 return {mount,badge};
})();
