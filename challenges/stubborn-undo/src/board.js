// Boards are never changed in place. Each action returns a new board, and the
// history keeps the old ones for undo.
export function createBoard() {
  return {
    columns: [
      { title: "To do", cards: ["Write docs", "Fix login"] },
      { title: "Done", cards: [] },
    ],
  };
}

export function addColumn(board, title) {
  return { ...board, columns: [...board.columns, { title, cards: [] }] };
}

export function moveCard(board, card, from, to) {
  const columns = [...board.columns];
  const source = columns.find((column) => column.title === from);
  const target = columns.find((column) => column.title === to);

  source.cards = source.cards.filter((other) => other !== card);
  target.cards = [...target.cards, card];

  return { ...board, columns };
}

export function cardsIn(board, title) {
  return board.columns.find((column) => column.title === title).cards;
}
