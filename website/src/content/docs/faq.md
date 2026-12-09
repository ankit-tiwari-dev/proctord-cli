---
title: FAQ
description: Common questions about Proctord.
---

### Does Proctord send my code anywhere?

No. The rules, the audit trail and the dashboard all run on your machine. The only outside calls are the ones you choose: the optional [Supervisor](../guides/supervisor/) sends a redacted prompt to the model you configured.

### Will it slow my agent down?

The rules answer in well under a second; CI fails any change that makes a hook call slower than one second at the 95th percentile. `proctord start` runs a daemon that answers faster still. Only the optional Supervisor takes longer, and only on the few calls it handles.

### The agent says a call was blocked. How do I see why?

The agent receives the reason. You can also run `proctord audit list`, or test the same call with `proctord policies test --command "<the command>"`.

### A rule blocks something I need. What do I do?

Run the command yourself, switch the rule to observe-only for yourself with `proctord policies observe <id>`, or pause with `proctord pause 30m`. See [Manage rules](../guides/rules/).

### Can the agent switch Proctord off?

No. Edits to the agent's hook settings, Proctord's own files and its daemon, and the commands that stop, pause or uninstall it, are denied by always-on rules. Run those commands in your own terminal.

### Is Proctord a sandbox?

No. It catches mistakes and over-eager actions, not an agent set on getting round it. Read [What Proctord is not](../concepts/limits/).

### Which agents does it support?

Claude Code, OpenAI Codex and OpenCode. The Supervisor's prompt refinement and Stop checks need Claude Code.

### I moved or reinstalled Proctord and every tool call is blocked.

The hooks name the CLI by its full path. Run `proctord init` again in the project.

### How do I report a security issue?

Not in a public issue. On the [GitHub repository](https://github.com/ankit-tiwari-dev/proctord-cli), open the **Security** tab and choose **Report a vulnerability**. If you cannot use GitHub, email proctord.dev@gmail.com.
