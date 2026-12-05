import { abilityGroupNames } from './ability-group-data.mjs';
import { learningGroups } from './learning-groups.mjs';

export function registerAbilityGroups(entities, schemas, locales, code) {
  const report = 'ability-group-ranges.json';
  const rowOverlay = {cpu:'arm9',overlayId:11,segment:'overlay',namespace:'arm9.overlay011'};
  const overlayBuild = {...rowOverlay,symbol:'PartyMenu_BuildAbilityGroupRows',ramAddress:0x0213afcc,size:1472,
    sha256:'e58abf8b05d04e446c1ac7949648935d9f7df1c92b1fb99d490714338a3adda8'};
  const overlaySort = {...rowOverlay,symbol:'PartyMenu_CompareAbilityGroupRows',ramAddress:0x0213af3c,size:92,
    sha256:'5d87cede0c00cfe003a1f0070675c4a45a6901f799083e863287aa9867fec02a'};
  const rangeBindings = [code.group,code.groupFind,code.entry,code.abilityRows,code.groupCompatible];
  const maskBindings = [code.group,code.groupCompatible,code.groupTypeCheck,code.copyGroupMask,overlayBuild];
  const guards = [
    ['group-range','查找组内技能条目','Find entries within a command set',rangeBindings],
    ['group-mask','检查技能组的单位资格','Check command set membership',maskBindings],
    ['group-sort','比较技能组菜单顺序','Compare command set menu order',[code.group,overlaySort]],
  ];
  for (const [key,zh,en,implementation] of guards) entities.register({
    id:'code.'+key,kind:'native-consumer',implementation,evidence:[{report}],
    locales:locales(zh,en,zh,en),
  });
  for (const [value,[english,chinese]] of abilityGroupNames.entries()) {
    const named = text => text.trim() && !['-','—'].includes(text.trim());
    entities.register({id:'command-set.message-'+(2000+value),kind:'command-set',
      storage:{space:'abilityGroup.identity',value},implementation:[code.types,code.group,overlayBuild],
      locales:locales(value===0?'无技能组':named(chinese)?chinese:'未命名技能组 '+value,
        value===0?'No command set':named(english)?english:'Unnamed command set '+value,
        '菜单使用此组的起止条目建立技能列表。','The menu reads this group’s inclusive entry range.'),
      evidence:[{report,messageId:2000+value}]});
  }
  for (let value=0;value<=721;value++) {
    entities.register({id:'command-entry.'+value,kind:'command-entry',
      storage:{space:'abilityGroup.entryIndex',value},implementation:rangeBindings,
      locales:locales(`条目 ${value}`,
        `Entry ${value}`,
        '引用技能条目表的位置。条目编辑后仍指向同一位置。','References the same entry position even when its ability is edited.'),
      evidence:[{report,retailEntry:value}]});
  }
  const fields=['first','last'].map((key,i)=>({id:'entries.'+key,offset:2*i,width:2,kind:'entity',
    entitySpace:'abilityGroup.entryIndex',guardEntities:['code.group-range'],evidence:[{report}],
    locales:locales(i?'末条目（含）':'首条目',i?'Last entry (inclusive)':'First entry',
      '从首条目到末条目依次扫描，包含两端。','Scan the table in order, including both endpoints.')}));
  const members = new Map(learningGroups);
  for (let bit=0;bit<48;bit++) {
    const sample = members.get(bit)?.[0];
    const zh = bit===0?'菜单通用资格':sample?`单位组 ${bit}（${sample[2]}等）`:`原版无对应职业的单位组 ${bit}`;
    const en = bit===0?'Menu eligibility override':sample?`Unit group ${bit} (including ${sample[1]})`:`Unit group ${bit} (no retail job)`;
    fields.push({id:'membership.bit'+bit,offset:4+Math.floor(bit/8),width:1,kind:'boolean',bitOffset:bit%8,bitLength:1,
      guardEntities:['code.group-mask'],evidence:[{report:'ability-group-mask-coverage.csv',bit}],
      locales:locales(zh,en,bit===0?'队伍菜单可绕过单位组位与已标记技能数的两项筛选。':'按单位数据组索引检查该位，特殊组另有资格限制。',
        bit===0?'Party menus bypass the group-bit and marked-ability-count filters.':'Test this bit by unit data group. Special command sets have additional checks.')});
  }
  fields.push({id:'menu.sortOrder',offset:10,width:1,kind:'number',guardEntities:['code.group-sort','code.group-mask'],
    evidence:[{report}],locales:locales('菜单排序值','Menu sort order',
      '按值升序，同值按技能组 ID 排列。这一字节也被复制为资格掩码的位 48–55。',
      'Sort ascending, then by set ID. This byte also supplies membership-mask bits 48–55.')});
  schemas.register({id:'abilityGroups',recordEntity:{space:'abilityGroup.identity',first:0},tableId:2,stride:12,recordCount:96,fields});
}
