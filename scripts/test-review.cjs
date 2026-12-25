'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const sources = ['data.js', 'common.js'].map(name => new vm.Script(
  fs.readFileSync(path.join(__dirname, '../web', name), 'utf8'), {filename: name}
));

function storage() {
  const entries = new Map();
  return {
    getItem: k => entries.get(k) ?? null,
    setItem: (k, value) => entries.set(k, String(value)),
    removeItem: k => entries.delete(k)
  };
}
const localStorage = storage();
const nativeWrites = [];
function openView(location = {search:''}) {
  const ctx = vm.createContext({
    localStorage, sessionStorage: storage(), URL, URLSearchParams, location,
    DotaAndroid: {saveReplayPosition: (id,t) => nativeWrites.push([id,t])}
  });
  ctx.window = ctx;
  for (const script of sources) script.runInContext(ctx);
  return vm.runInContext('Review', ctx);
}

function identityAndStorage() {
  let review = openView();
  // Adjacent SteamID64 values are indistinguishable if converted to JS Number.
  const steam = id => String(76561197960265728n + BigInt(id));
  for (const id of ['1', '100000000', '100000001', '4294967294']) {
    assert.equal(review.account(id), id);
    assert.equal(review.account(steam(id)), id);
  }
  for (const invalid of [null, 42, '', '0', '-1', '1.2', '1e6', 'abcd', '4294967295', steam(0), steam(4294967295)]) {
    assert.equal(review.account(invalid), null);
  }
  const match = {
    id:'9165034472', duration:1200, builtin:false,
    heroNames:['axe','invoker','windrunner'], teams:[2,2,3],
    steamIds:[steam(100000000), null, steam(100000001)]
  };
  const sample = {...match, builtin:true};
  const old = {...match, id:'9165234123', steamIds:undefined};
  assert.equal(review.me(match), -1);
  review.setAccounts([steam(100000000), '100000001']);
  assert.equal(review.me(match), -1, 'two configured accounts in one match require selection');
  review.mark(match, 1);
  assert.equal(review.me(match), 1);
  assert.equal(review.me(sample), -1, 'manual selection stays on the selected copy');
  review.mark(match, -1);
  review.setAccounts(['100000001']);
  assert.throws(() => review.setAccounts(['-1']));
  assert.equal(review.me(match), 2);
  assert.equal(review.me(old), -1);
  assert.equal(review.progress({...old,resume:78.5}).t, 78.5, 'recover pre-upgrade progress');
  review.mark(old, 0);
  assert.equal(review.me(old), 0, 'manual selection supports slot zero');
  const clip = {t:405, h:2, v:'dire', title:'高地进场'};
  review.save(match, {t:413,h:2,v:'dire',filter:'death',focus:2,windowAt:404});
  review.save(sample, {t:155,h:0,v:'rad'});
  assert.deepEqual(nativeWrites, [[match.id,413]], 'built-in playback never touches the imported native record');
  assert.equal(review.toggleClip(match, clip), true);
  assert.equal(review.clips(sample).length, 0);

  review = openView();
  assert.equal(review.me(match), 2);
  assert.equal(review.me(old), 0);
  const position = review.progress(match);
  assert.equal(position.t, 413);
  assert.equal(position.h, 2);
  assert.equal(position.v, 'dire');
  assert.equal(position.filter, 'death');
  assert.equal(position.focus, 2);
  assert.equal(position.windowAt, 404);
  assert.equal(review.progress(sample).t, 155);
  const reordered = {...match, heroNames:[...match.heroNames].reverse(), steamIds:[...match.steamIds].reverse()};
  assert.equal(review.progress(reordered).h, 0, 'follow the saved hero if slots are reordered');
  assert.equal(review.progress(reordered).focus, 0);
  assert.equal(review.clips(reordered)[0].h, 0);
  assert.equal(review.clips(match).length, 1);
  for (const [key,value] of Object.entries(clip)) assert.equal(review.clips(match)[0][key], value);
  assert.equal(review.toggleClip(match, clip), false);
  assert.equal(review.clips(match).length, 0);
  review.toggleClip(match, clip);
  review.forget(match);
  review.forget(old);
  review = openView();
  assert.equal(review.me(old), -1);
  assert.equal(review.me(match), 2, 'deleting one replay keeps account preferences');
  assert.equal(review.clips(match).length, 0);
  assert.equal(review.progress(match)?.t ?? 0, 0);
  assert.equal(review.progress(sample).t, 155, 'built-in and imported copies have independent history');
  const route = {search:''};
  const selection = {t:393.9,h:0,v:'rad',from:'report',tick:19058,eventId:'19058:0',filter:'death',focus:0,windowAt:403.9};
  openView(route).play(match, selection);
  const url = new URL(route.href, 'https://dota-replay.local/');
  assert.equal(url.pathname, '/replay.html');
  assert.equal(url.searchParams.get('matchId'), match.id);
  assert.equal(url.searchParams.get('source'), 'import');
  assert.ok(!url.search.includes(match.steamIds[0]) && !url.search.includes(match.steamIds[2]));
  const restored = openView(url).start(match);
  for (const [key,value] of Object.entries(selection)) assert.equal(restored[key], value, key + ' after report jump');
  console.log('PASS account conversion, manual selection, history, bookmarks and deletion isolation');
}

