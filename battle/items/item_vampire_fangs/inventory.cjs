// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_vampire_fangs"));
  assert.equal(labels.itemChoice("item_vampire_fangs"), true);
  assert.equal(labels.equipmentPriority("vampire_fangs"), 2);
  assert.equal(labels.purchaseNote("vampire_fangs"), "");
  assert.equal(catalog.item("item_vampire_fangs"), "吸血鬼獠牙");
  assert.equal(catalog.asset("item", "vampire_fangs"), "assets/catalog/item-vampire_fangs.webp");
  assert.equal(legacy.item("vampire_fangs"), "vampire fangs");
  assert.equal(legacy.asset("item", "item_vampire_fangs"), "assets/item-vampire_fangs.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
