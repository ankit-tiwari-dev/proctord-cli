---
title: Configuration
description: Where Proctord keeps its state, and the environment variables it reads.
---

## Files in a project

| Path                                  | Holds                                                  | Commit it?  |
| ------------------------------------- | ------------------------------------------------------ | ----------- |
| `.proctord/policies.json`             | The team's rule settings and design rules              | Yes         |
| `.proctord/policies.local.json`       | Your own rule settings for this project                | No          |
| `.proctord/spec.md`                   | The spec for the current work and its approval         | Your choice |
| `.proctord/audit.db`                  | Every call, its decision, sessions, context and memory | No          |
| `.proctord/blobs/`                    | Large tool payloads, compressed                        | No          |
| `.proctord/supervisor/`               | The Supervisor's per-session state                     | No          |
| `.proctord/daemon.lock`, `daemon.log` | The running daemon's address and log                   | No          |

## Your own files

These live in `$PROCTORD_HOME`, which defaults to `~/.proctord`.

| Path               | Holds                                                                |
| ------------------ | -------------------------------------------------------------------- |
| `policies.json`    | Your rule settings for every project (`--user`)                      |
| `supervisor.json`  | Which Supervisor and models to use; holds no secret                  |
| `credentials.json` | Your Supervisor API keys, readable only by you; agents are denied it |

## Environment variables

| Variable        | Effect                                                                           |
| --------------- | -------------------------------------------------------------------------------- |
| `PROCTORD_HOME` | Where your own files live (default `~/.proctord`).                               |
| `PROCTORD_MODE` | `ci` makes the hook fail closed when no daemon answers. `CI=true` does the same. |

No environment variable makes the hook skip supervision.

## Agent hook settings

`proctord init` adds its hooks next to your existing ones and never removes them:

| Agent       | Where the hooks go                                                                   |
| ----------- | ------------------------------------------------------------------------------------ |
| Claude Code | `.claude/settings.local.json`                                                        |
| Codex       | `.codex/hooks.json`; approve them once in Codex with "Review hooks"                  |
| OpenCode    | the plugin `.opencode/plugins/proctord.mjs`, registered in `.opencode/opencode.json` |

Agents are always denied edits to these files.
