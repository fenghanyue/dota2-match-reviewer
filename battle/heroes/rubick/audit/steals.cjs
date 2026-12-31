// Original 42-match steal denominator. The mechanism owner supplies
// secondary casts, icon exceptions and extra evidence for the copied skill.
'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');

async function report(dir, out, { sources, abilities, load }) {
  const [header, ...matches] = fs
    .readFileSync(path.join(__dirname, '../../../../scripts/fixtures/battle/tb-kunkka-rubick.csv'), 'utf8')
    .trim()
    .split(/\r?\n/);
  const heroes = header.split(',').slice(1);
  const spells = new Map(),
    native = new Map(),
    results = [],
    acquired = new Set();
  const layers = ['areas', 'flights', 'moves', 'channels', 'connections'];
  function time(ms) {
    return (
      [Math.floor(ms / 60000), Math.floor(ms / 1000) % 60].map((n) => String(n).padStart(2, '0')).join(':') +
      '.' +
      String(ms % 1000).padStart(3, '0')
    );
  }
  function count(map, k) {
    map.set(k, (map.get(k) || 0) + 1);
  }
  function audit(line) {
    const [id, ...expected] = line.split(','),
      d = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8')),
      b = d.battle;
    assert.equal(String(d.id), id);
    assert.deepEqual(
      heroes.map((h) => +d.heroNames.includes(h)),
      expected.map(Number),
      id
    );
    const who = d.heroNames.indexOf('rubick'),
      stolen = new Map();
    let attempts = 0,
      real = 0,
      sub = 0,
      toggles = 0,
      flights = 0;
    for (const [i, c] of b.casts.entries()) {
      const hero = d.heroNames[c[2]],
        key = b.names[c[1]];
      if (heroes.includes(hero) && sources.forOwner(hero).accepts(key, c[10])) count(native, key);
      if (who < 0 || c[2] !== who) continue;
      if (key === 'rubick_spell_steal') attempts++;
      if (!(c[10] & 1)) continue;
      if (!spells.has(key))
        spells.set(key, {
          times: 0,
          sub: 0,
          toggles: 0,
          scepter: 0,
          shard: 0,
          flights: 0,
          process: 0,
          cue: 0,
          gap: 0,
          sample: id + '@' + time(c[0]),
          layers: new Set()
        });
      const s = spells.get(key);
      s.times++;
      s.scepter += !!(c[10] & 2);
      s.shard += !!(c[10] & 4);
      if (sources.forKey(key)?.secondary?.(key)) {
        s.sub++;
        sub++;
      }
      if (c[10] & 24) {
        s.toggles++;
        toggles++;
      }
      stolen.set(i, { s, times: new Set([c[0], c[0] + 100]) });
    }
    // Probe only at evidence times. A spell held in the skill bar is never
    // counted as a cast. Do not credit a nearby hit or a same-name opponent.
    for (const field of ['regions', 'flights', 'moves', 'channels', 'connections']) {
      for (const r of b[field] || []) {
        const i = r[field === 'flights' ? 6 : 2],
          entry = stolen.get(i);
        if (!entry) continue;
        if (field === 'regions') {
          const key = b.names[b.casts[i][1]];
          const extra = sources.forKey(key)?.extraLayer?.(key, r);
          if (extra) entry.extra = extra;
        }
        if (field === 'flights') {
          flights++;
          entry.s.flights++;
        }
        const start = Math.max(r[0], b.casts[i][0], field === 'regions' ? r[14] || 0 : 0);
        entry.times.add(start);
        if (r[1] > start) entry.times.add(Math.floor((r[1] + start) / 2));
      }
    }
    const tokens = new Set();
    if (who >= 0) {
      const { at } = load(d);
      for (const [ms, i, spell] of b.spellSteals || []) {
        const key = b.names[spell];
        assert.ok(
          !tokens.has(i) &&
            abilities[key]?.name &&
            (abilities[key].icon || sources.forKey(key)?.missingIcon?.(key)),
          id + ' acquisition ' + key
        );
        tokens.add(i);
        acquired.add(key);
        const notice = (t, side) =>
          at(t / 1000, side).spellSteals.filter((m) => m.cast === i && m.key === key && m.actor === who);
        assert.equal(notice(ms, 'all').length, 1, id + ' missing ' + key + ' at ' + ms);
        assert.equal(notice(ms, d.teams[who] === 2 ? 'dire' : 'rad').length, 0, id + ' private ' + key);
        assert.equal(notice(ms + 760, 'all').length, 0, id + ' expired ' + key);
      }
      for (const [i, { s, times, extra }] of stolen) {
        let detail = false,
          cue = false;
        for (const t of times) {
          const scene = at(t / 1000, 'all');
          if (scene.casts.some((c) => c.cast === i && c.actor === who && !c.superseded)) cue = true;
          const layer = extra?.(scene, t);
          if (layer) {
            s.layers.add(layer);
            detail = true;
          }
          for (const layer of layers)
            if (scene[layer].some((r) => r.cast === i)) {
              s.layers.add(layer);
              detail = true;
            }
        }
        if (detail) {
          s.process++;
          real++;
        } else if (cue) s.cue++;
        else s.gap++;
      }
    }
    const nativeCast = (k) =>
      b.casts.filter((c) => c[2] === who && b.names[c[1]] === k && !(c[10] & 33)).length;
    const lift = 'rubick_telekinesis',
      landings = new Set(
        b.regions
          .filter((r) => r[9] & 2048 && b.casts[r[2]][2] === who && b.names[b.casts[r[2]][1]] === lift)
          .map((r) => r[2])
      );
    const hops = (b.fadeBolts || []).filter((r) => b.casts[r[1]][2] === who);
    results.push([
      id,
      ...expected,
      attempts,
      tokens.size,
      stolen.size,
      sub,
      toggles,
      flights,
      real,
      nativeCast(lift),
      landings.size,
      nativeCast('rubick_fade_bolt'),
      new Set(hops.filter((r) => r[2] === b.casts[r[1]][5]).map((r) => r[1])).size,
      hops.length
    ]);
  }
  function write(name, columns, rows) {
    const t = [columns, ...rows].map((a) => a.join('\t')).join('\n') + '\n';
    fs.writeFileSync(path.join(out, name + '.tsv'), t);
  }

  assert.equal(new Set(matches.map((l) => l.split(',')[0])).size, 42);
  for (const row of matches) {
    audit(row);
    await new Promise((resolve) => setImmediate(resolve));
  }
  const total = (i) => results.reduce((n, r) => n + Number(r[i]), 0);
  const rows = [...spells.keys()].sort().map((k) => {
    const s = spells.get(k);
    assert.equal(s.times, s.process + s.cue + s.gap);
    return [
      k,
      abilities[k]?.name || '—',
      s.times,
      s.sub,
      s.toggles,
      s.scepter,
      s.shard,
      s.flights,
      s.process,
      s.cue,
      s.gap,
      [...s.layers].sort().join(',') || '—',
      s.sample
    ];
  });
  console.log(
    'matches / TB / Kunkka / Rubick / Steal / acquired / stolen / sub / toggle / flights / process / lift / landed / bolt / first / hops',
    results.length,
    ...results[0].slice(1).map((_, i) => total(i + 1))
  );
  console.log('distinct acquired skills', acquired.size);
  console.log(
    'skills / process / cue / no linked cue',
    rows.length,
    ...[8, 9, 10].map((i) => rows.reduce((n, r) => n + r[i], 0))
  );
  for (const [i, hero] of heroes.entries()) sources.forOwner(hero).matches(total(i + 1));
  assert.deepEqual([total(4), total(6), rows.length], [739, 1714, 213]);
  fs.mkdirSync(out, { recursive: true });
  write(
    'stolen-matches',
    [
      '比赛',
      '恐怖利刃',
      '昆卡',
      '拉比克',
      '技能窃取',
      '获得提示',
      '偷来施放',
      '子技能',
      '开关',
      '关联飞行段',
      '有地图过程',
      '隔空取物',
      '确认落地',
      '弱化能流',
      '确认首段',
      '全部跳跃'
    ],
    results
  );
  write(
    'stolen-skills',
    [
      '技能',
      '名称',
      '施放',
      '子技能',
      '开关',
      '神杖',
      '魔晶',
      '关联飞行段',
      '有地图过程',
      '仅施放',
      '缺关联画面',
      '过程图层',
      '首例'
    ],
    rows
  );
  write(
    'native-casts',
    ['原英雄施放', '名称', '次数'],
    [...native.keys()].sort().map((k) => [k, abilities[k]?.name || '—', native.get(k)])
  );
}
module.exports = { report };
