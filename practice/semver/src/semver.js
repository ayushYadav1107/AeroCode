export function parse(version) {
  const found = /^v?(\d+)\.(\d+)\.(\d+)(?:-(.+))?$/.exec(version.trim());
  if (!found) throw new TypeError(`Not a version: ${version}`);
  const [, major, minor, patch, tag] = found;
  return { major: Number(major), minor: Number(minor), patch: Number(patch), tag };
}

/** Negative when a is older, positive when a is newer, 0 when they are equal. */
export function compare(a, b) {
  const left = parse(a);
  const right = parse(b);

  for (const part of ["major", "minor", "patch"]) {
    if (left[part] !== right[part]) return left[part] - right[part];
  }

  // 1.0.0-beta comes before 1.0.0.
  if (left.tag && !right.tag) return -1;
  if (!left.tag && right.tag) return 1;
  return (left.tag ?? "").localeCompare(right.tag ?? "");
}

export function newest(versions) {
  return [...versions].sort(compare).at(-1);
}

export function satisfies(version, range) {
  const kind = range[0];
  if (kind !== "^" && kind !== "~") return compare(version, range) === 0;

  const base = range.slice(1);
  const wanted = parse(base);
  const actual = parse(version);

  if (actual.tag || compare(version, base) < 0) return false;
  if (kind === "~") return actual.major === wanted.major && actual.minor === wanted.minor;

  // Before 1.0.0, a new minor version may break things, so ^ doesn't allow it.
  if (wanted.major === 0) return actual.major === 0 && actual.minor === wanted.minor;
  return actual.major === wanted.major;
}
