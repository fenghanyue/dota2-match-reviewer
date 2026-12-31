// Run after exporting the replay and fetching web/assets:
// node scripts/test-mobile-layout.cjs data/replay.json
const player = require('./player-source.cjs');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const {spawn} = require('node:child_process');
const cases = require('./player-cases.cjs').open('controls', __filename);

// Run inside Chrome. The frame keeps the exact viewport even if the host
// browser enforces a minimum window width or reserves space for its toolbar.
async function checkLayout(runCases) {
  const frame = document.querySelector('iframe');
  const result = document.querySelector('pre');
  const find = selector => frame.contentDocument.querySelector(selector);
  const check = (ok, message) => {
    if (!ok) throw Error(message);
  };
  async function ready(selector) {
    result.textContent = 'Waiting for ' + selector;
    for (let i = 0; i < 320; i++) {
      if (find(selector)) {
        await frame.contentDocument.fonts.ready;
        return;
      }
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    throw Error(result.textContent + ' — ' + frame.contentDocument.body.innerText.slice(0, 180));
  }
  function visible(selector) {
    const el = find(selector);
    check(el, 'Missing ' + selector);
    const r = el.getBoundingClientRect();
    check(
      r.width > 0 && r.height > 0 && r.top >= -1 && r.left >= -1 && r.right <= 361 && r.bottom <= 801,
      selector + ' outside 360×800 ' + JSON.stringify(r)
    );
    return r;
  }
  function stack(...selectors) {
    let bottom = 0;
    for (const selector of selectors) {
      const r = visible(selector);
      check(r.top + 1 >= bottom, selector + ' overlaps previous section by ' + (bottom - r.top) + 'px');
      bottom = r.bottom;
    }
  }
  function controls(selector, minWidth = 28, minHeight = 28) {
    const buttons = frame.contentDocument.querySelectorAll(selector);
    check(buttons.length, 'Missing ' + selector);
    let right = 0;
    for (const b of buttons) {
      const r = b.getBoundingClientRect();
      const hit = frame.contentDocument.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      check(
        r.left + 1 >= right &&
          r.right <= 361 &&
          r.top >= 0 &&
          r.bottom <= 801 &&
          r.width >= minWidth &&
          r.height >= minHeight &&
          b.contains(hit),
        'Overlapping or inaccessible ' + b.outerHTML.slice(0, 95) + ' ' + JSON.stringify(r)
      );
      right = r.right;
    }
  }
  function fits(selector) {
    const elements = frame.contentDocument.querySelectorAll(selector);
    check(elements.length, 'Missing ' + selector);
    for (const el of elements)
      check(el.scrollWidth <= el.clientWidth + 1, 'Horizontal overflow in ' + (el.id || el.className));
  }
  function roster() {
    stack('.viewer .top', '.viewer .score', '.map', '#roster', '.ctrl');
    const board = find('#roster');
    check(find('#card').hidden && board.querySelectorAll('.unit').length === 10, 'Missing global hero rows');
    check(board.querySelectorAll('.piece').length === 60, 'Expected six inventory slots per hero');
    for (const unit of board.querySelectorAll('.unit')) {
      check(
        unit.querySelectorAll('.piece').length === 6 &&
          unit.querySelector('.lamp') &&
          (unit.querySelectorAll('.aghLight').length === 2 || unit.querySelector('.agh-pair.missing')),
        'Incomplete hero row ' + unit.dataset.pick
      );
    }
    fits('.viewer,#roster,.camp,.unit,.heroBrief,.kit,.ctrl,.toolbar');
  }

  await ready('.welcome');
  stack('.titleRow', '.welcome', '.imports');
  for (const key of ['download', 'local', 'json']) controls('[data-a="' + key + '"]', 44, 44);
  for (const id of ['controls', 'addEntry', 'storage', 'banner'])
    check(find('#' + id).hidden, id + ' visible before import');
  find('[data-a="local"]').click();
  await ready('#roster .unit');
  roster();
  check(
    find('#clock').textContent === '00:00' && find('#play').getAttribute('aria-label') === '播放',
    'Import must start paused at zero'
  );
  check(find('[data-mode="replay"][aria-current="page"]'), 'Replay mode not selected');
  controls('.modes button');
  controls('#vision');
  for (const [side, label] of [
    ['rad', '天辉视角'],
    ['dire', '夜魇视角'],
    ['all', '全图']
  ]) {
    find('#vision').click();
    const option = '[data-a="view:' + side + '"]';
    find('#sheet')
      .getAnimations()
      .forEach(animation => animation.finish());
    controls(option);
    find(option).click();
    check(find('#mask').hidden && find('#vision').textContent.includes(label), 'View did not switch to ' + side);
    roster();
    if (side === 'all') check(!find('#roster .lastSeen'), 'Full map still uses last seen states');
    else {
      const enemy = find(side === 'rad' ? '.camp.side1' : '.camp.side0');
      check(
        enemy.querySelectorAll('.lamp.unknown').length === 5 && !enemy.querySelector('.piece.cooling'),
        'Enemy cooldown leaked in ' + side + ' view'
      );
    }
  }
  const initialMap = visible('.map');
  const terrain = find('#mapTiles');
  check(terrain.hidden && !terrain.width && !terrain.height, 'full map allocated HD canvas');
  for (const selector of ['.unit .portrait', '#dots .marker']) {
    find(selector).click();
    stack('.viewer .top', '.viewer .score', '.map', '#card', '.ctrl');
    check(find('#roster').hidden && find('#card .skills'), 'Missing hero details');
    fits('.viewer,#card,.herohead');
    controls('#all');
    check(Math.abs(visible('.map').height - initialMap.height) < 1, 'Detail panel resized map');
    find('#all').click();
    roster();
  }
  // Exercise the production page with no test hooks inside the app.
  const player = frame.contentWindow;
  const tap = selector => {
    const el = find(selector);
    check(el, 'Missing ' + selector);
    el.click();
  };
  player.seek(1848.565);
  runCases('stream', {find, check});
  tap('#mapLayers');
  if (find('[data-layer="lanes"]')) {
    // Read a copy. Reading directly from the player can change its GPU
    // rasterization mode between the initial and restored frames.
    const copy = document.createElement('canvas'),
      reader = copy.getContext('2d', {willReadFrequently: true});
    const image = () => {
      const c = find('#battleCanvas');
      copy.width = c.width;
      copy.height = c.height;
      reader.drawImage(c, 0, 0);
      return reader.getImageData(0, 0, copy.width, copy.height).data;
    };
    const lane = '[data-layer="lanes"]',
      wild = '[data-layer="neutrals"]';
    for (const side of ['rad', 'dire', 'all']) {
      player.setView(side);
      player.seek(95);
      const both = image();
      tap(lane);
      const camps = image();
      check(
        camps.some((v, i) => v !== both[i]),
        'missing lane ink ' + side
      );
      tap(wild);
      const neither = image();
      check(
        neither.some((v, i) => v !== camps[i]),
        'missing camp ink ' + side
      );
      player.seek(0);
      player.seek(95);
      check(
        image().every((v, i) => v === neither[i]),
        'hidden units returned after seek'
      );
      tap(lane);
      tap(wild);
      check(
        image().every((v, i) => v === both[i]),
        'unit pixels not restored ' + side
      );
    }
    player.seek(1848.565);
  }
  tap('[data-layer="states"]');
  check(!find('.mapState') && !find('.battleCard'), 'quick state toggle');
  tap('[data-layer="states"]');
  tap('#quickLayers [data-a="mapOptions"]');
  check(find('#sheetTitle').textContent === '地图事件', 'quick settings');
  check(frame.contentDocument.querySelectorAll('.mapCheck').length === 7, 'seven public events');
  tap('.mapTabs [data-group="skill"]');
  tap('.mapModes [data-mode="ultimate"]');
  runCases('filter', {find, check});
  tap('.mapModes [data-mode="default"]');
  runCases('disable', {tap, find, frame, check});
  tap('.mapTabs [data-group="item"]');
  const search = find('#findItem');
  runCases('search', {find, check, search});
  runCases('alias', {find, check, search});
  tap('.mapTabs [data-group="state"]');
  tap('[data-category="control"]');
  check(!find('.mapState.state0'), 'control category');
  tap('.mapModes [data-mode="default"]');
  tap('[data-a="close"]');
  const mapElement = find('.map'),
    layer = find('.mapLayer');
  const capture = mapElement.setPointerCapture;
  // Script-generated IDs are not platform pointers. Production capture is
  // covered separately by the touch replay in capture-battle.cjs.
  mapElement.setPointerCapture = () => {};
  const send = (type, id, x, y) => {
    const r = mapElement.getBoundingClientRect();
    mapElement.dispatchEvent(
      new player.PointerEvent(type, {
        bubbles: true,
        pointerId: id,
        pointerType: 'touch',
        clientX: r.left + x * r.width,
        clientY: r.top + y * r.height
      })
    );
  };
  send('pointerdown', 11, 0.44, 0.54);
  send('pointerdown', 12, 0.56, 0.54);
  send('pointermove', 11, 0.19, 0.54);
  send('pointermove', 12, 0.81, 0.54);
  send('pointerup', 11, 0.19, 0.54);
  send('pointerup', 12, 0.81, 0.54);
  check(
    Math.abs(layer.getBoundingClientRect().width / mapElement.getBoundingClientRect().width - 0.62 / 0.12) < 0.05,
    'continuous pinch'
  );
  const old = layer.style.transform;
  send('pointerdown', 13, 0.5, 0.5);
  send('pointermove', 13, 0.57, 0.62);
  send('pointerup', 13, 0.57, 0.62);
  const manual = layer.style.transform;
  check(old !== manual, 'drag');
  mapElement.dispatchEvent(new player.MouseEvent('click', {bubbles: true, detail: 1}));
  check(find('#card').hidden, 'drag selected a hero');
  player.setView('rad');
  player.seek(1848.7);
  player.selectHero(2);
  check(layer.style.transform === manual, 'camera lost on view, seek or hero selection');
  player.selectHero(null);
  player.setView('all');
  mapElement.setPointerCapture = capture;
  // Use real local WebP decoding and check all seams on a copy. Readback
  // on the production canvas itself can change Chromium's drawing backend.
  const probe = document.createElement('canvas'),
    reader = probe.getContext('2d', {willReadFrequently: true});
  let covered = false;
  for (let attempt = 0; attempt < 120 && !covered; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 25));
    if (terrain.hidden || !terrain.width) continue;
    probe.width = terrain.width;
    probe.height = terrain.height;
    reader.drawImage(terrain, 0, 0);
    const pixels = reader.getImageData(0, 0, probe.width, probe.height).data;
    covered = pixels.every((v, i) => i % 4 !== 3 || v === 255);
  }
  check(covered && terrain.width <= 1440, 'HD map incomplete after pinch and drag');
  check(player.getComputedStyle(terrain).filter === player.getComputedStyle(find('.map-bg')).filter, 'tile brightness');
  tap('#zoomMap');
  check(layer.style.transform.includes('scale(1)'), 'one tap reset');
  check(terrain.hidden && !terrain.width && !terrain.height, 'HD canvas not released on zoom reset');
  mapElement.setPointerCapture = () => {};
  send('pointerdown', 14, 0.47, 0.5);
  send('pointerdown', 15, 0.53, 0.5);
  send('pointermove', 14, 0.07, 0.5);
  send('pointermove', 15, 0.93, 0.5);
  send('pointerup', 14, 0.07, 0.5);
  send('pointerup', 15, 0.93, 0.5);
  mapElement.setPointerCapture = capture;
  check(layer.style.transform.includes('scale(8)'), 'pinch should stop at 8x');
  // A tap after a drag may arrive without a compatibility click.
  const zoomButton = find('#zoomMap');
  const touchZoom = (type, ...xs) =>
    zoomButton.dispatchEvent(
      new player.TouchEvent(type, {
        bubbles: true,
        cancelable: true,
        touches: xs.map((clientX, identifier) => new player.Touch({target: zoomButton, clientX, clientY: 20, identifier}))
      })
    );
  touchZoom('touchstart', 10);
  touchZoom('touchmove', 35);
  touchZoom('touchend');
  check(layer.style.transform.includes('scale(8)'), 'sliding off zoom triggered a tap');
  touchZoom('touchstart', 10);
  check(
    !touchZoom('touchend') && terrain.hidden && layer.style.transform.includes('scale(1)'),
    'touch reset or duplicate click suppression failed'
  );
  for (const [w, h] of [
    [320, 640],
    [360, 800],
    [393, 852],
    [412, 915]
  ]) {
    frame.width = w;
    frame.height = h;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const doc = frame.contentDocument;
    const box = mapElement.getBoundingClientRect(),
      size = Math.max(21, Math.min(32, box.width * 0.084));
    tap('#mapLayers');
    for (const button of doc.querySelectorAll('#quickLayers button')) {
      const rect = button.getBoundingClientRect();
      check(
        rect.left >= box.left &&
          rect.right <= box.right &&
          rect.top >= box.top &&
          rect.bottom <= box.bottom &&
          button.contains(doc.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)),
        'clipped layer switch ' + w
      );
    }
    tap('#mapLayers');
    for (const [x, y] of [
      [0, 0],
      [box.width, 0],
      [0, box.height],
      [box.width, box.height],
      [box.width / 2, box.height + 1],
      [box.width / 2, box.height / 2]
    ]) {
      const pins = Array.from({length: 10}, (_, i) => ({x, y, u: x, v: y, i}));
      player.spreadPins(pins, box.width, box.height, size);
      for (const p of pins) {
        check(p.x === x && p.y === y && p.u > 0 && p.u < box.width && p.v > 0 && p.v < box.height, 'bad world anchor ' + w);
        for (const q of pins) if (p !== q) check(Math.hypot(p.u - q.u, p.v - q.v) >= size - 0.1, 'crowded edge ' + w);
      }
    }
    player.seek(1848.565);
    const held = find('.marker');
    player.seek(1848.575);
    check(held.isConnected && find('.marker') === held, 'playback replaced pressed marker');
    for (const time of [1848.565, 2476, 2478.6, 2480.9]) {
      player.seek(time);
      const map = mapElement.getBoundingClientRect();
      check(
        map.width >= 150 && map.bottom <= find('#roster').getBoundingClientRect().top + 1,
        'map or roster clipped ' + w
      );
      check(
        find('.toolbar').getBoundingClientRect().bottom <= h + 1 && doc.body.scrollWidth <= w + 1,
        'controls clipped ' + w
      );
      for (const pin of doc.querySelectorAll('.marker')) {
        const r = pin.getBoundingClientRect();
        check(
          pin.contains(doc.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)),
          'obscured hero at ' + w + ' ' + time
        );
      }
      for (const tag of doc.querySelectorAll('.battleLabel,.battleCard')) {
        const r = tag.getBoundingClientRect();
        check(
          r.x >= map.x - 1 && r.right <= map.right + 1 && r.bottom <= map.bottom + 1 && r.y >= map.y - 1,
          'clipped label at ' + w
        );
      }
    }
  }
  frame.width = 360;
  frame.height = 800;
  await new Promise(resolve => requestAnimationFrame(resolve));
  player.seek(0);

  find('#forward').click();
  find('#back').click();
  await ready('.record .mainlink');
  check(!find('.welcome'), 'Onboarding still visible after import');
  stack('.titleRow', '.resume', '#controls', '.record');
  controls('#tabs button');
  controls('#categories button');
  controls('.titleRow button');
  controls('.resume .matchActions button');
  controls('.record .matchActions button');
  check(find('.record .matchActions').textContent.includes('继续 00:05'), 'Library lost replay time');
  fits('.matchActions,.matchActions button,.record,.resume');
  check(find('.rosters').querySelectorAll('.pick').length === 10, 'Library roster incomplete');
  find('[data-a="settings"]').click();
  visible('#steam');
  find('[data-a="close"]').click();
  find('.record [data-a^="report:"]').click();
  await ready('.tabs button');
  check(frame.contentWindow.innerWidth === 360 && frame.contentWindow.innerHeight === 800, 'Wrong viewport');
  check(find('[data-mode="report"][aria-current="page"]') && !find('.btm'), 'Report must be a peer of replay');
  const panels = ['.miniGraph', '.boardline', '#trend', '.evt', '#breakdown .seg'];
  for (const [i, selector] of panels.entries()) {
    result.textContent = 'Checking ' + selector;
    find('[data-a="tab:' + i + '"]').click();
    stack('.reportHead', '.tabs', ...(i === 3 ? ['.evtHead'] : []), '.reportBody');
    check(!!find('.scoreBanner.compact') === (i !== 0), 'Incorrect score layout');
    controls('.modes button');
    controls('.tabs button');
    visible(selector);
    const body = find('.reportBody');
    check(body.scrollWidth <= body.clientWidth + 1, selector + ' causes horizontal overflow');
    if (i === 3) {
      controls('.chipbar button:nth-child(-n+5)');
      controls('.chipbar button:nth-child(n+6)');
      runCases('objective', {find, visible});
      find('[data-a="filter:all"]').click();
    }
    if (i === 2)
      for (const mode of [0, 1, 2, 3]) {
        find('[data-a="mode:' + mode + '"]').click();
        visible('#trend');
        visible('[data-a="goto"]');
        check(!find('#chartDetail .evt, [data-a="pick:compare"], [data-a="onlyHero"]'), 'Unexpected chart filters');
        if (mode < 2) continue;
        const list = find('#chartRanks'),
          svg = find('#trend');
        check(list.children.length === 10 && svg.querySelectorAll('.trendLine').length === 10, 'Incomplete rankings');
        check(
          find('.rankHead').children.length === 2 && !list.querySelector('small,.crest'),
          'Unexpected gap column or crest'
        );
        const style = el => frame.contentWindow.getComputedStyle(el);
        const ink = style(frame.contentDocument.body).color;
        const teams = {rad: style(find('.teamname.rad')).color, dire: style(find('.teamname.dire')).color};
        const colors = new Map(Array.from(list.children, b => [b.id, b.style.getPropertyValue('--line')]));
        const lastTime = Number(svg.getAttribute('aria-valuenow'));
        svg.dispatchEvent(new frame.contentWindow.KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true}));
        check(Number(svg.getAttribute('aria-valuenow')) < lastTime, 'Chart cursor failed to move');
        let previous = Infinity;
        for (const row of list.children) {
          const hero = row.querySelector('.person');
          check(
            style(hero).color === teams[hero.classList.contains('rad') ? 'rad' : 'dire'],
            'Missing faction color ' + row.id
          );
          check(style(row.querySelector('b')).color === ink, 'Rank value should use body text color ' + row.id);
          check(row.querySelector('i').getBoundingClientRect().width > 0, 'Missing curve swatch ' + row.id);
          const v = Number(row.querySelector('b').textContent.replace(/,/g, ''));
          check(
            v <= previous && colors.get(row.id) === row.style.getPropertyValue('--line'),
            'Unstable chart order or color'
          );
          previous = v;
        }
        fits('#chartRanks button');
        check(body.scrollWidth <= body.clientWidth + 1, 'Rankings wider than screen');
      }
  }

  find('[data-a="tab:2"]').click();
  find('[data-a="mode:4"]').click();
  controls('[data-a^="mode:"]');
  visible('.eqHead');
  const rail = find('.eqRail');
  check(rail.querySelectorAll('.eqHero').length === 10, 'missing timeline rows');
  const pinned = visible('.eqHero').left;
  rail.scrollLeft = rail.scrollWidth;
  check(Math.abs(visible('.eqHero').left - pinned) < 1, 'timeline heroes moved');
  check(!find('[data-a="eq:fit"],[data-a="eq:in"],[data-a="eq:out"]'), 'zoom controls still visible');
  const width = rail.scrollWidth;
  const labels = () =>
    Array.from(find('.eqAxis').querySelectorAll('span'))
      .slice(0, 5)
      .map(e => e.textContent)
      .join(' ');
  check(labels() === '0′ 3′ 6′ 9′ 12′', 'equipment clock ticks');
  rail.scrollLeft = 0;
  const pile = find('.eqPoint.stacked');
  check(pile.querySelectorAll('.replay-art').length === 2 && !pile.querySelector('b'), 'stack artwork');
  pile.click();
  check(find('.eqJump').textContent.includes('看这波') && find('.eqDetail+.eqDetail'), 'equipment tap should open records');
  find('[data-a="close"]').click();
  find('[data-a="eq:all"]').click();
  check(rail.scrollWidth === width, 'toggling consumables shifted the clock');
  find('[data-a="tab:1"]').click();
  controls('[data-a^="board:"]');
  find('[data-a="board:0"]').click();
  const gear = find('.gear');
  check(gear.querySelectorAll('.gearBag .replay-art').length === 3, 'missing backpack slots');
  check(gear.querySelectorAll('.aghLight').length === 2 && !gear.textContent.includes('正反补'), 'missing upgrades');
  check(gear.scrollWidth <= gear.clientWidth + 1, 'inventory overflow');
  find('[data-a="board:4"]').click();
  visible('.routePoint');
  const route = find('.skillRoute .eqRail'),
    x = visible('.eqHero').left;
  check(route.scrollWidth === width && labels() === '0′ 3′ 6′ 9′ 12′', 'skill clock differs from equipment');
  route.scrollLeft = route.scrollWidth;
  check(Math.abs(visible('.eqHero').left - x) < 1, 'skill portraits moved');
  find('.routePoint>.talent:not(.attr)').click();
  check(find('#sheet .otherTalent') && find('#sheet .eqJump'), 'missing selected or alternate talent');
  find('[data-a="close"]').click();
  find('[data-a="board:5"]').click();
  visible('.talentTree');
  check(frame.contentDocument.querySelectorAll('.talentTree').length === 10, 'missing talent trees');
  find('[data-a="tree:5"]').click();
  visible('#talents-5 .treeHead');
  find('#talents-5 .talentPick.later').click();
  check(find('#sheet .learnDetail').textContent.includes('后补'), 'later talent details missing');
  find('[data-a="close"]').click();
  check(find('.reportBody').scrollWidth <= find('.reportBody').clientWidth + 1, 'board overflow');
  for (const id of [1, 2, 3]) {
    find('[data-a="board:' + id + '"]').click();
    controls('.statChoices button', 44, 40);
    visible('.statRow');
  }
  find('.statRow').click();
  controls('.profileMenu button');
  for (const id of [1, 2, 3]) {
    find('[data-a="profile:0:' + id + '"]').click();
    visible(id === 3 ? '.versus' : '.buildStep');
  }
  find('[data-a="close"]').click();
  find('[data-a="tab:3"]').click();
  // Exercise real navigation and load the full controls for a selected event.
  find('.evt').click();
  await ready('#jump:not([hidden])');
  if (!find('#card').hidden) find('#all').click();
  roster();
  stack('.controlHead', '.scrub', '.trackCaption', '.toolbar');
  controls('.toolbar button');
  const map = visible('.map');
  check(map.width > 200 && map.height > 200, 'Map collapsed');
  check(find('#play').getAttribute('aria-label') === '播放', 'Event did not start paused');
  check(!find('#card [data-a="details"]'), 'Duplicate hero sheet');
  check(find('#dots .marker img[src^="assets/minimap/"]'), 'Missing minimap icons');
  check(!find('#roster img[src^="assets/minimap/"]'), 'Roster portraits changed');
  visible('#jump');
  visible('#rangeToggle');
  visible('#play');
  visible('#events');
  result.textContent =
    'Battle layers, camera, pins at 320/360/393/412px, import, library, report ×5 and replay at 360×800. Map ' +
    Math.round(map.width) +
    '×' +
    Math.round(map.height) +
    ', toolbar bottom ' +
    Math.round(visible('.toolbar').bottom) +
    'px.';
  result.id = 'passed';
}

