'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict'),
  crypto = require('node:crypto');
const [mode, checkout, app, input, target] = process.argv.slice(2);
const id = '9168709901';
const {page, schedule} = require(app + '/scripts/compare-player.cjs');
const hash = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const out = path.join(target, mode + '-' + id + '.json');
async function inspect() {
  const script = await page(checkout, fs.readFileSync(checkout + '/web/assets/catalog.json', 'utf8'), false);
  const text = fs.readFileSync(input, 'utf8');
  const {data, battle, state} = script.load(text);
  const positions = schedule(data);
  if (id === '9168709901') {
    assert.equal(positions.length, 356);
    assert.deepEqual(positions[318], [901.948, 1]);
  }
  const groups = ['skill', 'item', 'state', 'global'];
  const sides = ['all', 'rad', 'dire'];
  const zooms = [1, 2, 4, 8];
  const rows = [],
    structures = [],
    capturePins = mode === 'old' || mode === 'repaired';
  for (const mode of ['default', 'all']) {
    if (mode === 'all') script.all();
    for (const side of sides)
      for (const group of groups) script.menu(group, side, mode === 'default' ? 0 : data.duration);
    const test = (ms, actor, scale, side) => {
      const time = ms / 1000;
      const scene = battle.at(time, side);
      const details = [...scene.badges].map(([key, marks]) => [key, marks.map((m) => ({...m}))]);
      const source = state.statuses[8]
        .filter((s) => s.kind === 'modifier_stunned' && s.serial === 59429)
        .map((s) => ({
          from: s.from,
          end: s.end,
          target: s.target,
          actor: s.actor,
          kind: s.kind,
          skill: s.skill,
          mask: s.mask,
          serial: s.serial,
          visible: battle.stateAllowed(s, side, ms),
          known: battle.sourceKnown(s, side, ms)
        }));
      const row = {mode, ms, actor, scale, side, source, details};
      let frame;
      try {
        frame = script.paint(time, actor, side, scale);
      } catch (e) {
        row.error = e.name + ': ' + e.message;
        row.stack = e.stack.split('\n').slice(1, 7);
      }
      if (frame) {
        row.sha256 = hash(JSON.stringify(frame));
        if (capturePins) {
          const {pins, ...rest} = frame;
          structures.push({
            row: rows.length,
            sha256: row.sha256,
            body: hash(JSON.stringify(rest)),
            pins: pins.map((pin) => [Number(pin[1]), hash(JSON.stringify(pin))])
          });
        }
        row.labels = frame.pins
          .filter((x) => JSON.stringify(x).includes('眩晕'))
          .map((x) => JSON.stringify(x).slice(-750));
      }
      rows.push(row);
    };
    const times = [
      901948, 899866, 899867, 900000, 901947, 901948, 901949, 902168, 902366, 902367, 902368, 901948
    ];
    for (const ms of times)
      for (const scale of zooms) for (const side of sides) test(ms, scale === 1 ? 1 : 8, scale, side);
  }
  if (structures.length)
    fs.writeFileSync(path.join(target, mode + '-pins.json'), JSON.stringify(structures) + '\n', {flag: 'wx'});
  const report = {mode, id, input: hash(text), positions: positions.length, rows};
  fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n', {flag: 'wx'});
  const errors = rows.filter((r) => r.error);
  console.log(mode, id, rows.length, 'failed', errors.length);
}
inspect().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
