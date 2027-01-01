import {communityThemes} from './community-themes.mjs';
// Shared semantic tokens for every widget. No background tokens are exposed.
const originalThemes = {
  classic: {name: 'Classic', accent: '#62ad65', text: '#808080', preview: '#eeeeee', source: null},
  dracula: {name: 'Dracula', accent: '#bd93f9', text: '#f8f8f2', preview: '#282a36', source: 'https://draculatheme.com/spec'},
  'catppuccin-mocha': {name: 'Catppuccin Mocha', accent: '#cba6f7', text: '#cdd6f4', preview: '#1e1e2e', source: 'https://catppuccin.com/palette/'},
  'catppuccin-macchiato': {name: 'Catppuccin Macchiato', accent: '#c6a0f6', text: '#cad3f5', preview: '#24273a', source: 'https://catppuccin.com/palette/'},
  'catppuccin-frappe': {name: 'Catppuccin Frappé', accent: '#ca9ee6', text: '#c6d0f5', preview: '#303446', source: 'https://catppuccin.com/palette/'},
  'catppuccin-latte': {name: 'Catppuccin Latte', accent: '#8839ef', text: '#4c4f69', preview: '#eff1f5', source: 'https://catppuccin.com/palette/'},
  nord: {name: 'Nord', accent: '#88c0d0', text: '#d8dee9', preview: '#2e3440', source: 'https://www.nordtheme.com/docs/colors-and-palettes/'},
};

export const themes = Object.fromEntries(Object.entries({...originalThemes,...communityThemes}).map(([id,{preview,...palette}])=>[id,palette]));

const aliases = {forest:'classic',ocean:'nord',dusk:'dracula',ember:'classic',mono:'classic',light:'classic',dark:'classic',catppuccin:'catppuccin-mocha'};

export function resolveTheme(name) {
  return Object.hasOwn(themes,name) ? name : (Object.hasOwn(aliases,name) ? aliases[name] : 'classic');
}

// Theme settings shared by all widgets: ?theme= and an optional ?accent= without #.
export function themeOptions(params) {
  const theme=resolveTheme(params.get('theme'));
  const accent=/^[0-9a-f]{6}$/i.test(params.get('accent')||'') ? `#${params.get('accent')}` : themes[theme].accent;
  return {theme,accent};
}
