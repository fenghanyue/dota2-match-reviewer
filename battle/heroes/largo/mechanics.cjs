'use strict';
const signatures={
 largo_amphibian_rhapsody:'开关型施放、自身状态和持续图标的起止'
};
function begin({d,b,index,run,cells,scene,fail,point}){
 const starts=new Map();
 for(const list of run('statuses'))for(const s of list)if(s.switchCast!=null)starts.set(s.switchCast,s);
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
 // A rune order has no named log target. Require the particle for this
 // exact cast and full entity handle before accepting order-only evidence.
 function targetEvidence(i,c){
  const handle=x=>Number.isSafeInteger(x)&&x>0&&x<16777215;
  if(c[16]!==2||b.names[c[1]]!=='largo_catchy_lick'||c[11]!==26||c[3]!==-1||
     !handle(c[5])||!handle(c[6])||!handle(c[7])||
     !Number.isSafeInteger(c[15])||!Number.isSafeInteger(c[8])||
     c[15]<0||c[15]>c[8]||c[8]-c[15]>90)return false;
  const areas=cells[i].areas;
  if(areas.length!==1)return false;
  const [z]=areas;
  return z[2]===i&&z[3]===c[7]&&z[0]===c[0]&&z[1]>z[0]&&z[9]===11&&
   b.names[z[25]]==='dota_item_rune'&&Number.isSafeInteger(z[26])&&z[26]>=0&&
   z[11].length>=4&&z[11].length%4===0&&z[11][0]===c[0]&&
   z[11][1]===c[17]&&z[11][2]===c[18];
 }
 return {area,check,targetEvidence};
}
module.exports={signatures,begin};
