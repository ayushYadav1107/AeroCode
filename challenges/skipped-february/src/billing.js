import { addMonths, formatDay, parseDay } from "./dates.js";

// The first payment is taken at sign-up, so renewals start one month later.
export function renewalDays(signUpDay, count) {
  const start = parseDay(signUpDay);

  return Array.from({ length: count }, (_, index) =>
    formatDay(addMonths(start, index + 1)),
  );
}

export function chargesInMonth(signUpDay, month) {
  return renewalDays(signUpDay, 24).filter((day) => day.startsWith(month)).length;
}
