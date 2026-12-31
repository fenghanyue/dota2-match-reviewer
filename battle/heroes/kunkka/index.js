register('kunkka',{},()=>{

 const recommended=new Set(["kunkka_ghostship","kunkka_tidal_wave","kunkka_torrent","kunkka_x_marks_the_spot"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_kunkka_torrent")return 'stun';
  if(k==="modifier_kunkka_x_marks_the_spot")return 'control';
 }
 const timersBySkill=new Map([["kunkka_torrent",{"kind":"modifier_kunkka_torrent","label":"升空","stun":true}],["kunkka_x_marks_the_spot",{"kind":"modifier_kunkka_x_marks_the_spot","label":"X 标记"}],["kunkka_tidal_wave",{"kind":"modifier_knockback","label":"卷走","stun":true}]]);
 function timedState(skill,kind){
  const spec=timersBySkill.get(skill);
  return spec?.kind===kind?spec:null;
 }
 const hideButton=k=>k==='kunkka_return';
 return {defaultSkill, stateCategory, timedState, hideButton};
});
