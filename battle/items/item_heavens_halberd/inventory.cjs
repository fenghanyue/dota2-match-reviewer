// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_heavens_halberd"));
  assert.equal(labels.itemChoice("item_heavens_halberd"), true);
  assert.equal(labels.equipmentPriority("heavens_halberd"), 2);
  assert.equal(labels.purchaseNote("heavens_halberd"), "");
  assert.equal(catalog.item("item_heavens_halberd"), "天堂之戟");
  assert.equal(catalog.asset("item", "heavens_halberd"), "assets/catalog/item-heavens_halberd.webp");
  assert.equal(legacy.item("heavens_halberd"), "heavens halberd");
  assert.equal(legacy.asset("item", "item_heavens_halberd"), "assets/item-heavens_halberd.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
