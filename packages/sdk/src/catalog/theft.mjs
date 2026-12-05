import {hitNative} from './hit-bindings.mjs';

const definitions = [
  [70,'target-limelight','目标的注目度','Target limelight','预览返回零，结算读取目标当前注目度。','Preview returns zero. Resolution reads current target limelight.','483e8942480e1e90d007155d1f11dc5e255c2dbe9477d6a9580e10bf3726cac9'],
  [72,'random-loot-row','随机素材栏','Random loot row','从四栏中抽一栏，再从该栏库存记录的四项中抽取。','Pick one of four loot rows, then draw one of its four stock entries.','fd229973720de1c91d1ca47814bd27b0f362993fb9dd9d89539068bae5dd9220'],
  [73,'first-loot-row','第一素材栏','First loot row','从第一栏的库存记录抽取。','Draw from the first loot row.','ebbaa74025013b1a2481d5e9ee8a89ad190c8c8828e5b03e053aa4aa73b60135'],
  [74,'second-loot-row','第二素材栏','Second loot row','从第二栏的库存记录抽取。','Draw from the second loot row.','fa4b53c19b0fe99bfa57825f3bc87c1a53af7c7e1e4e17db1e0de551a8fcb4d7'],
  [75,'third-loot-row','第三素材栏','Third loot row','从第三栏的库存记录抽取。','Draw from the third loot row.','58e5c6b077221e6e8a98d95f48ccbb5f2102ddb1feb81e1fba0537a14e4aa491'],
  [76,'fourth-loot-row','第四素材栏','Fourth loot row','从第四栏的库存记录抽取。','Draw from the fourth loot row.','7f74539b70a4f865f9a178aa166f2c00ce3eed7d2d6d2e560022b03677db5bce'],
  [83,'steal-consumable','偷取道具栏物品','Draw a consumable to steal','从道具栏抽取，结算时空栏回退到回复药。','Draw from the consumable row. An empty row falls back to Potion at resolution.','7e114fedc578ca625b6794f2da4054cd75e5168ad5ce016895efc2c884742bac'],
  [84,'steal-gil','抽取一份金钱','Draw gil once','从金钱栏抽一次。记录类别不符时返回 2。','Draw once from the gil row. A non-gil record yields 2.','97c96d6073d854d455d78c8e086b966d9df47773a3127b4c7ae14c6cce3ba557'],
  [85,'steal-gil-twice','抽取两份金钱并求和','Sum two gil draws','从同一金钱栏独立抽两次并相加。记录类别不符时返回 2。','Draw twice from the same gil row and add the amounts. A non-gil record yields 2.','96a1f7fdce7ecfa4409b979bc74dc2c596d613ac4b0288087a788e0c21e7c60b'],
  [86,'pillage-equipment','依次选取盾、头部或身体装备','Select shield, headgear or body armor','只选可售物品，每一类从目标首槽重新查找。','For each category, search all target slots in order for a sellable item.','20d003fc3123a705f0f2ebd9369f72ce1009d004caf18d1a26ae14b0e176c302'],
];

