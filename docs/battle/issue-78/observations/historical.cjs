// Replay an exported JSON file through a separate, historical web tree.
'use strict';
const path = require('node:path');
const fs = require('node:fs');
function route(root, file, errors) {
  const web = path.resolve(root, 'web');
  const origin = 'http://localhost';
  return async (browser, id) => {
    const page = await browser.newPage({
      viewport:{width:393, height:852}, isMobile:true, hasTouch:true, deviceScaleFactor:2
    });
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      const asset = path.resolve(web, '.' + url.pathname);
      if (url.origin !== origin || !asset.startsWith(web + path.sep)) return route.abort();
      if (url.pathname === '/import/' + id + '/replay.json') {
        return route.fulfill({path:file, contentType:'application/json'});
      }
      if (!fs.existsSync(asset)) return route.fulfill({status:404});
      return route.fulfill({path:asset});
    });
    await page.goto(origin + '/replay.html?source=import&matchId=' + id);
    await page.waitForFunction(id => typeof battle !== 'undefined' && battle?.enhanced &&
      String(data.id) === id, id, {timeout:180000});
    return page;
  };
}
module.exports = {route};
