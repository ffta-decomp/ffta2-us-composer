import { flagJobs, jobNames, templateNames } from './job-choice-data.mjs';
import { learningGroups } from './learning-groups.mjs';

export function registerJobChoices(entities, schemas, locales, code) {
  const overlay = {cpu:'arm9',overlayId:11,namespace:'arm9.overlay011'};
  const main = {cpu:'arm9',namespace:'arm9.main'};
  const implementation = [
    {...overlay,symbol:'PartyMenu_BuildUnitTypeRows',ramAddress:0x0213bd20,size:1764,sha256:'8d596257a7148dce6bd476af2e0873dbbc9227142e8cc396a70b45fa856d0e1a'},
    {...overlay,symbol:'PartyMenu_CompareUnitTypeRows',ramAddress:0x0213bbf8,size:60,sha256:'d4a43ecaf789c98dd295ea1db1f50b1eefe22d49db5a01e0a8e53590acfcad7c'},
    {...main,symbol:'Unit_SummarizeAbilityGroupLearning',ramAddress:0x020b7c40,size:468,sha256:'3fff4b0c7b8c4a730091d69ae28253a677330f8d7280bf2b23f7713a05d9bf51'},
    {...main,symbol:'SystemData_GetUnitTypeRequirementRecord',ramAddress:0x020cb494,size:60,sha256:'3634b83b1722b224b7d49e502d0551b4ada9a1bf873feba37990fbbbcf285f50'},
    {...main,symbol:'SaveData_GetFlag',ramAddress:0x020d0bf8,size:40,sha256:'32545fc27b58d53138fbf350d804333e963ca5cdb36795aad5d47a4ba2ab897a'},
    {...main,symbol:'UnitTemplate_GetNameString',ramAddress:0x020badac,size:40,sha256:'5b44adb0d6f78325a9377daeb8428a5205a7e05dc359ff2ff4a7c30c253269eb'},
    code.types,code.groupTypeCheck,code.abilityRows,
  ];
  const evidence = [{report:'ability-group-ranges.json',consumer:0x0213bd20}];
  entities.register({id:'code.job-choice',kind:'native-consumer',implementation,evidence,
    locales:locales('判定转职选项','Evaluate job choices','按模板、习得数和存档标志检查职业选项。',
      'Check template restrictions, mastery counts and save flags for the job choice.')});
  function add(id,kind,space,value,zh,en,descriptionZh,descriptionEn) {
    entities.register({id,kind,storage:{space,value},implementation,evidence,
      locales:locales(zh,en,descriptionZh,descriptionEn)});
  }
  for (const [i,[en,zh]] of jobNames.entries()) {
    add('unit-type.'+i,'unit-type','unit.type',i,i===0?'空职业':(zh.trim()||'未命名职业')+' · '+i,
      i===0?'Empty job':(en.trim()||'Unnamed job')+' · '+i,'职业与单位类型表的记录。','Record in the job and unit type table.');
  }
  for (const [i,[message,en,zh]] of templateNames.entries()) {
    add('unit-template.'+i,'unit-template','unit.template',i,i===0?'空模板条件':(zh.trim()||'未命名模板')+' · '+i,
      i===0?'Empty template condition':(en.trim()||'Unnamed template')+' · '+i,
      '名称来自单位模板的消息 '+message+'。两模板槽均为空时允许任意模板。',
      'Name from template message '+message+'. Two empty slots permit every template.');
  }
  for (const [flag,jobs] of flagJobs) {
    const zh=jobs.map(id=>id ? jobNames[id][1] : '空职业行').join('／');
    const en=jobs.map(id=>id ? jobNames[id][0] : 'empty job row').join(' / ');
    add('job-flag.'+flag,'job-choice-flag','jobChoice.flag',flag,flag?'显示'+zh+'的转职选项':'无存档标志要求',
      flag?'Reveal job choice ('+en+')':'No save flag required',
      '标志未开启时隐藏名称并禁用转职行，已开启后继续检查其余条件。',
      'A clear nonzero flag hides the job name and disables the choice. A set flag permits subsequent checks.');
  }
  for (const [id,members] of [[0,[]],...learningGroups]) {
    const zh=members.slice(0,2).map(m=>m[2]).join('／');
    const en=members.slice(0,2).map(m=>m[1]).join(' / ');
    add('unit-group.'+id,'unit-group','unit.group',id,id?'单位组 · '+zh:'无单位组',id?'Unit group · '+en:'No unit group',
      '职业记录的单位组，供转职及技能组资格检查使用。','Job unit group used for job changes and command set eligibility.');
  }
  const guardEntities=['code.job-choice'];
  function field(id,offset,width,space,zh,en,descriptionZh,descriptionEn) {
    return {id,offset,width,kind:space?'entity':'number',...(space?{entitySpace:space}:{}),guardEntities,evidence,
      locales:locales(zh,en,descriptionZh,descriptionEn)};
  }
  const fields=[
    field('unlock.flag',0,2,'jobChoice.flag','转职解锁标志','Job unlock flag','控制职业名称显示和转职资格。','Controls job visibility and selection.'),
    field('menu.order',2,1,null,'菜单排序值','Menu sort order','升序，同值按行编号排序。','Ascending, with ties broken by row index.'),
    field('job',3,1,'unit.type','可选职业','Offered job','本行提供的职业。','The job offered by this row.'),
  ];
  for (const slot of [0,1]) {
    fields.push(field('templates.'+slot,4+slot,1,'unit.template','允许模板 '+(slot+1),'Allowed template '+(slot+1),
      '两槽中任一非零模板匹配即可通过模板检查。','Either matching nonzero template passes the template check.'));
    fields.push(field('requiredSet.'+slot,6+2*slot,1,'abilityGroup.identity','前置技能组 '+(slot+1),'Required command set '+(slot+1),
      '技能组和数量均非零时检查习得数。','Check mastery when both the command set and count are nonzero.'));
    fields.push(field('masteryCount.'+slot,7+2*slot,1,null,'最低习得数 '+(slot+1),'Minimum mastered abilities '+(slot+1),
      '该组中已习得的技能数达到此值时通过。','Pass with at least this many mastered abilities in the set.'));
  }
  schemas.register({id:'jobChoices',tableId:19,stride:12,recordCount:66,fields});
}