function legacyEvents() {
  const review = openView();
  // Older JSON may omit score/respawn streams and use tower_death.
  const match = {
    heroNames:['axe','invoker'],teams:[2,3],duration:300,frames:[],
    events:[
      [1,-1,'death','axe','invoker'],
      [2,0,'death','axe','invoker'],
      [3,1,'death','axe','npc_dota_creep_badguys_melee'],
      [4,60,'tower_death','invoker','npc_dota_goodguys_tower1_top'],
      [5,61,'tower','axe','npc_dota_badguys_tower1_mid'],
      [6,110,'ability','invoker','axe'],
      [7,300,'death','invoker','axe'],
      [8,301,'death','invoker','axe']
    ]
  };
  const ticks = opts => Array.from(review.filterEvents(match, opts), e => e[0]);
  assert.deepEqual(ticks({filter:'all'}), [2,4,5,7]);
  assert.deepEqual(ticks({filter:'death',focus:0}), [7]);
  assert.deepEqual(ticks({filter:'kill',focus:0}), [2]);
  assert.deepEqual(ticks({filter:'tower'}), [4,5]);
  assert.deepEqual(ticks({filter:'shield'}), []);
  assert.deepEqual(ticks({filter:'all',windowAt:0}), [2,4]);
  assert.equal(match.events[3][2], 'tower_death', 'event normalization leaves the combat log intact');
  console.log('PASS legacy logs, tower aliases, playback bounds and time zero');
}

function bundledMatch(file) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(data.id, '9165034472', 'pass the bundled replay.json');
  const review = openView();
  const events = (filter,focus=-1,windowAt=null) =>
    review.filterEvents(data, {filter,focus,windowAt});
  const ticks = rows => Array.from(rows, row => row[0]);
  const all = events('all');
  const kills = events('kill');
  const deaths = events('death');
  const towers = events('tower');
  const shields = events('shield');
  assert.equal(kills.length, 98);
  assert.equal(deaths.length, 99);
  assert.equal(towers.length, 14);
  assert.deepEqual(ticks(shields), [62782,86446]);
  const legacy = {...data, respawnEvents: undefined};
  assert.deepEqual(ticks(review.filterEvents(legacy, {filter:'shield'})), ticks(shields));
  assert.equal(review.filterEvents(legacy, {filter:'death'}).length, 99);
  assert.deepEqual(ticks(events('shield', 4)), [62782]);
  assert.deepEqual(ticks(events('shield', 2)), [86446]);
  assert.equal(all.length, deaths.length + towers.length + shields.length);
  assert.equal(new Set(Array.from(all, e => e.eventId)).size, all.length);
  assert.ok(all.every((e, i) => !i || all[i-1][1] <= e[1]));
  for (let slot = 0; slot < data.heroNames.length; slot++) {
    const name = data.heroNames[slot];
    const byKiller = events('kill', slot);
    const byVictim = events('death', slot);
    assert.equal(byKiller.length, data.summary[slot][1], name + ' kill count');
    assert.equal(byVictim.length, data.summary[slot][2], name + ' death count');
    assert.ok(byKiller.every(event => event.credit === slot));
    assert.ok(byVictim.every(event => event[4] === name));
  }
  // The combat-log actor can differ from the hero credited on the scoreboard.
  assert.ok(ticks(events('kill', 0)).includes(41252), 'Invoker forged spirit');
  for (const tick of [42460,87062]) assert.ok(ticks(events('kill', 8)).includes(tick), 'Shadow Demon credit');
  assert.ok(ticks(deaths).includes(22516) && !ticks(kills).includes(22516), 'neutral creep death');
  for (const tick of ticks(shields)) assert.ok(!ticks(kills).includes(tick) && !ticks(deaths).includes(tick));
  for (const time of [0,404,1861.4,data.duration]) {
    const nearby = rows => ticks(rows.filter(e => Math.abs(e[1] - time) <= 60));
    assert.deepEqual(ticks(events('all', -1, time)), nearby(all));
    assert.deepEqual(ticks(events('death', 1, time)), nearby(events('death', 1)));
  }
  console.log('PASS 10 hero scorecards, 98 kills, 99 deaths, 14 towers, 2 Aegis breaks and time windows');
}

identityAndStorage();
legacyEvents();
if (process.argv[2]) bundledMatch(process.argv[2]);
