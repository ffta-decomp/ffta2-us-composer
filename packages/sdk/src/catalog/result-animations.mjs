import { abilityNames } from './ability-names.mjs';

export function resultAnimationFields(entities,locales,proof,table,code) {
  const build=proof('BattleResult_BuildUnitPresentation',0x020758d8,1640,'06081753f14aa80bd8a78e5e1ee38affb34b90b7678f42c368395e451fd0554d');
  const queue=proof('BattleVisual_QueueUnitActionAnimation',0x0206ca10,320,'101a9f71d0d3d8a31c7745791488c411b037c3cf087124bb87e0b90d3a15e7a8');
  const shared=[table,build,queue,code.abilities,code.types,
    proof('Unit_TestFlag',0x020635d0,28,'e855ff98ddfae67a065244eb3423cdcc63e3b7882d15b0496c5e29121e678d77'),
    proof('Unit_TestFlagSafe',0x020b5980,40,'83e71cb23df774b261b4e7bfea7af5c5692e2b8197cf69ff6df73f1649511fbe'),
    proof('Unit_GetDataProperty',0x020b6140,120,'3790bd1aee14110b1b0e3402ac8a5a40ab17489d82417715425c5cec0e25c7ff'),
    proof('BattleResult_GetOutcomeFlags',0x020709b0,16,'29efdc008cc5b1acbae8133ff5a7c66194dd931db69053fd22f8dcba79ff652f')];
  const fields=[];
  for (const [key,offset,zh,en,getter,examples] of [
    ['empty',12,'无纳入结果','No included outcome',
      proof('Unit_GetAbilityEmptyResultAnimationId',0x02062e9c,100,'46b442e7cb01e7dd55fda809e36e12d929e6bfafe8312d303de198b960e1d6ec'),
      [[0,0],[21,1],[22,16],[23,659],[255,6],[65534,81]]],
    ['normal',14,'有纳入结果','Included outcome',
      proof('Unit_GetAbilityResultAnimationId',0x02062df8,164,'7cd5b5588750b6a2e029ff80173259235bb140ab1e672b3189ce422854082787'),
      [[0,0],[16,83],[19,16],[20,535],[21,45],[24,1],[25,61],[26,26],[27,111],[28,75],[29,28],[255,27],[65534,72]]],
  ]) {
    const implementation=[...shared,getter];
    const guardEntities=['code.'+key+'-result-animation'];
    const evidence=[{report:'result-animations.json',consumer:getter.ramAddress}];
    const description=key==='normal'
      ? ['结果标志和单位状态可覆盖该动作。','Result flags and unit state can override this clip.']
      : ['当前表现阶段没有纳入的效果结果时，改用此动作。','Used when the current presentation phase includes no effect outcome.'];
    const names=locales(zh+'动作',en+' animation',...description);
    entities.register({id:guardEntities[0],kind:'native-consumer',implementation,evidence,locales:names});
    for (const [clip,skill] of examples) {
      const [english,chinese]=abilityNames[skill];
      const suffix=String(clip);
      const cn=clip>=255?'跳过单位动作排队 · '+suffix:clip===0?'单位自身动作槽 0':chinese+'等技能的单位动作 '+clip;
      const name=clip>=255?'Skip unit animation queue · '+suffix:clip===0?'Unit animation slot 0':english+' unit clip '+clip;
      entities.register({id:'result-clip.'+key+'-'+clip,kind:'result-clip',storage:{space:'result.clip.'+key,value:clip},
        locales:locales(cn,name,...description),implementation,evidence:[...evidence,{skill,profile:'retail'}]});
    }
    fields.push({id:key+'.clip',offset,width:2,kind:'entity',entitySpace:'result.clip.'+key,guardEntities,evidence,locales:names});
  }
  return fields;
}
