// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679765':[
  ['beastmaster_boar_poison','badges',{"at":735700,"views":[[735699,0,0,0],[735700,1,0,0],[738699,1,0,0],[738700,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_beastmaster_boar_poison_effect");
   const status=statuses[5].find(s=>s.skill==="beastmaster_boar_poison" && s.kind==="modifier_beastmaster_boar_poison_effect" && s.from===735.7);
   assert.ok(status);
   const interval={"from":735.7,"end":738.7,"target":5,"expectedEnd":738.7,"kind":"modifier_beastmaster_boar_poison_effect","skill":"beastmaster_boar_poison","mask":15,"flags":0,"removed":738.7};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_beastmaster_boar_poison_effect","skill":"beastmaster_boar_poison","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['beastmaster_hawk_dive','badges',{"at":990367,"views":[[990366,0,0,0],[990367,1,0,0],[990966,1,0,0],[990967,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_rooted");
   const status=statuses[5].find(s=>s.skill==="beastmaster_hawk_dive" && s.kind==="modifier_rooted" && s.from===990.367);
   assert.ok(status);
   const interval={"from":990.367,"end":990.967,"target":5,"expectedEnd":990.967,"kind":"modifier_rooted","skill":"beastmaster_hawk_dive","mask":15,"flags":2,"removed":990.967};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_rooted","skill":"beastmaster_hawk_dive","rank":3,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['beastmaster_inner_beast','badges',{"at":93200,"views":[[93199,0,0,0],[93200,1,1,1],[168966,0,0,0],[168967,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_beastmaster_inner_beast");
   const status=statuses[0].find(s=>s.skill==="beastmaster_inner_beast" && s.kind==="modifier_beastmaster_inner_beast" && s.from===93.2 && s.auraSerial===2919);
   assert.ok(status);
   const interval={"from":93.2,"end":168.967,"target":0,"expectedEnd":93.7,"kind":"modifier_beastmaster_inner_beast","skill":"beastmaster_inner_beast","mask":15,"flags":8,"removed":168.967,"auraSerial":2919};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_beastmaster_inner_beast","skill":"beastmaster_inner_beast","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['beastmaster_inner_beast','innates',{"at":93200,"views":[[93199,1,1,0],[93200,1,1,0],[168999,0,0,0],[169000,0,0,0]],"slot":0},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(0,ms/1000,side).filter(r=>r.key==="beastmaster_inner_beast");
   const expected={"key":"beastmaster_inner_beast"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":267,"at":0,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['beastmaster_primal_roar','badges',{"at":566367,"views":[[566366,0,0,0],[566367,1,1,1],[568366,1,1,1],[568367,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_beastmaster_primal_roar_speed");
   const status=statuses[0].find(s=>s.skill==="beastmaster_primal_roar" && s.kind==="modifier_beastmaster_primal_roar_speed" && s.from===566.367);
   assert.ok(status);
   const interval={"from":566.367,"end":568.367,"target":0,"expectedEnd":568.367,"kind":"modifier_beastmaster_primal_roar_speed","skill":"beastmaster_primal_roar","mask":15,"flags":0,"removed":568.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_beastmaster_primal_roar_speed","skill":"beastmaster_primal_roar","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['beastmaster_summon_raptor','areas',{"at":733000,"views":[[732999,0,0,0],[733000,1,1,0],[736066,1,1,0],[736067,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="beastmaster_summon_raptor" && r.cast===766 && r.owner===8259764);
   const expected={"key":"beastmaster_summon_raptor","actor":0,"cast":766,"owner":8259764,"point":[18087.188,22998.719],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_beastmaster_hawk","axis":null,"phase":0,"normal":25000,"from":733000};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['beastmaster_summon_razorback','areas',{"at":3267,"views":[[3266,0,0,0],[3267,1,1,1],[10332,1,1,0],[10333,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="beastmaster_summon_razorback" && r.cast===1 && r.owner===2770962);
   const expected={"key":"beastmaster_summon_razorback","actor":0,"cast":1,"owner":2770962,"point":[14493.625,20911.281],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":null,"axis":null,"phase":0,"normal":60000,"from":3267};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['beastmaster_summon_thunderhide','areas',{"at":851267,"views":[[851266,0,0,0],[851267,1,1,0],[900932,1,1,0],[900933,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="beastmaster_summon_thunderhide" && r.cast===941 && r.owner===13109958);
   const expected={"key":"beastmaster_summon_thunderhide","actor":0,"cast":941,"owner":13109958,"point":[12435.844,21065.938],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_beastmaster_thunderhide","axis":null,"phase":0,"normal":-1000,"from":851267};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['beastmaster_thunderhide_drum','badges',{"at":2020467,"views":[[2020466,0,0,0],[2020467,1,0,0],[2036466,0,0,0],[2036467,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_beastmaster_thunderhide_drum_aura");
   const status=statuses[0].find(s=>s.skill==="beastmaster_thunderhide_drum" && s.kind==="modifier_beastmaster_thunderhide_drum_aura" && s.from===2020.467);
   assert.ok(status);
   const interval={"from":2020.467,"end":2036.467,"target":0,"expectedEnd":2036.467,"kind":"modifier_beastmaster_thunderhide_drum_aura","skill":"beastmaster_thunderhide_drum","mask":15,"flags":8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_beastmaster_thunderhide_drum_aura","skill":"beastmaster_thunderhide_drum","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['beastmaster_wild_axes','badges',{"at":734967,"views":[[734966,0,0,0],[734967,1,1,1],[747966,1,1,1],[747967,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_beastmaster_axe_stack_counter");
   const status=statuses[5].find(s=>s.skill==="beastmaster_wild_axes" && s.kind==="modifier_beastmaster_axe_stack_counter" && s.from===734.967);
   assert.ok(status);
   const interval={"from":734.967,"end":747.967,"target":5,"expectedEnd":747.967,"kind":"modifier_beastmaster_axe_stack_counter","skill":"beastmaster_wild_axes","mask":15,"flags":0,"removed":748.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_beastmaster_axe_stack_counter","skill":"beastmaster_wild_axes","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['beastmaster_primal_roar','casts',{"at":566367,"views":[[566366,0,0,0],[566367,1,1,1],[567126,1,1,1],[567127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="beastmaster_primal_roar" && r.cast===545 && r.actor===0);
   const expected={"key":"beastmaster_primal_roar","item":false,"actor":0,"point":[9154,20241],"aim":[9468,20384],"origin":[9154,20241],"at":566367,"cast":545,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9155,20241]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['beastmaster_primal_roar','hits',{"at":566367,"views":[[566366,0,0,0],[566367,1,1,1],[566726,1,1,1],[566727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="beastmaster_primal_roar" && r.at===566367 && r.actor===0 && r.target===8);
   const expected={"key":"beastmaster_primal_roar","actor":0,"at":566367,"target":8,"point":[9468,20384],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9469,20384]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['beastmaster_summon_raptor','casts',{"at":732200,"views":[[732199,0,0,0],[732200,1,1,0],[732959,1,1,0],[732960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="beastmaster_summon_raptor" && r.cast===766 && r.actor===0);
   const expected={"key":"beastmaster_summon_raptor","item":false,"actor":0,"point":[17946,23413],"aim":null,"origin":[17946,23413],"at":732200,"cast":766,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17947,23413]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['beastmaster_summon_razorback','casts',{"at":1733,"views":[[1732,0,0,0],[1733,1,1,1],[2492,1,1,1],[2493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="beastmaster_summon_razorback" && r.cast===1 && r.actor===0);
   const expected={"key":"beastmaster_summon_razorback","item":false,"actor":0,"point":[14952,20914],"aim":null,"origin":[14952,20914],"at":1733,"cast":1,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[14953,20914]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['beastmaster_summon_thunderhide','casts',{"at":851267,"views":[[851266,0,0,0],[851267,1,1,0],[852026,1,1,0],[852027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="beastmaster_summon_thunderhide" && r.cast===941 && r.actor===0);
   const expected={"key":"beastmaster_summon_thunderhide","item":false,"actor":0,"point":[12379,20976],"aim":null,"origin":[12379,20976],"at":851267,"cast":941,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[12380,20976]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
