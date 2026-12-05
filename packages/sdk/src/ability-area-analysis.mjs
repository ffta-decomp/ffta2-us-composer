// Battle_BuildAbilityTileList (ARM 0x02045F50), modes 0 and 1.
export function analyzeAbilityArea(geometry, {includeCaster, adjacentWeapon, ability, placesObject}, locale) {
  const {shape, range, parameter, height} = geometry;
  if (![shape, range, parameter, height].every(field => field.verified)) return null;

  const heightLimit = height.value;
  const en = locale === 'en';
  const pair = (selection, effect) => ({selection:selection[en ? 1 : 0], effect:effect[en ? 1 : 0]});
  if (shape.raw === 7 || adjacentWeapon) {
    if (adjacentWeapon && (!adjacentWeapon.range.verified || !adjacentWeapon.category.verified)) return null;
    const ranged = adjacentWeapon && [15,16,17,19,20,24].includes(adjacentWeapon.category.raw);
    const weaponRange = adjacentWeapon?.range.value;
    const source = adjacentWeapon
      ? ['改用物品 0 的射程 '+weaponRange+' 格。', 'Use item 0’s range ('+weaponRange+').']
      : ['读取当前武器的射程。', 'Use the current weapon’s range.'];
    const raySelect = ['沿施放格的四个正方向收集受高度限制的射线。', 'Collect four cardinal height-limited rays from the caster tile.'];
    const rayEffect = ['沿施放格指向所选格的方向收集射线。高度容差随步数递减，并由行动标志决定哪一侧的高差可以中断射线。',
      'Collect a ray from the caster toward the selected tile. Height tolerance decreases with each step, and an action flag controls which side of the height difference can stop the ray.'];
    if (adjacentWeapon && !ranged) {
      return pair([source[0]+raySelect[0],source[1]+' '+raySelect[1]],rayEffect);
    }
    const rangedSelection = ['远程武器按武器射程从施放格收集菱形。', 'Ranged weapons collect a diamond around the caster based on weapon range.'];
    const rangedEffect = ability === 799
      ? ['远程武器通常只作用于所选格。施放者处于武器范围扩展状态时，以所选格为中心取半径 1、高差上限 3。', 'Ranged weapons normally affect the selected tile. If the caster has weapon area expansion, collect a radius-one diamond around that tile with a height limit of 3.']
      : ['远程武器只作用于所选格。', 'Ranged weapons affect only the selected tile.'];
    const selection = [source[0]+rangedSelection[0],source[1]+' '+rangedSelection[1]];
    if (adjacentWeapon) return pair(selection,rangedEffect);
    return pair([selection[0]+'其他武器：'+raySelect[0],selection[1]+' For other weapons: '+raySelect[1]],
      [rangedEffect[0]+'其他武器：'+rayEffect[0],rangedEffect[1]+' For other weapons: '+rayEffect[1]]);
  }

  const areaByte = parameter.raw;
  const radius = [4,5].includes(areaByte) ? 1 : [12,13].includes(areaByte) ? 2 : 0;
  const excludesCenter = [4,12].includes(areaByte);
  const caster = shape.raw === 8;
  const centerZh = caster ? '施放格' : '所选格';
  const centerEn = caster ? 'caster tile' : 'selected tile';
  const placement = placesObject
    ? ['另外要求地形允许放置物件，且格子未被其他单位占用。','Also require placeable terrain and a tile free of other units.']
    : ['',''];
  const diamond = radius === 0
    ? ['只作用于'+centerZh+'。'+placement[0], 'Only the '+centerEn+' is affected. '+placement[1]]
    : ['以'+centerZh+'为中心，作用于半径 '+radius+' 格的菱形范围。'+(excludesCenter ? '跳过' : '包含')+'中心格，最大高差 '+heightLimit+'。'+placement[0],
      'Affects a radius-'+radius+' diamond around the '+centerEn+', '+(excludesCenter ? 'excluding' : 'including')+' the center, with a height limit of '+heightLimit+'. '+placement[1]];
  const cross = ['沿施放格的横轴和纵轴各向外最多 255 步，高差上限 '+heightLimit+'。',
    'Extend along both axes from the caster tile, up to 255 steps in each direction, with a height limit of '+heightLimit+'.'];
  const footprint = ['取施放者占地外缘相邻格，高差上限 '+heightLimit+'。',
    'Collect tiles next to the caster’s footprint, with a height limit of '+heightLimit+'.'];
  const directions = ['检查四个方向的扇面格，高差上限 '+heightLimit+'。',
    'Check the fan tiles in all four directions, with a height limit of '+heightLimit+'.'];
  const wideRayLength = shape.raw === 9 ? 255 : areaByte;
  const lane = wideRayLength === 0
    ? ['每列返回零格。', 'Each lane returns zero tiles.']
    : ['每列从距施放格第 2 步起扫描，最远到第 '+(wideRayLength+1)+' 步，高差上限 '+heightLimit+'。',
      'Scan each lane from step 2 through step '+(wideRayLength+1)+' from the caster, with a height limit of '+heightLimit+'.'];
  const wideSelect = ['按四个方向收集三列宽射线。'+lane[0],
    'Collect three-lane rays in all four directions. '+lane[1]];
  const orientation = shape.raw === 9 ? '' : (en ? ' Unit type 133 always uses +X.' : '单位类型 133 固定朝 +X。');
  const wideEffect = ['朝向 0、1 沿地图 +Y 展开，朝向 2、3 沿 +X 展开。'+lane[0]+orientation,
    'Facing 0 or 1 uses map +Y. Facing 2 or 3 uses +X. '+lane[1]+orientation];
  const empty = ['返回零格。', 'Return zero tiles.'];
  switch (shape.raw) {
    case 0: {
      const reach = range.value || 1;
      const tileLabel = reach === 1 ? 'tile' : 'tiles';
      return {...pair(['从施放格起，横向与纵向的格数相加，最多可选 '+reach+' 格远。最大高差 255。'+placement[0],
        'Select within '+reach+' '+tileLabel+' of the caster, counting horizontal and vertical steps. The height limit is 255. '+placement[1]], diamond),
        flatDiamond:{reach,radius,includesCaster:includeCaster,includesCenter:!excludesCenter}};
    }
    case 1:
      return pair(cross, ['沿施放格与所选格确定的同一行或列向两端展开，各最多 255 步，高差上限 '+heightLimit+'。两格重合或不在同一行列时返回零格。',
        'Extend both ways along their shared row or column, up to 255 steps each way, with a height limit of '+heightLimit+'. Coincident or off-axis tiles return zero tiles.']);
    case 2:
      return pair(cross, ['沿选定方向从施放格展开最多 '+range.value+' 步，高差上限 '+heightLimit+'。',
        'Extend from the caster tile in the selected direction for up to '+range.value+' steps, with a height limit of '+heightLimit+'.']);
    case 3:
      return pair(empty, empty);
    case 4: case 13: case 14:
      return pair(footprint, footprint);
    case 5:
      return pair(['以施放格为中心取半径 200 格的菱形，高差上限固定为 255。',
        'Collect a radius-200 diamond around the caster with a fixed height limit of 255.'],
      [includeCaster ? '从 18 个战斗单位槽收集合格单位的坐标，纳入施放者坐标。' : '从 18 个战斗单位槽收集合格单位的坐标，默认跳过施放者。',
        includeCaster ? 'Read positions from eligible units in the 18 battle slots, including the caster.' : 'Read positions from eligible units in the 18 battle slots, skipping the caster by default.']);
    case 6:
      return pair(directions, ['取所选方向前方一格，再取下一排三格，高差上限 '+heightLimit+'。',
        'Take one tile ahead and three tiles across the next row in the selected direction, with a height limit of '+heightLimit+'.']);
    case 8:
      return {...pair(diamond, diamond), flatDiamond:{radius,includesCenter:!excludesCenter}};
    case 9: case 10: case 16: case 17:
      return pair(wideSelect, wideEffect);
    case 11: {
      const alternate = ['读取已置位的剧情组，收集组内全部备选格。', 'Collect all alternate tiles from story groups whose flags are set.'];
      return pair(alternate, alternate);
    }
    case 12:
      return pair(['列出雾灵所在格。','List the tiles occupied by a Neukhia wisp.'],
        ['所选坐标与雾灵位置匹配时作用于该格。','Use the selected tile if the coordinates match a wisp.']);
    case 15: {
      const cloud = ['以施放格为中心取半径 4 格，高差上限 '+heightLimit+'，'+(includeCaster ? '允许施放者占格。' : '默认排除施放者占格。'),
        'Collect a radius-four diamond at the caster tile with a height limit of '+heightLimit+'. '+(includeCaster ? 'Allow the caster’s footprint.' : 'Exclude the caster’s footprint by default.')];
      return pair(cloud, cloud);
    }
    case 18: {
      const primary = ['读取未置位的剧情组，各收集一个主格。', 'Collect one primary tile from each story group whose flag is clear.'];
      return pair(primary, primary);
    }
    case 19:
      return pair(['事件召唤模板可用时，列出设置 4–7 中的有效格。','With a placement template available, list valid tiles from entries 4–7.'],
        ['所选格必须匹配有效的事件坐标，且与施放格不同。','The selected tile must match a valid event coordinate and differ from the caster tile.']);
    default:
      return null;
  }
}
