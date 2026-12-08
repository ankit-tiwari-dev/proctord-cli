import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { CONTEXT_EVENTS, auditDbPath, proctordHome, daemonLockPath, projectPolicyPath } from "../src/index.ts";

test("regression: an empty PROCTORD_HOME means the default folder, for every reader", () => {
  // config.ts used `??` and command-checks.ts used `||`, so an empty value pointed one at "policies.json" in the
  // current folder while the self-tamper rule protected ~/.proctord.
  assert.equal(proctordHome({ PROCTORD_HOME: "" }, "/home/dev"), join("/home/dev", ".proctord"));
  assert.equal(proctordHome({}, "/home/dev"), join("/home/dev", ".proctord"));
  assert.equal(proctordHome({ PROCTORD_HOME: "/state" }, "/home/dev"), "/state");
});

test("project state paths all sit in the project's .proctord folder", () => {
  assert.equal(auditDbPath("/p"), join("/p", ".proctord", "audit.db"));
  assert.equal(daemonLockPath("/p"), join("/p", ".proctord", "daemon.lock"));
  assert.equal(projectPolicyPath("/p", "local"), join("/p", ".proctord", "policies.local.json"));
  assert.ok(CONTEXT_EVENTS.has("SessionStart") && !CONTEXT_EVENTS.has("PreToolUse"));
});

test("regression: a relative PROCTORD_HOME is refused instead of resolving inside the current folder", () => {
  // ".proctord" pointed every user-scope read at <project>/.proctord, a folder the agent can write.
  for (const value of [".proctord", "state", "./x", "../x"]) {
    assert.throws(() => proctordHome({ PROCTORD_HOME: value }, "/home/dev"), /PROCTORD_HOME must be an absolute path/);
  }
});
