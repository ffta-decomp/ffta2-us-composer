export function coverField(entities, locales, proof, code) {
  const report = 'cover-relation.json';
  const position = [
    proof('Battle_ApplyTemporaryUnitPositionOverrides',0x2082f30,588,'6109b5a28edaab0257afb00452db8510e579fe418d68b1351102c0608f068cb7'),
    proof('Battle_RestoreTemporaryUnitPositions',0x20831d8,92,'fd1b7535598300b75eb7398673bb97a85565598e331d5f7940b795ee8d41c1a3'),
    proof('Battle_ResolveActionResults',0x2077520,11528,'c53499702d12b1cc3ce5eba4f01aa1791b8b5e99537815f7e5e95752c94aa774'),
    proof('Unit_GetReciprocalFlagRelationPartner',0x20669c4,32,'68345be0e23e8d1579176ac12bd84a339c6e78417fd9327a1b1f6bc8075e097a'),
  ];
  const evidence = [{report,consumer:position[0].ramAddress}];
  const labels = locales('允许护卫者代受本技能','Allow a protector to intercept this ability',
    '目标处于被保护状态且预判结果符合条件时，由保护者临时替位。结算后双方归位。',
    'A protected target can be replaced by its protector for qualifying forecasts. Both units return to their tiles after resolution.');
  const guard = 'code.cover-position';
  entities.register({id:guard,kind:'native-consumer',evidence,locales:labels,implementation:[code.abilities,...position]});
  const bindings = [
    proof('Unit_GetProperty',0x20b4e18,584,'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652'),
    proof('Unit_TestFlagSafe',0x20b5980,40,'83e71cb23df774b261b4e7bfea7af5c5692e2b8197cf69ff6df73f1649511fbe'),
    proof('Unit_FindReciprocalFlagRelationPartner',0x2062f24,164,'2e74f3eea649221da8135ebd436554c748f359cda2f9344f9e4a859c057bda08'),
    proof('Unit_ClearReciprocalFlagRelation',0x2061da8,280,'af1e28486af14e42055a7eb991f0ad2523c6678afb19e5e95f7d8df060694c65'),
    proof('SaveData_SetFlag',0x20d0c20,48,'1fd55af0f947536eee18810c5378dc544a87ea7558934636e4bb95c890a27615'),
    {kind:'system-table-range',namespace:'system.cover',tableId:20,offset:3240,size:20,sha256:'0b25dfa78cfa1103e2031ca46b4d4d612765f3ac24063bedc0de8fe92500ce1e'},
    {kind:'system-table-range',namespace:'system.cover',tableId:21,offset:159,size:1,sha256:'084fed08b978af4d7d196a7446a86b58009e636b611db16211b65a9aadff29c5'},
    {kind:'system-table-range',namespace:'system.cover',tableId:21,offset:167,size:1,sha256:'e52d9c508c502347344d8c07ad91cbd6068afc75ff6292f062a09ca381c89e71'},
  ];
  entities.register({id:'effect-operation.cover-target',kind:'effect-operation',storage:{space:'ability.effectOperation',value:162},
    locales:locales('保护目标单位','Cover target unit',
      '施放者取得护卫状态，目标记录保护者的战斗槽号。已受保护的施放者不能建立此关系。',
      'Mark the caster as protector and store its battle slot number on the target. An already protected caster cannot establish this link.'),
    evidence:[{report,consumer:code.queries.ramAddress}],implementation:[code.abilities,code.effects,code.queries,...bindings,...position,
      {kind:'script-entry',namespace:'battlecalc.effect',resourcePath:'battle/calc/e_calc.sbn',functionId:162,
        sha256:'edc5a66afe69784ea7d78dc0c753d9a52b0468a69a0985cea1b4f9ab608fe37f'}]});
  return {id:'target.allowCover',kind:'boolean',offset:33,width:1,bitOffset:3,bitLength:1,
    guardEntities:[guard],evidence,locales:labels};
}
