export const glyphPlaceholder = '⊠';
const glyphNames = {
  '\\wide-apostrophe\\':['宽撇号', 'Wide apostrophe'],
  '\\marked-left-bracket\\':['标记左方括号', 'Marked left bracket'],
  '\\marked-right-bracket\\':['标记右方括号', 'Marked right bracket'],
};

export function glyphTooltip(glyph, locale) {
  const english=locale==='en';
  const name=glyphNames[glyph.id]?.[english ? 1 : 0];
  const code=glyph.code===undefined ? glyph.id : '0x'+glyph.code.toString(16).toUpperCase().padStart(4,'0');
  return [(english ? 'ROM glyph' : 'ROM 字形'),code,name].filter(Boolean).join(' · ');
}

/** Display in-game wording in its own visual region, apart from computed results. */
export function renderSkillRomText(container, record, locale, displayedName = '') {
  container.replaceChildren();
  container.hidden = !record;
  if (!record) return;
  const en = locale === 'en';
  container.className = 'skill-rom-text';
  const label = document.createElement('div');
  label.className = 'skill-rom-text-source';
  label.textContent = en ? 'In-game description' : '游戏内说明';
  container.append(label);
  const {name,description,language} = record;
  function appendRuns(node,runs) {
    for (const run of runs) {
      if (run.kind === 'text') {
        node.append(run.text);
        continue;
      }
      const marker = document.createElement('span');
      marker.className = 'skill-rom-text-mark';
      marker.textContent = glyphPlaceholder;
      marker.title = glyphTooltip(run,locale);
      marker.setAttribute('role','img');
      marker.setAttribute('aria-label',marker.title);
      node.append(marker);
    }
  }
  if (name.runs.length && (name.text !== displayedName || name.runs.some(run=>run.kind === 'glyph'))) {
    const heading = document.createElement('div');
    heading.className = 'skill-rom-text-name';
    heading.lang = language;
    appendRuns(heading,name.runs);
    container.append(heading);
  }
  const text = document.createElement('p');
  if (language) text.lang = language;
  if (description.runs.length) appendRuns(text,description.runs);
  else text.textContent = description.error
    ? (en ? 'The loaded ROM’s description could not be decoded.' : '当前 ROM 的这条说明无法解码。')
    : (en ? 'No description in this ROM.' : '该 ROM 无此技能说明。');
  container.append(text);
}
