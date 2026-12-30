// Deterministic map playback on the same decoded facts used by the WebView.
// node scripts/test-battle.cjs data/replay.json [other-exports...]
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');

function createLoader(){
 const saved=new Map(),localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
 const ctx=vm.createContext({console,URLSearchParams,location:{search:''},localStorage,fetch:()=>new Promise(()=>{})});
 const run=code=>vm.runInContext(code,ctx);
 for(const f of ['data','common','battle-catalog','battle-legion','battle-kez','battle-clinkz','battle-marci-enchantress-enigma','battle-phoenix','battle-luna','battle-magnus','battle-mars','battle','replay']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../web/'+f+'.js'),'utf8'),ctx,{filename:f+'.js'});
 }
 return fixture=>{
  saved.clear();ctx.fixture=fixture;
  const index=run('view="all";seekTime=0;idx=0;who=0;data=Replay.expandFrames(fixture);frames=data.frames;events=data.events;packState();'+
   'highlights=Review.events(data);battle=BattleIndex.create(data,statuses,highlights,towers,invocations?.byCast);battle');
  return {index,run,at:(t,side='all')=>index.at(t,side),slot:k=>fixture.heroNames.indexOf(k)};
 };
}
const load=createLoader();
const {checkFields}=require('./battle-evidence.cjs');
const chrono='faceless_void_chronosphere',freeze='modifier_'+chrono+'_freeze';
const arrows='windrunner_shackleshot',shackle='modifier_windrunner_shackle_shot';
const storm='abyssal_underlord_firestorm',hole='enigma_black_hole',cask='witch_doctor_paralyzing_cask';
const marks=(scene,key)=>[...scene.badges].filter(([,a])=>a.some(b=>b.key===key)).map(([j])=>j).sort();
const by=(rows,key)=>rows.filter(r=>r.key===key);
const match=(a,b,tol=1)=>assert.ok(Math.abs(a-b)<=tol,a+' outside '+b+' ±'+tol);
const snapshot=s=>JSON.stringify({...s,badges:[...s.badges]});

