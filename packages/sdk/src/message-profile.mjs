import { ComposerError, sha256 } from './binary.mjs';

const fontResources = ['menu/font/UseMoji_image.bin', 'menu/font/FontWidthTable.bin'];
const textCode = [
  [0x02084d58, 0x11c], // Measure text
  [0x02085318, 0x0fc], // Advance by token
  [0x0204abc8, 0x050], // Copy text
  [0x020845e8, 0x0e0], // Copy glyph
  [0x0204cdf4, 0x550], // Draw text
  [0x02085078, 0x080], // Read message record
];
const fingerprints = {
  // A6FE retail rev0.
  'usa-retail': [
    '0c412f184f6952474f3cb1a503c1f0f85c7bb04f4abc31d229249ededeaeba46',
    'a1624b36847f2957706842cee1a11b1e7e059b51bcb247ee8c05cb3ef4aa3305',
    'c5532fc135347301416724b130d117b101326fae7fbe27ef92a7c04e52cd205b',
    '6621e0937f3c03c694bb8087b2f50adcfd182f178014aa1c8c1efe1e773f70ee',
    '7275362999f1be405a8626131c83de62c18dc0b91ef5412cebc4f1fb77d9cb2b',
    '456169ae95c706bec219906c986d79090a6eab18d4d322f3281e037fb53e1a42',
    '49f26e34016ebb64ffc33277cf211d378407c14ee3fa417b4dc36cbc796dac6b',
    '7f1225ea8ab720ee57b4740dcb802f99772d65a1def54ec77f7f0896ed5a5731',
  ],
};
fingerprints['usa-retail'] = [fingerprints['usa-retail']];

export function messageProfileLanguage(id, extension) {
  return id === 'usa-retail' ? 'en' : extension?.language ?? null;
}

export function canWriteMessageProfile(id) {
  return id === 'usa-retail';
}

export async function identifyMessageCharset(rom, extensions = []) {
  const ids = new Set(Object.keys(fingerprints));
  for (const profile of extensions) {
    if (typeof profile.id !== 'string' || !profile.id || ids.has(profile.id) ||
        !['en','zh-Hans'].includes(profile.language) ||
        !profile.fingerprints?.length || profile.fingerprints.some(row =>
          row.length !== fontResources.length + textCode.length || row.some(hash => !/^[0-9a-f]{64}$/.test(hash)))) {
      throw new ComposerError('text.invalidProfileExtension', {profile:profile.id});
    }
    ids.add(profile.id);
  }
  try {
    const regions = [
      ...fontResources.map(path => rom.readResource(path)),
      ...textCode.map(([ramAddress, size]) => rom.read(rom.locateCode({cpu:'arm9', ramAddress, size}).romOffset, size)),
    ];
    const actual = await Promise.all(regions.map(sha256));
    const matches = hashes => hashes.length === actual.length &&
      hashes.every((hash,index) => actual[index] === hash);
    const builtin = Object.keys(fingerprints).find(id => fingerprints[id].some(matches));
    if (builtin) return builtin;
    for (const extension of extensions) {
      if (extension.fingerprints.some(matches) && (!extension.matchesRom || await extension.matchesRom(rom))) {
        return extension.id;
      }
    }
    return null;
  } catch (error) {
    if (!(error instanceof ComposerError)) throw error;
    return null;
  }
}
