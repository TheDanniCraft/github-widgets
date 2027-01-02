import { useState } from 'react';
import {
  Button,
  ColorArea,
  ColorField,
  ColorPicker,
  ColorSlider,
  ColorSwatch,
  Description,
  Disclosure,
  Label,
  Slider,
  TextArea,
  TextField,
  parseColor,
} from '@heroui/react';
import { noStyle, styleQuery } from './embed.mjs';
import { hasCard, limits } from '../style-limits.mjs';

function ColorSetting({ label, unset, start, value, onChange }) {
  // Keeps the hue while the color is white, grey or black.
  const [color, setColor] = useState(() => parseColor(start));
  const shown = value ? color : parseColor(start);
  const change = (next) => {
    if (!next) return;
    setColor(next);
    onChange(next.toString('hex').toLowerCase());
  };
  return (
    <ColorPicker value={shown} onChange={change}>
      <ColorPicker.Trigger className="color-setting">
        <ColorSwatch color={value || (unset === 'None' ? '#ffffff00' : start)} />
        <span>
          <Label>{label}</Label>
          <span className="color-value">{value || unset}</span>
        </span>
      </ColorPicker.Trigger>
      <ColorPicker.Popover className="color-popover">
        <ColorArea aria-label={label} colorSpace="hsb" xChannel="saturation" yChannel="brightness">
          <ColorArea.Thumb />
        </ColorArea>
        <ColorSlider aria-label="Hue" channel="hue" colorSpace="hsb">
          <ColorSlider.Track>
            <ColorSlider.Thumb />
          </ColorSlider.Track>
        </ColorSlider>
        <ColorField aria-label="Hex color">
          <ColorField.Group variant="secondary">
            <ColorField.Input />
          </ColorField.Group>
        </ColorField>
        {value && (
          <Button size="sm" variant="secondary" fullWidth onPress={() => onChange('')}>
            {unset === 'None' ? `Remove ${label.toLowerCase()}` : 'Use the theme color'}
          </Button>
        )}
      </ColorPicker.Popover>
    </ColorPicker>
  );
}

function NumberSetting({ label, unit, range, step, value, onChange }) {
  return (
    <Slider
      value={value}
      onChange={onChange}
      minValue={range[0]}
      maxValue={range[1]}
      step={step}
      className="number-setting"
    >
      <Label>{label}</Label>
      <Slider.Output>{`${value}${unit}`}</Slider.Output>
      <Slider.Track>
        <Slider.Fill />
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  );
}

// Colors, card and CSS. Every widget has them, the server applies them in src/style.mjs.
export function StyleSettings({ classes, theme, background, alwaysCard, value, onChange }) {
  const set = (name) => (next) => onChange({ ...value, [name]: next });
  const ground = background || theme.gradient?.[1];
  const changed = Object.keys(styleQuery(value, alwaysCard)).length > 0;
  return (
    <Disclosure className="own-style">
      <Disclosure.Heading>
        <Button slot="trigger" variant="tertiary" className="own-style-trigger">
          Your own style
          <Disclosure.Indicator />
        </Button>
      </Disclosure.Heading>
      <Disclosure.Content>
        <Disclosure.Body className="own-style-body">
          <div className="color-settings">
            <ColorSetting
              label="Background"
              unset={ground ? 'Theme color' : 'None'}
              start={ground || '#ffffff'}
              value={value.background}
              onChange={set('background')}
            />
            <ColorSetting
              label="Border"
              unset="None"
              start="#ffffff"
              value={value.border}
              onChange={set('border')}
            />
            <ColorSetting
              label="Text"
              unset="Theme color"
              start={theme.text}
              value={value.text}
              onChange={set('text')}
            />
            <ColorSetting
              label="Accent"
              unset="Theme color"
              start={theme.accent}
              value={value.accent}
              onChange={set('accent')}
            />
          </div>
          {(alwaysCard || hasCard({ ...value, gradient: theme.gradient || background })) && (
            <NumberSetting
              label="Corners"
              unit=" px"
              range={limits.radius}
              step={1}
              value={value.radius}
              onChange={set('radius')}
            />
          )}
          <NumberSetting
            label="Tilt"
            unit="°"
            range={limits.rotate}
            step={0.5}
            value={value.rotate}
            onChange={set('rotate')}
          />
          <TextField value={value.css} onChange={set('css')} maxLength={limits.css} fullWidth>
            <Label>CSS</Label>
            <TextArea
              className="css-input"
              variant="secondary"
              rows={4}
              placeholder=".card { stroke-width: 6 }"
              spellCheck="false"
              autoCapitalize="none"
              autoCorrect="off"
            />
            <Description>
              You can style {classes.map((name) => `.${name}`).join(', ')}. Fonts and images from other
              websites do not load in a README.
            </Description>
          </TextField>
          {changed && (
            <Button size="sm" variant="secondary" onPress={() => onChange(noStyle)}>
              Remove my style
            </Button>
          )}
        </Disclosure.Body>
      </Disclosure.Content>
    </Disclosure>
  );
}
