export function registerSpecialValues(entities, locales, proof, code, dispatch, combat) {
  const entry = (functionId,sha256) => ({kind:'script-entry',namespace:'battlecalc.value',
    resourcePath:'battle/calc/v_calc.sbn',functionId,sha256});
  const queries = [code.queries,proof('Unit_TestFlagSafe',0x020b5980,40,'83e71cb23df774b261b4e7bfea7af5c5692e2b8197cf69ff6df73f1649511fbe')];
  const savedByte = proof('SaveData_GetByteVariable',0x020d0c50,40,'72e93043092adc92892ff260310ac955068c0028ac228f4fbc9e238ea56ce4f0');
  const nativeState = proof('BattleCalc_DispatchNative',0x02070224,596,'c3105864e1d5efad1caf0f0bbf785005f4ab2ffeec29d76d7dc0469b6eeed198');
  const slotReader = proof('Unit_GetBattleSlotProperty',0x020b5424,48,'e25d390c189ac0f1af93c187b22d97ef52d86996482e06a638bcdea5f4151cf2');
  const statusReader = proof('SystemData_TestTable20Record204EvenBit',0x02048e20,28,'9de18433822623426ba46278bf27703cfd97d98c95eaffb612df183f2d18b0fd');
  const mask28 = {kind:'system-table-range',namespace:'system.status-selection',tableId:20,offset:560,size:20,
    sha256:'0f86470f27d5d882e8f4b68b0ed0246563aea433d5065a9f53adfc657b53a88c'};
  const mask204 = {kind:'system-table-range',namespace:'system.status-selection',tableId:20,offset:4080,size:20,
    sha256:'ff2cfc435e5f4d062b2aea7ae1afe28e3e585bbeac92eb81406a9d5f4873c86b'};
  const definitions = [
    [13,"caster-status-power","施放者每项指定状态增加一成威力","Add 10% power per qualifying caster status",
      "按表 20 第 28 行高位统计施放者状态，乘算后限于 ±999。",
      "Count caster flags selected by the high bits of row 28. Clamp scaled power to ±999.",
      "d8567ed823ae8e16319fd0f4b2a811fad23adf682a6367f163ced015bd034a7f",[...combat,mask28]],
    [14,"directional-power","按目标朝向调整威力","Scale power by approach direction",
      "背面 ×2、侧面 ×1.2、正面 ×0.5。目标体型属性为 2 时按侧面，被动 876 优先按正面。",
      "Rear ×2, side ×1.2, front ×0.5. Footprint class 2 uses side scaling. Passive 876 takes priority and forces front scaling.",
      "ea9b5b950e2cc1f728713e752863916b12d2b79e98aacf8cea27bdde01541989",[...combat,slotReader]],
    [69,"theft-counter-power","按累计偷窃次数放大威力","Scale power with cumulative theft count",
      "存档变量 403 每次数增加一成，最高计入 90 次。",
      "Add 10% per count in save variable 403, counting up to 90.",
      "d378a50e6560e263048bb921422da3f1f35b73fdbe956790394227fff99d1b96",[...combat,savedByte]],
    [43,"fourfold-save-counter","存档计数 404 的四倍","Four times save counter 404",
      "结果限制在 1 至 999，目标标志 34 阻止此值。",
      "Clamp to 1–999. Target flag 34 suppresses the value.",
      "dbf4d2fff9bc9b0df306d914974ab2340c2a743a72ca44915eb59c4dd8154184",[...queries,savedByte]],
    [56,"double-per-target-status","按目标指定状态逐次翻倍","Double per qualifying target status",
      "从技能威力起算，按表 20 第 204 行低位逐项翻倍，最多 999。目标标志 34 使结果归零。",
      "Start with ability power. Double for each target flag selected by row 204, up to 999. Target flag 34 clears the result.",
      "d1a211514470c8179710cb1f14e1593eeecb272ceea27a1df3f9fc9182f080e9",[...queries,statusReader,mask204]],
    [61,"fourfold-cached-power","将前面保存的威力乘以 4","Quadruple the power saved earlier",
      "「炫目游戏」的第一项效果保存施放者已损失 HP 的四分之一，至少为 1。这一项取该数值的四倍。",
      "Razzle-dazzle’s first effect saves one quarter of the caster’s missing HP, with a minimum of 1. This effect multiplies it by four.",
      "24e552759f9b0ecf213ebcba3ac9a055dbe338ba1b126aa2e693654b283c6096",[entry(6,'af6bbdd5041dd8b76c9912e0596fe041dc8990cff8ab808fe92bdc5bbcca91df')]],
    [62,"fixed-forty","固定数值 40","Fixed value of 40",
      "预览和结算均返回 40。",
      "Return 40 in preview and resolution.",
      "8300a0dc5ba93e20900711f5be7b448657a68ba63736695231eca96a3a9b78d9",[]],
    [66,"gil-choice-hp","按投掷金额选取 HP 比例","Select an HP fraction by gil wager",
      "金额 10、100、1000 对应当前 HP 的 5%、10%、15%，其他值取最大 HP 的 15%。至少 1；目标标志 34 归零。",
      "For wagers 10, 100 and 1000 use 5%, 10% and 15% of current HP. Otherwise take 15% of maximum HP. Floor at one unless target flag 34 clears it.",
      "21655c5380ea4900fb7d6870a574c767828ebe486892f02bfdf3ae5d88128ca8",[...queries,nativeState]],
    [97,"prior-third-slot","读取第三槽的结果值","Read the third slot’s result value",
      "取首条槽标签为 2 的既有结果的 +8 有符号值，未找到返回零。",
      "Read the signed value at +8 in the first result tagged as slot 2. Return zero when absent.",
      "667985e43ef12943eeb9bdac634d3cf9a88c6284941172cf26f777b1c04cb3bb",[nativeState]],
    [87,"trap-sten-needle","针刺陷阱类型","Sten Needle trap type",
      "向放置操作传入固定类型 1。",
      "Pass fixed trap type 1 to the placement operation.",
      "6b3ed41df6b971fdb929defa025301a54c7e8937dee4bf144b79689a202bfef2",[]],
    [88,"trap-silence-gas","沉默瓦斯陷阱类型","Silence Gas trap type",
      "向放置操作传入固定类型 2。",
      "Pass fixed trap type 2 to the placement operation.",
      "a7153731256a8742bf624e02f7376b420cd0854c8d9d52e898468ec071aecdb3",[]],
    [89,"trap-leech","吸血虫陷阱类型","Leech trap type",
      "向放置操作传入固定类型 3。",
      "Pass fixed trap type 3 to the placement operation.",
      "516ed9e67ea9acb7d00ebd385975388b08412ee0624ff4169dba83cb00d97da1",[]],
    [90,"trap-love-potion","媚药陷阱类型","Love Potion trap type",
      "向放置操作传入固定类型 4。",
      "Pass fixed trap type 4 to the placement operation.",
      "34f5fdfab5082d17b614a0c25f554926c93bd6632c6decf4c24a3f40ccb43c65",[]],
  ];
  for (const [value,key,zh,en,zhDetail,enDetail,digest,dependencies] of definitions) {
    const report = [13,14,69].includes(value) ? 'conditional-power.json' : 'special-value-channels.json';
    entities.register({id:'effect-value.'+key,kind:'effect-value',storage:{space:'ability.effectValue',value},
      locales:locales(zh,en,zhDetail,enDetail),evidence:[{report,consumer:code.effects.ramAddress}],
      implementation:[...dispatch,...dependencies,entry(value,digest)]});
  }
}
