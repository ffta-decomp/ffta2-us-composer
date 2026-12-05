import { RETAIL_US_REV0 } from './native-rom.mjs';
import { controlFamilies } from './catalog/menu-conditions.mjs';

const selectorOffset = new Map([
  ['ability.eligibility',0], ['ability.effectOperation',1],
  ['ability.hit',2], ['ability.effectValue',3],
]);
const bodies = new WeakMap();

export function retailCallbackUsers(rom, space, value) {
  if (rom.identity.sha256 !== RETAIL_US_REV0.sha256) return [];
  const shape = space === 'ability.geometry.shape';
  const selector = selectorOffset.get(space);
  if (!shape && selector === undefined) return [];
  if (!bodies.has(rom)) {
    const table = rom.systemTables()[4];
    bodies.set(rom,rom.read(table.offset,table.size));
  }
  const bytes = bodies.get(rom);
  const ids = [];
  for (let at = 0; at < bytes.length; at += 52) {
    if (shape) {
      if (bytes[at+11] === value) ids.push(at/52);
      continue;
    }
    for (let slot = at+16; slot < at+32 && bytes[slot] !== 0; slot += 4) {
      if (bytes[slot+selector] !== value) continue;
      ids.push(at/52);
      break;
    }
  }
  return ids;
}

export function contextualConclusion(callback, ability, locale) {
  const en = locale === 'en';
  if (callback === 'target.control-family') {
    // t_calc.sbn entry 1 switches on the actual ability ID at 0x455C.
    const family = controlFamilies[ability - 270];
    if (!family) return en
      ? 'This ability ID has no branch in the control callback. It rejects every target, including during preview.'
      : '当前技能 ID 没有对应的操纵分支。预览与结算均对所有目标返回资格失败。';
    const [race, english, chinese] = family;
    const blocked = [2,9,11,24,27,32].map(flag => '[[battle-status.'+flag+']]').join(en ? ', ' : '、');
    return en
      ? 'The selected target must belong to '+english+' (family '+race+'). Reject a missing target, size class 2, or any of these statuses: '+blocked+'. Invisible targets require the caster to have Reveal.'
      : '所选目标必须属于'+chinese+'族（种族 '+race+'）。无目标、体型值 2 或有以下状态时资格失败：'+blocked+'。目标透明时，施放者须装备「潜伏无效」。';
  }
  if (callback === 'effect-value.quarter-first-slot-magnitude') {
    const base = en ? 'Take one quarter of the absolute value from the first effect slot, rounded down.'
      : '取第一个效果槽结算值绝对值的四分之一，向下取整。';
    const affinity = ability === 95 ? (en
      ? ' Back Draft then applies the target’s Fire affinity: Weak ×1.5, Normal ×1, Resist ×0.5, Nullify ×0, Absorb ×−1.'
      : '烈炎击再按当前效果目标的火属性抗性调整：弱点 ×1.5、普通 ×1、减半 ×0.5、无效 ×0、吸收 ×−1。') : '';
    return base+affinity+(en ? ' Bulwark clears a positive result.' : '完美防御会把正值清零。');
  }
  return null;
}
