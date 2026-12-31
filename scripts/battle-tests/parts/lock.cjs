// Every shard must load the same player, rule declarations and check code.
// Publish an immutable manifest in one step, even when workers start together.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function lock(dir, inventory) {
  fs.mkdirSync(dir, {recursive: true});
  const name = path.join(dir, 'sources.lock');
  if (!fs.existsSync(name)) {
    const draft = name + '.' + process.pid;
    fs.writeFileSync(draft, JSON.stringify(inventory, null, 2) + '\n', {flag:'wx'});
    try {
      fs.linkSync(draft, name);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    } finally {
      fs.unlinkSync(draft);
    }
  }
  const stored = JSON.parse(fs.readFileSync(name, 'utf8'));
  const keys = new Set([...Object.keys(inventory.files), ...Object.keys(stored.files)]);
  for (const key of keys) {
    assert.equal(inventory.files[key], stored.files[key], 'changed measurement input ' + key);
  }
  for (const key of ['prior', 'node', 'source']) {
    assert.equal(inventory[key], stored[key], 'changed measurement input ' + key);
  }
}
module.exports = {lock};
