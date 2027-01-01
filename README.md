<div align="center">

<a href="https://widgets.thedannicraft.de"><img src="docs/banner.svg" alt="GitHub Widgets: Your profile. Your finishing touch." width="100%"></a>

[![Live instance](https://img.shields.io/website?url=https%3A%2F%2Fwidgets.thedannicraft.de%2Fhealthz&label=live%20instance&style=flat-square&labelColor=121814&color=b5ec79)](https://widgets.thedannicraft.de)
[![CI](https://img.shields.io/github/actions/workflow/status/TheDanniCraft/github-widgets/ci.yml?branch=master&label=CI&style=flat-square&labelColor=121814&color=b5ec79)](https://github.com/TheDanniCraft/github-widgets/actions/workflows/ci.yml)
[![MIT license](https://img.shields.io/github/license/TheDanniCraft/github-widgets?style=flat-square&labelColor=121814&color=b5ec79)](LICENSE)
[![Stars](https://img.shields.io/github/stars/TheDanniCraft/github-widgets?style=flat-square&labelColor=121814&color=b5ec79)](https://github.com/TheDanniCraft/github-widgets/stargazers)

**[Create your widget](https://widgets.thedannicraft.de)** · [Themes](#themes) · [Options](#options) · [Self-hosting](#self-hosting) · [Contributing](#contributing)

</div>

Small, transparent SVG widgets for your GitHub README. No account, no GitHub token, no visitor tracking. Use the free hosted version or run your own.

The first widget is a **profile view counter** with the last seven days, the weekly sum and the all-time total. This one is live and counts views of this README:

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://widgets.thedannicraft.de/stats/github-widgets?theme=catppuccin-mocha">
    <img src="https://widgets.thedannicraft.de/stats/github-widgets?theme=catppuccin-latte" alt="Live view counter of this README" width="210" height="144">
  </picture>
</p>

## Get your widget

1. Open **[widgets.thedannicraft.de](https://widgets.thedannicraft.de)** and pick the Profile views tile.
2. Enter your GitHub username and choose a theme.
3. Copy the Markdown into your profile README.

Or write it yourself and replace `YOUR-USERNAME`:

```md
![Profile views](https://widgets.thedannicraft.de/stats/YOUR-USERNAME?theme=radical)
```

<details>
<summary><b>Match the reader's light or dark mode</b></summary>

```html
<picture>
  <source
    media="(prefers-color-scheme: dark)"
    srcset="https://widgets.thedannicraft.de/stats/YOUR-USERNAME?theme=dracula"
  />
  <img
    src="https://widgets.thedannicraft.de/stats/YOUR-USERNAME?theme=catppuccin-latte"
    alt="Profile views"
  />
</picture>
```

</details>

<details>
<summary><b>See the configuration page</b></summary>

![The widget gallery](docs/gallery.jpg)
![The configuration dialog with username, theme and embed code](docs/configuration.jpg)

</details>

## Themes

![Widget previews in eight themes with sample data](docs/themes.svg)

These are eight of more than 70 themes. Browse the rest on the [configuration page](https://widgets.thedannicraft.de) or as [JSON](https://widgets.thedannicraft.de/api/themes). Backgrounds are always transparent, so pick a theme whose text is readable on your README.

## Options

| Parameter | Description                                                                  |
| --------- | ---------------------------------------------------------------------------- |
| `theme`   | Theme ID, for example `dracula`, `nord` or `tokyonight`. Default: `classic`. |
| `accent`  | Custom bar color as six hex digits without `#`, for example `accent=ff79c6`. |

## What the numbers mean

- The widget counts image requests, including bots and refreshes. They are not unique visitors and not official GitHub traffic data.
- GitHub serves README images through its own proxy and cache, so some views never reach your instance.
- Counting starts with the first embed. Earlier profile visits cannot be recovered.
- Days are counted in UTC.
- The app stores only daily totals per name. No IP addresses, cookies or visitor identities.
- Names are not protected: anyone can request a counter and raise its count.

## Self-hosting

With Docker:

```sh
git clone https://github.com/TheDanniCraft/github-widgets.git
cd github-widgets
docker compose up -d --build --wait
```

Or with Node.js 24 or newer:

```sh
npm ci
npm start
```

Then open http://localhost:3000. GitHub has to reach your instance over HTTPS to show the widget, so put a reverse proxy in front of it. Redis has no password and no host port: keep it on the internal network.

**Coolify:** create an application from this repository with the Docker Compose build pack, set the compose file to `/compose.coolify.yaml` and assign your domain to the `app` service. Leave Redis without a domain.

| Variable                     | Default                             | Description                                                                                             |
| ---------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `APP_PORT`                   | `3000`                              | Host port used by Docker Compose                                                                        |
| `REDIS_URL`                  | not set                             | Use Redis for storage. Docker Compose sets this for you.                                                |
| `DB_PATH`                    | `data/counters.sqlite`              | SQLite file, used when `REDIS_URL` is not set                                                           |
| `HOST`                       | `127.0.0.1`                         | Listen address. The container uses `0.0.0.0`.                                                           |
| `PORT`                       | `3000`                              | Listen port                                                                                             |
| `NEW_COUNTERS_PER_MINUTE`    | `0`, in `compose.coolify.yaml` `60` | Limit for new counters across all visitors. `0` means no limit. Existing counters always keep counting. |
| `IMPRINT_URL`, `PRIVACY_URL` | not set                             | Optional legal links in the page footer                                                                 |

Good to know:

- Counts live in the `redis-data` volume. `docker compose down` keeps it, `docker compose down -v` deletes it. Back it up if the numbers matter to you.
- A crash can lose about the last second of counts.
- If Redis is unavailable, requests return 503 instead of a wrong count.
- SQLite counts are not migrated to Redis.
- Anyone who can reach your instance can create counters and inflate counts. On a public instance, set `NEW_COUNTERS_PER_MINUTE`. Limits per IP address do not work well, because GitHub loads all README images through its own proxy.

## Endpoints

| Endpoint                                        | Counts a view | Returns                                          |
| ----------------------------------------------- | ------------- | ------------------------------------------------ |
| `GET /stats/:name`                              | yes           | The widget as SVG                                |
| `GET /preview/profile-views.svg?username=:name` | no            | The widget as SVG                                |
| `GET /api/counters/:name`                       | no            | Total, today and the last seven days as JSON     |
| `GET /api/widgets`                              | no            | All widgets with their settings as JSON          |
| `GET /api/themes`                               | no            | All themes as JSON                               |
| `GET /healthz`                                  | no            | Health status, including the database connection |

Names are case-insensitive, 1 to 64 characters, and may contain letters, numbers, `_` and `-`. They must start with a letter or number.

## Contributing

Ideas, widgets, themes and fixes are welcome. A new widget takes one file:

```sh
npm ci
npm run dev
```

[CONTRIBUTING.md](CONTRIBUTING.md) explains the setup, the pull request rules and how to build a widget. Questions go to the [discussions](https://github.com/TheDanniCraft/github-widgets/discussions), security problems to [SECURITY.md](SECURITY.md).

| Path                | Purpose                                           |
| ------------------- | ------------------------------------------------- |
| `src/server.mjs`    | HTTP server and routes                            |
| `src/widgets/`      | One file per widget, plus the list of all widgets |
| `src/stores.mjs`    | SQLite and Redis storage                          |
| `src/themes.mjs`    | Theme palettes                                    |
| `src/public/`       | Gallery and configuration page                    |
| `test/`             | Tests                                             |
| `docs/generate.mjs` | Regenerates the README images                     |

## Credits

- Chart design inspired by the simplicity of WidgetBite.
- Community palettes adapted from [GitHub Readme Stats](https://github.com/anuraghazra/github-readme-stats), see [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
- Further palettes based on [Dracula](https://draculatheme.com/spec), [Catppuccin](https://catppuccin.com/palette/) and [Nord](https://www.nordtheme.com/docs/colors-and-palettes/). These are adaptations, not official ports.

## License

[MIT](LICENSE). This project is independent of GitHub.
