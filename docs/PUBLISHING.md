# Publishing BranchFlow

BranchFlow is published to the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=habibmokni.branchflow) as `habibmokni.branchflow`. Its publisher is `habibmokni`. Keep that identity stable so existing users receive updates.

This guide describes maintainer actions. Pushing source code alone does not publish an extension update. Pushing a matching version tag runs the Marketplace publishing workflow described below.

## Listing content

`README.md` is the GitHub project README. `MARKETPLACE.md` is the user-facing Marketplace overview. `npm run package` passes `--readme-path MARKETPLACE.md` to VSCE, so local packages, CI artifacts and tag-triggered publishing all use the same overview without modifying the GitHub README. Keep screenshot paths relative to the repository root. The publishing workflow uploads the resulting VSIX unchanged; listing edits require a new version/tag to reach Marketplace.

## Prepare a release

1. Test the changes locally and review the README, [MIT license](../LICENSE), icon and compatibility claims. Update the version in `package.json` and the lockfile for each new Marketplace release; do not reuse an already published version.
2. Run `npm ci`, `npm run lint`, `npm run format:check`, `npm run coverage` and `npm run package`. Inspect the package contents and install the generated VSIX in a disposable test workspace.
3. The manifest icon is `media/icon.png`, a 256 × 256 export of the selected logo. Keep it between 128 and 1024 pixels on each side. The regression test checks the actual referenced PNG.
4. Commit/push the tested source, documentation and assets. Tag the exact tested commit when creating a release. Keep version numbers aligned with the package you upload.

## Configure Trusted Publishing once

Open [publisher management](https://marketplace.visualstudio.com/manage/publishers/habibmokni) with a publisher Owner account. Select **Trusted Publishing → Create** and enter:

| Field            | Value                                                        |
| ---------------- | ------------------------------------------------------------ |
| Policy name      | BranchFlow releases                                          |
| Repository owner | `habibmokni`                                                 |
| Repository       | `BranchFlow`                                                 |
| Workflow         | `publish.yml`                                                |
| Environment      | Leave empty (the workflow does not use a GitHub environment) |

Create the policy. No PAT, repository secret, Azure application or stored publishing password is needed. The workflow requests a short-lived GitHub OIDC token using `id-token: write` and the installed `vsce` supports `--oidc`. If the repository is still private, Microsoft requires the first workflow run within 48 hours after creating the policy to activate it.

See [Microsoft's Trusted Publishing instructions](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#secure-automated-publishing-to-visual-studio-marketplace).

## Publish a version tag

Merge the workflow and release changes into `main` first. From a clean, up-to-date `main` checkout, prepare the next version (currently `0.2.0` is already published):

```bash
git switch main
git pull --ff-only
npm version patch -m "chore: release %s"
git push origin main
git push origin v0.2.1
```

`npm version patch` updates both manifests and creates the version commit and tag. Use `minor` or `major` when appropriate, and replace the example tag with the exact version it prints. Push only the intended release tag; do not reuse `v0.2.0`.

[Publish Marketplace](../.github/workflows/publish.yml) runs for pushed `v*` tags. It rejects prerelease/malformed versions, tags that differ from either manifest, and commits outside `main`. It installs locked dependencies, audits them, runs lint, formatting and coverage tests, packages the extension and saves the VSIX as an Actions artifact. Only then does it publish that exact package using Trusted Publishing. Publishing runs are serialized. Ordinary branch pushes and pull requests continue to validate without publishing.

Watch the **Publish Marketplace** run in [GitHub Actions](https://github.com/habibmokni/BranchFlow/actions). If a check fails before publication, fix it and release a new version/tag. If only authentication or a temporary registry error fails, configure/fix the policy and rerun the failed job for the same tag. Check Marketplace first if a previous attempt might already have published: existing versions cannot be overwritten, and a duplicate publication intentionally fails.

After Marketplace accepts the update, existing users receive it according to their editor settings. README and asset changes reach the listing through the published package. GitHub Releases and Open VSX remain separate manual steps below.

For a manual fallback, upload the tested VSIX to the existing BranchFlow listing in publisher management. Do not create a second listing for an update. Keep the GitHub repository public so repository and README asset links resolve for visitors.

## Keep publisher access independent of an employer

Use a Microsoft account you personally control for publisher ownership. While you still have access to the existing account:

1. Sign in to Marketplace with the personal account in a separate browser profile or private window, then copy its Marketplace user ID from the account menu.
2. Sign in with the current publisher owner, select the existing `habibmokni` publisher, open **Members → Add**, and add the personal account's user ID with the **Owner** role.
3. Sign back in with the personal account and verify that it can manage the existing publisher, extension and membership. Keep the publisher/extension IDs unchanged so the listing and update channel remain the same.
4. Review publisher contact details, account recovery methods and any publishing credentials tied to the work account. Only remove the old membership after the personal account's Owner access has been verified.

A personal Microsoft account using a work email as a sign-in alias can generally add a personal alias and make it primary. A company-managed work/school Microsoft Entra account cannot simply be converted into a personal Microsoft account; add a separate personal owner instead. Updating a contact email alone does not transfer publisher permissions.

See [publisher membership and roles](https://learn.microsoft.com/en-us/visualstudio/extensibility/walkthrough-publishing-a-visual-studio-extension?view=visualstudio#add-additional-users-to-manage-your-publisher-account) and [Microsoft personal/work account differences](https://support.microsoft.com/en-us/accounts-billing/manage/combining-microsoft-accounts). Complete account and access changes yourself; repository changes do not perform them.

## GitHub Releases: direct downloads

1. Open [BranchFlow Releases](https://github.com/habibmokni/BranchFlow/releases), select **Draft a new release**, and choose a tag matching the version and commit you tested. Use the tag already published by the workflow (for example, `v0.2.1`); creating a new `v*` tag also triggers Marketplace publishing.
2. Add release notes and attach the matching `branchflow-<version>.vsix` file. The source-code ZIP automatically added by GitHub is not an installable extension; attach the VSIX explicitly.
3. Review the draft, then publish when ready. Share the published release URL. Public repositories allow anonymous public downloads; private releases require repository access.

People download the VSIX and run **Extensions: Install from VSIX…** in their editor. GitHub-hosted VSIX downloads alone do not provide an editor update channel; users need to download later releases manually. VS Code supports automatic updates when a matching extension is published to its configured registry.

See [GitHub's release documentation](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases).

## Open VSX: other compatible registries

For editors configured to use [Open VSX](https://open-vsx.org), follow its [publishing guide](https://github.com/eclipse-openvsx/openvsx/wiki/Publishing-Extensions): create an Eclipse account, review/sign the Publisher Agreement yourself, create an access token, create the namespace matching the manifest publisher, then publish the same tested VSIX with the `ovsx` CLI. The guide documents the commands and namespace ownership process.

VS Code Marketplace and Open VSX are separate registries. Publishing to one does not automatically publish to the other. Direct VSIX downloads remain the fallback for compatible editors whose registry does not contain BranchFlow.

## Repository visibility handoff

When preparing this repository to become public, review tracked files, reachable Git history and previous Actions logs. Changing visibility also exposes historical content; deleting a file in a later commit does not erase it from history.

After pushing the repository preparation changes, the owner can change visibility in **Settings → General → Danger Zone → Change repository visibility**. Then enable **Private vulnerability reporting** in the repository's security settings so the private report link in [SECURITY.md](../SECURITY.md) works. Check the README and Marketplace image links while signed out.

The local preparation does not change repository visibility, enable GitHub security settings, or publish a release. See [GitHub visibility documentation](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility) and [private vulnerability reporting](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository).
