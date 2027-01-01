import { useState } from 'react';
import { Button } from '@heroui/react';
import { Choice } from './choice.jsx';
import { placeholder, previewUrl } from './embed.mjs';

// Looks like the README on a GitHub profile, so the widget is judged where it will live.
export function ReadmePreview({ widget, username, options, mode, onModeChange, isLive, onLiveChange }) {
  const [failed, setFailed] = useState(null);
  const [attempt, setAttempt] = useState(0);
  // Layouts can have different sizes, so the picture itself says how big it is.
  const [width, setWidth] = useState(widget.width);
  const isRepository = widget.subject === 'repository';
  const src = previewUrl(widget, username, options, isLive);

  return (
    <div className="readme" data-mode={mode}>
      <div className="readme-bar">
        <p>
          {username || placeholder} <span>/</span> README<span>.md</span>
        </p>
        {onLiveChange && (
          <Choice
            label="Data in the preview"
            size="sm"
            options={[
              ['example', 'Example'],
              ['live', 'Live'],
            ]}
            value={isLive ? 'live' : 'example'}
            onChange={(data) => onLiveChange(data === 'live')}
          />
        )}
        <Choice
          label="README background"
          size="sm"
          options={[
            ['light', 'Light'],
            ['dark', 'Dark'],
          ]}
          value={mode}
          onChange={onModeChange}
        />
      </div>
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
    </div>
  );
}
