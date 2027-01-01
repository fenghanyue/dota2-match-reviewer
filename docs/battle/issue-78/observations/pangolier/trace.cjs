// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9167099856':[
  ['pangolier_fortune_favors_the_bold','badges',{"at":21033,"views":[[21032,0,0,0],[21033,1,1,1],[49399,1,1,1],[49400,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_pangolier_fortune_favors_the_bold_effect");
   const status=statuses[5].find(s=>s.skill==="pangolier_fortune_favors_the_bold" && s.kind==="modifier_pangolier_fortune_favors_the_bold_effect" && s.from===21.033 && s.auraSerial===1059);
   assert.ok(status);
   const interval={"from":21.033,"end":49.4,"target":5,"expectedEnd":21.533,"kind":"modifier_pangolier_fortune_favors_the_bold_effect","skill":"pangolier_fortune_favors_the_bold","mask":15,"flags":8,"removed":49.4,"auraSerial":1059};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pangolier_fortune_favors_the_bold_effect","skill":"pangolier_fortune_favors_the_bold","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pangolier_gyroshell','badges',{"at":554000,"views":[[553999,0,0,0],[554000,1,1,1],[560732,1,1,0],[560733,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_pangolier_gyroshell");
   const status=statuses[4].find(s=>s.skill==="pangolier_gyroshell" && s.kind==="modifier_pangolier_gyroshell" && s.from===554);
   assert.ok(status);
   const interval={"from":554,"end":560.733,"target":4,"expectedEnd":564,"kind":"modifier_pangolier_gyroshell","skill":"pangolier_gyroshell","mask":15,"flags":16,"removed":560.733};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pangolier_gyroshell","skill":"pangolier_gyroshell","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pangolier_gyroshell','casts',{"at":554000,"views":[[553999,0,0,0],[554000,1,1,1],[554759,1,1,1],[554760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="pangolier_gyroshell" && r.cast===434 && r.actor===4);
   const expected={"key":"pangolier_gyroshell","item":false,"actor":4,"point":[14992,14760],"aim":null,"origin":[14992,14760],"at":554000,"cast":434,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14993,14760]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pangolier_gyroshell','hits',{"at":717000,"views":[[716999,0,0,0],[717000,1,1,1],[717359,1,1,1],[717360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="pangolier_gyroshell" && r.at===717000 && r.actor===4 && r.target===5);
   const expected={"key":"pangolier_gyroshell","actor":4,"at":717000,"target":5,"point":[16516,16409],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16517,16409]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pangolier_gyroshell_stop','casts',{"at":560733,"views":[[560732,0,0,0],[560733,1,1,0],[561492,1,1,0],[561493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="pangolier_gyroshell_stop" && r.cast===440 && r.actor===4);
   const expected={"key":"pangolier_gyroshell_stop","item":false,"actor":4,"point":[9559,9720],"aim":null,"origin":[9559,9720],"at":560733,"cast":440,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9560,9720]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pangolier_lucky_shot','badges',{"at":824500,"views":[[824499,0,0,0],[824500,1,1,1],[827999,1,1,1],[828000,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_pangolier_luckyshot_disarm");
   const status=statuses[5].find(s=>s.skill==="pangolier_lucky_shot" && s.kind==="modifier_pangolier_luckyshot_disarm" && s.from===824.5);
   assert.ok(status);
   const interval={"from":824.5,"end":828,"target":5,"expectedEnd":828,"kind":"modifier_pangolier_luckyshot_disarm","skill":"pangolier_lucky_shot","mask":15,"flags":0,"removed":828};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pangolier_luckyshot_disarm","skill":"pangolier_lucky_shot","rank":2,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pangolier_rollup','badges',{"at":1866600,"views":[[1866599,0,0,0],[1866600,1,1,1],[1867966,1,1,1],[1867967,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_pangolier_rollup");
   const status=statuses[4].find(s=>s.skill==="pangolier_rollup" && s.kind==="modifier_pangolier_rollup" && s.from===1866.6);
   assert.ok(status);
   const interval={"from":1866.6,"end":1867.967,"target":4,"expectedEnd":1868.85,"kind":"modifier_pangolier_rollup","skill":"pangolier_rollup","mask":15,"flags":16,"removed":1867.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pangolier_rollup","skill":"pangolier_rollup","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pangolier_rollup','casts',{"at":1866600,"views":[[1866599,0,0,0],[1866600,1,1,1],[1867359,1,1,1],[1867360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="pangolier_rollup" && r.cast===2148 && r.actor===4);
   const expected={"key":"pangolier_rollup","item":false,"actor":4,"point":[21772,19577],"aim":null,"origin":[21772,19577],"at":1866600,"cast":2148,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21773,19577]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pangolier_rollup_stop','casts',{"at":1970000,"views":[[1969999,0,0,0],[1970000,1,1,1],[1970759,1,1,1],[1970760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="pangolier_rollup_stop" && r.cast===2260 && r.actor===4);
   const expected={"key":"pangolier_rollup_stop","item":false,"actor":4,"point":[16648,16485],"aim":null,"origin":[16648,16485],"at":1970000,"cast":2260,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16649,16485]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pangolier_shield_crash','badges',{"at":59267,"views":[[59266,0,0,0],[59267,1,1,1],[65232,1,1,1],[65233,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_pangolier_shield_crash_buff");
   const status=statuses[4].find(s=>s.skill==="pangolier_shield_crash" && s.kind==="modifier_pangolier_shield_crash_buff" && s.from===59.267);
   assert.ok(status);
   const interval={"from":59.267,"end":65.233,"target":4,"expectedEnd":65.267,"kind":"modifier_pangolier_shield_crash_buff","skill":"pangolier_shield_crash","mask":15,"flags":0,"removed":65.233};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_pangolier_shield_crash_buff","skill":"pangolier_shield_crash","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pangolier_shield_crash','casts',{"at":58867,"views":[[58866,0,0,0],[58867,1,1,1],[59626,1,1,1],[59627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="pangolier_shield_crash" && r.cast===21 && r.actor===4);
   const expected={"key":"pangolier_shield_crash","item":false,"actor":4,"point":[16081,15957],"aim":null,"origin":[16081,15957],"at":58867,"cast":21,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16082,15957]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pangolier_shield_crash','hits',{"at":59267,"views":[[59266,0,0,0],[59267,1,1,1],[59626,1,1,1],[59627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="pangolier_shield_crash" && r.at===59267 && r.actor===4 && r.target===5);
   const expected={"key":"pangolier_shield_crash","actor":4,"at":59267,"target":5,"point":[16107,16488],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16108,16488]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pangolier_swashbuckle','areas',{"at":37667,"views":[[37666,0,0,0],[37667,1,1,0],[37866,2,2,0],[37867,2,2,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="pangolier_swashbuckle" && r.cast===13 && r.owner===0);
   const expected={"key":"pangolier_swashbuckle","actor":4,"cast":13,"owner":0,"point":[16071.584,16142.693],"radius":155,"warning":false,"shape":3,"unit":false,"unitKey":null,"axis":[15477,16750],"phase":0,"normal":0,"from":37667};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:156}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pangolier_swashbuckle','casts',{"at":37567,"views":[[37566,0,0,0],[37567,1,1,1],[38326,1,1,1],[38327,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="pangolier_swashbuckle" && r.cast===13 && r.actor===4);
   const expected={"key":"pangolier_swashbuckle","item":false,"actor":4,"point":[16094.402985074626,16029.985074626866],"aim":null,"origin":[16088,16062],"at":37567,"cast":13,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16089,16062]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pangolier_swashbuckle','hits',{"at":69667,"views":[[69666,0,0,0],[69667,1,1,1],[70026,1,1,1],[70027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="pangolier_swashbuckle" && r.at===69667 && r.actor===4 && r.target===5);
   const expected={"key":"pangolier_swashbuckle","actor":4,"at":69667,"target":5,"point":[16117,16106],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16118,16106]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['pangolier_swashbuckle','moves',{"at":38200,"views":[[37566,0,0,0],[37567,1,1,0],[38199,1,1,0],[38200,1,1,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="pangolier_swashbuckle" && r.cast===13 && r.actor===4);
   const expected={"key":"pangolier_swashbuckle","cast":13,"origin":[16101,15997],"dest":[16072,16133],"actor":4,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[16102,15997]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
