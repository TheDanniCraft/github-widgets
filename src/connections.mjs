import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto';

// Lets people connect their GitHub account through a GitHub App, so that their widgets use their own
// rate limit. They can also choose private repositories that count. The app can not read code.
// Tokens are only stored encrypted.
const TOKEN_URL = 'https://github.com/login/oauth/access_token';

const random = () => randomBytes(32).toString('base64url');

export function githubConnections({
  clientId,
  clientSecret,
  slug,
  store,
  fetch = globalThis.fetch,
  now = Date.now,
}) {
  // A new client secret makes stored tokens unreadable. People then have to connect again.
  const secret = Buffer.from(hkdfSync('sha256', clientSecret, '', 'widgetbee connections', 32));
  const refreshing = new Map();

  // The name is part of the encryption, so an entry can not be moved to another name.
  function encrypt(login, value) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', secret, iv).setAAD(Buffer.from(login));
    const text = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), text]).toString('base64');
  }

  function decrypt(login, saved) {
    const data = Buffer.from(saved, 'base64');
    const decipher = createDecipheriv('aes-256-gcm', secret, data.subarray(0, 12), { authTagLength: 16 })
      .setAAD(Buffer.from(login))
      .setAuthTag(data.subarray(12, 28));
    return JSON.parse(Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]));
  }

  async function read(login) {
    const saved = await store.readConnection(login);
    if (!saved) return;
    try {
      return decrypt(login, saved);
    } catch {
      await store.deleteConnection(login);
    }
  }

  // GitHub reports most mistakes with status 200 and an error field.
  async function requestTokens(parameters) {
    const response = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { Accept: 'application/json', 'User-Agent': 'widgetbee' },
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...parameters }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`GitHub answered with ${response.status}`);
    const answer = await response.json();
    if (!answer.access_token)
      throw Object.assign(new Error('GitHub gave no token'), { refused: Boolean(answer.error) });
    return {
      token: answer.access_token,
      ...(answer.expires_in && { expiresAt: now() + answer.expires_in * 1000 }),
      ...(answer.refresh_token && { refreshToken: answer.refresh_token }),
    };
  }

  const save = (login, tokens) => store.writeConnection(login, encrypt(login, tokens));

  async function refresh(login, { refreshToken }) {
    try {
      const tokens = await requestTokens({ grant_type: 'refresh_token', refresh_token: refreshToken });
      await save(login, tokens);
      return tokens.token;
    } catch (error) {
      // After other failures, the next request tries again.
      if (!error.refused) return;
      // Another instance of the app may have been faster. Otherwise it is expired or taken back on GitHub.
      const latest = await read(login);
      if (latest && latest.refreshToken !== refreshToken) return latest.token;
      await store.deleteConnection(login);
    }
  }

  return {
    // Where to send the browser, and what it has to bring back.
    start() {
      const [state, verifier] = [random(), random()];
      const url = new URL('https://github.com/login/oauth/authorize');
      url.search = new URLSearchParams({
        client_id: clientId,
        state,
        code_challenge: createHash('sha256').update(verifier).digest('base64url'),
        code_challenge_method: 'S256',
      });
      return { url: url.href, state, verifier };
    },

    // Finds out who came back from GitHub. Nothing is stored yet.
    async identify(code, verifier) {
      const tokens = await requestTokens({ code, code_verifier: verifier });
      const response = await fetch('https://api.github.com/user', {
        headers: { Authorization: `Bearer ${tokens.token}`, 'User-Agent': 'widgetbee' },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error(`GitHub answered with ${response.status}`);
      const { login } = await response.json();
      return { login, tokens };
    },

    connect: ({ login, tokens }) => save(login.toLowerCase(), tokens),

    // Where people choose which repositories the app may see, if they have not done that yet.
    async installUrl({ login, tokens }) {
      if (!slug) return;
      const response = await fetch('https://api.github.com/user/installations?per_page=100', {
        headers: { Authorization: `Bearer ${tokens.token}`, 'User-Agent': 'widgetbee' },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return;
      const { installations } = await response.json();
      // An organization that uses the app does not count, its repositories are never shown.
      if (!installations.some(({ account }) => account?.login === login))
        return `https://github.com/apps/${encodeURIComponent(slug)}/installations/new`;
    },

    // Deletes the token here and takes the permission back on GitHub.
    async disconnect({ login, tokens }) {
      await store.deleteConnection(login.toLowerCase());
      const response = await fetch(`https://api.github.com/applications/${clientId}/grant`, {
        method: 'DELETE',
        headers: {
          Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
          'Content-Type': 'application/json',
          'User-Agent': 'widgetbee',
        },
        body: JSON.stringify({ access_token: tokens.token }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error(`GitHub answered with ${response.status}`);
    },

    forget: (login) => store.deleteConnection(login),

    // The token of a connected person, or nothing.
    async token(login) {
      const tokens = await read(login);
      if (!tokens) return;
      if (!tokens.expiresAt || now() < tokens.expiresAt - 60_000) return tokens.token;
      if (!tokens.refreshToken) return void (await store.deleteConnection(login));
      // A refresh token works only once, so requests at the same time share the new one.
      if (!refreshing.has(login))
        refreshing.set(
          login,
          refresh(login, tokens).finally(() => refreshing.delete(login)),
        );
      return refreshing.get(login);
    },
  };
}
