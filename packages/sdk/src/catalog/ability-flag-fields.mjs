export function abilityFlagFields(entities, locales, proof, code) {
  const definitions = [
    ['learning.primaryDefault',0,'主技能组默认习得','Learn by default in primary group',
      '单位换型或从模板学习时，主技能组内带此标志的技能写入已学进度。强制处理模式覆盖此开关。',
      'Type changes and template learning mark flagged primary-group skills as learned. Forced updates bypass this flag.',[
        proof('Unit_SetPrimaryAbilityLearning',0x20b851c,296,'a9882e31a0d4944dfb639cc258a42fadccb2bde92d42ba307e462d62ccee1915'),
        proof('Unit_SetAbilityLearned',0x20b82fc,432,'fee9aa5b34c568f44914285a6a5003a80884b52ba55818354f4566ed98ca5639'),
        proof('Unit_LearnPrimaryAbilities',0x20b8644,16,'d9005e2f3054e09c452dcb3dfd547b9f9e6f77e517b045ff8415cebb0ccdd577'),
        proof('Unit_ClearPrimaryAbilityLearning',0x20b8654,16,'e0c6408f3feb0cf02ca96ebb4dd6d0927bef1c622fe46fb30246372da4da7358'),
      ],'primary-ability-learning.json'],
    ['target.includeCaster',1,'允许施放者成为目标','Allow the caster as a target',
      '施放者在范围内且符合目标条件时，也可以受到这招的效果。',
      'The caster can be affected if they are in the area and meet the targeting rules.',[
        proof('Battle_ClassifyAiAbilityTargetEligibility',0x20c0e98,264,'9c9d7f4f965a23cbd90ea6ec3dfc1e1470665d162f606577121548406535260b'),
        proof('Battle_CollectAbilityTargetUnits',0x2072804,588,'e0f1f7334bf9481e6186440596d5ae411faf16baab2c74b78394840bd9b7bfc6'),
        proof('Battle_TestAbilityTargetArea',0x2071d24,1604,'363e274bda300dca0755ab602e427afee64924ea80a0ca1d6c55e1371eb0310b'),
        proof('Battle_ResolveActionResults',0x2077520,11528,'c53499702d12b1cc3ce5eba4f01aa1791b8b5e99537815f7e5e95752c94aa774'),
      ],'caster-target.json'],
    ['visual.undeadReaction',2,'不死单位的结果动作','Undead result animation',
      '目标职业具备不死属性时，优先选取动作 19。单位状态 2 优先屏蔽动作。此字段的已验证用途是结果表现。',
      'Select animation 19 for an undead job. Unit state 2 suppresses the animation first. Verified in result presentation.',[
        proof('Unit_GetAbilityResultAnimationId',0x2062df8,164,'7cd5b5588750b6a2e029ff80173259235bb140ab1e672b3189ce422854082787'),
        proof('BattleResult_BuildUnitPresentation',0x20758d8,1640,'06081753f14aa80bd8a78e5e1ee38affb34b90b7678f42c368395e451fd0554d'),
      ],'result-animations.json'],
    ['learning.blueEnabled',4,'蓝魔法学习来源','Blue Magick learning source',
      '开启后返回本记录的可学习技能，结算时再检查受击单位的学习被动及状态。',
      'Expose the learned ability from this record. Resolution checks the affected unit’s learning passive and status.',[
        proof('Ability_GetLearnedAbilityId',0x20474f8,32,'c824d959913fc32d45077efbb74e5059c26f58616bd8c4f858c8b91704449d64'),
        proof('BattleVisual_LearnAbilitiesAndAppendNotifications',0x207bac4,312,'4367f00a89c338f08ff1600194a184f09ca58db88191a5802e706f30be9b0e1c'),
      ]],
    ['ai.restrictedList',5,'纳入受限技能候选','Include in restricted ability lists',
      '供受限 AI 候选及模式 0 的技能列表筛选。',
      'Pass the restricted AI filter and the mode-zero loadout list filter.',[
        proof('Ability_PassesRestrictedAiAbilityFilter',0x2045728,32,'6b204799f19c4bdac24cd886e951d428ec4786cb82802f5eeb6c704510a8d94c'),
        proof('Unit_BuildFilteredLoadoutAbilityRows',0x20b7504,424,'41cadd42abd45870b89468401efe19a13f200886578b5610a170c41b2c9e7f75'),
        proof('Battle_BuildFilteredAiAbilityList',0x20c3f30,480,'65c982c55c4686ce192ada2e56f205a4730509b9f2bf6e4365d1c2583b4f80e5'),
      ]],
    ['target.reflectable',7,'可被反射','Reflectable',
      '有反射能力的目标可以把这招弹回施放者。施放者若能无视反射，仍对原目标判定命中和效果。',
      'Targets with Reflect can bounce this ability back to the caster. Casters who bypass Reflect resolve hit and effect checks against the original target.',[
        proof('Ability_IsReflectable',0x20456ec,32,'ae54085f4e1e63efb915499d074ff0d6bb18f61677b8ca6bd808250fe67c4dec'),
        proof('Unit_CanReflectAbilities',0x20635a4,44,'57565f78afdd09953f3851350d1c14316a90a4af5a0e921e47d1a49d3eb4e701'),
        proof('Unit_IgnoresAbilityReflection',0x20634c8,36,'7e68ac2a395eba41d793c8b5eec26c024476720aa3d7d7368ea4740b529fbbad'),
        proof('Unit_EquipmentArrayContainsId',0x205e9f4,60,'62ad8e558870fc1438b58b90e8dca398a8fe27a8f458cd2aca92c4d0ff58c66f'),
        proof('Unit_TestFlag',0x20635d0,28,'e855ff98ddfae67a065244eb3423cdcc63e3b7882d15b0496c5e29121e678d77'),
        proof('Battle_ResolveActionResults',0x2077520,11528,'c53499702d12b1cc3ce5eba4f01aa1791b8b5e99537815f7e5e95752c94aa774'),
        proof('Battle_ExcludeAiReflectedAbilityTarget',0x20c6374,120,'0a9bc834dc1eb2734a015d74865282a83869db561da0748bce5933c10144951f'),
      ],'reflection.json'],
    ['menu.magickFrenzyCandidate',8,'可用于魔法爆击和连续魔法','Available to Magick Frenzy and Doublecast',
      '这招可以进入「魔法爆击」和「连续魔法」的选技菜单。角色须满足习得与施放条件才能选用。',
      'This spell can appear in the Magick Frenzy and Doublecast menus. The caster must meet its learning and casting requirements to select it.',[
        proof('Ability_AllowsAiReferenceAbilityComparison',0x2046e88,32,'ef94ff29a25a49f6d9e374963f969e8b417290a3b6f614b83642cbbf3ec9e35d'),
        proof('Unit_BuildFilteredLoadoutAbilityRows',0x20b7504,424,'41cadd42abd45870b89468401efe19a13f200886578b5610a170c41b2c9e7f75'),
        proof('Battle_PrependUnmarkedReferenceComparableAiAbilityEntries',0x20ca010,112,'98e8a60b66c31cf8e86ae0e16a1502fb27c197e03c3c915124ecc4334a608bd6'),
      ]],
    ['menu.allowRestrictedUnit',10,'允许敌人、访客或失控角色选用','Available to enemies, guests and disoriented units',
      '战斗菜单筛选时，敌人、访客，以及处于混乱或魅惑的角色可以选用这招。青蛙、封印和失忆状态仍会排除这招。',
      'In filtered battle menus, enemies, guests, Confused units and Charmed units can use this ability. Toad, Disable and Addle still exclude it.',[
        proof('Unit_TestAbilityRowInclusion',0x20b671c,404,'c42df099ec9f6a37c91a423e3c384e018b49676232eebe0def37901b82ec7124'),
        proof('Unit_BuildAbilityRows',0x20b6b4c,1024,'262ce94659b51e4a9825ef9b3e323b395d5639a1531ba946db497ae059dee97d'),
      ],'restricted-ability-rows.json'],
    ['script.unnamedAbilityMarker',15,'无名技能的脚本查询标志','Script marker on unnamed abilities',
      '原版在技能 259 至 269 上置位。脚本可查询此标志，实战用途待确认。',
      'Set on retail skills 259 through 269. Scripts can query this marker. Its gameplay use remains unverified.',[
        code.queries,
      ],'script-ability-marker.json'],
    ['target.skipTileOccupant',19,'中心格可以为空','Can aim at an empty tile',
      '可以把空格或站着不合格单位的格子选为中心。确认施放时，游戏仍会查找范围内符合目标条件的单位。',
      'The center can be empty or occupied by an ineligible unit. On confirmation, the game still checks the area for eligible units.',[
        proof('Ability_SkipsTargetTileOccupantRequirement',0x2046f7c,92,'938b35582e9b06a2d7b40176803bc1efc7e41675147b9ca3a42e6e9d5eadf703'),
        proof('Battle_TestAbilityTargetArea',0x2071d24,1604,'363e274bda300dca0755ab602e427afee64924ea80a0ca1d6c55e1371eb0310b'),
        proof('Battle_SelectAiAbilityTargetPosition',0x20c7f58,744,'27de711e6073f50addaa508d08c3c609a2977d5e8b2be6b39787ab3048dabda8'),
      ],'target-tile-occupancy.json'],
    ['power.directionalMultiplier',28,'按目标朝向调整基础伤害倍率','Scale base damage by approach direction',
      '在共用数值脚本对应分支，关闭时乘 1.5。开启后正面乘 1、侧面乘 1.5、背面乘 2。目标被动及体型可以覆盖方向。',
      'In the shared value-script branch, use ×1.5 when disabled. When enabled, front uses ×1, side ×1.5 and rear ×2, subject to target passive and footprint overrides.',[
        code.queries,
        proof('Unit_GetBattleSlotProperty',0x020b5424,48,'e25d390c189ac0f1af93c187b22d97ef52d86996482e06a638bcdea5f4151cf2'),
        proof('Unit_GetDataProperty',0x020b6140,120,'3790bd1aee14110b1b0e3402ac8a5a40ab17489d82417715425c5cec0e25c7ff'),
        proof('Unit_GetProperty',0x020b4e18,584,'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652'),
        {kind:'script-entry',namespace:'battlecalc.value',resourcePath:'battle/calc/v_calc.sbn',functionId:1,
          sha256:'08de7d368f9443a4f7f998449f02894b101ec3ca627754cee256bc1e535fb8cd'},
      ],'directional-damage-flag.json'],
    ['ai.negateTargetEstimate',27,'自身主数值估计取目标相反数','Negate target primary estimate for self',
      '候选评分以目标主数值的相反数写入自身主数值估计。','Write the negative target primary estimate into the candidate’s self primary estimate.',[
        proof('Ability_UsesNegatedTargetValueForAiSelfEvaluation',0x2046f5c,32,'9537f5b6056a43b0ce17ed1fee481aa1d287a128c5b5c0ad868f5c05672862fb'),
        proof('Battle_BuildAiActionCandidatesForUnits',0x20c670c,2588,'8bf393297bb3d7b4e2d0322939a68b1a7383672302bc4694ae81bfec8a5ecc86'),
        proof('BattleResult_SumSelfValueChanges',0x2070564,204,'dac4b1537a68c71d6e5c097fb601e5b260cd8c4edf673c464826b307df9debd8'),
      ]],
  ];
  const fields = [];
  for (const [id,bit,zh,en,zhDetail,enDetail,bindings,report] of definitions) {
    const guard = 'code.ability-flag-'+bit;
    const evidence = [{report:report ?? (bit >= 24 ? 'ai-candidate-flags.json' : 'ability-flag-readers.json'),consumer:bindings[0].ramAddress}];
    const labels = locales(zh,en,zhDetail,enDetail);
    entities.register({id:guard,kind:'native-consumer',evidence,locales:labels,implementation:[code.abilities,...bindings]});
    fields.push({id,kind:'boolean',offset:32+Math.floor(bit/8),width:1,bitOffset:bit%8,bitLength:1,
      guardEntities:[guard],evidence,locales:labels});
    if (id === 'learning.blueEnabled') {
      fields.push({id:'learning.blueAbility',kind:'entity',offset:50,width:2,entitySpace:'ability.identity',
        guardEntities:[guard],evidence,locales:locales('受击后可习得的技能','Ability learned on hit',
          '蓝魔法学习来源已开启时读取。零表示没有可习得技能。','Read when Blue Magick learning is enabled. Zero means no ability to learn.')});
    }
  }
  return fields;
}
