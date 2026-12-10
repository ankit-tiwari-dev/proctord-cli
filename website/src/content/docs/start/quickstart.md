---
title: Quickstart
description: Supervise your first agent session in a few minutes.
---

## 1. Add the hooks to a project

In the project you want supervised:

```bash
proctord init --agent claude   # claude | codex | opencode | all
```

`init` creates `.proctord/spec.md` and adds Proctord's hooks to the agent's settings (for Claude Code, `.claude/settings.local.json`) without touching your other hooks.

## 2. Start the daemon (optional)

```bash
proctord start
proctord status
```

The daemon makes hooks faster and keeps a fuller audit trail (git branch and commit, the loop breaker, cost tracking). Without it, every rule still runs inside the hook itself.

## 3. Use your agent as usual

Open Claude Code, Codex or OpenCode in the project. Before each tool call, the agent's hook asks Proctord, which answers in one of four ways:

| Answer    | What the agent sees                                        |
| --------- | ---------------------------------------------------------- |
| **Allow** | Nothing; the call runs.                                    |
| **Deny**  | The call is blocked, with a reason it can read and act on. |
| **Ask**   | You are asked to approve the call first.                   |
| **Steer** | The call runs, with an instruction attached (a warning).   |

## 4. See what happened

```bash
proctord audit list         # recent calls and their decisions
proctord policies list      # every rule and its mode
proctord policies test --command "git push --force" --expect deny
```

For a visual view of the same audit trail, run the [dashboard](../../guides/dashboard/).

## Next

- [How it works](../../concepts/how-it-works/): the hook, the daemon and the audit trail.
- [Manage rules](../../guides/rules/): switch rules on, off or to observe-only.
- [What Proctord is not](../../concepts/limits/): read this before relying on it.
