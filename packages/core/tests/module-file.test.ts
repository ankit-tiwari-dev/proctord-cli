import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { moduleFile } from "../src/index.ts";

const base = (name: string) => pathToFileURL(join(tmpdir(), "pkg", "cli", "src", "commands", name)).href;

test("moduleFile resolves a sibling .ts file when the code runs from source", () => {
  assert.equal(moduleFile(base("daemon.ts"), "../bin.ts"), fileURLToPath(new URL("../bin.ts", base("daemon.ts"))));
});

test("regression: moduleFile resolves the compiled .js file when the code runs from the npm build", () => {
  // The hook command and the daemon launcher named bin.ts, which the compiled package does not ship, so every
  // hook an npm install wrote failed and blocked the agent's tool calls.
  assert.equal(moduleFile(base("daemon.js"), "../bin.ts"), fileURLToPath(new URL("../bin.js", base("daemon.js"))));
});

test("moduleFile leaves a path that does not end in .ts alone", () => {
  assert.equal(moduleFile(base("daemon.js"), "../../"), fileURLToPath(new URL("../../", base("daemon.js"))));
});
