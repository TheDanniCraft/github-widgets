import { useEffect, useState } from 'react';

// Pages that put several widgets together. The server has the same list in src/server.mjs.
export const creators = {
  '/readme': 'README creator',
  '/badges': 'Badge creator',
  '/repair': 'README repair',
};

export const widgetPath = (id) => `/widgets/${id}`;

// The id of the widget in the address, and whether the address can exist at all.
export function useRoute() {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const update = () => setPath(location.pathname);
    addEventListener('popstate', update);
    return () => removeEventListener('popstate', update);
  }, []);
  const widgetId = path.match(/^\/widgets\/([^/]+)$/)?.[1];
  return { path, widgetId, isKnown: path === '/' || Boolean(widgetId) || Object.hasOwn(creators, path) };
}

export function goTo(href) {
  history.pushState(null, '', href);
  dispatchEvent(new PopStateEvent('popstate'));
  scrollTo(0, 0);
}

// A normal link that switches pages without loading everything again.
export function PageLink({ href, ...props }) {
  function open(event) {
    if (
      event.defaultPrevented ||
      event.button ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    goTo(href);
  }
  return <a {...props} href={href} onClick={open} />;
}
