import { inventoryNames } from './inventory-names.mjs';

export function registerBazaarRecipes(entities, schemas, locales, proof) {
  const overlay = (symbol, ramAddress, size, sha256) => ({
    symbol, ramAddress, size, sha256, cpu:'arm9', segment:'overlay', overlayId:8, namespace:'arm9.overlay008',
  });
  const group = proof('Shop_GetRecipeGroupData',0x020cb60c,60,'ef6b6f4a239abdc5ae7771cf08b404a407670a80aeb9a3bf14638a55d8049355');
  const recipe = proof('ItemRecipe_GetData',0x020cb648,64,'136f3f7f559be0714574c10d930ea30a4a24d4ee6b46b09a5e3987438af36ddf');
  const select = overlay('Shop_UpdateRecipeIngredientSelectability',0x02134cfc,452,'1eea51a1da66378e1357e1005a1a5e2c5463b6ed323d61b91e0068a281cd421d');
  const choices = overlay('Shop_BuildRecipeIngredientChoices',0x02134b10,396,'7cea05911bd1465b383313c6ac5d80a93d391b11ca1a471e0d5854eb46864b1b');
  const indicator = overlay('Shop_GetRecipeSlotIndicatorGroup',0x02133634,140,'716dda274ecd22916dc2ef019ad341a74fd3b4de5e01b7cfa924e95dc1ce7ff7');
  const draw = overlay('Shop_DrawRecipeGroupRow',0x02133898,960,'d7bad935d1fb6c265280780bb2b5d1bc264357ab1724ff6a2103c6ae4134a202');
  const evidence = [{report:'bazaar-recipes.json'}];
  const spaces = {
    product: [group,recipe,select],
    material: [recipe,choices,select],
    indicator: [group,indicator,draw],
  };
  const descriptions = {
    product:['成品的物品编号同时索引其材料配方。','The product item ID also indexes its ingredient recipe.'],
    material:['此槽引用交易品材料，零表示空槽。','This slot refers to a loot ingredient. Zero denotes an empty slot.'],
    indicator:['启用的成品槽按此编号共享列表状态图标。','Active product slots with this number share a list status indicator.'],
  };
  function register(role,value,zh,en) {
    const space = 'bazaar.'+role;
    entities.register({id:space+'-'+value,kind:'bazaar-'+role,storage:{space,value},
      implementation:spaces[role],evidence,locales:locales(zh,en,...descriptions[role])});
  }
  for (const [id,[en,zh]] of inventoryNames.entries()) {
    if (id < 412) register('product',id,id ? zh.trim() || '未命名成品' : '空成品槽',id ? en.trim() || 'Unnamed product' : 'Empty product slot');
    if (id === 0 || (id >= 431 && id <= 634)) register('material',id,id ? zh.trim() : '空材料槽',id ? en.trim() : 'Empty ingredient slot');
  }
  register('indicator',0,'空槽无图标','Empty slot without indicator');
  for (let n=1;n<=5;n++) register('indicator',n,'列表状态图标 '+n,'List status indicator '+n);
  function field(id,role,offset,width,zh,en) {
    return {id,kind:'entity',offset,width,entitySpace:'bazaar.'+role,guardEntities:['bazaar.'+role+'-0'],
      evidence,locales:locales(zh,en,...descriptions[role])};
  }
  const fields = [];
  for (let slot=0;slot<10;slot++) {
    fields.push(field('slot.'+slot+'.product','product',4+4*slot,2,'成品 '+(slot+1),'Product '+(slot+1)));
    fields.push(field('slot.'+slot+'.indicator','indicator',6+4*slot,1,'状态图标组 '+(slot+1),'Status indicator group '+(slot+1)));
  }
  schemas.register({id:'bazaarGroups',tableId:25,stride:44,recordCount:106,fields});
  schemas.register({id:'bazaarRecipes',tableId:26,stride:8,recordCount:412,
    fields:[0,1,2].map(slot=>field('ingredient.'+slot,'material',2*slot,2,'材料 '+(slot+1),'Ingredient '+(slot+1)))});
}
