<p align="center">
  <a href="https://donate.thedannicraft.de/top/widgetbee/visit"><img src="https://donate.thedannicraft.de/readme/top.svg?project=widgetbee" alt="Sponsor of the month"></a>
</p>

<div align="center">

<a href="https://widgetbee.dev"><img src="docs/banner.png" alt="Widgetbee: Widgets for your README" width="100%"></a>

[![Live instance](https://img.shields.io/website?url=https%3A%2F%2Fwidgetbee.dev%2Fhealthz&label=live%20instance&style=flat-square&labelColor=241a02&color=ffc21a)](https://status.widgetbee.dev)
[![CI](https://img.shields.io/github/actions/workflow/status/TheDanniCraft/widgetbee/ci.yml?branch=master&label=CI&style=flat-square&labelColor=241a02&color=ffc21a)](https://github.com/TheDanniCraft/widgetbee/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/TheDanniCraft/widgetbee?style=flat-square&labelColor=241a02&color=ffc21a)](https://github.com/TheDanniCraft/widgetbee/releases)
[![MIT license](https://img.shields.io/github/license/TheDanniCraft/widgetbee?style=flat-square&labelColor=241a02&color=ffc21a)](LICENSE)
[![Stars](https://img.shields.io/github/stars/TheDanniCraft/widgetbee?style=flat-square&labelColor=241a02&color=ffc21a)](https://github.com/TheDanniCraft/widgetbee/stargazers)

**[Create your widget](https://widgetbee.dev)** · [Widgets](#widgets) · [Themes](#themes) · [Options](#options) · [Self-hosting](#self-hosting) · [Contributing](#contributing)

<a href="https://donate.thedannicraft.de/?project=widgetbee"><img src="https://img.shields.io/badge/Support_Widgetbee-ffc21a?style=for-the-badge&amp;logo=githubsponsors&amp;logoColor=241a02" alt="Support Widgetbee"></a>

</div>

Eight SVG widgets for your GitHub profile or project, all with the same themes. Free, open source and without tracking the people who read your README. Use the free hosted version or run your own.

This one is live and counts views of this README:

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/stats/widgetbee?theme=catppuccin-mocha">
    <img src="https://widgetbee.dev/stats/widgetbee?theme=catppuccin-latte" alt="Live view counter of this README" width="210" height="144">
  </picture>
</p>

## Get your widget

1. Open **[widgetbee.dev](https://widgetbee.dev)** and pick a widget.
2. Enter your username, repository or blog and choose a theme for light mode and one for dark mode.
3. Copy the code into your README.

Or write it yourself and replace `YOUR-USERNAME`:

```md
![Profile views](https://widgetbee.dev/stats/YOUR-USERNAME?theme=radical)
```

<details>
<summary><b>Match the reader's light or dark mode</b></summary>

```html
<picture>
  <source
    media="(prefers-color-scheme: dark)"
    srcset="https://widgetbee.dev/stats/YOUR-USERNAME?theme=dracula"
  />
  <img src="https://widgetbee.dev/stats/YOUR-USERNAME?theme=catppuccin-latte" alt="Profile views" />
</picture>
```

</details>

![The Widgetbee page with the settings of a repository card, a README preview and the code](docs/page.jpg)

## Widgets

### Repository card

A banner for the top of your README: commits of the last year, newest release, stars and more. Also as a small card. `/repo/OWNER/REPOSITORY`

<picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/repository-card.svg?username=octocat/hello-world&amp;sample=true&amp;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/repository-card.svg?username=octocat/hello-world&amp;sample=true&amp;theme=catppuccin-latte" alt="Repository card with example numbers" width="560"></picture>

### Profile views

Views of the last seven days, the weekly sum and the all-time total. `/stats/YOUR-USERNAME`

<picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/profile-views.svg?username=octocat&amp;sample=true&amp;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/profile-views.svg?username=octocat&amp;sample=true&amp;theme=catppuccin-latte" alt="Profile views with example numbers" width="210"></picture>

### GitHub stats

Stars, commits, pull requests and more, for a person or an organization. `/github-stats/NAME`

<picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/github-stats.svg?username=octocat&amp;sample=true&amp;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/github-stats.svg?username=octocat&amp;sample=true&amp;theme=catppuccin-latte" alt="GitHub stats with example numbers" width="400"></picture>

### Contributions

Your contributions as a calendar, dots, one bar per week or as numbers. `/contributions/YOUR-USERNAME`

<picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/contributions.svg?username=octocat&amp;sample=true&amp;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/contributions.svg?username=octocat&amp;sample=true&amp;theme=catppuccin-latte" alt="Contributions with example numbers" width="560"></picture>

### Languages

The languages in your repositories as one bar, a ring, one bar each or compact. `/languages/YOUR-USERNAME`

<picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/languages.svg?username=octocat&amp;sample=true&amp;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/languages.svg?username=octocat&amp;sample=true&amp;theme=catppuccin-latte" alt="Languages with example numbers" width="400"></picture>

### Star history

How the stars of a public repository grew, as a curve or new stars as bars. `/star-history/OWNER/REPOSITORY`

<picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/star-history.svg?username=octocat/hello-world&amp;sample=true&amp;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/star-history.svg?username=octocat/hello-world&amp;sample=true&amp;theme=catppuccin-latte" alt="Star history with example numbers" width="400"></picture>

### Blog posts

The newest posts of your blog with pictures, as a list or only the newest one. `/blog-posts?blog=YOUR-BLOG`

<picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/blog-posts.svg?sample=true&amp;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/blog-posts.svg?sample=true&amp;theme=catppuccin-latte" alt="Blog posts with examples" width="400"></picture>

### Typing text

Your own lines, typed one after the other. `/typing?lines=ONE;TWO`

<picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/typing-text.svg?sample=true&amp;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/typing-text.svg?sample=true&amp;theme=catppuccin-latte" alt="Typing text with example lines" width="400"></picture>

The pictures show example numbers.

## Themes

![Twelve themes, six for light mode and six for dark mode](docs/themes.svg)

Every theme works with every widget. Backgrounds are transparent unless you set one. Where a theme is hard to read on a light or dark README, [widgetbee.dev](https://widgetbee.dev) adds its own background to the code.

<details>
<summary><b>All themes</b></summary>

![All themes with their IDs, sorted by light and dark mode](docs/themes-all.svg)

They are also available as [JSON](https://widgetbee.dev/api/themes).

</details>

## Options

Every widget has these. You can also click them together on the [page](https://widgetbee.dev).

| Parameter    | Description                                                                  |
| ------------ | ---------------------------------------------------------------------------- |
| `theme`      | Theme ID, for example `dracula`, `nord` or `tokyonight`. Default: `classic`. |
| `accent`     | Accent color, for example of the bars.                                       |
| `text`       | Text color.                                                                  |
| `background` | Puts the widget on a card with this color.                                   |
| `border`     | Border color of the card.                                                    |
| `radius`     | Corners of the card in pixels, 0 to 80. Default: `12`.                       |
| `rotate`     | Tilt in degrees, -10 to 10.                                                  |
| `css`        | Your own CSS, URL-encoded, up to 2,000 characters.                           |

Colors are six hex digits without `#`, for example `accent=ff79c6`. Invalid values are ignored.

Some widgets have more. Open one to see its options and its classes for `css`:

<details>
<summary><b>Repository card</b></summary>

| Parameter                                                                                      | Values                                                                                              |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `layout`                                                                                       | `banner` (default) for the top of a README, `card`, `compact`. `compact` shows up to three numbers. |
| `activity`, `release`, `owner`, `description`, `language`, `stars`, `forks`, `issues`, `pulls` | `hide` removes that part                                                                            |

Classes: `.name`, `.owner`, `.archived`, `.description`, `.release`, `.activity`, `.bar`, `.commits`, `.icon`, `.dot`, `.fact`, and one for each part, for example `.stars`

</details>

<details>
<summary><b>Profile views</b></summary>

No further options.

Classes: `.name`, `.heading`, `.count`, `.bar`, `.day`, `.total`

</details>

<details>
<summary><b>GitHub stats</b></summary>

| Parameter                                                   | Values                                                                                                   |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `layout`                                                    | `grid` (default), `list`, `row`                                                                          |
| `stars`, `commits`, `pulls`, `issues`, `repos`, `followers` | `hide` removes that number. For organizations, `commits` stands for forks and `followers` for languages. |

Classes: `.entry`, `.icon`, `.value`, `.label`, and one for each number, for example `.stars`

</details>

<details>
<summary><b>Contributions</b></summary>

| Parameter         | Values                                                                                                                                       |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `palette`         | Your own colors, for example `palette=ffcb2e,74ddd0,ff93c4`. They follow the languages, the weeks of the year, or few to many contributions. |
| `layout`          | `calendar` (default), `dots`, `weeks`, `numbers`                                                                                             |
| `months`, `total` | `hide` removes the month names or the total. `numbers` always has its total.                                                                 |

Classes: `.month`, `.cell`, `.level-0` to `.level-4`, `.bar`, `.total`, `.label`, `.streak`, `.longest`

</details>

<details>
<summary><b>Languages</b></summary>

| Parameter           | Values                                                                                                                                       |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `palette`           | Your own colors, for example `palette=ffcb2e,74ddd0,ff93c4`. They follow the languages, the weeks of the year, or few to many contributions. |
| `layout`            | `bar` (default), `compact`, `ring`, `bars`                                                                                                   |
| `count`             | How many languages to show, `1` to `6`. Default: `6`. `compact` shows up to three. The rest is listed as Other.                              |
| `legend`, `percent` | `hide` removes the legend or only the percentages                                                                                            |
| `colors`            | `theme` (default) for shades of the accent color, or `github` for the colors GitHub uses                                                     |
| `hide`              | Languages to leave out, for example `hide=HTML,CSS`. The percentages then count without them.                                                |

Classes: `.heading`, `.name`, `.segment`, `.segment-1` to `.segment-6`, `.segment-other`, `.track`, `.dot`, `.language`, `.percent`

</details>

<details>
<summary><b>Star history</b></summary>

| Parameter       | Values                                               |
| --------------- | ---------------------------------------------------- |
| `layout`        | `area` (default), `line`, `bars`                     |
| `range`         | `all` (default), `year`                              |
| `total`, `axes` | `hide` removes the total, or the scale and the dates |

Classes: `.total`, `.label`, `.area`, `.line`, `.bar`, `.grid`, `.scale`, `.date`

</details>

<details>
<summary><b>Blog posts</b></summary>

| Parameter                | Values                                                                                                                       |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `blog`                   | Address of your blog or its feed, for example `blog=blog.example.com`                                                        |
| `layout`                 | `cards` (default) with pictures, `list`, `featured` for only the newest post                                                 |
| `count`                  | How many posts to show, `1` to `5`. Default: `3`.                                                                            |
| `heading`, `dates`       | `hide` removes the name of the blog or the dates                                                                             |
| `title`, `image`, `date` | The field of the feed to use, for example `image=enclosure@url`. Found automatically, and the page lists what your feed has. |

Classes: `.heading`, `.post`, `.picture`, `.title`, `.date`, `.dot`

</details>

<details>
<summary><b>Typing text</b></summary>

| Parameter                | Values                                                                                               |
| ------------------------ | ---------------------------------------------------------------------------------------------------- |
| `lines`                  | Up to six lines with 60 letters each, separated by `;` and URL-encoded                               |
| `size`, `align`, `speed` | `small`, `medium` (default), `large`; `left` (default), `center`; `slow`, `normal` (default), `fast` |
| `color`                  | `text` (default) or `accent`                                                                         |
| `cursor`, `repeat`       | `hide` removes the cursor, or stops after the last line                                              |

Classes: `.line`, `.cursor`

</details>

### Your own CSS

Style the card as `.card` and the parts of a widget with the classes above. Every second bar in another color, for example: `.bar:nth-child(2n) { fill: #ff93c4 }`. `.card { stroke-width: 6 }` for example becomes `css=.card%7Bstroke-width%3A6%7D`. Fonts and images from other websites do not load in a README.

## What the numbers mean

- Profile views are image requests, including bots and refreshes. They are not unique visitors and not official GitHub traffic data.
- GitHub serves README images through its own proxy and cache, so some views never reach your instance.
- Counting starts with the first embed. Earlier profile visits cannot be recovered.
- Days are counted in UTC.
- The app stores only daily totals per name. No IP addresses, no cookies and nothing about the people who read your README. If you connect GitHub, it also stores your username and an encrypted access token until you disconnect.
- GitHub stats, contributions and languages come from the public GitHub API. They are kept in memory for a while before they update. If you connect GitHub, they update more often.
- Repository card and Star history only work for public repositories. Private ones look like unknown ones, even if you connect GitHub. Star history adds up the new stars per week that GitHub reports. GitHub does not say who gave them.
- Blog posts come from the RSS or Atom feed of the blog and are kept in memory for about 30 minutes. This works with Ghost, WordPress, Medium, DEV and every other blog with a feed. If the feed has no picture for a post, the one that the post shows when people share it is used.
- Names are not protected: anyone can request a counter and raise its count.

## Self-hosting

With Docker, counts are stored in a volume:

```sh
docker run -d --name widgetbee --restart unless-stopped \
  -p 127.0.0.1:3000:3000 -v widgetbee-data:/app/data \
  ghcr.io/thedannicraft/widgetbee:1
```

`1` gets all updates that keep your widgets working. You can also pin an exact version from the [releases](https://github.com/TheDanniCraft/widgetbee/releases).

With Docker Compose and Redis, for instances with many visitors:

```sh
git clone --branch production https://github.com/TheDanniCraft/widgetbee.git
cd widgetbee
docker compose up -d --build --wait
```

Or with Node.js 24 or newer:

```sh
npm ci
npm run build
npm start
```

Then open http://localhost:3000. GitHub has to reach your instance over HTTPS to show the widget, so put a reverse proxy in front of it. Redis has no password and no host port: keep it on the internal network.

**Coolify:** create an application from the `production` branch of this repository with the Docker Compose build pack. The branch always holds the latest release. Then set the compose file to `/compose.coolify.yaml` and assign your domain to the `app` service. Leave Redis without a domain.

<details>
<summary><b>Settings</b></summary>

| Variable                                                  | Default                             | Description                                                                                                                                                 |
| --------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APP_PORT`                                                | `3000`                              | Host port used by Docker Compose                                                                                                                            |
| `REDIS_URL`                                               | not set                             | Use Redis for storage. Docker Compose sets this for you.                                                                                                    |
| `DB_PATH`                                                 | `data/counters.sqlite`              | SQLite file, used when `REDIS_URL` is not set                                                                                                               |
| `HOST`                                                    | `127.0.0.1`                         | Listen address. The container uses `0.0.0.0`.                                                                                                               |
| `PORT`                                                    | `3000`                              | Listen port                                                                                                                                                 |
| `PUBLIC_URL`                                              | not set                             | Optional. The address of your instance, for example `https://widgets.example.com`. Turns on link previews with a picture, `/sitemap.xml` and `/robots.txt`. |
| `NEW_COUNTERS_PER_MINUTE`                                 | `0`, in `compose.coolify.yaml` `60` | Limit for new counters across all visitors. `0` means no limit. Existing counters always keep counting.                                                     |
| `GITHUB_TOKEN`                                            | not set                             | Turns on all widgets with data from GitHub. Use a classic token without any scope, it then only sees public data.                                           |
| `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_CLIENT_SECRET`        | not set                             | Optional, together with `GITHUB_TOKEN`. Lets people [connect their GitHub account](#data-from-github).                                                      |
| `GITHUB_APP_SLUG`                                         | not set                             | Optional. Lets connected people choose private repositories for Languages.                                                                                  |
| `STATUS_URL`, `IMPRINT_URL`, `PRIVACY_URL`                | not set                             | Optional links in the page footer                                                                                                                           |
| `OPERATOR_NAME`, `OPERATOR_ADDRESS`, `OPERATOR_EMAIL`     | not set                             | Optional. Together they turn on the pages [Imprint and Privacy](#imprint-and-privacy).                                                                      |
| `OPERATOR_PHONE`, `OPERATOR_VAT_ID`, `OPERATOR_PROVIDERS` | not set                             | Optional details for these pages                                                                                                                            |
| `UMAMI_URL`                                               | not set                             | Optional. Address of your own Umami for [statistics](#statistics).                                                                                          |
| `UMAMI_PAGE_ID`, `UMAMI_WIDGETS_ID`                       | not set                             | Website IDs in Umami for visits of the page and for the use of widgets. Each works on its own.                                                              |

</details>

Good to know:

- With Docker Compose, counts live in the `redis-data` volume. `docker compose down` keeps it, `docker compose down -v` deletes it. Back it up if the numbers matter to you.
- A crash can lose about the last second of counts.
- If Redis is unavailable, requests return 503 instead of a wrong count.
- SQLite counts are not migrated to Redis.
- Anyone who can reach your instance can create counters and inflate counts. On a public instance, set `NEW_COUNTERS_PER_MINUTE`. Limits per IP address do not work well, because GitHub loads all README images through its own proxy.

### Data from GitHub

GitHub stats, Contributions, Languages, Repository card and Star history need a `GITHUB_TOKEN`. All widgets share its limit of 5,000 requests per hour, so numbers are kept for a while. If the limit is used up, people see their last numbers, and new names get no widget until it is free again. For your own profile, the token is all you need.

On an instance for many people, you can also let them connect their own GitHub account. Their widgets then use their own limit and update more often. To offer this:

1. [Create a GitHub App](https://github.com/settings/apps/new) without a webhook. Allow it for any account. It needs no permissions, or only read access to the repository metadata if private repositories should count.
2. Set the callback URL to `https://your-domain/auth/github/callback`.
3. Create a client secret and set `GITHUB_APP_CLIENT_ID` and `GITHUB_APP_CLIENT_SECRET`.
4. For private repositories in Languages, also set the setup URL to `https://your-domain/auth/github/installed` and `GITHUB_APP_SLUG` to the name in the address of your app, `github.com/apps/NAME`. People can then add private repositories after they connect.

Private contributions do not need this. They count as soon as somebody turns on "Private contributions" on their GitHub profile.

Access tokens are stored encrypted with a key made from the client secret. If you change the secret, people have to connect again.

### Statistics

Both kinds are off until you set them up with your own [Umami](https://umami.is):

- `UMAMI_PAGE_ID` counts visits of the page, without cookies, and how often the code of a widget is copied.
- `UMAMI_WIDGETS_ID` counts which widgets are used and how often. The server reports each time GitHub loads a widget for a README. Umami gets a code that is calculated from the name, not the name itself. People who read a README are never reported.

Use two websites in Umami, so that the numbers do not mix. In the one for widgets, read it like this:

| In Umami | Means                                                   |
| -------- | ------------------------------------------------------- |
| Visitors | People and organizations whose widgets are in use       |
| Views    | How often GitHub loaded widgets                         |
| Pages    | The widgets, with their theme and layout in the address |

GitHub does not say in which README a widget is. A [code search](https://github.com/search?type=code&q=widgetbee.dev) finds the public ones.

### Imprint and privacy

Public instances often need both. Set `OPERATOR_NAME`, `OPERATOR_ADDRESS` and `OPERATOR_EMAIL`, and Widgetbee shows them at `/imprint` and `/privacy`. The privacy policy describes only what your instance does, for example Umami only if you use it. Separate the lines of the address with a semicolon, and also the companies in `OPERATOR_PROVIDERS`. Please check both pages before you publish them, this is not legal advice. To use your own pages instead, set `IMPRINT_URL` and `PRIVACY_URL`.

## Endpoints

| Endpoint                                                    | Counts a view | Returns                                            |
| ----------------------------------------------------------- | ------------- | -------------------------------------------------- |
| `GET /stats/:name`                                          | yes           | The widget as SVG                                  |
| `GET /preview/profile-views.svg?username=:name`             | no            | The widget as SVG                                  |
| `GET /preview/profile-views.svg?username=:name&sample=true` | no            | The widget with example numbers as SVG             |
| `GET /api/counters/:name`                                   | no            | Total, today and the last seven days as JSON       |
| `GET /api/widgets`                                          | no            | All widgets with their settings as JSON            |
| `GET /api/inspect/blog-posts?blog=:address`                 | no            | The blog system and the fields of its feed as JSON |
| `GET /api/themes`                                           | no            | All themes as JSON                                 |
| `GET /healthz`                                              | no            | Health status, including the database connection   |

Names are case-insensitive, 1 to 64 characters, and may contain letters, numbers, `_` and `-`. They must start with a letter or number. Widgets for a repository take `OWNER/REPOSITORY` instead, also as `username` of a preview. Widgets like Typing text need no name.

## Contributing

Ideas, widgets, themes and fixes are welcome. A new widget takes one file:

```sh
npm ci
npm run build
npm run dev
```

[CONTRIBUTING.md](CONTRIBUTING.md) explains the setup, the pull request rules and how to build a widget. Questions go to the [discussions](https://github.com/TheDanniCraft/widgetbee/discussions), security problems to [SECURITY.md](SECURITY.md).

| Path                | Purpose                                           |
| ------------------- | ------------------------------------------------- |
| `src/server.mjs`    | HTTP server and routes                            |
| `src/widgets/`      | One file per widget, plus the list of all widgets |
| `src/stores.mjs`    | SQLite and Redis storage                          |
| `src/themes.mjs`    | Theme palettes                                    |
| `src/style.mjs`     | Colors, card and CSS that every widget shares     |
| `src/settings.mjs`  | Rules for the settings on the page                |
| `src/usage.mjs`     | Optional statistics with Umami                    |
| `src/page/`         | The page, built with React and HeroUI             |
| `test/`             | Tests                                             |
| `docs/generate.mjs` | Regenerates the theme pictures                    |

## Sponsors

Widgetbee is free. If you like it, you can support it once or every month.

<p align="center">
  <a href="https://donate.thedannicraft.de/?project=widgetbee"><img src="https://donate.thedannicraft.de/readme/join.svg?background=ffc21a&amp;border=241a02&amp;text=241a02" alt="Support Widgetbee" title="Support Widgetbee" height="40"></a>
</p>

<p align="center">
  <a href="https://donate.thedannicraft.de/#sponsors"><img src="https://donate.thedannicraft.de/readme/wall.svg?who=sponsors" alt="Sponsors"></a>
</p>

## Credits

- Chart design inspired by the simplicity of WidgetBite.
- Community palettes adapted from [GitHub Readme Stats](https://github.com/anuraghazra/github-readme-stats), see [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
- Further palettes based on [Dracula](https://draculatheme.com/spec), [Catppuccin](https://catppuccin.com/palette/) and [Nord](https://www.nordtheme.com/docs/colors-and-palettes/). These are adaptations, not official ports.

## License

[MIT](LICENSE). This project is independent of GitHub.
