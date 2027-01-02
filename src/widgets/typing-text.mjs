import { escapeText, frame, isShown, letters, notice, pickChoice, visibility } from '../svg.mjs';

const MAX_LINES = 6;
const MAX_LETTERS = 60;

const lines = {
  name: 'lines',
  label: 'Your lines, separated by semicolons',
  help: 'Up to six lines with 60 letters each, URL-encoded.',
  type: 'text',
  placeholder: 'Hi, I build things; I like bees',
  maxLength: 300,
  isRequired: true,
};
const size = {
  name: 'size',
  label: 'Size',
  standard: 'medium',
  choices: [
    { value: 'small', label: 'Small' },
    { value: 'medium', label: 'Medium' },
    { value: 'large', label: 'Large' },
  ],
};
const align = {
  name: 'align',
  label: 'Alignment',
  // The picture is as wide as the longest line, so a single one has nowhere to go.
  uselessIf: { lines: '[^;]+[;\\s]*' },
  choices: [
    { value: 'left', label: 'Left' },
    { value: 'center', label: 'Centered' },
  ],
};
const speed = {
  name: 'speed',
  label: 'Speed',
  standard: 'normal',
  choices: [
    { value: 'slow', label: 'Slow' },
    { value: 'normal', label: 'Normal' },
    { value: 'fast', label: 'Fast' },
  ],
};
const color = {
  name: 'color',
  label: 'Color',
  choices: [
    { value: 'text', label: 'Text color' },
    { value: 'accent', label: 'Accent color' },
  ],
};
const repeat = visibility('repeat', 'Start again at the end');
const cursor = visibility('cursor', 'Cursor');

const fontSizes = { small: 16, medium: 24, large: 36 };
const perLetter = { slow: 0.11, normal: 0.07, fast: 0.04 };
const PAUSE = 1.6;

const example = ['Hi there, nice to see you', 'I build things for the web', 'Have a look around'];

const cut = (value) => {
  const all = letters(value.replace(/\s+/g, ' ').trim()).slice(0, MAX_LETTERS);
  return { text: all.map(({ letter }) => letter).join(''), widths: all.map(({ width }) => width) };
};
const widthOf = ({ widths }) => widths.reduce((sum, width) => sum + width, 0);

const measure = ({ lines, size }) => {
  const fontSize = fontSizes[size];
  const longest = Math.max(10, ...(lines.length ? lines : example.map(cut)).map(widthOf));
  return {
    width: Math.ceil(longest * fontSize * 0.6 + fontSize * 0.6) + 8,
    height: Math.round(fontSize * 1.7),
  };
};

// What happens when, in seconds. Each step is the number of typed letters from then on.
export function timeline(lines, seconds, isRepeated) {
  const steps = [];
  let time = 0;
  lines.forEach(({ widths }, line) => {
    for (let typed = 0; typed <= widths.length; typed++, time += seconds) steps.push({ time, line, typed });
    time += PAUSE;
    if (!isRepeated && line === lines.length - 1) return;
    for (let typed = widths.length - 1; typed >= 0; typed--, time += seconds / 2)
      steps.push({ time, line, typed });
    time += 0.25;
  });
  return { steps, duration: time };
}

export default {
  id: 'typing-text',
  path: 'typing',
  name: 'Typing text',
  category: 'Content',
  description: 'Types your own lines, one after the other.',
  note: 'Up to six lines with 60 letters each. People who turned off animations on their device see your first line without movement.',
  subject: 'none',
  width: 375,
  height: 41,
  size: measure,
  settings: [lines, size, align, speed, color, cursor, repeat],
  options: (params) => ({
    lines: (params.get('lines') || '')
      .slice(0, lines.maxLength)
      .split(';')
      .map(cut)
      .filter(({ text }) => text)
      .slice(0, MAX_LINES),
    size: pickChoice(params, size),
    align: pickChoice(params, align),
    speed: pickChoice(params, speed),
    color: pickChoice(params, color),
    cursor: isShown(params, cursor),
    repeat: isShown(params, repeat),
  }),
  classes: ['line', 'cursor'],
  load: async () => ({}),
  // Your own lines are as good as an example.
  sample: ({ options }) => (options.lines.length ? undefined : { lines: example.map(cut) }),
  render: (data, { text, accent, ...options }) => {
    const box = measure(options);
    const lines = options.lines.length ? options.lines : data.lines;
    if (!lines) return notice(box, 'Add your text to the address', text);
    const fontSize = fontSizes[options.size];
    const unit = fontSize * 0.6;
    const baseline = Math.round(fontSize * 1.15);
    const { steps, duration } = timeline(lines, perLetter[options.speed], options.repeat);
    const start = (line) =>
      options.align === 'center' ? (box.width - widthOf(lines[line]) * unit - unit) / 2 : 4;
    const typedWidth = ({ line, typed }) =>
      lines[line].widths.slice(0, typed).reduce((sum, width) => sum + width, 0) * unit;
    const fill = options.color === 'accent' ? accent : text;
    const animate = (attribute, entries) => {
      const changes = entries.filter(({ value }, index) => !index || value !== entries[index - 1].value);
      return `<animate attributeName="${attribute}" calcMode="discrete" dur="${duration.toFixed(2)}s" ${options.repeat ? 'repeatCount="indefinite"' : 'fill="freeze"'} keyTimes="${changes.map(({ time }) => (time / duration).toFixed(4)).join(';')}" values="${changes.map(({ value }) => value).join(';')}"/>`;
    };
    const draw = (line) =>
      `<text class="line" x="${start(line).toFixed(1)}" y="${baseline}" font-size="${fontSize}" font-weight="700" fill="${fill}" textLength="${(widthOf(lines[line]) * unit).toFixed(1)}" lengthAdjust="spacingAndGlyphs" xml:space="preserve">${escapeText(lines[line].text)}</text>`;
    const moving = lines
      .map((_, line) => {
        const widths = steps.map((step) => ({
          time: step.time,
          value: step.line === line ? typedWidth(step).toFixed(1) : '0.0',
        }));
        // Where nothing moves, the first line stands there completely.
        const still = line ? 0 : (widthOf(lines[0]) * unit).toFixed(1);
        return `<clipPath id="typed-${line}"><rect x="${start(line).toFixed(1)}" y="0" width="${still}" height="${box.height}">${animate('width', widths)}</rect></clipPath><g clip-path="url(#typed-${line})">${draw(line)}</g>`;
      })
      .join('');
    const places = steps.map((step) => ({
      time: step.time,
      value: (start(step.line) + typedWidth(step) + unit * 0.15).toFixed(1),
    }));
    const bar = options.cursor
      ? `<rect class="cursor" x="${places[0].value}" y="${(baseline - fontSize * 0.85).toFixed(1)}" width="${Math.max(2, fontSize / 10).toFixed(1)}" height="${(fontSize * 1.1).toFixed(1)}" fill="${accent}">${animate('x', places)}<animate attributeName="opacity" calcMode="discrete" dur="1s" repeatCount="indefinite" keyTimes="0;0.5" values="1;0"/></rect>`
      : '';
    return frame(
      box,
      { title: lines.map(({ text }) => text).join(', '), text },
      `<style>.still{display:none}@media (prefers-reduced-motion:reduce){.still{display:inline}.moving{display:none}}</style><g class="still">${draw(0)}</g><g class="moving">${moving}${bar}</g>`,
    );
  },
};
