// Lets `node --test` import app modules that use the "@/" alias and extensionless paths.
// A test can replace a module by setting globalThis.__stubs = { [specifier]: source }.
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";

const root = new URL("./", import.meta.url);

registerHooks({
  resolve(specifier, context, nextResolve) {
    const stub = globalThis.__stubs?.[specifier];
    if (stub) {
      return { url: `data:text/javascript,${encodeURIComponent(stub)}`, shortCircuit: true };
    }

    const local = specifier.startsWith("@/")
      ? new URL(specifier.slice(2), root)
      : specifier.startsWith(".") && context.parentURL
        ? new URL(specifier, context.parentURL)
        : null;

    if (local && !local.href.includes("/node_modules/")) {
      for (const suffix of [".ts", "/index.ts"]) {
        const candidate = new URL(local.href + suffix);
        if (existsSync(candidate)) return nextResolve(candidate.href, context);
      }
    }
    return nextResolve(specifier, context);
  },
});
