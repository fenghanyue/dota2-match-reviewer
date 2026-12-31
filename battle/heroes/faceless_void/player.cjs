'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-status-stacks': {
    spells: {faceless_void_time_dilation: '时间膨胀'},
    synthetic({load, e}) {
      const j = 'juggernaut';
      const remain = load({
        heroNames: [j],
        teams: [2],
        events: [
          e(1, 'modifier_add', 'faceless_void', j, 'modifier_faceless_void_time_dilation_slow', 1, 6),
          e(2, 'modifier_stack_event', 'faceless_void', j, 'modifier_faceless_void_time_dilation_slow', 2, 6),
          e(3, 'modifier_remove', 'faceless_void', j, 'modifier_faceless_void_time_dilation_slow', 2, 6),
          e(4, 'modifier_add', 'beastmaster', j, 'modifier_stunned', 1, 3),
          e(5, 'modifier_remove', 'beastmaster', j, 'modifier_stunned', 1, 3),
          e(6, 'modifier_add', 'beastmaster', j, 'modifier_stunned', 1, -1),
          e(7, 'modifier_remove', 'beastmaster', j, 'modifier_stunned', 1, -1)
        ]
      });
      assert.match(remain(j, 2.4), /剩余 4\.6 秒/); // future dispel at 3 is not the initial duration
      assert.equal(remain(j, 3), ''); // recorded removal ends the icon at 3
      assert.equal(remain(j, 2.4, 'dire'), ''); // visible stack/time data uses existing fog gate
    },
    replay({fixture, f}) {
      if (fixture.id === '9165034472') {
        assert.match(f('dragon_knight', 247), /statusIcon bad.*时间膨胀.*<em>3<\/em>/);
        assert.doesNotMatch(f('dragon_knight', 253), /时间膨胀/);
      }
      if (fixture.id === '9165234123') {
        assert.match(f('beastmaster', 466), /时间膨胀 · 3 层 · 剩余 1\.4 秒/);
        assert.doesNotMatch(f('beastmaster', 467.5), /时间膨胀/);
      }
    }
  },
  'test-talents': {
    picks({byHero}) {
      assert.deepEqual(byHero.get('faceless_void'), ['10R', '15R', '20R', '25R', '10L', '15L', '20L']);
    }
  },
  'test-breakdown': {
    credited({death, data}) {
      const part = '913';
      assert.ok(death.includes(part), part + ' not in death sheet');
      if (Array.isArray(data.extraDamage)) {
        const row = /class="bdName">虚空假面<\/span>(?:(?!class="bdName")[\s\S])*?<b class="num">913<\/b>/;
        assert.match(death, row);
        assert.doesNotMatch(death.replaceAll(part, '0'), row);
      }
    },
    replay({death, data}) {
      assert.ok(death.includes('虚空假面 击杀'));
      if (Array.isArray(data.extraDamage)) {
        assert.match(death, /时间结界/);
      }
    }
  },
  'test-mobile-layout': {
    laterTalent({find, visible, check}) {
      find('[data-a="tree:5"]').click();
      visible('#talents-5 .treeHead');
      find('#talents-5 .talentPick.later').click();
      check(find('#sheet .learnDetail').textContent.includes('后补'), 'later talent details missing');
      find('[data-a="close"]').click();
    },
    stream({find, check}) {
      check(
        find('#battleCanvas')?.width > 0 && find('.battleCard')?.textContent.includes('5 人受控'),
        'Missing battle stream'
      );
    },
    disable({tap, find, frame, check}) {
      tap('[data-choice="faceless_void_chronosphere"]');
      check(
        !find('.battleCard') && frame.contentDocument.querySelectorAll('.mapState.state0').length === 5,
        'independent freeze'
      );
      tap('[data-choice="faceless_void_chronosphere"]');
    }
  }
};
