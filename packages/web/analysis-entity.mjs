import { renderSkillRomText } from './skill-rom-text.mjs';

/** Render one shared, anchored entity preview for the analysis panel. */
export function analysisEntityCards(container, locale, resolve, navigate, id = 'analysis-entity-preview') {
  const en = locale === 'en';
  const bubble = document.createElement('section');
  bubble.id = id;
  bubble.popover = 'auto';
  bubble.className = 'analysis-entity-preview';
  bubble.setAttribute('role','dialog');
  bubble.setAttribute('aria-labelledby',id+'-name');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'analysis-entity-close';
  close.textContent = '×';
  close.setAttribute('aria-label',en ? 'Close preview' : '关闭简介');
  close.onclick = () => bubble.hidePopover();
  const category = document.createElement('small');
  const title = document.createElement('h4');
  title.id = id+'-name';
  const body = document.createElement('p');
  const wording = document.createElement('div');
  const open = document.createElement('button');
  open.type = 'button';
  open.textContent = en ? 'Open skill' : '查看技能';
  const usage = document.createElement('details');
  usage.className = 'analysis-retail-uses';
  const usageLabel = document.createElement('summary');
  usage.append(usageLabel);
  const typeNames = {
    'battle-status': ['战斗状态','Battle status'],
    'active-ability': ['主动技能','Active ability'],
    'passive-ability': ['被动技能','Passive ability'],
    'reaction-ability': ['反应技能','Reaction ability'],
    'battle-race': ['种族','Race'],
  };
  bubble.append(close,category,title,body,wording,open,usage);
  container.append(bubble);

  let anchor;
  function position() {
    const rect = anchor.getBoundingClientRect();
    const {width,height} = bubble.getBoundingClientRect();
    bubble.style.left = Math.max(8,Math.min(rect.left,window.innerWidth-width-8))+'px';
    const below = rect.bottom+7;
    bubble.style.top = (below+height <= window.innerHeight-8 ? below : Math.max(8,rect.top-height-7))+'px';
  }
  bubble.addEventListener('toggle',event => {
    if (event.newState === 'closed' && !bubble.matches(':popover-open')) {
      anchor?.setAttribute('aria-expanded','false');
    }
  });

  return (id,label,originalUsers = []) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'analysis-entity-link';
    button.textContent = label;
    button.dataset.entity = id;
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-controls',bubble.id);
    button.setAttribute('aria-expanded','false');
    button.onclick = () => {
      const wasOpen = bubble.matches(':popover-open');
      if (wasOpen) bubble.hidePopover();
      if (wasOpen && anchor === button) return;
      const details = resolve(id);
      category.textContent = typeNames[details.type]?.[en ? 1 : 0] ?? (en ? 'Reference' : '关联实体');
      title.textContent = details.name;
      body.textContent = details.description;
      body.hidden = Boolean(details.romText);
      renderSkillRomText(wording,details.romText,locale,details.name);
      open.hidden = !details.type.endsWith('-ability');
      open.onclick = () => { bubble.hidePopover(); navigate(id); };
      usage.open = false;
      usage.replaceChildren(usageLabel);
      usage.hidden = !originalUsers.length;
      usageLabel.textContent = en ? `Retail usage (${originalUsers.length})` : `原版使用记录（${originalUsers.length}）`;
      usage.ontoggle = () => {
        if (!bubble.matches(':popover-open')) return;
        if (usage.open && !usage.querySelector('ul')) {
          const list = document.createElement('ul');
          for (const {entity,name,description} of originalUsers) {
            const item = document.createElement('li');
            const skill = document.createElement('button');
            skill.type = 'button';
            skill.className = 'analysis-entity-link';
            skill.textContent = name;
            skill.onclick = () => { bubble.hidePopover(); navigate(entity); };
            item.append(skill);
            if (description) item.append(' · '+description);
            list.append(item);
          }
          usage.append(list);
        }
        position();
      };
      anchor?.setAttribute('aria-expanded','false');
      anchor = button;
      button.setAttribute('aria-expanded','true');
      bubble.showPopover({source:button});
      position();
    };
    return button;
  };
}
