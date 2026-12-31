register('snapfire',{},()=>{
 const boomstick='snapfire_boomstick';
 const snapHidden=k=>/^modifier_snapfire_/.test(k);
 const recommended=new Set(["snapfire_firesnap_cookie","snapfire_gobble_up","snapfire_lil_shredder","snapfire_mortimer_kisses","snapfire_scatterblast","snapfire_spit_creep"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 const permit=k=>!(k===boomstick);
 function panel(keys){
  for(const k of keys)if(k===boomstick)keys.delete(k);
 }
 const hideButton=k=>k===boomstick;
 const hideOption=s=>snapHidden(s.kind);
 return {defaultSkill, permit, panel, hideButton, hideOption};
});
