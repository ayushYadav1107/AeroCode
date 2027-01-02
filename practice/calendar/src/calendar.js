/** Joins meetings that overlap or touch. */
export function joinMeetings(meetings) {
  const sorted = meetings.map((meeting) => ({ ...meeting })).sort((a, b) => a.start - b.start);
  const joined = [];

  for (const meeting of sorted) {
    const last = joined.at(-1);
    if (last && meeting.start <= last.end) {
      last.end = Math.max(last.end, meeting.end);
    } else {
      joined.push(meeting);
    }
  }

  return joined;
}

/** Gaps of at least `minutes` between the start and end of the day. */
export function freeSlots(meetings, day, minutes) {
  const slots = [];
  let free = day.start;

  for (const meeting of joinMeetings(meetings)) {
    if (meeting.end <= day.start || meeting.start >= day.end) continue;
    if (meeting.start - free >= minutes) slots.push({ start: free, end: meeting.start });
    free = meeting.end;
  }

  if (day.end - free >= minutes) slots.push({ start: free, end: day.end });
  return slots;
}

export function clock(minutes) {
  const hours = Math.floor(minutes / 60);
  return `${String(hours).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}
