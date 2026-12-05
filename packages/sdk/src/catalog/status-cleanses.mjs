import { abilityNames } from './ability-names.mjs';
import { statusNames } from './callback-context-data.mjs';

const definitions = [
  [19, 'antidote', 11, [12, 14],
    'e63ef645744395ff9c8be0cf69ce13babcb7c9ceea99e98a1db7717b49156bbf', '3280eacf505b564e2b672aad0a7ab29f745aed6895245664c2279e7a77abe100'],
  [20, 'gold-needle', 9, [9, 14],
    '1e9204d1f2a621446c571736178d37ef826f0a1f73e5ab7b003402e02b9ee751', '3970b2172faf6c96279e9da6c7595a831fb48522697e08a856dcbad7f513f909'],
  [21, 'echo-grass', 7, [14, 28],
    '2cbb24863c1b29b0f5e6b8b827a22894532a0cd205ab18143c9964f467c990d6', '21126e78af26fc2126f852cfe0c54aee840cdd9c74c7e149f49216a2b75472fd'],
  [22, 'eye-drops', 12, [13, 14],
    '82c25ea626d17d8a45cc0d0359e862dae1f240af7ae071cabd109ab5d2a05ea1', 'ac21347c4975f85a0a37af234e16a514e7cc5a30b8fdbfefc46404aaf2e89e22'],
  [23, 'maidens-kiss', 8, [11, 14],
    'fa16bf240a886d9a19beeef4d8a2035e4cf4638d15df4b1118cc56626f6bcf89', '76a96eeff6250ccf392cf358561c79194c64e2dec0fe060edab4162bfe14dd19'],
  [24, 'handkerchief', 15, [14, 46],
    '535f6cf8c7fad7667499257a6f9403e354a98c2bdd869f41b048ccb740ed44ea', 'a4600dd460d21ebddf1ec4720b431ae4500410eca8653a0dfcdf52af39109cdd'],
  [25, 'bandage', 13, [14, 31, 32],
    '90d3b4ffd7428dfdb8e0a8bcbf72916b037410736ffc8f17346698f312498a4d', '5a05ac8e12527332a46d36b4220859622142e695acf2a1d9a3b116f8b7c9bc2e'],
  [27, 'remedy', 14, [9, 10, 11, 12, 13, 14, 27, 28, 29, 30, 31, 32, 46],
    '2e7b659ec4230cf343beed71d15976d513e522aeda8f83499cff6a2fd12f7006', 'f798803671448ca65488d69c409fdec6418a2e8ced69fba1675dc499dfd395ea'],
  [28, 'refresh', 62, [9, 10, 11, 12, 13, 14, 17, 21, 23, 24, 27, 28, 29, 30, 31, 32, 33, 35, 37, 39, 41, 43, 46, 48],
    '9fec70b92fe8a39b1f6d9dc04adea17adceb56c398ed19e03a45c966f5c274f5', '0f86470f27d5d882e8f4b68b0ed0246563aea433d5065a9f53adfc657b53a88c'],
  [29, 'esuna', 58, [9, 11, 12, 13, 14, 27, 28, 31, 32, 46],
    'a4bf724a76e0ed4fc1f1e9f0cf81e983a666c9bab50ce6db8cce8a208660fa8b', '04270c88e6c4adf13338c446ef3b25873590b0d6cc7b4c8a6270749d0766b4eb'],
  [31, 'roar', 126, [5, 6, 7, 8, 14, 15, 16, 18, 19, 20, 22, 25, 26, 34, 36, 38, 40, 42, 47, 49, 50, 51, 52, 53, 54, 55, 56, 57, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 71],
    '6141c288ff2384ae617a06618d38e406cbc175f3279e623eca283a090c7912f4', '96e8ad2106a3cc2016553de093d64b329ea6258cf17e93c72536dc3bf9cd8aaf'],
  [33, 'unburden-soul', 103, [9, 10, 11, 12, 13, 14, 17, 21, 23, 24, 27, 28, 29, 30, 31, 32, 33, 35, 37, 39, 41, 43, 46, 48, 70],
    '602d06b71d0ce64de23298110c19f4feb752b4e8970c1c09fccf081cb3a0fc27', 'ec6f5e669cb65fa3bf2bc1ce2b0c59394000909339b24b9fd9256d1be126798f'],
  [35, 'dispel', 186, [5, 6, 7, 8, 14, 15, 16, 18, 19, 20, 22, 25, 26, 34, 36, 38, 40, 42, 47, 49, 50, 51, 52, 53, 54, 55, 56, 57, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 71],
    '3bc6ef8c13f1fe7783066c076fabaab0a1cf26a07f6eeaf2a23cc59501b1b265', '96e8ad2106a3cc2016553de093d64b329ea6258cf17e93c72536dc3bf9cd8aaf'],
];

