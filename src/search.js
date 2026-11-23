const iconNameCounts = new Map();

for (const { name } of ICONS) {
  iconNameCounts.set(name, (iconNameCounts.get(name) ?? 0) + 1);
}

function iconLabel(tool) {
  return iconNameCounts.get(tool.name) > 1 ? `${tool.name} (${tool.slug})` : tool.name;
}

function createIconGraphic(tool) {
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  const path = document.createElementNS(namespace, 'path');

  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', tool.path);
  svg.append(path);
  return svg;
}

function searchKey(text) {
  return text.normalize('NFD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

function matchRank(icon, rawQuery, query) {
  if (icon.exact.includes(rawQuery)) return 0;
  if (!query) return -1;
  if (icon.keys.includes(query)) return 1;
  if (icon.keys.some((key) => key.startsWith(query))) return 2;
  return icon.keys.some((key) => key.includes(query)) ? 3 : -1;
}

function setupIconSearch({ input, results, message, unavailableReason, addIcon }) {
  const index = ICONS.map((tool) => {
    const names = [tool.name, tool.slug, ...(tool.aliases ?? [])];
    return { tool, exact: names.map((name) => name.toLowerCase()), keys: names.map(searchKey) };
  });

  const suggestionLimit = 24;
  let suggestions = [];
  let activeIndex = -1;

  function setActive(nextIndex) {
    results.children[activeIndex]?.setAttribute('aria-selected', 'false');
    activeIndex = nextIndex;
    const option = results.children[activeIndex];

    if (!option) {
      input.removeAttribute('aria-activedescendant');
      return;
    }

    option.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', option.id);
    option.scrollIntoView({ block: 'nearest' });
  }

  function setExpanded(expanded) {
    results.hidden = !expanded;
    input.setAttribute('aria-expanded', expanded);
  }

  function closeResults() {
    setActive(-1);
    setExpanded(false);
    message.textContent = '';
  }

  function createOption(tool, position) {
    const option = document.createElement('li');
    option.id = `icon-suggestion-${position}`;
    option.dataset.index = position;
    option.className = 'search-option';
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', 'false');
    option.append(createIconGraphic(tool), iconLabel(tool));

    const reason = unavailableReason(tool);
    if (reason) {
      const status = document.createElement('span');
      status.className = 'option-status';
      status.textContent = reason;
      option.setAttribute('aria-disabled', 'true');
      option.append(status);
    }

    return option;
  }

  function updateResults() {
    closeResults();
    const rawQuery = input.value.trim().toLowerCase();
    if (!rawQuery) return;

    const query = searchKey(rawQuery);
    const ranks = [[], [], [], []];
    for (const entry of index) {
      const rank = matchRank(entry, rawQuery, query);
      if (rank >= 0) ranks[rank].push(entry.tool);
    }

    const matches = ranks.flat();
    suggestions = matches.slice(0, suggestionLimit);
    results.replaceChildren(...suggestions.map(createOption));
    results.scrollTop = 0;
    setExpanded(suggestions.length > 0);

    if (matches.length === 0) {
      message.textContent = 'Aucun logo trouvé.';
    } else if (matches.length > suggestionLimit) {
      message.textContent = 'Précisez votre recherche pour voir d’autres résultats.';
    }
  }

  function choose(position) {
    const tool = suggestions[position];
    if (!tool || !addIcon(tool)) return;

    input.value = '';
    closeResults();
    input.focus({ preventScroll: true });
  }

  input.addEventListener('input', updateResults);
  input.addEventListener('focus', updateResults);
  input.addEventListener('blur', closeResults);
  input.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && !results.hidden) {
      event.preventDefault();
      closeResults();
    }
    if (event.key === 'Enter' && !results.hidden) {
      event.preventDefault();
      choose(Math.max(0, activeIndex));
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (results.hidden) updateResults();
      if (results.hidden) return;

      event.preventDefault();
      const nextIndex = event.key === 'ArrowDown'
        ? Math.min(activeIndex + 1, suggestions.length - 1)
        : (activeIndex === -1 ? suggestions.length - 1 : Math.max(activeIndex - 1, 0));
      setActive(nextIndex);
    }
  });

  results.addEventListener('mousedown', (event) => {
    if (event.target.closest('[role="option"]')) event.preventDefault();
  });
  results.addEventListener('click', (event) => {
    const option = event.target.closest('[role="option"]');
    if (option) choose(Number(option.dataset.index));
  });
}
