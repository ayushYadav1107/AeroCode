// Every date is handled in UTC so results don't depend on the server's time zone.
export function parseDay(day) {
  return new Date(`${day}T00:00:00Z`);
}

export function formatDay(date) {
  return date.toISOString().slice(0, 10);
}

export function addMonths(date, count) {
  const result = new Date(date);
  result.setUTCMonth(result.getUTCMonth() + count);
  return result;
}
