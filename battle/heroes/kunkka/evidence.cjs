'use strict';
module.exports=[
 {
  order: 48,
  ids: ['9167099957'],
  check({b,casts,flights,field,count}){
   const ship='kunkka_ghostship',rounds=flights(ship).filter(f=>f[16]===1200);
   count(ship,20);
   field(ship,'神杖子弹道',rounds.filter(f=>f[5]===2&&(b.casts[f[6]]?.[10]&2)&&
    b.casts[f[6]][5]===f[7]&&Math.abs(Math.hypot(f[12],f[13])-1400)<1).length,900,rounds[0][0]);
   field(ship,'每次神杖施放各有 60 发',casts(ship).filter(c=>(c[10]&2)&&
    rounds.filter(f=>b.casts[f[6]]===c).length===60).length,15);
  }
 }
];
