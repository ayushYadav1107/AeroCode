// The supplier feed sends prices as text, such as "$1,299.00".
export function parsePrice(text) {
  return text.replace("$", "").replaceAll(",", "");
}

export function formatPrice(amount) {
  return `$${Number(amount).toFixed(2)}`;
}
