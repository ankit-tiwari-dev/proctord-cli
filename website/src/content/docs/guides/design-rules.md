---
title: Design rules
description: Write down the decisions an agent must not bend, and enforce them while it works and in CI.
---

Design rules protect the decisions your project has already made, such as "the backend imports no npm package". A write that breaks one is stopped while the agent works, and `proctord check-design` fails a branch that breaks one in CI.

## Write the rules

Put them in the committed `.proctord/policies.json`. Each rule names the decision it protects:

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

Set `action` to `DENY` or `REQUIRE_MANUAL_APPROVAL` to change the default. A malformed rule is an error, never a rule that silently does nothing.

## Test a rule

```bash
proctord policies test --file backend/a.ts --tool Write --content 'import x from "lodash";' --expect deny
```

## While the agent works

The hook checks design rules on every Edit and Write call. A file written by a shell command is not checked here; `check-design` catches it.

## In CI

See [Proctord in CI](../ci/) for the workflow step. `check-design` reads the rules from the **base** branch, so a branch cannot drop the rule it breaks.
