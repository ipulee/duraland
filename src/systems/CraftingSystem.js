import RecipeCatalog from '../data/RecipeCatalog.js';
import TierCatalog from '../data/TierCatalog.js';
export class CraftingSystem {
    static RECIPES = RecipeCatalog.getCraftingRecipes();

    static canCraft(recipeId, inventory) {
        const recipe = this.RECIPES.find(r => r.id === recipeId);
        if (!recipe) return false;
        
        for (const cost of recipe.cost) {
            if (!inventory.hasItem(cost.id, cost.count)) {
                return false;
            }
        }
        return true;
    }

    static craft(recipeId, inventory, player) {
        const recipe = this.RECIPES.find(r => r.id === recipeId);
        if (!recipe) return false;
        
        if (!this.canCraft(recipeId, inventory)) {
            return false;
        }
        
        // Remove materials
        for (const cost of recipe.cost) {
            inventory.removeItem(cost.id, cost.count);
        }
        
        // Apply effect based on type
        if (recipe.type === 'consumable') {
            if (recipe.id === 'bandage') {
                // Add bandage to inventory instead of using immediately
                const added = inventory.addItem('bandage', 'Bandage', 1);
                if (!added) {
                    // If inventory full, refund materials (shouldn't happen if checked)
                    for (const cost of recipe.cost) {
                        inventory.addItem(cost.id, cost.id, cost.count);
                    }
                    return false;
                }
            }
        } else if (recipe.type === 'weapon' || recipe.type === 'tool' || recipe.type === 'armor') {
            // Masukkan ke inventory terlebih dahulu, player dapat equip via modal inventory
            const added = inventory.addItem(recipe.id, recipe.name, 1);
            if (!added) {
                // Refund bahan jika tas penuh
                for (const cost of recipe.cost) {
                    inventory.addItem(cost.id, cost.id, cost.count);
                }
                return false;
            }
        } else if (recipe.type === 'structure') {
            if (player.scene && typeof player.scene.spawnStructureNearPlayer === 'function') {
                player.scene.spawnStructureNearPlayer(recipe.id);
            } else if (recipe.id === 'campfire' && player.scene?.spawnCampfireNearPlayer) {
                player.scene.spawnCampfireNearPlayer();
            }
        }
        
        return true;
    }

    static validateSelection(recipeId, inventory, allocations) {
        const recipe = this.RECIPES.find(r => r.id === recipeId);
        if (!recipe || !allocations) return false;

        const countsById = {};
        for (const [idxStr, used] of Object.entries(allocations)) {
            if (used <= 0) continue;
            const slot = inventory.slots[Number(idxStr)];
            if (!slot || slot.count < used) return false;
            if (!recipe.cost.some(c => c.id === slot.id)) return false;
            countsById[slot.id] = (countsById[slot.id] || 0) + used;
        }

        for (const cost of recipe.cost) {
            if ((countsById[cost.id] || 0) !== cost.count) {
                return false;
            }
        }
        return true;
    }

    static calculatePreviewQuality(inventory, allocations) {
        if (!allocations) return 1;
        const tiers = [];
        for (const [idxStr, used] of Object.entries(allocations)) {
            if (used <= 0) continue;
            const slot = inventory.slots[Number(idxStr)];
            if (slot) {
                const q = slot.quality || 1;
                for (let k = 0; k < used; k++) tiers.push(q);
            }
        }
        return TierCatalog.calculateCraftedTier(tiers);
    }

    static hasSpaceAfterConsumption(recipe, inventory, allocations, inheritedQuality) {
        if (recipe.type === 'structure') return true;

        let emptySlots = inventory.getEmptySlotCount();
        for (const [idxStr, used] of Object.entries(allocations)) {
            if (used <= 0) continue;
            const slot = inventory.slots[Number(idxStr)];
            if (slot && slot.count === used) {
                emptySlots++;
            }
        }
        if (emptySlots > 0) return true;

        // Cek apakah hasil consumable (misal bandage) bisa ditumpuk ke stack berkualitas sama
        if (recipe.type === 'consumable') {
            return inventory.slots.some(slot =>
                slot && slot.id === recipe.id &&
                (slot.quality || 1) === inheritedQuality &&
                slot.count < (slot.maxStack || inventory.maxStack)
            );
        }
        return false;
    }

    static craftWithSelection(recipeId, inventory, player, allocations, options = {}) {
        const recipe = this.RECIPES.find(r => r.id === recipeId);
        if (!this.validateSelection(recipeId, inventory, allocations)) {
            return { success: false, reason: 'Bahan belum lengkap!' };
        }

        const inheritedQuality = this.calculatePreviewQuality(inventory, allocations);
        if (!this.hasSpaceAfterConsumption(recipe, inventory, allocations, inheritedQuality)) {
            return { success: false, reason: 'Tas Penuh!' };
        }

        for (const [idxStr, used] of Object.entries(allocations)) {
            if (used > 0) {
                inventory.removeFromSlot(Number(idxStr), used);
            }
        }

        if (recipe.type === 'structure') {
            if (options && options.placePosition && player.scene && typeof player.scene.placeStructureAt === 'function') {
                player.scene.placeStructureAt(recipe.id, options.placePosition.x, options.placePosition.y);
            } else if (player.scene && typeof player.scene.spawnStructureNearPlayer === 'function') {
                player.scene.spawnStructureNearPlayer(recipe.id);
            } else if (recipe.id === 'campfire' && player.scene?.spawnCampfireNearPlayer) {
                player.scene.spawnCampfireNearPlayer();
            }
        } else {
            inventory.addItem(recipe.id, recipe.name, 1, inheritedQuality);
        }

        return { success: true, quality: inheritedQuality };
    }
}

export default CraftingSystem;
