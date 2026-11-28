import { build } from "esbuild";
import { copyFile, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
await rm(new URL("../dist/", import.meta.url), { recursive: true, force: true });
await mkdir(new URL("../dist/", import.meta.url), { recursive: true });

for (const [format, filename] of [
  ["esm", "index.js"],
  ["cjs", "index.cjs"],
]) {
  await build({
    absWorkingDir: root,
    entryPoints: ["src/index.js"],
    outfile: `dist/${filename}`,
    bundle: true,
    packages: "external",
    format,
    platform: "neutral",
    target: "es2020",
    jsx: "automatic",
    minify: false,
    sourcemap: true,
    banner: { js: '"use client";' },
    logLevel: "warning",
  });
}

for (const filename of ["index.d.ts", "index.d.cts"]) {
  await copyFile(
    new URL("../src/index.d.ts", import.meta.url),
    new URL(`../dist/${filename}`, import.meta.url)
  );
}
console.log("Built ESM, CommonJS, source maps, and TypeScript declarations.");
