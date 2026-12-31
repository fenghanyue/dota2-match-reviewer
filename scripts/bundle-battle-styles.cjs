// The pages keep their existing link order and URLs, including the separate
// weapon sheet. Source files choose the layer within each sheet. A source
// may disappear without changing any other source's path or layer number.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const sheets = Object.freeze(['art.css', 'battle.css', 'battle-kez.css', 'replay.css']);

function collect(root) {
  const parts = new Map(sheets.map(name => [name, []]));
  function read(folder) {
    const dir = path.join(root, folder, 'styles');
    if (!fs.existsSync(dir)) return;
    const used = new Map();
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.css')) continue;
      const ref = path.join(folder, 'styles', file);
      const match = /^([a-z][a-z0-9-]*)\.(\d{4})-[a-z0-9-]+\.css$/.exec(file);
      const target = match && match[1] + '.css';
      if (!parts.has(target)) throw Error('Unknown style target or layer in ' + ref);
      const key = target + ':' + match[2];
      if (used.has(key)) throw Error('Duplicate style layer ' + used.get(key) + ' and ' + ref);
      used.set(key, ref);
      // Keep the same relative order on Windows, macOS and Linux.
      const order = match[2] + '/' + folder;
      const bytes = fs.readFileSync(path.join(root, ref));
      if (bytes.at(-1) !== 10) throw Error('Expected a trailing newline in ' + ref);
      parts.get(target).push({order, bytes});
    }
  }
  read('web/replay');
  for (const group of ['heroes', 'items', 'units', 'events']) {
    const dir = path.join(root, 'battle', group);
    if (!fs.existsSync(dir)) continue;
    for (const owner of fs.readdirSync(dir, {withFileTypes: true})) {
      if (owner.isDirectory()) read('battle/' + group + '/' + owner.name);
    }
  }
  const result = new Map();
  for (const [target, files] of parts) {
    files.sort((a, b) => (a.order < b.order ? -1 : a.order > b.order ? 1 : 0));
    result.set(target, Buffer.concat(files.map(f => f.bytes)));
  }
  return result;
}

function bundle(root, check) {
  for (const [name, bytes] of collect(root)) {
    const output = path.join(root, 'web', name);
    if (fs.existsSync(output) && bytes.equals(fs.readFileSync(output))) continue;
    if (check) throw Error('Out of date ' + output + '. Rebuild with node scripts/build-player.cjs');
    const tmp = output + '.tmp-' + process.pid;
    try {
      fs.writeFileSync(tmp, bytes);
      fs.renameSync(tmp, output);
    } finally {
      fs.rmSync(tmp, {force: true});
    }
  }
}

if (require.main === module) bundle(path.resolve(__dirname, '..'), process.argv.includes('--check'));
module.exports = {sheets, collect, bundle};
