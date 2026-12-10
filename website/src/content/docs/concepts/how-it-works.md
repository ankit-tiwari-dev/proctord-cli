---
title: How it works
description: The hook, the daemon, the policy engine and the audit trail.
---

Proctord sits between a coding agent and the tools it calls. Every agent it supports can run a command before and after each tool call; `proctord init` installs Proctord as that command.

```text
coding agent ── before each tool call ──▶ proctord hook
                                             │
                         daemon running? ────┴──── no daemon
                              │                        │
                       per-project daemon       same rules, in the hook
                              └──────────┬─────────────┘
                                   policy engine
                                         │
                 allow · deny with a reason · ask you · allow with a warning

daemon ──▶ audit trail (.proctord/audit.db, secrets redacted)
       ──▶ session context ──▶ the next session starts with it
```

## The hook

The agent runs `proctord hook <event>` and passes the tool call as JSON. The rules are plain code with no network calls, so they answer quickly: CI fails a change that makes the 95th-percentile hook call, with no daemon, slower than one second. The exit code carries the decision: `0` allows, `2` blocks, and the reason goes to the agent on standard error.

If the hook itself crashes while checking a call, the call is **blocked**, not allowed. Only your own `proctord pause` lets calls through.

## The daemon

`proctord start` runs one daemon per project, reached over a named pipe (Windows) or a Unix socket. It answers faster than a fresh hook process, and it adds what a single hook call cannot know: the git branch and commit for the audit trail, the loop breaker (three identical failures in a row), and cost tracking.

Without the daemon, the hook applies every rule itself. In CI (`CI=true` or `PROCTORD_MODE=ci`) a missing daemon is treated as a failure, and every call is blocked.

## The policy engine

Rules come from a built-in catalog ([all rules](../../reference/rules/)) plus your own settings, merged in layers: your user settings, then the project's shared `.proctord/policies.json`, then your personal `.proctord/policies.local.json`. Each rule is in one of these states:

- **enforce**: the rule decides the call.
- **observe**: the rule only records what it would have done.
- **off**: the rule is skipped.
- **always-on**: the rule protects Proctord itself and cannot be switched off, paused or observed.

Shell rules match the words as the shell will run them, not the raw text, so quoting and spacing tricks do not slip past them.

## The audit trail

Every call, its decision and the rule that made it go to `.proctord/audit.db`, a SQLite file in your project. Secrets in inputs and outputs are redacted before they are stored. Large payloads are compressed into `.proctord/blobs/`.

## Two layers

The rules above are **Layer 1**: fast and deterministic. The optional [Supervisor](../../guides/supervisor/) is **Layer 2**: a model that refines your first prompt, decides a few low-risk asks, and checks the work when the agent stops. It never changes what a rule allows or denies.
