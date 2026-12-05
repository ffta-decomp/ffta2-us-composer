import { matchesQuery } from './workspace.mjs';

const modal = document.createElement('dialog');
modal.className = 'entity-modal';
modal.setAttribute('aria-labelledby','picker-title');
const content = document.createElement('div'), heading = document.createElement('h2');
const closeButton = document.createElement('button'), search = document.createElement('input');
const status = document.createElement('p'), list = document.createElement('div');
content.className = 'entity-modal-content';
heading.id = 'picker-title';
closeButton.type = 'button';
closeButton.className = 'picker-close';
search.type = 'search';
search.autocomplete = 'off';
status.className = 'picker-count muted';
status.setAttribute('role','status');
list.className = 'entity-options-list';
content.append(heading,closeButton,search,status,list);
modal.append(content);
document.body.append(modal);

let restoreFocus;
modal.addEventListener('close',() => restoreFocus?.());
modal.onclick = event => { if (event.target === modal) modal.close(); };
closeButton.onclick = () => modal.close();

function openOptions({options, selected, locale, labels, title, choose, focus}) {
  restoreFocus = focus;
  heading.textContent = title;
  closeButton.textContent = labels.closePicker;
  search.placeholder = labels.searchObjects;
  search.setAttribute('aria-label',labels.searchObjects+' · '+title);
  search.value = '';
  let limit = 60;
  function paint() {
    const candidates = options.filter(option => matchesQuery(search.value,option.locales[locale].name,
      option.locales[locale].description ?? '',option.displayId ?? option.id,'#'+option.value));
    status.textContent = candidates.length ? candidates.length+' '+labels.objectCount : labels.emptyObjects;
    const rows = candidates.slice(0,limit).map(option => {
      const button = document.createElement('button');
      const name = document.createElement('strong');
      const detail = document.createElement('span');
      const subtitle = document.createElement('small');
      button.type = 'button';
      name.textContent = option.locales[locale].name;
      detail.textContent = option.locales[locale].description ?? '';
      subtitle.textContent = option.displayId ?? option.id;
      button.setAttribute('aria-label',name.textContent);
      if (selected === option.id) button.setAttribute('aria-current','true');
      button.disabled = !option.verified;
      button.onclick = () => { modal.close(); choose(option.id); };
      button.append(name);
      if (detail.textContent) button.append(detail);
      if (subtitle.textContent) button.append(subtitle);
      return button;
    });
    if (candidates.length > limit) {
      const more = document.createElement('button');
      more.type = 'button';
      more.textContent = labels.moreObjects;
      more.onclick = () => {
        const next = limit;
        limit += 60;
        paint();
        list.children[next]?.focus();
      };
      rows.push(more);
    }
    list.replaceChildren(...rows);
  }
  search.oninput = () => { limit = 60; paint(); };
  search.onkeydown = event => {
    const first = list.querySelector('button:not(:disabled)');
    if (event.key === 'ArrowDown' && first) { first.focus(); event.preventDefault(); }
    if (event.key === 'Enter' && list.querySelectorAll('button:not(:disabled)').length === 1) {
      first.click(); event.preventDefault();
    }
  };
  paint();
  modal.showModal();
  search.focus();
}

export function entityPicker({input, options, locale, labels, title, linkEntity}) {
  const directory = document.createElement('div'), trigger = document.createElement('button'), open = document.createElement('button');
  directory.className = 'entity-picker';
  trigger.type = open.type = 'button';
  trigger.setAttribute('aria-haspopup','dialog');
  open.className = 'entity-link';
  open.textContent = labels.openEntity;
  directory.append(input,trigger,open);
  input.classList.add('native-choice');
  input.tabIndex = -1;
  input.setAttribute('aria-hidden','true');
  trigger.onclick = () => openOptions({
    options, selected:input.value, locale, labels, title,
    focus:() => {
      if (trigger.isConnected) trigger.focus();
      else if (input.dataset.field) {
        document.querySelector('[data-field="'+CSS.escape(input.dataset.field)+'"]')?.parentElement.querySelector('button')?.focus();
      }
    },
    choose:id => {
      input.value = id;
      input.dispatchEvent(new Event('change',{bubbles:true}));
    },
  });
  return {element:directory, sync() {
    trigger.textContent = input.selectedOptions[0]?.text ?? labels.unresolved;
    trigger.setAttribute('aria-label',labels.chooseEntity+' · '+title+' · '+trigger.textContent);
    trigger.disabled = input.disabled;
    const navigate = input.value ? linkEntity?.(input.value) : null;
    open.hidden = !navigate;
    open.setAttribute('aria-label',labels.openEntity+' · '+title+' · '+trigger.textContent);
    open.onclick = navigate;
  }};
}
