const words = (text) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

export function buildIndex(documents) {
  const index = new Map();

  documents.forEach((document, position) => {
    for (const word of words(`${document.title} ${document.body}`)) {
      const counts = index.get(word) ?? new Map();
      counts.set(position, (counts.get(position) ?? 0) + 1);
      index.set(word, counts);
    }
  });

  return { documents, index };
}

/** Documents must contain every word. Words in the title count five times. */
export function search({ documents, index }, query, { page = 1, perPage = 10 } = {}) {
  const wanted = [...new Set(words(query))];
  if (wanted.length === 0) return { total: 0, pages: 0, results: [] };

  const scored = documents
    .map((document, position) => {
      const counts = wanted.map((word) => index.get(word)?.get(position) ?? 0);
      if (counts.includes(0)) return { document, score: 0 };
      const inTitle = wanted.filter((word) => words(document.title).includes(word)).length;
      return { document, score: counts.reduce((a, b) => a + b, 0) + inTitle * 5 };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);

  const first = (page - 1) * perPage;
  return {
    total: scored.length,
    pages: Math.ceil(scored.length / perPage),
    results: scored.slice(first, first + perPage).map(({ document }) => document),
  };
}

/** Wraps each match in [ and ]. */
export function highlight(text, query) {
  const wanted = new Set(words(query));
  return text.replace(/[\p{L}\p{N}]+/gu, (word) =>
    wanted.has(word.toLowerCase()) ? `[${word}]` : word,
  );
}
