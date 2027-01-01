import { useState } from 'react';
import { Header, ListBox, SearchField } from '@heroui/react';
import { Choice } from './choice.jsx';
import { isReadable, modes, neededBackground } from './embed.mjs';

const bars = [45, 70, 30, 100, 60];

function Swatch({ theme, mode }) {
  return (
    <span
      className="swatch"
      style={{
        background: theme.gradient
          ? `linear-gradient(135deg, ${theme.gradient.join()})`
          : neededBackground(theme, mode) || modes[mode],
        color: theme.text,
      }}
      aria-hidden="true"
    >
      <span className="swatch-bars">
        {bars.map((height) => (
          <i key={height} style={{ height: `${height}%`, background: theme.accent }} />
        ))}
      </span>
      <span>Aa</span>
    </span>
  );
}

// One theme for each mode of GitHub. The tabs also switch the preview.
export function ThemePicker({ themes, mode, onModeChange, picked, onChange }) {
  const [search, setSearch] = useState('');
  const found = Object.entries(themes)
    .map(([id, theme]) => ({ id, ...theme }))
    .filter(({ id, name }) => `${id} ${name}`.toLowerCase().includes(search.trim().toLowerCase()));
  const groups = [
    { name: `Made for ${mode} mode`, items: found.filter((theme) => isReadable(theme, mode)) },
    { name: 'With their own background', items: found.filter((theme) => !isReadable(theme, mode)) },
  ].filter(({ items }) => items.length);

  return (
    <div className="picker">
      <Choice
        label="Mode of the theme"
        className="picker-modes"
        fullWidth
        options={['light', 'dark'].map((id) => [
          id,
          <span key={id}>
            <small>{id === 'light' ? 'Light mode' : 'Dark mode'}</small>
            {themes[picked[id]].name}
          </span>,
        ])}
        value={mode}
        onChange={onModeChange}
      />
      <SearchField
        aria-label="Search themes"
        value={search}
        onChange={setSearch}
        fullWidth
        variant="secondary"
      >
        <SearchField.Group>
          <SearchField.SearchIcon />
          <SearchField.Input placeholder={`Search ${Object.keys(themes).length} themes`} />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
      <ListBox
        key={mode}
        aria-label={`Theme for ${mode} mode`}
        className="picker-list"
        layout="grid"
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[picked[mode]]}
        onSelectionChange={([key]) => key && onChange(key)}
        renderEmptyState={() => <p className="picker-empty">No theme is called “{search}”.</p>}
      >
        {groups.map((group) => (
          <ListBox.Section key={group.name} className="picker-section">
            <Header className="picker-heading">{group.name}</Header>
            {group.items.map((theme) => (
              <ListBox.Item key={theme.id} id={theme.id} textValue={theme.name} className="picker-item">
                <Swatch theme={theme} mode={mode} />
                <span className="picker-name">{theme.name}</span>
              </ListBox.Item>
            ))}
          </ListBox.Section>
        ))}
      </ListBox>
    </div>
  );
}
