import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  FieldError,
  Input,
  Label,
  ListBox,
  Select,
  Switch,
  TextArea,
  TextField,
} from '@heroui/react';
import { CodeBox } from './code-box.jsx';
import { previewUrl, subjects } from './embed.mjs';
import { useDelayed } from './fields.jsx';
import { findPictures, lookOf, repair, replacementFor, styleFor } from './repair.mjs';

const subject = subjects.any;
const ask = (path) =>
  fetch(path).then((response) => {
    if (!response.ok) throw new Error(`${path} answered ${response.status}`);
    return response.json();
  });

// The names behind the numbers in old addresses.
function useNames(pictures) {
  const [names, setNames] = useState({});
  const missing = [...new Set(pictures.map(({ lookUp }) => lookUp))].filter(
    (lookUp) => lookUp && names[lookUp] === undefined,
  );
  const wanted = missing.join();
  useEffect(() => {
    if (!wanted) return;
    for (const lookUp of wanted.split(','))
      ask(`/api/names/${lookUp}`).then(
        ({ name }) => setNames((names) => ({ ...names, [lookUp]: name || '' })),
        () => setNames((names) => ({ ...names, [lookUp]: '' })),
      );
  }, [wanted]);
  return { names, isLooking: missing.length > 0 };
}

function Found({ picture, target, themes, theme, isOn, onChange }) {
  const { service, address } = picture;
  return (
    <li className="repaired" data-on={Boolean(target && isOn)}>
      <div className="repaired-title">
        <strong>{service}</strong>
        {target ? (
          <Switch isSelected={isOn} onChange={onChange} aria-label={`Replace ${service}`}>
            <Switch.Content>
              <Switch.Control>
                <Switch.Thumb />
              </Switch.Control>
              {isOn ? target.widget.name : 'Keep'}
            </Switch.Content>
          </Switch>
        ) : (
          <span className="repaired-none">No widget for this one yet</span>
        )}
      </div>
      {target && isOn && (
        <img
          src={previewUrl(
            target.widget,
            target.name,
            { ...target.values, ...(theme ? lookOf(theme, themes) : styleFor(address, themes)) },
            true,
          )}
          alt={`${target.widget.name}${target.name && ` of ${target.name}`}`}
        />
      )}
    </li>
  );
}

