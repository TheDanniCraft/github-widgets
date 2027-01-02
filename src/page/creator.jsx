import { useEffect, useState } from 'react';
import {
  Button,
  Description,
  Disclosure,
  Dropdown,
  FieldError,
  Input,
  Label,
  Switch,
  TextArea,
  TextField,
} from '@heroui/react';
import { Choice } from './choice.jsx';
import { CodeBox } from './code-box.jsx';
import { previewUrl, subjects } from './embed.mjs';
import { Setting, useDelayed, useInspection } from './fields.jsx';
import { repository } from './links.mjs';
import { Markdown } from './markdown.jsx';
import { ReadmeFrame } from './readme-preview.jsx';
import {
  badgeValues,
  blockTypes,
  fill,
  hasName,
  kinds,
  needsName,
  optionsFor,
  pictureAddress,
  previewName,
  projectBadges,
  readBadges,
  readLinks,
  readmeCode,
  submitUrl,
  widgetName,
  widgetValues,
} from './readme.mjs';
import { chosenValues, usefulSettings } from '../settings.mjs';
import { ThemePicker } from './theme-picker.jsx';

const startThemes = { light: 'catppuccin-latte', dark: 'catppuccin-mocha' };
const templates = Object.entries(
  import.meta.glob('../../templates/*.json', { eager: true, import: 'default' }),
).map(([path, template]) => ({ id: path.split('/').at(-1).replace('.json', ''), ...template }));

// --- Drafts stay in the browser, so people can come back and go on.

const readDraft = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || undefined;
  } catch {
    return undefined;
  }
};
function useDraft(key, start) {
  const [draft, setDraft] = useState(() => readDraft(key) || start());
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(draft));
    } catch {
      // Without storage, the draft only lives as long as the page.
    }
  }, [key, draft]);
  return [draft, setDraft];
}

// --- Lists that people can sort

const withIds = (items) => items.map((item, index) => ({ ...item, id: index + 1 }));
const append = (items, added) => {
  const last = Math.max(0, ...items.map(({ id }) => id));
  return [...items, ...added.map((item, index) => ({ ...item, id: last + index + 1 }))];
};
const move = (items, index, step) => {
  const moved = [...items];
  moved.splice(index + step, 0, ...moved.splice(index, 1));
  return moved;
};

const arrows = { up: 'M12 19V5M5 12l7-7 7 7', down: 'M12 5v14M5 12l7 7 7-7', remove: 'M6 6l12 12M18 6L6 18' };
const IconButton = ({ icon, label, ...props }) => (
  <Button isIconOnly size="sm" variant="ghost" aria-label={label} {...props}>
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={arrows[icon]} />
    </svg>
  </Button>
);

function MoveButtons({ items, index, title, onChange }) {
  return (
    <>
      <IconButton
        icon="up"
        label={`Move ${title} up`}
        isDisabled={index === 0}
        onPress={() => onChange(move(items, index, -1))}
      />
      <IconButton
        icon="down"
        label={`Move ${title} down`}
        isDisabled={index === items.length - 1}
        onPress={() => onChange(move(items, index, 1))}
      />
      <IconButton
        icon="remove"
        label={`Remove ${title}`}
        onPress={() => onChange(items.filter((_, other) => other !== index))}
      />
    </>
  );
}

// What few people need stays closed.
const More = ({ label = 'More settings', children }) => (
  <Disclosure className="more">
    <Disclosure.Heading>
      <Button slot="trigger" variant="tertiary" className="more-trigger">
        {label}
        <Disclosure.Indicator />
      </Button>
    </Disclosure.Heading>
    <Disclosure.Content>
      <Disclosure.Body className="more-body">{children}</Disclosure.Body>
    </Disclosure.Content>
  </Disclosure>
);

