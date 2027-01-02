import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // next/image doesn't work in here. The rule already knows that on Linux but not on
    // Windows, so a disable comment in the file fails on one of them.
    files: ["app/opengraph-image.tsx"],
    rules: { "@next/next/no-img-element": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Generated code and vendored project templates
    "lib/generated/**",
    "Aerocode-starters/**",
  ]),
]);

export default eslintConfig;
