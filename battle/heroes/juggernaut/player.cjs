'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-library-ui': {
    aliases({content, search, ids, mine}) {
      assert.match(content('banner'), /我的比赛[\s\S]*主宰[\s\S]*胜利[\s\S]*9 \/ 1 \/ 5/);
      for (const term of ['主宰', '剑圣', 'Jugg', 'Juggernaut']) {
        search(term);
        assert.deepEqual(ids(), [mine.id], term);
      }
    }
  },
  'test-status-stacks': {
    spells: {juggernaut_bladeform: '剑心犹在'},
    synthetic({load, e}) {
      const j = 'juggernaut',
        base = 'modifier_juggernaut_bladeform',
        linger = base + '_linger';
      const a = load({
        heroNames: [j],
        teams: [2],
        events: [
          e(1, 'modifier_stack_event', j, j, base, 1),
          e(2, 'modifier_stack_event', j, j, base, 4),
          e(3, 'modifier_add', j, j, linger, 0, 2),
          e(3, 'modifier_stack_event', j, j, linger, 4, 2),
          e(5, 'modifier_remove', j, j, linger, 0, 2),
          e(6, 'modifier_stack_event', j, j, base, 3),
          e(7, 'modifier_stack_event', j, j, base, 0)
        ]
      });
      assert.match(a(j, 1), /<em>1<\/em>/);
      assert.match(a(j, 2), /<em>4<\/em>/);
      assert.equal(a(j, 2, 'dire'), '');
      assert.equal((a(j, 3).match(/class="statusIcon/g) || []).length, 1);
      assert.match(a(j, 3), /剑心犹在（残留）/);
      assert.equal(a(j, 5), '');
      assert.equal(a(j, 7), '');
    },
    replay({fixture, f}) {
      if (fixture.id !== '9165034472') return;
      const j = 'juggernaut';
      assert.match(f(j, 2288.167), /<em>4<\/em>/);
      assert.match(f(j, 2288.833), /<em>5<\/em>/);
      assert.match(f(j, 2288.167), /<em>4<\/em>/);
      assert.doesNotMatch(f(j, 2288.167, 'dire'), /剑心犹在/);
      assert.match(f(j, 47), /剑心犹在（残留）.*<em>12<\/em>/);
      assert.doesNotMatch(f(j, 49), /剑心犹在/);
    }
  },
  'test-skills': {
    visible({Replay, names, row}) {
      const jug = [
        'juggernaut_blade_fury',
        'juggernaut_healing_ward',
        'juggernaut_blade_dance',
        'juggernaut_bladeform',
        'juggernaut_omni_slash'
      ].map(k => row(k));
      assert.deepEqual(
        names(jug),
        jug.filter(r => r[0] !== 'juggernaut_bladeform').map(r => r[0])
      );
      assert.equal(Replay.asset('spell', 'juggernaut_bladeform'), null); // do not pass off another skill's picture.
      assert.match(Replay.img('spell', 'juggernaut_bladeform'), /missing-art.*剑心犹在/);
    }
  },
  'test-talents': {
    labels({tree}) {
      assert.equal(tree('juggernaut')[0][1].name, '-1秒 剑心效果获得间隔');
      assert.equal(tree('juggernaut')[0][2].name, '-12秒 治疗守卫冷却');
      assert.equal(tree('juggernaut')[3][1].name, '+40% 剑舞吸血');
    },
    picks({byHero}) {
      assert.deepEqual(byHero.get('juggernaut'), ['10L', '15L', '20L', '25L']);
    }
  },
  'test-art': {
    glyphs({actual, distinct}) {
      {
        const mod = 'juggernaut_bladeform',
          glyph = 'blade';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
      {
        const mod = 'juggernaut_bladeform_linger',
          glyph = 'bladeLinger';
        const html = actual.statusArtwork('modifier_' + mod, null, true);
        assert.ok(html.includes('data-symbol="' + glyph + '"'), mod);
        distinct(html, mod);
      }
    }
  },
  'test-skill-board': {
    synthetic({Replay, TalentData, pages}) {
      const [tier, left, right] = TalentData.tree('juggernaut')[0];
      assert.equal(tier, 10);
      const data = {
        mapBuild: 'dota_v7054',
        heroNames: ['juggernaut'],
        duration: 1800,
        frames: [[1, 0, [[]]]],
        skillUpgrades: [
          [0, -30, 0, 'juggernaut_blade_fury', 1],
          [2, 500, 0, 'special_bonus_attributes', 1],
          [4, 1500, 0, left.key, 1],
          [3, 500, 0, right.key, 1],
          [5, 1600, 0, 'special_bonus_unknown', 1]
        ]
      };
      const {routes, trees, detail, axis, allRows, inspect} = pages(data);
      assert.match(routes, /data-a="skillGroup:0:0"[^>]*赛前/);
      assert.match(axis, /0′.*3′.*6′.*9′.*12′/);
      assert.match(routes, /class="talent attr">＋/);
      assert.doesNotMatch(routes, /顺序|点图标回看/);
      assert.equal((allRows().match(/data-a="watchSkill:0:500"/g) || []).length, 2);
      assert.match(inspect(0, 1), /属性提升/);
      assert.match(inspect(0, 2), /10 级天赋 · 右侧 · 已选/);
      assert.ok(inspect(0, 2).includes(Replay.esc(right.name)));
      assert.ok(inspect(0, 2).includes(Replay.esc(left.name)));
      assert.match(inspect(0, 3), /10 级天赋 · 左侧 · 后补/);
      assert.ok(routes.indexOf('10右') < routes.indexOf('10左'));
      assert.equal((trees.match(/class="talentTier"/g) || []).length, 4);
      assert.match(trees, /talentPick later" data-a="learn:0:3"/);
      assert.match(trees, /talentPick" data-a="learn:0:2"/);
      assert.match(trees, /未确认左右分支/);
      assert.match(trees, /learn:0:4/);
      assert.ok(trees.includes(Replay.esc(left.name)) && trees.includes(Replay.esc(right.name)));
      assert.ok(detail(0).includes(Replay.esc(left.name)));
      assert.match(detail(0), /后补/);
      const unknown = pages({...data, mapBuild: 'unsupported'});
      assert.doesNotMatch(unknown.trees, /talentTier|talentPick|\{s:/);
      assert.match(unknown.trees, /未确认左右分支/);
      const frame = (second, abilities) => {
        const row = [];
        row[9] = abilities;
        return [second * 30, second, [row]];
      };
      const old = pages({
        ...data,
        skillUpgrades: undefined,
        frames: [
          frame(0, [
            ['juggernaut_blade_fury', 1],
            [left.key, 0]
          ]),
          frame(1, [
            ['juggernaut_blade_fury', 2],
            [left.key, 1],
            ['juggernaut_healing_ward', 1]
          ])
        ]
      });
      assert.match(old.routes, /重新解析/);
      assert.equal((old.routes.match(/class="routePoint /g) || []).length, 1);
      assert.match(old.allRows(), /watchSkill:0:1/);
      assert.match(old.trees, /重新解析/);
      assert.doesNotMatch(old.trees, /talentPick|talentOption/);
    },
    replay({real}) {
      assert.match(real.detail(2), /14:10[\s\S]*10左[\s\S]*剑心效果获得间隔/);
      assert.match(real.detail(2), /39:06[\s\S]*25左[\s\S]*剑舞吸血/);
    }
  },
  'test-breakdown': {
    deathJump({sample}) {
      assert.equal(sample.links[0].tick, 62416);
      assert.equal(sample.links[0].t, 1839.167);
    },
    damageTotal({death, data}) {
      if (Array.isArray(data.extraDamage)) {
        assert.match(death, /承受伤害 · 2,625/);
      }
    },
    deathCount({deaths}) {
      assert.match(deaths, /阵亡 9 次/);
    },
    replay({death}) {
      assert.ok(death.includes('剑圣 · 30:49 阵亡'));
    }
  },
  'test-report': {
    skills({s, sheet, data}) {
      s.click('profile:2:2');
      assert.match(sheet(), /赛前/);
      assert.match(sheet(), /属性提升/);
      assert.match(sheet(), /\+40% 剑舞吸血/);
      assert.doesNotMatch(sheet(), /\{s:/);
      s.click('board:5');
      const before = s.location.href;
      const talentRow = data.skillUpgrades
        .filter(e => e[2] === 2)
        .findIndex(e => e[3] === 'special_bonus_unique_juggernaut_3');
      s.click('learn:2:' + talentRow);
      assert.equal(s.location.href, before);
      assert.match(sheet(), /10 级天赋 · 左侧 · 已选/);
      assert.match(sheet(), /剑心效果获得间隔/);
      assert.match(sheet(), /治疗守卫冷却/);
      assert.match(sheet(), /watchSkill:2:850.067/);
      s.click('watchSkill:2:850.067');
      assert.equal(s.query().get('t'), '850.067');
      assert.equal(s.query().get('h'), '2');
    }
  },
  'test-replay-controls': {
    replayDeath({real}) {
      assert.equal(real.read('seekTime'), 1839.167);
    },
    opened({real}) {
      assert.match(real.node('#skip').innerHTML, /6\/9/);
      assert.match(real.node('#jump').innerHTML, /重看阵亡.*30:49/);
      assert.equal(real.node('#rs').textContent, 35);
      assert.equal(real.node('#ds').textContent, 32);
      assert.match(real.node('#card').innerHTML, /1323 \/ 1840/);
    }
  },
  'test-replay-backpack': {
    replay({backpack, render, inGearRow, select}) {
      select('juggernaut');
      let html;
      html = render('all', 1380.167);
      assert.ok(inGearRow(html));
      assert.match(html, /class="backpack-gear".*class="neutral-gear".*data-label="附魔：.*class="agh-pair/);
      assert.equal((backpack(html).match(/<button /g) || []).length, 3);
      assert.equal(backpack(render('dire', 1380.167)), undefined);
    }
  }
};
