// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ogre_seal_totem"));
  assert.equal(labels.itemChoice("item_ogre_seal_totem"), true);
  assert.equal(labels.equipmentPriority("ogre_seal_totem"), 2);
  assert.equal(labels.purchaseNote("ogre_seal_totem"), "");
  assert.equal(catalog.item("item_ogre_seal_totem"), "食人魔海豹图腾");
  assert.equal(catalog.asset("item", "ogre_seal_totem"), "assets/catalog/item-ogre_seal_totem.webp");
  assert.equal(legacy.item("ogre_seal_totem"), "ogre seal totem");
  assert.equal(legacy.asset("item", "item_ogre_seal_totem"), "assets/item-ogre_seal_totem.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
