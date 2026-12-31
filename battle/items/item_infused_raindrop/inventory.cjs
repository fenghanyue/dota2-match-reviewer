// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_infused_raindrop"));
  assert.equal(labels.itemChoice("item_infused_raindrop"), true);
  assert.equal(labels.equipmentPriority("infused_raindrop"), 0);
  assert.equal(labels.purchaseNote("infused_raindrop"), "");
  assert.equal(catalog.item("item_infused_raindrop"), "凝魂之露");
  assert.equal(catalog.asset("item", "infused_raindrop"), "assets/catalog/item-infused_raindrop.webp");
  assert.equal(legacy.item("infused_raindrop"), "infused raindrop");
  assert.equal(legacy.asset("item", "item_infused_raindrop"), "assets/item-infused_raindrop.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
