// A tiny, reproducible subset of the cross-match regression cases. Keep the
// original game clock, handles and evidence. Drop names of people, unrelated
// casts, inventories, scoreboards, and high-frequency hero paths.
// node scripts/test-battle-fixtures.cjs [--extract dir-with-<match>.json]
// node scripts/test-battle-fixtures.cjs --extract-areas report-dir dev-dir blind-dir
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('./test-battle.cjs');
const file=path.join(__dirname,'fixtures/battle/scenes.json');
const hole='enigma_black_hole',rain='abyssal_underlord_firestorm',cask='witch_doctor_paralyzing_cask',
      bolt='sven_storm_bolt',shackle='windrunner_shackleshot',shot='sniper_shrapnel';
const jump='item_blink',scroll='item_tpscroll',rock='brewmaster_earth_hurl_boulder',wall='dark_seer_wall_of_replica';
const frost='invoker_ice_wall',crash='pangolier_shield_crash',slash='pangolier_swashbuckle',arrow='mirana_arrow';
const orb='puck_illusory_orb',ship='kunkka_ghostship',immune='item_black_king_bar';
const multi='drow_ranger_multishot',frostArrow='drow_ranger_frost_arrows',jinada='bounty_hunter_jinada';
const net='hoodwink_bushwhack',phantom='grimstroke_ink_creature';
const ward='item_ward_dispenser',book='item_demonicon',healer='juggernaut_healing_ward';
const mine='techies_land_mines',sticky='techies_sticky_bomb',wolf='lycan_summon_wolves';
const chrono='faceless_void_chronosphere',avalanche='tiny_avalanche',nova='crystal_maiden_crystal_nova';
const snare='broodmother_sticky_snare',hands='zuus_lightning_hands';
const greed='alchemist_goblins_greed';
const cases=[
 ['9166999993',1030600,1031300,hole],
 ['9169518298',620350,624750,hole],
 ['9169518298',1169000,1173200,hole],
 ['9167599923',84100,86400,cask],
 ['9167599923',129250,131700,bolt],
 ['9167599923',1248500,1249900,shackle],
 ['9165679765',1827200,1835800,rain],
 ['9169799958',651000,662000,shot],
 ['9167099869',1593500,1595300,jump],
 ['9169999913',596900,598500,rock],
 ['9169999913',2766500,2767067,wall],
 ['9168299909',1735400,1743900,frost],
 ['9167099856',2151200,2152000,crash],
 ['9168599919',2377600,2379000,slash],
 ['9166159915',2913600,2913833,arrow],
 ['9167599923',25400,30800,orb],
 ['9167099957',1327600,1334000,ship],
 ['9169499873',3865200,3873200,immune],
 ['9166189874',203000,203940,multi],
 ['9166189874',1322200,1324250,frostArrow],
 ['9166189909',497600,498180,net],
 ['9166189909',2342700,2344350,net],
 ['9167099869',1626100,1632900,phantom],
 ['9165679289',511150,512100,jinada],
 ['9165679289',1045800,1046800,jinada],
 ['9165034472',31100,35900,ward],
 ['9165034472',72100,73000,ward],
 ['9165034472',371800,381500,healer],
 ['9165034472',106350,109500,sticky],
 ['9165034472',509600,511800,mine],
 ['9167069905',3128700,3145200,book],
 ['9167647966',28300,29100,wolf],
 ['9167647966',944900,945500,wolf],
 ['9168899849',2497700,2497900,'ember_spirit_fire_remnant'],
 ['9166828402',3079600,3079667,'item_harpoon'],
 ['9168919860',3227399,3232200,chrono],
 ['9167099938',1969400,1970000,hole],
 ['9166909862',1826700,1827100,bolt],
 ['9166909862',1996200,1997100,bolt],
 ['9166909862',2024000,2024500,bolt],
 ['9166909862',2791700,2792100,bolt],
 ['9165539324',4688580,4732650,snare],
 ['9165539324',4760450,4768100,snare],
 ['9169239061',3528120,3544300,snare],
 ['9169239061',4672900,4706900,snare],
 ['9170099995',1349600,1351700,hands],
 ['9170099995',1647400,1652900,hands],
 ['9165841397',87099,87676,avalanche],
 ['9165841397',347532,348076,avalanche],
 ['9165841397',946599,947276,avalanche],
 ['9165841397',1257099,1257609,avalanche],
 ['9165841397',569132,569409,nova],
 ['9165841397',1677832,1678143,nova],
 ['9166189874',3085700,3086300,jump],
 ['9168919860',2919550,2923100,scroll],
 ['9165034472',1700780,1702300,scroll],
 ['9167449899',2220700,2224060,scroll],
 ['9166799960',1984950,1988460,scroll],
 ['9166189874',105350,106750,greed],
 ['9165149911',2575100,2576167,scroll],
 ['9168899930',3544250,3547934,scroll],
 ['9169799983',2671450,2672300,scroll]
];
function windowOf(d,start,end,key){
 const b=d.battle,occurs=ms=>ms>=start&&ms<=end,overlaps=r=>r[0]<=end&&r[1]>=start;
 const pick=b.casts.map((c,i)=>b.names[c[1]]===key&&occurs(c[0])?i:-1).filter(i=>i>=0);
 const selected=(b.actions||[]).filter(a=>occurs(a[0])&&b.names[a[1]]===key);
 const innate=key===greed?(b.innates||[]).filter(x=>b.names[x[5]]===key&&overlaps(x)):[];
 assert.ok(pick.length||selected.length||innate.length,d.id+' missing cast, action or innate '+key);
 const names=[],remap=i=>{
  if(i==null||i<0)return i;
  assert.ok(b.names[i]);
  if(!names.includes(b.names[i]))names.push(b.names[i]);
  return names.indexOf(b.names[i]);
 };
 const row=(original,...pairs)=>{
  const copy=original.slice();
  for(const [index,value] of pairs)if(index<copy.length)copy[index]=value;
  return copy;
 };
 const casts=pick.map(i=>row(b.casts[i],[1,remap(b.casts[i][1])],[23,remap(b.casts[i][23])]));
 const actions=selected.map(a=>row(a,[1,remap(a[1])]));
 const children=kind=>b[kind].filter(r=>pick.includes(r[2])).map(r=>row(r,[2,pick.indexOf(r[2])],[25,remap(r[25])]));
 // A moving unit may outlive the small test. Keep only updates in
 // its observation window while preserving the real end time.
 const regions=children('regions');
 for(const z of regions)if(z[9]&16){
  const last=z[11].findIndex((t,j)=>j%4===0&&t>end);
  if(last>=0)z[11]=z[11].slice(0,last);
 }
 const flights=b.flights.filter(f=>pick.includes(f[6])&&overlaps(f)).map(f=>row(f,[2,remap(f[2])],[6,pick.indexOf(f[6])]));
 const hits=b.hits.filter(h=>occurs(h[0])&&b.names[h[1]]===key).map(h=>row(h,[1,remap(h[1])],[13,pick.indexOf(h[13])]));
 const links=b.links.filter(l=>occurs(l[0])&&b.names[l[8]]===key).map(l=>row(l,[2,remap(l[2])],[8,remap(l[8])]));
 const events=d.events.filter(e=>occurs(Math.round(e[1]*1000))&&e[2].startsWith('modifier_')&&
  (e[9]===key||e[5]==='modifier_enigma_black_hole_pull'||e[5]==='modifier_stunned'||
   (key===hole&&e[5]==='modifier_tidehunter_ravage')));
 const life=b.life.map(a=>{
  let i=0;
  while(i+2<a.length&&a[i+2]<=start)i+=2;
  let j=i;
  while(j<a.length&&a[j]<=end)j+=2;
  return a.slice(i,j);
 });
 const frames=[];
 let last=null;
 for(const [tick,t,units] of d.frames){
  if(t*1000>end)break;
  const f=[tick,t,units.map(a=>a?[...a.slice(0,8),[]]:null),[]];
  if(t*1000<=start)last=f;
  else if(!frames.length||f[2].some((r,j)=>r?.[7]!==frames.at(-1)[2][j]?.[7]))frames.push(f);
 }
 if(last)frames.unshift(last);
 return {id:d.id,mapBuild:d.mapBuild,teams:d.teams,heroNames:d.heroNames,duration:d.duration,scores:[0,0],
  events,frames,battle:{version:1,names,casts,actions,regions,channels:children('channels'),
   ...(innate.length?{innates:innate.map(a=>row(a,[5,remap(a[5])],[6,remap(a[6])]))}:{}),
   moves:children('moves'),flights,links,hits,life,paths:life.map(()=>[]),globals:[],shields:[]}};
}
// Follow up the raw entity-onset discrepancies in map.tsv, keeping the
// original denominator. The entity clock can lead the combat log.
function checkDelayedAreas(d,{index,run}){
 const api=run('BattleIndex'),b=d.battle,rows=[];
 for(const group of ['skill','item','state'])api.select(index.p,group,'all');
 for(const [id,z] of b.regions.entries()){
  const cast=b.casts[z[2]],key=b.names[cast[1]],first=Math.max(z[0],z[14]);
  if((z[9]&2048)||key==='zuus_thundergods_wrath'||cast[0]<=first)continue;
  const visible=ms=>index.at(ms/1000,'all').areas.some(r=>
   !r.impact&&r.cast===z[2]&&r.owner===z[3]&&r.from===z[0]&&r.shape===z[13]&&
   (!(z[9]&512)||r.axis?.[0]===z[16]&&r.axis?.[1]===z[17]&&r.point[0]===z[4]&&r.point[1]===z[5]));
  const seen=[first,cast[0]-1,cast[0],z[1]].map(t=>Number(visible(t)));
  assert.ok(cast[0]<z[1],d.id+' '+key+' ended before its log');
  assert.deepEqual(seen,[0,0,1,0],d.id+' '+key+' region '+id+' at log '+cast[0]);
  rows.push([d.id,key,id,z[2],cast[8],z[0],z[14],first,cast[0],z[1],cast[0]-first,...seen]);
 }
 console.log('PASS',d.id,rows.length,'areas waiting for the cast timestamp');
 return rows;
}
async function extractAreas(report,dirs){
 const [head,...data]=fs.readFileSync(path.join(report,'map.tsv'),'utf8').trimEnd().split('\n');
 const keys=head.split('\t'),wanted=new Map();
 const count=keys.indexOf('区域'),shown=keys.indexOf('按时可查区域');
 assert.ok(keys[0]==='比赛'&&count>0&&shown>0);
 for(const line of data){
  const cells=line.split('\t'),gap=Number(cells[count])-Number(cells[shown]);
  if(gap>0)wanted.set(cells[0],(wanted.get(cells[0])||0)+gap);
 }
 const rows=[['比赛','内部名','区域号','施放号','到达帧','区域开始','位置观测','首次可定位','施放毫秒','结束毫秒',
  '相差毫秒','定位时可见','施放前一毫秒可见','施放时可见','结束时可见']];
 for(const [id,n] of wanted){
  assert.match(id,/^\d+$/);
  const paths=dirs.map(dir=>path.join(dir,id+'.json')).filter(file=>fs.existsSync(file));
  assert.equal(paths.length,1,'expected one export for '+id);
  const d=JSON.parse(fs.readFileSync(paths[0]));
  assert.equal(String(d.id),id);
  const results=checkDelayedAreas(d,load(d));
  assert.equal(results.length,n,id+' unexplained difference at first observed position');
  rows.push(...results);
  await new Promise(resolve=>setImmediate(resolve));
 }
 fs.writeFileSync(path.join(report,'area-times.tsv'),rows.map(r=>r.join('\t')).join('\n')+'\n');
}
async function extract(dir){
 const snippets=[];
 let prev,d;
 for(const [id,start,end,k] of cases){
  if(prev!==id){
   d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json')));
   assert.equal(String(d.id),id);
   const model=load(d);
   if(id==='9166189874'&&k===jump)assert.equal(d.battle.diagnostics.blinkNoMotion,1);
   if(id==='9168919860'&&k===chrono){
    const rows=checkDelayedAreas(d,model);
    assert.equal(rows.length,52);
    assert.equal(rows.filter(r=>r[10]===99).length,4);
    assert.equal(rows.filter(r=>r[10]===100).length,48);
   }
   prev=id;
   await new Promise(resolve=>setImmediate(resolve));
  }
  snippets.push(windowOf(d,start,end,k));
 }
 fs.writeFileSync(file,'[\n'+snippets.map(row=>JSON.stringify(row)).join(',\n')+'\n]\n');
}
function test(){
 const snippets=JSON.parse(fs.readFileSync(file));
 assert.equal(snippets.length,cases.length);
 for(const [i,d] of snippets.entries()){
  const [id,start,end,key]=cases[i];
  assert.equal(String(d.id),id);
  const model=load(d),{index,at}=model,b=d.battle;
  const card=t=>at(t).cards.find(a=>a.key===key);
  const snapshot=(t,side='all')=>{
   const s=at(t,side);
   return JSON.stringify({...s,badges:[...s.badges],purges:[...s.purges]});
  };
  if(key===hole&&id==='9166999993'){
   const [c]=b.channels;
   assert.equal(c[1]-c[0],133);
   assert.equal(index.playbackTime(1030.69,1030.85,'all'),1030.7);
   assert.equal(card(1030.76)?.count,2);
   assert.equal(card(1030.833),undefined);
   assert.ok(at(1030.833).channels.some(c=>c.interrupted));
  }else if(key===hole&&id==='9167099938'){
   const [c]=b.casts;
   const pull=d.events.filter(e=>e[5]==='modifier_enigma_black_hole_pull');
   assert.deepEqual(pull.map(e=>[e[0],e[2]]),[[65570,'modifier_remove'],[65570,'modifier_add']]);
   assert.ok(d.events.some(e=>e[0]===c[8]&&e[4]==='enigma'&&e[5]==='modifier_tidehunter_ravage'));
   assert.equal(at(1969.433).casts.filter(s=>s.key===hole).length,1);
   const target=d.heroNames.indexOf('tidehunter');
   assert.ok(target>=0);
   for(const t of [1969.433,1969.6,1969.932]){
    const scene=at(t);
    assert.equal(scene.casts.find(c=>c.key===hole)?.interrupted,true);
    assert.ok(!scene.badges.get(target)?.some(s=>s.skill===hole));
    assert.equal(scene.areas.length+scene.cards.length+scene.channels.length,0);
   }
  }else if(key===bolt&&id==='9166909862'){
   const [c]=b.casts,[f]=b.flights;
   assert.equal(b.casts.length,1);
   assert.equal(b.flights.length,1);
   assert.deepEqual([c[3],c[16],c[11]],[-1,3,6]);
   assert.deepEqual([f[5],f[7],f[16]],[1,c[5],c[6]]);
   assert.ok(Math.abs(f[0]-c[0])<=70);
   const ms=Math.max(c[0],f[0])+1;
   index.p.overrides['skill:'+key]=true;
   const scene=at(ms/1000);
   assert.equal(scene.casts.length,1);
   assert.equal(scene.flights.length,1);
   assert.equal(scene.flights[0].handle,f[9]);
   assert.equal(scene.flights[0].target,f[4]);
   if(start===2024000){
    assert.equal(f[8],c[7]);
    assert.deepEqual([...scene.casts[0].aim],c.slice(17,19));
   }else{
    assert.notEqual(f[8],c[7]);
    assert.equal(scene.casts[0].aim,null);
    assert.ok(at((f[1]+1)/1000).casts.every(s=>!s.aim));
   }
   for(const side of ['rad','dire']){
    const team=at(ms/1000,side);
    assert.ok(team.casts.every(s=>!s.aim));
    assert.equal(team.flights.length,0);
   }
  }else if(key===hole&&start<1000000){
   for(const [t,n] of [[620.499,0],[620.5,2],[621,3],[624.399,3],[624.4,2],[624.5,0]])
    assert.equal(card(t)?.count||0,n,'pull '+t);
   assert.equal(at(624.5).badges.size,2);
   assert.equal(at(624.533).badges.size,0);
  }else if(key===hole){
   const [c]=b.channels;
   assert.equal(c[10],242);assert.equal(c[11],123);
   assert.equal(c[1]-c[0],4000);
   // The pull can outlast all three live badges.
   assert.equal(card(1172.9)?.count,1);assert.equal(card(1173),undefined);
   assert.ok(at(1173).areas.some(a=>a.key===hole));
   assert.ok(!at(1173.033).areas.some(a=>a.key===hole));
  }else if(key===cask){
   assert.deepEqual(b.hits.slice(0,4).map(h=>h[0]),[84833,85300,85767,86233]);
   const a=b.hits.map(h=>h[8]);
   assert.equal(a[0],a[2]);assert.equal(a[1],a[3]);assert.notEqual(a[0],a[1]);
   assert.equal(b.hits[1][3],-1);
   assert.ok(at(84.55).flights.some(f=>f.key===cask));
  }else if(key===bolt){
   assert.equal(b.flights.length,1);
   assert.equal(at(130.466).badges.size,0);
   assert.equal(at(130.467).badges.size,2);
   assert.equal(at(131.5).badges.size,0);
  }else if(key===shackle){
   const [dart]=b.flights;
   assert.equal(dart[15],2);
   assert.equal(at(1249.399).flights.length,1);
   assert.equal(at(1249.4).flights.length,0);
   assert.equal(at(1249.4).hits.length,0);
   for(const view of ['rad','dire'])assert.equal(at(1249,view).flights.length,0);
  }else if(key===rain){
   const [z]=b.regions;
   assert.ok(z[9]&32);
   assert.equal(d.heroNames[b.casts[0][3]],'tiny');
   const xs=z[12];assert.ok(xs.length>=8);
   for(let j=0;j<xs.length;j+=4){
    const region=at(xs[j]/1000).areas.find(a=>a.key===rain);
    assert.ok(region);
    assert.deepEqual([...region.point],xs.slice(j+1,j+3));
    assert.equal(region.radius,xs[j+3]);
   }
  }else if(key===greed){
   const j=model.slot('alchemist'),hero=d.teams[j]===2?'rad':'dire',enemy=hero==='rad'?'dire':'rad';
   assert.equal(b.casts.length,0);
   assert.equal(b.innates.length,3);
   const read=(t,side)=>index.innates(j,t,side).find(a=>a.key===greed)?.records[0];
   const check=(t,value)=>{
    assert.equal(read(t,'all').count,value);
    assert.equal(read(t,hero).count,value);
    assert.equal(read(t,enemy),undefined);
    assert.equal(read(t,hero).kind,'modifier_alchemist_goblins_greed');
    assert.ok(!at(t).casts.some(c=>c.key===greed));
   };
   check(105.399,2);check(105.4,4);check(106.667,6);check(105.4,4);
   assert.equal(read(105.4,hero).at,105.4);
   assert.ok(!('end' in read(105.4,hero)),'future change revealed');
  }else if(key===scroll){
   const [h]=b.channels,[c]=b.casts;
   assert.equal(b.casts.length,1);
   const link=b.links.find(l=>b.names[l[2]]==='modifier_teleporting'&&l[6]===c[5]&&l[11]===c[6]);
   if(id==='9169799983'){
    assert.ok(!h&&!link);
    assert.ok(at(2671.5).casts.some(a=>a.key===scroll));
    assert.equal(at(2671.5).channels.length+at(2671.5).moves.length,0);
    continue;
   }
   assert.ok(link);
   assert.equal(h[4],c[6]);
   assert.equal(at((h[0]-1)/1000).channels.length,0);
   assert.deepEqual([...at(h[0]/1000).channels[0].dest],h.slice(5,7));
   assert.ok(!at((h[1]-1)/1000).channels[0].interrupted);
   assert.equal(at((h[1]-1)/1000).moves.length,0);
   const enemy=d.teams[c[2]]===2?'dire':'rad';
   assert.ok(!at(h[0]/1000,enemy).channels.some(a=>a.dest));
   const endScene=at(h[1]/1000);
   if(h[7]===-2){
    assert.deepEqual(h.slice(8),[c[8],link[5]]);
    assert.equal(h[0],link[0]);
    assert.equal(c[5],link[7]);
    assert.ok(at(c[0]/1000).casts.some(a=>a.key===scroll));
    assert.ok(!at(c[0]/1000).channels.length);
    assert.equal(h[0]-c[0],id==='9167449899'?201:467);
   }
   if(id==='9165149911'||id==='9168899930'){
    assert.deepEqual(h.slice(7),[-3,c[8],link[5]]);
    assert.equal(h[0],Math.max(c[0],link[0]));
    assert.equal(h[1],Math.round(d.duration*1000)+1);
    assert.equal(link[9],-1);
    assert.ok(at(d.duration).channels[0]?.truncated);
    assert.equal(at(d.duration,enemy).channels.some(a=>a.dest),false);
    assert.equal(endScene.channels.length+endScene.moves.length,0);
    assert.ok(!at((h[1]-2)/1000).channels[0].truncated);
    if(id==='9168899930'){
     assert.equal(h[0]-c[0],100);
     assert.equal(at(c[0]/1000).channels.length,0);
    }
   }else if(id==='9168919860'||id==='9167449899'){
    if(id==='9167449899'){
     assert.deepEqual([link[0],h[0],h[1],h[3]],[2220934,2220934,2223934,3000]);
     assert.deepEqual(h.slice(7),[-2,76870,74913]);
    }else assert.deepEqual([link[0],h[0],h[1],h[3]],[2919600,2919700,2922600,3000]);
    assert.equal(endScene.channels.length,0,'completed TP was labelled early');
    assert.deepEqual([...endScene.moves[0].dest],b.moves[0].slice(6,8));
    assert.equal(at(h[1]/1000,enemy).moves.length,0);
   }else{
    if(id==='9166799960'){
     assert.deepEqual(h.slice(7),[-2,75538,101941]);
     assert.deepEqual([c[0],h[0],h[1],h[3]],[1985000,1985467,1988333,3000]);
    }
    assert.ok(endScene.channels[0].interrupted);
    assert.equal(endScene.moves.length,0);
    // A different hero or scroll, duplicate links or a later status
    // cannot identify this channel.
    const invalid=[l=>l[6]++,l=>l[11]++,l=>l[0]=h[1]+1,l=>l[10]++,(_,rows)=>rows.push([...link])];
    if(h[7]===-2)invalid.push(l=>l[5]++,l=>l[7]++,l=>l[0]--,(_,rows,data)=>data.channels[0][8]++);
    for(const modify of invalid){
     const copy=JSON.parse(JSON.stringify(d)),rows=copy.battle.links;
     modify(rows[b.links.indexOf(link)],rows,copy.battle);
     assert.equal(load(copy).at(h[1]/1000).channels.length,0);
    }
   }
  }else if(key===jump&&id==='9166189874'){
   // Identical pre- and post-blink coordinates. Keep the successful
   // item use without drawing its cursor position as a movement.
   const [cast]=b.casts;
   assert.equal(b.casts.length,1);
   assert.equal(d.heroNames[cast[2]],'sand_king');
   assert.equal(cast[0],3085800);
   assert.deepEqual(cast.slice(13,15),[11925,18221]);
   assert.equal(b.moves.length,0);
   assert.equal(at(3085.799).casts.length,0);
   assert.ok(at(3085.8).casts.some(x=>x.key===jump&&x.actor===cast[2]&&x.item));
   for(const t of [3085.8,3085.867,3086.3])assert.equal(at(t).moves.length,0);
  }else if(key===jump){
   const [cast]=b.casts,[move]=b.moves;
   assert.equal(d.heroNames[cast[24]],'meepo');
   assert.equal(cast[2],-1);
   assert.equal(move[3],-1);
   assert.equal(move[10],2);
   assert.deepEqual(move.slice(4,8),[22833,22254,22422,21127]);
   const [visible]=at(1593.667).moves;
   assert.equal(visible.actor,-1);
   assert.deepEqual([...visible.origin,...visible.dest],move.slice(4,8));
   for(const view of ['rad','dire'])assert.equal(at(1593.667,view).moves.length,0);
  }else if(key===rock){
   const [cast]=b.casts,[flight]=b.flights;
   assert.equal(d.heroNames[cast[24]],'brewmaster');
   assert.equal(b.names[cast[23]],'npc_dota_brewmaster_earth_1');
   assert.equal(cast[2],-1);
   assert.equal(flight[7],cast[5]);
   assert.equal(flight[8],cast[7]);
   assert.equal(flight[12],800);
   assert.equal(flight[1],598433);
   index.p.overrides['skill:'+rock]=true;
   assert.equal(at(597.5).flights[0]?.actor,-1);
   assert.equal(at(598.433).flights.length,0);
  }else if(key===wall){
   const [zone]=b.regions;
   assert.ok(zone[9]&4096);
   index.p.overrides['skill:'+wall]=true;
   const area=at(2767).areas.find(z=>z.key===wall);
   assert.equal(area.shape,2);
   assert.ok(Math.abs(Math.hypot(area.axis[0]-area.point[0],area.axis[1]-area.point[1])-1360)<2);
  }else if(key===frost){
   index.p.overrides['skill:'+key]=true;
   const [z]=b.regions,area=ms=>at(ms/1000).areas.find(a=>a.key===key);
   assert.ok(z[9]&8192);
   assert.equal(z[6],150);assert.equal(z[24],0);
   assert.equal(area(z[14]-1),undefined);
   assert.equal(area(z[10]-1)?.warning,true);
   assert.equal(area(z[10])?.warning,false);
   assert.equal(area(z[10]+500)?.formation,300);
   assert.equal(area(z[1]),undefined);
  }else if(key===crash||key===slash){
   index.p.overrides['skill:'+key]=true;
   const zs=b.regions.filter(r=>r[13]===3),active=t=>at(t/1000).areas.filter(a=>a.shape===3);
   assert.equal(zs.length,key===crash?8:2);
   for(const z of zs){
    assert.ok(Math.abs(Math.hypot(z[16]-z[4],z[17]-z[5])-1050)<2);
    assert.equal(z[6],key===crash?215:155);
    assert.equal(!!(z[9]&256),key===crash);
    const same=v=>v.from===z[0]&&v.axis[0]===z[16]&&v.axis[1]===z[17];
    assert.ok(active(z[0]).some(same));
    assert.ok(!active(z[1]).some(same));
   }
   if(key===crash)assert.equal(new Set(active(zs[0][0]).map(z=>z.axis.join(','))).size,4);
  }else if(key===arrow){
   index.p.overrides['skill:'+key]=true;
   const [f]=b.flights;
   assert.ok(f[20]&4096);
   assert.deepEqual(f.slice(18,20),[115,115]);
   assert.equal(at(f[0]/1000).flights.length,1);
   assert.deepEqual([...at(f[0]/1000).flights[0].cone.slice(2)],[115,115]);
   assert.equal(at((f[1]-1)/1000).flights.length,1);
   assert.equal(at(f[1]/1000).flights.length,0);
  }else if(key===orb){
   index.p.overrides['skill:'+key]=true;
   const [f]=b.flights,head=t=>at(t).flights[0].head;
   assert.equal(f[15],6);assert.equal(f[17],2);
   assert.equal(at(25.499).flights.length,0);
   assert.equal(at(30.667).flights.length,0);
   assert.ok(head(26)[0]>head(25.5)[0]);
   assert.ok(head(30.55)[0]<head(30.2)[0]);
   assert.deepEqual([...head(25.533)],[15490,15857]);
  }else if(key===ship){
   index.p.overrides['skill:'+key]=true;
   const balls=b.flights.filter(f=>f[16]===1200);
   assert.equal(balls.length,60);
   const handles=new Set(balls.map(f=>f[9]));
   const active=ms=>at(ms/1000).flights.filter(f=>handles.has(f.handle));
   assert.equal(active(1328532).length,0);
   assert.equal(active(1328533).length,0);
   const fleet=t=>at(t).flights.filter(f=>f.key===ship);
   assert.equal(fleet(1328.533).length,1);
   assert.equal(fleet(1330.4).length,2);
   assert.equal(fleet(1330.8).length,1);
   assert.equal(fleet(1333.267).length,0);
   assert.equal(active(Math.max(...balls.map(f=>f[1]))).length,0);
  }else if(key===immune){
   const c=b.casts[0],z=b.regions.find(z=>z[9]&32768);
   const mod='modifier_black_king_bar_immune';
   assert.equal(c[2],-1);assert.equal(c[24],c[22]);assert.equal(z[3],c[5]);
   assert.equal(b.names[z[25]],mod);
   index.p.overrides['state:'+mod]=true;
   const ms=z[0]+1800,s=at(ms/1000);
   assert.ok(!s.badges.get(c[24])?.some(a=>a.key===mod));
   assert.ok(s.areas.some(a=>a.replica===mod&&a.owner===c[5]));
   assert.ok(!at(z[1]/1000).areas.some(a=>a.replica===mod));
   for(const side of ['rad','dire'])assert.ok(!at(ms/1000,side).areas.some(a=>a.replica));
  }else if(key===ward){
   index.p.overrides['item:'+key]=true;
   const [z]=b.regions,c=b.casts[z[2]],team=d.teams[c[2]]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
   assert.equal(b.regions.length,1);
   const placed=(ms,view)=>at(ms/1000,view).areas.filter(x=>x.key===key);
   if(start<50000){
    assert.ok(at(31.167).casts.some(x=>x.switchWard));
    assert.equal(placed(31167).length,0);
    assert.equal(placed(35599).length,0);
    assert.equal(placed(35600)[0]?.unitKey,'npc_dota_sentry_wards');
   }else assert.equal(placed(72133)[0]?.unitKey,'npc_dota_observer_wards');
   assert.equal(placed(z[0],team)[0]?.owner,z[3]);
   assert.equal(placed(z[0],enemy).length,0);
   assert.equal(placed(z[1]).length,0);
   index.p.layers.items=false;
   assert.equal(placed(z[0]).length,0);
  }else if([healer,sticky,mine,book,wolf].includes(key)){
   index.p.overrides[(key===book?'item:':'skill:')+key]=true;
   const active=ms=>at(ms/1000).areas.filter(z=>z.key===key&&z.unit);
   const created=z=>key===wolf?Math.max(z[0],z[22]??z[0]):z[0];
   const [c]=b.casts,units=active(created(b.regions[0]));
   assert.equal(units.length,key===book?4:key===wolf?(c[10]&4?3:2):1);
   assert.equal(new Set(units.map(z=>z.owner)).size,units.length);
   if(key===book){
    assert.equal(units.filter(z=>z.unitKey==='npc_dota_necronomicon_archer_3').length,2);
    for(const [ms,n] of [[3143199,4],[3143200,3],[3144334,2],[3144800,1],[3145134,0]])assert.equal(active(ms).length,n);
   }else if(key===wolf){
    assert.ok(units.every(x=>x.unitKey===(c[10]&4?'npc_dota_lycan_wolf4':'npc_dota_lycan_wolf1')));
   }else{
    assert.equal(units[0].unitKey,({[healer]:'npc_dota_juggernaut_healing_ward',[sticky]:'npc_dota_techies_remote_mine',
     [mine]:'npc_dota_techies_land_mine'})[key]);
   }
   for(const z of b.regions){
    const find=ms=>active(ms).find(x=>x.owner===z[3]);
    assert.equal(find(created(z)-1),undefined);
    if(z[11].length){
     const [ms,x,y]=z[11];
     assert.deepEqual([...find(ms).point],[x,y]);
    }
    assert.equal(find(z[1]),undefined);
   }
  }else if(key===multi){
   index.p.overrides['skill:'+key]=true;
   assert.equal(b.flights.length,0);
   assert.equal(at(203.032).channels.length,0);
   assert.equal(at(203.033).channels[0]?.interrupted,true);
   assert.equal(at(203.733).channels.length,0);
  }else if(key===net){
   index.p.overrides['skill:'+key]=true;
   const [f]=b.flights,[z]=b.regions;
   assert.ok(z[9]&65536);
   const ms=start===497600?497667:2343934;
   assert.equal(f[1],ms);
   assert.equal(z[0],ms);
   assert.equal(at(ms/1000).flights.length,0);
   assert.equal(at((ms-1)/1000).flights.length,start===497600?0:1);
   assert.equal(at(ms/1000).areas[0]?.radius,start===497600?275:339);
   assert.equal(at((ms+275)/1000).areas.length,0);
  }else if(key===phantom){
   index.p.overrides['skill:'+key]=true;
   const f=b.flights.find(r=>r[0]===1631600);
   assert.ok(b.regions.some(z=>z[3]===f[7]&&z[1]===f[0]));
   assert.notEqual(f[16],b.casts[f[6]][6]);
   assert.equal(at(1631.6).flights.length,2);
   assert.equal(at(1632.567).flights.length,1);
   assert.equal(at(1632.867).flights.length,0);
  }else if(key===avalanche||key===nova){
   const [c]=b.casts,[z]=b.regions;
   const expected=key===avalanche?[325,340,355,370][c[9]-1]:425;
   assert.equal(b.casts.length,1);
   assert.equal(b.regions.length,1);
   assert.equal(z[0],end-276);
   assert.equal(z[9]&(2048|4|2),2048|4|2);
   assert.ok(z[0]>=c[0]&&z[24]>=0&&z[24]<1000);
   assert.equal(z[6],expected);
   assert.equal(z[21],expected);
   assert.ok(Math.abs(z[20]-expected)<.05);
   const api=model.run('BattleIndex');
   api.select(index.p,'skill','all');
   const impact=(ms,side='all')=>at(ms/1000,side).areas.find(a=>a.key===key&&a.impact);
   assert.equal(impact(z[0]-1),undefined);
   assert.equal(impact(z[0])?.radius,expected);
   assert.equal(impact(z[0]+274)?.radius,expected);
   assert.equal(impact(z[0]+275),undefined);
   assert.equal(impact(z[0],'rad')?.radius,expected);
   assert.equal(impact(z[0],'dire'),undefined);
   index.p.layers.areas=false;
   assert.equal(impact(z[0]),undefined);
   index.p.layers.areas=true;
  }else if(key===snare){
   const lines=(ms,view='all')=>at(ms/1000,view).areas.filter(a=>a.thread&&a.axis);
   for(const [i,c] of b.casts.entries()){
    const team=d.teams[c[2]]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
    const pair=b.regions.filter(r=>r[2]===i);
    assert.equal(pair.length,2);
    const main=pair.find(r=>r[9]&512),second=pair.find(r=>r[9]&256);
    const line=(ms,side)=>lines(ms,side).find(a=>a.cast===i);
    assert.ok(main&&second&&main[3]!==second[3]&&main[15]!==second[15]);
    assert.ok(pair.every(p=>p[19]>=0&&p[19]<1000));
    assert.ok(Math.hypot(main[16]-second[4],main[17]-second[5])<1);
    assert.equal(line(main[14]-1),undefined);
    assert.equal(line(main[14],team)?.warning,true);
    assert.equal(line(main[10]-1)?.warning,true);
    assert.equal(line(main[10])?.warning,false);
    assert.deepEqual([...line(main[10]).axis],main.slice(16,18));
    assert.equal(line(main[1]-1)?.warning,false);
    assert.equal(line(main[1]),undefined);
    for(const t of [main[14],main[10],main[1]-1])
     assert.equal(at(t/1000,enemy).areas.filter(z=>z.key===key).length,0);
    index.p.layers.areas=false;
    assert.equal(line(main[10]),undefined);
    index.p.layers.areas=true;
   }
   if(start===4688580){
    // The auxiliary endpoint retires four seconds before the real trap.
    assert.equal(lines(4703534).length,2);
    assert.equal(lines(4707533).length,2);
    assert.equal(lines(4707534).length,1);
   }
   if(start===4760450){
    const targets=ms=>[...at(ms/1000).badges.values()].filter(xs=>xs.some(s=>s.skill===key)).length;
    assert.equal(targets(4762499),0);
    assert.equal(targets(4762500),1);
    assert.equal(targets(4765067),2);
    index.p.overrides['skill:'+key]=false;
    assert.equal(lines(4765067).length,0);
    assert.equal(targets(4765067),2);
    index.p.overrides['skill:'+key]=true;
    assert.equal(targets(4765500),1);
    assert.equal(lines(4766534).length,0);
    assert.equal(targets(4766534),1);
    assert.equal(targets(4768067),0);
   }
  }else if(key===jinada||key===frostArrow||key===hands){
   const expected=key===hands?Array(start===1349600?1:5).fill(2):key===jinada?[start===511150?2:3]:[1,0];
   assert.deepEqual(b.actions.map(a=>a[5]),expected);
   if(key===hands){
    assert.equal(b.casts.length,0);
    assert.ok(b.actions.every(a=>a[6]>=0&&a[2]!==a[6]&&a[8]===0));
   }
   for(const a of b.actions){
    const ms=a[0],team=d.teams[a[2]]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
    const get=(offset,view='all')=>at((ms+offset)/1000,view).actions.find(v=>v.at===ms&&v.key===key);
    index.p.overrides['skill:'+key]=true;
    assert.equal(get(-1),undefined);
    assert.equal(get(0)?.type,a[5]);
    assert.equal(get(759,team)?.actor,a[2]);
    assert.equal(get(760),undefined);
    assert.equal(get(0,enemy),undefined);
    assert.equal(get(0,team).target,undefined);
    assert.equal(get(0,team).amount,undefined);
    if(key===jinada)assert.ok(a[8]>0&&a[6]>=0&&a[2]!==a[6]);
    index.p.overrides['skill:'+key]=false;
    assert.equal(get(0),undefined);
   }
  }else if(key==='item_harpoon'){
   // Both the end clock and the cast arrived on this packet. Keep the
   // item, actual caster and target, without moving it one tick earlier.
   const [c]=b.casts;
   assert.equal(b.casts.length,1);
   assert.equal(c[0],Math.round(d.duration*1000));
   assert.equal(c[8],100670);
   assert.deepEqual([d.heroNames[c[2]],d.heroNames[c[3]]],['magnataur','invoker']);
   assert.deepEqual([c[5],c[6],c[7]],[11404760,2246927,312748]);
   index.p.overrides['item:'+key]=true;
   const aimed=t=>at(t).casts.filter(a=>a.key===key);
   assert.equal(aimed((c[0]-1)/1000).length,0);
   const shown=aimed(d.duration);
   assert.equal(shown.length,1);
   assert.equal(shown[0].actor,c[2]);
   assert.deepEqual([...shown[0].aim],[23242,21193]);
   // There is a launch on the final tick, but no subsequent impact.
   const [f]=b.flights;
   assert.equal(b.flights.length,1);
   assert.deepEqual([f[0],f[1],f[15]],[c[0],c[0]+1,5]);
   assert.deepEqual([f[7],f[8],f[16]],[c[5],c[7],c[6]]);
   assert.equal(at((c[0]-1)/1000).flights.length,0);
   assert.equal(at(d.duration).flights.length,1);
   assert.equal(at(d.duration).hits.length,0);
   assert.equal(at((c[0]+1)/1000).flights.length,0);
  }else if(key==='ember_spirit_fire_remnant'){
   // The official end precedes a tick-based estimate. The last position
   // must survive even when the previous packet's estimate is discarded.
   const z=b.regions.find(r=>r[9]&16);
   const endMs=Math.round(d.duration*1000);
   assert.equal(z[1],endMs+1);
   assert.deepEqual(z[11],[endMs,9838,10107,15]);
   index.p.overrides['skill:'+key]=true;
   const area=t=>at(t).areas.find(a=>a.key===key&&a.unit);
   assert.deepEqual([...area(d.duration).point],[9838,10107]);
   assert.equal(area((endMs+1)/1000),undefined);
   assert.notDeepEqual([...area((endMs-1)/1000).point],[9838,10107]);
  }else if(key===chrono){
   const [z]=b.regions,[c]=b.casts;
   const area=ms=>at(ms/1000).areas.find(a=>a.key===key);
   assert.deepEqual([z[0],z[14],c[0],z[1]],[3227400,3227400,3227500,3232200]);
   assert.equal(area(c[0]-1),undefined);
   assert.equal(area(c[0]).radius,500);
   assert.equal(area(z[1]),undefined);
  }else if(key===shot){
   const [z]=b.regions;
   assert.equal(d.heroNames[b.casts[0][2]],'rubick');
   assert.ok(b.casts[0][10]&1);
   assert.ok(z[9]&16384);
   assert.equal(z[19],0);
   assert.equal(z[6],491);assert.equal(z[20],z[21]);
   const area=t=>at(t).areas.find(a=>a.key===key);
   assert.equal(area((z[18]-1)/1000).radius,0);
   assert.equal(area(z[18]/1000).radius,491);
  }
  const t=(start+end)/2000,first=snapshot(t);
  for(const side of ['rad','dire','all']){
   snapshot(end/1000,side);
   snapshot(start/1000,side);
  }
  assert.equal(snapshot(t),first,'seek and visibility '+id);
 }
 console.log('PASS',cases.length,'saved DEM slices, including same-frame stops, return legs, trap anchors, autocast and passive triggers');
}
function checkFlightWidths(){
 const {fixture}=require('./test-battle-earthshaker.cjs');
 const {auditMap}=require('./battle-mechanics.cjs');
 for(const [hero,key,width,field] of [
  ['kunkka','kunkka_tidal_wave',825,'width'],
  ['keeper_of_the_light','keeper_of_the_light_illuminate',400,'width'],
  ['shredder','shredder_chakram',200,'radius']
 ]){
  const d=fixture([hero,'axe'],[key]),b=d.battle;
  b.casts.push([1000,0,0,-1,15,501,600,0,30,2,0,5,0,12000,13000,0,0,0,0,1000]);
  const [speed,range]=hero==='kunkka'?[700,1800]:[900,900];
  b.flights.push([1000,2000,0,0,-1,2,0,501,0,91,12000,13000,speed,0,0,0,range,0,width,width,2,0]);
  const model=load(d),at=model.index.at;
  assert.equal(model.at(1.5).flights[0][field],width);
  const rows=auditMap(d,model,'synthetic',[]);
  if(hero==='kunkka')assert.equal(rows.get(key).counts[14],1);
  // A dedicated wave or disc must still fail the audit if its size changes.
  model.index.at=(...args)=>{
   const scene=at(...args);
   for(const leg of scene.flights)if(leg.key===key)leg[field]--;
   return scene;
  };
  assert.throws(()=>auditMap(d,model,'synthetic',[]),/wave width|disc radius/);
 }
}
(async()=>{
 if(process.argv[2]==='--extract-areas')return extractAreas(process.argv[3],process.argv.slice(4));
 if(process.argv[2]==='--extract')await extract(process.argv[3]);
 test();
 checkFlightWidths();
})().catch(e=>{console.error(e);process.exitCode=1});

