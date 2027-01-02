const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

const FILTERS = {
  upper: (value) => value.toUpperCase(),
  money: (value) => `$${(Number(value) / 100).toFixed(2)}`,
};

function lookUp(data, path) {
  let value = data;
  for (const key of path.split(".")) {
    if (value === null || value === undefined) return undefined;
    value = value[key];
  }
  return value;
}

/** An empty list, "", 0, false and missing values all hide a section. */
function isEmpty(value) {
  return !value || (Array.isArray(value) && value.length === 0);
}

// {{name}}, {{price | money}}, {{{html}}} for trusted HTML, {{#if name}}...{{/if}}
export function render(template, data) {
  return template
    .replace(/{{#if ([\w.]+)}}([\s\S]*?){{\/if}}/g, (_, path, body) =>
      isEmpty(lookUp(data, path)) ? "" : body,
    )
    .replace(/({{2,3})\s*([\w.]+)\s*(?:\|\s*(\w+)\s*)?}{2,3}/g, (_, open, path, filter) => {
      const value = lookUp(data, path) ?? "";
      if (filter && !FILTERS[filter]) throw new Error(`Unknown filter: ${filter}`);
      const text = filter ? FILTERS[filter](String(value)) : String(value);
      return open.length === 3 ? text : escapeHtml(text);
    });
}
