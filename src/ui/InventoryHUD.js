import ItemCatalog from '../data/ItemCatalog.js';

export class InventoryHUD {
    constructor(scene, inventory) {
        this.scene = scene;
        this.inventory = inventory;
        
        // Button arrays
        this.buttonBgs = [];
        this.buttonIcons = [];
        this.buttonLabels = [];
        this.buttonBadges = [];
        
        const btnSize = 60;
        const spacing = 74;
        const startX = scene.scale.width / 2 - spacing;
        const startY = scene.scale.height - 48;
        
        // Button configs: index -> { key, label }
        const buttonConfigs = [
            { key: 'gear', label: 'ALAT' },
            { key: 'heal', label: 'OBAT' },
            { key: 'food', label: 'MAKAN' }
        ];
        
        for (let i = 0; i < 3; i++) {
            const x = startX + i * spacing;
            const y = startY;
            const config = buttonConfigs[i];
            
            // Background
            const bg = scene.add.rectangle(x, y, btnSize, btnSize, 0x222222, 0.85)
                .setStrokeStyle(2, 0x888888)
                .setScrollFactor(0)
                .setDepth(1000)
                .setInteractive();
            
            bg.on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                this.handleButtonClick(config.key);
            });
            this.buttonBgs.push(bg);
            
            // Icon
            const icon = scene.add.image(x, y, '')
                .setDisplaySize(40, 40)
                .setScrollFactor(0)
                .setDepth(1001);
            this.buttonIcons.push(icon);
            
            // Top label
            const labelText = scene.add.text(x, y - 26, config.label, {
                fontSize: '10px',
                fontStyle: 'bold',
                fill: '#ffffff',
                stroke: '#000000',
                strokeThickness: 2
            }).setOrigin(0.5, 1).setScrollFactor(0).setDepth(1002);
            this.buttonLabels.push(labelText);
            
            // Bottom badge
            const badgeText = scene.add.text(x, y + 26, '', {
                fontSize: '11px',
                fontStyle: 'bold',
                fill: '#f1c40f',
                stroke: '#000000',
                strokeThickness: 2
            }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(1002);
            this.buttonBadges.push(badgeText);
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
        const btnSize = 60;
        const spacing = 74;
        const startX = screenWidth / 2 - spacing;
        const startY = screenHeight - 48;
        
        for (let i = 0; i < 3; i++) {
            const x = startX + i * spacing;
            const y = startY;
            
            this.buttonBgs[i].setPosition(x, y);
            this.buttonIcons[i].setPosition(x, y);
            this.buttonLabels[i].setPosition(x, y - 26);
            this.buttonBadges[i].setPosition(x, y + 26);
        }
    }
    
    handleButtonClick(key) {
        const player = this.scene.player;
        if (!player || player.isDead) return;
        
        // Check if any modal is open
        if (this.scene.craftingUI?.isOpen || 
            this.scene.inventoryModal?.isOpen || 
            this.scene.stashModal?.isOpen || 
            this.scene.islandTravelUI?.isOpen) {
            return;
        }
        
        if (key === 'gear') {
            this.handleGearButton(player);
        } else if (key === 'heal') {
            this.handleHealButton(player);
        } else if (key === 'food') {
            this.handleFoodButton(player);
        }
    }
    
    handleGearButton(player) {
        // Find tool slots in inventory (stone_spear, stone_axe, or torch)
        const toolSlots = [];
        for (let i = 0; i < this.inventory.slots.length; i++) {
            const slot = this.inventory.slots[i];
            if (slot && (slot.id === 'stone_spear' || slot.id === 'stone_axe' || slot.id === 'torch')) {
                toolSlots.push({ index: i, slot });
            }
        }
        
        const curId = player.getEquippedId?.();
        
        if (curId) {
            // Player has a tool equipped
            // Find a different tool in inventory
            const otherTool = toolSlots.find(t => t.slot.id !== curId);
            
            if (otherTool) {
                // Swap: put current tool back, equip the other
                const otherIdx = otherTool.index;
                const otherSlot = otherTool.slot;
                const otherQuality = otherSlot.quality || 1;
                
                // Remove the other tool from inventory first (safe even if full)
                this.inventory.removeFromSlot(otherIdx, 1);
                
                // Add current equipped tool to inventory
                this.inventory.addItem(curId, ItemCatalog.getName(curId), 1, player.equippedWeaponQuality || 1);
                
                // Equip the new tool
                player.equippedWeaponQuality = otherQuality;
                player.equip(otherSlot.id);
                
                this.scene.showFloatingText?.(player.x, player.y - 25, 'Tukar ' + ItemCatalog.getName(otherSlot.id), '#2ecc71');
            } else {
                // No other tool in inventory - try to unequip current tool
                if (this.inventory.addItem(curId, ItemCatalog.getName(curId), 1, player.equippedWeaponQuality || 1)) {
                    player.equippedWeaponQuality = 1;
                    player.unequip();
                    this.scene.showFloatingText?.(player.x, player.y - 25, 'Simpan Alat', '#2ecc71');
                } else {
                    this.scene.showFloatingText?.(player.x, player.y - 25, 'Tas Penuh!', '#e74c3c');
                }
            }
        } else {
            // No tool equipped - equip first available tool from inventory
            const firstTool = toolSlots[0];
            if (firstTool) {
                const firstIdx = firstTool.index;
                const firstSlot = firstTool.slot;
                const firstQuality = firstSlot.quality || 1;
                
                this.inventory.removeFromSlot(firstIdx, 1);
                player.equippedWeaponQuality = firstQuality;
                player.equip(firstSlot.id);
                
                this.scene.showFloatingText?.(player.x, player.y - 25, 'Pasang ' + ItemCatalog.getName(firstSlot.id), '#2ecc71');
            } else {
                this.scene.showFloatingText?.(player.x, player.y - 25, 'Tidak ada Alat!', '#e74c3c');
            }
        }
        
        this.scene.healthBar?.setGearInfo(player.harvestPower, player.attackDamage);
        this.render();
        this.scene.saveGame?.();
    }
    
