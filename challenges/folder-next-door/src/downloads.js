import { safePath } from "./paths.js";

/** `disk` is a Map of full paths to contents, standing in for the real file system. */
export function createDownloads(folder, disk) {
  return function download(requested) {
    const file = safePath(folder, requested);
    if (!file) return { status: 403 };
    if (!disk.has(file)) return { status: 404 };
    return { status: 200, content: disk.get(file) };
  };
}
