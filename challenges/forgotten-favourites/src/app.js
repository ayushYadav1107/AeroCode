import { load, save } from "./storage.js";

export function openApp(storage) {
  const settings = load(storage);

  const change = (update) => {
    update();
    save(storage, settings);
  };

  return {
    greeting: () => (settings.name ? `Hello, ${settings.name}` : "Hello"),
    theme: () => settings.theme,
    setName: (name) => change(() => (settings.name = name)),
    setTheme: (theme) => change(() => (settings.theme = theme)),

    isFavourite: (recipe) => settings.favourites.has(recipe),
    toggleFavourite: (recipe) =>
      change(() => {
        if (!settings.favourites.delete(recipe)) settings.favourites.add(recipe);
      }),
  };
}
