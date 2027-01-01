'use strict';
const assert=require('node:assert/strict');
function begin({d,b,run,cells,scene,fail,point,add}){
 function area(k,z,r,cell){
  const [a,end,i]=z;
  if(z[9]&(1024|2048)){
   const ms=z[9]&2048?a:z[18];
   r.counts[11]++;
   const shown=x=>x.cast===i&&x.key===k&&point(x.point,z[4],z[5]);
   if(scene(ms).areas.some(x=>x.impact&&shown(x)))r.counts[12]++;
   else fail(r,ms,'瞬发落点');
  }
  if(z[9]&2048)return;
  const t=Math.max(a,z[14]);
  r.counts[2]++;
  const same=v=>v.cast===i&&v.owner===z[3]&&!v.impact&&v.from===a&&
   (!(z[9]&512)||point(v.axis,z[16],z[17])&&point(v.point,z[4],z[5]));
  const x=scene(t).areas.find(same);
  if(x&&t<end&&x.shape===z[13])r.counts[3]++;
  else{fail(r,t,'区域起点');cell.errors.push('区域起点')}
  if(scene(end).areas.some(same))
   throw Error(d.id+' '+k+' region survives its end '+end);
 }
 function flight(k,f,leg){
  if(!(f[18]>0&&f[19]>0))return;
  const progress=Math.min(1,Math.hypot(leg.head[0]-f[10],leg.head[1]-f[11])/f[16]);
  assert.ok(point(leg.cone,f[10],f[11])&&leg.cone[2]===f[18]&&
   Math.abs(leg.cone[3]-((1-progress)*f[18]+progress*f[19]))<.01,k+' projected half-width');
 }
 function move(k,m,r){
  const i=m[2];
  // The first visible result must have both the log and packet.
  const arrival=Math.max(m[0],m[1],b.casts[i][0]);
  const actor=m[3];
  const x=scene(arrival).moves.find(v=>v.cast===i&&v.actor===actor&&point(v.origin,m[4],m[5])&&point(v.dest,m[6],m[7]));
  if(x)r.counts[8]++;
  else{fail(r,arrival,'位移终点');cells[i].errors.push('位移终点')}
 }
 function target(i,c,k,r,add){
  const direct=cells[i].flights.filter(f=>f[5]===1&&f[2]===c[1]&&f[7]===c[5]&&f[16]===c[6]&&Math.abs(c[0]-f[0])<=70);
  if(!direct.length)return;
  const t=Math.min(...direct.map(f=>f[0]));
  const agrees=direct.some(f=>f[0]===t&&f[8]===c[7]);
  add('首发可比');
  if(!agrees){
   add('首发与候选不同');
   fail(r,c[0],'首发与候选不同');
  }
  if(c[16]!==3||c[3]>=0||c[2]<0||!c[17]||!c[18])return;
  const cue=ms=>scene(ms).casts.find(v=>v.cast===i);
  if(t>c[0])assert.equal(cue(t-1)?.aim??null,null,d.id+' premature aim '+i);
  const ms=Math.max(t,c[0]),icon=cue(ms),arrow=icon?.aim??null;
  // Compare the first volley by handle. A secondary bounce cannot satisfy this check.
  if(k==='kez_grappling_claw'){
   // A zero-length anchor cannot attach. A particle that outlasts the
   // four-second tether without a pull also leaves the ordinary shot.
   const anchors=cells[i].areas.filter(z=>(z[9]&520)===520&&z[0]>=c[0]&&z[3]===c[7]);
   const anchor=anchors.length===1&&anchors[0];
   const hasPull=ms=>b.links.some(l=>l[1]===c[2]&&b.names[l[2]]==='modifier_kez_grappling_claw_movement'&&
     l[0]>=ms&&l[0]<ms+1500)||run('statuses')[c[2]].some(s=>s.kind==='modifier_kez_grappling_claw_movement'&&
     Math.round(s.from*1000)>=ms&&Math.round(s.from*1000)<ms+1500);
   if(d.heroNames[c[2]]==='kez'&&!(c[10]&289)&&anchor&&
      (anchor[1]===anchor[0]||anchor[1]-anchor[0]>4000&&!hasPull(anchor[0]))){
    assert.equal(direct.length,1,d.id+' ordinary Claw launch '+i);
    const [f]=direct,frame=scene(ms);
    assert.ok(agrees&&point(arrow,c[17],c[18]),d.id+' ordinary Claw target '+i);
    assert.equal(frame.casts.filter(v=>v.cast===i).length,1);
    assert.equal(icon.actor,c[2]);assert.equal(icon.key,k);
    assert.ok(!frame.kez?.some(v=>v.cast===i&&v.kind==='hook'));
    const shots=frame.flights.filter(v=>v.cast===i);
    assert.equal(shots.length,1,d.id+' single ordinary Claw '+i);
    const [shot]=shots;
    assert.deepEqual([shot.key,shot.actor,shot.from,shot.handle,shot.target,shot.targetHandle],
     [k,c[2],t,f[9],-1,c[7]]);
    assert.ok(point(shot.tail,f[10],f[11])&&f[8]===c[7]);
    return;
   }
   assert.equal(arrow,null,d.id+' duplicate aim '+i);
   const frame=scene(ms);
   const same=x=>x.cast===i&&x.key===k&&x.actor===c[2];
   const first=direct.filter(f=>f[0]===t&&(!agrees||f[8]===c[7]));
   const found=first.some(f=>frame.flights.some(x=>same(x)&&x.handle===f[9]&&x.from===t&&
    (f[4]<0?x.targetHandle===f[8]:x.target===f[4])))||
    frame.kez?.some(x=>same(x)&&x.kind==='hook');
   assert.ok(found,d.id+' missing first shot '+i+' '+k);
   if(!agrees)add('已隐去存疑指向');
   return;
  }
  assert.ok(icon,d.id+' missing cast at launch '+i+' '+k);
  if(agrees)assert.ok(point(arrow,c[17],c[18]),d.id+' missing aim '+i);
  else{
   assert.equal(arrow,null,d.id+' disputed aim '+i);
   add('已隐去存疑指向');
  }
 }
 return {area,flight,move,target};
}
module.exports={begin};
