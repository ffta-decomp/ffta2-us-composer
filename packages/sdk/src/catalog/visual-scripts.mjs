import { weaponAnimationFields } from './weapon-animations.mjs';
import { resultAnimationFields } from './result-animations.mjs';
import { magicResourceFields } from './visual-resources.mjs';
import { abilityNames } from './ability-names.mjs';
import { visualScripts } from './visual-script-data.mjs';

export function registerAbilityVisuals(entities, schemas, locales, proof, code) {
  const table = proof('SystemData_GetAbilityVisualEntry',0x020cb14c,68,'17c63d36ae57b8286e05d08d860c883d8d116bad374bec0fa5bffa402a76011e');
  const prepare = proof('BattleVisual_PrepareAndPlayActionAnimations',0x0207c7a0,2420,'fb82010d2a93857dd7a962e0f3c7bed36ef0d32eeb13d00a52af8354a49eb0c1');
  const load = proof('BattleScript_LoadProgramAndCreateVm',0x020da5ec,184,'11d5c8b5830aedbbf6eddc633be62fe993def253e8d647b33f12a6fd8114b831');
  const play = proof('BattleVisual_RunActionAnimationEffects',0x0207f324,6944,'c2e16371f3ae9abdae83431cc9b0a8a63c55e93f5c7dc6f21bd0c187f84a20a7');
  const contains = proof('Array_ContainsS16',0x0207c654,48,'5bd882b611fb6089b7f380fb8669caafcebb70f23622a94d41548f6ce51029c2');
  const evidence = [{report:'visual-scripts.json',consumer:prepare.ramAddress}];
  const loader = [table,prepare,load];
  entities.register({id:'code.visual-script',kind:'native-consumer',implementation:loader,evidence,
    locales:locales('装载技能表现脚本','Load ability presentation script','按技能表现记录选择 SBN 程序。','Select an SBN program from the ability presentation record.')});
  entities.register({id:'code.visual-timing',kind:'native-consumer',implementation:[table,play,contains],evidence:[{consumer:play.ramAddress}],
    locales:locales('等待动画事件','Wait for animation events','动画阶段按指定时长让出执行。','Yield the task for the configured interval at an animation stage.')});
  for (const [value,ability,sha256] of [[0,0,null],...visualScripts]) {
    const path='battle/abtanim/abt'+String(value).padStart(4,'0')+'.sbn';
    const [en,zh]=abilityNames[ability];
    const implementation=value?[...loader,{kind:'script-program',namespace:'battle.presentation',resourcePath:path,sha256}]:loader;
    entities.register({id:'visual-script.'+(value?'abt'+value:'none'),kind:'presentation-script',storage:{space:'visual.script',value},
      implementation,evidence:[{report:'visual-scripts.json',representativeAbility:ability}],
      locales:locales(value?zh+' · 表现脚本 '+value:'无条目脚本',value?en+' · presentation script '+value:'No entry script',
        value?'原版使用此脚本的技能包括「'+zh+'」。资源 '+path:'跳过此条目的脚本装载。',
        value?'Used by '+en+' in retail. Resource '+path:'Skip the script load for this entry.')});
  }
  const fields=[...weaponAnimationFields(entities,locales,proof,table,prepare,play,code),...resultAnimationFields(entities,locales,proof,table,code),...magicResourceFields(entities,locales,proof,table,prepare),{id:'script',offset:20,width:2,kind:'entity',entitySpace:'visual.script',guardEntities:['code.visual-script'],evidence,
    locales:locales('战斗表现脚本','Battle presentation script','表现模式 7 和 8 使用单独路径。','Presentation modes 7 and 8 use a separate path.')}];
  for (const [key,offset,zh,en] of [['primary',7,'主阶段','Primary stage'],['secondary',9,'第二次暂停','Secondary pause'],['tertiary',11,'第三次暂停','Tertiary pause']]) {
    const cues = key==='primary' ? [0,8,9,12,254,255] : key==='secondary' ? [0,8,9,12,255] : [0,12,255];
    for (const value of cues) {
      let cn = '匹配动画事件 '+value, english = 'Match animation event '+value;
      if (key==='primary' && value===254) {
        cn = '等待后执行主动作'; english = 'Wait before primary action';
      } else if (key==='primary' && value===255) {
        cn = '主阶段暂停角色动画'; english = 'Pause actor at primary stage';
      }
      entities.register({id:'visual-cue.'+key+'-'+value,kind:'presentation-cue',storage:{space:'visual.cue.'+key,value},
        locales:locales(cn,english,zh+'使用「'+cn+'」触发等待。',en+' uses “'+english+'” to trigger its delay.'),
        implementation:[table,play,contains],evidence:[{report:'visual-scripts.json',consumer:play.ramAddress}]});
    }
    fields.push({id:key+'.cue',offset:offset-1,width:1,kind:'entity',entitySpace:'visual.cue.'+key,
      guardEntities:['code.visual-timing'],evidence:[{consumer:play.ramAddress}],
      locales:locales(zh+'触发条件',en+' trigger','决定何时应用本阶段等待。','Selects when to apply this delay.')});
    fields.push({id:key+'.delay',offset,width:1,kind:'number',guardEntities:['code.visual-timing'],evidence:[{consumer:play.ramAddress}],
      locales:locales(zh+'等待时长',en+' delay','相应阶段触发时传给任务的等待帧数，零表示跳过等待。',
        'Frames passed to the task when this stage triggers. Zero skips the wait.')});
  }
  schemas.register({id:'abilityVisuals',tableId:5,stride:24,recordCount:822,fields});
}
