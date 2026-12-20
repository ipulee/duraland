import { TAGS } from './Tags.js';

export class ItemCatalog {
  static #structureIcons = {
    campfire: 'campfire_25d',
    workbench: 'workbench_25d',
    chest: 'chest_25d',
    shelter: 'shelter_25d',
    fence: 'fence_25d',
    gate: 'gate_closed_25d'
  };

  static #items = {
    branch: {
      id: 'branch',
      name: 'Ranting',
      icon: 'icon_branch',
      maxStack: 50,
      tags: [TAGS.WOOD, TAGS.FUEL, TAGS.HANDLE],
      baseAttributes: { durability: 2 },
      desc: 'Ranting kayu. Bahan dasar untuk alat dan api unggun.'
    },
    log: {
      id: 'log',
      name: 'Batang',
      icon: 'icon_log',
      maxStack: 50,
      tags: [TAGS.WOOD, TAGS.FUEL, TAGS.HANDLE],
      baseAttributes: { durability: 5 },
      desc: 'Batang kayu kokoh. Bahan utama konstruksi dan tombak.'
    },
    leaf: {
      id: 'leaf',
      name: 'Daun',
      icon: 'icon_leaf',
      maxStack: 50,
      tags: [TAGS.BINDING, TAGS.FUEL],
      baseAttributes: { soft: 2 },
      desc: 'Daun segar. Dapat dirangkai menjadi perban atau pelindung.'
    },
    stone: {
      id: 'stone',
      name: 'Batu',
      icon: 'icon_stone',
      maxStack: 50,
      tags: [TAGS.STONE],
      baseAttributes: { hard: 3 },
      desc: 'Batu alam keras. Bahan dasar kapak dan tungku batu.'
    },
    flint: {
      id: 'flint',
      name: 'Flint',
      icon: 'icon_flint',
      maxStack: 50,
      tags: [TAGS.STONE, TAGS.SHARP],
      baseAttributes: { sharp: 5 },
      desc: 'Batu api tajam. Sangat cocok untuk ujung tombak.'
    },
    meat: {
      id: 'meat',
      name: 'Daging',
      icon: 'icon_meat',
      maxStack: 50,
      consumable: { hunger: 25 },
      tags: [TAGS.FOOD, TAGS.RAW],
      baseAttributes: { nutrition: 3 },
      desc: 'Daging mentah (+25 Lapar). Sebaiknya dimasak di api unggun.'
    },
    cooked_meat: {
      id: 'cooked_meat',
      name: 'Matang',
      icon: 'icon_cooked_meat',
      maxStack: 50,
      consumable: { hunger: 50, heal: 20 },
      tags: [TAGS.FOOD, TAGS.COOKED],
      baseAttributes: { nutrition: 6 },
      desc: 'Daging panggang (+50 Lapar, +20 HP). Sumber energi terbaik.'
    },
    leather: {
      id: 'leather',
      name: 'Kulit',
      icon: 'icon_leather',
      maxStack: 50,
      tags: [TAGS.LEATHER, TAGS.BINDING],
      baseAttributes: { tough: 4 },
      desc: 'Kulit dinosaurus yang liat. Bahan utama untuk baju pelindung, ransel, dan tenda.'
    },
    bandage: {
      id: 'bandage',
      name: 'Bandage',
      icon: 'icon_bandage',
      maxStack: 50,
      consumable: { heal: 30, requireDamaged: true },
      tags: [TAGS.MEDICAL],
      baseAttributes: { recovery: 5 },
      desc: 'Perban medis (+30 HP). Menghentikan pendarahan saat terluka.'
    },
    stone_axe: {
      id: 'stone_axe',
      name: 'Stone Axe',
      icon: 'gear_axe',
      maxStack: 1,
      equipSlot: 'weapon',
      tags: [TAGS.TOOL],
      baseAttributes: { gatherSpeed: 3, gatherBonusBase: 1.1, gatherPerTier: 0.25, tint: 0x00ffaa, equipTexture: 'gear_axe' },
      desc: 'Kapak batu. Mempercepat waktu gathering (+35% s/d +135% sesuai Tier).'
    },
    stone_spear: {
      id: 'stone_spear',
      name: 'Stone Spear',
      icon: 'gear_spear',
      maxStack: 1,
      equipSlot: 'weapon',
      tags: [TAGS.WEAPON, TAGS.SHARP],
      baseAttributes: { attack: 5, attackBase: 10, attackPerTier: 3, tint: 0xffaa00, equipTexture: 'gear_spear' },
      desc: 'Tombak batu. Serangan jarak dekat (13–25 DMG sesuai Tier).'
    },
    leather_armor: {
      id: 'leather_armor',
      name: 'Baju Kulit',
      icon: 'leather_armor',
      maxStack: 1,
      equipSlot: 'armor',
      tags: [TAGS.ARMOR, TAGS.COLD_RESIST],
      baseAttributes: { defense: 5, defenseBase: 2, defensePerTier: 2, coldResist: 10 },
      desc: 'Pelindung badan (+4 s/d +12 DEF sesuai Tier). Mengurangi damage serangan dino.'
    },
    torch: {
      id: 'torch',
      name: 'Obor',
      icon: 'icon_torch',
      maxStack: 1,
      equipSlot: 'weapon',
      tags: [TAGS.TOOL, TAGS.FUEL, TAGS.COLD_RESIST],
      baseAttributes: { lightRadius: 130, burnDuration: 120000, coldResist: 20, attackBase: 6, attackPerTier: 0, tint: 0xffbe76, equipTexture: 'gear_torch' },
      desc: 'Obor kayu. Menerangi kegelapan malam dan menjaga tubuh tetap hangat saat dipegang.'
    },
    leather_backpack: {
      id: 'leather_backpack',
      name: 'Ransel Kulit',
      icon: 'icon_backpack',
      maxStack: 1,
      equipSlot: 'backpack',
      tags: [TAGS.ARMOR],
      baseAttributes: { bonusSlots: 10 },
      desc: 'Ransel kulit kokoh. Menambah +10 Slot Tas (Membuka Kantong 3).'
    }
  };

  static getItem(id) {
    return this.#items[id] ?? null;
  }

  static getIconKey(id) {
    if (this.#structureIcons[id]) return this.#structureIcons[id];
    const item = this.#items[id];
    return item?.icon ?? '';
  }

  static getName(id) {
    const item = this.#items[id];
    return item?.name ?? id;
  }

  static getDescription(id) {
    const item = this.#items[id];
    return item?.desc ?? 'Material survival.';
  }

  static getMaxStack(id, fallback = 50) {
    const item = this.#items[id];
    return item?.maxStack ?? fallback;
  }

  static hasTag(id, tag) {
    const item = this.#items[id];
    if (!item || !item.tags) return false;
    return item.tags.includes(tag);
  }

  static getItemsByTag(tag) {
    return Object.values(this.#items).filter(item => item.tags?.includes(tag));
  }

  static isEquipable(id) {
    return Boolean(this.#items[id]?.equipSlot);
  }

  static isConsumable(id) {
    return Boolean(this.#items[id]?.consumable);
  }

  static getEquipSlot(id) {
    return this.#items[id]?.equipSlot ?? null;
  }
}

export default ItemCatalog;
