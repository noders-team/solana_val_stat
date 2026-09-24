# SolStat production release preparation

The redesigned dashboard is still local. Production deploys from a pushed Git tag matching `v*` via `.github/workflows/deploy.yml`; opening localhost does not update production.

## Release candidate

- Current branch: `feat/pools-ui` at `de71444` before committing the local redesign.
- Latest tag available in this checkout: `v1.4.23`. Check remote tags again before choosing a new version.
- Include the changed application code, new routes and components, pool logos, tests, `package.json`, `package-lock.json`, `next.config.ts`, `.github/workflows/deploy.yml`, and `vendor/solana-pool-fit-0.1.0.tgz` in the release commit.
- Review unrelated local files before staging. In particular, `tests/_tmp-render-check.test.ts` is a scratch test and `.impeccable/` is a local design workspace; neither belongs in the production commit.

The local `../solana-pool-fit` package could not be resolved on the GitHub Actions runner or production server. This release candidate bundles its npm archive in `vendor/`, pins it in the lockfile, and copies it into the deploy bundle. The archive provenance and checksum are recorded in `vendor/README.md`.

## Checks completed on 2026-09-24

- Clean `npm ci` under Node 22 in an isolated copy: passed.
- `npm run build` in that copy: passed with a placeholder build token.
- Vitest, excluding the local scratch test: 49 passed across 14 files.
- ESLint: zero errors, 12 warnings.
- Server-style `npm ci --omit=dev` from the deploy bundle: passed.
- `next start` from that bundle and `GET /mainnet/tools`: HTTP 200.
- `git diff --check`: passed.

These checks cover build and one route smoke test, not production data integrations or every interactive flow. The build needs outbound access to Google Fonts, as the current workflow already does.

## Promotion sequence

1. Review the release diff and stage only intended files. Commit the redesign on the feature branch.
2. Push the branch and review the resulting pull request. Merge it into the release branch after review.
3. Verify the remote's latest tag and GitHub Actions secrets (`SSH_HOST`, `SSH_USER`, `SSH_PORT`, `SSH_KEY`, `VALIDATORS_APP_TOKEN`).
4. Create and push the next `v*` tag on the reviewed release commit. **Pushing the tag starts the production deployment immediately.**
5. Watch the `Deploy` action, then verify the production homepage, a validator page, pool catalogue and detail page, Validator Tools, and RPC & Snapshots. If validation fails, redeploy the last known-good tag or revert through a new release commit.

The current workflow syncs files in place with `rsync --delete`, installs production dependencies, and restarts PM2. It does not provide an atomic swap or automatic rollback; keep a maintenance window and the prior release tag available.
