// Each selector returns a magnitude for the operation stored in the same slot.
const definitions = [
  [10,'thrown-weapon-power','按投掷武器与施放者攻击取值','Thrown weapon power',
    '施放者攻击乘以所选物品的攻击力，再除以 200。基础值最低 1、最高 999，结算时计算波动。',
    'Multiply caster attack by the selected item’s attack and divide by 200. Bound base power to 1–999 and apply variance on resolution.',
    '7df6fa7abc9afdbe995af9366eea63f4d1a47ec4d049ca0e7400ec4a74e7ddc3'],
  [57,'rust-hp-fraction','按目标当前 HP 抽取锈铁块威力','Roll rust damage from current target HP',
    '预测为当前 HP 的二十分之一，向下取整且至少为 1。结算在 1 至该值之间抽取。',
    'Preview one twentieth of current HP, rounded down with a minimum of 1. Resolution draws from 1 through that value.',
    'a6f94df0562ac3fb8cdc58947c51c892dabf31fcce9b5c03e9589e3eae0837f2'],
  [59,'stored-dark-matter','按存档计数生成暗物质威力','Dark Matter power from a save counter',
    '缓存为空时，存档字节 401 乘四，限制到 1 至 999 后写入缓存。随后沿用缓存值。',
    'If uncached, multiply save byte 401 by four, clamp to 1–999 and store the result. Reuse a nonzero cached value.',
    '6a26f921f4c47fac49cc399f0944ad92a1e6c5aa522702f6c0c52553fe6e9432'],
  [71,'leave-resource-remainder','扣减至随机 HP 或 MP 余量','Subtract down to a random HP or MP remainder',
    '扣减 HP 操作用当前 HP，其余操作用当前 MP。预测保留 5，结算保留 1 至 9 的抽取值；当前资源不足时扣减量为零。',
    'Use HP for HP subtraction and MP otherwise. Leave 5 in preview or draw a remainder from 1–9 during resolution. Subtract zero if already below that amount.',
    'd8fde337f212a089dc64c396aafd401b9ada401e717ea651eff0683c7c2a1517'],
  [21,'raw-power','技能表威力','Raw ability power','直接返回技能记录的无符号威力。','Return the unsigned power stored in the ability record.','ae34b5ee417f49ffb95fec51f573493d2b516ac83b7c94f7ab6f0d0925e3e354'],
  [23,'target-max-hp','目标最大 HP','Target maximum HP','返回目标最大 HP。操作为扣减 HP 且目标处于完美防御时返回 0。','Return the target’s maximum HP, or zero for HP subtraction against a target with Bulwark.','21d6847053efc15e4bc01759f2e3111a51c0187d291a1a77d2dff78a1c6fa434'],
  [24,'target-max-mp','目标最大 MP','Target maximum MP','返回目标最大 MP。操作为扣减 MP 且目标处于完美防御时返回 0。','Return the target’s maximum MP, or zero for MP subtraction against a target with Bulwark.','d8a2ee24bfc8e37a4d2216ea650835abc666e75d607f77141705ea81c5c7762b'],
  [25,'half-target-hp','目标当前 HP 的一半','Half target current HP','向下取整。','Round down.','30670b815dede11911a4228a3beff41895a1bd0e1a8bb01627f331225001d073'],
  [26,'quarter-target-hp','目标当前 HP 的四分之一','Quarter of target current HP','向下取整。','Round down.','aefbe954ad1bcd6d68654023ca4217158fd23cf06499829e92da86012f5f4ab8'],
  [27,'three-quarters-target-hp','目标当前 HP 的四分之三','Three quarters of target current HP','先乘三再除四。','Multiply by three before dividing by four.','ecf6624b2dfc1f4fa44c7c2c070565fbcfe877fd38e990e0ba9229c202171e46'],
  [28,'random-target-hp','按目标当前 HP 随机取值','Random share of target current HP','预览取一半，结算从四分之一至四分之三之间抽取，上界不含。最低为 1。','Preview uses half. Resolution draws from the truncated quarter to below the truncated three-quarter bound. Minimum 1.','e32228b7bfec08f6bef942a574364b4c82fcab6d5f81f64247e74c8141773e4c'],
  [29,'cached-caster-hp','暂存的施放者当前 HP','Cached caster current HP','缓存为零时读取施放者当前 HP 并保存，后续调用沿用非零缓存。','Read and store caster HP when the VM cache is zero. Later calls reuse a nonzero cached value.','0139e14263ba3706aad1dee80c6ccf6ac9041ca3283becd87dd88772bed7a429'],
  [30,'caster-current-hp','施放者当前 HP','Caster current HP','逐次读取施放者当前 HP。','Read current caster HP on each call.','7f6e20aa5c4a03771610104f739b6a9fe233661a50cc625b6d4868f88ed7adef'],
  [31,'tenth-caster-max-hp','施放者最大 HP 的十分之一','One tenth of caster maximum HP','向下取整。','Round down.','aa430bad487576e0be1e00ef92ada3f5c751abcc7cebbd051897b81e7112b3c0'],
  [32,'fifth-caster-max-hp','施放者最大 HP 的五分之一','One fifth of caster maximum HP','先乘二再除十。','Multiply by two before dividing by ten.','9bdc1fcdecbea7d66338d7b9235c06b06937de0e08c43af5298d631e6316f8c9'],
  [33,'target-hp-minus-tenth','目标当前 HP 减去十分之一','Target current HP less one tenth','仅减去向下取整的十分之一。','Subtract one tenth rounded down.','dfc381b15f6cdaac9100efa6f93ffdacfa9188c908a17477806ae0d4dce2eae5'],
  [41,'caster-missing-hp','施放者已损失 HP','Caster missing HP','施放者满血时仍返回 1。','Return at least 1, including at full HP.','e15105b8646eacab0d49803b78eb3f9620fd9e9d31e185d52bf437025e56b872'],
  [42,'capped-target-missing-hp','目标已损失 HP，至多为施放者当前 HP 的一半','Target missing HP capped at half caster HP','按目标缺口与施放者当前 HP 的一半取小值。','Take the lesser of the target deficit and half current caster HP.','a9adc0b9f7e2e71dbe6767fc381f59c7d120b2933c5de8e30fc75cef79952081'],
  [46,'target-hp-minus-one','目标当前 HP 减一','Target current HP minus one','目标 HP 为 1 时返回 1，为 0 时返回 −1。','At 1 HP return 1. At 0 HP return −1.','4aa48e8111183f30489ae72581c535f9cdcd9b297876ece3775e7e3a2d4c02e6'],
  [48,'fixed-999','固定效果值 999','Fixed magnitude 999','通常返回 999。操作为扣减 HP 且目标处于完美防御时返回 0。','Return 999, or zero for HP subtraction against a target with Bulwark.','2bc5a2731060190be1e335ff176362cf7b3ce3aa2f00150a0f96cce383bafecf'],
  [49,'first-slot-value','沿用效果槽一的结算值','Reuse the first effect slot’s value','读取首条槽一记录的有符号数值。扣减 HP 时，目标的完美防御 会将正值清零。','Read the signed value of the first matching result. For HP subtraction, Bulwark suppresses positive values.','73671cf84538105e60b69b67b4c9169d302b349eea7dbe79bd104a9a33172809'],
  [50,'second-slot-value','沿用效果槽二的结算值','Reuse the second effect slot’s value','返回首条槽二记录的有符号数值。找不到时返回零。','Return the signed value of the first matching result, or zero if absent.','c650d73edbc884b3671cf62c8077eb4c73c023be28509eedbadc21c24a895665'],
  [51,'quarter-first-slot-magnitude','取效果槽一结算量的四分之一','Quarter of the first effect slot’s magnitude','先取绝对量的四分之一。只有烈炎击（技能 95）再按火抗调整，目标的完美防御 只会清除正值。','Take one quarter of the absolute value. Only Back Draft (ability 95) applies fire affinity. Bulwark suppresses positive results.','694390b3282d82ac4aaed4a645362bbca2aa3be2b438367f9547df1b17cc34bb'],
  [54,'hp-slot-difference','目标当前 HP 减去战斗槽记录值','Target HP minus battle slot value','减去目标战斗槽保存的 HP 参考值，允许负数。','Subtract the HP reference in the target battle slot, allowing signed results.','d90950f375f0d16786dbe20a6a432d73176d729452ceb65e864af66f2c1c4b59'],
  [55,'mp-slot-difference','目标当前 MP 减去战斗槽记录值','Target MP minus battle slot value','减去目标战斗槽保存的 MP 参考值，允许负数。','Subtract the MP reference in the target battle slot, allowing signed results.','b2cd7f292544553b0d2123c58c86aa43aefedfbb52302e3ca35ad57af297d1e7'],
];

