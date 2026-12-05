import { jobNames } from './job-choice-data.mjs';
import { originalMembers, learningConsumers } from './item-learning-data.mjs';

export function registerItemLearning(entities, schemas, locales, code) {
  const implementation = [...learningConsumers, code.items, code.types, code.groupFind, code.learning];
  const evidence = [{report:'item-learning.json',consumer:0x020efde8}];
  const guardEntities = ['code.item-learning'];
  entities.register({id:guardEntities[0],kind:'native-consumer',implementation,evidence,
    locales:locales('生成装备学习行','Build equipment learning rows',
      '按装备槽读取技能和职业标签。','Read the ability and job label from each equipment slot.')});
  originalMembers.forEach((members,value) => {
    const names = members.filter(Boolean).map(id=>jobNames[id]);
    const label = (language,empty) => [...new Set(names.map(n=>n[language].trim()).filter(Boolean))].join(' / ') || empty;
    entities.register({id:'job-label.'+value,kind:'job-label',storage:{space:'equipment.jobLabel',value},implementation,evidence,
      locales:locales(label(1,'空职业标签')+' · '+value,label(0,'Empty job label')+' · '+value,
        '名称取自原版候选职业。当前映射见职业标签表。','Named for the original candidate jobs. Current members are in the job label table.')});
  });
  function field(id,offset,width,entitySpace,zh,en,zhHelp,enHelp) {
    return {id,offset,width,entitySpace,kind:'entity',evidence,guardEntities,locales:locales(zh,en,zhHelp,enHelp)};
  }
  schemas.register({id:'jobLabels',tableId:36,stride:4,recordCount:58,fields:
    Array.from({length:4},(_,i)=>field('jobs.'+i,i,1,'unit.type','候选职业 '+(i+1),'Candidate job '+(i+1),
      '查找主动技能时依次检查四个职业的主技能组。','Active ability lookup checks the primary command sets of the four jobs in order.'))});
  const fields=[];
  for (let i=0;i<3;i++) {
    fields.push(field('learning.'+i+'.label',27+i,1,'equipment.jobLabel','学习槽 '+(i+1)+' 职业标签','Learning slot '+(i+1)+' job label',
      '同槽的职业标签参与学习进度查询。','Job label supplied to the learning progress lookup for this slot.'),
      field('learning.'+i+'.ability',30+2*i,2,'ability.identity','学习槽 '+(i+1)+' 技能','Learning slot '+(i+1)+' ability',
      '空技能会跳过，后续非空槽仍生成学习行。','An empty ability is skipped. Later occupied slots still produce rows.'));
  }
  return fields;
}
