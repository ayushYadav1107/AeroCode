const split = (path) => path.split("/").filter((part) => part !== "");

/** Returns the values from the address, or null when it doesn't match. */
export function match(pattern, path) {
  const expected = split(pattern);
  const actual = split(path);
  const params = {};

  for (let i = 0; i < expected.length; i += 1) {
    if (expected[i] === "*") {
      params.rest = actual.slice(i).join("/");
      return params;
    }
    if (i >= actual.length) return null;

    if (expected[i].startsWith(":")) {
      params[expected[i].slice(1)] = decodeURIComponent(actual[i]);
    } else if (expected[i] !== actual[i]) {
      return null;
    }
  }

  return actual.length > expected.length ? null : params;
}

export function createRouter() {
  const routes = [];

  return {
    add(method, pattern, handler) {
      routes.push({ method, pattern, handler });
      return this;
    },

    /** The first route that fits wins. */
    find(method, path) {
      const [address] = path.split("?");
      let wrongMethod = false;

      for (const route of routes) {
        const params = match(route.pattern, address);
        if (!params) continue;
        if (route.method === method) return { status: 200, handler: route.handler, params };
        wrongMethod = true;
      }

      return { status: wrongMethod ? 405 : 404 };
    },
  };
}
