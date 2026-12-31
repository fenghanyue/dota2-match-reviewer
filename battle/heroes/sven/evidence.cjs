'use strict';
module.exports=[
 {
  order: 31,
  ids: ['9167599923'],
  check({flights,field}){
   field('sven_storm_bolt','追踪弹发射',flights('sven_storm_bolt').length,31);
  }
 }
];
