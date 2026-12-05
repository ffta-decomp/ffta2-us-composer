const elements = [
  ['none','无','None'], ['fire','火','Fire'], ['air','风','Air'], ['earth','土','Earth'],
  ['water','水','Water'], ['ice','冰','Ice'], ['lightning','雷','Lightning'],
  ['holy','圣','Holy'], ['dark','暗','Dark'],
];

export function registerElements(entities, locales, implementation) {
  for (const [value,[key,zh,en]] of elements.entries()) {
    entities.register({ id: 'element.'+key, kind:'element', storage:{space:'combat.element',value},
      locales:locales(zh,en, value ? zh+'属性，用于技能、装备和目标抗性比较。' : '无固定元素，部分技能会继承武器元素。',
        value ? en+' element, used by skills, equipment and target affinity checks.' : 'No fixed element. Some abilities inherit the weapon element.'),
      implementation, evidence:[{report:'element-cases.json', ...(value ? {messageId:0x46bc+value} : {scriptOffset:0x77d8})}] });
  }
  for (const [value,[key,zh,en,math]] of [
    ['weak','弱点','Weak','× 3/2'], ['normal','普通','Normal','× 1'], ['half','减半','Resist','÷ 2'],
    ['null','无效','Nullify','× 0'], ['absorb','吸收','Absorb','× −1'],
  ].entries()) {
    entities.register({id:'affinity.'+key, kind:'elemental-affinity',storage:{space:'job.affinity',value},
      locales:locales(zh,en,'元素结算 '+math+'。装备与被动可改变实际等级。',
        'Elemental value '+math+'. Equipment and passives may change the effective grade.'),
      implementation, evidence:[{report:'element-cases.json',scriptOffset:0x38b8}]});
  }
}

export function affinityFields(locales) {
  return elements.slice(1).map(([key,zh,en],i)=>({
    id:'affinity.'+key, offset:33+i,width:1,kind:'entity',entitySpace:'job.affinity',
    guardEntities:['code.element-calculation','code.unit-type-properties'],
    locales:locales(zh+'属性抗性',en+' affinity','单位类型对'+zh+'属性的基础抗性。','Base '+en.toLowerCase()+' affinity for this unit type.'),
    evidence:[{report:'element-cases.json',nativeQuery:0xb1b+i}],
  }));
}
