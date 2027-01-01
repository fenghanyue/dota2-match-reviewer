'use strict';
const assert = require('node:assert/strict');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const {checks, timer, ice} = require('./fifth-level.cjs');
const hero = 'winter_wyvern', burn = hero + '_arctic_burn', blast = hero + '_splinter_blast';
const kind = 'modifier_' + burn + '_flight';
const d = fixture(['axe','lion','chen','lina',hero,'meepo'], [burn,kind]);
d.teams = [2,2,2,2,2,3];
d.id = '9166189909';
d.duration = 800;
const c = [764133,0,4,-1,5,11716034,8078787,0,29682,5,0,8,8,10666,21418,29682,0,0,0,764133];
d.battle.casts.push(c);
d.events.push([29682,764.133,'modifier_add',hero,hero,kind,0,10.5,null,burn,5,null]);
const {at,run} = load(structuredClone(d));
run('BattleIndex.select(battle.p,"skill","all")');
const record = checks(d,at);
record.cast(691,c,burn);
let n = 0;
function reject(fn) {
  assert.throws(fn, assert.AssertionError);
  ++n;
}
reject(() => record.cast(691,c,burn));
reject(() => record.finish());  // one record cannot fill the complete match
for (const column of [0,2,4,5,6,7,8,9,10]) {
  const copy = c.slice();
  copy[column]++;
  reject(() => checks(d,at).cast(691,copy,burn));
}
const wrong = structuredClone(d);
wrong.events[0][7] = 8;
reject(() => checks(wrong,at).cast(691,c,burn));

const row = {actor:4,cast:691,start:764133,type:'timed'};
const mark = {key:burn,label:'飞行',target:4,from:764133,caption:true,remaining:10500};
const frame = {casts:[], toggles:[], skillTimers:new Map([[1,mark]]), flights:[], iceRings:[]};
timer(frame,row,764133,true);
reject(() => timer(frame,row,764133,false));
reject(() => timer(frame,row,764134,true));
reject(() => timer({...frame, skillTimers:new Map()},row,764133,true));
reject(() => timer({...frame, skillTimers:new Map([[1,mark],[2,mark]])},row,764133,true));
const caption = {actor:4,key:burn,cast:691};
for (const slot of ['casts','toggles']) reject(() => timer({...frame,[slot]:[caption]},row,764133,true));

const ball = {actor:2,cast:2190,serial:1073754983,target:10962363,server:1789000};
const launch = [1789000,1789800,0,2,4,1,2190,2229613,10962363,1073754983,12311,15869];
const icon = {key:blast,actor:2,cast:2190,handle:ball.serial,from:ball.server,
  target:4,targetHandle:0,shard:false,origin:[12311,15869]};
const shot = (flights, visible = true) => ice({...frame,flights},ball,launch,null,visible);
shot([icon]);
reject(() => shot([]));
reject(() => shot([icon],false));
reject(() => shot([icon, icon]));
for (const edit of [{handle:8},{shard:true},{target:1},{from:1788999},{origin:[12310,15869]}]) {
  reject(() => shot([{...icon,...edit}]));
}
const burst = {actor:2,cast:2722,serial:1073757977};
const split = [2169600,2169667,0,2,-1,1,2722,0,1067122,1073757979,8363,15744];
const ring = {actor:2,cast:2722,key:blast,handle:burst.serial,radius:675,point:[8363,15744]};
const area = (rings,visible=true) => ice({...frame,iceRings:rings},burst,{17:675},split,visible);
area([ring]);
reject(() => area([]));
reject(() => area([ring],false));
reject(() => area([{...ring,radius:500}]));
reject(() => area([{...ring,point:[8479,15691]}]));
assert.equal(n,30);
console.log('PASS Edda rank-five transition, visibility, immediate and delayed split,',n,'mutations');