function serve(replay, done) {
  const web = path.resolve(__dirname, '../web');
  const {id, heroNames, teams, kda, scores, winner, duration} = JSON.parse(fs.readFileSync(replay, 'utf8'));
  const card = JSON.stringify({id, heroNames, teams, kda, scores, winner, duration}).replace(/</g, '\\u003c');
  // Match MainActivity.openImportedReplay and keep the mock library on navigation.
  const bridge = `<script>
    const matches=JSON.parse(sessionStorage.getItem('test.matches')||'[]');
    window.DotaAndroid={
      replayLibrary:()=>JSON.stringify({matches,totalBytes:0}),
      canImportReplay:()=>true, canImportOriginalReplay:()=>true, downloadReplay(){},
      importOriginalReplay(){
        matches.push(${card});
        sessionStorage.setItem('test.matches',JSON.stringify(matches));
        location.href='replay.html?source=import&matchId='+matches[0].id+'&resume=1';
      }
    };
  </script>`;
  const files = new Map([['/import/' + id + '/replay.json', replay]]);
  for (const file of [
    'index.html',
    'replay.html',
    'art.css',
    'common.css',
    'report.css',
    'replay.css',
    'library.html',
    'library.css',
    'landscape.webp',
    'library.js',
    ...player.files(),
    'battle.css',
    'battle-kez.css',
    'report.js',
    'report-player.js',
    'report-player.css',
    'talents.js',
    'equipment.js',
    'equipment.css',
    'breakdown.js',
    'breakdown.css'
  ])
    files.set('/' + file, path.join(web, file));
  const types = {
    html: 'text/html',
    js: 'text/javascript',
    css: 'text/css',
    json: 'application/json',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    png: 'image/png',
    svg: 'image/svg+xml'
  };
  return http.createServer((req, res) => {
    const url = req.url.split('?')[0];
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'"
    );
    if (url === '/result' && req.method === 'POST') {
      let body = '';
      req.setEncoding('utf8');
      req.on('data', chunk => {
        if (body.length < 4096) body += chunk;
      });
      req.on('end', () => {
        res.end();
        done(body);
      });
      return;
    }
    if (url === '/library.html') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.end(fs.readFileSync(files.get(url), 'utf8').replace('<script src="data.js">', s => bridge + s));
    }
    if (url === '/') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.end(`<!doctype html><meta charset="utf-8">
        <iframe width="360" height="800" style="border:0" src="/library.html"></iframe>
        <pre>Starting</pre>
        <script>(${checkLayout})(${cases.browserRules()}).catch(e=>document.querySelector('pre').textContent=e.stack)
          .finally(()=>fetch('/result',{method:'POST',body:(document.querySelector('#passed')?'PASS ':'ERROR ')+document.querySelector('pre').textContent}))</script>`);
    }
    const file = /^\/assets\/(?:[\w-]+\/)*[\w-]+\.(?:json|png|webp|jpe?g|svg)$/.test(url)
      ? path.join(web, url)
      : files.get(url);
    if (!file) return res.writeHead(404).end();
    res.setHeader('Content-Type', types[path.extname(file).slice(1)]);
    fs.createReadStream(file)
      .on('error', () => res.writeHead(404).end())
      .pipe(res);
  });
}

