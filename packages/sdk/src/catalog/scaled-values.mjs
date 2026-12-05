import { registerSpecialValues } from './special-values.mjs';

const definitions = [
  [1,'standard-power','常规攻防结算','Standard attack and defense calculation',
    '操作为回复 HP 时忽略防具贡献。灼热日珥与生态之书另有专用分支。',
    'HP restoration ignores the armor contribution. Prominence and Natural Selection have special branches.',
    '08de7d368f9443a4f7f998449f02894b101ec3ca627754cee256bc1e535fb8cd'],
  [2,'double-power','攻防结果 ×2','Double calculated power','乘二后限制在 −999 至 999。','Double the signed result and clamp to −999 through 999.',
    '695f5dca12839dd14464a1a97bd7bd8ebfd3961a6dbc5e296cbc9ce871eeec9b'],
  [3,'triple-power','攻防结果 ×3','Triple calculated power','乘三后限制在 −999 至 999。','Triple the signed result and clamp to −999 through 999.',
    '3373dda2cc9b31f7e817b8851f4b20f6c4007fdb40738bf7b775bf2165733f1f'],
  [4,'half-power','攻防结果 ÷2','Half calculated power','除以二，向零取整。','Divide the signed result by two, truncating toward zero.',
    '7744c68660d5e740ebb6289232607c5b73f5ecf6d86c088f0e3c546f8c22edbe'],
  [5,'quarter-power','攻防结果 ÷4','Quarter calculated power','除以四，向零取整。','Divide the signed result by four, truncating toward zero.',
    '111288ae46f58c77de0e4633dc7b87f931c4800ef943f04ffdc7d610319c2ac6'],
  [6,'resource-limited-power','按目标现有 HP 或 MP 封顶','Power capped by target HP or MP',
    '负值归零，结算波动后限于目标现有资源。扣减 HP 取 HP，其余操作取 MP。技能 423 改用施放者已损失 HP 的四分之一并缓存。',
    'Floor at zero, apply resolution variance, then cap by current HP for HP subtraction or current MP otherwise. Ability 423 caches a quarter of the caster’s missing HP.',
    'af6bbdd5041dd8b76c9912e0596fe041dc8990cff8ab808fe92bdc5bbcca91df'],
  [7,'omit-armor-power','忽略目标防具的攻防结算','Calculate power without target armor',
    '将目标装备的物防或魔防贡献置零，目标本体的防御属性仍参与计算。',
    'Zero the target equipment contribution to defense or resistance. The target’s own stat still applies.',
    'c83d9d8e8d5a9a9b2ed616a507d1728984514463384736ca1dc3349f32719a42'],
  [15,'missing-hp-affinity','按施放者已损失 HP 与目标抗性结算','Caster missing HP adjusted by target affinity',
    '生命破坏通常按暗属性计算。存档变量 369 为 35 时，非敌非客军施放者改用无属性。扣减 HP 时目标标志 34 会清除正值。',
    'Lifebreak normally uses dark affinity. At save variable 369 equal to 35, a non-enemy, non-guest caster uses no element. Target flag 34 suppresses positive HP subtraction.',
    '86f7ed3e633834c312308bb0320900fd7373d996d21ff60165dd2ccc4ee549da'],
  [17,'half-power-by-eligible-units','按符合女性限定装备条件的人数放大半威力','Half power scaled by eligible unit count',
    '扫描战斗槽，最多计入 12 人。半威力先结算波动，再乘以人数加一。目标标志 34 使结果归零。',
    'Count up to 12 eligible battle units. Apply resolution variance to half power before multiplying by one plus the count. Target flag 34 clears the result.',
    '35efa30e8db9467c34b79072508aa9b1963351e61cda6c93c104b22d62faed14'],
  [19,'signed-power-hp-guard','保留吸收负值的攻防结算','Signed combat power with an HP guard',
    '扣减 HP 时，目标标志 34 会清除正值。结果限制在 −999 至 999。',
    'For HP subtraction, target flag 34 clears positive values. Clamp the signed result to −999 through 999.',
    '2857eb30155ea519170dff6062af5d3d8fd1a30f71555724af2386ea9eba2030'],
  [96,'item-power','按技能威力取值，可受药的知识加倍','Use ability power with Item Lore bonus',
    '药的知识使威力翻倍，上限 999。目标标志 34 会阻止正值 HP／MP 扣减。原值为零时也检查此标志。',
    'Item Lore doubles power, capped at 999. Target flag 34 suppresses positive HP or MP subtraction and controls the zero-power minimum.',
    '0ff0a71258dbaf452b2571e147a71e5763804401cea112c4b8e8d08be638b26c'],
];

