---
title: How to block git push --force in Claude Code
description: Stop Claude Code, Codex and OpenCode running git push --force or git reset --hard, and make pushes to main wait for your approval.
---

A force push from a coding agent can overwrite your teammates' commits, and `git reset --hard` throws away work you have not committed. Proctord is a free, open source CLI that checks each git command before the agent runs it.

## Block force pushes

In the project you want to protect:

```bash
npm install -g proctord
proctord init --agent claude   # claude | codex | opencode | all
```

The two rules this page uses are on by default.

## What happens to each command

| The agent runs                          | Answer         |
| --------------------------------------- | -------------- |
| `git push --force`, `git push -f`       | deny           |
| `git push origin +main`                 | deny           |
| `git reset --hard`                      | deny           |
| `git push origin main`                  | asks you first |
| `git push --force-with-lease` on `main` | asks you first |
| `git push origin my-feature`            | allow          |

`RULE-BLOCK-DESTRUCTIVE-SHELL` makes the denials, and `RULE-GIT-PROTECTED-BRANCH-PUSH` asks about protected branches.

## Check that it works

```bash
proctord policies test --command "git push --force" --expect deny
proctord policies test --command "git push origin main" --expect ask
```

## Choose your protected branches

```bash
proctord policies set RULE-GIT-PROTECTED-BRANCH-PUSH protectedBranches '["main","release"]'
```

## Protect the branch on the server too

Proctord runs on your machine and catches the agent's mistakes. It is a deny-list, not a sandbox, so some forms get past it, such as git's abbreviated options (`git reset --har`). Turn on branch protection in GitHub or GitLab as well, so the server can refuse a force push too. See [What Proctord is not](../../concepts/limits/).

## Next

- [Stop agents reading .env files](../block-env-files/)
- [Manage rules](../rules/)
- [Proctord in CI](../ci/)
