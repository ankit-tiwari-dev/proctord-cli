import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";
import globals from "globals";

export default tseslint.config(
  // website/.astro and website/dist are written by Astro; the site's own config files are still linted.
  { ignores: ["node_modules/**", "**/*.vsix", "website/node_modules/**", "website/.astro/**", "website/dist/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.ts", "**/*.js"],
    languageOptions: { globals: { ...globals.node } },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none" },
      ],
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      eqeqeq: ["error", "always", { null: "ignore" }],
    },
  },
  {
    // One owner for shared values: a second hand-written copy drifts (ISSUE.md I-34, I-59; CLAUDE.md rule table).
    files: ["packages/*/src/**/*.ts"],
    ignores: ["packages/core/src/paths.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Literal[value='.proctord']",
          message:
            "Use PROCTORD_DIR or proctordDir() / auditDbPath() / daemonLockPath() from packages/core/src/paths.ts.",
        },
        {
          selector: "Literal[value='audit.db']",
          message: "Use auditDbPath() from packages/core/src/paths.ts.",
        },
        {
          selector: "Literal[value='sess_default']",
          message: "Use DEFAULT_SESSION_ID from packages/core/src/paths.ts.",
        },
        {
          selector: "MemberExpression[property.name='PROCTORD_HOME']",
          message: "Use proctordHome() from packages/core/src/paths.ts; it treats an empty PROCTORD_HOME as unset.",
        },
        {
          selector: "NewExpression[callee.name='Set'] > ArrayExpression > Literal[value='UserPromptSubmit']",
          message:
            "A hook-event set already exists: use CONTEXT_EVENTS from packages/core/src/paths.ts, or add one there.",
        },
      ],
    },
  },
  {
    // Proctord copies these files verbatim (its scripts/cli-copies.ts checks the copies match), so they may
    // import only node: built-ins; an import of another package would not resolve in the copy.
    files: ["packages/storage/src/redactor.ts", "packages/core/src/token-pricing.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ regex: "^\\.", message: "Copied verbatim into Proctord: import only node: built-ins here." }] },
      ],
    },
  },
  {
    // A daemon or server stopped inside `try` stays running when an earlier assertion throws, and the test
    // process never exits (CLAUDE.md → Tests; the e2e hang fixed with exit codes in packages/cli).
    files: ["packages/*/tests/**/*.ts", "scripts/tests/**/*.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "TryStatement > BlockStatement.block CallExpression[callee.property.name='stop']",
          message: "Stop a daemon or server in `finally`, not in `try`: a failed assertion would skip it.",
        },
      ],
    },
  },
  prettier,
);
