const CHECKS = {
  customer: (rule, customer) => rule.ids.includes(customer.id),
  country: (rule, customer) => rule.countries.includes(customer.country),
  plan: (rule, customer) => rule.plans.includes(customer.plan),
};

/** What the first matching rule says, or undefined when none of them match. */
export function ruleFor(flag, customer) {
  return flag.rules.find((rule) => CHECKS[rule.type](rule, customer))?.show;
}
