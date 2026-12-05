// Native predicates used by skill-record byte +0x0a.
const functions = {
  Unit_CheckAbilityCondition: { cpu: 'arm9', namespace: 'arm9.main', symbol: 'Unit_CheckAbilityCondition', ramAddress: 0x20b64e8,
    size: 564, sha256: '8c1ae678b2b9d8def07c0577998c13a1c44cb67a428d2f709d4b6c16dded2901' },
  Unit_IsOnTileWithFlags: { cpu: 'arm9', namespace: 'arm9.main', symbol: 'Unit_IsOnTileWithFlags', ramAddress: 0x20b517c,
    size: 88, sha256: '718f0c42f2403f95d52679d4e1483d964394a835feef8ea4aea1243450c232f0' },
  Unit_GetTilePosition: { cpu: 'arm9', namespace: 'arm9.main', symbol: 'Unit_GetTilePosition', ramAddress: 0x206e018,
    size: 96, sha256: '24499143a16bcdf4173263a73510f0a70fd4a094cb9658a99e33651fd02a2bbe' },
  Map_GetMaskedTileFlags: { cpu: 'arm9', namespace: 'arm9.main', symbol: 'Map_GetMaskedTileFlags', ramAddress: 0x2090298,
    size: 84, sha256: '69434ac4da4f63b3f15e82a7db8ddf24b54e3efc587d74196d11098b0ea320c7' },
  SaveData_GetSceneLoadParameters: { cpu: 'arm9', namespace: 'arm9.main', symbol: 'SaveData_GetSceneLoadParameters', ramAddress: 0x20bcb88,
    size: 20, sha256: '912b1545f82ae1f6d3883b41179f4933f35c4a453286df1fe9f52fa31b4b5121' },
  Unit_GetProperty: { cpu: 'arm9', namespace: 'arm9.main', symbol: 'Unit_GetProperty', ramAddress: 0x20b4e18,
    size: 584, sha256: 'b895f3e09fddf0ade7f36ff16d98b491b8c82e65004e7bffc80e67ff61d55652' },
  Unit_TestFlagSafe: { cpu: 'arm9', namespace: 'arm9.main', symbol: 'Unit_TestFlagSafe', ramAddress: 0x20b5980,
    size: 40, sha256: '83e71cb23df774b261b4e7bfea7af5c5692e2b8197cf69ff6df73f1649511fbe' },
  BitArray_Test: { cpu: 'arm9', namespace: 'arm9.main', symbol: 'BitArray_Test', ramAddress: 0x208a674,
    size: 48, sha256: '1cef0f47b1e9310d30550e132090845cd634ff2314d02d2bbef579dfa65aab8a' },
  Battle_CountUnitsByDataGroup: { cpu: 'arm9', namespace: 'arm9.main', symbol: 'Battle_CountUnitsByDataGroup', ramAddress: 0x20bc7c4,
    size: 388, sha256: '78b78f31239c1d276c32c9b0f231e036bf1c45d5a11d8a6cbbb8c23cc3dac1c0' },
  BattleSlot_GetArray: { cpu: 'arm9', namespace: 'arm9.main', symbol: 'BattleSlot_GetArray', ramAddress: 0x20bca94,
    size: 16, sha256: 'f41e762a0aa97dbfbe9968817a8947796dbf8b2bbb56951635abc07c8dc6925d' },
  BattleSlot_GetProperty: { cpu: 'arm9', namespace: 'arm9.main', symbol: 'BattleSlot_GetProperty', ramAddress: 0x20b5278,
    size: 428, sha256: '4673bffc525e94ce45ed935b85a44ea749ef3abc9f4f739e5235fe4f956ce3dd' },
};

