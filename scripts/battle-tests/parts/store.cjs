'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const v8 = require('node:v8');
const {gzipSync, gunzipSync} = require('node:zlib');
const {digest} = require('../inputs.cjs');
const {tables} = require('./subject.cjs');

function snapshot(ctx, records) {
  const result = {...records};
  for (const name of tables) {
    if (name === 'definitions') continue; // Static version metadata plus the rows returned by inspect().
    result[name] = ctx[name];
  }
  result.roster = new Map([...ctx.roster].filter(([, slot]) => slot.games));
  result.variants = new Map();
  for (const [key, forms] of ctx.variants) {
    const used = new Map([...forms].filter(([, form]) => form.total));
    if (used.size) result.variants.set(key, used);
  }
  return result;
}

function keyFor(options, id, file) {
  return {schema: 1, id, group: options.group, full: options.full, source: options.source,
    boundary: true, export: digest(file)};
}

function validate(data, key) {
  assert.equal(data.samples?.length, 1);
  assert.equal(data.samples[0][0], key.id);
  assert.equal(data.views?.length, 1);
  assert.equal(data.views[0][0], key.id);
  assert.ok(data.views[0][2] > 0);
  for (const field of ['rows','earliest','evidence','timing','byKey','variants','cohorts']) {
    assert.ok(data[field] instanceof Map, field + ' not captured');
  }
}

function files(dir, id) {
  return {meta: path.join(dir, id + '.json'), data: path.join(dir, id + '.v8.gz')};
}

function write(dir, key, data, stats) {
  validate(data, key);
  const paths = files(dir, key.id), tmp = paths.data + '.part-' + process.pid;
  fs.writeFileSync(tmp, gzipSync(v8.serialize(data)));
  const raw = {key, stats, checksum: digest(tmp)};
  fs.writeFileSync(tmp + '.json', JSON.stringify(raw, null, 2) + '\n');
  fs.renameSync(tmp, paths.data);
  fs.renameSync(tmp + '.json', paths.meta);
  return raw;
}

function read(dir, key) {
  const paths = files(dir, key.id);
  if (!fs.existsSync(paths.meta)) return;
  const raw = JSON.parse(fs.readFileSync(paths.meta, 'utf8'));
  assert.deepEqual(raw.key, key, 'changed input or checks for ' + key.id);
  assert.equal(raw.checksum, digest(paths.data), 'incomplete checkpoint ' + key.id);
  const data = v8.deserialize(gunzipSync(fs.readFileSync(paths.data)));
  validate(data, key);
  return {raw, data};
}
module.exports = {snapshot, keyFor, read, write};
