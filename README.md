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

**[Create your widget](https://widgetbee.dev)** · [Themes](#themes) · [Options](#options) · [Self-hosting](#self-hosting) · [Contributing](#contributing)

</div>

Small, transparent SVG widgets for your GitHub README. Free, open source and without visitor tracking. Use the free hosted version or run your own.

| Widget              | Path                             | Shows                                                                                                     |
| ------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------- |
| **Profile views**   | `/stats/YOUR-USERNAME`           | Views of the last seven days, the weekly sum and the all-time total                                       |
| **GitHub stats**    | `/github-stats/NAME`             | Stars, commits, pull requests and more, for a person or an organization                                   |
| **Contributions**   | `/contributions/YOUR-USERNAME`   | Your contributions as a calendar, dots, one bar per week or as numbers                                    |
| **Languages**       | `/languages/YOUR-USERNAME`       | The languages in your repositories as one bar, a ring, one bar each or compact                            |
| **Repository card** | `/repo/OWNER/REPOSITORY`         | The commits of the last year, newest release, stars and more of a public repository, small or as a banner |
| **Star history**    | `/star-history/OWNER/REPOSITORY` | How the stars of a public repository grew, as a curve or new stars as bars                                |
| **Blog posts**      | `/blog-posts?blog=YOUR-BLOG`     | The newest posts of your blog, with pictures, as a list or only the newest one                            |
| **Typing text**     | `/typing?lines=ONE;TWO`          | Your own lines, typed one after the other                                                                 |

This one is live and counts views of this README:

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/stats/widgetbee?theme=catppuccin-mocha">
    <img src="https://widgetbee.dev/stats/widgetbee?theme=catppuccin-latte" alt="Live view counter of this README" width="210" height="144">
  </picture>
</p>

## Get your widget

1. Open **[widgetbee.dev](https://widgetbee.dev)** and pick a widget.
2. Enter your GitHub username and choose a theme for light mode and one for dark mode.
3. Copy the code into your profile README.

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

![The Widgetbee page with username, themes, README preview and code](docs/page.jpg)

## Themes

![Widget previews in eight themes with sample data](docs/themes.svg)

These are eight of more than 70 themes. Browse the rest on the [page](https://widgetbee.dev) or as [JSON](https://widgetbee.dev/api/themes). Backgrounds are transparent unless you set one, so pick a theme whose text is readable on your README.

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

Some widgets have more:

| Widget                   | Parameter                                                                                      | Values                                                                                                                                       |
| ------------------------ | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Contributions, Languages | `palette`                                                                                      | Your own colors, for example `palette=ffcb2e,74ddd0,ff93c4`. They follow the languages, the weeks of the year, or few to many contributions. |
| GitHub stats             | `layout`                                                                                       | `grid` (default), `list`, `row`                                                                                                              |
| GitHub stats             | `stars`, `commits`, `pulls`, `issues`, `repos`, `followers`                                    | `hide` removes that number. For organizations, `commits` stands for forks and `followers` for languages.                                     |
| Contributions            | `layout`                                                                                       | `calendar` (default), `dots`, `weeks`, `numbers`                                                                                             |
| Contributions            | `months`, `total`                                                                              | `hide` removes the month names or the total. `numbers` always has its total.                                                                 |
| Languages                | `layout`                                                                                       | `bar` (default), `compact`, `ring`, `bars`                                                                                                   |
| Languages                | `count`                                                                                        | How many languages to show, `1` to `6`. Default: `6`. `compact` shows up to three. The rest is listed as Other.                              |
| Languages                | `legend`, `percent`                                                                            | `hide` removes the legend or only the percentages                                                                                            |
| Repository card          | `layout`                                                                                       | `banner` (default) for the top of a README, `card`, `compact`. `compact` shows up to three numbers.                                          |
| Repository card          | `activity`, `release`, `owner`, `description`, `language`, `stars`, `forks`, `issues`, `pulls` | `hide` removes that part                                                                                                                     |
| Star history             | `layout`                                                                                       | `area` (default), `line`, `bars`                                                                                                             |
| Star history             | `range`                                                                                        | `all` (default), `year`                                                                                                                      |
| Star history             | `total`, `axes`                                                                                | `hide` removes the total, or the scale and the dates                                                                                         |
| Blog posts               | `blog`                                                                                         | Address of your blog or its feed, for example `blog=blog.example.com`                                                                        |
| Blog posts               | `layout`                                                                                       | `cards` (default) with pictures, `list`, `featured` for only the newest post                                                                 |
| Blog posts               | `count`                                                                                        | How many posts to show, `1` to `5`. Default: `3`.                                                                                            |
| Blog posts               | `heading`, `dates`                                                                             | `hide` removes the name of the blog or the dates                                                                                             |
| Blog posts               | `title`, `image`, `date`                                                                       | The field of the feed to use, for example `image=enclosure@url`. Found automatically, and the page lists what your feed has.                 |
| Typing text              | `lines`                                                                                        | Up to six lines with 60 letters each, separated by `;` and URL-encoded                                                                       |
| Typing text              | `size`, `align`, `speed`                                                                       | `medium` (default), `small`, `large`; `left` (default), `center`; `normal` (default), `slow`, `fast`                                         |
| Typing text              | `color`                                                                                        | `text` (default) or `accent`                                                                                                                 |
| Typing text              | `cursor`, `repeat`                                                                             | `hide` removes the cursor, or stops after the last line                                                                                      |
| Languages                | `colors`                                                                                       | `theme` (default) for shades of the accent color, or `github` for the colors GitHub uses                                                     |
| Languages                | `hide`                                                                                         | Languages to leave out, for example `hide=HTML,CSS`. The percentages then count without them.                                                |

With `css` you can style the card as `.card`, and these parts:

| Widget          | Classes                                                                                                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Profile views   | `.name`, `.heading`, `.count`, `.bar`, `.day`, `.total`                                                                                                            |
| GitHub stats    | `.entry`, `.icon`, `.value`, `.label`, and one for each number, for example `.stars`                                                                               |
| Contributions   | `.month`, `.cell`, `.level-0` to `.level-4`, `.bar`, `.total`, `.label`, `.streak`, `.longest`                                                                     |
| Languages       | `.heading`, `.name`, `.segment`, `.segment-1` to `.segment-6`, `.segment-other`, `.track`, `.dot`, `.language`, `.percent`                                         |
| Repository card | `.name`, `.owner`, `.archived`, `.description`, `.release`, `.activity`, `.bar`, `.commits`, `.icon`, `.dot`, `.fact`, and one for each part, for example `.stars` |
| Star history    | `.total`, `.label`, `.area`, `.line`, `.bar`, `.grid`, `.scale`, `.date`                                                                                           |
| Blog posts      | `.heading`, `.post`, `.picture`, `.title`, `.date`, `.dot`                                                                                                         |
| Typing text     | `.line`, `.cursor`                                                                                                                                                 |

Every second bar in another color, for example: `.bar:nth-child(2n) { fill: #ff93c4 }`. `.card { stroke-width: 6 }` for example becomes `css=.card%7Bstroke-width%3A6%7D`. Fonts and images from other websites do not load in a README.

## What the numbers mean

- Profile views are image requests, including bots and refreshes. They are not unique visitors and not official GitHub traffic data.
- GitHub serves README images through its own proxy and cache, so some views never reach your instance.
- Counting starts with the first embed. Earlier profile visits cannot be recovered.
- Days are counted in UTC.
- The app stores only daily totals per name. No IP addresses, cookies or visitor identities. If you connect GitHub, it also stores your username and an encrypted access token until you disconnect.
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

| Variable                                           | Default                             | Description                                                                                                       |
| -------------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `APP_PORT`                                         | `3000`                              | Host port used by Docker Compose                                                                                  |
| `REDIS_URL`                                        | not set                             | Use Redis for storage. Docker Compose sets this for you.                                                          |
| `DB_PATH`                                          | `data/counters.sqlite`              | SQLite file, used when `REDIS_URL` is not set                                                                     |
| `HOST`                                             | `127.0.0.1`                         | Listen address. The container uses `0.0.0.0`.                                                                     |
| `PORT`                                             | `3000`                              | Listen port                                                                                                       |
| `NEW_COUNTERS_PER_MINUTE`                          | `0`, in `compose.coolify.yaml` `60` | Limit for new counters across all visitors. `0` means no limit. Existing counters always keep counting.           |
| `GITHUB_TOKEN`                                     | not set                             | Turns on all widgets with data from GitHub. Use a classic token without any scope, it then only sees public data. |
| `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_CLIENT_SECRET` | not set                             | Optional, together with `GITHUB_TOKEN`. Lets people [connect their GitHub account](#data-from-github).            |
| `GITHUB_APP_SLUG`                                  | not set                             | Optional. Lets connected people choose private repositories for Languages.                                        |
| `STATUS_URL`, `IMPRINT_URL`, `PRIVACY_URL`         | not set                             | Optional links in the page footer                                                                                 |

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
| `src/page/`         | The page, built with React and HeroUI             |
| `test/`             | Tests                                             |
| `docs/generate.mjs` | Regenerates the README images                     |

## Sponsors

Widgetbee is free. If you like it, you can [support it](https://donate.thedannicraft.de/?project=widgetbee) once or every month.

<p align="center">
  <a href="https://donate.thedannicraft.de/#sponsors"><img src="https://donate.thedannicraft.de/readme/wall.svg?who=sponsors" alt="Sponsors"></a>
</p>

## Credits

- Chart design inspired by the simplicity of WidgetBite.
- Community palettes adapted from [GitHub Readme Stats](https://github.com/anuraghazra/github-readme-stats), see [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
- Further palettes based on [Dracula](https://draculatheme.com/spec), [Catppuccin](https://catppuccin.com/palette/) and [Nord](https://www.nordtheme.com/docs/colors-and-palettes/). These are adaptations, not official ports.

## License

[MIT](LICENSE). This project is independent of GitHub.
