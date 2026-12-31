'use strict';
const key='hoodwink_acorn_shot',rank=1;
const counters={acorns:0,acornTargets:0};
function sent(f,out){if(f[5]===1)out.acorns++;}
function selected(f,out){if(f[5]===1)out.acornTargets++;}
module.exports={key,rank,counters,sent,selected};
