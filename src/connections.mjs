import { createPrivateKey, sign } from 'node:crypto';

// People install a GitHub App on their profile or an organization, and GitHub asks them where. The widgets of
// that account then use its own rate limit, and the private repositories that were chosen count
// in GitHub stats and Languages.
// The app can not read code. Nothing is stored: GitHub knows where the app is installed.
const API = 'https://api.github.com';
const MINUTE = 60_000;

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

// Many hosts only take one line, so the key may also have \n instead of line breaks or be encoded as base64.
function readKey(text) {
  const key = text.includes('-----BEGIN') ? text : Buffer.from(text, 'base64').toString();
  try {
    return createPrivateKey(key.replaceAll('\\n', '\n'));
  } catch {
    // The original error could contain parts of the key.
    throw new Error('GITHUB_APP_PRIVATE_KEY is not a valid private key');
  }
}

export function githubConnections({
  clientId,
  privateKey,
  slug,
  fetch = globalThis.fetch,
  now = Date.now,
  freshFor = 5 * MINUTE,
  retryAfter = 2500,
}) {
  const key = readKey(privateKey);
  let installations = new Map(); // The name of the account in lower case and its installation.
  let loadedAt = -Infinity;
  let loading;
  const tokens = new Map();

  // Proves for some minutes that a request comes from the app itself.
  function appToken() {
    const seconds = Math.floor(now() / 1000);
    const text = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iat: seconds - 60, exp: seconds + 540, iss: clientId })}`;
    return `${text}.${sign('RSA-SHA256', Buffer.from(text), key).toString('base64url')}`;
  }

  async function request(path, options) {
    const response = await fetch(API + path, {
      ...options,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${appToken()}`,
        'User-Agent': 'widgetbee',
        'X-GitHub-Api-Version': '2026-03-10',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`GitHub answered with ${response.status}`);
    return response.json();
  }

  async function load() {
    const found = new Map();
    for (let page = 1; ; page++) {
      const list = await request(`/app/installations?per_page=100&page=${page}`);
      for (const { id, account, updated_at, suspended_at } of list)
        if (account?.login && !suspended_at)
          found.set(account.login.toLowerCase(), {
            id,
            login: account.login,
            changedAt: Date.parse(updated_at),
          });
      if (list.length < 100) break;
    }
    installations = found;
  }

  // One list for everyone, so GitHub is not asked about every name. Without an answer, the last list stays.
  function update(maxAge) {
    if (now() - loadedAt < maxAge) return loading;
    loadedAt = now();
    loading = load()
      .catch(() => console.error('GitHub did not say where the app is installed'))
      .finally(() => (loading = undefined));
    return loading;
  }

  async function createToken(id) {
    const { token, expires_at } = await request(`/app/installations/${id}/access_tokens`, { method: 'POST' });
    return { token, expiresAt: Date.parse(expires_at) };
  }

  return {
    // Where GitHub asks for the profile or organization. Also the place to change or remove it later.
    url: `https://github.com/apps/${encodeURIComponent(slug)}/installations/new`,

    // Finds out which account was just connected, or nothing if the app is not installed there.
    // Anyone can call this with any id, so it only tells names that changed a moment ago.
    async installed(id) {
      const find = () => [...installations.values()].find((installation) => String(installation.id) === id);
      await update(2000);
      if (!find()) {
        // The list may be a second too old.
        await new Promise((resolve) => setTimeout(resolve, retryAfter));
        await update(2000);
      }
      const found = find();
      return found && { login: Math.abs(now() - found.changedAt) < 10 * MINUTE ? found.login : undefined };
    },

    forget: (login) => tokens.delete(login),

    // Something changed on GitHub, so the next request gets a new list.
    outdated: () => void (loadedAt = Math.min(loadedAt, now() - freshFor)),

    // The token of a connected account, or nothing. It never fails, because the shared token can help out.
    async token(login) {
      await update(freshFor);
      const installation = installations.get(login);
      if (!installation) return void tokens.delete(login);
      const known = tokens.get(login);
      if (known?.id === installation.id && (known.pending || now() < known.expiresAt - 5 * MINUTE))
        return known.pending || known.token;
      // Requests at the same time share the new one.
      const pending = createToken(installation.id).then(
        (created) => {
          tokens.set(login, { id: installation.id, ...created });
          return created.token;
        },
        () => void tokens.delete(login),
      );
      tokens.set(login, { id: installation.id, pending });
      return pending;
    },
  };
}
