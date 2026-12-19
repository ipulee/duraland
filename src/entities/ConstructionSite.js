import { RecipeCatalog } from '../data/RecipeCatalog.js';
import { ItemCatalog } from '../data/ItemCatalog.js';
import { StashSystem } from '../systems/StashSystem.js';

export class ConstructionSite extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, structureId, options = {}) {
        const recipe = RecipeCatalog.getRecipe(structureId);
        const textureMap = {
            campfire: 'campfire_25d',
            chest: 'chest_25d',
            workbench: 'workbench_25d',
            shelter: 'shelter_25d',
            fence: 'fence_25d',
            gate: 'gate_closed_25d'
        };
        const textureKey = textureMap[structureId] || 'workbench_25d';

        super(scene, x, y, textureKey);
        scene.add.existing(this);
        scene.physics.add.existing(this, true);

        this.setOrigin(0.5, 0.85);
        this.setDepth(10 + y * 0.1);
        this.setAlpha(0.48);
        this.setTint(0x38bdf8);

        if (structureId === 'fence' || structureId === 'gate') {
            this.body.setSize(48, 18);
            this.body.setOffset(0, 26);
        } else {
            this.body.setSize(36, 18);
            this.body.setOffset(6, 22);
        }

        this.structureId = structureId;
        this.recipe = recipe;
        this.type = 'blueprint';
        this.isDepleted = false;
        this.progress = {};

        for (const c of recipe.cost) {
            this.progress[c.id] = (options.progress && options.progress[c.id]) || 0;
        }

        this.labelText = scene.add.text(x, y - 42, '', {
            fontSize: '11px',
            fontStyle: 'bold',
            fill: '#38bdf8',
            stroke: '#000000',
            strokeThickness: 3,
        }).setOrigin(0.5).setDepth(500);
        this.updateLabel();

        this.setInteractive();
        this.on('pointerdown', (pointer, _localX, _localY, event) => {
            if (pointer.x < 180 && pointer.y > this.scene.scale.height - 180) return;
            if (event) event.stopPropagation();
            this.scene.onBlueprintClicked?.(this);
        });
    }

    getTotals() {
        let deposited = 0;
        let required = 0;

        for (const c of this.recipe.cost) {
            deposited += this.progress[c.id] || 0;
            required += c.count;
        }

        return { deposited, required };
    }

    updateLabel() {
        const { deposited, required } = this.getTotals();
        this.labelText?.setText('📐 ' + deposited + '/' + required);
    }

    getRemainingFor(itemId) {
        const cost = this.recipe.cost.find(c => c.id === itemId);
        if (!cost) return 0;
        return Math.max(0, cost.count - (this.progress[itemId] || 0));
    }

    isComplete() {
        return this.recipe.cost.every(c => (this.progress[c.id] || 0) >= c.count);
    }

    depositFromInventory(inventory, targetItemId = null, nearbyChests = []) {
        let depositedTotal = 0;

        for (const c of this.recipe.cost) {
            if (targetItemId && c.id !== targetItemId) continue;
            let needed = this.getRemainingFor(c.id);
            if (needed <= 0) continue;

            const matchingSlots = inventory.slots
                .map((slot, slotIdx) => ({ slot, slotIdx }))
                .filter(entry => entry.slot && entry.slot.id === c.id)
                .sort((a, b) => (a.slot.quality || 1) - (b.slot.quality || 1));

            for (const { slot, slotIdx } of matchingSlots) {
                if (needed <= 0) break;
                const take = Math.min(needed, slot.count);
                if (take <= 0) continue;

                inventory.removeFromSlot(slotIdx, take);
                this.progress[c.id] = (this.progress[c.id] || 0) + take;
                depositedTotal += take;
                needed -= take;
            }

            if (needed > 0 && nearbyChests.length > 0) {
                const pulled = new StashSystem(this.scene).pullItemFromChests(nearbyChests, c.id, needed);
                if (pulled > 0) {
                    this.progress[c.id] = (this.progress[c.id] || 0) + pulled;
                    depositedTotal += pulled;
                }
            }
        }

        this.updateLabel();
        return depositedTotal;
    }

    refundToInventory(inventory) {
        for (const c of this.recipe.cost) {
            const count = this.progress[c.id] || 0;
            if (count === 0) continue;

            const maxStack = ItemCatalog.getMaxStack(c.id, inventory.maxStack);
            let capacity = 0;

            for (const slot of inventory.slots) {
                if (slot === null) {
                    capacity += maxStack;
                } else if (
                    slot.id === c.id &&
                    (slot.quality || 1) === 1 &&
                    slot.count < maxStack
                ) {
                    capacity += maxStack - slot.count;
                }
            }

            if (capacity < count) {
                return { ok: false, reason: 'Tas Penuh!' };
            }
        }

        for (const c of this.recipe.cost) {
            const count = this.progress[c.id] || 0;
            if (count > 0) {
                inventory.addItem(c.id, ItemCatalog.getName(c.id), count, 1);
                this.progress[c.id] = 0;
            }
        }

        this.updateLabel();
        return { ok: true };
    }

    preDestroy() {
        this.labelText?.destroy();
        this.labelText = null;

        const modal = this.scene.constructionModal;
        if (modal?.site === this && typeof modal.closeModal === 'function') {
            modal.closeModal();
        }

        super.preDestroy();
    }
}

export default ConstructionSite;
