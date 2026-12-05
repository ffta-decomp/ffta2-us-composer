import { inventoryNames } from './inventory-names.mjs';

export function registerConsumables(entities, schemas, locales, proof) {
  const readers = {
    entry: proof('SystemData_GetShopItemEntry', 0x20cb400, 68, '673377667f7fbbceb20ceea31992b0662facd16a5bf035010f1ac3ed16a6c221'),
    buy: proof('ItemMenu_GetBuyPrice', 0x210ab28, 236, 'e7c8f90d85d50540b16c23187f3b8d44d59b83a8547b057e5fc7d2d80e465d3e'),
    sell: proof('ItemMenu_GetSellPrice', 0x2106eec, 240, '68ae2b2e1aab564a2c4b004f3bdb65fb6957079c2befd64a3fbacf3a08fb979b'),
    list: proof('ItemMenu_IsItemListed', 0x2108450, 152, '790fbcc797098c95f556c290131f8260f78466645accc25cc1c2f7dded93cbc5'),
    auction: proof('ItemMenu_IsAuctionPriceAdjustmentActive', 0x210ac3c, 32, 'cebfb1de2911d2c60d25ea56baea586aaaa4d4b88d0df8e3d4f59ff291418bee'),
    adjust: proof('SystemData_GetAdjustmentRecord', 0x20cb2cc, 60, '151ee7c94ce706fe6aa5c8ba2f2d2d77e0d69abde1adb08a236eb1045963ef0d'),
    category: proof('ItemMenu_GetItemCategory', 0x210a3d0, 264, 'd317abdbca38371f0a2a7e60b8d519a1af7ffef17c9109018f2de4c8ce14399c'),
    event: proof('EventScript_GetSavedEventState', 0x20d3a5c, 16, 'afbcc1f625ba222454afe97eee70414b283eb60c666d9d8c1ef936112949b2fd'),
  };
  const definitions = [
    ['price.buy', 0, '购买基础价', 'Base buy price',
      '购买时应用商店折扣与拍卖修正。', 'Shop discounts and the auction adjustment apply at purchase.',
      [readers.buy, readers.adjust, readers.auction]],
    ['price.sell', 2, '出售基础价', 'Base sell price',
      '拍卖修正生效时按 1.2 倍计算售价。', 'The auction adjustment multiplies the base sell price by 1.2.',
      [readers.sell, readers.auction]],
    ['shop.minimumEventState', 6, '上架所需剧情进度', 'Minimum story progress',
      '达到此值时上架。物品 415、416、427 至 430 始终隐藏。',
      'Lists at or above this progress. Items 415, 416 and 427–430 are always hidden.',
      [readers.list, readers.category, readers.event]],
  ];
  const fields = definitions.map(([id, offset, zh, en, zhDetail, enDetail, functions]) => {
    const guard = 'code.consumables.' + id.toLowerCase();
    const evidence = [{ report: 'consumables.json', consumer: functions[0].ramAddress }];
    const labels = locales(zh, en, zhDetail, enDetail);
    entities.register({ id: guard, kind: 'native-consumer', locales: labels,
      implementation: [readers.entry, ...functions], evidence });
    return { id, offset, width: 2, kind: 'number', guardEntities: [guard], locales: labels, evidence };
  });
  // Labels identify the observed source row. No confirmed consumer assigns these words a gameplay role.
  const evidence = [{report:'shop-table-callers.json'},{report:'consumables.json',table:17,offset:4}];
  const implementation = [readers.entry, readers.buy, readers.sell, readers.list];
  const guard = 'code.consumables.word4-layout';
  const space = 'consumable.word4';
  const labels = locales('原始记录值（用途待核）','Stored record value (use unresolved)',
    '原版各行依序保存 1 至 19。买价、卖价和上架代码均跳过此半字。',
    'Retail rows store 1 through 19. Buy, sell and listing code skip this halfword.');
  entities.register({id:guard,kind:'native-consumer',locales:labels,implementation,evidence});
  for (let value = 1; value <= 19; value++) {
    const item = 411 + value;
    const [en,zh] = inventoryNames[item];
    const name = locales(zh + '原版记录值 · ' + value,en + ' retail value · ' + value,
      '此值来自原版物品 ' + item + ' 的商店记录。修改后的游戏效果待核。',
      'Observed in the retail shop record for item ' + item + '. Gameplay effect unresolved.');
    entities.register({id:'consumable-word.retail-item-' + item,
      kind:'observed-consumable-word',storage:{space,value},locales:name,evidence,implementation});
  }
  fields.push({id:'record.observedWord',offset:4,width:2,kind:'entity',entitySpace:space,
    guardEntities:[guard],evidence,locales:labels});
  schemas.register({ id: 'consumables', recordEntity: {space:'inventory.item', first:412}, tableId: 17, stride: 8, recordCount: 19, fields });
}
