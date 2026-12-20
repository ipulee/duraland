import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Inventory } from '../src/systems/Inventory.js';

describe('Inventory System Unit Tests', () => {
    it('harus berhasil menambahkan item ke slot baru', () => {
        const inv = new Inventory(10);
        const success = inv.addItem('branch', 'Ranting', 5);
        assert.equal(success, true);
        assert.equal(inv.slots[0].id, 'branch');
        assert.equal(inv.slots[0].count, 5);
    });

    it('harus menumpuk item (stack) hingga batas maksimum 50', () => {
        const inv = new Inventory(10);
        inv.addItem('stone', 'Batu', 40);
        inv.addItem('stone', 'Batu', 15); // Total 55: slot pertama jadi 50, slot kedua jadi 5

        assert.equal(inv.slots[0].count, 50);
        assert.equal(inv.slots[1].count, 5);
        assert.equal(inv.hasItem('stone', 55), true);
    });

    it('harus menolak secara ATOMIC jika tas penuh tanpa mengubah data slot', () => {
        const inv = new Inventory(2); // Tas kecil hanya 2 slot
        inv.addItem('branch', 'Ranting', 50); // Slot 0 penuh
        inv.addItem('leaf', 'Daun', 50);     // Slot 1 penuh (Tas 100% penuh)

        // Coba masukkan item ketiga (harus ditolak atomic)
        const success = inv.addItem('stone', 'Batu', 1);
        assert.equal(success, false);
        assert.equal(inv.slots[0].id, 'branch');
        assert.equal(inv.slots[1].id, 'leaf');
    });

    it('harus menghapus item secara akurat dengan removeItem', () => {
        const inv = new Inventory(10);
        inv.addItem('branch', 'Ranting', 10);
        const removed = inv.removeItem('branch', 4);

        assert.equal(removed, true);
        assert.equal(inv.slots[0].count, 6);
        assert.equal(inv.hasItem('branch', 6), true);
        assert.equal(inv.hasItem('branch', 7), false);
    });

    it('harus mengosongkan slot menjadi null jika seluruh item habis dihapus', () => {
        const inv = new Inventory(10);
        inv.addItem('flint', 'Flint', 3);
        inv.removeItem('flint', 3);

        assert.equal(inv.slots[0], null);
        assert.equal(inv.hasItem('flint', 1), false);
    });

    it('harus memperluas tas dari 20 ke 30 slot dengan setMaxSlots(30)', () => {
        const inv = new Inventory(20);
        const success = inv.setMaxSlots(30);
        assert.equal(success, true);
        assert.equal(inv.maxSlots, 30);
        assert.equal(inv.slots.length, 30);
    });

    it('harus menolak setMaxSlots(20) jika ada item di indeks >= 20', () => {
        const inv = new Inventory(30);
        // Isi slot indeks 25
        inv.slots[25] = { id: 'branch', name: 'Ranting', count: 1, quality: 1, maxStack: 50 };
        const success = inv.setMaxSlots(20);
        assert.equal(success, false);
        assert.equal(inv.maxSlots, 30);
        assert.equal(inv.slots.length, 30);
    });

    it('harus berhasil mengecilkan tas ke 20 slot setelah slot indeks >= 20 dikosongkan', () => {
        const inv = new Inventory(30);
        inv.slots[25] = { id: 'branch', name: 'Ranting', count: 1, quality: 1, maxStack: 50 };
        // Kosongkan slot 25
        inv.slots[25] = null;
        const success = inv.setMaxSlots(20);
        assert.equal(success, true);
        assert.equal(inv.maxSlots, 20);
        assert.equal(inv.slots.length, 20);
    });

    it('harus menolak removeItem secara atomic jika jumlah barang di tas kurang dari yang diminta', () => {
        const inv = new Inventory(10);
        inv.addItem('branch', 'Ranting', 1);

        const removed = inv.removeItem('branch', 2);
        assert.equal(removed, false);
        assert.equal(inv.getItemCount('branch'), 1);
    });

    it('harus memvalidasi canAddItem dengan tepat', () => {
        const inv = new Inventory(2);
        inv.addItem('branch', 'Ranting', 50);
        inv.addItem('stone', 'Batu', 40); // 10 slot tersisa di slot batu

        assert.equal(inv.canAddItem('stone', 10), true);
        assert.equal(inv.canAddItem('stone', 11), false);
        assert.equal(inv.canAddItem('leaf', 1), false);
    });

    it('harus memvalidasi canAddItems dengan tepat untuk multi-item', () => {
        const inv = new Inventory(2);
        inv.addItem('branch', 'Ranting', 50);

        // 1 slot tersisa
        assert.equal(inv.canAddItems([{ id: 'stone', count: 10 }, { id: 'log', count: 10 }]), false);
        assert.equal(inv.canAddItems([{ id: 'stone', count: 10 }]), true);

        const inv2 = new Inventory(2);
        inv2.addItem('stone', 'Batu', 40);
        // 1 slot parsial 'stone' (muat 10 lagi), slot kedua kosong
        assert.equal(inv2.canAddItems([{ id: 'stone', count: 10 }, { id: 'log', count: 10 }]), true);
    });
});
