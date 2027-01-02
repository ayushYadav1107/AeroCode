import { isQuiet, parseRange } from "./quiet-hours.js";

/** Urgent messages always buzz. The rest wait until quiet hours are over. */
export function deliver(message, settings, hour) {
  const quiet = settings.quietHours && isQuiet(hour, parseRange(settings.quietHours));
  return quiet && !message.urgent ? "silent" : "buzz";
}
