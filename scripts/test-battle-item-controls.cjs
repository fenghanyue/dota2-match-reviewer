// Run without arguments for small recorded scenarios. --table compares
// complete exports with independent AuraAudit --item-controls observations.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('./test-battle.cjs'),{readRaw}=require('./test-battle-auras.cjs');
const hex='item_sheepstick',eul='item_cyclone',wind='item_wind_waker';
const kinds={[hex]:'modifier_sheepstick_debuff',[eul]:'modifier_eul_cyclone',[wind]:'modifier_wind_waker'};
const fixture=path.join(__dirname,'fixtures/battle/item-controls.json');
const ms=s=>Math.round(s*1000);
const samples=[
 ['9166522899',hex,2399967],['9166522882',hex,3015734],['9168289932',hex,3092667],
 ['9166909968',hex,2290533],['9169499989',hex,2400167],['9166249949',eul,1480800],
 ['9167699957',eul,3356700],['9166249949',wind,3154600],['9167699957',wind,3638667],
 ['9169499989',wind,4104267]
];
function extract(d,k,start){
 const {heroNames,teams,mapBuild,duration,battle:b}=d,names=[k,'item_sphere'];
 const end=start+(start===3092667?5600:3000);
 const inside=t=>t>=start&&t<end;
 const casts=b.casts.filter(c=>b.names[c[1]]===k&&inside(c[0])).map(c=>c.map((x,i)=>
  i===1?0:i===23?names.push(b.names[x])-1:x));
 const actions=(b.actions||[]).filter(a=>b.names[a[1]]==='item_sphere'&&inside(a[0]))
  .map(a=>a.map((x,i)=>i===1?1:x));
 const events=d.events.filter(e=>e[5]===kinds[k]&&inside(ms(e[1]))||
  e[5]==='modifier_item_lotus_orb_active'&&e[1]*1000>=start-5000&&e[1]*1000<end);
 const m=load(d),frame=m.run('frames[frameIndex(frames,'+start/1000+')]');
 const frames=[[frame[0],frame[1],frame[2].map(r=>r&&[...r.slice(0,8),[],[]])]];
 const paths=teams.map(()=>[]);
 // Preserve the real delta-coded samples bracketing self-flight, including
 // the first position after landing, to catch future-path disclosure.
 if(k===wind&&casts[0][2]===casts[0][3]){
  const j=casts[0][3],raw=b.paths[j],track=paths[j];
  let t=0,x=0,y=0;
  for(let i=0;i<raw.length;i+=3){
   t+=raw[i]<0?-raw[i]-1:raw[i];x+=raw[i+1];y+=raw[i+2];
   if(t<=start)track.splice(0,3,t,x,y);else track.push(...raw.slice(i,i+3));
   if(t>end)break;
  }
 }
 return {id:d.id,heroNames,teams,mapBuild,duration,frames,events,battle:{
  version:1,names,casts,actions,paths,life:b.life.map(l=>l.slice(0,l.filter((t,i)=>i%2===0&&t<=end).length*2)),
  hits:[],flights:[],links:[],channels:[],moves:[],regions:[],globals:[]}};
}
function tests(){
 const [multi,blocked,chain,clone,short,enemy,dispel,self,ally,instant]=JSON.parse(fs.readFileSync(fixture));
 const controls=(m,t,side='all')=>Array.from(m.at(t,side).itemControls);
 const live=(m,t,side)=>controls(m,t,side).filter(x=>!x.ended);
 const card=(m,t,j,side='all')=>m.run('seekTime='+t+';view="'+side+'";statusIcons('+j+')');
 const triple=load(multi);
 assert.deepEqual(live(triple,2400).map(x=>[x.target,x.role]),[[3,'reverse'],[7,'enemy'],[9,'enemy']]);
 assert.equal(live(triple,2400.2).some(x=>x.target===9),false);
 assert.equal(live(triple,2400).find(x=>x.target===9).remaining,2767);
 assert.equal(triple.at(2400).badges.get(7)[0].rank,1);
 const noLotus=structuredClone(multi);
 noLotus.events=noLotus.events.filter(e=>e[5]!=='modifier_item_lotus_orb_active');
 assert.equal(live(load(noLotus),2400).length,2);
 const shield=load(blocked).at(3015.734);
 assert.ok(shield.casts.some(x=>x.key===hex)&&shield.actions.some(x=>x.key==='item_sphere'));
 assert.equal(shield.itemControls.length,0);
 const overlap=load(chain);
 assert.equal(live(overlap,3095.25).length,2);
 assert.equal(live(overlap,3095.5).length,1);
 assert.match(card(overlap,3096,1),/分身/);
 assert.equal(live(overlap,3097.999).length,1);
 assert.equal(live(overlap,3098).length,0);
 assert.equal(live(overlap,3095.25).length,2);
 const other=load(clone);
 assert.equal(controls(other,2291).length,0);
 assert.equal(other.at(2291).badges.size,0);
 assert.doesNotMatch(card(other,2291,other.slot('meepo')),/变羊|妖术/);
 assert.equal(live(load(short),2400.167)[0].normal,700);
 const air=load(enemy);
 assert.equal(live(air,1480.799).length,0);
 assert.equal(live(air,1480.8)[0].role,'enemy');
 assert.equal(live(air,1483.299).length,1);
 assert.ok(controls(air,1483.3)[0].ended);
 assert.equal(controls(air,1483.75).length,0);
 const early=load(dispel);
 assert.equal(live(early,3356.75)[0].remaining,2450);
 assert.ok(controls(early,3356.8)[0].purged);
 const stopped=load(instant);
 assert.equal(live(stopped,4104.267).length,0);
 assert.ok(controls(stopped,4104.267)[0].purged);
 assert.equal(controls(stopped,4104.717).length,0);
 const inverted=structuredClone(instant);inverted.events.reverse();
 assert.ok(controls(load(inverted),4104.267)[0].purged);
 const missing=structuredClone(dispel);
 missing.events.find(e=>e[2]==='modifier_remove')[3]=null;
 assert.ok(controls(load(missing),3356.8)[0].purged);
 const lift=load(self),t=3155.6,first=live(lift,t)[0];
 assert.equal(first.role,'self');assert.equal(first.remaining,1500);
 assert.ok(first.trails[0].length>2);
 assert.deepEqual(first.trails[0].at(-1),first.point);
 assert.equal(live(lift,t+.8)[0].trails.length,2,'visibility split must not join across the cut');
 assert.deepEqual(live(lift,t)[0],first);
 assert.equal(live(lift,t,'dire')[0].trails.length,0);
 assert.deepEqual(live(lift,t,'rad')[0].trails,first.trails);
 assert.equal(live(lift,3157.1).length,0);
 assert.deepEqual(controls(lift,3157.3)[0].point,lift.index.hero(3,3157100,'all'));
 assert.match(card(lift,t,3),/自吹/);
 const teammate=load(ally);
 assert.equal(live(teammate,3639)[0].role,'ally');
 assert.match(card(teammate,3639,2),/队友吹起/);
 for(const mutate of [
  p=>p.layers.states=false,p=>p.layers.items=false,p=>p.item=false,p=>p.state=false,
  p=>p.overrides['item:'+wind]=false,p=>p.overrides['state:'+kinds[wind]]=false
 ]){
  const m=load(self);mutate(m.index.p);
  assert.equal(controls(m,t).length,0);assert.equal(controls(m,3157.2).length,0);
 }
 for(const change of [
  d=>d.battle.casts[0][0]++,d=>d.battle.casts[0][8]++,d=>d.battle.casts[0][7]=0,
  d=>d.battle.casts.push(d.battle.casts[0]),d=>d.battle.casts[0][2]=1,
  d=>d.events.splice(0),d=>delete d.battle,d=>d.mapBuild='dota_v7058'
 ]){
  const d=structuredClone(self);change(d);assert.equal(controls(load(d),t).length,0,change.toString());
 }
 const fog=structuredClone(enemy);
 fog.battle.casts[0][4]=5;
 const fromFog=load(fog);
 assert.equal(controls(fromFog,1481,'dire').length,0);
 assert.equal(fromFog.at(1481,'dire').badges.get(6)[0].skill,null);
 assert.doesNotMatch(card(fromFog,1481,6,'dire'),/吹起|item_cyclone/);
 assert.equal(controls(fromFog,1483.3,'dire').length,0);
 assert.equal(controls(fromFog,1481).length,1);
 console.log('PASS Hex, both cyclones, multicast, reflection, doubles, spell block, dispel, paths, visibility and seeking');
}

