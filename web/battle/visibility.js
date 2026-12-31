// Shared safety floor for the raw team masks.
const BattleVisibility=(()=>{
 'use strict';
 function visible(mask,side){
  if(side==='all')return true;
  const both=side==='rad'?5:10;
  return Number.isInteger(mask)&&(mask&both)===both;
 }
 return Object.freeze({visible});
})();
