register('snapfire',{},()=>{

 const recommended=new Set(["snapfire_firesnap_cookie","snapfire_gobble_up","snapfire_lil_shredder","snapfire_mortimer_kisses","snapfire_scatterblast","snapfire_spit_creep"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 return {defaultSkill};
});
