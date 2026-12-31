register('earth_spirit',{"fields":["earthSpiritStates","earthSpiritFlows"],"omitEffects":["modifier_earth_spirit_boulder_smash_debuff","modifier_earth_spirit_rolling_boulder_caster","modifier_earth_spirit_boulder_smash","modifier_earth_spirit_geomagnetic_grip"],"aliases":["modifier_earthspirit_petrify"]},()=>{
 const esStone='earth_spirit_stone_caller';
 const esSmash='earth_spirit_boulder_smash';
 const esRoll='earth_spirit_rolling_boulder';
 const esGrip='earth_spirit_geomagnetic_grip';
 const esMag='earth_spirit_magnetize';
 const esPetrify='earth_spirit_petrify';
 const esHiddenMods=new Set(['modifier_earth_spirit_stone_caller_innate','modifier_earth_spirit_stone_caller_charge_counter','modifier_earth_spirit_stone_thinker',
  'modifier_'+esSmash+'_debuff','modifier_'+esSmash,'modifier_'+esRoll+'_caster','modifier_'+esGrip]);
 const esHidden=s=>esHiddenMods.has(s.kind);
 function validateEvidence({raw,duration,fail,records,ref,stamp,track}){
  if(raw.earthSpiritStates!==undefined){
   const field='earthSpiritStates',rows=raw[field],maxEnd=Math.round(duration*1000)+1;
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==12||!r.slice(0,11).every(Number.isSafeInteger))fail(field,i);
    const [from,end,kind,target,actor,handle,serial,normal,tm,sm,flags,samples]=r;
    const stone=kind===2&&!!(flags&4);
    if(!stamp(from)||!stamp(end)||end<=from||end>maxEnd||kind<0||kind>3||
       !ref(actor,raw.life)||handle<=0||handle>=16777215||serial<0||
       normal<-1||normal>86500000||tm<0||tm>15||sm<0||sm>15||flags<0||flags>7||
       !track(samples,4)||Boolean(samples.length)!==stone)fail(field,i);
    if(stone){
     if(target!==-1||flags!==4)fail(field,i);
    }else{
     if(!ref(target,raw.life))fail(field,i);
     const ok=kind===0?(flags===0&&target!==actor||flags===2&&target===actor):
      kind===1||kind===3?(target!==actor&&(flags===0||flags===1)):
      kind===2?(flags===1&&target===actor||(flags===0||flags===2)&&target!==actor):false;
     if(!ok)fail(field,i);
    }
    for(let j=0;j<samples.length;j+=4)
     if(samples[j]<from||samples[j]>=end||!samples.slice(j+1,j+4).every(Number.isInteger)||
        samples[j+1]<=0||samples[j+1]>=32768||samples[j+2]<=0||samples[j+2]>=32768||samples[j+3]<0||samples[j+3]>15)
      fail(field,i);
   }
  }
  if(raw.earthSpiritFlows!==undefined){
   const field='earthSpiritFlows',rows=raw[field],maxEnd=Math.round(duration*1000)+1;
   const pt=(x,y)=>x>0&&x<32768&&y>0&&y<32768;
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==15||!r.slice(0,14).every(Number.isSafeInteger))fail(field,i);
    const [from,end,cast,kind,actor,handle,prepEnd,stoneAt,outcome,mask,x0,y0,x1,y1,samples]=r;
    if(!stamp(from)||!stamp(end)||end<=from||end>maxEnd||!ref(cast,raw.casts)||kind<0||kind>2||
       !ref(actor,raw.life)||handle<=0||handle>=16777215||mask<0||mask>15||
       !track(samples,4)||!samples.length)fail(field,i);
    if(kind===0){
     if(prepEnd<from||prepEnd>end||(stoneAt!==-1&&(stoneAt<from||stoneAt>end))||
        outcome<0||outcome>4||!((x0===0&&y0===0)||pt(x0,y0))||
        (stoneAt<0?(x1!==0||y1!==0):!pt(x1,y1)))fail(field,i);
    }else{
     if(prepEnd!==0||stoneAt!==0||![0,1,4].includes(outcome)||!pt(x0,y0)||!pt(x1,y1))fail(field,i);
    }
    let prev=from-1;
    for(let j=0;j<samples.length;j+=4){
     if(samples[j]<=prev||samples[j]>end||!samples.slice(j+1,j+4).every(Number.isInteger)||
        !pt(samples[j+1],samples[j+2])||samples[j+3]<0||samples[j+3]>15)fail(field,i);
     prev=samples[j];
    }
   }
  }
 }
 const recommended=new Set(["earth_spirit_boulder_smash","earth_spirit_geomagnetic_grip","earth_spirit_magnetize","earth_spirit_petrify","earth_spirit_rolling_boulder","earth_spirit_stone_caller"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_earth_spirit_geomagnetic_grip_debuff")return 'silence';
  if(k==="modifier_earthspirit_petrify")return 'stun';
 }
 const defaultState=k=>k==="modifier_earth_spirit_magnetize";
 function panel(keys){
  for(const key of [esStone,esSmash,esRoll,esGrip,esMag,esPetrify])keys.add(key);
 }
 const hideOption=s=>esHidden(s);
 return {validateEvidence, defaultSkill, stateCategory, defaultState, panel, hideOption};
});
