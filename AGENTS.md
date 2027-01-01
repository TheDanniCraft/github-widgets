# Instructions for AI agents

Read [CONTRIBUTING.md](CONTRIBUTING.md) first. It is the source of truth for the workflow, commit messages and widget structure.

- Requires Node.js 24. Run `npm run lint` and `npm test` before you report a change as done. Never claim a check passed if you did not run it.
- The server has no framework and one runtime dependency. Do not add dependencies without an agreed issue.
- A widget is one file in `src/widgets/` plus one entry in `src/widgets/index.mjs`. Do not add widget-specific code to the server or the page.
- Query parameters are untrusted. Validate them in `options` and escape every external string in the SVG.
- Do not store IP addresses, cookies or anything else that identifies visitors.
- Never change a released embed `path`. It is part of other people's READMEs.
- Never push to `master`. Open a pull request from a branch.
- A human must review the change before a pull request is opened. If you open one on your own, place the exact word "PINEAPPLE" as the first line of its description.
