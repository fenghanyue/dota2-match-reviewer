'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-stun-sources': {
    spells: {beastmaster_primal_roar: '原始咆哮', beastmaster_hawk_dive: '俯冲炸弹'},
    replay({replay, inspect, names}) {
      for (const [actor, control, skill, n] of [
        ['beastmaster', 'modifier_stunned', 'beastmaster_primal_roar', 6],
        ['npc_dota_beastmaster_hawk', 'modifier_rooted', 'beastmaster_hawk_dive', 54]
      ]) {
        const events = replay.events.filter(e => e[2] === 'modifier_add' && e[3] === actor && e[5] === control);
        assert.equal(events.length, n);
        assert.ok(events.every(e => e[9] === skill));
        assert.match(inspect(events[0][4], events[0][1] + 0.05), new RegExp(names[skill]));
      }
    },
    synthetic({open}) {
      const inspect = open({
        heroNames: ['beastmaster', 'doom_bringer', 'ogre_magi'],
        teams: [2, 2, 3],
        events: [
          [100, 1, 'modifier_add', 'beastmaster', 'ogre_magi', 'modifier_stunned', 1, 3, false, null, 5],
          [
            120,
            2,
            'modifier_add',
            'npc_dota_beastmaster_hawk',
            'ogre_magi',
            'modifier_rooted',
            1,
            0.4,
            false,
            'beastmaster_hawk_dive',
            5
          ]
        ]
      });
      assert.match(inspect('ogre_magi', 1.1), /眩晕 · 技能来源未记录/);
      assert.doesNotMatch(inspect('ogre_magi', 1.1), /原始咆哮/);
      assert.match(inspect('ogre_magi', 2.1), /兽王的猛禽 · 俯冲炸弹 · 定身/);
      console.log('Legacy unknown source remains unknown; Hawk root is distinct from stun.');
    }
  },
  'test-art': {
    aliases({art}) {
      assert.equal(art.name('CDOTA_Unit_Hero_Beastmaster'), '兽王');
      assert.equal(art.spell('wild_axes'), '野性之斧');
    }
  }
};
