# Bundled pool-fit dependency

`solana-pool-fit-0.1.0.tgz` is the npm package used by this app. Keeping the archive in this repository makes `npm ci` reproducible in GitHub Actions and on the production server; a sibling checkout is not available there.

Source: `../solana-pool-fit` at commit `1758989a6c873de2fe4595cbed6f2dc48bdbb96e` (Apache-2.0).

SHA-256: `8b24121f32d1d956fd34a1a1bb4b5ef63ecae4925b0a2c0bbdcd47611cd34186`.

To update it, build `solana-pool-fit`, run `npm pack` into this directory, update the dependency in `package.json`, regenerate `package-lock.json`, and include the new archive in the deploy bundle.
