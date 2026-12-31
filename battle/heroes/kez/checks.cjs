// node scripts/test-battle-kez.cjs [directory of fresh exports] [old exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs'),{fixture}=require('../../../scripts/battle-tests/records.cjs');
const echo='kez_echo_slash',claw='kez_grappling_claw',rush='kez_falcon_rush',sai='kez_shodo_sai',
 swap='kez_switch_weapons',dance='kez_raptor_dance',veil='kez_ravens_veil',blade='kez_kazurai_katana',
 toss='kez_talon_toss',cancel=sai+'_parry_cancel';
const cue=(s,kind)=>s.kez.find(c=>c.kind===kind);
const wave=s=>cue(s,'wave'),weapon=s=>cue(s,'weapon')?.weapon;
const state=(s,text)=>s.kez.find(c=>c.text===text);
const targets=(s,key)=>Array.from(s.hits).filter(h=>h.key===key).map(h=>h.target).sort();
const channel=s=>s.channels.find(c=>c.key===dance);
function synthetic(){
 const d=fixture(['kez','axe','lion'],[echo,claw,rush,sai,swap,dance,veil,blade,toss,cancel]);
 const b=d.battle;
 const cast=(t,key,target=-1)=>b.casts.push([t,b.names.indexOf(key),0,target,15,500,600+b.names.indexOf(key),
  target<0?0:500+target,t/10,3,2,5,0,12000,13000,t/10,0,0,0,t])-1;
 const mod=(t,stop,k,key,target=0,length=stop-t)=>{
  if(!b.names.includes(k))b.names.push(k);
  const n=b.names.indexOf(key);
  b.links.push([t,target,b.names.indexOf(k),0,0,100+b.links.length,500+target,500,n,stop,length,600+n,15]);
 };
 const area=(ms,c,r=200,end=ms)=>[ms,end,c,500,12000,13000,r,0,15,2574,ms,[],[],3,ms,0,13000,13000,ms,0,0];
 for(const f of d.frames)f[2][0][9]=[[echo,1,1],[swap,1,3]];
 b.paths[0]=[0,12000,13000,1100,0,0,500,170,90,2400,0,0,200,200,0,500,100,0];
 const a=cast(1000,echo);
 for(const ms of [1100,1800,2500])b.regions.push(area(ms,a));
 for(const [ms,who] of [[1100,1],[1100,2],[1800,1]])b.hits.push([ms,0,0,who,15,12200,13000,ms/10,500+who,74,1,0,512,-1]);
 b.hits.push([2500,7,0,1,15,12200,13000,250,501,5,0,0,0,-1]);
 for(const [t,weapon] of [[1500,'sai'],[1550,'katana'],[1590,'sai']])
  mod(t,t+40,'modifier_'+swap+'_flutter_'+weapon,swap);
 b.life[0].push(2700,0,2850,1);
 const q=cast(3000,sai);
 b.regions.push(area(3000,q,250));
 mod(3000,4500,'modifier_'+sai+'_parry',sai);
 mod(3050,4900,'modifier_'+sai+'_mark',sai,1);
 mod(3050,3450,'modifier_bashed',sai,1);
 mod(3100,4900,'modifier_'+sai+'_mark',veil,2);
 cast(3200,cancel);
 mod(3500,3850,'modifier_bashed',sai,1);
 mod(3600,3840,'modifier_kez_katana_shard_debuff',blade,2,510);
 mod(3600,3950,'modifier_stunned',blade,1);
 const tree=cast(4000,claw),miss=cast(5000,claw),hero=cast(6000,claw,1);
 for(const [ms,c,handle] of [[4000,tree,0],[5000,miss,0],[6000,hero,501]]){
  const r=area(ms,c,0,ms+500);r[3]=handle;r[9]=522;r[20]=3000;
  if(handle)r[11]=[ms,12200,13000,15,ms+100,12200,13000,14];
  b.regions.push(r);
 }
 for(const t of [4200,6200])mod(t,t+300,'modifier_'+claw+'_movement',claw,0,-1);
 const z=cast(7000,rush);
 mod(7000,8000,'modifier_'+rush,rush);
 b.moves.push([7100,7200,z,0,12000,13000,12085,13000,15,1,501]);
 // One stationary echo projectile, no second dash.
 b.flights.push([7700,7800,2,0,2,1,z,0,502,123,12000,13000,2000,[7700,12000,13000],15,1,0]);
 mod(8000,8200,'modifier_'+dance+'_immune',dance,0,-1);
 mod(9000,11000,'modifier_'+dance+'_immune',dance,0,-1);
 const strike=cast(10000,dance);
 for(const t of [10020,10320])b.regions.push(area(t,strike,475));
 const smoke=cast(12000,veil),front=area(12000,smoke,1500);front[20]=1500;b.regions.push(front);
 mod(12000,12300,'modifier_'+veil+'_buff',veil,0,8000);
 mod(12100,12140,'modifier_'+veil+'_blind',veil,1);
 mod(12200,16300,'modifier_'+veil+'_blind',veil,2);
 // The enemy first loses vision, then gets true sight while Veil is still up.
 for(const [t,mask] of [[12000,13],[12200,15]]){
  const rows=d.frames[2][2].map(r=>r.slice());
  rows[0][7]=mask;
  d.frames.push([t/10,t/1000,rows]);
 }
 const {at,index,run}=load(d);
 assert.ok(index.choices(0,'all').groups.get(0).has(blade));
 const paint=run('battle.heroRules.find(r=>r.id==="kez").draw'),placed=[];
 for(const x of [-2,99,102]){
  const pin={x,y:50,u:x,v:50,i:0};
  paint({scene:at(.01),points:[pin],w:100,h:100,size:20,free:()=>true,place:(...args)=>placed.push(args),reserve(){}});
 }
 assert.equal(placed.length,1);
 assert.equal(placed[0][0],'kezWeapon');
 assert.ok(placed[0][1]<99);
 for(const mode of ['default','all']){
  run("for(const g of ['skill','state'])BattleIndex.select(battle.p,g,'"+mode+"')");
  assert.equal(weapon(at(0)),'katana');
  assert.equal(weapon(at(1.5)),'sai');
  assert.equal(weapon(at(1.55)),'katana');
  assert.equal(weapon(at(1.59)),'sai');
  assert.equal(weapon(at(2.7)),undefined);
  assert.equal(weapon(at(2.85)),'sai');
  assert.equal(wave(at(1.099)),undefined);
  assert.ok(at(1.001).casts.some(c=>c.key===echo));
  assert.ok(!at(1.101).casts.some(c=>c.key===echo));
  assert.deepEqual(targets(at(1.1),echo),[1,2]);
  assert.deepEqual(targets(at(1.25,'rad'),echo),[2]);
  assert.deepEqual(targets(at(1.8),echo),[1]);
  assert.equal(wave(at(2.5)).number,3);
  assert.equal(at(2.5).hits.length,0);
  assert.deepEqual(wave(at(1.8)).origin,wave(at(1.1)).origin);
  assert.equal(wave(at(1.8,'dire')),undefined);
  assert.equal(at(1.1).areas.length,0);
  assert.ok(cue(at(3.15),'guard'));
  assert.ok(!state(at(3.15),'攻击眩晕'));
  assert.equal(cue(at(3.2),'guard'),undefined);
  assert.equal(state(at(3.2),'招架眩晕').remaining,250);
  assert.equal(state(at(3.45),'招架眩晕'),undefined);
  assert.ok(state(at(3.51),'攻击眩晕'));
  assert.ok(state(at(3.61),'背刺眩晕'));
  assert.equal(state(at(3.61),'锁定').remaining,500);
  assert.equal(state(at(3.84),'锁定'),undefined);
  assert.equal(cue(at(4.1),'hook').latched,false);
  assert.equal(cue(at(4.2),'hook').latched,true);
  assert.equal(cue(at(4.2),'hook').tree,true);
  assert.equal(cue(at(4.5),'hook'),undefined);
  assert.ok(cue(at(4.5),'land'));
  assert.equal(cue(at(4.84),'land'),undefined);
  assert.equal(cue(at(5.4),'hook').latched,false);
  assert.equal(cue(at(5.5),'land'),undefined);
  assert.equal(cue(at(6.21),'hook').target,1);
  assert.equal(cue(at(6.21,'rad'),'hook'),undefined);
  assert.equal(cue(at(6.21,'dire'),'hook'),undefined);
  assert.equal(cue(at(7.21),'dash').target,1);
  assert.equal(cue(at(7.72),'dash'),undefined);
  assert.equal(at(7.72).flights.length,1);
  assert.equal(state(at(7.72),'天隼冲击').remaining,280);
  assert.equal(channel(at(8.01)).elapsed,10);
  assert.equal(channel(at(8.2)),undefined);
  assert.equal(wave(at(8.5)),undefined);
  assert.equal(channel(at(9.5)).normal,1000);
  assert.equal(channel(at(10)),undefined);
  assert.equal(wave(at(10.02)).radius,475);
  assert.equal(wave(at(10.32)).number,2);
  assert.ok(state(at(12.05),'隐身'));
  assert.equal(state(at(12.12),'致盲').target,1);
  assert.equal(state(at(12.15),'致盲'),undefined);
  assert.equal(state(at(12.25),'致盲').target,2);
  assert.equal(state(at(12.3),'隐身'),undefined);
  assert.equal(cue(at(12.4),'veil').radius,600);
  assert.equal(cue(at(13),'veil'),undefined);
  assert.equal(weapon(at(12.12,'dire')),undefined);
  assert.equal(index.hero(0,12120,'dire'),null);
  assert.equal(state(at(12.12,'dire'),'致盲').key,null);
  assert.ok(index.hero(0,12250,'dire'));
  assert.equal(weapon(at(12.25,'dire')),'sai');
  assert.equal(state(at(12.25,'dire'),'隐身'),undefined);
  for(const [t,key,kind] of [[1.1,echo,'wave'],[1.1,swap,'weapon'],[3.1,sai,'guard'],[4.3,claw,'hook'],
   [7.15,rush,'dash'],[9.8,dance,'prep'],[12.1,veil,'veil']]){
   index.p.overrides['skill:'+key]=false;
   assert.equal(kind==='prep'?channel(at(t)):cue(at(t),kind),undefined);
   delete index.p.overrides['skill:'+key];
  }
  index.p.overrides['skill:'+blade]=false;
  assert.equal(state(at(3.61),'锁定'),undefined);
  delete index.p.overrides['skill:'+blade];
  index.p.layers.states=false;
  assert.equal(channel(at(9.8)),undefined);
  assert.equal(index.hero(0,12120,'dire'),null);
  assert.equal(state(at(12.12),'隐身'),undefined);
  index.p.layers.states=true;
 }
 const noBattle=fixture(['kez','axe'],[echo]);delete noBattle.battle;
 assert.equal(load(noBattle).index.enhanced,false);
 const stolen=fixture(['kez','rubick','lion'],[sai]);
 stolen.events=[[1400,14,'modifier_add','rubick','lion','modifier_bashed',1,.4,false,sai,15,true]];
 const other=load(stolen).at(14.1);
 assert.ok(other.badges.get(2).some(m=>m.skill===sai));
 assert.ok(!state(other,'攻击眩晕'));
}
function read(dir,id,expected){
 const d=JSON.parse(fs.readFileSync(path.resolve(dir,id+'.json'),'utf8'));
 if(expected){
  const b=d.battle,key=r=>b.names[b.casts[r[2]][1]];
  const hooks=b.regions.filter(r=>key(r)===claw),trees=hooks.filter(r=>!r[3]);
  const pulls=b.links.filter(r=>b.names[r[2]]==='modifier_'+claw+'_movement');
  assert.equal(new Set(hooks.map(r=>r[2])).size,hooks.length);
  assert.deepEqual([hooks.length-trees.length,trees.length,pulls.length],expected);
  for(const r of b.moves.filter(r=>key(r)===rush)){
   assert.ok(r[10]>0&&r[10]<16777215);
   if(r[9]>=0)assert.notEqual(d.teams[r[3]],d.teams[r[9]]);
  }
 }
 return load(d);
}
function first(dir){
 const {at,index,slot,run}=read(dir,9166429977,[29,12,40]),kez=slot('kez');
 const hold=(t,side)=>cue(at(t,side),'hook');
 const blind=t=>Array.from(at(t).kez).filter(s=>s.text==='致盲').map(s=>s.target);
 for(const mode of ['default','all']){
  run("for(const g of ['skill','state'])BattleIndex.select(battle.p,g,'"+mode+"')");
  assert.equal(weapon(at(0)),'katana');
  assert.ok(at(7.7).casts.some(c=>c.key===echo));
  assert.deepEqual(targets(at(7.8),echo),[slot('pudge'),slot('antimage')]);
  assert.equal(wave(at(7.8)).radius,200);
  assert.equal(wave(at(8.5)),undefined);
  assert.equal(weapon(at(9.1)),undefined); // The second swing survives the caster.
  assert.equal(wave(at(9.1)).number,2);
  assert.deepEqual(wave(at(9.1)).origin,wave(at(7.8)).origin);
  assert.deepEqual(wave(at(9.1)).axis,wave(at(7.8)).axis);
  assert.deepEqual(targets(at(9.1),echo),[slot('antimage')]);
  assert.equal(weapon(at(183.899)),'katana');
  assert.equal(weapon(at(183.9)),'sai');
  assert.ok(cue(at(184.067),'guard'));
  assert.ok(cue(at(185.566),'guard'));
  assert.equal(cue(at(185.567),'guard'),undefined);
  assert.equal(hold(205.88).latched,false);
  assert.equal(hold(205.933).latched,true);
  assert.equal(hold(205.933).target,slot('keeper_of_the_light'));
  assert.notDeepEqual(hold(205.933).where,hold(206.01).where);
  assert.equal(hold(206.067),undefined);
  assert.deepEqual(targets(at(206.067),claw),[slot('keeper_of_the_light')]);
  assert.ok(hold(205.88,'dire'));
  assert.equal(hold(205.88,'rad'),undefined);
  assert.equal(hold(769.82).latched,false);
  assert.equal(hold(770.05).tree,true);
  assert.deepEqual(Array.from(hold(770.05).tip),[11200,17856]);
  assert.equal(hold(770.05,'rad'),undefined);
  assert.equal(hold(770.4),undefined);
  assert.ok(cue(at(770.4),'land'));
  assert.equal(cue(at(593.133),'veil').radius,0);
  assert.equal(cue(at(593.633),'veil').radius,750);
  assert.deepEqual(blind(593.466),[]);
  assert.deepEqual(blind(593.467),[slot('antimage')]);
  assert.deepEqual(blind(593.667),[slot('antimage'),slot('ringmaster')]);
  assert.deepEqual(blind(593.967),[slot('ringmaster'),slot('pudge')]);
  assert.ok(state(at(593.7,'dire'),'隐身'));
  assert.equal(index.hero(kez,593500,'rad'),null);
  assert.equal(weapon(at(593.766,'rad')),undefined);
  assert.equal(state(at(593.766,'rad'),'致盲').key,null);
  assert.equal(weapon(at(593.767,'rad')),'sai');
  assert.equal(state(at(593.767,'rad'),'隐身'),undefined);
  assert.equal(cue(at(594.133),'veil'),undefined);
  assert.equal(state(at(594.133),'隐身'),undefined);
  assert.ok(at(594.133).casts.some(c=>c.key===toss));
  assert.deepEqual(targets(at(594.333),toss),[slot('antimage')]);
  assert.ok(at(594.333).badges.get(slot('antimage')).some(m=>m.key==='modifier_'+toss+'_silence'));
  assert.equal(state(at(1007.567),'锁定').target,slot('omniknight'));
  assert.equal(state(at(1007.8),'锁定'),undefined);
  assert.equal(state(at(1744.167),'天隼冲击').remaining,6000);
  assert.equal(cue(at(1748.9),'dash'),undefined);
  assert.equal(cue(at(2164.65),'dash').target,slot('ringmaster'));
  assert.equal(cue(at(2164.65,'rad'),'dash'),undefined);
  assert.equal(channel(at(1892.232)),undefined);
  assert.equal(channel(at(1892.233)).elapsed,0);
  assert.equal(channel(at(1893.233)),undefined);
  const triggered=at(1893.267);
  assert.deepEqual(Array.from(triggered.kez).filter(s=>s.text==='攻击眩晕'&&s.key===veil)
   .map(s=>s.target).sort(),[slot('pudge'),slot('omniknight')]);
  assert.ok(![...triggered.badges.values()].flat().some(m=>m.skill===veil));
  assert.equal(state(at(1894.067),'攻击眩晕'),undefined);
  for(const [i,t] of [1893.267,1893.567,1893.867,1894.167,1894.467].entries()){
   const s=at(t);
   assert.equal(wave(s).number,i+1);
   assert.equal(wave(s).radius,425);
   assert.equal(s.kez.filter(e=>e.kind==='wave').length,1);
   assert.deepEqual(targets(s,dance),[slot('pudge'),slot('omniknight')]);
   assert.equal(wave(at(t+.25)),undefined);
  }
 }
}
function second(dir){
 const {at,slot}=read(dir,9166828402,[25,49,74]);
 assert.equal(weapon(at(0)),'sai');
 const guard=t=>cue(at(t),'guard');
 const direction=s=>s.axis.map((q,i)=>Math.round(q-s.origin[i]));
 for(const t of [2678,2678.134,2678.232,2678.134]){
  assert.ok(guard(t));
  assert.deepEqual(direction(guard(t)),direction(guard(2678)));
 }
 assert.equal(state(at(2678.133),'招架眩晕'),undefined);
 assert.equal(state(at(2678.134),'招架眩晕').target,slot('slark'));
 assert.equal(guard(2678.233),undefined);
 assert.equal(state(at(2678.233),'招架眩晕').remaining,301);
 assert.equal(state(at(2678.534),'招架眩晕'),undefined);
 assert.equal(cue(at(398.9),'dash'),undefined);
 assert.ok(cue(at(399.34),'dash'));
 assert.equal(cue(at(1697.9),'dash').target,slot('invoker'));
 assert.equal(cue(at(1699.41),'dash').target,slot('bristleback'));
 for(const [i,t] of [2499.467,2500.167,2500.867].entries()){
  assert.equal(wave(at(t)).number,i+1);
  assert.deepEqual(wave(at(t)).origin,wave(at(2499.467)).origin);
 }
}
function third(dir){
 const {at}=read(dir,9167449899,[30,54,83]);
 assert.equal(wave(at(2553.8)).radius,425);
 for(const t of [2797.1,2797.4,2797.7,2798]){
  assert.equal(wave(at(t)).key,dance);
  assert.equal(wave(at(t)).radius,475);
 }
 assert.equal(wave(at(2798.25)),undefined);
}
function legacy(dir){
 const {at}=read(dir,9166429977);
 assert.equal(weapon(at(183.9)),'sai');
 assert.equal(wave(at(7.8)),undefined);
 assert.deepEqual(targets(at(7.8),echo),[0,1]);
 assert.ok(at(205.933).flights.some(f=>f.key===claw));
 assert.equal(cue(at(770.05),'hook'),undefined);
 assert.ok(state(at(1007.567),'锁定'));
 assert.ok(channel(at(1892.233)));
}
module.exports={synthetic};

function runFromCli(){
 synthetic();
  const dir=process.argv[2],checked=['synthetic'];
  if(dir){
   first(dir);second(dir);checked.push('9166429977','9166828402');
   if(fs.existsSync(path.join(dir,'9167449899.json'))){third(dir);checked.push('9167449899')}
  }
  if(process.argv[3]){legacy(process.argv[3]);checked.push('legacy')}
  console.log('PASS Kez',...checked);
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
