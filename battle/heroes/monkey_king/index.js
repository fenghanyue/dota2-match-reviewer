register('monkey_king',{"fields":["heroMarks","swaps"]},({finite})=>{
 const spring='monkey_king_primal_spring';
 const swap='monkey_king_transfiguration';
 function validateEvidence({raw,fail,records,ref,stamp}){
  if(raw.heroMarks!==undefined){
   const field='heroMarks',rows=raw[field];
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==4||!stamp(r[0]))fail(field,i);
    if(!r.every(Number.isInteger)||!stamp(r[1])||r[1]<=r[0]||!ref(r[2],raw.life)||![0,1].includes(r[3]))fail(field,i);
   }
  }
  if(raw.swaps!==undefined){
   const field='swaps',rows=raw[field];
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==8||!stamp(r[0]))fail(field,i);
    const c=raw.casts[r[2]];
     if(!stamp(r[1])||r[1]<=r[0]||!ref(r[3],raw.life)||c?.[2]!==r[3]||
        raw.names[c?.[1]]!==swap||r[0]<c[0]||r[1]-r[0]>1500||
        !r.slice(4).every(x=>finite(x)&&x>0&&x<32768)||r[4]===r[6]&&r[5]===r[7])fail(field,i);
   }
  }
 }
 // Old channels may lack a proof clock when their result is unknown.
 function validateChannel(k,r,i,{fail,stamp}){
  if(k===spring&&r[9]!=null&&(![0,1,2,3].includes(r[9])||r[1]<=r[0]||
     r[10]!=null&&(!stamp(r[10])||r[9]!==0&&r[10]<r[1])))fail('channels',i);
 }
 const recommended=new Set(["monkey_king_primal_spring","monkey_king_transfiguration","monkey_king_tree_dance"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_monkey_king_unperched_stunned")return 'stun';
 }
 function panel(keys,b){
  if(Array.isArray(b?.heroMarks))keys.add(spring);
 }
 return {validateEvidence, validateChannel, defaultSkill, stateCategory, panel};
});
