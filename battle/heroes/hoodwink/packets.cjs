'use strict';
const assert=require('node:assert/strict');
const key='hoodwink_acorn_shot';
function tracked(stats,resources,r){
 stats.acorn++;
 const name=key+'/'+r.particle;
 resources[name]=(resources[name]||0)+1;
}
module.exports={key,counters:{acorn:0},tracked,rank:1,damage:true};
