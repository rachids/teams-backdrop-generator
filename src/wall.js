const WALL_STYLE = {
  background: '#111b31',
  foreground: '#ffffff',
  useCatalogueColours: false,
  showNames: false,
};

const LOGO_SIZE = 113;
const LOGO_SIZES = { php: 152, laravel: 124, composer: 140, markdown: 140, crewai: 108 };

function layoutWall(tools) {
  if (tools.length === 0) return [];

  const placements = [];
  const missingFromSides = new Set(tools);
  const repeatedSidePlacements = [];

  for (let row = 0; row < 4; row++) {
    const offset = row % 2 === 0 ? -55 : 55;
    for (let column = 0; column < 7; column++) {
      const x = 210 + column * 250 + offset;
      const y = 171 + row * 246;
      const tool = tools[(row * 8 + column) % tools.length];
      const placement = { x, y, tool };
      placements.push(placement);

      if ((column < 2 || column > 4) && !missingFromSides.delete(tool)) {
        repeatedSidePlacements.push(placement);
      }
    }
  }

  // Remplace les doublons latéraux pour que chaque outil y figure au moins une fois.
  let index = 0;
  for (const tool of missingFromSides) {
    repeatedSidePlacements[index].tool = tool;
    index++;
  }

  return placements;
}

const logoPaths = new WeakMap();

function drawWall(canvas, tools, style) {
  const context = canvas.getContext('2d');
  context.fillStyle = style.background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.font = '500 28px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';

  for (const { x, y, tool } of layoutWall(tools)) {
    if (!logoPaths.has(tool)) logoPaths.set(tool, new Path2D(tool.path));
    const size = LOGO_SIZES[tool.slug] ?? LOGO_SIZE;
    const logoY = style.showNames ? y - 23 : y;

    context.save();
    context.translate(x - size / 2, logoY - size / 2);
    context.scale(size / 24, size / 24);
    context.fillStyle = style.useCatalogueColours ? tool.hex : style.foreground;
    context.fill(logoPaths.get(tool));
    context.restore();

    if (style.showNames) {
      context.fillStyle = style.foreground;
      context.fillText(tool.name, x, y + 75, 195);
    }
  }
}
