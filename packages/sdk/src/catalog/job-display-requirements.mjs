import { jobNames } from './job-choice-data.mjs';

export function jobDisplayRequirementField(entities, locales, proof, propertyReader) {
  const implementation = [propertyReader,
    proof('JobLabel_GetUnitTypes',0x020cb888,56,'3f190df69f0077b10e7157c593df52d14b8022c8a87c6d9fef3d0659d2878091'),
    proof('SystemData_GetUnitTypeRequirementRecord',0x020cb494,60,'3634b83b1722b224b7d49e502d0551b4ada9a1bf873feba37990fbbbcf285f50'),
    proof('ItemInfo_UpdateUnitTypeEquipmentPermissionTilemaps',0x02112384,608,'dc4f963c3ea309c754f3f98497a9c9c64b963f9d0a5253dfb5ca1fe1db196ab9'),
    proof('SaveData_GetFlag',0x020d0bf8,40,'32545fc27b58d53138fbf350d804333e963ca5cdb36795aad5d47a4ba2ab897a'),
    proof('UnitRoster_FindByProperty',0x020bae00,120,'7738829c9085d09e9efc5cbb34a93ba645b0852a6536e9251677f99db0c6dfee')];
  const evidence = [{report:'job-display-requirements.json',nativeProperty:0x87}];
  const description = ['装备说明页从此条件行读取存档标志与首个队员模板。职业 145 单独检查模板 7 是否在队。',
    'The equipment info page reads the save flag and first party template from this row. Job 145 checks directly for template 7.'];
  // The labels describe the original rows; edited projects can change the job offered by a row.
  const originalJobs = [
    0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,0,
    34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,141,142,143,144,
  ];
  for (let value=0;value<256;value++) {
    const row = Math.min(value,65);
    const job = originalJobs[row];
    const [en,zh] = job ? jobNames[job] : ['no retail job','原版无对应职业'];
    const aliasZh = value>65 ? '，别名 '+value : '';
    const aliasEn = value>65 ? ', alias '+value : '';
    entities.register({id:'job-display.condition-'+value,kind:'job-display-condition',
      storage:{space:'job.displayCondition',value},implementation,evidence,
      locales:locales(zh+' · 条件行 '+row+aliasZh,en+' · condition row '+row+aliasEn,...description)});
  }
  return {id:'equipment.displayCondition',kind:'entity',offset:65,width:1,entitySpace:'job.displayCondition',
    guardEntities:['job-display.condition-0'],evidence,locales:locales('装备说明的职业显示条件','Job visibility in equipment info',...description)};
}
