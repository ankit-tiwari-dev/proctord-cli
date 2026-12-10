import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runCli } from "../src/cli.ts";
import { handleAuditCommand } from "../src/commands/audit.ts";
import { handleSpecCommand } from "../src/commands/spec.ts";

function project(): string {
  const dir = mkdtempSync(join(tmpdir(), "proctord-exit-"));
  mkdirSync(join(dir, ".proctord"));
  return dir;
}

test("regression: a command that did not do what was asked exits non-zero", () => {
  // spec, audit, start, stop, status and explain returned strings and cli.ts printed them with exit 0 (I-39 class).
  const dir = project();
  try {
    assert.equal(handleSpecCommand("bogus", [], dir).exitCode, 1);
    assert.equal(handleAuditCommand("bogus", [], dir).exitCode, 1);
    assert.equal(handleAuditCommand("show", [], dir).exitCode, 1);
    assert.equal(handleAuditCommand("list", [], dir).exitCode, 0, "an empty log is information, not a failure");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("an unknown command fails with the help text; help itself succeeds", async () => {
  assert.equal(await runCli(["no-such-command"]), 1);
  assert.equal(await runCli(["help"]), 0);
  assert.equal(await runCli(["cost", "claude-sonnet-4-5", "lots", "1"]), 1);
});

test("--version and -v print the package version; --help and -h print the help", async () => {
  const { version } = JSON.parse(readFileSync(new URL("../../../package.json", import.meta.url), "utf8")) as {
    version: string;
  };
  for (const flag of ["--version", "-v"]) {
    const out = await captured(() => runCli([flag]));
    assert.equal(out.code, 0, flag);
    assert.equal(out.text.trim(), version, flag);
  }
  for (const flag of ["--help", "-h"]) {
    const out = await captured(() => runCli([flag]));
    assert.equal(out.code, 0, flag);
    assert.match(out.text, /USAGE:/, flag);
    assert.ok(out.text.includes(`v${version}`), flag);
  }
});

async function captured(run: () => Promise<number>): Promise<{ code: number; text: string }> {
  const log = console.log;
  let text = "";
  console.log = (...parts: unknown[]) => {
    text += parts.join(" ") + "\n";
  };
  try {
    return { code: await run(), text };
  } finally {
    console.log = log;
  }
}
