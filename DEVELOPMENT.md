# Implementation log

1. Inspected the empty checkout, local tools, project brief and ub-mode principles to establish scope.
2. Consulted current native Quick Input documentation and Microsoft's Git API contract. Chose native two-step pickers, Git API repository discovery and explicit CLI argument arrays for operations.
3. Scaffolded strict TypeScript, ESLint, Prettier, Node tests, coverage, Extension Host launch settings and VSIX packaging.
4. Wrote initially failing temporary-repository tests, then implemented repository-scoped Git operations and explicit merge/rebase direction checks.
5. Added native status indicator, repository picker, action search, branch menus, recent history and favorites. Added safety confirmations, dirty-tree checks and error/progress feedback.
6. Expanded tests to exercise command flows with mocked VS Code calls and real repositories, including explicit selection of the second repository and safe branch administration. Expanded Git tests to verify ancestry, remote tracking, conflicts and divergent update strategies.
7. Ran build, lint, formatting, coverage and packaging. Used crapper with measured LCOV, dryer at threshold 0.8, and focused mutator runs in an isolated temporary copy. Initial mutation results were invalidated because symlinked tests loaded the original build; tests now resolve the build under the test working directory.
8. Added CI validation and a packaged VSIX. No commits, pushes or publication were performed.

## Verification boundaries

Automated command-flow tests mock the editor UI; they do not prove actual Extension Host rendering, keyboard interaction, authentication prompts, or fork compatibility. Manual VS Code, Cursor and Antigravity smoke tests remain required before release. Tags, worktrees, popup settings and directory grouping are deferred beyond the MVP. Comparison currently opens a diff summary or tracked-file patch rather than a multi-file comparison browser.

Development dependencies reported moderate advisories during installation. There are no production npm dependencies; `npm audit --omit=dev` reported zero vulnerabilities. Marketplace publisher/name availability has not been verified.

## Final automated results

- Build, ESLint, Prettier and VSIX packaging passed.
- 12 tests passed; measured line coverage: 95.26% overall, 98.63% Git service, 94.19% editor integration (mocked VS Code boundary).
- Crapper with existing LCOV: highest CRAP 8.0; all functions below 10.
- Dryer with threshold 0.8: no duplicate candidates.
- Mutator scanned 22 Git service sites. All 16 selected checkout, current-branch guard, detached-HEAD guard, operation routing and update-strategy mutations were killed. Six buffer/error-formatting/ref-parser sites were outside the focused mutation run; editor integration was not mutation tested.
- Metrics and mutation workers used `/private/tmp/branchflow-validation.YY99ok`; no mutation runs touched the user's checkout.
- Artifact: `branchflow-0.1.0.vsix` (11.41 KB). Install manually using Extensions: Install from VSIX.

## Node 24 development baseline

- Raised the documented development minimum to Node 24.24.0, added the npm Node engine requirement and `.nvmrc`, and made CI read that file with latest-patch resolution. This uses the already installed patched Node 24 runtime and avoids establishing new tooling on Node 22.
- Upgraded `@types/node` to major 24 and synchronized the lockfile. Editor runtime compatibility still depends on the editor's extension host; this tooling update does not upgrade that runtime.
- Validation: build, 12 integration/command-flow tests, lint, formatting and VSIX packaging rerun. Crapper, dryer and mutator were skipped for this dependency/configuration/documentation-only change because no source behavior changed; the prior measured results above remain the source-code baseline.

## Dependency review — December 16, 2026

1. Queried npm outdated, full audit, latest direct versions and peer/runtime requirements. Most direct dependencies were already current; five moderate advisories affected development tooling through glob/minimatch.
2. Kept Node typings 24.19.5 aligned with Node 24; pinned VS Code typings to 1.95.0 to preserve the advertised minimum API. Constrained TypeScript to 6.0.x because typescript-eslint 8.76.0 supports TypeScript >=4.8.4 <6.1.0; TypeScript 7.0.2 is not a compatible upgrade yet.
3. Applied scoped security overrides: VSCE minimatch 10.2.6 to 11.0.13; test-exclude glob 13.0.7 to patched 14.0.9 and minimatch to 11.0.13. Path-scurry updated transitively from 2.0.2 to 3.0.3. Three nested minimatch copies were deduplicated. Glob 15 is available; retained patched 14.x to limit the cross-major override from the parent's 13.x range. These temporary overrides require review when parent releases catch up.
4. Updated checkout/setup-node/upload-artifact from v4 to current v7 major tags. Checked upstream action definitions: all use Node 24 and still support our inputs. Added a moderate-or-higher npm audit gate to CI. The hosted workflow has not been executed here.
5. Ran coverage, build, all 12 tests, ESLint, Prettier, packaging, full online npm audit and dependency-tree validation. Audit reports zero known vulnerabilities including development dependencies. Coverage remains 95.26% of lines. Verified synchronous/asynchronous coverage file filtering in a temporary directory containing braces; inspected VSIX listing to verify source, tests, dependencies and development files remain excluded.
6. Crapper, dryer and mutator were skipped for this dependency/configuration/documentation-only refresh: no application source changed. Prior source metrics remain the baseline. No commits, pushes or publication were performed.

Sources: [TypeScript 7 tooling constraints](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/), [minimatch advisory](https://github.com/advisories/GHSA-c859-jr93-m5j4), [glob advisory](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g). Current package versions and peer ranges were checked directly against npm.
