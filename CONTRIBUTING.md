# Contributing

Issues and pull requests are welcome. Run `npm test` before opening a pull request.

## Add a widget

1. Create `widgets/your-widget.mjs` with a default export as shown below.
2. Add it to the `widgets` list in `widgets/index.mjs`.

That is all. The embed URL, the preview, the gallery tile and the configuration page come from this definition.

```js
import {themes, themeOptions} from '../themes.mjs';

export default {
  id: 'greeting',                 // Used for /preview/greeting.svg
  path: 'hello',                  // Embed URL: /hello/:name. Never change it after a release.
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
  settings: [{name: 'theme', label: 'Theme', choices: 'themes'}],

  // Turns query parameters into safe values. They come from the public URL, so validate them.
  options: themeOptions,

  // Loads the data. views(key) counts one view on embeds and only reads on previews.
  // Prefix the key so widgets do not share counters.
  load: ({name, views}) => views(`greeting:${name.toLowerCase()}`),

  // Returns the SVG. Escape any text that does not come from your own code.
  render: ({total}, {name, theme}) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="210" height="40"><text y="24" fill="${themes[theme].text}">Hi from ${name}, ${total} times</text></svg>`,
};
```

`name` contains only letters, numbers, `_` and `-`, so it is safe to use in the SVG. Keep backgrounds transparent, and remember that GitHub loads the SVG as an image: scripts, external fonts and external images do not work.
