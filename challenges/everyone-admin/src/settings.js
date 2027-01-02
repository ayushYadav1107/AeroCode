import { merge } from "./merge.js";

export function defaultSettings() {
  return { theme: "light", editor: { fontSize: 14, tabs: false }, shortcuts: {} };
}

/** Reads a file someone exported earlier and puts it on top of their settings. */
export function importSettings(user, text) {
  let imported;
  try {
    imported = JSON.parse(text);
  } catch {
    return { ok: false, message: "That isn't a settings file" };
  }

  user.settings = merge(user.settings, imported);
  return { ok: true };
}
