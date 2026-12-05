import { abilityHelpNames } from './ability-help-data.mjs';

export function abilityHelpField(entities, locales, proof, code) {
  const implementation = [code.abilities,
    proof('UiWindow_SetAbilityTextRequest',0x020c0154,184,'1d77c4497656f47c69621590af00d5365c5a0fb1f0141483136a5e4442c75070'),
    proof('BattleMenu_SetHelpTextRequest',0x020bd4a0,188,'0bc57d282f3bc5f45a091977671a3db0deb844650eb816659f1a5304d774dd66'),
    proof('Msg_CopyRecord',0x02084e74,232,'5b4103a9de13e7afcd704fcd0e53f092e7b271b546ee78135b5b72ef1e5f58a2'),
  ];
  const evidence = [{report:'ability-help.json',consumer:0x020c0154}];
  const guard = 'code.ability-help';
  entities.register({id:guard,kind:'native-consumer',implementation,evidence,
    locales:locales('战斗技能简述选择','Battle ability help selection',
      '读取主动技能偏移零的消息号。','Read the message ID at active ability offset zero.')});
  const space = 'ability.helpMessage';
  for (const [value,en,zh] of abilityHelpNames) {
    const record = value % 1000;
    const block = Math.floor(value/1000);
    entities.register({id:`message.help.${block}.${record}`,kind:'help-message',storage:{space,value},
      locales:locales(zh || en,en || zh,`消息组 ${block}，记录 ${record}。战斗菜单启用技能简述时读取。`,
        `Message group ${block}, record ${record}. Requested when the battle menu displays the short ability description.`),
      implementation,evidence});
  }
  return {id:'help.message',kind:'entity',entitySpace:space,offset:0,width:2,evidence,guardEntities:[guard],
    locales:locales('战斗菜单简述','Battle menu short description','启用技能简述选项时使用的消息。','Message selected when short ability descriptions are enabled.')};
}
