// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_sisters_shroud"));
  assert.equal(labels.itemChoice("item_sisters_shroud"), true);
  assert.equal(labels.equipmentPriority("sisters_shroud"), 2);
  assert.equal(labels.purchaseNote("sisters_shroud"), "");
  assert.equal(catalog.item("item_sisters_shroud"), "魅影之衣");
  assert.equal(catalog.asset("item", "sisters_shroud"), "assets/catalog/item-sisters_shroud.webp");
  assert.equal(legacy.item("sisters_shroud"), "sisters shroud");
  assert.equal(legacy.asset("item", "item_sisters_shroud"), "assets/item-sisters_shroud.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
