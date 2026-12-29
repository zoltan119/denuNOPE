'use strict';

// Every filter, in the order the panel shows them. "match" is the keyword looked for in the
// notices on a game's Steam page, or in its developer and publisher names for the companies.

const ANTI_CHEATS = [
  { id: 'eac', name: 'Easy Anti-Cheat', match: /easy ?anti/i },
  { id: 'battleye', name: 'BattlEye', match: /battl ?e? ?eye/i },
  { id: 'javelin', name: 'EA Javelin', match: /javelin|\bEA anti.?cheat|\bEAAC\b/i },
  { id: 'denuvo', name: 'Denuvo Anti-Cheat', match: /denuvo (anti.?cheat|anti.?tamper(ing)? and anti.?cheat)/i },
  { id: 'ricochet', name: 'RICOCHET', match: /ricochet/i },
  { id: 'ace', name: 'Anti-Cheat Expert', match: /anti.?cheat ?expert|\bACE\b/i },
  { id: 'nprotect', name: 'nProtect GameGuard', match: /nprotect|gameguard/i },
  { id: 'xigncode', name: 'XIGNCODE3', match: /xigncode/i },
  { id: 'nexon', name: 'Nexon Game Security', match: /nexon|\bNGS\b/i },
  { id: 'uncheater', name: 'UnCheater', match: /uncheater/i },
  { id: 'fredaikis', name: 'Fredaikis (FacSvc)', match: /fredaikis|\bfacs(vc|rv)\b/i },
  { id: 'sard', name: 'SARD', match: /\bSARD\b/ },
  { id: 'crackproof', name: 'CrackProof', match: /crack ?proof/i },
  { id: 'solution', name: 'Anti-Cheat Solution', match: /anti.?cheat solution/i },
];

// Only ever seen as kernel level.
const KERNEL_ONLY = [
  { id: 'redkard', name: 'RedKard', match: /red ?kard/i },
  { id: 'ironshield', name: 'IRONSHIELD', match: /iron ?shield/i },
  { id: 'krafton', name: 'Krafton (KSS)', match: /krafton|\bKSS\b/i },
  { id: 'hoyo', name: 'HoYoKProtect', match: /hoyokprotect/i },
  { id: 'gamersfirst', name: 'GamersFirst', match: /gamersfirst/i },
  { id: 'impact', name: 'IMPACT', match: /\bIMPACT\b/ },
  { id: 'nep', name: 'NEP', match: /\bNEP\b/ },
  { id: 'elytra', name: 'Elytra', match: /elytra/i },
  { id: 'bellring', name: 'Bellring', match: /bellring/i },
];

