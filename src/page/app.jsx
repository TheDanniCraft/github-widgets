import { useEffect, useState } from 'react';
import { Accordion, Link, Spinner } from '@heroui/react';
import { Builder } from './builder.jsx';
import { LoginButton, readLogin } from './connect.jsx';
import { rememberedName, rememberName } from './embed.mjs';
import { Gallery } from './gallery.jsx';
import { legalPages } from './legal.jsx';
import { repository, support } from './links.mjs';
import { PageLink, useRoute } from './route.jsx';
import { Broken, NotFound } from './trouble.jsx';

const startTitle = document.title.includes('|')
  ? 'Widgetbee: free widgets for your GitHub README'
  : document.title;

const load = (path) =>
  fetch(path).then((response) => {
    if (!response.ok) throw new Error(`${path} answered ${response.status}`);
    return response.json();
  });

const whyConnect = 'Why should I connect GitHub?';

function Questions({ widget, canConnect, canChoose, countsWidgets, open, setOpen }) {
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
    ...(canConnect && widget?.needsGithub
      ? [
          [
            whyConnect,
            <>
              <p>
                GitHub limits how many requests an app can make per hour. Without a connection, everyone
                shares one limit, so numbers are kept for a while before they update. If too many people use
                Widgetbee at once, the limit can run out and your numbers stop updating until it is free
                again.
              </p>
              <p>
                When you connect, your widgets use your own limit and update more often. You can disconnect at
                any time, which also deletes your access token.
              </p>
              {canChoose && (
                <p>
                  Private repositories count in Languages if you want. Connect GitHub, then click “Add private
                  repositories” and choose some. Everyone can see your widget, but it only shows languages and
                  percentages. Widgetbee cannot read your code.
                </p>
              )}
              <LoginButton action="disconnect" widget={widget} variant="outline">
                Disconnect GitHub
              </LoginButton>
            </>,
          ],
        ]
      : []),
    [
      'Do you track my visitors?',
      `No. Widgetbee saves one number per day and name. It does not save IP addresses or who looked at your profile.${countsWidgets ? ' It counts how often each widget is loaded, but not who looks at it.' : ''}${canConnect ? ' If you connect GitHub, it also saves your username and an encrypted access token until you disconnect.' : ''}`,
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

const FooterLink = ({ href, ...props }) =>
  href.startsWith('/') ? (
    <PageLink className="link" href={href} {...props} />
  ) : (
    <Link href={href} {...props} />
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

  const Legal = legalPages[path];
  const title = { '/imprint': 'Imprint', '/privacy': 'Privacy' }[path];
  const hasLegal = Boolean(data?.operator && Legal);
  // Until the data is there, it is open whether this instance has an imprint.
  const isLost =
    (!isKnown && (!Legal || Boolean(data && !data.operator))) || Boolean(data && widgetId && !widget);

  useEffect(() => {
    if (isLost) document.title = 'Page not found | Widgetbee';
    else if (hasLegal) document.title = `${title} | Widgetbee`;
    else if (data) document.title = widget ? `${widget.name} for your GitHub README | Widgetbee` : startTitle;
  }, [data, widget, isLost, hasLegal, title]);

  return (
    <>
      <header className="top">
        <PageLink className="brand" href="/">
          <img src="/logo-dark.svg" alt="" width="38" height="36" />
          Widgetbee
        </PageLink>
        <nav aria-label="Project">
          <Link href={`${repository}/blob/master/CONTRIBUTING.md#add-a-widget`}>Build a widget</Link>
          <Link href={repository}>GitHub</Link>
          <Link href={support}>Support</Link>
        </nav>
      </header>
      {isLost && <NotFound isWidget={isKnown} />}
      {data && widget && (
        <Builder
          key={widget.id}
          widget={widget}
          themes={data.themes}
          name={rememberedName(names, widget.subject)}
          setName={(name) => setNames(rememberName(names, widget.subject, name))}
          login={data.canConnect && login}
          canChoose={data.canChoose}
          onExplain={explainConnect}
        />
      )}
      {data && isKnown && !widgetId && (
        <Gallery widgets={data.widgets} suggestUrl={`${repository}/issues/new/choose`} />
      )}
      {hasLegal && <Legal {...data} />}
      {data && !isLost && !hasLegal && (
        <Questions
          widget={widget}
          canConnect={data.canConnect}
          canChoose={data.canChoose}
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
        {data?.links.status && <Link href={data.links.status}>Status</Link>}
        {data?.links.imprint && <FooterLink href={data.links.imprint}>Imprint</FooterLink>}
        {data?.links.privacy && <FooterLink href={data.links.privacy}>Privacy</FooterLink>}
      </footer>
    </>
  );
}
