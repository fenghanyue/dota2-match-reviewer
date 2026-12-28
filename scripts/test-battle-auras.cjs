// node scripts/test-battle-auras.cjs
// node --expose-gc scripts/test-battle-auras.cjs RAW_DIRECTORY INPUT.json ...
// RAW_DIRECTORY/<match>.out comes from a second read of the DEM by AuraAudit.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('./test-battle.cjs');
const rot='pudge_rot',armlet='item_armlet',nova='leshrac_pulse_nova';
const switches={
 pudge_rot:'pudge_rot',morphling_morph_str:'morphling_morph_str',morphling_morph_agi:'morphling_morph_agi',
 leshrac_pulse_nova:'leshrac_pulse_nova',largo_amphibian_rhapsody:'largo_amphibian_rhapsody_self',
 winter_wyvern_arctic_burn:'winter_wyvern_arctic_burn_flight',doom_bringer_scorched_earth:'doom_bringer_scorched_earth_effect',
 muerta_gunslinger:'muerta_gunslinger',item_armlet:'item_armlet_unholy_strength',item_berserkers_sabatons:'item_berserkers_sabatons_active'
};
const kind=k=>'modifier_'+(switches[k]||k);
const switchKinds=new Set(Object.keys(switches).map(kind));
const cards=(model,j,t,side='all')=>model.run('view="'+side+'";seekTime='+t+';statusIcons('+j+')');
function setup(d){
 const m=load(d);
 for(const g of ['skill','item','state'])m.run('BattleIndex').select(m.index.p,g,'all');
 return m;
}
function fixture(k=rot,hero='pudge'){
 const names=[k,kind(k)],heroes=[hero,'meepo','rubick'];
 const row=mask=>[10000,15000,100,100,100,100,1,mask,[],[]];
 return {id:'123',duration:10,mapBuild:'dota_v7053',heroNames:heroes,teams:[2,3,3],events:[],
  frames:[[1,0,[row(15),row(15),row(15)]],[106,6,[row(5),row(15),row(15)]]],
  battle:{version:1,names,casts:[],paths:[[],[],[]],life:[[0,1],[0,1],[0,1]],
   moves:[],flights:[],globals:[],channels:[],regions:[],hits:[],links:[]}};
}
function log(d,t,mode,target=0,source=0,mask=15){
 const [k,e]=d.battle.names;
 const event=[100+t,t,'modifier_'+mode,d.heroNames[source],d.heroNames[target],e,0,target===source?-1:.5,null,k,mask,null,target===source?0:8];
 d.events.push(event);return event;
}
function cast(d,t,on,mask=15){
 const c=[t*1000,0,0,-1,mask,500,600,0,100+t,1,on?8:16,8,0,10000,15000,100+t];
 d.battle.casts.push(c);return c;
}
function aura(d,t,to,source=0){
 const r=[t*1000,1,1,source,500+source,123+d.battle.links.length,501,500+source,0,to<0?-1:to*1000,500,600+source];
 d.battle.links.push(r);return r;
}
function tests(){
 const d=fixture();
 cast(d,1,true);log(d,1,'add');
 log(d,2,'add',1);aura(d,2,5);
 cast(d,4,false);log(d,4,'remove');
 log(d,5,'remove',1);
 cast(d,6,true,5);log(d,6,'add',0,0,5);
 const m=setup(d),p=m.index.p,on=(t,side)=>m.at(t,side).toggles.length;
 const victim=(t,side)=>m.at(t,side).badges.get(1)?.[0]?.key;
 assert.equal(m.at(.999).casts.length,0);
 assert.equal(m.at(1.759).casts[0].toggle,8);
 assert.equal(on(1.759),0);assert.equal(on(1.76),1);
 assert.equal(on(3.999,'dire'),1);assert.equal(on(4),0);
 assert.equal(m.at(4).casts[0].toggle,16);
 assert.match(cards(m,0,2),/已开启/);
 assert.doesNotMatch(cards(m,1,2.1),/剩余|已开启/);
 assert.equal(victim(1.999),undefined);
 assert.equal(victim(4.999,'dire'),kind(rot));assert.equal(victim(5),undefined);
 assert.equal(on(10),1);assert.equal(on(10,'dire'),0);
 assert.equal(on(2),1);assert.equal(on(.9),0);
 p.skill=false;assert.equal(on(2),0);assert.equal(victim(3),kind(rot));
 p.skill=true;p.layers.states=false;assert.equal(on(2),1);assert.equal(victim(3),undefined);
 const hidden=fixture();
 log(hidden,1,'add',1,0,5);log(hidden,7,'remove',1,0,5);aura(hidden,1,7);
 const h=setup(hidden);
 assert.equal(h.at(3,'dire').badges.get(1)[0].key,null);
 assert.doesNotMatch(cards(h,1,3,'dire'),/pudge|腐烂/);
 assert.equal(h.at(3,'all').badges.get(1)[0].key,kind(rot));
 const clones=fixture();
 log(clones,1,'add',1);log(clones,2,'remove',1); // clone only
 log(clones,3,'add',1);log(clones,3,'add',1,0,5);
 log(clones,4,'remove',1);log(clones,7,'remove',1);aura(clones,3,7);
 const c=setup(clones);
 assert.equal(c.at(1.2).badges.size,0);assert.equal(c.at(3.2).badges.get(1).length,1);
 assert.equal(c.at(6).badges.get(1).length,1);assert.equal(c.at(7).badges.size,0);
 assert.equal(c.at(3.2,'dire').badges.get(1)[0].key,null);
 const staggered=fixture();
 log(staggered,3,'add',1);log(staggered,3.067,'add',1,0,5);aura(staggered,3.033,7);
 const delay=setup(staggered);
 assert.equal(delay.at(3.066).badges.size,0);
 assert.equal(delay.at(3.067).badges.get(1).length,1);assert.equal(delay.at(7).badges.size,0);
 const g=fixture('invoker_ghost_walk','invoker');
 log(g,1,'add',1);log(g,5,'remove',1);aura(g,1,5);
 log(g,6,'add',1);aura(g,6,-1);
 assert.equal(setup(g).at(3).badges.size,1);
 assert.equal(setup(g).at(10).badges.size,1);
 for(const change of [l=>l[0]+=71,l=>l[9]+=71,l=>l[3]=2,l=>l[8]=1,l=>l[1]=2,
   l=>l[4]=0,l=>l[11]=16777215,l=>l[6]=0,l=>l[7]=0]){
  const v=structuredClone(g);change(v.battle.links[0]);assert.equal(setup(v).at(3).badges.size,0);
 }
 const dup=structuredClone(g);aura(dup,1,5,0);assert.equal(setup(dup).at(3).badges.size,0);
 const sources=structuredClone(g);
 sources.events.splice(1,0,[102,2,'modifier_add','rubick','meepo',g.battle.names[1],0,.5,null,g.battle.names[0],15,true,8]);
 log(sources,8,'remove',1,2);aura(sources,2,8,2);
 const separate=setup(sources);
 assert.equal(separate.at(4).badges.get(1).length,2);assert.equal(separate.at(5).badges.get(1).length,1);
 const item=fixture(armlet,'huskar');
 cast(item,1,true);log(item,1,'add');cast(item,2,false);log(item,2,'remove');
 cast(item,2,true);log(item,2,'add');
 item.battle.life[0].push(5000,0);
 const a=setup(item);
 assert.equal(a.at(2).casts.length,3);
 assert.deepEqual([...a.at(2).casts].filter(v=>!v.superseded).map(v=>v.cast),[2]);
 assert.equal(a.at(3.45).toggles[0].cast,2);
 assert.equal(a.at(3.45).badges.size,0);
 assert.equal(a.at(5).toggles.length,0);
 a.index.p.layers.items=false;
 assert.equal(a.at(4).toggles.length,0);assert.equal(a.at(4).badges.size,1);
 const brief=fixture(nova,'leshrac');
 log(brief,1,'remove');cast(brief,1,true);log(brief,1,'add');cast(brief,1,false);
 const x=setup(brief);assert.equal(x.at(1).casts.filter(c=>!c.superseded)[0].toggle,16);
 assert.equal(x.at(1).badges.size,0);assert.equal(x.at(2).toggles.length,0);
 const ice=fixture('winter_wyvern_arctic_burn','winter_wyvern');
 cast(ice,1,true)[10]=0;log(ice,1,'add')[7]=6;
 assert.equal(setup(ice).at(3).toggles.length,0);
 assert.match(cards(setup(ice),0,3),/剩余 4.0/);
 for(const change of [v=>v.battle.casts[0][6]=0,v=>v.battle.casts[0][10]|=32,v=>v.battle.casts[0][8]++,
  v=>v.battle.casts[0][0]++,v=>v.battle.casts[0][2]=2,v=>v.mapBuild='dota_v7058',v=>cast(v,1,true)]){
  const v=fixture();cast(v,1,true);log(v,1,'add');change(v);
  assert.equal(setup(v).at(2).toggles.length,0);
 }
 const legacy=fixture();delete legacy.battle;assert.equal(load(legacy).at(2).toggles.length,0);
 console.log('PASS aura sources, serials, clones, linger, death, switches, filters, visibility and reverse seeks');
}

