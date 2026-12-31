'use strict';
require('./build-player.cjs').ensure();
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
function openView(location = {search:''}, input = null) {
  const ctx = vm.createContext({
    localStorage, sessionStorage: storage(), URL, URLSearchParams, location,
    DotaAndroid: {saveReplayPosition: (id,t) => nativeWrites.push([id,t])}
  });
  ctx.window = ctx;
  for (const script of sources) script.runInContext(ctx);
  // Compact exports must use the same frame expansion as Replay.get().
  if (input) vm.runInContext('Replay.expandFrames', ctx)(input);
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
    id:'9165034472', duration:1200,
    heroNames:['axe','invoker','windrunner'], teams:[2,2,3],
    steamIds:[steam(100000000), null, steam(100000001)]
  };
  // Upgrade with both a former demo and a real import of the same match.
  const retired='review.sample.'+match.id+'.';
  localStorage.setItem(retired+'self',JSON.stringify({h:1,key:'invoker'}));
  localStorage.setItem(retired+'position',JSON.stringify({t:155,h:0,v:'rad'}));
  localStorage.setItem(retired+'clips',JSON.stringify([{h:1,t:23,v:'all',title:'旧示例'}]));
  const old = {...match, id:'9165234123', steamIds:undefined};
  assert.equal(review.me(match), -1);
  assert.equal(review.progress(match),null);
  assert.equal(review.clips(match).length,0);
  review.setAccounts([steam(100000000), '100000001']);
  assert.equal(review.me(match), -1, 'two configured accounts in one match require selection');
  review.mark(match, 1);
  assert.equal(review.me(match), 1);
  const imported=openView({search:'?source=import&matchId='+match.id});
  const fullMatch={...match,frames:[[0,0,[]]]};
  const autoRoute='?source=import&matchId='+match.id+'&resume=1';
  const fresh=openView({search:autoRoute}).start(fullMatch);
  assert.equal(fresh.t,0);
  assert.equal(fresh.detail,false);
  assert.equal(review.lastMode(match),'replay');
  imported.rememberMode(fullMatch,'report');
  assert.equal(review.lastMode(match),'report');
  assert.equal(review.lastMode(old),'replay');
  assert.equal(imported.me(fullMatch),1,'library selection reaches imported replay');
  review.mark(match, -1);
  review.setAccounts(['100000001']);
  assert.throws(() => review.setAccounts(['-1']));
  assert.equal(review.me(match), 2);
  assert.equal(review.me(old), -1);
  assert.equal(review.progress({...old,resume:78.5}).t, 78.5, 'recover pre-upgrade progress');
  review.mark(old, 0);
  assert.equal(review.me(old), 0, 'manual selection supports slot zero');
  assert.equal(review.start(old).v,'rad','manual hero selects own side');
  assert.equal(review.start(match).v,'dire','Steam identity selects own side');
  assert.equal(review.start({...old,id:'42'}).v,'all','unidentified games use full-map view');
  const clip = {t:405, h:2, v:'dire', detail:true, title:'高地进场'};
  review.save(match, {t:413,h:2,v:'dire',detail:true,filter:'death',focus:2,opponent:0,windowAt:404});
  const duplicate=openView({search:autoRoute}).start(fullMatch);
  assert.equal(duplicate.t,413);
  assert.equal(duplicate.detail,true);
  assert.equal(openView({search:autoRoute+'&t=0'}).start(fullMatch).t,0);
  assert.deepEqual(nativeWrites, [[match.id,413]]);
  assert.equal(review.toggleClip(match, clip), true);
  assert.equal(imported.clips(fullMatch)[0].title,clip.title);
  assert.equal(imported.progress(fullMatch).t,413);
  assert.equal(JSON.parse(localStorage.getItem('review.import.'+match.id+'.position')).t,413);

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
  assert.equal(position.opponent, 0);
  const reordered = {...match, heroNames:[...match.heroNames].reverse(), steamIds:[...match.steamIds].reverse()};
  assert.equal(review.progress(reordered).h, 0, 'follow the saved hero if slots are reordered');
  assert.equal(review.progress(reordered).focus, 0);
  assert.equal(review.clips(reordered)[0].h, 0);
  assert.equal(review.progress(reordered).opponent,2,'opponent follows the hero, not the slot');
  assert.equal(review.clips(match).length, 1);
  for (const [key,value] of Object.entries(clip)) assert.equal(review.clips(match)[0][key], value);
  const board={...clip,detail:false};
  assert.equal(review.toggleClip(match,board),true,'board and hero bookmarks are distinct');
  assert.equal(review.toggleClip(match,{...board,h:1}),false,'the board has no selected hero');
  assert.equal(review.clips(match).length,1);
  const full={...clip,v:'all'};
  assert.equal(review.toggleClip(match, full),true,'same hero and time, another view');
  assert.equal(review.clips(match).length,2);
  assert.equal(review.toggleClip(match, full),false);
  assert.equal(review.clips(match)[0].v,'dire');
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
  assert.equal(imported.progress(fullMatch),null);
  const route = {search:''};
  const selection = {t:393.9,h:0,v:'rad',detail:true,from:'report',tick:19058,eventId:'19058:0',filter:'death',focus:0,opponent:2,windowAt:403.9};
  openView(route).play(match, selection);
  const url = new URL(route.href, 'https://dota-replay.local/');
  assert.equal(url.pathname, '/replay.html');
  assert.equal(url.searchParams.get('matchId'), match.id);
  assert.equal(url.searchParams.get('source'), 'import');
  assert.ok(!url.search.includes(match.steamIds[0]) && !url.search.includes(match.steamIds[2]));
  const restored = openView(url).start(match);
  for (const [key,value] of Object.entries(selection)) assert.equal(restored[key], value, key + ' after report jump');
  const page=openView(route);
  page.save(match,{t:1,h:2,v:'all'});
  page.play(match,{t:70});
  assert.equal(new URL(route.href,'https://dota-replay.local/').searchParams.get('v'),'all','explicit full map persists');
  page.save(match,{t:71,h:0,v:'rad'});
  assert.equal(page.start(match).v,'rad','preserve the previous viewing side when none specified');
  page.play(match,clip);
  assert.equal(new URL(route.href,'https://dota-replay.local/').searchParams.get('v'),'dire','clip takes precedence');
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

