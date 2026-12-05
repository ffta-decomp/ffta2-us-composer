import { resourceUsers, sequenceValues } from './visual-resource-data.mjs';
import { abilityNames } from './ability-names.mjs';

export function magicResourceFields(entities, locales, proof, table, prepare) {
  const gate = proof('BattleVisual_UsesActionAnimationEffects',0x0207c448,84,'e60923d8d26280fac646570400e7254935120280f34d97529b0f073e459edbd8');
  const selection = [table,prepare,gate,
    proof('BattleVisual_GetEffectiveAbilityId',0x0207c0b4,28,'0df95c9dc7bf00992e95a7cc97eb1ef00001e9eb8014bf79d82e1862acf68722'),
    proof('Battle_GetPrimaryActionUnitList',0x0207b998,8,'bc7ed00b838995180d3bbf9e6e7b34b80030014fb0cce98eb890aaf3999b066f'),
    proof('Efx_RequestMagicResource',0x020242f0,84,'e2ef80b37320305325a09b45b17ad3c785c48e405ba2685486990916bdf52a39')];
  const pool = [
    proof('EfxPool_CreateLoadRequest',0x020241e0,272,'83d97e143796085aec530ef8ac33c9d8fa457fc51cafd91b6340ad996639ee16'),
    proof('EfxPool_BeginResourceLoad',0x02025448,140,'55e72982b0a7bb3a8b95d39e32ba0408dabcbfa1ab4eae667447a3fb8d6e8458'),
    proof('Efx_GetResourceFileSize',0x02049dac,584,'ea6b4e376911eb50046fc1910c2264b4a056fddc9fc1245abf8968dbf40cb20c')];
  const dual = [
    proof('DualScreen3D_SetEffectStatus',0x020f9bcc,16,'5d05262846b104fc42a37d1f6c4c19424db3c4a2bb1f24a64660e48ae52517cd'),
    proof('DualScreen3D_SetEffectResourceId',0x020f9bac,16,'714765230d4b452d6b954f780f158018e2d5446d1e7a056df224aef26032914f')];
  const evidence=[{report:'visual-resources.json',consumer:prepare.ramAddress}];
  const guardEntities=['code.magic-resource'];
  entities.register({id:guardEntities[0],kind:'native-consumer',implementation:selection,evidence,
    locales:locales('选择技能特效','Select ability effect','检查技能表现条件、动作模式与资源请求。','Checks the visual gate, presentation mode and resource request.')});
  for (const [value,skill,sha256] of resourceUsers) {
    const [en,zh] = abilityNames[skill];
    const path = 'effect/magic/m'+String(value).padStart(3,'0')+'.efx';
    const twoScreens = value>=338 && value<=350;
    const implementation = [...selection];
    if (twoScreens) implementation.push(...dual);
    else if (value) implementation.push(...pool,{kind:'resource-file',namespace:'battle.magic',resourcePath:path,sha256});
    entities.register({id:'magic-resource.'+value,kind:'magic-resource',storage:{space:'visual.magicResource',value},implementation,evidence,
      locales:locales(value?zh+' · 特效 '+value:'无魔法特效',value?en+' · effect '+value:'No magic effect',
        twoScreens?'使用独立双屏特效路径。':value?'资源 '+path+'。表现模式 5 和 6 可覆盖此选择。':'跳过魔法特效请求。',
        twoScreens?'Uses the dedicated dual-screen path.':value?'Resource '+path+'. Presentation modes 5 and 6 override this selection.':'Skip the magic effect request.')});
  }
  for (const value of sequenceValues) {
    entities.register({id:'magic-sequence.'+value,kind:'effect-sequence',storage:{space:'visual.magicSequence',value},evidence,
      implementation:[...selection,...pool],
      locales:locales(value===255?'使用默认序列 1':'资源内序列 '+value,value===255?'Default to sequence 1':'Resource sequence '+value,
        '资源池内的序列索引。表现脚本入口 0 返回正数时取返回值低八位。',
        'Sequence within the selected resource. A positive return from presentation script entry 0 overrides it with the low byte.')});
  }
  return [
    {id:'magic.resource',offset:0,width:2,kind:'entity',entitySpace:'visual.magicResource',guardEntities,evidence,
      locales:locales('魔法特效资源','Magic effect resource','技能表现发起的特效请求。','Effect requested for this ability presentation.')},
    {id:'magic.sequence',offset:2,width:1,kind:'entity',entitySpace:'visual.magicSequence',guardEntities,evidence,
      locales:locales('默认特效序列','Default effect sequence','资源池请求使用的初始序列。','Initial sequence for the pooled resource request.')},
  ];
}
