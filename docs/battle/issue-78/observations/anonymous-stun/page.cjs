'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict'),
  crypto = require('node:crypto');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const id = '9168709901';
const [mode, root, app, input, target] = process.argv.slice(2);
const web = path.resolve(root, 'web');
const origin = 'http://localhost';
const digest = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const output = path.resolve(target, mode + '-page.json');
assert.ok(!fs.existsSync(output));
async function capture() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });
  const errors = [],
    rows = [];
  try {
    const page = await browser.newPage({
      viewport: {width: 393, height: 852},
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2
    });
    page.setDefaultTimeout(150000);
    page.on('pageerror', (e) => errors.push(e.stack?.split('\n').slice(0, 6)));
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url()),
        file = path.resolve(web, '.' + url.pathname);
      if (url.origin !== origin || !file.startsWith(web + path.sep)) return route.abort();
      if (url.pathname === '/import/' + id + '/replay.json')
        return route.fulfill({path: input, contentType: 'application/json'});
      if (!fs.existsSync(file)) return route.fulfill({status: 404});
      return route.fulfill({path: file});
    });
    await page.goto(origin + '/replay.html?source=import&matchId=' + id);
    await page.waitForFunction(
      (id) => typeof battle !== 'undefined' && battle?.enhanced && String(data.id) === id,
      id,
      {timeout: 150000}
    );
    const packet = await page.evaluate(() => ({
      heroes: data.heroNames,
      clues: [630, 632].map((i) => ({
        i,
        raw: data.battle.links[i],
        keys: [2, 8].map((j) => data.battle.names[data.battle.links[i][j]])
      })),
      hit: data.battle.hits[3073],
      hitKey: data.battle.names[data.battle.hits[3073][1]],
      size: [document.querySelector('.map').clientWidth, document.querySelector('.map').clientHeight]
    }));
    const gestures = [
      901948, 899866, 899867, 900000, 901947, 901948, 901949, 902168, 902366, 902367, 902368, 901948
    ];
    const snapshot = ({ms, scale, actor, side, cfg}) => {
      stop();
      view = side;
      who = actor;
      detail = scale > 1;
      zoom = scale;
      follow = true;
      panX = panY = 0;
      if (cfg === 'all') {
        for (const g of ['skill', 'item', 'state', 'global']) BattleIndex.select(battle.p, g, 'all');
        for (const k of Object.keys(battle.p.layers)) battle.p.layers[k] = true;
      }
      const scene = battle.at(ms / 1000, side);
      const marks = Array.from(scene.badges, ([target, items]) => [target, items.map((item) => ({...item}))]);
      let error = null;
      try {
        seek(ms / 1000);
      } catch (e) {
        error = {name: e.name, message: e.message, stack: e.stack.split('\n').slice(1, 8)};
      }
      const dom = [...document.querySelectorAll('#dots .marker')].flatMap((el) =>
        [...el.querySelectorAll('.mapState')].map((m) => [
          Number(el.dataset.pick),
          m.className,
          m.getAttribute('aria-label'),
          m.textContent,
          m.querySelector('img')?.getAttribute('src') || null
        ])
      );
      return {
        ms,
        cfg,
        scale,
        actor,
        side,
        marks,
        error,
        dom,
        clock: Math.round(seekTime * 1000),
        map: view,
        zoom,
        actual: document.querySelector('#clock').textContent
      };
    };
    for (const cfg of ['default', 'all']) {
      for (const scale of [1, 2, 4, 8]) {
        for (const side of ['all', 'rad', 'dire']) {
          for (const ms of gestures)
            rows.push(await page.evaluate(snapshot, {cfg, scale, actor: scale === 1 ? 1 : 8, side, ms}));
        }
      }
    }
    const proof = {
      id,
      phase: mode,
      browser: browser.version(),
      input: digest(fs.readFileSync(input)),
      packet,
      errors,
      rows
    };
    fs.writeFileSync(output, JSON.stringify(proof, null, 2) + '\n', {flag: 'wx'});
    console.log(mode, rows.length, rows.filter((r) => r.error).length, 'errors', errors.length);
  } finally {
    await browser.close();
  }
}
capture().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
