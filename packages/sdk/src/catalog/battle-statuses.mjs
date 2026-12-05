import {statusNames} from './callback-context-data.mjs';

const descriptions = new Map([
  [1,['单位处于战斗不能状态。复活类效果会检查这一状态。','The unit is knocked out. Revival effects check this state.']],
  [2,['单位处于独立的 HP0 状态。部分目标规则与战斗不能分别检查。','The unit has the distinct 0 HP state. Some target rules check it independently of KO.']],
  [4,['单位会再次获得行动机会。','The unit gains another opportunity to act.']],
  [6,['轮到单位行动时自动回复 HP。','The unit recovers HP when its turn begins.']],
  [8,['可将允许反射的技能改投施放者。施放者的反射贯通可绕过这一效果。','Reflectable abilities can be redirected to the caster. A caster with Pierce bypasses this effect.']],
  [9,['单位处于石化状态，部分战斗与习得路径据此跳过该单位。','The unit is petrified. Some battle and learning paths exclude it.']],
  [14,['多数技能无法锁定透明的单位。具有潜伏无效的施放者或具备特例的技能可以作用于它。','Most abilities cannot target an invisible unit. Reveal and certain ability-specific exceptions allow targeting.']],
  [28,['沉默影响依赖法术的指令。技能可配置为通过沉默检查。','Silence affects spell-dependent commands. Abilities may be configured to pass the silence check.']],
]);

export function registerBattleStatuses(entities, locales, proof) {
  const check = proof('Unit_TestFlagSafe',0x020b5980,40,'83e71cb23df774b261b4e7bfea7af5c5692e2b8197cf69ff6df73f1649511fbe');
  for (const [flag,[english,chinese]] of statusNames.entries()) {
    const [zh,en] = descriptions.get(flag) ?? ['战斗状态。施加、解除和免疫条件由当前技能决定。',
      'Battle status. Application, removal and immunity depend on the ability.'];
    entities.register({
      id:'battle-status.'+flag, kind:'battle-status', storage:{space:'battle.status',value:flag},
      locales:locales(chinese==='—' ? '未命名状态 '+flag : chinese,
        english==='-' ? 'Unnamed status '+flag : english, zh, en),
      evidence:[{report:'status-writes.md',flag,consumer:check.ramAddress}], implementation:[check],
    });
  }
}