function milestones() {
  const r=openView();
  const heroes = (...items)=>[[0,0,10,10,1,1,1,15,items]];
  const d={heroNames:['axe','invoker','lich'],teams:[2,3,3],duration:30,
    frames:[[0,0,heroes('boots',null,null,null,null,null,'blink')],
      [30,1,heroes('boots',['item_blink'])],[60,2,heroes('blink','boots')],
      [90,3,heroes('blink','dust')],[120,4,heroes('boots','item_blink')]],
    respawnEvents:[[30,1,0,5],[60,2,0,0,'buyback'],[60,2,0,0,'buyback'],[90,3,4,0,'buyback']],
    events:[[30,1,'death','invoker','axe'],[90,3,'death','axe','invoker'],[90,3,'death','axe','lich']]};
  const rows=opts=>Array.from(r.filterEvents(d,opts),e=>e.eventId);
  assert.deepEqual(rows({filter:'gear'}),['gear-30-0-blink','gear-90-0-dust']);
  assert.deepEqual(rows({filter:'gear',focus:1}),[]);
  assert.deepEqual(rows({filter:'buyback'}),['buyback-60-0']);
  assert.deepEqual(rows({filter:'all'}),['30-0','buyback-60-0','90-1','90-2']);
  assert.deepEqual(rows({focus:0,opponent:1}),['30-0','90-1']);
  assert.deepEqual(rows({filter:'kill',focus:0,opponent:1}),['90-1']);
  assert.deepEqual(rows({filter:'death',focus:0,opponent:1}),['30-0']);
  assert.deepEqual(rows({filter:'kill',focus:0,opponent:-1}),['90-1','90-2']);
  assert.equal(r.events(d).length,6);
  for (const e of r.events(d).filter(e=>e[2]!=='death')) {
    assert.equal(e.target,0);assert.equal(e.credit,-1);assert.equal(e.actor,-1);
  }
  console.log('PASS first main slot, buybacks, paired opponents and stable event IDs');
}

function bundledMatch(file) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(data.id, '9165034472', 'pass the bundled replay.json');
  const review = openView(undefined, data);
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
  const buybacks=events('buyback'),gear=events('gear');
  assert.deepEqual(Array.from(buybacks,e=>e.target),[9,6,0,8,1]);
  const objectives=all.filter(e=>e.objective);
  assert.equal(all.length, deaths.length + towers.length + shields.length + buybacks.length+objectives.length);
  if(Array.isArray(data.objectives)){
    assert.deepEqual(ticks(events('roshan')),[62252,85462]);
    assert.deepEqual(ticks(events('roshan',2)),[62252]);
    assert.deepEqual(ticks(events('aegis')),[62610,85532]);
    assert.deepEqual(ticks(events('aegis',4)),[62610]);
    assert.deepEqual(ticks(events('barracks')),[88192,88198]);
    assert.deepEqual(Array.from(events('barracks'),e=>e.caption),['天辉中路近战兵营被摧毁','天辉中路远程兵营被摧毁']);
    assert.deepEqual(ticks(events('barracks',7)),[88192]);
    assert.equal(objectives.length,6);
  }
  const old={...data,objectives:undefined};
  assert.equal(review.filterEvents(old,{filter:'roshan'}).length,0);
  assert.deepEqual(Array.from(review.filterEvents(old,{filter:'aegis'}),e=>e.actor),[4,2]);
  assert.ok(!all.some(e=>e[2]==='gear'));
  const firstBlink=gear.find(e=>e.target===4&&e[5]==='blink');
  assert.equal(firstBlink[1],860.133,'Dragon Knight first carries Blink, distinct from purchase time');
  assert.equal(gear.length,new Set(Array.from(gear,e=>e.target+':'+e[5])).size);
  assert.deepEqual(ticks(review.filterEvents(data,{filter:'kill',focus:5,opponent:2})),[62416,68224,81276]);
  assert.equal(review.events(data).length,all.length+gear.length);
  assert.equal(new Set(Array.from(all, e => e.eventId)).size, all.length);
  assert.ok(all.every((e, i) => !i || all[i-1][1] <= e[1]));
  for (let slot = 0; slot < data.heroNames.length; slot++) {
    const name = data.heroNames[slot];
    const byKiller = events('kill', slot);
    const byVictim = events('death', slot);
    assert.equal(byKiller.length, data.summary[slot][1], name + ' kill count');
    assert.equal(byVictim.length, data.summary[slot][2], name + ' death count');
    assert.ok(byKiller.every(event => event.credit === slot));
    if (data.killsByOpponent) data.heroNames.forEach((_,opponent)=>{
      const duel=review.filterEvents(data,{filter:'kill',focus:slot,opponent});
      assert.equal(duel.length,data.killsByOpponent[slot][opponent],name+' vs '+data.heroNames[opponent]);
    });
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
milestones();
if (process.argv[2]) bundledMatch(process.argv[2]);
