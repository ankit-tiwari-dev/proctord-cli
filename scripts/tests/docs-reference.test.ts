import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { HELP } from "../../packages/cli/src/cli.ts";
import { BUILTIN_RULES } from "../../packages/policy-engine/src/catalog.ts";
import type { PolicyRule } from "../../packages/core/src/index.ts";
import { commandsPage, rulesPage, writePages } from "../docs-reference.ts";

test("the rules page lists every built-in rule once, with its default state", () => {
  const page = rulesPage(BUILTIN_RULES);
  for (const rule of BUILTIN_RULES) {
    assert.equal(page.split(`<br />\`${rule.id}\` |`).length, 2, `${rule.id} should appear exactly once`);
  }
  assert.match(page, /<br \/>`RULE-BLOCK-AGENT-SELF-TAMPER` \| always-on \| deny \|$/m);
  assert.match(page, /<br \/>`RULE-GIT-COMMIT-ON-PROTECTED` \| off \| ask \|$/m);
  assert.match(page, /^## Agent behavior$/m);
});

test("a pipe or a line break in a rule cannot break the table", () => {
  const rule: PolicyRule = {
    id: "RULE-X",
    name: "a | b",
    description: "line one\nline two",
    event: "PreToolUse",
    action: "INSTRUCT",
    message: "m",
  };
  const row = rulesPage([rule])
    .split("\n")
    .find((line) => line.includes("`RULE-X`"));
  assert.equal(row, String.raw`| **a \| b.** line one line two<br />${"`RULE-X`"} | enforce | warn |`);
});

test("the commands page is the CLI's own help text", () => {
  assert.ok(commandsPage(HELP).includes(HELP.trim()));
  assert.match(commandsPage(HELP), /^title: Commands$/m);
});

test("writePages writes both pages into the folder it is given", () => {
  const dir = mkdtempSync(join(tmpdir(), "proctord-docs-"));
  try {
    const files = writePages(dir);
    assert.deepEqual(files.map((f) => f.slice(dir.length + 1)).sort(), ["commands.md", "rules.md"]);
    assert.match(readFileSync(join(dir, "rules.md"), "utf8"), /^title: Rules$/m);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