const CATEGORIES = [
  {
    id: 'drm',
    name: 'DRM',
    filters: [
      { id: 'denuvo', name: 'Denuvo Anti-Tamper', match: /denuvo/i },
      { id: 'ea', name: 'EA online activation', match: /\bEA (on-?line|app)\b|origin client/i },
      { id: 'enigma', name: 'Enigma Protector', match: /enigma/i },
      { id: 'ubisoft', name: 'Ubisoft online services', match: /ubisoft|uplay/i },
      { id: 'securom', name: 'SecuROM', match: /securom/i },
      { id: 'gfwl', name: 'Games for Windows Live', match: /games for windows/i },
      { id: 'kalypso', name: 'Kalypso Launcher', match: /kalypso/i },
      { id: 'arxan', name: 'Arxan', match: /arxan/i },
      { id: 'gameshield', name: 'GameShield', match: /game ?shield/i },
      { id: 'guardit', name: 'GuardIT', match: /guard ?it/i },
      { id: 'realflight', name: 'RealFlight activation', match: /realflight/i },
      { id: 'realitypump', name: 'Reality Pump DLM', match: /reality pump/i },
      { id: 'steam', name: 'Steam DRM', match: /steam drm/i },
      { id: 'tages', name: 'TAGES / SolidShield', match: /tages|solid ?shield/i },
      { id: 'vmprotect', name: 'VMProtect', match: /vm ?protect/i },
      { id: 'other', name: 'Any other DRM' },
    ],
  },
  {
    id: 'kernel',
    name: 'Kernel-level anti-cheat',
    note: 'Declared as kernel level on the store page.',
    filters: [
      ...ANTI_CHEATS.map((f) => (f.id === 'denuvo' ? { ...f, match: /denuvo/i } : f)),
      ...KERNEL_ONLY,
      { id: 'other', name: 'Any other kernel-level' },
    ],
  },
  {
    id: 'cheat',
    name: 'Other anti-cheat',
    note: 'Only when Steam lists it. Most games do not name these.',
    filters: [
      { id: 'vac', name: 'Valve Anti-Cheat (VAC)', match: /\bVAC\b|valve anti-?cheat/i },
      ...ANTI_CHEATS,
      { id: 'punkbuster', name: 'PunkBuster', match: /punk ?buster/i },
      { id: 'xtrap', name: 'X-Trap', match: /x-?trap/i },
      { id: 'fairfight', name: 'FairFight', match: /fair ?fight/i },
      { id: 'mygames', name: 'MY.GAMES / Mail.ru', match: /my\.games|mail\.ru/i },
      { id: 'hackshield', name: 'AhnLab HackShield', match: /hack ?shield/i },
      { id: 'treyarch', name: 'Treyarch Anti-Cheat', match: /treyarch/i },
      { id: 'anybrain', name: 'AnyBrain', match: /anybrain/i },
      { id: 'neac', name: 'NetEase (NEAC)', match: /\bNEAC\b|netease/i },
      { id: 'equ8', name: 'EQU8', match: /equ8/i },
      { id: 'faceit', name: 'FACEIT', match: /faceit/i },
      { id: 'warden', name: 'Warden (Blizzard)', match: /\bwarden\b/i },
      { id: 'other', name: 'Any other anti-cheat' },
    ],
  },
  {
    id: 'launcher',
    name: 'Launchers and accounts',
    note: 'Some are only needed for online play. "Any other" is mostly games with their own login.',
    filters: [
      { id: 'ubisoft', name: 'Ubisoft Connect / Uplay', match: /ubisoft|uplay/i },
      { id: 'ea', name: 'EA app / Origin', match: /\bEA (accounts?|app|on-?line)\b|origin client/i },
      { id: 'rockstar', name: 'Rockstar Games', match: /rockstar/i },
      { id: 'battlenet', name: 'Battle.net', match: /battle\.?net|blizzard/i },
      { id: 'activision', name: 'Activision', match: /activision/i },
      { id: 'bethesda', name: 'Bethesda.net', match: /bethesda|elder scrolls online/i },
      { id: 'xbox', name: 'Xbox / Microsoft', match: /xbox|microsoft/i },
      { id: 'playstation', name: 'PlayStation Network', match: /playstation/i },
      { id: 'epic', name: 'Epic Games', match: /\bepic (online|games|account)/i },
      { id: '2k', name: '2K', match: /\b2K\b/ },
      { id: 'paradox', name: 'Paradox', match: /paradox/i },
      { id: 'social', name: 'Google, Facebook or Apple', match: /google(?! firebase)|facebook|\bapple\b/i },
      { id: 'level', name: 'Level Infinite', match: /level infinite/i },
      { id: 'wargaming', name: 'Wargaming.net', match: /wargaming/i },
      { id: 'daybreak', name: 'Daybreak', match: /daybreak/i },
      { id: 'direwolf', name: 'Dire Wolf', match: /dire wolf/i },
      { id: 'ninjakiwi', name: 'Ninja Kiwi', match: /ninja ?kiwi/i },
      { id: 'kalypso', name: 'Kalypso', match: /kalypso/i },
      { id: 'arc', name: 'Arc / Perfect World', match: /\barc\b|perfect world/i },
      { id: 'glyph', name: 'Glyph', match: /glyph/i },
      { id: 'hirez', name: 'Hi-Rez', match: /hi-?rez/i },
      { id: 'ankama', name: 'Ankama', match: /ankama/i },
      { id: 'playdek', name: 'Playdek', match: /playdek/i },
      { id: 'nexon', name: 'Nexon', match: /nexon/i },
      { id: 'gaijin', name: 'Gaijin', match: /gaijin/i },
      { id: 'hoyoverse', name: 'HoYoverse', match: /hoyoverse/i },
      { id: 'gog', name: 'GOG', match: /\bGOG\b/ },
      { id: 'stardock', name: 'Stardock', match: /stardock/i },
      { id: 'stove', name: 'STOVE', match: /\bstove\b/i },
      { id: 'wb', name: 'WB Games', match: /\bWB\b|warner/i },
      { id: 'capcom', name: 'Capcom ID', match: /capcom/i },
      { id: 'frontier', name: 'Frontier', match: /frontier/i },
      { id: 'gearbox', name: 'Gearbox SHiFT', match: /\bshift\b|gearbox/i },
      { id: 'asmodee', name: 'Asmodee', match: /asmodee/i },
      { id: 'eugen', name: 'EugNet', match: /eugnet/i },
      { id: 'slitherine', name: 'Slitherine PBEM++', match: /slitherine/i },
      { id: 'trainz', name: 'MyTrainz', match: /trainz/i },
      { id: 'modio', name: 'mod.io', match: /mod\.io/i },
      { id: 'other', name: 'Any other account' },
    ],
  },
  {
    id: 'maker',
    name: 'Developers and publishers',
    filters: [
      { id: 'activision', name: 'Activision', match: /\bactivision\b/i },
      { id: 'bethesda', name: 'Bethesda', match: /\bbethesda\b/i },
      { id: 'blizzard', name: 'Blizzard', match: /^blizzard entertainment/i },
      { id: 'capcom', name: 'Capcom', match: /\bcapcom\b/i },
      { id: 'ea', name: 'Electronic Arts (EA)', match: /[Ee]lectronic [Aa]rts|ELECTRONIC ARTS|^EA\b/ },
      { id: 'konami', name: 'Konami', match: /\bkonami\b/i },
      { id: 'rockstar', name: 'Rockstar Games', match: /^rockstar (games|studios|north|new england|toronto|leeds|london|san diego|lincoln|india|vienna|vancouver)/i },
      { id: 'sega', name: 'Sega', match: /\bsega\b/i },
      {
        id: 'ubisoft',
        name: 'Ubisoft and its studios',
        // The studios are for games that do not mention Ubisoft itself.
        match: /ubisoft|^(red ?lynx|massive entertainment|nadeo|red storm|blue byte|related designs|blue mammoth)/i,
      },
    ],
  },
];

