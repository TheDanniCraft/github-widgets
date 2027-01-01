// Asks the GitHub GraphQL API with one token for everyone. Answers stay in memory for a while, so that
// a popular README does not use up the hourly limit of 5,000 requests.
const MINUTE = 60_000;

export function githubClient(
  token,
  {
    fetch = globalThis.fetch,
    now = Date.now,
    freshFor = 15 * MINUTE,
    usableFor = 24 * 60 * MINUTE,
    requestsPerMinute = 80,
    maxEntries = 2000,
  } = {},
) {
  const cache = new Map();
  let windowStart = -Infinity;
  let used = 0;

  async function request(query, variables, pick) {
    if (now() - windowStart >= MINUTE) [windowStart, used] = [now(), 0];
    if (used >= requestsPerMinute) throw new Error('Too many GitHub requests');
    used++;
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
    if (!response.ok) throw new Error(`GitHub answered with ${response.status}`);
    const { data, errors = [] } = await response.json();
    // An unknown user is an answer. Everything else is a failure.
    if (!data || errors.some(({ type }) => type !== 'NOT_FOUND')) throw new Error('GitHub request failed');
    return pick(data);
  }

  // pick turns the response into what the widget needs. Only that is kept.
  return async function github(query, variables, pick = (data) => data) {
    const key = JSON.stringify([query, variables]);
    const entry = cache.get(key) || {};
    if (entry.pending) return entry.pending;
    if (now() < entry.retryAt) return entry.value;
    const save = (values) => {
      cache.delete(key);
      cache.set(key, values);
      if (cache.size > maxEntries) cache.delete(cache.keys().next().value);
    };
    const pending = request(query, variables, pick).then(
      (value) => {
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
  };
}
