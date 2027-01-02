/** A stand-in for the database. Reading and writing both take a moment. */
export function createCards(balances) {
  const stored = new Map(Object.entries(balances));
  const moment = () => new Promise((resolve) => setTimeout(resolve, 2));

  return {
    async read(card) {
      await moment();
      return stored.get(card);
    },
    async write(card, balance) {
      await moment();
      stored.set(card, balance);
    },
  };
}
