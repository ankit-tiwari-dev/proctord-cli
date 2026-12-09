---
title: Manage rules
description: List, switch, tune and test the rules, and pause supervision.
---

## See every rule

```bash
proctord policies list          # every rule, its state and what it does
proctord policies show RULE-GIT-STAGE-ALL
```

The [rule reference](../../reference/rules/) lists every built-in rule with its default state.

## Switch a rule

```bash
proctord policies disable RULE-GIT-AMEND            # off
proctord policies enable RULE-GIT-COMMIT-ON-PROTECTED
proctord policies observe RULE-BLOCK-ENV-DUMP       # record only, never block
proctord policies enforce RULE-BLOCK-ENV-DUMP       # back to blocking
```

Where a change is saved:

| Flag      | File                            | Who it applies to                  |
| --------- | ------------------------------- | ---------------------------------- |
| `--local` | `.proctord/policies.local.json` | You, in this project (git-ignored) |
| _(none)_  | `.proctord/policies.json`       | Everyone working on this project   |
| `--user`  | `$PROCTORD_HOME/policies.json`  | You, in every project              |

`disable` and `observe` save to `--local` by default, so switching a rule off for yourself never changes it for the team. Later layers win: user, then project, then local.

**Always-on** rules protect Proctord itself (its hook settings, its files, its daemon, the Supervisor's API key) and cannot be disabled, observed or paused.

## Tune a rule

Some rules take parameters, such as the branches that count as protected:

```bash
proctord policies show RULE-GIT-PROTECTED-BRANCH-PUSH
proctord policies set RULE-GIT-PROTECTED-BRANCH-PUSH protectedBranches '["main","release"]'
```

The value is JSON.

## Test a rule before you rely on it

```bash
proctord policies test --command "git push --force" --expect deny
proctord policies test --file backend/a.ts --tool Write --content 'import x from "lodash";' --expect deny
```

`policies test` runs the call through the same engine the hook uses, without running it. With `--expect`, it exits `1` when the decision differs, so you can put it in a script.

## Pause supervision

```bash
proctord pause 30m    # at most 8 hours per pause
proctord resume       # end it early
```

A pause switches off every rule except the always-on ones. Agents cannot pause, resume, stop or uninstall Proctord: those commands are denied when an agent runs them, so run them in your own terminal.
