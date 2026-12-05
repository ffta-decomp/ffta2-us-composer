export function registerDefeatOperations(entities, locales, proof, code) {
  const common = [code.abilities,code.effects,code.queries,
    proof('BattleCalc_DispatchNative',0x2070224,596,'c3105864e1d5efad1caf0f0bbf785005f4ab2ffeec29d76d7dc0469b6eeed198'),
    proof('Unit_TestFlagSafe',0x20b5980,40,'83e71cb23df774b261b4e7bfea7af5c5692e2b8197cf69ff6df73f1649511fbe'),
    proof('BitArray_Set',0x208a6a4,72,'76a8c9d804f70356c92e57a6c168d102a360cb09c475db16482944e2cf95f489'),
    proof('Unit_ClearBattleRelations',0x2061ec0,372,'de4024a6272d915d8e91bafd84deab490d1c9f92e36383f72f4863600ea85cd4'),
    {kind:'system-table-range',namespace:'system.status-removals',tableId:20,offset:0,size:20,sha256:'047b08cbbcc43126d503e06064d175d2acabaf0222034a6d80678f9895535bc7'},
  ];
  const defeatCleanup = {kind:'system-table-range',namespace:'system.status-removals',tableId:20,offset:260,size:20,sha256:'fa0075cfc78283ad5313942086323761a71bb8fa621f9492dc7031ce89171cb3'};
  const resourceWriters = [
    proof('Unit_GetProperty',0x20b4e18,584,'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652'),
    proof('Unit_GetDataProperty',0x20b6140,120,'3790bd1aee14110b1b0e3402ac8a5a40ab17489d82417715425c5cec0e25c7ff'),
    proof('UnitData_GetProperty',0x20b59a8,1944,'bf3f725d824400e1021a4b5a200e6ccbd64f318170d5cb7750c2c94167a2799c'),
    proof('ScriptBuiltin_GetUnitEventTemplateProperty',0x203bef4,244,'df367119ace5a4d9bb6dd0d13aad03c70663dd7ea0892d4aae091444797dac2f'),
    proof('Unit_GetEventTemplateProperty',0x20bc680,324,'b6f2ceb1c993d60981ac411760f04d6424c4231d8b61a3927a866270977177d9'),
    proof('SaveData_GetFlag',0x20d0bf8,40,'32545fc27b58d53138fbf350d804333e963ca5cdb36795aad5d47a4ba2ab897a'),
    proof('Battle_NextRandomU16',0x206f264,84,'f6bdd4c05bd665f1dad8fd0e889cebf608b55220d7069d5e6314c0690ddf03a0'),
  ];
  const damageCleanup = {kind:'system-table-range',namespace:'system.status-removals',tableId:20,offset:20,size:20,sha256:'432b1cb7610e29c962ad8a5edda813e06c43a1bee0857904642326500e7d2496'};
  const definitions = [
    [8,'swap-target-hp-mp','交换目标当前 HP 和 MP','Swap target current HP and MP',
      '分别按 HP、MP 上限截断。交换后 HP 为零时检查倒地与事件保护。',
      'Cap each swapped value at its own maximum. Zero resulting HP invokes the defeat and event protection branches.',
      'invert-resources.json','8ddd1fe00cb7c7cc607785b498546c45c11c7b1cb629b26f6f84551ad644924a',[
        ...resourceWriters,
        {kind:'system-table-range',namespace:'system.status-removals',tableId:20,offset:160,size:20,sha256:'09ce257df70f90e778d93c623d3ad105db124f6dc46bae3464a2e525a193b610'},
      ]],
    [11,'split-hp-mp-damage','随机分摊 HP 与 MP 伤害','Randomly split damage between HP and MP',
      '随机分配 HP 承担量，余量从 MP 扣除。MP 不足时由 HP 补足，总伤害达到两者之和时两者清零。',
      'Roll the HP share, charge the rest to MP, and transfer any MP shortfall back to HP. A magnitude reaching their combined total empties both.',
      'split-and-followup.json','510ce873038804598bc442676536dfe75d95fbf92ab1362e4eba430bfa013445',[...resourceWriters,damageCleanup]],
    [174,'secondary-phase-hp','带第二段演出的 HP 改变','Change HP with secondary presentation',
      '正值扣减 HP，负值恢复 HP。预览和结算都设置第二段演出请求。',
      'Subtract positive magnitudes and restore HP for negative ones. Request the secondary presentation phase in preview and resolution.',
      'split-and-followup.json','1f46c88c0cf5cf2b5ea288f7157b1601bc540d062c05d888c72689e133972eba',[...resourceWriters,damageCleanup,
        proof('BattleResult_HasSecondaryPresentationPhase',0x2071be8,52,'7a8c831e208218f333de4dc7eafe6b55d0e74eee05ef28374411708608b346aa'),
        {kind:'system-table-range',namespace:'system.status-removals',tableId:20,offset:340,size:20,sha256:'baee14c66451d068065505bbbab83d4ce4c464f445b8be14f9fbff5e2ba21891'},
      ]],
    [13,'inflict-defeat','即死（不死单位倒地）','Inflict KO or undead incapacitation',
      '异常防护可阻挡。生效时清零 HP，普通单位进入战斗不能，不死单位倒地并设置 2 至 4 的计数。',
      'Astra can block the effect. On success, reduce HP to zero. Inflict KO on ordinary units or start the undead countdown at 2–4.',
      'transmute.json','9ac4d3ec27ecd82d0f3737ccb27b8e8ac21a861880d8974a12a08e6fe1db52f6',[defeatCleanup,
        proof('Unit_GetDataProperty',0x20b6140,120,'3790bd1aee14110b1b0e3402ac8a5a40ab17489d82417715425c5cec0e25c7ff'),
        proof('UnitData_GetProperty',0x20b59a8,1944,'bf3f725d824400e1021a4b5a200e6ccbd64f318170d5cb7750c2c94167a2799c'),
        proof('Battle_NextRandomU16',0x206f264,84,'f6bdd4c05bd665f1dad8fd0e889cebf608b55220d7069d5e6314c0690ddf03a0'),
      ]],
    [148,'transmute-target','将目标炼成物品','Transmute target into an item',
      '异常防护可阻挡。成功时清零目标 HP、移除首件匹配装备并登记物品。跨阵营时按双方身份调整库存。',
      'Astra can block transmutation. On success, set target HP to zero, remove the first matching equipment and record the item. Opposing sides can change inventory.',
      'transmute.json','b754468de476f78faae74f0894532c4e25f8cb56a328fbc68f780874befe51a5',[defeatCleanup,
        proof('Unit_UnequipFirstMatchingItem',0x20f1644,92,'1955dbe0c1719808ef4deaf10f7177febb083eaf02ad87ef05fe7418565c68f3'),
        proof('Unit_ClearEquipmentSlot',0x20f16a0,364,'6ef93bd1eec845c2e77a170f21122d8f7c76229beffb3ece6ab63880f8dde8b0'),
        proof('Inventory_AdjustQuantity',0x20f1358,316,'1717d429ce6e20d69595b2cb965751304dc73fd2fb3372a3add8c71e0a361f25'),
        proof('Battle_AppendResultNotifications',0x2075690,532,'37d5d4858ecf732813543d50cf331c77323132bf234b74f344a669aceef8fa4e'),
        proof('BattleResult_HasFadeOutRequest',0x20763d4,16,'62d5faa85dee743c98cec58211b90a25157c25e72ad109b73f3cf11894a57211'),
        {kind:'system-table-range',namespace:'system.status-removals',tableId:20,offset:2960,size:20,sha256:'745db6ac6b99d833711fe32e4b4c65655e3794e672dc572dfc28253e54b57565'},
      ]],
  ];
  for (const [value,key,zh,en,detailZh,detailEn,report,sha256,dependencies] of definitions) {
    entities.register({id:'effect-operation.'+key,kind:'effect-operation',
      storage:{space:'ability.effectOperation',value},locales:locales(zh,en,detailZh,detailEn),
      evidence:[{report,consumer:code.queries.ramAddress}],
      implementation:[...common,...dependencies,{kind:'script-entry',namespace:'battlecalc.effect',
        resourcePath:'battle/calc/e_calc.sbn',functionId:value,sha256}]});
  }
}
