'use strict';
module.exports=[
 {
  order: 24,
  ids: ['9165034472'],
  check({casts,field}){
   field('item_power_treads','切换后的属性枚举',casts('item_power_treads').filter(c=>[0,1,2].includes(c[20])).length,48);
  }
 }
];
