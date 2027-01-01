// run: npm test
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { useFileExplorer, type FileSync } from "./useFileExplorer.ts";
import { findFolder } from "../libs/index.ts";
import type { TemplateFile, TemplateFolder } from "../types/index.ts";

const file = (filename: string, content: string): TemplateFile => ({
  filename,
  fileExtension: "ts",
  content,
});

const store = useFileExplorer.getState;
let saved: TemplateFolder[];
let sync: FileSync;

/** Contents of `<dir>/index.ts` in the last tree sent to the server. */
const savedIndex = (dir: string) =>
  (findFolder(saved.at(-1)!, dir).items.find(
    (item) => "filename" in item && item.filename === "index",
  ) as TemplateFile | undefined)?.content;

const open = (dir: string) => {
  const target = findFolder(store().templateData!, dir).items[0] as TemplateFile;
  store().openFile(target, dir);
};

beforeEach(() => {
  saved = [];
  sync = { instance: null, saveTemplateData: async (tree) => void saved.push(tree) };
  store().closeAllFiles();
  store().setTemplateData({
    folderName: "root",
    items: [
      { folderName: "a", items: [file("index", "A")] },
      { folderName: "b", items: [file("index", "B")] },
      { folderName: "ab", items: [file("index", "AB")] },
    ],
  });
});

test("files that share a name open as separate tabs and save independently", async () => {
  open("a");
  open("b");
  assert.deepEqual(store().openFiles.map((f) => [f.id, f.content]), [
    ["a/index.ts", "A"],
    ["b/index.ts", "B"],
  ]);

  store().updateFileContent("b/index.ts", "B2");
  await store().saveFiles(["b/index.ts"], sync);
  assert.equal(savedIndex("a"), "A");
  assert.equal(savedIndex("b"), "B2");
});

test("saving several files persists all of them in one write", async () => {
  open("a");
  open("b");
  store().updateFileContent("a/index.ts", "A2");
  store().updateFileContent("b/index.ts", "B2");
  await store().saveFiles(["a/index.ts", "b/index.ts"], sync);
  assert.equal(saved.length, 1);
  assert.deepEqual([savedIndex("a"), savedIndex("b")], ["A2", "B2"]);
});

test("overlapping saves do not drop each other's changes", async () => {
  open("a");
  open("b");
  store().updateFileContent("a/index.ts", "A2");
  store().updateFileContent("b/index.ts", "B2");
  await Promise.all([
    store().saveFiles(["a/index.ts"], sync),
    store().saveFiles(["b/index.ts"], sync),
  ]);
  assert.deepEqual([savedIndex("a"), savedIndex("b")], ["A2", "B2"]);
});

test("text typed during a save is kept and stays marked unsaved", async () => {
  open("a");
  store().updateFileContent("a/index.ts", "A2");
  sync.saveTemplateData = async () => store().updateFileContent("a/index.ts", "A3");
  await store().saveFiles(["a/index.ts"], sync);
  const [tab] = store().openFiles;
  assert.deepEqual([tab.content, tab.hasUnsavedChanges], ["A3", true]);
});

test("a failed save leaves the file unsaved and the tree unchanged", async () => {
  open("a");
  store().updateFileContent("a/index.ts", "A2");
  const before = store().templateData;
  sync.saveTemplateData = async () => {
    throw new Error("offline");
  };
  await store().saveFiles(["a/index.ts"], sync);
  assert.equal(store().openFiles[0].hasUnsavedChanges, true);
  assert.equal(store().templateData, before);
});

test("open tabs follow a folder rename, and only that folder", async () => {
  open("a");
  open("ab");
  const folder = findFolder(store().templateData!, "a");
  await store().handleRenameFolder(folder, "z", "", sync);
  assert.deepEqual(store().openFiles.map((f) => f.id), ["z/index.ts", "ab/index.ts"]);

  store().updateFileContent("z/index.ts", "Z");
  await store().saveFiles(["z/index.ts"], sync);
  assert.equal(savedIndex("z"), "Z");
});

test("deleting one file leaves its namesakes alone", async () => {
  open("a");
  open("b");
  await store().handleDeleteFile(file("index", ""), "a", sync);
  assert.equal(savedIndex("a"), undefined);
  assert.equal(savedIndex("b"), "B");
  assert.deepEqual(store().openFiles.map((f) => f.id), ["b/index.ts"]);
});

test("rejects names that would make a path ambiguous", async () => {
  await store().handleAddFile(file("index", ""), "a", sync);
  await store().handleAddFile(file("x/y", ""), "a", sync);
  await store().handleRenameFolder(findFolder(store().templateData!, "a"), "b", "", sync);
  assert.equal(saved.length, 0);
});
