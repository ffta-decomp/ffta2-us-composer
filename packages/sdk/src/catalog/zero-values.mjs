// Each original entry has its own storage ID, function boundary and lookup path.
const definitions = [
  [34, [767], 'c22add6f4673bbae02bbcd4ca796e788666442f5f6018e64d4af469c12d25de6'],
  [35, [752], '7df4afcf40e3a668484c6e8af64691cf54c4310635447123c479ed7144401cf0'],
  [36, [749], 'e9e72c76a31868b5134ed2b2f3ddf0076725bf0eb7e7333b44264310fdeefa2b'],
  [37, [753], '091e842c87970ca62636dbb899076ca93b386734951b84eea7d3bd51c877e482'],
  [38, [754], '0103ce8a0f7a23630d7ffdb9dfde1db1aa7b80254101b58f1e0dac705b173327'],
  [39, [755], '702e6246c0b06407e7533849dc81ea16cf923c8cc55eb809a2f33e307719a68b'],
  [40, [756], '770c362b02a68468dc5ac6d6c9a64433259b60d3740fe304d8a1f2b334a361c6'],
  [47, [742, 743], 'd6e904822619332023bb5e750e6dec32e4d4ef15e9648e0c63207be79ce5343c'],
  [52, [686], 'd50ba623a2edf5b547ee543f3ac7f5f164deb675afacb24a297e39c6acab2297'],
  [93, [626], '6054cf44e880f4c21381ce9c0eac3381eb975dd421177604a2db4c256e06565d'],
];

export function registerZeroValues(entities, locales, dispatch, effects) {
  for (const [value, abilities, sha256] of definitions) {
    const references = abilities.join(' / ');
    entities.register({id:'effect-value.zero-entry-'+value,kind:'effect-value',
      storage:{space:'ability.effectValue',value},
      locales:locales('固定返回零 · 技能 '+references,'Return zero · ability '+references,
        '此原版回调将数值置零，同槽的效果操作由独立字段选择。',
        'This original callback returns zero. The slot has a separate effect operation.'),
      evidence:[{report:'zero-values.json',consumer:effects.ramAddress}],
      implementation:[...dispatch,{kind:'script-entry',namespace:'battlecalc.value',
        resourcePath:'battle/calc/v_calc.sbn',functionId:value,sha256}]});
  }
}
