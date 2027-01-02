// Asks the GitHub GraphQL API. Connected accounts use their own token and get fresh numbers more often.
// Everybody else shares one token and its hourly limit of 5,000 requests, so answers stay in memory longer.
const MINUTE = 60_000;
// Twice as large as shown, for sharp screens.
const AVATAR_SIZE = 96;
const MAX_AVATAR = 64 * 1024;

export function githubClient(
  token,
  {
    fetch = globalThis.fetch,
    now = Date.now,
    connections,
    freshFor = 30 * MINUTE,
    connectedFreshFor = 5 * MINUTE,
    usableFor = 24 * 60 * MINUTE,
    requestsPerMinute = 80,
    maxEntries = 2000,
    maxAvatars = 1000,
  } = {},
) {
  const cache = new Map();
  const avatars = new Map();
  let windowStart = -Infinity;
  let used = 0;

  // ask(token, isOwn) makes the requests, count says how many they are.
  async function request(owner, count, ask) {
    const own = await connections?.token(owner);
    if (own)
      try {
        return { data: await ask(own, true), freshFor: connectedFreshFor };
      } catch (error) {
        if (error.status === 401) connections.forget(owner);
      }
    if (now() - windowStart >= MINUTE) [windowStart, used] = [now(), 0];
    if (used + count > requestsPerMinute) throw new Error('Too many GitHub requests');
    used += count;
    return { data: await ask(token, false), freshFor };
  }

  async function send(token, query, variables) {
    const response = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'widgetbee',
      },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok)
      throw Object.assign(new Error(`GitHub answered with ${response.status}`), { status: response.status });
    const { data, errors = [] } = await response.json();
    // An unknown user is an answer. Everything else is a failure.
    if (!data || errors.some(({ type }) => type !== 'NOT_FOUND')) throw new Error('GitHub request failed');
    return data;
  }

  async function read(token, path) {
    const response = await fetch(`https://api.github.com${path}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'User-Agent': 'widgetbee',
        'X-GitHub-Api-Version': '2026-03-10',
      },
      signal: AbortSignal.timeout(8000),
    });
    // GitHub does not count everything in huge repositories. That is an answer and not a failure.
    if (response.status === 403 && /too large/i.test(await response.text())) return null;
    if (!response.ok)
      throw Object.assign(new Error(`GitHub answered with ${response.status}`), { status: response.status });
    // An empty repository has no contributors and answers without a body.
    return response.status === 204 ? [] : response.json();
  }

  // Profile pictures as data, because a widget can not load them itself. They are public, so no token is sent.
  // Without a picture, a widget can show something else.
  async function readAvatar(address) {
    const url = URL.parse(address || '');
    if (url?.origin !== 'https://avatars.githubusercontent.com') return undefined;
    url.searchParams.set('s', AVATAR_SIZE);
    const known = avatars.get(url.href);
    if (known && now() < known.retryAt) return known.picture;
    const response = await fetch(url.href, {
      headers: { 'User-Agent': 'widgetbee' },
      signal: AbortSignal.timeout(4000),
    });
    const type = response.headers.get('content-type')?.match(/^image\/(?:png|jpeg|gif|webp)\b/)?.[0];
    const isSmall = Number(response.headers.get('content-length')) <= MAX_AVATAR;
    const body = response.ok && type && isSmall && Buffer.from(await response.arrayBuffer());
    if (!body || body.length > MAX_AVATAR) return undefined;
    const picture = `data:${type};base64,${body.toString('base64')}`;
    avatars.delete(url.href);
    avatars.set(url.href, { picture, retryAt: now() + 24 * 60 * MINUTE });
    if (avatars.size > maxAvatars) avatars.delete(avatars.keys().next().value);
    return picture;
  }

  // pick turns the response into what the widget needs. Only that is kept.
  // owner is the person or organization the widget belongs to, in lower case.
  // ownVariables are only used with the token of that account, for what the shared one must not show.
  const github = (owner, query, variables, pick = (data) => data, ownVariables) =>
    keep(JSON.stringify([owner, query, variables]), pick, () =>
      request(owner, 1, (token, isOwn) =>
        send(token, query, isOwn ? { ...variables, ...ownVariables } : variables),
      ),
    );

  // For what only the REST API has. Asks for all paths at once, pick gets the list of answers.
  github.read = (owner, paths, pick, { freshFor } = {}) =>
    keep(JSON.stringify([owner, paths]), pick, async () => {
      const answer = await request(owner, paths.length, (token) =>
        Promise.all(paths.map((path) => read(token, path))),
      );
      return { ...answer, ...(freshFor && { freshFor }) };
    });

  // Adds the picture of every person from the address in avatar.
  github.avatars = (people) =>
    Promise.all(
      people.map(async ({ avatar, ...person }) => ({
        ...person,
        picture: await readAvatar(avatar).catch(() => undefined),
      })),
    );

  async function keep(key, pick, load) {
    const entry = cache.get(key) || {};
    if (entry.pending) return entry.pending;
    if (now() < entry.retryAt) return entry.value;
    const save = (values) => {
      cache.delete(key);
      cache.set(key, values);
      if (cache.size > maxEntries) cache.delete(cache.keys().next().value);
    };
    const pending = load().then(
      ({ data, freshFor }) => {
        const value = pick(data);
        save({ value, loadedAt: now(), retryAt: now() + freshFor });
        return value;
      },
      (error) => {
        // Old numbers are better than a broken image.
        if (now() - entry.loadedAt < usableFor) {
          save({ ...entry, retryAt: now() + MINUTE });
          return entry.value;
        }
        cache.delete(key);
        throw error;
      },
    );
    save({ ...entry, pending });
    return pending;
  }

  // After connecting, the next request gets new numbers.
  github.refresh = (owner) => {
    for (const key of cache.keys()) if (JSON.parse(key)[0] === owner) cache.delete(key);
  };
  return github;
}
