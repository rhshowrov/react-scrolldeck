import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pack, root, run } from "./utils.mjs";

run("pnpm", ["build"]);
const artifacts = join(root, "artifacts");
await mkdir(artifacts, { recursive: true });
const archive = pack(artifacts);
const example = join(root, "examples/basic");
const packagePath = join(example, "package.json");
const config = JSON.parse(await readFile(packagePath, "utf8"));
const dependency = `file:../../artifacts/${archive.filename}`;
if (config.dependencies["react-scrolldeck"] !== dependency) {
  config.dependencies["react-scrolldeck"] = dependency;
  await writeFile(packagePath, `${JSON.stringify(config, null, 2)}\n`);
}
run("pnpm", ["--dir", example, "update", "react-scrolldeck", "--config.frozen-lockfile=false"]);
assert.equal(
  await readFile(join(root, "dist/index.js"), "utf8"),
  await readFile(join(example, "node_modules/react-scrolldeck/dist/index.js"), "utf8"),
  "Example must install the current archive, not a cached version"
);
console.log(`Example installed ${archive.filename}.`);
