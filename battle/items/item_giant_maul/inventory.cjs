// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_giant_maul"));
  assert.equal(labels.itemChoice("item_giant_maul"), true);
  assert.equal(labels.equipmentPriority("giant_maul"), 2);
  assert.equal(labels.purchaseNote("giant_maul"), "");
  assert.equal(catalog.item("item_giant_maul"), "巨人之槌");
  assert.equal(catalog.asset("item", "giant_maul"), "assets/catalog/item-giant_maul.webp");
  assert.equal(legacy.item("giant_maul"), "giant maul");
  assert.equal(legacy.asset("item", "item_giant_maul"), "assets/item-giant_maul.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
