import { Emitter } from "./emitter.js";

export function openShop(stock) {
  const events = new Emitter();
  const messages = [];

  events.once("paid", (order) => {
    messages.push(`Welcome to our first customer, ${order.customer}!`);
  });

  events.on("paid", (order) => {
    stock[order.item] -= order.quantity;
  });

  events.on("paid", (order) => {
    messages.push(`Receipt for ${order.customer}: ${order.quantity} x ${order.item}`);
  });

  return {
    stock,
    messages,
    pay: (order) => events.emit("paid", order),
  };
}
