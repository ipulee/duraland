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
        // First, try to stack with existing items
        for (let i = 0; i < this.slots.length; i++) {
            const slot = this.slots[i];
            if (slot && slot.id === itemId && slot.count < this.maxStack) {
                const spaceAvailable = this.maxStack - slot.count;
                const amountToAdd = Math.min(amount, spaceAvailable);
                slot.count += amountToAdd;
                amount -= amountToAdd;
                
                if (amount <= 0) {
                    this.dispatchEvent(new CustomEvent('inventory-updated', { detail: this.slots }));
                    return true;
                }
            }
        }

        // Then, try to find empty slots for remaining amount
        while (amount > 0) {
            const emptyIndex = this.slots.findIndex(slot => slot === null);
            if (emptyIndex === -1) {
                // Inventory full
                this.dispatchEvent(new CustomEvent('inventory-updated', { detail: this.slots }));
                return false;
            }

            const amountToAdd = Math.min(amount, this.maxStack);
            this.slots[emptyIndex] = {
                id: itemId,
                name: name,
                count: amountToAdd,
                maxStack: this.maxStack
            };
            amount -= amountToAdd;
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
