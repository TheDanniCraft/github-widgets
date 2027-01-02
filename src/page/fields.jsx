import { useEffect, useState } from 'react';
import {
  Button,
  Description,
  FieldError,
  Input,
  Label,
  ListBox,
  SearchField,
  Select,
  Switch,
  TextField,
} from '@heroui/react';
import { isLastPart, shownValue } from '../settings.mjs';

// The fields for the settings of a widget, for its own page and for the creators.

// The preview follows the typing with a short delay.
export function useDelayed(value, delay = 250) {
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
export function useInspection(widget, settings, values) {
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

const Logo = ({ path, size = 20 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
    <path d={path} />
  </svg>
);

// Searches the logos on the server. There are more than 3,000, so the page never loads all of them.
function useIcons(search) {
  const text = useDelayed(search.trim());
  const [found, setFound] = useState({ text: '', icons: [] });
  useEffect(() => {
    if (!text) return;
    const controller = new AbortController();
    fetch(`/api/icons?${new URLSearchParams({ search: text })}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : []))
      .then((icons) => setFound({ text, icons }))
      .catch(() => controller.signal.aborted || setFound({ text, icons: [] }));
    return () => controller.abort();
  }, [text]);
  return { icons: text && search.trim() ? found.icons : [], isDone: found.text === search.trim() };
}

function IconResults({ icons, onPick }) {
  return (
    <ul className="icon-results">
      {icons.map((icon) => (
        <li key={icon.slug}>
          <Button size="sm" variant="secondary" onPress={() => onPick(icon)}>
            <Logo path={icon.path} size={16} />
            {icon.name}
          </Button>
        </li>
      ))}
    </ul>
  );
}

// One icon: a name from Simple Icons or the address of a picture.
function IconSetting({ setting, value, onChange }) {
  const isAddress = /[/:]/.test(value);
  const { icons } = useIcons(isAddress ? '' : value);
  const isChosen = icons.some(({ slug }) => slug === value);
  return (
    <div className="icon-setting">
      <TextField value={value} onChange={onChange} autoComplete="off" autoCapitalize="none" fullWidth>
        <Label>{setting.label}</Label>
        <Input placeholder={setting.placeholder} maxLength={setting.maxLength} spellCheck="false" />
        <Description>Search by name, or paste the address of your own picture.</Description>
      </TextField>
      {!isChosen && icons.length > 0 && (
        <IconResults icons={icons.slice(0, 6)} onPick={({ slug }) => onChange(slug)} />
      )}
    </div>
  );
}

const splitItems = (value) => value.split(',').filter((item) => item.trim());

// A list of logos. Names that have no logo are fine too.
function IconsSetting({ setting, value, onChange, error }) {
  const [search, setSearch] = useState('');
  const [address, setAddress] = useState('');
  const [names, setNames] = useState({});
  const { icons, isDone } = useIcons(search);
  const items = splitItems(value);
  // A comma separates the logos, and a line separates the name from the picture.
  const own = search.replace(/[,|]/g, ' ').trim();
  function add(item, name) {
    if (!items.includes(item)) onChange([...items, item].join(','));
    if (name) setNames({ ...names, [item]: name });
    setSearch('');
    setAddress('');
  }
  const addOwn = () => own && add(address.trim() ? `${own}|${address.trim().replaceAll(',', '%2C')}` : own);
  return (
    <div className="icon-setting">
      <SearchField
        value={search}
        onChange={setSearch}
        onSubmit={() => (icons[0] && isDone ? add(icons[0].slug, icons[0].name) : addOwn())}
        fullWidth
      >
        <Label>{setting.label}</Label>
        <SearchField.Group>
          <SearchField.SearchIcon />
          <SearchField.Input placeholder="Search 3,000 logos" />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
      {error && <p className="icon-error">{error}</p>}
      {icons.length > 0 && (
        <IconResults icons={icons.slice(0, 12)} onPick={({ slug, name }) => add(slug, name)} />
      )}
      {own && isDone && !icons.some(({ name }) => name.toLowerCase() === own.toLowerCase()) && (
        <div className="icon-own">
          <TextField value={address} onChange={setAddress} autoCapitalize="none" fullWidth>
            <Label>{`Not there? Add “${own}” yourself`}</Label>
            <Input placeholder="Address of a picture, optional" maxLength={300} spellCheck="false" />
          </TextField>
          <Button size="sm" onPress={addOwn}>
            Add
          </Button>
        </div>
      )}
      {items.length > 0 && (
        <ul className="icon-items" aria-label="Chosen">
          {items.map((item) => {
            const name = names[item] || item.split('|')[0];
            return (
              <li key={item}>
                {name}
                <button
                  type="button"
                  aria-label={`Remove ${name}`}
                  onClick={() => onChange(items.filter((other) => other !== item).join(','))}
                >
                  ×
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const fields = {
  text: TextSetting,
  switch: SwitchSetting,
  found: FoundSetting,
  icon: IconSetting,
  icons: IconsSetting,
};

export function Setting({ setting, settings, values, onChange, ...props }) {
  const Field = fields[setting.type] || SelectSetting;
  return (
    <Field
      setting={setting}
      {...props}
      {...(setting.type === 'switch' && { isDisabled: isLastPart(setting, settings, values) })}
      value={shownValue(setting, values)}
      onChange={onChange}
    />
  );
}
