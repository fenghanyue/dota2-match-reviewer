register('tidehunter',{"fields":["tideAnchors"]},()=>{

 function validateEvidence({raw,duration,fail,records,reserve,ref,stamp}){
  if(raw.tideAnchors!==undefined){
   if(!records(raw.tideAnchors))fail('tideAnchors');
   const point=(x,y)=>x>0&&x<32768&&y>0&&y<32768,limit=Math.round(duration*1000)+1;
   for(const [i,r] of raw.tideAnchors.entries()){
    if(!Array.isArray(r)||r.length!==12||!r.slice(0,11).every(Number.isInteger)||!stamp(r[0])||!stamp(r[1])||
       r[1]<=r[0]||r[1]>limit||(r[2]!==-1&&!ref(r[2],raw.casts))||!ref(r[3],raw.life)||!ref(r[4],raw.life)||
       r[3]===r[4]||r[5]<=0||r[5]>=16777215||!point(r[6],r[7])||r[8]<0||r[8]>86500000||
       r[9]<0||r[9]>15||r[10]<0||r[10]>15||!Array.isArray(r[11])||!r[11].length||r[11].length%5)
     fail('tideAnchors',i);
    const a=r[11];
    if(!reserve(a.length/5))fail('tideAnchors',i);
    for(let j=0,prev=r[0]-1;j<a.length;j+=5){
     const t=a[j],px=a[j+1],py=a[j+2],m=a[j+3],hp=a[j+4];
     if(!a.slice(j,j+5).every(Number.isInteger)||t<=prev||t>=r[1]||(j===0&&t!==r[0])||
        !point(px,py)||m<0||m>15||hp<1||hp>16)fail('tideAnchors',i);
     prev=t;
    }
   }
  }
 }
 const recommended=new Set(["tidehunter_anchor_smash","tidehunter_dead_in_the_water","tidehunter_gush","tidehunter_kraken_shell","tidehunter_ravage"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_tidehunter_kraken_shell_boost")return 'buff';
  if(k==="modifier_tidehunter_ravage")return 'stun';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="tidehunter_ravage")return 'stun';
 }
 return {validateEvidence, defaultSkill, stateCategory};
});
