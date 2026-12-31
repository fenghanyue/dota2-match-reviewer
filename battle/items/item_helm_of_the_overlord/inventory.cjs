// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_helm_of_the_overlord"));
  assert.equal(labels.itemChoice("item_helm_of_the_overlord"), true);
  assert.equal(labels.equipmentPriority("helm_of_the_overlord"), 2);
  assert.equal(labels.purchaseNote("helm_of_the_overlord"), "");
  assert.equal(catalog.item("item_helm_of_the_overlord"), "统御头盔");
  assert.equal(catalog.asset("item", "helm_of_the_overlord"), "assets/catalog/item-helm_of_the_overlord.webp");
  assert.equal(legacy.item("helm_of_the_overlord"), "helm of the overlord");
  assert.equal(legacy.asset("item", "item_helm_of_the_overlord"), "assets/item-helm_of_the_overlord.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
