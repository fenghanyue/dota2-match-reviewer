// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166909968':[
  ['meepo_divided_we_stand','casts',{"at":2336733,"views":[[2336732,0,0,0],[2336733,1,0,0],[2337492,1,0,0],[2337493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="meepo_divided_we_stand" && r.cast===2669 && r.actor===-1);
   const expected={"key":"meepo_divided_we_stand","item":false,"actor":-1,"point":[16695,16592],"aim":[16377,16377],"origin":[16695,16592],"at":2336733,"cast":2669,"toggle":0,"stat":-1,"charges":-1,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16696,16592]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['meepo_divided_we_stand','hits',{"at":650367,"views":[[650366,0,0,0],[650367,1,1,1],[650726,1,1,1],[650727,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="meepo_divided_we_stand" && r.at===650367 && r.actor===7 && r.target===7);
   const expected={"key":"meepo_divided_we_stand","actor":7,"at":650367,"target":7,"point":[18900,16681],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[18901,16681]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['meepo_earthbind','badges',{"at":711633,"views":[[711632,0,0,0],[711633,1,1,1],[713632,1,0,1],[713633,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_meepo_earthbind");
   const status=statuses[0].find(s=>s.skill==="meepo_earthbind" && s.kind==="modifier_meepo_earthbind" && s.from===711.633);
   assert.ok(status);
   const interval={"from":711.633,"end":713.633,"target":0,"expectedEnd":713.633,"kind":"modifier_meepo_earthbind","skill":"meepo_earthbind","mask":15,"flags":2,"removed":713.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_meepo_earthbind","skill":"meepo_earthbind","rank":3,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['meepo_earthbind','casts',{"at":214400,"views":[[214399,0,0,0],[214400,1,0,0],[215159,1,0,0],[215160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="meepo_earthbind" && r.cast===106 && r.actor===-1);
   const expected={"key":"meepo_earthbind","item":false,"actor":-1,"point":[15727,15988],"aim":null,"origin":[15727,15988],"at":214400,"cast":106,"toggle":0,"stat":-1,"charges":-1,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15728,15988]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['meepo_fling_release','badges',{"at":2422567,"views":[[2422566,0,0,0],[2422567,1,1,0],[2425566,1,1,0],[2425567,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_meepo_fling_slow");
   const status=statuses[0].find(s=>s.skill==="meepo_fling_release" && s.kind==="modifier_meepo_fling_slow" && s.from===2422.567);
   assert.ok(status);
   const interval={"from":2422.567,"end":2425.567,"target":0,"expectedEnd":2425.567,"kind":"modifier_meepo_fling_slow","skill":"meepo_fling_release","mask":15,"flags":0,"removed":2425.567};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_meepo_fling_slow","skill":"meepo_fling_release","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['meepo_fling_release','casts',{"at":2422400,"views":[[2422399,0,0,0],[2422400,1,1,1],[2423159,1,1,1],[2423160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="meepo_fling_release" && r.cast===2781 && r.actor===7);
   const expected={"key":"meepo_fling_release","item":false,"actor":7,"point":[15780,15321],"aim":null,"origin":[15780,15321],"at":2422400,"cast":2781,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[15781,15321]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['meepo_geomancy','badges',{"at":1578533,"views":[[1578532,0,0,0],[1578533,1,1,1],[1578534,1,1,1],[1578599,1,1,1],[1578600,1,1,1],[1578601,1,1,1],[1578932,1,1,1],[1578933,1,1,1],[1578934,1,1,1],[1579199,1,1,1],[1579200,0,0,0],[1579201,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_meepo_geostrike_debuff");
   // Two simultaneous applications precede two distinct refreshes and removal.
   const sequence = Array.from(statuses[0]).filter(s => s.skill === 'meepo_geomancy' &&
     s.kind === 'modifier_meepo_geostrike_debuff' && s.from >= 1578.533 && s.from < 1579.2);
   const interval={"from":1578.533,"end":1578.533,"target":0,"expectedEnd":1580.533,"kind":"modifier_meepo_geostrike_debuff","skill":"meepo_geomancy","mask":15,"flags":0};
   const verifySequence = rows => {
    assert.deepEqual(rows.map(s => [s.actor, s.from, s.end, s.expectedEnd, Object.hasOwn(s, 'removed')]), [
     ['meepo', 1578.533, 1578.533, 1580.533, false],
     ['meepo', 1578.533, 1578.600, 1580.533, false],
     ['meepo', 1578.600, 1578.933, 1580.600, false],
     ['meepo', 1578.933, 1579.200, 1580.933, true]
    ]);
    assert.deepEqual(fields(rows[0], interval), interval);
    assert.deepEqual(fields(rows[1], interval), {...interval, end:1578.600});
    assert.equal(rows[3].removed, 1579.200);
   };
   verifySequence(sequence);
   const [discarded, applied, first, last] = sequence;
   assert.throws(() => verifySequence([applied, first, last]), assert.AssertionError);
   assert.throws(() => verifySequence([discarded, first, applied, last]), assert.AssertionError);
   assert.throws(() => verifySequence([discarded, applied, first, {...last, removed:1579.201}]), assert.AssertionError);
   const expected={"key":"modifier_meepo_geostrike_debuff","skill":"meepo_geomancy","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['meepo_petrify','badges',{"at":2289333,"views":[[2289332,0,0,0],[2289333,1,0,1],[2293332,1,0,1],[2293333,0,0,0]],"slot":7},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(7)||[]).filter(r=>r.key==="modifier_meepo_petrify");
   const status=statuses[7].find(s=>s.skill==="meepo_petrify" && s.kind==="modifier_meepo_petrify" && s.from===2289.333);
   assert.ok(status);
   const interval={"from":2289.333,"end":2293.333,"target":7,"expectedEnd":2293.333,"kind":"modifier_meepo_petrify","skill":"meepo_petrify","mask":10,"flags":2,"removed":2293.333};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_meepo_petrify","skill":"meepo_petrify","rank":3,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['meepo_petrify','casts',{"at":2289333,"views":[[2289332,0,0,0],[2289333,1,0,1],[2290092,1,0,1],[2290093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="meepo_petrify" && r.cast===2620 && r.actor===7);
   const expected={"key":"meepo_petrify","item":false,"actor":7,"point":[17497,16324],"aim":null,"origin":[17497,16324],"at":2289333,"cast":2620,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[17498,16324]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['meepo_poof','casts',{"at":41000,"views":[[40999,0,0,0],[41000,1,1,1],[41759,1,1,1],[41760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="meepo_poof" && r.cast===4 && r.actor===7);
   const expected={"key":"meepo_poof","item":false,"actor":7,"point":[16217,16395],"aim":null,"origin":[16217,16395],"at":41000,"cast":4,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16218,16395]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['meepo_ransack','hits',{"at":400600,"views":[[400599,0,0,0],[400600,1,1,1],[400959,1,1,1],[400960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="meepo_ransack" && r.at===400600 && r.actor===7 && r.target===4);
   const expected={"key":"meepo_ransack","actor":7,"at":400600,"target":4,"point":[15734,15801],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15735,15801]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9167099869':[
  ['meepo_divided_we_stand','flights',{"at":1283350,"views":[[1283066,0,0,0],[1283067,1,0,0],[1283350,1,0,0],[1283632,1,0,0],[1283633,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="meepo_divided_we_stand" && r.cast===1562 && r.handle===1073750621);
   const expected={"key":"meepo_divided_we_stand","actor":-1,"target":-1,"attack":false,"head":[20422.350746268658,16303.358208955224],"tail":[20262.38345864662,16222.24060150376],"cast":1562,"handle":1073750621,"from":1283067,"targetHandle":11750367};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073750622}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9168299964':[
  ['meepo_poof','hits',{"at":391033,"views":[[391032,0,0,0],[391033,1,1,0],[391392,1,1,0],[391393,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="meepo_poof" && r.at===391033 && r.actor===1 && r.target===8);
   const expected={"key":"meepo_poof","actor":1,"at":391033,"target":8,"point":[15523,16040],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15524,16040]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
