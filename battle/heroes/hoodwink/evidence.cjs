'use strict';
module.exports=[
 {
  order: 57,
  ids: ['9166189909','9165199984'],
  check({id,b,casts,regions,flights,field,count,unique}){
   const k='hoodwink_bushwhack',n=id==='9166189909'?74:63;
   count(k,n);
   field(k,'野地奇袭每次发射都有落地',unique(flights(k).filter(f=>
    f[6]>=0&&regions(k).some(z=>z[2]===f[6]&&z[0]===f[1]&&(z[9]&65536))).map(f=>f[6])),n);
   field(k,'落地半径和发射时的加成',regions(k).filter(z=>z[6]>0&&z[6]===z[20]&&z[6]===z[21]).length,n);
   if(id==='9166189909'){
    field(k,'近距离同帧发射并落地',flights(k).filter(f=>f[0]===f[1]).length,1,497667);
    // Particle 20692 starts at tick 77718 and ends at 77752. The server
    // counts 677 paused ticks since tick 6758, one more than the old clock.
    field(k,'偷取后按发射时的加成计算',regions(k).filter(z=>z[0]===2343900&&z[6]===339&&
     (b.casts[z[2]][10]&1)&&flights(k).some(f=>f[6]===z[2]&&f[0]===2342767&&f[1]===z[0])).length,1,2342767);
   }
  }
 }
];
