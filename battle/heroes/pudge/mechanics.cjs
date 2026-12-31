'use strict';
const signatures={
 pudge_rot:'开关型施放、自身状态和持续图标的起止'
};
function begin({b,index,run,cells,scene,fail}){
 const starts=new Map();
 for(const list of run('statuses'))for(const s of list)if(s.switchCast!=null)starts.set(s.switchCast,s);
 function channel(h,r){
  const i=h[2];
  const instant=h[0]===h[1]&&h[7]===-1;
  if(scene(h[0]).channels.some(x=>x.cast===i&&!!x.interrupted===instant)&&
     !scene(h[1]).channels.some(x=>x.cast===i&&!x.interrupted))r.counts[10]++;
  else{fail(r,h[0],'引导边界');cells[i].errors.push('引导边界')}
 }
 function check(i,c,k){
  const {errors}=cells[i];
  if(errors.length)return errors[0];
  if(!c[5]||!c[6])return '缺少行为实体';
  if(c[2]<0||c[10]&32)return '非主英雄';
  const mode=c[10]&24;
  if(mode!==8&&mode!==16)return '普通施放形态另查';
  if(scene(c[0]).casts.find(x=>x.cast===i)?.toggle!==mode)return '开关方向';
  if(mode===16){
   if(scene(c[0]).toggles.some(x=>b.casts[x.cast]?.[6]===c[6]))return '关闭后持续图标残留';
   return;
  }
  const s=starts.get(i);
  if(!s||s.skill!==k||s.target!==c[2]||Math.round(s.from*1000)!==c[0])return '自身开关状态';
  const a=c[0]+760,end=Math.round(s.end*1000);
  const shown=t=>scene(t).toggles.some(x=>x.cast===i&&x.actor===c[2]&&x.key===k);
  if(end<c[0]||shown(a-1)||shown(end))return '持续图标越界';
  if(end>a&&index.alive(c[2],a)&&!shown(a))return '缺少持续图标';
  return;
 }
 return {channel,check};
}
module.exports={signatures,begin};
