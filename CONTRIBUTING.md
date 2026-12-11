# Contributing to proctord

Thanks for helping. proctord supervises AI coding agents (Claude Code, Codex, OpenCode): its hook checks every tool call against policy rules, blocks the dangerous ones and records the rest in an audit log. Because it is a security tool, a few rules below are strict. Each one exists because breaking it once let an agent around the supervisor.

## Where to start

- Issues labelled [`good first issue`](https://github.com/ankit-tiwari-dev/proctord-cli/labels/good%20first%20issue) are small and come with pointers to the files involved.
- [`help wanted`](https://github.com/ankit-tiwari-dev/proctord-cli/labels/help%20wanted) issues are bigger. Comment before you start, so two people do not build the same thing.
- For a new feature, open an issue first. A change to how supervision decides needs agreement on the design before code.
- Found a way around the supervisor, or a secret that reaches the audit log? Do not open an issue. See [SECURITY.md](SECURITY.md).

## Set up

You need Node 22.18 or newer (Node 24 recommended, see `.nvmrc`), git and `make`. There is no build step: Node runs the TypeScript sources directly.

```bash
git clone https://github.com/ankit-tiwari-dev/proctord-cli.git
cd proctord-cli
npm ci
make ci        # every gate CI runs, in the same order
```

Try a change by hand in a throwaway project, never in a real one:

```bash
mkdir /tmp/try-proctord && cd /tmp/try-proctord && git init
node /path/to/proctord-cli/packages/cli/src/bin.ts init --agent claude
node /path/to/proctord-cli/packages/cli/src/bin.ts status
```

## Where things are

| Path                         | What it holds                                                                      |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| `packages/cli/src/commands/` | One file per `proctord` command                                                    |
| `packages/cli/src/hook/`     | Code the hook runs on every agent tool call, within its time budget                |
| `packages/policy-engine/`    | The rules, and how a shell command is split into the words the shell will run      |
| `packages/supervisor/`       | Layer 2: the optional model that reviews prompts, risky calls and finished turns   |
| `packages/storage/`          | The audit log (`.proctord/audit.db`) and the secret redactor                       |
| `docs/ARCHITECTURE.md`       | How a tool call is supervised, which package owns what                             |
| `docs/DECISIONS.md`          | Why things are built the way they are (`D-<n>`)                                    |
| `docs/PITFALLS.md`           | Mistakes that happened before; grep it for a file or function before you change it |
| `GLOSSARY.md`                | The words the code and docs use                                                    |

## Rules the code keeps

`make ci` enforces most of these; the ones it cannot check are on you and your reviewer.

- **Erasable TypeScript only.** Node strips the types, so no `enum`, `namespace`, constructor parameter properties or `import x = require()`. Import sibling files with an explicit `.ts` ending.
- **One `tsconfig.json`**, at the root. Never add one to a package.
- **Agents can never switch supervision off.** A new command that stops, pauses, weakens or uninstalls supervision, or changes what the next session is told, must be classified in `CLI_COMMAND_SAFETY` (`packages/policy-engine/src/default-rules.ts`). No environment variable may make the hook skip its checks.
- **Shell rules match the words the shell will run**, not the raw command text (`packages/policy-engine/src/shell.ts`).
- **The hook answers within its timeout** (1500 ms by default). Keep heavy imports out of `packages/cli/src/hook/` and load them only when needed.
- **Secrets never reach the audit log or a message.** Inputs and outputs go through the redactor before they are stored.

## Tests

- Every bug fix comes with a test named `regression: ...` that fails without the fix.
- A test that touches the filesystem works in its own `mkdtemp` folder, never in the repo or a fixed path.
- A test that starts a daemon or server stops it in `finally`.
- Do not skip, delete or weaken a test or assertion to get to green. `scripts/floor-guard.ts` fails the build on it. A change that has to lower a bar records an exception in `CONSTRAINTS.md`, which the maintainer signs off.

## Pull requests

1. Fork, then branch from `main`. Never push to `main`.
2. Keep a pull request to one change. A refactor and a behaviour change go in separate pull requests.
3. Run `make ci` and read its exit code; only `0` is green.
4. Fill in the pull request template: what a user notices, why, and the commands that proved it.
5. Update the docs that describe the behaviour you changed, in the same pull request.

CI runs the same gates on Linux, macOS and Windows, plus CodeQL, dependency review and secret and vulnerability scans. The maintainer reviews every pull request and merges it with a merge commit.

If you use an AI coding agent, point it at `CLAUDE.md`: it holds the same rules in the form agents follow.

## Code of conduct

Be kind and assume good intent. See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE).
