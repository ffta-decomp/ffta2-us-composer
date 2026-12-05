import { numberStepper } from './number-stepper.mjs';
import { entityPicker } from './entity-picker.mjs';
import { collections, matchesQuery, menu, renderDirectory, themeFor } from './workspace.mjs';
import { renderAnalysis } from './analysis.mjs';
import { zipSync } from 'fflate';
import { unpackRomInput, RomDocument } from '../sdk/src/index.mjs';
import { createCatalog } from '#composer-catalog';

import { fieldControl } from './field-control.mjs';
import { renderEffects } from './effects.mjs';
import { renderAreaDiagram } from './area-diagram.mjs';
import { renderSkillCards } from './skill-cards.mjs';
import { glyphPlaceholder, glyphTooltip, renderSkillRomText } from './skill-rom-text.mjs';

const strings = {
  'zh-Hans': {analysis:'查看分析结果', abilityGroups:'职业指令组', abilityEntries:'技能习得条目', groupRange:'条目范围与排序', membership:'单位组资格', openGroup:'查看指令组', openAbility:'查看技能', entry:'条目', sourceEntry:'原始 ROM 中的来源条目', copyEntry:'用来源替换当前整行', eventText:'事件对白', quests:'任务公告', messages:'游戏文本', messageGroup:'消息组', messageRow:'消息记录', span:'文本段', retailCharset:'美版字表', wideCharset:'汉化双字节字表', open:'载入 ROM', eventHeaders:'事件出战设置', eventTemplates:'事件单位', jobs:'职业与单位类型', domain:'数据类别', jobStats:'战斗与移动', jobCommands:'指令与职业组', jobEquipment:'装备许可', jobPresentation:'名称与表现', jobQueries:'脚本查询', abilities:'主动技能', reactionAbilities:'反应技能', passiveAbilities:'被动技能', equipment:'装备', consumables:'消耗品', itemStats:'属性与价格', itemFlags:'装备特性', group:'字段组', casting:'施放、目标与范围', combat:'效果与反应', learning:'习得与说明', slot:'效果槽', afterEnd:'前序槽已结束', targetRule:'目标资格', hitRule:'命中规则', valueRule:'效果数值', operation:'效果操作', unresolved:'含义待核', changedCode:'当前 ROM 的实现与此定义的指纹不同。', stat:'属性', base:'基础参数', growth:'成长参数',
    project:'保存编辑工程', replayProject:'从工程导出 ROM ZIP', undo:'撤销', redo:'重做', save:'导出 ROM ZIP', receipt:'下载此次导出回执', changes:'已改字段', loading:'正在校验 ROM…',
    writing:'正在校验并打包…', done:'已生成 ROM ZIP。', error:'操作失败', ready:'请选择美版 A6FE rev0 或基于此版本的改版 ROM（ZIP 或 NDS）。',
    'zip.invalid':'无法解压 ZIP，请检查压缩包是否完整或加密。', 'zip.noRom':'ZIP 内没有 .nds 文件。', 'zip.multipleRoms':'ZIP 含多份 ROM，请选择只含一份 NDS 的 ZIP。', invalid:'请输入该字段允许的整数。', mismatch:'ROM 身份与支持的版本不符。'},
  en: {analysis:'View code analysis', abilityGroups:'Command sets', abilityEntries:'Ability entries', groupRange:'Entry range and order', membership:'Unit group eligibility', openGroup:'Open command set', openAbility:'Open ability', entry:'Entry', sourceEntry:'Source entry in the original ROM', copyEntry:'Replace current row with source', eventText:'Event dialogue', quests:'Quest notices', messages:'Game text', messageGroup:'Message group', messageRow:'Message record', span:'Text span', retailCharset:'US character table', wideCharset:'Chinese two-byte table', open:'Open ROM', eventHeaders:'Event deployment', eventTemplates:'Event units', jobs:'Jobs and unit types', domain:'Category', jobStats:'Combat and movement', jobCommands:'Commands and job groups', jobEquipment:'Equipment permissions', jobPresentation:'Names and presentation', jobQueries:'Script queries', abilities:'Active abilities', reactionAbilities:'Reaction abilities', passiveAbilities:'Passive abilities', equipment:'Equipment', consumables:'Consumables', itemStats:'Stats and prices', itemFlags:'Equipment traits', group:'Field group', casting:'Casting, targets and area', combat:'Effects and reactions', learning:'Learning and help', slot:'Effect slot', afterEnd:'After end of list', targetRule:'Target eligibility', hitRule:'Hit rule', valueRule:'Effect value', operation:'Effect operation', unresolved:'Unresolved value', changedCode:'The implementation in this ROM differs from the registered fingerprint.', stat:'Stat', base:'Base parameter', growth:'Growth parameter',
    project:'Save edit project', replayProject:'Export ROM ZIP from project', undo:'Undo', redo:'Redo', save:'Export ROM ZIP', receipt:'Download export receipt', changes:'Changed fields', loading:'Verifying ROM…',
    writing:'Verifying and packaging…', done:'ROM ZIP generated.', error:'Operation failed', ready:'Choose a US A6FE rev0 ROM or a mod based on it (ZIP or NDS).',
    'zip.invalid':'Cannot unpack ZIP. Check for damage or encryption.', 'zip.noRom':'No .nds file in this ZIP.', 'zip.multipleRoms':'Choose a ZIP containing one NDS ROM.', invalid:'Enter an integer within the field limits.', mismatch:'Unsupported ROM identity.'}
};
Object.assign(strings['zh-Hans'], {
  license:'GPLv3 · 软件许可', sourceLink:'源码', issuesLink:'问题反馈',
  welcomeTitle:'伊瓦利斯 ROM 编辑台', welcomeDescription:'浏览职业、剧情、物品和战斗技能。需要修改时，在右上角开启编辑模式。',
  enterEdit:'开启编辑模式', exitEdit:'退出编辑模式',
  codeStatus:'部分实现未通过指纹校验，请查看对应字段和技能分析。',
  unknownCharset:'字库或文本代码未匹配已登记字表。', 'zip.romSizeOutsideBounds':'ZIP 内的 NDS 文件大小超出支持范围。',
  searchDirectory:'浏览和搜索对象', themes:'编辑工作区', collections:'工作区目录', theme_jobs:'职业', theme_story:'剧情', theme_items:'物品', theme_battle:'战斗技能', theme_text:'游戏文本',
  objectIdentity:'对象身份', searchObjects:'搜索名称、说明或编号', filterRace:'单位组', filterCategory:'装备类别', filterEvent:'事件组', allObjects:'全部', objectCount:'个对象',
  emptyObjects:'没有匹配的对象', unnamed:'无标题记录', moreObjects:'显示更多', effectSlots:'效果槽', chooseEntity:'选择对象', openEntity:'打开对象', closePicker:'关闭', decrease:'减小', increase:'增大',
  personnel:'角色与成长', loadout:'携带装备', unitSkills:'战斗技能', formation:'出战位置', placement:'候选位置', equipmentStats:'装备参数', itemPricing:'价格', itemProfile:'装备属性',
  casting:'施放设置', battleEffects:'战斗效果', castCosts:'消耗与条件', castArea:'射程与范围', castRules:'更多施放规则',
  overviewCost:'基础消耗', overviewElement:'元素', overviewArea:'作用范围', noCost:'无消耗',
  filterCommandSet:'职业指令组', effectEnd:'结束效果列表', unusedSlot:'未使用', areaDiagram:'平地范围示意', selectTiles:'从施放格选取', effectTiles:'技能作用格',
  jobSkills:'职业技能', groupSkills:'技能一览', backToRecord:'返回', emptySkillGroup:'此指令组没有技能。',
  textReadOnly:'此字表仅用于读取游戏文本。',
  deployment:'出战设置', eventUnits:'查看同组全部单位', nextRecord:'下一条', previousRecord:'上一条', nativeIdentity:'原版记录',
});
Object.assign(strings.en, {
  license:'GPLv3 · License', sourceLink:'Source', issuesLink:'Issues',
  welcomeTitle:'Ivalice ROM workspace', welcomeDescription:'Browse jobs, story, items and battle abilities. Enable editing in the top-right corner when you need to make changes.',
  enterEdit:'Enable editing', exitEdit:'Exit edit mode',
  codeStatus:'Some implementations could not be verified. See the affected fields and ability analysis.',
  unknownCharset:'The font or text code does not match a registered character table.', 'zip.romSizeOutsideBounds':'The NDS file in the ZIP is outside the supported size range.',
  searchDirectory:'Browse and search objects', themes:'Editing workspaces', collections:'Workspace collections', theme_jobs:'Jobs', theme_story:'Story', theme_items:'Items', theme_battle:'Battle abilities', theme_text:'Game text',
  objectIdentity:'Object identity', searchObjects:'Search names, content or record IDs', filterRace:'Unit group', filterCategory:'Equipment category', filterEvent:'Event pair', allObjects:'All', objectCount:'objects',
  emptyObjects:'No matching objects', unnamed:'Untitled record', moreObjects:'Show more', effectSlots:'Effect slots', chooseEntity:'Choose object', openEntity:'Open object', closePicker:'Close', decrease:'Decrease', increase:'Increase',
  personnel:'Character and growth', loadout:'Equipment loadout', unitSkills:'Battle abilities', formation:'Deployment tiles', placement:'Candidate tiles', equipmentStats:'Equipment stats', itemPricing:'Prices', itemProfile:'Equipment profile',
  casting:'Casting', battleEffects:'Battle effects', castCosts:'Cost and requirements', castArea:'Range and area', castRules:'More casting rules',
  overviewCost:'Base cost', overviewElement:'Element', overviewArea:'Area', noCost:'Free',
  filterCommandSet:'Command set', effectEnd:'End of effect list', unusedSlot:'Unused', areaDiagram:'Area on level ground', selectTiles:'Reach from caster', effectTiles:'Affected tiles',
  jobSkills:'Job abilities', groupSkills:'Abilities', backToRecord:'Back', emptySkillGroup:'This command set has no abilities.',
  textReadOnly:'This character table supports text viewing.',
  deployment:'Deployment', eventUnits:'Browse all units in this event', nextRecord:'Next', previousRecord:'Previous', nativeIdentity:'Retail record',
});
const $ = id => document.getElementById(id);
let receipt;
let locale = $('language').value, doc, tables, catalog, notice = 'ready', detail = '', busy = false, editing = false;
let domain = 'jobs', messageGroups = [], messageGroup = 0, eventGroups = [], eventGroup = 0;
const selected = {jobs:1, abilityGroups:1, abilityEntries:1, abilities:1, reactionAbilities:0, passiveAbilities:0, equipment:1, consumables:0, eventTemplates:0, eventHeaders:0};
const groupsByTable = {
  abilityGroups:['groupSkills','groupRange','membership'], abilityEntries:[],
  jobs:['jobStats','jobSkills','jobCommands','jobEquipment','jobPresentation','jobQueries'],
  abilities:['casting','combat','learning'], reactionAbilities:[], passiveAbilities:[], equipment:['itemStats','itemFlags','learning'], consumables:[], eventTemplates:[], eventHeaders:[]
};
const groupByTable = {abilityGroups:'groupSkills', jobs:'jobStats', abilities:'casting', equipment:'itemStats'};
const castingSections = {
  castCosts:['cost.base','menu.equipmentRequirement','menu.condition'],
  castArea:['geometry.range','geometry.height','geometry.shape','geometry.parameter'],
};
const callbackChoices = new Map();
const lastCollection = {};
const directoryState = new Map();
const rosterViews = new Map();
const recordTrail = [];
let objects = [], templateLocations = [];
const baselineEntryNames = [];
const messageGroupSamples = new Map();
function directoryKey() {
  return domain === 'messages' ? domain + ':' + messageGroup : domain === 'eventText' ? domain + ':' + eventGroup : domain;
}
function directorySettings() {
  const key = directoryKey();
  if (!directoryState.has(key)) directoryState.set(key,{query:'',filter:'',limit:80});
  return directoryState.get(key);
}
function openRecord(tableId,index,showEditor = false) {
  domain = tableId;
  selected[tableId] = index;
  render();
  if (showEditor && matchMedia('(max-width: 760px)').matches) {
    setDirectoryExpanded(false);
    $('heading').scrollIntoView({block:'start'});
  }
}
function followRecord(tableId,index) {
  if (tableId === domain && index === selected[domain]) return;
  recordTrail.push({domain,index:selected[domain],group:groupByTable[domain],title:$('heading').textContent,
    scroll:window.scrollY, directory:{...directorySettings()}, messageGroup, eventGroup,
    expanded:$('library-browser').dataset.expanded === 'true'});
  openRecord(tableId,index);
  $('record-back').closest('.entity-header').scrollIntoView({block:'start'});
  $('record-back').focus({preventScroll:true});
}
$('record-back').onclick = () => {
  const entry = recordTrail.pop();
  if (!entry) return;
  domain = entry.domain;
  messageGroup = entry.messageGroup;
  eventGroup = entry.eventGroup;
  if (entry.group) groupByTable[domain] = entry.group;
  directoryState.set(directoryKey(),entry.directory);
  openRecord(domain,entry.index);
  setDirectoryExpanded(entry.expanded);
  window.scrollTo(0,entry.scroll);
};
function setDirectoryExpanded(expanded) {
  $('directory-toggle').setAttribute('aria-expanded',String(expanded));
  $('library-browser').dataset.expanded = String(expanded);
}
$('directory-toggle').onclick = () => {
  const expanded = $('directory-toggle').getAttribute('aria-expanded') === 'true';
  setDirectoryExpanded(!expanded);
  if (!expanded) $('record-query').focus();
};
function linkEntity(id) {
  const address = doc.locateRecordIdentity(id);
  if (address) return () => followRecord(address.tableId,address.index);
  return null;
}
function renderObjectDirectory() {
  const settings = directorySettings(), t = strings[locale];
  const choices = objects.filter(row =>
    (!settings.filter || String(row.filter?.value) === settings.filter || row.commandSets?.some(group => group.id === settings.filter)) &&
    matchesQuery(settings.query, row.name, row.alias ?? '', row.context ?? '', row.filter?.label ?? '',
      row.commandSets?.map(group => group.name).join(' ') ?? '', row.id, '#'+row.index));
  $('directory-count').textContent = choices.length ? choices.length + ' ' + t.objectCount : t.emptyObjects;
  renderDirectory($('record-list'),choices,selected[domain],t,index => openRecord(domain,index,true),{
    limit:settings.limit, expand:() => { settings.limit += 80; renderObjectDirectory(); },
  });
}
function renderAuxiliaryPicker(id, title, objectDetails) {
  const input = $(id), anchor = document.createComment(id);
  const current = input.parentElement.classList.contains('entity-picker') ? input.parentElement : input;
  current.replaceWith(anchor);
  const options = Array.from(input.options,option => {
    const extra = objectDetails?.get(option.value);
    return {
      id:option.value, value:option.value, displayId:extra?.id ?? '', verified:!option.disabled,
      locales:{[locale]:{name:option.text, description:extra?.description}},
    };
  });
  const picker = entityPicker({input,options,locale,labels:strings[locale],title});
  anchor.replaceWith(picker.element);
  picker.sync();
}
function mountDirectory(choices) {
  objects = choices;
  const settings = directorySettings(), t = strings[locale];
  $('record-label').textContent = t.searchObjects;
  $('record-query').value = settings.query;
  const labels = new Map(choices.filter(row => row.filter).map(row => [row.filter.value,row.filter.label]));
  for (const row of choices) {
    for (const group of row.commandSets ?? []) labels.set(group.id, group.name);
  }
  $('record-filter-box').hidden = labels.size < 2;
  const filterName = {jobs:'filterRace', equipment:'filterCategory', abilities:'filterCommandSet'};
  $('record-filter-label').textContent = t[filterName[domain] ?? 'filterEvent'];
  const options = [...labels].sort(domain === 'abilities'
    ? ([,a],[,b]) => a.localeCompare(b,locale) : ([a],[b]) => a-b);
  $('record-filter').replaceChildren(new Option(t.allObjects,''), ...options.map(([value,label]) => new Option(label,value)));
  if (!labels.has(settings.filter) && !labels.has(Number(settings.filter))) settings.filter = '';
  $('record-filter').value = settings.filter;
  if (labels.size >= 2) renderAuxiliaryPicker('record-filter',$('record-filter-label').textContent);
  $('job').replaceChildren(...choices.map(row => new Option(row.name || row.context || t.unnamed,String(row.index))));
  $('job').value = String(selected[domain]);
  renderObjectDirectory();
}
$('record-query').oninput = event => {
  Object.assign(directorySettings(),{query:event.target.value,limit:80});
  $('record-list').scrollTop = 0;
  renderObjectDirectory();
};
$('record-filter').onchange = event => {
  Object.assign(directorySettings(),{filter:event.target.value,limit:80});
  $('record-list').scrollTop = 0;
  renderObjectDirectory();
};
function setObjectHeader(object, description) {
  const t = strings[locale];
  $('heading').textContent = object.name || object.context || t.unnamed;
  const from = recordTrail.at(-1);
  $('record-back').hidden = !from;
  $('record-back').textContent = from ? t.backToRecord+' · '+from.title : '';
  $('object-id').textContent = object.id;
  $('entity-path').textContent = t['theme_'+themeFor(domain)]+' / '+t[domain];
  $('entity-subtitle').textContent = description ?? object.context ?? object.filter?.label ?? '';
  $('entity-subtitle').hidden = !$('entity-subtitle').textContent;
}
function message(key, extra = '') {
  notice = key; detail = extra;
  $('notice').textContent = [strings[locale][key], extra].filter(Boolean).join(' ');
}
function lock(value) {
  busy = value;
  $('rom').disabled = $('workspace').disabled = value;
  $('edit-mode').disabled = value;
  if (doc) controls();
}
function controls() {
  $('count').textContent = strings[locale].changes + ' · ' + doc.dirtyCount;
  $('undo').disabled = !editing || busy || !doc.canUndo;
  $('redo').disabled = !editing || busy || !doc.canRedo;
  $('export').disabled = $('save-project').disabled = !editing || busy || !doc.dirtyCount;
  $('replay-project').disabled = !editing || busy;
  $('receipt').hidden = !receipt;
}
function groupFor(field) {
  const prefix = field.id.split('.')[0];
  if (domain === 'abilityGroups') return prefix === 'membership' ? 'membership' : 'groupRange';
  if (domain === 'jobs') {
    if (['base','growth'].includes(prefix)) return null;
    if (prefix === 'script') return 'jobQueries';
    if (['equip','equipment'].includes(prefix)) return 'jobEquipment';
    if (['unit','commands'].includes(prefix)) return 'jobCommands';
    if (['battle','visual','identity','dialogue','attachment'].includes(prefix)) return 'jobPresentation';
    return 'jobStats';
  }
  if (domain === 'equipment') {
    if (prefix === 'flags') return 'itemFlags';
    return prefix === 'learning' ? 'learning' : 'itemStats';
  }
  if (['help','learning'].includes(prefix)) return 'learning';
  if (['menu','cost','target','geometry'].includes(prefix)) return 'casting';
  return 'combat';
}
function showRelated(abilitySources) {
  const nav = $('related'), t = strings[locale];
  nav.replaceChildren();
  function link(tableId, index, label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => followRecord(tableId,index);
    nav.append(button);
  }
  if (domain === 'jobs' || domain === 'abilityEntries') {
    const job = domain === 'jobs';
    const ref = doc.read(domain, selected[domain], job ? 'commands.primary' : 'ability');
    const target = doc.recordForEntity(ref.id);
    const entity = doc.entity(ref.id);
    if (target && entity.storage.value && entity.implementationState.status === 'verified') {
      link(target.tableId, target.index, (job ? t.openGroup : t.openAbility) + ' · ' + entity.locales[locale].name);
    }
  } else if (['abilities','reactionAbilities','passiveAbilities'].includes(domain) &&
      ['code.group-range','code.item-learning'].every(id => doc.entity(id).implementationState.status === 'verified')) {
    const id = doc.recordEntity(domain,selected[domain]).id;
    const source = (abilitySources ?? doc.abilitySources()).get(id);
    const refs = [...(source?.commandSets ?? []).map(({commandSet}) => commandSet), ...(source?.teachingSlots ?? []).map(({item}) => item)];
    for (const refId of new Set(refs.map(ref => ref.id))) {
      const target = doc.recordForEntity(refId), entity = catalog.entities.get(refId);
      if (target) link(target.tableId,target.index,t[target.tableId]+' · '+entity.locales[locale].name);
    }
  } else if (domain === 'eventHeaders') {
    const pair = selected.eventHeaders;
    const units = templateLocations.flatMap((location,index) => location.pair === pair ? [index] : []);
    for (const index of units.slice(0,6)) {
      const unit = doc.recordIdentity('eventTemplates',index,locale);
      link('eventTemplates',index,unit.name+' · '+(unit.row+1));
    }
    if (units.length > 6) {
      const roster = document.createElement('button');
      roster.type = 'button';
      roster.textContent = t.eventUnits+' ('+units.length+')';
      roster.onclick = () => {
        directoryState.set('eventTemplates',{filter:String(pair),query:'',limit:80});
        followRecord('eventTemplates',units[0]);
      };
      nav.append(roster);
    }
  } else if (domain === 'eventTemplates') {
    const {pair} = templateLocations[selected.eventTemplates];
    link('eventHeaders',pair,t.deployment+' · '+pair);
  }
  nav.hidden = !nav.childElementCount;
}
function showSkillRoster() {
  const container = $('skill-roster');
  const groupPage = domain === 'abilityGroups' && $('group').value === 'groupSkills';
  const jobPage = domain === 'jobs' && $('group').value === 'jobSkills';
  container.hidden = !groupPage && !jobPage;
  if (container.hidden) return;
  const t = strings[locale];
  const index = selected[domain];
  if (jobPage && tables.find(table=>table.id === 'jobs').fields.find(field=>field.id === 'commands.primary').implementation !== 'verified') {
    container.textContent = t.changedCode;
    return;
  }
  const group = groupPage ? doc.recordEntity(domain,index) : doc.read(domain,index,'commands.primary');
  const groupEntity = doc.entity(group.id);
  if (groupEntity.implementationState.status !== 'verified' ||
      doc.entity('code.group-range').implementationState.status !== 'verified') {
    container.textContent = t.changedCode;
    return;
  }
  const apFields = new Map(tables.map(table=>[table.id,table.fields.find(field=>field.id === 'learning.apLimit')]));
  const rows = doc.commandSetEntries(groupEntity.storage.value).flatMap(({index,record,ability}) => {
    const skill = doc.abilityOverview(ability.id,locale);
    if (!editing && !skill.value) return [];
    const support = ['reactionAbilities','passiveAbilities'].includes(skill.address?.tableId);
    const apTable = support ? skill.address.tableId : 'abilityEntries';
    const apField = apFields.get(apTable);
    return [{index,record,skill,ap:skill.value && apField?.implementation === 'verified'
      ? doc.read(apTable,support ? skill.address.index : record,apField.id) : null}];
  });
  if (!rows.length) {
    container.textContent = t.emptySkillGroup;
    return;
  }
  const key = domain+':'+index+':'+group.id;
  if (!rosterViews.has(key)) rosterViews.set(key,new Map());
  renderSkillCards(container,{doc,rows,locale,labels:t,views:rosterViews.get(key),
    heading:groupPage ? t.groupSkills : groupEntity.locales[locale].name,
    navigate:id=>linkEntity(id)?.(),
    openEntry:editing ? row=>followRecord('abilityEntries',row) : null,
  });
}
function showProperties() {
  const table = tables.find(t => t.id === domain);
  const record = doc.record(domain, selected[domain]);
  const roster = ['jobSkills','groupSkills'].includes($('group').value);
  $('parameters').hidden = roster;
  const fields = table.fields.filter(f => !f.id.startsWith('effects.') && (!groupsByTable[domain].length || groupFor(f) === $('group').value));
  $('stats').hidden = domain !== 'jobs' || $('group').value !== 'jobStats';
  const controlFor = (field, title) => fieldControl({
    field, record, locale, labels:strings[locale], choices:callbackChoices, linkEntity, title, editable:editing,
    showHelp: !['cost.base','menu.equipmentRequirement','menu.condition','geometry.range','geometry.height','geometry.shape','geometry.parameter'].includes(field.id),
    changed:() => {
      message('');
      if (domain === 'abilities' || ['ability','category','unit.group','nameOverride','unitType','characterTemplate'].includes(field.id)) render();
      else { controls(); showRelated(); }
    },
    failed:error => error.code === 'field.outOfRange' ? message('invalid') : message('error', error.code ?? error.message)
  });
  const groups = new Map();
  const t = strings[locale];
  const casting = domain === 'abilities' && $('group').value === 'casting';
  if (casting) {
    for (const [key,ids] of Object.entries(castingSections)) {
      groups.set(key,ids.map(id => fields.find(field => field.id === id)));
    }
    const coreFields = new Set([...groups.values()].flat());
    groups.set('castRules',fields.filter(field => !coreFields.has(field)));
  }
  for (const field of casting ? [] : fields) {
    const prefix = field.id.split('.')[0];
    let key;
    if (domain === 'eventTemplates') key = prefix === 'equipment' ? 'loadout' :
      ['primary','secondary','secondaryGroup','passive','reaction'].includes(prefix) ? 'unitSkills' : 'personnel';
    if (domain === 'eventHeaders') key = prefix === 'deployment' ? 'formation' :
      prefix === 'validatedTile' ? 'placement' : 'deployment';
    if (domain === 'equipment' && $('group').value === 'itemStats') key = prefix === 'price' ? 'itemPricing' :
      prefix === 'bonus' ? 'equipmentStats' : 'itemProfile';
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(field);
  }
  const content = [];
  for (const [key,sectionFields] of groups) {
    if (!key) { content.push(...sectionFields.map(field => controlFor(field))); continue; }
    const collapsible = key === 'castRules';
    const section = document.createElement(collapsible ? 'details' : 'section');
    const heading = document.createElement(collapsible ? 'summary' : 'h3');
    section.className = 'property-section';
    section.dataset.section = key;
    if (collapsible) section.open = Boolean($('properties').querySelector('[data-section="castRules"][open]'));
    heading.textContent = t[key];
    section.append(heading);
    const grid = document.createElement('div');
    grid.className = 'property-grid';
    if (key === 'formation' || key === 'placement') {
      for (let i = 0; i < sectionFields.length; i += 2) {
        const pair = document.createElement('fieldset'), label = document.createElement('legend');
        pair.className = 'tile-pair';
        label.textContent = t[key]+' '+(i/2+1);
        pair.append(label,controlFor(sectionFields[i],'X'),controlFor(sectionFields[i+1],'Y'));
        grid.append(pair);
      }
    } else {
      grid.append(...sectionFields.map(field => controlFor(field)));
    }
    section.append(grid);
    content.push(section);
  }
  $('properties').replaceChildren(...content);
  $('area-diagram').hidden = !casting || !$('area-diagram').childElementCount;
}
function showAbilityOverview(table, recordId, analysis) {
  const t = strings[locale], record = doc.record(table.id, recordId);
  const costField = table.fields.find(field => field.id === 'cost.base');
  const cost = costField.implementation === 'verified' ? record.read(costField.id) : null;
  const elementField = table.fields.find(field => field.id === 'element');
  let element;
  if (elementField.implementation === 'verified') {
    try {
      element = doc.entityPreview(record.read(elementField.id).id,locale)?.name;
    } catch (error) {
      if (error.code !== 'entity.unresolvedStorageValue') throw error;
    }
  }
  const area = analysis.geometry.shape.verified ? analysis.geometry.shape.name : null;
  const entries = [
    [t.overviewCost,cost === 0 ? t.noCost : cost === null ? null : cost + ' MP'],
    [t.overviewElement,element],
    [t.overviewArea,area],
  ];
  const overview = $('ability-overview');
  overview.replaceChildren(...entries.map(([label,value]) => {
    const pair = document.createElement('div'), term = document.createElement('dt'), description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value ?? t.unresolved;
    pair.append(term,description);
    return pair;
  }));
  overview.hidden = false;
  renderAreaDiagram($('area-diagram'), analysis.geometry.stages?.flatDiamond, t, $('group').value === 'casting');
}
function showFieldTabs() {
  const groups = groupsByTable[domain];
  const tabs = $('field-tabs');
  tabs.hidden = !groups.length;
  menu(tabs,groups,$('group').value,key => strings[locale][key], key => {
    $('group').value = key;
    $('group').dispatchEvent(new Event('change'));
  },strings[locale].group);
}
$('group').onchange = () => {
  groupByTable[domain] = $('group').value;
  $('workspace').dataset.fieldGroup = $('group').value;
  showFieldTabs();
  showProperties();
  showSkillRoster();
};
const groupNames = {
  0:['单位姓名','Unit names'], 1:['职业与单位类型','Jobs and unit types'],
  2:['指令组','Command sets'], 3:['技能名称','Ability names'], 11:['物品名称','Item names'],
};
function tokenLabel(token) {
  const en = locale === 'en';
  if (token.kind === 'name-marker' || token.kind === 'named-glyph') return glyphPlaceholder;
  const labels = {
    terminator:['终止符','Terminator'], 'line-break':['换行','Line break'], end:['结束','End'],
    'end-page':['页结束','End page'], 'default-option':['默认选项','Default option'],
    'end-option':['选项结束','End option'], sprite:['精灵图','Sprite'],
  };
  const name = labels[token.id ?? token.kind]?.[en ? 1 : 0] ??
    (token.kind === 'unknown-control' ?
      (en ? 'Unknown opcode ' : '未知操作码 ') + token.opcode.toString(16) :
      (en ? 'Variable ' : '变量 ') + token.id.replace('variable-','').toUpperCase());
  return token.parameter === undefined ? name : name + ' · ' + token.parameter;
}
function renderMessage() {
  const t = strings[locale];
  const groups = $('message-group');
  const dialogue = domain === 'eventText';
  const group = dialogue ? eventGroup : messageGroup;
  const quest = domain === 'quests';
  if (!quest) {
    const family = dialogue ? 'event' : 'message';
    const details = new Map();
    const options = (dialogue ? eventGroups : messageGroups).map(({group,count}) => {
      const id = family+':0:'+group;
      if (!messageGroupSamples.has(id)) {
        let preview = '';
        try {
          preview = doc.readMessage(id+':0').tokens.filter(token => token.kind === 'text')
            .map(token => token.text).join(' ').trim().slice(0,60);
        } catch (error) {
          if (!error.code) throw error;
        }
        messageGroupSamples.set(id,preview);
      }
      const preview = messageGroupSamples.get(id);
      const groupLabel = !dialogue ? groupNames[group]?.[locale === 'en' ? 1 : 0] : undefined;
      const title = groupLabel || preview || t.messageGroup+' '+group;
      details.set(String(group),{id,description:count+' '+t.objectCount});
      return new Option(title,String(group));
    });
    groups.replaceChildren(...options);
    groups.value = String(group);
    renderAuxiliaryPicker('message-group',t.messageGroup,details);
  }
  const previews = quest ? doc.questPreviews() : group === undefined ? [] :
    doc.messagePreviews(group,dialogue ? 'event' : 'message');
  const identities = previews.map(({index,preview,error}) => ({
    index, name:preview || (error ? t.unresolved : t.unnamed),
    id:quest ? 'questtext:0:'+index+':0' : (dialogue ? 'event' : 'message')+':0:'+group+':'+index,
  }));
  mountDirectory(identities);
  const editor = $('message-editor');
  editor.replaceChildren();
  const object = identities[selected[domain]];
  setObjectHeader(object ?? {id:'',name:t.emptyObjects});
  if (!object) return;
  const {id} = object;
  const sequence = document.createElement('nav');
  sequence.className = 'bar';
  for (const [step,label] of [[-1,t.previousRecord],[1,t.nextRecord]]) {
    const control = document.createElement('button');
    control.type = 'button';
    control.textContent = label;
    control.disabled = !identities[object.index+step];
    control.onclick = () => openRecord(domain,object.index+step,true);
    sequence.append(control);
  }
  editor.append(sequence);
  const profile = document.createElement('small');
  profile.textContent = !doc.messageCharset ? t.unknownCharset :
    doc.messageCharset === 'usa-retail' ? t.retailCharset :
      doc.messageCharsetLabels?.[locale] ?? t.wideCharset;
  if (doc.messageCharset && !doc.canEditMessages) profile.textContent += ' · '+t.textReadOnly;
  editor.append(profile);
  if (!doc.messageCharset) return;
  let entry;
  try { entry = doc.readMessage(id); }
  catch (error) { message('error', id + ' · ' + error.code); return; }
  const metric = document.createElement('output');
  const spans = [];
  for (const token of entry.tokens) {
    if (token.kind !== 'text') {
      const control = document.createElement('code');
      control.textContent = tokenLabel(token);
      if (token.kind === 'name-marker' || token.kind === 'named-glyph') control.title = glyphTooltip(token,locale);
      editor.append(control, document.createElement('br'));
      continue;
    }
    const input = document.createElement('input'), label = document.createElement('label');
    label.textContent = t.span + ' ' + (spans.length + 1);
    input.value = token.text;
    input.readOnly = !editing || !doc.canEditMessages;
    spans.push(input);
    label.append(input);
    editor.append(label);
    input.onchange = () => {
      if (input.readOnly || busy) return;
      try {
        const layout = doc.setMessageText(id,spans.map(span => span.value));
        const preview = spans.map(span => span.value).join(' ').slice(0,80);
        object.name = preview || t.unnamed;
        $('job').selectedOptions[0].text = object.name;
        setObjectHeader(object);
        renderObjectDirectory();
        controls(); message('');
        if (layout) metric.textContent = layout.lines.map(line =>
          line.advance + ' px' + (line.unresolved.length ? (locale === 'en' ? ' + dynamic width' : ' + 动态宽度') : '')
        ).join(' / ');
        else metric.textContent = '';
      } catch (error) {
        const reason = error.details?.glyph ?? '';
        renderMessage(); message('error', [id,error.code,reason].filter(Boolean).join(' · '));
      }
    };
  }
  editor.append(metric);
}
$('message-group').onchange = event => {
  if (domain === 'eventText') eventGroup = Number(event.target.value);
  else messageGroup = Number(event.target.value);
  selected[domain] = 0; render();
};
function render() {
  document.documentElement.lang = locale;
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = strings[locale][el.dataset.t];
  message(notice, detail);
  $('workspace').hidden = !doc;
  $('welcome').hidden = Boolean(doc);
  $('source').hidden = !doc;
  $('edit-mode').hidden = !doc;
  const features = [
    doc?.messageCharsetLabels?.[locale],
    ...(doc?.activeRomExtensions ?? []).map(id => catalog?.romExtensionLabels?.[id]?.[locale]),
  ].filter(Boolean);
  $('rom-features').hidden = features.length === 0;
  $('rom-features').textContent = features.join(' · ');
  if (!doc) return;
  const theme = themeFor(domain);
  lastCollection[theme] = domain;
  $('workspace').dataset.theme = theme;
  $('workspace').dataset.domain = domain;
  $('workspace').dataset.fieldGroup = groupByTable[domain] ?? '';
  const t = strings[locale];
  $('edit-mode').textContent = editing ? t.exitEdit : t.enterEdit;
  $('edit-mode').setAttribute('aria-pressed',String(editing));
  $('edit-toolbar').hidden = !editing;
  $('code-status').hidden = !doc.hasUnverifiedImplementations;
  $('code-status').textContent = t.codeStatus;
  menu($('themes'),Object.keys(collections),theme,key => t['theme_'+key], key => {
    const table = lastCollection[key] ?? collections[key][0];
    openRecord(table,selected[table]);
  },t.themes);
  $('library-title').textContent = t['theme_'+theme];
  menu($('collections'),collections[theme],domain,key => t[key], key => openRecord(key,selected[key]),t.collections);
  const editingMessages = ['messages','quests','eventText'].includes(domain);
  $('domain').value = domain;
  $('message-group-picker').hidden = !['messages','eventText'].includes(domain);
  $('effect-area').hidden = $('analysis').hidden = domain !== 'abilities';
  $('ability-overview').hidden = domain !== 'abilities';
  $('current-skill-text').hidden = true;
  $('message-editor').hidden = !editingMessages;
  $('skill-roster').hidden = true;
  $('template-picker').hidden = !editing || domain !== 'abilityEntries';
  if (editing && domain === 'abilityEntries') {
    const select = $('template');
    const table = tables.find(t => t.id === domain);
    const sources = callbackChoices.get('abilityGroup.entryIndex').filter(e => e.value < table.count);
    const details = new Map();
    select.replaceChildren(...sources.map(e => {
      const name = baselineEntryNames[e.value][locale];
      const option = new Option(name+' · '+t.entry+' '+e.value,e.value);
      details.set(String(e.value),{id:e.id});
      option.disabled = !e.verified;
      return option;
    }));
    select.value = String(selected[domain]);
    renderAuxiliaryPicker('template',t.sourceEntry,details);
    $('copy-entry').disabled = table.fields.some(f => f.implementation !== 'verified');
  }
  if (editingMessages) {
    $('related').hidden = true;
    $('stats').hidden = $('parameters').hidden = $('field-tabs').hidden = true;
    $('pane').hidden = false;
    controls(); renderMessage(); return;
  }
  const table = tables.find(t => t.id === domain);
  const recordId = selected[domain];
  const abilitySources = domain === 'abilities' && ['code.group-range','code.item-learning'].every(id =>
    doc.entity(id).implementationState.status === 'verified') ? doc.abilitySources() : null;
  const choices = Array.from({length:table.count}, (_, index) => ({index,...doc.recordIdentity(domain,index,locale)}));
  if (abilitySources) {
    for (const choice of choices) {
      choice.commandSets = abilitySources.get(choice.id).commandSets.map(({commandSet}) =>
        ({id:commandSet.id,name:catalog.entities.get(commandSet.id).locales[locale].name}));
    }
  }
  mountDirectory(choices);
  const object = choices[recordId];
  const analysis = domain === 'abilities' ? doc.abilityAnalysis(recordId,locale) : null;
  const skill = ['abilities','passiveAbilities','reactionAbilities'].includes(domain)
    ? doc.abilityText(doc.entity(object.id).storage.value) : null;
  setObjectHeader(object,skill ? '' : undefined);
  if (skill) renderSkillRomText($('current-skill-text'),skill,locale,object.name);
  $('parameters').hidden = false;
  $('pane').hidden = false;
  controls();
  $('group-picker').hidden = !groupsByTable[domain].length;
  $('group').replaceChildren(...groupsByTable[domain].map(key => new Option(strings[locale][key], key)));
  $('group').value = groupByTable[domain] ?? '';
  showFieldTabs(); showProperties(); showRelated(abilitySources); showSkillRoster();
  if (domain === 'abilities') {
    showAbilityOverview(table,recordId,analysis);
    renderAnalysis($('analysis'),analysis,locale,{resolve:id=>doc.entityPreview(id,locale),navigate:id=>linkEntity(id)?.()});
    renderEffects({container:$('effects'), doc, table, recordId, locale, labels:strings[locale], slotLabels:analysis.cast?.slotLabels, linkEntity,
      choices:callbackChoices, editable:editing, changed:() => { message(''); render(); },
      failed:error => message('error', error.code ?? error.message)});
    return;
  }
  if (domain !== 'jobs') return;
  const rows = [], jobs = table, record = doc.record(domain, recordId);
  for (const base of jobs.fields.filter(f => f.id.startsWith('base.'))) {
    const growth = jobs.fields.find(f => f.id === base.id.replace('base.', 'growth.'));
    if (!growth) continue;
    const row = document.createElement('tr'), title = document.createElement('th');
    title.scope = 'row';
    title.textContent = base.locales[locale].name.replace(/ 基础参数$| base parameter$/u, '');
    row.append(title);
    for (const field of [base, growth]) {
      const cell = document.createElement('td'), input = document.createElement('input');
      input.type = 'number'; input.step = '1'; input.required = true;
      input.min = field.minimum ?? (field.signed ? -(2 ** (field.width*8-1)) : 0);
      input.max = field.maximum ?? (2 ** (field.width*8-Number(Boolean(field.signed)))-1);
      input.dataset.field = field.id;
      input.setAttribute('aria-label', field.locales[locale].name);
      input.value = record.read(field.id);
      input.disabled = !editing || field.readOnly || field.implementation !== 'verified';
      if (field.implementation !== 'verified') input.title = t.changedCode;
      input.onchange = () => {
        if (input.disabled || busy) { input.value = record.read(field.id); return; }
        try {
          record.set(field.id, input.valueAsNumber);
          message(''); controls();
        } catch {
          input.value = record.read(field.id);
          message('invalid');
        }
      };
      cell.append(numberStepper(input,t,field.locales[locale].name)); row.append(cell);
    }
    rows.push(row);
  }
  $('fields').replaceChildren(...rows);
}
$('copy-entry').onclick = () => {
  if (!editing || busy) return;
  try {
    doc.copyCommandEntry(selected.abilityEntries, doc.recordEntity('abilityEntries', Number($('template').value)));
    message(''); render();
  } catch (error) { message('error', error.code ?? error.message); }
};
$('edit-mode').onclick = () => {
  if (!doc || busy) return;
  editing = !editing;
  render();
};
$('language').onchange = event => { locale = event.target.value; render(); };
$('domain').onchange = event => { domain = event.target.value; render(); };
$('job').onchange = event => { selected[domain] = Number(event.target.value); render(); };
$('rom').onchange = async event => {
  const file = event.target.files[0];
  if (!file || busy) return;
  if (doc?.dirtyCount && !window.confirm(locale === 'en' ? 'Discard your current edits?' : '放弃当前修改？')) {
    event.target.value = ''; return;
  }
  lock(true); message('loading');
  try {
    const nextCatalog = createCatalog();
    const input = unpackRomInput(new Uint8Array(await file.arrayBuffer()), file.name);
    const next = await RomDocument.open(input.bytes, nextCatalog);
    messageGroups = next.messageGroups();
    eventGroups = next.messageGroups('event');
    tables = next.tables(); doc = next; catalog = nextCatalog;
    editing = false;
    templateLocations = doc.eventTemplateLocations();
    directoryState.clear();
    rosterViews.clear();
    recordTrail.length = 0;
    messageGroupSamples.clear();
    baselineEntryNames.length = 0;
    const entryCount = tables.find(table => table.id === 'abilityEntries').count;
    for (let index=0; index<entryCount; index++) {
      baselineEntryNames.push({
        'zh-Hans':doc.recordIdentity('abilityEntries',index,'zh-Hans').name,
        en:doc.recordIdentity('abilityEntries',index,'en').name,
      });
    }
    callbackChoices.clear();
    const spaces = tables.filter(t => Object.hasOwn(groupsByTable,t.id)).flatMap(t => t.fields)
      .filter(field => field.kind === 'entity').map(field => field.entitySpace);
    for (const space of spaces) callbackChoices.set(space, []);
    for (const entity of doc.enumerateEntities()) {
      const list = callbackChoices.get(entity.storage?.space);
      if (list) list.push({id:entity.id, value:entity.storage.value, locales:entity.locales, verified:doc.entity(entity.id).implementationState.status === 'verified'});
    }
    messageGroup = messageGroups[0]?.group; eventGroup = eventGroups[0]?.group;
    selected.quests = selected.messages = selected.eventText = 0;
    receipt = undefined; domain = 'jobs'; selected.jobs = selected.abilities = selected.abilityGroups = selected.abilityEntries = selected.equipment = 1; selected.eventHeaders = selected.eventTemplates = selected.consumables = selected.reactionAbilities = selected.passiveAbilities = 0; $('source').textContent = input.name === file.name ? file.name : file.name + ' · ' + input.name; message(''); render();
  } catch (error) {
    if (error.code === 'rom.headerIdentityMismatch') message('mismatch');
    else if (strings[locale][error.code]) message(error.code);
    else message('error', error.code ?? error.message);
  }
  finally { lock(false); event.target.value = ''; }
};
for (const id of ['undo','redo']) $(id).onclick = () => { if (editing && !busy) { doc[id](); message(''); render(); } };
function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
$('receipt').onclick = () => download(new Blob([JSON.stringify(receipt, null, 2)], {type:'application/json'}),
  'ffta2-us-composed.receipt.json');
$('save-project').onclick = () => {
  if (editing && !busy) download(new Blob([JSON.stringify(doc.exportComposition())],{type:'application/json'}),
    'ffta2-us-composer.project.json');
};
async function exportZip(build) {
  lock(true); message('writing');
  try {
    const result = await build();
    const zip = zipSync({'ffta2-us-composed.nds':result.bytes}, {level:0});
    download(new Blob([zip], {type:'application/zip'}), 'ffta2-us-composed.zip');
    receipt = result.receipt;
    controls();
    message('done');
  } catch (error) { message('error', error.code ?? error.message); }
  finally { lock(false); }
}
$('export').onclick = () => { if (editing && !busy) exportZip(() => doc.exportCandidate()); };
$('replay-project').onchange = async event => {
  const [file] = event.target.files;
  if (file && editing && !busy) await exportZip(async () => {
    const stream = file.name.endsWith('.gz') ? file.stream().pipeThrough(new DecompressionStream('gzip')) : file.stream();
    const project = await new Response(stream).json();
    return doc.replayComposition(project);
  });
  event.target.value = '';
};
render();
