// Rules about the settings of a widget. Shared by the server and the page.

// The default stays out of the URL. Without a standard, it is the first choice.
export const standardOf = ({ standard, choices }) => standard ?? choices?.[0].value ?? '';

// uselessIf: { layout: 'numbers|dots' } has a pattern for the value of another setting. Several settings
// have to match together, and a list has several such cases.
const isUseful = ({ uselessIf }, settings, values) =>
  ![uselessIf ?? []].flat().some((patterns) =>
    Object.entries(patterns).every(([name, pattern]) => {
      const other = settings.find((setting) => setting.name === name);
      return new RegExp(`^(?:${pattern})$`).test(values[name]?.trim() || standardOf(other));
    }),
  );

// Only the settings and choices that change something in the picture.
export const usefulSettings = (settings, values) =>
  settings
    .filter((setting) => isUseful(setting, settings, values))
    .map((setting) =>
      setting.choices
        ? { ...setting, choices: setting.choices.filter((choice) => isUseful(choice, settings, values)) }
        : setting,
    );

// What a setting shows. A choice that is not there at the moment gives way to the last one.
export function shownValue(setting, values) {
  const value = values[setting.name] || standardOf(setting);
  if (!setting.choices || setting.choices.some((choice) => choice.value === value)) return value;
  return setting.choices.at(-1).value;
}

// Some widgets need at least one of their parts, so the last one can not be turned off.
export const isLastPart = (setting, settings, values) =>
  Boolean(setting.keepsOne) &&
  settings.filter((other) => other.keepsOne && shownValue(other, values) === 'show').length === 1 &&
  shownValue(setting, values) === 'show';

// Settings for the URL. Empty fields, defaults and what changes nothing stay out of it.
export const chosenValues = (settings, values) =>
  Object.fromEntries(
    usefulSettings(settings, values)
      .map((setting) => [setting, values[setting.name]?.trim()])
      .filter(
        ([setting, value]) =>
          value &&
          value !== standardOf(setting) &&
          (!setting.choices || setting.choices.some((choice) => choice.value === value)),
      )
      .map(([{ name }, value]) => [name, value]),
  );
