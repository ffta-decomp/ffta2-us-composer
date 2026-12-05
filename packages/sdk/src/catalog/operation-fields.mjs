import { registerPesterAndReward } from './pester-reward.mjs';
import { abilityHelpNames } from './ability-help-data.mjs';
import { emptyOperations } from './empty-operation-data.mjs';
import { registerRandomAilments } from './random-ailments.mjs';
import { registerDefeatOperations } from './defeat-operations.mjs';
import { registerCleanses } from './status-cleanses.mjs';
import { statusOperations } from './status-operations.mjs';

export function operationFields(entities, locales, proof, code) {
  registerPesterAndReward(entities,locales,proof,code);
  registerRandomAilments(entities,locales,proof,code);
  registerDefeatOperations(entities,locales,proof,code);
  const help = new Map(abilityHelpNames.map(([id,en,zh])=>[id,{en,zh}]));
  for (const [value,records,sha256] of emptyOperations) {
    const sources = locale => records.map(([ability,message]) => {
      const text = help.get(message)?.[locale];
      return text && !['-','—'].includes(text) ? `${text} #${ability}` : `#${ability}`;
    }).join(' / ');
    entities.register({
      id:'effect-operation.return-zero-'+value,kind:'effect-operation',
      storage:{space:'ability.effectOperation',value},
      locales:locales(`返回零（技能 ${sources('zh')} 原配）`,`Return zero (retail ${sources('en')})`,
        '预览和结算均直接返回零。独立入口保留自己的操作编号，法则钩子仍可读取此编号。',
        'Return zero in preview and resolution. The separate entry retains its operation ID for the law hook.'),
      evidence:[{report:'empty-operations.json',consumer:code.effects.ramAddress}],
      implementation:[code.effects,code.abilities,
        proof('BattleScript_CallEntryFunctionWithArguments',0x020ebfb4,100,'2c94beb583ff895f5a580057af4a0a1646c4b811ac5e9b5de87e1c7da2448270'),
        {kind:'script-entry',namespace:'battlecalc.effect',resourcePath:'battle/calc/e_calc.sbn',functionId:value,sha256}],
    });
  }
  const definitions = [
    [0, 'none', '无主操作', 'No primary operation', '跳过主操作调用。', 'Skips the primary operation call.', 'e70f981ddaffaf822339ead96295e0a333290b4011cd62d79ca31d532ee1159c'],
    [1, 'change-hp', '调整目标 HP（正数扣血）', 'Adjust target HP (subtract)' , '正值扣减 HP，负值回复 HP，并检查濒死与战斗不能。', 'Positive magnitudes reduce HP, negative magnitudes restore HP. Checks critical and KO conditions.', '027c4252da12244cad98c1be2410e5b3506de0c658ca00e735581f5a6a0ec547'],
    [3, 'change-mp', '调整目标 MP（正数扣减）', 'Adjust target MP (subtract)' , '正值扣减 MP，负值回复 MP。结果限制在零至最大 MP。', 'Subtracts the signed magnitude, bounded by zero and maximum MP.', 'a243127a1c6626ead7405eb26ad6142787ef5894170963fe53623887489bf159'],
    [12, 'counter', '反击状态', 'Counter status', '原生反击操作检查读取全部四个槽。', 'The counter operation check scans all four slots.', 'e6ce9b5e2d5986a262c2acb2c56e83b0074bd327d1dc03c9251eb8480b637566', proof('Ability_HasCounterOperation', 0x2045840, 76, 'e116779492461539d6033bbe297cdf1449c90cef4394b88733fdbec88a07ab04')],
    [14, 'remove', '移除目标', 'Remove target', '自身资格且数值回调为零时被识别为移除自身。', 'Recognized as self-removal with self eligibility and a zero value selector.', 'ce4cc28a7849372ca285910b31901da435d0cc1c4af9e2993bdbb1a1bf5291f8', proof('Ability_HasSelfRemoveEffect', 0x2046fd8, 144, '724658b0741f486ecc99edb69b11971fec90ab37d1a7ecb8b977e368d49d71f3')],
    [15, 'summon', '召唤', 'Summon', '任一槽可触发召唤操作检查。', 'Any slot can trigger the summon operation check.', 'ee294890df486ca87e3378552df37a55af278fd8625c017d5f2b39ed4ea2a396', proof('Ability_HasSummonOperation', 0x2047104, 76, '94c0c26591113ff4defbf57f522ee220ebf1d1f1fb59eec1c07b601d4dc30640')],
    [44, 'defend', '防守状态', 'Defend status', 'AI 将此操作归入防守、无伤与反击检查。', 'Included in the defend, no-damage and counter check.', '1969685961f2abf5d2596118c061091789f688b9bbe0bc12a1028d941921781f', proof('Ability_HasDefendOperation', 0x20457a8, 76, 'def5ed52514489110f2c0f84b3c89f9594dbb309f04fecbe927574ea5181b46a')],
    [61, 'no-damage', '无伤状态', 'No-damage status', '原生无伤操作检查读取全部四个槽。', 'The no-damage operation check scans all four slots.', 'eb5a5650a2f3f5a8ae9d0489c6f26c5f6d162afd842601edb7b3884232144670', proof('Ability_HasNoDamageOperation', 0x20457f4, 76, 'd9c7c1ec9c5e412d77ebe913cc7081f3907a2fdd8ad1271ee7d8c442a985e786')],
    [150, 'place-object', '放置地图物件', 'Place map object', '首槽配合资格 8 启用放置物件选格。', 'Enables object placement targeting with eligibility 8 in the first slot.', '1ff8caa0e57dcbc43b0f4f51d8cef55600d5434d11b8a1e28233fb65e84828be', proof('Ability_UsesMapObjectPlacementTargeting', 0x20456c8, 36, 'e229d2021181fdb7a9d743c05d39d8c718bd059405aface01e307c79efca387b')],
    [159, 'prime-flintlock', '准备炮击', 'Prime flintlock', 'AI 构建技能候选时识别准备炮击。', 'Recognized when building the AI ability list.', '794b09ebc35ffde62371cc2a464f3a6cddf6eade3ee049b0af2f99a719334f61', proof('Ability_HasPrimeFlintlockOperation', 0x20458a8, 76, '7086b13ac16d21f50fd1e0d695e65591bf160bfb2d459d19c38b7fe66dd450e2')],
    [169, 'relocate-beyond', '越过单位移位', 'Relocate beyond unit', '脚本返回零，原生结算写入移位标志 0x200。', 'The script returns zero. Native resolution sets displacement flag 0x200.', 'a103bd8b4d2aa123efe5ceb21a53098558e6f95da93ce727e0bfaf0e741aecc3', proof('Ability_HasBeyondUnitRelocationOperation', 0x2047068, 76, 'fed4cf2fb5694993a57c5513e2930a97d56718b3ae9df0c35ebb99f13bcab811')],
    [17,"add-hp","调整目标 HP（正数回血）","Adjust target HP (add)","将数值加到当前 HP：正数回血，负数扣血。结果限制在 0 至最大 HP。","Adds the signed magnitude to current HP, bounded by zero and maximum HP.","473c868dd5fe2185136a149024f8775863f6410aa9661f0beb1a20f15869f6de",code.queries],
    [18,"add-mp","调整目标 MP（正数回复）","Adjust target MP (add)","将数值加到当前 MP：正数回复，负数扣减。结果以最大 MP 为上限。负数越过零时按 16 位无符号数写回。","Caps the sum at maximum MP. Negative underflow wraps on the 16-bit write.","75b03e09728b75b1860e69001e58106aac9eaea2c3ccc160c69e8b7f5f7034eb",code.queries],
    [36,"revive-one","复活至 1 HP","Revive with 1 HP","写入 1 HP，并检查濒死状态。","Writes 1 HP and checks critical status.","f5dd5811a9e7f4e5579800adc5e98434004aa83785dadb458df3cc46d475495e",code.queries],
    [37,"revive-tenth","复活至十分之一 HP","Revive with one tenth HP","最大 HP 除以十取整，至少回复 1 HP。","Writes one tenth of maximum HP, rounded down, with a minimum of 1.","ee323b8d35a7df538fb69280b5aca018b127c934e27ca345b301cf268c3516b8",code.queries],
    [39,"revive-full","满 HP 复活","Revive with full HP","写入目标的最大 HP。","Writes the target’s maximum HP.","8f61594193e07541c54ffe93bb4f5d91dcddc3bc32cc537b2b881c2bd67270eb",code.queries],
  ];
  const evidence = [{report:'operation-slots.json', consumer:code.effects.ramAddress}];
  for (const [value,key,zh,en,zhDetail,enDetail,sha256,reader] of definitions) {
    const implementation = [code.abilities,code.effects,{kind:'script-entry',namespace:'battlecalc.effect',
      resourcePath:'battle/calc/e_calc.sbn',functionId:value,sha256}];
    if (reader) implementation.push(reader);
    if (value === 1 || value === 3) implementation.push(code.queries);
    entities.register({id:'effect-operation.'+key,kind:'effect-operation',
      storage:{space:'ability.effectOperation',value},locales:locales(zh,en,zhDetail,enDetail),
      implementation,evidence:[1,3,17,18,36,37,39].includes(value)
        ? [{report:'resource-operations.json', consumer:code.queries.ramAddress}] : evidence});
  }
  entities.register({id:'effect-operation.random-relocation',kind:'effect-operation',
    storage:{space:'ability.effectOperation',value:167},evidence:[{report:'random-relocation.json',consumer:0x0205c6bc}],
    locales:locales('随机传送目标','Teleport target to a random destination',
      '从全图可通行且未被占用的候选格抽选距离，再在同距离候选中抽选落点。没有候选时留在原位。',
      'Roll a distance among traversable, unoccupied map tiles, then choose a destination in that distance band. Stay put if no tile qualifies.'),
    implementation:[code.effects,code.abilities,
      proof('Battle_ResolveActionResults',0x2077520,11528,'c53499702d12b1cc3ce5eba4f01aa1791b8b5e99537815f7e5e95752c94aa774'),
      proof('BattleResult_HasRandomRelocationRequest',0x2076274,56,'05ed1c7262c2ef7866ffe342be2c0c7ef766d93969918612fbb8489ce00ffbe2'),
      proof('Battle_ChooseRandomTraversableDestination',0x205c6bc,584,'36a3187f7832872d3b2a42f841f7cdb28039807c8c0b9959e93f17991fed498c'),
      proof('Battle_CompareDestinationOffsetsByDistanceBand',0x205c594,184,'f5ca13deb13c435164a6eb6bb40f51644b431d467ad1c01b08a274b217e8cfb8'),
      proof('Rand_NextHalfDifferenceOfModuloPairs',0x2042658,68,'38bf62cc816d3fb80b1a25f1c80f8df47478d2a4846d0afbf7fe60f9961e27d4'),
      proof('Unit_IsTileTraversable',0x205cc84,36,'c81770aab4477c17cafba47fd118c301a7329055f015b760c62b8ef9c049cc3c'),
      proof('UnitList_FindAtTileExcept',0x205c64c,112,'d8e08afe799b0e59b09ca959d426f4b89e0925a216cba8722935431f1be530e9'),
      proof('Battle_FindUnitCoveringTile',0x205d6ec,136,'f34f01c030230599997fc6684ec724d668e4dd6c71b0d15c8ee14dbd5e634d0c'),
      {kind:'script-entry',namespace:'battlecalc.effect',resourcePath:'battle/calc/e_calc.sbn',functionId:167,
        sha256:'1bcaee2b26bf47534b05137f705349fc5e07c2d61df711d3b5294c0335f1d336'}]});
  const drawIn = [
    proof('BattleResult_HasNearbyRelocationRequest',0x20762e4,56,'a906624ae3dfe7a13c5e83815c69039534e5ddd49322c4e8dd4f647df33e8b96'),
    proof('Battle_ResolveActionResults',0x2077520,11528,'c53499702d12b1cc3ce5eba4f01aa1791b8b5e99537815f7e5e95752c94aa774'),
    proof('Battle_FindNearbyTraversableUnitDestination',0x205c904,448,'356560029adc79ee9ebe650b2f2ee849082dc12865fe40a79b1c16c54ac226ce'),
    proof('UnitList_FindAtTileExcept',0x205c64c,112,'d8e08afe799b0e59b09ca959d426f4b89e0925a216cba8722935431f1be530e9'),
    proof('Unit_IsTileTraversable',0x205cc84,36,'c81770aab4477c17cafba47fd118c301a7329055f015b760c62b8ef9c049cc3c'),
    proof('Battle_FindUnitCoveringTile',0x205d6ec,136,'f34f01c030230599997fc6684ec724d668e4dd6c71b0d15c8ee14dbd5e634d0c'),
    proof('Battle_CollectUnitsByPredicate',0x20bb3e4,252,'c712255a415256e453ed486ad892daecf50a1abb13e41594f8763400d6679a1a'),
    proof('gBattleNearbyDestinationTileOffsets',0x02119ca8,24,'ee24650258f065dd4b562493050991b7d25d788dcad9fed9e3fe05bb4f1f064e'),
  ];
  const growth = [code.queries,
    proof('UnitData_GetProperty',0x20b59a8,1944,'bf3f725d824400e1021a4b5a200e6ccbd64f318170d5cb7750c2c94167a2799c'),
    proof('Unit_GetDataProperty',0x20b6140,120,'3790bd1aee14110b1b0e3402ac8a5a40ab17489d82417715425c5cec0e25c7ff'),
    proof('BattleVisual_ApplyUnitStateChangeEffects',0x206cb50,680,'3b7ecc2c65cc8059f6e7dd2ec1e59f722a0ea3aab0731a388b71c99b0531cc9a'),
    proof('SaveData_SetFlag',0x20d0c20,48,'1fd55af0f947536eee18810c5378dc544a87ea7558934636e4bb95c890a27615'),
    {kind:'system-table-range',namespace:'system.status-removals',tableId:20,offset:2280,size:20,sha256:'7746c4358ce066a734305dfc5bec4fdca88bcf7cb6252b997e4db26fe6c79c8f'},
  ];
  for (const [value,key,labels,report,sha256,bindings] of [
    [114,'apply-job-growth',locales('按效果接收者的职业成长提升能力','Apply recipient job growth',
      '增加六项能力并补满 HP、MP。Cannibalize 的第二槽将此效果施加给施放者。',
      'Increase six stats and refill HP and MP. Cannibalize directs its second slot to the caster.'),
      'cannibalize-growth.json','d595c48017563fde9209dd03cbdc76d1a41f89c51ec79da7cd55a6afd20e1920',growth],
    [168,'draw-in',locales('将目标拉至施放者附近','Draw target toward caster',
      '按顺序检查两组候选格。组内优先选择距目标原位最近的可通行空格。',
      'Search two groups of tiles in order. Within a group, prefer the nearest available tile to the target’s original position.'),
      'draw-in.json','98ba2c43024f9b42ee9a7b98d2b2d8adf6b74f8e2855fd7519ab0c31a0a59dcf',drawIn],
  ]) {
    entities.register({id:'effect-operation.'+key,kind:'effect-operation',storage:{space:'ability.effectOperation',value},
      locales:labels,evidence:[{report,consumer:code.effects.ramAddress}],
      implementation:[code.abilities,code.effects,...bindings,{kind:'script-entry',namespace:'battlecalc.effect',
        resourcePath:'battle/calc/e_calc.sbn',functionId:value,sha256}]});
  }
  const summaryReaders = [code.abilities,code.effects,code.queries,
    proof('Battle_AppendResultNotifications',0x2075690,532,'37d5d4858ecf732813543d50cf331c77323132bf234b74f344a669aceef8fa4e'),
    proof('BattleVisual_RunMessageAndUnitSummaryList',0x2049724,640,'b30ae845a0255df09a6eceec8784c5a40b89c761ef856eac785c365b2fca211a'),
    proof('UiWindow_CreateUnitSummary',0x20e0fa0,84,'0d090ecf018b8e6915b1ee29496733529b95f8bf3ddc4fd06f0df5170e77148e'),
    proof('UiWindow_HandleUnitSummaryMessage',0x20df578,900,'5a78e4019bcf35fa9a56f57926a0a6c121bc23429ea026d2b47ebba418328c35'),
    proof('UiWindow_GetUnitSummaryRowItemAndFlag',0x20df2a0,208,'cc57222beaf4c7f4e4444a2ee98c896ec89e3acc34a87ab73b9afaa2c1eea34f'),
    proof('Unit_GetEventTemplateProperty',0x20bc680,324,'b6f2ceb1c993d60981ac411760f04d6424c4231d8b61a3927a866270977177d9'),
    proof('Unit_GetStockRecordItemAtIndex',0x20f0078,92,'ebd7fc7896fefab0b37662aadc878f524ea63c2f181848f7987ab0edd72ac243'),
    proof('SystemData_GetUnitStockItemRecord',0x20cb5d4,56,'f7b76cc4d930c537abd5f7d108e23831634f650817fb2b5a698ae59b7053d78e'),
    proof('BattleSlot_GetProperty',0x20b5278,428,'4673bffc525e94ce45ed935b85a44ea749ef3abc9f4f739e5235fe4f956ce3dd'),
    proof('gUiWindowUnitSummaryRowEventTemplatePropertyIds',0x0211b124,6,'df3153762678d531e5a044492e169302be007fa367f33f9b38febcba6ffca465'),
  ];
  const summaryModes = [
    [147,'study-target-items','调查目标全部物品行','Inspect all target item rows',
      '调查或审问目标，列出六个库存行中的已配置物品。',
      'Study or interrogate the target. Show configured stock items in all six rows.',
      'b9d615d283cb2b2e911fbda1368a5e36537b572efbe7433cf2066207fddfb90e','8a8de823d5ed3e12746a62ef169bcf372be0ca44f0a1236abc35df05d96928e1'],
    [149,'gauge-target-items','调查目标部分物品行','Inspect selected target item rows',
      '评估目标，只显示第 1、5 行的已配置物品。',
      'Gauge the target. Show configured stock items only in the first and fifth rows.',
      'dcc711325d2534bf7332f34d80f7816bff7af9f43d0223e6a498f55da8d26f60','4a64a107f0cb32536e5bce6c98c393db21cca7f4ea187ba8c4dca8b51d4ea80a'],
  ];
  for (const [mode,[value,key,zh,en,descriptionZh,descriptionEn,scriptHash,maskHash]] of summaryModes.entries()) {
    entities.register({id:'effect-operation.'+key,kind:'effect-operation',
      storage:{space:'ability.effectOperation',value},locales:locales(zh,en,descriptionZh,descriptionEn),
      evidence:[{report:'unit-summary-operations.json',consumer:0x02075690}],
      implementation:[...summaryReaders,
        proof('gUiWindowUnitSummaryItemVisibilityMasks['+mode+']',0x0211b120+mode,1,maskHash),
        {kind:'script-entry',namespace:'battlecalc.effect',resourcePath:'battle/calc/e_calc.sbn',functionId:value,sha256:scriptHash}]});
  }
  entities.register({id:'effect-operation.rend-equipment',kind:'effect-operation',
    storage:{space:'ability.effectOperation',value:143},
    locales:locales('破坏选中的目标装备','Rend selected target equipment',
      '数值回调 77 至 82 选出物品后，结算清除目标第一个匹配槽。预览保留装备。',
      'For value selectors 77 through 82, resolution clears the first target slot matching the supplied item ID. Preview preserves equipment.'),
    evidence:[{report:'equipment-values.md',consumer:0x020f1644}],
    implementation:[code.abilities,code.effects,code.queries,
      proof('BattleCalc_DispatchNative',0x02070224,596,'c3105864e1d5efad1caf0f0bbf785005f4ab2ffeec29d76d7dc0469b6eeed198'),
      proof('Unit_UnequipFirstMatchingItem',0x020f1644,92,'1955dbe0c1719808ef4deaf10f7177febb083eaf02ad87ef05fe7418565c68f3'),
      proof('Unit_ClearEquipmentSlot',0x020f16a0,364,'6ef93bd1eec845c2e77a170f21122d8f7c76229beffb3ece6ab63880f8dde8b0'),
      {kind:'script-entry',namespace:'battlecalc.effect',resourcePath:'battle/calc/e_calc.sbn',functionId:143,
        sha256:'a74f7309a47f1a502906302110edcb8a57fb6f4b64386d4856f7c4c700c8d7da'}]});
  const setFlag = proof('BitArray_Set',0x0208a6a4,72,
    '76a8c9d804f70356c92e57a6c168d102a360cb09c475db16482944e2cf95f489');
  const dispatch = [code.abilities,code.effects,code.queries];
  entities.register({id:'effect-operation.request-tile-displacement',kind:'effect-operation',
    storage:{space:'ability.effectOperation',value:5},
    locales:locales('请求推动目标移格','Request target displacement',
      '效果记录请求移格，实际能否移动由目标、目的格占用和地形决定。',
      'Mark the result for displacement. Target eligibility, destination occupancy and terrain govern movement.'),
    evidence:[{report:'displacement-readiness.json',consumer:0x020763f4}],
    implementation:[...dispatch,
      proof('BattleResult_HasTileDisplacementRequest',0x020763f4,16,'be17f114b2e19742586efc55cce95da4a3bcf9ff8ba4b5f17aa4825f6fd684ff'),
      proof('BattleResult_HasAnyOutcomeFlag',0x0207638c,56,'ce41ebea81fb3c5f68d7ed3ef4d7e37c1d8a505accc6f92243bfd7c407102d34'),
      proof('Unit_CanBeDisplacedToTile',0x0205cb4c,312,'5e9dffb00bc4ef4fe280f6e0af22ddf65294357391024d93298ea07a20607c2d'),
      proof('Battle_TryDisplaceUnitAndApplyHeightChangeEffects',0x02076bb8,1104,'6e1cf9f45c4ea81bbd599be4abc055c2ae0f85cfa0c501072d8e2ffa61dfa8aa'),
      {kind:'script-entry',namespace:'battlecalc.effect',resourcePath:'battle/calc/e_calc.sbn',functionId:5,
        sha256:'88fded8a358f278abe8f29ca8f6d98ec9b4a2aad8de7de140dcb41c6c64819c9'}]});
  entities.register({id:'effect-operation.clear-readiness',kind:'effect-operation',
    storage:{space:'ability.effectOperation',value:153},
    locales:locales('清零目标的行动蓄积值','Reset target turn readiness',
      '结算清零目标已蓄积的行动值，保留行动速度。预览保留原值。',
      'Clear accumulated readiness on resolution. The readiness increment is preserved. Preview keeps the current value.'),
    evidence:[{report:'displacement-readiness.json',consumer:0x02066b2c}],
    implementation:[...dispatch,
      proof('Battle_ClearUnitReadiness',0x02066b2c,24,'21088efd01159912bf5a44f25c8743c066f1c663b733226d22e6424f3bb0f1b7'),
      proof('Unit_GetProperty',0x020b4e18,584,'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652'),
      {kind:'script-entry',namespace:'battlecalc.effect',resourcePath:'battle/calc/e_calc.sbn',functionId:153,
        sha256:'03371c8e3944c3b61979c6d37ac87fbcc578636feb4581d9ee1b4a2b825a2fba'}]});
  entities.register({id:'effect-operation.reveal-map-objects',kind:'effect-operation',
    storage:{space:'ability.effectOperation',value:151},
    locales:locales('开启场上地图物件的辅助显示','Enable auxiliary display for map objects',
      '结算遍历当前物件链表，逐个开启辅助播放标志。预览保留物件原值。',
      'On resolution set the auxiliary playback override on each listed map object. Preview preserves the objects.'),
    evidence:[{report:'clear-vanish.json',consumer:0x020fbcf8}],
    implementation:[...dispatch,
      proof('ScriptBuiltin_DispatchUnitDataQueries',0x20cbc98,4504,'3089bc04814684058f3fd61190009c8af950df9b021e5f7a4614f5635efcc79b'),
      proof('BattleMapObject_DispatchScriptBuiltin',0x20cbad8,448,'f1a81e98c82ee71a188f2baeeaafbd2a97f0bac5f55b5a0e23881e6299be7576'),
      proof('BattleMapObject_EnableAllTileAuxPlaybackOverrides',0x20fbcf8,60,'03afa1a3f13312c7efc7dc79832ac50ffa4f779be898e2ccca23b70334ba4d9d'),
      proof('BattleMapObject_GetEntryListHead',0x20fadf0,8,'e5c3f8555ae7a8f8e02f17cd5abb266747c8cb1433062d8e1aeb29781bb4d97c'),
      proof('BattleMapObject_GetNextEntry',0x20fadf8,8,'b77067177e2cd4f7aab57202cca9d6a8fff0ef2551d1d0367b58c2cafdf2d8d0'),
      proof('BattleMapObject_GetTileData',0x20fad98,8,'687b83fbb1b1084c4b61325547b5f8fadfb354f0d8aa39fcef5ecb6ba6b86ed1'),
      {kind:'script-entry',namespace:'battlecalc.effect',resourcePath:'battle/calc/e_calc.sbn',functionId:151,
        sha256:'a34f8f654e98adfca6d24fb47316db2ecbcb03d2fa310cbabb28c19323a253aa'}]});
  entities.register({id:'effect-operation.reveal-battle-units',kind:'effect-operation',
    storage:{space:'ability.effectOperation',value:160},
    locales:locales('解除场上单位的潜伏','Remove Vanish from battle units',
      '按战斗槽选择双方符合条件的非战斗不能单位，最多 12 名，清除潜伏。',
      'Clear Vanish on up to 12 eligible non-KO units from either side, in battle-slot order.'),
    evidence:[{report:'clear-vanish.json',consumer:0x02063eac}],
    implementation:[...dispatch,
      proof('Battle_ClearCollectedUnitInvisibleStatus',0x2063eac,88,'58cb5f2918390903d76d1087898c10b822072396d7b4cf4f677d0d207963d47b'),
      proof('UnitList_CollectUnits',0x20bb9e0,288,'4e7491828f19a03d68e8ba10c761bc74cd7278da0f17cb2d553c0706d3de523f'),
      proof('Battle_CollectUnitsByPredicate',0x20bb3e4,252,'c712255a415256e453ed486ad892daecf50a1abb13e41594f8763400d6679a1a'),
      proof('UnitList_IsNonKoUnitEligible',0x20bb2e8,68,'7e58d07758187cdbf9ee507e967202f4b97900ac63e800b4a1a5cb7a9b3d3506'),
      proof('Unit_TestFlagSafe',0x20b5980,40,'83e71cb23df774b261b4e7bfea7af5c5692e2b8197cf69ff6df73f1649511fbe'),
      proof('Unit_GetProperty',0x20b4e18,584,'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652'),
      proof('BattleSlot_GetProperty',0x20b5278,428,'4673bffc525e94ce45ed935b85a44ea749ef3abc9f4f739e5235fe4f956ce3dd'),
      proof('BattleSlot_GetArray',0x20bca94,16,'f41e762a0aa97dbfbe9968817a8947796dbf8b2bbb56951635abc07c8dc6925d'),
      proof('Unit_SetFlag',0x2062f00,36,'f3707f43130812ce742d05f6d945f7399960204f993a86e6ac2904ca6e50bb27'),
      proof('BitArray_Set',0x208a6a4,72,'76a8c9d804f70356c92e57a6c168d102a360cb09c475db16482944e2cf95f489'),
      {kind:'script-entry',namespace:'battlecalc.effect',resourcePath:'battle/calc/e_calc.sbn',functionId:160,
        sha256:'1b01679ef1fae82aa40b24403c18d07e5ca793b73d4d9edcb60ec50dd283e31a'}]});
  registerCleanses(entities,locales,proof,code,setFlag);
  entities.register({id:'effect-operation.random-beneficial-status',kind:'effect-operation',
    storage:{space:'ability.effectOperation',value:62},
    locales:locales('随机施加一种有益状态','Apply one random beneficial status',
      '从自动复活、自动回复、反射、加速、魔法盾和防护罩中抽取。目标装备“保护”时，抽到自动复活会从其余五种重抽。',
      'Draw Reraise, Regen, Reflect, Haste, Shell or Protect. With Impervious, a Reraise draw is rerolled among the other five.'),
    evidence:[{report:'random-benefit.json',consumer:code.effects.ramAddress}],
    implementation:[code.effects,code.abilities,code.queries,setFlag,
      proof('BattleCalc_DispatchNative',0x2070224,596,'c3105864e1d5efad1caf0f0bbf785005f4ab2ffeec29d76d7dc0469b6eeed198'),
      proof('Battle_NextRandomU16',0x206f264,84,'f6bdd4c05bd665f1dad8fd0e889cebf608b55220d7069d5e6314c0690ddf03a0'),
      proof('BitArray_Test',0x208a674,48,'1cef0f47b1e9310d30550e132090845cd634ff2314d02d2bbef579dfa65aab8a'),
      proof('Unit_GetProperty',0x20b4e18,584,'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652'),
      proof('Unit_TestFlagSafe',0x20b5980,40,'83e71cb23df774b261b4e7bfea7af5c5692e2b8197cf69ff6df73f1649511fbe'),
      proof('Unit_GetBattleSlotProperty',0x20b5424,48,'e25d390c189ac0f1af93c187b22d97ef52d86996482e06a638bcdea5f4151cf2'),
      proof('BattleSlot_GetProperty',0x20b5278,428,'4673bffc525e94ce45ed935b85a44ea749ef3abc9f4f739e5235fe4f956ce3dd'),
      proof('SystemData_GetUnitFlagRecord',0x20cb59c,56,'8b932db99dc8710fc48550f1e9836be6a2283d18b7031c305eeb6daea4d364af'),
      proof('SystemData_GetIndexedTwoBitRecord',0x20cb4d0,60,'46ecd39109d851fa00144c20f920967c5c49e6576174b721a178428ffcd0667b'),
      {kind:'script-entry',namespace:'battlecalc.effect',resourcePath:'battle/calc/e_calc.sbn',
        functionId:62,sha256:'33a5a96a685271e27168d68ced05a756cdd7237bf01d4ccaadff93bfc4fb330d'}]});
  for (const [value,flag,key,zh,en,sha256] of statusOperations) {
    const onSource = value === 7 || value === 16;
    entities.register({id:'effect-operation.apply-'+key,kind:'effect-operation',
      storage:{space:'ability.effectOperation',value},
      locales:locales('施加'+zh,'Apply '+en, onSource ? '预览记录变化，结算时写入施放者状态。' : '预览记录状态变化，结算时写入目标状态。',
        onSource ? 'Preview records the change. Resolution writes the caster status.' : 'Preview records the predicted status change. Resolution writes the target status.'),
      evidence:[{report:'status-writes.json',value,unitFlag:flag,consumer:0x020ce4f0}],
      implementation:[code.abilities,code.effects,code.queries,setFlag,{kind:'script-entry',
        namespace:'battlecalc.effect',resourcePath:'battle/calc/e_calc.sbn',functionId:value,sha256}]});
  }
  entities.register({id:'code.effect-operation',kind:'native-consumer',
    locales:locales('调用效果操作','Dispatch effect operations','按槽选择脚本回调。','Selects the script callback for each slot.'),
    implementation:[code.abilities,code.effects],evidence});
  return Array.from({length:4}, (_, slot) => ({
    id:'effects.'+slot+'.operation',kind:'entity',offset:17+slot*4,width:1,
    entitySpace:'ability.effectOperation',guardEntities:['code.effect-operation'],evidence,
    locales:locales('效果槽 '+(slot+1)+' · 操作','Effect slot '+(slot+1)+' operation',
      '该槽通过资格与命中判定后执行的操作。','Operation applied when this slot passes its eligibility and hit checks.'),
  }));
}
