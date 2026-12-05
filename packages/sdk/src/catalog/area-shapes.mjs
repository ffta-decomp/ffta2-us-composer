import { areaBranches, areaCallees } from './area-bindings.mjs';

const shapes = [
  ['diamond','目标中心菱形','Target-centered diamond','先选中心，再按作用参数展开。在射程为一且排除自身的条件下转入武器规则。','Select a center, then expand the area. Range one with self excluded selects the weapon branch.'],
  ['axis','贯穿整条横线或纵线','Bidirectional axis','沿所选横轴或纵轴向两端延伸。目标与起点重合或不在同轴时返回空。','Extend both ways on the selected axis. Coincident or off-axis targets yield no effect tiles.'],
  ['ray','定向射线','Directed ray','十字选格，按选中方向延伸，作用长度取射程。','Select along a cross, then extend in the selected direction up to the range.'],
  ['empty','空形状（原版未用）','Empty shape (unused in retail)','原生分支返回零格。','The native branch returns zero tiles.'],
  ['perimeter','施放者相邻格','Tiles beside the caster','枚举与施放者占地边缘相邻的格子。','Collect the tiles adjacent to the caster footprint.'],
  ['unit-positions','场上单位所在格','Battlefield unit positions','选格阶段使用大菱形，作用阶段按单位列表和包含自身标志收集坐标。','Selection uses a large diamond. Effects collect eligible unit positions with a separate caster-inclusion flag.'],
  ['fan','定向四格扇面','Directional four-tile fan','沿选中方向取近处一格、远处一排三格，再检查地形与高度。','Test one tile ahead and three across the next row, subject to terrain and height checks.'],
  ['weapon','按武器取范围','Weapon-dependent area','读取装备射程，按远程类别、状态和施放阶段选择菱形或射线。','Read weapon range and select a diamond or ray according to weapon class, state and phase.'],
  ['caster-diamond','以施放者为中心的菱形','Caster-centered diamond','两个阶段都将中心设为施放格，应用菱形作用参数。','Both phases use the caster tile as the center of the effect diamond.'],
  ['wide-axis','朝向三列宽射线','Facing-based three-lane ray','选格覆盖四向宽射线，作用阶段按朝向枚举三列，上限为 255 步。','Select from four wide rays. Effects cover three lanes along the facing axis, capped at 255 steps.'],
  ['white-hole','白洞的限长宽射线','Limited wide ray (White Hole)','三列宽，步数取作用参数；单位类型 133 使用固定方向。','Three lanes with a step limit from the area parameter. Unit type 133 uses a fixed direction.'],
  ['flag-alternates','已激活位置组的备选格','Alternate tiles of active groups','七组剧情标志中，枚举已置位组的备选坐标。','Collect alternate coordinates from each of seven groups whose story flag is set.'],
  ['wisp','雾灵所在格','Neukhia wisp positions','选格列出雾灵位置，作用格要求目标坐标匹配雾灵。','List wisp positions for selection. The effect tile must coincide with a wisp.'],
  ['stun-crush','地震击的相邻格','Footprint perimeter (Stun Crush)','共用占地相邻格收集器，保留地震击的原版编号。','Use the footprint perimeter collector with the distinct retail Stun Crush index.'],
  ['vine-lash','触手的相邻格','Footprint perimeter (Vine Lash)','共用占地相邻格收集器，保留触手的原版编号。','Use the footprint perimeter collector with the distinct retail Vine Lash index.'],
  ['cloud','以施放者为中心的四格云雾','Four-tile-radius cloud','以施放格为中心取半径四格，检查高差与包含自身标志。','Collect a diamond of radius four at the caster with height and caster-inclusion checks.'],
  ['repel','侵攻与喙突的限长宽射线','Limited wide ray (Repel and Peck)','与白洞共用分支，原版保留独立编号。','Shares the limited wide-ray branch with White Hole and retains its own retail index.'],
  ['devour','疾咬与主武器的限长宽射线','Limited wide ray (Devour and Primary Weapon)','与白洞共用分支，原版保留独立编号。','Shares the limited wide-ray branch with White Hole and retains its own retail index.'],
  ['flag-primary','未激活位置组的主格','Primary tiles of inactive groups','七组剧情标志中，枚举未置位组的主坐标。','Collect primary coordinates from each of seven groups whose story flag is clear.'],
  ['placement','事件配置的召唤格','Event-configured placement tiles','读取配置项 4–7 的有效格，作用阶段排除施放格并匹配所选坐标。','Read valid placement entries 4–7. At effect time exclude the source tile and match the selected coordinates.'],
];

export function registerAreaShapes(entities, locales, readers) {
  for (const { value, address, callees } of areaBranches) {
    const [key, zh, en, zhDetail, enDetail] = shapes[value];
    const wideRay = [9,10,16,17].includes(value);
    const dependencies = wideRay ? [...callees,'Battle_CollectRayTilesWithinHeightDifference'] : callees;
    entities.register({ id: 'shape.' + key, kind: 'area-shape',
      storage: { space: 'ability.geometry.shape', value },
      locales: locales(zh, en, zhDetail, enDetail),
      evidence: [{ report: 'area-dispatch.json', branch: address, nativeQuery: 0xa07 },
        ...(wideRay ? [{report:'wide-ray-tiles.json', consumer:0x02045218}] : [])],
      implementation: [...readers, ...dependencies.map(name => areaCallees[name])] });
  }
}

export function registerAreaParameters(entities, locales) {
  const native = ['Ability_GetDiamondAreaRadiusAndCenterPolicy','Battle_CollectFourDirectionalWideRayTiles',
    'Battle_CollectThreeParallelRayTiles'].map(name => areaCallees[name]);
  const radii = new Map([[4,1],[5,1],[12,2],[13,2]]);
  for (let steps = 0; steps <= 255; steps++) {
    const radius = radii.get(steps) ?? 0;
    const omitCenter = steps === 4 || steps === 12;
    const zh = radius ? `半径 ${radius} 格（${omitCenter ? '去' : '含'}中心）` : '仅中心格';
    const en = radius ? `Radius ${radius} (${omitCenter ? 'omit' : 'include'} center)` : 'Center only';
    entities.register({ id: `area-parameter.r${radius}-${omitCenter ? 'ring' : 'filled'}-steps${steps}`,
      kind: 'area-parameter', storage: { space:'ability.geometry.parameter', value:steps },
      locales: locales(`${zh}／宽射线 ${steps} 步`, `${en} / wide ray ${steps} steps`,
        '菱形读取半径及中心策略。白洞、侵攻与疾咬等限长宽射线读取步数。',
        'Diamond effects use the radius and center policy. Limited wide rays such as White Hole, Repel and Devour use the step count.'),
      implementation: native,
      evidence: [{ report:'weapon-area-probes.json', syntheticValues:256 }, { report:'area-dispatch.json', fieldOffset:13 }] });
  }
}
