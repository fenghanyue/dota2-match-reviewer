// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_pupils_gift"));
  assert.equal(labels.itemChoice("item_pupils_gift"), true);
  assert.equal(labels.equipmentPriority("pupils_gift"), 2);
  assert.equal(labels.purchaseNote("pupils_gift"), "");
  assert.equal(catalog.item("item_pupils_gift"), "学徒之礼");
  assert.equal(catalog.asset("item", "pupils_gift"), "assets/catalog/item-pupils_gift.webp");
  assert.equal(legacy.item("pupils_gift"), "pupils gift");
  assert.equal(legacy.asset("item", "item_pupils_gift"), "assets/item-pupils_gift.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
