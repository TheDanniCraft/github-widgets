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

const LoginButton = ({ action, widget, children, ...props }) => (
  <form method="post" action={`/auth/github?action=${action}&widget=${widget.id}`}>
    <Button type="submit" {...props}>
      {children}
    </Button>
  </form>
);

// Optional. Without it, widgets use the shared limit of the server.
export function Connect({ widget, login }) {
  const isConnected = login.status === 'connected';
  return (
    <section className="connect" aria-labelledby="connect-title">
      <h2 id="connect-title">Get fresher numbers</h2>
      <p>
        Everyone here shares one GitHub limit, so numbers can be 30 minutes old or pause when it is used up.
        Connect your account to use your own limit and update every 5 minutes. Widgetbee asks for no
        permissions.
      </p>
      {login.status && (
        <p className="connect-status" role="status">
          {messages[login.status](login.username)}
        </p>
      )}
      <div className="connect-actions">
        {!isConnected && (
          <LoginButton action="connect" widget={widget}>
            Connect GitHub
          </LoginButton>
        )}
        <LoginButton action="disconnect" widget={widget} variant="ghost">
          Disconnect
        </LoginButton>
      </div>
    </section>
  );
}
