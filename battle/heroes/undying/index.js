register('undying',{"fields":["deathTombs"]},()=>{
 const hiddenUndyingState=k=>/^modifier_undying_(?:tombstone_zombie|decay_|flesh_golem_)/.test(k);
 function validateEvidence({raw,duration,fail,records,ref,stamp,track}){
  if(raw.deathTombs!==undefined){
   if(!records(raw.deathTombs))fail('deathTombs');
   const point=(x,y)=>x>0&&x<32768&&y>0&&y<32768;
   for(const [i,r] of raw.deathTombs.entries()){
    if(!Array.isArray(r)||r.length!==11||!r.slice(0,10).every(Number.isInteger)||!stamp(r[0])||!stamp(r[1])||
       r[1]<=r[0]||r[1]>Math.round(duration*1000)+1||r[2]<=0||!ref(r[3],raw.life)||r[4]<=0||r[4]>=16777215||
       !point(r[5],r[6])||r[7]<=0||r[7]>86500000||r[8]<0||r[8]>15||r[9]<=0||!track(r[10],4))fail('deathTombs',i);
    const a=r[10];
    for(let j=0;j<a.length;j+=4)if(a[j]<r[0]||a[j]>=r[1]||!a.slice(j+1,j+4).every(Number.isInteger)||
       !point(a[j+1],a[j+2])||a[j+3]<0||a[j+3]>15)fail('deathTombs',i);
   }
  }
 }
 const recommended=new Set(["undying_bite","undying_ceaseless_dirge","undying_decay","undying_flesh_golem","undying_soul_rip","undying_tombstone"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_undying_bite_zombie")return 'silence';
  if(["modifier_undying_ceaseless_dirge_buff","modifier_undying_flesh_golem","modifier_undying_tombstone_bunker"].includes(k))return 'buff';
 }
 const hideOption=s=>hiddenUndyingState(s.kind);
 return {validateEvidence, defaultSkill, stateCategory, hideOption};
});
