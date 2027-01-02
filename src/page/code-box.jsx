import { useRef, useState } from 'react';
import { Button } from '@heroui/react';

// The finished code and the button that copies it. mayCopy can stop it, for example because a name is missing.
export function CodeBox({
  code,
  isCopied,
  onCopied,
  mayCopy,
  tracked,
  isCompact,
  label = 'Copy code',
  children,
}) {
  const text = useRef(null);
  // A whole README is long, so its code only opens if somebody wants to see it.
  const [isShown, setIsShown] = useState(!isCompact);
  async function copy() {
    if (mayCopy && !mayCopy()) return;
    try {
      await navigator.clipboard.writeText(code);
      onCopied(code);
      window.umami?.track('Copy code', { widget: tracked });
    } catch {
      // Without access to the clipboard, people copy it themselves.
      setIsShown(true);
      setTimeout(() => getSelection().selectAllChildren(text.current));
    }
  }
  return (
    <div className="code" data-compact={Boolean(isCompact)}>
      {isCompact && (
        <Button variant="ghost" className="show-code" onPress={() => setIsShown(!isShown)}>
          {isShown ? 'Hide code' : 'Show code'}
        </Button>
      )}
      <pre hidden={!isShown} ref={text} tabIndex={0} aria-label="Code for your README">
        <code>{code}</code>
      </pre>
      <Button size="lg" className="copy" onPress={copy}>
        {isCopied ? 'Copied' : label}
      </Button>
      {children}
    </div>
  );
}
