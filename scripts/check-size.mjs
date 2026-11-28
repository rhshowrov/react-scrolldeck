import assert from "node:assert/strict";
import { build } from "esbuild";
import { gzipSync } from "node:zlib";
import { root } from "./utils.mjs";

const result = await build({
  absWorkingDir: root,
  entryPoints: ["src/index.js"],
  bundle: true,
  minify: true,
  format: "esm",
  platform: "browser",
  jsx: "automatic",
  external: ["react", "react/jsx-runtime"],
  write: false,
});
const bytes = gzipSync(result.outputFiles[0].contents).length;
assert.ok(bytes <= 13_000, `Browser bundle exceeds 13 KB gzip: ${bytes} bytes`);
console.log(
  `Browser bundle: ${bytes} bytes gzip (includes tailwind-merge; excludes React). Budget: 13000 bytes.`
);
