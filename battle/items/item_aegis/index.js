register('item_aegis',{"fields":["shields"],"globals":[1,5],"objectives":["shield","aegis"],"aliases":["modifier_aegis_regen"]},()=>{

 function validateEvidence({raw,fail,records,stamp}){
  if(raw.shields!==undefined){
   const field='shields',rows=raw[field];
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==8||!stamp(r[0]))fail(field,i);

   }
  }
 }
 return {validateEvidence};
});
