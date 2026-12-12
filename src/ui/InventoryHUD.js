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
            
            // Slot background - interactive rectangle
            const bg = scene.add.rectangle(x, y, slotSize, slotSize, 0x222222, 0.85)
                .setStrokeStyle(2, 0x888888)
                .setScrollFactor(0)
                .setDepth(1000)
                .setInteractive({ useHandCursor: true });
            
            // Pointer down event - attached once in constructor
            bg.on('pointerdown', (pointer, localX, localY, event) => {
                if (event) event.stopPropagation();
                const item = this.inventory.slots[i];
                if (item && typeof this.onSlotClick === 'function') {
                    this.onSlotClick(item, i);
                }
            });
            this.slotBgs.push(bg);
            
            // Item name abbreviation text (centered, slightly above center)
            const nameTxt = scene.add.text(x, y - 4, '', {
                fontSize: '9px',
                fontStyle: 'bold',
                fill: '#ffffff'
            }).setOrigin(0.5).setScrollFactor(0).setDepth(1001);
            this.slotNames.push(nameTxt);
            
            // Count text (bottom right)
            const countTxt = scene.add.text(x + 14, y + 14, '', {
                fontSize: '8px',
                fill: '#f1c40f'
            }).setOrigin(1, 1).setScrollFactor(0).setDepth(1001);
            this.slotCounts.push(countTxt);
        }
        
        this.render();
        
        // Listen for inventory updates
        this.inventory.on('inventory-updated', () => {
            this.render();
        });
        
        // Handle resize
        scene.scale.on('resize', (gameSize) => {
            this.reposition(gameSize.width, gameSize.height);
        });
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
        
        for (let i = 0; i < maxSlots; i++) {
            const item = this.inventory.slots[i];
            
            if (item) {
                this.slotNames[i].setText(item.name.substring(0, 3).toUpperCase());
                this.slotCounts[i].setText(item.count.toString());
                this.slotBgs[i].setFillStyle(0x2c3e50, 0.95);
            } else {
                this.slotNames[i].setText('');
                this.slotCounts[i].setText('');
                this.slotBgs[i].setFillStyle(0x222222, 0.85);
            }
        }
    }
    
    destroy() {
        this.inventory.off('inventory-updated', this.render);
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
