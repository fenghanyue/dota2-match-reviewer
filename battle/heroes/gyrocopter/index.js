register('gyrocopter',{},()=>{
 const callDown='gyrocopter_call_down';
 const flak='gyrocopter_flak_cannon';
 const gyroMapHidden=new Set(['gyrocopter_rocket_barrage','gyrocopter_side_gunner_spawn_ability','gyrocopter_afterburner']);
 const gyroPulseOnly=new Set([flak]);
 const gyroHiddenState=k=>typeof k==='string'&&/^modifier_gyrocopter_(?:rocket_barrage|flak_cannon|call_down|side_gunner|afterburner)(?:_|$)/.test(k);
 const recommended=new Set(["gyrocopter_call_down","gyrocopter_flak_cannon","gyrocopter_homing_missile"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 const permit=k=>!(gyroMapHidden.has(k));
 function panel(keys){
  for(const k of keys)if(gyroMapHidden.has(k))keys.delete(k);
 }
 const hideButton=k=>gyroMapHidden.has(k);
 const hideOption=s=>gyroHiddenState(s.kind)||gyroMapHidden.has(s.skill)||gyroPulseOnly.has(s.skill)||s.skill===callDown;
 return {defaultSkill, permit, panel, hideButton, hideOption};
});
