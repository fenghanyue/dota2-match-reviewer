// Build a read-only comparison fixture in a new directory. Keep the original
// parser and raw playback assets untouched and pin the exact old paint source.
'use strict';
const fs = require('node:fs'),
  path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const baselineHash = 'a579c5d34dbcd3ea4f8a08a2c83d6d72b621d0b254a3e306178e27188de79ef3';

function reference(source) {
  assert.equal(sha(source), baselineHash);
  const start = '   const extra=freeze?';
  const image = "   const icon=r.detail==='jakiro-slow'?";
  assert.equal(source.split(start).length, 2);
  assert.equal(source.split(image).length, 2);
  const guards = [
    "   const hiddenMix=r.skill===null&&r.key===null&&r.detail==='alchemist-stun';",
    "   const hiddenTail=r.skill===null&&r.key===null&&r.detail==='dragon-tail';",
    "   const hiddenWave=r.skill===null&&r.key===null&&r.detail==='tb-fear';",
    '   const hidden=hiddenMix||hiddenTail||hiddenWave;',
    "   const extra=hidden?' mapStateIcon mapStateDetail':freeze?"
  ].join('\n');
  const glyph = "   const icon=hidden?'✦':r.detail==='jakiro-slow'?";
  const result = source.replace(start, guards).replace(image, glyph);
  assert.equal(result.replace(guards, start).replace(glyph, image), source);
  return result;
}

function make(baseline, target) {
  const input = path.resolve(baseline, 'web');
  const view = path.join(input, 'battle-view.js');
  const text = reference(fs.readFileSync(view, 'utf8'));
  const dest = path.resolve(target);
  assert.ok(!fs.existsSync(dest), 'Choose a fresh reference directory');
  assert.ok(!dest.startsWith(path.resolve(baseline) + path.sep));
  fs.mkdirSync(dest);
  const output = path.join(dest, 'web');
  fs.mkdirSync(output);
  for (const entry of fs.readdirSync(input)) {
    const file = path.join(input, entry);
    if (entry === 'battle-view.js') fs.writeFileSync(path.join(output, entry), text, {flag: 'wx'});
    else if (entry === 'assets') fs.symlinkSync(file, path.join(output, entry), 'dir');
    else if (/\.(?:js|html|css)$/.test(entry))
      fs.copyFileSync(file, path.join(output, entry), fs.constants.COPYFILE_EXCL);
  }
  assert.equal(sha(fs.readFileSync(view)), baselineHash);
  return {original: baselineHash, reference: sha(fs.readFileSync(path.join(output, 'battle-view.js')))};
}
module.exports = {reference, make};
if (require.main === module) {
  const args = process.argv.slice(2);
  assert.equal(args.length, 2, 'Expected 13d3fb0 checkout and a new reference directory');
  console.log(JSON.stringify(make(...args)));
}
