/** Breaks text into lines of at most `width` characters, between words if possible. */
export function wrap(text, width) {
  const lines = [];
  let line = "";

  for (let word of text.split(/\s+/).filter(Boolean)) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line);
      line = "";
    }
    // A word that is too long for any line has to be cut.
    while (word.length > width) {
      lines.push(word.slice(0, width));
      word = word.slice(width);
    }
    line = line ? `${line} ${word}` : word;
  }

  if (line) lines.push(line);
  return lines;
}

/** Shortens text to `length`, counting the three dots. */
export function shorten(text, length) {
  if (text.length <= length) return text;
  return `${text.slice(0, length - 3).trimEnd()}...`;
}

/** Lines up rows of cells, with numbers on the right. */
export function table(rows) {
  const widths = rows[0].map((_, column) =>
    Math.max(...rows.map((row) => String(row[column]).length)),
  );

  return rows
    .map((row) =>
      row
        .map((cell, column) =>
          typeof cell === "number"
            ? String(cell).padStart(widths[column])
            : cell.padEnd(widths[column]),
        )
        .join("  ")
        .trimEnd(),
    )
    .join("\n");
}