// A button with a list. Items are [id, name] or [id, name, small text].
const Menu = ({ label, items, onPick, ...props }) => (
  <Dropdown>
    <Button variant="secondary" {...props}>
      {label}
    </Button>
    <Dropdown.Popover>
      <Dropdown.Menu aria-label={label} onAction={onPick}>
        {items.map(([id, name, detail]) => (
          <Dropdown.Item key={id} id={id} textValue={name}>
            <Label>{name}</Label>
            {detail && <Description>{detail}</Description>}
          </Dropdown.Item>
        ))}
      </Dropdown.Menu>
    </Dropdown.Popover>
  </Dropdown>
);

// --- Fields

function Text({ label, value = '', onChange, hint, isLong, ...props }) {
  const Field = isLong ? TextArea : Input;
  return (
    <TextField value={value} onChange={onChange} autoComplete="off" fullWidth>
      <Label>{label}</Label>
      <Field variant="secondary" {...props} />
      {hint && <Description>{hint}</Description>}
    </TextField>
  );
}

const Center = ({ value, onChange }) => (
  <Switch isSelected={Boolean(value)} onChange={onChange}>
    <Switch.Content>
      <Switch.Control>
        <Switch.Thumb />
      </Switch.Control>
      <Label>Centered</Label>
    </Switch.Content>
  </Switch>
);

const settingNamed = (widget, name) => widget.settings.find((setting) => setting.name === name);

const badgeTitle = ({ label, alt, content }) => {
  if (label || alt) return label || alt;
  const path = content?.match(/shields\.io\/([^?]+)/)?.[1];
  return path ? path.split('/').slice(0, 3).join(' ') : content || 'New badge';
};

function BadgeFields({ badge, onChange, widget }) {
  const set = (name) => (value) => onChange({ [name]: value });
  return (
    <div className="block-body">
      <Text
        label={settingNamed(widget, 'content').label}
        value={badge.content}
        onChange={(content) => onChange({ content, alt: undefined })}
        placeholder="docs: online"
        maxLength={400}
        spellCheck="false"
      />
      <Text
        label="Where a click leads"
        value={badge.link}
        onChange={set('link')}
        placeholder="https://example.com"
        maxLength={300}
        spellCheck="false"
      />
      <More>
        <Setting setting={settingNamed(widget, 'icon')} values={badge} onChange={set('icon')} />
        <Text label="Other name on the left" value={badge.label} onChange={set('label')} maxLength={40} />
      </More>
    </div>
  );
}

// Takes over the badges that somebody already has.
function PasteBadges({ onFound, onClose }) {
  const [result, setResult] = useState('');
  function read(text) {
    const { badges } = readBadges(text);
    if (badges.length) return onFound(badges);
    setResult(text.trim() && 'There is no badge from Shields in it.');
  }
  return (
    <div className="block-body paste">
      <Text isLong label="Paste your README here" onChange={read} rows={4} spellCheck="false" autoFocus />
      <p role="status">{result}</p>
      <Button size="sm" variant="secondary" onPress={onClose}>
        Cancel
      </Button>
    </div>
  );
}

// A row of badges. The badge creator and the README creator both use it.
function BadgesFields({ block, onChange, widget, offersProject }) {
  const [open, setOpen] = useState(null);
  const [isPasting, setIsPasting] = useState(false);
  const items = block.items || [];
  const set = (name) => (value) => onChange({ [name]: value });
  function add(badges, opens) {
    const added = append(items, badges);
    onChange({ items: added });
    setOpen(opens ? added.at(-1).id : null);
    setIsPasting(false);
  }
  const missing = projectBadges.filter(
    ({ badge }) => offersProject && !items.some(({ content }) => content === badge.content),
  );

  return (
    <>
      <ol className="blocks">
        {items.map((badge, index) => {
          const title = badgeTitle(badge);
          const isOpen = open === badge.id;
          return (
            <li key={badge.id} className="block">
              <div className="block-bar">
                <button
                  type="button"
                  className="block-title"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : badge.id)}
                >
                  {title}
                </button>
                <MoveButtons items={items} index={index} title={title} onChange={set('items')} />
              </div>
              {isOpen && (
                <BadgeFields
                  badge={badge}
                  widget={widget}
                  onChange={(changes) =>
                    onChange({
                      items: items.map((other) => (other.id === badge.id ? { ...other, ...changes } : other)),
                    })
                  }
                />
              )}
            </li>
          );
        })}
      </ol>
      {isPasting ? (
        <PasteBadges onFound={add} onClose={() => setIsPasting(false)} />
      ) : (
        <Menu
          label="Add a badge"
          items={[
            ...missing.map(({ name }) => [name, name]),
            ['own', 'Own text or link'],
            ['paste', 'Take over from a README'],
          ]}
          onPick={(id) => {
            if (id === 'paste') setIsPasting(true);
            else if (id === 'own') add([{ content: 'docs: online' }], true);
            else add([missing.find(({ name }) => name === id).badge]);
          }}
        />
      )}
      <More label="Look">
        {['layout', 'size'].map((name) => (
          <Setting key={name} setting={settingNamed(widget, name)} values={block} onChange={set(name)} />
        ))}
        <Center value={block.center} onChange={set('center')} />
      </More>
    </>
  );
}