    handleHealButton(player) {
        if (player.hp >= player.maxHp) {
            this.scene.showFloatingText?.(player.x, player.y - 25, 'HP Penuh!', '#f39c12');
            return;
        }
        
        const bandageIdx = this.inventory.slots.findIndex(s => s && s.id === 'bandage');
        if (bandageIdx === -1) {
            this.scene.showFloatingText?.(player.x, player.y - 25, 'Tidak ada Bandage!', '#e74c3c');
            return;
        }
        
        this.inventory.removeFromSlot(bandageIdx, 1);
        
        const bandageItem = ItemCatalog.getItem('bandage');
        const healAmt = bandageItem?.consumable?.heal || 30;
        
        player.heal(healAmt);
        this.scene.healthBar?.setValue(player.hp, player.maxHp, player.hunger, player.maxHunger);
        this.scene.saveGame?.();
    }
    
    handleFoodButton(player) {
        // Determine which food to use
        const cookedCount = this.inventory.getItemCount('cooked_meat');
        const meatCount = this.inventory.getItemCount('meat');
        
        let foodId = 'cooked_meat';
        if (cookedCount === 0 && meatCount > 0) {
            foodId = 'meat';
        }
        
        const foodIdx = this.inventory.slots.findIndex(s => s && s.id === foodId);
        if (foodIdx === -1) {
            this.scene.showFloatingText?.(player.x, player.y - 25, 'Tidak ada Daging!', '#e74c3c');
            return;
        }
        
        const foodItem = ItemCatalog.getItem(foodId);
        const eff = foodItem?.consumable || { hunger: 25 };
        
        // Check if eating would have any effect
        const hungerFull = player.hunger >= player.maxHunger;
        const hpFull = player.hp >= player.maxHp;
        const hasHungerEffect = !!eff.hunger;
        const hasHealEffect = !!eff.heal;
        
        if (hungerFull && (!hasHealEffect || hpFull)) {
            this.scene.showFloatingText?.(player.x, player.y - 25, 'Sudah Kenyang!', '#f39c12');
            return;
        }
        
        this.inventory.removeFromSlot(foodIdx, 1);
        
        if (eff.hunger) player.eat(eff.hunger);
        if (eff.heal) player.heal(eff.heal);
        
        this.scene.healthBar?.setValue(player.hp, player.maxHp, player.hunger, player.maxHunger);
        this.scene.saveGame?.();
    }
    
    render() {
        const player = this.scene.player;
        
        // Button 0: GEAR
        {
            const curId = player?.getEquippedId?.();
            let iconKey = '';
            let badgeText = '';
            let borderColor = 0x888888;
            let iconAlpha = 1;
            
            if (curId) {
                iconKey = ItemCatalog.getIconKey(curId);
                badgeText = 'AKTIF';
                borderColor = 0x2ecc71;
            } else {
                // Find first tool in inventory
                const firstToolSlot = this.inventory.slots.find(s => s && (s.id === 'stone_spear' || s.id === 'stone_axe' || s.id === 'torch'));
                if (firstToolSlot) {
                    iconKey = ItemCatalog.getIconKey(firstToolSlot.id);
                    badgeText = 'TAS';
                } else {
                    iconKey = ItemCatalog.getIconKey('stone_spear');
                    badgeText = 'KOSONG';
                    iconAlpha = 0.35;
                }
            }
            
            this.buttonIcons[0].setTexture(iconKey || '').setAlpha(iconAlpha).setVisible(true);
            this.buttonBadges[0].setText(badgeText);
            this.buttonBgs[0].setStrokeStyle(2, borderColor);
        }
        
        // Button 1: HEAL
        {
            const bandageCount = this.inventory.getItemCount('bandage');
            const iconKey = ItemCatalog.getIconKey('bandage');
            
            this.buttonIcons[1].setTexture(iconKey || '').setAlpha(bandageCount > 0 ? 1 : 0.35).setVisible(true);
            this.buttonBadges[1].setText(bandageCount.toString());
            this.buttonBgs[1].setStrokeStyle(2, 0x888888);
        }
        
        // Button 2: FOOD
        {
            const cookedCount = this.inventory.getItemCount('cooked_meat');
            const meatCount = this.inventory.getItemCount('meat');
            
            let foodId = 'cooked_meat';
            let totalCount = cookedCount;
            
            if (cookedCount === 0 && meatCount > 0) {
                foodId = 'meat';
                totalCount = meatCount;
            }
            
            const iconKey = ItemCatalog.getIconKey(foodId);
            const hasFood = totalCount > 0;
            
            this.buttonIcons[2].setTexture(iconKey || '').setAlpha(hasFood ? 1 : 0.35).setVisible(true);
            this.buttonBadges[2].setText(totalCount.toString());
            this.buttonBgs[2].setStrokeStyle(2, 0x888888);
        }
    }
    
    destroy() {
        // Remove listeners
        this.scene.scale.off('resize', this.handleResize);
        if (this._onInventoryUpdated) {
            this.inventory.removeEventListener('inventory-updated', this._onInventoryUpdated);
        }
        // Clean up visual elements
        for (const bg of this.buttonBgs) {
            bg.destroy();
        }
        for (const icon of this.buttonIcons) {
            icon.destroy();
        }
        for (const label of this.buttonLabels) {
            label.destroy();
        }
        for (const badge of this.buttonBadges) {
            badge.destroy();
        }
    }
}
