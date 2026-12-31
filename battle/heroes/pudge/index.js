register('pudge',{"targetedChannels":{"pudge_dismember":{"label":"肢解","color":"#ff5d73"}}},()=>{

 const validConnection=(skill,r)=>skill==='pudge_meat_hook'&&r[6]>0&&r[8]===0;
 const recommended=new Set(["pudge_meat_hook"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==='modifier_pudge_meat_hook_reveal')return flags&2?'root':flags&4?'silence':'other';
  if(k==='modifier_pudge_meat_hook_followthrough')return flags&2?'root':flags&4?'silence':'other';
  if(k==='modifier_pudge_dismember_pull')return flags&2?'root':flags&4?'silence':'other';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_pudge_dismember","modifier_pudge_meat_hook","pudge_meat_hook","pudge_dismember"].includes(k))return 'stun';
 }
 return {validConnection, defaultSkill, stateCategory};
});
