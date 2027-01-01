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
    <section className="connect" aria-label="Connect GitHub">
      {login.status && (
        <p className="connect-status" role="status">
          {messages[login.status](login.username)}
        </p>
      )}
      <p>
        {isConnected
          ? 'Your widgets now use your own GitHub limit and update every 5 minutes.'
          : 'Get your own GitHub limit and new numbers every 5 minutes. Without it, everyone shares one limit and numbers can be 30 minutes old. No permissions needed.'}
      </p>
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