// Keep hero-specific boundary cases in the standard offline CI suite.
require("./test-battle-weaver.cjs").synthetic();
require("./test-battle-batrider.cjs").synthetic();
require("./test-battle-morphling.cjs").synthetic();
require("./test-battle-undying.cjs").synthetic();
require("./test-battle-silencer.cjs").synthetic();
require("./test-battle-shredder.cjs").synthetic();
require("./test-battle-storm-spirit.cjs").synthetic();
require("./test-battle-earthshaker.cjs").synthetic();
require("./test-battle-terrorblade.cjs").synthetic();
require("./test-battle-dark-seer.cjs").synthetic();
require("./test-battle-kunkka.cjs").synthetic();
require("./test-battle-stolen-casts.cjs").synthetic();
require("./test-battle-phantom-assassin.cjs").synthetic();
require("./test-battle-windrunner.cjs").synthetic();
require("./test-battle-rubick.cjs").synthetic();
require("./test-battle-antimage.cjs").synthetic();
require("./test-battle-snapfire.cjs").synthetic();
require("./test-battle-lone-druid.cjs").synthetic();
require("./test-battle-clockwerk.cjs").synthetic();
require("./test-battle-keeper.cjs").synthetic();
require("./test-battle-huskar.cjs").synthetic();
require("./test-battle-wyvern.cjs").synthetic();
require("./test-battle-legion.cjs").synthetic();
require("./test-battle-kez.cjs").synthetic();
require("./test-battle-clinkz.cjs").synthetic();
require("./test-battle-luna.cjs").synthetic();
require("./test-battle-magnus.cjs").synthetic();
require("./test-battle-mars.cjs").synthetic();
require("./test-battle-trio.cjs").checkLedger();
require("./test-battle-brewmaster.cjs").synthetic();
require("./test-battle-cinder.cjs").synthetic();
require("./test-battle-jakiro.cjs").synthetic();
require("./test-battle-bane.cjs").synthetic();
require("./test-battle-lancer-ember-chaos.cjs").synthetic();
require("./test-battle-sniper.cjs").synthetic();
require("./test-battle-tusk.cjs").synthetic();
require("./test-battle-venomancer.cjs").synthetic();
require("./test-battle-leshrac.cjs").synthetic();
require("./test-battle-lycan.cjs").synthetic();
require("./test-battle-largo.cjs").synthetic();
require("./test-battle-tidehunter.cjs").synthetic();
require("./test-battle-razor.cjs").synthetic();
require("./test-battle-riki.cjs").synthetic();
require("./test-battle-lina.cjs").synthetic();
require("./test-battle-marci-enchantress-enigma.cjs").synthetic();
require("./test-battle-earth-spirit.cjs").synthetic();
require("./test-battle-axe.cjs").synthetic();