// People see their own name in the fields, not the words that stand for it.
const shownText = (text, readme) => (hasName(readme) ? fill(text, previewName(readme)) : text);

function WidgetFields({ block, onChange, widget, readme }) {
  const settings = widget.settings.filter(({ type }) => type !== 'theme');
  const values = block.values || {};
  const shownValues = Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, shownText(value, readme)]),
  );
  const inspection = useInspection(widget, settings, chosenValues(settings, shownValues));
  const useful = usefulSettings(settings, values).filter(
    ({ type, name }) => type !== 'found' || inspection.choices?.[name],
  );
  const isMain = ({ isRequired, name }) => isRequired || name === 'layout';
  const show = (setting) => (
    <Setting
      key={setting.name}
      setting={setting}
      settings={settings}
      values={shownValues}
      {...(setting.isRequired && {
        error: inspection.isProblem && inspection.message,
        hint: inspection.message,
      })}
      {...(setting.type === 'found' && { choices: inspection.choices?.[setting.name] })}
      onChange={(value) => onChange({ values: { ...values, [setting.name]: value } })}
    />
  );
  return (
    <>
      {needsName(widget, readme) && (
        <Text
          label={subjects.repository.label}
          value={block.name}
          onChange={(name) => onChange({ name })}
          placeholder={subjects.repository.placeholder}
          maxLength={200}
          spellCheck="false"
        />
      )}
      {useful.filter(isMain).map(show)}
      <More>
        {useful.filter((setting) => !isMain(setting)).map(show)}
        <Center value={block.center} onChange={(center) => onChange({ center })} />
      </More>
    </>
  );
}

function BlockFields({ block, onChange, widgets, readme }) {
  const set = (name) => (value) => onChange({ [name]: value });
  const shown = (text) => shownText(text, readme);
  const widget = widgets.find(({ id }) => id === (block.type === 'badges' ? 'badge' : block.widget));
  if (block.type === 'line') return null;
  if (block.type === 'badges')
    return (
      <BadgesFields
        block={block}
        onChange={onChange}
        widget={widget}
        offersProject={readme.kind === 'project'}
      />
    );
  if (block.type === 'widget')
    return widget && <WidgetFields block={block} onChange={onChange} widget={widget} readme={readme} />;
  if (block.type === 'links')
    return (
      <>
        <Text
          isLong
          label="Links"
          value={shown(block.text)}
          onChange={set('text')}
          placeholder={'Website https://example.com\nBlog https://blog.example.com'}
          hint="One per line: the name, then the address."
          rows={5}
          spellCheck="false"
        />
        <Center value={block.center} onChange={set('center')} />
      </>
    );
  if (block.type === 'picture')
    return (
      <>
        <Text
          label="Address of the picture"
          value={block.src}
          onChange={set('src')}
          placeholder="docs/screenshot.png"
          hint="A file in your repository or a link."
          maxLength={500}
          spellCheck="false"
        />
        <Text label="What is on it?" value={shown(block.text)} onChange={set('text')} maxLength={200} />
        <Center value={block.center} onChange={set('center')} />
      </>
    );
  if (block.type === 'code')
    return (
      <>
        <Text
          isLong
          label="Code"
          value={shown(block.text)}
          onChange={set('text')}
          rows={6}
          className="css-input"
          spellCheck="false"
        />
        <Text label="Language" value={block.language} onChange={set('language')} maxLength={20} />
      </>
    );
  return (
    <>
      <Text
        label={blockTypes[block.type].label}
        value={shown(block.text)}
        onChange={set('text')}
        placeholder={block.hint}
        {...(block.type === 'text' && { isLong: true, rows: 8, hint: 'Markdown works here.' })}
      />
      {block.type === 'heading' && (
        <Choice
          label="Size"
          options={[
            ['1', 'Large'],
            ['2', 'Medium'],
            ['3', 'Small'],
          ]}
          value={String(block.level || 2)}
          onChange={(level) => onChange({ level: Number(level) })}
        />
      )}
      <Center value={block.center} onChange={set('center')} />
    </>
  );
}

