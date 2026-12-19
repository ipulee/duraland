import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { ItemCatalog } from '../src/data/ItemCatalog.js';
import { TAGS } from '../src/data/Tags.js';
import { RecipeCatalog, STATIONS } from '../src/data/RecipeCatalog.js';

describe('ItemCatalog', () => {
  test('getIconKey returns correct icons', () => {
    assert.strictEqual(ItemCatalog.getIconKey('branch'), 'icon_branch');
    assert.strictEqual(ItemCatalog.getIconKey('stone_axe'), 'gear_axe');
    assert.strictEqual(ItemCatalog.getIconKey('leather_armor'), 'leather_armor');
    assert.strictEqual(ItemCatalog.getIconKey('campfire'), 'campfire_25d');
    assert.strictEqual(ItemCatalog.getIconKey('workbench'), 'workbench_25d');
    assert.strictEqual(ItemCatalog.getIconKey('chest'), 'chest_25d');
    assert.strictEqual(ItemCatalog.getIconKey('shelter'), 'shelter_25d');
    assert.strictEqual(ItemCatalog.getIconKey('fence'), 'fence_25d');
    assert.strictEqual(ItemCatalog.getIconKey('gate'), 'gate_closed_25d');
  });

  test('getMaxStack returns correct values', () => {
    assert.strictEqual(ItemCatalog.getMaxStack('stone_axe'), 1);
    assert.strictEqual(ItemCatalog.getMaxStack('stone_spear'), 1);
    assert.strictEqual(ItemCatalog.getMaxStack('leather_armor'), 1);
    assert.strictEqual(ItemCatalog.getMaxStack('branch'), 50);
    assert.strictEqual(ItemCatalog.getMaxStack('unknown_item'), 50);
  });

  test('hasTag and getItemsByTag for SHARP', () => {
    assert.strictEqual(ItemCatalog.hasTag('flint', TAGS.SHARP), true);
    assert.strictEqual(ItemCatalog.hasTag('stone_spear', TAGS.SHARP), true);
    assert.strictEqual(ItemCatalog.hasTag('branch', TAGS.SHARP), false);

    const sharpItems = ItemCatalog.getItemsByTag(TAGS.SHARP);
    const sharpIds = sharpItems.map(item => item.id);
    assert.ok(sharpIds.includes('flint'));
    assert.ok(sharpIds.includes('stone_spear'));
  });

  test('leather_armor has positive coldResist', () => {
    const armor = ItemCatalog.getItem('leather_armor');
    assert.ok(armor);
    assert.ok(armor.baseAttributes);
    assert.ok(typeof armor.baseAttributes.coldResist === 'number');
    assert.ok(armor.baseAttributes.coldResist > 0);
  });

  test('isEquipable, isConsumable, and getEquipSlot helpers', () => {
    assert.strictEqual(ItemCatalog.isEquipable('stone_axe'), true);
    assert.strictEqual(ItemCatalog.isEquipable('stone_spear'), true);
    assert.strictEqual(ItemCatalog.isEquipable('leather_armor'), true);
    assert.strictEqual(ItemCatalog.isEquipable('torch'), true);
    assert.strictEqual(ItemCatalog.isEquipable('branch'), false);

    assert.strictEqual(ItemCatalog.isConsumable('meat'), true);
    assert.strictEqual(ItemCatalog.isConsumable('cooked_meat'), true);
    assert.strictEqual(ItemCatalog.isConsumable('bandage'), true);
    assert.strictEqual(ItemCatalog.isConsumable('stone_axe'), false);

    assert.strictEqual(ItemCatalog.getEquipSlot('stone_axe'), 'weapon');
    assert.strictEqual(ItemCatalog.getEquipSlot('torch'), 'weapon');
    assert.strictEqual(ItemCatalog.getEquipSlot('leather_armor'), 'armor');
    assert.strictEqual(ItemCatalog.getEquipSlot('branch'), null);
  });

  test('leather item exists with LEATHER and BINDING tags', () => {
    const leather = ItemCatalog.getItem('leather');
    assert.ok(leather);
    assert.strictEqual(leather.id, 'leather');
    assert.strictEqual(leather.name, 'Kulit');
    assert.strictEqual(leather.icon, 'icon_leather');
    assert.strictEqual(leather.maxStack, 50);
    assert.ok(leather.tags.includes(TAGS.LEATHER));
    assert.ok(leather.tags.includes(TAGS.BINDING));
    assert.ok(leather.baseAttributes);
    assert.strictEqual(leather.baseAttributes.tough, 4);
  });

  test('torch item exists with COLD_RESIST and TOOL tags', () => {
    const torch = ItemCatalog.getItem('torch');
    assert.ok(torch);
    assert.strictEqual(torch.id, 'torch');
    assert.strictEqual(torch.name, 'Obor');
    assert.strictEqual(torch.icon, 'icon_torch');
    assert.strictEqual(torch.maxStack, 1);
    assert.strictEqual(torch.equipSlot, 'weapon');
    assert.ok(torch.tags.includes(TAGS.COLD_RESIST));
    assert.ok(torch.tags.includes(TAGS.TOOL));
    assert.ok(torch.tags.includes(TAGS.FUEL));
    assert.ok(torch.baseAttributes);
    assert.strictEqual(torch.baseAttributes.lightRadius, 130);
    assert.strictEqual(torch.baseAttributes.burnDuration, 120000);
    assert.strictEqual(torch.baseAttributes.coldResist, 20);
  });

  test('leather_backpack item exists with backpack equipSlot and bonusSlots', () => {
    const backpack = ItemCatalog.getItem('leather_backpack');
    assert.ok(backpack);
    assert.strictEqual(backpack.id, 'leather_backpack');
    assert.strictEqual(backpack.name, 'Ransel Kulit');
    assert.strictEqual(backpack.icon, 'icon_backpack');
    assert.strictEqual(backpack.maxStack, 1);
    assert.strictEqual(backpack.equipSlot, 'backpack');
    assert.ok(backpack.tags.includes(TAGS.ARMOR));
    assert.ok(backpack.baseAttributes);
    assert.strictEqual(backpack.baseAttributes.bonusSlots, 10);
    assert.strictEqual(ItemCatalog.isEquipable('leather_backpack'), true);
    assert.strictEqual(ItemCatalog.getEquipSlot('leather_backpack'), 'backpack');
  });
    test('RecipeCatalog crafting recipes count and order', () => {
        const crafting = RecipeCatalog.getCraftingRecipes();
        const expectedIds = [
            'stone_axe',
            'bandage',
            'torch',
            'campfire',
            'workbench',
            'stone_spear',
            'leather_armor',
            'leather_backpack',
            'chest',
            'shelter',
            'fence',
            'gate',
        ];
        assert.strictEqual(crafting.length, expectedIds.length);
        const actualIds = crafting.map(r => r.id);
        assert.deepStrictEqual(actualIds, expectedIds);
    });

    test('RecipeCatalog getByStation includes new structure blueprints', () => {
        const handRecipes = RecipeCatalog.getByStation(STATIONS.HAND);
        const workbenchRecipes = RecipeCatalog.getByStation(STATIONS.WORKBENCH);

        assert.ok(handRecipes.some(r => r.id === 'workbench'));
        assert.ok(workbenchRecipes.some(r => r.id === 'chest'));
    });

    test('RecipeCatalog torch recipe exists in HAND station', () => {
        const handRecipes = RecipeCatalog.getByStation(STATIONS.HAND);
        const torchRecipe = handRecipes.find(r => r.id === 'torch');
        assert.ok(torchRecipe);
        assert.strictEqual(torchRecipe.name, 'Obor');
        assert.strictEqual(torchRecipe.station, STATIONS.HAND);
        assert.strictEqual(torchRecipe.type, 'tool');
        assert.strictEqual(torchRecipe.cost.length, 2);
        assert.ok(torchRecipe.cost.some(c => c.tag === TAGS.WOOD && c.count === 2));
        assert.ok(torchRecipe.cost.some(c => c.id === 'leaf' && c.count === 1));
        assert.strictEqual(torchRecipe.desc, 'Cahaya & Hangat Malam');
    });

    test('RecipeCatalog getRecipe for cook_meat', () => {
        const recipe = RecipeCatalog.getRecipe('cook_meat');
        assert.ok(recipe);
        assert.strictEqual(recipe.station, STATIONS.CAMPFIRE);
        assert.strictEqual(recipe.output.id, 'cooked_meat');
        assert.strictEqual(recipe.duration, 2000);
    });

    test('RecipeCatalog getByStation CAMPFIRE returns cook_meat', () => {
        const campfireRecipes = RecipeCatalog.getByStation(STATIONS.CAMPFIRE);
        assert.strictEqual(campfireRecipes.length, 1);
        assert.strictEqual(campfireRecipes[0].id, 'cook_meat');
    });

    test('RecipeCatalog shelter recipe exists in WORKBENCH station', () => {
        const workbenchRecipes = RecipeCatalog.getByStation(STATIONS.WORKBENCH);
        const shelterRecipe = workbenchRecipes.find(r => r.id === 'shelter');
        assert.ok(shelterRecipe);
        assert.strictEqual(shelterRecipe.name, 'Tenda Sederhana');
        assert.strictEqual(shelterRecipe.station, STATIONS.WORKBENCH);
        assert.strictEqual(shelterRecipe.type, 'structure');
        assert.strictEqual(shelterRecipe.cost.length, 3);
        assert.ok(shelterRecipe.cost.some(c => c.id === 'log' && c.count === 4));
        assert.ok(shelterRecipe.cost.some(c => c.id === 'leather' && c.count === 4));
        assert.ok(shelterRecipe.cost.some(c => c.id === 'leaf' && c.count === 4));
        assert.strictEqual(shelterRecipe.desc, 'Tidur Lewati Malam & Respawn');
    });

    test('RecipeCatalog fence and gate recipes exist in WORKBENCH station', () => {
        const workbenchRecipes = RecipeCatalog.getByStation(STATIONS.WORKBENCH);

        const fenceRecipe = workbenchRecipes.find(r => r.id === 'fence');
        assert.ok(fenceRecipe);
        assert.strictEqual(fenceRecipe.name, 'Pagar Kayu');
        assert.strictEqual(fenceRecipe.station, STATIONS.WORKBENCH);
        assert.strictEqual(fenceRecipe.type, 'structure');
        assert.strictEqual(fenceRecipe.cost.length, 2);
        assert.ok(fenceRecipe.cost.some(c => c.id === 'log' && c.count === 2));
        assert.ok(fenceRecipe.cost.some(c => c.id === 'branch' && c.count === 2));
        assert.strictEqual(fenceRecipe.desc, 'Penghalang Dino (Snap 48px)');

        const gateRecipe = workbenchRecipes.find(r => r.id === 'gate');
        assert.ok(gateRecipe);
        assert.strictEqual(gateRecipe.name, 'Gerbang Kayu');
        assert.strictEqual(gateRecipe.station, STATIONS.WORKBENCH);
        assert.strictEqual(gateRecipe.type, 'structure');
        assert.strictEqual(gateRecipe.cost.length, 2);
        assert.ok(gateRecipe.cost.some(c => c.id === 'log' && c.count === 3));
        assert.ok(gateRecipe.cost.some(c => c.id === 'branch' && c.count === 3));
        assert.strictEqual(gateRecipe.desc, 'Pintu Markas Buka/Tutup');
    });

    test('RecipeCatalog leather_backpack recipe exists in WORKBENCH station', () => {
        const workbenchRecipes = RecipeCatalog.getByStation(STATIONS.WORKBENCH);
        const backpackRecipe = workbenchRecipes.find(r => r.id === 'leather_backpack');
        assert.ok(backpackRecipe);
        assert.strictEqual(backpackRecipe.name, 'Ransel Kulit');
        assert.strictEqual(backpackRecipe.station, STATIONS.WORKBENCH);
        assert.strictEqual(backpackRecipe.type, 'armor');
        assert.strictEqual(backpackRecipe.cost.length, 3);
        assert.ok(backpackRecipe.cost.some(c => c.id === 'leather' && c.count === 5));
        assert.ok(backpackRecipe.cost.some(c => c.id === 'leaf' && c.count === 3));
        assert.ok(backpackRecipe.cost.some(c => c.id === 'branch' && c.count === 2));
        assert.strictEqual(backpackRecipe.desc, '+10 Slot Tas (Kantong 3)');
    });
});

