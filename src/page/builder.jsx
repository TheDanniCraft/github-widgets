import { useEffect, useRef, useState } from 'react';
import { Button, FieldError, InputGroup, Label, ListBox, Select, Switch, TextField } from '@heroui/react';
import { embedCode, isReadable, isUsername, placeholder } from './embed.mjs';
import { ReadmePreview } from './readme-preview.jsx';
import { PageLink } from './route.jsx';
import { ThemePicker } from './theme-picker.jsx';

// The preview follows the typing with a short delay.
function useDelayed(value, delay = 250) {
  const [delayed, setDelayed] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDelayed(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return delayed;
}

function SelectSetting({ setting, value, onChange }) {
  return (
    <Select value={value} onChange={onChange} fullWidth>
      <Label>{setting.label}</Label>
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {setting.choices.map((choice) => (
            <ListBox.Item key={choice.value} id={choice.value} textValue={choice.label}>
              {choice.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

// The page of one widget: settings, preview and code.
export function Builder({ widget, themes, username, setUsername }) {
  const [mode, setMode] = useState('light');
  const [followsMode, setFollowsMode] = useState(true);
  const [picked, setPicked] = useState({ light: 'catppuccin-latte', dark: 'catppuccin-mocha' });
  const [values, setValues] = useState({});
  const [asked, setAsked] = useState(false);
  const [copied, setCopied] = useState('');
  const input = useRef(null);
  const code = useRef(null);

  const themed = widget.settings.some(({ type }) => type === 'theme');
  const selects = widget.settings.filter(({ type }) => type !== 'theme');
  const chosen = Object.fromEntries(
    selects.map(({ name, choices }) => [name, values[name] ?? choices[0].value]),
  );
  const name = username.trim().replace(/^@/, '');
  const valid = isUsername(name);
  const shownName = useDelayed(valid ? name : placeholder);
  const slot = followsMode ? mode : 'light';
  const withTheme = (id) => (themed ? { ...chosen, theme: id } : chosen);

  const snippet = embedCode(
    widget,
    valid ? name : 'YOUR-USERNAME',
    withTheme(picked.light),
    themed && followsMode && picked.dark,
    location.origin,
  );

  const error =
    name && !valid
      ? 'GitHub usernames only have letters, numbers and single hyphens.'
      : asked && !name
        ? 'Enter your username first, it goes into the code.'
        : '';

  async function copy() {
    if (!valid) {
      setAsked(true);
      input.current?.focus();
      return;
    }
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(snippet);
    } catch {
      getSelection().selectAllChildren(code.current);
    }
  }

  return (
    <main>
      <div className="widget-intro">
        <PageLink href="/">All widgets</PageLink>
        <h1>{widget.name}</h1>
        <p>{widget.description}</p>
      </div>
      <div className="builder">
        <div className="controls">
          <TextField
            className="username"
            value={username}
            onChange={setUsername}
            isInvalid={Boolean(error)}
            autoComplete="off"
            fullWidth
          >
            <Label>Your GitHub username</Label>
            <InputGroup fullWidth className="username-group">
              <InputGroup.Prefix>@</InputGroup.Prefix>
              <InputGroup.Input
                ref={input}
                placeholder={placeholder}
                maxLength={40}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck="false"
              />
            </InputGroup>
            <FieldError>{error}</FieldError>
          </TextField>

          {selects.map((setting) => (
            <SelectSetting
              key={setting.name}
              setting={setting}
              value={chosen[setting.name]}
              onChange={(value) => setValues({ ...values, [setting.name]: value })}
            />
          ))}

          {themed && (
            <section className="themes" aria-labelledby="themes-title">
              <div className="themes-heading">
                <h2 id="themes-title">{followsMode ? `Theme for ${mode} mode` : 'Theme'}</h2>
                <p>{themes[picked[slot]].name}</p>
              </div>
              <ThemePicker
                themes={themes}
                mode={mode}
                value={picked[slot]}
                onChange={(id) => setPicked({ ...picked, [slot]: id })}
              />
              <Switch isSelected={followsMode} onChange={setFollowsMode}>
                <Switch.Content>
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                  <Label>Use a second theme in dark mode</Label>
                </Switch.Content>
              </Switch>
              {!isReadable(themes[picked[slot]], mode) && (
                <p role="status">
                  {themes[picked[slot]].name} is hard to read in {mode} mode.
                  {!followsMode && ' Use a second theme to fix that.'}
                </p>
              )}
            </section>
          )}
        </div>

        <div className="result">
          <div className="sheet">
            <ReadmePreview
              widget={widget}
              username={shownName}
              options={withTheme(picked[slot])}
              mode={mode}
              onModeChange={setMode}
            />
            <div className="code">
              <pre ref={code} tabIndex={0} aria-label="Code for your README">
                <code>{snippet}</code>
              </pre>
              <Button size="lg" className="copy" onPress={copy}>
                {copied === snippet ? 'Copied' : 'Copy code'}
              </Button>
            </div>
          </div>
          <p className="hint" role="status">
            {copied === snippet
              ? 'Now paste it into your README.md on GitHub.'
              : widget.hasSample && 'The preview shows example numbers.'}
          </p>
        </div>
      </div>
    </main>
  );
}
