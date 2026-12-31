// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_furion_gold_bag"));
  assert.equal(labels.itemChoice("item_furion_gold_bag"), true);
  assert.equal(labels.equipmentPriority("furion_gold_bag"), 2);
  assert.equal(labels.purchaseNote("furion_gold_bag"), "");
  assert.equal(catalog.item("item_furion_gold_bag"), "金袋");
  assert.equal(catalog.asset("item", "furion_gold_bag"), "assets/catalog/item-furion_gold_bag.webp");
  assert.equal(legacy.item("furion_gold_bag"), "furion gold bag");
  assert.equal(legacy.asset("item", "item_furion_gold_bag"), "assets/item-furion_gold_bag.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
