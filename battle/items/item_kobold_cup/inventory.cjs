// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_kobold_cup"));
  assert.equal(labels.itemChoice("item_kobold_cup"), true);
  assert.equal(labels.equipmentPriority("kobold_cup"), 2);
  assert.equal(labels.purchaseNote("kobold_cup"), "");
  assert.equal(catalog.item("item_kobold_cup"), "狗头人酒杯");
  assert.equal(catalog.asset("item", "kobold_cup"), "assets/catalog/item-kobold_cup.webp");
  assert.equal(legacy.item("kobold_cup"), "kobold cup");
  assert.equal(legacy.asset("item", "item_kobold_cup"), "assets/item-kobold_cup.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
