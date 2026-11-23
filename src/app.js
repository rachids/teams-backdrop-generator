const PRESETS = new Map([
  ['web', ['wordpress', 'php', 'laravel', 'git', 'composer']],
  ['ai', ['markdown', 'ollama', 'crewai', 'langflow', 'gradio']],
]);
const SELECTION_LIMIT = 12;
const iconsBySlug = new Map(ICONS.map((tool) => [tool.slug, tool]));

const canvas = document.querySelector('#wall');
const searchInput = document.querySelector('#icon-search');
const selectedLogos = document.querySelector('#selected-logos');
const download = document.querySelector('#download');
const emptyMessage = document.querySelector('#empty-message');
const contrastMessage = document.querySelector('#contrast-message');
const downloadMessage = document.querySelector('#download-message');
const selectionSummary = document.querySelector('#selection-summary');
const selectionMessage = document.querySelector('#selection-message');
const foregroundLabel = document.querySelector('#foreground-label');
const presetButtons = document.querySelectorAll('[data-preset]');

const style = { ...WALL_STYLE };
let selection = new Set(PRESETS.get('web'));

function createRemoveButton(tool, position) {
  const button = document.createElement('button');
  const name = document.createElement('span');
  const removeMark = document.createElement('span');

  button.type = 'button';
  button.className = 'tool';
  button.setAttribute('aria-label', `Retirer ${iconLabel(tool)}`);
  button.title = `Retirer ${iconLabel(tool)}`;
  name.textContent = tool.name;
  removeMark.className = 'remove-mark';
  removeMark.setAttribute('aria-hidden', 'true');
  removeMark.textContent = '×';
  button.append(createIconGraphic(tool), name, removeMark);
  button.addEventListener('click', () => {
    selection.delete(tool.slug);
    renderSelection();
    const next = selectedLogos.children[Math.min(position, selection.size - 1)] ?? searchInput;
    next.focus();
  });

  return button;
}

function selectedTools() {
  return [...selection].map((slug) => iconsBySlug.get(slug));
}

function unavailableReason(tool) {
  if (selection.has(tool.slug)) return 'Déjà sélectionné';
  return selection.size >= SELECTION_LIMIT ? 'Limite atteinte' : '';
}

function addIcon(tool) {
  if (unavailableReason(tool)) return false;

  selection.add(tool.slug);
  renderSelection();
  return true;
}

function luminance(hex) {
  const [red, green, blue] = hex.slice(1).match(/../g).map((pair) => {
    const value = Number.parseInt(pair, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function hasWeakContrast(tools) {
  const background = luminance(style.background);
  const contrastWithBackground = (hex) => {
    const foreground = luminance(hex);
    return (Math.max(background, foreground) + 0.05) / (Math.min(background, foreground) + 0.05);
  };

  return tools.some((tool) => contrastWithBackground(style.useCatalogueColours ? tool.hex : style.foreground) < 3)
    || (style.showNames && contrastWithBackground(style.foreground) < 4.5);
}

function renderWall(tools = selectedTools()) {
  const empty = tools.length === 0;
  drawWall(canvas, tools, style);

  const warning = !empty && hasWeakContrast(tools)
    ? 'Contraste faible. Ajustez les couleurs pour rendre le mur plus lisible.'
    : '';
  if (contrastMessage.textContent !== warning) contrastMessage.textContent = warning;

  canvas.setAttribute('aria-label', empty
    ? 'Mur de commanditaires vide'
    : `Mur de commanditaires avec ${tools.map((tool) => tool.name).join(', ')}`);
  emptyMessage.hidden = !empty;
  downloadMessage.textContent = '';
  download.disabled = empty;
  foregroundLabel.textContent = style.useCatalogueColours ? 'Noms' : 'Logos et noms';
}

function renderSelection() {
  const tools = selectedTools();
  selectedLogos.replaceChildren(...tools.map(createRemoveButton));

  for (const button of presetButtons) {
    const preset = PRESETS.get(button.dataset.preset);
    const matches = selection.size === preset.length && preset.every((slug) => selection.has(slug));
    button.setAttribute('aria-current', matches);
  }

  selectionSummary.textContent = `${tools.length} sur ${SELECTION_LIMIT}`;
  selectionMessage.textContent = tools.length === SELECTION_LIMIT
    ? 'Retirez un logo pour en ajouter un autre.'
    : '';
  renderWall(tools);
}

document.querySelector('#catalogue-size').textContent = `${ICONS.length.toLocaleString('fr-FR')} logos`;
setupIconSearch({
  input: searchInput,
  results: document.querySelector('#search-results'),
  message: document.querySelector('#search-message'),
  unavailableReason,
  addIcon,
});

for (const button of presetButtons) {
  button.addEventListener('click', () => {
    selection = new Set(PRESETS.get(button.dataset.preset));
    renderSelection();
  });
}

for (const id of ['background', 'foreground']) {
  const input = document.querySelector(`#${id}`);
  const value = document.querySelector(`#${id}-value`);
  input.value = style[id];
  value.textContent = input.value.toUpperCase();
  input.addEventListener('input', () => {
    style[id] = input.value;
    value.textContent = input.value.toUpperCase();
    renderWall();
  });
}

for (const [id, key] of [['catalogue-colours', 'useCatalogueColours'], ['show-names', 'showNames']]) {
  const input = document.querySelector(`#${id}`);
  input.checked = style[key];
  input.addEventListener('change', () => {
    style[key] = input.checked;
    renderWall();
  });
}

download.addEventListener('click', () => {
  downloadMessage.textContent = '';
  canvas.toBlob((blob) => {
    if (!blob) {
      downloadMessage.textContent = 'Le PNG n’a pas pu être créé. Réessayez le téléchargement.';
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mon-fond-teams.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }, 'image/png');
});

renderSelection();
