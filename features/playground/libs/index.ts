import type { TemplateFile, TemplateFolder } from "../types";

// A file is identified by its path from the project root. Names are not unique: most
// projects have several index.ts or page.tsx files.

export const fileName = (file: Pick<TemplateFile, "filename" | "fileExtension">) =>
  file.fileExtension ? `${file.filename}.${file.fileExtension}` : file.filename;

export const joinPath = (parentPath: string, name: string) =>
  parentPath ? `${parentPath}/${name}` : name;

const nameOf = (item: TemplateFile | TemplateFolder) =>
  "folderName" in item ? item.folderName : fileName(item);

export function findFolder(root: TemplateFolder, path: string): TemplateFolder {
  let folder = root;
  for (const part of path.split("/").filter(Boolean)) {
    const next = folder.items.find(
      (item): item is TemplateFolder => "folderName" in item && item.folderName === part,
    );
    if (!next) throw new Error(`Folder not found: ${path}`);
    folder = next;
  }
  return folder;
}

/** Throws unless `name` is a valid, unused name in `folder`. Paths must stay unique. */
export function assertNameAvailable(folder: TemplateFolder, name: string) {
  if (/[\\/]/.test(name) || name === "." || name === "..") {
    throw new Error(`"${name}" is not a valid name`);
  }
  if (folder.items.some((item) => nameOf(item) === name)) {
    throw new Error(`"${name}" already exists here`);
  }
}

/** Returns a copy of the tree with new contents for the files at the given paths. */
export function writeContents(
  root: TemplateFolder,
  contents: Map<string, string>,
): TemplateFolder {
  const next = structuredClone(root);
  for (const [path, content] of contents) {
    const slash = path.lastIndexOf("/");
    const file = findFolder(next, path.slice(0, Math.max(slash, 0))).items.find(
      (item): item is TemplateFile =>
        !("folderName" in item) && fileName(item) === path.slice(slash + 1),
    );
    if (!file) throw new Error(`File not found: ${path}`);
    file.content = content;
  }
  return next;
}
