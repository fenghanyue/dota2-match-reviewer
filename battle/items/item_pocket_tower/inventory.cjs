// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_pocket_tower"));
  assert.equal(labels.itemChoice("item_pocket_tower"), true);
  assert.equal(labels.equipmentPriority("pocket_tower"), 2);
  assert.equal(labels.purchaseNote("pocket_tower"), "");
  assert.equal(catalog.item("item_pocket_tower"), "袖珍高塔");
  assert.equal(catalog.asset("item", "pocket_tower"), "assets/catalog/item-pocket_tower.webp");
  assert.equal(legacy.item("pocket_tower"), "pocket tower");
  assert.equal(legacy.asset("item", "item_pocket_tower"), "assets/item-pocket_tower.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