function readRaw(raw){
 const bySerial=new Map(),starts=new Map(),changes=new Set();
 for(const line of raw.trim().split(/\r?\n/)){
  const [tick,op,ms,slot,kind,serial,parent,caster,button,aura]=line.split(' ');
  if(op==='on'||op==='off'||op==='lost'){
   changes.add(tick+'/'+op+'/'+ms);
   continue;
  }
  if(op==='-'){
   const row=bySerial.get(+serial);
   if(row)row.end=+ms;
   continue;
  }
  assert.equal(op,'+');assert.ok(!bySerial.has(+serial),line);
  const row={tick:+tick,from:+ms,slot:+slot,kind,serial:+serial,parent:+parent,caster:+caster,
   button:+button,aura:+aura,end:null};
  bySerial.set(+serial,row);
  if(parent===caster&&aura==='0'&&switchKinds.has(kind)){
   const key=[tick,slot,button,kind].join('/');
   assert.ok(!starts.has(key),line);
   starts.set(key,row);
  }
 }
 return {bySerial,starts,changes};
}
const columns=['出现局数','状态时段','独立序号','移除配对','保留至终场','同包开关','超过原计时70毫秒','关闭日志','开关字段同帧开启','最大开始差毫秒','最大结束差毫秒','候选日志'];
function report(){
 const summary=new Map();
 function record(type,d,k,kind,t){
  const id=[type,k,kind].join('\t');
  if(!summary.has(id))summary.set(id,{games:new Set(),first:d.id+'@'+t,counts:new Array(columns.length).fill(0)});
  const row=summary.get(id);
  row.games.add(d.id);row.counts[0]=row.games.size;
  return row.counts;
 }
 function table(){
  const rows=[['类别','技能或物品','状态',...columns,'首例比赛与毫秒'].join('\t')];
  for(const id of [...summary.keys()].sort()){
   const row=summary.get(id);
   rows.push([id,...row.counts,row.first].join('\t'));
  }
  return rows.join('\n');
 }
 return {record,table};
}
function verify(d,text,record){
 const {bySerial,starts,changes}=readRaw(text),b=d.battle;
 const transitions=new Map(),paired=new Set(),links=new Map(),seen=new Set();
 const ms=t=>Math.round(t*1000);
 const model=setup(d);
 for(const l of b.links)if(l[5]>0)links.set(l[5],l);
 for(const e of d.events){
  if(e[2]!=='modifier_remove'||e[3]!==e[4]||!Object.hasOwn(switches,e[9])||e[5]!==kind(e[9]))continue;
  const id=[e[0],d.heroNames.indexOf(e[4]),e[9]].join('/');
  transitions.set(id,ms(e[1]));
 }
 const existing=model.run('refreshedAuras');
 for(const list of model.run('statuses'))for(const s of list){
  if(s.from>=0&&(s.flags&8)&&!existing.has(s.kind))
   record('光环',d,s.skill,s.kind,ms(s.from))[11]++;
  const toggle=s.switchCast!=null&&Object.hasOwn(switches,s.skill);
  if(s.auraSerial==null&&!toggle)continue;
  const from=ms(s.from),end=ms(s.end),k=s.skill,tag=d.id+' '+s.kind+'@'+from;
  const r=record(toggle?'开关':'光环',d,k,s.kind,from);
  r[1]++;
  assert.ok(from<=end,tag);
  let raw;
  if(toggle){
   const c=b.casts[s.switchCast],j=c[2];
   assert.equal(s.kind,kind(k),tag);
   assert.deepEqual([c[0],b.names[c[1]],c[10]&24,j,d.heroNames[j]],[from,k,8,s.target,s.actor],tag);
   assert.ok(!paired.has(s.switchCast),tag);paired.add(s.switchCast);
   if(changes.has(c[8]+'/on/'+c[6]))r[8]++;
   raw=starts.get([c[8],j,c[6],s.kind].join('/'));
   if(!raw){
    // A same-packet activation and removal can leave no live server entry.
    const stopped=transitions.get([c[8],j,k].join('/'));
    assert.ok(stopped!=null&&Math.abs(stopped-end)<=34&&end-from<=34,tag+' unconfirmed activation');
    assert.ok(!model.at((from+1450)/1000).toggles.some(x=>x.cast===s.switchCast),tag);
    r[5]++;continue;
   }
   assert.equal(raw.parent,c[5],tag);assert.equal(raw.caster,c[5],tag);
   const start=from+(k.startsWith('item_')?1450:760);
   const shown=t=>model.at(t/1000).toggles.some(x=>x.cast===s.switchCast&&x.key===k&&x.actor===j);
   assert.ok(!shown(start-1)&&!shown(end),tag);
   if(start<end&&model.index.alive(j,start))assert.ok(shown(start),tag);
  }else{
   const l=links.get(s.auraSerial);raw=bySerial.get(s.auraSerial);
   assert.ok(l&&raw,tag);
   assert.deepEqual([b.names[l[8]],l[6],l[7],l[11],l[4]],[k,raw.parent,raw.caster,raw.button,raw.aura],tag);
   assert.equal(l[3],d.heroNames.indexOf(s.actor),tag);
   if(Number.isFinite(s.expectedEnd)&&end>ms(s.expectedEnd)+70)r[6]++;
  }
  assert.ok(!seen.has(raw.serial),tag);seen.add(raw.serial);r[2]++;
  assert.equal(raw.slot,s.target,tag);assert.equal(raw.kind,s.kind,tag);
  r[9]=Math.max(r[9],Math.abs(from-raw.from));
  assert.ok(Math.abs(from-raw.from)<=70,tag+' start '+raw.from);
  if(raw.end==null){
   assert.equal(end,ms(d.duration)+1,tag);r[4]++;
  }else{
   r[10]=Math.max(r[10],Math.abs(end-raw.end));
   assert.ok(Math.abs(end-raw.end)<=70,tag+' end '+end+' vs '+raw.end);r[3]++;
  }
 }
 for(const [i,c] of b.casts.entries()){
  const k=b.names[c[1]];
  if(!Object.hasOwn(switches,k))continue;
  if((c[10]&24)===8)record('开关',d,k,kind(k),c[0])[11]++;
  if(c[2]<0||c[10]&32)continue;
  if((c[10]&24)===8)assert.ok(paired.has(i),d.id+' missing '+k+' '+i);
  if((c[10]&24)!==16)continue;
  record('开关',d,k,kind(k),c[0])[7]++;
  const row=model.at(c[0]/1000);
  assert.ok(row.casts.some(v=>v.cast===i&&v.toggle===16),d.id+' switch off '+i);
  assert.ok(!row.toggles.some(v=>b.casts[v.cast]?.[6]===c[6]),d.id+' stale '+i);
 }
 // Check every Rot victim from the raw hero entities, including Meepo.
 for(const v of bySerial.values())if(v.kind===kind(rot)&&v.aura&&v.parent!==v.caster)
  assert.ok(seen.has(v.serial),d.id+' missing Rot '+v.serial);
}
async function main([dir,...files]){
 if(!dir){tests();return}
 assert.ok(files.length>0,'supply exports or a directory');
 const result=report();
 const inputs=files.flatMap(f=>fs.statSync(f).isDirectory()?
  fs.readdirSync(f).filter(k=>/^\d+\.json$/.test(k)).map(k=>path.join(f,k)):[f]);
 assert.ok(inputs.length);
 for(const file of inputs.sort((a,b)=>path.basename(a).localeCompare(path.basename(b)))){
  const d=JSON.parse(fs.readFileSync(file));
  verify(d,fs.readFileSync(path.join(dir,d.id+'.out'),'utf8'),result.record);
  await new Promise(resolve=>setImmediate(resolve));
  if(global.gc)global.gc();
 }
 console.log(result.table());
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
module.exports={verify,report,readRaw};
