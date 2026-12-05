export function registerPesterAndReward(entities, locales, proof, code) {
  const presentation = [code.abilities,code.effects,
    proof('Battle_AppendResultNotifications',0x2075690,532,'37d5d4858ecf732813543d50cf331c77323132bf234b74f344a669aceef8fa4e'),
    proof('BattleVisual_ApplyUnitStateChangeEffects',0x206cb50,680,'3b7ecc2c65cc8059f6e7dd2ec1e59f722a0ea3aab0731a388b71c99b0531cc9a'),
    proof('BattleVisual_RunMessageAndUnitSummaryList',0x2049724,640,'b30ae845a0255df09a6eceec8784c5a40b89c761ef856eac785c365b2fca211a'),
  ];
  const drop = [
    proof('BattleResult_HasDropQueryOverride',0x20774ec,52,'71cc8281250deb6d982bac080bdcbbb7e9fdde8bddcc859ba7c4bee8502e12aa'),
    proof('Battle_AppendUnitStateChangeRecord',0x20766e8,184,'26c203bc8b477cecf5cf6427978ab94f0402acc1cf23697310703ec621fa1839'),
    proof('Battle_ResolveActionResults',0x2077520,11528,'c53499702d12b1cc3ce5eba4f01aa1791b8b5e99537815f7e5e95752c94aa774'),
    proof('Battle_ResolveQueuedStateChangeResultsAndDrops',0x207aac0,596,'b61a324948d8ae7e089148b6e295f821214a2ae60472b04af37d6460db8ba5dd'),
    proof('Inventory_AdjustQuantity',0x20f1358,316,'1717d429ce6e20d69595b2cb965751304dc73fd2fb3372a3add8c71e0a361f25'),
    {kind:'script-entry',namespace:'battlecalc.value',resourcePath:'battle/calc/v_calc.sbn',functionId:0x4007,
      sha256:'991adf9d810e989e5e0c94ce187fa758bd6c528ef5c04599641b74dc4d67028b'},
  ];
  for (const [operation,key,labels,digest,dependencies] of [
    [170,'pester-prompt',locales('显示乞求提示','Show Pester notification',
      '结算时排入乞求提示，并在单位头顶显示标记。','Queue the Pester prompt and an indicator above the unit on resolution.'),
      '8496090de0b16b76eeb5dc8f6ff6624dcc48fc4c4bcafa0bb302438813b11440',presentation],
    [171,'reward-drop-query',locales('显示感谢提示并请求掉落查询','Show Reward notification and request a drop roll',
      '结算时显示感谢提示。符合状态变化队列条件时查询掉落，抽到物品后增加一个库存。',
      'Show the Reward prompt. Eligible queued state changes request a drop roll and add one copy of a nonzero item.'),
      'fd5706b2067824df374da12c1790aa9cb06489c94e8d3d3e9d3748eb0ce57496',[...presentation,...drop]],
  ]) {
    entities.register({id:'effect-operation.'+key,kind:'effect-operation',storage:{space:'ability.effectOperation',value:operation},
      locales:labels,evidence:[{report:'pester-reward.json',consumer:0x02075690}],
      implementation:[...dependencies,{kind:'script-entry',namespace:'battlecalc.effect',resourcePath:'battle/calc/e_calc.sbn',
        functionId:operation,sha256:digest}]});
  }
}
