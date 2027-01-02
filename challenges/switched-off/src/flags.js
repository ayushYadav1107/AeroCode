import { bucketFor } from "./bucket.js";
import { ruleFor } from "./rules.js";

function isInRollout(flag, customer) {
  return bucketFor(`${flag.name}:${customer.id}`) < flag.percent;
}

/** Rules come first. Without one, the percentage decides. */
export function isOn(flag, customer) {
  if (!flag.enabled) return false;
  return ruleFor(flag, customer) || isInRollout(flag, customer);
}

export function activeFeatures(flags, customer) {
  return flags.filter((flag) => isOn(flag, customer)).map((flag) => flag.name);
}
