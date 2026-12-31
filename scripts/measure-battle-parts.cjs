#!/usr/bin/env node
// Resume the original per-match acceptance pass. Group limits and the final
// cross-match assertions run once, in the original filename sort order.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {parseArgs} = require('node:util');
const {samples, root} = require('./battle-tests/catalog.cjs');
const {subject, inventory} = require('./battle-tests/parts/subject.cjs');
const {lock} = require('./battle-tests/parts/lock.cjs');
const {snapshot, keyFor, read, write} = require('./battle-tests/parts/store.cjs');

function parse(args) {
  const name = {type:'string'}, flag = {type:'boolean'};
  const {values:v} = parseArgs({args, options: {
    root:name, replays:name, parts:name, group:name, shard:name, merge:name,
    'legacy-suite':flag, id:{...name,multiple:true}, list:flag, sources:flag
  }});
  if (!v.parts || !v.replays) throw Error('Set --replays DIR and --parts DIR');
  if (v.sources && !v.list) throw Error('--sources requires --list');
  if (v.merge && (v.shard || v.id || v.list)) throw Error('Merge must include the complete group');
  const {groups} = samples();
  const group = v.group || 'samples';
  if (!['samples','units','extra'].includes(group)) throw Error('Unknown group ' + group);
  const [slot, width] = (v.shard || '1/1').split('/').map(Number);
  assert.ok(!v.shard || /^\d+\/\d+$/.test(v.shard));
  assert.ok(slot >= 1 && slot <= width && Number.isSafeInteger(width), 'Use --shard 1/2 or --shard 2/2');
  const ids = groups[group].slice().sort((a,b)=>a.localeCompare(b));
  for (const id of v.id || []) assert.ok(ids.includes(id), 'unknown match in ' + group + ': ' + id);
  return {
    root:path.resolve(v.root || root), parts:path.resolve(v.parts,group), group,
    replays:path.resolve(v.replays), full:group==='samples', prior:!!v['legacy-suite'],
    ids:ids.filter((id,i)=>i%width===slot-1 && (!v.id || v.id.includes(id))),
    shard:slot+'-of-'+width, output:v.merge && path.resolve(v.merge), list:!!v.list, sources:!!v.sources
  };
}

function collect(options, create, id, file, key) {
  const old = read(options.parts, key);
  if (old) return {status:'verified', ...old.raw.stats};
  const cpu = process.cpuUsage(), start = performance.now();
  const ctx = create();
  const rows = ctx.inspect(file, options.full);
  const data = snapshot(ctx, rows);
  const used = process.cpuUsage(cpu);
  const stats = {seconds:(performance.now()-start)/1000, cpu:(used.user+used.system)/1e6,
    peakKiB:process.resourceUsage().maxRSS, times:data.views[0][2], differences:data.errors};
  const result = write(options.parts, key, data, stats);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), read(options.parts, key).raw);
  return {status:'collected', ...stats};
}

async function main(args) {
  const options = parse(args);
  process.env.REPLAY_BOUNDARY_VISION = '1';
  const create = subject(options.root, options.prior);
  // Force generation of an up-to-date offline player, if the build needs it.
  create();
  const inputs = inventory(options.root, options.prior);
  options.source = inputs.source;
  if (options.list) {
    if (options.sources) options.sources = inputs;
    return console.log(JSON.stringify(options, null, 2));
  }
  lock(options.parts, inputs);
  if (options.output) return require('./battle-tests/parts/merge.cjs').merge(options, create());
  const log = path.join(options.parts, 'shard-' + options.shard + '.ndjson');
  for (const id of options.ids) {
    const file = path.join(options.replays, id + '.json');
    let record;
    try {
      if (fs.existsSync(file)) {
        record = collect(options, create, id, file, keyFor(options,id,file));
        if (record.differences.length) process.exitCode = 1;
      } else {
        record = {status:'missing'};
        if (!process.exitCode) process.exitCode = 2;
      }
    } catch (error) {
      record = {status:'failed', error:error.stack};
      process.exitCode = 1;
    }
    const line = JSON.stringify({id, group:options.group, source:options.source, ...record});
    fs.appendFileSync(log, line+'\n');
    console.log(line);
    await new Promise(resolve=>setImmediate(resolve));
    global.gc?.();
  }
}
if (require.main === module) main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
module.exports = {parse, collect};
