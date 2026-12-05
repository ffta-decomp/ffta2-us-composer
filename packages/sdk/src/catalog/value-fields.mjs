import { registerZeroValues } from './zero-values.mjs';
import { registerTheft } from './theft.mjs';
import { registerResourceValues } from './resource-values.mjs';
import { registerScaledValues } from './scaled-values.mjs';

const equipmentValues = [
  [77, 'weapon', '选择目标的可售武器', 'Select a sellable target weapon', '按装备槽顺序查找类型 0 至 25。', 'Search equipment slots in order for types 0 through 25.', 'f916f2345aef0805eedfb7a8ec0654156c2b5deabeb002c229f98c10b986abf1'],
  [78, 'shield', '选择目标的可售盾牌', 'Select a sellable target shield', '按装备槽顺序查找类型 26。', 'Search equipment slots in order for type 26.', 'b7bde5399e9a3fc86bc8b8651e6f799073a98721b3b248dbecf0e5987541bd77'],
  [79, 'head', '选择目标的可售头部装备', 'Select sellable target headgear', '按装备槽顺序查找头部装备。', 'Search equipment slots in order for headgear.', '1a61a85eed3789981547967e6b3de8f8e56608330e737fbe7b79169629b33e47'],
  [80, 'body', '选择目标的可售身体装备', 'Select sellable target body armor', '按装备槽顺序查找身体装备。', 'Search equipment slots in order for body armor.', 'a5bba9d7b6eb0d32179ea29cea920e9d22514612f10a7bddca7d187587d071a7'],
  [81, 'armor-priority', '优先选择目标的可售防具', 'Select sellable target equipment by armor priority', '依次检查身体、头部、手持、足部、手套、饰品。技能 422 的第三优先项仅接受盾牌。', 'Search body, head, hand, feet, gloves and accessory locations in order. Ability 422 accepts only shields at the third priority.', '2b9fbaa348e53276ed7941d86bd9776e32205355da370d7e6674b00e7068b5df'],
  [82, 'accessory-priority', '依次选择目标的可售手套、足部装备或饰品', 'Select sellable gloves, footwear or accessory', '同一部位取编号最小的匹配槽。', 'Within a location the lowest matching slot wins.', 'a1c0ca274b53b1550b315e4cb7a9295d72c00d50c29990701a107a0181f1616d'],
];

export function valueFields(entities, locales, proof, code) {
  const evidence = [{report:'equipment-values.json',consumer:code.effects.ramAddress}];
  const dispatch = [code.abilities, code.effects,
    proof('BattleCalc_CallFunction',0x02070478,140,'09ae73319416b3ccb090429c5666e9e2470ac89fb26570eba4dc00996bb2884f')];
  registerZeroValues(entities,locales,dispatch,code.effects);
  registerTheft(entities,locales,proof,code,dispatch);
  registerResourceValues(entities,locales,proof,code,dispatch);
  registerScaledValues(entities,locales,proof,code,dispatch);
  entities.register({id:'code.effect-value',kind:'native-consumer',implementation:dispatch,evidence,
    locales:locales('计算效果值','Calculate effect value','按当前效果槽读取数值回调。','Read the value callback from the current effect slot.')});
  entities.register({id:'effect-value.none',kind:'effect-value',storage:{space:'ability.effectValue',value:0},
    implementation:dispatch,evidence:[{report:'equipment-values.md',consumer:code.effects.ramAddress}],
    locales:locales('不额外计算数值','No value callback','此效果不单独计算数值，仍可能产生作用。某些情况下会改用其他数值计算。','This effect has no separate value calculation but may still have an effect. Some paths use value callback 2 instead.')});
  for (const [value, key, zh, en, zhDetail, enDetail, sha256] of equipmentValues) {
    entities.register({id:'effect-value.'+key,kind:'effect-value',storage:{space:'ability.effectValue',value},
      locales:locales(zh,en,zhDetail+' 未找到时返回零。',enDetail+' Returns zero if no item qualifies.'),evidence,
      implementation:[...dispatch,code.queries,code.items,
        proof('Unit_GetProperty',0x020b4e18,584,'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652'),
        {kind:'script-entry',namespace:'battlecalc.value',resourcePath:'battle/calc/v_calc.sbn',functionId:value,sha256}]});
  }
  return Array.from({length:4}, (_,slot) => ({id:'effects.'+slot+'.valueRule',offset:19+4*slot,width:1,
    kind:'entity',entitySpace:'ability.effectValue',guardEntities:['code.effect-value'],evidence,
    locales:locales('效果槽 '+(slot+1)+' · 数值回调','Effect slot '+(slot+1)+' value callback',
      '计算传给效果操作的值。','Calculate the value passed to the effect operation.')}));
}
