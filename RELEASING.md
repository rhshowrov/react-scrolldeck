# Releasing ScrollDeck

Publish ScrollDeck to the public npm registry under the MIT license.
CI validates changes and does not publish.

## First publication

1. Upload the source to the public GitHub repository configured in `package.json`
   using a `main` branch. If you change the repository, update `repository`,
   `homepage`, and `bugs` in `package.json` and the README preview URLs.
2. Verify the repository README previews. Refresh them after visual example changes. Start `pnpm dev` in another terminal,
   then capture the current example with the commands below.
3. Confirm the npm package name is available: `npm view react-scrolldeck version`.
   A registry 404 means no package is registered at that moment; other errors do
   not establish availability. If the name belongs to someone else, choose a
   different name or a scope and update imports, metadata, and the example.
4. Review `LICENSE`, `CHANGELOG.md`, and the version in `package.json`. The MIT
   license is included automatically in the npm archive.
5. Install dependencies and browsers, then run the full release checks:

   ```sh
   nvm use
   pnpm install --frozen-lockfile
   pnpm exec playwright install --with-deps chromium firefox webkit
   pnpm release:check
   npm pack --dry-run --ignore-scripts
   ```

6. Commit and push the source to GitHub, and wait for CI to pass.
7. Authenticate to npm with your own account and publish from the package root:

   ```sh
   npm login
   npm whoami
   npm publish --access public
   ```

   `prepublishOnly` runs the full release suite, and `prepack` runs package checks.
   Internal validation packs use `--ignore-scripts` to prevent lifecycle recursion.
   Do not use `--ignore-scripts` for the actual publication.

8. Verify the published version and create the corresponding GitHub release/tag:

   ```sh
   npm view react-scrolldeck@0.1.0 version license repository dist.integrity
   git tag -a v0.1.0 -m "Release 0.1.0"
   git push origin v0.1.0
   ```

   Use the changelog entry as the GitHub release notes. Perform a fresh registry
   install in a consuming app after publication.

Verify npm authentication, account permissions, name availability, and hosted CI
before publication.

## Refreshing README previews

With `pnpm dev` running:

```sh
pnpm exec playwright screenshot --browser chromium --viewport-size "1280,800" --wait-for-selector "#demo-scroll-row" --wait-for-timeout 200 --full-page http://127.0.0.1:5175 docs/images/scrolldeck-react-horizontal-scroll-desktop.png
pnpm exec playwright screenshot --browser chromium --viewport-size "420,820" --wait-for-selector "#demo-scroll-row" --wait-for-timeout 200 --full-page http://127.0.0.1:5175 docs/images/scrolldeck-react-horizontal-scroll-mobile.png
```

Commit the images to GitHub; they are excluded from npm. The short wait lets the
initial fade transition settle before capture.

## Later releases

Update the version and changelog, run the same validation, and publish a new
version. Existing npm versions cannot be replaced. `pnpm example:prepare` derives
the archive filename from the package version and refreshes the example dependency.
Commit both lockfiles if dependency changes affected them.

Trusted publishing can be configured after the first release if desired. Follow
the current [npm trusted publishing documentation](https://docs.npmjs.com/trusted-publishers/)
and bind it to your actual GitHub repository and workflow; no npm token or
publication workflow is included in this repository.
