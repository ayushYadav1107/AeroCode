import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Challenge } from "../types";

// The order shown to visitors, and the only folder names a URL can load.
export const CHALLENGE_SLUGS = [
  "hundred-dollar-bargain",
  "skipped-february",
  "missing-stock",
  "stubborn-undo",
  "stuck-uploads",
];

export interface ChallengeFix {
  file: string;
  find: string;
  replace: string;
}

/** The fix is only for checking the challenge. Never send it to the browser. */
export async function readChallenge(
  slug: string,
): Promise<{ challenge: Challenge; fix: ChallengeFix }> {
  const root = path.join(process.cwd(), "challenges", slug);
  // Git on Windows may check these files out with CRLF line endings.
  const read = async (file: string) =>
    (await readFile(path.join(root, file), "utf8")).replaceAll("\r\n", "\n");

  const files: Record<string, string> = {};
  for (const folder of ["src", "test"]) {
    for (const name of (await readdir(path.join(root, folder))).sort()) {
      files[`${folder}/${name}`] = await read(`${folder}/${name}`);
    }
  }

  const { fix, ...info } = JSON.parse(await read("challenge.json"));
  const testFile = Object.keys(files).find((file) => file.startsWith("test/"))!;
  return { fix, challenge: { ...info, slug, files, testFile } };
}

export async function getChallenge(slug: string): Promise<Challenge | null> {
  return CHALLENGE_SLUGS.includes(slug) ? (await readChallenge(slug)).challenge : null;
}
