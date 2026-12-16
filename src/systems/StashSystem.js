import { ItemCatalog } from '../data/ItemCatalog.js';

export class StashSystem {
    constructor(scene) {
        this.scene = scene;
    }

    getAvailableCapacity(inv, itemId, quality = 1) {
        const maxStack = ItemCatalog.getMaxStack(itemId, inv.maxStack);
        let space = 0;
        for (const slot of inv.slots) {
            if (slot === null) {
                space += maxStack;
            } else if (slot.id === itemId && (slot.quality || 1) === quality && slot.count < maxStack) {
                space += (maxStack - slot.count);
            }
        }
        return space;
    }

    transferSlot(fromInv, slotIndex, toInv) {
        const slot = fromInv.slots[slotIndex];
        if (!slot) {
            return { moved: 0, reason: 'Kosong' };
        }
        const quality = slot.quality || 1;
        const canFit = this.getAvailableCapacity(toInv, slot.id, quality);
        if (canFit <= 0) {
            return { moved: 0, reason: 'Penuh' };
        }
        const moveCount = Math.min(slot.count, canFit);
        toInv.addItem(slot.id, slot.name, moveCount, quality);
        fromInv.removeFromSlot(slotIndex, moveCount);
        return { moved: moveCount };
    }

    transferAll(fromInv, toInv) {
        let totalMoved = 0;
        for (let i = 0; i < fromInv.slots.length; i++) {
            if (fromInv.slots[i]) {
                const res = this.transferSlot(fromInv, i, toInv);
                totalMoved += res.moved;
            }
        }
        return totalMoved;
    }

    quickStack(fromInv, toInv) {
        const existingIds = new Set();
        for (const slot of toInv.slots) {
            if (slot) {
                existingIds.add(slot.id);
            }
        }

        if (existingIds.size === 0) return 0;

        let totalMoved = 0;
        for (let i = 0; i < fromInv.slots.length; i++) {
            if (fromInv.slots[i] && existingIds.has(fromInv.slots[i].id)) {
                const res = this.transferSlot(fromInv, i, toInv);
                totalMoved += res.moved;
            }
        }
        return totalMoved;
    }

    findNearbyDropBag(x, y, itemId, quality = 1, maxDist = 90) {
        if (!this.scene || !this.scene.stashGroup || typeof this.scene.stashGroup.getChildren !== 'function') {
            return null;
        }
        const stashes = this.scene.stashGroup.getChildren();
        let closest = null;
        let minDist = maxDist + 1;

        for (const stash of stashes) {
            if (stash.active && stash.stashType === 'drop_bag') {
                const dist = Math.hypot(stash.x - x, stash.y - y);
                if (dist <= maxDist && dist < minDist) {
                    if (this.getAvailableCapacity(stash.storage, itemId, quality) > 0) {
                        closest = stash;
                        minDist = dist;
                    }
                }
            }
        }
        return closest;
    }

    dropItemToGround(player, itemData, count = 1) {
        const quality = itemData.quality || 1;
        let bag = this.findNearbyDropBag(player.x, player.y, itemData.id, quality, 90);

        if (!bag && typeof this.scene.createStash === 'function') {
            const worldWidth = this.scene.worldWidth || 2000;
            const worldHeight = this.scene.worldHeight || 2000;
            const dropX = Math.max(40, Math.min(worldWidth - 40, player.x + (Math.random() * 40 - 20)));
            const dropY = Math.max(40, Math.min(worldHeight - 40, player.y + (Math.random() * 40 - 20)));
            bag = this.scene.createStash(dropX, dropY, 'drop_bag');
        }

        if (bag && bag.storage) {
            let remaining = count;
            while (remaining > 0) {
                const capacity = this.getAvailableCapacity(bag.storage, itemData.id, quality);
                if (capacity <= 0) {
                    // Create a new bag if current one is full
                    const worldWidth = this.scene.worldWidth || 2000;
                    const worldHeight = this.scene.worldHeight || 2000;
                    const dropX = Math.max(40, Math.min(worldWidth - 40, player.x + (Math.random() * 40 - 20)));
                    const dropY = Math.max(40, Math.min(worldHeight - 40, player.y + (Math.random() * 40 - 20)));
                    bag = this.scene.createStash ? this.scene.createStash(dropX, dropY, 'drop_bag') : null;
                    if (!bag) break;
                }
                const addCount = Math.min(remaining, this.getAvailableCapacity(bag.storage, itemData.id, quality));
                if (addCount <= 0) break;
                bag.storage.addItem(itemData.id, itemData.name, addCount, quality);
                if (typeof bag.resetExpiry === 'function') {
                    bag.resetExpiry(60000);
                }
                remaining -= addCount;
            }
        }
        return bag;
    }
}

export default StashSystem;
