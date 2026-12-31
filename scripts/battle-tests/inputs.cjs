'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {gunzipSync} = require('node:zlib');
const {json} = require('./catalog.cjs');

function digest(file) {
  const hash = createHash('sha256');
  const fd = fs.openSync(file, 'r');
  try {
    const buffer = Buffer.alloc(Math.min(1024 * 1024, Math.max(1, fs.fstatSync(fd).size)));
    let count;
    while ((count = fs.readSync(fd, buffer, 0, buffer.length)) > 0) hash.update(buffer.subarray(0, count));
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest('hex');
}

function checkIdentity(file, id) {
  const fd = fs.openSync(file, 'r');
  const buffer = Buffer.alloc(4096);
  let text;
  try {
    text = buffer.toString('utf8', 0, fs.readSync(fd, buffer, 0, buffer.length));
  } finally {
    fs.closeSync(fd);
  }
  const header = /^\s*\{\s*"(?:schema"\s*:\s*\d+\s*,\s*")?id"\s*:\s*"?(\d+)"?\s*[,}]/.exec(text);
  assert.equal(header ? header[1] : String(json(file).id), id, 'wrong replay in ' + file);
}

function stageInputs(test, options, catalog, tmp, out) {
  const {root, replays, legacy, raw, baseline} = options;
  const files = test.ids.map(id => path.join(replays, id + '.json'));
  const old = test.legacy ? path.join(legacy, test.legacy) : '';
  const previous = test.old.map(id => path.join(old, id + '.json'));
  const missing = [], legacyMissing = [];
  const variables = {root, out, dir: path.join(tmp, 'replays'), raw: path.join(tmp, 'raw'), file: files[0]};
  fs.mkdirSync(variables.dir);
  fs.mkdirSync(variables.raw);
  for (const [i, file] of files.entries()) {
    if (!fs.existsSync(file)) missing.push(file);
    else {
      checkIdentity(file, test.ids[i]);
      // Limit directory-based readers to their documented sample group.
      fs.symlinkSync(file, path.join(variables.dir, path.basename(file)), 'file');
    }
  }
  for (const [i, file] of previous.entries()) {
    if (!fs.existsSync(file)) legacyMissing.push(file);
    else checkIdentity(file, test.old[i]);
  }
  if (test.stage === 'historical') missing.push(...legacyMissing);
  variables.old = legacyMissing.length ? '' : old;
  variables.oldfile = legacyMissing.length ? '' : previous[0];
  if (test.stage === 'bytes') {
    const original = path.join(baseline, test.ids[0] + '.json');
    if (!fs.existsSync(original)) missing.push(original);
    return {missing, original, current: files[0]};
  }
  if (test.stream || test.streams) for (const id of test.ids) {
    const dir = path.join(raw, id);
    const metadata = path.join(dir, 'evidence.json');
    if (!fs.existsSync(metadata)) {
      missing.push(metadata);
      continue;
    }
    const info = json(metadata);
    assert.equal(info.id, id);
    assert.equal(info.dem, catalog.byId.get(id).sha256, 'different DEM ' + id);
    for (const stream of test.streams || [test.stream]) {
      assert.match(stream, /^[\w-]+$/);
      const name = stream + '.gz', source = path.join(dir, name);
      if (!fs.existsSync(source)) {
        missing.push(source);
        continue;
      }
      assert.equal(digest(source), info.sha256[name], 'invalid audit stream ' + source);
      const output = path.join(variables.raw, test.stream ? id + '.' + test.extension : stream);
      fs.writeFileSync(output, gunzipSync(fs.readFileSync(source)));
      variables[stream] = output;
    }
  }
  if (missing.length) return {missing};
  const args = (test.args || []).flatMap(arg => {
    if (arg === '{files}') return files;
    return arg.replace(/\{([\w-]+)\}/g, (_, name) => {
      assert.equal(typeof variables[name], 'string', 'unknown parameter ' + name);
      return variables[name];
    });
  });
  return {args, missing, legacyMissing};
}
module.exports = {stageInputs, digest, checkIdentity};
