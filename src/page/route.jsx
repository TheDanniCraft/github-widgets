import { useEffect, useState } from 'react';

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
  return { path, widgetId, isKnown: path === '/' || Boolean(widgetId) };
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
    history.pushState(null, '', href);
    dispatchEvent(new PopStateEvent('popstate'));
    scrollTo(0, 0);
  }
  return <a {...props} href={href} onClick={open} />;
}
