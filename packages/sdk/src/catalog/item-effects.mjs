import { itemEffectNames } from './item-effect-names.mjs';
import { learningConsumers } from './item-learning-data.mjs';

export function registerItemEffects(entities, locales, code, proof, elementImplementation) {
  const general = [code.items,code.itemHelp,code.queries];
  const derived = proof('Unit_CalculateDerivedProperty',0x020b99cc,860,'8ab018ad595a501f637cfb82befd9ad7607199ea3d0f3e47b94f85f1b96b54c7');
  const summon = proof('Unit_GetEquippedItemAbilityGroupMask',0x020bc250,168,'e06bf0e86b42a10edd0aec11d682a46c3e8033828e6ed471e58d83047d11c2cc');
  const teleport = proof('ItemData_UsesDelayedMovementTransitionEffect',0x02048b08,28,'95f3ab38062ecf97949ab7ab86802c6320ccf825196afade5b24a41a806b7da8');
  const variable = proof('SaveData_GetByteVariable',0x020d0c50,40,'72e93043092adc92892ff260310ac955068c0028ac228f4fbc9e238ea56ce4f0');
  const evidence = [{report:'item-effects.json',consumer:code.itemHelp.ramAddress}];
  entities.register({id:'code.item-bonus',kind:'native-consumer',implementation:general,evidence,
    locales:locales('装备附加效果说明','Equipment bonus effect help','按附加效果编号读取装备说明。','Select equipment help by bonus effect ID.')});
  for (const [value,[en,zh]] of itemEffectNames.entries()) {
    const implementation = [...general];
    let zhHelp = value ? '原版装备说明显示「'+zh+'」。' : '跳过附加效果说明。';
    let enHelp = value ? 'Retail equipment help displays “'+en+'”.' : 'Skip the bonus effect annotation.';
    if (value >= 1 && value <= 40) implementation.push(...elementImplementation);
    if (value >= 66 && value <= 68) implementation.push(derived);
    if (value === 68) implementation.push(teleport);
    if (value >= 69 && value <= 81) {
      implementation.push(summon,code.requirement,learningConsumers[0],
        proof('Unit_PassesEquippedItemAbilityGroupAvailabilityGate',0x020bc2f8,196,'cb2d6e4d89e756360ddc6e5f477900ed0a7587737d3cd09a5aa4b6b3ae17f76d'),
        proof('BattleSlot_GetProperty',0x020b5278,428,'4673bffc525e94ce45ed935b85a44ea749ef3abc9f4f739e5235fe4f956ce3dd'));
      zhHelp += '装备后设置对应召唤位，教学行跳过普通 AP 进度。';
      enHelp += 'Sets the corresponding summon bit and bypasses ordinary AP progress on learning rows.';
    }
    if (value === 82 || value === 83) {
      implementation.push(derived,variable);
      const item = value===82 ? 63 : 338;
      const index = value===82 ? 5 : 6;
      zhHelp += '实际加算仅对装备 '+item+' 读取存档变量 '+index+'。更改此说明不会移植加成。';
      enHelp += 'The stat calculation reads save variable '+index+' only for item '+item+'. Changing this annotation does not transfer the bonus.';
    }
    entities.register({id:value?'equipment-effect.message-'+(18116+value):'equipment-effect.none',
      kind:'equipment-effect',storage:{space:'equipment.effect',value},implementation,
      evidence:[...evidence,...(value?[{messageId:18116+value}]:[])],locales:locales(zh,en,zhHelp,enHelp)});
  }
  return {id:'bonus.effect',offset:18,width:1,kind:'entity',entitySpace:'equipment.effect',
    guardEntities:['code.item-bonus'],evidence,locales:locales('附加效果','Bonus effect',
      '决定装备说明，部分效果另有装备编号条件。','Selects the equipment annotation. Some effects also require a particular item ID.')};
}
