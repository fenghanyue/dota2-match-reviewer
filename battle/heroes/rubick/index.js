register('rubick',{"fields":["fadeBolts","spellSteals"],"initialEffects":{"modifier_rubick_telekinesis":["升空","rubick_telekinesis",false]}},()=>{
 const lift='rubick_telekinesis';
 const land=lift+'_land';
 const fadeBolt='rubick_fade_bolt';
 const steal='rubick_spell_steal';
 const landButton=k=>k===land||k===land+'_self';
 const rubickAux=k=>/^modifier_rubick_(?:curiosity|fade_bolt|spell_steal|arcane_supremacy|telekinesis_stun)/.test(k);
 function validateEvidence({raw,fail,records,ref,stamp}){
  for(const [field,width,ability] of [['fadeBolts',12,fadeBolt],['spellSteals',6,steal]]){
   const rows=raw[field];
   if(rows===undefined)continue;
   if(!records(rows))fail(field);
   const handle=h=>h>0&&h<16777215;
   for(let i=0;i<rows.length;i++){
    const r=rows[i];
    if(!Array.isArray(r)||r.length!==width||!r.every(x=>x===(x|0))||!stamp(r[0])||!ref(r[1],raw.casts))fail(field,i);
    const c=raw.casts[r[1]];
    if(raw.names[c[1]]!==ability||r[0]<c[0]||!handle(r[3]))fail(field,i);
    if(ability===steal){
     if(!ref(r[2],raw.names)||r[4]<=0||r[5]<=0)fail(field,i);
    }else if(!handle(r[2])||r[2]===r[3]||r.slice(4,6).some(j=>j!==-1&&!ref(j,raw.life))||
     r.slice(6,10).some(x=>x<=0||x>=32768)||r.slice(10).some(m=>m<0||m>15))fail(field,i);
   }
  }
 }
 const recommended=new Set(["rubick_fade_bolt","rubick_spell_steal","rubick_telekinesis"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_rubick_telekinesis")return 'control';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_rubick_telekinesis_stun")return 'stun';
 }
 const hideButton=k=>landButton(k);
 const hideOption=s=>rubickAux(s.kind);
 return {validateEvidence, defaultSkill, stateCategory, hideButton, hideOption};
});
