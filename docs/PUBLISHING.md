# Publishing BranchFlow

BranchFlow is published to the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=habibmokni.branchflow) as `habibmokni.branchflow`. Its publisher is `habibmokni`. Keep that identity stable so existing users receive updates.

This guide describes maintainer actions. Building a package or pushing source code does not publish an extension update automatically.

## Prepare a release

1. Test the changes locally and review the README, [MIT license](../LICENSE), icon and compatibility claims. Update the version in `package.json` and the lockfile for each new Marketplace release; do not reuse an already published version.
2. Run `npm ci`, `npm run lint`, `npm run format:check`, `npm run coverage` and `npm run package`. Inspect the package contents and install the generated VSIX in a disposable test workspace.
3. The manifest icon is `media/icon.png`, a 256 × 256 export of the selected logo. Keep it between 128 and 1024 pixels on each side. The regression test checks the actual referenced PNG.
4. Commit/push the tested source, documentation and assets. Tag the exact tested commit when creating a release. Keep version numbers aligned with the package you upload.

## Update the VS Code Marketplace

Sign in at [Marketplace publisher management](https://marketplace.visualstudio.com/manage), select the existing BranchFlow extension under `habibmokni`, choose its update/upload action and upload the new VSIX. Do not create a second listing for a normal update. Users receive registry updates according to their editor settings after the new version is available.

Keep the GitHub repository public so repository links and relative README links/images resolve for Marketplace visitors. A newer GitHub README is not automatically copied into the existing Marketplace listing; include it in the next uploaded package.

Manual VSIX upload avoids setting up command-line publishing credentials. For CI publishing, follow Microsoft's current Microsoft Entra ID guidance rather than introducing long-lived/global PAT-based publishing. Never commit tokens to repository files.

See [Microsoft's publishing guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension). Registry access and policies differ between VS Code forks; verify each editor rather than assuming Marketplace availability.

## Keep publisher access independent of an employer

Use a Microsoft account you personally control for publisher ownership. While you still have access to the existing account:

1. Sign in to Marketplace with the personal account in a separate browser profile or private window, then copy its Marketplace user ID from the account menu.
2. Sign in with the current publisher owner, select the existing `habibmokni` publisher, open **Members → Add**, and add the personal account's user ID with the **Owner** role.
3. Sign back in with the personal account and verify that it can manage the existing publisher, extension and membership. Keep the publisher/extension IDs unchanged so the listing and update channel remain the same.
4. Review publisher contact details, account recovery methods and any publishing credentials tied to the work account. Only remove the old membership after the personal account's Owner access has been verified.

A personal Microsoft account using a work email as a sign-in alias can generally add a personal alias and make it primary. A company-managed work/school Microsoft Entra account cannot simply be converted into a personal Microsoft account; add a separate personal owner instead. Updating a contact email alone does not transfer publisher permissions.

See [publisher membership and roles](https://learn.microsoft.com/en-us/visualstudio/extensibility/walkthrough-publishing-a-visual-studio-extension?view=visualstudio#add-additional-users-to-manage-your-publisher-account) and [Microsoft personal/work account differences](https://support.microsoft.com/en-us/accounts-billing/manage/combining-microsoft-accounts). Complete account and access changes yourself; repository changes do not perform them.

## GitHub Releases: direct downloads

1. Open [BranchFlow Releases](https://github.com/habibmokni/BranchFlow/releases), select **Draft a new release**, and choose a tag matching the version and commit you tested. For the existing 0.2.0 package, the corresponding tag would be `v0.2.0`.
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
