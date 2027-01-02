import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';
import sponsors from '../src/widgets/sponsors.mjs';

test('no widget needs a token with more rights to show an organization', async () => {
  const folder = new URL('../src/widgets/', import.meta.url);
  for (const file of await readdir(folder))
    assert.doesNotMatch(
      await readFile(new URL(file, folder), 'utf8'),
      /\.\.\. on Organization\b|\borganization\(/,
      `${file}: GitHub answers only tokens with read:org. Ask for an Actor or a RepositoryOwner instead.`,
    );
});

test('sponsors appear without the right to read the goal', async () => {
  const sponsorEntity = { login: 'bob', avatarUrl: 'https://avatars.githubusercontent.com/u/1' };
  const load = async (mayReadGoal, params = '') => {
    const asked = [];
    const github = async (query, variables, pick) => {
      const isGoal = query.includes('sponsorsListing');
      asked.push(isGoal ? 'goal' : 'people');
      if (isGoal && !mayReadGoal) throw new Error('GitHub request failed');
      return pick({
        owner: isGoal
          ? { sponsorsListing: { activeGoal: { title: '$15 per month', percentComplete: 40 } } }
          : { sponsorshipsAsMaintainer: { totalCount: 1, nodes: [{ sponsorEntity }] } },
      });
    };
    github.avatars = async (people) => people;
    const options = sponsors.options(new URLSearchParams(params));
    const data = await sponsors.load({ name: 'Alice', options, github });
    return {
      asked,
      data,
      svg: sponsors.render(data, { ...options, name: 'Alice', text: '#000', accent: '#fc0' }),
    };
  };

  const allowed = await load(true);
  assert.deepEqual(allowed.data.goal, { title: '$15 per month', share: 0.4 });
  assert.match(allowed.svg, /\$15 per month/);

  const refused = await load(false);
  assert.equal(refused.data.goal, undefined);
  assert.match(refused.svg, /bob/);

  assert.deepEqual((await load(true, 'goal=hide')).asked, ['people']);
});
