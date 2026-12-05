import { missingTargets } from './missing-target-data.mjs';
import {relationRules, relationNative} from './relation-bindings.mjs';

const descriptions = new Map([
  [4, ["bladed-equipment", "装备刃类物品的目标", "Target equipped with a bladed item", "检查目标五个装备槽的物品属性位。", "Inspect the blade flag across all five target equipment slots."]],
  [5, ['opposing-side', '敌对单位（技能状态例外）', 'Opposing side with skill exceptions',
    '按敌方位比较双方；技能 44、216 可绕过目标状态位 2。', 'Compare enemy-side bits. Skills 44 and 216 bypass target state 2.']],
  [6, ["random-side", "随机阵营", "Random side", "缓存阵营选择。没有符合条件的敌人时选择非敌方。", "Cache the selected side. Choose the non-enemy side when no qualifying enemy is present."]],
  [7, ["random-side-living", "随机阵营的非不死目标", "Non-undead target on a random side", "缓存阵营选择，结算时排除不死目标。", "Cache the selected side and exclude undead targets during resolution."]],
  [8, ['no-unit', '没有目标单位', 'No target unit', '目标指针为空时通过。', 'Pass only when the target pointer is null.']],
  [9, ['ko-only', '倒下的目标', 'KO target', '要求目标状态位 1，同时排除状态位 2。', 'Require target flag 1 and exclude flag 2.']],
  [10, ['self-pass', '仅施放者（自身效果轮次）', 'Apply effect to caster',
    '仅在自身效果轮次执行。原生调用者将目标替换成施放者，并设置结果标记。', 'Run only on the self-effect pass. The caller substitutes the caster and marks the result.']],
  [11, ['same-side', '同阵营的有效单位', 'Eligible unit on the same side',
    '按敌方位匹配。技能 82 排除体型属性为 2 的目标；另检查目标状态与施放者被动。', 'Match enemy-side bits. Skill 82 excludes footprint class 2. Target states and caster passive also apply.']],
  [12, ["same-side-living", "同阵营非不死单位", "Same-side non-undead unit", "比较双方敌方位并检查目标类型和状态。", "Compare enemy bits and check target type and states."]],
  [13, ['reject-both-modes', '预览与结算均拒绝', 'Reject in both modes', '两条模式分支均返回零。', 'Both preview and resolution branches return zero.']],
  [14, ["class-permission", "装备类别特许可用的目标", "Target with item class permission override", "检查目标职业或模板的原生特许判定。", "Check the native job or template permission predicate."]],
  [15, ['state-filter', '双方目标均可，按状态筛选', 'Filter by target state',
    '敌我双方都可以成为目标。目标处于[[battle-status.14]]时，施放者装备[[ability.message-3866]]或使用[[ability.message-3635]]可以通过此项检查。',
    'Targets on either side can qualify. Against [[battle-status.14]], the caster can pass this check with [[ability.message-3866]] or by using [[ability.message-3635]].']],
  [16, ["same-side-permission-size", "同阵营且具装备类别特许的小体型目标", "Same-side permission override with footprint restriction", "要求原生特许判定通过且体型属性不为 2。", "Require the native permission predicate and exclude footprint class 2."]],
  [18, ['level-digit-living', '等级个位相同的非不死目标', 'Non-undead target with matching level digit',
    '比较双方等级除以 10 的余数，排除不死类型与目标状态位 1。', 'Compare both levels modulo 10. Exclude undead targets and target flag 1.']],
  [19, ['level-digit-undead', '等级个位相同的不死目标', 'Undead target with matching level digit',
    '要求不死类型，双方等级个位相同，目标状态位 2 未置位。', 'Require undead type, equal last level digits and a clear target flag 2.']],
  [20, ['level-three-living', '等级为 3 的倍数的非不死目标', 'Non-undead target at a multiple of three',
    '只检查目标等级的余数，排除不死类型与目标状态位 1。', 'Test the target level modulo 3. Exclude undead type and target flag 1.']],
  [21, ['level-three-undead', '等级为 3 的倍数的不死目标', 'Undead target at a multiple of three',
    '要求不死类型、目标等级能被 3 整除且状态位 2 未置位。', 'Require undead type, target level divisible by 3 and a clear target flag 2.']],
  [22, ['level-five', '等级为 5 的倍数的目标', 'Target at a multiple of five',
    '只检查目标等级的余数，排除目标状态位 1、2。', 'Test the target level modulo 5 and exclude target flags 1 and 2.']],
  [23, ['level-digit', '等级个位相同的目标', 'Target with matching level digit',
    '比较双方等级除以 10 的余数，排除目标状态位 1、2。', 'Compare the levels modulo 10 and exclude target flags 1 and 2.']],
  [24, ['opposing-active', '敌对且未倒下的单位', 'Active opposing unit',
    '只接受敌方单位，排除[[battle-status.1]]和[[battle-status.2]]。目标处于[[battle-status.14]]时，检查施放者是否装备[[ability.message-3866]]。',
    'Accept enemies and exclude [[battle-status.1]] and [[battle-status.2]]. Against [[battle-status.14]], check whether the caster has [[ability.message-3866]].']],
  [25, ['enemy-surrender-types', '降伏劝告可选的敌方单位', 'Enemy unit eligible for Parley',
    '施放者敌方位须为零，目标敌方位须为一。允许目标类型小于 62、141–146 或大于 156。', 'Require a clear caster enemy bit and a set target enemy bit. Accept target types below 62, 141–146, or above 156.']],
  [26, ["same-side-other", "同阵营的其他单位", "Other same-side unit", "排除施放者本人。非敌方施放者还排除来宾位。", "Exclude the caster. A non-enemy caster also excludes guest targets."]],
  [27, ["opposing-alternate", "敌对有效单位（另一入口）", "Active opposing unit (alternate entry)", "比较敌方位并检查目标状态。", "Compare enemy bits and check target states."]],
  [28, ["opposing-living", "敌对非不死单位", "Opposing non-undead unit", "检查敌方位、目标不死属性与状态。", "Check enemy bits, target undead property and states."]],
  [29, ["opposing-undead", "敌对不死单位", "Opposing undead unit", "排除目标状态位 2，允许单独置位 1。", "Exclude target flag 2 and allow flag 1 alone."]],
  [30, ["opposing-permission", "敌对且具装备类别特许的目标", "Opposing target with item class permission override", "要求阵营相异且目标通过原生特许判定。", "Require opposing sides and the target permission predicate."]],
  [31, ["same-side-permission", "同阵营且具装备类别特许的目标", "Same-side target with item class permission override", "要求阵营相同且目标通过原生特许判定。", "Require matching sides and the target permission predicate."]],
  [32, ['other-active', '施放者以外的有效单位', 'Eligible unit other than caster',
    '比较单位指针并检查目标状态；不同阵营和同阵营均可通过。', 'Compare unit pointers and check target states. Units on either side may qualify.']],
  [33, ['living-type', '未倒下的生者', 'Eligible non-undead target', '排除不死类型和[[battle-status.1]]的目标。目标处于[[battle-status.14]]时，施放者须装备[[ability.message-3866]]。', 'Exclude undead targets and targets with [[battle-status.1]]. Against [[battle-status.14]], the caster must have [[ability.message-3866]].']],
  [34, ["living-permission", "具装备类别特许的非不死目标", "Non-undead target with item class permission override", "检查目标特许判定与不死属性。", "Check the target permission predicate and undead property."]],
  [35, ['rattlesnake-types', '响尾蛇的职业类型筛选', 'Sidewinder job-type filter',
    '接受目标类型小于 62、141–146 或大于 156，另查目标状态。', 'Accept target types below 62, 141–146, or above 156, subject to state checks.']],
  [36, ['except-dragon-types', '排除六种龙型目标', 'Exclude the six dragon types',
    '目标类型 122–127 返回零，其余类型继续接受状态筛选。', 'Reject target types 122–127 and apply state checks to the remaining types.']],
  [37, ['undead-positive-hp', '仍有 HP 的不死目标', 'Undead target with remaining HP', '只接受有 HP 的不死目标，并排除[[battle-status.2]]。目标处于[[battle-status.14]]时，施放者须装备[[ability.message-3866]]。', 'Require an undead target with nonzero HP and exclude [[battle-status.2]]. Against [[battle-status.14]], the caster must have [[ability.message-3866]].']],
  [38, ['flag-two', '具有状态位 2 的单位', 'Unit with state 2', '目标须置位 2，位 14 另查施放者被动 866。', 'Require target flag 2. Flag 14 additionally checks caster passive 866.']],
  [39, ['monster-type-range', '目标为怪物类型段', 'Target in the monster type range',
    '只允许目标类型 62–139，再检查目标状态。', 'Accept only target types 62–139, subject to target state checks.']],
  [40, ['only-dragon-types', '仅六种龙型目标', 'Only the six dragon types',
    '目标类型须为 122–127，再检查目标状态。', 'Require target type 122–127 and apply target state checks.']],
  [41, ['reject', '始终拒绝此目标', 'Reject target', '有无目标单位都返回零。', 'Return zero with or without a target unit.']],
  [42, ['ko-alternate', '倒下的目标（备用入口）', 'KO target (alternate entry)', '要求目标状态位 1，同时排除状态位 2。', 'Require target flag 1 and exclude flag 2.']],
]);

