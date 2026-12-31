// Test-side registry. Use the declared event keys, independently of the
// runtime selector being checked. Each call to bind creates a replay-local
// instance only when the first relevant record is observed.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../battle');
const loaded = new Map();

function specialists(section, only = []) {
  const ownerIds = new Set(only);
  const cacheKey = [section, ...[...ownerIds].sort()].join('/');
  if (loaded.has(cacheKey)) return loaded.get(cacheKey);
  const byKey = new Map(), byId = new Map();
  for (const kind of ['heroes', 'items', 'units', 'events']) {
    const dir = path.join(root, kind);
    if (!fs.existsSync(dir)) continue;
    for (const id of fs.readdirSync(dir).sort()) {
      if (ownerIds.size && kind !== 'events' && !ownerIds.has(id)) continue;
      const file = path.join(dir, id, section + '.cjs');
      if (!fs.existsSync(file)) continue;
      const manifest = kind === 'events' ? {id, skills: []} : require(path.join(dir, id, 'manifest.json'));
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
      if (!sessions.has(id)) {
        const rule = byId.get(id);
        sessions.set(id, rule.begin ? rule.begin(context) : rule);
      }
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
  loaded.set(cacheKey, registry);
  return registry;
}

module.exports = {specialists};
