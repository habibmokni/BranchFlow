# Security policy

## Reporting a vulnerability

Please do not publish exploit details, credentials or private repository contents in an issue or pull request.

When GitHub private vulnerability reporting is enabled, use [Report a vulnerability](https://github.com/habibmokni/BranchFlow/security/advisories/new). If that option is unavailable, open a public issue saying only that you need a private security contact, without disclosing the vulnerability. Wait for a private channel before sharing sensitive details.

A useful private report includes the affected extension/editor versions, operating system, minimal reproduction steps, expected and actual behavior, potential impact and any proposed fix. Use a disposable repository for reproductions. Check the latest published release where practical, but do not delay reporting an issue because you cannot reproduce it on every editor.

No response-time or fix-time guarantee is offered. Coordinate public disclosure with the maintainer so a fix can be investigated and released.

## Relevant boundaries

BranchFlow invokes Git on the workspace host and may contact remotes during fetch, pull and push. Authentication is delegated to Git's configured credential helper or SSH agent. Workspace trust, repository selection, argument handling, merge/rebase direction and protection of uncommitted changes are important security and data-safety boundaries.

Git configuration and hooks remain part of the host environment; BranchFlow does not sandbox Git. Avoid using the extension to run operations in repositories whose configuration or hooks you do not trust.
