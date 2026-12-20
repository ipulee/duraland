import test from 'node:test';
import assert from 'node:assert/strict';

import { Inventory } from '../src/systems/Inventory.js';
import { StashSystem } from '../src/systems/StashSystem.js';
import { ItemCatalog } from '../src/data/ItemCatalog.js';
import { RecipeCatalog } from '../src/data/RecipeCatalog.js';

// Mock minimal Phaser agar ConstructionSite (extends Phaser.Physics.Arcade.Sprite) bisa diuji di Node.
class MockSprite {
    constructor(scene, x, y, texture) {
        this.scene = scene;
        this.x = x;
        this.y = y;
        this.texture = { key: texture };
        this.body = {
            setSize: () => this.body,
            setOffset: () => this.body,
            updateFromGameObject: () => this.body
        };
    }
    setOrigin() { return this; }
    setDepth() { return this; }
    setAlpha() { return this; }
    setTint() { return this; }
    setScrollFactor() { return this; }
    setInteractive() { return this; }
    on() { return this; }
    off() { return this; }
    destroy() { }
}

globalThis.Phaser = { Physics: { Arcade: { Sprite: MockSprite } } };

const { ConstructionSite } = await import('../src/entities/ConstructionSite.js');

function createDropBag(x, y) {
    const resetExpiryCalls = [];

    return {
        active: true,
        stashType: 'drop_bag',
        x,
        y,
        storage: new Inventory(1),
        resetExpiryCalls,
        resetExpiry(ttlMs) {
            resetExpiryCalls.push(ttlMs);
        }
    };
}

function createChest(x, y) {
    return {
        active: true,
        stashType: 'chest',
        x,
        y,
        storage: new Inventory(2)
    };
}

function createScene(stashes) {
    const createdBags = [];
    const scene = {
        worldWidth: 1000,
        worldHeight: 1000,
        stashGroup: {
            getChildren: () => stashes
        },
        createStash(x, y, stashType) {
            assert.equal(stashType, 'drop_bag');
            const bag = createDropBag(x, y);
            stashes.push(bag);
            createdBags.push(bag);
            return bag;
        }
    };

    return { scene, createdBags };
}

test('transferSlot memindahkan seluruh stack jika tas tujuan muat', () => {
    const system = new StashSystem(null);
    const source = new Inventory(1);
    const destination = new Inventory(1);

    assert.equal(source.addItem('branch', 'Ranting', 20), true);

    const result = system.transferSlot(source, 0, destination);

    assert.deepEqual(result, { moved: 20 });
    assert.equal(source.slots[0], null);
    assert.equal(destination.getItemCount('branch'), 20);
});

test('transferSlot memindahkan sebagian stack sesuai sisa kapasitas tujuan', () => {
    const system = new StashSystem(null);
    const source = new Inventory(1);
    const destination = new Inventory(1);

    assert.equal(source.addItem('branch', 'Ranting', 10), true);
    assert.equal(destination.addItem('branch', 'Ranting', 45), true);

    const result = system.transferSlot(source, 0, destination);

    assert.deepEqual(result, { moved: 5 });
    assert.equal(source.getItemCount('branch'), 5);
    assert.equal(destination.getItemCount('branch'), 50);
});

test('transferSlot mengembalikan Penuh tanpa mengubah tas asal', () => {
    const system = new StashSystem(null);
    const source = new Inventory(1);
    const destination = new Inventory(1);

    assert.equal(source.addItem('branch', 'Ranting', 10), true);
    assert.equal(destination.addItem('branch', 'Ranting', 50), true);
    const sourceBefore = source.slots.map(slot => slot ? { ...slot } : null);

    const result = system.transferSlot(source, 0, destination);

    assert.deepEqual(result, { moved: 0, reason: 'Penuh' });
    assert.deepEqual(source.slots, sourceBefore);
    assert.equal(destination.getItemCount('branch'), 50);
});

test('transferAll memindahkan item yang muat dan menyisakan item lainnya', () => {
    const system = new StashSystem(null);
    const source = new Inventory(3);
    const destination = new Inventory(2);

    assert.equal(source.addItem('branch', 'Ranting', 20), true);
    assert.equal(source.addItem('stone', 'Batu', 10), true);
    assert.equal(source.addItem('leaf', 'Daun', 5), true);

    const totalMoved = system.transferAll(source, destination);

    assert.equal(totalMoved, 30);
    assert.equal(source.getItemCount('branch'), 0);
    assert.equal(source.getItemCount('stone'), 0);
    assert.equal(source.getItemCount('leaf'), 5);
    assert.equal(destination.getItemCount('branch'), 20);
    assert.equal(destination.getItemCount('stone'), 10);
    assert.equal(destination.getItemCount('leaf'), 0);
});

