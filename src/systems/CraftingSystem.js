import RecipeCatalog from '../data/RecipeCatalog.js';
import TierCatalog from '../data/TierCatalog.js';
import ItemCatalog from '../data/ItemCatalog.js';

export class CraftingSystem {
    static RECIPES = RecipeCatalog.getCraftingRecipes();

    static resolveSlot(key, inventory, nearbyChests = []) {
        const strKey = String(key);
        if (strKey.startsWith('chest:')) {
            const parts = strKey.split(':');
            const chestIdx = parseInt(parts[1], 10);
            const slotIdx = parseInt(parts[2], 10);
            const chest = nearbyChests[chestIdx] ?? nearbyChests.find(c => c && c.id === parts[1]);
            const inv = chest?.storage;
            const slot = inv?.slots?.[slotIdx] ?? null;
            return { inv, slotIdx, isChest: true, slot, chest };
        }
        const slotIdx = strKey.startsWith('inv:') ? parseInt(strKey.split(':')[1], 10) : Number(key);
        const slot = inventory?.slots?.[slotIdx] ?? null;
        return { inv: inventory, slotIdx, isChest: false, slot, chest: null };
    }

    static matchesCost(itemId, cost) {
        if (cost.id) {
            return itemId === cost.id;
        }
        if (cost.tag) {
            return ItemCatalog.hasTag(itemId, cost.tag);
        }
        return false;
    }

    static getCostKey(cost) {
        return cost.id ? cost.id : 'tag:' + cost.tag;
    }

    static countInventoryForCost(inventory, cost) {
        let total = 0;
        for (const slot of inventory.slots) {
            if (slot && this.matchesCost(slot.id, cost)) {
                total += slot.count;
            }
        }
        return total;
    }

    static canCraft(recipeId, inventory) {
        const recipe = this.RECIPES.find(r => r.id === recipeId);
        if (!recipe) return false;
        
        for (const cost of recipe.cost) {
            if (this.countInventoryForCost(inventory, cost) < cost.count) {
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
            if (cost.id) {
                inventory.removeItem(cost.id, cost.count);
            } else if (cost.tag) {
                let remaining = cost.count;
                for (const slot of inventory.slots) {
                    if (remaining <= 0) break;
                    if (slot && this.matchesCost(slot.id, cost)) {
                        const take = Math.min(slot.count, remaining);
                        inventory.removeFromSlot(inventory.slots.indexOf(slot), take);
                        remaining -= take;
                    }
                }
            }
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

    static validateSelection(recipeId, inventory, allocations, nearbyChests = []) {
        const recipe = this.RECIPES.find(r => r.id === recipeId);
        if (!recipe || !allocations) return false;

        const countsByCostKey = {};
        for (const [key, used] of Object.entries(allocations)) {
            if (used <= 0) continue;
            const resolved = this.resolveSlot(key, inventory, nearbyChests);
            if (!resolved.slot || resolved.slot.count < used) return false;
            
            // Find which cost this slot matches
            const matchingCost = recipe.cost.find(c => this.matchesCost(resolved.slot.id, c));
            if (!matchingCost) return false;
            
            const costKey = this.getCostKey(matchingCost);
            countsByCostKey[costKey] = (countsByCostKey[costKey] || 0) + used;
        }

        for (const cost of recipe.cost) {
            const costKey = this.getCostKey(cost);
            if ((countsByCostKey[costKey] || 0) !== cost.count) {
                return false;
            }
        }
        return true;
    }

    static calculatePreviewQuality(inventory, allocations, nearbyChests = []) {
        if (!allocations) return 1;
        const tiers = [];
        for (const [key, used] of Object.entries(allocations)) {
            if (used <= 0) continue;
            const resolved = this.resolveSlot(key, inventory, nearbyChests);
            if (resolved.slot) {
                const q = resolved.slot.quality || 1;
                for (let k = 0; k < used; k++) tiers.push(q);
            }
        }
        return TierCatalog.calculateCraftedTier(tiers);
    }

    static hasSpaceAfterConsumption(recipe, inventory, allocations, inheritedQuality, nearbyChests = []) {
        if (recipe.type === 'structure') return true;

        let emptySlots = inventory.getEmptySlotCount();
        for (const [key, used] of Object.entries(allocations)) {
            if (used <= 0) continue;
            const resolved = this.resolveSlot(key, inventory, nearbyChests);
            if (!resolved.isChest && resolved.slot && resolved.slot.count === used) {
                emptySlots++;
            }
        }
        if (emptySlots > 0) return true;

        // Check if item can stack into existing slot in player inventory
        return inventory.slots.some(slot =>
            slot && slot.id === recipe.id &&
            (slot.quality || 1) === inheritedQuality &&
            slot.count < (slot.maxStack || inventory.maxStack)
        );
    }

    static craftWithSelection(recipeId, inventory, player, allocations, options = {}) {
        const nearbyChests = options.nearbyChests || [];
        const recipe = this.RECIPES.find(r => r.id === recipeId);
        if (!recipe) return { success: false, reason: 'Resep tidak ditemukan!' };

        if (!this.validateSelection(recipeId, inventory, allocations, nearbyChests)) {
            return { success: false, reason: 'Bahan belum lengkap!' };
        }

        const inheritedQuality = this.calculatePreviewQuality(inventory, allocations, nearbyChests);
        if (!this.hasSpaceAfterConsumption(recipe, inventory, allocations, inheritedQuality, nearbyChests)) {
            return { success: false, reason: 'Tas Penuh!' };
        }

        for (const [key, used] of Object.entries(allocations)) {
            if (used > 0) {
                const resolved = this.resolveSlot(key, inventory, nearbyChests);
                if (resolved.inv) {
                    resolved.inv.removeFromSlot(resolved.slotIdx, used);
                    if (resolved.isChest && resolved.chest && typeof resolved.chest.resetExpiry === 'function') {
                        resolved.chest.resetExpiry(60000);
                    }
                }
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
            const itemName = ItemCatalog.getName(recipe.id) || recipe.name;
            inventory.addItem(recipe.id, itemName, 1, inheritedQuality);
        }

        return { success: true, quality: inheritedQuality };
    }
}

export default CraftingSystem;
