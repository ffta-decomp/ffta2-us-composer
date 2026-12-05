export function registerCastArguments(entities, locales, proof) {
  const raceEvidence = [{report:'natural-selection.json', consumer:0x020be390}];
  const gilEvidence = [{report:'gil-toss.json', consumer:0x020be46c}];
  const wallet = [
    proof('SaveData_GetUnitRosterBase',0x020bd270,16,'55f0af21647aaf7cbfb451cbfd45e2ee4bc85a34959311c92900219b978e2c2f'),
    proof('SaveData_GetMainBlock',0x02083330,12,'7f6dd908703a379494df4c2b8c3ae5ad0b3383c425a2398d707e186fa98873c9'),
  ];
  for (const [id,labels,implementation,evidence] of [
    ['code.cast-argument', ['传递技能选择值','Pass the ability choice argument','将菜单选择值传入目标选择和结算。','Pass the menu choice into targeting and resolution.'], [
      proof('Battle_GetContext',0x020672ec,16,'064d97d9671cc5716c742a4b311f8f4dac82d8521f8bb0f591b960d930a48b4b'),
      proof('Selection argument write before targeting',0x02067ec8,28,'499f910472c0544c8127db0076db44c8d4bf0cd2d366c29b5be14990a3e4e624'),
      proof('Selection argument write before resolution',0x0206878c,28,'5720d2554433d0125de4c479d3026f038600dd65652594e73c5b48a8b223ae1e'),
      proof('BattleCalc_DispatchNative',0x02070224,596,'c3105864e1d5efad1caf0f0bbf785005f4ab2ffeec29d76d7dc0469b6eeed198'),
    ], [...raceEvidence,...gilEvidence]],
    ['code.race-choice', ['生成种族选择','Build the race choices','列出七个种族并禁用满足计数条件的单位为零的选项。','Offer seven races and disable options without qualifying units.'], [
      proof('BattleMenu_BuildUnitDataGroupChoices',0x020be390,220,'4e7f4f78b56d2a2c180cb86b359f11a3ce0ffe605928e41526d4dcbbd72782b0'),
      proof('Battle_CountUnitsByDataGroup',0x020bc7c4,388,'78b78f31239c1d276c32c9b0f231e036bf1c45d5a11d8a6cbbb8c23cc3dac1c0'),
      proof('BattleSlot_GetArray',0x020bca94,16,'f41e762a0aa97dbfbe9968817a8947796dbf8b2bbb56951635abc07c8dc6925d'),
      proof('BattleSlot_GetProperty',0x020b5278,428,'4673bffc525e94ce45ed935b85a44ea749ef3abc9f4f739e5235fe4f956ce3dd'),
      proof('Unit_GetProperty',0x020b4e18,584,'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652'),
      proof('Unit_TestFlagSafe',0x020b5980,40,'83e71cb23df774b261b4e7bfea7af5c5692e2b8197cf69ff6df73f1649511fbe'),
      proof('BitArray_Test',0x0208a674,48,'1cef0f47b1e9310d30550e132090845cd634ff2314d02d2bbef579dfa65aab8a'),
    ], raceEvidence],
    ['code.gil-choice', ['生成投掷金额','Build the gil wager choices','生成四档金额，按单位标志选择余额或等级门槛。','Offer four wagers and select wallet or level thresholds by unit flags.'], [
      proof('BattleMenu_BuildPowerOfTenValueChoices',0x020be46c,536,'d09fc0ab14f89766da40c9ea017c9ee3b0e5f5405a3c925227cf67a68e5d4467'),
      proof('Unit_GetProperty',0x020b4e18,584,'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652'),
      ...wallet,
    ],gilEvidence],
    ['code.action-gil-payment', ['投掷时扣款','Deduct the thrown gil','行动实际结算时由满足扣款条件的施放者支付所选金额。','Deduct the wager in resolution when the caster meets the payment conditions.'], [
      proof('Battle_ResolveActionResults: resource charge',0x02077730,252,'644aef7d8421357cd0cb43b101007ba66e7c8510f83eaf126a381c1c412df001'),
      proof('Unit_GetProperty',0x020b4e18,584,'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652'),
      proof('SaveData_AdjustBoundedIntCounter',0x020bd2fc,92,'6bdd0efe8a0c1caeccf2cb504996d292e7b1d604809c3fc368f1a02bb30f248e'),
      ...wallet,
    ],gilEvidence],
  ]) {
    entities.register({id,kind:'native-consumer',locales:locales(...labels),implementation,evidence});
  }

  const raceChoices = [
    ['hume','修姆','Hume'], ['bangaa','邦伽','Bangaa'], ['nu-mou','恩莫','Nu Mou'], ['viera','维艾拉','Viera'],
    ['moogle','莫古利','Moogle'], ['seeq','席克','Seeq'], ['gria','格丽亚','Gria'],
  ];
  const raceImplementation = entities.get('code.race-choice').implementation;
  for (const [index,[key,zh,en]] of raceChoices.entries()) {
    entities.register({id:`race.${key}`,kind:'race',storage:{space:'battle.unit-race',value:index+1},
      locales:locales(zh,en,'原版种族选择项。','Retail race choice.'),implementation:raceImplementation,
      evidence:[...raceEvidence,{messageId:0x2384+index}]});
  }
  const gilImplementation = entities.get('code.gil-choice').implementation;
  for (const amount of [10,100,1000,10000]) {
    entities.register({id:`gil-wager.${amount}`,kind:'gil-wager',storage:{space:'battle.gil-wager',value:amount},
      locales:locales(`${amount} 金币`,`${amount.toLocaleString('en-US')} gil`,'原版投掷金额选项。','Retail wager choice.'),
      implementation:gilImplementation,evidence:gilEvidence});
  }
}
