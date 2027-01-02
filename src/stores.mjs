import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createClient } from 'redis';
import { weekDays } from './days.mjs';

export function sqliteStore(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS hits (id TEXT NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(id,day));
    CREATE TABLE IF NOT EXISTS connections (login TEXT PRIMARY KEY, data TEXT NOT NULL);`);
  const bump = db.prepare('INSERT INTO hits VALUES(?,?,1) ON CONFLICT(id,day) DO UPDATE SET count=count+1');
  const stats = db.prepare(
    'SELECT COALESCE(SUM(count),0) AS total, COALESCE(SUM(CASE WHEN day=? THEN count ELSE 0 END),0) AS today FROM hits WHERE id=?',
  );
  const history = db.prepare('SELECT day,count FROM hits WHERE id=? AND day>=? AND day<=? ORDER BY day');
  return {
    async hit(id, day, increment) {
      if (increment) bump.run(id, day);
      return { ...stats.get(day, id), history: history.all(id, weekDays(day)[0], day) };
    },
    async readConnection(login) {
      return db.prepare('SELECT data FROM connections WHERE login=?').get(login)?.data;
    },
    async writeConnection(login, data) {
      db.prepare('INSERT OR REPLACE INTO connections VALUES(?,?)').run(login, data);
    },
    // Everything except the entries of the app itself, which start with a colon.
    async deleteConnections() {
      db.exec("DELETE FROM connections WHERE login NOT LIKE ':%'");
    },
    async healthy() {
      db.prepare('SELECT 1').get();
    },
    async close() {
      db.close();
    },
  };
}

// One hash per widget ID. Lua keeps total + daily increments atomic across app replicas.
const HIT = `
  if ARGV[2] == '1' then
    redis.call('HINCRBY', KEYS[1], 'total', 1)
    redis.call('HINCRBY', KEYS[1], ARGV[1], 1)
  end
  local result = {redis.call('HGET', KEYS[1], 'total') or '0', redis.call('HGET', KEYS[1], ARGV[1]) or '0'}
  for i = 3, #ARGV do
    result[#result + 1] = redis.call('HGET', KEYS[1], ARGV[i]) or '0'
  end
  return result
`;
const connectionKey = (login) => `widgets:connections:{${login}}`;

export async function redisStore(url) {
  const client = createClient({
    url,
    disableOfflineQueue: true,
    socket: {
      connectTimeout: 5000,
      reconnectStrategy: (retries) => Math.min(100 * 2 ** Math.min(retries, 5), 3000),
    },
  });
  client.on('error', () => console.error('Redis connection error'));
  await client.connect();
  return {
    async hit(id, day, increment) {
      const days = weekDays(day);
      const result = await client.eval(HIT, {
        keys: [`widgets:views:{${id}}`],
        arguments: [day, increment ? '1' : '0', ...days],
      });
      return {
        total: Number(result[0]),
        today: Number(result[1]),
        history: days.map((day, index) => ({ day, count: Number(result[index + 2]) })),
      };
    },
    async readConnection(login) {
      return (await client.get(connectionKey(login))) ?? undefined;
    },
    async writeConnection(login, data) {
      await client.set(connectionKey(login), data);
    },
    async deleteConnections() {
      for await (const keys of client.scanIterator({ MATCH: 'widgets:connections:*', COUNT: 1000 })) {
        const old = keys.filter((key) => !key.startsWith('widgets:connections:{:'));
        if (old.length) await client.del(old);
      }
    },
    async healthy() {
      await client.ping();
    },
    async close() {
      client.destroy();
    },
  };
}
