---
title: Dashboard
description: A local web view of the audit trail.
---

The [Proctord dashboard](https://github.com/ankit-tiwari-dev/Proctord) shows a project's audit trail in the browser: an overview, the calls waiting on you, every session step by step, the rules and the project's state. It runs on your machine, only reads `.proctord/audit.db`, and calls no model.

## Run it

Requires Node 22.18 or newer.

```bash
git clone https://github.com/ankit-tiwari-dev/Proctord
cd Proctord
npm ci
npm run build
node backend/server.ts --project /path/to/your/project
```

Then open <http://127.0.0.1:45820>. Repeat `--project` to watch several projects.

In the project you point it at, install Proctord first (`proctord init`, and optionally `proctord start`). If the project has no audit trail yet, the dashboard says so and shows the path it reads.

## Run it with Docker

The dashboard also runs in a container that mounts your project read-only. The commands, and the settings to keep as they are, are in the [dashboard README](https://github.com/ankit-tiwari-dev/Proctord#run-with-docker).
