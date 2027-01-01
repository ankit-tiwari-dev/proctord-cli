<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.svg">
  <img alt="Proctord: every tool call your coding agent makes, checked before it runs. Works with Claude Code, OpenAI Codex and OpenCode, 100% local." src=".github/assets/banner-light.svg" width="100%">
</picture>

# Proctord CLI (`proctord`)

**A local supervisor for AI coding agents.** It checks every tool call before it runs, keeps an audit trail, and gives each new session the context the last one left behind.

[![CI](https://github.com/ankit-tiwari-dev/proctord-cli/actions/workflows/ci.yml/badge.svg)](https://github.com/ankit-tiwari-dev/proctord-cli/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/proctord?color=6d5ce7)](https://www.npmjs.com/package/proctord)
[![Node](https://img.shields.io/badge/node-%3E%3D22.18-blue)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

[Docs](https://ankit-tiwari-dev.github.io/proctord-cli/) · [Quickstart](https://ankit-tiwari-dev.github.io/proctord-cli/start/quickstart/) · [Rules](https://ankit-tiwari-dev.github.io/proctord-cli/reference/rules/) · [Dashboard](https://github.com/ankit-tiwari-dev/Proctord) · [Limits](https://ankit-tiwari-dev.github.io/proctord-cli/concepts/limits/) · [FAQ](https://ankit-tiwari-dev.github.io/proctord-cli/faq/)

</div>

```bash
npm install -g proctord
proctord init --agent claude   # or codex, opencode, all
```

<p align="center">
  <img alt="Terminal: Proctord blocks rm -rf ../shared, git push --force origin main and cat .env with a reason the agent can read (exit 2), and allows git status (exit 0)." src=".github/assets/terminal.svg" width="100%">
</p>

Proctord hooks into Claude Code, OpenAI Codex and OpenCode. Before the agent runs a tool, the hook asks Proctord, and Proctord answers in one of four ways: allow, deny with a reason the agent can read, ask the human, or allow with an instruction. Everything runs on your machine, and nothing is sent anywhere.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/dashboard-dark.png">
    <img alt="The Proctord dashboard: tool calls, blocked calls and calls waiting on you, a chart of calls per hour by verdict, the rules that fired, and a live stream of every call." src=".github/assets/dashboard-light.png" width="100%">
  </picture>
  <br>
  <em>The optional <a href="https://github.com/ankit-tiwari-dev/Proctord">dashboard</a> shows every call live, from the same local audit trail.</em>
</p>

## How it works

1. Before each tool call, the agent runs `proctord hook`.
2. The hook asks the per-project daemon, or applies the same rules itself when no daemon is running.
3. The policy engine answers: allow (exit 0), deny with a reason (exit 2), ask you, or allow with an instruction.
4. The daemon records the call in a local SQLite audit trail, with secrets redacted, and keeps the context the next session starts with.

Package layout, state paths and the full request flow: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

Guides: [stop Claude Code reading `.env` files](https://ankit-tiwari-dev.github.io/proctord-cli/guides/block-env-files/) · [block `git push --force`](https://ankit-tiwari-dev.github.io/proctord-cli/guides/block-force-push/).

## What it does

- **Guards destructive and risky commands.** It blocks recursive deletes, force pushes, hard resets and reads of credential files (`.env`, `*.pem`, `~/.ssh`), and offers 25 more rules you can switch on, off or to observe-only.
- **Stops agents switching supervision off.** Edits to the agent's own hook settings, and commands that stop, pause, weaken or uninstall Proctord or kill its daemon, are denied. Killing every Node process asks you first.
- **Guards your design decisions.** A repo writes the decisions it has made as design rules, such as "the backend imports no npm package". A write that breaks one is stopped while the agent works, and `proctord check-design` fails a branch that breaks one in CI. See [Design rules](#design-rules).
- **Protects tests.** Changes that delete or weaken existing test assertions are blocked.
- **Breaks loops.** When the same command fails the same way three times in a row, the next call needs human approval.
- **Carries context between sessions.** It records what you asked for, summarises each session, and keeps handoff notes and project memory. A new session then starts with a short context pack.
- **Verifies against a spec.** It runs deterministic checks plus an audit of each acceptance criterion in `.proctord/spec.md`, which needs file-and-line evidence.
- **Explains a diff.** It shows changed symbols, blast radius, dependency changes and a short comprehension quiz.
- **Tracks cost.** It shows token and dollar cost per turn from local Claude Code transcripts, a per-turn commit with metadata trailers, and a prompt-quality coach.

## What it is not

Proctord catches an agent's mistakes and over-eager actions. It is not a sandbox against an agent that sets out to get round it. The rules are a deny-list over what the agent's tools say they will do, and a deny-list is never complete. To contain an agent you do not trust, use the operating system, a container, or your harness's own sandbox, with Proctord inside it.

Known gaps, which the rules do not try to close:

- **Other ways to write or delete:** `git apply`, `rsync --delete`, `shred -u`, and git's abbreviated options (`git reset --har`).
- **Text the shell does not parse as commands:** secrets read from inside a `python -c` or `node -e` script, and heredoc bodies.
- **Search tools over secret files:** Grep or Glob over `.env*`.
- **Indirect process and git control:** a daemon PID held in a variable, or git settings passed through `GIT_CONFIG_*` environment variables.
- **Custom rules modules:** they run in the hook process, so they can change its built-ins, and the files they import are not protected.

Without its daemon, Proctord still applies every rule inside the hook. Killing the daemon switches off only the loop breaker and cost tracking, and the audit trail keeps less detail (no git branch or commit).

## Quickstart

Requires Node 22.18 or newer (Node 24 recommended).

```bash
npm install -g proctord

# In the project you want supervised:
proctord init --agent claude   # claude | codex | opencode | all
proctord start                 # optional daemon: faster hooks, fuller audit trail
proctord status
```

`init` creates `.proctord/spec.md` and adds the hooks to the agent's settings without touching your other hooks. The hooks run the installed package by its full path, so after moving or reinstalling it, run `proctord init` again. Each npm version is published from this repo's release workflow with provenance (`docs/DECISIONS.md` → D-31); `npm audit signatures` checks it.

### From source

There is no build step for development: Node runs the TypeScript sources directly.

```bash
npm ci
node packages/cli/src/bin.ts init --agent claude
```

### From a release

Each [GitHub Release](https://github.com/ankit-tiwari-dev/proctord-cli/releases) holds a source archive, its `SHA256SUMS` and a signed build-provenance attestation. Check that the archive was built by this repo's release workflow before unpacking it:

```bash
gh attestation verify proctord-cli-v<version>.tar.gz -R ankit-tiwari-dev/proctord-cli
```

Then unpack it and run the `node packages/cli/src/bin.ts` commands from "From source" inside the folder. The shipped code has no third-party runtime dependencies, so Node is the whole install (`docs/DECISIONS.md` → D-8).

### Everyday commands

```bash
proctord policies list                        # every rule and its mode
proctord policies test --command "git push --force" --expect deny
proctord check-design --base origin/main      # does this branch keep the design rules?
proctord pause 30m                            # always-on rules still apply
proctord context                              # what a new session will be told
proctord handoff --note "auth done, refresh tokens next"
proctord memory add "integration tests need docker" --pin
proctord spec approve "<your name>"
proctord verify
proctord explain
proctord audit list
proctord backtrace                            # turns, tokens and cost from local transcripts
proctord cost claude-sonnet-4-5 15000 2500
```

Run `proctord help` for the full list. Until the CLI is installed globally, use `node packages/cli/src/bin.ts` in place of `proctord`.

### Design rules

Put the decisions an agent must not bend in the committed `.proctord/policies.json`. Each rule names the decision it protects:

```json
{
  "version": 1,
  "designRules": [
    {
      "id": "no-npm-in-backend",
      "decision": "D-15",
      "kind": "forbid-import",
      "files": ["backend/**"],
      "allow": ["node:*", "./*", "../*"],
      "message": "the backend imports no npm package"
    },
    {
      "id": "five-pages",
      "decision": "D-7",
      "kind": "protect-path",
      "files": ["frontend/src/pages/**"],
      "message": "the dashboard has five pages"
    }
  ]
}
```

| Kind             | Broken by                                                                                  | Default action |
| ---------------- | ------------------------------------------------------------------------------------------ | -------------- |
| `protect-path`   | Any change to a file in `files`                                                            | ask            |
| `forbid-import`  | New code in `files` importing a module not in `allow` (an entry ending in `*` is a prefix) | deny           |
| `forbid-pattern` | A new line in `files` matching the regular expression `pattern`                            | deny           |

`action` can be set to `DENY` or `REQUIRE_MANUAL_APPROVAL`. A malformed rule is an error, never a rule that does nothing. Check one with `proctord policies test --file backend/a.ts --tool Write --content 'import x from "lodash";' --expect deny`.

In CI, run the same rules over the branch:

```yaml
- uses: actions/checkout@<sha> # with fetch-depth: 0, so the base is there
- run: npx proctord check-design --base "origin/$BASE"
  env:
    BASE: ${{ github.base_ref }} # through env, never pasted into the script
```

It reads the rules from the base, so a branch cannot drop the rule it breaks, and it checks committed, uncommitted and new files. It exits 0 when every rule holds, 1 when one is broken (with the decision, file and line), and 2 when it cannot check, so the job fails closed. It warns about a decision `docs/DECISIONS.md` has no entry for.

The hook checks only Edit and Write calls; a file written by a shell command is caught by `check-design`.

### Supervisor (Layer 2)

The rules above decide most calls on their own. The Supervisor is a second, slower layer for what rules cannot write down (D-25), and it never changes what a rule denies. It runs either through your own Claude Code login (no API key) or with your own API key for Anthropic, OpenAI, Gemini or an OpenAI-compatible server (D-27). Choose it in your own terminal; an agent cannot run these:

```bash
proctord supervisor setup                  # asks: finds Claude Code if installed, or connects an API key
proctord supervisor setup --off            # rules only
proctord supervisor status --check         # one small call to test it; never prints a key
proctord supervisor off --clear-credentials
```

For scripts, the same choices as flags:

```bash
proctord supervisor setup --harness claude --model opus --judge-model sonnet
op read op://dev/anthropic | proctord supervisor setup --provider anthropic --model claude-sonnet-5-5 --api-key-stdin
proctord supervisor setup --provider openai-compatible --base-url http://127.0.0.1:11434/v1 --model llama3.2
proctord supervisor setup --provider openai --model gpt-5 --api-key-env MY_OPENAI_KEY
```

- **Where a key lives:** by default in `$PROCTORD_HOME/credentials.json`, outside every project and never in `audit.db`, `supervisor.json` or the dashboard. Coding agents are never given it, and an always-on rule denies them any read, copy or search of that file. On Linux and macOS only you can read it (mode `0600`). Windows has no such mode bits: the file relies on your user folder being private to your account and to administrators.
- **Environment variable, opt-in:** `--api-key-env NAME` stores nothing, but the agent's own commands run with the same environment, so they can see that variable too. Layer 1 denies a command that names it, which stops the obvious ways, not every way (D-19).
- **A key is never an argument:** pipe it with `--api-key-stdin` or type it at the hidden prompt; the process list would show an argument.
- **Gemini** gets its key only in the `x-goog-api-key` header, never in the URL. The suggested model names are a starting point; type any model the provider has.

Until you choose, your first prompt in Claude Code is held with `proctord supervisor setup`. The settings live in `$PROCTORD_HOME/supervisor.json` and hold no secret. A Claude Code Supervisor runs with no tools, no MCP servers, no settings and no hooks, from an empty folder (`npm run check:supervisor-isolation` proves it against your installed `claude`). Every call, by either backend, is recorded in `audit.db` with its model, outcome and duration, never its key.

#### Refining a task

With a Supervisor chosen, the first prompt of a Claude Code session, and any prompt that starts with `task:`, goes to the Supervisor before the agent sees it (`--refine first-prompt|task-prefix|off`). It reads your prompt and the decisions your project has written down (`CLAUDE.md`, `AGENTS.md`, `CONSTRAINTS.md`, `docs/ARCHITECTURE.md`, the newest `docs/DECISIONS.md`, `.proctord/spec.md`), redacted, and answers one of three ways:

- **Nothing to decide** (a question, a small clear fix): your prompt goes straight to the agent.
- **Questions:** up to four decisions that are yours, not the agent's. Reply with your answers, `skip` to send your prompt as it was, or `cancel`.
- **A draft spec:** goal, scope, the decisions to keep and when it is done. Reply `go` to send it to the agent, describe what to change, `skip` or `cancel`.

After three replies the Supervisor must give a draft. If it fails, times out or has no key, your prompt goes to the agent as you wrote it, with a note. Nothing is refined in CI. The refiner can take up to 90 seconds, so the prompt hook waits up to 120: run `proctord init` again in a project set up earlier to get the longer timeout.

#### Approving low-risk asks and answering the agent's questions

Two ask rules are low-risk enough for the Supervisor to decide: adding a project dependency (`npm install zod`, `pip install requests`, `cargo add serde`, and the like; restoring a lockfile is not adding) and staging everything (`git add -A`, `git add .`). `proctord supervisor setup` delegates both by default; `--delegable RULE-ASK-ADD-DEPENDENCY` keeps one, `--delegable ""` keeps none. Every other ask (sudo, protected pushes, infrastructure, publishing, discarded work) always comes to you, and so does a call that matched one of them as well. Both rules ask with or without a Supervisor: without one, `git add -A` and `npm install zod` wait for your approval (before, `git add -A` was only a warning). Turn either off with `proctord policies disable <rule-id>`. The dependency rule reads the command, so a dependency written into `package.json` and then installed with a plain `npm install` is not caught.

- **The judge** reads the call, why the rule paused it, your written decisions and the approved spec (for `git add -A` also `git status`, so it sees which files would go in) and answers allow, deny or ask. Allow and deny are applied; ask, a failure, a timeout or no key leaves the usual prompt for you, with the Supervisor's reason. A verdict is reused for the same call in the same session, and for `git add -A` only while the working tree is unchanged.
- **The question filter** answers the agent's `AskUserQuestion` only when every question is single-choice and your written decisions settle all of them, each answer citing where (`D-12`, `CLAUDE.md`, the approved spec). Otherwise you see the questions unchanged. A note tells you what was answered.

Neither runs in CI. Each can take up to 40 seconds, so the tool-call hook waits up to 60: run `proctord init` again in a project set up earlier.

#### When the agent stops

With a Supervisor chosen, each time Claude Code finishes a turn:

- **A question at the end of its reply:** if your written decisions or the approved spec settle it, the Supervisor answers and the agent goes on. Otherwise you see the question as usual.
- **The work is checked** when files changed since the last check: what changed since your first prompt in the session (your own uncommitted work from before then is left out), against the approved spec and your written decisions. Files such as `.env` or `*.pem` are named but never sent. Work that drifted (outside the spec, against a decision, a done-when criterion unmet) sends the agent back with what to fix, at most twice per prompt you send.
- **You get a summary** in plain English: what changed and why, and what to check by hand. If the agent stopped with issues still open, it lists them.

A turn with no edits costs no model call. A failure, a timeout or a missing key lets the agent stop, with a note. Nothing runs in CI. Both checks together stay within the Stop hook's 120 seconds.

## Development

```bash
make ci          # every gate CI runs
make lint        # ESLint + Prettier check
make hygiene     # repo rules
make typecheck
make test
npm run build                      # the npm package's dist/
node scripts/install-smoke.ts      # pack, install into a throwaway project, run it
```

### Develop in a dev container

`.devcontainer/` holds the environment CI uses: Node 24, Go 1.27 (for actionlint, gitleaks and osv-scanner), make and git, with the images pinned by digest. In VS Code, run **Dev Containers: Reopen in Container**; it installs the dependencies with `npm ci`. On Windows and macOS, **Dev Containers: Clone Repository in Container Volume** is much faster than opening a local folder, because `node_modules` then lives inside Docker instead of on a shared folder.

`make devcontainer-check` builds that image and runs `make ci` and actionlint in it, as CI does on every pull request. Run it from a normal clone, not a `git worktree`.

The dev container is for working on the CLI. Use the CLI itself on your machine, where the agent's hooks call it ([`docs/DECISIONS.md`](docs/DECISIONS.md) → D-11).

Rules for changing the code: [`CLAUDE.md`](CLAUDE.md). Known traps: [`docs/PITFALLS.md`](docs/PITFALLS.md). Known bugs: [`ISSUE.md`](ISSUE.md).

## License

MIT. See [`LICENSE`](LICENSE).
