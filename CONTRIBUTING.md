# Contributing

Thank you for helping! Bug reports, ideas, widgets, themes and documentation are all welcome. Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

- [Questions, bugs and ideas](#questions-bugs-and-ideas)
- [Set up the project](#set-up-the-project)
- [Open a pull request](#open-a-pull-request)
- [Commit messages and titles](#commit-messages-and-titles)
- [Use of AI](#use-of-ai)
- [Add a widget](#add-a-widget)
- [Add a theme](#add-a-theme)
- [Releases](#releases)

## Questions, bugs and ideas

- **Questions** belong in the [discussions](https://github.com/TheDanniCraft/widgetbee/discussions), see [SUPPORT.md](SUPPORT.md).
- **Bugs and ideas** belong in an [issue](https://github.com/TheDanniCraft/widgetbee/issues/new/choose). Search first, and add a reaction instead of a "+1" comment.
- **Security problems** are reported privately, see [SECURITY.md](SECURITY.md).

## Set up the project

You need Node.js 24 or newer.

```sh
git clone https://github.com/YOUR-USERNAME/widgetbee.git
cd widgetbee
npm ci
npm run build
npm run dev
```

Open http://localhost:3000. The server restarts when you change a file. Counts are stored in `data/counters.sqlite`, so you do not need Redis.

To work on the page itself, keep the server running and start `npm run dev:page` in a second terminal. It shows your changes in `src/page/` without a new build. The page uses the free [HeroUI](https://heroui.com) components. Do not use HeroUI Pro: everyone has to be able to build the project without a paid license.

| Command            | Purpose                                                 |
| ------------------ | ------------------------------------------------------- |
| `npm run dev`      | Start the server and restart on changes                 |
| `npm run dev:page` | Start the page with live changes                        |
| `npm run build`    | Build the page into `dist/`                             |
| `npm test`         | Run the tests, without the Redis test                   |
| `npm run lint`     | Check code and formatting                               |
| `npm run format`   | Fix the formatting                                      |
| `npm run docs`     | Regenerate the images and the widget list in the README |

The Redis test needs Docker:

```sh
docker compose -f compose.test.yaml -p widgetbee-test up --build --abort-on-container-exit --exit-code-from tests
docker compose -f compose.test.yaml -p widgetbee-test down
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

`npm ci` sets up Git hooks for this: your commit message is checked when you commit, and `npm run lint` runs when you push. The same checks run on the pull request.

## Use of AI

AI tools are welcome as help, not as a replacement for understanding.

**Fine:** you reviewed every line, can explain it, tested the result yourself and disclosed the use in the pull request template.

**Not fine:** unreviewed or generic output, invented test results, mass submissions, or code whose license you did not check.

You are responsible for everything you submit. Pull requests that an AI tool opened without human review may be closed, and repeated ones lead to a block.

## Add a widget

1. Create `src/widgets/your-widget.mjs` with a default export as shown below.
2. Add it to the `widgets` list in `src/widgets/index.mjs`.
3. Add a test in `test/`.

That is all. The page, the sitemap and the README take everything else from the definition. The README updates itself when you commit, and a workflow does it if that did not happen. After a commit of this workflow, a maintainer has to approve the checks once in the pull request. Do not edit the parts between `<!-- widgets:start -->` and `<!-- widgets:end -->`, or the same for `options`, by hand.

The embed URL, the preview and the settings on the page come from this definition.

```js
export default {
  id: 'greeting', // Used for /preview/greeting.svg
  path: 'hello', // Embed URL: /hello/:name. Never change it after a release.
  name: 'Greeting',
  category: 'Profile', // Filter on the page. Use an existing one if it fits.
  description: 'One sentence about what it shows.',
  note: 'Optional. What people should know about the numbers.',
  // Optional. What the address names: 'user' (default), 'repository' for /hello/OWNER/REPOSITORY,
  // 'any' if both work, or 'none' if everything comes from the settings, as in /hello?tone=loud.
  subject: 'user',
  width: 210,
  height: 40,

  // Optional. Each setting becomes a select field and a query parameter.
  // The default stays out of the URL, so never change it after a release. It is the first choice, or the one
  // in standard: 'nice'. Sort choices the way people expect, for example small, medium, large.
  // help: 'One more sentence' explains it in the README, where the label is not enough.
  // A setting or choice with uselessIf: { layout: 'compact' } disappears where it would change nothing.
  // Themes, colors, the card and CSS are there for every widget, do not add them here.
  settings: [
    {
      name: 'tone',
      label: 'Tone',
      choices: [
        { value: 'nice', label: 'Nice' },
        { value: 'loud', label: 'Loud' },
      ],
    },
  ],

  // keepsOne: true on switches keeps the last one of them on.
  // Other types: 'text' with a placeholder and a maxLength, and visibility() from src/svg.mjs for a switch.
  // isRequired: true asks for a text before people copy the code, isLink: true links the widget to it.
  // 'icon' and 'icons' search the logos of Simple Icons. staysInCode: true is for what only the code needs, like a link.
  // section: 'A title' puts rarely needed settings behind a button with that title.

  // Turns your query parameters into safe values. They come from the public URL, so validate them.
  options: (params) => ({ tone: params.get('tone') === 'loud' ? 'loud' : 'nice' }),

  // Optional. Class names in the SVG that people can style with their own CSS.
  // Never rename them after a release.
  classes: ['message'],

  // Loads the data. views(key) counts one view on embeds and only reads on previews.
  // Prefix the key so widgets do not share counters.
  load: ({ name, views }) => views(`greeting:${name.toLowerCase()}`),

  // For data from GitHub, set needsGithub: true and call github(query, variables, pick) here. It uses the
  // GraphQL API and keeps the result of pick for a while. The widget is hidden without a GITHUB_TOKEN.
  // github.read(paths, pick) does the same with the REST API, and github.avatars(people) gets profile pictures. Never show anything about private repositories.
  // feeds(address) reads a blog, feeds.icon(address) a small picture and feeds.json(address) some JSON. Do not open addresses from a URL in any other way, src/feeds.mjs keeps
  // them away from private networks.

  // Optional. Example data for the page, in the same format as load returns it. Both also get the options.
  // Return undefined to show the real data instead.
  sample: () => ({ total: 128 }),

  // Optional. Where a click on the widget leads, if that is not the profile: link: 'https://github.com/sponsors/{name}'

  // Optional. Looks at what people entered and returns { message, isProblem, choices: { setting: [{ value, label,
  // sample }] } } for the page. Settings of the type 'found' offer these choices: inspect: ({ options, feeds }) => …

  // Optional, if a setting or the data changes the size: size: (options, data) => ({ width, height }).

  // Returns the SVG. src/svg.mjs has helpers for it. Escape any text that does not come from your own code.
  // text and accent are the colors to use. Set them as attributes, so that CSS can override them.
  render: ({ total }, { name, tone, text }) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="210" height="40"><text class="message" y="24" fill="${text}">${tone === 'loud' ? 'HI' : 'Hi'} from ${name}, ${total} times</text></svg>`,
};
```

With a `sample`, the widget is also in the pictures that the server draws: `/banner.svg`, `/banner.png`, `/showcase.png` and the link previews. There is nothing to update by hand.

`name` contains only letters, numbers, `_` and `-`, so it is safe to use in the SVG. Keep the background transparent, people can add a card themselves, and remember that GitHub loads the SVG as an image: scripts, external fonts and external images do not work.

`src/people.mjs` draws profile pictures, and `src/recent-commits.mjs` reads the public commits of the last year. Use them instead of writing your own.

## Add a service to the README repair

The [README repair](https://widgetbee.dev/repair) replaces the pictures of services that are gone. Add the service to `services` in `src/page/repair.mjs`: its `hosts`, and `read`, which turns an address into the `widget` with its `name` and `values`. Set `isGone: true` only if you checked that it does not answer any more. Add an address to `test/repair.test.mjs`.

## Add a README template

Build it in the [README creator](https://widgetbee.dev/readme), open Templates and choose "Suggest mine as a template". GitHub opens with the file filled in. Give it a short `title`, check `by` and name the file `kind-your-title.json`, for example `profile-minimal.json`. You can also write the file in `templates/` yourself.

- Less is more. A header, one or two widgets and some space are enough.
- Leave gaps. A part with a `hint` and an empty `text` shows people what fits there, and it never gets into their code.
- Write `YOUR-NAME`, `OWNER/REPOSITORY` and `PROJECT-NAME` where everybody's own name belongs.
- No own pictures, logos or links that advertise something.

`npm test` checks every template.

## Add a theme

Add the palette to `originalThemes` in `src/themes.mjs`, or to `src/community-themes.mjs` if it is adapted from GitHub Readme Stats. Add its original `background` too. The page puts it into the code where the theme is hard to read without it.

## Releases

Merged changes go live with the next release, not right away. Maintainers publish one on GitHub with a new tag on `master`:

- `v1.2.4` for fixes, `v1.3.0` for new widgets, themes and settings.
- `v2.0.0` only if people have to change something, for example their own instance. Embed URLs never break.
- `v1.3.0-beta.1`, marked as a pre-release, for a test. It gets a Docker image but does not go live.

The [release workflow](.github/workflows/release.yml) tests and publishes the Docker image and then moves the `production` branch to the release, which puts it on [widgetbee.dev](https://widgetbee.dev). Never push to `production` yourself. To go back to an older version, run the workflow on its tag:

```sh
gh workflow run release.yml --ref v1.2.3
```
