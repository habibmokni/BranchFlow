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

## Native popup redesign and branding — December 17, 2026

1. Reviewed the existing picker with the user, who chose actions first and requested prominent production/main/live and recent branch shortcuts. Split pure menu composition into `src/presentation.ts` and native picker lifecycle/navigation into `src/picker.ts`.
2. Added a compact Actions section, current branch, configurable Primary branches, inline local favorite buttons, newest-first checkout history (including external Git switches), deduplicated branch sections and five recent shortcuts. Primary defaults: main/master/production/prod/live, with remote fallback when a local counterpart does not exist.
3. Grouped contextual actions and made source/destination descriptions explicit. Hid redundant current-branch checkout/integration/delete choices. Added native Back navigation preserving the original search and focused branch.
4. Added failing tests before implementation, then regression tests for menu composition, primary/remote behavior, checkout history, navigation, cancellation, favorite persistence failure, rapid favorite clicks and closing while persistence is pending. All 27 tests pass; overall measured line coverage is 96.96%, with 100% line coverage for the new presentation and picker modules.
5. Ran build, ESLint, Prettier, packaging, crapper with measured LCOV and dryer at 0.8. All measured functions are below CRAP 10 (maximum 9.2); no duplication candidates. Mutation runs used the isolated `/private/tmp/branchflow-ux-validation.pH0qcM` copy and two workers. The presentation/native-picker run killed 72/75 mutations. Three surviving nullish-coalescing substitutions are equivalent for these types: MenuItem objects are truthy, an empty string falls back to the same empty string, and attached Git branch names are non-empty. Focused workflow/history mutations also exercised Back/accept/cancel and reflog parsing; one surviving Back mutation prompted an additional assertion that navigation actually consumed the restored-picker interaction. The recheck killed all 16 selected workflow mutations; the new reflog-parsing mutation was also killed.
6. Attempted a native development-host preview. No completed native UI smoke test is claimed. The user chose to test manually and requested the preview be closed; the editor inventory then reported VS Code was no longer running. Restored the original launch configuration and removed the generated preview fixture from the build directory.
7. Created a new BranchFlow logo with the built-in image generation tool, copied the original 1254 × 1254 PNG into `media/branchflow-logo.png`, and referenced it from the manifest and README. The prompt and asset notes are in `docs/BRANDING.md`.
8. Added `docs/PUBLISHING.md` covering direct GitHub Release downloads, manual Marketplace upload, and Open VSX namespace/publication steps based on current official documentation. No external publication was performed.
9. Bumped the extension to 0.2.0 and rebuilt `branchflow-0.2.0.vsix` with the logo. The local package includes the redesigned popup and documentation. No commits or pushes were performed.

## Logo revision 2

- Revised the logo after feedback that the first mark resembled P. Used the built-in image editor to create a B with two complete lobes and smaller junction details. Saved it as `media/branchflow-logo-v2.png`, preserving the original.
- Updated manifest and README references and recorded the prompt in the branding notes. Rebuilt the VSIX. Complexity, duplication and mutation checks were skipped for this asset/documentation/manifest-only change; application code was unchanged.

## Selected rounded BF logo

- Promoted the user's selected rounded, fluid BF concept from preview into `media/branchflow-logo-v3.png` and updated the manifest and README. Preserved previous concepts in the repository and excluded them from the VSIX to avoid shipping unused images.
- Recorded the built-in generation tool and final prompt in `docs/BRANDING.md`. Rebuilt the extension package and checked asset/manifest consistency. Source complexity, duplication and mutation checks were skipped for this asset/documentation/manifest-only change; application code was unchanged.

## Remove rejected logo concepts

- Deleted the first two logo PNGs at the user's request, removed their obsolete package exclusions and branding notes, and corrected the publishing guide to reference the selected BF logo. Historical entries above record the earlier iterations.
- Checked remaining asset references, documentation formatting and VSIX packaging. Crapper, dryer and mutator were skipped because this cleanup changes only image assets and documentation/configuration; no application source changed.

## Marketplace icon dimensions

- Reproduced the reported upload rejection with a failing manifest asset test: the selected original was 1254 × 1254, exceeding the 1024 × 1024 maximum.
- Exported the same approved logo as `media/icon.png` at 256 × 256 using macOS sips, switched the manifest to that export and retained the original for README/branding use. Added a test of the actual manifest-referenced PNG dimensions.
- Rebuilt and inspected the VSIX icon and ran the test suite, lint and formatting checks. Crapper, dryer and mutator were skipped for this asset/manifest/documentation fix because no application source functions changed.

