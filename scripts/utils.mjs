import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../", import.meta.url));
export const manifest = JSON.parse(
  await readFile(new URL("../package.json", import.meta.url), "utf8")
);

export function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
    ...options,
  });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`${command} ${args.join(" ")} failed (${result.status})`);
  return result.stdout;
}

// Lifecycle hooks are skipped here because callers build/check before packaging.
// This also prevents prepack -> packed-consumer checks -> prepack recursion.
export function pack(destination) {
  const output = run(
    "npm",
    ["pack", "--ignore-scripts", "--json", "--pack-destination", destination],
    {
      stdio: ["ignore", "pipe", "inherit"],
      encoding: "utf8",
    }
  );
  return JSON.parse(output)[0];
}
