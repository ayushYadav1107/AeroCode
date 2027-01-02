import path from "node:path/posix";

function isInside(folder, target) {
  return target === folder || target.startsWith(folder);
}

/** The full path of a requested file, or null when it would leave the folder. */
export function safePath(folder, requested) {
  const target = path.resolve(folder, decodeURIComponent(requested).replace(/^\/+/, ""));
  return isInside(folder, target) ? target : null;
}
