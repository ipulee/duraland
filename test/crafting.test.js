import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Inventory } from '../src/systems/Inventory.js';
import { CraftingSystem } from '../src/systems/CraftingSystem.js';

describe('Crafting System Unit Tests', () => {
    it('harus menolak canCraft jika material di inventaris tidak cukup', () => {
        const inv = new Inventory(10);
        inv.addItem('branch', 'Ranting', 1); // Butuh 2 untuk stone_axe
        inv.addItem('stone', 'Batu', 2);

        const canCraft = CraftingSystem.canCraft('stone_axe', inv);
        assert.equal(canCraft, false);
    });

    it('harus mengizinkan canCraft jika seluruh material terpenuhi', () => {
        const inv = new Inventory(10);
        inv.addItem('branch', 'Ranting', 2);
        inv.addItem('stone', 'Batu', 2);

        const canCraft = CraftingSystem.canCraft('stone_axe', inv);
        assert.equal(canCraft, true);
    });

    it('harus mengurangi material secara akurat saat berhasil meng-craft Stone Axe', () => {
        const inv = new Inventory(10);
        inv.addItem('branch', 'Ranting', 5);
        inv.addItem('stone', 'Batu', 3);

        const mockPlayer = {
            equip: (gearId) => { mockPlayer.equipped = gearId; }
        };

        const success = CraftingSystem.craft('stone_axe', inv, mockPlayer);
        assert.equal(success, true);
        assert.equal(inv.hasItem('stone_axe', 1), true);

        // Biaya stone_axe: 2 branch, 2 stone
        // Sisa harus: 3 branch, 1 stone
        assert.equal(inv.hasItem('branch', 3), true);
        assert.equal(inv.hasItem('branch', 4), false);
        assert.equal(inv.hasItem('stone', 1), true);
        assert.equal(inv.hasItem('stone', 2), false);
    });

    it('harus gagal dan TIDAK mengurangi material jika mencoba craft tanpa bahan cukup', () => {
        const inv = new Inventory(10);
        inv.addItem('leaf', 'Daun', 1); // Bandage butuh 2 leaf

        const mockPlayer = {};
        const success = CraftingSystem.craft('bandage', inv, mockPlayer);

        assert.equal(success, false);
        // Daun tidak boleh berkurang
        assert.equal(inv.hasItem('leaf', 1), true);
    });

    it('harus berhasil meng-craft torch lewat craftWithSelection dan menambahkan torch ke inventory', () => {
        const inv = new Inventory(10);
        inv.addItem('branch', 'Ranting', 2);
        inv.addItem('leaf', 'Daun', 1);

        const allocations = { 0: 2, 1: 1 };
        const mockPlayer = {};

        const res = CraftingSystem.craftWithSelection('torch', inv, mockPlayer, allocations);
        assert.equal(res.success, true);
        assert.equal(inv.hasItem('torch', 1), true);
        assert.equal(inv.getItemCount('branch'), 0);
        assert.equal(inv.getItemCount('leaf'), 0);
    });

    it('harus berhasil meng-craft menggunakan bahan sebagian dari tas dan sebagian dari peti', () => {
        const inv = new Inventory(10);
        inv.addItem('branch', 'Ranting', 2); // torch butuh 2 branch & 1 leaf

        const chestInv = new Inventory(10);
        chestInv.addItem('leaf', 'Daun', 1);
        const nearbyChests = [{ storage: chestInv }];

        const allocations = {
            '0': 2,
            'chest:0:0': 1
        };
        const mockPlayer = {};

        const res = CraftingSystem.craftWithSelection('torch', inv, mockPlayer, allocations, { nearbyChests });
        assert.equal(res.success, true);
        assert.equal(inv.hasItem('torch', 1), true);
        assert.equal(inv.getItemCount('branch'), 0);
        assert.equal(chestInv.getItemCount('leaf'), 0);
    });

    it('harus menolak secara atomic tanpa mengurangi bahan jika tas penuh dan bahan hanya dari peti', () => {
        const inv = new Inventory(1); // 1 slot total
        inv.addItem('stone', 'Batu', 50); // Slot terisi penuh dengan batu

        const chestInv = new Inventory(10);
        chestInv.addItem('branch', 'Ranting', 2);
        chestInv.addItem('leaf', 'Daun', 1);
        const nearbyChests = [{ storage: chestInv }];

        const allocations = {
            'chest:0:0': 2,
            'chest:0:1': 1
        };
        const mockPlayer = {};

        const res = CraftingSystem.craftWithSelection('torch', inv, mockPlayer, allocations, { nearbyChests });
        assert.equal(res.success, false);
        assert.equal(res.reason, 'Tas Penuh!');
        // Bahan di peti tidak boleh berkurang
        assert.equal(chestInv.getItemCount('branch'), 2);
        assert.equal(chestInv.getItemCount('leaf'), 1);
        assert.equal(inv.hasItem('torch', 1), false);
    });

    it('harus berhasil meng-craft torch via craftWithSelection dengan campuran 1x branch + 1x log (keduanya WOOD) + 1x leaf', () => {
        const inv = new Inventory(10);
        inv.addItem('branch', 'Ranting', 1);
        inv.addItem('log', 'Batang', 1);
        inv.addItem('leaf', 'Daun', 1);

        const allocations = { 0: 1, 1: 1, 2: 1 };
        const mockPlayer = {};

        const res = CraftingSystem.craftWithSelection('torch', inv, mockPlayer, allocations);
        assert.equal(res.success, true);
        assert.equal(inv.hasItem('torch', 1), true);
        assert.equal(inv.getItemCount('branch'), 0);
        assert.equal(inv.getItemCount('log'), 0);
        assert.equal(inv.getItemCount('leaf'), 0);
    });

    it('harus mengizinkan canCraft torch jika pemain hanya memiliki 2x log dan 1x leaf (tanpa branch)', () => {
        const inv = new Inventory(10);
        inv.addItem('log', 'Batang', 2);
        inv.addItem('leaf', 'Daun', 1);

        const canCraft = CraftingSystem.canCraft('torch', inv);
        assert.equal(canCraft, true);
    });

    it('harus mengembalikan false dan me-rollback bahan secara utuh saat craft obor berbasis tag gagal karena tas penuh', () => {
        const inv = new Inventory(2); // Tas 2 slot penuh
        inv.addItem('log', 'Batang', 5);
        inv.addItem('leaf', 'Daun', 5);

        const success = CraftingSystem.craft('torch', inv, {});
        assert.equal(success, false);
        assert.equal(inv.getItemCount('log'), 5);
        assert.equal(inv.getItemCount('leaf'), 5);
        assert.equal(inv.hasItem('torch', 1), false);
        assert.equal(inv.hasItem(undefined, 1), false);
    });
});
