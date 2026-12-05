import { jobNames, templateNames } from './job-choice-data.mjs';

export function templateDialogueFields(entities,locales,proof,propertyReader) {
  const evidence = [{report:'template-dialogue.json'}];
  const lookup = proof('UnitTemplate_GetData',0x020caff0,60,'19856f84bd8dc515b825963b01ca522ab4e1da21555a40c4ce79267524823650');
  const names = [lookup,
    proof('UnitTemplate_GetNameString',0x020badac,40,'5b44adb0d6f78325a9377daeb8428a5205a7e05dc359ff2ff4a7c30c253269eb'),
    proof('Msg_GetString',0x020850f8,300,'a3fbadcc62d4a3da69a69e52820e50aee7e18ad4209d224e3d948f3437c81662')];
  const unitProperty = proof('Unit_GetDataProperty',0x020b6140,120,'3790bd1aee14110b1b0e3402ac8a5a40ab17489d82417715425c5cec0e25c7ff');
  const roles = [lookup,propertyReader,unitProperty,
    {cpu:'arm9',segment:'overlay',overlayId:11,namespace:'arm9.overlay011',symbol:'PartyMenu_HandleUnitRecordActionMessage',
      ramAddress:0x2133140,size:1468,sha256:'e49f396160e578f34e2854e06bc3675623471254d1fc49066a5c4d429e0cd57e'},

    proof('EventMessage_IsUnitEligibleForGroup40Message',0x0209b99c,304,'ded0b6a5f1cde4c334d8cd615f2142a7b17163b17a7db8c0968b04ef1b4a6bb8'),
    proof('EventMessage_StartGroup40UnitMessageTask',0x0209bacc,460,'0738aedeb6bffbc4738ec9e5002553c7f582efb69279fabe92ba6383d390b550'),
    proof('EventMessage_StartGroup51UnitMessageTask',0x0209bed8,472,'2d372edd64e2ad1aeddb2133e3d1070e192a5199fd0f1b849b506c0c7db80a13')];
  const soundProof = [lookup,propertyReader,unitProperty,
    proof('BattleVisual_RunUnitHideOrEffectSequence',0x0208158c,532,'0849d98dd0c9474899b53d8f16d398d9da79e194ce27c9af5b07050fc256f8b0'),
    proof('UnitActor_RunDisplacementTask',0x0205a7ac,1776,'041dd74db7c24217414b9d45a3ddd537f45f403cf0cf3aa8463c80f35f53d7d1'),
    proof('Sound_PlayBattleEffect',0x020a2b0c,36,'395bda7520d902e22cc73a2ce103e3ac61d45a0ea847a3ac626b27de44eec3a9'),
    proof('SndPlayer_Start',0x02042460,140,'9e37754c53aa00e30d8e6d52826856b8aee5bf895c3ad7e411a95565c24802e5')];
  const unitEvidence = [{report:'unit-sound-dialogue.json'}];
  const soundDescription = ['退场或特效流程向战斗音效播放器传入此序列。具名单位优先读取模板。',
    'The hide or effect sequence passes this sequence to the battle sound player. Named units use their template.'];
  for (const [value,job] of [[0,1],[1,14],[2,24],[3,44],[4,34],[5,54],[6,58],[7,62],[8,69],[9,66],[10,92],[66,72]]) {
    const [en,zh] = jobNames[job];
    entities.register({id:'unit.sound-'+value,kind:'unit-battle-sound',storage:{space:'unit.sound',value},
      implementation:soundProof,evidence:unitEvidence,
      locales:locales(zh+'使用的战斗音效',en+' battle sound',...soundDescription)});
  }
  for (const [value,job] of [[0,0],[1,1],[4,14],[7,24],[10,34],[13,44],[16,54],[19,58]]) {
    const [en,zh] = jobNames[job];
    entities.register({id:'job.dialogue-'+value,kind:'job-dialogue',storage:{space:'job.dialogue',value},
      implementation:roles,evidence:unitEvidence,locales:locales(value?zh+'使用的对白组':'默认对白值',
        value?en+' dialogue group':'Default dialogue value','组 40 的通用单位从此起点抽取三条对白之一。',
        'For a generic unit the group 40 message task picks one of three lines from this base.')});
  }
  const nameDescription = ['原版模板将此消息 ID 传给名称读取函数。','The template passes this message ID to the name lookup.'];
  const roleDescription = ['选择单位对白变体。组 40 的资格检查要求非零；组 51 另按角色值计算消息号。',
    'Selects a unit dialogue variant. Group 40 eligibility requires a nonzero value. Group 51 computes its message ID separately.'];
  const seen = new Set();
  for (const [value,en,zh] of templateNames) {
    if (seen.has(value)) continue;
    seen.add(value);
    entities.register({id:'template.name-'+value,kind:'template-name',storage:{space:'template.name',value},
      implementation:names,evidence,locales:locales(zh.trim() || '空白名称',en.trim() || 'Blank name',...nameDescription)});
  }
  // Representative original template for each role, observed at property 0xb5.
  for (const [value,row] of [[0,0],[22,1],[23,2],[24,3],[25,4],[26,5],[27,6],[28,7],[29,8],[30,58]]) {
    const [,en,zh] = templateNames[row];
    entities.register({id:'template.dialogue-'+value,kind:'template-dialogue',storage:{space:'template.dialogue',value},
      implementation:roles,evidence,locales:locales(value?zh+'的对白':'默认对白值',value?en+' dialogue':'Default dialogue value',...roleDescription)});
  }
  const sound = {id:'battle.sound',kind:'entity',width:1,entitySpace:'unit.sound',guardEntities:['unit.sound-0'],
    evidence:unitEvidence,locales:locales('退场与特效音效','Hide and effect sound',...soundDescription)};
  const permission = [propertyReader,unitProperty,
    proof('Unit_HasItemClassPermissionOverride',0x020b51d4,128,'bda84b811e2738dcfff52e5b406a4a34f24167e9c8a5a833540efcda8b8983b4'),
    proof('Unit_CheckEquipment',0x020ef574,200,'5994de934f9ffc48fe6ce0133dfe40facb07a69f41d27be4b8986f473c83e7f7')];
  const generator = proof('Unit_GenerateNameMessageId',0x020b92f4,108,'e416dde48482105a26291ac6dcebd3871eb7bb9308c2af44e4e787045068b3ae');
  for (const [value,zh,en,first,last] of [[0,'阿特','Arte',68,265],[1,'阿希亚','Acia',281,429],[2,'阿克艾特','Arkhet',445,648]]) {
    entities.register({id:'job.name-pool-'+value,kind:'job-name-pool',storage:{space:'job.namePool',value},
      implementation:[...permission,generator],evidence:unitEvidence,
      locales:locales(zh+'起始的名字组',en+' name pool',
        '从消息 '+first+'–'+last+' 抽取名字。'+(value===1?'该职业自动取得装备类别特许。':'具名单位可另由模板取得装备类别特许。'),
        'Pick a name from messages '+first+'–'+last+'. '+(value===1?'The job grants the equipment class override.':'Named units can receive the equipment class override from their template.'))});
  }
  const jobFields = [{...sound,offset:49},
    {id:'identity.namePool',offset:51,width:1,kind:'entity',entitySpace:'job.namePool',guardEntities:['job.name-pool-0'],
      evidence:unitEvidence,locales:locales('随机名字组与装备类别特许','Random name pool and equipment class override',
        '决定生成名字的范围。第二组另开启装备类别特许。','Select the generated name pool. The second pool also grants the equipment class override.')},

    {id:'dialogue.role',kind:'entity',offset:62,width:1,entitySpace:'job.dialogue',guardEntities:['job.dialogue-0'],
      evidence:unitEvidence,locales:locales('通用单位对白','Generic unit dialogue',...roleDescription)}];
  const templateFields = [{...sound,offset:19},
    {id:'name.message',kind:'entity',offset:16,width:2,entitySpace:'template.name',guardEntities:['template.name-0'],evidence,
      locales:locales('显示名称','Display name',...nameDescription)},
    {id:'dialogue.role',kind:'entity',offset:0,width:1,entitySpace:'template.dialogue',guardEntities:['template.dialogue-0'],evidence,
      locales:locales('角色对白','Character dialogue',...roleDescription)},
  ];
  return {jobFields,templateFields};
}
