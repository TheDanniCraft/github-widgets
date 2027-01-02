<div align="center">

<a href="https://widgetbee.dev"><img src="https://widgetbee.dev/banner.svg" alt="Widgetbee: Widgets for your README" width="100%"></a>

<a href="https://donate.thedannicraft.de/top/widgetbee/visit"><img src="https://donate.thedannicraft.de/readme/top.svg?project=widgetbee" alt="Sponsor of the month"></a>

[![CI](https://img.shields.io/github/actions/workflow/status/TheDanniCraft/widgetbee/ci.yml?branch=master&label=CI&style=flat-square&labelColor=241a02&color=ffc21a)](https://github.com/TheDanniCraft/widgetbee/actions/workflows/ci.yml) [![Release](https://img.shields.io/github/v/release/TheDanniCraft/widgetbee?style=flat-square&labelColor=241a02&color=ffc21a)](https://github.com/TheDanniCraft/widgetbee/releases) [![MIT license](https://img.shields.io/badge/license-MIT-ffc21a?style=flat-square&labelColor=241a02)](LICENSE)

**[Create your widget](https://widgetbee.dev)** · [Widgets](#widgets) · [Themes](#themes) · [Options](#options) · [Self-hosting](#self-hosting) · [Contributing](#contributing)

</div>

SVG widgets for your GitHub profile or project, all with the same themes. Free, open source, no tracking. Use the hosted version or run your own.

These are live, with the numbers of a real profile and the views of this README:

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/contributions/TheDanniCraft?theme=catppuccin-mocha"><img src="https://widgetbee.dev/contributions/TheDanniCraft?theme=catppuccin-latte" alt="Contributions of TheDanniCraft in the last year" width="640"></picture>
  <br>
  <picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/github-stats/TheDanniCraft?theme=catppuccin-mocha"><img src="https://widgetbee.dev/github-stats/TheDanniCraft?theme=catppuccin-latte" alt="GitHub stats of TheDanniCraft" width="438"></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/stats/widgetbee?theme=catppuccin-mocha"><img src="https://widgetbee.dev/stats/widgetbee?theme=catppuccin-latte" alt="Views of this README" width="210"></picture>
</p>

## Get your widget

1. Open **[widgetbee.dev](https://widgetbee.dev)** and pick a widget.
2. Enter your username, repository or blog and choose a theme for light mode and one for dark mode.
3. Copy the code into your README.

Starting from scratch? The **[README creator](https://widgetbee.dev/readme)** has templates for profiles, projects and organizations. Click a part to change it, then copy the whole README. The **[badge creator](https://widgetbee.dev/badges)** puts all badges of a project into one theme and takes over the ones you already have.

Widgets in your README are broken? GitHub Readme Stats, OSSInsight, GitHub Profile Trophy and some visitor counters do not answer any more. The **[README repair](https://widgetbee.dev/repair)** finds them, shows what can take their place and gives you the new README. One button copies it and opens the editor on GitHub.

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

<!-- widgets:start -->

### Profile views

Shows how often your profile was opened over the last seven days, plus the all-time total. `/stats/YOUR-USERNAME`

<a href="https://widgetbee.dev/widgets/profile-views"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/profile-views.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/profile-views.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of Profile views" width="210"></picture></a>

### GitHub stats

Shows stars, commits, pull requests and more, for people and organizations. `/github-stats/YOUR-USERNAME`

<a href="https://widgetbee.dev/widgets/github-stats"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/github-stats.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/github-stats.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of GitHub stats" width="438"></picture></a>

### Contributions

Shows your contributions of the last months, as a calendar, dots, bars or numbers. `/contributions/YOUR-USERNAME`

<a href="https://widgetbee.dev/widgets/contributions"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/contributions.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/contributions.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of Contributions" width="560"></picture></a>

### Arcade

Plays a small game with your contributions: snake, a dot muncher with ghosts or a brick breaker. `/arcade/YOUR-USERNAME`

<a href="https://widgetbee.dev/widgets/arcade"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/arcade.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/arcade.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of Arcade" width="560"></picture></a>

### Trophies

Shows what you reached on GitHub as trophies, ranked from C to SSS. `/trophies/YOUR-USERNAME`

<a href="https://widgetbee.dev/widgets/trophies"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/trophies.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/trophies.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of Trophies" width="440"></picture></a>

### Awards

Small awards for your time on GitHub, a hit project, a long streak and more. You only see what you earned. `/awards/YOUR-USERNAME`

<a href="https://widgetbee.dev/widgets/awards"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/awards.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/awards.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of Awards" width="480"></picture></a>

### Activity

Shows how many issues and pull requests came in lately, compared to the time before. For a repository, a person or a whole organization. `/activity/YOUR-USERNAME` or `/activity/OWNER/REPOSITORY`

<a href="https://widgetbee.dev/widgets/activity"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/activity.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/activity.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of Activity" width="440"></picture></a>

### Coding hours

Shows on which days and at what time the commits are made, for a person, a repository or an organization. `/coding-hours/YOUR-USERNAME` or `/coding-hours/OWNER/REPOSITORY`

<a href="https://widgetbee.dev/widgets/coding-hours"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/coding-hours.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/coding-hours.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of Coding hours" width="440"></picture></a>

### Languages

Shows the languages of a person, an organization or a single repository, as one bar, a ring or a bar for each. `/languages/YOUR-USERNAME` or `/languages/OWNER/REPOSITORY`

<a href="https://widgetbee.dev/widgets/languages"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/languages.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/languages.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of Languages" width="440"></picture></a>

### Repository card

Shows a repository with its commits of the last year, newest release, stars and more. `/repo/OWNER/REPOSITORY`

<a href="https://widgetbee.dev/widgets/repository-card"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/repository-card.svg?username=octocat%2Fhello-world&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/repository-card.svg?username=octocat%2Fhello-world&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of Repository card" width="560"></picture></a>

### Repositories

Lists your best or latest repositories, or the projects of others that you helped. `/repositories/YOUR-USERNAME`

<a href="https://widgetbee.dev/widgets/repositories"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/repositories.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/repositories.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of Repositories" width="440"></picture></a>

### Star history

Shows how the stars of a repository grew over time, as a curve or as bars. `/star-history/OWNER/REPOSITORY`

<a href="https://widgetbee.dev/widgets/star-history"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/star-history.svg?username=octocat%2Fhello-world&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/star-history.svg?username=octocat%2Fhello-world&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of Star history" width="440"></picture></a>

### Releases

Shows the newest releases of a repository with version, title and date. `/releases/OWNER/REPOSITORY`

<a href="https://widgetbee.dev/widgets/releases"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/releases.svg?username=octocat%2Fhello-world&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/releases.svg?username=octocat%2Fhello-world&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of Releases" width="440"></picture></a>

### Roadmap

Shows the open milestones of a repository and how much of each is done. `/roadmap/OWNER/REPOSITORY`

<a href="https://widgetbee.dev/widgets/roadmap"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/roadmap.svg?username=octocat%2Fhello-world&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/roadmap.svg?username=octocat%2Fhello-world&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of Roadmap" width="440"></picture></a>

### Contributors

Shows the people who contributed to a repository or to all projects of an organization, with their profile pictures. `/contributors/YOUR-USERNAME` or `/contributors/OWNER/REPOSITORY`

<a href="https://widgetbee.dev/widgets/contributors"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/contributors.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/contributors.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of Contributors" width="440"></picture></a>

### Sponsors

Thanks the people who sponsor you on GitHub, with their pictures and your current goal. `/sponsors/YOUR-USERNAME`

<a href="https://widgetbee.dev/widgets/sponsors"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/sponsors.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/sponsors.svg?username=octocat&#38;sample=true&#38;theme=catppuccin-latte" alt="Example of Sponsors" width="440"></picture></a>

### Header

Starts your README with a large title in your theme, and nothing else. `/header?title=YOUR-TITLE`

<a href="https://widgetbee.dev/widgets/header"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/header.svg?sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/header.svg?sample=true&#38;theme=catppuccin-latte" alt="Example of Header" width="560"></picture></a>

### Badge

Shows a badge in your theme, with your own text or from any badge on Shields. `/badge?content=YOUR-CONTENT`

<a href="https://widgetbee.dev/widgets/badge"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/badge.svg?sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/badge.svg?sample=true&#38;theme=catppuccin-latte" alt="Example of Badge" width="150"></picture></a>

### Tech stack

Shows what you work with, with the logos of more than 3,000 tools and your own. `/tech-stack?items=YOUR-ITEMS`

<a href="https://widgetbee.dev/widgets/tech-stack"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/tech-stack.svg?sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/tech-stack.svg?sample=true&#38;theme=catppuccin-latte" alt="Example of Tech stack" width="440"></picture></a>

### Blog posts

Shows the newest posts of your blog, with their pictures. `/blog-posts?blog=YOUR-BLOG`

<a href="https://widgetbee.dev/widgets/blog-posts"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/blog-posts.svg?sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/blog-posts.svg?sample=true&#38;theme=catppuccin-latte" alt="Example of Blog posts" width="420"></picture></a>

### Typing text

Types your own lines, one after the other. `/typing?lines=YOUR-LINES`

<a href="https://widgetbee.dev/widgets/typing-text"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/preview/typing-text.svg?sample=true&#38;theme=catppuccin-mocha"><img src="https://widgetbee.dev/preview/typing-text.svg?sample=true&#38;theme=catppuccin-latte" alt="Example of Typing text" width="375"></picture></a>

<!-- widgets:end -->

The pictures show example numbers. Click one to make it yours.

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

<!-- options:start -->

<details>
<summary><b>Profile views</b></summary>

Your count starts when the widget is in your README. It counts how often the image is loaded, so it is an estimate and not the number of different people.

No further options.

Classes: `.card`, `.name`, `.heading`, `.count`, `.bar`, `.day`, `.total`

</details>

<details>
<summary><b>GitHub stats</b></summary>

Counts public repositories, without forks. If you connect your profile or organization, the private ones you choose count too, with their stars and commits. Pull requests and issues are always the public ones. Stars and forks come from the 100 repositories with the most stars, commits from the last year. For organizations, pull requests and issues are those in their repositories. The numbers update regularly, not right away.

| Parameter   | Sets                                      | Values                                      |
| ----------- | ----------------------------------------- | ------------------------------------------- |
| `layout`    | Layout                                    | `grid` (default)<br>`list`<br>`row` One row |
| `stars`     | Stars                                     | `show` (default)<br>`hide`                  |
| `commits`   | Commits (1 year), forks for organizations | `show` (default)<br>`hide`                  |
| `pulls`     | Pull requests                             | `show` (default)<br>`hide`                  |
| `issues`    | Issues                                    | `show` (default)<br>`hide`                  |
| `repos`     | Repositories                              | `show` (default)<br>`hide`                  |
| `followers` | Followers, languages for organizations    | `show` (default)<br>`hide`                  |

Classes: `.card`, `.entry`, `.stars`, `.commits`, `.forks`, `.pulls`, `.issues`, `.repos`, `.followers`, `.languages`, `.icon`, `.value`, `.label`

</details>

<details>
<summary><b>Contributions</b></summary>

The numbers come from your public GitHub profile and update regularly, not right away. Private contributions count if you turn them on in your GitHub profile. Streaks look back one year.

| Parameter | Sets                                                                                                               | Values                                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `layout`  | Layout                                                                                                             | `calendar` Calendar, full year (default)<br>`dots` Dots, half a year<br>`weeks` Bar per week<br>`numbers` Total and streaks |
| `months`  | Month names                                                                                                        | `show` (default)<br>`hide`                                                                                                  |
| `total`   | Total                                                                                                              | `show` (default)<br>`hide`                                                                                                  |
| `palette` | Own colors, separated by commas. Up to twelve hex colors without `#`. They replace the shades of the accent color. | For example `palette=ffcb2e,74ddd0,ff93c4`                                                                                  |

Classes: `.card`, `.month`, `.cell`, `.level-0`, `.level-1`, `.level-2`, `.level-3`, `.level-4`, `.bar`, `.total`, `.label`, `.streak`, `.longest`

</details>

<details>
<summary><b>Arcade</b></summary>

It is always up to date, you need no GitHub Action for it. The numbers come from your public GitHub profile. People who turned off animations on their device see one picture of the game without movement.

| Parameter | Sets                       | Values                                                                           |
| --------- | -------------------------- | -------------------------------------------------------------------------------- |
| `game`    | Game                       | `snake` (default)<br>`muncher` Dot muncher with ghosts<br>`bricks` Brick breaker |
| `empty`   | Days without contributions | `open` The ball flies through (default)<br>`solid` Are bricks too                |
| `range`   | Time                       | `year` Full year (default)<br>`half` Half a year                                 |
| `speed`   | Speed                      | `slow`<br>`normal` (default)<br>`fast`                                           |

Classes: `.card`, `.cell`, `.level-0`, `.level-1`, `.level-2`, `.level-3`, `.level-4`, `.player`, `.ghost`, `.paddle`, `.wall`

</details>

<details>
<summary><b>Trophies</b></summary>

Counts public activity. Stars come from your 100 repositories with the most stars. The ranks go from C over B, A, AA, AAA, S and SS to SSS. The bar shows how far it is to the next one. The numbers update regularly, not right away.

| Parameter | Sets                                | Values                                               |
| --------- | ----------------------------------- | ---------------------------------------------------- |
| `layout`  | Layout                              | `cups` (default)<br>`goals` List with the next goals |
| `count`   | Trophies. The best ones come first. | `4` (default)<br>`6`<br>`8`                          |

Classes: `.card`, `.trophy`, `.cup`, `.base`, `.rank`, `.value`, `.label`, `.goal`, `.track`, `.progress`

</details>

<details>
<summary><b>Awards</b></summary>

There are twelve awards, all from public activity. GitHub Star, Campus Expert and Bug hunter come from GitHub itself. They update regularly, not right away.

| Parameter | Sets                                                     | Values                                                                                      |
| --------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `layout`  | Layout                                                   | `names` With names (default)<br>`reasons` With what they are for<br>`icons` Only the awards |
| `count`   | Awards. How many to show at most. The rarest come first. | `3`<br>`4`<br>`6` (default)<br>`8`<br>`12`                                                  |

Classes: `.card`, `.award`, `.medal`, `.icon`, `.name`, `.reason`

</details>

<details>
<summary><b>Activity</b></summary>

Enter OWNER/REPOSITORY for a single repository, or a name for all public repositories of a person or an organization. The numbers update regularly, not right away.

| Parameter | Sets                        | Values                                                                                                                                                                |
| --------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `layout`  | Layout                      | `area` Filled curve (default)<br>`line`<br>`bars`<br>`numbers` Only numbers                                                                                           |
| `curve`   | Curve                       | `straight` Straight lines (default)<br>`smooth`                                                                                                                       |
| `show`    | What to show                | `both` New issues and pull requests (default)<br>`all` With merged pull requests<br>`issues` New issues<br>`pulls` New pull requests<br>`merged` Merged pull requests |
| `range`   | Time                        | `quarter` Last 12 weeks (default)<br>`month` Last 4 weeks<br>`year` Last year                                                                                         |
| `change`  | Compared to the time before | `show` (default)<br>`hide`                                                                                                                                            |

Classes: `.card`, `.label`, `.value`, `.change`, `.area`, `.line`, `.bar`

</details>

<details>
<summary><b>Coding hours</b></summary>

Counts public commits of the last year, up to 100 for each of the eight most active repositories, in the time zone of whoever made them. Commits of bots are left out. It updates regularly, not right away.

| Parameter | Sets                                                                                                               | Values                                                                                |
| --------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `layout`  | Layout                                                                                                             | `week` Every hour of the week (default)<br>`hours` Bar per hour<br>`days` Bar per day |
| `labels`  | Hours and days                                                                                                     | `show` (default)<br>`hide`                                                            |
| `summary` | Busiest time                                                                                                       | `show` (default)<br>`hide`                                                            |
| `palette` | Own colors, separated by commas. Up to twelve hex colors without `#`. They replace the shades of the accent color. | For example `palette=ffcb2e,74ddd0,ff93c4`                                            |

Classes: `.card`, `.label`, `.cell`, `.bar`, `.summary`

</details>

<details>
<summary><b>Languages</b></summary>

Enter a name for all its own public repositories, without forks, or OWNER/REPOSITORY for a single one. If you connect your profile or organization, the private ones you choose count too. With more than 100 repositories, the most recently updated ones count. The numbers update regularly, not right away.

| Parameter | Sets                                                                                                               | Values                                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `layout`  | Layout                                                                                                             | `bar` One bar with a legend (default)<br>`compact` Compact, top language first<br>`ring`<br>`bars` Bar per language |
| `count`   | Languages. How many to show. The rest is listed as Other, and `compact` has room for three.                        | `1`<br>`2`<br>`3`<br>`4`<br>`5`<br>`6` (default)                                                                    |
| `legend`  | Legend                                                                                                             | `show` (default)<br>`hide`                                                                                          |
| `percent` | Percentages                                                                                                        | `show` (default)<br>`hide`                                                                                          |
| `colors`  | Language colors                                                                                                    | `theme` From the theme (default)<br>`github` Like on GitHub                                                         |
| `palette` | Own colors, separated by commas. Up to twelve hex colors without `#`. They replace the shades of the accent color. | For example `palette=ffcb2e,74ddd0,ff93c4`                                                                          |
| `hide`    | Languages to hide. The percentages then count without them.                                                        | For example `hide=HTML,CSS`                                                                                         |

Classes: `.card`, `.heading`, `.name`, `.segment`, `.segment-1`, `.segment-2`, `.segment-3`, `.segment-4`, `.segment-5`, `.segment-6`, `.segment-other`, `.track`, `.dot`, `.language`, `.percent`

</details>

<details>
<summary><b>Repository card</b></summary>

Works for public repositories. The description and the numbers come from GitHub and update regularly, not right away.

| Parameter     | Sets                                                                                                                      | Values                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `layout`      | Layout                                                                                                                    | `banner` Banner for the top of your README (default)<br>`card`<br>`compact` |
| `activity`    | Commits of the last year                                                                                                  | `show` (default)<br>`hide`                                                  |
| `release`     | Newest release                                                                                                            | `show` (default)<br>`hide`                                                  |
| `owner`       | Owner                                                                                                                     | `show` (default)<br>`hide`                                                  |
| `description` | Description                                                                                                               | `show` (default)<br>`hide`                                                  |
| `about`       | Own description. Replaces the one from GitHub, for example because that one is too long.                                  | For example `about=What%20it%20does,in%20one%20sentence`                    |
| `language`    | Language                                                                                                                  | `show` (default)<br>`hide`                                                  |
| `stars`       | Stars                                                                                                                     | `show` (default)<br>`hide`                                                  |
| `forks`       | Forks                                                                                                                     | `show` (default)<br>`hide`                                                  |
| `issues`      | Open issues                                                                                                               | `show` (default)<br>`hide`                                                  |
| `pulls`       | Open pull requests                                                                                                        | `show` (default)<br>`hide`                                                  |
| `zeros`       | Numbers that are zero. Hide them for a new project. Each number appears by itself as soon as there is something to count. | `show` (default)<br>`hide`                                                  |
| `width`       | Width. From 250 to 1000 pixels. Without it, the content decides.                                                          | For example `width=460`                                                     |
| `height`      | Height. From 120 to 600 pixels. Without it, the content decides.                                                          | For example `height=212`                                                    |

Classes: `.card`, `.name`, `.owner`, `.archived`, `.description`, `.release`, `.activity`, `.bar`, `.commits`, `.icon`, `.dot`, `.fact`, `.language`, `.stars`, `.forks`, `.issues`, `.pulls`

</details>

<details>
<summary><b>Repositories</b></summary>

Only public repositories appear. Projects you helped are those of others where you made commits or opened pull requests, the ones with the most stars first. Organizations only have repositories of their own. The list updates regularly, not right away.

| Parameter  | Sets               | Values                                                                                                                            |
| ---------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `source`   | Which repositories | `stars` Your own with the most stars (default)<br>`active` Your own with the latest changes<br>`helped` Other projects you helped |
| `layout`   | Layout             | `list` With description (default)<br>`compact` Two columns, only names                                                            |
| `count`    | Repositories       | `2`<br>`4` (default)<br>`6`<br>`8`                                                                                                |
| `pictures` | Pictures           | `show` (default)<br>`hide`                                                                                                        |

Classes: `.card`, `.repository`, `.picture`, `.name`, `.description`, `.stars`, `.language`

</details>

<details>
<summary><b>Star history</b></summary>

Works for public repositories. GitHub only says how many stars came on a day, not from whom. Stars that people took back do not count. The curve updates a few times a day.

| Parameter | Sets            | Values                                                              |
| --------- | --------------- | ------------------------------------------------------------------- |
| `layout`  | Layout          | `area` Filled curve (default)<br>`line`<br>`bars` New stars as bars |
| `curve`   | Curve           | `straight` Straight lines (default)<br>`smooth`                     |
| `range`   | Time            | `all` Since the beginning (default)<br>`year` Last year             |
| `total`   | Total           | `show` (default)<br>`hide`                                          |
| `axes`    | Scale and dates | `show` (default)<br>`hide`                                          |

Classes: `.card`, `.total`, `.label`, `.area`, `.line`, `.bar`, `.grid`, `.scale`, `.date`

</details>

<details>
<summary><b>Releases</b></summary>

Works for public repositories. Drafts never appear. A title that only repeats the version is left out. New releases appear within half an hour.

| Parameter     | Sets                                                             | Values                                             |
| ------------- | ---------------------------------------------------------------- | -------------------------------------------------- |
| `layout`      | Layout                                                           | `timeline` (default)<br>`list` List, one line each |
| `count`       | Releases. How many to show.                                      | `1`<br>`2`<br>`3` (default)<br>`4`<br>`5`          |
| `titles`      | Titles                                                           | `show` (default)<br>`hide`                         |
| `dates`       | Dates                                                            | `show` (default)<br>`hide`                         |
| `prereleases` | Pre-releases                                                     | `show` (default)<br>`hide`                         |
| `width`       | Width. From 250 to 1000 pixels. Without it, the content decides. | For example `width=460`                            |
| `height`      | Height. From 120 to 600 pixels. Without it, the content decides. | For example `height=212`                           |

Classes: `.card`, `.release`, `.version`, `.title`, `.date`, `.mark`, `.dot`, `.line`

</details>

<details>
<summary><b>Roadmap</b></summary>

Add milestones on GitHub, under Issues and then Milestones, and put issues or pull requests into them. Every closed one moves the bar. Works for public repositories.

| Parameter | Sets                                       | Values                                           |
| --------- | ------------------------------------------ | ------------------------------------------------ |
| `layout`  | Layout                                     | `bars` (default)<br>`rings`                      |
| `count`   | Milestones. What is due first comes first. | `1`<br>`2`<br>`3` (default)<br>`4`<br>`5`<br>`6` |
| `dates`   | Dates                                      | `show` (default)<br>`hide`                       |

Classes: `.card`, `.milestone`, `.name`, `.date`, `.percent`, `.track`, `.progress`

</details>

<details>
<summary><b>Contributors</b></summary>

Works for public repositories. Who has the most commits comes first, and only people with a GitHub account appear. Enter only a name instead of OWNER/REPOSITORY to see who was active in the repositories of an organization or a person in the last year. The list updates every few hours.

| Parameter | Sets                                                                               | Values                                                     |
| --------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `layout`  | Layout                                                                             | `grid` Pictures (default)<br>`list` With names and commits |
| `count`   | People. How many to show at most. If there are more, the last place says how many. | `8`<br>`16` (default)<br>`24`<br>`32`<br>`40`              |
| `bots`    | Bots                                                                               | `show`<br>`hide` (default)                                 |

Classes: `.card`, `.person`, `.picture`, `.name`, `.commits`, `.more`

</details>

<details>
<summary><b>Sponsors</b></summary>

Shows only people who sponsor you in public. Everyone who wants to stay private does not appear and is not counted. A click leads to your page on GitHub Sponsors.

| Parameter | Sets                                                                               | Values                                         |
| --------- | ---------------------------------------------------------------------------------- | ---------------------------------------------- |
| `layout`  | Layout                                                                             | `grid` Pictures (default)<br>`list` With names |
| `count`   | People. How many to show at most. If there are more, the last place says how many. | `8`<br>`16` (default)<br>`24`<br>`32`<br>`40`  |
| `goal`    | Goal                                                                               | `show` (default)<br>`hide`                     |

Classes: `.card`, `.person`, `.picture`, `.name`, `.more`, `.goal`, `.track`, `.progress`

</details>

<details>
<summary><b>Header</b></summary>

| Parameter | Sets                  | Values                                                                     |
| --------- | --------------------- | -------------------------------------------------------------------------- |
| `title`   | Title                 | For example `title=Your%20name%20or%20project`                             |
| `line`    | One sentence below it | For example `line=I%20build%20things%20for%20the%20web`                    |
| `look`    | Look                  | `plain` Only the text (default)<br>`glow` Soft glow<br>`filled` Full color |
| `align`   | Alignment             | `center` Centered (default)<br>`left`                                      |

Classes: `.card`, `.title`, `.line`, `.ground`

</details>

<details>
<summary><b>Badge</b></summary>

Widgetbee asks Shields only for the text of a badge, so everything that works there works here too. New values appear after a few minutes. Your own icons are loaded from their address and not saved.

| Parameter | Sets                                                                                                                                 | Values                                                                    |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| `content` | Your text or a badge from Shields. For example `docs: online`, or the address of any badge on shields.io. Its text stays up to date. | For example `content=docs:%20online`                                      |
| `icon`    | Icon. A name from Simple Icons, such as `npm`, or the address of a small picture.                                                    | For example `icon=npm`                                                    |
| `layout`  | Look                                                                                                                                 | `split` Two parts (default)<br>`filled`<br>`outline`<br>`plain` Only text |
| `size`    | Size                                                                                                                                 | `small`<br>`medium` (default)<br>`large`                                  |
| `colors`  | Color of the value                                                                                                                   | `theme` Theme, but red for problems (default)<br>`badge` Like on Shields  |
| `label`   | Other name on the left. Replaces the name that comes from Shields.                                                                   | For example `label=version`                                               |

Classes: `.card`, `.label-part`, `.value-part`, `.label`, `.value`, `.icon`

</details>

<details>
<summary><b>Tech stack</b></summary>

The logos come from Simple Icons and belong to their brands. Some brands do not allow their logo there. Then you can enter any name, with the address of a picture if you have one. Pictures are not saved.

| Parameter | Sets                                                                                                                                | Values                                                                           |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `items`   | What do you use?. Names from Simple Icons, separated by commas. Anything else gets its first letter, or your own picture with `Name | https://example.com/logo.svg`.                                                   | For example `items=typescript,react,docker` |
| `layout`  | Layout                                                                                                                              | `chips` Next to each other (default)<br>`grid` Large logos<br>`icons` Only logos |
| `colors`  | Colors of the logos                                                                                                                 | `brand` Of the brands (default)<br>`theme` Of the theme                          |
| `boxes`   | Boxes behind the logos                                                                                                              | `show` (default)<br>`hide`                                                       |

Classes: `.card`, `.item`, `.box`, `.icon`, `.name`

</details>

<details>
<summary><b>Blog posts</b></summary>

Enter the address of your blog, Widgetbee recognizes the blog system and finds titles and pictures itself. This works with Ghost, WordPress, Medium, DEV and every other blog with an RSS or Atom feed. New posts appear within an hour.

| Parameter | Sets                                                                                                                     | Values                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `blog`    | Address of your blog. The blog itself or its feed.                                                                       | For example `blog=blog.example.com`                                        |
| `layout`  | Layout                                                                                                                   | `cards` With pictures (default)<br>`list`<br>`featured` Newest post, large |
| `count`   | Posts                                                                                                                    | `1`<br>`2`<br>`3` (default)<br>`4`<br>`5`                                  |
| `heading` | Name of the blog                                                                                                         | `show` (default)<br>`hide`                                                 |
| `dates`   | Dates                                                                                                                    | `show` (default)<br>`hide`                                                 |
| `title`   | Title. The field of the feed, for example `enclosure@url`. Found automatically, and the page lists what your feed has.   | Text                                                                       |
| `image`   | Picture. The field of the feed, for example `enclosure@url`. Found automatically, and the page lists what your feed has. | Text                                                                       |
| `date`    | Date. The field of the feed, for example `enclosure@url`. Found automatically, and the page lists what your feed has.    | Text                                                                       |

Classes: `.card`, `.heading`, `.post`, `.picture`, `.title`, `.date`, `.dot`

</details>

<details>
<summary><b>Typing text</b></summary>

Up to six lines with 60 letters each. People who turned off animations on their device see your first line without movement.

| Parameter | Sets                                                                                    | Values                                                       |
| --------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `lines`   | Your lines, separated by semicolons. Up to six lines with 60 letters each, URL-encoded. | For example `lines=Hi,I%20build%20things;%20I%20like%20bees` |
| `size`    | Size                                                                                    | `small`<br>`medium` (default)<br>`large`                     |
| `align`   | Alignment                                                                               | `left` (default)<br>`center` Centered                        |
| `speed`   | Speed                                                                                   | `slow`<br>`normal` (default)<br>`fast`                       |
| `color`   | Color                                                                                   | `text` Text color (default)<br>`accent` Accent color         |
| `cursor`  | Cursor                                                                                  | `show` (default)<br>`hide`                                   |
| `repeat`  | Start again at the end                                                                  | `show` (default)<br>`hide`                                   |

Classes: `.card`, `.line`, `.cursor`

</details>

<!-- options:end -->

### Your own CSS

Style the card as `.card` and the parts of a widget with the classes above. Every second bar in another color, for example: `.bar:nth-child(2n) { fill: #ff93c4 }`. `.card { stroke-width: 6 }` for example becomes `css=.card%7Bstroke-width%3A6%7D`. Fonts and images from other websites do not load in a README.

## What the numbers mean

- Profile views are image requests, including bots and refreshes. They are not unique visitors and not official GitHub traffic data.
- GitHub serves README images through its own proxy and cache, so some views never reach your instance.
- Counting starts with the first embed. Earlier profile visits cannot be recovered.
- Days are counted in UTC.
- The app stores only daily totals per name. No IP addresses, no cookies and nothing about the people who read your README.
- GitHub stats, contributions, languages, releases and contributors come from the public GitHub API. They are kept in memory for a while before they update. If you connect your profile or organization, they update more often.
- Repository card, Star history, Releases, Contributors and Languages of a single repository only work for public repositories. Private ones look like unknown ones, even if you connect GitHub. Star history adds up the new stars per week that GitHub reports. GitHub does not say who gave them.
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

| Variable                                                            | Default                             | Description                                                                                                                                                              |
| ------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `APP_PORT`                                                          | `3000`                              | Host port used by Docker Compose                                                                                                                                         |
| `REDIS_URL`                                                         | not set                             | Use Redis for storage. Docker Compose sets this for you.                                                                                                                 |
| `DB_PATH`                                                           | `data/counters.sqlite`              | SQLite file, used when `REDIS_URL` is not set                                                                                                                            |
| `HOST`                                                              | `127.0.0.1`                         | Listen address. The container uses `0.0.0.0`.                                                                                                                            |
| `PORT`                                                              | `3000`                              | Listen port                                                                                                                                                              |
| `PUBLIC_URL`                                                        | not set                             | Optional. The address of your instance, for example `https://widgets.example.com`. Turns on link previews with a picture, `/sitemap.xml` and `/robots.txt`.              |
| `NEW_COUNTERS_PER_MINUTE`                                           | `0`, in `compose.coolify.yaml` `60` | Limit for new counters across all visitors. `0` means no limit. Existing counters always keep counting.                                                                  |
| `GITHUB_TOKEN`                                                      | not set                             | Turns on all widgets with data from GitHub. Use a classic token without any scope, it then only sees public data. Only the goal in Sponsors needs the scope `read:user`. |
| `GITHUB_APP_SLUG`, `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_PRIVATE_KEY` | not set                             | Optional, together with `GITHUB_TOKEN`. Lets people [connect their profile or organization](#data-from-github).                                                          |
| `GITHUB_WEBHOOK_SECRET`                                             | not set                             | Optional. Turns on the webhook at `/webhooks/github` for [your GitHub App](#data-from-github).                                                                           |
| `STATUS_URL`, `IMPRINT_URL`, `PRIVACY_URL`                          | not set                             | Optional links in the page footer                                                                                                                                        |
| `OPERATOR_NAME`, `OPERATOR_ADDRESS`, `OPERATOR_EMAIL`               | not set                             | Optional. Together they turn on the pages [Imprint and Privacy](#imprint-and-privacy).                                                                                   |
| `OPERATOR_PHONE`, `OPERATOR_VAT_ID`, `OPERATOR_PROVIDERS`           | not set                             | Optional details for these pages                                                                                                                                         |
| `UMAMI_URL`                                                         | not set                             | Optional. Address of your own Umami for [statistics](#statistics).                                                                                                       |
| `UMAMI_PAGE_ID`, `UMAMI_WIDGETS_ID`                                 | not set                             | Website IDs in Umami for visits of the page and for the use of widgets. Each works on its own.                                                                           |

</details>

Good to know:

- With Docker Compose, counts live in the `redis-data` volume. `docker compose down` keeps it, `docker compose down -v` deletes it. Back it up if the numbers matter to you.
- A crash can lose about the last second of counts.
- If Redis is unavailable, requests return 503 instead of a wrong count.
- SQLite counts are not migrated to Redis.
- Anyone who can reach your instance can create counters and inflate counts. On a public instance, set `NEW_COUNTERS_PER_MINUTE`. Limits per IP address do not work well, because GitHub loads all README images through its own proxy.

### Data from GitHub

All widgets with data from GitHub need a `GITHUB_TOKEN`, for example GitHub stats, Trophies and Releases. All widgets share its limit of 5,000 requests per hour, so numbers are kept for a while. If the limit is used up, people see their last numbers, and new names get no widget until it is free again. For your own profile, the token is all you need.

On an instance for many people, you can also let them connect their profile or organization. Its widgets then use their own limit and update more often, and private repositories can count in GitHub stats and Languages. People install your GitHub App, and GitHub asks them where and for which repositories. To offer this:

1. [Create a GitHub App](https://github.com/settings/apps/new) without a webhook. Allow it for any account. It only needs read access to the repository metadata.
2. Set the setup URL to `https://your-domain/auth/github/installed` and turn on "Redirect on update". Leave "Request user authorization (OAuth) during installation" off.
3. Set `GITHUB_APP_SLUG` to the name in the address of your app, `github.com/apps/NAME`, and `GITHUB_APP_CLIENT_ID` to its client ID.
4. Generate a private key and set `GITHUB_APP_PRIVATE_KEY` to the content of the file in one line: `base64 < your-key.pem | tr -d '\n'`.

A webhook is only needed for a listing in the GitHub Marketplace. Use the address `https://your-domain/webhooks/github`, the content type `application/json` and a long random secret, and set `GITHUB_WEBHOOK_SECRET` to the same secret. After each message, Widgetbee asks GitHub again where the app is installed. It keeps nothing from these messages.

Private contributions do not need this. They count as soon as somebody turns on "Private contributions" on their GitHub profile.

Widgetbee stores nothing about connected accounts. It asks GitHub where the app is installed and keeps tokens in memory for an hour at most. Whoever uninstalls the app on GitHub is disconnected a few minutes later. Version 1.8 and earlier used a login with `GITHUB_APP_CLIENT_SECRET` instead. That variable is no longer needed, the stored access tokens are deleted at the first start, and people have to connect again.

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
| `GET /api/icons?search=:name`                               | no            | Logos with this name as JSON                       |
| `GET /api/readmes/:name`                                    | no            | The public README of a profile or repository       |
| `GET /api/names/:kind/:number`                              | no            | The name behind an account or repository number    |
| `GET /banner.svg`, `/banner.png`, `/showcase.png`           | no            | Pictures with all widgets                          |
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

| Path                | Purpose                                                    |
| ------------------- | ---------------------------------------------------------- |
| `src/server.mjs`    | HTTP server and routes                                     |
| `src/widgets/`      | One file per widget, plus the list of all widgets          |
| `src/stores.mjs`    | SQLite and Redis storage                                   |
| `src/themes.mjs`    | Theme palettes                                             |
| `src/style.mjs`     | Colors, card and CSS that every widget shares              |
| `src/settings.mjs`  | Rules for the settings on the page                         |
| `src/social.mjs`    | Banner, overview and link previews, drawn from the widgets |
| `src/usage.mjs`     | Optional statistics with Umami                             |
| `src/icons.mjs`     | The logos of Simple Icons                                  |
| `templates/`        | Templates of the README creator                            |
| `src/page/`         | The page, built with React and HeroUI                      |
| `test/`             | Tests                                                      |
| `docs/icons.mjs`    | Part of the build, puts all logos into one file            |
| `docs/generate.mjs` | Regenerates the theme pictures                             |
| `docs/readme.mjs`   | Writes the widgets and options into this README            |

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
- Logos from [Simple Icons](https://github.com/simple-icons/simple-icons), texts of badges from [Shields](https://shields.io).

## License

[MIT](LICENSE). This project is independent of GitHub.
