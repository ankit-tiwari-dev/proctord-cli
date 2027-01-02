import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { detectClaudeCli } from "./setup-wizard.ts";

/** The installed Claude Code's version, or undefined when it is not on PATH or does not say. Starts no model. */
export function claudeVersion(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const path = detectClaudeCli(env);
  if (!path) return undefined;
  // Node starts a .cmd file only through cmd.exe, which wants the whole command in one more pair of quotes.
  const script = /\.cmd$/i.test(path);
  const [program, args] = script
    ? [process.env.ComSpec ?? "cmd.exe", ["/d", "/s", "/c", `""${path}" --version"`]]
    : [path, ["--version"]];
  const run = spawnSync(program, args, {
    cwd: homedir(),
    env,
    encoding: "utf8",
    timeout: 5_000,
    windowsHide: true,
    windowsVerbatimArguments: script,
  });
  return run.status === 0 ? /^\s*(\d+\.\d+\.\d+)/.exec(run.stdout)?.[1] : undefined;
}