// --- Preview

function Picture({ src, alt }) {
  const [failed, setFailed] = useState('');
  return failed === src ? (
    <p role="alert">{alt} did not load.</p>
  ) : (
    <img src={src} alt={alt} loading="lazy" onError={() => setFailed(src)} />
  );
}

function ShownBlock({ block, readme, mode, isLive, widgets, themes }) {
  const name = previewName(readme);
  const text = fill(block.text, name);
  if (block.type === 'line') return <hr />;
  if (block.type === 'picture') {
    const address = pictureAddress(fill(block.src, name));
    const src =
      !address || address.startsWith('https:')
        ? address
        : name.includes('/') &&
          `https://raw.githubusercontent.com/${name}/HEAD/${address.replace(/^\.?\//, '')}`;
    return src ? (
      <Picture src={src} alt={text || 'Picture'} />
    ) : (
      <p className="gap gap-picture">{address || block.hint}</p>
    );
  }
  // Gaps are only here, never in the code.
  if (block.type !== 'badges' && block.type !== 'widget' && !text.trim())
    return <p className="gap">{block.hint || 'Nothing here yet'}</p>;
  if (block.type === 'heading')
    return (
      <p className="readme-heading" data-level={block.level || 2}>
        {text}
      </p>
    );
  if (block.type === 'links') {
    const links = readLinks(text);
    return (
      <p>
        {links.length
          ? links.map(({ name }, index) => (
              <span key={index}>
                {index > 0 && ' · '}
                <u>{name}</u>
              </span>
            ))
          : 'No link with an address yet'}
      </p>
    );
  }
  if (block.type === 'text') return <Markdown text={text} />;
  if (block.type === 'code') return <pre>{text}</pre>;
  if (block.type === 'badges') {
    const widget = widgets.find(({ id }) => id === 'badge');
    return (
      <p className="readme-badges">
        {(block.items || [])
          .filter(({ content }) => content?.trim())
          .map((badge) => (
            <Picture
              key={badge.id}
              src={previewUrl(widget, '', optionsFor(badgeValues(badge, block, name), mode, readme, themes))}
              alt={badgeTitle(badge)}
            />
          ))}
      </p>
    );
  }
  const widget = widgets.find(({ id }) => id === block.widget);
  if (!widget) return null;
  const subject = widgetName(widget, block, name) || (widget.subject === 'none' ? '' : 'octocat/Hello-World');
  const options = optionsFor(widgetValues(widget, block, name), mode, readme, themes);
  return <Picture src={previewUrl(widget, subject, options, isLive)} alt={widget.name} />;
}

