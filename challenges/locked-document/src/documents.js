import { canEdit, canRead } from "./access.js";

export function openDocument(user, document) {
  if (!canRead(user, document)) return { ok: false, message: "You can't see this document" };
  return { ok: true, text: document.text };
}

export function changeText(user, document, text) {
  if (!canEdit(user, document)) {
    const message = document.locked ? "This document is locked" : "You can't edit this document";
    return { ok: false, message };
  }
  return { ok: true, document: { ...document, text, lastEditor: user.id } };
}
