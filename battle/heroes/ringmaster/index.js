register('ringmaster',{},()=>{
 const rm='ringmaster_';
 const rmBox=rm+'the_box';
 const rmWheel=rm+'wheel';
 const rmWhip=rm+'tame_the_beasts';
 const rmRide=rm+'summon_unicycle';
 const rmBadges=new Map([
  ['modifier_'+rmBox+'_buff',[rmBox,'rm-box','逃生技']],
  ['modifier_'+rmWheel+'_mesmerize_pull',[rmWheel,'rm-charm','魅惑']],
  ['modifier_'+rmWheel+'_knockback',[rmWheel,'rm-knock','击退']],
  ['modifier_'+rmWhip+'_fear',[rmWhip,'rm-fear','恐惧']],
  ['modifier_ringmaster_unicycle_movement',[rmRide,'rm-ride','独轮车']],
 ]);
 const rmMapHidden=s=>!rmBadges.has(s.kind)&&(s.skill?.startsWith(rm)||s.kind.startsWith('modifier_'+rm));
 const recommended=new Set(["ringmaster_funhouse_mirror","ringmaster_impalement","ringmaster_spotlight","ringmaster_strongman_tonic","ringmaster_summon_unicycle","ringmaster_tame_the_beasts","ringmaster_the_box","ringmaster_wheel","ringmaster_whoopee_cushion"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_ringmaster_tame_the_beasts_fear","modifier_ringmaster_wheel_knockback","modifier_ringmaster_wheel_mesmerize_pull"].includes(k))return 'stun';
  if(["modifier_ringmaster_the_box_buff","modifier_ringmaster_unicycle_movement"].includes(k))return 'buff';
 }
 const hideOption=s=>rmMapHidden(s);
 return {defaultSkill, stateCategory, hideOption};
});
