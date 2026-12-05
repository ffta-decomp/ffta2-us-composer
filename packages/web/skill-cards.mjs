import { analysisEntityCards } from './analysis-entity.mjs';
import { renderAreaDiagram } from './area-diagram.mjs';
import { renderSkillRomText } from './skill-rom-text.mjs';

const copy = {
  'zh-Hans': {
    values:'伤害与数值', effects:'效果项', area:'范围', detail:'技能详情', ap:'习得 AP',
    noValues:'这些效果没有单独的数值公式。', noEffects:'没有启用的效果项。',
    basePower:'技能威力', unavailable:'当前 ROM 的这项规则待确认。', analysis:'配置分析',
  },
  en: {
    values:'Damage and values', effects:'Effects', area:'Area', detail:'Skill details', ap:'AP to learn',
    noValues:'These effects have no separate value formula.', noEffects:'No active effects.',
    basePower:'Ability power', unavailable:'This rule is unverified in the loaded ROM.', analysis:'Configuration analysis',
  },
};

const element = (tag,text) => Object.assign(document.createElement(tag),{textContent:text});
const resourceOperations = new Set(['change-hp','change-mp','add-hp','add-mp',
  'revive-one','revive-tenth','revive-full','apply-job-growth'].map(key=>'effect-operation.'+key));

export function renderSkillCards(container, {doc, rows, locale, labels, views, navigate, openEntry, heading}) {
  const t = copy[locale];
  container.replaceChildren(element('h3',heading));
  const reference = analysisEntityCards(container,locale,id=>doc.entityPreview(id,locale),navigate,'roster-entity-preview');
  const grid = document.createElement('div');
  grid.className = 'skill-cards';
  for (const {index,record,skill,ap} of rows) {
    const card = document.createElement('article');
    card.className = 'skill-card';
    card.dataset.skill = skill.id;
    const header = document.createElement('header');
    header.append(element('h4',skill.name));
    const facts = [
      skill.baseCost === null ? '' : skill.baseCost+' MP',
      ap === null ? '' : t.ap+' '+ap,
    ].filter(Boolean);
    if (facts.length) header.append(element('small',facts.join(' · ')));
    const wording = document.createElement('div');
    renderSkillRomText(wording,skill.romText,locale,skill.name);
    card.append(header,wording);
    const tools = document.createElement('nav');
    tools.className = 'skill-card-actions';
    const panel = document.createElement('div');
    panel.className = 'skill-card-panel';
    panel.id = 'skill-card-panel-'+index;
    panel.hidden = true;
    const tabs = new Map();
    let analysis;

    function describe(list, claim, {includeDescription = false} = {}) {
      if (!claim.verified) {
        list.append(element('li',t.unavailable));
        return;
      }
      const item = element('li','');
      item.append(reference(claim.id,claim.name));
      if (includeDescription) {
        const description = element('p','');
        for (const part of claim.conclusionParts) {
          description.append(part.kind === 'entity' ? reference(part.id,part.text) : part.text);
        }
        if (description.textContent) item.append(description);
      }
      list.append(item);
    }

    function select(view) {
      views.set(index,view);
      panel.hidden = !view;
      for (const [key,button] of tabs) button.setAttribute('aria-expanded',String(view === key));
      panel.replaceChildren();
      if (!view) return;
      const source = element('div',t.analysis);
      source.className = 'skill-card-analysis-label';
      panel.append(source);
      analysis ??= doc.abilityAnalysis(skill.address.index,locale,{includeOriginalUsers:false});
      if (view === 'area') {
        const {stages} = analysis.geometry;
        if (!stages) {
          panel.append(element('p',t.unavailable));
          return;
        }
        panel.append(element('p',stages.selection));
        if (stages.effect.trim() !== stages.selection.trim()) panel.append(element('p',stages.effect));
        const diagram = document.createElement('div');
        diagram.className = 'skill-card-diagram';
        renderAreaDiagram(diagram,stages.flatDiamond,labels,true);
        panel.append(diagram);
        return;
      }
      if (!analysis.traversalVerified) {
        panel.append(element('p',t.unavailable));
        return;
      }
      if (analysis.cast?.summary) panel.append(element('p',analysis.cast.summary));
      const effects = view === 'values'
        ? analysis.slots.flatMap((slot,i) => slot.valueRule.raw !== 0 || resourceOperations.has(slot.operation.id) ? [{slot,i}] : [])
        : analysis.slots.map((slot,i) => ({slot,i}));
      if (!effects.length) {
        panel.append(element('p',view === 'values' ? t.noValues : t.noEffects));
        return;
      }
      for (const {slot,i} of effects) {
        const title = analysis.cast?.slotLabels?.[i] ?? (slot.operation.verified ? slot.operation.name : t.unavailable);
        const section = document.createElement('section');
        section.append(element('h5',labels.slot+' '+(i+1)+' · '+title));
        const list = document.createElement('ul');
        if (view === 'values') {
          const claim = slot.valueRule.raw === 0 ? slot.operation : slot.valueRule;
          describe(list,claim,{includeDescription:true});
          if (slot.valueRule.verified && slot.valueRule.raw === 96 && analysis.powerParameter !== null) {
            list.append(element('li',t.basePower+' '+analysis.powerParameter));
          }
        } else {
          describe(list,slot.targetRule);
          describe(list,slot.hitRule);
          describe(list,slot.operation,{includeDescription:true});
        }
        section.append(list);
        panel.append(section);
      }
    }

    if (skill.address?.tableId === 'abilities' && skill.value !== 0) {
      for (const view of ['values','effects','area']) {
        const button = element('button',t[view]);
        button.type = 'button';
        button.setAttribute('aria-controls',panel.id);
        button.onclick = () => select(views.get(index) === view ? '' : view);
        tabs.set(view,button);
        tools.append(button);
      }
    }
    if (skill.address && skill.value !== 0) {
      const button = element('button',t.detail);
      button.type = 'button';
      button.className = 'skill-card-more';
      button.onclick = () => navigate(skill.id);
      tools.append(button);
    }
    if (openEntry) {
      const button = element('button',labels.entry+' '+index);
      button.type = 'button';
      button.title = skill.name;
      button.onclick = () => openEntry(record);
      tools.append(button);
    }
    if (tools.childElementCount) card.append(tools,panel);
    grid.append(card);
    select(tabs.has(views.get(index)) ? views.get(index) : '');
  }
  container.append(grid);
}
