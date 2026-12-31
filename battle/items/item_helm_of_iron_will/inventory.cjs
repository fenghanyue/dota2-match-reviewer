// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_helm_of_iron_will"));
  assert.equal(labels.itemChoice("item_helm_of_iron_will"), true);
  assert.equal(labels.equipmentPriority("helm_of_iron_will"), 1);
  assert.equal(labels.purchaseNote("helm_of_iron_will"), "");
  assert.equal(catalog.item("item_helm_of_iron_will"), "铁意头盔");
  assert.equal(catalog.asset("item", "helm_of_iron_will"), "assets/catalog/item-helm_of_iron_will.webp");
  assert.equal(legacy.item("helm_of_iron_will"), "helm of iron will");
  assert.equal(legacy.asset("item", "item_helm_of_iron_will"), "assets/item-helm_of_iron_will.png");
}

function invalid(input) {
  return {...input, labels: {...input.labels, equipmentPriority: () => 2}};
}

module.exports = {verify, invalid};
