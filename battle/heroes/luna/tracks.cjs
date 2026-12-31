'use strict';
const key='luna_moon_glaive',rank=0;
const counters={glaives:0,bounces:0};
function sent(f,out){if(f[5]===1)out.glaives++;}
function selected(f,out){if(f[5]===1)out.bounces++;}
module.exports={key,rank,counters,sent,selected};
