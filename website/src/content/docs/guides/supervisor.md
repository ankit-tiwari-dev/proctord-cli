---
title: The Supervisor (Layer 2)
description: An optional model that refines your first prompt, decides low-risk asks and checks the work when the agent stops.
---

The rules decide most calls on their own. The Supervisor is a second, slower layer for what rules cannot write down. **It never changes what a rule allows or denies**, and it never runs in CI.

It runs either through your own Claude Code login (no API key) or with your own API key for Anthropic, OpenAI, Gemini or an OpenAI-compatible server such as Ollama.

## Choose a Supervisor

Run these in your own terminal; an agent cannot run them.

```bash
proctord supervisor setup                  # finds Claude Code if installed, or connects an API key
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

Until you choose, your first prompt in Claude Code is held with a reminder to run `proctord supervisor setup`.

## Where your API key lives

- By default in `$PROCTORD_HOME/credentials.json`, outside every project, and never in `audit.db`, `supervisor.json` or the dashboard. An always-on rule denies agents any read, copy or search of that file. On Linux and macOS only you can read it (mode `0600`).
- With `--api-key-env NAME`, nothing is stored, but the agent's own commands run with the same environment and could see that variable.
- A key is never a command-line argument: pipe it with `--api-key-stdin` or type it at the hidden prompt.

A Claude Code Supervisor runs with no tools, no MCP servers, no settings and no hooks, from an empty folder. Every call is recorded in `audit.db` with its model, outcome and duration, never its key.

## What it does

### Refines a task

The first prompt of a Claude Code session, and any prompt starting with `task:`, goes to the Supervisor first. It reads your prompt and your project's written decisions (`CLAUDE.md`, `AGENTS.md`, `CONSTRAINTS.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `.proctord/spec.md`), redacted, and answers one of three ways:

- **Nothing to decide:** your prompt goes straight to the agent.
- **Questions:** up to four decisions that are yours, not the agent's. Answer them, reply `skip` to send your prompt as it was, or `cancel`.
- **A draft spec:** goal, scope, decisions to keep and when it is done. Reply `go`, describe what to change, `skip` or `cancel`.

### Decides low-risk asks

Two ask rules can be delegated: adding a dependency (`RULE-ASK-ADD-DEPENDENCY`) and staging everything (`RULE-GIT-STAGE-ALL`). The judge reads the call, your decisions and the approved spec, and answers allow, deny or ask. Every other ask (sudo, protected pushes, infrastructure, publishing, discarded work) always comes to you.

### Answers the agent's questions

When the agent asks single-choice questions your written decisions already settle, the Supervisor answers them and cites where (`D-12`, `CLAUDE.md`, the spec). Otherwise you see them unchanged.

### Checks the work when the agent stops

When files changed, the Supervisor checks them against the approved spec and your decisions. Work that drifted sends the agent back with what to fix, at most twice per prompt. You then get a plain-English summary: what changed and why, and what to check by hand.

## When it fails

A failure, a timeout or a missing key never blocks you: your prompt goes through as written, an ask comes to you as usual, and the agent may stop, each with a note.

After upgrading from an older version, run `proctord init` again so the hooks get the longer timeouts the Supervisor needs.
