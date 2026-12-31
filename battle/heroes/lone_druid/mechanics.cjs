'use strict';
const assert=require('node:assert/strict');
function begin({d,b,cells,scene,fail,point}){
 function cast(i,c,k,r,start){
  return start.casts.some(x=>x.cast===i&&x.key===k&&x.actor===c[2])||
   k==='lone_druid_spirit_bear_return'&&start.channels.some(x=>x.cast===i&&x.key===k);
 }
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
  if(k==='lone_druid_spirit_bear'&&(z[9]&16)){
   const live=ms=>{const u=scene(ms).spiritBear;return u?.handle===z[3]&&u.from===a&&u.owner===b.casts[i][2]};
   if(t<end&&live(t))r.counts[3]++;
   else{fail(r,t,'熊灵起点');cell.errors.push('熊灵起点')}
   assert.ok(!live(end),d.id+' Spirit Bear survives its interval');
   return;
  }
  const same=v=>v.cast===i&&v.owner===z[3]&&!v.impact&&v.from===a&&
   (!(z[9]&512)||point(v.axis,z[16],z[17])&&point(v.point,z[4],z[5]));
  const x=scene(t).areas.find(same);
  if(x&&t<end&&x.shape===z[13])r.counts[3]++;
  else{fail(r,t,'区域起点');cell.errors.push('区域起点')}
  if(scene(end).areas.some(same))
   throw Error(d.id+' '+k+' region survives its end '+end);
 }
 function move(k,m,r){
  const i=m[2];
  // The first visible result must have both the log and packet.
  const arrival=Math.max(m[0],m[1],b.casts[i][0]);
  const actor=k==='lone_druid_spirit_bear_return'&&m[3]===-1?b.casts[i][24]:m[3];
  const x=scene(arrival).moves.find(v=>v.cast===i&&v.actor===actor&&point(v.origin,m[4],m[5])&&point(v.dest,m[6],m[7]));
  if(x)r.counts[8]++;
  else{fail(r,arrival,'位移终点');cells[i].errors.push('位移终点')}
 }
 function channel(h,r){
  const i=h[2];
  const instant=h[0]===h[1]&&h[7]===-1;
  if(scene(h[0]).channels.some(x=>x.cast===i&&!!x.interrupted===instant)&&
     !scene(h[1]).channels.some(x=>x.cast===i&&!x.interrupted))r.counts[10]++;
  else{fail(r,h[0],'引导边界');cells[i].errors.push('引导边界')}
 }
 return {cast,area,move,channel};
}
module.exports={begin};
