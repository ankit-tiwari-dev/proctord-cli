# Security policy

proctord sits between an AI coding agent and your machine, so a hole in it is a hole in what the agent can reach. Reports are welcome and taken seriously.

## Report a vulnerability privately

Do not open a public issue. Use GitHub's private reporting instead: on this repository, open the **Security** tab and choose **Report a vulnerability**. Only the maintainer sees the report.

If you cannot use GitHub, email **proctord.dev@gmail.com** instead.

Include:

- what an agent (or another program) can do that it should not;
- the steps or the exact tool call that does it, and the proctord version or commit;
- your OS, Node version and the agent you used (Claude Code, Codex, OpenCode).

You will get a reply once the report has been read. A fix is released before the details are made public, and you are credited in the advisory unless you ask not to be.

## What counts

- An agent gets a tool call past the hook that a rule should block, or switches supervision off or weakens it.
- A secret (an API key, a token, a `.env` value) reaches the audit log, the dashboard or a message unredacted.
- An agent reaches the Supervisor's credentials.
- Another website or another machine reaches the local daemon or the dashboard.

A rule that is missing for a risky command you think should be blocked is not a vulnerability: open an ordinary issue for it.

## Supported versions

Fixes go into the latest release and `main`.
