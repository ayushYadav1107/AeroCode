/** "09:30" -> 570, in minutes since midnight. */
export function toMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function overlaps(a, b) {
  return a.start <= b.end && b.start <= a.end;
}
