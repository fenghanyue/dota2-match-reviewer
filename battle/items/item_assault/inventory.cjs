// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_assault"));
  assert.equal(labels.itemChoice("item_assault"), true);
  assert.equal(labels.equipmentPriority("assault"), 2);
  assert.equal(labels.purchaseNote("assault"), "");
  assert.equal(catalog.item("item_assault"), "强袭胸甲");
  assert.equal(catalog.asset("item", "assault"), "assets/catalog/item-assault.webp");
  assert.equal(legacy.item("assault"), "assault");
  assert.equal(legacy.asset("item", "item_assault"), "assets/item-assault.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
