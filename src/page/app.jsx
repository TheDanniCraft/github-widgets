import { useEffect, useState } from 'react';
import { Accordion, Button, Dropdown, Label, Link, Spinner } from '@heroui/react';
import { Builder } from './builder.jsx';
import { readLogin } from './connect.jsx';
import { rememberedName, rememberName } from './embed.mjs';
import { BadgeCreator, ReadmeCreator } from './creator.jsx';
import { Gallery } from './gallery.jsx';
import { legalPages } from './legal.jsx';
import { repository, support } from './links.mjs';
import { ReadmeRepair } from './repair.jsx';
import { creators, goTo, PageLink, useRoute } from './route.jsx';
import { Broken, NotFound } from './trouble.jsx';

const startTitle = document.title.includes('|')
  ? 'Widgetbee: free widgets for your GitHub README'
  : document.title;

const load = (path) =>
  fetch(path).then((response) => {
    if (!response.ok) throw new Error(`${path} answered ${response.status}`);
    return response.json();
  });

const whyConnect = 'What happens when I connect GitHub?';

function Questions({ widget, connectUrl, countsWidgets, open, setOpen }) {
  const questions = [
    [
      'Where do I paste the code?',
      <>
        Into any README.md on GitHub. For your profile, create a repository with the same name as your
        username and add a README.md to it.{' '}
        <Link href="https://docs.github.com/en/account-and-profile/how-tos/profile-customization/managing-your-profile-readme">
          GitHub explains it step by step
        </Link>
        .
      </>,
    ],
    ...(widget?.note ? [['What should I know about this widget?', widget.note]] : []),
    ...(connectUrl && widget?.needsGithub
      ? [
          [
            whyConnect,
            <>
              <p>
                GitHub limits how many requests an app can make per hour. Without a connection, everyone
                shares one limit, so numbers are kept for a while before they update. With it, the widgets of
                your profile or organization use their own limit and update more often.
              </p>
              <p>
                On GitHub, you choose your profile or an organization and which repositories Widgetbee may
                see. Private ones then count in GitHub stats and Languages. Everyone can see your widget, but
                it only shows numbers and languages, never the names of private repositories. Widgetbee cannot
                read your code.
              </p>
              <p>
                You can change the repositories or disconnect at any time. Open{' '}
                <Link href={connectUrl}>Widgetbee on GitHub</Link>, choose the account and scroll down to
                Uninstall.
              </p>
            </>,
          ],
        ]
      : []),
    [
      'Do you track my visitors?',
      `No. Widgetbee saves one number per day and name. It does not save IP addresses or who looked at your profile.${countsWidgets ? ' It counts how often each widget is loaded, but not who looks at it.' : ''}`,
    ],
    [
      'Can I host it myself?',
      <>
        Yes, Widgetbee is open source and runs with Docker.{' '}
        <Link href={`${repository}#self-hosting`}>Read the setup guide</Link>.
      </>,
    ],
  ];
  return (
    <section className="questions" aria-labelledby="questions-title">
      <h2 id="questions-title">Good to know</h2>
      <Accordion expandedKeys={open} onExpandedChange={setOpen}>
        {questions.map(([question, answer]) => (
          <Accordion.Item key={question} id={question}>
            <Accordion.Heading>
              <Accordion.Trigger>
                {question}
                <Accordion.Indicator />
              </Accordion.Trigger>
            </Accordion.Heading>
            <Accordion.Panel>
              <Accordion.Body>{answer}</Accordion.Body>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion>
    </section>
  );
}

const AnyLink = ({ href, ...props }) =>
  href.startsWith('/') ? (
    <PageLink className="link" href={href} {...props} />
  ) : (
    <Link href={href} {...props} />
  );

// On small screens, the links do not fit next to the logo.
const links = [...Object.entries(creators), [repository, 'GitHub'], [support, 'Support']];
const SmallMenu = () => (
  <Dropdown>
    <Button isIconOnly variant="ghost" className="menu-button" aria-label="Menu">
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
        <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </Button>
    <Dropdown.Popover placement="bottom end">
      <Dropdown.Menu
        aria-label="Project"
        onAction={(href) => (href.startsWith('/') ? goTo(href) : location.assign(href))}
      >
        {links.map(([href, name]) => (
          <Dropdown.Item key={href} id={href} textValue={name}>
            <Label>{name}</Label>
          </Dropdown.Item>
        ))}
      </Dropdown.Menu>
    </Dropdown.Popover>
  </Dropdown>
);

export function App() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [login] = useState(readLogin);
  // The name stays while people look at other widgets, separately for people and repositories.
  const [names, setNames] = useState({ user: login.username || '' });
  const [open, setOpen] = useState(new Set());
  const { path, widgetId, isKnown } = useRoute();
  const widget = data?.widgets.find(({ id }) => id === widgetId);

  useEffect(() => {
    Promise.all(['/api/widgets', '/api/themes', '/api/site'].map(load)).then(
      ([widgets, themes, site]) => setData({ widgets, themes, ...site }),
      () => setFailed(true),
    );
  }, []);

  function explainConnect() {
    setOpen(new Set([whyConnect]));
    const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document
      .getElementById('questions-title')
      .scrollIntoView({ behavior: isCalm ? 'auto' : 'smooth', block: 'start' });
  }

  const Creator = { '/readme': ReadmeCreator, '/badges': BadgeCreator, '/repair': ReadmeRepair }[path];
  const Legal = legalPages[path];
  const title = { '/imprint': 'Imprint', '/privacy': 'Privacy' }[path];
  const hasLegal = Boolean(data?.operator && Legal);
  // Until the data is there, it is open whether this instance has an imprint.
  const isLost =
    (!isKnown && (!Legal || Boolean(data && !data.operator))) || Boolean(data && widgetId && !widget);

  useEffect(() => {
    if (isLost) document.title = 'Page not found | Widgetbee';
    else if (creators[path]) document.title = `${creators[path]} | Widgetbee`;
    else if (hasLegal) document.title = `${title} | Widgetbee`;
    else if (data) document.title = widget ? `${widget.name} for your GitHub README | Widgetbee` : startTitle;
  }, [data, widget, isLost, hasLegal, title, path]);

  return (
    <>
      <header className="top">
        <PageLink className="brand" href="/">
          <img src="/logo-dark.svg" alt="" width="38" height="36" />
          Widgetbee
        </PageLink>
        <nav aria-label="Project">
          {links.map(([href, name]) => (
            <AnyLink key={href} href={href}>
              {name}
            </AnyLink>
          ))}
        </nav>
        <SmallMenu />
      </header>
      {isLost && <NotFound isWidget={isKnown} />}
      {data && widget && (
        <Builder
          key={widget.id}
          widget={widget}
          themes={data.themes}
          name={rememberedName(names, widget.subject)}
          setName={(name) => setNames(rememberName(names, widget.subject, name))}
          login={login}
          connectUrl={data.connectUrl}
          onExplain={explainConnect}
        />
      )}
      {data && isKnown && !widgetId && !Creator && (
        <Gallery widgets={data.widgets} suggestUrl={`${repository}/issues/new/choose`} />
      )}
      {data && Creator && <Creator widgets={data.widgets} themes={data.themes} />}
      {hasLegal && <Legal {...data} />}
      {data && !isLost && !hasLegal && (
        <Questions
          widget={widget}
          connectUrl={data.connectUrl}
          countsWidgets={data.countsWidgets}
          open={open}
          setOpen={setOpen}
        />
      )}
      {!data && !isLost && failed && <Broken />}
      {!data && !isLost && !failed && (
        <main className="waiting">
          <Spinner aria-label="Loading widgets" />
        </main>
      )}
      <footer className="bottom">
        <p>
          An open source project by <Link href="https://thedannicraft.de">TheDanniCraft</Link>, not affiliated
          with GitHub.
        </p>
        <Link href={`${repository}/blob/master/CONTRIBUTING.md#add-a-widget`}>Build a widget</Link>
        {data?.links.status && <Link href={data.links.status}>Status</Link>}
        {data?.links.imprint && <AnyLink href={data.links.imprint}>Imprint</AnyLink>}
        {data?.links.privacy && <AnyLink href={data.links.privacy}>Privacy</AnyLink>}
      </footer>
    </>
  );
}