export function registerResourceValues(entities, locales, proof, code, dispatch) {
  const unit = proof('Unit_GetProperty',0x020b4e18,584,'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652');
  const flag = proof('Unit_TestFlagSafe',0x020b5980,40,'83e71cb23df774b261b4e7bfea7af5c5692e2b8197cf69ff6df73f1649511fbe');
  const state = proof('BattleCalc_DispatchNative',0x02070224,596,'c3105864e1d5efad1caf0f0bbf785005f4ab2ffeec29d76d7dc0469b6eeed198');
  const slot = [
    proof('Unit_GetBattleSlotProperty',0x020b5424,48,'e25d390c189ac0f1af93c187b22d97ef52d86996482e06a638bcdea5f4151cf2'),
    proof('BattleSlot_GetProperty',0x020b5278,428,'4673bffc525e94ce45ed935b85a44ea749ef3abc9f4f739e5235fe4f956ce3dd')];
  for (const [value,key,zh,en,zhDetail,enDetail,sha256] of definitions) {
    const guarded = ![21,42,50].includes(value);
    const conditional = [23,24,48,49,51].includes(value);
    const implementation = value === 50 ? [...dispatch] : [...dispatch,code.queries];
    if (value !== 21 && value !== 50) implementation.push(unit);
    if (guarded) implementation.push(flag);
    if (conditional || [10,28,50,57,71].includes(value)) implementation.push(state);
    if ([10,28,57,71].includes(value)) implementation.push(proof('Battle_NextRandomU16',0x0206f264,84,'f6bdd4c05bd665f1dad8fd0e889cebf608b55220d7069d5e6314c0690ddf03a0'));
    if (value === 10) implementation.push(code.items);
    if (value === 59) implementation.push(proof('SaveData_GetByteVariable',0x020d0c50,40,'72e93043092adc92892ff260310ac955068c0028ac228f4fbc9e238ea56ce4f0'));
    if (value === 51) implementation.push(code.items,code.types,
      proof('ScriptBuiltin_DispatchUnitDataQueries',0x020cbc98,4504,'3089bc04814684058f3fd61190009c8af950df9b021e5f7a4614f5635efcc79b'),
      proof('Unit_GetDataProperty',0x020b6140,120,'3790bd1aee14110b1b0e3402ac8a5a40ab17489d82417715425c5cec0e25c7ff'),
      proof('UnitData_GetProperty',0x020b59a8,1944,'bf3f725d824400e1021a4b5a200e6ccbd64f318170d5cb7750c2c94167a2799c'));
    if (value === 54 || value === 55) implementation.push(...slot);
    implementation.push({kind:'script-entry',namespace:'battlecalc.value',resourcePath:'battle/calc/v_calc.sbn',functionId:value,sha256});
    entities.register({id:'effect-value.'+key,kind:'effect-value',storage:{space:'ability.effectValue',value},implementation,
      locales:locales(zh,en,zhDetail+(guarded && !conditional?' 目标处于完美防御时返回零。':''),
        enDetail+(guarded && !conditional?' Returns zero when the target has Bulwark.':'')),
      evidence:[{report:[10,57,59,71].includes(value) ? 'item-damage-values.json' : [49,50,51].includes(value) ? 'prior-effect-values.json' : 'resource-values.json',consumer:code.effects.ramAddress}]});
  }
}
