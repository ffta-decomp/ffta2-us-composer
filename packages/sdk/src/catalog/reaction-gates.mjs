export function reactionGateFields(entities, locales, proof, code) {
  const check = proof('Battle_CheckReactionAbilityWithFlagSet', 0x020636dc, 1540,
    'bf712ca18f7201319122b816306c84c31ac1f9285b2ab4e2864cab9fe24aa109');
  const definitions = [
    ['bypass',32,6,0x02063874,'跳过反应资格检查中的全部反应','Suppress all reactions in the eligibility check',
      '选择反应技能后，原生资格检查对本次攻击返回不可反应。','The eligibility check rejects this attack after selecting the reaction.'],
    ['magickCounter',33,4,0x02063968,'可触发魔法返','Allows Magick Counter',
      '反应者还须付得起本技能的费用。用 HP 支付时，支付后至少剩 1 HP。','The reactor must cover the ability cost. HP payment must leave at least 1 HP.'],
    ['stickyFingers',33,5,0x020639f4,'可触发抓住','Allows Sticky Fingers',
      '抓住检查本攻击标志，并要求施放者未战斗不能。','Sticky Fingers checks this attack flag and requires the attacker to be conscious.'],
    ['absorbMp',33,6,0x02063a10,'可触发使用MP吸收','Allows Absorb MP',
      '使用MP吸收在共同资格检查之后读取此位。','Absorb MP tests this bit after the shared eligibility checks.'],
    ['suppressCounter',34,2,0x02063b50,'禁止反击类反应','Suppress counter-family reactions',
      '覆盖允许反击位，对反击、反击击退、伺反、肉斩骨断生效。','Overrides counter eligibility for Counter, Blink Counter, Strike Back and Bonecrusher.'],
    ['allowCounter',35,5,0x02063b38,'允许反击类反应','Allow counter-family reactions',
      '允许反击和反击击退。伺反与肉斩骨断还要求技能为普通攻击 799。','Allows Counter and Blink Counter. Strike Back and Bonecrusher additionally require basic attack 799.'],
  ];
  entities.register({id:'code.reaction-eligibility', kind:'native-consumer',
    implementation:[code.abilities, check],
    evidence:[{report:'reaction-gates.json', consumer:check.ramAddress}],
    locales:locales('检查反应资格','Check reaction eligibility',
      '预览、AI 与战斗共用的反应检查。','Reaction check shared by previews, AI and combat.')});
  return definitions.map(([key,offset,bitOffset,consumer,zh,en,zhDescription,enDescription]) => {
    const guardEntities = ['code.reaction-eligibility'];
    if (key === 'magickCounter') guardEntities.push('code.ability-cost');
    return {id:'reaction.' + key, offset, width:1, bitOffset, bitLength:1, kind:'boolean',
      guardEntities, evidence:[{report:'reaction-gates.json', consumer}],
      locales:locales(zh,en,zhDescription,enDescription)};
  });
}
