// Test-side registry. Use the declared event keys, independently of the
// runtime selector being checked. Each call to bind creates a replay-local
// instance only when the first relevant record is observed.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../battle');
const loaded = new Map();

function specialists(section) {
  if (loaded.has(section)) return loaded.get(section);
  const byKey = new Map(), byId = new Map();
  for (const kind of ['heroes', 'items', 'units']) {
    const dir = path.join(root, kind);
    for (const id of fs.readdirSync(dir).sort()) {
      const file = path.join(dir, id, section + '.cjs');
      if (!fs.existsSync(file)) continue;
      const manifest = require(path.join(dir, id, 'manifest.json'));
      assert.equal(id, manifest.id);
      const test = require(file);
      byId.set(id, test);
      for (const key of manifest.skills) {
        assert(!byKey.has(key), 'duplicate ' + section + ' test for ' + key);
        byKey.set(key, id);
      }
    }
  }
  const bind = context => {
    const sessions = new Map();
    const forOwner = id => {
      if (!byId.has(id)) return;
      if (!sessions.has(id)) sessions.set(id, byId.get(id).begin(context));
      return sessions.get(id);
    };
    const forKey = key => forOwner(byKey.get(key));
    const requireStep = (key, step) => {
      const handler = forKey(key)?.[step];
      assert.equal(typeof handler, 'function', 'Missing ' + section + '.' + step + ' for ' + key);
      return handler;
    };
    return {forOwner, forKey, requireStep};
  };
  const registry = {byId, byKey, bind};
  loaded.set(section, registry);
  return registry;
}

module.exports = {specialists};
