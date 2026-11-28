import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pack, run } from "./utils.mjs";

const temporary = await mkdtemp(join(tmpdir(), "scrolldeck-lint-"));
try {
  const archive = join(temporary, pack(temporary).filename);
  run("pnpm", ["exec", "publint", archive, "--strict"]);
  run("pnpm", ["exec", "attw", archive, "--no-definitely-typed"]);
} finally {
  await rm(temporary, { recursive: true, force: true });
}
