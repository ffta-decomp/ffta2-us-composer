import { ComposerError, createRetailCatalog, sha256 } from '../../sdk/src/index.mjs';
import { v41Glyphs } from './v41-glyphs.mjs';

const schema = 'ffta2-us-composer.rom-extension/1';
const fontResource = 'menu/font/UseMoji_image.bin';
const fontFooter = '60d77624ee0c1b8531433fec5bbde58666845774e03f9225760e0f2f916959ed';

// Fingerprints from the 1.0.9 Clean release and the 1.0.9 Plus r2 build.
// The order is font image, width table, then the six text routines.
const sharedTextFingerprints = [
  'f974313065e0bc0b699832ca25c1d8f2e56941db2ddddd0e7dc302ced913468b',
  '8d6d37d0573e6ca7bef0d6de69e12dd0150915dad1b1b8f6db489e5521c95c8a',
  '00aec2a3270a3d332ce4a0bf04f5b8b0d37c8ddf0bdd45fa14972137ec1caf39',
  'e32a0304b5335d4bc807e49947cddafbfc976871d936cda66ab57ad2b4488eed',
  'a9a785aa4aaeeaad2868a2147f4f852ed4a519370cf6b0123a19fbc54568d980',
  'd50828598cd35102f144bcd11319d4ed49fd06ef54edca9339be47bfc9f672fa',
  '7f1225ea8ab720ee57b4740dcb802f99772d65a1def54ec77f7f0896ed5a5731',
];

const chineseProfile = {
  id: 'ffta2-us-chs-v41',
  language: 'zh-Hans',
  labels: {en:'FFTA2 US Chinese localization · V4.1 character table', 'zh-Hans':'FFTA2 美版汉化 · V4.1 字表'},
  glyphs: v41Glyphs,
  fingerprints: [
    ['6458e9101eee4373b226f9135cb93d860002972f6a2c45d2f93a3baac5104a1b', ...sharedTextFingerprints],
    ['5f2800bcb61ee2d421fee005b72edbed32db67ced01607bf195751acae454498', ...sharedTextFingerprints],
  ],
  async matchesRom(rom) {
    return await sha256(rom.readResource(fontResource).slice(-64)) === fontFooter;
  },
};

const enhancementRegions = [
  [0x02000c4c, 'b957b43d35dec19f552f8076c2402fc1d6a6edee15f34c1c45b51392f3427313'],
  [0x02159814, '8ab4dea38153883e17f2b5d6eeb43dca3623cfcea447aea942ac714c4a4eefca'],
];

const plusEnhancement = {
  schema,
  id: 'ffta2-us-chs.plus-r2.enhancement-menu',
  async matchesRom(rom) {
    if (rom.identity.textProfile !== chineseProfile.id) return false;
    try {
      for (const [ramAddress, expected] of enhancementRegions) {
        const {romOffset, size} = rom.locateCode({cpu:'arm9', ramAddress, size:16});
        if (await sha256(rom.read(romOffset, size)) !== expected) return false;
      }
      return true;
    } catch (error) {
      if (!(error instanceof ComposerError)) throw error;
      return false;
    }
  },
};

export function createCatalog() {
  return {
    ...createRetailCatalog(),
    messageProfiles: [chineseProfile],
    romExtensions: [plusEnhancement],
    romExtensionLabels: {
      [plusEnhancement.id]: {en:'Plus r2 enhancement menu detected', 'zh-Hans':'已识别 Plus r2 增强菜单'},
    },
  };
}