## Public repository preparation — December 18, 2026

- Reworked the README around the published Marketplace extension, installation, configuration, Git safety/privacy, compatibility and the MIT license. Kept the standard MIT text and existing copyright intact; added contributor licensing guidance and filled in package author/search metadata.
- Added CONTRIBUTING.md, SECURITY.md and a development guide; updated the publishing guide for subsequent releases and the owner's manual visibility/private-reporting handoff. Expanded formatting checks to cover the public docs and GitHub workflow.
- Set CI's GITHUB_TOKEN permissions to contents:read and disabled checkout credential persistence. Ignored local environment files/logs while retaining example environment files. No runtime source behavior changed.
- Targeted credential-pattern checks found no matches in 40 historical text blobs reachable from local refs, commit messages, or the four available GitHub Actions logs (158,952 bytes total). Binary images were not scanned. Gitleaks/TruffleHog were unavailable; this was a limited pattern review, not a guarantee of no secrets. A work email in commit metadata was separately flagged to the owner before changing visibility.
- All 28 tests, build, lint, formatting and VSIX packaging passed; local documentation links, manifest/lockfile consistency, environment ignore rules and the unchanged MIT license were checked. Crapper, dryer and mutator were skipped because only documentation, package metadata and repository configuration changed; no application source functions changed.
- Repository visibility and GitHub security settings remain owner actions. No Marketplace update or GitHub release was published during preparation.

## Public-history identity preparation

- At the owner's explicit request, rewrote author and committer emails on historical commits. Initially prepared a GitHub noreply identity, then applied the personal Outlook address supplied by the owner and configured it for this repository's future commits. The global/work-repository identity is not changed.
- The authorized procedure preserves a local Git bundle before rewriting, checks that committed file trees remain identical, and pushes main using an explicit force-with-lease against the fetched remote tip. A history rewrite changes commit IDs, so collaborators must re-clone or otherwise reconcile existing local branches.
- Added instructions for maintaining Marketplace ownership through a personally controlled Microsoft account. Repository preparation does not change Microsoft accounts, publisher membership, GitHub visibility or security settings.

## Tag-based Marketplace publishing

- Added `.github/workflows/publish.yml` for stable version tags. It checks both manifest versions and main ancestry before auditing, validating, packaging and publishing the saved VSIX using OIDC. Publishing runs are serialized; regular CI remains validation-only.
- Documented the exact Marketplace Trusted Publishing policy, next-version commands, rerun behavior and manual fallback in `docs/PUBLISHING.md`. No credentials, policy changes or release tags were created locally.
- Validation: workflow YAML parses, six release-version guard scenarios passed, dependency audit found zero vulnerabilities, lint/format checks and all 28 coverage tests passed (96.96% lines), and VSIX packaging passed. `actionlint` is unavailable; GitHub workflow execution and the Marketplace OIDC exchange require the owner's policy setup and a future release tag.
- Skipped crapper, dryer and mutator because this change affects workflow configuration and documentation only, with no supported application source functions changed.

## README release instructions

- Added the maintainer version-bump and tag-push commands to the README, with release behavior and a link to the full publishing guide.
- Checked Markdown formatting and diff whitespace. Skipped application tests, crapper, dryer and mutator because only documentation changed.

## README screenshot

- Added the owner-provided BranchFlow screenshot unchanged under `media/screenshots/branch-picker.png` and displayed it below the README introduction with descriptive alt text.
- Verified Markdown formatting, image inclusion in the extension package file list and diff whitespace. Application tests, crapper, dryer and mutator were skipped because only documentation and a static image changed.

## Separate Marketplace overview

- Added `MARKETPLACE.md` with user-focused features, screenshot, quick usage, settings, requirements and support links. Kept the GitHub README unchanged.
- Configured the shared package command to select the Marketplace README and labeled the publishing workflow's packaging step. Excluded the original README from the VSIX to avoid VSCE's case-insensitive duplicate README paths; documented the content flow in the publishing guide.
- Validation: build/package passed; inspected the VSIX Details asset to confirm it contains the Marketplace overview without release commands, includes the screenshot and retains rewritten image links. Confirmed the GitHub README still has maintainer instructions. Formatting and whitespace checks passed.
- Skipped application tests, crapper, dryer and mutator because only documentation and packaging/workflow configuration changed. No runtime source functions changed. No release, commit or push performed.
