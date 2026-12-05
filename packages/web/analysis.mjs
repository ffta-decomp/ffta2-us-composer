import { analysisEntityCards } from './analysis-entity.mjs';

export function renderAnalysis(container, analysis, locale, {resolve, navigate}) {
  const en = locale === 'en';
  const element = (tag,text) => Object.assign(document.createElement(tag),{textContent:text});
  const changed = en ? 'The relevant code differs from the verified version, so this result is uncertain.'
    : '此 ROM 的相关代码与已验证版本不同，暂时无法确定此结果。';
  container.replaceChildren(element('h3',en ? 'Code analysis' : '分析结果'));
  const reference = analysisEntityCards(container,locale,resolve,navigate);
  function richParagraph(parts, fallback) {
    const row = element('p', '');
    if (!parts?.length) row.textContent = fallback;
    for (const part of parts ?? []) row.append(part.kind === 'entity' ? reference(part.id,part.text) : part.text);
    return row;
  }
  function describe(parent, title, result) {
    const row = document.createElement('section');
    const unavailable = result.unresolved
      ? (en ? 'No verified analysis for selector '+result.raw+'.' : '选择器 '+result.raw+' 尚无已验证的结论。')
      : changed;
    const heading = element('h4',title);
    if (result.verified) heading.append(' · ',reference(result.id,result.name,result.originalUsers));
    row.append(heading,richParagraph(result.verified ? result.conclusionParts : [],result.verified ? result.conclusion : unavailable));
    parent.append(row);
  }
  const cast = analysis.cast;
  if (cast && (cast.summary || cast.input || cast.scope || cast.rules.length || cast.cost || cast.reaction || cast.pending.length)) {
    const action = document.createElement('section');
    action.dataset.analysis = 'cast';
    action.append(element('h4',en ? 'How the ability works' : '技能如何生效'));
    if (cast.summary) {
      const summary = element('p',cast.summary);
      summary.className = 'cast-summary';
      action.append(summary);
    }
    const facts = document.createElement('dl');
    function fact(label, value) { facts.append(element('dt',label),element('dd',value)); }
    if (cast.input) {
      fact(en ? 'Player choice' : '玩家选择', cast.input.description);
      const options = element('span','');
      cast.input.options.forEach((entry,index) => {
        if (index) options.append(en ? ', ' : '、');
        options.append(reference(entry.entity.id,entry.name));
      });
      options.className = 'cast-options';
      facts.lastElementChild.append(options);
    }
    if (cast.scope && !cast.summary) fact(en ? 'Affected area' : '作用范围',cast.scope.description);
    for (const rule of cast.rules) {
      const sameSlot = cast.input?.kind === 'race-choice' && rule.kind === 'race-mismatch-returns-zero' &&
        cast.rules.some(other => other.slot === rule.slot && other.kind === rule.kind && other.stage !== rule.stage);
      if (sameSlot) {
        if (rule.stage === 'hit') {
          const label = cast.rules.length === 2 ? (en ? 'Other races' : '其他种族') : (en ? 'Slot ' : '效果槽 ')+(rule.slot+1);
          fact(label,en ? 'For other races, this effect’s hit chance and value are both zero.' : '其他种族的这项效果，命中率和数值均为 0。');
        }
        continue;
      }
      const slot = (en ? 'Slot ' : '效果槽 ')+(rule.slot+1);
      const stage = rule.stage === 'hit' ? (en ? 'Hit check' : '命中判定') : (en ? 'Effect value' : '效果数值');
      fact(slot+' · '+stage,rule.description);
    }
    if (cast.cost) fact(en ? 'Cost' : '消耗',cast.cost.description);
    if (cast.reaction) fact(en ? 'Reaction' : '反应',cast.reaction.description);
    if (facts.childElementCount) action.append(facts);
    for (const unknown of cast.pending) action.append(element('p',unknown.description));
    container.append(action);
  }
  if (analysis.traversalVerified) {
    for (const [i,slot] of analysis.slots.entries()) {
      const group = element('details','');
      group.open = i === 0;
      group.append(element('summary',(en ? 'Effect slot ' : '效果槽 ')+(i+1)));
      for (const [key,zh,english] of [['operation','结算效果','Effect resolution'],['targetRule','目标资格','Target eligibility'],
        ['hitRule','命中判定','Hit check'],['valueRule','效果数值','Value calculation']]) {
        describe(group,en ? english : zh,slot[key]);
      }
      container.append(group);
    }
  } else {
    container.append(element('p',changed));
  }
  const original = document.createElement('details');
  original.append(element('summary',en ? 'US retail reference' : '美版参考'));
  const retail = element('p','');
  retail.append(reference(analysis.original.entity,analysis.original.name),
    ' · '+(analysis.original.description || (en ? 'No retail help text' : '原版无说明文字')));
  original.append(retail);
  container.append(original);
  const geometry = analysis.geometry;
  describe(container,en ? 'Area' : '作用范围',geometry.shape);
  if (geometry.stages) {
    const stages = document.createElement('dl');
    stages.append(element('dt',en ? 'Selectable tiles' : '可选格'),
      element('dd',geometry.stages.selection),element('dt',en ? 'Affected tiles' : '作用格'),
      element('dd',geometry.stages.effect));
    container.append(stages);
  } else if (geometry.shape.verified) {
    container.append(element('p',changed));
  }
}
