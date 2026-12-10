// Compiles every package's src into dist/ as plain JavaScript for the npm package (D-31). The repo itself runs the
// .ts files directly; Node refuses to strip types under node_modules, so the published package cannot.
import { rmSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const ROOT = resolve(import.meta.dirname, "..");
const PACKAGES = join(ROOT, "packages");

export function build({ outDir = join(ROOT, "dist") }: { outDir?: string } = {}): { errors: string[]; files: number } {
  const out = resolve(outDir);
  const fromPackages = relative(PACKAGES, out);
  // On Windows a folder on another drive comes back absolute, which is outside too.
  if (!fromPackages.startsWith("..") && !isAbsolute(fromPackages))
    throw new Error(`The output folder must be outside packages/: ${out}`);
  const config = ts.readConfigFile(join(ROOT, "tsconfig.json"), ts.sys.readFile);
  if (config.error) return { errors: [format(config.error)], files: 0 };
  // The one root tsconfig.json stays the only config (P-3): the build keeps its options and changes only what it emits.
  const parsed = ts.parseJsonConfigFileContent({ ...config.config, include: ["packages/*/src/**/*.ts"] }, ts.sys, ROOT);
  const options: ts.CompilerOptions = {
    ...parsed.options,
    noEmit: false,
    rootDir: PACKAGES,
    outDir: out,
    rewriteRelativeImportExtensions: true,
    declaration: false,
    sourceMap: false,
  };
  rmSync(out, { recursive: true, force: true });
  const program = ts.createProgram(parsed.fileNames, options);
  const emitted = program.emit();
  const errors = [...parsed.errors, ...ts.getPreEmitDiagnostics(program), ...emitted.diagnostics].map(format);
  return { errors, files: parsed.fileNames.length };
}

function format(diagnostic: ts.Diagnostic): string {
  const text = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
  if (!diagnostic.file || diagnostic.start === undefined) return text;
  const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
  return `${relative(ROOT, diagnostic.file.fileName)}:${line + 1}:${character + 1} ${text}`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { errors, files } = build();
  for (const error of errors) console.error(error);
  if (errors.length) process.exitCode = 1;
  else console.log(`build: ${files} files compiled into dist/`);
}
