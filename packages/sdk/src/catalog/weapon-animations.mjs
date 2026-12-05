import { abilityNames } from './ability-names.mjs';

export function weaponAnimationFields(entities,locales,proof,table,prepare,play,code) {
  const selector=proof('UnitActor_PrepareWeaponAnimationLayers',0x02062ab4,720,'ee14a4108baf81857d9c63d37eaaac749872be696fac82f299b5c45d894edc97');
  const implementation=[table,prepare,selector,code.abilities,code.items,code.resolveAnimation,
    proof('Unit_GetFootprintAndRenderVariant',0x02065d80,20,'5a5e649c227e17fc5086f61e5e61a21ad2066723b454483dfd68cf8f9506edb5')];
  const evidence=[{report:'weapon-animation.json',consumer:selector.ramAddress}];
  const guardEntities=['code.weapon-animation'];
  entities.register({id:guardEntities[0],kind:'native-consumer',implementation,evidence,
    locales:locales('选择武器动作与图层','Select weapon clip and layer','检查使用的装备、高度差与角色体型。','Uses the selected equipment, height class and unit form.')});
  const choices=[
    [65535,'按武器类别与高低差选择动作','Weapon class and height-dependent clip'],
    [65533,'按武器类别选择第二动作','Alternate weapon-class clip'],
    [65532,'角色动作 65 与装备图层动作 4','Actor clip 65 with equipment layer clip 4'],
    [65530,'按体型切换动作 66／35','Select actor clip 66 or 35 by unit form'],
    [65534,'跳过武器动作（备用编号）','Skip weapon clip (alternate selector)'],
    [255,'跳过武器动作','Skip weapon clip'],
  ];
  for (const [clip,skill] of [[0,0],[7,39],[14,47],[77,84],[64,89],[12,95],[15,104],[2,133],[49,142],[66,166],[17,170],[67,179],[54,345],[58,370],[10,386],[34,388],[75,403],[59,412],[8,423],[53,453],[62,460],[32,480],[25,481],[24,482],[78,486],[33,501],[35,505],[36,519]]) {
    const [en,zh]=abilityNames[skill];
    choices.push([clip,skill?zh+'等技能的角色动作 '+clip:'角色动作槽 0',skill?en+' actor clip '+clip:'Actor clip 0']);
  }
  for (const [value,zh,en] of choices) {
    entities.register({id:'weapon-animation.'+value,kind:'weapon-animation',storage:{space:'visual.weaponAnimation',value},
      implementation,evidence,locales:locales(zh,en,'武器动作解析器的选择值。','Selector passed to the weapon animation resolver.')});
  }
  const fields=[{id:'weapon.animation',offset:4,width:2,kind:'entity',entitySpace:'visual.weaponAnimation',guardEntities,evidence,
    locales:locales('武器动作','Weapon animation','决定武器动作和装备图层。','Selects the weapon action and equipment layer.')}];
  const bindings=[play,prepare,table,
    proof('BattleVisual_RequestActionItemEffectResources',0x0207c194,180,'a2cce4a7c3e6d6b65d1bf9de20d40a106d7251e120f8196a102d3a2d28c5e73d'),
    proof('EfxPool_CreateInstance',0x0202443c,680,'0b11043633b46563108b963502756921a700f445ce8cb3d2fc96b12d3d86fa4a'),
    proof('Efx_SetSceneRuntimeState',0x02026ec0,16,'6d19c06dc40cd60213486f8b875b22fe531df4a7b505f35c917db2818f7175ac')];
  const effectGuards=['code.effect-instance'];
  const effectEvidence=[{consumer:play.ramAddress}];
  entities.register({id:effectGuards[0],kind:'native-consumer',implementation:bindings,evidence:effectEvidence,
    locales:locales('创建动作特效实例','Create action effect instance','按事件与请求标志创建动作特效。','Create effects according to the event and request flags.')});
  for (const value of [0,8,9,255]) {
    const zh=value===255?'直接开始特效':'动画事件 '+value+' 开始特效';
    const en=value===255?'Start effect immediately':'Start on animation event '+value;
    entities.register({id:'effect-start.'+value,kind:'effect-start',storage:{space:'visual.effectStart',value},
      implementation:bindings,evidence:effectEvidence,locales:locales(zh,en,'有特效句柄时提交实例请求。','Submit an instance request when an effect handle exists.')});
  }
  fields.push({id:'effect.start',offset:3,width:1,kind:'entity',entitySpace:'visual.effectStart',guardEntities:effectGuards,evidence:effectEvidence,
    locales:locales('特效启动事件','Effect start event','没有可播放武器动作时直接处理。','Handled immediately when there is no playable weapon action.')});
  for (const [bit,key,zh,en,cnHelp,enHelp] of [
    [4,'equipment','使用装备特效','Use equipment effects','适用的武器动作可请求装备特效资源。','Eligible weapon operations may request item effect resources.'],
    [5,'suppressEquipmentCue','跳过装备特效序列','Skip item effect sequence','在装备事件分支跳过映射的特效序列。','Skip the mapped effect sequence in the item cue branch.'],
    [6,'sceneState','启动场景特效状态','Start scene effect state','普通实例创建时把场景特效状态设置为 1。','Set scene runtime state to 1 when creating a pooled instance.'],
  ]) fields.push({id:'effect.'+key,offset:22,width:1,kind:'boolean',bitOffset:bit,bitLength:1,guardEntities:effectGuards,
    evidence:effectEvidence,locales:locales(zh,en,cnHelp,enHelp)});
  return fields;
}
