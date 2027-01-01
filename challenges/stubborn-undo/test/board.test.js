import assert from "node:assert/strict";
import test from "node:test";
import { addColumn, cardsIn, createBoard, moveCard } from "../src/board.js";
import { createHistory } from "../src/history.js";

const titles = (board) => board.columns.map((column) => column.title);

test("moves a card to another column", () => {
  const board = moveCard(createBoard(), "Fix login", "To do", "Done");
  assert.deepEqual(cardsIn(board, "To do"), ["Write docs"]);
  assert.deepEqual(cardsIn(board, "Done"), ["Fix login"]);
});

test("undoes and redoes adding a column", () => {
  const history = createHistory(createBoard());
  history.commit(addColumn(history.current(), "Blocked"));

  history.undo();
  assert.deepEqual(titles(history.current()), ["To do", "Done"]);

  history.redo();
  assert.deepEqual(titles(history.current()), ["To do", "Done", "Blocked"]);
});

test("undoes moving a card", () => {
  const history = createHistory(createBoard());
  history.commit(moveCard(history.current(), "Fix login", "To do", "Done"));

  history.undo();
  assert.deepEqual(cardsIn(history.current(), "To do"), ["Write docs", "Fix login"]);
  assert.deepEqual(cardsIn(history.current(), "Done"), []);
});

test("undoes several moves one at a time", () => {
  const history = createHistory(createBoard());
  history.commit(moveCard(history.current(), "Fix login", "To do", "Done"));
  history.commit(moveCard(history.current(), "Write docs", "To do", "Done"));

  history.undo();
  assert.deepEqual(cardsIn(history.current(), "Done"), ["Fix login"]);

  history.undo();
  assert.deepEqual(cardsIn(history.current(), "Done"), []);
});

test("does nothing when there is nothing to undo", () => {
  const history = createHistory(createBoard());
  history.undo();
  assert.deepEqual(history.current(), createBoard());
});