test('dropItemToGround menggabungkan drop ke karung terdekat dan mereset timer 60 detik', () => {
    const nearest = createDropBag(130, 100);
    const farther = createDropBag(170, 100);
    assert.equal(nearest.storage.addItem('branch', 'Ranting', 10), true);

    const { scene, createdBags } = createScene([farther, nearest]);
    const system = new StashSystem(scene);
    const player = { x: 100, y: 100 };

    const result = system.dropItemToGround(
        player,
        { id: 'branch', name: 'Ranting' },
        5
    );

    assert.equal(result, nearest);
    assert.equal(nearest.storage.getItemCount('branch'), 15);
    assert.equal(farther.storage.getItemCount('branch'), 0);
    assert.deepEqual(nearest.resetExpiryCalls, [60000]);
    assert.deepEqual(farther.resetExpiryCalls, []);
    assert.equal(createdBags.length, 0);
});

test('dropItemToGround membuat karung baru saat meluber dan mereset timer kedua karung', () => {
    const first = createDropBag(120, 100);
    assert.equal(first.storage.addItem('branch', 'Ranting', 48), true);

    const { scene, createdBags } = createScene([first]);
    const system = new StashSystem(scene);
    const player = { x: 100, y: 100 };

    const result = system.dropItemToGround(
        player,
        { id: 'branch', name: 'Ranting' },
        5
    );

    assert.equal(createdBags.length, 1);
    const second = createdBags[0];
    assert.equal(result, second);
    assert.equal(first.storage.getItemCount('branch'), 50);
    assert.equal(second.storage.getItemCount('branch'), 3);
    assert.deepEqual(first.resetExpiryCalls, [60000]);
    assert.deepEqual(second.resetExpiryCalls, [60000]);
});

test('quickStack hanya memindahkan item dengan id yang sudah ada di peti', () => {
    const system = new StashSystem(null);
    const bag = new Inventory(3);
    const chest = new Inventory(2);

    assert.equal(bag.addItem('branch', 'Ranting', 20), true);
    assert.equal(bag.addItem('stone', 'Batu', 10), true);
    assert.equal(bag.addItem('leaf', 'Daun', 5), true);
    assert.equal(chest.addItem('branch', 'Ranting', 45), true);
    assert.equal(chest.addItem('stone', 'Batu', 10), true);

    const totalMoved = system.quickStack(bag, chest);

    assert.equal(totalMoved, 15);
    assert.equal(bag.getItemCount('branch'), 15);
    assert.equal(bag.getItemCount('stone'), 0);
    assert.equal(bag.getItemCount('leaf'), 5);
    assert.equal(chest.getItemCount('branch'), 50);
    assert.equal(chest.getItemCount('stone'), 20);
    assert.equal(chest.getItemCount('leaf'), 0);
});

test('quickStack mengembalikan 0 dan tidak mengubah tas jika peti kosong', () => {
    const system = new StashSystem(null);
    const bag = new Inventory(2);
    const chest = new Inventory(2);

    assert.equal(bag.addItem('branch', 'Ranting', 20), true);
    assert.equal(bag.addItem('stone', 'Batu', 10), true);
    const bagBefore = bag.slots.map(slot => slot ? { ...slot } : null);
    const chestBefore = [...chest.slots];

    const totalMoved = system.quickStack(bag, chest);

    assert.equal(totalMoved, 0);
    assert.deepEqual(bag.slots, bagBefore);
    assert.deepEqual(chest.slots, chestBefore);
});

test('findNearbyChests hanya mendeteksi peti dalam radius 220px dan mengabaikan karung', () => {
    const nearChest = createChest(100, 0);
    const farChest = createChest(300, 0);
    const bag = createDropBag(50, 0);

    const { scene } = createScene([nearChest, farChest, bag]);
    const system = new StashSystem(scene);

    assert.deepEqual(system.findNearbyChests(0, 0), [nearChest]);
});

test('findNearbyChests mengurutkan peti dari jarak terdekat', () => {
    const farChest = createChest(200, 0);
    const nearChest = createChest(50, 0);

    const { scene } = createScene([farChest, nearChest]);
    const system = new StashSystem(scene);

    assert.deepEqual(system.findNearbyChests(0, 0), [nearChest, farChest]);
});

