// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['skywrath_mage_ancient_seal','badges',{"at":1374567,"views":[[1374566,0,0,0],[1374567,1,1,1],[1380566,1,0,1],[1380567,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_skywrath_mage_ancient_seal");
   const status=statuses[5].find(s=>s.skill==="skywrath_mage_ancient_seal" && s.kind==="modifier_skywrath_mage_ancient_seal" && s.from===1374.567);
   assert.ok(status);
   const interval={"from":1374.567,"end":1380.567,"target":5,"expectedEnd":1380.567,"kind":"modifier_skywrath_mage_ancient_seal","skill":"skywrath_mage_ancient_seal","mask":15,"flags":4,"removed":1380.567};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_skywrath_mage_ancient_seal","skill":"skywrath_mage_ancient_seal","rank":2,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skywrath_mage_arcane_bolt','badges',{"at":1592867,"views":[[1592866,0,0,0],[1592867,1,1,1],[1592899,1,1,1],[1592900,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_skywrath_mage_arcane_bolt_lifesteal");
   const status=statuses[5].find(s=>s.skill==="skywrath_mage_arcane_bolt" && s.kind==="modifier_skywrath_mage_arcane_bolt_lifesteal" && s.from===1592.867);
   assert.ok(status);
   const interval={"from":1592.867,"end":1592.9,"target":5,"expectedEnd":null,"kind":"modifier_skywrath_mage_arcane_bolt_lifesteal","skill":"skywrath_mage_arcane_bolt","mask":15,"flags":0,"removed":1592.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_skywrath_mage_arcane_bolt_lifesteal","skill":"skywrath_mage_arcane_bolt","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skywrath_mage_arcane_bolt','flights',{"at":150150,"views":[[149466,0,0,0],[149467,1,0,0],[150150,1,0,0],[150832,1,0,0],[150833,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="skywrath_mage_arcane_bolt" && r.cast===55 && r.handle===1073742754);
   const expected={"key":"skywrath_mage_arcane_bolt","actor":4,"target":9,"attack":false,"head":[22779.10447761194,11618.179104477613],"tail":[22852.157894736843,11565.578947368422],"cast":55,"handle":1073742754,"from":149467,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073742755}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skywrath_mage_concussive_shot','badges',{"at":1296600,"views":[[1296599,0,0,0],[1296600,1,1,1],[1298432,1,1,1],[1298433,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_skywrath_mage_concussive_shot_slow");
   const status=statuses[5].find(s=>s.skill==="skywrath_mage_concussive_shot" && s.kind==="modifier_skywrath_mage_concussive_shot_slow" && s.from===1296.6);
   assert.ok(status);
   const interval={"from":1296.6,"end":1298.433,"target":5,"expectedEnd":1300.6,"kind":"modifier_skywrath_mage_concussive_shot_slow","skill":"skywrath_mage_concussive_shot","mask":15,"flags":0,"removed":1298.433};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_skywrath_mage_concussive_shot_slow","skill":"skywrath_mage_concussive_shot","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skywrath_mage_concussive_shot','flights',{"at":50350,"views":[[49599,0,0,0],[49600,1,0,0],[50350,1,0,0],[51099,1,0,0],[51100,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="skywrath_mage_concussive_shot" && r.cast===14 && r.handle===1073741992);
   const expected={"key":"skywrath_mage_concussive_shot","actor":4,"target":9,"attack":false,"head":[22653.42105263158,11959.285714285714],"tail":[22719.47014925373,11831.231343283582],"cast":14,"handle":1073741992,"from":49600,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741993}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skywrath_mage_mystic_flare','areas',{"at":624200,"views":[[624199,0,0,0],[624200,1,1,1],[626199,1,1,1],[626200,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="skywrath_mage_mystic_flare" && r.cast===426 && r.owner===8062637);
   const expected={"key":"skywrath_mage_mystic_flare","actor":4,"cast":426,"owner":8062637,"point":[20742.281,10195.031],"radius":170,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":2000,"from":624200};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:171}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skywrath_mage_shield_of_the_scion','badges',{"at":51067,"views":[[51066,0,0,0],[51067,1,1,1],[76066,1,1,1],[76067,0,0,0]],"slot":4},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(4)||[]).filter(r=>r.key==="modifier_skywrath_mage_shard_bonus_counter");
   const status=statuses[4].find(s=>s.skill==="skywrath_mage_shield_of_the_scion" && s.kind==="modifier_skywrath_mage_shard_bonus_counter" && s.from===51.067);
   assert.ok(status);
   const interval={"from":51.067,"end":76.067,"target":4,"expectedEnd":null,"kind":"modifier_skywrath_mage_shard_bonus_counter","skill":"skywrath_mage_shield_of_the_scion","mask":15,"flags":0,"removed":76.067};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_skywrath_mage_shard_bonus_counter","skill":"skywrath_mage_shield_of_the_scion","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skywrath_mage_shield_of_the_scion','innates',{"at":51067,"views":[[51066,1,1,0],[51067,1,1,0],[76066,1,1,0],[76067,1,1,0]],"slot":4},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(4,ms/1000,side).filter(r=>r.key==="skywrath_mage_shield_of_the_scion");
   const expected={"key":"skywrath_mage_shield_of_the_scion"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":5314,"at":51.067,"count":1};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skywrath_mage_arcane_bolt','casts',{"at":149467,"views":[[149466,0,0,0],[149467,1,1,1],[150226,1,1,1],[150227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="skywrath_mage_arcane_bolt" && r.cast===55 && r.actor===4);
   const expected={"key":"skywrath_mage_arcane_bolt","item":false,"actor":4,"point":[23028,11386],"aim":[22564,11972],"origin":[23028,11386],"at":149467,"cast":55,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[23029,11386]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skywrath_mage_arcane_bolt','hits',{"at":150600,"views":[[150599,0,0,0],[150600,1,1,0],[150959,1,1,0],[150960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="skywrath_mage_arcane_bolt" && r.at===150600 && r.actor===4 && r.target===9);
   const expected={"key":"skywrath_mage_arcane_bolt","actor":4,"at":150600,"target":9,"point":[22497,11776],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22498,11776]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skywrath_mage_concussive_shot','casts',{"at":49633,"views":[[49632,0,0,0],[49633,1,1,1],[50392,1,1,1],[50393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="skywrath_mage_concussive_shot" && r.cast===14 && r.actor===4);
   const expected={"key":"skywrath_mage_concussive_shot","item":false,"actor":4,"point":[22912.82089552239,11422.716417910447],"aim":[22579,12157],"origin":[22917,11421],"at":49633,"cast":14,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22918,11421]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skywrath_mage_concussive_shot','hits',{"at":51067,"views":[[51066,0,0,0],[51067,1,1,1],[51426,1,1,1],[51427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="skywrath_mage_concussive_shot" && r.at===51067 && r.actor===4 && r.target===9);
   const expected={"key":"skywrath_mage_concussive_shot","actor":4,"at":51067,"target":9,"point":[22463,12499],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22464,12499]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skywrath_mage_mystic_flare','casts',{"at":624200,"views":[[624199,0,0,0],[624200,1,1,1],[624959,1,1,1],[624960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="skywrath_mage_mystic_flare" && r.cast===426 && r.actor===4);
   const expected={"key":"skywrath_mage_mystic_flare","item":false,"actor":4,"point":[20558,10028],"aim":null,"origin":[20558,10028],"at":624200,"cast":426,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20559,10028]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['skywrath_mage_mystic_flare','hits',{"at":624300,"views":[[624299,0,0,0],[624300,1,1,1],[624659,1,1,1],[624660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="skywrath_mage_mystic_flare" && r.at===624300 && r.actor===4 && r.target===7);
   const expected={"key":"skywrath_mage_mystic_flare","actor":4,"at":624300,"target":7,"point":[20829,10257],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[20830,10257]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
