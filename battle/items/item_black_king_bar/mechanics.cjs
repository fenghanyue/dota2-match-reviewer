'use strict';
const signatures={
 item_black_king_bar:'本人状态生效与移除'
};
function begin({d,b,index,run,p,cells,scene,fail,point,add}){
 const links=new Map(),status=new Map();
 for(const l of b.links){
  if(b.names[l[8]]==='item_black_king_bar'&&b.names[l[2]]==='modifier_black_king_bar_immune')add(links,'item_black_king_bar/'+l[11],l);
 }
 for(const list of run('statuses'))for(const s of list){
  if(s.skill==='item_black_king_bar'&&s.kind==='modifier_black_king_bar_immune')add(status,s.skill+'/'+s.target,s);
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
  const same=v=>v.cast===i&&v.owner===z[3]&&!v.impact&&v.from===a&&
   (!(z[9]&512)||point(v.axis,z[16],z[17])&&point(v.point,z[4],z[5]));
  const x=scene(t).areas.find(same);
  if(x&&t<end&&x.shape===z[13])r.counts[3]++;
  else{fail(r,t,'区域起点');cell.errors.push('区域起点')}
  if(scene(end).areas.some(same))
   throw Error(d.id+' '+k+' region survives its end '+end);
 }
 function check(i,c,k){
  const {areas,errors}=cells[i],z=areas[0];
  if(errors.length)return errors[0];
  if(!c[5]||!c[6])return '缺少行为实体';
  if(c[2]<0){
   const bear=/^npc_dota_lone_druid_bear[1-4]?$/.test(b.names[c[23]]),who=bear?'熊灵':'分身';
   if(bear&&d.heroNames[c[24]]!=='lone_druid')return '熊灵归属';
   if(areas.length!==1||!(z[9]&32768)||z[3]!==c[5]||b.names[z[25]]!=='modifier_black_king_bar_immune')return who+'身份';
   if((z[9]&4096)||Math.abs(c[0]-z[0])>70||z[0]>=z[1])return who+'状态起止';
   if(!scene(z[14]).areas.some(x=>x.cast===i&&x.owner===c[5]&&x.replica==='modifier_black_king_bar_immune'&&x.bearer===who))
    return who+'本人状态';
   return;
  }
  const ls=(links.get(k+'/'+c[6])||[]).filter(l=>l[6]===c[5]&&l[7]===c[5]&&Math.abs(l[0]-c[0])<=70);
  const xs=(status.get(k+'/'+c[2])||[]).filter(s=>Math.abs(Math.round(s.from*1000)-c[0])<=70);
  if(ls.length!==1||xs.length!==1)return '唯一来源或目标';
  const [l]=ls,[s]=xs;
  // The replay stops while the self buff is still active. Keep the
  // instance in the denominator and distinguish it from lost removals.
  const end=Math.round(d.duration*1000);
  if(l[9]<0&&!Number.isFinite(s.removed)&&l[0]<=end&&l[0]+l[10]>end)return '终场截断';
  if(l[9]<0||!Number.isFinite(s.removed))return '缺移除';
  if(Math.abs(l[0]-Math.round(s.from*1000))>70||Math.abs(l[9]-Math.round(s.removed*1000))>70||
     Math.abs(l[9]-Math.round(s.end*1000))>70)return '状态起止差';
  const t=Math.max(l[0],Math.round(s.from*1000));
  // Merge use and buff at first. Disable only the item layer to
  // prove the simultaneous independent status survives filtering.
  if(t<l[9]&&index.alive(c[2],t)){
   const badge=x=>x.badges.get(c[2])?.some(v=>v.key==='modifier_black_king_bar_immune');
   if(!scene(t).casts.some(x=>x.cast===i)||badge(scene(t)))return '起始合并';
   p.layers.items=false;
   const separate=index.at(t/1000,'all');
   p.layers.items=true;
   if(!badge(separate))return '本人状态';
   const held=c[0]+1450;
   if(held<l[9]&&held<Math.round(s.end*1000)&&index.alive(c[2],held)&&
      !scene(held).casts.some(x=>x.key===k&&x.actor===c[2])&&!badge(scene(held)))return '持续状态';
  }
  return;
 }
 return {area,check};
}
module.exports={signatures,begin};
