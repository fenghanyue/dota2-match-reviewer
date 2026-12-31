// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_ogre_axe"));
  assert.equal(labels.itemChoice("item_ogre_axe"), true);
  assert.equal(labels.equipmentPriority("ogre_axe"), 1);
  assert.equal(labels.purchaseNote("ogre_axe"), "");
  assert.equal(catalog.item("item_ogre_axe"), "食人魔之斧");
  assert.equal(catalog.asset("item", "ogre_axe"), "assets/catalog/item-ogre_axe.webp");
  assert.equal(legacy.item("ogre_axe"), "ogre axe");
  assert.equal(legacy.asset("item", "item_ogre_axe"), "assets/item-ogre_axe.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