export function registerTheft(entities,locales,proof,code,dispatch) {
  const evidence = [{report:'theft.json',consumer:code.effects.ramAddress}];
  const units = ['Unit_GetProperty','Unit_GetBattleSlotProperty','BattleSlot_GetProperty'].map(name=>hitNative.get(name));
  const common = [...dispatch,code.queries,...units];
  const stock = [
    proof('ScriptBuiltin_GetUnitEventTemplateProperty',0x203bef4,244,'df367119ace5a4d9bb6dd0d13aad03c70663dd7ea0892d4aae091444797dac2f'),
    proof('Unit_GetEventTemplateProperty',0x20bc680,324,'b6f2ceb1c993d60981ac411760f04d6424c4231d8b61a3927a866270977177d9'),
    proof('ResourceLoad_GetEntryTemplateData',0x20cbac8,16,'29642d5ed8c17e9068975aea67ea4c5c9598025377d23e4809f17d635afba6f1'),
    proof('Unit_GetRandomItemFromStockRecord',0x20f00d4,36,'5c6c02945525f49df4b982aff20d1be65c7544fe31ab1a0e32da417d5e7fecb9'),
    proof('Unit_GetStockRecordItemAtIndex',0x20f0078,92,'ebd7fc7896fefab0b37662aadc878f524ea63c2f181848f7987ab0edd72ac243'),
    proof('SystemData_GetUnitStockItemRecord',0x20cb5d4,56,'f7b76cc4d930c537abd5f7d108e23831634f650817fb2b5a698ae59b7053d78e'),
    proof('Rand_NextU32',0x201eb88,64,'3a3d3266db2b1ed616035933816694b102f414462b16cdd4c9cd8b4238de0c58'),
  ];
  const battleRandom = proof('Battle_NextRandomU16',0x0206f264,84,'f6bdd4c05bd665f1dad8fd0e889cebf608b55220d7069d5e6314c0690ddf03a0');
  for (const [value,key,zh,en,zhDetail,enDetail,sha256] of definitions) {
    const implementation = [...common];
    if (value === 86) implementation.push(code.items);
    else if (value !== 70) implementation.push(...stock);
    if (value === 72) implementation.push(battleRandom,hitNative.get('BattleCalc_DispatchNative'));
    implementation.push({kind:'script-entry',namespace:'battlecalc.value',resourcePath:'battle/calc/v_calc.sbn',functionId:value,sha256});
    entities.register({id:'effect-value.'+key,kind:'effect-value',storage:{space:'ability.effectValue',value},
      locales:locales(zh,en,zhDetail,enDetail),implementation,evidence});
  }
  const modeSource = {kind:'script-entry',namespace:'battlecalc.hit',resourcePath:'battle/calc/h_calc.sbn',
    functionId:34,sha256:'282dec4a628774f32171200dadb354a8481d68d7e6a857d3c0645c57db055559'};
  const combinedEvidence = [{report:'three-way-theft.json',consumer:code.effects.ramAddress}];
  entities.register({id:'effect-value.selected-theft-stock',kind:'effect-value',storage:{space:'ability.effectValue',value:99},
    locales:locales('按偷窃类别抽取物品、金钱或素材','Draw from the selected theft stock',
      '读取命中阶段的类别，分别调用物品、金钱或随机素材栏的数值入口。其他类别返回 412。',
      'Read the mode selected during hit calculation and invoke the item, gil or random loot-row value entry. Other modes return 412.'),
    evidence:combinedEvidence,implementation:[...common,...stock,battleRandom,modeSource,hitNative.get('BattleCalc_DispatchNative'),
      {kind:'script-entry',namespace:'battlecalc.value',resourcePath:'battle/calc/v_calc.sbn',functionId:99,
        sha256:'24f95914e516a653ca637973c9fc299e48acf9bf25af1fa8b911c7373a89433e'}]});
  entities.register({id:'effect-operation.selected-theft',kind:'effect-operation',storage:{space:'ability.effectOperation',value:145},
    locales:locales('结算选中的偷窃类别','Resolve the selected theft mode',
      '按命中阶段选择的物品、金钱或素材类别结算，更新对应战斗槽计数。跨阵营转移遵循库存和金钱规则。',
      'Resolve an item, gil or loot theft and increment its battle-slot counter. Transfers follow inventory and gil rules for the two sides.'),
    evidence:combinedEvidence,implementation:[...common,code.effects,modeSource,hitNative.get('BattleCalc_DispatchNative'),
      proof('Inventory_AdjustQuantity',0x20f1358,316,'1717d429ce6e20d69595b2cb965751304dc73fd2fb3372a3add8c71e0a361f25'),
      proof('SaveData_AdjustBoundedIntCounter',0x20bd2fc,92,'6bdd0efe8a0c1caeccf2cb504996d292e7b1d604809c3fc368f1a02bb30f248e'),
      {kind:'script-entry',namespace:'battlecalc.effect',resourcePath:'battle/calc/e_calc.sbn',functionId:145,
        sha256:'e8ab119029f39d94ad1b9a0abd6081a7f516567ad53573ac7c05a4a1a05fb38c'}]});
  entities.register({id:'effect-operation.steal',kind:'effect-operation',storage:{space:'ability.effectOperation',value:144},
    locales:locales('偷取金钱、物品或注目度','Steal gil, an item or limelight',
      '当前效果槽的数值回调决定分支。跨阵营时可改变库存或金钱，注目度按战斗槽转移。',
      'The current value callback selects the branch. Theft across sides can change inventory or gil. Limelight transfers between battle slots.'),
    evidence,implementation:[...common,hitNative.get('BattleCalc_DispatchNative'),
      proof('Unit_UnequipFirstMatchingItem',0x20f1644,92,'1955dbe0c1719808ef4deaf10f7177febb083eaf02ad87ef05fe7418565c68f3'),
      proof('Unit_ClearEquipmentSlot',0x20f16a0,364,'6ef93bd1eec845c2e77a170f21122d8f7c76229beffb3ece6ab63880f8dde8b0'),
      proof('Inventory_AdjustQuantity',0x20f1358,316,'1717d429ce6e20d69595b2cb965751304dc73fd2fb3372a3add8c71e0a361f25'),
      proof('SaveData_AdjustBoundedIntCounter',0x20bd2fc,92,'6bdd0efe8a0c1caeccf2cb504996d292e7b1d604809c3fc368f1a02bb30f248e'),
      proof('SaveData_SetFlag',0x20d0c20,48,'1fd55af0f947536eee18810c5378dc544a87ea7558934636e4bb95c890a27615'),
      proof('SaveData_SetByteVariable',0x20d0c78,44,'be27042059238dc5f216ee0e8783ed804bd2811b7e9c6f6a08b265925d815019'),
      proof('ScriptBuiltin_GetUnitEventTemplateProperty',0x203bef4,244,'df367119ace5a4d9bb6dd0d13aad03c70663dd7ea0892d4aae091444797dac2f'),
      proof('Unit_GetEventTemplateProperty',0x20bc680,324,'b6f2ceb1c993d60981ac411760f04d6424c4231d8b61a3927a866270977177d9'),
      {kind:'script-entry',namespace:'battlecalc.effect',resourcePath:'battle/calc/e_calc.sbn',functionId:144,sha256:'22ae90c838292066b18040caa108644e6ac6706a6bbf1c61634d8508dd6f58a9'}]});
}
