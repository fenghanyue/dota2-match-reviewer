// Read one source's checks through the player and the unmodified replay page.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '../../../..');

function inspectPlayer(source, data, checks) {
  const {load} = require(path.join(source, 'scripts/test-battle.cjs'));
  const {at, index, run} = load(data);
  const controls = run('BattleIndex');
  for (const scope of ['global', 'state', 'skill', 'item']) controls.select(index.p, scope, 'all');
  index.p.layers.attacks = true;
  const context = {
    at, raw:true, statuses:run('statuses'),
    innates:(slot, time, side) => index.innates(slot, time, side)
  };
  for (const test of checks) {
    try {
      test.check(context, test.probe);
    } catch (error) {
      throw Error([data.id, test.id, test.key, test.layer].join(' '), {cause:error});
    }
  }
  return {index, at};
}

async function inspectPage(source, file, id, checks) {
  const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
  const {playerPages} = require(path.join(root, 'scripts/battle-tests/page/player.cjs'));
  const {requests, observe, verify} = require(path.join(root, 'scripts/battle-tests/page/trace.cjs'));
  const {pageFor, artReady, errors} = playerPages(path.dirname(file));
  const browser = await chromium.launch({
    executablePath:process.env.CHROME_BIN || process.env.CHROMIUM_PATH ||
      process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    args:['--no-sandbox', '--disable-dev-shm-usage']
  });
  try {
    const open = source === root ? pageFor : require('./historical.cjs').route(source, file, errors);
    const page = await open(browser, id);
    await artReady(page);
    const draws = [];
    for (const test of checks) {
      try {
        const query = requests(test);
        if (Object.hasOwn(test.probe, 'intervalSkill')) query.key = test.probe.intervalSkill;
        const response = await page.evaluate(observe, query);
        draws.push(verify(test, response));
      } catch (error) {
        throw Error([id, test.id, test.key, test.layer].join(' '), {cause:error});
      }
    }
    assert.deepEqual(errors, []);
    return draws;
  } finally {
    await browser.close();
  }
}

module.exports = {inspectPlayer, inspectPage};
