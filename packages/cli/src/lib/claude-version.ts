import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { detectClaudeCli } from "./setup-wizard.ts";

/** The version of the Claude Code program at `path`, or undefined when it does not say. Starts no model and no shell. */
export function claudeVersionAt(path: string): string | undefined {
  let text: string;
  if (/\.cmd$/i.test(path)) {
    // npm's shim on Windows runs only through cmd.exe, so the version comes from the package installed beside it.
    try {
      const manifest = join(dirname(path), "node_modules", "@anthropic-ai", "claude-code", "package.json");
      text = String((JSON.parse(readFileSync(manifest, "utf8")) as { version?: unknown }).version);
    } catch {
      return undefined;
    }
  } else {
    const run = spawnSync(path, ["--version"], { cwd: homedir(), encoding: "utf8", timeout: 5_000, windowsHide: true });
    if (run.status !== 0) return undefined;
    text = run.stdout;
  }
  return /^\s*(\d+\.\d+\.\d+)/.exec(text)?.[1];
}

/** The version of the Claude Code on PATH, or undefined when there is none or it does not say. */
export function claudeVersion(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const path = detectClaudeCli(env);
  return path ? claudeVersionAt(path) : undefined;
}
