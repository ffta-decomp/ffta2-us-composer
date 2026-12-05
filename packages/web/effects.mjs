import { fieldControl } from './field-control.mjs';

export function renderEffects({container, doc, table, recordId, locale, labels, slotLabels, choices, linkEntity, changed, failed, editable}) {
  const record = doc.record(table.id, recordId);
  const sections = [];
  const tabs = document.createElement('nav');
  tabs.className = 'effect-tabs';
  tabs.setAttribute('aria-label', labels.battleEffects);
  const active = Number(container.dataset.ability) === recordId ? Number(container.dataset.slot) : 0;
  container.dataset.ability = String(recordId);
  const commands = [];
  function select(index) {
    container.dataset.slot = String(index);
    for (let slot = 0; slot < sections.length; slot++) {
      sections[slot].hidden = slot !== index;
      commands[slot].setAttribute('aria-pressed', String(slot === index));
    }
  }
  let ended = false;
  for (let slot = 0; slot < 4; slot++) {
    const section = document.createElement('section');
    section.id = 'effect-slot-'+slot;
    const heading = document.createElement('h3');
    const command = document.createElement('button');
    const content = document.createElement('div');
    const name = labels.slot+' '+(slot+1);
    command.type = 'button';
    command.textContent = name;
    command.setAttribute('aria-controls', section.id);
    command.onclick = () => select(slot);
    commands.push(command);
    tabs.append(command);
    content.className = 'effect-fields';
    section.append(heading,content);
    const inactive = ended;
    let operation;
    for (const key of ['targetRule', 'hitRule', 'valueRule', 'operation']) {
      const id = 'effects.' + slot + '.' + key;
      const field = table.fields.find(entry => entry.id === id);
      const control = fieldControl({field, record, locale, labels, choices, linkEntity,
        changed, failed, editable, title:labels[key], showHelp:false});
      const selected = control.querySelector('select');
      if (key === 'targetRule' && selected.value === 'target.end-effect-list') ended = true;
      if (key === 'operation') operation = selected.selectedOptions[0]?.text;
      content.append(control);
    }
    command.classList.toggle('inactive',inactive || ended);
    const effectName = slotLabels?.[slot] ?? operation;
    heading.textContent = inactive ? labels.afterEnd : ended ? labels.effectEnd : effectName ?? name;
    command.setAttribute('aria-label', inactive || ended ? name+' · '+labels.unusedSlot : name);
    const caption = document.createElement('span');
    caption.className = 'effect-tab-caption';
    caption.textContent = inactive || ended ? labels.unusedSlot : effectName ?? '';
    command.append(caption);
    command.setAttribute('aria-description',caption.textContent);
    sections.push(section);
  }
  container.replaceChildren(tabs,...sections);
  select(Number.isInteger(active) ? active : 0);
}
