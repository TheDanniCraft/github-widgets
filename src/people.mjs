import { escapeText } from './svg.mjs';

// Small helpers for widgets that show people.

// The picture of a person, or the first letter of the name.
export function avatar({ name, picture }, index, x, y, radius, accent) {
  const circle = `cx="${x}" cy="${y}" r="${radius}"`;
  if (!picture)
    return `<circle class="picture" ${circle} fill="${accent}" opacity=".2"/><text x="${x}" y="${(y + radius * 0.32).toFixed(1)}" font-size="${(radius * 0.9).toFixed(1)}" font-weight="700" text-anchor="middle" fill="${accent}">${escapeText(name.slice(0, 1).toUpperCase())}</text>`;
  return `<clipPath id="person-${index}"><circle ${circle}/></clipPath><image class="picture" x="${x - radius}" y="${y - radius}" width="${radius * 2}" height="${radius * 2}" clip-path="url(#person-${index})" href="${escapeText(picture)}"/>`;
}

export const more = (rest, x, y, radius, text) =>
  `<g class="more"><circle cx="${x}" cy="${y}" r="${radius}" fill="${text}" opacity=".12"/><text x="${x}" y="${y + 4}" font-size="12" font-weight="700" text-anchor="middle">${rest}</text></g>`;

// Round pictures in rows, and at the end how many more there are.
const PER_ROW = 8;
export const gridHeight = (places) => Math.ceil(places / PER_ROW) * 56 - 4;
export function grid(shown, rest, { text, accent }) {
  const place = (index) => [24 + (index % PER_ROW) * 56, 26 + Math.floor(index / PER_ROW) * 56];
  return (
    shown
      .map(
        (person, index) =>
          `<g class="person"><title>${escapeText(person.name)}</title>${avatar(person, index, ...place(index), 23, accent)}</g>`,
      )
      .join('') + (rest && more(rest, ...place(shown.length), 23, text))
  );
}

// Example pictures with a pattern, like GitHub has them for people without a picture.
export function pattern(index) {
  const color = ['#8839ef', '#1e66f5', '#179299', '#df8e1d', '#e64553', '#40a02b', '#ea76cb'][index % 7];
  const cells = Array.from({ length: 15 }, (_, cell) => {
    if (((index + 3) * (cell + 7) * 2654435761) % 4294967296 < 2_000_000_000) return '';
    const [column, row] = [cell % 3, Math.floor(cell / 3)];
    return `M${column + 1} ${row + 1}h1v1h-1zM${5 - column} ${row + 1}h1v1h-1z`;
  });
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 7 7" shape-rendering="crispEdges"><path fill="#eceef1" d="M0 0h7v7H0z"/><path fill="${color}" d="${cells.join('')}"/></svg>`)}`;
}
