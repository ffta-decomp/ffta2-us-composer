const main = (symbol,ramAddress,size,sha256) => ({cpu:'arm9',namespace:'arm9.main',symbol,ramAddress,size,sha256});
const consumers = {
  equip: [
    main('Unit_CheckEquipmentForTemplateAndType',0x20ef63c,1000,'056d5301b36b40dea2fab062d1daed20246d674b94ba8ac83e24df3ddc5062ef'),
  ],
  shop: [
    main('ItemMenu_InitializeItemListingFlags',0x2106de4,96,'5177f7c55ca61ddc5feb192fb02f772efd44f6484cd7be7538d7a12c117b248f'),
    main('ItemMenu_CanSellItem',0x2106e44,168,'2e5953c9cc3d6286e221ae571ded4f437adb2b2377701ed0a00353d14cf5d154'),
    main('ItemMenu_RetainEquipmentItemState',0x210a828,144,'16fdb77ffff23408d8948be5199251d364d663b2b32a258c6b96bcedaa9481e8'),
    main('ItemMenu_ReleaseEquipmentItemState',0x210a8b8,124,'cc54ae5153401b2d7ed30ff59be2516e1c0a883e3c05468b3c20fcde87f76e67'),
    main('ItemMenu_GetItemListingFlag',0x20f2058,48,'69ecfffb7461ae5bc0601d09e0dfc2051009cf7e0213f7fe4b12a16498acd746'),
    main('ItemMenu_SetItemListingFlag',0x20f2088,56,'a4bcbd370bd7f2a6f3c28e312da13904a72b5612d7e5b11942dbf62f92fea75d'),
  ],
  range: [
    main('Battle_CalculateAiAbilityRangeEstimate',0x2045d94,444,'147a41783571f2000f88134b1b71c484fd6516b9bb2a0da0ee388d8a45d926e7'),
    main('BattleVisual_TryBuildItemArcBetweenUnits',0x20ed62c,212,'f0ab1208593ac7dae2373d2f7a9f752eb2832f464056c8ae3749f9fb858ebbe3'),
  ],
};

export function equipmentProperties(entities, locales, code) {
  const groups = [
    ['equip','检查装备部位与用手条件','Check equipment slot and grip',consumers.equip],
    ['shop','检查装备买卖与库存','Check equipment sales and stock',consumers.shop],
    ['range','读取武器射程','Read weapon range',consumers.range],
    ['weapon-class','检查技能所需武器标志','Check weapon flags required for abilities',[code.requirement]],
  ];
  for (const [key,zh,en,functions] of groups) {
    entities.register({id:'code.equipment-'+key,kind:'native-consumer',
      implementation:[code.items,code.queries,...functions],
      evidence:functions.map(f=>({consumer:f.ramAddress})),locales:locales(zh,en,zh,en)});
  }
  const slots = [['none','无部位','None'],['hand','手持','Hand'],['head','头部','Head'],
    ['body','身体','Body'],['feet','足部','Feet'],['gloves','手套','Gloves'],['accessory','饰品','Accessory']];
  for (const [value,[key,zh,en]] of slots.entries()) {
    entities.register({id:'equipment-slot.'+key,kind:'equipment-slot',storage:{space:'equipment.slot',value},
      locales:locales(zh,en,'装备部位容量检查的分支。','Slot used by the equipment capacity check.'),
      evidence:[{consumer:0x020ef63c}],implementation:[code.items,...consumers.equip]});
  }
  const fields = [
    {id:'slot',kind:'entity',offset:6,width:1,entitySpace:'equipment.slot',guardEntities:['code.equipment-equip'],
      evidence:[{nativeQuery:0x904}],locales:locales('装备部位','Equipment slot','决定容量检查的分支。','Selects the slot capacity check.')},
    {id:'range.tiles',kind:'number',offset:5,width:1,guardEntities:['code.equipment-range'],evidence:[{nativeQuery:0x903}],
      locales:locales('武器射程','Weapon range','用于武器范围和弹道计算，单位为格。','Tile range used by weapon targeting and trajectory checks.')},
  ];
  const bits = [
    ['twoHanded','equip','双手占用','Uses two hands','通常消耗两个手持容量。','Normally consumes two hand slots.'],
    ['dualWield','equip','可二刀流','Dual-wield compatible','供二刀流检查两件武器是否可搭配。','Checked on both weapons for dual wielding.'],
    ['oneHandMelee','equip','单手近战标志','One-handed melee flag','被动技能「双手持」检查此位。','Checked by Doublehand.'],
    ['twoHandMelee','equip','双手近战标志','Two-handed melee flag','被动技能「单手持」检查此位。','Checked by Monkey Grip.'],
    ['sellable','shop','允许出售','Can sell','决定商店是否接受出售这件装备。','Allows selling this equipment.'],
    ['limited','shop','限量库存','Limited stock','预留时撤下货架，撤销最后一次预留时恢复。','Delists a reserved item and restores it when the last reservation is released.'],
    ['initial','shop','初始上架','Initially listed','初始化商店列表时写入该物品的上架位。','Sets the listing flag when the shop list is initialized.'],
    ['bow','weapon-class','弓标志','Bow flag','满足弓类技能装备要求。','Qualifies for bow-based equipment checks.'],
    ['bladed','weapon-class','刃类标志','Bladed flag','满足刃类技能装备要求。','Qualifies for bladed-weapon checks.'],
    ['piercing','weapon-class','刺击标志','Piercing flag','满足刺击类技能装备要求。','Qualifies for piercing-weapon checks.'],
    ['blunt','weapon-class','打击标志','Blunt flag','满足打击类技能装备要求。','Qualifies for blunt-weapon checks.'],
    ['ranged','weapon-class','远程标志','Ranged flag','满足远程武器检查。','Qualifies for ranged-weapon checks.'],
    ['instrumentBook','weapon-class','乐器或书标志','Instrument or book flag','满足乐器或书类技能装备要求。','Qualifies for instrument or book checks.'],
  ];
  for (const [bit,[key,group,zh,en,zhHelp,enHelp]] of bits.entries()) {
    fields.push({id:'flags.'+key,kind:'boolean',offset:36+Math.floor(bit/8),width:1,bitOffset:bit%8,bitLength:1,
      guardEntities:['code.equipment-'+group],evidence:[{nativeQuery:0x918+bit}],locales:locales(zh,en,zhHelp,enHelp)});
  }
  return fields;
}
