import { withLock } from "./lock.js";

export function createTill(cards) {
  return {
    /** Takes money off a card, unless there isn't enough on it. */
    pay(card, amount) {
      return withLock(card, async () => {
        const balance = await cards.read(card);
        if (balance === undefined) throw new Error(`Unknown card: ${card}`);
        if (balance < amount) return { paid: false, balance };

        await cards.write(card, balance - amount);
        return { paid: true, balance: balance - amount };
      });
    },
  };
}
