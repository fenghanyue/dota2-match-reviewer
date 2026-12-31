// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_swift_blink"));
  assert.equal(labels.itemChoice("item_swift_blink"), true);
  assert.equal(labels.equipmentPriority("swift_blink"), 2);
  assert.equal(labels.purchaseNote("swift_blink"), "");
  assert.equal(catalog.item("item_swift_blink"), "迅疾闪光");
  assert.equal(catalog.asset("item", "swift_blink"), "assets/catalog/item-swift_blink.webp");
  assert.equal(legacy.item("swift_blink"), "swift blink");
  assert.equal(legacy.asset("item", "item_swift_blink"), "assets/item-swift_blink.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
