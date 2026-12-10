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
    assert.equal(page.split(`<code>${rule.id}</code></td>`).length, 2, `${rule.id} should appear exactly once`);
  }
  assert.match(page, /<code>RULE-BLOCK-AGENT-SELF-TAMPER<\/code><\/td><td>always-on<\/td><td>deny<\/td><\/tr>$/m);
  assert.match(page, /<code>RULE-GIT-COMMIT-ON-PROTECTED<\/code><\/td><td>off<\/td><td>ask<\/td><\/tr>$/m);
  assert.match(page, /^## Agent behavior$/m);
});

test("regression: rule text with a pipe, a backslash or markup is shown as written", () => {
  const rule: PolicyRule = {
    id: "RULE-X",
    name: "a | b",
    description: "runs `printf '\\x41' | sh`\nand <script> & \\| too",
    event: "PreToolUse",
    action: "INSTRUCT",
    message: "m",
  };
  const row = rulesPage([rule])
    .split("\n")
    .find((line) => line.includes("RULE-X"));
  assert.equal(
    row,
    "<tr><td><strong>a | b.</strong> runs <code>printf '\\x41' | sh</code> and &lt;script&gt; &amp; \\| too" +
      "<br /><code>RULE-X</code></td><td>enforce</td><td>warn</td></tr>",
  );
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
