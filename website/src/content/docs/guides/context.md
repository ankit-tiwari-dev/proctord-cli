---
title: Context between sessions
description: Handoffs, project memory, and specs.
---

A new agent session starts knowing nothing. Proctord records what each session was asked to do, summarises it, and gives the next session a short **context pack** when it starts.

Context is information, never instructions. It comes only from an approved spec, the session's own records and memory you added.

## See what a new session is told

```bash
proctord context
```

## Hand off between sessions

```bash
proctord handoff --note "auth done, refresh tokens next"
proctord handoff show
```

## Project memory

Notes that every new session receives:

```bash
proctord memory add "integration tests need docker" --tags tests --pin
proctord memory search "docker"
proctord memory list
proctord memory rm <id>
```

## Specs

`proctord init` creates `.proctord/spec.md`: a goal and acceptance criteria for the work.

```bash
proctord spec show
proctord spec approve "<your name>"
```

In Claude Code, the [Supervisor](../supervisor/) checks changed files against the approved spec when the agent finishes.

## Understand a change

```bash
proctord explain       # changed symbols, blast radius, dependency changes, a short quiz
proctord backtrace     # turns, tokens and cost from local Claude Code transcripts
proctord coach "add a login page"   # prompt-quality suggestions
```
