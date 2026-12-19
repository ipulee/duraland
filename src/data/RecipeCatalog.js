import { TAGS } from './Tags.js';

export const STATIONS = Object.freeze({
    HAND: 'hand',
    WORKBENCH: 'workbench',
    CAMPFIRE: 'campfire',
});

export class RecipeCatalog {
    static #RECIPES = [
        {
            id: 'stone_axe',
            name: 'Stone Axe',
            station: STATIONS.HAND,
            type: 'tool',
            cost: [{ id: 'branch', count: 2 }, { id: 'stone', count: 2 }],
            desc: '+35% Gather Speed',
        },
        {
            id: 'bandage',
            name: 'Bandage',
            station: STATIONS.HAND,
            type: 'consumable',
            cost: [{ id: 'leaf', count: 2 }],
            desc: 'Heal 30 HP',
        },
        {
            id: 'torch',
            name: 'Obor',
            station: STATIONS.HAND,
            type: 'tool',
            cost: [
                { tag: TAGS.WOOD, count: 2, label: 'Kayu', icon: 'icon_branch' },
                { id: 'leaf', count: 1 }
            ],
            desc: 'Cahaya & Hangat Malam',
        },
        {
            id: 'campfire',
            name: 'Campfire',
            station: STATIONS.HAND,
            type: 'structure',
            cost: [
                { id: 'log', count: 2 },
                { id: 'branch', count: 3 },
                { id: 'stone', count: 2 },
            ],
            desc: 'Cook Meat & Heal',
        },
        {
            id: 'workbench',
            name: 'Meja Kerja',
            station: STATIONS.HAND,
            type: 'structure',
            cost: [
                { id: 'log', count: 3 },
                { id: 'branch', count: 4 },
                { id: 'stone', count: 2 },
            ],
            desc: 'Buka Resep Lanjutan',
        },
        {
            id: 'stone_spear',
            name: 'Stone Spear',
            station: STATIONS.WORKBENCH,
            type: 'weapon',
            cost: [
                { id: 'log', count: 1 },
                { id: 'branch', count: 2 },
                { id: 'flint', count: 1 },
            ],
            desc: '15 Attack Damage',
        },
        {
            id: 'leather_armor',
            name: 'Baju Kulit',
            station: STATIONS.WORKBENCH,
            type: 'armor',
            cost: [
                { id: 'leather', count: 4 },
                { id: 'leaf', count: 2 },
                { id: 'branch', count: 1 },
            ],
            desc: '+5 Defense',
        },
        {
            id: 'leather_backpack',
            name: 'Ransel Kulit',
            station: STATIONS.WORKBENCH,
            type: 'armor',
            cost: [
                { id: 'leather', count: 5 },
                { id: 'leaf', count: 3 },
                { id: 'branch', count: 2 },
            ],
            desc: '+10 Slot Tas (Kantong 3)',
        },
        {
            id: 'chest',
            name: 'Peti Kayu',
            station: STATIONS.WORKBENCH,
            type: 'structure',
            cost: [
                { id: 'log', count: 4 },
                { id: 'branch', count: 4 },
                { id: 'stone', count: 2 },
            ],
            desc: 'Simpan 10 Slot Item',
        },
        {
            id: 'shelter',
            name: 'Tenda Sederhana',
            station: STATIONS.WORKBENCH,
            type: 'structure',
            cost: [
                { id: 'log', count: 4 },
                { id: 'leather', count: 4 },
                { id: 'leaf', count: 4 }
            ],
            desc: 'Tidur Lewati Malam & Respawn'
        },
        {
            id: 'fence',
            name: 'Pagar Kayu',
            station: STATIONS.WORKBENCH,
            type: 'structure',
            cost: [
                { id: 'log', count: 2 },
                { id: 'branch', count: 2 },
            ],
            desc: 'Penghalang Dino (Snap 48px)',
        },
        {
            id: 'gate',
            name: 'Gerbang Kayu',
            station: STATIONS.WORKBENCH,
            type: 'structure',
            cost: [
                { id: 'log', count: 3 },
                { id: 'branch', count: 3 },
            ],
            desc: 'Pintu Markas Buka/Tutup',
        },
        {
            id: 'cook_meat',
            name: 'Masak',
            station: STATIONS.CAMPFIRE,
            type: 'cooking',
            duration: 2000,
            cost: [
                { id: 'meat', count: 1 },
                { tag: TAGS.FUEL, count: 1, label: 'Bakar', icon: 'icon_branch' },
            ],
            output: { id: 'cooked_meat', name: 'Matang', count: 1 },
            desc: 'Masak Daging Mentah',
        },
    ];

    static getRecipe(id) {
        return this.#RECIPES.find(r => r.id === id) || null;
    }

    static getCraftingRecipes() {
        return this.#RECIPES.filter(r => r.station !== STATIONS.CAMPFIRE);
    }

    static getByStation(station) {
        return this.#RECIPES.filter(r => r.station === station);
    }

    static getByType(type) {
        return this.#RECIPES.filter(r => r.type === type);
    }
}

export default RecipeCatalog;
