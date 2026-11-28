import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { manifest, pack, root, run } from "./utils.mjs";

run("pnpm", ["build"]);
const temporary = await mkdtemp(join(tmpdir(), "scrolldeck-consumer-"));
try {
  const archive = pack(temporary);
  const paths = archive.files.map((file) => file.path);
  for (const required of [
    "LICENSE",
    "README.md",
    "dist/index.js",
    "dist/index.cjs",
    "dist/index.d.ts",
    "dist/index.d.cts",
  ]) {
    assert.ok(paths.includes(required), `Missing published file: ${required}`);
  }
  assert.ok(
    paths.every(
      (path) =>
        path.startsWith("dist/") ||
        ["LICENSE", "README.md", "CHANGELOG.md", "package.json"].includes(path)
    ),
    "Unexpected file in npm archive"
  );
  assert.ok(archive.size < 40_000, `npm archive exceeds 40 KB: ${archive.size}`);

  for (const reactVersion of process.env.REACT_VERSION
    ? [process.env.REACT_VERSION]
    : ["18.2.0", "19"]) {
    const consumer = join(temporary, `react-${reactVersion}`);
    await mkdir(consumer);
    const dependencies = {
      "react-scrolldeck": `file:${join(temporary, archive.filename)}`,
      react: reactVersion,
      "react-dom": reactVersion,
    };
    for (const name of [
      "@testing-library/dom",
      "@testing-library/react",
      "@testing-library/jest-dom",
      "@vitejs/plugin-react",
      "vite",
      "vitest",
      "jsdom",
      "typescript",
    ]) {
      dependencies[name] = JSON.parse(
        await readFile(join(root, "node_modules", name, "package.json"), "utf8")
      ).version;
    }
    const major = reactVersion.split(".")[0];
    dependencies["@types/react"] = `^${major}`;
    dependencies["@types/react-dom"] = `^${major}`;
    await writeFile(
      join(consumer, "package.json"),
      JSON.stringify({ private: true, type: "module", dependencies }, null, 2)
    );
    await cp(join(root, "tests"), join(consumer, "tests"), { recursive: true });
    await cp(join(root, "vitest.config.js"), join(consumer, "vitest.config.js"));
    await cp(join(root, "scripts/check-package.mjs"), join(consumer, "smoke.mjs"));
    const testPath = join(consumer, "tests/scroll-deck.tests.jsx");
    await writeFile(
      testPath,
      (await readFile(testPath, "utf8")).replace('"../src/index.js"', '"react-scrolldeck"')
    );
    run("npm", ["install", "--ignore-scripts", "--no-audit", "--no-fund", "--package-lock=false"], {
      cwd: consumer,
    });
    run(process.execPath, ["node_modules/vitest/vitest.mjs", "run"], { cwd: consumer });
    run(
      process.execPath,
      ["node_modules/typescript/lib/tsc.js", "--project", "tests/tsconfig.json"],
      { cwd: consumer }
    );
    run(process.execPath, ["smoke.mjs"], { cwd: consumer });
    console.log(
      `PASS: ${manifest.name}@${manifest.version} packed consumer with React ${reactVersion}`
    );
  }
  console.log(`PASS: npm archive ${archive.size} bytes; only distribution files included.`);
} finally {
  await rm(temporary, { recursive: true, force: true });
}
