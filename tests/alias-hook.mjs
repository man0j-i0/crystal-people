/**
 * Module hooks for the Node test runner.
 *
 * Two jobs, no new dependencies:
 *  1. resolve the project's "@/..." path alias;
 *  2. compile TypeScript with the compiler already in devDependencies.
 *
 * Node can strip types on its own, but only in "strip-only" mode, which
 * rejects parameter properties (`constructor(readonly code: X)`). The domain
 * error classes use those, and production code should not be reshaped to suit
 * a test runner, so the real compiler does the work instead.
 */
import { registerHooks } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";
import { existsSync, readFileSync } from "node:fs";
import { resolve as resolvePath } from "node:path";
import ts from "typescript";

const SRC = resolvePath(import.meta.dirname, "..", "src");
const CANDIDATES = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const base = resolvePath(SRC, specifier.slice(2));
      for (const ext of CANDIDATES) {
        if (existsSync(base + ext)) {
          return { url: pathToFileURL(base + ext).href, shortCircuit: true };
        }
      }
    }
    // "server-only" is a build-time guard with no runtime behaviour in Node.
    if (specifier === "server-only") {
      return { url: "data:text/javascript,export{}", shortCircuit: true };
    }
    // next/headers only exists inside a Next request context. Tests that
    // touch it would be testing the framework; the pure helpers beside it
    // are what this suite covers, so a stub keeps those importable.
    if (specifier === "next/headers") {
      const stub =
        "export const cookies=()=>{throw new Error('next/headers is not available outside a Next request')};" +
        "export const headers=cookies;export const draftMode=cookies;";
      return {
        url: "data:text/javascript," + encodeURIComponent(stub),
        shortCircuit: true,
      };
    }
    return nextResolve(specifier, context);
  },

  load(url, context, nextLoad) {
    if (!/\.tsx?$/.test(url)) return nextLoad(url, context);
    const source = readFileSync(fileURLToPath(url), "utf8");
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.ReactJSX,
        useDefineForClassFields: false,
      },
      fileName: fileURLToPath(url),
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});
