import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Flags every setState called directly in a useEffect body, including
      // the two patterns this codebase relies on throughout: hydrating from
      // localStorage/next-themes after mount (avoids SSR mismatch) and
      // syncing local state from a server prop or a Supabase Realtime
      // subscription — both are the documented valid uses of an effect.
      "react-hooks/set-state-in-effect": "off",
      // This codebase already uses a leading underscore to mark a
      // destructured field as intentionally unused (e.g. pulling
      // consentimiento_aceptado out of a payload without processing it
      // further) — recognize that convention instead of warning on it.
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", destructuredArrayIgnorePattern: "^_" },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
