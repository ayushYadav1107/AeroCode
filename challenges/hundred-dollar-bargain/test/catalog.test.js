import assert from "node:assert/strict";
import test from "node:test";
import { cheapestFirst, label, underBudget } from "../src/catalog.js";

const names = (products) => products.map((product) => product.name);

const mugs = [
  { name: "Tall mug", price: "$14.00" },
  { name: "Espresso cup", price: "$11.50" },
  { name: "Travel mug", price: "$32.00" },
];

const audio = [
  { name: "Headphones", price: "$100.00" },
  { name: "Cable", price: "$9.00" },
  { name: "Speaker", price: "$1,299.00" },
  { name: "Earbuds", price: "$45.00" },
];

test("sorts mugs from cheapest to most expensive", () => {
  assert.deepEqual(names(cheapestFirst(mugs)), ["Espresso cup", "Tall mug", "Travel mug"]);
});

test("sorts audio from cheapest to most expensive", () => {
  assert.deepEqual(names(cheapestFirst(audio)), ["Cable", "Earbuds", "Headphones", "Speaker"]);
});

test("sorts products with the same price by name", () => {
  const products = [
    { name: "Pen", price: "$2.00" },
    { name: "Eraser", price: "$2.00" },
  ];
  assert.deepEqual(names(cheapestFirst(products)), ["Eraser", "Pen"]);
});

test("keeps only products within the budget", () => {
  assert.deepEqual(names(underBudget(audio, 100)), ["Headphones", "Cable", "Earbuds"]);
});

test("labels a product with its price", () => {
  assert.equal(label(audio[2]), "Speaker ($1299.00)");
});
