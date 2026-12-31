// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_mana_draught"));
  assert.equal(labels.itemChoice("item_mana_draught"), true);
  assert.equal(labels.equipmentPriority("mana_draught"), 2);
  assert.equal(labels.purchaseNote("mana_draught"), "");
  assert.equal(catalog.item("item_mana_draught"), "魔力药水");
  assert.equal(catalog.asset("item", "mana_draught"), "assets/catalog/item-mana_draught.webp");
  assert.equal(legacy.item("mana_draught"), "mana draught");
  assert.equal(legacy.asset("item", "item_mana_draught"), "assets/item-mana_draught.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
