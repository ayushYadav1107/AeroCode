const RANK = { none: 0, view: 1, comment: 2, edit: 3, owner: 4 };

/** The strongest role someone has. `user` is null for a visitor who isn't signed in. */
export function roleOf(doc, user, now = Date.now()) {
  if (user && user.id === doc.ownerId) return "owner";

  const roles = [doc.linkRole];
  for (const share of doc.shares) {
    if (share.until !== undefined && share.until <= now) continue;
    if (user && (share.userId === user.id || user.teams.includes(share.teamId))) roles.push(share.role);
  }
  return roles.reduce((best, role) => (RANK[role] > RANK[best] ? role : best), "none");
}

export function can(doc, user, role, now) {
  return RANK[roleOf(doc, user, now)] >= RANK[role];
}

/** Shares a document with one person. Sharing again replaces what they had. */
export function shareWith(doc, by, { userId, role, until }, now) {
  if (!can(doc, by, "edit", now)) throw new Error("You can't share this document");
  if (role === "owner") throw new Error("A document has only one owner");

  const others = doc.shares.filter((share) => share.userId !== userId);
  return { ...doc, shares: [...others, { userId, role, until }] };
}

/** Owners can remove anyone. Everyone else can only remove themselves. */
export function removeFrom(doc, by, userId) {
  if (by.id !== userId && by.id !== doc.ownerId) throw new Error("Only the owner can remove other people");
  return { ...doc, shares: doc.shares.filter((share) => share.userId !== userId) };
}
