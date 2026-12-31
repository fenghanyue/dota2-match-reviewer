'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-status-visibility': {
    synthetic({check, ev}) {
      const tower = check({
        heroNames: ['dragon_knight'],
        teams: [2],
        events: [
          ev('dragon_knight', 1, 'add', 'npc_dota_goodguys_tower1_mid', 'modifier_tower_aura_bonus', 0, 0.5, 15),
          ev('dragon_knight', 4, 'remove', 'npc_dota_goodguys_tower1_mid', 'modifier_tower_aura_bonus', 0, 0.5, 15)
        ]
      });
      assert.match(tower('dragon_knight', 2), /天辉防御塔 · 防御塔光环.*tower-aura-glyph/);
      assert.doesNotMatch(tower('dragon_knight', 2), /⬆/);
      assert.equal(tower('dragon_knight', 4), '');

      const aura = 'modifier_tower_aura_bonus';
      const t1 = 'npc_dota_goodguys_tower1_top',
        t3 = 'npc_dota_goodguys_tower3_top',
        t4 = 'npc_dota_goodguys_tower4';
      const wrong = 'npc_dota_badguys_tower4';
      const flow = events => check({heroNames: ['dragon_knight'], teams: [2], events});
      const begin = ev('dragon_knight', 2, 'add', t3, aura, 0, 0.5, 15),
        end = ev('dragon_knight', 5, 'remove', t4, aura, 0, 0.5, 15);
      const wrongEnd = ev('dragon_knight', 5, 'remove', wrong, aura, 0, 0.5, 15);
      assert.match(flow([begin, end])('dragon_knight', 4), /tower-aura-glyph/);
      assert.equal(flow([begin, end])('dragon_knight', 5), '');
      assert.equal(flow([begin, wrongEnd])('dragon_knight', 4), ''); // nominal .5s only
      assert.equal(flow([begin, ev('dragon_knight', 3, 'add', t1, aura, 0, 0.5, 15), end])('dragon_knight', 4), ''); // ambiguous
    },
    imported({d}) {
      const draw = d,
        count = t => (draw('beastmaster', t).match(/tower-aura-glyph/g) || []).length;
      assert.equal(count(317), 1);
      assert.equal(count(318.4), 0);
      assert.equal(count(469.6), 1);
      assert.equal(count(470.1), 0);
      console.log(
        'Imported replay 9165234123: Beastmaster tower aura counts at 317 / 318.4 / 469.6 / 470.1 = 1 / 0 / 1 / 0.'
      );
    }
  },
  'test-art': {
    glyphs({actual, distinct}) {
      {
        const mod = 'fountain_aura_buff',
          glyph = 'fountain';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
    }
  },
  'test-review': {
    legacy({ticks, match}) {
      assert.deepEqual(ticks({filter: 'tower'}), [4, 5]);
      assert.equal(match.events[3][2], 'tower_death', 'event normalization leaves the combat log intact');
    },
    replay({data, ticks, events, towers}) {
      assert.equal(towers.length, 14);
      if (Array.isArray(data.objectives)) {
        assert.deepEqual(ticks(events('barracks')), [88192, 88198]);
        assert.deepEqual(
          Array.from(events('barracks'), e => e.caption),
          ['天辉中路近战兵营被摧毁', '天辉中路远程兵营被摧毁']
        );
        assert.deepEqual(ticks(events('barracks', 7)), [88192]);
      }
    }
  },
  'test-report': {
    lane({back}) {
      assert.match(back.html(), /夜魇下路一塔/);
    },
    objective({s}) {
      const filter = 'barracks',
        h = 7,
        t = 2708.4;
      s.click('filter:' + filter);
      assert.ok(s.html().includes('共 2 条'));
      s.click('event:0');
      assert.equal(s.query().get('filter'), filter);
      assert.equal(s.query().get('h'), String(h));
      assert.equal(s.query().get('t'), String(t));
    }
  },
  'test-replay-towers': {
    synthetic({evalWith}) {
      const sites = [
        [7, 21000, 18000, 3, null],
        [8, 18000, 18000, 3, null],
        [12, 12000, 13000, 2, null]
      ];
      const row = (id, hp, mask) => [...sites.find(s => s[0] === id).slice(0, 4), hp, 2500, mask];
      const frames = [
        [0, 0, [], [row(7, 700, 14), row(8, 950, 14), row(12, 800, 13)]],
        [15, 0.5, [], [row(7, 0, 14), row(8, 25, 14), row(12, 800, 13)]],
        [30, 1, [], [row(8, 0, 14), row(12, 800, 13)]],
        [45, 1.5, [], [row(8, 0, 15), row(12, 800, 13)]]
      ];
      const event = [12, 0.4, 'tower', 'windrunner', 'npc_dota_badguys_tower2_mid'];
      const packed = evalWith('packTowers(input,fixture,logs)', {input: sites, fixture: frames, logs: [event]});
      const render = (at, side, f) =>
        evalWith(
          'seekTime=t;view=s;constMap=new Map(f[3].map(r=>[r[0],r]));obj.map(site=>tower(site,constMap)).join("")',
          {
            t: at,
            s: side,
            f,
            obj: packed,
            constMap: null
          }
        );
      for (const side of ['rad', 'dire', 'all']) {
        assert.match(render(0.39, side, frames[0]), /data-tower="7"/);
        assert.doesNotMatch(render(0.4, side, frames[0]), /data-tower="7"/);
        assert.match(render(0.39, side, frames[0]), /data-tower="7"/);
      }
      assert.match(render(0.39, 'rad', frames[0]), /data-tower="8"/);
      assert.match(render(1, 'rad', frames[2]), /data-tower="8"/);
      assert.doesNotMatch(render(1, 'all', frames[2]), /data-tower="8"/);
      assert.doesNotMatch(render(1.5, 'rad', frames[3]), /data-tower="8"/);
      assert.doesNotMatch(render(0.39, 'rad', frames[0]), /data-hp|当前血量/);
      assert.equal(
        render(0.39, 'rad', frames[0]),
        render(0.39, 'rad', [0, 0, [], [row(7, 1, 14), row(8, 1, 14), row(12, 800, 13)]])
      );
      const ambiguous = evalWith('packTowers(input,fixture,logs)', {
        input: sites,
        fixture: [frames[0], [15, 0.5, [], [row(7, 0, 14), row(8, 0, 14)]]],
        logs: [event]
      });
      assert.ok(ambiguous.every(s => s.publicDeath === Infinity));
    },
    replay({evalWith, demo}) {
      const actual = evalWith('packTowers(input,fixture,logs)', {
        input: demo.towers,
        fixture: demo.frames,
        logs: demo.events
      });
      assert.equal(demo.id, '9165034472');
      assert.equal(actual.length, 22);
      assert.equal(actual.filter(t => Number.isFinite(t.publicDeath)).length, 14);
      assert.equal(actual.find(t => t.id === 997).publicDeath, 577.2);
      assert.equal(actual.find(t => t.id === 974).publicDeath, 2718.434);
      assert.equal(actual.find(t => t.id === 1005).publicDeath, 2726.9);
    }
  },
  'test-mobile-layout': {
    objective({find, visible}) {
      const key = 'barracks';
      find('[data-a="filter:' + key + '"]').click();
      if (find('.evt')) visible('.evt');
    }
  }
};
