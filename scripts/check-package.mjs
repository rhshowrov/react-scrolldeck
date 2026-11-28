import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import React from "react";
import { renderToString } from "react-dom/server";
import ScrollDeck, { ScrollDeck as NamedScrollDeck, ScrollDeckItem } from "react-scrolldeck";

const require = createRequire(import.meta.url);
const commonjs = require("react-scrolldeck");
assert.equal(ScrollDeck, NamedScrollDeck);
assert.equal(ScrollDeck.Item, ScrollDeckItem);
assert.equal(commonjs.default, commonjs.ScrollDeck);
assert.equal(commonjs.ScrollDeck.Item, commonjs.ScrollDeckItem);

for (const entry of [
  import.meta.resolve("react-scrolldeck"),
  require.resolve("react-scrolldeck"),
]) {
  const source = await readFile(entry.startsWith("file:") ? new URL(entry) : entry, "utf8");
  assert.ok(source.startsWith('"use client";'), `${entry} must retain its client boundary`);
}

const markup = renderToString(
  React.createElement(
    ScrollDeck,
    { "aria-label": "Filters" },
    React.createElement(ScrollDeckItem, null, "All")
  )
);
assert.match(markup, /All/);
assert.match(markup, /aria-label="Filters"/);
console.log("PASS: ESM/CJS exports, compound Item identity, client boundaries, and SSR rendering.");
