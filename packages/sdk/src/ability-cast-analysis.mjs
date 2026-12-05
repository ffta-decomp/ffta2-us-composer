import { throwCategories } from './catalog/weapon-toss.mjs';

const gilAmounts = [10,100,1000,10000];
/** Compose verified claims from the editable record and the implementation in the loaded ROM. */
export function analyzeAbilityCast({index, menu, geometry, includeCaster, reflectable, slots,
  traversalVerified, stickyFingers, bypassReactions, isVerified, option}, locale) {
  const text = (zh,en) => locale === 'en' ? en : zh;
  const raceBranch = index === 244;
  const choosesRace = menu.raw === 3;
  const choosesGil = menu.raw === 7;
  const choosesWeapon = menu.raw === 6;
  const retailThrow = index === 104 || index === 369;
  const readsSelection = slots.some(slot => [10,66].includes(slot.valueRule.raw));
  const onWholeField = geometry.shape.raw === 5;
  const theftOnly = traversalVerified && slots.length === 1 &&
    [slots[0].hitRule,slots[0].valueRule,slots[0].operation]
      .every((claim,i) => claim.verified && claim.raw === [34,99,145][i]);
  if (!raceBranch && !choosesRace && !choosesGil && !choosesWeapon &&
      !readsSelection && !onWholeField && !retailThrow && !theftOnly && index !== 375) return null;

  const result = {summary:null, input:null, scope:null, rules:[], cost:null, reaction:null, pending:[], evidence:[]};
  const argumentVerified = isVerified('code.cast-argument');
  const pending = (stage,reason,description) => result.pending.push({stage,reason,description});
  if (theftOnly) {
    result.summary = text('成功时偷取道具、金币或素材。这个效果不会扣除 HP。',
      'A successful effect steals an item, gil or loot. The effect deals no HP damage.');
    result.evidence.push({report:'three-way-theft.json',ability:index});
  }
  if (choosesRace && menu.verified && isVerified('code.race-choice')) {
    result.input = {kind:'race-choice', options:Array.from({length:7},(_,i) => option('battle.unit-race',i+1)),
      menuGate:{requiresDefinedUnitType:true,excludedUnitFlags:0x120,excludedStatuses:['ko','zero-hp']},
      description:text('该种族有符合条件的单位在场时才能选。处于「无法战斗」或「HP0」状态的单位不计入。',
        'A race is available when at least one unit of that race qualifies. Units with KO or the 0 HP status do not count.')};
    result.evidence.push({report:'natural-selection.json',consumer:0x020be390});
  } else if (choosesGil && menu.verified && isVerified('code.gil-choice')) {
    result.input = {kind:'gil-wager',options:gilAmounts.map(amount => option('battle.gil-wager',amount)),
      menuGate:{usesBalance:true,levelBasedUnitFlags:0x5,levelThresholds:[0,11,21,40]},
      description:text('通常只能选付得起的金额。敌方和客军按等级解锁后三档，所需等级分别为 11、21、40。',
        'Normally you can choose only what you can afford. Enemies and guests unlock the last three wagers at levels 11, 21 and 40.')};
    result.evidence.push({report:'gil-toss.json',consumer:0x020be46c});
  } else if (choosesWeapon && menu.verified && isVerified('code.throw-choice')) {
    result.input = {kind:'throwable-item', options:throwCategories.map(([, , , matchesAny],index) =>
      ({...option('battle.throw-category',index),matchesAny:[...matchesAny]})),
      partyInventory:{requiresSellable:true,usesUnequippedCount:true}, enemyOrGuest:{tableId:24,firstRow:106,lastRow:115},
      description:text('先选类别，再选物品。队伍只能投掷可出售、且至少有一件没装备的物品。敌方和客军的选项取决于我方平均等级。',
        'Choose a category, then an item. The party can throw sellable items with a spare unequipped copy. Enemies and guests use stock based on the party’s average level.')};
    result.evidence.push({report:'weapon-toss.json',consumer:0x020be128});
  } else if (choosesRace || choosesGil || choosesWeapon) {
    pending('input','implementation-changed',text('此 ROM 的选项规则尚未确认。','The choice rules in this ROM have not been verified.'));
  }

  if (onWholeField && geometry.shape.verified && includeCaster.verified) {
    result.scope = {kind:'battle-unit-positions',includesCaster:includeCaster.value,
      description:text(
        includeCaster.value ? '作用范围覆盖全场符合条件的单位所在格，包括施放者。' : '作用范围覆盖全场符合条件的单位所在格，不包括施放者。',
        includeCaster.value ? 'The area covers the tiles of qualifying units across the battlefield, including the caster.' : 'The area covers the tiles of qualifying units across the battlefield, excluding the caster.')};
    result.evidence.push({report:'natural-selection.json',consumer:0x02044f84});
  }

  if (traversalVerified && argumentVerified) {
    for (const [slot,entry] of slots.entries()) {
      if (raceBranch && entry.hitRule.raw === 1 && entry.hitRule.verified) {
        result.rules.push({slot,stage:'hit',kind:'race-mismatch-returns-zero',
          description:text('命中判定比较目标种族与传入的种族。两者不同时，命中率为 0。','The hit check compares the target’s race with the supplied race. A mismatch gives a 0% hit chance.')});
        result.evidence.push({report:'natural-selection.json',script:'h_calc',offset:0x42dc});
      }
      if (raceBranch && entry.valueRule.raw === 1 && entry.valueRule.verified) {
        result.rules.push({slot,stage:'value',kind:'race-mismatch-returns-zero',
          description:text('目标种族与传入的种族不同时，效果数值为 0。','The effect value is zero if the target’s race differs from the supplied race.')});
        result.evidence.push({report:'natural-selection.json',script:'v_calc',offset:0x672c});
      }
      if (entry.valueRule.raw === 66 && entry.valueRule.verified) {
        const tiers = gilAmounts.map((amount,i) => ({amount,basis:i === 3 ? 'max-hp' : 'current-hp',percent:[5,10,15,15][i]}));
        result.rules.push({slot,stage:'value',kind:'hp-fraction-by-wager',tiers,
          fallback:{basis:'max-hp',percent:15},minimum:1,
          description:text('10、100、1000 金币分别取目标当前 HP 的 5%、10%、15%。10000 金币按最大 HP 的 15% 计算，其他金额也用这一档。结果向下取整，最低为 1。完美防御使伤害为 0。',
            '10, 100 and 1,000 gil use 5%, 10% and 15% of the target’s current HP. 10,000 gil and any other amount use 15% of maximum HP. Round down to a minimum of 1. Bulwark reduces damage to zero.')});
        result.evidence.push({report:'gil-toss.json',script:'v_calc',functionId:66});
      }
      if (entry.valueRule.raw === 10 && entry.valueRule.verified) {
        result.rules.push({slot,stage:'value',kind:'power-from-selected-weapon',divisor:200,minimum:1,maximum:999,
          description:text('基础伤害为「施放者攻击 × 物品攻击 ÷ 200」，最低 1、最高 999。实际伤害会浮动。完美防御使伤害为 0。',
            'Caster attack × selected item attack ÷ 200, with base power bounded to 1–999. Damage varies on resolution. Bulwark reduces it to zero.')});
        result.evidence.push({report:'weapon-toss.json',script:'v_calc',functionId:10});
      }
    }
  }

  if (result.input?.kind === 'gil-wager' && isVerified('code.action-gil-payment')) {
    result.cost = {kind:'selected-gil',preview:false,beforeTargetResolution:true,excludedCasterFlags:0x35,
      description:text('符合扣款条件时，施放先扣除所选金额。即使完美防御使伤害为 0，也会扣款。查看目标预测不会扣款。',
        'Eligible casters pay the selected amount up front, even when Bulwark reduces damage to zero. Checking the target preview costs no gil.')};
    result.evidence.push({report:'gil-toss.json',consumer:0x02077520});
  } else if (result.input?.kind === 'gil-wager') {
    pending('cost','implementation-changed',text('此 ROM 的扣款规则尚未确认。','The payment rules in this ROM have not been verified.'));
  }

  if (menu.verified && choosesWeapon) {
    if (isVerified('code.throw-payment')) {
      const mappedItem = (index >= 1 && index <= 19) ? index+411 : (index >= 20 && index <= 38) ? index+392 :
        (index >= 251 && index <= 269) ? index+161 : null;
      result.cost = {kind:mappedItem ? 'ability-inventory-item' : 'selected-inventory-item', quantity:1,
        preview:false,beforeTargetResolution:true,excludedCasterFlags:0x35,item:mappedItem,
        description:mappedItem ? text('施放时先扣一件技能指定的道具。', 'Casting consumes one copy of the item assigned to this ability up front.') :
          text('普通我方单位施放时先从库存扣一件所选物品。没打中或伤害为 0，照样消耗。',
            'An ordinary party caster consumes one copy before resolving the attack, even if it misses or deals zero damage.')};
      result.evidence.push({report:'weapon-toss.json',consumer:0x02077810});
    } else {
      pending('cost','implementation-changed',text('此 ROM 的物品消耗规则尚未确认。','The inventory costs in this ROM have not been verified.'));
    }
  }

  if (choosesWeapon && stickyFingers.value && !bypassReactions.value) {
    if (stickyFingers.verified && bypassReactions.verified && isVerified('code.throw-reaction')) {
      result.reaction = {kind:'catch-thrown-item',ability:option('ability.identity',825).entity,hitException:100,creditsNonEnemyTarget:true,
        description:text('目标发动「抓住」时可挡下投掷。非敌方单位发动时，队伍回收一件物品。原判定为 100% 时，保留命中率。',
          'Sticky Fingers can stop a throw. When a non-enemy triggers it, the party recovers one copy. A 100% hit chance stays at 100%.')};
      result.evidence.push({report:'weapon-toss.json',consumer:0x02079554});
    } else {
      pending('reaction','implementation-changed',text('此 ROM 的「抓住」效果尚未确认。','Sticky Fingers in this ROM has not been verified.'));
    }
  }

  const first = slots[0];
  if (raceBranch && result.input?.kind === 'race-choice' && result.scope && slots.length === 1 &&
      result.rules.length === 2 && reflectable.verified && !reflectable.value &&
      first.targetRule.raw === 15 && first.targetRule.verified &&
      first.operation.raw === 1 && first.operation.verified) {
      const caster = includeCaster.value
        ? text('施放者属于所选种族时也在其中。','The caster is included if they belong to that race.')
        : text('施放者本人跳过。','The caster is skipped.');
      result.summary = text('选择一个种族。全场敌我双方符合资格的该种族单位都会接受伤害判定。',
        'Choose a race. Eligible allies and enemies of that race across the battlefield are subject to the damage check. ') + caster;
  } else if (raceBranch) {
    pending('outcome','composition-unverified',text('此配置下的完整伤害效果尚未确认。',
      'The full damage outcome for this configuration has not been verified.'));
  }

  if (result.input?.kind === 'gil-wager' && result.rules.some(rule => rule.kind === 'hp-fraction-by-wager' &&
      slots[rule.slot].operation.raw === 1 && slots[rule.slot].operation.verified)) {
    result.summary = text('选择投掷金额。通过效果判定的目标按金额扣减一部分 HP。',
      'Choose a wager. Targets that pass the effect checks lose an amount-dependent fraction of their HP.');
  } else if (index === 375) {
    pending('outcome','composition-unverified',text('此配置下，金额如何影响伤害尚未确认。',
      'How the wager affects damage in this configuration has not been verified.'));
  }
  if (result.input?.kind === 'throwable-item' && result.rules.some(rule => rule.kind === 'power-from-selected-weapon' &&
      slots[rule.slot].operation.raw === 1 && slots[rule.slot].operation.verified)) {
    result.summary = text('选择一件物品投掷。命中后，伤害取决于施放者和所投物品的攻击力。',
      'Choose an item to throw. Damage on a hit depends on the caster’s attack and the item’s attack power.');
  } else if (retailThrow) {
    pending('outcome','composition-unverified',text('此配置下，所选物品如何影响伤害尚未确认。',
      'How the item affects damage in this configuration has not been verified.'));
  }
  if ((choosesRace || choosesGil || choosesWeapon) && !argumentVerified) {
    pending('argument','implementation-changed',text('此 ROM 中，选择的选项如何影响效果尚未确认。','How your choice affects the outcome in this ROM has not been verified.'));
  }
  return result;
}
