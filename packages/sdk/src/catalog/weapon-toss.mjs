export const throwCategories = [
  ['bows','弓','Bows',['flags.bow']],
  ['edged','刃类武器','Edged Weapons',['flags.bladed']],
  ['piercing','刺击武器','Piercing Weapons',['flags.piercing']],
  ['bludgeoning','打击武器','Bludgeoning Weapons',['flags.blunt']],
  ['ranged','远程武器','Ranged Weapons',['flags.ranged','flags.bow']],
  ['scholarly','乐器或书','Scholarly Weapons',['flags.instrumentBook']],
];

export function registerWeaponToss(entities, locales, proof, code) {
  const evidence = [{report:'weapon-toss.json', consumer:0x020be128}];
  const inventory = [
    proof('Inventory_GetEntryArray',0x020f1220,20,'903613697dd0cbf1ab54c401d56a9538ae12c2472d7673a013d9373fe8e34bb3'),
    proof('Inventory_GetEntryArrayForItem',0x020f1234,112,'ac2f2fa01dfee2e267f2cdfb30cac040900e6e0741aab7f06ecd6abf9a78c404'),
  ];
  const transaction = [
    ...inventory,
    proof('Inventory_AdjustQuantity',0x020f1358,316,'1717d429ce6e20d69595b2cb965751304dc73fd2fb3372a3add8c71e0a361f25'),
    proof('Inventory_CompactEmptyQuantityEntries',0x020f12a4,180,'edc73d34e26b8a9dc05815fc5a93ba07c4c1275cfe09867a8a4c58d521a98d76'),
  ];
  const unit = proof('Unit_GetProperty',0x020b4e18,584,'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652');
  const categoryFilter = proof('Inventory_MatchesItemSelectionFilter',0x020f1c18,176,
    '319a617cf7361f23ea38e790af744873776708c89dacfb1f98709a6dba75ea02');
  for (const [id,labels,implementation,consumer] of [
    ['code.throw-choice',['列出可投掷物品','List throwable items','分别列出队伍库存及敌方或客军的等级库存。',
      'List party inventory or level-based stock for enemies and guests.'], [code.items,unit,categoryFilter,...inventory,
      proof('BattleMenu_BuildItemCategoryChoices',0x020be128,260,'1cccc42259150dfbbccb24380f0393952528cc6691b75dbf4880823331049d0d'),
      proof('BattleMenu_BuildAvailableItemChoices',0x020be22c,324,'4526b062b27adbac21cc09c80e5a66ed75be113ea540263dc0ae4e5559321096'),
      proof('Unit_BuildAvailableItemList',0x020b7818,260,'500568e40ad37801b9740794a6518dff93ca34431408890d40f2149367b81c77'),
      proof('Inventory_BuildAvailableItemList',0x020f1cc8,204,'f5c3be530133020acbb71b74dc8928c982fa93b59c556f6725df6dcd9e6b2915'),
      proof('Unit_GetAvailableItemCount',0x020b77a4,116,'ce0f6eaecfc5d78ab36413ca7528b7847dcc7e3f52debb029e1fb7bb8cb4e2d3'),
      proof('Inventory_FindEntry',0x020f1494,136,'eacf84b87cfea2d0e9b2147b8bee6ddf0e9e8604fbe77a949fa71c51062ef934'),
      proof('Battle_CalculateUnitGrowthAverage',0x020b8dcc,276,'e6549a77dffc4fea45a20b9d08b20a4979de5991db46a38b662c8d428d1d4f3f'),
      proof('Unit_GetStockRecordCodeForGrowthAverage',0x020f011c,112,'d468a2a3767dbcfa302c436d8031f20212e8f2e11dc2c2945eae9d0ff180ac56'),
      proof('Unit_GetStockRecordItemAtIndex',0x020f0078,92,'ebd7fc7896fefab0b37662aadc878f524ea63c2f181848f7987ab0edd72ac243'),
      proof('SystemData_GetUnitStockItemRecord',0x020cb5d4,56,'f7b76cc4d930c537abd5f7d108e23831634f650817fb2b5a698ae59b7053d78e'),
    ],0x020be128],
    ['code.throw-payment',['扣除投掷物品','Consume the selected item','实际行动在开始处理目标前，按动作类型扣除库存。',
      'Charge inventory by action kind before target resolution.'], [unit,...transaction,
      proof('Battle_ResolveActionResults: item charge',0x02077730,228,'2a5ab04c682358b23955e307083057dd009fda6cbe7af68fe65338f25688d4a6'),
      proof('Ability_GetInventoryItemId',0x020b68b0,116,'2fad81e7efa4d541b6d10929c96e57432e865b3e586c06a14815e26fa60a5709'),
    ],0x02077810],
    ['code.throw-reaction',['抓住的命中与库存写入','Sticky Fingers hit and inventory changes','检查反应资格、命中例外及武器归属。',
      'Check reaction eligibility, the hit exception and item ownership.'], [unit,code.effects,...transaction,
      proof('Battle_CheckReactionAbilityFromUnitFlags',0x02063d78,100,'9a23c164ea44a44ad87c45de83a44e19bbb8bb9767e29138c087dedd46565c1f'),
      proof('Unit_AreFlagsAllowedForAbility',0x020635ec,96,'6276ad5bbc7da5ece992cb0d975b3767a926191e6fd0935a4cda2724b42cda30'),
      proof('SystemData_GetReactionAbilityFlagConstraints',0x020cb50c,84,'071363aaf5b6a81a6ed9d3d1fc08e9bacd837840d8f071ed5a1227cbe6f14c5b'),
      proof('Unit_TestKoStatus',0x020621f8,16,'d9b38fcee1d92f03ac3c09f738b9219a0c98019da3499296c3c990c32bdbda24'),
      proof('Ability_UsesCurrentUnitFlagsForReactionCheck',0x02048da8,96,'c30966f5780943df1c32b950526b5d7261ff3739cb1fb05dad6acbbd8c91cd45'),
      proof('Battle_ResolveActionResults: Sticky Fingers settlement',0x02079428,316,'2d118be4069f8f2d312bae6497b27bd1d4c7d59a90d235ac5aa3918553500c1c'),
      {kind:'system-table-range',namespace:'system.reaction-flags',tableId:20,offset:3660,size:20,
        sha256:'d3d67fa3396d018b663a48333f68b115769dfb1531e753f3d6981f8c7f7af2bb'},
    ],0x02079554],
  ]) {
    entities.register({id,kind:'native-consumer',locales:locales(...labels),implementation,
      evidence:[{report:'weapon-toss.json',consumer}]});
  }
  for (const [value,[key,zh,en]] of throwCategories.entries()) {
    entities.register({id:'throw-category.'+key,kind:'throw-category',storage:{space:'battle.throw-category',value},
      locales:locales(zh,en,'原版投掷物品分类。','Retail throwing category.'),
      implementation:[categoryFilter],evidence:[...evidence,{messageId:0x2393+value,filter:0x81+value}]});
  }
}
