'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-replay-backpack': {
    replay({backpack, render, inGearRow, element, select}) {
      select('sniper');
      let html;
      html = render('all', 132.667);
      assert.match(backpack(html), /item-wraith_band\.png/);
      assert.ok(inGearRow(html));
      assert.doesNotMatch(html.split('class="backpack-gear"')[0], /item-wraith_band\.png/);
      element('#next').onclick();
      html = element('#card').innerHTML;
      assert.equal((backpack(html).match(/slot empty/g) || []).length, 3);
      assert.match(html, /item-wraith_band\.png/);
      element('#prev').onclick();
      assert.match(backpack(element('#card').innerHTML), /item-wraith_band\.png/);
      assert.equal(backpack(render('rad', 132.667)), undefined);
      console.log(
        '9165034472: Sniper moved Wraith Band into main inventory (02:12.667→02:13.167), verified next/previous and enemy privacy.'
      );
    }
  }
};
