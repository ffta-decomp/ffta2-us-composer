/** Convert catalog references and legacy single-value labels into typed inline parts. */
export function analysisText(source, lookup) {
  const pattern = /\[\[([a-z][a-z0-9.-]+)\]\]|(?:(状态位|状态|target flags?|target states?|status(?: bit)?)\s+(\d+)|(被动(?:技)?|技能|passive|skill|ability|item|物品)\s+(\d+))(?!\d|\s*(?:–|—|-|至|到))/giu;
  const parts = [];
  let cursor = 0;
  for (const match of source.matchAll(pattern)) {
    const [, explicit, status, flag, category, index] = match;
    const space = category && /^(?:item|物品)$/iu.test(category) ? 'inventory.item' : 'ability.identity';
    const reference = explicit ? {id:explicit}
      : status ? {space:'battle.status',value:Number(flag)} : {space,value:Number(index)};
    const entity = lookup(reference);
    if (!entity) continue;
    if (cursor < match.index) parts.push({kind:'text',text:source.slice(cursor,match.index)});
    parts.push({kind:'entity',id:entity.id,text:entity.name});
    cursor = match.index+match[0].length;
  }
  if (cursor < source.length) parts.push({kind:'text',text:source.slice(cursor)});
  return parts;
}
