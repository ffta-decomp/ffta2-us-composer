import { eventUnitNames } from './event-unit-names.mjs';

export function registerEventTemplates(entities, schemas, locales, proof) {
  const guard = 'code.event-template-learning';
  const evidence = [{report:'event-template-learning.md', consumer:0x02096098}];
  entities.register({id:guard, kind:'native-consumer', evidence,
    locales:locales('事件单位习得技能','Event unit ability learning','按事件模板设置单位的技能进度。','Apply ability progress from an event template.'),
    implementation:[
      proof('ResourceLoad_BeginEntryDataPairLoads', 0x020cb968, 160, 'c4ff94f08f51f871d26edb425d2d8d21e684208b37bcec4f1864a9b94dc66f45'),
      proof('ResourceLoad_GetEntryTemplateData', 0x020cbac8, 16, '29642d5ed8c17e9068975aea67ea4c5c9598025377d23e4809f17d635afba6f1'),
      proof('EventScript_GetEntryDataHeaderValue', 0x02096a58, 188, 'd340d47fc29b44d6673882e7744579383f9a34fd3f0116dae99647fc230ca13c'),
      proof('EventScript_PlaceTemplateUnitsAndObjects', 0x020966f0, 192, '8f6483bfb35304c1c4de44fcbd9f86d704a4d3c2ef6b213e0247e9113487f2c1'),
      proof('Unit_FindOrCreateFromEventTemplate', 0x0209648c, 612, 'f6d726e6eee4526b6d1a60eb226bda91b6b52668dbaeb3cc84f5fff63c3ad6df'),
      proof('Unit_BuildPlacementConfigFromEventTemplate', 0x020963e8, 164, '1211178e511c694396afa920755a0d96ef890b455e419f6feaa8ff562e1c41d9'),
      proof('Unit_LearnTemplateAbilities', 0x02096098, 376, '5c458f42bbd6aa67d082c57d7313042a68383fea0565bc498826d18ac65dae22'),
      proof('Unit_HasFixedLoadoutAbilityGroup', 0x020bc1e8, 104, '479b647c1e9c5d90397cededdb65ef705b1315e74c74a2f5452e8d2496f95861'),
      proof('Unit_LearnAbility', 0x020b84ac, 20, '4c6588902015b26367eaa4a6ed64aaa6677c0043dc2548fb40b045ceb31bb029'),
      proof('Unit_SetAbilityLearned', 0x020b82fc, 432, 'fee9aa5b34c568f44914285a6a5003a80884b52ba55818354f4566ed98ca5639'),
      proof('Unit_GetAbilityProgressPointer', 0x020bbde8, 292, 'fa1da910b1b1776f36ae9bac2db812d72d91b88d60bb9c717b7d4a708880b599'),
    ]});
  const fields = [];
  for (const [key, zh, en, offset, slots, first, last] of [
    ['primary','主指令','Primary command',14,6,1,821],
    ['secondary','次指令','Secondary command',28,4,1,821],
    ['reaction','反应','Reaction',36,1,822,850],
    ['passive','被动','Passive',38,1,851,890],
  ]) {
    for (let i = 0; i < slots; i++) {
      const suffix = slots === 1 ? '' : ' ' + (i + 1);
      fields.push({id:key + (slots === 1 ? '' : '.' + i), kind:'entity', entitySpace:'ability.identity',
        offset:offset + i * 2, width:2, minimumNonzero:first, maximum:last, guardEntities:[guard], evidence,
        locales:locales(zh + '技能' + suffix, en + ' ability' + suffix,
          '事件创建单位时读取此槽。无技能会跳过习得。','Read during event unit creation. An empty slot skips learning.')});
    }
  }
  const creationGuard = 'code.event-template-creation';
  const creationEvidence = [{report:'event-template-learning.md', consumer:0x020963e8}];
  entities.register({id:creationGuard, kind:'native-consumer', evidence:creationEvidence,
    locales:locales('创建事件单位','Create event units','初始化单位属性和装备。','Initialize unit properties and equipment.'),
    implementation:[
      proof('ResourceLoad_BeginEntryDataPairLoads', 0x020cb968, 160, 'c4ff94f08f51f871d26edb425d2d8d21e684208b37bcec4f1864a9b94dc66f45'),
      proof('EventScript_GetEntryDataHeaderValue', 0x02096a58, 188, 'd340d47fc29b44d6673882e7744579383f9a34fd3f0116dae99647fc230ca13c'),
      proof('EventScript_PlaceTemplateUnitsAndObjects', 0x020966f0, 192, '8f6483bfb35304c1c4de44fcbd9f86d704a4d3c2ef6b213e0247e9113487f2c1'),
      proof('Unit_BuildPlacementConfigFromEventTemplate', 0x020963e8, 164, '1211178e511c694396afa920755a0d96ef890b455e419f6feaa8ff562e1c41d9'),
      proof('Unit_FindOrCreateFromEventTemplate', 0x0209648c, 612, 'f6d726e6eee4526b6d1a60eb226bda91b6b52668dbaeb3cc84f5fff63c3ad6df'),
      proof('Unit_FindOrCreateAndPlaceFromConfig', 0x02093ea4, 700, '19914224bc942072d621b69ea0270f8f82285c56b8f5802c49f07d6bc6a29f81'),
      proof('UnitRoster_CreateUnit', 0x020ba924, 76, '4aed9f71bbbeb3f4fc1cb55974fbf6cee866ef5716e51d66fe695322104c14ce'),
      proof('Unit_InitRecord', 0x020b9360, 608, '696444df47a6db534a430721ff73ebe04d725e8f9acc4804e751d90e9ec4faa5'),
      proof('Unit_CopyConfigurationLoadout', 0x020b92c4, 48, '41f3818091b673d50e64b9b5c4b1483428c2ca9a82a41f8713bf1d0d46e05776'),
    ]});
  function creationField(id, offset, width, entitySpace, maximum, labels) {
    fields.push({id, offset, width, kind:entitySpace ? 'entity' : 'number', entitySpace, maximum,
      guardEntities:[creationGuard], evidence:creationEvidence, locales:locales(...labels)});
  }
  const nameReader = entities.get(creationGuard).implementation.find(binding => binding.symbol === 'Unit_InitRecord');
  for (const [value, [english, chinese]] of eventUnitNames.entries()) {
    entities.register({id:'unit-name.message-' + value, kind:'unit-name', storage:{space:'event.nameOverride', value},
      implementation:[nameReader], evidence:[{report:'event-template-learning.md', message:'message:0:0:' + value}],
      locales:locales(value ? chinese || '未命名 ' + value : '沿用创建时姓名',
        value ? english || 'Unnamed ' + value : 'Keep initial name',
        '事件单位的姓名覆盖。零沿用初始化结果。','Event unit name override. Zero retains the initialized name.')});
  }
  creationField('characterTemplate', 0, 1, 'unit.template', 113,
    ['角色模板','Character template','零按单位类型生成；非零继承所选角色模板。','Zero creates by unit type. Other values inherit the selected character template.']);
  creationField('nameOverride', 4, 2, 'event.nameOverride', 778,
    ['指定姓名','Name override','非零时替换初始化的姓名并设置固定姓名位。','A nonzero override replaces the initialized name and sets the fixed-name bit.']);
  creationField('unitType', 1, 1, 'unit.type', 162,
    ['单位类型','Unit type','引用角色模板时，零沿用模板的单位类型。','Zero inherits the unit type when a character template is present.']);
  creationField('growth.minimum', 2, 1, null, 255,
    ['成长阶段下限','Minimum growth stage','先以此值约束队伍平均成长阶段。','Apply this lower bound to the roster growth average first.']);
  creationField('growth.maximum', 3, 1, null, 255,
    ['成长阶段上限','Maximum growth stage','随后应用上限。战场创建在上下限不等时另作调整。','Apply the upper bound next. Battle creation makes a further adjustment when the bounds differ.']);
  creationField('secondaryGroup', 26, 1, 'abilityGroup.identity', undefined,
    ['次指令组','Secondary command set','固定配置单位在条件成立且此值为 0x56 时清空次组。','The fixed-loadout check clears the group when this selector equals 0x56.']);
  for (let slot = 0; slot < 5; slot++) {
    creationField('equipment.' + slot, 40 + slot * 2, 2, 'inventory.item', 411,
      ['装备槽 ' + (slot + 1), 'Equipment slot ' + (slot + 1),
        '创建配置将物品编号复制到单位的对应装备槽。','The creation config copies this item ID into the corresponding equipped slot.']);
  }
  schemas.register({id:'eventTemplates', layout:'event-unit-templates', resourcePath:'system/rom/entrydata.pak', stride:60, fields});
  const placementGuard = 'code.event-entry-tiles';
  const placementEvidence = [{report:'event-template-learning.md',consumer:0x02096a58}];
  entities.register({id:placementGuard, kind:'native-consumer', evidence:placementEvidence,
    locales:locales('读取出战位置','Read deployment positions','检查位置及可出战人数。','Read placement tiles and the deployment limit.'),
    implementation:[
      proof('EventScript_GetEntryDataHeaderValue', 0x02096a58, 188, 'd340d47fc29b44d6673882e7744579383f9a34fd3f0116dae99647fc230ca13c'),
      proof('ResourceLoad_GetEntryPlacementTile', 0x02096bec, 340, 'e1496ca02cba2433313b486ae2878f32bda5274dd4c070db328d9be96de6dc97'),
      proof('ResourceLoad_GetEntryPlacementTileCount', 0x02096b14, 216, '9842c94f4586ec174da1d5b216dda2494b8277f18ef1bd2c4d0a79abd53d2455'),
      proof('Battle_ReadAndValidatePlacementTile', 0x0209698c, 196, '46a67d9edc29ec3cf4a2db4d3554ae4ad76e171260eaa500f2018acf0b699f54'),
      proof('Battle_GetEntryUnitPlacementLimit', 0x02096d40, 324, '8e4cb1bbdfa10a8a44b4b8e51b711d156edbeeb6fc7fe31512754856636bdda8'),
    ]});
  const placementField = (id, offset, labels) => ({id, offset, kind:'number', width:1,
    guardEntities:[placementGuard], evidence:placementEvidence, locales:locales(...labels)});
  const headerFields = [placementField('deploymentLimit', 3, ['出战人数上限','Deployment limit',
    '部分模式按已占位置的单位扣减上限。','Some modes reduce the limit for units already present.'])];
  for (let slot = 0; slot < 16; slot++) {
    const deployment = slot < 12;
    const index = deployment ? slot + 1 : slot - 11;
    for (const [axis, delta] of [['X',0],['Y',1]]) {
      headerFields.push(placementField((deployment ? 'deployment.' : 'validatedTile.') + index + '.' + axis,
        4 + slot * 2 + delta, [
          (deployment ? '队伍出战位置 ' : '候选位置 ') + index + ' · ' + axis,
          (deployment ? 'Deployment tile ' : 'Candidate tile ') + index + ' · ' + axis,
          deployment ? '首个 X=255 结束出战位置列表。' : '任一轴为 255 时位置无效；原生另查占用与地形。',
          deployment ? 'The first X of 255 terminates the tile list.' : 'Either axis at 255 invalidates the tile. Occupancy and terrain are checked separately.',
        ]));
    }
  }
  schemas.register({id:'eventHeaders', layout:'event-headers', resourcePath:'system/rom/entrydata.pak', stride:68, fields:headerFields});
}