export function registerCleanses(entities, locales, proof, code, setFlag) {
  const shared = [code.abilities,code.effects,code.queries,setFlag,
    proof('SystemData_GetIndexedTwoBitRecord',0x020cb4d0,60,'46ecd39109d851fa00144c20f920967c5c49e6576174b721a178428ffcd0667b'),
    proof('BitArray_Test',0x0208a674,48,'1cef0f47b1e9310d30550e132090845cd634ff2314d02d2bbef579dfa65aab8a'),
    proof('Unit_GetProperty',0x020b4e18,584,'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652'),
    proof('Unit_TestFlagSafe',0x020b5980,40,'83e71cb23df774b261b4e7bfea7af5c5692e2b8197cf69ff6df73f1649511fbe'),
    proof('SystemData_GetUnitFlagRecord',0x020cb59c,56,'8b932db99dc8710fc48550f1e9836be6a2283d18b7031c305eeb6daea4d364af'),
    proof('Unit_GetBattleSlotProperty',0x020b5424,48,'e25d390c189ac0f1af93c187b22d97ef52d86996482e06a638bcdea5f4151cf2'),
    proof('BattleSlot_GetProperty',0x020b5278,428,'4673bffc525e94ce45ed935b85a44ea749ef3abc9f4f739e5235fe4f956ce3dd')];
  for (const [value,key,sample,flags,scriptHash,rowHash] of definitions) {
    const [en,zh] = abilityNames[sample];
    const statusList = flags.map(flag => {
      const [english,chinese] = statusNames[flag];
      return {flag, en:english === '-' ? 'Unnamed status '+flag : english,
        zh:chinese === '—' ? '未命名状态 '+flag : chinese};
    });
    const references = flags.map(flag => '[[battle-status.'+flag+']]');
    const chineseList = references.join('、');
    const englishList = references.join(', ');
    const dependencies = [...shared];
    if (flags.includes(19)) dependencies.push(
      proof('Unit_ClearBattleRelations',0x02061ec0,372,'de4024a6272d915d8e91bafd84deab490d1c9f92e36383f72f4863600ea85cd4'),
      proof('Unit_ClearReciprocalFlagRelation',0x02061da8,280,'af1e28486af14e42055a7eb991f0ad2523c6678afb19e5e95f7d8df060694c65'));
    entities.register({id:'effect-operation.cleanse-'+key,kind:'effect-operation',
      storage:{space:'ability.effectOperation',value},
      locales:locales(zh+'的状态解除',en+' status removal',
        '按解除表清除目标持有的 '+flags.length+' 项状态：'+chineseList+'。结算时重置对应状态计数器，并刷新濒死状态。'+(flags.includes(19)?'保护、被保护、炮击锁定和瞄准会同时清理关联单位的关系。':''),
        'Clear these '+flags.length+' statuses when present on the target: '+englishList+'. Resolution resets their status counters and updates critical HP status.'+(flags.includes(19)?' Cover, Covered, Targeted and Stalking also clear linked unit relations.':'')),
      evidence:[{report:'status-cleanses.json',consumer:code.effects.ramAddress,operation:value,flags,statusList}],
      implementation:[...dependencies,
        {kind:'system-table-range',namespace:'system.status-removals',tableId:20,offset:20*value,size:20,sha256:rowHash},
        {kind:'script-entry',namespace:'battlecalc.effect',resourcePath:'battle/calc/e_calc.sbn',functionId:value,sha256:scriptHash}]});
  }
}
