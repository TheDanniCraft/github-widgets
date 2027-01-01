import { Component } from 'react';
import { Button, Link } from '@heroui/react';
import { repository } from './links.mjs';
import { PageLink } from './route.jsx';

function Trouble({ title, text, action, picture, ...props }) {
  return (
    <main className="trouble">
      <div {...props}>
        <h1>{title}</h1>
        <p>{text}</p>
        {action}
      </div>
      {picture}
    </main>
  );
}

// A bee that flew in circles and still has not found home.
const lostBee = (
  <svg viewBox="0 0 480 340" aria-hidden="true">
    <path
      className="trail"
      d="M12 318C70 226 150 214 196 252s22 84-20 76-34-96 42-132 150 6 138 54-76 34-66-16 24-76 62-104"
    />
    <image className="lost-bee" href="/logo-dark.svg" x="330" y="26" width="138" height="130" />
  </svg>
);

// The hive lost its roof, has a crack and leaks honey.
const brokenHive = (
  <svg viewBox="0 0 480 380" aria-hidden="true">
    <g className="hive">
      <g transform="rotate(17 330 60)">
        <rect x="262" y="20" width="96" height="42" rx="21" />
        <rect x="222" y="68" width="176" height="46" rx="23" />
      </g>
      <path d="M113 126h94l-16 20 20 12-12 14h-86a23 23 0 0 1 0-46Z" />
      <path d="M235 132h92a23 23 0 0 1 0 46h-102l14-14-20-14Z" />
      <path d="M85 184h110l-14 18 18 14-8 14H85a23 23 0 0 1 0-46Z" />
      <path d="M221 190h134a23 23 0 0 1 0 46H215l10-16-18-12Z" />
      <rect x="62" y="242" width="316" height="46" rx="23" />
      <rect x="84" y="294" width="272" height="46" rx="23" />
    </g>
    <path
      className="drip"
      d="M170 242h92v38a10 10 0 0 1-20 0v-10a8 8 0 0 0-16 0v64a11 11 0 0 1-22 0v-52a7 7 0 0 0-14 0v10a10 10 0 0 1-20 0Z"
    />
    <ellipse className="drip" cx="216" cy="362" rx="62" ry="11" />
    <image href="/logo-dark.svg" x="26" y="22" width="76" height="72" transform="rotate(-14 64 58)" />
  </svg>
);

export const NotFound = ({ isWidget }) => (
  <Trouble
    title="Lost your hive?"
    text={isWidget ? 'There is no widget at this address.' : 'There is no page at this address.'}
    action={
      <PageLink href="/" className="button button--primary button--lg">
        All widgets
      </PageLink>
    }
    picture={lostBee}
  />
);

// For every error, whatever caused it.
export const Broken = () => (
  <Trouble
    role="alert"
    title="Something broke in our hive"
    text="Please reload the page. If that does not help, try again in a few minutes."
    action={
      <div className="trouble-actions">
        <Button size="lg" onPress={() => location.reload()}>
          Reload page
        </Button>
        <Link href={`${repository}/issues/new/choose`}>Report the problem</Link>
      </div>
    }
    picture={brokenHive}
  />
);

// Without this, an error in the code would leave an empty page.
export class CatchErrors extends Component {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() {
    return this.state.failed ? <Broken /> : this.props.children;
  }
}