// Takes what Steam says about a game and returns filter names such as "drm:denuvo".
function classify({ drm = '', account = '', kernel = '', cheat = '', makers = [], vac = false }) {
  const tags = new Set();
  const add = (category, text) => {
    const hits = CATEGORIES.find((c) => c.id === category).filters.filter((f) => f.match?.test(text));
    for (const hit of hits) tags.add(`${category}:${hit.id}`);
    return hits.length;
  };

  // Some games name an anti-cheat in the DRM line, and one proudly says "DRM Free!".
  if (drm.trim() && !/drm.?free/i.test(drm)) {
    const cheats = add('cheat', drm);
    if (!add('drm', drm) && !cheats) tags.add('drm:other');
  }
  if (kernel.trim() && !add('kernel', kernel)) tags.add('kernel:other');
  if (cheat.trim() && !add('cheat', cheat)) tags.add('cheat:other');

  const launchers = add('launcher', `${account} / ${drm}`);
  if (account.trim() && !launchers) tags.add('launcher:other');

  for (const maker of makers) add('maker', maker.trim());
  if (vac) tags.add('cheat:vac');

  // The same anti-cheat is listed once, under kernel level if the page says so.
  for (const tag of [...tags]) {
    if (tag.startsWith('kernel:')) tags.delete(tag.replace('kernel:', 'cheat:'));
  }
  return [...tags];
}
