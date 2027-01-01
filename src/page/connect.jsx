import { Button } from '@heroui/react';

const messages = {
  connected: (username) => `GitHub is connected as ${username}.`,
  disconnected: (username) => `GitHub is disconnected. The access of ${username} is deleted.`,
  failed: () => 'That did not work. Please try again.',
};

// What GitHub sent people back with. It only belongs to this visit, so it leaves the address.
export function readLogin() {
  const query = new URLSearchParams(location.search);
  const status = query.get('github');
  if (!Object.hasOwn(messages, status || '')) return {};
  history.replaceState(null, '', location.pathname);
  return { status, username: query.get('username') || '' };
}

export const LoginButton = ({ action, widget, children, ...props }) => (
  <form method="post" action={`/auth/github?action=${action}&widget=${widget.id}`}>
    <Button type="submit" {...props}>
      {children}
    </Button>
  </form>
);

const GithubMark = () => (
  <svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden="true">
    <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.93-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.72 1.22 1.88.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.19c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" />
  </svg>
);

// Optional. Without it, widgets use the shared limit of the server.
export function Connect({ widget, login, canChoose, onExplain }) {
  const isConnected = login.status === 'connected';
  return (
    <section className="connect" aria-labelledby="connect-title">
      <h2 id="connect-title">
        {isConnected ? messages.connected(login.username) : 'Want faster updates and no shared rate limit?'}
      </h2>
      {login.status && !isConnected && <p role="status">{messages[login.status](login.username)}</p>}
      <div className="connect-actions">
        {isConnected ? (
          <LoginButton action="disconnect" widget={widget} variant="outline">
            Disconnect
          </LoginButton>
        ) : (
          <LoginButton action="connect" widget={widget} size="lg">
            <GithubMark />
            Connect GitHub
          </LoginButton>
        )}
        {isConnected && canChoose ? (
          <a className="connect-why" href="/auth/github/repositories">
            Add private repositories
          </a>
        ) : (
          <button type="button" className="connect-why" onClick={onExplain}>
            How does this help?
          </button>
        )}
      </div>
    </section>
  );
}
