register('largo',{"regionWidths":[27]},()=>{

 function validateRegion(r,i,{raw,fail}){
  if(raw.names[r[25]]!=='dota_item_rune'||!Number.isInteger(r[26])||r[26]< -1||r[26]>255)fail('regions',i);
 }
 const recommended=new Set(["largo_amphibian_rhapsody","largo_catchy_lick","largo_frogstomp","largo_song_double_time","largo_song_fight_song","largo_song_good_vibrations"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_largo_catchy_lick_knockback")return 'stun';
 }
 const timersBySkill=new Map([["largo_frogstomp",{"kind":"modifier_stunned","detail":"shaker-stun","label":"蛙力千钧 · 眩晕","stun":true}]]);
 function timedState(skill,kind){
  const spec=timersBySkill.get(skill);
  return spec?.kind===kind?spec:null;
 }
 return {validateRegion, defaultSkill, stateCategory, timedState};
});
