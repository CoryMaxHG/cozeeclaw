/* Tokyo world · who you can pick from each anime in "+ Add anime" (Cory, 10 Dec 2026), each in their fighting or sport outfit.
   window.ANIME_CAST[anime name, as characters.js spells it] → a list of character specs (same shape as characters.js).
   An anime not listed here offers just its main character from characters.js. */
window.ANIME_CAST = (function () {
  const C = (name, hair, hairCol, eyes, outfit, c1, c2, extras, face, aura, more) => Object.assign({ name, hair, hairCol, eyes, skin: '#ffdcc0', outfit, c1, c2, extras: extras || [], face: face || 'smile', aura: aura || '#ffd23e' }, more || {});
  const J = (name, hair, hairCol, eyes, c1, c2, num, face, aura, more) => C(name, hair, hairCol, eyes, 'jersey', c1, c2, [], face || 'determined', aura, Object.assign({ num }, more || {}));
  const G = ['gloves'];
  const cast = {
    'Originals': [      // painted original characters (Cory, 11 Dec 2026): keyed PNGs in sprites/, not from any anime. Picks in "+ Add anime" only; never Terminal characters.
      C('Sora', 'messy', '#f2f2f6', '#4ab0e8', 'gi', '#3aa8a0', '#efe4c8', [], 'grin', '#bfe8ff', { img: 'sora', fly: true }),
      C('Yume', 'long', '#b8a2d8', '#8a6ac8', 'robe', '#4a2a4a', '#c8b0e0', [], 'smile', '#c8a8ff', { img: 'yume', girl: true }),
      C('Marlo', 'messy', '#5a3a22', '#3a9a7a', 'coat', '#2a3a6a', '#e8b83a', ['sword'], 'grin', '#5ad0ff', { img: 'marlo' }),
      C('Rei', 'short', '#a8b8d0', '#d8a83a', 'coat', '#2a5a3a', '#e8dcc0', [], 'determined', '#5affd0', { img: 'rei' }),
      C('Ren', 'spiky', '#d8742a', '#c08a2a', 'jacket', '#6a7a4a', '#2a2a2e', [], 'grin', '#ff6a3a', { img: 'ren' }),
      C('Tora', 'ponytail', '#ff8a2a', '#ff8a2a', 'boxer', '#d02a30', '#e8b83a', ['gloves'], 'grin', '#ff8a2a', { img: 'tora', girl: true }),
    ],
    'Naruto': [
      C('Naruto', 'spiky', '#ffd23a', '#2d5f9e', 'jumpsuit', '#f08a2c', '#2b2624', ['headband', 'whiskers'], 'smile', '#ff9a3a'),
      C('Sasuke', 'messy', '#1e2030', '#2a2a3a', 'robe', '#ece8f2', '#5a3a8a', ['sword'], 'pout', '#8a5aff', { belt: '#5a3a8a' }),
      C('Sakura', 'long', '#ffa8c8', '#3aa86a', 'hero', '#d83a4a', '#2a2a3a', ['headband'], 'determined', '#ff7ab0'),
      C('Kakashi', 'spikyBig', '#e8ecf0', '#2a2a3a', 'flak', '#4a6a3a', '#2a3050', ['headband', 'mask'], 'pout', '#7ac8ff'),
      C('Itachi', 'ponytail', '#1e1e26', '#d0202a', 'cloak', '#1e1e2a', '#c8282e', ['headband'], 'pout', '#d0202a'),
      C('Gaara', 'short', '#c8382a', '#5ad0a0', 'robe', '#8a3a2a', '#d8c09a', ['gourd', 'lovemark'], 'pout', '#d8a85a'),
      C('Rock Lee', 'short', '#1e1e26', '#2a2a3a', 'hero', '#3a8a3a', '#ff8a2a', ['headband'], 'grin', '#5aff7a'),
      C('Hinata', 'long', '#2a2a5a', '#e6e0f2', 'jacket', '#e0d8ee', '#2a3060', ['neckband'], 'smile', '#b8a8ff', { girl: true }),      // Byakugan eyes, lavender jacket, headband round her neck
    ],
    'Dragon Ball': [
      C('Goku', 'spikyBig', '#1d1b26', '#2a2a3a', 'gi', '#ff8f2a', '#2f56c8', ['emblem'], 'grin', '#ffd84a', { emblem: '悟', fly: true }),
      C('Vegeta', 'spikyBig', '#1e1e26', '#2a2a3a', 'saiyan', '#2a4ad8', '#f6f6f6', [], 'determined', '#5a8aff', { fly: true }),
      C('Gohan', 'spiky', '#1e1e26', '#2a2a3a', 'gi', '#5a3a8a', '#d02a30', [], 'determined', '#ffd84a', { fly: true }),
      C('Piccolo', 'bald', '#7ac85a', '#2a2a3a', 'robe', '#5a3a8a', '#f6f6f6', ['cape', 'turban'], 'pout', '#9aff7a', { skin: '#8ad06a', fly: true, belt: '#3a6ad8' }),
      C('Trunks', 'messy', '#b09ad8', '#3a6ad8', 'jacket', '#3a4a8a', '#2a2a3a', ['sword'], 'determined', '#ffd84a', { fly: true }),
      C('Krillin', 'bald', '#ffdcc0', '#2a2a3a', 'gi', '#ff8f2a', '#2f56c8', ['emblem', 'dots'], 'grin', '#ffd84a', { emblem: '亀', fly: true }),
    ],
    'One Piece': [      // the Straw Hat crew, then Ace and Boa Hancock (Cory, 15 Dec 2026)
      C('Luffy', 'short', '#1d1b26', '#2a2a3a', 'vest', '#e8333d', '#3a6fd0', ['strawhat', 'scar'], 'grin', '#ff5a6a', { skin: '#ffd2b0' }),
      C('Zoro', 'short', '#5ac86a', '#2a2a3a', 'robe', '#2a8a4a', '#f6f6f6', ['sword', 'earrings'], 'determined', '#5aff8a', { belt: '#c8282e' }),
      C('Nami', 'long', '#ff8a2a', '#8a5a2a', 'skirt', '#f6f6f6', '#ff8a2a', [], 'smile', '#ffb04a', { stripe: '#3a7ad8' }),
      C('Usopp', 'messy', '#1e1e26', '#2a2a3a', 'overalls', '#8a6a3a', '#5a3a2a', ['longnose', 'goggles'], 'grin', '#ffd23e', { skin: '#d8a07a' }),
      C('Sanji', 'short', '#ffd23a', '#3a6ad8', 'shirt', '#1e1e2a', '#1e1e2a', ['tie', 'curlybrow'], 'pout', '#ff8a3a'),
      C('Chopper', 'short', '#8a5a32', '#2a2a3a', 'bare', '#c89a6a', '#d0506a', ['antlers', 'chopperhat', 'bluenose'], 'grin', '#ff8ab0', { skin: '#d8ac7c', belt: 'none' }),
      C('Robin', 'long', '#1e1e2a', '#3a5aa8', 'coat', '#5a3a7a', '#1e1e2a', ['shades'], 'smile', '#b07aff', { girl: true }),
      C('Franky', 'pompadour', '#3aa8f0', '#2a2a3a', 'hawaiian', '#e8333d', '#2a54d8', ['shades', 'chain'], 'grin', '#5ad0ff', { print: '#8ad83a' }),
      C('Brook', 'afro', '#1e1e26', '#1e1e26', 'coat', '#1e1e26', '#3a3a48', ['skull', 'tophat'], 'grin', '#cfe0ff', { skin: '#f4f0e4' }),
      C('Jinbe', 'ponytail', '#1e1e26', '#2a2a3a', 'robe', '#f0c040', '#ff8a2a', ['tusks'], 'determined', '#5ab0ff', { skin: '#6a9ad8', belt: '#c8282e' }),
      C('Ace', 'messy', '#1e1e26', '#2a2a3a', 'bare', '#1e1e26', '#1e1e26', ['freckles', 'cowboy', 'necklace'], 'grin', '#ff6a1a', { belt: '#8a5a2a', buckle: 'A', shoe: '#2a2a32' }),      // shirtless: orange cowboy hat, red bead necklace, black shorts, "A" belt
      C('Hancock', 'long', '#1e1e26', '#3a5aa8', 'robe', '#d0283a', '#f0c24e', ['earrings', 'cape'], 'smile', '#ff5aa8', { girl: true, belt: '#f0c24e' }),
    ],
    'Jujutsu Kaisen': [
      C('Itadori', 'undercut', '#ff9dbb', '#9a5a32', 'uniform', '#262840', '#e04050', ['marks'], 'smile', '#5a8aff'),
      C('Megumi', 'spikyBig', '#1e2030', '#2a3a5a', 'uniform', '#1e2030', '#1e2030', [], 'pout', '#3a5aff'),
      C('Nobara', 'short', '#c87a3a', '#8a5a2a', 'uniform', '#262840', '#262840', [], 'determined', '#ff5a6a'),
      C('Gojo', 'spikyBig', '#f0f0f6', '#5ad0ff', 'uniform', '#1e1e2a', '#1e1e2a', [], 'grin', '#5ad0ff', { glow: true }),
      C('Sukuna', 'undercut', '#ff9dbb', '#d0202a', 'robe', '#f6f2e2', '#1e1e26', ['marks', 'sukuna'], 'grin', '#ff2a3a'),
      C('Todo', 'ponytail', '#1e1e26', '#2a2a3a', 'boxer', '#262840', '#f6f6f6', ['scar'], 'determined', '#ffd23e'),
    ],
    'Demon Slayer': [
      C('Tanjiro', 'messy', '#5a1e1e', '#c0403a', 'haori', '#26a06a', '#1e1e26', ['earrings', 'sword'], 'smile', '#5ac0ff'),
      C('Nezuko', 'long', '#2a1a2a', '#ff8ab0', 'haori', '#ff8ab0', '#2a2a3a', ['bamboo'], 'smile', '#ff8ab0'),
      C('Zenitsu', 'messy', '#ffd23a', '#8a5a2a', 'haori', '#ffd23a', '#1e1e26', ['sword'], 'pout', '#ffe85a'),
      C('Inosuke', 'messy', '#2a3a6a', '#3a8a6a', 'boxer', '#5a4a6a', '#e8d8b0', ['sword'], 'grin', '#7ad0ff'),
      C('Rengoku', 'spikyBig', '#ffc83a', '#ff6a1a', 'haori', '#f6f2e2', '#ff6a1a', ['sword'], 'grin', '#ff6a1a'),
      C('Giyu', 'ponytail', '#1e1e2a', '#3a5aa8', 'haori', '#a83a3a', '#2a3a6a', ['sword'], 'pout', '#5aa8ff'),
    ],
    'My Hero Academia': [
      C('Deku', 'messy', '#26704a', '#30a058', 'hero', '#3a8a6a', '#1e1e26', ['freckles'], 'determined', '#7affa8', { fly: true, shoe: '#d83a3a' }),
      C('Bakugo', 'spikyBig', '#f6e8a8', '#d0303a', 'hero', '#2a2a36', '#ff8a2a', [], 'determined', '#ff8a2a', { fly: true }),
      C('Todoroki', 'short', '#f0f0f6', '#5a7ad8', 'hero', '#2a4a8a', '#f6f6f6', ['scar'], 'pout', '#7ad0ff'),
      C('Uraraka', 'short', '#7a4a2a', '#7a4a2a', 'hero', '#f6c8d8', '#2a2a36', [], 'smile', '#ff8ab0', { fly: true }),
      C('All Might', 'spikyBig', '#ffd23a', '#3a6ad8', 'hero', '#3a5ad8', '#e83a3a', [], 'grin', '#ffd23e'),
    ],
    'Hunter x Hunter': [
      C('Gon', 'spikyBig', '#1e2c22', '#7a4a22', 'jacket', '#3a9a48', '#22222e', [], 'grin', '#8aff7a'),
      C('Killua', 'messy', '#e8ecf0', '#3a6ad8', 'shirt', '#f6f6f6', '#3a3a8a', [], 'grin', '#7ad0ff'),
      C('Kurapika', 'short', '#ffd23a', '#3a6ad8', 'robe', '#3a5aa8', '#f0c24e', ['earrings'], 'pout', '#d0202a'),
      C('Leorio', 'short', '#1e1e26', '#2a2a3a', 'shirt', '#2a2a3a', '#2a2a3a', ['tie'], 'determined', '#ffd23e'),
      C('Hisoka', 'pompadour', '#ff6a8a', '#ffd23a', 'hero', '#f6f6f6', '#b06aff', [], 'grin', '#ff4fd8'),
    ],
    'Bleach': [
      C('Ichigo', 'spiky', '#ff922e', '#8a4a22', 'robe', '#1e1e28', '#f2f2f2', ['sword'], 'determined', '#4a7aff'),
      C('Rukia', 'short', '#1e1e26', '#5a4aa8', 'robe', '#1e1e28', '#f2f2f2', ['sword'], 'pout', '#cfe0ff'),
      C('Renji', 'ponytail', '#d8282e', '#8a4a22', 'robe', '#1e1e28', '#f2f2f2', ['sword', 'marks'], 'grin', '#ff4a3a'),
      C('Byakuya', 'long', '#1e1e26', '#5a5a7a', 'haori', '#f6f6f6', '#1e1e28', ['sword'], 'pout', '#ff8ab0', { plain: true }),      // captain's white haori over the black shihakusho
      C('Kenpachi', 'spikyBig', '#1e1e26', '#2a2a3a', 'haori', '#f6f6f6', '#1e1e28', ['sword', 'scar'], 'grin', '#ffd23e', { plain: true }),
    ],
    'Attack on Titan': [
      C('Eren', 'long', '#4a2e20', '#30c8a2', 'jacket', '#a8784a', '#ece6d6', ['sword'], 'determined', '#ff7a4a', { skin: '#ffd2b0' }),
      C('Mikasa', 'short', '#1e1e26', '#3a3a4a', 'jacket', '#a8784a', '#c8282e', ['sword'], 'pout', '#c8282e'),
      C('Levi', 'undercut', '#1e1e26', '#5a6a7a', 'jacket', '#a8784a', '#ece6d6', ['sword'], 'pout', '#cfe0ff'),
      C('Armin', 'short', '#ffd23a', '#3a7ad8', 'jacket', '#a8784a', '#ece6d6', [], 'smile', '#7ad0ff'),
    ],
    'Hajime no Ippo': [
      C('Ippo', 'short', '#3a2a22', '#3a2a22', 'boxer', '#e43a3a', '#ffffff', G, 'determined', '#ff6050', { skin: '#ffd2b0' }),
      C('Takamura', 'short', '#1e1e26', '#2a2a3a', 'boxer', '#2a2a36', '#ffd23a', G, 'grin', '#ffd23e'),
      C('Miyata', 'short', '#2a2a36', '#2a2a3a', 'boxer', '#3a5ad8', '#ffffff', G, 'pout', '#5a8aff'),
      C('Sendo', 'spiky', '#1e1e26', '#2a2a3a', 'boxer', '#e8333d', '#ffd23a', G, 'grin', '#ff6a1a'),
    ],
    'Tokyo Revengers': [
      C('Takemichi', 'pompadour', '#ffdc7a', '#4a7fe8', 'coat', '#22222e', '#f0c24e', [], 'determined', '#f0c24e'),
      C('Mikey', 'long', '#f6e0a8', '#2a2a3a', 'coat', '#1e1e2a', '#f0c24e', [], 'pout', '#ffd23e'),
      C('Draken', 'undercut', '#f6e0a8', '#2a2a3a', 'coat', '#1e1e2a', '#f0c24e', ['marks'], 'determined', '#ff5a5a'),
      C('Baji', 'long', '#1e1e26', '#8a5a2a', 'coat', '#1e1e2a', '#f0c24e', [], 'grin', '#ffd23e'),
    ],
    'One Punch Man': [
      C('Saitama', 'bald', '#ffd9bd', '#2a2a3a', 'hero', '#f6da48', '#e43a3a', ['cape'], 'smile', '#ffe85a'),
      C('Genos', 'short', '#ffd23a', '#2a2a3a', 'hero', '#3a3a4a', '#ffd23a', [], 'determined', '#ff8a3a'),
    ],
    'Chainsaw Man': [
      C('Denji', 'messy', '#f6cc54', '#d0603a', 'shirt', '#f6f6f6', '#22222e', ['tie'], 'grin', '#ff7a3a'),
      C('Power', 'long', '#ff8ab0', '#ffb02a', 'shirt', '#f6f6f6', '#22222e', ['tie'], 'grin', '#ff3a3a'),
      C('Aki', 'ponytail', '#1e1e26', '#3a5aa8', 'shirt', '#f6f6f6', '#22222e', ['tie', 'sword'], 'pout', '#5aa8ff'),
    ],
    'Black Clover': [
      C('Asta', 'messy', '#e8ecf0', '#3a9a4a', 'jacket', '#22222e', '#22222e', ['headband', 'sword'], 'grin', '#2a2a2a'),
      C('Yuno', 'messy', '#1e1e26', '#f0c24e', 'robe', '#f6f6f6', '#3a8a4a', [], 'pout', '#7affa8', { fly: true }),
    ],
    'Fairy Tail': [
      C('Natsu', 'spiky', '#ff8aa8', '#3a2a22', 'vest', '#1e1e26', '#f6f6f6', ['scarf'], 'grin', '#ff6a2a'),
      C('Gray', 'messy', '#1e2030', '#2a2a3a', 'boxer', '#2a2a36', '#f6f6f6', [], 'pout', '#7ad0ff'),
      C('Erza', 'long', '#d8282e', '#8a5a2a', 'hero', '#c8ccd8', '#3a5aa8', ['sword'], 'determined', '#ff5a5a'),
    ],
    /* sports anime: in their match kit */
    'Haikyuu!!': [
      J('Hinata', 'messy', '#ff8a2a', '#b06a2a', '#1e1e26', '#ff8a2a', 10, 'grin', '#ff8a2a'),
      J('Kageyama', 'short', '#1e1e26', '#3a5aa8', '#1e1e26', '#ff8a2a', 9, 'determined', '#3a8aff'),
      J('Oikawa', 'messy', '#8a5a3a', '#8a5a3a', '#e8ecf0', '#3ab0a0', 1, 'grin', '#5ad0c0'),
      J('Bokuto', 'spikyBig', '#e8ecf0', '#ffd23a', '#e8ecf0', '#1e1e26', 4, 'grin', '#ffd23e'),
      J('Kenma', 'long', '#ffd23a', '#c8a03a', '#d8282e', '#f6f6f6', 5, 'pout', '#ff4a4a'),
    ],
    'Blue Lock': [
      J('Isagi', 'short', '#1e2030', '#3a7ad8', '#2a4ad8', '#f6f6f6', 11, 'determined', '#3a8aff'),
      J('Bachira', 'messy', '#ffd23a', '#c8a03a', '#2a4ad8', '#f6f6f6', 8, 'grin', '#ffd23e'),
      J('Rin', 'short', '#1e2a30', '#3ab0a0', '#2a4ad8', '#f6f6f6', 10, 'pout', '#3ad0c0'),
      J('Nagi', 'messy', '#f0f0f6', '#5a5a7a', '#2a4ad8', '#f6f6f6', 7, 'pout', '#cfe0ff'),
      J('Barou', 'ponytail', '#1e1e26', '#d0202a', '#2a4ad8', '#f6f6f6', 9, 'determined', '#ffd23e'),
    ],
    "Kuroko's Basketball": [
      J('Kuroko', 'short', '#7ac8f0', '#7ac8f0', '#f6f6f6', '#3a5aa8', 11, 'pout', '#7ac8f0'),
      J('Kagami', 'spiky', '#d8282e', '#d8282e', '#f6f6f6', '#3a5aa8', 10, 'determined', '#ff4a3a'),
      J('Aomine', 'short', '#2a3a6a', '#3a5aa8', '#1e1e26', '#3a5aa8', 5, 'grin', '#3a5aff', { skin: '#c8906a' }),
      J('Kise', 'short', '#ffd23a', '#c8a03a', '#3a5aa8', '#f6f6f6', 7, 'grin', '#ffd23e'),
    ],
    'Slam Dunk': [
      J('Sakuragi', 'short', '#e83a2a', '#3a2a22', '#e83a2a', '#f6f6f6', 10, 'grin', '#ff4a3a'),
      J('Rukawa', 'messy', '#1e1e26', '#2a2a3a', '#e83a2a', '#f6f6f6', 11, 'pout', '#5a8aff'),
      J('Akagi', 'short', '#1e1e26', '#2a2a3a', '#e83a2a', '#f6f6f6', 4, 'determined', '#ffd23e'),
    ],
    'Solo Leveling': [
      C('Jinwoo', 'messy', '#1e1e2a', '#8a6aff', 'coat', '#1e1e2a', '#8a6aff', ['sword'], 'pout', '#9a6aff'),
      C('Cha Hae-in', 'short', '#ffd23a', '#8a5a2a', 'hero', '#e8ecf0', '#3a5aa8', ['sword'], 'smile', '#ffd23e'),
    ],
    'Pokémon': [
      C('Ash', 'spiky', '#1e1e2a', '#5a3a2a', 'trainer', '#2f5fc8', '#3a5aa8', ['trainercap', 'pikachu'], 'grin', '#ffd23e'),
      C('Misty', 'ponytail', '#ff8a2a', '#3a8ad8', 'shirt', '#ffd23a', '#d83a3a', [], 'grin', '#5ad0ff'),
      C('Brock', 'spiky', '#5a3a2a', '#2a2a3a', 'flak', '#3a7a3a', '#ff8a2a', [], 'smile', '#ffd23e', { skin: '#d8a07a', pants: '#8a6a4a' }),      // green vest over an orange shirt, brown trousers
    ],
    'Samurai Champloo': [      // Cory's Jam e00b24b1 (24 Dec 2026): the three travellers, and Fuu's flying squirrel Momo
      C('Mugen', 'messy', '#1e1e26', '#5a3a2a', 'robe', '#c8282e', '#1e1e26', ['sword'], 'grin', '#ff5a3a', { skin: '#d8a07a', belt: '#f0c24e' }),
      C('Jin', 'ponytail', '#1e1e26', '#3a3a4a', 'robe', '#2f3f78', '#c8c4b8', ['sword'], 'pout', '#5a8aff', { belt: '#e8e2d2' }),
      C('Fuu', 'odango', '#5a3a2a', '#8a5a2a', 'robe', '#ff8ab0', '#f0c24e', [], 'smile', '#ff8ad8', { girl: true, belt: '#f0c24e' }),
    ],
  };
  /* animal sidekicks (same Jam: "you can add animals too… to all the other animes, like Momo"): a pet can be picked like anyone else from its anime.
     An anime with no cast list yet gets one: its main character from characters.js, then the pets. */
  const B = (name, beast, c1, c2, more) => Object.assign({ name, beast, c1, c2, eyes: '#2a1a14', extras: [], face: 'smile', aura: '#ffd23e', outfit: 'beast' }, more || {});
  const PETS = {
    'Samurai Champloo': [B('Momo', 'squirrel', '#c8a07a', '#f6ead8', { fly: true, aura: '#ffb07a' })],
    'Naruto': [B('Akamaru', 'dog', '#f6f2ea', '#fffaf2', { mark: '#e0a08a', aura: '#cfe0ff' }), B('Pakkun', 'dog', '#c8a07a', '#e8d8b8', { extras: ['collar'], collar: '#3a5aa8', aura: '#ffd23e' })],
    'Dragon Ball': [B('Puar', 'cat', '#7ab0f0', '#d8ecff', { fly: true, aura: '#9ad0ff' }), B('Oolong', 'pig', '#f6b8c8', '#ffd8e0', { aura: '#ff9ab8' })],
    'Fairy Tail': [B('Happy', 'cat', '#6ab4f0', '#f6f6fa', { extras: ['wings'], fly: true, aura: '#9ad0ff' })],
    'Pokémon': [B('Pikachu', 'pika', '#ffd83a', '#ffe88a', { aura: '#fff07a' })],
    'Demon Slayer': [B("Kasugai Crow", 'bird', '#2a2a36', '#3a3a4a', { fly: true, eyes: '#f0b030', aura: '#8a8aa8' })],
    'Black Clover': [B('Nero', 'bird', '#1e1e26', '#3a3a4a', { fly: true, eyes: '#d0202a', aura: '#8a5aff' })],
    'Chainsaw Man': [B('Pochita', 'dog', '#ff8a3a', '#ffd0a8', { aura: '#ff7a3a' })],
    'Cowboy Bebop': [B('Ein', 'corgi', '#e8a85a', '#fbf2e2', { aura: '#ffd23e' })],
    'Spy x Family': [B('Bond', 'dog', '#f6f6fa', '#ffffff', { mark: '#2a2a36', aura: '#cfe0ff' })],
    'Sailor Moon': [B('Luna', 'cat', '#2a2a3a', '#3a3a50', { extras: ['crescent'], eyes: '#c83a8a', aura: '#ff8ad8' }), B('Artemis', 'cat', '#f6f6fa', '#ffffff', { extras: ['crescent'], eyes: '#3a6ad8', aura: '#cfe0ff' })],
    'Inuyasha': [B('Kirara', 'cat', '#f2e2c0', '#fbf4e4', { mark: '#d0202a', fly: true, aura: '#ff9a5a' })],
    'Re:Zero': [B('Puck', 'cat', '#b8bcc8', '#eef0f6', { fly: true, eyes: '#3a2a20', aura: '#bfe8ff' })],
    'KonoSuba': [B('Chomusuke', 'cat', '#2a2a36', '#3a3a4a', { mark: '#e0303e', eyes: '#d0202a', aura: '#ff5a5a' })],
    'One Piece': [B('Karoo', 'bird', '#f2e2a8', '#fbf4d8', { eyes: '#2a1a14', aura: '#ffd23e' })],
  };
  const A = window.ANIME;
  Object.keys(PETS).forEach(a => { if (!cast[a]) { const main = A && A.fromAnime(a); cast[a] = main && main.anime === a ? [Object.assign(main, { key: undefined })] : []; } cast[a].push(...PETS[a]); });
  Object.keys(cast).forEach(a => cast[a].forEach(s => { s.anime = a; }));
  return cast;
})();
