import { readFileSync } from "node:fs";

/**
 * The installed Proctord's version, from the root package.json: the one place a release changes. That file sits three
 * folders up both in the repo (packages/core/src) and in the npm build (dist/core/src).
 */
export const PROCTORD_VERSION = (
  JSON.parse(readFileSync(new URL("../../../package.json", import.meta.url), "utf8")) as { version: string }
).version;
