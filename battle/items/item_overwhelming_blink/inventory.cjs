// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_overwhelming_blink"));
  assert.equal(labels.itemChoice("item_overwhelming_blink"), true);
  assert.equal(labels.equipmentPriority("overwhelming_blink"), 2);
  assert.equal(labels.purchaseNote("overwhelming_blink"), "");
  assert.equal(catalog.item("item_overwhelming_blink"), "盛势闪光");
  assert.equal(catalog.asset("item", "overwhelming_blink"), "assets/catalog/item-overwhelming_blink.webp");
  assert.equal(legacy.item("overwhelming_blink"), "overwhelming blink");
  assert.equal(legacy.asset("item", "item_overwhelming_blink"), "assets/item-overwhelming_blink.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
