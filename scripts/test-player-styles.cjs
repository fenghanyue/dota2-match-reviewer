// Exercise the stylesheet assembler with isolated source directories and the
// page's actual offline assets. Byte checks include comments and whitespace.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const {sheets, collect, bundle} = require('./bundle-battle-styles.cjs');

function exercise(root) {
  function put(file, css) {
    const dest = path.join(root, file);
    fs.mkdirSync(path.dirname(dest), {recursive: true});
    fs.writeFileSync(dest, css);
    return dest;
  }
  const background = '/* 基础画笔 */\n.pin { color:#fff; }\n';
  const first = '\n.first { color:blue; }\n';
  const other = '.other{top:1px}\n';
  const item = '.example{color:red}\n';
  const unit = '.unit{border:0}\n';
  const event = '.log{display:grid}\n';
  const hero = 'battle/heroes/first';
  put('battle/items/item_example/styles/battle.0100-icon.css', item);
  put('battle/heroes/other/styles/battle.0100-icon.css', other);
  put('web/replay/styles/battle.0005-base.css', background);
  put(hero + '/styles/battle.0100-icon.css', first);
  put('battle/units/unit/styles/battle.0090-frame.css', unit);
  put('battle/events/log/styles/battle.0220-box.css', event);
  put(hero + '/styles/replay.0100-list.css', first);
  const text = sheet => fs.readFileSync(path.join(root, 'web', sheet), 'utf8');
  assert.throws(() => bundle(root, true), /Out of date/);
  bundle(root);
  bundle(root, true);
  assert.equal(text('battle.css'), background + unit + first + other + item + event);
  assert.equal(text('replay.css'), first);

  // Remove the owner and rebuild. A checked sheet remains available even
  // when the last contributor is gone, so a link never points to a 404.
  fs.rmSync(path.join(root, hero), {recursive: true});
  assert.throws(() => bundle(root, true), /Out of date/);
  bundle(root);
  const rest = background + unit + other + item + event;
  assert.equal(text('battle.css'), rest);
  assert.equal(text('replay.css'), '');
  put('web/battle.css', rest.slice(0, -1));
  assert.throws(() => bundle(root, true), /Out of date/);
  assert.equal(text('battle.css'), rest.slice(0, -1));
  bundle(root);
  for (const [name, source, reason] of [
    ['battle.0100-other.css', first, /Duplicate style layer/],
    ['typo.0100-icon.css', first, /Unknown style target/],
    ['battle.020-icon.css', first, /Unknown style target/],
    ['battle.0200-icon.css', '.test{}', /trailing newline/]
  ]) {
    const file = put('battle/heroes/other/styles/' + name, source);
    assert.throws(() => bundle(root), reason);
    assert.equal(text('battle.css'), rest);
    fs.unlinkSync(file);
  }
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'player-styles-'));
try {
  exercise(tmp);
} finally {
  fs.rmSync(tmp, {recursive: true, force: true});
}
require('./build-player.cjs').ensure();
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'web', 'replay.html'), 'utf8');
const links = Array.from(html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g), m => m[1]);
for (const name of sheets) assert.equal(links.filter(link => link === name).length, 1, name);
for (const [name, expected] of collect(root)) {
  assert.ok(expected.equals(fs.readFileSync(path.join(root, 'web', name))), name);
}
console.log('PASS stylesheet cascade, build, whitespace, owner removal and invalid fragment checks');
