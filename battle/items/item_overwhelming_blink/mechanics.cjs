'use strict';
const signatures={
 item_overwhelming_blink:'实际移动起点与终点'
};
function begin({b,cells,scene,fail,point}){
 function move(k,m,r){
  const i=m[2];
  // The first visible result must have both the log and packet.
  const arrival=Math.max(m[0],m[1],b.casts[i][0]);
  const actor=m[3];
  const x=scene(arrival).moves.find(v=>v.cast===i&&v.actor===actor&&point(v.origin,m[4],m[5])&&point(v.dest,m[6],m[7]));
  if(x)r.counts[8]++;
  else{fail(r,arrival,'位移终点');cells[i].errors.push('位移终点')}
 }
 function check(i,c,k){
  const {moves,errors}=cells[i];
  if(errors.length)return errors[0];
  if(!c[5]||!c[6])return '缺少行为实体';
  if(moves.length!==1||!moves[0][10])return '缺少起点';
  const m=moves[0];
  if(m[3]!==c[2]||m.slice(4,8).some(v=>v<=0)||Math.hypot(m[4]-m[6],m[5]-m[7])<=1)return '位移或主体';
  return;
 }
 return {move,check};
}
module.exports={signatures,begin};
