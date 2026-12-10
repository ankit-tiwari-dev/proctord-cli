import test from "node:test";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PolicyEngine, createBuiltinRules } from "../src/index.ts";

const ROOT = process.platform === "win32" ? "C:\\work\\proj" : "/work/proj";

function decide(engine: PolicyEngine, command: string) {
  return engine.evaluate({ event: "PreToolUse", toolName: "Bash", toolInput: { command }, projectRoot: ROOT });
}

function withHome<T>(home: string, fn: () => T): T {
  const prev = process.env.PROCTORD_HOME;
  process.env.PROCTORD_HOME = home;
  try {
    return fn();
  } finally {
    if (prev === undefined) delete process.env.PROCTORD_HOME;
    else process.env.PROCTORD_HOME = prev;
  }
}

test("regression: glob write targets that the shell expands into protected paths are denied", () => {
  const home = join(tmpdir(), "cp-home-glob-guard");
  withHome(home, () => {
    const engine = new PolicyEngine(createBuiltinRules({ protectedFiles: [join(ROOT, "rules", "custom.ts")] }));
    const denied = [
      "cp /tmp/x .proct?rd/policies.json",
      "cp /tmp/x .proctor[d]/policies.json",
      "install -m644 a .proct?rd/policies.json",
      "cp /tmp/x .proc*/policies.json",
      "cp /tmp/x .proc{tord,x}/policies.json",
      "cp /tmp/x ./.proct?rd/specs/a.md",
      "echo x > .proct?rd/policies.json",
      "cp /tmp/x .gi?/hooks/pre-commit",
      "cp /tmp/x .g[i]t/config",
      "cp /tmp/x $PROCTORD_HOME/polic?es.json",
      "cp /tmp/x rules/cust?m.ts",
      "cd src && cp /tmp/x ../.proct?rd/policies.json",
    ];
    for (const command of denied) {
      const res = decide(engine, command);
      assert.equal(res.decision, "DENY", `${command} -> ${res.decision} (${res.matchedRuleId ?? "-"})`);
      assert.equal(res.matchedRuleId, "RULE-BLOCK-PROCTORD-MUTATION", command);
    }
    for (const command of [
      "cp a src/*.ts dist/",
      "touch build/x?.log",
      "cp a.txt src/[ab].ts",
      "rm dist/*.js",
      "cp a ?proctord.txt",
      "cp a docs/{a,b}.md",
    ]) {
      const res = decide(engine, command);
      assert.equal(res.decision, "ALLOW", `${command} -> ${res.decision} (${res.matchedRuleId ?? "-"})`);
    }
  });
});
