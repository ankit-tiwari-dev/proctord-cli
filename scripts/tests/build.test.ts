import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "../build.ts";

const root = join(import.meta.dirname, "..", "..");

test("the build compiles every package's src into plain JavaScript that runs from node_modules", () => {
  const dir = mkdtempSync(join(tmpdir(), "proctord-build-"));
  try {
    // An npm install puts the package under node_modules, where Node refuses to strip types: only .js may run there.
    const pkg = join(dir, "node_modules", "proctord");
    const result = build({ outDir: join(pkg, "dist") });
    assert.deepEqual(result.errors, []);
    writeFileSync(join(pkg, "package.json"), readFileSync(join(root, "package.json")));
    for (const name of readdirSync(join(root, "packages")))
      if (existsSync(join(root, "packages", name, "src", "index.ts")))
        assert.ok(existsSync(join(pkg, "dist", name, "src", "index.js")), name);
    assert.ok(existsSync(join(pkg, "dist", "cli", "src", "bin.js")));
    assert.equal(existsSync(join(pkg, "dist", "cli", "tests")), false, "tests are not shipped");
    const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { version: string };
    const out = execFileSync(process.execPath, [join(pkg, "dist", "cli", "src", "bin.js"), "--version"], {
      cwd: dir,
      encoding: "utf8",
    });
    assert.equal(out.trim(), version);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the build refuses an output folder inside the packages it compiles", () => {
  assert.throws(() => build({ outDir: join(root, "packages", "dist") }), /outside packages/);
});