function prototype(d,model){
 const {index,run,at,slot}=model,b=d.battle,key=c=>b.names[c[1]],ref=r=>key(b.casts[r[2]]);
 const casts=k=>b.casts.filter(c=>key(c)===k);
 const actors=['juggernaut','techies','invoker','windrunner','dragon_knight'].map(slot).sort();
 const voidId=slot('faceless_void');
 const logs=d.events.filter(e=>e[1]>=0&&e[1]<=d.duration);
 assert.equal(logs.filter(e=>e[2]==='ability').length,3098);
 assert.equal(logs.filter(e=>e[2]==='item').length,879);
 assert.equal(casts(chrono).length,9);
 assert.equal(casts('zuus_thundergods_wrath').length,13);
 const zones=b.regions.filter(r=>ref(r)===chrono);
 assert.equal(zones.length,9);
 assert.ok(zones.every(z=>z[6]===500&&(z[9]&7)===7));
 assert.equal(new Set(zones.map(z=>z[2])).size,9);
 assert.equal(b.moves.filter(m=>ref(m)==='item_blink').length,108);
 for(const [k,n] of [['item_tpscroll',93],['item_meteor_hammer',8],['windrunner_powershot',57]])
  assert.equal(b.channels.filter(r=>ref(r)===k).length,n,k);
 assert.equal(b.regions.filter(z=>ref(z)==='item_meteor_hammer').length,8);
 assert.equal(b.regions.filter(z=>ref(z)==='invoker_sun_strike').length,17);
 assert.equal(b.regions.filter(z=>ref(z)==='invoker_ice_wall'&&z[13]===2).length,29);
 for(const [k,n] of [[arrows,35],['sniper_assassinate',29]])
  assert.equal(new Set(b.flights.filter(f=>b.names[f[2]]===k).map(f=>f[6])).size,n,k);

 // The target arrow is not a retrospective list of every resulting stun.
 const aimed=by(at(50.967).casts,arrows);
 assert.equal(aimed.length,1);assert.ok(aimed[0].aim);
 assert.equal(b.casts[aimed[0].cast][3],slot('legion_commander'));
 assert.deepEqual(marks(at(51.532),shackle),[]);
 assert.deepEqual(marks(at(51.533),shackle),[slot('legion_commander'),slot('zuus')].sort());
 assert.deepEqual(marks(at(53.3),shackle),[]);
 const cancelled=b.channels.find(r=>r[0]===1700833&&ref(r)==='item_tpscroll');
 assert.ok(cancelled[5]&&cancelled[6]&&cancelled[1]-cancelled[0]<cancelled[3]);
 assert.ok(!b.moves.some(r=>r[2]===cancelled[2]));
 assert.ok(at(cancelled[1]/1000).channels.some(c=>c.interrupted&&c.key==='item_tpscroll'));
 assert.ok(by(at(151.267).hits,'windrunner_powershot').some(r=>r.target===slot('zuus')));
 const unseen=slot('shadow_demon');
 for(const side of ['rad','dire','all']){
  const atDeath=at(1571.333,side).globals.find(g=>g.h===unseen&&g.g==='death');
  assert.ok(atDeath?.point);
  assert.equal(JSON.stringify(atDeath),JSON.stringify(at(1572,side).globals.find(g=>g.eventId===atDeath.eventId)));
  assert.equal(index.hero(unseen,1571400,side),null);
  assert.ok(!at(1843.699,side).globals.some(g=>g.g==='roshan'));
  assert.ok(at(1843.7,side).globals.some(g=>g.g==='roshan'&&g.point));
  assert.ok(!at(1855.666,side).globals.some(g=>g.g==='aegis'));
  assert.ok(at(1855.667,side).globals.some(g=>g.g==='aegis'&&g.h===slot('dragon_knight')));
 }
 assert.equal(index.hero(voidId,1843700,'rad'),null);
 assert.ok(index.hero(voidId,1843867,'rad'));
 assert.equal(at(1843.7).ground.length,0);
 assert.equal(at(1843.8).ground.length,1);
 assert.equal(at(1843.8,'rad').ground.length,0);
 assert.equal(at(1861.4).globals.filter(g=>g.h===slot('dragon_knight')&&g.g==='shield').length,1);
 assert.ok(!at(1861.4).globals.some(g=>g.h===slot('dragon_knight')&&g.g==='death'));
 assert.equal(by(at(1845.8).areas,chrono).length,0);
 assert.equal(by(at(1845.867).areas,chrono).length,1);
 assert.equal(by(at(1845.867).casts,chrono).length,1);
 assert.deepEqual(marks(at(1845.867),freeze),actors);
 const shrapnel='sniper_shrapnel';
 assert.equal(by(at(1845.967).casts,shrapnel).length,1);
 assert.ok(by(at(1846.4).areas,shrapnel)[0].warning);
 assert.equal(by(at(1847.2).areas,shrapnel)[0].warning,false);
 assert.deepEqual(marks(at(1847.2),freeze),actors);
 for(const [when,k] of [[1847.267,'item_blink'],[1847.867,'item_mask_of_madness'],
  [1848.267,'shadow_demon_shadow_poison'],[1848.467,'zuus_thundergods_wrath']]){
  assert.equal(by(at(when-.001).casts,k).length,0,k+' appeared early');
  assert.equal(by(at(when).casts,k).length,1,k);
 }
 const scene=at(1848.565);
 for(const [k,x,y,radius] of [[chrono,13734.28,18048.36,500],['zuus_cloud',13292.69,18688.31,450],[shrapnel,14057.79,18171.82,475]]){
  const [z]=by(scene.areas,k);assert.ok(z,k);assert.equal(z.radius,radius);
  match(z.point[0],x,.03);match(z.point[1],y,.03);
 }
 assert.equal(scene.cards.length,1);assert.equal(scene.cards[0].count,5);match(scene.cards[0].remaining,2052);
 assert.deepEqual(marks(scene,freeze),actors);
 assert.equal(by(scene.flights,'shadow_demon_shadow_poison').length,1);
 assert.equal(by(scene.flights,'zuus_thundergods_wrath').length,0);
 assert.equal(new Set(by(scene.hits,'zuus_thundergods_wrath').map(h=>h.target)).size,5);
 assert.deepEqual(by(scene.casts,'item_blink').length,1);
 assert.equal(by(scene.moves,'item_blink').length,1);
 assert.ok(scene.casts.some(c=>c.key==='item_mask_of_madness'));
 assert.ok(!(scene.badges.get(voidId)||[]).some(m=>m.skill==='item_mask_of_madness'));
 const p=index.p;
 p.overrides['skill:'+chrono]=false;
 assert.equal(by(at(1845.867).areas,chrono).length,0);assert.deepEqual(marks(at(1845.867),freeze),actors);
 delete p.overrides['skill:'+chrono];
 for(const layer of ['areas','flights','items','states']){
  p.layers[layer]=false;
  const s=at(1848.565);
  assert.ok(layer==='items'?!s.casts.some(c=>c.item)&&!s.moves.length:layer==='states'?!s.badges.size&&!s.cards.length:!s[layer].length);
  p.layers[layer]=true;
 }
 for(const [t,n] of [[1849.166,5],[1849.167,4],[1849.999,4],[1850,3],[1850.666,3],[1850.7,3],[1850.767,0]]){
  const s=at(t);
  assert.equal(marks(s,freeze).length,n,'freeze '+t);
  if(t<1850.667)assert.equal(s.cards[0].count,n);
  else assert.ok(!by(s.areas,chrono).length&&!s.cards.length);
 }
 const states=run('statuses');
 const freezeRows=states.flat().filter(o=>o.kind===freeze&&o.from===1845.867);
 assert.deepEqual(Array.from(freezeRows,r=>r.end).sort(),[1849.267,1850.133,1850.767,1850.767,1850.767]);
 for(const i of actors) {
  const html=run('view="all";seekTime=1848.565;statusIcons('+i+')');
  assert.match(html,/时间结界/);assert.ok(!html.match(/时间结界[^"]{0,10}剩余/));
 }
 const shot='sniper_assassinate';
 assert.equal(by(at(1850.967).casts,shot).length,1);assert.equal(by(at(1850.999).flights,shot).length,0);
 assert.equal(by(at(1851).flights,shot).length,1);
 const moving=by(at(1851.3).flights,shot)[0];assert.ok(moving);assert.notDeepEqual(moving.head,moving.tail);
 assert.equal(by(at(1851.6).flights,shot).length,0);
 assert.ok(by(at(1851.6).hits,shot).some(h=>h.target===slot('invoker')));
 assert.deepEqual(marks(at(1851.333),shackle),[voidId]);
 assert.ok(marks(at(1851.434),'modifier_stunned').includes(voidId));
 assert.ok(!marks(at(1853.833),'modifier_stunned').includes(voidId));
 assert.ok(!marks(at(1854.6),shackle).includes(voidId));
 assert.ok(states[voidId].some(o=>o.from===1851.8&&o.skill==='item_diffusal_blade'));
 const dense=logs.filter(e=>e[1]>=2476&&e[1]<2481);
 for(const [kind,n] of [['ability',24],['item',5],['death',2]])assert.equal(dense.filter(e=>e[2]===kind).length,n);
 const expected=snapshot(scene);
 for(const speed of [.25,1,2]){
  for(let t=1838;t<1858;t+=.08*speed)at(t);
  at(2478,'dire');at(2478,'rad');at(2477);at(1851.9);at(1843.5);
  assert.equal(snapshot(at(1848.565)),expected,'seek order affected map');
  assert.deepEqual(by(at(1851.3).flights,shot)[0].head,moving.head);
 }
 console.log('PASS #9165034472 target, channels, Roshan, ground, pickup, shield, three areas, 5→4→3→0, overlap, flight, dense teamfight and reverse seeks');
}


function real(d){
 const model=load(d),{index,at,run}=model,b=d.battle;
 assert.ok(index.enhanced);
 const checked=checkFields(d,model);
 require('./check-battle-vision.cjs').checkVision(d,model);
 const globals=run('highlights.filter(e=>["death","tower","aegis","roshan","barracks","buyback"].includes(e[2]))');
 for(const e of globals){
  const all=at(e[1]).globals;
  const target=all.find(g=>g.eventId===e.eventId);assert.ok(target,'missing public '+e.eventId);
  assert.equal(all.filter(g=>g.eventId===e.eventId).length,1);
  if(e[2]==='buyback')assert.equal(target.point,null);
  for(const side of ['rad','dire'])assert.deepEqual(at(e[1],side).globals,all);
 }
 for(let j=0;j<b.life.length;j++){
  const life=b.life[j];
  for(let i=2;i<life.length;i+=2)assert.ok(life[i]>=life[i-2],d.id+' life reversed '+j);
 }
 if(String(d.id)==='9165034472')prototype(d,model);
 if(String(d.id)==='9169518298'){
  const counts=[[620.5,2],[621,3],[624.399,3],[624.4,2],[624.5,0],[624.533,0]];
  for(const [s,n] of counts)assert.equal(at(s).cards.find(c=>c.key===hole)?.count??0,n);
  // Lone Druid died 100 ms before area end. Three removals, two live badges.
  assert.ok(b.globals.some(g=>g[0]===624400&&g[2]===model.slot('lone_druid')));
  assert.equal(run('statuses').flat().filter(s=>s.kind==='modifier_enigma_black_hole_pull'&&s.end===624.533).length,3);
  assert.equal(marks(at(624.5),'modifier_enigma_black_hole_pull').length,2);
  assert.equal(marks(at(624.533),'modifier_enigma_black_hole_pull').length,0);
 }
 if(String(d.id)==='9167599923'){
  const first=b.flights.filter(f=>b.names[f[2]]===cask).sort((a,b)=>a[0]-b[0]);
  assert.equal(first.length,101);
  const hits=b.hits.filter(h=>b.names[h[1]]===cask).slice(0,4);
  assert.deepEqual(hits.map(h=>h[0]),[84833,85300,85767,86233]);
  assert.equal(hits[0][8],hits[2][8]);assert.equal(hits[1][8],hits[3][8]);assert.notEqual(hits[0][8],hits[1][8]);
  assert.equal(hits[1][3],-1);
 }
 if(String(d.id)==='9168341861'){
  const count=(hero,key,t)=>run('seekTime='+t+';view="all";statuses[data.heroNames.indexOf("'+hero+
    '")].find(s=>s.kind.endsWith("'+key+'")&&s.from<=seekTime&&seekTime<s.end)?.stacks.filter(x=>x[0]<=seekTime).at(-1)?.[1]');
  assert.equal(count('slark','quadruple_tap_counter',68.9),2,'recorded strike refreshes counter');
  assert.equal(count('slark','quadruple_tap_counter',70.1),undefined);
  assert.equal(count('monkey_king','quadruple_tap_bonuses',101.333),4,'same-packet charge precedes add');
  assert.equal(count('monkey_king','quadruple_tap_bonuses',104.233),3);
 }
 if(String(d.id)==='9165679765'){
  const r=b.regions.find(r=>r[0]===1827267&&b.names[b.casts[r[2]][1]]===storm);
  assert.ok(r&&(r[9]&32)&&r[12].length>4);
  assert.equal(d.heroNames[b.casts[r[2]][3]],'tiny');
 }
 console.log('PASS',d.id,globals.length,'public markers from three sides,',checked.length,'evidence checks');
}

function synthetic(){
 const h=(x,v)=>[x,15000,100,100,100,100,1,v,[]];
 const data={id:'123',duration:8,heroNames:['axe','faceless_void'],teams:[2,3],events:[],scores:[0,0],
  frames:[[1,0,[h(10000,15),h(10100,10)]],[2,2,[h(10000,15),h(10100,15)]],[3,3,[h(10000,15),h(10100,10)]]]};
 const {index:legacy,run}=load(data);
 assert.equal(legacy.enhanced,false);assert.equal(legacy.at(1,'all').areas.length,0);
 assert.equal(legacy.hasCreeps,false);assert.equal(legacy.unitsAt(0).length,0);
 const lane=[50,0,0,2,1500,100,12000,13000,100,200,100,-20,55,-100,2000,-400,50];
 const camp=[72,1,5,4,8001,300,15200,17300,100];
 const units=run('(creeps)=>BattleIndex.create({...data,creeps},[[],[]],[],[])');
 const records={version:1,names:['npc_dota_creep_goodguys_melee','npc_dota_neutral_black_dragon'],
  tracks:[lane,camp,[50,0,0,3,4000,1700,15100,13000,80]]};
 const publicMap=units(records),atUnit=t=>publicMap.unitsAt(t).find(u=>u.handle===50);
 assert.equal(atUnit(99),undefined);
 assert.deepEqual([atUnit(200).x,atUnit(200).y,atUnit(200).hp],[12050,12990,100]);
 assert.equal(atUnit(300).hp,55);
 assert.equal(atUnit(399).x,12100,'never interpolate across a jump');
 assert.equal(atUnit(400).x,14100);
 assert.equal(atUnit(1500),undefined);
 assert.equal(atUnit(1700).team,3);
 assert.equal(publicMap.unitsAt(8000)[0].kind,5);
 assert.equal(publicMap.unitsAt(8001).length,0);
 assert.equal(atUnit(100).team,2,'seek backwards after a handle is reused');
 assert.equal(publicMap.hero(1,500,'rad'),null,'a public neutral does not grant hero vision');
 publicMap.p.layers.lanes=false;
 assert.equal(publicMap.unitsAt(400).length,1);
 publicMap.p.layers.neutrals=false;
 assert.equal(publicMap.unitsAt(400).length,0);
 for(const bad of [{version:2},{names:['bad <token>']},{tracks:[lane,lane]},{tracks:[[]]},
  ...[[0,0],[1,6],[2,9],[3,4],[4,8002],[5,-10],[8,101],[9,0],[10,-12001],[12,0],[13,-99999]].map(([i,v])=>{
    const r=lane.slice();r[i]=v;return {tracks:[r]};
  })])assert.throws(()=>units({...records,...bad}),/兵线或野怪/);
 const empty={version:1,names:[chrono,freeze,'item_blink','item_black_king_bar',hole],casts:[],paths:[[],[]],
   life:[[0,1],[0,1]],moves:[],flights:[],globals:[],channels:[],regions:[],hits:[],links:[]};
 const make=(t,k,actor,h)=>[t,k,actor,-1,15,h,75,0,1,1,0,8,actor,10100,15000,0];
 const c=make(1000,0,1,41),second=make(1000,0,1,51);
 const z=(i,owner)=>[1000,2250,i,owner,10000,15000,500,4000,15,1,1000,[],[],0,1000,10];
 const status=(target,from,end)=>({actor:'faceless_void',target,from,end,kind:freeze,mask:15,skill:chrono});
 const states=[[status(0,1,2.5),status(0,1.1,2.2),status(0,1.3,2.1)],[]];
 let b={...empty,casts:[c,second,make(1000,2,1,41),make(2210,4,1,41),make(2240,3,1,41)],
   regions:[z(0,31),z(1,32)],channels:[[2210,2343,3,4000,30,0,0]],
   links:[[1000,0,1,1,31,100,11,41,0],[1100,0,1,1,31,101,11,41,0],[1300,0,1,1,32,102,11,51,0]],
   paths:[[-1,10000,15000,1000,100,0,-1001,600,0],[]]};
 const construct=run('(b,states)=>BattleIndex.create({...data,battle:b},states,[],[])');
 const api=run('BattleIndex');
 // Counters are readable by the owner or omniscient viewer only, even
 // while both heroes are visible, and never extend past an observed end.
 const passive={...empty,names:['sniper_keen_scope','modifier_sniper_keen_scope'],
  innates:[[1000,2000,1,41,75,0,1,7,2],[2000,3000,1,41,75,0,1,7,4]]};
 const panel=construct(passive,[[],[]]);
 const value=(t,side)=>panel.innates(1,t,side)[0]?.records[0]?.count;
 assert.equal(value(.999,'all'),undefined);
 assert.equal(value(1,'all'),2);
 assert.equal(value(2,'dire'),4);
 assert.equal(value(2,'rad'),undefined);
 assert.equal(value(2,'unknown'),undefined);
 assert.equal(value(3,'all'),undefined);
 assert.equal(value(1.999,'dire'),2);
 assert.equal(panel.innates(0,2,'all').length,0);
 assert.equal(legacy.innates(1,2,'all').length,0);
 for(const [col,x] of [[1,1000],[2,2],[4,16777215],[5,-1],[6,2],[7,-1],[8,1.5]]){
  const row=passive.innates[0].slice();row[col]=x;
  assert.throws(()=>construct({...passive,innates:[row]},[[],[]]),/innates/);
 }

 // Monkey King observer-only states, confirmed swap and channel outcomes
 // are queried on the game clock, not the order of previous requests.
 const spring='monkey_king_primal_spring',swap='monkey_king_transfiguration';
 const monkey={...empty,names:[spring,swap],casts:[make(1000,0,1,41),make(2500,1,1,41),make(4000,0,1,41)],
  heroMarks:[[400,2100,1,0],[2500,5000,1,1]],swaps:[[2533,3000,1,1,10100,15000,10600,15000]],
  channels:[[1000,2050,0,1500,75,0,0,0,0,2],[4000,4500,2,1500,75,0,0,0,0,3]],
  regions:[[2260,2260,0,0,10600,15000,375,0,15,2048,2260,[],[],0,2260,0]]};
 const mk=load({...data,heroNames:['axe','monkey_king'],battle:monkey});
 const atMk=(ms,side='all')=>mk.at(ms/1000,side);
 const mark=(ms,side)=>atMk(ms,side).heroMarks.get(1)?.join();
 assert.equal(mk.index.hasMonkeyKing,true);
 assert.equal(mark(399),undefined);
 assert.equal(mark(400,'all'),'0');
 assert.equal(mark(1500,'dire'),'0');
 assert.equal(mark(2000,'rad'),undefined,'a visible hero does not grant private state');
 assert.equal(mark(2100),undefined);
 assert.equal(mark(2500),'1');
 assert.equal(mark(5000),undefined);
 assert.equal(mark(1000),'0','seek backwards restores perch');
 assert.equal(atMk(2532).swaps.length,0);
 assert.equal(atMk(2533).swaps[0]?.dest[0],10600);
 assert.equal(atMk(2700,'dire').swaps.length,1);
 assert.equal(atMk(2700,'rad').swaps.length,0);
 assert.equal(mk.index.hero(1,2700,'rad'),null,'the base map pin may not identify a disguised soldier');
 assert.ok(mk.index.hero(1,2700,'dire'));
 assert.equal(atMk(3000).swaps.length,0);
 assert.equal(atMk(1000).channels[0]?.elapsed,0);
 assert.equal(atMk(1500).channels[0]?.elapsed,500);
 assert.equal(atMk(2049).channels[0]?.outcome,undefined);
 assert.equal(atMk(2050).channels[0]?.outcome,'early');
 assert.equal(atMk(4500).channels[0]?.outcome,'interrupted');
 assert.equal(atMk(2259).areas.length,0);
 assert.equal(atMk(2260).areas.filter(a=>a.key===spring).length,1);
 assert.equal(atMk(2535).areas.length,0);
 assert.equal(atMk(2260,'rad').areas.length,0);
 assert.equal(legacy.hasMonkeyKing,false);
 for(const [field,value] of [['heroMarks',[[400,400,1,0]]],['heroMarks',[[400,500,2,0]]],
   ['swaps',[[2533,3000,1,0,10100,15000,10600,15000]]],['swaps',[[2533,3000,1,1,0,15000,10600,15000]]]]){
   assert.throws(()=>load({...data,battle:{...monkey,[field]:value}}),new RegExp(field));
 }
 const model=construct(b,states);
 assert.equal(model.hero(0,500,'all')[0],10050);
 assert.equal(model.hero(0,1500,'all')[0],10100,'no interpolation through blink');
 assert.equal(model.hero(0,2000,'all')[0],10700);
 assert.equal(model.at(.999,'all').casts.length,0);
 const s=model.at(1.4,'all');
 assert.equal(by(s.casts,chrono).length,2,'same tick distinct actors');
 assert.equal(s.cards.length,2);assert.ok(s.cards.every(c=>c.count===1&&c.remaining===3600));
 assert.equal(model.at(2.3,'all').cards.length,0);
 assert.ok(model.at(2.3,'all').badges.has(0));
 assert.equal(model.at(2.5,'all').badges.size,0);
 for(const t of [1.4,2.03]){
  const side=model.at(t,'rad');assert.equal(side.casts.length,0);assert.equal(side.areas.length,0);
  assert.ok(side.badges.has(0));assert.equal(side.badges.get(0)[0].skill,null,'redact hidden source at cast');
 }
 for(const mask of [0,1,2,3,4,8,12,undefined,null])assert.ok(!api.visible(mask,'rad')&&!api.visible(mask,'dire'));
 assert.equal(api.visible(5,'rad'),true);assert.equal(api.visible(10,'dire'),true);
 assert.equal(model.playbackTime(2.20,2.39,'all'),2.21);
 assert.ok(!model.at(2.343,'all').channels.some(c=>!c.interrupted));
 assert.equal(model.at(2.2,'all').channels.length,0);
 assert.ok(!model.at(2.3,'all').channels[0].interrupted);
 assert.ok(model.at(2.4,'all').channels[0].interrupted);
 const p=model.p;
 p.layers.items=false;p.overrides['skill:'+chrono]=false;assert.ok(api.save(p));
 const reread=construct(b,states);
 assert.ok(!reread.p.layers.items&&!api.chosen(reread.p,'skill',chrono));
 api.select(reread.p,'skill','ultimate');
 assert.ok(api.chosen(reread.p,'skill',chrono)&&!api.chosen(reread.p,'skill','invoker_quas'));
 api.select(reread.p,'skill','none');assert.equal(api.chosen(reread.p,'skill',chrono),false);
 api.select(reread.p,'skill','default');assert.equal(api.chosen(reread.p,'skill',chrono),true);
 assert.throws(()=>construct({...b,version:2},states));
 assert.throws(()=>construct({...b,paths:[[1,2],[]]},states));
 assert.throws(()=>construct({...b,names:['<a>']},states));
 assert.throws(()=>construct({...b,life:[[2,1,1,0],[]]},states),/life/);
 assert.throws(()=>construct({...b,regions:[z(72,0)]},states),/regions/);
 assert.throws(()=>construct({...b,casts:[make(1000,20,0,51)]},states),/casts/);
 assert.throws(()=>construct({...b,hits:[[2,0,0,0,0,0,0,0,0,0,0,0,0,72]]},states),/hits/);
 assert.throws(()=>construct({...b,links:[null]},states),/links/);
 // Orders identify a candidate, while a launch can independently identify
 // one or more units of the same type. Test unsorted and later legs too.
 const ordered=make(1000,0,1,41).concat([3,12000,15100,1000]);
 ordered[7]=601;ordered[11]=6;
 const launched=(t,target,source=41,button=75)=>[t,t+300,0,1,-1,1,0,source,target,9,10100,15000,1000,[-t-1,10100,15000],15,1,button];
 const aim=(flights,ms=1100)=>{
  const map=construct({...empty,casts:[ordered],flights},[[],[]]);
  api.select(map.p,'skill','all');
  return map.at(ms/1000,'all').casts[0].aim;
 };
 const expected=ordered.slice(17,19);
 const a=launched(1033,601),other=launched(1033,602);
 assert.deepEqual([...aim([])],expected);
 assert.equal(aim([a],1032),null);
 assert.deepEqual([...aim([a],1033)],expected);
 assert.equal(aim([other]),null);
 assert.deepEqual([...aim([other,a])],expected);
 assert.equal(aim([a,launched(1000,602)]),null);
 assert.deepEqual([...aim([launched(1100,602)])],expected);
 assert.deepEqual([...aim([launched(1033,602,42)])],expected);
 assert.deepEqual([...aim([launched(1033,602,41,76)])],expected);
 // A projectile can bounce to a second non-hero. Only the current leg's
 // live target has a ring. Losing a unit does not finish the projectile.
 const withUnits=run('(creeps,battle)=>BattleIndex.create({...data,creeps,battle},[[],[]],[],[])');
 const chain=withUnits(records,{...empty,casts:[ordered],flights:[
  launched(1000,50),launched(1300,72),launched(1499,50),launched(2000,50+16384)]});
 api.select(chain.p,'skill','all');
 const rings=(ms,side='all')=>Array.from(chain.unitsAt(ms,chain.at(ms/1000,side).flights))
  .filter(u=>u.targeted).map(u=>u.handle);
 assert.deepEqual(rings(999),[]);
 assert.deepEqual(rings(1100),[50]);
 assert.deepEqual(rings(1300),[72]);
 assert.deepEqual(rings(1500),[72]);
 assert.deepEqual(rings(1700),[],'new lifetime of previous handle');
 assert.deepEqual(rings(2100),[],'same entity index but different serial');
 for(const side of ['rad','dire'])assert.deepEqual(rings(1100,side),[]);
 chain.p.layers.lanes=false;assert.deepEqual(rings(1100),[]);
 chain.p.layers.lanes=true;chain.p.layers.flights=false;assert.deepEqual(rings(1100),[]);
 chain.p.layers.flights=true;assert.deepEqual(rings(1100),[50]);

 const change=(ms,tick,stat,button=75)=>{
  const r=make(ms,0,1,41).concat([0,0,0,ms,stat,0]);
  r[6]=button;r[8]=tick;return r;
 };
 const boots=construct({...empty,names:['item_power_treads'],casts:[change(1000,31,1),
  change(1033,31,1),change(1100,34,2),change(1100,34,0,76),change(1200,37,1),change(1200,37,1)]},[[],[]]);
 api.select(boots.p,'item','all');
 boots.p.layers.items=true;
 const shown=ms=>Array.from(boots.at(ms/1000,'all').casts).filter(c=>!c.superseded).map(c=>[c.cast,c.stat]);
 assert.deepEqual(shown(999),[]);
 assert.deepEqual(shown(1000),[[0,-1]],'do not anticipate the end of the packet');
 assert.deepEqual(shown(1033),[[1,1]]);
 assert.deepEqual(shown(1100),[[2,2],[3,0]],'distinct items retain their state');
 assert.deepEqual(shown(1200),[[3,0],[5,1]],'one label per item');
 assert.equal(boots.at(1.2,'all').casts.length,6,'keep all use logs');
 assert.deepEqual(shown(1001),[[0,-1]],'rewind');
 assert.deepEqual(shown(2650),[]);
 // An unmatched removal and an add can share the packet and timestamp.
 // Distinguish an interrupted aura from renewed or independently linked control.
 const aura=(op,tick=30,t=1)=>[tick,t,'modifier_'+op,'faceless_void','axe',freeze,1,.5,null,chrono,15,null,8];
 const reversed=[aura('remove'),aura('add')];
 const count=(events,links=[])=>load({...data,events,battle:{...empty,links}}).at(1.2,'all').badges.size;
 assert.equal(count(reversed),0);
 assert.equal(count([...reversed,aura('remove',44,1.4)]),1);
 assert.equal(count([...reversed,aura('add',31,1.033)]),1);
 assert.equal(count([...reversed,aura('stack',31,1.033)]),1,'later stack');
 assert.equal(count(reversed,[[1000,0,1,1,31,100,11,41,0,1000]]),0,'same-time end');
 assert.equal(count(reversed,[[1250,0,1,1,31,100,11,41,0,1600]]),0,'other application');
 assert.equal(count([aura('add',24,.8),...reversed]),1);
 assert.equal(count([aura('remove',29),aura('add')]),1,'different packets');
 assert.equal(count(reversed,[[1000,0,1,1,31,100,11,41,0,1500]]),1,'surviving modifier');
 assert.equal(count(reversed,[[1000,0,1,0,31,100,11,51,0,1500]]),0,'other source');
 console.log('PASS legacy fallback, preferences, strict masks, hidden source, multicast, independent zones, short channel, bad input');
}
async function main(){
 synthetic();
 for(const file of process.argv.slice(2)){
  real(JSON.parse(fs.readFileSync(file,'utf8')));
  await new Promise(resolve=>setImmediate(resolve));
 }
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={load,real,createLoader};
