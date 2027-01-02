---
title: Install
description: Install the proctord CLI from npm, a GitHub Release or source.
---

Proctord needs **Node 22.18 or newer** (Node 24 recommended). It has no third-party runtime dependencies.

## From npm

```bash
npm install -g proctord
proctord --version
```

Every version on npm is published by the repo's release workflow with [provenance](https://docs.npmjs.com/generating-provenance-statements). To check the package you installed was built from the tagged source:

```bash
npm audit signatures
```

You can also run it without a global install: `npx proctord init --agent claude`.

## From a GitHub Release

Each [release](https://github.com/ankit-tiwari-dev/proctord-cli/releases) holds a source archive, its `SHA256SUMS` and a signed build-provenance attestation. Check the archive before unpacking it:

```bash
gh attestation verify proctord-cli-v<version>.tar.gz -R ankit-tiwari-dev/proctord-cli
```

Then unpack it and run `node packages/cli/src/bin.ts` in place of `proctord`.

## From source

```bash
git clone https://github.com/ankit-tiwari-dev/proctord-cli
cd proctord-cli
npm ci
node packages/cli/src/bin.ts --help
```

There is no build step for development: Node runs the TypeScript sources directly.

## After moving or reinstalling

`proctord init` writes the full path of the installed CLI into your agent's hook settings. After you move, reinstall or upgrade Proctord to a different folder, run `proctord init` again in each project.

With Claude Code, `proctord init` also checks its version: recording calls that failed needs Claude Code 2.1.101 or later, with `claude` on your PATH. If that is missing, `init` says so and installs the other hooks.
