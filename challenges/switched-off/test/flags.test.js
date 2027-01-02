import assert from "node:assert/strict";
import test from "node:test";
import { activeFeatures, isOn } from "../src/flags.js";

const acme = { id: "acme", country: "DE", plan: "business" };
const bolt = { id: "bolt", country: "FR", plan: "free" };
const flag = (changes) => ({ name: "checkout", enabled: true, percent: 0, rules: [], ...changes });

test("a disabled flag is off for everyone", () => {
  const rules = [{ type: "customer", ids: ["acme"], show: true }];
  assert.equal(isOn(flag({ enabled: false, percent: 100, rules }), acme), false);
});

test("0 and 100 percent mean nobody and everybody", () => {
  assert.equal(isOn(flag({ percent: 0 }), bolt), false);
  assert.equal(isOn(flag({ percent: 100 }), bolt), true);
});

test("a rule can turn a flag on for one customer", () => {
  const rules = [{ type: "customer", ids: ["acme"], show: true }];
  assert.equal(isOn(flag({ rules }), acme), true);
  assert.equal(isOn(flag({ rules }), bolt), false);
});

test("a rule can turn a flag off for one customer", () => {
  const rules = [{ type: "customer", ids: ["acme"], show: false }];
  assert.equal(isOn(flag({ percent: 100, rules }), acme), false);
  assert.equal(isOn(flag({ percent: 100, rules }), bolt), true);
});

test("the first matching rule wins", () => {
  const rules = [
    { type: "country", countries: ["DE"], show: false },
    { type: "plan", plans: ["business"], show: true },
  ];
  assert.equal(isOn(flag({ percent: 100, rules }), acme), false);
  assert.equal(isOn(flag({ rules: rules.toReversed() }), acme), true);
});

test("a percentage picks a steady share of customers", () => {
  const customers = Array.from({ length: 2_000 }, (_, i) => ({ id: `c${i}`, country: "US", plan: "free" }));
  const half = flag({ percent: 50 });
  const on = customers.filter((customer) => isOn(half, customer));
  assert.ok(on.length > 800 && on.length < 1_200, `${on.length} of 2000`);
  assert.ok(on.every((customer) => isOn(half, customer)));
});

test("lists the features a customer has", () => {
  const flags = [flag({ name: "dark", percent: 100 }), flag({ name: "beta" })];
  assert.deepEqual(activeFeatures(flags, bolt), ["dark"]);
});
