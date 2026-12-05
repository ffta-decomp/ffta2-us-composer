export const collections = {
  jobs:['jobs','abilityGroups','abilityEntries'],
  story:['eventText','quests','eventHeaders','eventTemplates'],
  items:['equipment','consumables'],
  battle:['abilities','reactionAbilities','passiveAbilities'],
  text:['messages'],
};

export const themeFor = domain => Object.keys(collections).find(key => collections[key].includes(domain));

export function searchable(value) {
  return String(value).normalize('NFKC').toLocaleLowerCase();
}

export function matchesQuery(query, ...values) {
  const terms = searchable(query).trim().split(/\s+/u);
  const text = values.map(searchable).join(' ');
  return terms.every(term => text.includes(term));
}

export function menu(container, keys, active, label, select, aria) {
  container.setAttribute('aria-label',aria);
  container.replaceChildren(...keys.map(key => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label(key);
    if (key === active) button.setAttribute('aria-current','page');
    button.onclick = () => select(key);
    return button;
  }));
}

export function renderDirectory(container, choices, selected, labels, choose, more) {
  const limit = more.limit;
  const scroll = container.scrollTop;
  const buttons = choices.slice(0,limit).map(record => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'record-choice';
    if (selected === record.index) button.setAttribute('aria-current','true');
    const name = document.createElement('span'), number = document.createElement('span');
    name.textContent = record.name || labels.unnamed;
    number.className = 'record-number';
    number.textContent = '#'+record.index;
    button.append(name,number);
    if (record.context) {
      const detail = document.createElement('span');
      detail.textContent = record.context;
      detail.className = 'record-meta';
      button.append(detail);
    }
    button.onclick = () => choose(record.index);
    return button;
  });
  if (limit < choices.length) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = labels.moreObjects;
    button.onclick = more.expand;
    buttons.push(button);
  }
  container.replaceChildren(...buttons);
  container.scrollTop = scroll;
}
