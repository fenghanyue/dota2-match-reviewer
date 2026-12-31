'use strict';
const assert=require('node:assert/strict');
const key='luna_moon_glaive';
function tracked(stats,resources,r){
 stats.moon++;
 const name=key+'/'+r.particle;
 resources[name]=(resources[name]||0)+1;
}
module.exports={key,counters:{moon:0},tracked,rank:0,damage:true};
