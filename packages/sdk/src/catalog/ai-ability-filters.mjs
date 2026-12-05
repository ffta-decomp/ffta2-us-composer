export function aiAbilityFields(entities, locales, proof, code) {
  const readers = {
    list: proof('Battle_BuildFilteredAiAbilityList', 0x20c3f30, 480, '65c982c55c4686ce192ada2e56f205a4730509b9f2bf6e4365d1c2583b4f80e5'),
    distant: proof('Battle_MarkDistantRedundantAiAbilities', 0x20c3300, 596, 'b221469f9d26e08ba7bbad6e11a7e0a7b5b4fcd84130e54d570c383e1b6418ab'),
    target: proof('Battle_IsAiAbilityTargetRecordAllowed', 0x20c0df0, 168, '98295f82fad99ae5da264f2f4b2cc187722df0fe4b0decaf4e7c1953f66fba82'),
    reclassify: proof('Battle_ReclassifyAiFilterModeOneCandidateOutcome', 0x20c6660, 120, '0b638317948d52e24d0fc30fe54e4f52c128db408c7759058cff3c34754deb17'),
    one: proof('Ability_PassesAiFilterModeOne', 0x2046f3c, 32, 'd6eb706ea2727ac2cdb366376d464f46e1903c7091a2f77ab4ce4495adaf529a'),
    three: proof('Ability_PassesAiFilterModeThree', 0x2046f1c, 32, '2a13d5c07ad7e319f506320eb3a51aac7ea9b3fa56fd6f277afb2262f29e2047'),
    four: proof('Ability_PassesAiFilterModeFour', 0x2046efc, 32, 'b975c4b415cbaf4398fbc94eb7b74b231435fedac5302403c56c7218dd0b813c'),
  };
  const modes = [
    [1, '按模式 1 筛选，空白预测结果可被排除，并参与候选结果重分类。',
      'Passes mode 1. An unclassified prediction can be rejected. Also participates in candidate reclassification.',
      [readers.one, readers.target, readers.reclassify, code.effects]],
    [3, '按模式 3 或模式 5 筛选，可参与基于第一参考单位的距离检查。',
      'Passes modes 3 and 5. Can enter the range check using the first reference unit.', [readers.three]],
    [4, '按模式 4 或模式 5 筛选，可参与基于第二参考单位的距离检查。',
      'Passes modes 4 and 5. Can enter the range check using the second reference unit.', [readers.four, readers.target]],
  ];
  return modes.map(([mode, zh, en, consumers], bitOffset) => {
    const labels = locales('AI 候选技能筛选 · 模式 ' + mode, 'AI ability filter · mode ' + mode, zh, en);
    const guard = 'code.ai-filter-mode-' + mode;
    const evidence = [{ report:'ai-ability-filters.json', consumer:consumers[0].ramAddress }];
    entities.register({ id:guard, kind:'native-consumer', implementation:[
      code.abilities, readers.list, readers.distant, ...consumers
    ], locales:labels, evidence });
    return { id:'ai.filterMode' + mode, offset:35, width:1, bitOffset, bitLength:1,
      kind:'boolean', guardEntities:[guard], locales:labels, evidence };
  });
}
