export function registerRandomAilments(entities, locales, proof, code) {
  const common = [code.abilities,code.effects,code.queries,
    proof('BattleCalc_DispatchNative',0x2070224,596,'c3105864e1d5efad1caf0f0bbf785005f4ab2ffeec29d76d7dc0469b6eeed198'),
    proof('Battle_NextRandomU16',0x206f264,84,'f6bdd4c05bd665f1dad8fd0e889cebf608b55220d7069d5e6314c0690ddf03a0'),
    proof('Unit_TestFlagSafe',0x20b5980,40,'83e71cb23df774b261b4e7bfea7af5c5692e2b8197cf69ff6df73f1649511fbe'),
    proof('ItemData_GetRecord',0x20cb3bc,68,'a9a6d86dfdbbfca9bf4c4a92bb9c7d942f8b204a69fa7c40b624ba36e3319c71'),
    proof('SaveData_SetFlag',0x20d0c20,48,'1fd55af0f947536eee18810c5378dc544a87ea7558934636e4bb95c890a27615'),
    proof('BitArray_Set',0x208a6a4,72,'76a8c9d804f70356c92e57a6c168d102a360cb09c475db16482944e2cf95f489'),
  ];
  const cleanupHashes = new Map([
    [88,'4b47dfafc6e80dad42569d27d43e9db2074ee7c4047d8c624794cea35d8c2afa'],
    [68,'16111872f9ad92d0dd61998aeb3150e556a5542fb475cb6c85f8339f00e6ce73'],
    [1,'432b1cb7610e29c962ad8a5edda813e06c43a1bee0857904642326500e7d2496'],
    [55,'fb435b92b2a598a1864308dba92e21be87a6bba7360c2bfb37a560268d0ddbb9'],
    [65,'10ebea0b15e958ce0aabf53cd9554167b661945aec93f0d0f1490e84236f4d25'],
    [67,'9f4977b75f94a9a4fbde1a2b6bbef95d001ba9893c07590c8fd07ade653a4759'],
    [69,'6b8063544daa0fbeb34892c2987973ecaf5569fb0ea8863d152f62309e5bbb6c'],
    [74,'31a87f3a4f26a78c31c24ebe1fe1a49ccfca3ba0cd58ce0f850d691e443cdae7'],
    [76,'fa0075cfc78283ad5313942086323761a71bb8fa621f9492dc7031ce89171cb3'],
    [77,'f88de8c2ddcdfa6ff4f406e3eb783b6de66dbf92a1313d9c53a1579785034630'],
    [80,'87ddd27ecf0610c6d29e607fd739a56866f70eff01729730b1482a893649d12b'],
    [82,'4b47dfafc6e80dad42569d27d43e9db2074ee7c4047d8c624794cea35d8c2afa'],
    [86,'4ffca0408c6b79ff9dc47ff9f88aa2ecbeb09ad583b7e97f2eb157db1f0803aa'],
    [87,'4ffca0408c6b79ff9dc47ff9f88aa2ecbeb09ad583b7e97f2eb157db1f0803aa'],
  ]);
  const definitions = [
    [88,'grand-cross','十字凶星的随机异常','Grand Cross random ailment',
      '随机选择石化、禁止移动或睡眠。所选异常被抵抗时，结束本次操作。',
      'Roll petrification, immobilization, or sleep. Resistance to the selected ailment ends the operation.',
      [88,65,76,68],'b3e446c398806706bf2aebce8845f7250b8f684abb1f9d7487084fa3ee4b5a2d'],
    [82,'vitals-shot','要害狙击的五种结果','Vitals Shot outcomes',
      '随机施加禁止移动、禁止行动、致盲、狂暴，或使目标仅余 1 HP。每种结果分别检查抗性。',
      'Roll immobilize, disable, blind, berserk, or reduce the target to 1 HP. Check resistance for the rolled outcome.',
      [82,76,77,69,55,1],'99a45d0d41c1c7ffe36263855f7d6116de72e1e6749e2a7511f968e19ab63f11'],
    [86,'acid-ailment','溶解液的随机异常','Acid random ailment',
      '从缓速、石化、禁止移动、禁止行动和停止中抽取一种，按所选结果检查抗性。',
      'Roll slow, petrify, immobilize, disable, or stop. Check resistance for the rolled ailment.',
      [86,74,65,76,77,80],'72e4eab1113ce10a4f1a7371a2fe754a66631e69715e61dc5a4e8c0ca97aef98'],
    [87,'rage-ailment','愤怒的一击的随机异常','Smite of Rage random ailment',
      '从狂暴、混乱和禁止移动中抽取一种，按所选结果检查抗性。',
      'Roll berserk, confuse, or immobilize. Check resistance for the rolled ailment.',
      [87,55,67,76],'ea5fd024552cf89cf0751211f4f6e6fec6c911f76adec7ddd704b95e3010cf57'],
  ];
  for (const [value,key,zh,en,detailZh,detailEn,rows,sha256] of definitions) {
    const cleanup = rows.map(row => ({kind:'system-table-range',namespace:'system.status-removals',
      tableId:20,offset:20*row,size:20,sha256:cleanupHashes.get(row)}));
    entities.register({id:'effect-operation.'+key,kind:'effect-operation',
      storage:{space:'ability.effectOperation',value},locales:locales(zh,en,detailZh,detailEn),
      evidence:[{report:'random-ailments.json',consumer:code.queries.ramAddress}],
      implementation:[...common,...cleanup,{kind:'script-entry',namespace:'battlecalc.effect',
        resourcePath:'battle/calc/e_calc.sbn',functionId:value,sha256}]});
  }
}
