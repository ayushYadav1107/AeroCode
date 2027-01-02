/**
 * Turns pieces of a file into lines. A piece can stop anywhere, even halfway
 * through a word, so the unfinished line waits for the next piece.
 */
export async function* readLines(pieces) {
  let rest = "";

  for await (const piece of pieces) {
    const lines = (rest + piece).split("\n");
    rest = lines.pop();
    for (const line of lines) yield line;
  }
}
