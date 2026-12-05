import { registerEventTemplates } from './event-templates.mjs';
import { jobMovementFields } from './job-movement.mjs';
import { jobAttachmentFields } from './job-attachment-offsets.mjs';
import { jobDisplayRequirementField } from './job-display-requirements.mjs';
import { registerUnitVisuals } from './unit-visuals.mjs';
import { registerBazaarRecipes } from './bazaar-recipes.mjs';
import { registerAuctionRewards } from './auction-rewards.mjs';
import { abilityHelpField } from './ability-help.mjs';
import { coverField } from './cover.mjs';
import { abilityFlagFields } from './ability-flag-fields.mjs';
import { valueFields } from './value-fields.mjs';
import { operationFields } from './operation-fields.mjs';
import { menuRoutineField } from './menu-routines.mjs';
import { registerCastArguments } from './cast-arguments.mjs';
import { registerWeaponToss } from './weapon-toss.mjs';
import { reactionGateFields } from './reaction-gates.mjs';
import { aiAbilityFields } from './ai-ability-filters.mjs';
import { registerConsumables } from './consumables.mjs';
import { registerAbilityVisuals } from './visual-scripts.mjs';
import { registerItemEffects } from './item-effects.mjs';
import { equipmentProperties } from './equipment-flags.mjs';
import { registerItemLearning } from './item-learning.mjs';
import { registerJobChoices } from './job-choices.mjs';
import { registerAbilityGroups } from './ability-groups.mjs';
import { affinityFields, registerElements } from './elements.mjs';
import { registerAreaParameters, registerAreaShapes } from './area-shapes.mjs';
import { registerTargetRelations } from './target-relations.mjs';
import { hitFormulas, specialHitRules } from './hit-formulas.mjs';
import { hitRules, hitNative } from './hit-bindings.mjs';
import { learningGroups } from './learning-groups.mjs';
import { abilityNames } from './ability-names.mjs';
import { registerMenuConditions } from './menu-conditions.mjs';
import { controlDependencies } from './control-dependencies.mjs';
import { registerBattleStatuses } from './battle-statuses.mjs';
import { EntityRegistry } from '../entities.mjs';
import { SchemaRegistry } from '../schema.mjs';

const itemTypes = [
  [0, 'none', '空类别', 'No equipment category'],
  [1, 'knife', '小刀', 'Knife'],
  [2, 'sword', '剑', 'Sword'],
  [3, 'blade', '刀', 'Blade'],
  [4, 'saber', '军刀', 'Saber'],
  [5, 'knightsword', '骑士剑', 'Knightsword'],
  [6, 'rapier', '刺剑', 'Rapier'],
  [7, 'greatsword', '巨剑', 'Greatsword'],
  [8, 'broadsword', '阔剑', 'Broadsword'],
  [9, 'katana', '武士刀', 'Katana'],
  [10, 'spear', '长枪', 'Spear'],
  [11, 'rod', '法棒', 'Rod'],
  [12, 'staff', '法杖', 'Staff'],
  [13, 'pole', '棍', 'Pole'],
  [14, 'knuckles', '拳套', 'Knuckles'],
  [15, 'bow', '弓', 'Bow'],
  [16, 'greatbow', '大弓', 'Greatbow'],
  [17, 'gun', '火枪', 'Gun'],
  [18, 'instrument', '乐器', 'Instrument'],
  [19, 'hand-cannon', '手炮', 'Hand-cannon'],
  [20, 'grenade', '榴弹', 'Grenade'],
  [21, 'axe', '斧', 'Axe'],
  [22, 'hammer', '锤', 'Hammer'],
  [23, 'mace', '钉锤', 'Mace'],
  [24, 'card', '卡牌', 'Card'],
  [25, 'book', '书', 'Book'],
  [26, 'shield', '盾', 'Shield'],
  [27, 'helm', '头盔', 'Helm'],
  [28, 'hair-accessory', '发饰', 'Hair Accessory'],
  [29, 'hat', '帽', 'Hat'],
  [30, 'heavy-armor', '重甲', 'Heavy Armor'],
  [31, 'light-armor', '轻甲', 'Light Armor'],
  [32, 'robe', '长袍', 'Robe'],
  [33, 'boots', '靴', 'Boots'],
  [34, 'gloves', '手套', 'Gloves'],
  [35, 'accessory', '饰品', 'Accessory'],
];

const proof = (symbol, ramAddress, size, sha256) => ({ cpu: 'arm9', overlayId: null,
  namespace: 'arm9.main', symbol, ramAddress, size, sha256 });
const code = {
  group: proof('AbilityGroup_GetData', 0x020cb02c, 60, '45be4939ede35e8082b6e602a36afe372c4f08260a16af9b195a42dbb3749279'),
  groupFind: proof('AbilityGroup_FindEntryIndex', 0x020bc620, 96, 'e88c0074b4df32a524e928a87909e579da99a324170781889132f6c4a90385cf'),
  groupCompatible: proof('AbilityEntry_TestUnitCompatibility', 0x020b80c8, 296, '31e24f4ad191ed7db97658b3561a5180e92a4a6121449af8208a9b431a5d5ffc'),
  groupTypeCheck: proof('UnitType_TestAbilityGroupCompatibility', 0x020b801c, 172, '341b462dcda667e4eaa6feaac21e4c3e2e16c6d677d813cf4ec015e93bf30698'),
  copyGroupMask: proof('AbilityGroup_CopyUnitMask', 0x020b7ffc, 32, 'c8820d89e9b463d48edda1c3c9c5156d2e308dc44d029a4a8a09e7b6fa4f7573'),
  types: proof('UnitData_GetProperty', 0x020b59a8, 1944, 'bf3f725d824400e1021a4b5a200e6ccbd64f318170d5cb7750c2c94167a2799c'),
  abilities: proof('AbilityData_GetRecord', 0x020cb068, 68, 'ad59daf09948721bbcede38bbfe2790d13ad685b37851b2889978bd84fb9f044'),
  entry: proof('AbilityEntry_GetData', 0x020cb190, 68, '34020742eec9cac506aafbb18a0e96b0aa905a9cdc67d251e25351aaf9c73062'),
  learning: proof('Unit_ResolveAbilityProgressIndex', 0x020bbb00, 744, '958cf30400d3c3da15c41c8f865c1240a0cb6a2b6489a122b94f3fac0a875b93'),
  prepareCast: proof('UnitActor_PrepareAbilityAnimation', 0x02062964, 336, 'f37e74453b174d793f91709957c257f8cddb5d7590aa3c1abdc102c497a99b08'),
  resolveAnimation: proof('UnitActor_ResolveActionAnimation', 0x020624e4, 1016, '874e19689447c0369e22d40b9c9ea7ff982c3d8803af8589f73fd534fbaef280'),
  learned: proof('Unit_HasLearnedAbility', 0x020bae78, 664, '207b680adfe69f9ad745442b990696b02d05660aef8501d571fff226de902b95'),
  reaction: proof('SystemData_GetRAbilityEntry', 0x020cb0ac, 80, '842219f8abd4387f401d6a7d139fd15c85ad41b1a4f89ef78617064d68e7e6fe'),
  passive: proof('SystemData_GetPAbilityEntry', 0x020cb0fc, 80, '5ac67b986efc9245b6d4f4246f2adff06260e08434df55de364adca65c5333fa'),
  reactionRows: proof('Unit_BuildRAbilityRows', 0x020b6924, 276, '3e854e5510ace01d1abf9003841328e476b3979a1a2d79d0ec45c222ceb97122'),
  passiveRows: proof('Unit_BuildPAbilityRows', 0x020b6a38, 276, 'd724ede344e49e173e733a23fe02c39927791979a7f024b979f18695307c52cf'),
  cost: proof('Unit_CalculateAbilityCost', 0x020b8664, 332, '7fa59e9e5bab23bb7878dbd65b4ceb4b5df878ff5cec8d92dbc0bdce1f388c33'),
  payment: proof('Battle_ApplyAbilityResourceCost', 0x020770c4, 316, 'ffb342168003028c23efa925e15a98a598115643e127394a93135d611c188d5b'),
  abilityRows: proof('Unit_BuildAbilityRows', 0x020b6b4c, 1024, '262ce94659b51e4a9825ef9b3e323b395d5639a1531ba946db497ae059dee97d'),
  menu: proof('BattleMenu_BuildAbilityChoicesByMode', 0x020bdd30, 1000, '247149e67897cdc85e6e2220f095ac15e6b0d2ca086fc032b8ea6e4191175465'),
  usableRows: proof('Unit_FilterUsableAbilityRows', 0x020b7218, 352, 'fffc50286e2119828817feff0172c10a23b9417a1070407f4fe97eb27934cd6d'),
  requirement: proof('Unit_CheckAbilityEquipmentRequirement', 0x020b63c0, 296, '14ea118f2e86f9bcd4bdb27a6a27650526b9a39af9f86e274823f17397686b91'),
  itemHelp: proof('ItemMenu_FormatItemHelp', 0x0210ad1c, 852, '4f4c4520af13215df886a9829465663ae6893b67ebe2ed2ba838c68f4e0d35c2'),
  items: proof('ItemData_GetRecord', 0x020cb3bc, 68, 'a9a6d86dfdbbfca9bf4c4a92bb9c7d942f8b204a69fa7c40b624ba36e3319c71'),
  queries: proof('ScriptBuiltin_DispatchGameDataOperations', 0x020cceb0, 15668, '4375587c6a478b89cfd68cf4ff0635a9bdb69499494bc5047a76a6e71b6a422c'),
  effects: proof('Battle_CalculateAbilityEffectResults', 0x02070acc, 4328, '8ca70b2acbbf2f6fb918dd10e5e39d5435fd611e7d902b87f66ee66e257e9bb1'),
};

