// Exercise the real build driver against tiny isolated input and output files.
// No timing margin is needed: the fixture edits itself during the first step.
'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const {execFile, execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const execute = require('node:util').promisify(execFile);

// Use the real packager with two tiny owners. It should reject a second
// global claim even when activation order would hide the ambiguity.
// Local style names and evidence from multiple sources remain independent.
async function checkOwnership(tmp) {
  const put = (file, source) => fs.writeFileSync(path.join(tmp, file), source);
  for (const script of ['bundle-battle-view.cjs', 'bundle-labels.cjs']) {
    fs.copyFileSync(path.join(__dirname, script), path.join(tmp, 'scripts', script));
  }
  for (const dir of [
    'web/battle-view',
    'battle/heroes/first',
    'battle/items/item_second',
    ...['player', 'common', 'records', 'profiles', 'library', 'equipment', 'breakdown', 'report'].map(
      s => 'web/replay/' + s
    )
  ]) {
    fs.mkdirSync(path.join(tmp, dir), {recursive: true});
  }
  const run = () => execute(process.execPath, ['scripts/bundle-battle-view.cjs'], {cwd: tmp});
  function both(type, metadata) {
    for (const [folder, id] of [
      ['heroes', 'first'],
      ['items', 'item_second']
    ]) {
      put(
        'battle/' + folder + '/' + id + '/' + type + '.js',
        "register('" + id + "'," + JSON.stringify(metadata) + ',()=>({}));'
      );
    }
  }
  const accepted = {
    view: {boundDetails: ['same-style']},
    status: {auras: ['same-aura'], provides: ['shared-fact']},
    review: {},
    hud: {}
  };
  for (const [type, metadata] of Object.entries(accepted)) both(type, metadata);
  await run();
  for (const [type, field, value] of [
    ['view', 'details', ['same-style']],
    ['view', 'anonymous', ['shared-key']],
    ['view', 'globals', ['global-event']],
    ['view', 'portraits', {shape: 1}],
    ['status', 'aliases', ['modifier_same']],
    ['status', 'fields', ['same-column']],
    ['review', 'publicRows', [0]],
    ['review', 'filters', [{id: 'same-filter'}]],
    ['hud', 'permanent', ['same-benefit']],
    ['hud', 'container', true],
    ['hud', 'legacyProfile', true],
    ['hud', 'upgrade', 'same-indicator']
  ]) {
    both(type, {[field]: value});
    await assert.rejects(run(), new RegExp('Duplicate ' + type + ' ' + field + ' .*heroes/first/.*items/item_second/'));
    both(type, accepted[type]);
  }
  console.log('PASS duplicate route rejection and independent source-bound styles in offline bundles');
}

async function exercise(tmp) {
  const root = path.join(tmp, 'scripts');
  for (const folder of ['scripts', 'battle', 'web']) fs.mkdirSync(path.join(tmp, folder));
  for (const file of ['build-player.cjs', 'build-player-lock.cjs']) {
    fs.copyFileSync(path.join(__dirname, file), path.join(root, file));
  }
  const put = (file, source) => fs.writeFileSync(path.join(tmp, file), source);
  const read = file => fs.readFileSync(path.join(tmp, file), 'utf8');
  put('scripts/bundle-labels.cjs', '');
  const fixture = `
  const fs=require('node:fs'), name=process.argv[1].includes('bundle-battle-catalog')?'catalog':'index';
  const file='web/battle-'+name+'.js',value=fs.readFileSync('battle/example.js','utf8');
  if(process.argv.includes('--check')){
   if(fs.readFileSync(file,'utf8')!==value)throw Error('Out of date '+name);
  }else{
   if(value==='broken')throw Error('Fixture rejected');
   fs.appendFileSync('calls',name+' '+value+'\\n');
   if(value==='editing')fs.writeFileSync('battle/example.js','finished');
   fs.writeFileSync(file,value);
  }
 `;
  for (const name of ['catalog', 'index']) put('scripts/bundle-battle-' + name + '.cjs', fixture);
  const build = ['scripts/build-player.cjs', '--if-needed'];
  const run = (extra = []) => execute(process.execPath, [...build, ...extra], {cwd: tmp});
  put('battle/example.js', 'editing');
  await run();
  assert.equal(read('web/battle-catalog.js'), 'finished');
  assert.equal(read('web/battle-index.js'), 'finished');
  assert.equal(read('calls'), 'catalog editing\nindex finished\ncatalog finished\nindex finished\n');
  const first = read('calls');
  await run(['--check']);
  assert.equal(read('calls'), first);
  put('web/battle-index.js', 'corrupt');
  await Promise.all([run(), run(), run()]);
  assert.equal(read('web/battle-index.js'), 'finished');
  assert.equal(read('calls'), first + 'catalog finished\nindex finished\n', 'concurrent callers share one repair');
  fs.mkdirSync(path.join(tmp, 'battle/example'));
  fs.mkdirSync(path.join(tmp, 'web/battle'));
  put('battle/example/cases.json', '{}');
  put('battle/example/signals.json', '{}');
  put('battle/example/test.cjs', 'fixture');
  const repaired = read('calls');
  await run();
  assert.equal(read('calls'), repaired, 'isolated parser and test data');
  let expected = repaired;
  fs.mkdirSync(path.join(tmp, 'battle/example/styles'));
  fs.mkdirSync(path.join(tmp, 'web/replay/styles'), {recursive: true});
  for (const file of [
    'battle/example/manifest.json',
    'battle/example/metadata.json',
    'web/battle/layout.json',
    'battle/example/styles/battle.8000-icon.css',
    'web/replay/styles/replay.1000-panel.css'
  ]) {
    put(file, '{}');
    await run();
    expected += 'catalog finished\nindex finished\n';
    assert.equal(read('calls'), expected, 'browser inputs include ' + file);
  }
  const stamp = read('.battle-player-cache');
  put('battle/example.js', 'broken');
  await assert.rejects(run(), /Fixture rejected/);
  assert.equal(read('.battle-player-cache'), stamp);
  assert.ok(!fs.existsSync(path.join(tmp, '.battle-player-lock')));
  // Simulate abrupt termination before the finally block releases the lock.
  execFileSync(process.execPath, ['-e', "require('./scripts/build-player-lock.cjs').withWriter(()=>process.exit(0))"], {
    cwd: tmp
  });
  assert.ok(fs.existsSync(path.join(tmp, '.battle-player-lock')));
  put('battle/example.js', 'recovered');
  await run();
  assert.equal(read('web/battle-index.js'), 'recovered');
  assert.ok(!fs.existsSync(path.join(tmp, '.battle-player-lock')));
  console.log('PASS changed inputs, content checks, concurrent repair, failed build and abandoned player lock');
}
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'player-build-'));
  try {
    await exercise(tmp);
    await checkOwnership(tmp);
  } finally {
    fs.rmSync(tmp, {recursive: true, force: true});
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
