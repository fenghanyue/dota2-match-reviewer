// Exercise the real build driver against tiny isolated input and output files.
// No timing margin is needed: the fixture edits itself during the first step.
'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const {execFile, execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const execute = require('node:util').promisify(execFile);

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
  for (const file of ['battle/example/manifest.json', 'battle/example/metadata.json', 'web/battle/layout.json']) {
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
  } finally {
    fs.rmSync(tmp, {recursive: true, force: true});
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
