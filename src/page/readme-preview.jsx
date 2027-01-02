import { useState } from 'react';
import { Button, Label, Switch } from '@heroui/react';
import { placeholder, previewUrl } from './embed.mjs';

// The bar above a file on GitHub, with the switches for the preview.
export function ReadmeFrame({ owner, mode, onModeChange, wantsLive, onLiveChange, children }) {
  const otherMode = mode === 'light' ? 'dark' : 'light';
  return (
    <div className="readme" data-mode={mode}>
      <div className="readme-bar">
        <p>
          {owner} <span>/</span> README<span>.md</span>
        </p>
        {onLiveChange && (
          <Switch className="readme-live" size="sm" isSelected={wantsLive} onChange={onLiveChange}>
            <Switch.Content>
              <Label>Live data</Label>
              <Switch.Control>
                <Switch.Thumb />
              </Switch.Control>
            </Switch.Content>
          </Switch>
        )}
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          className="readme-mode"
          aria-label={`Show the README in ${otherMode} mode`}
          onPress={() => onModeChange(otherMode)}
        >
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {mode === 'light' ? (
              <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            ) : (
              <path d="M20 14.5A8.5 8.5 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z" />
            )}
          </svg>
        </Button>
      </div>
      {children}
    </div>
  );
}

// Looks like the README on a GitHub profile, so the widget is judged where it will live.
export function ReadmePreview({
  widget,
  username,
  options,
  mode,
  onModeChange,
  isLive,
  wantsLive,
  onLiveChange,
}) {
  const [failed, setFailed] = useState(null);
  const [attempt, setAttempt] = useState(0);
  // Layouts can have different sizes, so the picture itself says how big it is.
  const [width, setWidth] = useState(widget.width);
  const isRepository = username.includes('/');
  const src = previewUrl(widget, username, options, isLive);

  return (
    <ReadmeFrame
      owner={username || placeholder}
      mode={mode}
      onModeChange={onModeChange}
      wantsLive={wantsLive}
      onLiveChange={onLiveChange}
    >
      {!isRepository && (
        <>
          <p className="readme-title">Hi there 👋</p>
          <p>{username && `I’m ${username}. `}Nice to see you here!</p>
        </>
      )}
      <div className="readme-widget" style={{ minHeight: widget.height }}>
        {failed === src ? (
          <div role="alert">
            <p>The preview did not load.</p>
            <Button
              size="sm"
              variant="secondary"
              onPress={() => {
                setFailed(null);
                setAttempt(attempt + 1);
              }}
            >
              Load again
            </Button>
          </div>
        ) : (
          <img
            key={attempt}
            src={src}
            style={{ '--width': `${width * 1.8}px` }}
            onLoad={({ currentTarget }) => setWidth(currentTarget.naturalWidth || widget.width)}
            alt={`Preview: ${widget.name}${username && ` of ${username}`}`}
            onError={() => setFailed(src)}
          />
        )}
      </div>
      {/* Widgets about a repository are at home at the top of its README. */}
      {isRepository && <p>This is the README of your project.</p>}
    </ReadmeFrame>
  );
}
