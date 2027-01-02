import { readFile } from 'node:fs/promises';

// The logos of Simple Icons. "npm run build" writes them into one file, so that the server needs no package
// for them. While developing, they come from the package itself.
const file = new URL('../dist/icons.json', import.meta.url);

// slug: [name, color, path]. The paths are 24 by 24.
export const collectIcons = async () =>
  Object.fromEntries(
    Object.values(await import('simple-icons')).map(({ slug, title, hex, path }) => [
      slug,
      [title, `#${hex.toLowerCase()}`, path],
    ]),
  );

const plain = (text) =>
  text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9+#]/g, '');

// Names that people use and that are not the name of the brand.
const alsoCalled = {
  js: 'javascript',
  ts: 'typescript',
  node: 'nodedotjs',
  nodejs: 'nodedotjs',
  next: 'nextdotjs',
  nextjs: 'nextdotjs',
  vue: 'vuedotjs',
  vuejs: 'vuedotjs',
  nuxt: 'nuxt',
  tailwind: 'tailwindcss',
  postgres: 'postgresql',
  golang: 'go',
  'c++': 'cplusplus',
  html: 'html5',
  k8s: 'kubernetes',
  java: 'openjdk',
};

let loading;
const load = () =>
  (loading ??= readFile(file, 'utf8')
    .then(JSON.parse, collectIcons)
    .then((icons) => {
      const all = new Map(
        Object.entries(icons).map(([slug, [name, color, path]]) => [slug, { slug, name, color, path }]),
      );
      const byName = new Map([...all.values()].map((icon) => [plain(icon.name), icon]));
      return { all, byName };
    })
    .catch((error) => {
      loading = undefined;
      throw error;
    }));

// The logo with this name, or nothing.
export async function findIcon(text) {
  const { all, byName } = await load();
  const name = plain(text);
  return all.get(alsoCalled[name]) || all.get(text.toLowerCase()) || byName.get(name);
}

export async function searchIcons(text, limit = 24) {
  const { all } = await load();
  const words = plain(text);
  if (!words) return [];
  const known = alsoCalled[words];
  return [...all.values()]
    .map((icon) => {
      const name = plain(icon.name);
      const rank =
        icon.slug === known || name === words ? 0 : name.startsWith(words) ? 1 : name.includes(words) ? 2 : 3;
      return { icon, rank: rank + name.length / 1000 };
    })
    .filter(({ rank }) => rank < 3)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map(({ icon }) => icon);
}
