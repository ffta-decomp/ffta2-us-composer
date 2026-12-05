export function jobMovementFields(entities,locales,proof,propertyReader) {
  const shared = [propertyReader,
    proof('Unit_GetDataProperty',0x020b6140,120,'3790bd1aee14110b1b0e3402ac8a5a40ab17489d82417715425c5cec0e25c7ff'),
    proof('Unit_CalculateDerivedProperty',0x020b99cc,860,'8ab018ad595a501f637cfb82befd9ad7607199ea3d0f3e47b94f85f1b96b54c7'),
    proof('BattleSlot_UpdateDerivedProperties',0x020b9e78,460,'fe9c8940e687484618df404739801f9b8ee57b6982350212caf11699dc650b8b'),
    proof('ScriptBuiltin_DispatchUnitDataQueries',0x020cbc98,4504,'3089bc04814684058f3fd61190009c8af950df9b021e5f7a4614f5635efcc79b'),
    proof('Battle_TryDisplaceUnitAndApplyHeightChangeEffects',0x02076bb8,1104,'6e1cf9f45c4ea81bbd599be4abc055c2ae0f85cfa0c501072d8e2ffa61dfa8aa'),
    {kind:'script-entry',resourcePath:'battle/calc/v_calc.sbn',functionId:16384,namespace:'battlecalc.value',
      sha256:'d8bba1630f587ec5e1639967ddbb0bf8af450c894033d2e0a4bcb44615c00e8a'}];
  const evidence = [{report:'job-movement.json'}];
  const modes = [
    ['基础步行（模式 0）','Basic steps (mode 0)'],['常规步行（模式 1）','Normal steps (mode 1)'],
    ['遇障转空中移动','Convert obstructed paths to airborne movement'],['起点、途中、终点分段移动','Start, transit and end movement commands'],
  ];
  const terrain = [
    ['常规格限制（模式 0）','Standard tile restrictions (mode 0)'],['常规格限制（模式 1）','Standard tile restrictions (mode 1)'],
    ['允许地形位 1，按低一层取高','Allow terrain bit 1 and lower its sampled height'],
    ['允许地形位 1、4','Allow terrain bits 1 and 4'],['放宽地形并抵消通常落差伤害','Relax tile restrictions and suppress normal fall damage'],
    ['常规格限制（模式 5）','Standard tile restrictions (mode 5)'],
  ];
  const fields = [];
  for (const [id,offset,labels,reader,zh,en,descZh,descEn] of [
    ['mode',15,modes,proof('UnitActor_AnnotateMovementPath',0x0205dac0,1008,'e1aefa52ed938fc08a2564c39ccb8e64429565cd13c2c41f445f63ea85e1ee6d'),
      '移动路径方式','Movement path mode','路径指令使用派生模式或职业模式。落差计算直接读取职业值。',
      'Path annotation can use the derived or job mode. Fall damage reads the job value directly.'],
    ['terrain',16,terrain,proof('Map_IsTileAllowedForMovementProfile',0x02042d8c,192,'e969ffd781b5b9b3650b16e7d307ae1dc64f0285bf20abce18bf14f21d1102bd'),
      '通行地形方式','Terrain traversal mode','格子筛选使用派生地形方式，落差计算直接读取职业值。',
      'Tile eligibility uses the derived terrain mode. Fall damage reads the job value directly.'],
  ]) {
    const implementation = [...shared,reader];
    if (id==='terrain') implementation.push(proof('Map_GetTileHeightForMovementProfile',0x020428e0,68,'7e64478153d74cfed11c4dd783dd7f92a248c92f7854d2d1032bf6324d74d5d3'));
    const space = 'movement.'+id;
    for (const [value,[nameZh,nameEn]] of labels.entries()) {
      entities.register({id:space+'-'+value,kind:'job-movement-'+id,storage:{space,value},
        implementation,evidence,locales:locales(nameZh,nameEn,descZh,descEn)});
    }
    fields.push({id:space,offset,width:1,kind:'entity',entitySpace:space,guardEntities:[space+'-0'],
      evidence,locales:locales(zh,en,descZh,descEn)});
  }
  return fields;
}
