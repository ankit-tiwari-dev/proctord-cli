---
title: How to stop Claude Code reading .env files
description: Block Claude Code, Codex and OpenCode from reading .env files, private keys and credentials, test the rule, and know what it does not catch.
---

A coding agent can usually open any file your user account can, including `.env`. Once it does, your API keys are part of the conversation and are sent to the model provider. Proctord is a free, open source CLI that blocks the read before it happens.

## Block .env reads

In the project you want to protect:

```bash
npm install -g proctord
proctord init --agent claude   # claude | codex | opencode | all
```

The rule `RULE-BLOCK-SECRET-READS` is on by default, so there is nothing else to configure.

## Check that it works

`policies test` asks the rules about a call without running it:

```bash
proctord policies test --command "cat .env" --expect deny
proctord policies test --file .env --tool Read --expect deny
```

The agent gets the reason, so it can carry on without the file:

```text
Security Policy: Reading private credentials, environment secrets, or private keys is prohibited. (Triggered by command: 'cat .env')
```

## What is blocked

| The agent tries                    | Answer |
| ---------------------------------- | ------ |
| Read or Edit on `.env`             | deny   |
| `cat .env`, `cat .env.local`       | deny   |
| `grep KEY .env`                    | deny   |
| `cp .env /tmp/x`, `source .env`    | deny   |
| `cat key.pem`, `cat ~/.ssh/id_rsa` | deny   |
| `printenv` (prints every variable) | deny   |
| `cat .env.example`                 | allow  |

`printenv` is caught by a second default rule, `RULE-BLOCK-ENV-DUMP`.

## What it does not catch

The rule reads what the agent's tools say they will do. A script that opens the file itself, such as `node -e "require('fs').readFileSync('.env')"`, gets through, and so can a search over a pattern like `.env*`. Read [What Proctord is not](../../concepts/limits/) before relying on it.

For stronger protection, use more than one layer:

- **Claude Code's own settings:** add `Read(./.env)` to `permissions.deny` ([Claude Code permissions](https://code.claude.com/docs/en/permissions)).
- **A sandbox or container** that does not contain the real secrets.
- **Development-only keys** in `.env`, so a leak costs little.

If an agent has already read a real key, rotate it.

## Next

- [Block force pushes](../block-force-push/)
- [Manage rules](../rules/)
- [Every built-in rule](../../reference/rules/)
