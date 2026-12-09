---
title: Proctord in CI
description: Check design rules on every pull request, and how the hook behaves on CI machines.
---

## Check design rules on a pull request

```yaml
- uses: actions/checkout@<sha>
  with:
    fetch-depth: 0 # the base branch must be there
- uses: actions/setup-node@<sha>
  with:
    node-version: 24
- run: npx proctord check-design --base "origin/$BASE"
  env:
    BASE: ${{ github.base_ref }} # through env, never pasted into the script
```

`check-design` reads the [design rules](../design-rules/) from the base branch and checks committed, uncommitted and new files on the branch.

| Exit code | Meaning                                                             |
| --------- | ------------------------------------------------------------------- |
| `0`       | Every rule holds.                                                   |
| `1`       | A rule is broken; the output names the decision, file and line.     |
| `2`       | It could not check (for example, no base), so the job fails closed. |

It also warns about a rule whose decision has no entry in `docs/DECISIONS.md`.

## Agents running in CI

When `CI=true` or `PROCTORD_MODE=ci`, the hook **fails closed**: if no daemon answers, every tool call is blocked. Run `proctord start` before the agent in a CI job. The Supervisor (Layer 2) never runs in CI.