export function registerTargetRelations(entities, code, locales, proof) {
  const lookup = proof('ScriptVm_CallFunction',0x0203a9c4,240,'8cd6abc03f749e1c281b5c9a66cfa5e8225508a5eda7c665c12894beb5cec2dd');
  const dispatch = proof('BattleCalc_CallFunction',0x02070478,140,'09ae73319416b3ccb090429c5666e9e2470ac89fb26570eba4dc00996bb2884f');
  for (const [value,absent,present] of missingTargets) {
    entities.register({id:'target.absent-regular-'+value,kind:'target-rule',storage:{space:'ability.eligibility',value},
      locales:locales(`常规资格缺项（选择值 ${value}）`,`Missing regular eligibility entry (${value})`,
        '常规目标程序查无此入口，返回零。直接调用备用目标程序的同号入口返回一。调用者另有资格替换与放行条件。',
        'The regular target lookup returns zero for this missing entry. Direct invocation of the alternate entry returns one. Caller overrides can replace or bypass the check.'),
      evidence:[{report:'missing-target-entries.json',consumer:0x02070efc}],
      implementation:[code.effects,dispatch,lookup,
        {kind:'script-missing-entry',namespace:'battlecalc.target',resourcePath:'battle/calc/t_calc.sbn',functionId:value,sha256:absent},
        {kind:'script-entry',namespace:'battlecalc.alternate-target',resourcePath:'battle/calc/t_mix_calc.sbn',functionId:value,sha256:present}]});
  }
  for (const rule of relationRules) {
    const [key, zh, en, zhDetail, enDetail] = descriptions.get(rule.id);
    entities.register({ id: 'target.' + key, kind: 'target-rule', storage: {space:'ability.eligibility', value:rule.id},
      locales: locales(zh,en,zhDetail,enDetail), evidence: [{report:'target-relations.md', scriptOffset:rule.offset, caller:0x02070efc}],
      implementation: [code.effects,code.abilities,...rule.native.map(symbol => relationNative.get(symbol)),
        {kind:'script-entry', namespace:'battlecalc.target', resourcePath:'battle/calc/t_calc.sbn', functionId:rule.id, sha256:rule.sha256}] });
  }
}
