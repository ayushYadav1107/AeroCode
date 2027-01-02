const KEY = "recipes:settings";

export function save(storage, settings) {
  storage.setItem(KEY, JSON.stringify(settings));
}

export function load(storage) {
  const saved = JSON.parse(storage.getItem(KEY) ?? "{}");

  return {
    name: saved.name ?? "",
    theme: saved.theme ?? "light",
    favourites: new Set(Array.isArray(saved.favourites) ? saved.favourites : []),
  };
}
