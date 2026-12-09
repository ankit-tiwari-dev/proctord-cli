import { fileURLToPath } from "node:url";

/**
 * The path of a file next to the calling module. Source runs as `.ts` and the npm build as `.js`, so a `.ts`
 * target takes the caller's own extension: naming `bin.ts` from the build would point at a file it does not ship.
 */
export function moduleFile(moduleUrl: string, relativePath: string): string {
  const compiled = new URL(moduleUrl).pathname.endsWith(".js");
  const target = compiled && relativePath.endsWith(".ts") ? `${relativePath.slice(0, -3)}.js` : relativePath;
  return fileURLToPath(new URL(target, moduleUrl));
}
