export function canRead(user, document) {
  return document.isPublic || user.id === document.ownerId || user.teams.includes(document.team);
}

export function canEdit(user, document) {
  const isOwner = user.id === document.ownerId;
  const isEditor = user.role === "editor" && user.teams.includes(document.team);

  return isOwner || isEditor && !document.locked;
}
