import { overlaps, toMinutes } from "./times.js";

export function createRoom(name) {
  const bookings = [];

  return {
    name,

    book(who, from, to) {
      const wanted = { who, start: toMinutes(from), end: toMinutes(to) };
      if (wanted.end <= wanted.start) return { ok: false, reason: "ends before it starts" };

      const clash = bookings.find((booking) => overlaps(booking, wanted));
      if (clash) return { ok: false, reason: `already taken by ${clash.who}` };

      bookings.push(wanted);
      return { ok: true };
    },

    count: () => bookings.length,
  };
}
