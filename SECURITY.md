# Security Policy

## Supported versions

Only the latest commit on `master` and the hosted instance receive security fixes. If you host the app yourself, keep it up to date.

## Report a vulnerability

**Do not open a public issue.** Report it through [GitHub Security Advisories](https://github.com/TheDanniCraft/github-widgets/security/advisories/new) or by email to [mail@thedannicraft.de](mailto:mail@thedannicraft.de).

Please include:

- the steps to reproduce it,
- the possible impact,
- the affected commit or URL,
- a suggested fix, if you have one.

We answer as soon as we can, usually within a few days, and credit you in the advisory if you want. Please give us time to release a fix before you publish details, and do not test against the hosted instance in a way that disrupts it or fills its database.

## Known limits that are not vulnerabilities

- Anyone can raise a counter or request a counter for any name. Counts are estimates, not verified traffic.
- Redis has no password in the provided Compose files. It is only reachable on the internal network.

## Use of AI in reports

AI tools may help you, but reproduce every finding yourself before you report it. Unverified or mass-generated reports are closed, and repeated ones lead to a block.
