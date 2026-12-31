// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_solar_crest"));
  assert.equal(labels.itemChoice("item_solar_crest"), true);
  assert.equal(labels.equipmentPriority("solar_crest"), 2);
  assert.equal(labels.purchaseNote("solar_crest"), "");
  assert.equal(catalog.item("item_solar_crest"), "炎阳纹章");
  assert.equal(catalog.asset("item", "solar_crest"), "assets/catalog/item-solar_crest.webp");
  assert.equal(legacy.item("solar_crest"), "solar crest");
  assert.equal(legacy.asset("item", "item_solar_crest"), "assets/item-solar_crest.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
