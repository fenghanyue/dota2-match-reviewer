// Reproduce the 2x -> 4x transition on the first benchmark camera. While
// the final sharp tile is waiting on I/O, every pixel is already opaque.
// The screenshot observer must wait for the requested decoding resolution.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {once} = require('node:events');
const {chromium} = require('playwright');
const {observeTiles, scenes} = require('./compare-player-pixels.cjs');
// Optional baseline checkout. Both runs use the same benchmark projection.
const web = process.argv[2] ? path.resolve(process.argv[2], 'web') : path.resolve(__dirname, '../web');

function setup(focus) {
  const canvas = document.getElementById('mapTiles');
  const terrain = MapTiles.mount(canvas, 'assets/map742/');
  const ctx = canvas.getContext('2d'),
    widths = [];
  const clear = ctx.clearRect,
    draw = ctx.drawImage;
  ctx.clearRect = function (...args) {
    widths.length = 0;
    return clear.apply(this, args);
  };
  ctx.drawImage = function (...args) {
    widths.push(args[0].width);
    return draw.apply(this, args);
  };
  const [u, v] = dota742.project(...focus);
  window.probe = {
    canvas,
    widths,
    cold: () => terrain.clear(),
    zoom(z) {
      window.panX = 0.5 - (u / 100) * z;
      window.panY = 0.5 - (v / 100) * z;
      terrain.update(357, 336, z, panX, panY);
    },
    async capture() {
      const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let opaque = true;
      for (let i = 3; i < rgba.length; i += 4) if (rgba[i] !== 255) opaque = false;
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', rgba)), b =>
        b.toString(16).padStart(2, '0')
      ).join('');
      return {widths: widths.slice(), ready: canvas.tileResolution(4), opaque, hash};
    }
  };
  window.probe.zoom(2);
}

async function test() {
  const {focus} = scenes().find(s => s.id === '9165034472');
  let delaying = false,
    release;
  const server = http.createServer((req, res) => {
    if (req.url === '/') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.end('<!doctype html><canvas id="mapTiles" hidden></canvas>');
    }
    if (!/^\/assets\/map742\/[0-7]-[0-7]\.webp$/.test(req.url)) {
      res.statusCode = 404;
      return res.end();
    }
    function serve() {
      res.setHeader('Content-Type', 'image/webp');
      res.setHeader('Cache-Control', 'no-store');
      const stream = fs.createReadStream(path.join(web, req.url));
      stream.on('error', e => res.destroy(e));
      stream.pipe(res);
    }
    if (delaying && req.url === '/assets/map742/4-4.webp') {
      release = serve;
      server.emit('blocked');
    } else serve();
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROME_BIN || process.env.CHROMIUM_PATH || '/usr/bin/chromium',
      headless: true,
      args: ['--disable-dev-shm-usage']
    });
    const page = await browser.newPage({
      viewport: {width: 393, height: 852},
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(90000);
    await page.goto('http://127.0.0.1:' + server.address().port + '/');
    await page.addScriptTag({path: path.join(web, 'map-tiles.js')});
    await page.addScriptTag({path: path.resolve(__dirname, '../web/replay/records/projection.js')});
    await page.evaluate(observeTiles);
    await page.evaluate(setup, focus);
    await page.waitForFunction(() => probe.canvas.tileResolution(2) !== null);
    delaying = true;
    await Promise.all([
      once(server, 'blocked', {signal: AbortSignal.timeout(90000)}),
      page.evaluate(() => probe.zoom(4))
    ]);
    await page.waitForFunction(
      () => probe.widths.length === 9 && probe.widths[8] === 256 && probe.widths.slice(0, 8).every(x => x === 384)
    );
    const pending = await page.evaluate(() => probe.capture());
    assert.equal(pending.opaque, true);
    assert.equal(pending.ready, null);
    assert.equal(typeof release, 'function');
    delaying = false;
    release();
    async function finished() {
      await page.waitForFunction(() => probe.canvas.tileResolution(4) !== null);
      const shot = await page.evaluate(() => probe.capture());
      assert.deepEqual(shot.ready, {count: 9, width: 384});
      assert.equal(shot.opaque, true);
      assert.notEqual(shot.hash, pending.hash);
      return shot;
    }
    const full = await finished();
    await page.evaluate(() => {
      probe.cold();
      probe.zoom(4);
    });
    assert.deepEqual(await finished(), full);
    assert.deepEqual(errors, []);
    console.log('PASS opaque placeholder rejected, final terrain matches cold camera', JSON.stringify({pending, full}));
  } finally {
    server.close();
    if (browser) await browser.close();
  }
}
test().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
