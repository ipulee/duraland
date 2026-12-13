import LootItem from '../entities/LootItem.js';

export class InventoryModal {
    constructor(scene, inventory, player) {
        this.scene = scene;
        this.inventory = inventory;
        this.player = player;
        this.isOpen = false;
        this.modalElements = [];
        this.selectedSlotIndex = null;

        this.createBagButton();
    }

    createBagButton() {
        const { width } = this.scene.scale;

        this.bagButton = this.scene.add.rectangle(width - 100, 40, 48, 48, 0x2c3e50, 0.9);
        this.bagButton.setStrokeStyle(2, 0xffffff);
        this.bagButton.setScrollFactor(0);
        this.bagButton.setDepth(1500);
        this.bagButton.setInteractive({ useHandCursor: true });

        this.bagButtonText = this.scene.add.text(width - 100, 40, '🎒', {
            fontSize: '22px',
            fontFamily: 'Arial'
        }).setOrigin(0.5);
        this.bagButtonText.setScrollFactor(0);
        this.bagButtonText.setDepth(1501);

        this.bagButton.on('pointerdown', () => this.toggleModal());
        this.bagButton.on('pointerover', () => this.bagButton.setFillStyle(0x34495e, 0.9));
        this.bagButton.on('pointerout', () => this.bagButton.setFillStyle(0x2c3e50, 0.9));

        this.handleResize = (gameSize) => {
            this.bagButton.setPosition(gameSize.width - 100, 40);
            this.bagButtonText.setPosition(gameSize.width - 100, 40);
        };
        this.scene.scale.on('resize', this.handleResize);
    }

    destroy() {
        this.scene.scale.off('resize', this.handleResize);
        this.closeModal();
        if (this.bagButton) this.bagButton.destroy();
        if (this.bagButtonText) this.bagButtonText.destroy();
    }

