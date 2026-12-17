# Publishing BranchFlow

No separate application server is needed. Start with a GitHub Release for direct downloads, then publish to editor registries for discovery and automatic updates. These instructions prepare publication; nothing has been published automatically.

## GitHub Releases: direct downloads

1. Test the extension locally and commit/push the source, including `media/branchflow-logo-v3.png`.
2. Run `npm ci`, `npm run lint`, `npm run format:check`, `npm run coverage`, and `npm run package`. This version produces `branchflow-0.2.0.vsix`.
3. Open [BranchFlow Releases](https://github.com/habibmokni/BranchFlow/releases), select **Draft a new release**, and create tag `v0.2.0` from the commit you tested. Use the same version as `package.json`.
4. Add release notes and drag `branchflow-0.2.0.vsix` into the release assets. Save a draft for review, then publish when ready. The source-code ZIP automatically added by GitHub is not an installable extension; attach the VSIX explicitly.
5. Share the published release URL. For anonymous public downloads, the repository must be public; private releases require repository access.

People download the VSIX, open the editor's Command Palette, run **Extensions: Install from VSIX…**, and select it. GitHub-hosted VSIX downloads alone do not provide an editor update channel; users need to download later releases manually. VS Code supports automatic updates when a matching extension is published to its configured registry.

See [GitHub's release documentation](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases).

## VS Code Marketplace: discovery and updates

1. Sign in at [Marketplace publisher management](https://marketplace.visualstudio.com/manage) and create a publisher. The manifest currently uses `habibmokni`; verify that you own/can register that exact publisher ID. If you choose another ID, update `package.json` and rebuild before publishing. The resulting extension identity is `<publisher>.branchflow`.
2. Review the README, logo, MIT license, repository visibility and compatibility claims. Push the logo and documentation so relative README links/images resolve publicly. Name/identifier availability has not been verified.
3. Run `npm run package` and use the Marketplace management UI to upload the generated VSIX as a new VS Code extension. Subsequent versions can be uploaded from the same management page. Each published update needs a new package version.
4. After the listing is available, people can find BranchFlow in the VS Code Extensions view and receive registry updates according to their editor settings.

Manual VSIX upload avoids setting up command-line publishing credentials for the first release. For later CI publishing, follow Microsoft's current Microsoft Entra ID guidance; the current documentation recommends that over long-lived/global PAT-based publishing. Do not copy tokens into repository files.

See [Microsoft's publishing guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension). Registry access and policies differ between VS Code forks; verify each editor rather than assuming Marketplace availability.

## Open VSX: other compatible registries

For editors configured to use [Open VSX](https://open-vsx.org), follow its [publishing guide](https://github.com/eclipse-openvsx/openvsx/wiki/Publishing-Extensions): create an Eclipse account, review/sign the Publisher Agreement yourself, create an access token, create the namespace matching the manifest publisher, then publish the same tested VSIX with the `ovsx` CLI. The guide documents the commands and namespace ownership process.

VS Code Marketplace and Open VSX are separate registries. Publishing to one does not automatically publish to the other. Direct VSIX downloads remain the fallback for compatible editors whose registry does not contain BranchFlow.
