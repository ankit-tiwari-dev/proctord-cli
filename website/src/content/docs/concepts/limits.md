---
title: What Proctord is not
description: The limits of a deny-list, and the gaps the rules do not try to close.
---

Proctord catches an agent's mistakes and over-eager actions. **It is not a sandbox** against an agent that sets out to get round it. The rules are a deny-list over what the agent's tools say they will do, and a deny-list is never complete.

To contain an agent you do not trust, use the operating system, a container, or your harness's own sandbox, with Proctord inside it.

## Known gaps

The rules do not try to close these:

- **Other ways to write or delete:** `git apply`, `rsync --delete`, `shred -u`, and git's abbreviated options (`git reset --har`).
- **Text the shell does not parse as commands:** secrets read from inside a `python -c` or `node -e` script, and heredoc bodies.
- **Search tools over secret files:** Grep or Glob over `.env*`.
- **Indirect process and git control:** a daemon PID held in a variable, or git settings passed through `GIT_CONFIG_*` environment variables.
- **Custom rules modules:** they run in the hook process, so they can change its built-ins, and the files they import are not protected.
- **Design rules on shell writes:** the hook checks design rules on Edit and Write calls; a file written by a shell command is caught later by `proctord check-design`.

## Without the daemon

Every rule still applies inside the hook. Killing the daemon switches off only the loop breaker and cost tracking, and the audit trail keeps less detail (no git branch or commit).
