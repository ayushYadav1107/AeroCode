import assert from "node:assert/strict";
import test from "node:test";
import { createInvoicePages } from "../src/invoices.js";

const dentist = { id: "u1", name: "Leeds Dental" };
const bakery = { id: "u2", name: "Good Crust" };
const pages = createInvoicePages([
  { id: 1001, customerId: "u1", total: 240, address: "1 Mill Lane, Leeds" },
  { id: 1002, customerId: "u2", total: 85, address: "9 High Street, York" },
]);

test("visitors have to sign in", () => {
  assert.equal(pages.list(null).status, 401);
  assert.equal(pages.show(null, "1001").status, 401);
});

test("the list only has your own invoices", () => {
  assert.deepEqual(pages.list(bakery).invoices, [{ id: 1002, total: 85 }]);
});

test("shows your own invoice", () => {
  const page = pages.show(dentist, "1001");
  assert.equal(page.status, 200);
  assert.equal(page.invoice.total, 240);
});

test("an unknown number gives 404", () => {
  assert.equal(pages.show(dentist, "9999").status, 404);
});

test("doesn't show somebody else's invoice", () => {
  const page = pages.show(bakery, "1001");
  assert.equal(page.invoice, undefined);
});

test("somebody else's invoice looks the same as a missing one", () => {
  assert.deepEqual(pages.show(bakery, "1001"), pages.show(bakery, "9999"));
});
