// Materialize just the legacy wire interface consumed by the filter panel.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const catalog = ['// Assembled from battle manifests, Valve 7.42.',
  'const BattleCatalog = {', ' heroes: {'];
const ultimates = [], recommended = [], items = [], registered = new Set();
for (const group of ['heroes', 'items', 'units']) {
  const dir = path.join(root, 'battle', group);
  for (const owner of fs.readdirSync(dir).sort()) {
    const file = path.join(dir, owner, 'manifest.json');
    if (!fs.existsSync(file)) continue;
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (data.id !== owner || !/^[a-z0-9_]+$/.test(owner)) throw Error('Invalid owner ' + file);
    for (const key of data.skills) {
      if (registered.has(key)) throw Error('Duplicate source ' + key);
      registered.add(key);
    }
    if (group === 'heroes') {
      catalog.push('  ' + owner + ':' + JSON.stringify(data.panel) + ',');
      ultimates.push(...data.ultimates);
      recommended.push(...data.recommended);
    } else if (group === 'items') items.push(owner);
  }
}
catalog.push(' },', ' ultimates: new Set(' + JSON.stringify(ultimates.sort()) + '),',
  ' recommended: new Set(' + JSON.stringify(recommended.sort()) + '),',
  ' items: ' + JSON.stringify(items) + ',', '};', '');
const file = path.join(root,'web/battle-catalog.js'), data = catalog.join('\n');
if (process.argv.includes('--check')) {
  if (fs.readFileSync(file, 'utf8') !== data) throw Error('Out of date ' + file);
} else {
  const temp = file + '.' + process.pid;
  try {
    fs.writeFileSync(temp, data);
    fs.renameSync(temp, file);
  } finally {
    fs.rmSync(temp, {force: true});
  }
}
