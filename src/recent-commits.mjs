// The public commits of the last year. Several widgets count something in them.
const YEAR = 365 * 24 * 60 * 60_000;
const REPOSITORIES = 8;

const PLACES = `query ($login: String!) {
  owner: repositoryOwner(login: $login) {
    repositories(first: ${REPOSITORIES}, privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false, orderBy: { field: PUSHED_AT, direction: DESC }) {
      nodes { nameWithOwner }
    }
    ... on User {
      id
      contributionsCollection {
        commitContributionsByRepository(maxRepositories: 25) { repository { nameWithOwner isPrivate } }
      }
    }
  }
}`;

const pickPlaces = ({ owner }) =>
  owner && {
    author: owner.id,
    theirs: owner.repositories.nodes.map(({ nameWithOwner }) => nameWithOwner),
    workedOn: owner.contributionsCollection?.commitContributionsByRepository
      .filter(({ repository }) => !repository.isPrivate)
      .map(({ repository }) => repository.nameWithOwner)
      .slice(0, REPOSITORIES),
  };

// Up to 100 commits from each of the most active repositories, without bots. name is a person, an organization or a
// repository. own: for a person, only what they committed themselves, wherever that was.
// Returns nothing for a name that does not exist.
export async function recentCommits(github, name, { own = false } = {}) {
  const wanted = name.toLowerCase();
  const [login, repository] = wanted.split('/');
  const found = repository ? { theirs: [wanted] } : await github(PLACES, { login }, pickPlaces);
  if (!found) return undefined;
  const author = own && found.author;
  const places = (own && found.workedOn) || found.theirs;
  if (!places.length) return [];
  const variables = {
    // The same start for the whole day, so that the answer can be kept.
    since: `${new Date(Date.now() - YEAR).toISOString().slice(0, 10)}T00:00:00Z`,
    ...(author && { author }),
  };
  places.forEach((place, index) => {
    [variables[`owner${index}`], variables[`name${index}`]] = place.split('/');
  });
  const query = `query ($since: GitTimestamp!${author ? ', $author: ID!' : ''}, ${places
    .map((_, index) => `$owner${index}: String!, $name${index}: String!`)
    .join(', ')}) {
    ${places
      .map(
        (_, index) => `r${index}: repository(owner: $owner${index}, name: $name${index}) {
      isPrivate
      defaultBranchRef { target { ... on Commit {
        history(first: 100, since: $since${author ? ', author: { id: $author }' : ''}) {
          nodes { author { date name user { login avatarUrl } } }
        }
      } } }
    }`,
      )
      .join('\n')}
  }`;
  return github(query, variables, (answer) => {
    // The token of a connected account may see private repositories. Everyone can see the widget, so they stay out.
    const repositories = Object.values(answer).filter((found) => found && !found.isPrivate);
    if (!repositories.length) return undefined;
    return repositories
      .flatMap(({ defaultBranchRef }) => defaultBranchRef?.target.history?.nodes || [])
      .filter(({ author }) => author && !/\[bot\]$/i.test(author.name || ''))
      .map(({ author: { date, user } }) => ({ date, login: user?.login, avatar: user?.avatarUrl }));
  });
}
