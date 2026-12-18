# Contributing to BranchFlow

Thanks for helping improve BranchFlow. Keep changes focused on fast, reliable Git branch management through native editor UI.

## Bugs and feature requests

Open a [GitHub issue](https://github.com/habibmokni/BranchFlow/issues) for bugs or suggestions. For bugs, include the editor and extension versions, operating system, Git version, reproduction steps and expected/actual behavior. A small disposable repository that reproduces a Git issue is especially useful.

Redact repository paths, remote URLs, credentials and private code from logs or screenshots. Report vulnerabilities through the private process in [SECURITY.md](SECURITY.md), rather than posting exploit details in a public issue.

For a substantial feature or redesign, discuss the intended behavior in an issue before implementing it. Prefer native Quick Pick/Quick Input APIs; avoid adding dashboards, graphs or webviews to the core workflow.

## Local setup

Requires Git 2.23+, npm and Node.js 24.24.0 or a newer supported LTS release. With nvm, run `nvm install` and `nvm use` to select the Node 24 line from `.nvmrc`.

```sh
npm ci
npm run build
npm test
npm run coverage
npm run lint
npm run format:check
npm run package
```

`npm run format` formats source, tests and project documentation. For tooling constraints, dependency overrides and architecture, see [development notes](docs/DEVELOPMENT.md).

## Making a change

Use a personal or GitHub noreply commit email if you do not want your employer address in the public Git history. Configure it for this checkout with `git config --local user.email "YOUR_GITHUB_NOREPLY_ADDRESS"`; find the exact address in your GitHub email settings.

Create a branch in your fork, make the smallest coherent change and add tests for behavior you change. Use TypeScript's types to represent valid states; avoid new abstractions unless they remove complexity. Keep menu composition separate from Git operations.

Git safety matters: verify repository selection and merge/rebase direction, handle detached HEAD and missing upstream, and never silently discard changes. Tests that mutate Git history must use temporary repositories, not the contributor's checkout. Preserve confirmations for destructive or history-rewriting operations.

The automated UI tests mock VS Code, so they do not prove native rendering or keyboard interaction. For UI changes, press F5 in VS Code and test with a disposable repository. Check search, Back navigation, favorites, primary/recent sections, cancellation, multi-repository selection and relevant error states. For Git changes, check dirty-tree protection, remote/local handling and operation direction. State which editors you actually tested.

## Pull requests

Explain the user-visible problem and resulting behavior, link the relevant issue, and describe validation plus any known limitations. Include screenshots for visual changes when useful. Keep unrelated refactors and generated build output out of the PR. Do not include credentials, `.env` files, local paths or VSIX binaries.

CI checks formatting, lint, dependency advisories, tests, coverage generation and packaging. Maintainers review changes before merging; submitting a pull request does not grant direct push access. Be respectful and constructive when giving or receiving feedback.

## License

By submitting a contribution, you agree to license it under the project's [MIT license](LICENSE). Only contribute material you have the right to share. Preserve existing copyright and license notices, and disclose any third-party code or assets you introduce.
