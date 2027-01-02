import { createHmac, timingSafeEqual } from 'node:crypto';

// GitHub tells here when somebody installs or removes the app, also through the Marketplace. Only messages with a
// valid signature count. They contain names of people, so nothing of them is read, kept or written to the log.
const MAX_BYTES = 1_000_000;

async function readBody(req) {
  const parts = [];
  let size = 0;
  for await (const part of req) {
    size += part.length;
    if (size > MAX_BYTES) return;
    parts.push(part);
  }
  return Buffer.concat(parts);
}

// Gives back the status for the answer.
export async function receiveWebhook(req, secret) {
  const body = await readBody(req);
  if (!body) return 413;
  const expected = Buffer.from(`sha256=${createHmac('sha256', secret).update(body).digest('hex')}`);
  const given = Buffer.from(req.headers['x-hub-signature-256'] || '');
  return given.length === expected.length && timingSafeEqual(given, expected) ? 204 : 401;
}
