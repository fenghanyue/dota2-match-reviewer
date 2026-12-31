// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_divine_regalia_broken"));
  assert.equal(labels.itemChoice("item_divine_regalia_broken"), true);
  assert.equal(labels.equipmentPriority("divine_regalia_broken"), 2);
  assert.equal(labels.purchaseNote("divine_regalia_broken"), "");
  assert.equal(catalog.item("item_divine_regalia_broken"), "失节华冠");
  assert.equal(catalog.asset("item", "divine_regalia_broken"), "assets/catalog/item-divine_regalia_broken.webp");
  assert.equal(legacy.item("divine_regalia_broken"), "divine regalia broken");
  assert.equal(legacy.asset("item", "item_divine_regalia_broken"), "assets/item-divine_regalia_broken.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
