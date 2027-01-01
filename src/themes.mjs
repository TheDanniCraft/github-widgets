import { communityThemes } from './community-themes.mjs';
// Shared semantic tokens for every widget. Themes have no background, except when a gradient is the theme.
const originalThemes = {
  classic: { name: 'Classic', accent: '#62ad65', text: '#808080', source: null },
  dracula: { name: 'Dracula', accent: '#bd93f9', text: '#f8f8f2', source: 'https://draculatheme.com/spec' },
  'catppuccin-mocha': {
    name: 'Catppuccin Mocha',
    accent: '#cba6f7',
    text: '#cdd6f4',
    source: 'https://catppuccin.com/palette/',
  },
  'catppuccin-macchiato': {
    name: 'Catppuccin Macchiato',
    accent: '#c6a0f6',
    text: '#cad3f5',
    source: 'https://catppuccin.com/palette/',
  },
  'catppuccin-frappe': {
    name: 'Catppuccin Frappé',
    accent: '#ca9ee6',
    text: '#c6d0f5',
    source: 'https://catppuccin.com/palette/',
  },
  'catppuccin-latte': {
    name: 'Catppuccin Latte',
    accent: '#8839ef',
    text: '#4c4f69',
    source: 'https://catppuccin.com/palette/',
  },
  nord: {
    name: 'Nord',
    accent: '#88c0d0',
    text: '#d8dee9',
    source: 'https://www.nordtheme.com/docs/colors-and-palettes/',
  },
};

export const themes = { ...originalThemes, ...communityThemes };

export function resolveTheme(name) {
  return Object.hasOwn(themes, name) ? name : 'classic';
}

// Theme settings shared by all widgets: ?theme= and optional ?accent= and ?text= without #.
export function themeOptions(params) {
  const theme = resolveTheme(params.get('theme'));
  const color = (name) =>
    /^[0-9a-f]{6}$/i.test(params.get(name) || '') ? `#${params.get(name)}` : themes[theme][name];
  return { theme, accent: color('accent'), text: color('text'), gradient: themes[theme].gradient };
}
