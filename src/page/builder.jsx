import { useEffect, useRef, useState } from 'react';
import {
  Button,
  Description,
  Disclosure,
  FieldError,
  InputGroup,
  Input,
  Label,
  ListBox,
  Select,
  Switch,
  TextField,
} from '@heroui/react';
import {
  chosenValues,
  embedCode,
  isReadable,
  neededBackground,
  noStyle,
  styleQuery,
  subjects,
} from './embed.mjs';
import { Connect } from './connect.jsx';
import { ReadmePreview } from './readme-preview.jsx';
import { PageLink } from './route.jsx';
import { StyleSettings } from './style-settings.jsx';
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

function TextSetting({ setting, value, onChange, error, hint, inputRef }) {
  return (
    <TextField
      value={value}
      onChange={onChange}
      isInvalid={Boolean(error)}
      autoComplete="off"
      autoCapitalize="none"
      fullWidth
    >
      <Label>{setting.label}</Label>
      <Input
        ref={inputRef}
        placeholder={setting.placeholder}
        maxLength={setting.maxLength}
        spellCheck="false"
      />
      {hint && !error && <Description>{hint}</Description>}
      <FieldError>{error}</FieldError>
    </TextField>
  );
}

// Choices that the server found in what people entered, each with an example from it.
function FoundSetting({ setting, value, onChange, choices = [] }) {
  const automatic = 'automatic';
  return (
    <Select value={value || automatic} onChange={(id) => onChange(id === automatic ? '' : id)} fullWidth>
      <Label>{setting.label}</Label>
      <Select.Trigger className="found-trigger">
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {choices.map((choice) => (
            <ListBox.Item key={choice.value} id={choice.value || automatic} textValue={choice.label}>
              <span className="found">
                {choice.sample?.startsWith('data:image/') ? (
                  <img src={choice.sample} alt="" />
                ) : (
                  <strong>{choice.sample || 'Nothing found'}</strong>
                )}
                <small>{choice.label}</small>
              </span>
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

// Asks the server what it finds in the required settings, once people stop typing.
function useInspection(widget, settings, values) {
  const entered = Object.fromEntries(
    settings.filter(({ isRequired }) => isRequired).map(({ name }) => [name, values[name] || '']),
  );
  const isComplete = widget.canInspect && Object.values(entered).every(Boolean);
  const address = useDelayed(
    isComplete ? `/api/inspect/${widget.id}?${new URLSearchParams(entered)}` : '',
    700,
  );
  const [found, setFound] = useState({});
  useEffect(() => {
    if (!address) return;
    const controller = new AbortController();
    fetch(address, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(response.status))))
      .then((result) => setFound({ address, ...result }))
      .catch(() => controller.signal.aborted || setFound({ address }));
    return () => controller.abort();
  }, [address]);
  if (!isComplete) return {};
  return found.address === address ? found : { message: 'Looking …' };
}

function SwitchSetting({ setting, value, onChange }) {
  const [on, off] = setting.choices;
  return (
    <Switch isSelected={value === on.value} onChange={(isOn) => onChange((isOn ? on : off).value)}>
      <Switch.Content>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
        <Label>{setting.label}</Label>
      </Switch.Content>
    </Switch>
  );
}

const fields = { text: TextSetting, switch: SwitchSetting, found: FoundSetting };

// The page of one widget: settings, preview and code.
export function Builder({ widget, themes, name: typed, setName, login, canChoose, onExplain }) {
  const [mode, setMode] = useState('light');
  const [followsMode, setFollowsMode] = useState(true);
  const [picked, setPicked] = useState({ light: 'catppuccin-latte', dark: 'catppuccin-mocha' });
  const [values, setValues] = useState({});
  const [own, setOwn] = useState(noStyle);
  const [addsBackground, setAddsBackground] = useState(true);
  const [wantsLive, setWantsLive] = useState(false);
  const [asked, setAsked] = useState(false);
  const [copied, setCopied] = useState('');
  const input = useRef(null);
  const requiredInput = useRef(null);
  const code = useRef(null);

  const settings = widget.settings.filter(({ type }) => type !== 'theme');
  const chosen = chosenValues(settings, values);
  const subject = subjects[widget.subject];
  const name = subject?.read(typed) || '';
  const isNamed = !subject || subject.isValid(name);
  const inspection = useInspection(widget, settings, chosen);
  const required = settings.find(({ name, isRequired }) => isRequired && !chosen[name]);
  const valid = isNamed && !required;
  // Only real data needs a name. Without one, the example stays.
  const isLive = wantsLive && isNamed;
  const shownName = useDelayed(subject && !isNamed ? subject.placeholder : name, isLive ? 800 : 250);
  const slot = followsMode ? mode : 'light';
  const shownOwn = useDelayed(own);
  const shownValues = useDelayed(values);
  const theme = themes[picked[slot]];
  // A single theme is seen in both modes.
  const modesOf = (slot) => (followsMode ? [slot] : ['light', 'dark']);
  const needed = neededBackground(theme, modesOf(slot), own);
  const withBackground = (slot, style) => ({
    ...style,
    background:
      style.background ||
      (addsBackground && neededBackground(themes[picked[slot]], modesOf(slot), style)) ||
      '',
  });
  const withTheme = (slot, style = own, query = chosen) => ({
    ...query,
    theme: picked[slot],
    ...styleQuery(withBackground(slot, style)),
  });
  const readable = isReadable(theme, mode, withBackground(slot, own));

  const snippet = embedCode(
    widget,
    subject && !isNamed ? subject.standIn : name,
    withTheme('light'),
    followsMode && withTheme('dark'),
    location.origin,
  );

  // Widgets that are made of your own words or posts show them as soon as you enter something.
  const isExample =
    widget.hasSample && !isLive && (!settings.some(({ isRequired }) => isRequired) || required);

  const error = name && !isNamed ? subject.invalid : asked && subject && !name ? subject.missing : '';

  // Settings that few people need are in a section of their own.
  const sections = [
    ...new Set(
      settings
        .filter(({ type, name }) => type !== 'found' || inspection.choices?.[name])
        .map(({ section }) => section)
        .filter(Boolean),
    ),
  ];
  const showSetting = (setting) => {
    const Setting = fields[setting.type] || SelectSetting;
    return (
      <Setting
        key={setting.name}
        setting={setting}
        {...(setting.isRequired && {
          inputRef: requiredInput,
          error:
            asked && required === setting
              ? 'Fill this in first, it goes into the code.'
              : inspection.isProblem && inspection.message,
          hint: inspection.message,
        })}
        {...(setting.type === 'found' && { choices: inspection.choices?.[setting.name] })}
        value={values[setting.name] ?? setting.choices?.[0].value ?? ''}
        onChange={(value) => {
          // What was found in the old entry does not fit the new one.
          const found = setting.isRequired ? settings.filter(({ type }) => type === 'found') : [];
          const cleared = Object.fromEntries(found.map(({ name }) => [name, '']));
          setValues({ ...values, ...cleared, [setting.name]: value });
        }}
      />
    );
  };

  async function copy() {
    if (!valid) {
      setAsked(true);
      (isNamed ? requiredInput : input).current?.focus();
      return;
    }
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(snippet);
      window.umami?.track('Copy code', { widget: widget.id });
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
          {subject && (
            <TextField
              className="username"
              value={typed}
              onChange={setName}
              isInvalid={Boolean(error)}
              autoComplete="off"
              fullWidth
            >
              <Label>{subject.label}</Label>
              <InputGroup fullWidth className="username-group">
                {widget.subject === 'user' && <InputGroup.Prefix>@</InputGroup.Prefix>}
                <InputGroup.Input
                  ref={input}
                  placeholder={subject.placeholder}
                  maxLength={200}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck="false"
                />
              </InputGroup>
              <FieldError>{error}</FieldError>
            </TextField>
          )}

          {login && widget.needsGithub && (
            <Connect widget={widget} login={login} canChoose={canChoose} onExplain={onExplain} />
          )}

          {settings.filter(({ section }) => !section).map(showSetting)}
          {sections.map((section) => (
            <Disclosure key={section} className="own-style">
              <Disclosure.Heading>
                <Button slot="trigger" variant="tertiary" className="own-style-trigger">
                  {section}
                  <Disclosure.Indicator />
                </Button>
              </Disclosure.Heading>
              <Disclosure.Content>
                <Disclosure.Body className="own-style-body">
                  {settings.filter((setting) => setting.section === section).map(showSetting)}
                </Disclosure.Body>
              </Disclosure.Content>
            </Disclosure>
          ))}

          <section className="themes" aria-labelledby="themes-title">
            <div className="themes-heading">
              <h2 id="themes-title">{followsMode ? `Theme for ${mode} mode` : 'Theme'}</h2>
              <p>{theme.name}</p>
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
            {needed && (
              <Switch isSelected={addsBackground} onChange={setAddsBackground}>
                <Switch.Content>
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                  <Label>Add the background of {theme.name}, so that it is readable</Label>
                </Switch.Content>
              </Switch>
            )}
            {!readable && (
              <p role="status">
                {own.text || own.background
                  ? `This text is hard to read ${own.background ? 'on your background' : `in ${mode} mode`}.`
                  : `${theme.name} is hard to read in ${mode} mode.`}
                {!followsMode && !own.text && !own.background && ' Use a second theme to fix that.'}
              </p>
            )}
          </section>

          <StyleSettings
            classes={widget.classes}
            theme={theme}
            background={addsBackground && needed}
            value={own}
            onChange={setOwn}
          />
        </div>

        <div className="result">
          <div className="sheet">
            <ReadmePreview
              widget={widget}
              username={shownName}
              options={withTheme(slot, shownOwn, chosenValues(settings, shownValues))}
              mode={mode}
              onModeChange={setMode}
              isLive={isLive}
              onLiveChange={
                subject &&
                widget.hasSample &&
                ((live) => {
                  setWantsLive(live);
                  if (!live || isNamed) return;
                  setAsked(true);
                  input.current?.focus();
                })
              }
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
              : isExample
                ? 'The preview shows an example.'
                : isLive && 'The preview shows real data.'}
          </p>
        </div>
      </div>
    </main>
  );
}
