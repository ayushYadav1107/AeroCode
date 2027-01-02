import { shorten, tidy } from "./text.js";

const NAME_LENGTH = 12;

export function displayName(user) {
  return shorten(tidy(user.name) || "Anonymous", NAME_LENGTH);
}

export function byline(post) {
  return `${displayName(post.author)}, ${post.minutes} min read`;
}
