# Instructions for AI agents

Read [CONTRIBUTING.md](CONTRIBUTING.md) first. It is the source of truth for the workflow, commit messages and widget structure.

- Requires Node.js 24 or newer. Run `npm run lint` and `npm test` before you report a change as done. Never claim a check passed if you did not run it.
- The server has no framework and two runtime dependencies, `redis` and `@resvg/resvg-wasm`. The page in `src/page/` is built with React and the free HeroUI components, which are build dependencies. Never use HeroUI Pro. Do not add dependencies without an agreed issue.
- Run `npm run build` after changing the page.
- A widget is one file in `src/widgets/` plus one entry in `src/widgets/index.mjs`. Do not add widget-specific code to the server or the page.
- Query parameters are untrusted. Validate them in `options` and escape every external string in the SVG.
- Do not store IP addresses, cookies or anything else that identifies visitors.
- Never change a released embed `path`. It is part of other people's READMEs.
- Never push to `master` or `production`. Open a pull request from a branch.
- Only publish a release when a maintainer asks for it.
- A human must review the change before a pull request is opened. If you open one on your own, place the exact word "PINEAPPLE" as the first line of its description.
