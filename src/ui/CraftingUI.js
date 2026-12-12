import { CraftingSystem } from '../systems/CraftingSystem.js';

export class CraftingUI {
    constructor(scene, inventory, player) {
        this.scene = scene;
        this.inventory = inventory;
        this.player = player;
        this.isOpen = false;
        this.modalElements = [];

        this.createToggleButton();
    }

    createToggleButton() {
        const { width } = this.scene.scale;

        // Toggle button at top-right using rectangle
        this.toggleButton = this.scene.add.rectangle(width - 40, 40, 48, 48, 0x333333, 0.9);
        this.toggleButton.setStrokeStyle(2, 0xffffff);
        this.toggleButton.setScrollFactor(0);
        this.toggleButton.setDepth(1500);
        this.toggleButton.setInteractive({ useHandCursor: true });

        // Icon text
        this.toggleButtonText = this.scene.add.text(width - 40, 40, '🔨', {
            fontSize: '22px',
            fontFamily: 'Arial'
        }).setOrigin(0.5);
        this.toggleButtonText.setScrollFactor(0);
        this.toggleButtonText.setDepth(1501);

        this.toggleButton.on('pointerdown', () => this.toggleModal());
        this.toggleButton.on('pointerover', () => this.toggleButton.setFillStyle(0x555555, 0.9));
        this.toggleButton.on('pointerout', () => this.toggleButton.setFillStyle(0x333333, 0.9));
    }

    formatCost(costArray) {
        return costArray.map(c => `${c.count}x ${c.id}`).join(', ');
    }

    openModal() {
        this.closeModal(); // Clean up any existing elements
        this.isOpen = true;

        const scene = this.scene;
        const { width, height } = scene.scale;
        const cx = width / 2;
        const cy = height / 2;
        const w = Math.min(340, width * 0.9);
        const h = Math.min(400, height * 0.85);

        // 1. Fullscreen background blocker (input blocker)
        const blocker = scene.add.rectangle(cx, cy, width, height, 0x000000, 0.6);
        blocker.setScrollFactor(0).setDepth(1999);
        blocker.setInteractive(); // Blocks input from passing through
        this.modalElements.push(blocker);

        // 2. Modal window card
        const card = scene.add.rectangle(cx, cy, w, h, 0x1a1a1a, 0.98);
        card.setStrokeStyle(2, 0xffffff);
        card.setScrollFactor(0).setDepth(2000);
        this.modalElements.push(card);

        // 3. Title
        const title = scene.add.text(cx, cy - h / 2 + 25, 'CRAFTING', {
            fontSize: '18px',
            fontFamily: 'Arial',
            fontStyle: 'bold',
            fill: '#FFD700'
        }).setOrigin(0.5);
        title.setScrollFactor(0).setDepth(2001);
        this.modalElements.push(title);

        // 4. Close button
        const closeBtn = scene.add.text(cx + w / 2 - 25, cy - h / 2 + 25, '✕', {
            fontSize: '24px',
            fontFamily: 'Arial',
            fill: '#ff4444',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        closeBtn.setScrollFactor(0).setDepth(2001);
        closeBtn.setInteractive({ useHandCursor: true });
        closeBtn.on('pointerdown', (pointer, localX, localY, event) => {
            if (event) event.stopPropagation();
            this.closeModal();
        });
        closeBtn.on('pointerover', () => closeBtn.setFill('#ff6666'));
        closeBtn.on('pointerout', () => closeBtn.setFill('#ff4444'));
        this.modalElements.push(closeBtn);

        // 5. Recipe list
        const { RECIPES } = CraftingSystem;
        let rowY = cy - h / 2 + 80;
        const gap = 70;

        RECIPES.forEach((recipe, index) => {
            const y = rowY + index * gap;
            const canCraft = CraftingSystem.canCraft(recipe.id, this.inventory);

            // Row card background
            const rowCard = scene.add.rectangle(cx, y, w - 30, 60, 0x222222, 0.8);
            rowCard.setStrokeStyle(2, canCraft ? 0x44aa44 : 0xaa4444);
            rowCard.setScrollFactor(0).setDepth(2001);
            this.modalElements.push(rowCard);

            // Recipe name
            const nameText = scene.add.text(cx - w / 2 + 25, y - 12, recipe.name, {
                fontSize: '14px',
                fontFamily: 'Arial',
                fontStyle: 'bold',
                fill: '#ffffff'
            }).setOrigin(0, 0.5);
            nameText.setScrollFactor(0).setDepth(2001);
            this.modalElements.push(nameText);

            // Recipe cost
            const costText = this.formatCost(recipe.cost);
            const cost = scene.add.text(cx - w / 2 + 25, y + 10, costText, {
                fontSize: '11px',
                fontFamily: 'Arial',
                fill: '#aaaaaa'
            }).setOrigin(0, 0.5);
            cost.setScrollFactor(0).setDepth(2001);
            this.modalElements.push(cost);

            // Craft button
            const btnX = cx + w / 2 - 55;
            const btn = scene.add.rectangle(btnX, y, 65, 30, canCraft ? 0x27ae60 : 0x444444);
            btn.setScrollFactor(0).setDepth(2001);
            this.modalElements.push(btn);

            const btnText = scene.add.text(btnX, y, 'CRAFT', {
                fontSize: '11px',
                fontFamily: 'Arial',
                fontStyle: 'bold',
                fill: '#ffffff'
            }).setOrigin(0.5);
            btnText.setScrollFactor(0).setDepth(2002);
            this.modalElements.push(btnText);

            if (canCraft) {
                btn.setInteractive({ useHandCursor: true });

                const onCraft = (pointer, localX, localY, event) => {
                    if (event) event.stopPropagation();
                    const success = CraftingSystem.craft(recipe.id, this.inventory, this.player);
                    if (success) {
                        // If the crafted item is a structure (e.g., campfire), close the modal;
                        // otherwise refresh to show updated material counts
                        if (recipe.type === 'structure') {
                            this.closeModal();
                        } else {
                            this.openModal();
                        }
                        // Update health bar if player was healed
                        if (this.scene.healthBar && typeof this.scene.healthBar.setValue === 'function') {
                            this.scene.healthBar.setValue(this.player.hp, this.player.maxHp);
                        }
                    }
                };

                btn.on('pointerdown', onCraft);

                btn.on('pointerover', () => btn.setFillStyle(0x2ecc71));
                btn.on('pointerout', () => btn.setFillStyle(0x27ae60));
            }
        });

        // Disable joystick
        if (this.scene.joystick) {
            this.scene.joystick.setEnabled(false);
        }
    }

    closeModal() {
        this.isOpen = false;
        this.modalElements.forEach(el => el.destroy());
        this.modalElements = [];

        // Re-enable joystick
        if (this.scene.joystick) {
            this.scene.joystick.setEnabled(true);
        }
    }

    toggleModal() {
        this.isOpen ? this.closeModal() : this.openModal();
    }
}

export default CraftingUI;