export function registerScaledValues(entities, locales, proof, code, dispatch) {
  const common = [...dispatch,code.queries,
    proof('BattleCalc_DispatchNative',0x02070224,596,'c3105864e1d5efad1caf0f0bbf785005f4ab2ffeec29d76d7dc0469b6eeed198'),
    proof('Unit_GetProperty',0x020b4e18,584,'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652'),
    proof('Unit_TestFlagSafe',0x020b5980,40,'83e71cb23df774b261b4e7bfea7af5c5692e2b8197cf69ff6df73f1649511fbe')];
  const combat = [code.items,code.types,
    proof('ScriptBuiltin_DispatchUnitDataQueries',0x020cbc98,4504,'3089bc04814684058f3fd61190009c8af950df9b021e5f7a4614f5635efcc79b'),
    proof('Unit_GetNthWeapon',0x0205ea6c,128,'5f3fb8c030f329b69d06228f220f60adc79dff02478a68b712326b97fb862ce3'),
    proof('Unit_GetDataProperty',0x020b6140,120,'3790bd1aee14110b1b0e3402ac8a5a40ab17489d82417715425c5cec0e25c7ff'),
    proof('Battle_NextRandomU16',0x0206f264,84,'f6bdd4c05bd665f1dad8fd0e889cebf608b55220d7069d5e6314c0690ddf03a0')];
  registerSpecialValues(entities,locales,proof,code,dispatch,[...common,...combat]);
  const countedUnits = [
    proof('UnitList_CollectUnits',0x20bb9e0,288,'4e7491828f19a03d68e8ba10c761bc74cd7278da0f17cb2d553c0706d3de523f'),
    proof('Battle_CollectUnitsByPredicate',0x20bb3e4,252,'c712255a415256e453ed486ad892daecf50a1abb13e41594f8763400d6679a1a'),
    proof('UnitList_IsItemClassPermissionOverrideUnitEligible',0x20bb32c,184,'49ec2b2364ca94e619d77854b6023d791190a22f09601a492d7df3fa5bedcfc0'),
    proof('Unit_HasItemClassPermissionOverride',0x20b51d4,128,'bda84b811e2738dcfff52e5b406a4a34f24167e9c8a5a833540efcda8b8983b4'),
    proof('UnitData_GetProperty',0x20b59a8,1944,'bf3f725d824400e1021a4b5a200e6ccbd64f318170d5cb7750c2c94167a2799c'),
    proof('UnitTemplate_GetData',0x20caff0,60,'19856f84bd8dc515b825963b01ca522ab4e1da21555a40c4ce79267524823650'),
    proof('BattleSlot_GetProperty',0x20b5278,428,'4673bffc525e94ce45ed935b85a44ea749ef3abc9f4f739e5235fe4f956ce3dd'),
    proof('BattleSlot_GetArray',0x20bca94,16,'f41e762a0aa97dbfbe9968817a8947796dbf8b2bbb56951635abc07c8dc6925d'),
    proof('SaveData_GetSecondaryBlock',0x208333c,12,'d48677ea72f42fc0e99e86fbf06961b6d88b3fef4b6fb384aba311937f67e2a3')
  ];
  for (const [value,key,zh,en,zhDetail,enDetail,sha256] of definitions) {
    const varies = ![6,17,96].includes(value);
    const report = value === 15 ? 'missing-hp-affinity.json' : value === 17 ? 'job-count-value.json'
      : [6,19].includes(value) ? 'resource-capped-power.json' : 'scaled-values.json';
    entities.register({id:'effect-value.'+key,kind:'effect-value',storage:{space:'ability.effectValue',value},
      locales:locales(zh,en,zhDetail+(varies?' 实际结算再计算波动。':''),
        enDetail+(varies?' Resolution then applies variation.':'')),
      evidence:[{report,consumer:code.effects.ramAddress}],
      implementation:[...common,...(value !== 96 ? combat : []),...(value === 17 ? countedUnits : []),
        ...(value === 15 ? [proof('SaveData_GetByteVariable',0x020d0c50,40,'72e93043092adc92892ff260310ac955068c0028ac228f4fbc9e238ea56ce4f0')] : []),
        {kind:'script-entry',namespace:'battlecalc.value',
        resourcePath:'battle/calc/v_calc.sbn',functionId:value,sha256}]});
  }
}
