'use strict';
const assert = require('node:assert/strict');
const match = '9165841397', start = 1481.965;
const impact = [start, 'all', 10089.031, 13603.363, 'radius-after'];
const smoke = {
  key:'riki_smoke_screen', actor:0, cast:1507, owner:15993127,
  point:[10134.5, 13596.531], from:1481933, radius:450, remaining:5968
};

// At this zoom the single cast/area caption includes the countdown. Check the
// full visible string as well as the precise timer.
function verify({areas, captions}) {
  assert.deepEqual(areas.filter(row => row.key === smoke.key), [smoke]);
  assert.deepEqual(captions.filter(text => text.includes('烟幕')), ['烟幕 6.0秒']);
}

function negatives() {
  for (const captions of [[], ['烟幕'], ['烟幕 5.9秒'], ['烟幕 6.0秒', '烟幕'],
    ['烟幕 6.0秒', '烟幕 6.0秒']]) {
    assert.throws(() => verify({areas:[smoke], captions}), assert.AssertionError);
  }
  for (const change of [{cast:1508}, {remaining:5967}, {from:1481934}, {radius:451}]) {
    const areas = [{...smoke, ...change}];
    assert.throws(() => verify({areas, captions:['烟幕 6.0秒']}), assert.AssertionError);
  }
}

const frames = [[8, impact, state => { verify(state); negatives(); }]];
module.exports = {match, start, frames};
if (require.main === module) {
  verify({areas:[smoke], captions:['山崩', '烟幕 6.0秒', '冰霜新星']});
  negatives();
  console.log('PASS smoke screen caption, cast and countdown with nine negative cases');
}
