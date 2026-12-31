// node scripts/test-battle-medusa-gaze.cjs directory-with-real-exports
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('../../../scripts/battle-tests/player.cjs');
const root=process.argv[2];
assert.ok(root,'provide real DEM exports');
const gaze='medusa_stone_gaze',self='modifier_'+gaze,stone=self+'_stone',cold='medusa_cold_blooded';
const same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
const visible=(mask,side)=>side==='all'||(mask&(side==='rad'?5:10))===(side==='rad'?5:10);
const noShard=process.argv.includes('--before-shard-integration');
for(const id of ['9168899845','9169499955']){
 const data=JSON.parse(fs.readFileSync(path.join(root,id+'.json'),'utf8'));
 const b=data.battle,{at,index,slot,run}=load(data);
 const area=(ms,side='all')=>at(ms/1000,side).areas.find(a=>a.key===gaze);
 const marks=(ms,side='all')=>Array.from(at(ms/1000,side).medusaStates.values());
 const has=(ms,h,side='all')=>marks(ms,side).find(x=>x.handle===h);
 const team=j=>data.teams[j]===2?'rad':'dire';
 const medusa=slot('medusa'),rows=b.medusaGaze;
 const selfRows=rows.filter(r=>r[2]===0);
 const casts=b.casts.filter(c=>b.names[c[1]]===gaze&&c[2]===medusa);
 assert.equal(selfRows.length,casts.length);
 for(const [from,end,type,target,actor,handle,caster,serial,skill,normal,tm,sm,radius,track] of rows){
  assert.ok(end>from&&normal>0&&serial>=0&&actor===medusa);
  assert.ok(!has(from-1,handle)||rows.some(r=>r[5]===handle&&r[0]<=from-1&&r[1]>from-1));
  assert.ok(!has(end,handle)||rows.some(r=>r[5]===handle&&r[0]<=end&&r[1]>end));
  const mid=Math.floor((from+end-1)/2);
  const resumed=has(mid,handle);
  if(resumed?.from===from)assert.equal(resumed.remaining,Math.max(0,normal-(mid-from)));
  if(resumed&&type===2){assert.ok(resumed.copy);assert.equal(data.heroNames[target],'meepo');assert.ok(track.length);}
  if(type===0){
   assert.equal(target,medusa);
   assert.equal(handle,caster);
   for(const t of [from,mid,end-1]){
    const p=index.hero(actor,t,'all'),z=area(t);
    if(p){assert.ok(z);same(z.point,p);assert.equal(z.radius,radius);}
   }
   assert.ok(!area(end));
  }
  for(const side of ['rad','dire']){
   const m=has(mid,handle,side);
   if(!m||m.from!==from)continue;
   if(type!==2)assert.ok(index.hero(target,mid,side));
   if(team(target)!==side)assert.ok(visible(tm,side));
   if(m.key&&team(actor)!==side){
    assert.ok(visible(sm,side)&&index.known(actor,from,side)&&index.known(actor,mid,side));
   }
  }
 }
 if(id==='9168899845'){
  const troll=slot('troll_warlord'),zeus=slot('zuus'),ring=slot('ringmaster');
  const heroes=ms=>marks(ms).filter(m=>m.state===stone&&!m.copy).map(m=>m.target).sort((a,b)=>a-b);
  same(heroes(1564200),[]);
  same(heroes(1568199),[]);
  same(heroes(1568200),[troll]);
  same(heroes(1569067),[troll,zeus].sort((a,b)=>a-b));
  same(heroes(1569867),[zeus]);
  same(heroes(1570467),[]);
  assert.ok(!heroes(1569000).includes(ring));
  assert.notEqual(JSON.stringify(area(1564067).point),JSON.stringify(area(1569000).point),'range follows moving caster');
  assert.ok(!area(1569067),'actual Gaze end, petrification is independent');
  index.p.layers.areas=false;assert.ok(!area(1565000));assert.ok(marks(1565000).some(m=>m.state===self));
  index.p.layers.areas=true;
  index.p.layers.states=false;assert.ok(area(1568500));assert.equal(marks(1568500).length,0);
  index.p.layers.states=true;
  index.p.overrides['state:'+stone]=false;same(heroes(1568500),[]);assert.ok(area(1568500));
  delete index.p.overrides['state:'+stone];
  index.p.overrides['skill:'+gaze]=false;same(heroes(1568500),[]);assert.ok(!area(1568500));
  delete index.p.overrides['skill:'+gaze];
  assert.ok(run('seekTime=1569.2;view="all";statuses['+troll+'].some(s=>s.kind==="'+stone+'"&&s.from<seekTime&&seekTime<s.end)'));
  same(heroes(1569067),[troll,zeus].sort((a,b)=>a-b));
 }else{
  const maiden=slot('crystal_maiden'),meepo=slot('meepo');
  const copies=marks(1787600).filter(x=>x.copy);
  assert.ok(copies.length>=2);
  assert.equal(new Set(copies.map(x=>x.handle)).size,copies.length);
  assert.ok(copies.every(x=>x.target===meepo&&x.state===stone));
  assert.ok(!marks(1787600).some(x=>!x.copy&&x.target===meepo));
  const shard=marks(1807500).find(x=>x.target===maiden&&x.state===stone);
  assert.ok(shard);assert.equal(shard.key,noShard?gaze:cold);
  assert.ok(!area(1807500));assert.ok(!has(1808000,shard.handle));
 }
 console.log(id,{casts:casts.length,gaze:selfRows.length,heroStone:rows.filter(r=>r[2]===1).length,
   meepoCloneStone:rows.filter(r=>r[2]===2).length,shard:rows.filter(r=>b.names[r[8]]===cold).length});
}
