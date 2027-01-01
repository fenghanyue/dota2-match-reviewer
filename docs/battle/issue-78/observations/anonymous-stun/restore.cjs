// Reverse only the six checked registration / badge edits. The release
// digest before and after this operation is pinned independently.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const edits = require('./changes.json');
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const before = '2f8820f1b3880d41a13d316c1bf87df287371c08a5f8d50f0892852eb23669cd';
const after = '9c2f9a48b0cdff3a83fa1904636a1d68e9e9b42106650d677f623b1f67613dcd';

function recover(bytes, changes = edits) {
  assert.equal(hash(bytes), after);
  assert.deepEqual(
    changes.map((e) => e.hero),
    ['alchemist', 'alchemist', 'dragon_knight', 'dragon_knight', 'terrorblade', 'terrorblade']
  );
  const parts = [];
  let prev = 0;
  for (const edit of changes) {
    const offset = edit.offset,
      replacement = Buffer.from(edit.after);
    assert.ok(Number.isSafeInteger(offset) && offset >= prev);
    const owner = '// battle/heroes/' + edit.hero + '/view.js\n';
    assert.equal(bytes.lastIndexOf(owner, offset), bytes.lastIndexOf('// battle/', offset));
    assert.ok(bytes.lastIndexOf(owner, offset) >= 0);
    assert.ok(bytes.subarray(offset, offset + replacement.length).equals(replacement));
    parts.push(bytes.subarray(prev, offset), Buffer.from(edit.before));
    prev = offset + replacement.length;
  }
  const result = Buffer.concat([...parts, bytes.subarray(prev)]);
  assert.equal(hash(result), before);
  return result;
}

function make(root, target) {
  const input = path.resolve(root, 'web');
  const draw = path.join(input, 'battle-draw.js');
  const bytes = recover(fs.readFileSync(draw));
  const dest = path.resolve(target);
  assert.ok(!fs.existsSync(dest), 'Choose a fresh reference directory');
  assert.ok(!dest.startsWith(path.resolve(root) + path.sep));
  fs.mkdirSync(dest);
  const output = path.join(dest, 'web');
  fs.mkdirSync(output);
  for (const entry of fs.readdirSync(input)) {
    const file = path.join(input, entry);
    if (entry === 'battle-draw.js') fs.writeFileSync(path.join(output, entry), bytes, {flag: 'wx'});
    else if (entry === 'assets') fs.symlinkSync(file, path.join(output, entry), 'dir');
    else if (/\.(?:js|html|css)$/.test(entry))
      fs.copyFileSync(file, path.join(output, entry), fs.constants.COPYFILE_EXCL);
  }
  assert.equal(hash(fs.readFileSync(draw)), after);
  return {before, after};
}
module.exports = {before, after, recover, make};
if (require.main === module) {
  const args = process.argv.slice(2);
  assert.equal(args.length, 2, 'Expected prepared player checkout and a new reference directory');
  console.log(JSON.stringify(make(...args)));
}