function verify(d,raw){
 const b=d.battle,stats=new Map(),limit=ms(d.duration);
 function row(k){
  if(!stats.has(k))stats.set(k,new Array(16).fill(0));
  return stats.get(k);
 }
 for(const c of b.casts)if(Object.hasOwn(kinds,b.names[c[1]]))row(b.names[c[1]])[0]++;
 if(!stats.size&&!raw){
  assert.ok(!d.events.some(e=>e[2]==='modifier_add'&&kinds[e[9]]===e[5]),d.id+' unindexed item');
  return [];
 }
 const m=load(d),seen=new Set(),applied=new Set();
 const records=raw?[...readRaw(raw).bySerial.values()].filter(r=>r.slot>=0):[];
 for(const s of m.run('statuses').flat()){
  if(!Object.hasOwn(kinds,s.skill)||kinds[s.skill]!==s.kind)continue;
  const start=ms(s.from),end=ms(s.end),j=s.target,tag=d.id+' '+s.kind+' '+j+' @'+start;
  assert.ok(s.control,tag+' missing cast');
  const {cast,role,double}=s.control,c=b.casts[cast],rev=role==='reverse',r=row(s.skill);
  if(!rev)applied.add(cast);
  const cues=t=>m.at(t/1000).itemControls.filter(x=>x.cast===cast&&x.target===j);
  if(start===end){
   assert.ok(s.purged&&cues(start).some(x=>x.ended&&x.purged),tag+' instant dispel');
   r[10]++;continue;
  }
  // A reflected or multicast copy has another item handle. Still require
  // the exact packet, actual caster and recipient handles and modifier.
  const hits=records.filter(v=>v.tick===c[8]&&v.kind===s.kind&&v.slot===j&&
   v.caster===c[rev?7:5]&&v.parent===c[rev?5:7]&&(rev||c[10]&256||v.button===c[6]));
  assert.equal(hits.length,1,tag);
  const v=hits[0];
  assert.ok(!seen.has(v.serial),tag+' reused serial');
  seen.add(v.serial);
  r[1]++;if(role==='self')r[2]++;if(role==='ally')r[3]++;if(rev)r[4]++;
  if(double)r[5]++;if(c[10]&256)r[6]++;
  r[11]=Math.max(r[11],Math.abs(v.from-start));
  assert.ok(r[11]<=70,tag+' start');
  if(v.end==null){
   assert.ok(s.removed==null&&end>limit,tag+' final');r[8]++;
  }else{
   assert.equal(ms(s.removed),end,tag+' removal');
   r[7]++;if(s.purged)r[9]++;
   r[12]=Math.max(r[12],Math.abs(end-v.end));
   assert.ok(r[12]<=70,tag+' end');
   assert.ok(cues(end).every(x=>x.ended),tag+' lingering');
  }
  assert.equal(cues(start-1).length,0,tag+' premature');
  const last=Math.min(limit,end-1);
  for(const t of new Set([start,Math.floor((start+last)/2),last])){
   const active=side=>m.at(t/1000,side).itemControls.find(x=>x.cast===cast&&x.target===j&&!x.ended);
   const all=active('all');
   assert.equal(!!all,m.index.alive(j,t),tag+' at '+t);
   if(all)assert.deepEqual(all.point,m.index.hero(j,t,'all'));
   for(const [side,team] of [['rad',2],['dire',3]]){
    const part=active(side);
    if(!part)continue;
    assert.ok(all&&m.index.known(j,t,side)&&m.index.known(j,start,side),tag+' target visibility');
    assert.ok(c[2]>=0&&m.index.known(c[2],t,side)&&m.index.known(c[2],start,side),tag+' source visibility');
    if(d.teams[j]!==team)assert.equal(part.trails.length,0,tag+' private path');
   }
   r[13]++;
  }
 }
 assert.equal(seen.size,records.length,d.id+' unmatched control');
 for(const [i,c] of b.casts.entries()){
  const k=b.names[c[1]];
  if(!Object.hasOwn(kinds,k)||applied.has(i))continue;
  if(c[3]<0)row(k)[14]++;
  else{
   const blocked=(b.actions||[]).some(a=>b.names[a[1]]==='item_sphere'&&a[5]===2&&
    a[7]===c[8]&&a[2]===c[3]&&a[3]===c[7]);
   assert.ok(blocked,d.id+' '+k+' unmatched hero target '+c[8]);
   row(k)[15]++;
  }
 }
 return Array.from(stats,([k,r])=>[d.id,d.mapBuild,k,...r].join('\t')).sort();
}