async function run() {
  const replay = path.resolve(process.argv[2] || 'data/replay.json');
  fs.accessSync(replay, fs.constants.R_OK);
  let done;
  const result = new Promise(resolve => {
    done = resolve;
  });
  const server = serve(replay, done);
  let browser, timer;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dota-layout-'));
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    // Avoid Chrome's virtual-time clock stalling on animated nested
    // documents after navigating from the report back to a replay.
    browser = spawn(
      process.env.CHROME_BIN || 'google-chrome',
      [
        '--headless',
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--disable-background-networking',
        '--no-first-run',
        '--hide-scrollbars',
        '--user-data-dir=' + dir,
        '--window-size=800,1000',
        'http://127.0.0.1:' + server.address().port + '/'
      ],
      {stdio: 'ignore'}
    );
    browser.once('error', e => done('Chrome: ' + e.message));
    browser.once('exit', code => done('Chrome exited before the layout checks: ' + code));
    timer = setTimeout(() => done('Mobile layout test timed out'), 90000);
    const message = await result;
    if (!message.startsWith('PASS ')) throw Error(message);
    console.log(message);
  } finally {
    clearTimeout(timer);
    if (browser?.pid && browser.exitCode === null && browser.signalCode === null) {
      const exited = new Promise(resolve => browser.once('exit', resolve));
      browser.kill();
      await exited;
    }
    server.close();
    server.closeAllConnections();
    // Chrome helpers can finish writing the profile after the main process
    // exits. Async recursive removal retries ENOTEMPTY on Linux too.
    await fs.promises.rm(dir, {recursive: true, force: true, maxRetries: 8, retryDelay: 125});
  }
}
run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