// The whole README like on GitHub. With onOpen, every part is a button that opens its fields.
function Shown({ readme, widgets, themes, mode, setMode, open, onOpen, titleOf, code, tracked, children }) {
  const [wantsLive, setWantsLive] = useState(false);
  const [copied, setCopied] = useState('');
  const shown = useDelayed(readme, 300);
  const isNamed = hasName(shown);
  return (
    <div className="page">
      <ReadmeFrame
        owner={previewName(shown).split('/').at(-1)}
        mode={mode}
        onModeChange={setMode}
        wantsLive={wantsLive}
        onLiveChange={
          isNamed && shown.blocks.some(({ type }) => type === 'widget') ? setWantsLive : undefined
        }
      >
        <div className="readme-blocks">
          {shown.blocks.map((block) => (
            <div
              key={block.id}
              className="part"
              data-center={Boolean(block.center)}
              data-open={open === block.id}
            >
              <ShownBlock
                block={block}
                readme={shown}
                mode={mode}
                isLive={wantsLive && isNamed}
                widgets={widgets}
                themes={themes}
              />
              {onOpen && (
                <button
                  type="button"
                  className="part-button"
                  aria-label={`Change ${titleOf(block)}`}
                  aria-pressed={open === block.id}
                  onClick={() => onOpen(open === block.id ? null : block.id)}
                />
              )}
            </div>
          ))}
          {children}
        </div>
      </ReadmeFrame>
      <CodeBox code={code} isCopied={copied === code} onCopied={setCopied} tracked={tracked} isCompact />
    </div>
  );
}

function NameField({ readme, onChange, label }) {
  const subject = subjects[kinds[readme.kind].subject];
  return (
    <TextField
      className="username"
      value={readme.name || ''}
      onChange={(name) => onChange({ name })}
      isInvalid={Boolean(readme.name) && !hasName(readme)}
      autoComplete="off"
      autoCapitalize="none"
      fullWidth
    >
      <Label>{label || subject.label}</Label>
      <Input className="creator-name" placeholder={subject.placeholder} maxLength={200} spellCheck="false" />
      <FieldError>{subject.invalid}</FieldError>
    </TextField>
  );
}

const Themes = ({ readme, onChange, themes, mode, setMode }) => (
  <More label="Theme">
    <ThemePicker
      themes={themes}
      mode={mode}
      onModeChange={setMode}
      picked={readme.themes}
      onChange={(id) => onChange({ themes: { ...readme.themes, [mode]: id } })}
    />
  </More>
);

// --- The pages

const startBadges = () => ({
  kind: 'project',
  name: '',
  themes: startThemes,
  blocks: [{ type: 'badges', id: 1, items: withIds(projectBadges.slice(0, 3).map(({ badge }) => badge)) }],
});

export function BadgeCreator({ widgets, themes }) {
  const [readme, setReadme] = useDraft('widgetbee:badges', startBadges);
  const [mode, setMode] = useState('light');
  const change = (changes) => setReadme({ ...readme, ...changes });
  const [block] = readme.blocks;
  return (
    <main>
      <div className="creator">
        <div className="creator-panel">
          <h1>Badge creator</h1>
          <NameField readme={readme} onChange={change} />
          <BadgesFields
            block={block}
            onChange={(changes) => change({ blocks: [{ ...block, ...changes }] })}
            widget={widgets.find(({ id }) => id === 'badge')}
            offersProject
          />
          <Themes readme={readme} onChange={change} themes={themes} mode={mode} setMode={setMode} />
        </div>
        <Shown
          readme={readme}
          widgets={widgets}
          themes={themes}
          mode={mode}
          setMode={setMode}
          code={readmeCode(readme, { widgets, themes, origin: location.origin })}
          tracked="badge-creator"
        />
      </div>
    </main>
  );
}

const fromTemplate = ({ kind, themes, blocks }, widgets, name) => ({
  kind,
  name,
  themes,
  // Some instances do not have all widgets.
  blocks: withIds(
    blocks
      .filter(({ type, widget }) => type !== 'widget' || widgets.some(({ id }) => id === widget))
      .map((block) => (block.items ? { ...block, items: withIds(block.items) } : block)),
  ),
});
// The first thing people see is the calmest template.
const firstTemplate = (kind) =>
  templates.find((template) => template.id === `${kind}-minimal`) ||
  templates.find((template) => template.kind === kind);

// GitHub only accepts addresses up to about 8,000 letters.
const MAX_ADDRESS = 7000;

