// Test APK only. Drive the installed player in the visible Android WebView.
// Keep each cost separate. The reader computes one percentile per trial.
(() => {
  'use strict';
  let pending = false, result = null;
  const settled = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  function check(condition, error) {
    if (!condition) throw Error(error);
  }
  function center(at, scale, x, y) {
    stop();
    seek(at);
    setZoom(scale);
    const [a,b] = pos(x,y);
    manualCamera = true;
    follow = false;
    panX = .5 - a / 100 * scale;
    panY = .5 - b / 100 * scale;
    renderMap();
    check(zoom === scale && view === 'all' && Math.abs(seekTime - at) < .000001, 'camera or time');
  }
  async function run({id, at, scale, x, y, all}) {
    check(String(data.id) === id && document.querySelectorAll('#roster button').length === 10, 'replay identity');
    check(battle.enhanced && at >= 0 && at + 6 <= endTime(), 'playback window');
    setView('all');
    const groups = Object.keys(BattleIndex.groupKeys);
    if (all) {
      for (const key of groups) BattleIndex.select(battle.p,key,'all');
      battle.p.layers.attacks = true;
      check(groups.length === 4 && groups.every(k => battle.p[k] && battle.p[k+'Mode'] === 'all'), 'layers');
    }
    center(at,scale,x,y);
    await settled();
    const original = seek, costs = [];
    seek = (...args) => {
      const t = performance.now();
      original(...args);
      void document.body.offsetWidth;
      costs.push(+(performance.now() - t).toFixed(4));
    };
    const began = performance.now();
    try {
      play();
      await new Promise(resolve => setTimeout(resolve,6000));
    } finally {
      stop();
      seek = original;
    }
    const elapsedMs = performance.now() - began;
    check(seekTime > at && costs.length > 0 && zoom === scale, 'no playback');
    seek(at);
    await settled();
    return {costs, elapsedMs};
  }
  async function scan({at, scale, pass}) {
    const range = document.getElementById('seek'), lo = +range.min, hi = +range.max;
    check(typeof range.oninput === 'function' && hi > lo && zoom === scale, 'range');
    const costs = [];
    for (let i = 0; i < 100; i++) {
      // One forward / reverse drag and one batch of arbitrary jumps.
      const progress = pass === 1 ? (i < 50 ? i : 99 - i) / 49 : (i * .38196601125) % 1;
      const t = performance.now();
      range.value = lo + progress * (hi - lo);
      const target = +range.value;
      range.dispatchEvent(new Event('input',{bubbles:true}));
      void document.body.offsetWidth;
      costs.push(+(performance.now() - t).toFixed(4));
      check(Math.abs(seekTime - target) < .000001 && zoom === scale, 'dropped seek ' + i);
      if (i % 10 === 9) await settled();
    }
    seek(at);
    await settled();
    return costs;
  }
  window.cameraProbe = {
    start(config) {
      if (pending) return false;
      pending = true;
      result = null;
      (config.pass ? scan : run)(config)
        .then(value => { result = value; },err => { result = {error: String(err)}; })
        .finally(() => { pending = false; });
      return true;
    },
    read() { return pending ? null : result; }
  };
  return true;
})()
