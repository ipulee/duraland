export class Inventory extends EventTarget {
    constructor(maxSlots = 10) {
        super();
        this.maxSlots = maxSlots;
        this.maxStack = 50;
        this.slots = new Array(this.maxSlots).fill(null);
    }

    on(event, callback) {
        this.addEventListener(event, callback);
    }

    addItem(itemId, name, amount = 1) {
        const maxStack = this.maxStack;
        // Verify total free capacity before mutating any slot
        let remainingNeeded = amount;
        for (let i = 0; i < this.slots.length; i++) {
            const slot = this.slots[i];
            if (slot && slot.id === itemId && slot.count < maxStack) {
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

        // Fill existing stacks first
        for (let i = 0; i < this.slots.length && toAdd > 0; i++) {
            const slot = this.slots[i];
            if (slot && slot.id === itemId && slot.count < maxStack) {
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
}