export const controlFamilies = [
  [10, 'Baknamy', '巴克纳姆'],
  [11, 'Sprite', '精灵'],
  [12, 'Lamia', '拉弥亚'],
  [13, 'Wolf', '狼'],
  [14, 'Dreamhare', '梦兔'],
  [15, 'Werewolf', '狼人'],
  [16, 'Antlion', '蚁狮'],
  [17, 'Shelling', '龟'],
  [18, 'Malboro', '魔界花'],
  [19, 'Deadly Nightshade', '龙葵'],
  [20, 'Cockatrice', '蛇鸡'],
  [22, 'Flan', '布丁'],
  [23, 'Bomb', '炸弹'],
  [24, 'Zombie', '僵尸'],
  [25, 'Ghost', '幽灵'],
  [26, 'Deathscythe', '死神'],
  [27, 'Floating Eye', '浮游眼'],
  [28, 'Ahriman', '阿里曼'],
  [30, 'Headless', '无头骑士'],
  [31, 'Behemoth', '贝希摩斯'],
  [33, 'Drake', '飞龙'],
];

export function registerMenuConditions(entities, locales, rowReader) {
  const f = functions;
  function add(value, key, zh, en, zhDetail, enDetail, readers) {
    entities.register({ id: 'condition.' + key, kind: 'menu-condition',
      storage: { space: 'ability.menuCondition', value }, locales: locales(zh, en, zhDetail, enDetail),
      evidence: [{ report: 'menu-conditions.json', appliedBy: 0x020b64e8 }],
      implementation: [rowReader, f.Unit_CheckAbilityCondition, ...readers] });
  }
  add(0, 'none', '无额外条件', 'No extra condition', '通过本项菜单检查。',
    'Pass this menu condition.', []);
  const terrains = [
    ['water','水中','Water'], ['natural','自然地形','Natural terrain'],
    ['artificial','人造地形','Artificial terrain'], ['vegetation','草地等植被地形','Grass or similar terrain'],
    ['barren','荒地','Barren ground'],
  ];
  terrains.forEach(([key,zh,en],i) => add(i+1, 'terrain.'+key, '站在'+zh, 'Stand on '+en.toLowerCase(),
    '检查施术者脚下的地形。','Check terrain under the acting unit.',
    [f.Unit_IsOnTileWithFlags,f.Unit_GetTilePosition,f.Map_GetMaskedTileFlags]));
  const weather = [['sun','晴天','Sunshine'],['rain','雨天','Rain'],['snow','雪天','Snow'],['mist','浓雾','Thick Mist']];
  weather.forEach(([key,zh,en],i) => add(i+6,'weather.'+key,zh,en,
    '检查当前场景的地图效果。','Check the current scene map effect.',[f.SaveData_GetSceneLoadParameters]));
  add(10,'caster.rider-types','陆行鸟骑乘形态','Chocobo rider forms',
    '施术者类型必须属于原版 157 至 162。','The acting unit must have a retail type from 157 through 162.',[f.Unit_GetProperty]);
  for (const [value,bit,zh,en] of [[11,56,'炮击准备状态','Cannon preparation state'],[12,72,'净化技能所需状态','Sanctify prerequisite state']]) {
    add(value,'caster.flag-'+bit,zh,en,'检查施术者的状态位 '+bit+'。','Require acting unit status bit '+bit+'.',
        [f.Unit_TestFlagSafe,f.Unit_GetProperty,f.BitArray_Test]);
  }
  for (const [race,en,zh] of controlFamilies) {
    add(12+race,'enemy.'+en.toLowerCase().replaceAll(' ','-'),'场上有'+zh+'族敌人','Enemy present: '+en,
      '战斗槽中须存在符合状态与阵营条件的该族单位。施放时另行检查选中的目标。',
      'Require an eligible enemy of this family in a battle slot. The effect checks the selected target separately.',
      [f.Battle_CountUnitsByDataGroup,f.BattleSlot_GetArray,f.BattleSlot_GetProperty,f.Unit_GetProperty,
        f.Unit_TestFlagSafe,f.BitArray_Test]);
  }
}