const locales = (zhName, enName, zhDescription, enDescription) => ({
  'zh-Hans': { name: zhName, description: zhDescription },
  en: { name: enName, description: enDescription },
});

/** Audited initial definitions, deliberately not a substitute for the complete catalogue. */
export function createRetailCatalog() {
  const entities = new EntityRegistry(), schemas = new SchemaRegistry();
  registerBattleStatuses(entities, locales, proof);
  registerCastArguments(entities, locales, proof);
  registerWeaponToss(entities, locales, proof, code);
  for (const [key, binding, zh, en] of [
    ['unit-type-properties', code.types, '读取职业属性', 'Read unit-type properties'],
    ['mastery', code.learned, '检查单位习得位', 'Read unit mastery bit'],
    ['reaction', code.reaction, '读取反应技能', 'Read reaction skill'],
    ['passive', code.passive, '读取被动技能', 'Read passive skill'],
    ['reaction-rows', code.reactionRows, '枚举反应技能菜单', 'Build reaction skill menu'],
    ['passive-rows', code.passiveRows, '枚举被动技能菜单', 'Build passive skill menu'],
    ['entry', code.entry, '读取技能条目', 'Read ability entry'],
    ['learning', code.learning, '查找技能学习进度', 'Resolve ability learning progress'],
    ['prepare-cast', code.prepareCast, '准备施放动画', 'Prepare casting animation'],
    ['animation-selector', code.resolveAnimation, '解析角色动画', 'Resolve actor animation'],
    ['ability-record', code.abilities, '读取主动技能记录', 'Read active ability record'],
    ['ability-cost', code.cost, '计算技能费用', 'Calculate ability cost'],
    ['ability-payment', code.payment, '结算技能费用', 'Apply ability cost'],
    ['ability-rows', code.abilityRows, '生成技能行', 'Build ability rows'],
    ['ability-menu', code.menu, '判定技能行能否选择', 'Check selectable ability rows'],
    ['usable-rows', code.usableRows, '筛选可用技能行', 'Filter usable ability rows'],
    ['equipment-check', code.requirement, '检查装备要求', 'Check required equipment'],
    ['item-help', code.itemHelp, '读取装备类别名称', 'Read equipment category name'],
    ['item-record', code.items, '读取装备记录', 'Read equipment record'],
    ['game-data-queries', code.queries, '读取原生游戏数据', 'Read native game data'],
  ]) entities.register({ id: `code.${key}`, kind: 'native-consumer',
    locales: locales(zh, en, '用于检查字段读取实现是否仍匹配认证原版。', 'Verify that the field reader still matches the authenticated retail implementation.'),
    evidence: [{ kind: 'original-function', symbol: binding.symbol, mode: 'ARM', ramAddress: binding.ramAddress }],
    implementation: [binding] });
  entities.register({ id: 'code.ability-geometry', kind: 'native-consumer',
    locales: locales('枚举技能候选格与作用格', 'Collect selectable and affected tiles',
      '按作用形状和阶段读取射程与高差。', 'Interpret range and height for the active shape and targeting phase.'),
    evidence: [{ report: 'geometry-cases.json', consumer: 0x02045f50 }],
    implementation: [
      proof('Battle_BuildAbilityTileList', 0x2045f50, 2868, '8f852dd570e16aafb832d3c0e0dc3ce851ce62d2623aa2d49e6d8e55baea58d6'),
      proof('Battle_CalculateAiAbilityRangeEstimate', 0x2045d94, 444, '147a41783571f2000f88134b1b71c484fd6516b9bb2a0da0ee388d8a45d926e7'),
      proof('Battle_CollectFilteredDiamondTiles', 0x20444c0, 648, 'b761c41c02a555d3e36a320616ebe684e9e49555654226b50e0e19d0d60f8838'),
      proof('Ability_UsesAdjacentDiamondTargeting', 0x2045cc4, 56, '3d4d8e65828927efc99a04039c9cd68b83708b679bbcf0cbe6040ca6eb597075'),
      proof('Battle_IsDiamondTileCandidateAllowed', 0x2044344, 380, '0b6eb88e5282f1257bab255e05cf3d7eff00f5690c2275f2f6a85d27675c4d1c'),
    ] });
  entities.register({
    id: 'code.hp-payment-script', kind: 'resource-payment',
    locales: locales('用 HP 支付技能费用', 'Pay ability cost with HP',
      '实际结算执行 HP 写回。类型 137 在存档标志 66 关闭时写入最大 HP。预览保留当前 HP。',
      'Settlement writes HP. Unit type 137 receives maximum HP when save flag 66 is clear. Preview preserves current HP.'),
    evidence: [{ kind: 'original-vm-execution', report: 'ability-cost.json', scriptEntry: 0x650 }],
    implementation: [code.payment, { kind: 'script-entry', namespace: 'battlecalc.effect',
      resourcePath: 'battle/calc/e_calc.sbn', functionId: 0x4002,
      sha256: '76748fe2de441fe8baa4b72f614ebc7d42136b746ba09d8f24f1651b90c86e64' }],
  });
  entities.register({ id: 'target.end-effect-list', kind: 'target-rule',
    storage: { space: 'ability.eligibility', value: 0 },
    locales: locales('结束效果列表', 'End effect list', '从这里起，后续效果都不会执行。',
      'Stop scanning effects at this slot; subsequent effect slots are not calculated.'),
    evidence: [{ kind: 'original-branch', ramAddress: 0x02070dfc, endBranch: 0x02070e00,
      source: 'Battle_CalculateAbilityEffectResults' }], implementation: [code.effects, code.abilities] });
  entities.register({ id: 'target.control-family', kind: 'target-rule',
    storage: { space: 'ability.eligibility', value: 1 },
    locales: locales('操纵目标资格', 'Control target eligibility',
      '技能 270–290 各自限定一个目标种族，并检查目标状态、施术者被动和体型。技能 731 使用同一回调，所有目标种族均返回资格失败。',
      'Abilities 270–290 require a specific target family and check target states, caster passive and size. For ability 731 this callback rejects every target family.'),
    evidence: [{ kind: 'original-vm-execution', report: 'target-race-vm-probes.json', scriptEntry: 0x4510,
      abilityRange: [270, 290], targetByteDomain: [0, 255] },
      { kind: 'original-vm-execution', report: 'unmapped-control.json', abilityId: 731,
        effectSlot: 0, switchOffset: 0x455c, targetByteDomain: [0, 255] }],
    implementation: [...controlDependencies, code.effects, code.abilities,
      { kind: 'script-entry', namespace: 'battlecalc.target', resourcePath: 'battle/calc/t_calc.sbn',
        functionId: 1, sha256: '1cc68b8003aacb076930651aad02ea4e0eecc0b2b067b8ab9d49359c9f26024a' }] });

  entities.register({ id: 'hit.skip-script', kind: 'hit-rule', storage: { space: 'ability.hit', value: 0 },
    locales: locales('跳过命中脚本', 'Skip hit callback', '原生分支直接将本槽的初始判定值设为零。',
      'The native dispatcher sets this slot’s initial threshold to zero.'),
    evidence: [{ report: 'hit-callbacks.md', consumer: 0x02071080 }], implementation: [code.effects, code.abilities] });
  for (const rule of hitRules) {
    let key = `fixed-${rule.constant}-entry-${rule.id}`;
    let zh = `固定阈值 ${rule.constant}（入口 ${rule.id}）`, en = `Fixed threshold ${rule.constant} (entry ${rule.id})`;
    let zhDetail = '此回调直接给出本槽的命中阈值。后续结算另行处理。';
    let enDetail = 'This callback supplies the slot threshold. Further resolution takes place in the caller.';
    if (specialHitRules.has(rule.id)) {
      [key, zh, en, zhDetail, enDetail] = specialHitRules.get(rule.id);
    } else if (hitFormulas.has(rule.id)) {
      [key, zh, en] = hitFormulas.get(rule.id);
      if (rule.wrapper) {
        const status = rule.wrapper.callee === 0x5600;
        zhDetail = `共享${status ? '异常' : '普通'}判定使用整数除数 ${rule.wrapper.divisor}。最终阈值还取决于本入口的条件和收尾。`;
        enDetail = `The shared ${status ? 'status' : 'normal'} calculation uses integer divisor ${rule.wrapper.divisor}. This entry’s conditions and final adjustments determine the returned threshold.`;
        if (rule.id === 29) {
          zhDetail += '目标注目度为零或装备被动“装备保护”时返回零。存档变量 369 为 63 时还保护非敌方非访客目标。';
          enDetail += ' Returns zero for targets with no limelight or with Safeguard. Save variable 369 at 63 also protects non-enemy, non-guest targets.';
        }
        if (rule.id === 23) {
          zhDetail += '上一项效果失败时跳过。结算测试中，上一项成功后，这一项的判定值为 15。';
          enDetail += 'In the controlled fixture, a failed prior slot returns 0. A successful one yields 15 for resolution and 1 for preview.';
        }
      } else if (rule.id === 56) {
        zhDetail = '读取目标当前 HP。零返回 100，其余返回 0。';
        enDetail = 'Read target current HP. Return 100 for zero HP, otherwise 0.';
      } else {
        zhDetail = '先计算这次偷窃的成功率。上一项效果失败时，这次偷窃也不会成功。';
        enDetail = 'Runs the corresponding theft callback, then clears the threshold if the previous effect slot failed.';
      }
    } else if (rule.id === 9) {
      key = 'base-100-with-effect-checks'; zh = '基础命中率 100，仍需检查条件'; en = 'Base 100 with effect checks';
      zhDetail = '检查目标被动与距离，并按当前效果和状态过滤。满足拦截条件时可返回零。';
      enDetail = 'Checks target passive and distance, then filters by the current effect and unit states. A failing check can yield zero.';
    } else if (rule.id === 43) {
      key = 'deployment-capacity'; zh = '战斗部署有空位'; en = 'Deployment capacity available';
      zhDetail = '当前布置容量大于符合条件的占用数时返回 100，否则返回零。';
      enDetail = 'Returns 100 when current capacity exceeds counted occupancy, otherwise zero.';
    }
    entities.register({ id: 'hit.' + key, kind: 'hit-rule', storage: { space: 'ability.hit', value: rule.id },
      locales: locales(zh, en, zhDetail, enDetail), evidence: [{ report: specialHitRules.has(rule.id) ? 'special-hit-rules.md' : hitFormulas.has(rule.id) ? 'hit-formulas.md' : 'hit-callbacks.md', consumer: 0x02071114,
        scriptOffset: rule.offset }], implementation: [code.effects, code.abilities, ...rule.native.map(n => hitNative.get(n)),
        { kind: 'script-entry', namespace: 'battlecalc.hit', resourcePath: 'battle/calc/h_calc.sbn',
          functionId: rule.id, sha256: rule.sha256 }] });
  }
  registerTargetRelations(entities, code, locales, proof);
  const presenceSymbols = new Set([
    'BattleCalc_CallFunction', 'MI_CpuFill8', 'ScriptOp_Eq', 'ScriptVm_ApplyAssignment',
    'ScriptVm_ApplyBinaryOp', 'ScriptVm_BindProgram', 'ScriptVm_CallFunction',
    'ScriptVm_DecodeOperand', 'ScriptVm_PopOperand', 'ScriptVm_PushArgumentsV', 'ScriptVm_Run',
  ]);
  const presenceBindings = controlDependencies.filter(binding => presenceSymbols.has(binding.symbol));
  for (const [functionId, scriptEntry, sha256] of [
    [2, 0x4490, '97511ff37240b71af531b56b7f87ebc042b548e6946c708615f37ad45be0ccde'],
    [3, 0x4410, '107eeea9840388b510ecac618787716bd97c5a30e03c1e6b499c0f61049dd132'],
    [17, 0x2e30, 'fad82f6459dbd3e8de33299c772c4269e28f2ce1d9af80497193d352b8531813'],
  ]) {
    entities.register({
      id: functionId === 2 ? 'target.empty-unit-pass' : `target.require-unit-${functionId}`, kind: 'target-rule',
      storage: { space: 'ability.eligibility', value: functionId },
      locales: functionId === 2 ? locales('空目标单位分支', 'Empty unit target branch',
        '有效入口为 2 时，有目标单位就跳过此槽；空目标送入脚本并返回零，继续处理取决于外层资格覆盖。',
        'When entry 2 is effective, a unit target skips the slot. A null target yields zero in the script and requires an outer eligibility override to proceed.') : locales(`需要目标单位（入口 ${functionId}）`, `Require a target unit (entry ${functionId})`,
        '目标单位存在时通过此效果槽的资格检查。空目标返回零。',
        'Pass eligibility for this effect slot when a target unit exists. A missing target returns zero.'),
      evidence: [{ kind: 'original-vm-execution', report: 'target-presence-rules.json', scriptEntry }],
      implementation: [...presenceBindings, code.effects, code.abilities,
        { kind: 'script-entry', namespace: 'battlecalc.target', resourcePath: 'battle/calc/t_calc.sbn',
          functionId, sha256 }],
    });
  }

  function number(id, offset, width, zh, en, guardEntities, evidence, description = null) {
    return { id, offset, width, kind: 'number', guardEntities, evidence: [evidence],
      locales: locales(zh, en,
        description?.zh ?? '原生记录中的独立数值参数；实际游戏效果还受其他规则影响。',
        description?.en ?? 'A numeric parameter in the native record; final game behavior also depends on other rules.') };
  }
  const questGilEvidence = {report:'quest-gil.json',consumer:0x020ff508};
  entities.register({id:'code.quest-gil',kind:'native-consumer',evidence:[questGilEvidence],
    locales:locales('委托报酬入账','Credit quest Gil reward','计算委托的金钱报酬并写入队伍余额。','Apply the quest reward to the party balance.'),
    implementation:[
      proof('SystemData_GetMenuEntryDefinition',0x20cb288,68,'360b80260db90a7be31f6adc1c18c908213ee45b210b44ed564820d9d11730f3'),
      proof('MenuWidget_GetEntryResultValues',0x20f5ad4,44,'a0347c265b01c910e7a2e71547128c1c11d862ac07824e3eb7c034cf7a48fe5a'),
      proof('MenuWidget_DecodeEntryResultValues',0x20f26a0,388,'f7cf701fa122051ae755c956ca71fa8c85b6e987eaca570ed7dcc6bafba02d9f'),
      proof('MenuWidget_GetEntryResultBonusSelector',0x20f5e38,20,'cbae16fe431b1756d3ba6e90e67994c0f8a9b8a25a5008d6783e5341632894e8'),
      proof('UiWindow_ApplyEntryResultBonus',0x20fc084,304,'3482849b02a5170d5e7a2dfc7a4e6944e536d881cb8f95e42ed1147d1d2f772b'),
      proof('UiWindow_ApplyAndDisplayEntryResults',0x20ff458,1208,'86fb1999056566a8a6ea7783c7cbac8bf666e80d518f8afcd16ad49ef8ddc3c3'),
      proof('SaveData_AdjustBoundedIntCounter',0x20bd2fc,92,'6bdd0efe8a0c1caeccf2cb504996d292e7b1d604809c3fc368f1a02bb30f248e'),
      proof('SaveData_GetUnitRosterBase',0x20bd270,16,'55f0af21647aaf7cbfb451cbfd45e2ee4bc85a34959311c92900219b978e2c2f'),
      proof('SaveData_GetMainBlock',0x2083330,12,'7f6dd908703a379494df4c2b8c3ae5ad0b3383c425a2398d707e186fa98873c9')
    ]});
  schemas.register({id:'quests',tableId:11,stride:100,recordCount:512,fields:[
    number('reward.gil',76,2,'基础报酬（金钱）','Base Gil reward',['code.quest-gil'],questGilEvidence,
      {zh:'结算时可获得奖励加成，队伍余额上限为 99,999,999。',en:'Bonuses may apply at settlement. Party Gil is capped at 99,999,999.'}),
  ]});
  const elementImplementation = [code.items, code.abilities, code.types, code.queries, code.itemHelp,
    proof('ScriptBuiltin_DispatchUnitDataQueries', 0x020cbc98, 4504, '3089bc04814684058f3fd61190009c8af950df9b021e5f7a4614f5635efcc79b'),
    proof('Unit_GetNthWeapon', 0x0205ea6c, 128, '5f3fb8c030f329b69d06228f220f60adc79dff02478a68b712326b97fb862ce3'),
    proof('Unit_GetProperty', 0x020b4e18, 584, 'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652'),
    proof('Unit_GetDataProperty', 0x020b6140, 120, '3790bd1aee14110b1b0e3402ac8a5a40ab17489d82417715425c5cec0e25c7ff'),
    {kind:'script-entry',namespace:'battlecalc.value',resourcePath:'battle/calc/v_calc.sbn',functionId:1,
      sha256:'08de7d368f9443a4f7f998449f02894b101ec3ca627754cee256bc1e535fb8cd'},
    {kind:'script-entry',namespace:'battlecalc.value',resourcePath:'battle/calc/v_calc.sbn',functionId:51,
      sha256:'694390b3282d82ac4aaed4a645362bbca2aa3be2b438367f9547df1b17cc34bb'},
  ];
  entities.register({id:'code.element-calculation',kind:'native-consumer',implementation:elementImplementation,
    locales:locales('计算元素抗性','Calculate elemental affinity','解析动作元素与装备抗性。','Resolve action elements and equipment affinity.'),
    evidence:[{report:'element-cases.json',scriptOffset:0xaa10}]});
  registerElements(entities, locales, elementImplementation);
  registerAbilityVisuals(entities,schemas,locales,proof,code);
  registerAbilityGroups(entities, schemas, locales, code);
  registerConsumables(entities, schemas, locales, proof);
  registerJobChoices(entities, schemas, locales, code);
  registerBazaarRecipes(entities, schemas, locales, proof);
  registerEventTemplates(entities, schemas, locales, proof);
  registerAuctionRewards(entities, schemas, locales, proof);
  const recoveryPath = 'battle/btlprocess.sbn';
  const recoveryEvidence = [{report:'battle-mp-recovery.json',consumer:0x0206c69c}];
  entities.register({id:'code.battle-mp-recovery',kind:'native-consumer',evidence:recoveryEvidence,
    locales:locales('战斗流程 MP 回复','Battle process MP recovery','读取当前 MP、检查上限并写回单位。','Read current MP, apply its maximum and update the unit.'),
    implementation:[code.queries,
      proof('BattleScript_DispatchBuiltinOrNative',0x206c69c,52,'81247c6480d884127c1ba4ff099e8bfe2234b8705bbb579329c9b3f89828051b'),
      proof('BattleScript_DispatchNative',0x20da5b8,52,'6b74b42f0acf10209925cb983d54d1d23485b0a65e32b858b84483f00b6061ea'),
      {kind:'script-parameter-layout',namespace:'battle.process',resourcePath:recoveryPath,
        int32Operands:[0x1610,0x1680],sha256:'12f038af3d7c851aadf6f28ed1414d40f04a975747d6951163bc1938d11f5aad'}]});
  schemas.register({id:'battleProcess',resourcePath:recoveryPath,stride:16144,recordCount:1,fields:[
    ['mp.baseRecovery',0x1610,'基础 MP 回复量','Base MP recovery',
      '在回复分支为当前单位增加 MP，然后检查最大 MP。','Add to current MP in the recovery branch before applying the maximum.'],
    ['mp.conditionalBonus',0x1680,'特定战斗条件的额外 MP','Extra MP under the battle condition',
      '存档变量 369 等于 33 且单位通过阵营／模板筛选时追加。','Add when save variable 369 equals 33 and the unit passes the side and template check.'],
  ].map(([id,offset,zh,en,zhDetail,enDetail])=>({id,offset,width:4,signed:true,kind:'number',
    guardEntities:['code.battle-mp-recovery'],evidence:recoveryEvidence,locales:locales(zh,en,zhDetail,enDetail)}))});
  entities.register({id:'code.unarmed-attack',kind:'native-consumer',
    locales:locales('计算徒手攻击','Calculate unarmed attack','通过装备类别检查决定是否加入职业徒手加成。','Check equipped item categories before adding the job bonus.'),
    implementation:[code.types,code.items,hitNative.get('Unit_GetDataProperty'),hitNative.get('UnitType_GetData'),
      proof('Unit_CalculateDerivedProperty',0x020b99cc,860,'8ab018ad595a501f637cfb82befd9ad7607199ea3d0f3e47b94f85f1b96b54c7')],
    evidence:[{report:'job-combat-stats.json',nativeProperty:0x7c}]});
  const loadoutRows = proof('Unit_BuildLoadoutAbilityRows',0x20b6f68,688,'a1275128602038d08412ed5fff446322c85e8c5afdeafd6ceb48fd6cd7de42f2');
  const battleCommands = proof('BattleMenu_BuildAbilityGroupChoices',0x20bd9b0,896,'ee4f90e02c8c11f963fa9f160655fffadd18bd424c5234491068d092649f6908');
  const jobCommandFields = [
    ['commands.fixedItems',6,'额外提供道具指令','Grant the Items command',
      '常规单位追加道具组 86，可在主副指令之外使用。','Eligible units append Items (set 86) alongside primary and secondary commands.',[
        proof('Unit_HasFixedLoadoutAbilityGroup',0x20bc1e8,104,'479b647c1e9c5d90397cededdb65ef705b1315e74c74a2f5452e8d2496f95861'),
        proof('Unit_BuildPlacementConfigFromEventTemplate',0x20963e8,164,'1211178e511c694396afa920755a0d96ef890b455e419f6feaa8ff562e1c41d9')]],
    ['commands.hideBasicAttack',7,'隐藏普通攻击指令','Hide the basic Attack command',
      '战斗指令菜单隐藏攻击，配装列表也跳过额外添加的普通攻击。',
      'Hide Attack in the battle command menu and suppress the basic attack row in the loadout builder.',[]],
  ].map(([id,bit,zh,en,zhDetail,enDetail,extra]) => {
    const guard = 'code.job-command-'+bit;
    const labels = locales(zh,en,zhDetail,enDetail);
    const evidence = [{report:'job-command-flags.json',nativeProperty:0x88+bit}];
    entities.register({id:guard,kind:'native-consumer',implementation:[code.types,loadoutRows,battleCommands,...extra],locales:labels,evidence});
    return {id,offset:66,width:1,kind:'boolean',bitOffset:bit,bitLength:1,guardEntities:[guard],locales:labels,evidence};
  });
  const jobQueryGuard = 'code.job-script-parameters';
  const jobQueryEvidence = {report:'job-property-callers.json', consumer:0x020cbc98};
  const queryDescription = {
    zh:'脚本读取所选单位职业记录中的无符号数值。已审计原版脚本均无此查询的直接调用。',
    en:'Returns an unsigned value from the unit’s job record. The audited retail scripts contain no direct call to this query.'
  };
  entities.register({id:jobQueryGuard,kind:'native-consumer',evidence:[jobQueryEvidence],
    locales:locales('职业脚本参数查询','Job script parameter query',queryDescription.zh,queryDescription.en),
    implementation:[code.types,...['ScriptBuiltin_DispatchUnitDataQueries','ScriptVm_ReadArguments',
      'Unit_GetDataProperty','Unit_HasResettableType','UnitType_GetData','SystemData_GetTable'].map(name => hitNative.get(name))]});
  const jobFields = [
    ...[0xb24,0xb25,0xb26].map((query,index) => {
      const hex = query.toString(16).toUpperCase();
      return number('script.query'+hex,42+index,1,'职业脚本查询 '+hex+' 的返回值','Job script query '+hex+' result',
        [jobQueryGuard],{...jobQueryEvidence,query,nativeProperty:0x76+index},queryDescription);
    }),
    ...jobCommandFields,
    ...jobMovementFields(entities,locales,proof,code.types),
    ...jobAttachmentFields(entities,locales,proof,code.types),
    jobDisplayRequirementField(entities,locales,proof,code.types),
    ...registerUnitVisuals(entities, schemas, locales, proof, code),
    number('accuracy.normalTargetBase',41,1,'作为目标时的普通命中基数','Normal hit base against this job',['hit.normal'],
      {report:'job-combat-stats.json',nativeProperty:0x75},{zh:'值越高，普通攻击越容易命中该职业。装备和方向另行修正。',en:'Higher values make this job easier to hit. Equipment and facing apply separately.'}),
    number('accuracy.statusTargetBase',45,1,'作为目标时的异常命中基数','Status hit base against this job',['hit.status'],
      {report:'job-combat-stats.json',nativeProperty:0x79},{zh:'异常生效判定的起始值，后续再检查技能与状态。',en:'Starting point for status accuracy, before ability and status checks.'}),
    number('attack.unarmedBonus',48,1,'徒手攻击加成','Unarmed attack bonus',['code.unarmed-attack'],
      {report:'job-combat-stats.json',nativeProperty:0x7c},{zh:'无手持武器时加到攻击值，仅持盾也可获得。',en:'Added to attack when no hand weapon is equipped. A shield alone qualifies.'}),
    { id:'unit.group',offset:14,width:1,kind:'entity',entitySpace:'unit.group',guardEntities:['code.job-choice'],
      evidence:[{report:'ability-group-ranges.json',nativeProperty:0x5a}],locales:locales('所属单位组','Unit group',
      '决定转职候选的种族匹配与技能组掩码索引。','Used for job choice race matching and command set membership indexing.') },
    { id:'commands.checkJobRequirements',offset:66,width:1,kind:'boolean',bitOffset:2,bitLength:1,
      guardEntities:['code.job-choice','code.group-mask'],evidence:[{report:'ability-group-ranges.json',nativeProperty:0x8a}],
      locales:locales('使用转职条件表','Use job choice requirements','生成转职候选，并在技能组兼容检查中查询转职条件表。',
        'Build job choices and consult the job requirements table during command set compatibility checks.') },
    { id:'commands.primary',offset:46,width:1,kind:'entity',entitySpace:'abilityGroup.identity',
      guardEntities:['code.unit-type-properties','code.group-range'],evidence:[{report:'ability-group-ranges.json',property:0x7a}],
      locales:locales('默认技能组','Default command set','此职业的原生技能组。','The native command set of this job.') },
    ...affinityFields(locales),
    number('movement.tiles', 0x11, 1, '移动格数', 'Movement tiles', ['code.unit-type-properties'], { nativeProperty: 0x5d }),
    number('jump.height', 0x12, 1, '跳跃高度', 'Jump height', ['code.unit-type-properties'], { nativeProperty: 0x5e }),
  ];
  for (const [key, zh, en, offset] of [
    ['hp', 'HP', 'HP', 0x13], ['mp', 'MP', 'MP', 0x15], ['speed', '速度', 'Speed', 0x17],
    ['attack', '攻击', 'Attack', 0x19], ['defense', '防御', 'Defense', 0x1b],
    ['magick', '魔力', 'Magick', 0x1d], ['resistance', '魔防', 'Resistance', 0x1f],
  ]) {
    jobFields.push(number(`base.${key}`, offset, 1, `${zh} 基础参数`, `${en} base parameter`,
      ['code.unit-type-properties'], { nativeProperty: 0x5f + offset - 0x13 }));
    jobFields.push(number(`growth.${key}`, offset + 1, 1, `${zh} 成长参数`, `${en} growth parameter`,
      ['code.unit-type-properties'], { nativeProperty: 0x60 + offset - 0x13 }));
  }
  entities.register({id:'code.job-equipment-permission',kind:'native-consumer',
    locales:locales('职业装备许可检查','Job equipment permission check','按物品类别读取职业许可。','Read job permissions by item category.'),
    evidence:[{report:'job-combat-stats.json',consumer:0x020ef574}],
    implementation:[code.types,code.items,hitNative.get('UnitType_GetData'),hitNative.get('Unit_GetDataProperty'),
      proof('Unit_CheckEquipment',0x020ef574,200,'5994de934f9ffc48fe6ce0133dfe40facb07a69f41d27be4b8986f473c83e7f7'),
      proof('Unit_CheckEquipmentForTemplateAndType',0x020ef63c,1000,'056d5301b36b40dea2fab062d1daed20246d674b94ba8ac83e24df3ddc5062ef'),
      proof('Unit_BuildEquipmentClassPermissionBits',0x020ef514,96,'75ec07438eee6e139e83cffa84cb22180c32ec50d35f03ea2486ffd2f18ed82b'),
      proof('Unit_HasItemClassPermissionOverride',0x020b51d4,128,'bda84b811e2738dcfff52e5b406a4a34f24167e9c8a5a833540efcda8b8983b4'),
      hitNative.get('BitArray_Test'),
      proof('BitArray_Set',0x0208a6a4,72,'76a8c9d804f70356c92e57a6c168d102a360cb09c475db16482944e2cf95f489')]});
  for (const [category,key,zh,en] of itemTypes.slice(1)) {
    jobFields.push({id:'equip.'+key,offset:67+Math.floor(category/8),width:1,kind:'boolean',
      bitOffset:category%8,bitLength:1,guardEntities:['code.job-equipment-permission'],
      evidence:[{report:'job-combat-stats.json',nativeProperty:0x8f+category,category}],
      locales:locales('职业可装备 · '+zh,'Job can equip · '+en,
        '决定此类别的基础许可。限定物品、装备被动和部位容量还会影响最终结果。',
        'Sets the base permission for this category. Restricted items, passives and slot capacity can affect the final result.')});
  }
  schemas.register({ id: 'jobs', recordEntity: {space:'unit.type', first:0}, tableId: 1, stride: 72, recordCount: 163, fields: jobFields });
  for (const [value, [english, chinese]] of abilityNames.entries()) {
    const storage = { space: 'ability.identity', value };
    const label = (raw, fallback) => raw.trim() && !['-', '—'].includes(raw.trim()) ? raw : fallback;
    const en = value === 0 ? 'No ability' : label(english, `Unnamed ability (message ${3000 + value})`);
    const zh = value === 0 ? '无技能' : label(chinese, `未命名技能（消息 ${3000 + value}）`);
    entities.register({ id: `ability.message-${3000 + value}`, kind: 'ability', storage,
      locales: locales(zh, en, `技能条目引用。名称来自消息 ${3000 + value}。`,
        `Ability referenced by this entry. Its name is message ${3000 + value}.`),
      evidence: [{ consumer: 0x020b6b4c, nativeMessage: 3000 + value, translationId: `message:0:3:${value}` }],
      implementation: [code.entry, code.abilityRows] });
  }
  const animationGuards = ['code.entry', 'code.prepare-cast', 'code.animation-selector', 'code.item-record'];
  const animationChoices = [
    [255, 'skip', '跳过施放动画', 'Skip casting animation'],
    [0xfff9, 'item-layer-six', '角色动作 50 与装备动作层 6', 'Actor clip 50 with item layer clip 6'],
    [0xfffb, 'item-layer-three', '角色动作 9 与装备动作层 3', 'Actor clip 9 with item layer clip 3'],
  ];
  for (const clip of [0,1,3,7,8,10,16,17,31,33,48,49,51,53,54,55,56,59,60,62,63,78]) {
    animationChoices.push([clip, `actor-clip-${clip}`, `角色自身动作槽 ${clip}`, `Actor's own animation slot ${clip}`]);
  }
  for (const [value, key, zh, en] of animationChoices) {
    entities.register({ id: 'cast-animation.' + key, kind: 'casting-animation',
      storage: { space: 'abilityEntry.animation', value },
      locales: locales(zh, en, '角色从自身资源取动作。装备动作层只在传入物品时使用。',
        'The actor supplies its animation resource. Item layers apply only when an item is supplied.'),
      evidence: [{ report: 'cast-animations.json', selector: value, consumer: 0x020629bc }],
      implementation: [code.entry, code.prepareCast, code.resolveAnimation, code.items] });
  }
  schemas.register({ id: 'abilityEntries', recordEntity: {space:'abilityGroup.entryIndex', first:0}, tableId: 3, stride: 12, recordCount: 722, fields: [
    { id: 'ability', offset: 0, width: 2, kind: 'entity', entitySpace: 'ability.identity',
      guardEntities: ['code.entry', 'code.ability-rows'], evidence: [{ consumer: 0x020b6b4c }],
      locales: locales('引用的技能', 'Referenced ability', '菜单用此编号读取技能记录。',
        'The menu reads the skill record using this reference.') },
    { id: 'cast.animation', offset: 2, width: 2, kind: 'entity', entitySpace: 'abilityEntry.animation',
      guardEntities: animationGuards, evidence: [{ report: 'cast-animations.json', consumer: 0x020629bc }],
      locales: locales('施放动画', 'Casting animation', '决定施放者的动作以及是否叠加装备图层。',
        'Selects the casting actor’s animation and optional item layer.') },
    number('learning.apLimit', 9, 1, '学习 AP 上限', 'Learning AP limit', ['code.entry', 'code.learning'],
      { report: 'learning-selector-probes.json', consumer: 0x020bbcc8 },
      { zh: '主动技能的学习槽匹配单位数据组时，从本条目读取 AP 上限。',
        en: 'AP limit read from this entry when the active ability learning slot matches the unit data group.' }),
  ] });
  const requirements = [
    [0, 'none', '无需装备', 'No equipment required'],
    [128, 'unrestricted', '无需装备（备用编号）', 'No equipment required (alternate ID)'],
    [129, 'bow-flag', '带弓标志的装备', 'Equipment with bow flag'],
    [130, 'blade-flag', '带刃类标志的装备', 'Equipment with blade flag'],
    [131, 'pierce-flag', '带刺击标志的装备', 'Equipment with piercing flag'],
    [132, 'blunt-flag', '带打击标志的装备', 'Equipment with blunt flag'],
    [133, 'ranged-or-bow', '远程或弓标志', 'Ranged or bow flag'],
    [134, 'instrument-book', '乐器或书类标志', 'Instrument or book flag'],
    [135, 'bonus-effect', '特定附加效果装备', 'Equipment with qualifying bonus effect'],
  ];
  for (const [value, key, zh, en] of itemTypes) {
    entities.register({ id: 'equipment-type.' + key, kind: 'equipment-type',
      storage: { space: 'equipment.type', value },
      locales: locales(zh, en, '装备记录中的类别，供物品说明和技能装备检查使用。',
        'Equipment category used for item help and skill requirements.'),
      evidence: [{ report: 'equipment-requirements.json', messageId: 18018 + value }],
      implementation: [code.items, code.itemHelp, code.requirement] });
    if (value) requirements.push([value, key, '需要' + zh, 'Requires ' + en]);
  }
  for (const [value, key, zh, en] of requirements) {
    entities.register({ id: 'equipment-check.' + key, kind: 'equipment-requirement',
      storage: { space: 'ability.equipmentRequirement', value },
      locales: locales(zh, en,
        value === 135 ? '五个装备槽中有一件附加效果编号在 69 到 81 之间时通过。菜单还会检查战斗槽技能掩码。' :
          '菜单按此规则检查施术者的五个装备槽。', value === 135 ?
          'Pass with an equipped bonus effect from 69 through 81. The menu also checks the battle-slot ability mask.' :
          'The menu checks the five equipment slots using this rule.'),
      evidence: [{ report: 'equipment-requirements.json', consumer: 0x020b63c0 }],
      implementation: [code.requirement, code.items, code.abilityRows] });
  }
  registerMenuConditions(entities, locales, code.abilityRows);
  registerAreaParameters(entities, locales);
  registerAreaShapes(entities, locales, entities.get('code.ability-geometry').implementation);
  const abilityFields = [
    abilityHelpField(entities,locales,proof,code),
    coverField(entities,locales,proof,code),
    ...abilityFlagFields(entities,locales,proof,code),
    { id:'power.magickal',offset:32,width:1,kind:'boolean',bitOffset:3,bitLength:1,
      guardEntities:['code.element-calculation'],evidence:[{nativeQuery:0xa13,report:'element-cases.json'}],
      locales:locales('魔法威力计算','Magick-based power','共用威力公式读取施放者魔力与目标魔防，并跳过物理武器元素继承。',
        'The shared value formula uses caster magick and target resistance and skips physical weapon element inheritance.') },
    { id:'element',offset:2,width:1,kind:'entity',entitySpace:'combat.element',
      guardEntities:['code.element-calculation'],evidence:[{report:'element-cases.json',nativeQuery:0xa01}],
      locales:locales('技能元素','Ability element','指定技能的基础元素；部分武器攻击在此值为无时读取武器元素。','Base ability element. Some weapon attacks inherit their weapon element when this is None.') },
    { id: 'geometry.shape', offset: 11, width: 1, kind: 'entity', entitySpace: 'ability.geometry.shape',
      guardEntities: ['code.ability-record','code.game-data-queries','code.ability-geometry'],
      evidence: [{ consumer: 0x02045fbc, report: 'area-dispatch.json' }],
      locales: locales('选格与作用形状','Selection and effect shape','控制可选中心格及作用格的收集方式。',
        'Select how the game collects selectable centers and affected tiles.') },
    { id: 'menu.condition', offset: 10, width: 1, kind: 'entity', entitySpace: 'ability.menuCondition',
      guardEntities: ['code.ability-rows'], evidence: [{ consumer: 0x020b64e8 }],
      locales: locales('施放条件','Casting prerequisite','在技能菜单中检查地形、天气、施术者或场上敌人。',
        'Check terrain, weather, the caster or enemies on the field when building the skill menu.') },
    number('cost.base', 3, 1, '基础施放费用', 'Base casting cost', ['code.ability-record', 'code.game-data-queries', 'code.ability-cost', 'code.ability-payment', 'code.hp-payment-script'], { nativeQuery: 0xa02, report: 'ability-cost.json' },
      { zh: '通常消耗 MP。装备「HP消费魔法」时，改为消耗两倍的 HP。',
        en: 'Usually paid in MP. Blood Price pays twice the base cost in HP.' }),
    { id: 'geometry.parameter', offset: 13, width: 1, kind: 'entity', entitySpace: 'ability.geometry.parameter',
      guardEntities: ['code.ability-record','code.game-data-queries','code.ability-geometry'],
      evidence: [{ nativeQuery: 0xa09, report: 'area-dispatch.json' }],
      locales: locales('作用范围大小','Effect area size','控制菱形波及几格，或宽射线延伸多远，具体取决于选用的范围形状。',
        'Select the diamond radius and center policy, or the limited wide-ray length, according to the shape.') },
    number('geometry.range', 12, 1, '射程格数', 'Range in tiles',
      ['code.ability-record','code.game-data-queries','code.ability-geometry'], { nativeQuery: 0xa08, report: 'geometry-cases.json' },
      { zh: '普通菱形选格从施放格计算，零按一格处理。武器和特殊形状有各自的射程规则。',
        en: 'Ordinary diamond selection counts from the caster tile and treats zero as one. Weapons and special shapes use separate rules.' }),
    number('geometry.height', 14, 1, '容许高差', 'Height difference limit',
      ['code.ability-record','code.game-data-queries','code.ability-geometry'], { nativeQuery: 0xa0a, report: 'geometry-cases.json' },
      { zh: '控制菱形内各格与中心格之间允许的高差。每级为 16 个内部高度单位。选中心格使用固定的高差限制。',
        en: 'Diamond effects compare each tile surface to the center with 16 internal height units per step. Diamond selection uses a fixed limit.' }),
    number('power.parameter', 6, 2, '威力参数', 'Power parameter', ['code.ability-record', 'code.game-data-queries'], { nativeQuery: 0xa04 }),
  ];
  entities.register({ id:'code.item-ability-menu', kind:'native-consumer',
    locales:locales('读取道具技能菜单与学习条件','Read item ability menu and learning rules',
      '检查库存显示、技能筛选及学习槽。','Checks stock display, ability filtering and learning slots.'),
    evidence:[{ report:'consumables.json', consumer:0x020b6da0 }],
    implementation:[code.abilities, code.abilityRows, code.learning,
      proof('Unit_TestAbilityRowInclusion', 0x20b671c, 404, 'c42df099ec9f6a37c91a423e3c384e018b49676232eebe0def37901b82ec7124'),
      proof('Unit_GetAbilityItemCount', 0x20b7728, 124, '167289e9a974e1fbdf1ef3f747cda740ffec99eb87b59e2d605121e02b7a4707'),
      proof('Unit_CheckAbilityItemAvailability', 0x20b76ac, 124, '0cb2028dd3e9b7d3259ff38ed82e306268fbb26772dde168d74f54ad65fbd8e2'),
      proof('Ability_GetInventoryItemId', 0x20b68b0, 116, '2fad81e7efa4d541b6d10929c96e57432e865b3e586c06a14815e26fa60a5709'),
    ] });
  for (const [id, bitOffset, zh, en, zhDetail, enDetail] of [
    ['menu.usesItemCount',6,'菜单显示道具数量','Show item stock in the menu',
      '菜单读取持有数或事件模板可用性。普通道具可跳过学习筛选。','Reads stock or event-template availability. Ordinary items can bypass the learning filter.'],
    ['menu.learnableItem',7,'道具技能按学习条件列出','Apply learning rules to item abilities',
      '道具技能经过学习筛选，库存为零时仍可生成菜单行。','Item abilities use the learning filter and can produce a menu row with zero stock.'],
  ]) abilityFields.push({ id, offset:34, width:1, kind:'boolean', bitOffset, bitLength:1,
    guardEntities:['code.item-ability-menu'], evidence:[{ report:'consumables.json', consumer:0x020b6da0 }],
    locales:locales(zh,en,zhDetail,enDetail) });
  abilityFields.push(menuRoutineField(entities, locales, proof, code));
  abilityFields.push(...valueFields(entities, locales, proof, code));
  abilityFields.push(...operationFields(entities, locales, proof, code));
  abilityFields.push(...reactionGateFields(entities, locales, proof, code));
  abilityFields.push(...aiAbilityFields(entities, locales, proof, code));
  abilityFields.push({id:'visual.secondaryWeaponOperation',offset:34,width:1,kind:'boolean',bitOffset:5,bitLength:1,
    guardEntities:['code.weapon-animation'],evidence:[{report:'weapon-animation.json',consumer:0x02062af4}],
    locales:locales('次手使用第二武器动作','Use alternate weapon action for the off hand',
      '次手表现使用按类别与高度差选择的动作时，改为第二武器动作。',
      'When presenting the off hand, replace the weapon-class and height selector with the alternate weapon action.')});
  abilityFields.push({id:'visual.allowWithoutTargetResult',offset:34,width:1,bitOffset:4,bitLength:1,kind:'boolean',
    guardEntities:['code.magic-resource','code.ability-record'],evidence:[{report:'visual-resources.json',consumer:0x0207c448}],
    locales:locales('无主要目标结果时允许动作特效','Allow action effects without primary target results',
      '实际技能记录的此位可通过动作特效检查。表现仍需对应的资源。',
      'This bit on the effective ability passes the action effects check. Playback still requires the relevant resource.')});
  abilityFields.push({ id: 'menu.equipmentRequirement', offset: 8, width: 2, kind: 'entity',
    entitySpace: 'ability.equipmentRequirement', guardEntities: ['code.equipment-check','code.ability-rows'],
    evidence: [{ consumer: 0x020b63c0 }], locales: locales('装备要求', 'Equipment requirement',
      '任一装备槽满足要求即可通过此项检查。', 'Any equipped slot may satisfy the requirement.') });
  abilityFields.push({
    id: 'menu.ignoresSilence', kind: 'boolean', offset: 0x21, width: 1, bitOffset: 1, bitLength: 1,
    guardEntities: ['code.ability-rows', 'code.ability-menu', 'code.usable-rows'],
    evidence: [{ rowBuilderRead: 0x020b6e94, menuTest: 0x020be044 }],
    locales: locales('沉默时保留技能选项', 'Allow selection while silenced',
      '角色处于沉默时仍可选择这招。装备、费用及其他施放条件照常检查。',
      'Silenced units can still choose this ability. Equipment, cost and other casting requirements still apply.'),
  });
  for (let slot = 0; slot < 4; slot++) abilityFields.push({ id: `effects.${slot}.targetRule`,
    offset: 16 + slot * 4, width: 1, kind: 'entity', entitySpace: 'ability.eligibility',
    guardEntities: ['target.end-effect-list'],
    evidence: [{ consumer: 'Battle_CalculateAbilityEffectResults', firstSlotRead: 0x02070d74 }],
    locales: locales(`效果 ${slot + 1} 目标规则`, `Effect ${slot + 1} target rule`,
      '选择具有已验证实现的目标资格实体；结束项会停止后续槽。',
      'Choose a target eligibility entity with a verified implementation; an end entry stops subsequent slots.') });
  for (let slot = 0; slot < 4; slot++) {
    abilityFields.push({ id: `effects.${slot}.hitRule`, offset: 18 + 4 * slot, width: 1, kind: 'entity',
      entitySpace: 'ability.hit', guardEntities: ['hit.skip-script'], evidence: [{ consumer: 0x02071114 }],
      locales: locales(`效果槽 ${slot+1} 的命中规则`, `Hit rule for effect slot ${slot+1}`,
        '产生本槽的判定阈值。资格检查、后续覆盖和效果结算分别执行。',
        'Produces this slot’s threshold. Eligibility, later overrides and effect resolution run separately.') });
  }
  const learningEvidence = { report: 'ability-learning-coverage.csv', resolver: 0x020bbb00, mastery: 0x020bae78 };
  for (const [group, members] of [[0, []], ...learningGroups]) {
    const en = members.slice(0, 2).map(member => member[1]).join(' / ');
    const zh = members.slice(0, 2).map(member => member[2]).join('／');
    entities.register({ id: `learning-group.retail-${group}`, kind: 'learning-group',
      storage: { space: 'learning.group', value: group },
      locales: locales(group ? `原版单位组（${zh}）` : '空学习槽', group ? `Retail unit group (${en})` : 'Empty learning slot',
        group ? '按学习者的单位组匹配。同组的原版职业列在字段证据中。' : '跳过此槽。',
        group ? 'Match the learner’s unit group. Evidence lists the retail member jobs.' : 'Skip this slot.'),
      evidence: [{ ...learningEvidence, retailJobIds: members.map(member => member[0]) }],
      implementation: [code.abilities, code.learning, code.learned, code.types] });
  }
  for (let index = 0; index < 200; index++) {
    const offset = (0x52 + index).toString(16);
    entities.register({ id: `learning-slot.unit-${index}`, kind: 'learning-slot',
      storage: { space: 'learning.progress', value: index },
      locales: locales(`单位学习进度槽 ${index}`, `Unit learning progress slot ${index}`,
        `单位记录 +0x${offset} 的最高位表示已习得。引用同一槽的技能共用该位。`,
        `The high bit at unit +0x${offset} records mastery. Skills referencing the same slot share that bit.`),
      evidence: [learningEvidence], implementation: [code.learned, code.learning] });
  }
  for (const slot of entities.enumerate('learning-slot')) {
    entities.register({ ...slot, id: slot.id.replace('learning-slot.', 'support-slot.'),
      kind: 'support-progress-slot', storage: { space: 'learning.supportProgress', value: slot.storage.value } });
  }
  entities.register({ id: 'support-slot.hidden', kind: 'support-progress-slot',
    storage: { space: 'learning.supportProgress', value: 255 },
    locales: locales('跳过菜单行', 'Skip menu row', '反应和被动菜单跳过此行。直接查询习得状态时读取槽 199。',
      'Reaction and passive menus omit this row. A direct mastery query reads slot 199.'),
    evidence: [{ report: 'support-learning.json', reactionCheck: 0x020b6990, passiveCheck: 0x020b6aa4 }],
    implementation: [code.learned, code.learning, code.reactionRows, code.passiveRows] });
  for (const [id, tableId, recordCount, binding, first] of [
    ['reactionAbilities', 6, 29, 'reaction', 822], ['passiveAbilities', 7, 40, 'passive', 851],
  ]) {
    const guards = [`code.${binding}`, 'code.learning'];
    const evidence = { report: 'support-learning.json', resolver: 0x020bbb00 };
    schemas.register({ id, recordEntity: {space:'ability.identity', first}, tableId, stride: 4, recordCount, fields: [
      number('learning.apLimit', 0, 1, '学习 AP 上限', 'Learning AP limit', guards, evidence),
      { id: 'learning.progress', offset: 1, width: 1, kind: 'entity', entitySpace: 'learning.supportProgress',
        guardEntities: [...guards, 'code.mastery', `code.${binding}-rows`], evidence: [evidence],
        locales: locales('学习进度槽', 'Learning progress slot', '选择单位进度槽或菜单跳过值。',
          'Select a unit progress slot or the menu omission value.') },
    ] });
  }
  for (let slot = 0; slot < 6; slot++) {
    for (const [field, space, delta, zh, en] of [
      ['group', 'learning.group', 0, '学习者单位组', 'Learner unit group'],
      ['progress', 'learning.progress', 1, '学习进度槽', 'Learning progress slot'],
    ]) abilityFields.push({ id: `learning.${slot}.${field}`, offset: 36 + slot * 2 + delta,
      width: 1, kind: 'entity', entitySpace: space, guardEntities: ['code.ability-record','code.learning','code.mastery'],
      evidence: [learningEvidence], locales: locales(`学习槽 ${slot+1} · ${zh}`, `Learning slot ${slot+1}: ${en}`,
        '按记录顺序比较学习者的单位组，并读取匹配槽。', 'Compare the learner’s group in record order and read the matching slot.') });
  }
  schemas.register({ id: 'abilities', recordEntity: {space:'ability.identity', first:0}, tableId: 4, stride: 52, recordCount: 822, fields: abilityFields });
  const itemFields = [
    { id:'element',offset:4,width:1,kind:'entity',entitySpace:'combat.element',
      guardEntities:['code.element-calculation'],evidence:[{report:'element-cases.json',nativeQuery:0x902}],
      locales:locales('装备元素','Equipment element','供物品说明、武器攻击与装备抗性检查读取。','Used for item help, weapon attacks and equipment affinity checks.') },
    { id: 'category', offset: 0, width: 2, kind: 'entity', entitySpace: 'equipment.type',
      guardEntities: ['code.item-record','code.item-help'], evidence: [{ messageBase: 18018 }],
      locales: locales('装备类别','Equipment category','决定类别名称及精确类别匹配。','Determines the category label and exact category checks.') },
    number('price.buy', 0x0e, 2, '购买基础价', 'Base buy price', ['code.item-record', 'code.game-data-queries'], { nativeQuery: 0x90a }),
    number('price.sell', 0x10, 2, '出售基础价', 'Base sell price', ['code.item-record', 'code.game-data-queries'], { nativeQuery: 0x90b }),
  ];
  for (const [key, zh, en, offset, query] of [
    ['attack', '攻击', 'Attack', 0x13, 0x90d], ['defense', '防御', 'Defense', 0x14, 0x90e],
    ['magick', '魔力', 'Magick', 0x15, 0x90f], ['resistance', '魔防', 'Resistance', 0x16, 0x910],
    ['speed', '速度', 'Speed', 0x17, 0x911], ['evasion', '回避', 'Evasion', 0x18, 0x912],
    ['move', '移动', 'Move', 0x19, 0x913], ['jump', '跳跃', 'Jump', 0x1a, 0x914],
  ]) itemFields.push(number(`bonus.${key}`, offset, 1, `${zh} 装备参数`, `${en} equipment parameter`,
    ['code.item-record', 'code.game-data-queries'], { nativeQuery: query }));
  itemFields.push(registerItemEffects(entities,locales,code,proof,elementImplementation));
  itemFields.push(...equipmentProperties(entities,locales,code));
  itemFields.push(...registerItemLearning(entities, schemas, locales, code));
  schemas.register({ id: 'equipment', recordEntity: {space:'inventory.item', first:0}, tableId: 16, stride: 40, recordCount: 412, fields: itemFields });
  return { entities, schemas, extensions: [], coverage: Object.freeze({ status: 'partial-audited-definitions',
    numericFields: schemas.enumerate().reduce((count, schema) => count + schema.fields.filter(f => f.kind === 'number').length, 0), targetRuleEntities: entities.enumerate('target-rule').length,
    remaining: ['complete entity catalogue', 'remaining system tables and fields', 'text editing and repacking'] }) };
}
