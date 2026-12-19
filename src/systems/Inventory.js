import { ItemCatalog } from '../data/ItemCatalog.js';

export class Inventory extends EventTarget {
    constructor(maxSlots = 20) {
        super();
        this.maxSlots = maxSlots;
        this.maxStack = 50;
        this.slots = new Array(this.maxSlots).fill(null);
    }

    on(event, callback) {
        this.addEventListener(event, callback);
    }

    off(event, callback) {
        this.removeEventListener(event, callback);
    }

    // Menambah parameter quality dengan default 1
    addItem(itemId, name, amount = 1, quality = 1) {
        const maxStack = ItemCatalog.getMaxStack(itemId, this.maxStack);

        // Cek kapasitas: Item hanya stack jika ID DAN Quality sama
        let remainingNeeded = amount;
        for (let i = 0; i < this.slots.length; i++) {
            const slot = this.slots[i];
            if (slot && slot.id === itemId && slot.quality === quality && slot.count < maxStack) {
                remainingNeeded -= (maxStack - slot.count);
            } else if (slot === null) {
                remainingNeeded -= maxStack;
            }
            if (remainingNeeded <= 0) break;
        }

        // Not enough space – abort without changing slots
        if (remainingNeeded > 0) {
            this.dispatchEvent(new CustomEvent('inventory-updated', { detail: this.slots }));
            return false;
        }

        // Sufficient space – actually add items
        let toAdd = amount;

        // Fill existing stacks first (matching quality)
        for (let i = 0; i < this.slots.length && toAdd > 0; i++) {
            const slot = this.slots[i];
            if (slot && slot.id === itemId && slot.quality === quality && slot.count < maxStack) {
                const canFit = maxStack - slot.count;
                const added = Math.min(canFit, toAdd);
                slot.count += added;
                toAdd -= added;
            }
        }

        // Use empty slots for any remaining amount
        for (let i = 0; i < this.slots.length && toAdd > 0; i++) {
            if (this.slots[i] === null) {
                const added = Math.min(maxStack, toAdd);
                this.slots[i] = {
                    id: itemId,
                    name: name,
                    count: added,
                    quality: quality,
                    maxStack: maxStack
                };
                toAdd -= added;
            }
        }

        this.dispatchEvent(new CustomEvent('inventory-updated', { detail: this.slots }));
        return true;
    }

    getSlots() {
        return this.slots;
    }

    loadSlots(savedSlots) {
        this.slots = new Array(this.maxSlots).fill(null);
        if (Array.isArray(savedSlots)) {
            const len = Math.min(savedSlots.length, this.maxSlots);
            for (let i = 0; i < len; i++) {
                this.slots[i] = savedSlots[i];
            }
        }
        this.dispatchEvent(new CustomEvent('inventory-updated', { detail: this.slots }));
    }

    hasItem(itemId, count) {
        return this.getItemCount(itemId) >= count;
    }

    removeItem(itemId, amount = 1) {
        let remaining = amount;
        
        for (let i = 0; i < this.slots.length && remaining > 0; i++) {
            const slot = this.slots[i];
            if (slot && slot.id === itemId) {
                if (slot.count <= remaining) {
                    remaining -= slot.count;
                    this.slots[i] = null;
                } else {
                    slot.count -= remaining;
                    remaining = 0;
                }
            }
        }
        
        if (remaining === 0) {
            this.dispatchEvent(new CustomEvent('inventory-updated', { detail: this.slots }));
            return true;
        }
        return false;
    }

    removeFromSlot(slotIndex, amount = 1) {
        const slot = this.slots[slotIndex];
        if (!slot || slot.count < amount) return false;
        
        slot.count -= amount;
        if (slot.count <= 0) {
            this.slots[slotIndex] = null;
        }
        
        this.dispatchEvent(new CustomEvent('inventory-updated', { detail: this.slots }));
        return true;
    }

    getItemCount(itemId) {
        let total = 0;
        for (const slot of this.slots) {
            if (slot && slot.id === itemId) {
                total += slot.count;
            }
        }
        return total;
    }

    isFull() {
        return this.slots.every(slot => slot !== null);
    }

    getEmptySlotCount() {
        return this.slots.filter(slot => slot === null).length;
    }

    hasItemsInRange(startIdx, endIdx) {
        const maxIdx = Math.min(endIdx, this.slots.length - 1);
        for (let i = startIdx; i <= maxIdx; i++) {
            if (this.slots[i] !== null) {
                return true;
            }
        }
        return false;
    }

    setMaxSlots(newMaxSlots) {
        if (newMaxSlots === this.maxSlots) {
            return true;
        }

        if (newMaxSlots > this.maxSlots) {
            const additionalSlots = newMaxSlots - this.maxSlots;
            for (let i = 0; i < additionalSlots; i++) {
                this.slots.push(null);
            }
            this.maxSlots = newMaxSlots;
            this.dispatchEvent(new CustomEvent('inventory-updated', { detail: this.slots }));
            return true;
        }

        if (newMaxSlots < this.maxSlots) {
            if (this.hasItemsInRange(newMaxSlots, this.slots.length - 1)) {
                return false;
            }
            this.slots = this.slots.slice(0, newMaxSlots);
            this.maxSlots = newMaxSlots;
            this.dispatchEvent(new CustomEvent('inventory-updated', { detail: this.slots }));
            return true;
        }
    }
}
