import { Link } from '@heroui/react';
import { support } from './links.mjs';

const Address = ({ operator }) => (
  <address>
    {[operator.name, ...operator.address].map((line) => (
      <span key={line}>{line}</span>
    ))}
  </address>
);

const Mail = ({ operator }) => <Link href={`mailto:${operator.email}`}>{operator.email}</Link>;

function Imprint({ operator }) {
  return (
    <main className="legal">
      <h1>Imprint</h1>
      <p>Information according to Section 5 of the German Digital Services Act (DDG).</p>
      <h2>Service provider</h2>
      <Address operator={operator} />
      <h2>Contact</h2>
      <p>
        Email: <Mail operator={operator} />
      </p>
      {operator.phone && <p>Phone: {operator.phone}</p>}
      {operator.vatId && (
        <>
          <h2>VAT identification number</h2>
          <p>{operator.vatId}</p>
        </>
      )}
      <h2>Responsible for the content</h2>
      <p>{operator.name}, address as above.</p>
      <h2>Dispute resolution</h2>
      <p>
        {operator.name} does not take part in dispute resolution proceedings before a consumer arbitration
        board and is not obliged to do so.
      </p>
    </main>
  );
}

// Describes what this instance really does. Parts for functions that are turned off do not appear.
function Privacy({ operator, connectUrl, countsPage, countsWidgets, hasGithub }) {
  return (
    <main className="legal">
      <h1>Privacy</h1>
      <p>
        Widgetbee needs very little data. This page says what it is, why it is needed and how long it stays.
      </p>

      <h2>Who is responsible</h2>
      <Address operator={operator} />
      <p>
        Questions and requests: <Mail operator={operator} />
      </p>

      <h2>When you open this website</h2>
      <p>
        Your browser sends your IP address, the address of the page, the time and the name of your browser.
        This is necessary to deliver the page and to protect it from attacks. Widgetbee itself does not save
        your IP address. The legal basis is Article 6(1)(f) GDPR, the interest in a working and safe website.
      </p>

      {countsPage && (
        <>
          <h2>Statistics about this website</h2>
          <p>
            A self-hosted Umami counts visits. It saves the page you opened, the website you came from, the
            type of your browser and device, your language, your approximate location and whether you copied
            the code of a widget. Your IP address is used to find out the location and to recognize repeated
            visits, but it is not saved. Umami sets no cookies. If “Do not track” is on in your browser,
            nothing is counted. The statistics are kept without a time limit. The legal basis is Article
            6(1)(f) GDPR, the interest in improving Widgetbee.
          </p>
        </>
      )}

      <h2>When you see a widget in a README</h2>
      <p>
        GitHub loads the images of a README through its own server. Widgetbee therefore does not learn who you
        are. If a widget is used on another website, your browser asks Widgetbee directly, like when you open
        this website. Profile views saves one number per day and name, and nothing about the people who
        looked.
      </p>

      <h2>When you use a widget</h2>
      <p>
        The address of a widget contains what it should show, for example your GitHub username, a repository,
        the address of your blog or your own text.
      </p>
      <ul>
        <li>
          Profile views saves the name and one number per day, until you ask for deletion. Without it, the
          widget could not show a total.
        </li>
        {hasGithub && (
          <li>
            Widgets with data from GitHub ask GitHub for public data about the name or repository. The answer
            is kept in memory for a while and not saved permanently.
          </li>
        )}
        <li>
          Blog posts loads the feed and the pictures of the blog and keeps them in memory for up to a day.
        </li>
        <li>
          Badges can ask Shields (img.shields.io) for their text. Your own icons are loaded from the address
          you enter. Widgetbee asks for both itself, so they do not learn who looks at the README, and keeps
          them in memory for up to a day.
        </li>
        <li>
          README repair loads your public README from GitHub if you enter a name there. Your browser does the
          rest. Nothing from the README is saved, and what you paste stays in your browser.
        </li>
        <li>
          The README creator and the badge creator keep your draft in the storage of your own browser. It is
          not sent to Widgetbee as a whole and stays until you clear the data of this website.
        </li>
        {countsWidgets && (
          <li>
            To see which widgets are used and how often, the self-hosted Umami gets a report each time GitHub
            loads a widget. It contains the type of the widget, its theme and layout and a code that is
            calculated from the name. The name itself is not part of it, and neither is anything about the
            person who looks at the README. The reports are kept without a time limit.
          </li>
        )}
      </ul>
      <p>
        The legal basis is Article 6(1)(f) GDPR, the interest in showing the widgets that somebody requested
        {countsWidgets && ' and in knowing which ones are used'}.
      </p>

      {connectUrl && (
        <>
          <h2>When you connect GitHub</h2>
          <p>
            You install the Widgetbee app on your profile or organization on GitHub. GitHub then tells
            Widgetbee the name of the account and lets it read public data and the repositories you chose, but
            not your code. Widgetbee keeps the name and a token that is valid for an hour in memory and saves
            neither. If you chose private repositories, it reads their languages and numbers such as commits
            and stars, and everyone who sees your widgets can see the sum of them.
          </p>
          <p>
            You can disconnect at any time by uninstalling the app <Link href={connectUrl}>on GitHub</Link>.
            The legal basis is Article 6(1)(b) GDPR, because you asked for this function.
          </p>
        </>
      )}

      <h2>Who else gets data</h2>
      {operator.providers.length > 0 && (
        <>
          <p>These companies help to run Widgetbee:</p>
          <ul>
            {operator.providers.map((provider) => (
              <li key={provider}>{provider}</li>
            ))}
          </ul>
        </>
      )}
      <p>
        If data is processed outside the European Union, this happens on the basis of an adequacy decision or
        the standard contractual clauses of the European Commission. Links, for example to GitHub or to the{' '}
        <Link href={support}>donation page</Link>, lead to other websites with their own privacy policies.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask for access to your data, its correction, deletion or transfer, and for its processing to
        be restricted. You can also complain to a data protection authority, for example the one where you
        live.
      </p>
      <p>
        <strong>
          You can object to processing based on Article 6(1)(f) GDPR at any time, for reasons that come from
          your situation.
        </strong>{' '}
        An email is enough. There are no automated decisions about you.
      </p>
      <p>Last changed on January 1, 2027.</p>
    </main>
  );
}

export const legalPages = { '/imprint': Imprint, '/privacy': Privacy };