test('pullItemFromChests menarik item dari beberapa peti terdekat secara berurutan', () => {
    const system = new StashSystem(null);
    const nearest = { storage: new Inventory(2) };
    const farther = { storage: new Inventory(2) };

    assert.equal(nearest.storage.addItem('branch', 'Ranting', 3), true);
    assert.equal(farther.storage.addItem('branch', 'Ranting', 5), true);

    const pulled = system.pullItemFromChests([nearest, farther], 'branch', 6);

    assert.equal(pulled, 6);
    assert.equal(nearest.storage.getItemCount('branch'), 0);
    assert.equal(farther.storage.getItemCount('branch'), 2);
});

test('pullItemFromChests memprioritaskan kualitas terendah', () => {
    const system = new StashSystem(null);
    const chest = { storage: new Inventory(2) };

    assert.equal(chest.storage.addItem('branch', 'Ranting', 5, 2), true);
    assert.equal(chest.storage.addItem('branch', 'Ranting', 5, 1), true);

    const pulled = system.pullItemFromChests([chest], 'branch', 3);

    assert.equal(pulled, 3);
    const lowQuality = chest.storage.slots.find(s => s && s.id === 'branch' && (s.quality || 1) === 1);
    const highQuality = chest.storage.slots.find(s => s && s.id === 'branch' && (s.quality || 1) === 2);
    assert.equal(lowQuality.count, 2);
    assert.equal(highQuality.count, 5);
});

test('depositFromInventory menarik sisa kebutuhan dari peti terdekat setelah tas habis', () => {
    const recipe = RecipeCatalog.getRecipe('campfire');
    const cost = recipe.cost.find(c => c.count >= 2) || recipe.cost[0];
    const itemName = ItemCatalog.getName(cost.id);

    const bag = new Inventory(4);
    const fromBag = Math.max(0, cost.count - 1);
    if (fromBag > 0) {
        assert.equal(bag.addItem(cost.id, itemName, fromBag), true);
    }

    const chestInv = new Inventory(4);
    assert.equal(chestInv.addItem(cost.id, itemName, 10), true);
    const chest = { active: true, stashType: 'chest', x: 0, y: 0, storage: chestInv };

    const scene = {
        add: {
            existing() { },
            text() {
                return {
                    setText() { return this; },
                    setOrigin() { return this; },
                    setDepth() { return this; },
                    destroy() { }
                };
            }
        },
        physics: { add: { existing() { } } }
    };

    const site = new ConstructionSite(scene, 100, 100, 'campfire');
    const initialProgress = site.progress[cost.id] || 0;

    const deposited = site.depositFromInventory(bag, cost.id, [chest]);

    assert.equal(deposited, fromBag + 1);
    assert.equal(bag.getItemCount(cost.id), 0);
    assert.equal(chestInv.getItemCount(cost.id), 9);
    assert.equal(site.progress[cost.id], initialProgress + fromBag + 1);
});

test('refundToInventory mengembalikan error saat tas tidak muat semua item refund', () => {
    const scene = {
        add: {
            existing() {},
            text() {
                return {
                    setText() { return this; },
                    setOrigin() { return this; },
                    setDepth() { return this; },
                    destroy() {}
                };
            }
        },
        physics: { add: { existing() {} } }
    };
    const site = new ConstructionSite(scene, 100, 100, 'shelter', {
        progress: { log: 4, leather: 4, leaf: 4 }
    });
    const bag = new Inventory(1);

    const result = site.refundToInventory(bag);

    assert.deepEqual(result, { ok: false, reason: 'Tas Penuh!' });
    assert.equal(site.progress['log'], 4);
    assert.equal(site.progress['leather'], 4);
    assert.equal(site.progress['leaf'], 4);
    assert.equal(bag.getItemCount('log'), 0);
});

test('refundToInventory mengembalikan ok dan memindahkan material saat tas cukup', () => {
    const scene = {
        add: {
            existing() {},
            text() {
                return {
                    setText() { return this; },
                    setOrigin() { return this; },
                    setDepth() { return this; },
                    destroy() {}
                };
            }
        },
        physics: { add: { existing() {} } }
    };
    const site = new ConstructionSite(scene, 100, 100, 'shelter', {
        progress: { log: 4, leather: 4, leaf: 4 }
    });
    const bag = new Inventory(3);

    const result = site.refundToInventory(bag);

    assert.deepEqual(result, { ok: true });
    assert.equal(site.progress['log'], 0);
    assert.equal(site.progress['leather'], 0);
    assert.equal(site.progress['leaf'], 0);
    assert.equal(bag.getItemCount('log'), 4);
    assert.equal(bag.getItemCount('leather'), 4);
    assert.equal(bag.getItemCount('leaf'), 4);
});
