import assert from "node:assert/strict";
import test from "node:test";
import { render } from "../src/template.js";

test("fills in values", () => {
  assert.equal(render("Hi {{name}}, {{ name }}!", { name: "Ada" }), "Hi Ada, Ada!");
});

test("reads nested values", () => {
  assert.equal(render("{{user.address.city}}", { user: { address: { city: "Pune" } } }), "Pune");
});

test("missing values become empty text", () => {
  assert.equal(render("[{{nope}}][{{user.name.first}}][{{none.x}}]", { user: {}, none: null }), "[][][]");
});

test("keeps zero and false", () => {
  assert.equal(render("{{count}} {{ok}}", { count: 0, ok: false }), "0 false");
});

test("escapes HTML unless it has three braces", () => {
  const data = { text: `<b>"Tom" & 'Jo'</b>` };
  assert.equal(render("{{text}}", data), "&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jo&#39;&lt;/b&gt;");
  assert.equal(render("{{{text}}}", data), data.text);
});

test("applies filters", () => {
  assert.equal(render("{{name | upper}} {{price|money}}", { name: "ada", price: 1250 }), "ADA $12.50");
  assert.throws(() => render("{{name | shout}}", { name: "a" }), /Unknown filter: shout/);
});

test("shows a section only when there is something to show", () => {
  const template = "a{{#if items}}b{{/if}}c";
  assert.equal(render(template, { items: ["x"] }), "abc");
  assert.equal(render(template, { items: [] }), "ac");
  assert.equal(render(template, {}), "ac");
  assert.equal(render(template, { items: "yes" }), "abc");
});
