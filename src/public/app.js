const $ = (selector) => document.querySelector(selector);
const dialog = $('#widget-dialog'),
  form = $('#settings'),
  username = $('#username'),
  settings = $('#widget-settings');
const image = $('#widget-preview'),
  empty = $('#preview-empty'),
  error = $('#preview-error');
const snippet = $('#snippet'),
  copy = $('#copy'),
  state = $('#data-state');
let widget,
  generation = 0,
  controller,
  timer,
  imageUrl;
const validUsername = () =>
  /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(username.value) && !username.value.includes('--');
const catalog = fetch('/api/widgets').then((response) => {
  if (!response.ok) throw new Error('Widgets unavailable');
  return response.json();
});
catalog.catch(() => {});

function showEmpty(title, text) {
  empty.querySelector('h3').textContent = title;
  empty.querySelector('p').textContent = text;
}

function resetPreview() {
  generation++;
  controller?.abort();
  if (imageUrl) {
    URL.revokeObjectURL(imageUrl);
    imageUrl = null;
  }
  image.hidden = true;
  image.removeAttribute('src');
  error.hidden = true;
  empty.hidden = false;
  showEmpty('Your profile goes here.', 'Enter your username to see your widget.');
  snippet.value = '';
  copy.disabled = true;
  state.textContent = 'WAITING FOR USERNAME';
  $('#copy-status').textContent = '';
}

function resetForm() {
  clearTimeout(timer);
  resetPreview();
  form.reset();
  username.removeAttribute('aria-invalid');
  $('#username-error').textContent = '';
}

function buildSettings() {
  settings.replaceChildren(
    ...widget.settings.map(({ name, label, help, choices }) => {
      const field = document.createElement('div');
      field.className = 'setting';
      const title = document.createElement('label');
      title.htmlFor = 'setting-' + name;
      title.textContent = label;
      const select = document.createElement('select');
      select.id = 'setting-' + name;
      select.name = name;
      select.replaceChildren(...choices.map((choice) => new Option(choice.label, choice.value)));
      field.append(title, select);
      if (help) {
        const text = document.createElement('p');
        text.className = 'field-help';
        text.textContent = help;
        field.append(text);
      }
      return field;
    }),
  );
}

async function update() {
  clearTimeout(timer);
  resetPreview();
  const entered = username.value;
  const valid = validUsername();
  username.setAttribute('aria-invalid', String(Boolean(entered) && !valid));
  $('#username-error').textContent =
    entered && !valid ? 'Enter a valid GitHub username (letters, numbers and single hyphens).' : '';
  if (!widget || !entered || !valid) return;
  const sequence = generation;
  controller = new AbortController();
  state.textContent = 'LOADING';
  showEmpty('Loading your widget…', 'Reading the data for @' + entered + '.');
  const chosen = widget.settings.map(({ name }) => [name, form.elements[name].value]);
  try {
    const response = await fetch(
      `/preview/${widget.id}.svg?` + new URLSearchParams([['username', entered], ...chosen]),
      { signal: controller.signal },
    );
    if (!response.ok) throw new Error('Preview unavailable');
    const svg = await response.blob();
    if (sequence !== generation) return;
    imageUrl = URL.createObjectURL(svg);
    image.src = imageUrl;
    image.alt = widget.name + ' for @' + entered;
    image.hidden = false;
    empty.hidden = true;
    state.textContent = 'LIVE DATA';
    const embed = new URL(`/${widget.path}/${encodeURIComponent(entered)}`, location.origin);
    embed.search = new URLSearchParams(chosen);
    snippet.value = `![${widget.name} for @${entered}](${embed.href})`;
    copy.disabled = false;
  } catch (reason) {
    if (reason.name === 'AbortError' || sequence !== generation) return;
    empty.hidden = true;
    error.hidden = false;
    state.textContent = 'UNAVAILABLE';
  }
}

async function open(tile) {
  widget = null;
  resetForm();
  settings.replaceChildren();
  $('#settings-error').textContent = '';
  $('#dialog-title').textContent = tile.querySelector('h3').textContent;
  dialog.showModal();
  username.focus();
  try {
    const found = (await catalog).find(({ id }) => id === tile.dataset.widget);
    if (!found) throw new Error('Unknown widget');
    if (!dialog.open) return;
    widget = found;
    $('#dialog-category').textContent = widget.category.toUpperCase() + ' WIDGET';
    $('#dialog-intro').textContent = widget.intro || '';
    $('#dialog-note').textContent = widget.note || '';
    image.width = widget.width;
    image.height = widget.height;
    buildSettings();
    update();
  } catch {
    $('#settings-error').textContent = 'The widget settings could not be loaded. Please reload the page.';
  }
}

const tiles = [...document.querySelectorAll('.widget-tile')];
for (const tile of tiles) tile.addEventListener('click', () => open(tile));
$('#close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close();
  }
});
// The close event arrives late, so it must not clear a dialog that is already open again.
dialog.addEventListener('close', () => {
  if (!dialog.open) resetForm();
});
username.addEventListener('input', () => {
  resetPreview();
  clearTimeout(timer);
  timer = setTimeout(update, 300);
});
settings.addEventListener('change', update);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  update();
});
$('#retry-preview').addEventListener('click', update);
copy.addEventListener('click', async () => {
  if (copy.disabled) return;
  try {
    await navigator.clipboard.writeText(snippet.value);
    $('#copy-status').textContent = 'Copied. Paste it into your profile README.';
  } catch {
    snippet.focus();
    snippet.select();
    $('#copy-status').textContent = 'Select and copy the code above.';
  }
});
$('#widget-search').addEventListener('input', (event) => {
  const query = event.target.value.trim().toLowerCase();
  for (const tile of tiles) tile.hidden = !tile.dataset.search.includes(query);
  $('#no-results').hidden = tiles.some((tile) => !tile.hidden);
});
