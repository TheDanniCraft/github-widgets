# Contributing

Thank you for helping! Bug reports, ideas, widgets, themes and documentation are all welcome. Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

- [Questions, bugs and ideas](#questions-bugs-and-ideas)
- [Set up the project](#set-up-the-project)
- [Open a pull request](#open-a-pull-request)
- [Commit messages and titles](#commit-messages-and-titles)
- [Use of AI](#use-of-ai)
- [Add a widget](#add-a-widget)
- [Add a theme](#add-a-theme)

## Questions, bugs and ideas

- **Questions** belong in the [discussions](https://github.com/TheDanniCraft/github-widgets/discussions), see [SUPPORT.md](SUPPORT.md).
- **Bugs and ideas** belong in an [issue](https://github.com/TheDanniCraft/github-widgets/issues/new/choose). Search first, and add a reaction instead of a "+1" comment.
- **Security problems** are reported privately, see [SECURITY.md](SECURITY.md).

## Set up the project

You need Node.js 24 or newer.

```sh
git clone https://github.com/YOUR-USERNAME/github-widgets.git
cd github-widgets
npm ci
npm run dev
```

Open http://localhost:3000. The server restarts when you change a file. Counts are stored in `data/counters.sqlite`, so you do not need Redis.

| Command          | Purpose                                 |
| ---------------- | --------------------------------------- |
| `npm run dev`    | Start the server and restart on changes |
| `npm test`       | Run the tests, without the Redis test   |
| `npm run lint`   | Check code and formatting               |
| `npm run format` | Fix the formatting                      |
| `npm run docs`   | Regenerate the images in the README     |

The Redis test needs Docker:

```sh
docker compose -f compose.test.yaml -p github-widgets-test up --build --abort-on-container-exit --exit-code-from tests
docker compose -f compose.test.yaml -p github-widgets-test down
```

## Open a pull request

`master` is protected. Every change goes through a pull request.

1. Open or find an issue. For anything larger than a small fix, wait for agreement before you build it. This saves you from work that does not fit.
2. Fork the repository and create a branch from `master`, for example `feat/streak-widget` or `fix/long-names`.
3. Keep the change focused. One pull request solves one problem.
4. Add tests for changed behavior and update the documentation.
5. Run `npm run lint` and `npm test`.
6. Open the pull request, fill in the whole template and link the issue with `Fixes #123`. Keep "Allow edits by maintainers" enabled.

The checks for linting, tests, the Docker image and the title have to pass, and a maintainer reviews the change. An automated quality check closes pull requests that fail several rules at once, for example an empty template, no linked issue and no conventional title. If it got yours wrong, leave a comment.

Your contribution is published under the [MIT license](LICENSE). Only submit work you are allowed to share, and name the source of adapted palettes or code in [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).

## Commit messages and titles

Use [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): subject`. The scope is optional, and the subject is a short imperative without a final period. Pull requests are squashed, so the title becomes the commit message.

```text
feat: add streak widget
fix(themes): correct nord text color
docs: explain reverse proxy setup
```

Types: `feat`, `fix`, `docs`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`. Mark breaking changes with `!`, for example `feat!: rename embed path`.

## Use of AI

AI tools are welcome as help, not as a replacement for understanding.

**Fine:** you reviewed every line, can explain it, tested the result yourself and disclosed the use in the pull request template.

**Not fine:** unreviewed or generic output, invented test results, mass submissions, or code whose license you did not check.

You are responsible for everything you submit. Pull requests that an AI tool opened without human review are closed automatically, and repeated ones lead to a block.

## Add a widget

1. Create `src/widgets/your-widget.mjs` with a default export as shown below.
2. Add it to the `widgets` list in `src/widgets/index.mjs`.
3. Add a test in `test/`.

The embed URL, the preview, the gallery tile and the configuration page come from this definition.

```js
import { themes, themeOptions } from '../themes.mjs';

export default {
  id: 'greeting', // Used for /preview/greeting.svg
  path: 'hello', // Embed URL: /hello/:name. Never change it after a release.
  name: 'Greeting',
  category: 'Profile',
  description: 'Shown on the gallery tile.',
  caption: 'Small text below the icon.',
  icon: '<svg viewBox="0 0 48 32" fill="none">...</svg>',
  keywords: 'extra words for the gallery search',
  intro: 'Shown above the settings.',
  note: 'Shown below the embed code.',
  width: 210,
  height: 40,

  // Each setting becomes a select field and a query parameter.
  // choices is a list of {value, label}, or 'themes' for the shared themes.
  settings: [{ name: 'theme', label: 'Theme', choices: 'themes' }],

  // Turns query parameters into safe values. They come from the public URL, so validate them.
  options: themeOptions,

  // Loads the data. views(key) counts one view on embeds and only reads on previews.
  // Prefix the key so widgets do not share counters.
  load: ({ name, views }) => views(`greeting:${name.toLowerCase()}`),

  // Returns the SVG. Escape any text that does not come from your own code.
  render: ({ total }, { name, theme }) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="210" height="40"><text y="24" fill="${themes[theme].text}">Hi from ${name}, ${total} times</text></svg>`,
};
```

`name` contains only letters, numbers, `_` and `-`, so it is safe to use in the SVG. Keep backgrounds transparent, and remember that GitHub loads the SVG as an image: scripts, external fonts and external images do not work.

## Add a theme

Add the palette to `originalThemes` in `src/themes.mjs`, or to `src/community-themes.mjs` if it is adapted from GitHub Readme Stats. Check the text on a light and on a dark background and say in the pull request which one it is made for.
