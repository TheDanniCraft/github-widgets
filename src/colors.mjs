// Pure helpers for colors. Shared by the server and the page.
export const luminance = (hex) => {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex;
  const [r, g, b] = [1, 3, 5]
    .map((index) => parseInt(full.slice(index, index + 2), 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function contrast(first, second) {
  const [dark, light] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

// Dark or light letters, whatever is easier to read on this color.
export const letterColor = (ground) =>
  contrast('#ffffff', ground) >= contrast('#1f2328', ground) ? '#ffffff' : '#1f2328';
