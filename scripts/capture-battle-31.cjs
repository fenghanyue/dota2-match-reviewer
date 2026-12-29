// Production replay page, offline icons, pinned real matches. Screenshots use
// a fresh storage context per match. Every frame goes through the time slider.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [dir,out,only]=process.argv.slice(2);
if(!dir||!out)throw Error('Usage: node scripts/capture-battle-31.cjs <exports> <out> [hero key]');
const web=path.resolve(__dirname,'../web'),origin='http://localhost';
const results=[],errors=[];
fs.mkdirSync(out,{recursive:true});
// The fourth field is an optional fixed camera centre or a hero to follow.
// The fifth selects a frame for the controls. The last selects a team view.
const matches=[
 ['legion_commander','9165034472',[
  [668.799,'duel-before',8],
  [668.800,'duel-start',8,null,'duel'],
  [669.200,'duel-odds',8,null,'overwhelming_odds'],
  [669.200,'duel-dire',8,null,null,'dire'],
  [669.200,'duel-radiant',8,null,null,'rad'],
  [671.566,'duel-last',8],
  [671.567,'duel-won',8],
  [673.800,'duel-clear',8]
 ]],
 ['legion_commander','9166522899',[
  [1020.800,'duel-sniper',8,'sniper'],
  [1024.200,'duel-sniper-won',8,'sniper']
 ]],
 ['legion_commander','9168299959',[
  [1667.050,'duel-necro',8],
  [1669.200,'press-victory',8,null,'press_the_attack'],
  [1671.300,'press-timer',8],
  [1674.133,'press-ended',8],
  [1846.850,'press-group',6],
  [1849.150,'press-group-timers',6],
  [2340.420,'press-auto-pair',8],
  [2406.850,'odds-shard',8]
 ]],
 ['legion_commander','9167091610',[
  [1662.400,'duel-cast-only',8]
 ]],
 ['kez','9166429977',[
  [0,'kez-opening',8],
  [7.700,'echo-cast',7,[17400,13740]],
  [7.830,'echo-first',7,[17400,13740],'echo_slash'],
  [8.500,'echo-between',7,[17400,13740]],
  [9.130,'echo-second',7,[17400,13740]],
  [183.820,'sai-before',8],
  [183.900,'sai-switch',8,null,'switch_weapons'],
  [184.100,'sai-parry',8,null,'shodo_sai'],
  [185.567,'sai-end',8],
  [205.913,'claw-unit-flight',8],
  [205.980,'claw-unit-attached',8,null,'grappling_claw'],
  [206.100,'claw-unit-land',8],
  [593.350,'veil-wave',6,null,'ravens_veil'],
  [593.500,'veil-first',6],
  [593.720,'veil-second',6],
  [593.720,'veil-hidden',6,null,null,'rad'],
  [593.720,'veil-own',6,null,null,'dire'],
  [594.010,'veil-third',6],
  [594.170,'veil-toss',6],
  [594.380,'veil-silence',6],
  [769.820,'claw-tree-flight',8],
  [770.050,'claw-tree-attached',8],
  [770.700,'claw-tree-land',8],
  [1007.600,'katana-control',8,'omniknight','kazurai_katana'],
  [1007.800,'katana-end',8],
  [1744.250,'rush-on',8,null,'falcon_rush'],
  [1892.232,'dance-before',8],
  [1892.400,'dance-charge',8],
  [1893.300,'dance-one',8,null,'raptor_dance'],
  [1893.600,'dance-two',8],
  [1893.900,'dance-three',8],
  [1894.200,'dance-four',8],
  [1894.500,'dance-five',8],
  [1895.000,'dance-end',8],
  [2164.650,'rush-dash',8]
 ]],
 ['kez','9166828402',[
  [2678.067,'parry-start',8],
  [2678.170,'parry-stun',8],
  [2678.240,'parry-cancel',8],
  [2678.534,'parry-end',8]
 ]],
 ['clinkz','9165769863',[
  [1169.933,'barrage-aim',7],
  [1170.060,'barrage-one',7],
  [1170.780,'barrage-mid',7,null,'burning_barrage'],
  [1171.700,'barrage-six',7],
  [1171.967,'barrage-flying',7],
  [1172.800,'barrage-clear',7],
  [1945.800,'walk-fade',8],
  [1946.500,'walk-invisible',8,null,'wind_walk'],
  [1954.580,'walk-pact',8],
  [1960.766,'walk-last',8],
  [1954.580,'walk-hidden',8,null,null,'dire'],
  [1960.850,'walk-archers',8],
  [1960.850,'walk-fog',8,null,null,'dire'],
  [1961.250,'walk-reappear',8,null,null,'dire'],
  [1962.220,'walk-strafe',8,null,'strafe'],
  [1963.800,'walk-strafe-end',8],
  [2376.260,'barrage-partial',7],
  [2376.560,'barrage-two',7],
  [2376.700,'barrage-interrupted',7],
  [2377.600,'barrage-partial-end',7]
 ]],
 ['clinkz','9166249886',[
  [2651.180,'barrage-short',8],
  [2651.233,'barrage-short-end',8]
 ]],
 ['clinkz','9167449899',[
  [3827.380,'army-start',8,[20572,20072]],
  [3827.650,'army-growing',8,[20572,20072]],
  [3828.150,'army-full',8,[20572,20072],'burning_army'],
  [4019.450,'army-second-start',8,[21989,19696]],
  [4019.750,'army-second-growing',8,[21989,19696]],
  [4020.150,'army-second-full',8,[21989,19696]],
  [4023.350,'army-coexist',8,[21950,19450]]
 ]],
 ['jakiro','9170099995',[
  [1328.000,'ice-warning',8,[10025,13320]],
  [1328.200,'ice-first',8,[10025,13320],'ice_path'],
  [1328.950,'pyre-advance',8,[10025,13320],'macropyre'],
  [1329.150,'ice-third',8,[10025,13320]],
  [1329.700,'ice-four',8,[10025,13320],'ice_path'],
  [1329.900,'ice-two',8,[10025,13320]],
  [1330.800,'ice-one',8,[10025,13320]],
  [1331.400,'ice-free',8,[10025,13320]],
  [1332.200,'pyre-alone',8,[10025,13320]]
 ]],
 ['jakiro','9165769863',[
  [123.800,'breath-frost',8,[11340,21230]],
  [124.130,'breath-unit',8,[11340,21230],'dual_breath'],
  [124.400,'breath-fire',8,[11340,21230]],
  [458.990,'breath-ground',8,[10680,20280],'dual_breath'],
  [2321.900,'pyre-walls',8,[22880,17820]],
  [2322.200,'pyre-burn',8,[22880,17820]],
  [2323.500,'pyre-slow',8,[22880,17820],'macropyre'],
  [2325.100,'pyre-late',8,[22880,17820]],
  [2325.250,'pyre-tail',8,[22880,17820]],
  [2336.633,'pyre-end',8,[22880,17820]],
  [2788.300,'breath-talent',8,[22290,21370]]
 ]],
 ['phantom_assassin','9166249949',[
  [546.866,'blur-before',8,[12200,22900]],
  [546.867,'blur-start',8,[12200,22900],'blur'],
  [547.732,'blur-own',8,[12200,22900],null,'dire'],
  [547.732,'blur-hidden',8,[12200,22900],null,'rad'],
  [547.733,'blur-exposed',8,[12200,22900],null,'rad'],
  [547.733,'blur-active-only',8,[12200,22900]],
  [547.800,'blur-end',8,[12200,22900]],
  [2952.600,'dagger-start',8,[14300,12800]],
  [2952.733,'dagger-air',8,[14300,12800],'stifling_dagger'],
  [2952.800,'dagger-two',8,[14300,12800]],
  [2952.967,'dagger-three',8,[14300,12800]],
  [2953.500,'dagger-end',8,[14300,12800]],
 ]],
 ['phantom_assassin','9169199960',[
  [905.732,'strike-before',8,[15550,15080]],
  [905.8,'strike-enemy',8,[15550,15080],'phantom_strike'],
  [906.333,'strike-gap',8,[15550,15080]],
  [908.300,'strike-ally',8,[15200,15700]],
  [908.833,'strike-end',8,[15200,15700]]
 ]],
 ['phantom_assassin','9165149911',[
  [136.05,'strike-creep',8,[11440,22320]],
  [321.800,'strike-neutral',8,[9950,23940]],
  [321.800,'strike-hidden',8,[9950,23940],null,'rad'],
  [2081.53,'dagger-chase',8,[10900,13050]],
  [2081.633,'dagger-dodge',8,[10900,13050]]
 ]],
 ['phantom_assassin','9169949906',[
  [3136.366,'fan-before',8,[16320,12600]],
  [3136.400,'fan-first',8,[16320,12600]],
  [3136.600,'fan-second',8,[16320,12600]],
  [3136.867,'fan-three',8,[16320,12600],'fan_of_knives'],
  [3137.100,'fan-willow',8,[16320,12600]],
  [3138.900,'fan-tiny',8,[16320,12600]],
  [3140.600,'fan-end',8,[16320,12600]]
 ]],
 ['dark_seer','9166522313',[
  [27.090,'shell-before',8,[22718,12406]],
  [27.200,'shell-creep',8,[22718,12406],'ion_shell'],
  [37,'shell-two',7,[22250,11050]],
  [47.450,'shell-self',8],
  [82.500,'shell-ally',8,'bounty_hunter'],
  [1469.900,'surge-start',7,'storm_spirit'],
  [1475.330,'surge-hit',6,[15480,16300],'surge'],
  [1475.900,'surge-residue',6,[15480,16300]],
  [1482.600,'surge-end',6,[15480,16300]],
 ]],
 ['dark_seer','9169999913',[[2742,'surge-three',8]]],
 ['dark_seer','9167699873',[
  [1920.790,'vacuum-before',7,[19980,17880]],
  [1920.920,'vacuum-pull',7,[19980,17880],'vacuum'],
  [1921.160,'wall-start',7,[19980,17880]],
  [1921.280,'wall-contact',7,[19980,17880],'wall_of_replica'],
  [1921.410,'wall-settle',7,[19980,17880]],
  [1922.600,'wall-copies',7,[19980,17880]],
  [1923.610,'wall-death',7,[19980,17880]],
  [1926.880,'wall-clear',7,[19980,17880]],
 ]],
 ['dark_seer','9166909862',[
  [2249.410,'punch-start',8,[15900,22250]],
  [2249.720,'punch-copy',8,[15900,22250],'normal_punch'],
  [2250.030,'punch-stun',8,[15900,22250]],
  [2250.110,'punch-end',8,[15900,22250]],
  [2255.680,'punch-expire',8,[15900,22250]],
  [2484.760,'punch-illusion',8,[19800,17700]],
 ]],
 ['earthshaker','9165149911',[
  [1104.060,'fissure-before',7,[9430,18030]],
  [1104.180,'fissure-form',7,[9430,18030],'fissure'],
  [1108.380,'fissure-shock',7,[9430,18030],'aftershock'],
  [1111.570,'fissure-end',7,[9430,18030]],
 ]],
 ['earthshaker','9166522960',[
  [1482.433,'totem-start',7,[22520,21500]],
  [1482.970,'totem-leap',7,[22520,21500],'enchant_totem'],
  [1483.590,'totem-land',7,[22520,21500]],
  [1502.530,'totem-self',8],
  [1503.170,'totem-spent',8],
  [2193.840,'totem-interrupted',7,[14708,12147]],
 ]],
 ['earthshaker','9165769863',[
  [1818.600,'echo-blink',6],
  [1818.685,'echo-start',6],
  [1818.850,'echo-hits',6,null,'echo_slam'],
  [1818.940,'echo-late',6],
  [1820.330,'echo-end',6],
 ]],
 ['shredder','9166565166',[
  [514.70,'chakram-launch',6,[10360,19850]],
  [516,'chakram-spin',6,[10360,19850],'chakram'],
  [517.40,'chakram-recall',6,[10360,19850]],
  [517.61,'chakram-gone',6,[10360,19850]],
  [605.350,'early-out',7,[11130,22650]],
  [605.750,'early-back',7,[11130,22650],'chakram'],
  [605.930,'early-last-command',7,[11130,22650]],
  [606.200,'early-gone',7,[11130,22650]],
  [630.70,'auto-out',7,[11700,24500]],
  [631.18,'auto-return-hit',7,[11700,24500]],
  [631.45,'auto-return',7,[11700,24500]],
  [631.81,'auto-gone',7,[11700,24500]],
  [1052.35,'chain-miss',8,[13400,17600]],
  [1052.61,'chain-miss-end',8,[13400,17600]],
  [1059.520,'chain-extend',8,[15600,17720],'timber_chain'],
  [1059.720,'chain-tree',8,[15600,17720]],
  [1059.820,'chain-hit',8,[15600,17720],'whirling_death'],
  [1059.99,'chain-move',8,[15600,17720]],
  [1060.180,'chain-end',8,[15600,17720]],
  [1222.92,'chain-before-interrupt',8,[19600,14500]],
  [1223.18,'chain-interrupted',8,[19600,14500]],
  [1235.300,'rapid-out',6,[16350,16200]],
  [1235.550,'rapid-recall',6,[16350,16200]],
  [1236.600,'rapid-end',6,[16350,16200]]
 ]],
 ['storm_spirit','9166522313',[
  [27.75,'remnant-before',8,[15878,15874]],
  [28.55,'remnant-hit',8,[15878,15874],'static_remnant'],
  [28.95,'remnant-end',8,[15878,15874]],
  [407.59,'ball-start',8,[11380,21560]],
  [407.82,'ball-arc',8,[11380,21560],'ball_lightning'],
  [408.02,'ball-stop',8,[11380,21560]],
  [408.32,'ball-end',8,[11380,21560]],
  [611.05,'single-vortex',8,null,'electric_vortex'],
  [611.90,'single-end',8],
  [760.400,'mana-ball',8,[20860,11090]],
  [760.467,'mana-stop',8,[20860,11090]],
  [1139.10,'remnant-expired',8,[15471,21311]]
 ]],
 ['storm_spirit','9166909862',[
  [2261.77,'overload',6,null,'overload'],
  [2795.111,'scepter-vortex',8,[22404,18823],'electric_vortex'],
  [2795.45,'scepter-dispel',8,[22404,18823]],
  [2797.14,'scepter-end',8,[22404,18823]]
 ]],
 ['storm_spirit','9167099957',[
  [3196.65,'long-start',4],
  [3197.65,'long-middle',4],
  [3198.177,'long-hit-1',8,[12163,12600]],
  [3198.25,'long-hit-2',8,[12163,12600]],
  [3198.35,'long-hit-3',8,[12163,12600]],
  [3198.45,'long-overlap',8,[12163,12600],'electric_vortex'],
  [3198.55,'long-stop',8,[12163,12600]],
  [3199.30,'long-talent',8,[12332,12757]],
  [3199.72,'long-immunity-end',8,[12163,12600]],
  [3201.15,'long-end',8,[12163,12600]]
 ]],
 ['windrunner','9165034472',[
  [51.15,'shackle-air',8,'legion_commander','shackleshot'],
  [51.65,'shackle-pair',8,'legion_commander','shackleshot'],
  [53.38,'shackle-end',8,'legion_commander'],
  [92.55,'shackle-tree',8,'legion_commander'],
  [94.56,'power-full',8],
  [94.67,'power-full-release',8],
  [149.75,'short-stun',8,'zuus'],
  [151.10,'power-charge',8,[23200,10300],'powershot'],
  [151.235,'power-release',8,[23200,10300]],
  [151.30,'power-hit',8,[23200,10300]],
  [152.30,'power-end',8,[23200,10300]],
  [552.25,'focus-hero',7,[21900,10750],'focusfire'],
  [553.80,'focus-hero-end',7,[21900,10750]],
  [792.066,'focus-visible',8,[18450,16950],null,'rad'],
  [792.067,'focus-fog',8,[18450,16950],null,'rad'],
  [793.000,'focus-reacquired',8,[18450,16950],null,'rad'],
  [937.68,'shackle-neutral',8,'legion_commander'],
  [1281.166,'windrun-dispel',8],
  [1281.167,'windrun-dispel-end',8],
  [2018,'shackle-siege',8,'legion_commander']
 ]],
 ['windrunner','9166189874',[
  [609.25,'focus-tower',6,[10152,18967],'focusfire'],
  [613.3,'focus-tower-end',6,[10152,18967]],
  [2546.45,'gale-start',6,[16516,16786],'gale_force'],
  [2547.50,'gale-wind',6,[16516,16786]],
  [2549.46,'gale-end',6,[16516,16786]]
 ]],
 ['windrunner','9168899966',[
  [2495.15,'windrun',6,null,'windrun'],
  [2501.70,'windrun-last',6],
  [2501.87,'windrun-end',6]
 ]]
];
async function open(browser,id){
 const page=await browser.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 page.on('pageerror',e=>errors.push([id,e.message]));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),file=path.resolve(web,'.'+url.pathname);
  if(url.origin!==origin||!file.startsWith(web+path.sep))return route.abort();
  if(url.pathname==='/import/'+id+'/replay.json')return route.fulfill({path:path.join(dir,id+'.json'),contentType:'application/json'});
  return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404});
 });
 await page.goto(origin+'/replay.html?source=import&matchId='+id);
 await page.waitForFunction(id=>typeof battle!=='undefined'&&battle?.enhanced&&String(data.id)===id,id,{timeout:60000});
 return page;
}
async function frame(page,hero,[time,stem,zoom,focus,,side='all']){
 const result=await page.evaluate(({hero,t,z,focus,side})=>{
  stop();setView(side);
  const range=document.querySelector('#seek');
  range.value=t;range.dispatchEvent(new Event('input'));range.dispatchEvent(new Event('change'));
  if(Math.abs(seekTime-t)>1e-6||battle.p.skillMode!=='default'||Object.keys(battle.p.overrides).length||
     JSON.stringify(battle.p.layers)!==JSON.stringify(BattleIndex.defaults().layers))
   throw Error('unexpected timeline or preferences at '+t);
  setZoom(z);
  const ms=Math.round(t*1000),scene=battle.at(t,side);
  const centre=Array.isArray(focus)?focus:battle.hero(data.heroNames.indexOf(focus||hero),ms,'all');
  if(!centre)throw Error('missing camera target at '+t);
  const [x,y]=pos(...centre);manualCamera=true;follow=false;
  panX=.5-x*z/100;panY=.5-y*z/100;renderMap();
  const keys={};
  for(const [layer,rows] of Object.entries(scene)){
   // Lists and per-hero maps coexist with single optional objects (Spirit Bear).
   const entries=typeof rows?.values==='function'?[...rows.values()].flat():[rows];
   const effects=entries.map(o=>o?.skill||o?.key).filter(k=>k?.includes?.(hero+'_'));
   if(effects.length)keys[layer]=effects;
  }
  const marks=[...document.querySelectorAll('.map [aria-label]')].map(e=>e.getAttribute('aria-label'));
  const count=s=>document.querySelectorAll('.map '+s).length;
  const ui={
   weapon:count('.kezWeapon'),kez:scene.kez?.map(s=>s.kind==='state'?s.text:
    s.kind==='wave'?'wave'+s.number:s.kind==='hook'?(s.tree?'tree':'unit')+(s.latched?'Latch':'Flight'):s.kind),
   hits:scene.hits.filter(r=>r.key==='kez_echo_slash').map(r=>data.heroNames[r.target]).sort(),
   preparing:scene.channels.some(r=>r.key==='kez_raptor_dance'&&r.bar),
   archers:scene.clinkzArchers?.map(r=>r.handle).sort(),walk:scene.skillTimers.get('modifier_clinkz_wind_walk')?.label,
   channel:scene.channels.some(r=>r.key==='clinkz_burning_barrage'&&r.bar&&!r.interrupted),
   arrows:scene.flights.filter(f=>f.barrage).length,
   legion:scene.legion?.map(c=>[c.kind,c.radius??c.bonus??data.heroNames[c.target]]),
   duel:count('.legionDuel'),win:count('.legionWin'),press:count('.legionPress'),
   ball:count('.battleLightning'),pull:count('.mapStateDetail-storm-pull small'),immune:count('.mapStateDetail-storm-immune small'),
   focus:count('.battleFocusTarget'),run:count('.mapStateDetail-wr-run small'),
   shackle:count('.mapStateDetail-wr-shackle small'),stun:count('.mapStateDetail-wr-stun'),
   blur:count('.battleBlur'),breaks:count('.mapStateDetail-pa-break small'),
   pa:count('.marker[data-pick="'+data.heroNames.indexOf('phantom_assassin')+'"]'),
   jumps:scene.moves.filter(z=>z.key==='phantom_assassin_phantom_strike').map(z=>z.relation),
   shell:count('.mapStateDetail-shell'),surge:count('.mapStateDetail-surge'),copies:count('.seerCopy'),
   punch:count('.mapStateDetail-punch-stun'),patches:scene.seerUnits.filter(u=>u.radius).length,
   leap:count('.battleLeap'),totem:count('.mapStateDetail-totem'),quake:count('.mapStateDetail-shaker-stun'),
   echo:document.querySelector('.map').textContent.includes('回音击命中 4 人'),
   charge:count('.battleChannelBar [role="progressbar"]'),
   ice:count('.mapStateDetail-jakiro-stun small'),slow:count('.mapStateDetail-jakiro-slow'),burn:count('.mapStateDetail-jakiro-burn')};
  return {centre,keys,marks,ui,side};
 },{hero,t:time,z:zoom,focus,side});
 await page.waitForFunction(()=>{
  if(!document.querySelector('.map-bg')?.naturalWidth||![...document.images].every(i=>i.complete))return false;
  const layer=document.querySelector('#mapTiles');
  if(!layer||layer.hidden)return false;
  const c=document.createElement('canvas');c.width=c.height=24;
  const ctx=c.getContext('2d');ctx.drawImage(layer,0,0,24,24);
  const rgba=ctx.getImageData(0,0,24,24).data;
  let opaque=0;
  for(let i=3;i<rgba.length;i+=4)if(rgba[i]>240)opaque++;
  return opaque>24*24*.85;
 },null,{polling:100,timeout:30000});
 await page.screenshot({path:path.join(out,stem+'.jpg'),quality:94,animations:'disabled'});
 return result;
}
// Test drawn badges as well as the indexed canvas data. Check both sides
// of expiry and ensure all three recall commands share one physical disc.
function verify(stem,{ui,keys}){
 if(ui.kez){
  const has=(name,present=true)=>assert.equal(ui.kez.includes(name),present,stem+' '+name);
  if(stem==='echo-first'||stem==='echo-second'){
   has(stem==='echo-first'?'wave1':'wave2');
   assert.deepEqual(ui.hits,stem==='echo-first'?['antimage','pudge']:['antimage']);
  }
  if(stem.startsWith('sai-')||stem.startsWith('parry-'))
   has('guard',['sai-parry','parry-start','parry-stun'].includes(stem));
  if(stem.startsWith('parry-'))has('招架眩晕',['parry-stun','parry-cancel'].includes(stem));
  if(stem.startsWith('claw-')){
   const target=stem.includes('tree')?'tree':'unit';
   has(target+'Flight',stem.endsWith('flight'));has(target+'Latch',stem.endsWith('attached'));
  }
  if(stem==='veil-hidden'||stem==='veil-own')assert.equal(ui.weapon,Number(stem==='veil-own'));
  if(stem==='katana-control'||stem==='katana-end')has('锁定',stem==='katana-control');
  if(stem==='rush-on')has('天隼冲击');
  if(stem==='rush-dash')has('dash');
  if(stem.startsWith('dance-')){
   const round=['one','two','three','four','five'].indexOf(stem.slice(6))+1;
   assert.deepEqual(ui.kez.filter(k=>k.startsWith('wave')),round?['wave'+round]:[],stem);
   assert.equal(ui.preparing,stem==='dance-charge',stem);
  }
 }
 if(ui.archers){
  assert.equal(ui.archers.length,new Set(ui.archers).size,stem);
  if(stem.startsWith('barrage-')){
   assert.equal(ui.channel,!['barrage-flying','barrage-clear','barrage-interrupted','barrage-short-end','barrage-partial-end'].includes(stem),stem);
   if(stem==='barrage-interrupted')assert.equal(ui.arrows,2);
   if(stem==='barrage-short-end')assert.equal(ui.arrows,1);
   if(stem==='barrage-clear'||stem==='barrage-partial-end')assert.equal(ui.arrows,0);
  }
  if(stem==='walk-fade')assert.equal(ui.walk,'渐隐');
  if(stem==='walk-pact'||stem==='walk-invisible')assert.equal(ui.walk,'隐身');
  if(stem==='walk-hidden')assert.equal(ui.walk,undefined);
  if(stem==='walk-fog')assert.equal(ui.archers.length,3);
  if(['walk-archers','walk-strafe','walk-reappear'].includes(stem))assert.equal(ui.archers.length,4,stem);
  if(stem==='army-full'||stem==='army-second-full')assert.ok(ui.archers.length>=6,stem);
  if(stem==='army-coexist')assert.ok(ui.archers.length>6,stem);
 }
 if(ui.legion&&/^(duel-|press-|odds-)/.test(stem)){
  const cues=kind=>ui.legion.filter(c=>c[0]===kind).map(c=>c[1]);
  assert.equal(ui.duel,cues('duel').length,stem);
  assert.equal(ui.press,cues('press').length,stem);
  assert.equal(ui.win,cues('winner').length,stem);
  if(['duel-start','duel-odds','duel-last','duel-sniper','duel-necro'].includes(stem))assert.equal(ui.duel,1,stem);
  if(['duel-before','duel-won','duel-sniper-won','duel-clear','duel-cast-only','press-victory'].includes(stem))assert.equal(ui.duel,0,stem);
  if(stem==='duel-odds')assert.deepEqual(cues('odds'),[600]);
  if(stem==='odds-shard')assert.deepEqual(cues('odds'),[700]);
  if(stem.endsWith('-won'))assert.deepEqual(cues('winner'),[10]);
  if(stem==='press-victory')assert.deepEqual(cues('winner'),[30]);
  if(stem==='press-group'||stem==='press-victory')assert.deepEqual(cues('pressArea'),[500]);
  if(stem.startsWith('press-group'))assert.equal(ui.press,3,stem);
  if(stem==='press-timer'||stem==='press-victory')assert.equal(ui.press,1,stem);
  if(stem==='press-auto-pair'){assert.equal(ui.press,2);assert.deepEqual(cues('pressArea'),[500]);assert.deepEqual(cues('winner'),[30]);}
  if(stem==='press-ended')assert.equal(ui.press,0,stem);
 }
 if(stem.startsWith('blur-'))assert.equal(ui.blur,Number(['blur-start','blur-own'].includes(stem)),stem);
 if(stem==='blur-hidden'||stem==='strike-hidden'){assert.equal(ui.pa,0);assert.equal(ui.jumps.length,0)}
 if(stem==='blur-exposed')assert.equal(ui.pa,1);
 if(stem.startsWith('strike-')){
  const relation=({'strike-enemy':'enemy','strike-ally':'ally','strike-creep':'enemy','strike-neutral':'neutral'})[stem];
  assert.deepEqual(ui.jumps,relation?[relation]:[],stem);
 }
 if(stem.startsWith('fan-')){
  const n={'fan-before':0,'fan-first':1,'fan-second':2,'fan-three':3,'fan-willow':2,'fan-tiny':1,'fan-end':0};
  assert.equal(ui.breaks,n[stem],stem);
  assert.equal(keys.areas?.filter(k=>k.endsWith('fan_of_knives')).length||0,Number(['fan-first','fan-second','fan-three'].includes(stem)));
 }
 if(stem==='dagger-dodge'){assert.equal(keys.daggerEnds?.length,1);assert.ok(!keys.hits)}
 if(stem==='dagger-air')assert.equal(keys.flights.length,6);
 if(stem==='totem-leap'){assert.equal(ui.leap,1);assert.equal(ui.totem,0)}
 if(stem==='totem-self'||stem==='totem-land'){assert.equal(ui.leap,0);assert.equal(ui.totem,1)}
 if(stem==='totem-spent')assert.equal(ui.totem,0);
 if(stem==='echo-hits'||stem==='echo-late'){assert.equal(ui.quake,1);assert.ok(ui.echo,stem)}
 if(stem==='fissure-form')assert.equal(ui.quake,1);
 if(stem==='surge-three')assert.equal(ui.surge,3);
 if(stem==='surge-residue'){assert.equal(ui.surge,0);assert.ok(ui.patches)}
 if(stem==='wall-contact'||stem==='wall-settle')assert.equal(ui.copies,4);
 if(stem==='wall-death')assert.equal(ui.copies,3);
 if(stem==='punch-stun')assert.equal(ui.punch,1);
 if(stem==='punch-end')assert.equal(ui.punch,0);
 if(stem==='shell-self'||stem==='shell-ally')assert.ok(ui.shell);
 const count=(layer,key)=>keys[layer]?.filter(k=>k===key).length||0;
 if(stem.startsWith('breath-'))
  assert.equal(count('areas','jakiro_dual_breath'),['breath-frost','breath-fire'].includes(stem)?1:2,stem);
 if(stem.startsWith('ice-')){
  const n={warning:0,first:2,third:3,four:4,two:2,one:1,free:0}[stem.slice(4)];
  assert.equal(ui.ice,n,stem);assert.equal(count('areas','jakiro_ice_path'),1,stem);
 }
 if(stem.startsWith('pyre-')){
  assert.equal(count('areas','jakiro_macropyre'),stem==='pyre-end'?0:['pyre-alone','pyre-advance'].includes(stem)?1:3,stem);
  if(stem==='pyre-burn')assert.equal(ui.burn,2);
  if(stem==='pyre-slow'){assert.equal(ui.slow,1);assert.equal(ui.burn,3)}
  if(stem==='pyre-late'){assert.equal(ui.ice,0);assert.equal(ui.slow,1)} // Rage blocks Ice Path.
  if(stem==='pyre-tail'){assert.equal(ui.ice,0);assert.equal(ui.slow,1)}
 }
 const saw='shredder_chakram',chain='shredder_timber_chain',remnant='storm_spirit_static_remnant';
 const disc=count('flights',saw)+count('areas',saw);
 assert.ok(disc<=1,stem+' has a second disc');
 if(/^(chakram|early|auto|rapid)-/.test(stem))assert.equal(disc,/gone|end/.test(stem)?0:1,stem);
 if(stem==='chain-extend')assert.equal(count('flights',chain),1);
 if(stem==='chain-hit'){
  assert.equal(count('moves',chain),1);assert.equal(count('hits',chain),1);
  assert.equal(count('areas','shredder_whirling_death'),1);
 }
 if(stem==='chain-end')assert.equal(count('moves',chain),0);
 if(stem.startsWith('remnant-'))assert.equal(count('areas',remnant),Number(stem==='remnant-hit'));
 if(stem==='long-overlap'||stem==='long-stop'||stem==='scepter-vortex')assert.equal(ui.pull+ui.immune,3,stem);
 if(stem==='long-overlap')assert.equal(ui.immune,2);
 if(stem==='long-immunity-end')assert.equal(ui.immune,1);
 if(/^(ball|long|mana)-/.test(stem))
  assert.equal(ui.ball,Number(!/stop|end|talent/.test(stem)),stem);
 if(stem==='long-talent')assert.ok(count('areas',remnant));
 if(stem==='scepter-dispel')assert.equal(ui.pull,2);
 if(stem==='scepter-end')assert.equal(ui.pull,0);
 if(stem==='single-vortex')assert.equal(ui.pull,1);
 if(stem==='single-end'||stem==='long-end')assert.equal(ui.pull,0);
 if(stem.startsWith('long-hit'))assert.equal(count('hits','storm_spirit_ball_lightning'),Number(stem.at(-1)));
 assert.equal(count('flights','storm_spirit_overload'),0,stem);
 if(stem==='overload')assert.equal(count('casts','storm_spirit_overload'),1);
 if(stem.startsWith('focus-'))assert.equal(ui.focus,Number(!/fog|end/.test(stem)),stem);
 if(stem.startsWith('windrun'))assert.equal(ui.run,Number(!stem.endsWith('end')),stem);
 if(stem.startsWith('power-'))assert.equal(ui.charge,Number(stem==='power-charge'||stem==='power-full'),stem);
 if(stem==='shackle-pair')assert.equal(ui.shackle,2);
 if(stem==='short-stun')assert.ok(ui.stun&&ui.shackle===0);
 if(stem.startsWith('shackle-'))
  assert.equal(count('connections','windrunner_shackleshot'),Number(!/-air$|-end$/.test(stem)),stem);
 if(stem.startsWith('gale-'))assert.equal(count('areas','windrunner_gale_force'),Number(stem!=='gale-end'));
}
// Exercise the same controls as the WebView, including the empty selection.
// Compare a paused direct seek with playback and a seek back from another view.
async function controls(page,t,key){
 return page.evaluate(({t,key})=>{
  const check=(ok,msg)=>{if(!ok)throw Error(key+' '+t+': '+msg)};
  const scene=()=>battle.at(seekTime,view);
  const snap=()=>JSON.stringify(scene(),(_,x)=>x instanceof Map||x instanceof Set?[...x]:x);
  const click=selector=>{
   const button=document.querySelector(selector);check(button,selector+' missing');button.click();
  };
  const units=()=>JSON.stringify(battle.unitsAt(Math.round(t*1000),scene().flights)
    .map(({handle,x,y,hp})=>[handle,x,y,hp]));
  const initial=snap(),baseUnits=units();
  for(const z of [2,4,6,8])for(const side of ['all','rad','dire']){
   setView(side);setZoom(z);
   check(zoom===z&&view===side,'view or scale');
   check(baseUnits===units(),'creep visibility changed');
   const seen=snap();seek(t+.5);seek(t);check(seen===snap(),'seek order affected '+side);
  }
  setView('all');setZoom(1);
  click('#mapLayers');click('#quickLayers [data-a="mapOptions"]');click('.mapPrefs [data-group="skill"]');
  const mode=m=>click('.mapModes [data-mode="'+m+'"]');
  const choice='.mapChoices [data-choice="'+key+'"]';
  check(document.querySelector(choice)?.getAttribute('aria-pressed')==='true','not recommended');
  mode('none');const empty=snap();
  click(choice);check(snap()!==empty,'single skill missing');
  mode('all');check(snap()!==empty,'all skills missing');
  mode('default');review.closeSheet();
  click('#mapLayers');
  const state='#quickLayers [data-layer="states"]';
  click(state);check(!battle.p.layers.states,'status switch');
  click(state);click('#mapLayers');check(initial===snap(),'preferences not restored');
  const own=Object.getOwnPropertyDescriptor(performance,'now'),request=window.requestAnimationFrame,cancel=window.cancelAnimationFrame;
  let now=0,cb=null;
  const tick=delta=>{const f=cb;cb=null;now+=delta;check(f,'missing frame');f(now)};
  try{
   Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
   window.requestAnimationFrame=f=>{cb=f;return 1};window.cancelAnimationFrame=()=>{cb=null};
   for(const rate of [.25,1,2]){
    speed=rate;seek(t-.25);play();tick(150/rate);stop();
    const paused=snap();now+=350;check(!cb&&snap()===paused,'pause');
    play();tick((t-seekTime)*1000/rate);stop();
    check(Math.abs(t-seekTime)<1e-6&&snap()===initial,'playback at '+rate);
    seek(t+3);seek(t);check(snap()===initial,'reverse');
   }
  }finally{
   stop();speed=1;
   if(own)Object.defineProperty(performance,'now',own);else delete performance.now;
   window.requestAnimationFrame=request;window.cancelAnimationFrame=cancel;
  }
  return {skill:key,viewZoom:12,playback:3};
 },{t,key});
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-dev-shm-usage']});
 try{
  for(const [hero,id,cases] of matches){
   if(only&&hero!==only)continue;
   // The default capture can use either of the two documented sample sets.
   if(!only&&!fs.existsSync(path.join(dir,id+'.json')))continue;
   const page=await open(browser,id);
   for(const sample of cases){
    const [t,stem,,,skill]=sample,observed=await frame(page,hero,sample);
    console.log(id,t,stem,JSON.stringify(observed.keys),JSON.stringify(observed.ui));
    verify(stem,observed);
    const checks=skill?await controls(page,t,hero+'_'+skill):null;
    results.push({id,t,stem,...observed,checks});
   }
   await page.close();
  }
  assert.ok(results.length);assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,(only||'all')+'.json'),JSON.stringify(results,null,2));
  console.log('PASS',results.length,'screenshots,',results.filter(r=>r.checks).length,'control sequences');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
