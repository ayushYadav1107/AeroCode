import assert from "node:assert/strict";
import test from "node:test";
import { linkTag, returnPath, safeHref } from "../src/links.js";

const SITE = "https://shop.example";

test("keeps normal links as they are", () => {
  assert.equal(safeHref("https://news.example/today"), "https://news.example/today");
  assert.equal(safeHref("mailto:hi@shop.example"), "mailto:hi@shop.example");
});

test("adds https when it's missing", () => {
  assert.equal(safeHref(" news.example/today "), "https://news.example/today");
});

test("refuses links that run code", () => {
  assert.equal(safeHref("javascript:alert(1)"), null);
  assert.equal(safeHref("  JavaScript:alert(1)"), null);
  assert.equal(safeHref("data:text/html,hi"), null);
});

test("nothing typed means no link", () => {
  assert.equal(safeHref("   "), null);
});

test("an address that makes no sense is refused, not thrown", () => {
  assert.equal(safeHref("http://"), null);
});

test("returns to a page on this site", () => {
  assert.equal(returnPath("/orders?page=2"), "/orders?page=2");
});

test("never returns to another site", () => {
  assert.equal(returnPath("https://evil.example"), "/");
  assert.equal(returnPath("//evil.example"), "/");
  assert.equal(returnPath("/\\evil.example"), "/");
});

test("uses the fallback when there is no page to return to", () => {
  assert.equal(returnPath(undefined, "/home"), "/home");
  assert.equal(returnPath(["/a"], "/home"), "/home");
});

test("labels can't add HTML", () => {
  assert.equal(linkTag("javascript:x", '<b>"hi"</b>', SITE), "&lt;b&gt;&quot;hi&quot;&lt;/b&gt;");
  assert.equal(linkTag(`${SITE}/?a=1&b=2`, "A & B", SITE), `<a href="${SITE}/?a=1&amp;b=2">A &amp; B</a>`);
});

test("links to other sites are marked, and our own aren't", () => {
  assert.equal(
    linkTag("https://news.example/", "News", SITE),
    '<a href="https://news.example/" rel="nofollow noopener">News</a>',
  );
  assert.equal(linkTag(`${SITE}/help`, "", SITE), `<a href="${SITE}/help">${SITE}/help</a>`);
});
