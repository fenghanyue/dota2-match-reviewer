'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const dir=process.argv[2],key='wisp_spirits';
assert.ok(dir,'pass freshly parsed locked Io replay JSON directory');
const ids=['9167749591','9168079887','9168299964','9168919860','9169789860','9169799865'];
let active=0,passive=0,hidden=0,visible=0;
for(const id of ids){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'),'utf8'));
 const {at,index}=load(d),rows=d.battle.ioSpirits;
 const actor=d.heroNames.indexOf('wisp'),own=d.teams[actor]===2?'rad':'dire',enemy=own==='rad'?'dire':'rad';
 const rings=(t,side='all')=>at(t/1000,side).areas.filter(a=>a.orbit&&a.key===key);
 assert.ok(rows?.length>0,id+' native intervals');
 let prev=-1,max=0,min=Infinity;
 for(const [start,end,j,handle,form,track] of rows){
  assert.equal(j,actor);assert.ok(handle>0);assert.ok(start>=prev);prev=end;
  if(form)passive++;else active++;
  if(start>0&&start>Number(rows.find(r=>r[1]===start)?.[1]??-1))
   assert.equal(rings(start-1).length,0,id+' no geometry before observed interval');
  assert.equal(rings(start).length,1,id+' native start');
  assert.equal(rings(start,own).length,1);
  if(!rows.some(r=>r[0]===end))assert.equal(rings(end).length,0);
  assert.equal(rings(start).at(0).radius,track[1],id+' seek backwards restores radius');
  for(let i=0;i<track.length;i+=3){
   max=Math.max(max,track[i+1]);min=Math.min(min,track[i+1]);
   if(i%99!==0)continue;
   const [t,r,seen]=track.slice(i,i+3),a=rings(t)[0];
   assert.equal(rings(t).length,1);assert.equal(a.radius,r);
   assert.deepEqual(a.point,index.hero(actor,t,'all'),id+' follows actual hero');
   if(!seen){assert.equal(rings(t,enemy).length,0,id+' no enemy circle without evidence');hidden++}
   else if(index.hero(actor,t,enemy)){assert.equal(rings(t,enemy).at(0)?.radius,seen);visible++}
   const s=at(t/1000,own);
   assert.ok(!s.casts.some(e=>['wisp_spirits_in','wisp_spirits_out'].includes(e.key))&&!s.hits.some(e=>e.key===key));
  }
 }
 if(id==='9168079887'){
  const atStart=rings(1364200)[0];
  assert.ok(atStart&&Math.abs(atStart.radius-425)<=4,'22:44.200 initial 425');
  assert.ok(rings(1368550)[0].radius>rings(1367900)[0].radius+80,'22:47.900 expands');
  assert.ok(rings(1455050)[0].radius<rings(1454667)[0].radius-20,'24:14.667 contracts');
  index.p.layers.areas=false;assert.equal(rings(1368550).length,0);
  index.p.layers.areas=true;assert.equal(rings(1368550).length,1);
 }
 console.log(id,'intervals',rows.length,'Scepter',rows.filter(r=>r[4]).length,'radius',min+'..'+max);
}
assert.ok(active&&passive&&visible&&hidden);
console.log({active,passive,visible,hidden});
