// node scripts/test-battle-medusa-grasp.cjs DIRECTORY_CONTAINING_MATCH_ID_JSONS
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const name='medusa_gorgon_grasp',root='modifier_'+name+'_root',dir=process.argv[2];
assert.ok(dir,'supply freshly exported original replay JSONs');
let total=0,talent=0;
for(const [id,expected] of [['9168899845',20],['9169499955',22]]){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'),'utf8')),b=d.battle,scene=load(d);
 const {index,at,slot}=scene,actor=slot('medusa'),team=d.teams[actor]===2?'rad':'dire',other=team==='rad'?'dire':'rad';
 const isCast=c=>b.names[c?.[1]]===name&&c[2]===actor;
 const casts=b.casts.flatMap((c,i)=>isCast(c)?[i]:[]),rings=b.regions.filter(r=>isCast(b.casts[r[2]])&&r[6]>0);
 assert.equal(casts.length,expected,id+' cast log count');
 const ms=(t,side)=>at(t/1000,side),areas=(t,cast,side)=>ms(t,side).areas.filter(z=>z.key===name&&z.cast===cast);
 const roots=b.links.filter(r=>b.names[r[2]]===root&&b.names[r[8]]===name&&r[3]===actor&&r[9]>r[0]);
 const marks=(t,j,side)=>ms(t,side).badges.get(j)?.filter(m=>m.key===root&&m.detail==='gorgon-root')||[];
 const state=scene.run('statuses');
 const observed=roots.filter(r=>state[r[1]].some(s=>s.kind===root&&s.from===r[0]/1000&&s.end===r[9]/1000));
 assert.deepEqual(observed.map(r=>r[5]),roots.map(r=>r[5]),id+' real serial intervals retained');
 for(const i of casts){
  const z=rings.filter(r=>r[2]===i).sort((a,b)=>a[10]-b[10]),cast=b.casts[i];
  assert.equal(z.length,3,id+' each cast has three independent ground observations');
  assert.ok(z.every(r=>(r[9]&14)===14&&r[6]===r[20]&&r[0]>=cast[0]&&r[10]>r[0]));
  assert.ok(z.every(r=>r[6]===r[21]),id+' data definition cross-check');
  if(z[0][6]>=200)talent++;
  const [a,second,c]=z,A=[second[4]-a[4],second[5]-a[5]],B=[c[4]-second[4],c[5]-second[5]];
  assert.ok(A[0]*B[0]+A[1]*B[1]>0&&Math.abs(A[0]*B[1]-A[1]*B[0])/Math.hypot(...A)<1,id+' collinear centers');
  assert.deepEqual(z.map(r=>r[6]-a[6]),[0,50,100]);
  assert.ok(second[10]-a[10]>=160&&second[10]-a[10]<=340&&c[10]-second[10]>=160&&c[10]-second[10]<=340,id+' staggered server clock');
  assert.equal(areas(a[0]-1,i).length,0);
  assert.equal(areas(a[0],i).filter(r=>r.warning).length,3);
  assert.equal(areas(a[10],i).filter(r=>r.warning).length,2);
  assert.equal(areas(second[10],i).filter(r=>r.warning).length,1);
  assert.equal(areas(c[10],i).filter(r=>r.warning).length,0);
  assert.equal(areas(c[1],i).length,0);
  assert.equal(areas(a[10],i,team).length,3);
  assert.equal(areas(a[10],i,other).length,0);
  index.p.layers.areas=false;
  assert.equal(areas(a[10],i).length,0);
  index.p.layers.areas=true;
  index.p.overrides['skill:'+name]=false;
  assert.equal(areas(a[10],i).length,0);
  delete index.p.overrides['skill:'+name];
  assert.equal(areas(a[0],i).filter(r=>r.warning).length,3,id+' reverse seek restores all warnings');
 }
 for(const r of roots){
  const t=r[0],j=r[1],mid=Math.floor((t+r[9])/2);
  if(index.alive(j,mid)){
   const got=marks(mid,j);
   assert.equal(got.length,1,id+' duplicate or missing root at '+mid);
   assert.ok(got[0].remaining>0||r[10]<=mid-t);
  }
  if(!roots.some(q=>q!==r&&q[1]===j&&q[0]<=r[9]&&q[9]>r[9]))
   assert.equal(marks(r[9],j).length,0,id+' removal on exact serial frame');
 }
 if(id==='9168899845'){
  const z=rings.filter(r=>r[2]===casts[0]).sort((a,b)=>a[10]-b[10]);
  assert.deepEqual(z.map(r=>r[10]),[87800,88000,88267]);
  const zeus=slot('zuus'),lc=slot('legion_commander');
  assert.equal(marks(87810,zeus).length,1);assert.equal(marks(87810,lc).length,0);
  assert.equal(marks(88400,zeus).length,1);assert.equal(marks(88400,lc).length,1);
  assert.equal(marks(88600,zeus).length,0);assert.equal(marks(88600,lc).length,1);
  assert.equal(marks(89067,lc).length,0);
 }
 console.log(id,casts.length+' casts',rings.length+' measured rings',roots.length+' exact hero roots');
 total+=rings.length;
}
assert.equal(total,126);
assert.ok(talent>0,'must cover larger radius after talent');
