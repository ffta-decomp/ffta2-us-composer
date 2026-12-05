export function menuRoutineField(entities, locales, proof, code) {
  const implementation = [
    code.abilities,
    proof('BattleMenu_MapAbilityKindToChoiceType', 0x20beb74, 108, 'ee2d3c6c0e32e2406e895b77b2510f940f252bb1e42aa7863cd0a09928c08504'),
    proof('BattleMenu_ProcessChoiceConfirmation', 0x20bebe0, 1376, '8bc94a46a27b9047ca8de77554e3978a39f89cadc55af29cb8552ee60990880f'),
    proof('Battle_RunAbilityTargetSelectionByType', 0x2074614, 300, '169469dce645812344a15553fc702fb4428eaa68cf8617b8b450c1c520d21f57'),
    proof('Battle_QueueAiAbilityAction', 0x20c39e8, 748, '07675685eab9ff1eb06549b6e2a77833ff3cbf29a550f50beef2217ea27463a2'),
    proof('Ability_IsMirrorItemMenuRoutine', 0x2046e6c, 28, '462572ace856a9af55c96ad1e42027df0d6100ec8d3c81228c6c472652c3b331'),
    proof('Ability_IsControlMonsterMenuRoutine', 0x2045748, 28, 'bd201fec8467e00b7855d57cf9e9d7cde6177bbbf965366a6faa740f4d144e82'),
    proof('Ability_IsDoublecastMenuRoutine', 0x204570c, 28, '3d69d94a177b7931549f9710b42860ab7c09eaa70b5ea04281a5cc5635803bb4'),
    proof('Ability_IsMagickFrenzyMenuRoutine', 0x204588c, 28, '2b79e44d7a9b2c12767657db8b069717cb03441fee53995d9a9ea7084edf73ad'),
  ];
  const evidence = [{report:'menu-routines.json', consumer:0x020beb74, targetSelector:0x02074614}];
  const entries = [
    [0,'normal','常规选择','Standard selection','直接确认本技能。','Confirms the selected ability directly.'],
    [1,'revive','复活目标选择','Revival target selection','空格可打开单位列表。','An empty tile can open the unit list.'],
    [2,'magick-frenzy','魔法爆击选技','Magick Frenzy ability choice','从追加技能列表选取技能。','Selects an ability from the secondary list.'],
    [3,'natural-selection','种族选择','Race choice','生成七个可选种族，并将种族 ID 写入动作参数。','Offer seven races and write the selected race ID as the action argument.'],
    [4,'direct-item-variant','道具技能直接确认','Direct item ability selection','原版技能 259 至 269 使用；保留动作种类并直接确认。','Used by retail abilities 259–269. Confirms directly and preserves the action kind.'],
    [6,'throw','投掷物品选择','Thrown item choice','按类别选物品并传递库存物品 ID。','Selects an item by category and passes its inventory ID.'],
    [7,'gil','投掷金额选择','Gil amount choice','保存选中的金额作为动作参数。','Stores the chosen amount as the action argument.'],
    [8,'mirror-items','效果逆转选技','Mirror Items ability choice','进入道具技能列表。','Opens the item ability list.'],
    [9,'doublecast','连续魔法选技','Doublecast ability choice','进入连续施法选择。','Opens the chained spell selection.'],
    [10,'control','操纵目标单位技能','Controlled unit ability choice','选取目标单位可用的技能。','Chooses an ability from the target unit.'],
  ];
  for (const [value,key,zh,en,zhDetail,enDetail] of entries) {
    entities.register({id:'menu-routine.'+key, kind:'ability-menu-routine',
      storage:{space:'ability.menuRoutine',value}, locales:locales(zh,en,zhDetail,enDetail), implementation,evidence});
  }
  const labels = locales('技能选择方式','Ability selection routine',
    '决定追加菜单与选定目标后的操作。','Selects the follow-up menu and target confirmation route.');
  entities.register({id:'code.menu-routine',kind:'native-consumer',locales:labels,implementation,evidence});
  return {id:'menu.routine',kind:'entity',offset:15,width:1,entitySpace:'ability.menuRoutine',
    guardEntities:['code.menu-routine'],locales:labels,evidence};
}
