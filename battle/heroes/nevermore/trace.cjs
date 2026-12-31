// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165149911':[
  ['nevermore_dark_lord','badges',{"at":809867,"views":[[809866,0,0,0],[809867,1,1,1],[810932,1,1,1],[810933,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_nevermore_presence");
   const status=statuses[5].find(s=>s.skill==="nevermore_dark_lord" && s.kind==="modifier_nevermore_presence" && s.from===809.867 && s.auraSerial===25250);
   assert.ok(status);
   const interval={"from":809.867,"end":810.933,"target":5,"expectedEnd":810.367,"kind":"modifier_nevermore_presence","skill":"nevermore_dark_lord","mask":15,"flags":8,"removed":810.933,"auraSerial":25250};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_nevermore_presence","skill":"nevermore_dark_lord","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['nevermore_frenzy','badges',{"at":665433,"views":[[665432,0,0,0],[665433,1,1,1],[666032,1,1,1],[666033,0,0,0]],"slot":2},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(2)||[]).filter(r=>r.key==="modifier_nevermore_frenzy");
   const status=statuses[2].find(s=>s.skill==="nevermore_frenzy" && s.kind==="modifier_nevermore_frenzy" && s.from===665.433);
   assert.ok(status);
   const interval={"from":665.433,"end":666.033,"target":2,"expectedEnd":673.433,"kind":"modifier_nevermore_frenzy","skill":"nevermore_frenzy","mask":15,"flags":0,"removed":666.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_nevermore_frenzy","skill":"nevermore_frenzy","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['nevermore_necromastery','innates',{"at":38467,"views":[[38466,1,1,0],[38467,1,1,0],[41732,1,1,0],[41733,1,1,0]],"slot":2},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(2,ms/1000,side).filter(r=>r.key==="nevermore_necromastery");
   const expected={"key":"nevermore_necromastery"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":299,"at":38.467,"count":1};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['nevermore_requiem','areas',{"at":1656500,"views":[[1656499,0,0,0],[1656500,1,1,1],[1657632,1,1,1],[1657633,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="nevermore_requiem" && r.cast===5247 && r.owner===16009105);
   const expected={"key":"nevermore_requiem","actor":2,"cast":5247,"owner":16009105,"point":[21029.594,10241.844],"radius":0,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":1099,"from":1656500};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['nevermore_requiem','badges',{"at":866333,"views":[[866332,0,0,0],[866333,1,1,1],[867532,1,1,1],[867533,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_nevermore_requiem_slow");
   const status=statuses[5].find(s=>s.skill==="nevermore_requiem" && s.kind==="modifier_nevermore_requiem_slow" && s.from===866.333);
   assert.ok(status);
   const interval={"from":866.333,"end":867.533,"target":5,"expectedEnd":867.533,"kind":"modifier_nevermore_requiem_slow","skill":"nevermore_requiem","mask":15,"flags":0,"removed":867.533};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_nevermore_requiem_slow","skill":"nevermore_requiem","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['nevermore_shadowraze1','badges',{"at":1228500,"views":[[1228499,0,0,0],[1228500,1,1,1],[1229099,1,1,1],[1229100,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_nevermore_shadowraze_debuff");
   const status=statuses[5].find(s=>s.skill==="nevermore_shadowraze1" && s.kind==="modifier_nevermore_shadowraze_debuff" && s.from===1228.5);
   assert.ok(status);
   const interval={"from":1228.5,"end":1229.1,"target":5,"expectedEnd":1234.5,"kind":"modifier_nevermore_shadowraze_debuff","skill":"nevermore_shadowraze1","mask":15,"flags":0,"removed":1229.1};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_nevermore_shadowraze_debuff","skill":"nevermore_shadowraze1","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['nevermore_shadowraze2','badges',{"at":1295600,"views":[[1295599,0,0,0],[1295600,1,1,1],[1301599,1,0,0],[1301600,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_nevermore_shadowraze_debuff");
   const status=statuses[5].find(s=>s.skill==="nevermore_shadowraze2" && s.kind==="modifier_nevermore_shadowraze_debuff" && s.from===1295.6);
   assert.ok(status);
   const interval={"from":1295.6,"end":1301.6,"target":5,"expectedEnd":1301.6,"kind":"modifier_nevermore_shadowraze_debuff","skill":"nevermore_shadowraze2","mask":15,"flags":0,"removed":1302.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_nevermore_shadowraze_debuff","skill":"nevermore_shadowraze2","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['nevermore_shadowraze3','badges',{"at":1060367,"views":[[1060366,0,0,0],[1060367,1,1,1],[1066366,1,1,1],[1066367,0,0,0]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_nevermore_shadowraze_debuff");
   const status=statuses[7].find(s=>s.skill==="nevermore_shadowraze3" && s.kind==="modifier_nevermore_shadowraze_debuff" && s.from===1060.367);
   assert.ok(status);
   const interval={"from":1060.367,"end":1066.367,"target":7,"expectedEnd":1066.367,"kind":"modifier_nevermore_shadowraze_debuff","skill":"nevermore_shadowraze3","mask":15,"flags":0,"removed":1066.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_nevermore_shadowraze_debuff","skill":"nevermore_shadowraze3","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['nevermore_requiem','casts',{"at":548033,"views":[[548032,0,0,0],[548033,1,1,1],[548792,1,1,1],[548793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="nevermore_requiem" && r.cast===1542 && r.actor===2);
   const expected={"key":"nevermore_requiem","item":false,"actor":2,"point":[17166,17610],"aim":null,"origin":[17166,17610],"at":548033,"cast":1542,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17167,17610]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166399881':[
  ['nevermore_requiem','hits',{"at":466067,"views":[[466066,0,0,0],[466067,1,1,1],[466426,1,1,1],[466427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="nevermore_requiem" && r.at===466067 && r.actor===7 && r.target===0);
   const expected={"key":"nevermore_requiem","actor":7,"at":466067,"target":0,"point":[16283,16777],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16284,16777]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
