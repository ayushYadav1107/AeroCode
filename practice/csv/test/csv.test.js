import assert from "node:assert/strict";
import test from "node:test";
import { parseCsv, parseRows, toCsv } from "../src/csv.js";

test("splits cells and lines", () => {
  assert.deepEqual(parseRows("a,b\n1,2\n"), [["a", "b"], ["1", "2"]]);
});

test("reads the last line without a line break", () => {
  assert.deepEqual(parseRows("a,b\n1,2"), [["a", "b"], ["1", "2"]]);
});

test("keeps an empty last cell", () => {
  assert.deepEqual(parseRows("a,b\n1,"), [["a", "b"], ["1", ""]]);
});

test("ignores Windows line endings", () => {
  assert.deepEqual(parseRows("a,b\r\n1,2\r\n"), [["a", "b"], ["1", "2"]]);
});

test("keeps commas and line breaks inside quotes", () => {
  assert.deepEqual(parseRows('"Doe, Jane","line 1\nline 2"'), [["Doe, Jane", "line 1\nline 2"]]);
});

test("turns two quotes into one", () => {
  assert.deepEqual(parseRows('"say ""hi""",2'), [['say "hi"', "2"]]);
});

test("names each cell after its header", () => {
  assert.deepEqual(parseCsv("name,age\nAda,36\nAlan"), [
    { name: "Ada", age: "36" },
    { name: "Alan", age: "" },
  ]);
});

test("an empty file has no rows", () => {
  assert.deepEqual(parseRows(""), []);
  assert.deepEqual(parseCsv(""), []);
});

test("quotes only the cells that need it", () => {
  assert.equal(toCsv([["plain", "a,b"], ['5"', "x\ny"], [1, 2]]), 'plain,"a,b"\n"5""","x\ny"\n1,2');
});
