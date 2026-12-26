const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const replay = fs.readFileSync(path.join(__dirname, '../web/replay.js'), 'utf8');
let scope = vm.createContext({Replay:{
 get:()=>new Promise(()=>{}),
 visible:(row,side)=>side==='rad'&&row?.[7]===5,
 frameIndex:(entries,t)=>Math.max(0,entries.findLastIndex(e=>e[1]<=t))
}});
vm.runInContext(replay,scope);
const run = code => vm.runInContext(code,scope);
run(`data={teams:[2,3]};view='rad';seekTime=5;
frames=[[145,4.833]];idx=0;
respawns=[[[142,4.733,0,25],[161,5.333,0,24],[167,5.533,0,0]],
[[151,5.033,1,33],[167,5.533,1,0,"buyback"]]];
const dead=[0,0,0], alive=[0,0,100];
`);
assert.equal(run('respawnLabel(0,dead)'), '复活剩余 25 秒');
assert.equal(run('respawnLabel(0,dead,true)'), '25');
assert.equal(run('respawnLabel(1,dead)'), '', 'hidden enemy: no HP-derived death');
assert.equal(run('seekTime=5.2;respawnLabel(1,dead)'), '复活剩余 33 秒', 'public enemy countdown');
assert.equal(run('seekTime=5.34;respawnLabel(0,dead)'), '复活剩余 24 秒', 'uses next recorded integer');
assert.equal(run('seekTime=5.533;respawnLabel(0,dead)'), '', 'natural clear does not wait for next hero row');
assert.equal(run('respawnLabel(1,dead)'), '', 'buyback clears independent of vision');
assert.equal(run('seekTime=5.2;respawnLabel(1,dead)'), '复活剩余 33 秒', 'rewind restores recorded state');
assert.equal(run('respawns=[];seekTime=5;respawnLabel(0,dead)'), '阵亡', 'older replay never invents timing');
assert.equal(run('respawnLabel(0,alive)'), '');
run('frames=[[100,5],[101,5],[102,5]];respawns=[[[100,5,0,26],[101,5,0,25],[102,5,0,0]]]');
assert.equal(run('idx=1;respawnLabel(0,dead,true)'),'25','do not show later buyback during pause');
assert.equal(run('idx=0;respawnLabel(0,dead,true)'),'26','pause steps preserve tick order');
console.log('Public countdown, seek, natural/buyback clear and fog-safe legacy fallback passed.');
