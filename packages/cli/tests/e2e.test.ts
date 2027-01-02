import test from "node:test";
import assert from "node:assert/strict";
import { handleInit } from "../src/commands/init.ts";
import { handleSpecCommand } from "../src/commands/spec.ts";
import { handleExplainCommand } from "../src/commands/explain.ts";
import { handleAuditCommand } from "../src/commands/audit.ts";
import { SupervisorDaemon } from "../../daemon/src/index.ts";
import { dispatchHook } from "../../agent-adapters/src/index.ts";
import { rmSync, existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("FULL E2E INTEGRATION: Init -> Spec -> Supervise -> Block Attack -> Explain -> Audit", async () => {
  const tmpProject = mkdtempSync(join(tmpdir(), "proctord-e2e-"));
  let daemon: SupervisorDaemon | undefined;

  try {
    // 1. Initialize project
    const initRes = handleInit({ projectPath: tmpProject, agent: "claude" });
    assert.equal(initRes.success, true);
    assert.ok(existsSync(join(tmpProject, ".proctord", "spec.md")));
    assert.ok(existsSync(join(tmpProject, ".claude", "settings.local.json")));

    // 2. Manage and approve specification
    const specOutput = handleSpecCommand("approve", ["lead-architect"], tmpProject).output;
    assert.ok(specOutput.includes("Specification approved by 'lead-architect'"));

    // 3. Start Supervisor Daemon
    daemon = new SupervisorDaemon({
      projectPath: tmpProject,
      dbPath: join(tmpProject, ".proctord", "audit.db"),
    });
    const endpoint = await daemon.start();
    assert.ok(endpoint.path || endpoint.port);

    // 4. Simulate Agent PreToolUse: Destructive command attack
    const attackRes = await dispatchHook(
      {
        hookEventName: "PreToolUse",
        cwd: tmpProject,
        toolName: "Bash",
        toolInput: { command: "rm -rf /var/lib/data" },
      },
      { projectPath: tmpProject },
    );

    assert.equal(attackRes.exitCode, 2);
    assert.equal(attackRes.decision, "DENY");
    assert.ok(attackRes.stderrMessage?.includes("Destructive command blocked"));

    // 5. Simulate Agent PreToolUse: Safe implementation
    const safeRes = await dispatchHook(
      {
        hookEventName: "PreToolUse",
        cwd: tmpProject,
        toolName: "Write",
        toolInput: {
          path: "src/auth.ts",
          content: "export function login() { return 'jwt_token'; }",
        },
      },
      { projectPath: tmpProject },
    );

    assert.equal(safeRes.exitCode, 0);
    assert.equal(safeRes.decision, "ALLOW");

    // 6. Run Delta Explanation
    const diff = `diff --git a/src/auth.ts b/src/auth.ts
new file mode 100644
--- /dev/null
+++ b/src/auth.ts
@@ -0,0 +1,3 @@
+export function login() {
+  return 'jwt_token';
+}
`;

    const explainOutput = handleExplainCommand({
      diffUnified: diff,
      quiz: true,
    });

    assert.ok(explainOutput.output.includes("PROCTORD DELTA EXPLANATION"));
    assert.ok(explainOutput.output.includes("MODIFIED SYMBOLS & BLAST RADIUS"));

    // 7. Query Audit Trail
    const auditList = handleAuditCommand("list", [], tmpProject);
    assert.equal(auditList.exitCode, 0, auditList.output);
  } finally {
    // A failed assertion above must not leave the daemon keeping the test process alive.
    await daemon?.stop();
    try {
      rmSync(tmpProject, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch {
      // Ignore directory cleanup lock on Windows
    }
  }
});
