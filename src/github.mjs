// Asks the GitHub GraphQL API. Connected people use their own token and get fresh numbers more often.
// Everybody else shares one token and its hourly limit of 5,000 requests, so answers stay in memory longer.
const MINUTE = 60_000;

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
  } = {},
) {
  const cache = new Map();
  let windowStart = -Infinity;
  let used = 0;

  // ask(token, isOwn) makes the requests, count says how many they are.
  async function request(owner, count, ask) {
    const own = await connections?.token(owner);
    if (own)
      try {
        return { data: await ask(own, true), freshFor: connectedFreshFor };
      } catch (error) {
        if (error.status === 401) await connections.forget(owner);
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
    if (!response.ok)
      throw Object.assign(new Error(`GitHub answered with ${response.status}`), { status: response.status });
    return response.json();
  }

  // pick turns the response into what the widget needs. Only that is kept.
  // owner is the person the widget belongs to, in lower case.
  // ownVariables are only used with the token of that person, for what the shared one must not show.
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
