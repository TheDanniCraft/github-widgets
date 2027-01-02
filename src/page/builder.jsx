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
import { embedCode, isReadable, neededBackground, noStyle, styleQuery, subjects } from './embed.mjs';
import { chosenValues, isLastPart, shownValue, usefulSettings } from '../settings.mjs';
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

function SwitchSetting({ setting, value, onChange, isDisabled }) {
  const [on, off] = setting.choices;
  return (
    <Switch
      isDisabled={isDisabled}
      isSelected={value === on.value}
      onChange={(isOn) => onChange((isOn ? on : off).value)}
    >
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
export function Builder({ widget, themes, name: typed, setName, login, connectUrl, onExplain }) {
  const [mode, setMode] = useState('light');
  const [picked, setPicked] = useState({ light: 'catppuccin-latte', dark: 'catppuccin-mocha' });
  const [values, setValues] = useState({});
  const [own, setOwn] = useState(noStyle);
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
  const canBeLive = Boolean(subject && widget.hasSample);
  // Only real data needs a name. Without one, the example stays.
  const isLive = wantsLive && isNamed;
  const shownName = useDelayed(subject && !isNamed ? subject.placeholder : name, isLive ? 800 : 250);
  const shownOwn = useDelayed(own);
  const shownValues = useDelayed(values);
  const theme = themes[picked[mode]];
  const needed = neededBackground(theme, mode, own);
  const withBackground = (mode, style) => ({
    ...style,
    background: style.background || neededBackground(themes[picked[mode]], mode, style),
  });
  const withTheme = (mode, style = own, query = chosen) => ({
    ...query,
    theme: picked[mode],
    ...styleQuery(withBackground(mode, style)),
  });
  const readable = isReadable(theme, mode, withBackground(mode, own));

  const snippet = embedCode(
    widget,
    subject && !isNamed ? subject.standIn : name,
    withTheme('light'),
    withTheme('dark'),
    location.origin,
  );

  // Widgets that are made of your own words or posts show them as soon as you enter something.
  const isExample =
    widget.hasSample && !isLive && (!settings.some(({ isRequired }) => isRequired) || required);

  const error = name && !isNamed ? subject.invalid : asked && subject && !name ? subject.missing : '';

  // Settings that few people need are in a section of their own.
  const useful = usefulSettings(settings, values);
  const sections = [
    ...new Set(
      useful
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
        {...(setting.type === 'switch' && { isDisabled: isLastPart(setting, settings, values) })}
        value={shownValue(setting, values)}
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

          {connectUrl && widget.needsGithub && (
            <Connect widget={widget} login={login} url={connectUrl} onExplain={onExplain} />
          )}

          {useful.filter(({ section }) => !section).map(showSetting)}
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
                  {useful.filter((setting) => setting.section === section).map(showSetting)}
                </Disclosure.Body>
              </Disclosure.Content>
            </Disclosure>
          ))}

          <section className="themes" aria-labelledby="themes-title">
            <h2 id="themes-title">Theme</h2>
            <ThemePicker
              themes={themes}
              mode={mode}
              onModeChange={setMode}
              picked={picked}
              onChange={(id) => setPicked({ ...picked, [mode]: id })}
            />
            {(needed || !readable) && (
              <p role="status">
                {readable
                  ? `${theme.name} brings its own background, so that it is readable in ${mode} mode.`
                  : `This is hard to read ${own.background ? 'on your background' : `in ${mode} mode`}.`}
              </p>
            )}
          </section>

          <StyleSettings
            classes={widget.classes}
            theme={theme}
            background={needed}
            value={own}
            onChange={setOwn}
          />
        </div>

        <div className="result">
          <div className="sheet">
            <ReadmePreview
              widget={widget}
              username={shownName}
              options={withTheme(mode, shownOwn, chosenValues(settings, shownValues))}
              mode={mode}
              onModeChange={setMode}
              isLive={isLive}
              wantsLive={wantsLive}
              onLiveChange={
                canBeLive &&
                ((live) => {
                  setWantsLive(live);
                  if (!live || isNamed) return;
                  setAsked(true);
                  // The switch takes the focus itself after the click.
                  setTimeout(() => input.current?.focus());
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
              : isExample && 'The preview shows an example.'}
          </p>
        </div>
      </div>
    </main>
  );
}