import { AnimalCatalog } from '../src/data/AnimalCatalog.js';

describe('AnimalCatalog', () => {
  test('AnimalCatalog.getAnimal for raptor', () => {
    const raptor = AnimalCatalog.getAnimal('raptor');
    assert.ok(raptor);
    assert.strictEqual(raptor.maxHp, 20);
    assert.strictEqual(raptor.attackPattern, 'CIRCLE_BITE');
    assert.strictEqual(raptor.textureKey, 'dino_25d');
  });

  test('AnimalCatalog.getAnimal for trike', () => {
    const trike = AnimalCatalog.getAnimal('trike');
    assert.ok(trike);
    assert.strictEqual(trike.maxHp, 45);
    assert.strictEqual(trike.attackPattern, 'LINE_DASH');
    assert.strictEqual(trike.dashSpeed, 420);
    assert.strictEqual(trike.textureKey, 'trike_25d');
  });

  test('AnimalCatalog alpha_rex boss metadata', () => {
    const alpha = AnimalCatalog.getAnimal('alpha_rex');
    assert.ok(alpha);
    assert.strictEqual(alpha.isBoss, true);
    assert.strictEqual(AnimalCatalog.isBoss('alpha_rex'), true);
    assert.strictEqual(AnimalCatalog.isBoss('raptor'), false);
    assert.strictEqual(alpha.guaranteedTier, 4);
    assert.strictEqual(alpha.maxHp, 200);
  });

  test('AnimalCatalog.getAnimal fallback for unknown species', () => {
    const unknown = AnimalCatalog.getAnimal('spesies_tidak_ada');
    assert.ok(unknown);
    assert.strictEqual(unknown.id, 'raptor');
  });

  test('AnimalCatalog.getDrops for trike', () => {
    const drops = AnimalCatalog.getDrops('trike');
    assert.ok(Array.isArray(drops));
    assert.strictEqual(drops.length, 2);
    assert.strictEqual(drops[0].id, 'meat');
    assert.strictEqual(drops[0].count, 2);
    assert.strictEqual(drops[1].id, 'leather');
    assert.strictEqual(drops[1].count, 3);
  });
});

import { WorldCatalog } from '../src/data/WorldCatalog.js';

describe('WorldCatalog', () => {
  test('WorldCatalog islands retrieval and fallback', () => {
    const islands = WorldCatalog.getAllIslands();
    assert.strictEqual(islands.length, 3);
    assert.strictEqual(WorldCatalog.getIsland('volcanic').dangerLevel, 3);
    assert.strictEqual(WorldCatalog.getIsland('tidak_ada').id, 'tropical');
  });

  test('WorldCatalog resource nodes retrieval and isolation', () => {
    const rockNode = WorldCatalog.getResourceNode('rock');
    assert.ok(rockNode.resources.some(r => r.id === 'stone'));
    assert.ok(rockNode.resources.some(r => r.id === 'flint'));

    const tree1 = WorldCatalog.getResourceNode('tree');
    const tree2 = WorldCatalog.getResourceNode('tree');
    tree1.resources[0].qty = 0;
    assert.notStrictEqual(tree1.resources[0].qty, tree2.resources[0].qty);
  });
});
