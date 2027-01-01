# GitHub Widgets

Self-hosted SVG widgets for your GitHub README. No account, no GitHub token, no visitor tracking.

The first widget is a **profile view counter**: a small transparent chart with the last seven days, the weekly sum and the all-time total.

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/widget-dracula.svg">
    <img src="docs/widget-catppuccin-latte.svg" alt="Example profile view widget with sample data" width="210" height="144">
  </picture>
  <img src="docs/widget-classic.svg" alt="Example profile view widget in the Classic theme with sample data" width="210" height="144">
</p>

<sub>Examples with sample data.</sub>

> [!NOTE]
> There is no public hosted instance. You run your own, and GitHub has to be able to reach it over HTTPS to show the widget.

## Quick start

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

Then open http://localhost:3000, pick the Profile views tile, enter your GitHub username, choose a theme and copy the Markdown.

![The widget gallery](docs/gallery.jpg)

<details>
<summary>Widget configuration</summary>

![The configuration dialog with username, theme and embed code](docs/configuration.jpg)

</details>

## Add it to your README

```md
![Profile views](https://YOUR-HOST/stats/YOUR-USERNAME?theme=radical)
```

To match the reader's light or dark mode, use two themes:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://YOUR-HOST/stats/YOUR-USERNAME?theme=dracula">
  <img src="https://YOUR-HOST/stats/YOUR-USERNAME?theme=catppuccin-latte" alt="Profile views">
</picture>
```

### Options

| Parameter | Description |
| --- | --- |
| `theme` | One of the supported themes, for example `classic`, `dracula`, `nord`, `radical`, `tokyonight`, `gruvbox` or `catppuccin-mocha`. Default: `classic`. |
| `accent` | Custom bar color as six hex digits without `#`, for example `accent=ff79c6`. |

`/api/themes` on your instance lists every theme. Backgrounds are always transparent, so pick a theme whose text is readable on your README.

## What the numbers mean

- The widget counts image requests, including bots and refreshes. They are not unique visitors and not official GitHub traffic data.
- GitHub serves README images through its own proxy and cache, so some views never reach your instance.
- Counting starts with the first embed. Earlier profile visits cannot be recovered.
- Days are counted in UTC.
- Only daily totals per name are stored. No IP addresses, cookies or visitor identities.

## Self-hosting

`compose.yaml` runs the app together with Redis. The app is only bound to `127.0.0.1`, so put a reverse proxy with HTTPS in front of it. Redis has no password and no host port: keep it on the internal network.

**Coolify:** create a Docker Compose application from this repository, assign your domain to the `app` service with container port 3000, and leave Redis without a domain.

| Variable | Default | Description |
| --- | --- | --- |
| `APP_PORT` | `3000` | Host port used by Docker Compose |
| `REDIS_URL` | not set | Use Redis for storage. Docker Compose sets this for you. |
| `DB_PATH` | `data/counters.sqlite` | SQLite file, used when `REDIS_URL` is not set |
| `HOST` | `127.0.0.1` | Listen address. The container uses `0.0.0.0`. |
| `PORT` | `3000` | Listen port |

Good to know:

- Counts live in the `redis-data` volume. `docker compose down` keeps it, `docker compose down -v` deletes it. Back it up if the numbers matter to you.
- A crash can lose about the last second of counts.
- If Redis is unavailable, requests return 503 instead of a wrong count.
- SQLite counts are not migrated to Redis.
- Anyone who can reach your instance can create counters and inflate counts. There is no built-in abuse protection, so set rate limits at your proxy.

## Endpoints

| Endpoint | Counts a view | Returns |
| --- | --- | --- |
| `GET /stats/:name` | yes | The widget as SVG |
| `GET /preview.svg?username=:name` | no | The widget as SVG |
| `GET /api/counters/:name` | no | Total, today and the last seven days as JSON |
| `GET /api/themes` | no | All themes as JSON |
| `GET /healthz` | no | Health status, including the database connection |

Names are case-insensitive, 1 to 64 characters, and may contain letters, numbers, `_` and `-`. They must start with a letter or number.

## Development

```sh
npm test
```

The Redis test is skipped unless `TEST_REDIS_URL` is set. To run everything against a throwaway Redis:

```sh
docker compose -f compose.test.yaml -p github-widgets-test up --build --abort-on-container-exit --exit-code-from tests
docker compose -f compose.test.yaml -p github-widgets-test down
```

| File | Purpose |
| --- | --- |
| `server.mjs` | HTTP server and routes |
| `widget.mjs` | SVG rendering |
| `stores.mjs` | SQLite and Redis storage |
| `themes.mjs`, `community-themes.mjs` | Theme palettes |
| `public/` | Gallery and configuration page |

Issues and pull requests are welcome.

## Credits

- Chart design inspired by the simplicity of WidgetBite.
- Community palettes adapted from [GitHub Readme Stats](https://github.com/anuraghazra/github-readme-stats), see [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
- Further palettes based on [Dracula](https://draculatheme.com/spec), [Catppuccin](https://catppuccin.com/palette/) and [Nord](https://www.nordtheme.com/docs/colors-and-palettes/). These are adaptations, not official ports.

## License

[MIT](LICENSE). This project is independent of GitHub.
