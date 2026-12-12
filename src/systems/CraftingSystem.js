export class CraftingSystem {
    static RECIPES = [
        { 
            id: 'stone_axe', 
            name: 'Stone Axe', 
            cost: [{ id: 'branch', count: 2 }, { id: 'stone', count: 2 }], 
            type: 'tool', 
            desc: '+35% Gather Speed' 
        },
        { 
            id: 'stone_spear', 
            name: 'Stone Spear', 
            cost: [{ id: 'log', count: 1 }, { id: 'branch', count: 2 }, { id: 'flint', count: 1 }], 
            type: 'weapon', 
            desc: '15 Attack Damage' 
        },
        { 
            id: 'bandage', 
            name: 'Bandage', 
            cost: [{ id: 'leaf', count: 2 }], 
            type: 'consumable', 
            desc: 'Heal 30 HP' 
        },
        { 
            id: 'campfire', 
            name: 'Campfire', 
            cost: [{ id: 'log', count: 2 }, { id: 'branch', count: 3 }, { id: 'stone', count: 2 }], 
            type: 'structure', 
            desc: 'Cook Meat & Heal' 
        },
        { 
            id: 'leather_armor', 
            name: 'Baju Kulit', 
            cost: [{ id: 'leaf', count: 5 }, { id: 'branch', count: 2 }], 
            type: 'armor', 
            desc: '+5 Defense' 
        }
    ];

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
            if (recipe.id === 'campfire') {
                player.scene.spawnCampfireNearPlayer();
            }
        }
        
        return true;
    }
}

export default CraftingSystem;
