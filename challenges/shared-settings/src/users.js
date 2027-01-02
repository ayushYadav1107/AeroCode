import { DEFAULT_SETTINGS } from "./defaults.js";

export function createUsers() {
  const users = new Map();

  return {
    signUp(name) {
      const user = {
        name,
        settings: { ...DEFAULT_SETTINGS },
      };
      users.set(name, user);
      return user;
    },

    /** change("ada", "display.theme", "dark") */
    change(name, path, value) {
      const keys = path.split(".");
      const last = keys.pop();
      let target = users.get(name).settings;
      for (const key of keys) target = target[key];
      target[last] = value;
    },

    settingsOf: (name) => users.get(name).settings,
  };
}
