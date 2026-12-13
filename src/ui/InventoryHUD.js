export class InventoryHUD {
    constructor(scene, inventory, onSlotClick) {
        this.scene = scene;
        this.inventory = inventory;
        this.onSlotClick = onSlotClick;
        
        // Slot arrays
        this.slotBgs = [];
        this.slotNames = [];
        this.slotCounts = [];
        
        const maxSlots = this.inventory.maxSlots || 6;
        const slotSize = 34;
        const spacing = 38;
        const startX = (scene.scale.width / 2) - ((this.inventory.maxSlots - 1) * 38) / 2;
        const startY = scene.scale.height - 45; // Posisi di bawah tengah layar
        
        for (let i = 0; i < maxSlots; i++) {
            const x = startX + i * spacing;
            const y = startY;
            
            const bg = scene.add.rectangle(x, y, slotSize, slotSize, 0x222222, 0.85)
                .setStrokeStyle(2, 0x888888).setScrollFactor(0).setDepth(1000).setInteractive();
            
            bg.on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                const item = this.inventory.slots[i];
                if (item && typeof this.onSlotClick === 'function') this.onSlotClick(item, i);
            });
            this.slotBgs.push(bg);
            
            // Placeholder untuk ikon sprite
            const icon = scene.add.image(x, y, '').setVisible(false).setScrollFactor(0).setDepth(1001);
            this.slotNames.push(icon); // Kita reuse array slotNames untuk menyimpan sprite
            
            const countTxt = scene.add.text(x + 12, y + 12, '', {
                fontSize: '9px', fill: '#f1c40f', fontStyle: 'bold', stroke: '#000', strokeThickness: 2
            }).setOrigin(1, 1).setScrollFactor(0).setDepth(1002);
            this.slotCounts.push(countTxt);
        }
        
        this.render();
        
        // Listen for inventory updates
        this._onInventoryUpdated = () => this.render();
        this.inventory.on('inventory-updated', this._onInventoryUpdated);
        
        // Handle resize
        this.handleResize = (gameSize) => {
            this.reposition(gameSize.width, gameSize.height);
        };
        scene.scale.on('resize', this.handleResize);
    }
    
    reposition(screenWidth, screenHeight) {
        const maxSlots = this.inventory.maxSlots || 6;
        const slotSize = 34;
        const spacing = 38;
        const startX = (screenWidth / 2) - ((maxSlots - 1) * spacing) / 2;
        const startY = screenHeight - 45;
        
        for (let i = 0; i < maxSlots; i++) {
            const x = startX + i * spacing;
            const y = startY;
            
            this.slotBgs[i].setPosition(x, y);
            this.slotNames[i].setPosition(x, y - 4);
            this.slotCounts[i].setPosition(x + 15, y + 15);
        }
    }
    
    render() {
        const maxSlots = this.inventory.maxSlots || 6;
        const texMap = {
            branch: 'icon_branch', log: 'icon_log', leaf: 'icon_leaf', stone: 'icon_stone',
            flint: 'icon_flint', meat: 'icon_meat', cooked_meat: 'icon_cooked_meat',
            bandage: 'icon_bandage', stone_axe: 'gear_axe', stone_spear: 'gear_spear',
            leather_armor: 'leather_armor'
        };
        
        for (let i = 0; i < maxSlots; i++) {
            const item = this.inventory.slots[i];
            if (item) {
                this.slotNames[i].setTexture(texMap[item.id] || '').setVisible(true);
                this.slotCounts[i].setText(item.count.toString());
                this.slotBgs[i].setFillStyle(0x2c3e50, 0.95);
            } else {
                this.slotNames[i].setVisible(false);
                this.slotCounts[i].setText('');
                this.slotBgs[i].setFillStyle(0x222222, 0.85);
            }
        }
    }
    
    destroy() {
        // Remove listeners
        this.scene.scale.off('resize', this.handleResize);
        if (this._onInventoryUpdated) {
            this.inventory.removeEventListener('inventory-updated', this._onInventoryUpdated);
        }
        // Clean up visual elements
        for (const bg of this.slotBgs) {
            bg.destroy();
        }
        for (const text of this.slotNames) {
            text.destroy();
        }
        for (const text of this.slotCounts) {
            text.destroy();
        }
    }
}
