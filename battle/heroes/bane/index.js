register('bane',{"fields":["baneStates"],"targetedChannels":{"bane_fiends_grip":{"label":"魔爪","color":"#e5a5ff"}}},()=>{
 const nightmare='bane_nightmare';
 const grip='bane_fiends_grip';
 function validateEvidence({raw,duration,fail,records,ref,stamp,track}){
  if(raw.baneStates!==undefined){
   const rows=raw.baneStates,field='baneStates',handle=h=>h>0&&h<16777215;
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==14||!r.slice(0,13).every(Number.isSafeInteger))fail(field,i);
    const [from,end,id,kind,target,unit,source,button,serial,normal,dx,dy,old,path]=r,c=raw.casts[id];
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||!ref(id,raw.casts)||from<c[0]||
       !ref(c[2],raw.life)||kind<0||kind>3||raw.names[c[1]]!==(kind<2?nightmare:grip)||
       target!==-1&&!ref(target,raw.life)||![unit,source,button].every(handle)||serial<0||normal<=0||normal>86500000||
       (kind===3?c[5]===source||c[6]===button||!((c[10]&2)):c[5]!==source||c[6]!==button)||
       Math.abs(dx)>32768||Math.abs(dy)>32768||old<0||old>=16777215||old===unit||kind!==0&&(dx||dy||old)||
       !track(path,7)||path[0]!==from)fail(field,i);
    for(let n=0;n<path.length;n+=7)
     if(path[n]>=end||!path.slice(n+1,n+7).every(Number.isSafeInteger)||
       [path[n+1],path[n+2],path[n+4],path[n+5]].some(v=>v<=0||v>=32768)||
       path[n+3]<0||path[n+3]>15||path[n+6]<0||path[n+6]>15)fail(field,i);
   }
  }
 }
 const recommended=new Set(["bane_fiends_grip","bane_nightmare"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_bane_fiends_grip_cast_illusion","modifier_bane_nightmare_invulnerable"].includes(k))return 'buff';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_bane_fiends_grip","modifier_bane_nightmare","bane_nightmare","bane_fiends_grip"].includes(k))return 'stun';
 }
 return {validateEvidence, defaultSkill, stateCategory};
});