const SAME = 'same';
function LookSetting({ themes, value, onChange }) {
  return (
    <Select className="repair-look" value={value || SAME} onChange={(id) => onChange(id === SAME ? '' : id)}>
      <Label>Style</Label>
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {[[SAME, 'Like before'], ...Object.entries(themes).map(([id, { name }]) => [id, name])].map(
            ([id, label]) => (
              <ListBox.Item key={id} id={id} textValue={label}>
                {label}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ),
          )}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

// Broken ones get replaced unless people say no. For the others it is an offer.
const groups = [
  { isGone: true, title: 'Broken', text: 'These services do not answer any more.' },
  {
    isGone: false,
    title: 'Still working',
    text: 'Widgetbee has these too. Switch them on if everything should have one style.',
  },
];

// An old README goes in, and the same README comes out with widgets that work.
export function ReadmeRepair({ widgets, themes }) {
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [choices, setChoices] = useState({});
  const [copied, setCopied] = useState('');
  const [theme, setTheme] = useState('');
  // Where the README is on GitHub. Only an unchanged one can be edited there.
  const [source, setSource] = useState();
  const shown = useDelayed(text);
  const pictures = useMemo(() => findPictures(shown), [shown]);
  const { names, isLooking } = useNames(pictures);
  const isOn = ({ key, isGone }) => choices[key] ?? isGone;
  const entries = pictures.map((picture) => ({ picture, target: replacementFor(picture, widgets, names) }));
  const chosen = new Set(
    entries.filter(({ picture, target }) => target && isOn(picture)).map(({ picture }) => picture.key),
  );
  const code = repair(shown, { chosen, widgets, themes, origin: location.origin, names, theme });
  const canEdit = source?.branch && source.text === text && shown === text && !isLooking;
  const wanted = subject.read(name);

  async function editOnGithub() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
    } catch {
      return setProblem('Your browser did not allow copying. Use "Show code" and copy it yourself.');
    }
    // After copying, because browsers only allow that while this page is in front.
    const address = `https://github.com/${source.repository}/edit/${source.branch}/${source.path}`;
    if (!window.open(address)) location.assign(address);
  }

  async function load(event) {
    event.preventDefault();
    if (!subject.isValid(wanted)) return setProblem(subject.invalid);
    setIsLoading(true);
    try {
      const source = await ask(`/api/readmes/${wanted}`);
      const { text } = source;
      setSource(text ? source : undefined);
      setChoices({});
      setText(text);
      setProblem(text ? '' : 'There is no public README with this name. You can paste it below.');
    } catch {
      setProblem('GitHub did not answer. You can paste your README below.');
    }
    setIsLoading(false);
  }

  return (
    <main>
      <div className="creator">
        <div className="creator-panel">
          <h1>README repair</h1>
          <p>
            Some popular widget services are gone. This finds their broken pictures and shows what can take
            their place.
          </p>
          <form onSubmit={load} className="repair-load">
            <TextField
              value={name}
              onChange={(name) => {
                setName(name);
                setProblem('');
              }}
              isInvalid={Boolean(problem)}
              autoComplete="off"
              autoCapitalize="none"
              fullWidth
            >
              <Label>{subject.label}</Label>
              <Input
                className="creator-name"
                placeholder={subject.placeholder}
                maxLength={200}
                spellCheck="false"
              />
              <FieldError>{problem}</FieldError>
            </TextField>
            <Button type="submit" isDisabled={!wanted || isLoading} fullWidth>
              {isLoading ? 'Loading' : 'Load my README'}
            </Button>
          </form>
          <TextField value={text} onChange={setText} fullWidth>
            <Label>Or paste it here</Label>
            <TextArea className="repair-text" rows={8} spellCheck="false" />
          </TextField>
        </div>
        <div className="page">
          <div className="repair" aria-live="polite">
            {!shown.trim() && <p className="repair-empty">Your broken widgets appear here.</p>}
            {shown.trim() && !pictures.length && (
              <p className="repair-empty">
                Nothing to repair. This README uses none of the services we know.
              </p>
            )}
            {pictures.length > 0 && <LookSetting themes={themes} value={theme} onChange={setTheme} />}
            {groups.map(({ isGone, title, text }) => {
              const shown = entries.filter(({ picture }) => picture.isGone === isGone);
              return (
                shown.length > 0 && (
                  <section key={title} className="repair-group">
                    <h2>{title}</h2>
                    <p>{text}</p>
                    <ul>
                      {shown.map(({ picture, target }) =>
                        !target && picture.lookUp && isLooking ? (
                          <li key={picture.key} className="repaired">
                            <strong>{picture.service}</strong>
                          </li>
                        ) : (
                          <Found
                            key={picture.key}
                            picture={picture}
                            target={target}
                            themes={themes}
                            theme={theme}
                            isOn={isOn(picture)}
                            onChange={(isOn) => setChoices({ ...choices, [picture.key]: isOn })}
                          />
                        ),
                      )}
                    </ul>
                  </section>
                )
              );
            })}
            {entries.some(
              ({ picture, target }) => target?.widget.id === 'profile-views' && isOn(picture),
            ) && (
              <p className="repair-note">Profile views start at zero, nobody can take over the old number.</p>
            )}
            {canEdit && chosen.size > 0 && (
              <p className="repair-access">
                This copies the new README and opens the old one on GitHub. Select everything there, paste and
                commit.
              </p>
            )}
          </div>
          {chosen.size > 0 && (
            <CodeBox
              code={code}
              isCopied={copied === code}
              onCopied={setCopied}
              tracked="readme-repair"
              isCompact
              label="Copy README"
            >
              {canEdit && (
                <Button size="lg" className="copy" onPress={editOnGithub}>
                  Edit on GitHub
                </Button>
              )}
            </CodeBox>
          )}
        </div>
      </div>
    </main>
  );
}
