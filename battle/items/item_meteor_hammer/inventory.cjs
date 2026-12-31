// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_meteor_hammer"));
  assert.equal(labels.itemChoice("item_meteor_hammer"), true);
  assert.equal(labels.equipmentPriority("meteor_hammer"), 2);
  assert.equal(labels.purchaseNote("meteor_hammer"), "");
  assert.equal(catalog.item("item_meteor_hammer"), "陨星锤");
  assert.equal(catalog.asset("item", "meteor_hammer"), "assets/catalog/item-meteor_hammer.webp");
  assert.equal(legacy.item("meteor_hammer"), "meteor hammer");
  assert.equal(legacy.asset("item", "item_meteor_hammer"), "assets/item-meteor_hammer.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
