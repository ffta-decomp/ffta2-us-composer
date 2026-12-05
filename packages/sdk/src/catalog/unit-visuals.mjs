import { templateDialogueFields } from './template-dialogue.mjs';
import { visualReferences } from './unit-visual-ids.mjs';
import { jobNames, templateNames } from './job-choice-data.mjs';

export function registerUnitVisuals(entities, schemas, locales, proof, code) {
  const property = proof('Unit_GetDataProperty',0x20b6140,120,'3790bd1aee14110b1b0e3402ac8a5a40ab17489d82417715425c5cec0e25c7ff');
  const domains = {
    portrait:['头像','portrait',proof('Unit_GetFaceTextureId',0x20a48b0,60,'7077e8206afa1c2d964f50593a737fbbdaa9bb2e310ae93441f9caa563d229e0')],
    sprite:['角色动作资源','actor sprite',proof('Unit_GetDefaultSpriteResource',0x2058110,80,'fdc6a7a358dec82b4ccf9fad40b8e61b7044bb1a281f0d31024031ecf92817e9'),
      proof('Unit_ResolveSpriteResourceWithFlagOverride',0x2062270,136,'71a7b4cb7a3875878c0e1d773b7bcacac1292bcc63e761ef9a7de59a636cefc7')],
    atlas:['菜单单位图像','menu unit image',proof('MenuGraphics_BeginUnitResourceRead',0x20a5524,596,'e198b7fe5e31e6927690957a023dbb62e54ae9849a9c91a7dae357a57d018796')],
    palette:['首层调色板偏移','first-layer palette offset',proof('UnitActor_UpdateAnimationPaletteOffset',0x2058054,136,'2fea0c91e9f17851b872ba7d926e14828e261e76e33f9f09750d1466ff79c3be')],
  };
  const evidence = [{report:'unit-visual-properties.json'}];
  for (const [domain,[zh,en,...readers]] of Object.entries(domains)) {
    const implementation = [code.types,property,...readers];
    entities.register({id:'code.unit-visual-'+domain,kind:'native-consumer',implementation,evidence,
      locales:locales(zh,en,'依单位模板、职业及阵营选取外观。','Select appearance by unit template, job and side.')});
    for (const [value,table,row,variant,edition] of visualReferences[domain] ?? []) {
      const [nameEn,nameZh] = table===1 ? jobNames[row] : templateNames[row].slice(1);
      const sides = domain==='sprite' ? ['普通','备用','敌方','敌方备用'] : ['普通','敌方'];
      const sidesEn = domain==='sprite' ? ['normal','alternate','enemy','enemy alternate'] : ['normal','enemy'];
      const reference = table===1?'职业':'模板', referenceEn = table===1?'job':'template';
      const exampleZh = nameZh.trim() || reference+' '+row, exampleEn = nameEn.trim() || referenceEn+' '+row;
      entities.register({id:'unit-visual.'+domain+'-'+value,kind:'unit-visual-resource',storage:{space:'unit.visual.'+domain,value},
        implementation,evidence:[{report:'unit-visual-properties.json',edition,table,row,variant}],
        locales:locales(zh+' · '+exampleZh+'（'+sides[variant]+'）',en+' · '+exampleEn+' ('+sidesEn[variant]+')',
          '取自'+edition+' 的'+reference+' '+row+'，其他单位可共用该资源。',
          'Referenced by '+edition+' '+referenceEn+' '+row+'. Other units can share this resource.')});
    }
  }
  function fields(template) {
    const base = template?2:0, atlas = template?24:63;
    const definitions = [
      ['portrait',base,2,'portrait','普通头像','Normal portrait'], ['enemyPortrait',base+2,2,'portrait','敌方头像','Enemy portrait'],
      ['sprite',base+4,2,'sprite','普通角色动作资源','Normal actor sprite'], ['alternateSprite',base+6,2,'sprite','备用动作资源','Alternate sprite'],
      ['enemySprite',base+8,2,'sprite','敌方动作资源','Enemy sprite'], ['enemyAlternateSprite',base+10,2,'sprite','敌方备用动作资源','Enemy alternate sprite'],
      ['palette',base+12,1,'palette','普通调色板偏移','Normal palette offset'], ['enemyPalette',base+13,1,'palette','敌方调色板偏移','Enemy palette offset'],
      ['atlas',atlas,1,'atlas','普通菜单单位图像','Normal menu unit image'], ['enemyAtlas',atlas+1,1,'atlas','敌方菜单单位图像','Enemy menu unit image'],
    ];
    return definitions.map(([key,offset,width,domain,zh,en])=>({
      id:'visual.'+key,offset,width,kind:domain==='palette'?'number':'entity',
      ...(domain==='palette'?{}:{entitySpace:'unit.visual.'+domain}),guardEntities:['code.unit-visual-'+domain],evidence,
      locales:locales(zh,en,template?'具名单位优先使用模板外观；部分可变职业另查职业表。':'通用单位依阵营读取职业外观，可变职业也可绕过模板。',
        template?'Named units prefer template appearance. Some resettable jobs use job appearance instead.':
        'Generic units read job appearance by side. Resettable jobs can bypass the template.')}));
  }
  const dialogue = templateDialogueFields(entities,locales,proof,code.types);
  schemas.register({id:'unitTemplates',tableId:0,stride:28,recordCount:114,fields:[...fields(true),...dialogue.templateFields]});
  return [...fields(false),...dialogue.jobFields];
}
