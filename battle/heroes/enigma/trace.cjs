// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166749868':[
  ['enigma_black_hole','areas',{"at":607767,"views":[[607766,0,0,0],[607767,1,1,0],[611632,1,1,0],[611633,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="enigma_black_hole" && r.cast===584 && r.owner===5800552);
   const expected={"key":"enigma_black_hole","actor":0,"cast":584,"owner":5800552,"point":[17584.031,16384.781],"radius":420,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":0,"from":607767};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:421}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enigma_black_hole','badges',{"at":615433,"views":[[615432,0,0,0],[615433,1,1,1],[615466,1,1,1],[615467,1,1,1]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_enigma_black_hole_pull");
   const status=statuses[0].find(s=>s.skill==="enigma_black_hole" && s.kind==="modifier_enigma_black_hole_pull" && s.from===615.433);
   assert.ok(status);
   const interval={"from":615.433,"end":615.467,"target":0,"expectedEnd":615.96,"kind":"modifier_enigma_black_hole_pull","skill":"enigma_black_hole","mask":15,"flags":28};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_enigma_black_hole_pull","skill":"enigma_black_hole","rank":0,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enigma_black_hole','casts',{"at":607767,"views":[[607766,0,0,0],[607767,1,1,0],[608526,1,1,0],[608527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="enigma_black_hole" && r.cast===584 && r.actor===0);
   const expected={"key":"enigma_black_hole","item":false,"actor":0,"point":[17451,16284],"aim":null,"origin":[17451,16284],"at":607767,"cast":584,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17452,16284]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enigma_black_hole','channels',{"at":609700,"views":[[607766,0,0,0],[607767,1,1,0],[609700,1,1,0],[611632,1,1,0],[611633,1,1,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="enigma_black_hole" && r.cast===584);
   const expected={"key":"enigma_black_hole","actor":0,"cast":584,"dest":null,"elapsed":1933,"normal":4000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1934}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enigma_black_hole','hits',{"at":608800,"views":[[608799,0,0,0],[608800,1,1,0],[609159,1,1,0],[609160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="enigma_black_hole" && r.at===608800 && r.actor===0 && r.target===9);
   const expected={"key":"enigma_black_hole","actor":0,"at":608800,"target":9,"point":[17586,16522],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17587,16522]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enigma_demonic_conversion','areas',{"at":215233,"views":[[215232,0,0,0],[215233,1,1,1],[257199,1,1,0],[257200,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="enigma_demonic_conversion" && r.cast===137 && r.owner===214705);
   const expected={"key":"enigma_demonic_conversion","actor":0,"cast":137,"owner":214705,"point":[13935.9375,17748],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_lesser_eidolon","axis":null,"phase":0,"normal":40000,"from":215233};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enigma_demonic_conversion','casts',{"at":215233,"views":[[215232,0,0,0],[215233,1,1,1],[215992,1,1,1],[215993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="enigma_demonic_conversion" && r.cast===137 && r.actor===0);
   const expected={"key":"enigma_demonic_conversion","item":false,"actor":0,"point":[13989,17689],"aim":null,"origin":[13989,17689],"at":215233,"cast":137,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13990,17689]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enigma_demonic_conversion','hits',{"at":215233,"views":[[215232,0,0,0],[215233,1,1,1],[215592,1,1,1],[215593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="enigma_demonic_conversion" && r.at===215233 && r.actor===0 && r.target===0);
   const expected={"key":"enigma_demonic_conversion","actor":0,"at":215233,"target":0,"point":[13989,17689],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[13990,17689]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enigma_event_horizon','badges',{"at":29333,"views":[[29332,0,0,0],[29333,1,0,1],[29866,1,0,1],[29867,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_enigma_event_horizon_aura_effect");
   const status=statuses[5].find(s=>s.skill==="enigma_event_horizon" && s.kind==="modifier_enigma_event_horizon_aura_effect" && s.from===29.333 && s.auraSerial===961);
   assert.ok(status);
   const interval={"from":29.333,"end":29.867,"target":5,"expectedEnd":29.833,"kind":"modifier_enigma_event_horizon_aura_effect","skill":"enigma_event_horizon","mask":15,"flags":8,"removed":29.867,"auraSerial":961};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_enigma_event_horizon_aura_effect","skill":"enigma_event_horizon","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enigma_malefice','casts',{"at":3000,"views":[[2999,0,0,0],[3000,1,1,1],[3759,1,1,1],[3760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="enigma_malefice" && r.cast===1 && r.actor===0);
   const expected={"key":"enigma_malefice","item":false,"actor":0,"point":[14456,16863],"aim":[14542,16888],"origin":[14456,16863],"at":3000,"cast":1,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14457,16863]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enigma_malefice','hits',{"at":3000,"views":[[2999,0,0,0],[3000,1,1,1],[3359,1,1,1],[3360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="enigma_malefice" && r.at===3000 && r.actor===0 && r.target===9);
   const expected={"key":"enigma_malefice","actor":0,"at":3000,"target":9,"point":[14542,16888],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[14543,16888]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enigma_midnight_pulse','areas',{"at":893200,"views":[[893199,0,0,0],[893200,1,1,0],[902166,1,1,0],[902167,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="enigma_midnight_pulse" && r.cast===925 && r.owner===13353205);
   const expected={"key":"enigma_midnight_pulse","actor":0,"cast":925,"owner":13353205,"point":[11545.787,17136.676],"radius":600,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":9000,"from":893200,"remaining":9000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:601}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enigma_midnight_pulse','casts',{"at":893200,"views":[[893199,0,0,0],[893200,1,1,1],[893959,1,1,1],[893960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="enigma_midnight_pulse" && r.cast===925 && r.actor===0);
   const expected={"key":"enigma_midnight_pulse","item":false,"actor":0,"point":[11786,16883],"aim":null,"origin":[11791,16882],"at":893200,"cast":925,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11792,16882]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['enigma_midnight_pulse','hits',{"at":965700,"views":[[965699,0,0,0],[965700,1,1,1],[966059,1,1,1],[966060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="enigma_midnight_pulse" && r.at===965700 && r.actor===0 && r.target===5);
   const expected={"key":"enigma_midnight_pulse","actor":0,"at":965700,"target":5,"point":[11639,21155],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11640,21155]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