// The README itself is the editor. Next to it is only what belongs to the part that somebody clicked.
export function ReadmeCreator({ widgets, themes }) {
  const [drafts, setDrafts] = useDraft('widgetbee:readme', () => ({ kind: 'profile' }));
  const [mode, setMode] = useState('light');
  const [open, setOpen] = useState(null);
  const [before, setBefore] = useState(null);
  const { kind } = drafts;
  const readme = drafts[kind] || fromTemplate(firstTemplate(kind), widgets, '');
  const save = (readme) => setDrafts({ ...drafts, [kind]: readme });
  const change = (changes) => save({ ...readme, ...changes });
  const address = submitUrl(readme, repository);
  const index = readme.blocks.findIndex(({ id }) => id === open);
  const block = readme.blocks[index];
  const titleOf = ({ type, widget }) =>
    type === 'widget' ? widgets.find(({ id }) => id === widget)?.name || widget : blockTypes[type].label;

  function add(id) {
    const added = Object.hasOwn(blockTypes, id)
      ? { type: id, ...blockTypes[id].start }
      : { type: 'widget', widget: id };
    const blocks = append(readme.blocks, [added]);
    change({ blocks });
    setOpen(blocks.at(-1).id);
  }

  return (
    <main>
      <div className="creator">
        {block ? (
          <div className="creator-panel" data-editing="true">
            <div className="part-bar">
              <h1>{titleOf(block)}</h1>
              <MoveButtons
                items={readme.blocks}
                index={index}
                title={titleOf(block)}
                onChange={(blocks) => change({ blocks })}
              />
            </div>
            <BlockFields
              key={block.id}
              block={block}
              onChange={(changes) =>
                change({
                  blocks: readme.blocks.map((other) => (other === block ? { ...other, ...changes } : other)),
                })
              }
              widgets={widgets}
              readme={readme}
            />
            <Button className="done" onPress={() => setOpen(null)}>
              Done
            </Button>
          </div>
        ) : (
          <div className="creator-panel">
            <h1>README creator</h1>
            <Choice
              label="What is the README for?"
              className="kinds"
              fullWidth
              options={Object.entries(kinds).map(([id, { label }]) => [id, label])}
              value={kind}
              onChange={(kind) => {
                setDrafts({ ...drafts, kind });
                setBefore(null);
              }}
            />
            <NameField
              readme={readme}
              onChange={change}
              label={kind === 'organization' ? 'Your organization on GitHub' : undefined}
            />
            <p>Click a part of the README to change it.</p>
            <More label="Templates">
              {templates
                .filter((template) => template.kind === kind)
                .map((template) => (
                  <Button
                    key={template.id}
                    variant="secondary"
                    fullWidth
                    onPress={() => {
                      setBefore(readme);
                      save(fromTemplate(template, widgets, readme.name));
                    }}
                  >
                    {template.title}
                    <small>by {template.by}</small>
                  </Button>
                ))}
              {before && (
                <button
                  type="button"
                  className="connect-why"
                  onClick={() => {
                    save(before);
                    setBefore(null);
                  }}
                >
                  Bring my README back
                </button>
              )}
              {address.length < MAX_ADDRESS && (
                <a className="connect-why" href={address} target="_blank" rel="noreferrer">
                  Suggest mine as a template
                </a>
              )}
            </More>
            <Themes readme={readme} onChange={change} themes={themes} mode={mode} setMode={setMode} />
          </div>
        )}
        <Shown
          readme={readme}
          widgets={widgets}
          themes={themes}
          mode={mode}
          setMode={setMode}
          open={open}
          onOpen={setOpen}
          titleOf={titleOf}
          code={readmeCode(readme, { widgets, themes, origin: location.origin })}
          tracked="readme-creator"
        >
          <Menu
            label="Add a part"
            className="add-part"
            items={[
              ...Object.entries(blockTypes).map(([id, { label }]) => [id, label]),
              ...widgets.filter(({ id }) => id !== 'badge').map(({ id, name }) => [id, name]),
            ]}
            onPick={add}
          />
        </Shown>
      </div>
    </main>
  );
}
