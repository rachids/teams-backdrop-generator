const PRESETS = new Map([
  ['web', ['wordpress', 'php', 'laravel', 'git', 'composer']],
  ['ai', ['markdown', 'ollama', 'crewai', 'langflow', 'gradio']],
]);

const canvas = document.querySelector('#wall');
const catalogue = document.querySelector('#catalogue');
const download = document.querySelector('#download');
const emptyMessage = document.querySelector('#empty-message');
const contrastMessage = document.querySelector('#contrast-message');
const downloadMessage = document.querySelector('#download-message');
const selectionSummary = document.querySelector('#selection-summary');
const foregroundLabel = document.querySelector('#foreground-label');
const presetButtons = document.querySelectorAll('[data-preset]');

const style = { ...WALL_STYLE };
let selection = new Set(PRESETS.get('web'));

function createToolButton(tool) {
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const button = document.createElement('button');
  const svg = document.createElementNS(svgNamespace, 'svg');
  const path = document.createElementNS(svgNamespace, 'path');
  const name = document.createElement('span');

  button.type = 'button';
  button.className = 'tool';
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', tool.path);
  svg.append(path);
  name.textContent = tool.name;
  button.append(svg, name);
  button.addEventListener('click', () => {
    if (!selection.delete(tool.slug)) selection.add(tool.slug);
    render();
  });

  return button;
}

const toolButtons = ICONS.map((tool) => {
  const button = createToolButton(tool);
  catalogue.append(button);
  return { tool, button };
});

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

function render() {
  const tools = ICONS.filter((tool) => selection.has(tool.slug));
  const empty = tools.length === 0;
  drawWall(canvas, tools, style);

  for (const { tool, button } of toolButtons) {
    button.setAttribute('aria-pressed', selection.has(tool.slug));
  }

  for (const button of presetButtons) {
    const preset = PRESETS.get(button.dataset.preset);
    const matches = selection.size === preset.length && preset.every((slug) => selection.has(slug));
    button.setAttribute('aria-current', matches);
  }

  const summary = `${tools.length} sur ${ICONS.length}`;
  if (selectionSummary.textContent !== summary) selectionSummary.textContent = summary;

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

for (const button of presetButtons) {
  button.addEventListener('click', () => {
    selection = new Set(PRESETS.get(button.dataset.preset));
    render();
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
    render();
  });
}

for (const [id, key] of [['catalogue-colours', 'useCatalogueColours'], ['show-names', 'showNames']]) {
  const input = document.querySelector(`#${id}`);
  input.checked = style[key];
  input.addEventListener('change', () => {
    style[key] = input.checked;
    render();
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

render();
