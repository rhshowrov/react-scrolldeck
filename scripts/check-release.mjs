import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { manifest } from "./utils.mjs";

assert.equal(manifest.private, undefined, "Remove private before publishing");
assert.equal(manifest.license, "MIT");
assert.equal(manifest.publishConfig?.access, "public");
assert.ok(manifest.author);
assert.match(manifest.repository?.url ?? "", /^git\+https:\/\/github\.com\/[^/]+\/[^/]+\.git$/);
assert.ok(manifest.homepage && manifest.bugs?.url);
const license = await readFile(new URL("../LICENSE", import.meta.url), "utf8");
assert.match(license, /MIT License/);
assert.match(license, /Permission is hereby granted/);
assert.doesNotMatch(license, /<year>|<copyright holders>|\[year\]/i);
const changelog = await readFile(new URL("../CHANGELOG.md", import.meta.url), "utf8");
assert.ok(changelog.includes(`## ${manifest.version}`), "Add the release version to CHANGELOG.md");
console.log(`Release metadata verified for ${manifest.name}@${manifest.version}.`);
