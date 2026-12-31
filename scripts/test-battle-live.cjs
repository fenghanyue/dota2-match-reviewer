#!/usr/bin/env node
// node scripts/test-battle-live.cjs [--owner ID ...] exports/9165034472.json
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {parseArgs} = require('node:util');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {byReplay} = require('./battle-tests/trace.cjs');
const {playerPages} = require('./battle-tests/page/player.cjs');
const {requests, observe, verify} = require('./battle-tests/page/trace.cjs');

async function main() {
  const {values, positionals} = parseArgs({
    allowPositionals:true, options:{owner:{type:'string', multiple:true, default:[]}}
  });
  assert.equal(positionals.length, 1, 'pass the exported replay');
  const file = path.resolve(positionals[0]);
  const id = path.basename(file, '.json');
  assert.match(id, /^\d{10}$/);
  const checks = byReplay(values.owner).get(id);
  assert.ok(checks?.length, 'no registered page observations for ' + id);
  const {pageFor, artReady, errors} = playerPages(path.dirname(file));
  const browser = await chromium.launch({
    executablePath:process.env.CHROME_BIN || process.env.CHROMIUM_PATH || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args:['--no-sandbox','--disable-dev-shm-usage']
  });
  try {
    const page = await pageFor(browser, id);
    await artReady(page);
    let total = 0;
    for (const test of checks) {
      const label = [id, test.id, test.key, test.layer].join(' ');
      try {
        const response = await page.evaluate(observe, requests(test));
        const count = verify(test, response);
        total += count;
        console.log('PASS', label, count, 'page draws');
      } catch (error) {
        throw Error(label, {cause:error});
      }
    }
    assert.deepEqual(errors, []);
    console.log('PASS', id, checks.length, 'traces', total, 'official page draws');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
