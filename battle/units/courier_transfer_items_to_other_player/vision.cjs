'use strict';
const assert = require('node:assert/strict');
const delivery = 'courier_transfer_items_to_other_player';
module.exports.boundaries = {
  cast: start => start + 760,
  hit: start => start + 360,
  action: start => start + 760,
  acceptsAction: (row, time) => row.at <= time && time < row.at + 760
};
module.exports.begin = ({b}) => ({
  scene({s, side, t}) {
    for (const order of s.casts) {
      const raw = b.casts[order.cast];
      if (order.key !== delivery && b.names[raw?.[1]] !== delivery) continue;
      assert.equal(order.key, delivery);
      assert.equal(b.names[raw?.[1]], delivery);
      if (raw[2] === -1 && raw[24] === -1) {
        assert.fail('Unowned courier order in ' + side + ' at ' + t);
      }
    }
  }
});
