export function jobAttachmentFields(entities,locales,proof,propertyReader) {
  const common = [propertyReader,
    proof('Unit_GetDataProperty',0x020b6140,120,'3790bd1aee14110b1b0e3402ac8a5a40ab17489d82417715425c5cec0e25c7ff'),
    proof('Curve_EvaluateAttachedPositionCore',0x02029ef0,3424,'c06cd28382953450f14673381652c3a0c6a0e0474bd1a8f4f07804165378feb8'),
    proof('Curve_EvaluateAttachedMatrix',0x0202ac50,3476,'fa88a935bdb7639518a3c3c7133c0e6c49846759f45a6daefce3760a2ddd7131')];
  const effect = proof('UnitActor_GetEffectAttachmentPosition',0x0206deec,60,'1f44ab2198b2bd729aa07d60f3857cf5707e2902396347fffdcfea6e9713b93b');
  const render = proof('UnitActor_GetEffectiveRenderPositionByUnit',0x0206df28,44,'7ce551c56533b25079d5ee46f7c94cb7bfc91a7260bbcd242bdc2a0fc5484044');
  const fields = [];
  for (const [selector,offset,reader,zh,en] of [
    [3,53,render,'带朝向修正的渲染位置','Facing-adjusted render position'],
    [0,55,effect,'单位特效挂点','Unit effect anchor'],
    [2,57,render,'单位渲染位置','Unit render position'],
  ]) {
    const guard = 'code.job-effect-anchor-'+selector;
    const evidence = [{report:'job-attachment-offsets.json',attachmentSubselector:selector}];
    entities.register({id:guard,kind:'native-consumer',implementation:[...common,reader],evidence,
      locales:locales(zh,en,'在投影后的单位坐标上应用职业偏移。','Apply job offsets to projected unit coordinates.')});
    for (const [index,axis] of ['x','y'].entries()) {
      const horizontal = axis==='x';
      const description = horizontal
        ? ['朝向 2、3 时先取反，再从投影横坐标减去偏移。位置求值路径另检查镜像。',
           'Facing 2 or 3 negates the offset before subtraction from projected X. The position evaluator also checks mirroring.']
        : selector===3 ? ['朝向 1、3 时先加 8，再从纵坐标减去有符号偏移。',
           'Facing 1 or 3 adds 8 before the signed offset is subtracted from projected Y.']
        : ['从投影纵坐标减去有符号偏移。','Subtract the signed offset from projected Y.'];
      fields.push({id:'attachment.'+selector+'.'+axis,offset:offset+index,width:1,kind:'number',signed:true,
        guardEntities:[guard],evidence,locales:locales(zh+' '+axis.toUpperCase()+' 偏移',en+' '+axis.toUpperCase()+' offset',...description)});
    }
  }
  return fields;
}