    openModal(keepSelected = null) {
        this.isOpen = true;
        if (keepSelected !== null) {
            this.selectedSlotIndex = keepSelected;
        }

        const scene = this.scene;
        // Bersihkan elemen lama sebelum render ulang
        this.modalElements.forEach(el => el.destroy());
        this.modalElements = [];
        const { width, height } = scene.scale;
        const cx = width / 2;
        const cy = height / 2;
        const w = Math.min(680, width * 0.88);
        const h = Math.min(470, height * 0.92);

        // 1. Blocker
        const blocker = scene.add.rectangle(cx, cy, width, height, 0x000000, 0.6);
        blocker.setScrollFactor(0).setDepth(1999).setInteractive();
        this.modalElements.push(blocker);

        // Background card dengan border ganda ala RPG
        const cardBg = scene.add.rectangle(cx, cy, w, h, 0x111318, 0.96)
            .setStrokeStyle(3, 0xf1c40f)
            .setScrollFactor(0).setDepth(2000);
        const cardInner = scene.add.rectangle(cx, cy, w - 12, h - 12, 0x1a212d, 0.98)
            .setStrokeStyle(1, 0x34495e)
            .setScrollFactor(0).setDepth(2000);
        this.modalElements.push(cardBg, cardInner);

        // 3. Title
        const title = scene.add.text(cx, cy - h / 2 + 25, 'INVENTARIS & EQUIPMENT', {
            fontSize: '18px',
            fontFamily: 'Arial',
            fontStyle: 'bold',
            fill: '#f1c40f'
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
        closeBtn.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            this.closeModal();
        });
        this.modalElements.push(closeBtn);

        // 5. Minecraft Style: Full-Body Paper Doll (Tengah) & Equipment Slots (Kiri & Kanan)
        const dollY = cy - h / 2 + 85;
        
        const dollBg = scene.add.rectangle(cx, dollY + 25, 56, 106, 0x2980b9, 0.35)
            .setStrokeStyle(1.5, 0x5499c7)
            .setScrollFactor(0).setDepth(2001);
        const dollIcon = scene.add.text(cx, dollY + 25, '🧍‍♂️', { fontSize: '42px' })
            .setOrigin(0.5).setScrollFactor(0).setDepth(2002);
        this.modalElements.push(dollBg, dollIcon);

        const equippedId = this.player.getEquippedId ? this.player.getEquippedId() : null;
        const leftSlotBg = scene.add.rectangle(cx - 75, dollY + 25, 62, 62, 0x222222, 0.95)
            .setStrokeStyle(2.5, equippedId ? 0x2ecc71 : 0x3498db)
            .setScrollFactor(0).setDepth(2001)
            .setInteractive({ useHandCursor: true });
        
        const leftLabel = scene.add.text(cx - 75, dollY - 14, 'Senjata (Klik Lepas)', { fontSize: '11px', fill: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);

        if (equippedId) {
            const eqTex = equippedId === 'stone_axe' ? 'gear_axe' : 'gear_spear';
            const eqSprite = scene.add.image(cx - 75, dollY + 25, eqTex).setScale(1.6).setScrollFactor(0).setDepth(2002);
            this.modalElements.push(eqSprite);
        } else {
            const emptyTxt = scene.add.text(cx - 75, dollY + 25, 'Kosong', { fontSize: '12px', fill: '#7f8c8d', fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
            this.modalElements.push(emptyTxt);
        }

        leftSlotBg.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            if (equippedId) {
                const name = equippedId === 'stone_axe' ? 'Stone Axe' : 'Stone Spear';
                const added = this.inventory.addItem(equippedId, name, 1);
                if (added) {
                    this.player.unequip();
                    if (this.scene.healthBar) this.scene.healthBar.setGearInfo(1, 5);
                    this.openModal(null);
                } else {
                    this.scene.showFloatingText(this.player.x, this.player.y - 25, 'Tas Penuh!', '#e74c3c');
                }
            }
        });

        // Kanan: Armor / Body Slot (dengan interaksi Unequip & Visual Ikon)
        const armorId = this.player.equippedArmor;
        const rightSlotBg = scene.add.rectangle(cx + 75, dollY + 25, 62, 62, 0x222222, 0.95)
            .setStrokeStyle(2.5, armorId ? 0x9b59b6 : 0x7f8c8d)
            .setScrollFactor(0).setDepth(2001).setInteractive();
        
        const rightLabel = scene.add.text(cx + 75, dollY - 14, 'Armor (Klik Lepas)', { fontSize: '11px', fill: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
        
        if (armorId) {
            const eqSprite = scene.add.image(cx + 75, dollY + 25, 'leather_armor').setScale(1.6).setScrollFactor(0).setDepth(2002);
            this.modalElements.push(eqSprite);
        } else {
            const emptyTxt = scene.add.text(cx + 75, dollY + 25, 'Kosong', { fontSize: '12px', fill: '#7f8c8d', fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
            this.modalElements.push(emptyTxt);
        }

        rightSlotBg.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            if (armorId) {
                const added = this.inventory.addItem(armorId, 'Baju Kulit', 1);
                if (added) {
                    this.player.equippedArmor = null;
                    this.player.defense = 0;
                    this.openModal(null);
                }
            }
        });
        this.modalElements.push(leftSlotBg, leftLabel, rightSlotBg, rightLabel);

        // 6. Render Grid Slots Tas Besar & Jelas (5 kolom x 2 baris)
        const slots = this.inventory.getSlots();
        const cols = 5;
        const slotSize = 66;
        const spacing = 76;
        const gridStartX = cx - ((cols - 1) * spacing) / 2;
        const gridStartY = cy + 12;

        slots.forEach((item, index) => {
            const col = index % cols;
            const row = Math.floor(index / cols);
            const sx = gridStartX + col * spacing;
            const sy = gridStartY + row * spacing;

            const slotBg = scene.add.rectangle(sx, sy, slotSize, slotSize, item ? 0x2c3e50 : 0x222222, 0.92)
                .setStrokeStyle(2.5, index === this.selectedSlotIndex ? 0xf1c40f : 0x666666)
                .setScrollFactor(0)
                .setDepth(2001)
                .setInteractive({ useHandCursor: true });
            this.modalElements.push(slotBg);

            if (item) {
                const texMap = {
                    branch: 'icon_branch', log: 'icon_log', leaf: 'icon_leaf',
                    stone: 'icon_stone', flint: 'icon_flint', meat: 'icon_meat',
                    cooked_meat: 'icon_cooked_meat', bandage: 'icon_bandage',
                    stone_axe: 'gear_axe', stone_spear: 'gear_spear',
                    leather_armor: 'leather_armor'
                };
                const texKey = texMap[item.id];
                if (texKey && scene.textures.exists(texKey)) {
                    const spr = scene.add.image(sx, sy - 8, texKey).setScale(1.6).setScrollFactor(0).setDepth(2002);
                    this.modalElements.push(spr);
                }

                const nameTxt = scene.add.text(sx, sy + 18, item.name, {
                    fontSize: '11px',
                    fontStyle: 'bold',
                    fill: '#ffffff',
                    stroke: '#000000',
                    strokeThickness: 2
                }).setOrigin(0.5).setScrollFactor(0).setDepth(2003);

                const countTxt = scene.add.text(sx + slotSize / 2 - 4, sy + slotSize / 2 - 4, item.count > 1 ? item.count.toString() : '', {
                    fontSize: '13px',
                    fill: '#f1c40f',
                    fontStyle: 'bold',
                    stroke: '#000000',
                    strokeThickness: 2
                }).setOrigin(1, 1).setScrollFactor(0).setDepth(2003);

                this.modalElements.push(nameTxt, countTxt);
            }

            slotBg.on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                this.openModal(index); // Simpan index terpilih saat re-render
            });
        });

        // 7. Deskripsi Item & Action Panel (Bawah)
        if (this.selectedSlotIndex !== null && slots[this.selectedSlotIndex]) {
            const selectedItem = slots[this.selectedSlotIndex];
            const ay = cy + h / 2 - 45;

            // Deskripsi detail item
            let desc = 'Bahan mentah untuk crafting.';
            if (selectedItem.id === 'meat') desc = 'Daging mentah. Pulihkan 25 Lapar (Sebaiknya dimasak dulu).';
            else if (selectedItem.id === 'cooked_meat') desc = 'Daging matang lezat. +50 Lapar & +20 HP.';
            else if (selectedItem.id === 'bandage') desc = 'Perban medis. Memulihkan 30 HP saat terluka.';
            else if (selectedItem.id === 'stone_axe') desc = 'Kapak batu. +35% kecepatan gathering & tebang pohon.';
            else if (selectedItem.id === 'stone_spear') desc = 'Tombak batu. Memberikan 15 Damage serangan.';
            else if (selectedItem.id === 'wood' || selectedItem.id === 'branch' || selectedItem.id === 'log') desc = 'Sumber kayu dasar.';
            else if (selectedItem.id === 'stone' || selectedItem.id === 'flint') desc = 'Batu keras untuk alat dan bangunan.';

            const descText = scene.add.text(cx, ay - 30, `${selectedItem.name}: ${desc}`, {
                fontSize: '13px',
                fill: '#f39c12',
                fontStyle: 'bold',
                align: 'center',
                wordWrap: { width: w - 40 }
            }).setOrigin(0.5).setScrollFactor(0).setDepth(2001);
            this.modalElements.push(descText);

            const isUsable = ['meat', 'cooked_meat', 'bandage'].includes(selectedItem.id);
            const isEquipable = ['stone_axe', 'stone_spear'].includes(selectedItem.id);

            if (isUsable || isEquipable || selectedItem.id === 'leather_armor') {
                const actionBtn = scene.add.rectangle(cx - 85, ay + 12, 120, 34, 0x27ae60)
                    .setScrollFactor(0).setDepth(2002).setInteractive({ useHandCursor: true });
                const actionTxt = scene.add.text(cx - 85, ay + 12, isUsable ? 'GUNAKAN' : 'PASANG', {
                    fontSize: '12px', fontStyle: 'bold', fill: '#ffffff'
                }).setOrigin(0.5).setScrollFactor(0).setDepth(2003);
                this.modalElements.push(actionBtn, actionTxt);
                
                actionBtn.on('pointerdown', (p, lx, ly, e) => {
                    if (e) e.stopPropagation();
                    this.handleItemAction(selectedItem);
                });
            }

            // Tombol Buang 1 & Buang Semua (Teks diperbesar)
            const dropBtn = scene.add.rectangle(cx + 35, ay + 12, 82, 34, 0xc0392b)
                .setScrollFactor(0).setDepth(2002).setInteractive({ useHandCursor: true });
            const dropTxt = scene.add.text(cx + 35, ay + 12, 'BUANG 1', { fontSize: '11px', fontStyle: 'bold', fill: '#ffffff' }).setOrigin(0.5).setScrollFactor(0).setDepth(2003);

            const dropAllBtn = scene.add.rectangle(cx + 125, ay + 12, 82, 34, 0x962d22)
                .setScrollFactor(0).setDepth(2002).setInteractive({ useHandCursor: true });
            const dropAllTxt = scene.add.text(cx + 125, ay + 12, 'SEMUA', { fontSize: '11px', fontStyle: 'bold', fill: '#ffffff' }).setOrigin(0.5).setScrollFactor(0).setDepth(2003);

            this.modalElements.push(dropBtn, dropTxt, dropAllBtn, dropAllTxt);

            dropBtn.on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                this.handleDropItem(selectedItem, 1);
            });

            dropAllBtn.on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                this.handleDropItem(selectedItem, selectedItem.count);
            });
        }

        if (this.scene.joystick) {
            this.scene.joystick.setEnabled(false);
        }
    }

    handleItemAction(item) {
        const slotIdx = this.selectedSlotIndex;
        if (slotIdx === null) return;

        if (item.id === 'meat') {
            if (this.inventory.removeFromSlot(slotIdx, 1)) {
                this.player.eat(25);
                this.scene.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
            }
        } else if (item.id === 'cooked_meat') {
            if (this.inventory.removeFromSlot(slotIdx, 1)) {
                this.player.eat(50);
                this.player.heal(20);
                this.scene.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
            }
        } else if (item.id === 'bandage') {
            if (this.player.hp < this.player.maxHp && this.inventory.removeFromSlot(slotIdx, 1)) {
                this.player.heal(30);
                this.scene.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
            }
        } else if (item.id === 'stone_axe' || item.id === 'stone_spear') {
            const currentId = this.player.getEquippedId ? this.player.getEquippedId() : null;
            if (currentId === item.id) {
                this.scene.showFloatingText(this.player.x, this.player.y - 25, 'Sudah terpasang!', '#f39c12');
                return;
            }
            if (this.inventory.removeFromSlot(slotIdx, 1)) {
                if (currentId !== null) {
                    const oldName = currentId === 'stone_axe' ? 'Stone Axe' : 'Stone Spear';
                    this.inventory.addItem(currentId, oldName, 1);
                }
                this.player.equip(item.id);
                if (this.scene.healthBar) {
                    this.scene.healthBar.setGearInfo(this.player.harvestPower, this.player.attackDamage);
                }
            }
        } else if (item.id === 'leather_armor') {
            if (this.player.equippedArmor) {
                this.scene.showFloatingText(this.player.x, this.player.y - 25, 'Sudah pakai armor!', '#f39c12');
                return;
            }
            if (this.inventory.removeFromSlot(slotIdx, 1)) {
                this.player.equippedArmor = 'leather_armor';
                this.player.defense = 5; // Armor kasih 5 defense
            }
        }
        this.openModal(null);
    }

    handleDropItem(item, count = 1) {
        const slotIdx = this.selectedSlotIndex;
        if (slotIdx === null) return;

        const removed = this.inventory.removeFromSlot(slotIdx, count);
        if (removed) {
            const throwDir = this.player.flipX ? -1 : 1;
            for (let i = 0; i < count; i++) {
                // Lempar item sejauh 70-90px (di luar radius magnet 45px)
                const ox = throwDir * Phaser.Math.Between(70, 90);
                const oy = Phaser.Math.Between(-25, 25);
                const dropX = Phaser.Math.Clamp(this.player.x + ox, 40, this.scene.worldWidth - 40);
                const dropY = Phaser.Math.Clamp(this.player.y + oy, 40, this.scene.worldHeight - 40);
                
                const loot = new LootItem(
                    this.scene,
                    dropX,
                    dropY,
                    { id: item.id, name: item.name }
                );
                loot.pickupImmunityUntil = this.scene.time.now + 2500;
                if (this.scene.lootGroup) {
                    this.scene.lootGroup.add(loot);
                }
            }
            this.scene.showFloatingText(this.player.x, this.player.y - 25, `-${count} ${item.name}`, '#e74c3c');
        }
        this.openModal(null);
    }

    closeModal() {
        this.isOpen = false;
        this.selectedSlotIndex = null;
        this.modalElements.forEach(el => el.destroy());
        this.modalElements = [];

        if (this.scene.joystick) {
            this.scene.joystick.setEnabled(true);
        }
    }

    toggleModal() {
        this.isOpen ? this.closeModal() : this.openModal();
    }
}

export default InventoryModal;
