// Installs the packed npm tarball into a throwaway project and runs what a new user runs first: --version, init and
// a hook call. Run it before every release; CI runs it on every operating system (D-31).
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = resolve(import.meta.dirname, "..");

// npm ships next to node: in the same folder on Windows, under ../lib on macOS and Linux.
const NPM_CLI = [
  join(dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js"),
  join(dirname(process.execPath), "..", "lib", "node_modules", "npm", "bin", "npm-cli.js"),
].find((path) => existsSync(path));

/** Runs npm without a shell, so no argument is ever parsed as shell syntax. */
function npm(args: string[], cwd: string): string {
  check(NPM_CLI, "npm was not found next to node");
  return execFileSync(process.execPath, [NPM_CLI, ...args], { cwd, encoding: "utf8" });
}

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function smoke(): string[] {
  const steps: string[] = [];
  const dir = mkdtempSync(join(tmpdir(), "proctord-install-"));
  let stopDaemon: (() => unknown) | undefined;
  try {
    npm(["pack", "--pack-destination", dir, "--silent"], ROOT);
    const tarball = readdirSync(dir).find((name) => name.endsWith(".tgz"));
    check(tarball, "npm pack wrote no tarball");
    steps.push(`packed ${tarball}`);

    const project = join(dir, "project");
    mkdirSync(project);
    execFileSync("git", ["init", "-q"], { cwd: project });
    npm(["init", "-y"], project);
    npm(["install", "--no-audit", "--no-fund", "--silent", join("..", tarball)], project);
    const bin = join(project, "node_modules", "proctord", "dist", "cli", "src", "bin.js");
    check(existsSync(bin), `the package has no ${bin}`);
    const shim = process.platform === "win32" ? "proctord.cmd" : "proctord";
    check(existsSync(join(project, "node_modules", ".bin", shim)), "npm did not link the proctord command");
    steps.push("installed, and npm linked the proctord command");

    // CI mode on every machine: a hook then needs the daemon, so the check also starts it from the installed build.
    const env = { ...process.env, PROCTORD_HOME: join(dir, "home"), PROCTORD_MODE: "ci" };
    const run = (args: string[], input?: string) =>
      spawnSync(process.execPath, [bin, ...args], { cwd: project, env, input, encoding: "utf8" });
    stopDaemon = () => run(["stop"]);

    const { version } = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { version: string };
    const shown = run(["--version"]);
    check(shown.status === 0 && shown.stdout.trim() === version, `--version said ${JSON.stringify(shown.stdout)}`);
    steps.push(`--version is ${version}`);

    const init = run(["init", "--agent", "claude"]);
    check(init.status === 0, `init failed: ${init.stderr || init.stdout}`);
    const settings = JSON.parse(readFileSync(join(project, ".claude", "settings.local.json"), "utf8")) as {
      hooks: Record<string, { hooks: { command: string }[] }[]>;
    };
    const command = settings.hooks.PreToolUse?.[0]?.hooks[0]?.command ?? "";
    const target = /^node "([^"]+)"/.exec(command)?.[1];
    check(target && existsSync(target), `init wrote a hook that runs a file that does not exist: ${command}`);
    check(target.endsWith("/dist/cli/src/bin.js"), `the hook does not run the installed build: ${command}`);
    steps.push("init installed hooks that run the installed build");

    const started = run(["start"]);
    check(
      started.status === 0,
      `the daemon did not start from the installed build: ${started.stderr || started.stdout}`,
    );
    steps.push("start launched the daemon from the installed build");

    const payload = (cmd: string) =>
      JSON.stringify({
        hook_event_name: "PreToolUse",
        session_id: "smoke",
        cwd: project,
        tool_name: "Bash",
        tool_input: { command: cmd },
      });
    const blocked = run(["hook", "PreToolUse"], payload("rm -rf /"));
    check(blocked.status === 2, `a recursive delete of / was not blocked (exit ${blocked.status}): ${blocked.stderr}`);
    const allowed = run(["hook", "PreToolUse"], payload("git status"));
    check(allowed.status === 0, `git status was not allowed (exit ${allowed.status}): ${allowed.stderr}`);
    steps.push("the hook, through the daemon, blocks rm -rf / and allows git status");
    const stopped = run(["stop"]);
    check(stopped.status === 0, `stop failed: ${stopped.stderr || stopped.stdout}`);
    return steps;
  } finally {
    // A daemon left running would keep the folder open on Windows and outlive the check.
    stopDaemon?.();
    rmSync(dir, { recursive: true, force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    for (const step of smoke()) console.log(`install-smoke: ${step}`);
  } catch (error) {
    console.error(`install-smoke: ${(error as Error).message}`);
    process.exitCode = 1;
  }
}
