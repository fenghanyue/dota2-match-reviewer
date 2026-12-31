// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_heart"));
  assert.equal(labels.itemChoice("item_heart"), true);
  assert.equal(labels.equipmentPriority("heart"), 2);
  assert.equal(labels.purchaseNote("heart"), "");
  assert.equal(catalog.item("item_heart"), "恐鳌之心");
  assert.equal(catalog.asset("item", "heart"), "assets/catalog/item-heart.webp");
  assert.equal(legacy.item("heart"), "heart");
  assert.equal(legacy.asset("item", "item_heart"), "assets/item-heart.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
