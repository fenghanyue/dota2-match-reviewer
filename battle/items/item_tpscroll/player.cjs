'use strict';
const assert = require('node:assert/strict');
module.exports = {
  'test-replay-cooldown': {
    synthetic({html}) {
      assert.doesNotMatch(html, /tp-count|tpscroll|79\.9/);
    }
  },
  'test-replay-tp': {
    hidden({html}) {
      assert.doesNotMatch(html, /tp-gear|tp-count|item-tpscroll/);
    },
    replay({recording, select, checkPanels}) {
      const frames = recording.frames;
      const allPairs = frames
        .slice(1)
        .flatMap((v, k) =>
          v[2].map((after, j) => ({after: after?.[20], before: frames[k][2][j]?.[20], at: v[1], prev: frames[k][1], j}))
        );
      const uses = allPairs.find(z => Number.isInteger(z.before?.[1]) && z.after?.[1] === z.before[1] - 1);
      const depleted = allPairs.find(z => z.before?.[1] === 1 && z.after?.length === 0);
      const obtained = allPairs.find(z => z.before?.length === 0 && z.after?.[1] > 0);
      assert(uses && depleted && obtained, 'sample must include TP use, depletion and acquisition');
      for (const pair of [uses, depleted, obtained]) {
        select(pair.j);
        checkPanels('all', pair.prev);
        checkPanels('all', pair.at);
        checkPanels(recording.teams[pair.j] === 2 ? 'dire' : 'rad', pair.at);
      }
      console.log('Real DEM #' + recording.id + ' TP use, depletion, acquisition:', uses, depleted, obtained);
    }
  }
};
