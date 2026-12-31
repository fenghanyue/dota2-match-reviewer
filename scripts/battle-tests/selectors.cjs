// Script ownership can be declared in a shared descriptor or by the existence
// of a file in a source directory. Read both without loading game handlers.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function belongsTo(test, catalog, id) {
  if (test.owners?.includes(id)) return true;
  if (!test.ownerFile) return false;
  const base = catalog.owners.get(id).owner;
  const file = path.resolve(base, test.ownerFile);
  assert(file.startsWith(base + path.sep), 'owner file outside registered directory');
  return fs.existsSync(file);
}

// Preserve the historical literal, quoted-key predicate. Retain enough bytes
// from the last chunk for any key to cross a read boundary, including UTF-8.
function findKeys(file, keys) {
  const found = new Set(), pending = new Map();
  for (const key of keys) pending.set(key, Buffer.from(JSON.stringify(key)));
  if (!pending.size) return found;
  const overlap = Math.max(...[...pending.values()].map(v => v.length)) - 1;
  const block = Buffer.alloc(256 * 1024 + overlap);
  const fd = fs.openSync(file, 'r');
  try {
    let saved = 0;
    while (pending.size) {
      const n = fs.readSync(fd, block, saved, block.length - saved);
      if (!n) break;
      const bytes = block.subarray(0, n + saved);
      for (const [key, token] of pending) {
        if (!bytes.includes(token)) continue;
        pending.delete(key);
        found.add(key);
      }
      saved = Math.min(overlap, bytes.length);
      bytes.copy(block, 0, bytes.length - saved);
    }
  } finally {
    fs.closeSync(fd);
  }
  return found;
}
module.exports = {belongsTo, findKeys};
