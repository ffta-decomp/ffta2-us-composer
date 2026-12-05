import { inventoryNames } from './inventory-names.mjs';
import { flagJobs, jobNames } from './job-choice-data.mjs';

export function registerAuctionRewards(entities, schemas, locales, proof) {
  const overlay = (id, symbol, ramAddress, size, sha256) => ({
    cpu:'arm9', segment:'overlay', overlayId:id, namespace:'arm9.overlay'+String(id).padStart(3,'0'),
    symbol, ramAddress, size, sha256,
  });
  const itemPreview = overlay(5,'AuctionSub_HandleItemPreviewMessage',0x21341ac,352,'7e81790441257dba1c59decea9dad76912a0a3615fd9b088186d5149b134d70b');
  const getFlag = proof('SaveData_GetFlag',0x20d0bf8,40,'32545fc27b58d53138fbf350d804333e963ca5cdb36795aad5d47a4ba2ab897a');
  const common = [getFlag,
    proof('Auction_GetSavedState',0x20e89a0,20,'dc438764681892b5acdcd9ea1006ae729f66a20dcedb10d9f00490b03f3af2ff'),
    proof('Rand_NextU32',0x201eb88,64,'3a3d3266db2b1ed616035933816694b102f414462b16cdd4c9cd8b4238de0c58'),
    proof('_u32_div_f',0x2019f48,484,'3b0403581ea03e86bdfc0cde00ea2ca13f522291aec399b93ecdf2fef57944eb')];
  const evidence = [{report:'auction-rewards.json'}];
  for (const [value, [en, zh]] of inventoryNames.entries()) {
    entities.register({id:'inventory.item-'+value,kind:'inventory-item',storage:{space:'inventory.item',value},
      implementation:[itemPreview],evidence:[{report:'auction-rewards.json',messageId:11000+value}],
      locales:locales(value?(zh.trim()||'未命名物品'):'无物品',value?(en.trim()||'Unnamed item'):'No item',
        '使用库存物品编号，名称来自消息组 11。','Inventory item ID with its name in message group 11.')});
  }
  for (const [value, jobs] of flagJobs) {
    const names = index => jobs.filter(Boolean).map(i=>jobNames[i][index]).join(' / ');
    entities.register({id:'auction.condition-'+value,kind:'auction-condition',storage:{space:'auction.flag',value},
      implementation:[getFlag],evidence, locales:locales(value?'已开启转职选项 · '+names(1):'始终加入抽选',
        value?'Job choice unlocked · '+names(0):'Always in the draw',
        '非零时读取同编号存档位，置位才加入抽选。','A nonzero flag admits this slot only when the save bit is set.')});
  }
  const tables = [
    ['auctionAreaRewards',33,21,'地区拍卖奖池','Area auction reward pool',
      proof('Auction_GetAreaRewardData',0x20cb7e0,56,'6cc8f064e3a6c61b3ad0ece7319ff85818587073e129c80d71533f3e7f04a055'),
      overlay(3,'WorldMap_RollAuctionAreaReward',0x2133990,628,'53f5aa039b8d1cf9497b2d3cfc622f013c38b3d51c0b9a0e7edb49eb63ca73b2')],
    ['auctionGroupRewards',34,8,'拍卖组大奖池','Auction group grand prize pool',
      proof('Auction_GetRewardData',0x20cb818,56,'e276c36621018670fea638607fc9a9103c296d2a1f13753cd87c7bf2fe750766'),
      overlay(3,'WorldMap_RollAuctionReward',0x2133c04,636,'83b66d68247b37b33bb733c4883c79808684476ae65467fd42a64cb1d8b9e651')],
  ];
  for (const [id,tableId,recordCount,zh,en,getRecord,roll] of tables) {
    const guard = tableId === 33 ? 'code.auction-area-roll' : 'code.auction-group-roll';
    entities.register({id:guard,kind:'native-consumer',implementation:[getRecord,roll,...common],evidence,
      locales:locales(zh,en,'从满足条件的槽中抽取物品。','Choose an item from the eligible slots.')});
    const fields = [];
    for (let slot=0;slot<8;slot++) {
      const n = slot+1;
      fields.push({id:'prize.'+slot+'.item',kind:'entity',offset:slot*4,width:2,entitySpace:'inventory.item',
        guardEntities:[guard],evidence,locales:locales('候选物品 '+n,'Candidate item '+n,
          '重复物品占多个抽选位置。零也占一个位置。','Repeated items occupy multiple draw positions. Zero also occupies a position.')});
      fields.push({id:'prize.'+slot+'.condition',kind:'entity',offset:slot*4+2,width:2,entitySpace:'auction.flag',
        guardEntities:[guard],evidence,locales:locales('抽选条件 '+n,'Draw condition '+n,
          '零或已开启的存档位允许本槽加入候选。','A zero condition or a set save bit admits this slot.')});
    }
    schemas.register({id,tableId,stride:32,recordCount,fields});
  }
}
