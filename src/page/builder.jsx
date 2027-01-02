import { useRef, useState } from 'react';
import { Button, Disclosure, FieldError, InputGroup, Label, TextField } from '@heroui/react';
import { embedCode, isReadable, neededBackground, noStyle, styleQuery, subjects } from './embed.mjs';
import { chosenValues, usefulSettings } from '../settings.mjs';
import { CodeBox } from './code-box.jsx';
import { Connect } from './connect.jsx';
import { Setting, useDelayed, useInspection } from './fields.jsx';
import { ReadmePreview } from './readme-preview.jsx';
import { PageLink } from './route.jsx';
import { StyleSettings } from './style-settings.jsx';
import { ThemePicker } from './theme-picker.jsx';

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
    ...styleQuery(withBackground(mode, style), widget.drawsCard),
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
  const showSetting = (setting) => (
    <Setting
      key={setting.name}
      setting={setting}
      settings={settings}
      values={values}
      {...(setting.isRequired && {
        inputRef: requiredInput,
        error:
          asked && required === setting
            ? 'Fill this in first, it goes into the code.'
            : inspection.isProblem && inspection.message,
        hint: inspection.message,
      })}
      {...(setting.type === 'found' && { choices: inspection.choices?.[setting.name] })}
      onChange={(value) => {
        // What was found in the old entry does not fit the new one.
        const found = setting.isRequired ? settings.filter(({ type }) => type === 'found') : [];
        const cleared = Object.fromEntries(found.map(({ name }) => [name, '']));
        setValues({ ...values, ...cleared, [setting.name]: value });
      }}
    />
  );

  function mayCopy() {
    if (valid) return true;
    setAsked(true);
    (isNamed ? requiredInput : input).current?.focus();
    return false;
  }

  return (
    <main>
      <div className="widget-intro">
        <PageLink href="/">All widgets</PageLink>
        <h1>{widget.name}</h1>
        <p>{widget.description}</p>
        {widget.creator && (
          <PageLink href={widget.creator.path} className="creator-link">
            {widget.creator.label}
          </PageLink>
        )}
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
            alwaysCard={widget.drawsCard}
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
            <CodeBox
              code={snippet}
              isCopied={copied === snippet}
              onCopied={setCopied}
              mayCopy={mayCopy}
              tracked={widget.id}
            />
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
