# Contributing

Use Node 24 (`nvm use`) and pnpm 9, as recorded in `.nvmrc` and `package.json`.
The supported minimum is Node 22.13.0. Install pnpm through Corepack or your normal
package-manager setup, then:

```sh
pnpm install --frozen-lockfile
pnpm check:ci
pnpm exec playwright install --with-deps chromium firefox webkit
pnpm test:packed
pnpm test:browser
```

`pnpm dev` builds the archive and installs it into the example before serving it.
The example deliberately imports the distributable, not library source. Restart
that command after changing library code. `pnpm example:check` refreshes the
archive, installs it, and builds the example without starting a server.

Use `pnpm format` to format changes. Add meaningful regression tests for changes
to gestures, fragments, accessibility behavior, or overflow calculations. Keep
browser-only layout behavior covered in `tests/browser`. A browser test can be
scoped with `pnpm test:browser --project=chromium`.

The parent app owns business logic. Preserve native touch scrolling, editable
controls, child keyboard handling, ref targets, and caller event cancellation.
Keep the public declarations and README aligned with implementation changes.

`pnpm test:packed` uses temporary clean consumers and registry access. It installs
React 18.2 and React 19 by default, pins test tools to the installed development
versions, and checks behavior, ESM/CJS declarations, package exports, SSR, archive
contents, and archive size. Set `REACT_VERSION=18.2.0` to check one version.
Temporary consumer directories are removed after success or failure.

The browser bundle budget is 13,000 gzip bytes, including `tailwind-merge` and
excluding React. The packed archive budget is 40,000 bytes. Do not raise budgets
without understanding and documenting the increase. Screenshots stay in the
repository and are excluded from npm.

CI validates the package on Node 22.13 and Node 24, and the example on Chromium,
Firefox, WebKit, and Chromium mobile emulation. Test real touch scrolling,
vertical page scrolling, zoom, and assistive technology when those behaviors change.

Open an issue describing a reproducible problem, or send a focused pull request
with the expected behavior and relevant validation. Contributions are distributed
under the repository's MIT license.
