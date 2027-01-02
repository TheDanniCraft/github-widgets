// Part of "npm run build": writes the logos of Simple Icons into one file for the server.
import { mkdirSync, writeFileSync } from 'node:fs';
import { collectIcons } from '../src/icons.mjs';

const folder = new URL('../dist/', import.meta.url);
mkdirSync(folder, { recursive: true });
writeFileSync(new URL('icons.json', folder), JSON.stringify(await collectIcons()));
