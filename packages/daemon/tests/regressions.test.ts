import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { normalizeHookPayload } from "../../core/src/index.ts";
import { SupervisorDaemon } from "../src/index.ts";

// An empty project per test, so rules never read this repo's branch or config.
const project = () => mkdtempSync(join(tmpdir(), "proctord-daemon-reg-"));

test("regression: events persist for a session the daemon has never seen (no pre-seeded session row)", () => {
  const dir = project();
  const daemon = new SupervisorDaemon({ projectPath: dir, dbPath: ":memory:" });
  daemon.handleHookPayload({
    hookEventName: "PreToolUse",
    sessionId: "fresh",
    cwd: dir,
    toolName: "Read",
    toolInput: { file_path: "a.ts" },
  });
  daemon.handleHookPayload({
    hookEventName: "PostToolUse",
    sessionId: "fresh",
    cwd: dir,
    toolName: "Read",
    toolResponse: { ok: true },
  });

  const events = daemon.getStorage().listEventsForSession("fresh");
  assert.equal(events.length, 2);
  assert.deepEqual(
    events.map((e) => e.eventType),
    ["pre_tool", "post_tool"],
  );
  assert.ok(daemon.getStorage().getSession("fresh"));
});

test("regression: Stop and UserPromptSubmit are recorded as themselves, not as post_tool", () => {
  const dir = project();
  const daemon = new SupervisorDaemon({ projectPath: dir, dbPath: ":memory:" });
  daemon.handleHookPayload({ hookEventName: "UserPromptSubmit", sessionId: "s", cwd: dir, prompt: "fix the bug" });
  daemon.handleHookPayload({ hookEventName: "Stop", sessionId: "s", cwd: dir });
  const types = daemon
    .getStorage()
    .listEventsForSession("s")
    .map((e) => e.eventType);
  assert.deepEqual(types, ["user_prompt", "stop"]);
});

test("regression: repeated identical failures in PostToolUse trip the loop breaker for that session only", () => {
  const dir = project();
  const daemon = new SupervisorDaemon({ projectPath: dir, dbPath: ":memory:" });
  const fail = (sessionId: string) =>
    daemon.handleHookPayload({
      hookEventName: "PostToolUse",
      sessionId,
      cwd: dir,
      toolName: "Bash",
      toolResponse: { exit_code: 1, stderr: "Error: Cannot find module 'x'" },
    });
  fail("a");
  fail("a");
  fail("a");
  const next = daemon.handleHookPayload({
    hookEventName: "PreToolUse",
    sessionId: "a",
    cwd: dir,
    toolName: "Bash",
    toolInput: { command: "npm test" },
  });
  assert.equal(next.decision, "REQUIRE_MANUAL_APPROVAL");

  const other = daemon.handleHookPayload({
    hookEventName: "PreToolUse",
    sessionId: "b",
    cwd: dir,
    toolName: "Bash",
    toolInput: { command: "npm test" },
  });
  assert.equal(other.decision, "ALLOW");
});

test("regression: a stored event records the rule that decided it", () => {
  const dir = project();
  const daemon = new SupervisorDaemon({ projectPath: dir, dbPath: ":memory:" });
  const verdict = daemon.handleHookPayload({
    hookEventName: "PreToolUse",
    sessionId: "r",
    cwd: dir,
    toolName: "Bash",
    toolInput: { command: "rm -rf ~" },
  });
  assert.equal(verdict.decision, "DENY");
  assert.ok(verdict.matchedRuleId, "the daemon names the rule in its reply");
  const [event] = daemon.getStorage().listEventsForSession("r");
  assert.equal(event.ruleId, verdict.matchedRuleId);
});

/** What Claude Code 2.1.358 writes to the hook when a command exits non-zero. */
const claudeFailure = (dir: string, command: string, error: string, over: Record<string, unknown> = {}) =>
  normalizeHookPayload(
    "PostToolUseFailure",
    {
      session_id: "c",
      transcript_path: "t.jsonl",
      cwd: dir,
      hook_event_name: "PostToolUseFailure",
      tool_name: "Bash",
      tool_input: { command, description: "Run it" },
      error,
      is_interrupt: false,
      ...over,
    },
    dir,
  );

/** The decision on the next call after these failed ones. */
function afterFailures(failures: [command: string, error: string, over?: Record<string, unknown>][]) {
  const dir = project();
  const daemon = new SupervisorDaemon({ projectPath: dir, dbPath: ":memory:" });
  for (const [command, error, over] of failures) daemon.handleHookPayload(claudeFailure(dir, command, error, over));
  const next = daemon.handleHookPayload({
    hookEventName: "PreToolUse",
    sessionId: "c",
    cwd: dir,
    toolName: "Bash",
    toolInput: { command: "npm run lint" },
  });
  return { next, events: daemon.getStorage().listEventsForSession("c") };
}

test("regression: a failed Claude Code call is recorded as a finished call with its error", () => {
  const { events } = afterFailures([["npm test", "Exit code 1\nError: boom"]]);
  assert.equal(events[0].eventType, "post_tool");
  assert.equal(events[0].policyVerdict, "ALLOW");
  assert.deepEqual(events[0].toolInput, { command: "npm test", description: "Run it" });
  assert.deepEqual(events[0].toolOutput, { error: "Exit code 1\nError: boom" });
});

test("regression: the same Claude Code failure three times in a row trips the loop breaker", () => {
  const fail: [string, string] = ["npm test", "Exit code 1\nError: Cannot find module 'x'"];
  const { next } = afterFailures([fail, fail, fail]);
  assert.equal(next.decision, "REQUIRE_MANUAL_APPROVAL");
  assert.match(next.stderrMessage ?? next.steeringInstruction ?? "", /Same failure repeated 3|loop breaker/i);
  assert.equal(afterFailures([fail, fail]).next.decision, "ALLOW");
});

test("failures that share only their exit code are different failures", () => {
  const { next } = afterFailures([
    ["npm test", "Exit code 1"],
    ["npm run build", "Exit code 1"],
    ["node check.mjs", "Exit code 1"],
  ]);
  assert.equal(next.decision, "ALLOW");
  const { next: changing } = afterFailures([
    ["npm test", "Exit code 1\nError: a"],
    ["npm test", "Exit code 1\nError: b"],
    ["npm test", "Exit code 1\nError: c"],
  ]);
  assert.equal(changing.decision, "ALLOW");
});

test("a call the developer interrupted is not a failure of the agent's", () => {
  const stopped: [string, string, Record<string, unknown>] = [
    "npm test",
    "Interrupted by user",
    { is_interrupt: true },
  ];
  const { next, events } = afterFailures([stopped, stopped, stopped]);
  assert.equal(next.decision, "ALLOW");
  assert.deepEqual(events[0].toolOutput, { error: "Interrupted by user", is_interrupt: true });
});

test("the loop breaker's reason does not repeat the command, which may hold a secret", () => {
  const fail: [string, string] = ["deploy --token hunter2", "Exit code 1"];
  const { events } = afterFailures([fail, fail, fail]);
  const reason = events[events.length - 1].policyReason ?? "";
  assert.match(reason, /Bash: Exit code 1/);
  assert.doesNotMatch(reason, /hunter2/);
});
