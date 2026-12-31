// Exercise fixed zoom order, both timeline directions and blocking probes
// without an emulator. The on-device test uses the installed WebView.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync(path.join(__dirname, 'sweep.js'), 'utf8');

function sandbox() {
  const times = [], selected = new Set();
  let clock = 0;
  const range = {
    min: -20, max: 2100,
    oninput() { times.push(+this.value); ctx.seek(+this.value); },
    dispatchEvent(event) { assert.equal(event.type, 'input'); this.oninput(); }
  };
  const ctx = vm.createContext({
    data: {id: '9165034472'}, Event,
    document: {
      body: {offsetWidth: 360}, getElementById(id) { assert.equal(id, 'seek'); return range; },
      querySelectorAll() { return {length: 10}; }
    },
    seekTime: 0, zoom: 1, view: 'rad', manualCamera: false, follow: true, panX: 0, panY: 0,
    stop() {}, endTime: () => range.max, renderMap() {}, pos: (x,y) => [x/100,y/100],
    setView(v) { ctx.view = v; }, setZoom(z) { ctx.zoom = z; },
    play() { for (let i=1;i<=90;i++) ctx.seek(ctx.seekTime + 1/15); },
    seek(n) { clock += 4; ctx.seekTime = n; }, performance: {now: () => clock},
    requestAnimationFrame: callback => callback(),
    setTimeout(fn,ms) { assert.equal(ms, 6000); clock += ms; fn(); },
    battle: {enhanced: true, p: {layers: {}}},
    BattleIndex: {
      groupKeys: {global: 1, skill: 1, item: 1, state: 1},
      select(p,key,mode) { p[key] = true; p[key+'Mode'] = mode; selected.add(key); }
    }
  });
  ctx.window = ctx;
  assert.equal(vm.runInContext(source, ctx), true);
  return {ctx, times, selected, range};
}

async function test() {
  const {ctx,times,selected,range} = sandbox();
  const config = {id: ctx.data.id, at: 1843.7, x: 14282, y: 18125, scale: 2, all: false};
  const run = async changes => {
    const input = {...config, ...changes};
    assert.equal(ctx.cameraProbe.start(input), true);
    assert.equal(ctx.cameraProbe.start(input), false);
    await new Promise(resolve => setImmediate(resolve));
    const row = ctx.cameraProbe.read();
    assert.ok(row);
    return row;
  };
  const seek = ctx.seek;
  for (const all of [false, true]) {
    for (const scale of [2, 4, 8]) {
      const r = await run({all,scale});
      assert.ok(r.costs.length === 90 && r.costs.every(v => v === 4));
      assert.equal(ctx.seek,seek);
      assert.equal(ctx.seekTime,config.at);
      assert.equal(ctx.zoom,scale);
      assert.equal(selected.size, all ? 4 : 0);
    }
  }
  for (const pass of [1,2]) {
    const r = await run({all:true, scale:8, pass});
    assert.equal(r.length,100);
    assert.ok(r.every(v=>v===4));
    assert.equal(ctx.seekTime,config.at);
  }
  assert.deepEqual([times[0], times[49], times[99]], [range.min,range.max,range.min]);
  assert.equal(times.length,200);
  assert.equal(new Set(times.slice(100)).size,100);
  assert.match((await run({id: 'bad'})).error, /identity/);
  assert.match((await run({at: range.max})).error, /window/);
  range.oninput = () => {};
  assert.match((await run({scale: 8, pass: 1})).error, /dropped seek/);
  ctx.play = () => {};
  assert.match((await run({})).error, /no playback/);
  assert.equal(ctx.seek,seek);
  console.log('PASS camera scale, both filters, timeline, counters and rejected probes');
}
test().catch(error=>{console.error(error);process.exitCode=1;});
