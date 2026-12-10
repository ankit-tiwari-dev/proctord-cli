// Writes the docs site's command and rule reference pages from the CLI itself, so they cannot drift from the code.
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { HELP } from "../packages/cli/src/cli.ts";
import { BUILTIN_RULES } from "../packages/policy-engine/src/catalog.ts";
import type { PolicyRule } from "../packages/core/src/index.ts";

const OUT = resolve(import.meta.dirname, "..", "website", "src", "content", "docs", "reference");

/** Generated pages are not files on GitHub, so they get no edit link or git date. */
const GENERATED = "editUrl: false\nlastUpdated: false";

const DOES: Record<string, string> = {
  DENY: "deny",
  REQUIRE_MANUAL_APPROVAL: "ask",
  INSTRUCT: "warn",
  ALLOW: "allow",
};

function state(rule: PolicyRule): string {
  if (rule.alwaysOn) return "always-on";
  if (rule.enabledByDefault === false) return "off";
  return rule.mode ?? "enforce";
}

function heading(category: string): string {
  const words = category.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Rule text goes into an HTML table: a Markdown table cell cannot hold every character a rule's text may use. */
function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Rule text marks code with backticks; every other character is shown as written. */
export function inlineHtml(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .split("`")
    .map((part, i) => (i % 2 === 1 ? `<code>${escapeHtml(part)}</code>` : escapeHtml(part)))
    .join("");
}

function row(rule: PolicyRule): string {
  const does = DOES[rule.action] ?? rule.action.toLowerCase();
  const what = `<strong>${inlineHtml(rule.name)}.</strong> ${inlineHtml(rule.description ?? rule.message)}`;
  return `<tr><td>${what}<br /><code>${escapeHtml(rule.id)}</code></td><td>${state(rule)}</td><td>${does}</td></tr>`;
}

export function rulesPage(rules: readonly PolicyRule[]): string {
  const byCategory = new Map<string, PolicyRule[]>();
  for (const rule of rules) {
    const key = rule.category ?? "other";
    byCategory.set(key, [...(byCategory.get(key) ?? []), rule]);
  }
  const sections = [...byCategory].map(([category, list]) =>
    [
      `## ${heading(category)}`,
      "",
      "<table>",
      "<thead><tr><th>Rule</th><th>Default</th><th>Does</th></tr></thead>",
      "<tbody>",
      ...list.map(row),
      "</tbody>",
      "</table>",
    ].join("\n"),
  );
  return [
    "---",
    "title: Rules",
    "description: Every built-in rule, its default state and what it does.",
    GENERATED,
    "---",
    "",
    `Proctord ships ${rules.length} rules. **Default** is the state in a new project: \`enforce\` decides the call, \`off\` is opt-in, and \`always-on\` cannot be switched off. **Does** is what an enforced rule does with a matching call: deny it, ask you, or let it run with a warning. Change a rule with \`proctord policies\` ([Manage rules](../../guides/rules/)); \`proctord policies show <id>\` shows its parameters.`,
    "",
    ...sections.flatMap((s) => [s, ""]),
  ].join("\n");
}

export function commandsPage(help: string): string {
  return [
    "---",
    "title: Commands",
    "description: Every proctord command, as printed by proctord --help.",
    GENERATED,
    "---",
    "",
    "This is the output of `proctord --help` for this version. Commands that stop, pause or weaken supervision are denied when an agent runs them, so run them in your own terminal.",
    "",
    "```text",
    help.trim(),
    "```",
    "",
  ].join("\n");
}

export function writePages(outDir = OUT): string[] {
  mkdirSync(outDir, { recursive: true });
  const files = [
    [join(outDir, "rules.md"), rulesPage(BUILTIN_RULES)],
    [join(outDir, "commands.md"), commandsPage(HELP)],
  ] as const;
  for (const [file, text] of files) writeFileSync(file, text);
  return files.map(([file]) => file);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  writePages();
  console.log(`docs-reference: ${BUILTIN_RULES.length} rules and the command list written`);
}
