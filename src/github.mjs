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

  async function request(query, variables, owner, ownVariables) {
    const own = await connections?.token(owner);
    if (own)
      try {
        return {
          data: await send(own, query, { ...variables, ...ownVariables }),
          freshFor: connectedFreshFor,
        };
      } catch (error) {
        if (error.status === 401) await connections.forget(owner);
      }
    if (now() - windowStart >= MINUTE) [windowStart, used] = [now(), 0];
    if (used >= requestsPerMinute) throw new Error('Too many GitHub requests');
    used++;
    return { data: await send(token, query, variables), freshFor };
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

  // pick turns the response into what the widget needs. Only that is kept.
  // owner is the person the widget belongs to, in lower case.
  // ownVariables are only used with the token of that person, for what the shared one must not show.
  async function github(owner, query, variables, pick = (data) => data, ownVariables) {
    const key = JSON.stringify([owner, query, variables]);
    const entry = cache.get(key) || {};
    if (entry.pending) return entry.pending;
    if (now() < entry.retryAt) return entry.value;
    const save = (values) => {
      cache.delete(key);
      cache.set(key, values);
      if (cache.size > maxEntries) cache.delete(cache.keys().next().value);
    };
    const pending = request(query, variables, owner, ownVariables).then(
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
