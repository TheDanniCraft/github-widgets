// Reads READMEs that everybody can see. No token is sent, so nothing private can get out.
const MAX_SIZE = 500_000;

// The README of a repository, or the one on the page of a person or an organization, and where it is.
export async function readReadme(name, fetch = globalThis.fetch) {
  const places = name.includes('/')
    ? [[name, '']]
    : [
        [`${name}/${name}`, ''],
        [`${name}/.github`, 'profile/'],
      ];
  for (const [repository, folder] of places)
    for (const file of ['README.md', 'readme.md']) {
      const path = folder + file;
      const response = await fetch(`https://raw.githubusercontent.com/${repository}/HEAD/${path}`, {
        headers: { 'User-Agent': 'widgetbee' },
        signal: AbortSignal.timeout(8000),
      });
      if (response.status === 404) continue;
      if (!response.ok || Number(response.headers.get('content-length')) > MAX_SIZE)
        throw new Error(`GitHub answered with ${response.status}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length > MAX_SIZE) throw new Error('This README is too large');
      return { text: bytes.toString(), repository, path };
    }
  return undefined;
}