function main([action,...args]){
 if(!action)return tests();
 if(action==='--extract'){
  const rows=samples.map(([id,k,t])=>{
   const file=args.map(p=>path.join(p,id+'.json')).find(f=>fs.existsSync(f));
   return JSON.stringify(extract(JSON.parse(fs.readFileSync(file)),k,t));
  });
  fs.writeFileSync(fixture,'[\n'+rows.join(',\n')+'\n]\n');
  return tests();
 }
 assert.ok(action==='--table'&&args.length>=2,'--table RAW INPUT ...');
 const [dir,...inputs]=args;
 const files=inputs.flatMap(p=>fs.statSync(p).isDirectory()?fs.readdirSync(p).filter(f=>/^\d+\.json$/.test(f)).map(f=>path.join(p,f)):[p]);
 console.log(['比赛','构建','物品','使用及触发','主英雄生效','自吹','队友吹起','反弹','分身施放','另行触发','移除','终场仍在','提前驱散','同刻驱散','最大开始差毫秒','最大结束差毫秒','三视角检查时刻','目标在阵容外或不明','目标同帧触发林肯且无直接控制'].join('\t'));
 for(const file of files.sort()){
  const id=path.basename(file,'.json');
  const raw=fs.readFileSync(path.join(dir,id+'.out'),'utf8').trim();
  for(const row of verify(JSON.parse(fs.readFileSync(file)),raw))console.log(row);
  global.gc?.();
 }
}
main(process.argv.slice(2));
