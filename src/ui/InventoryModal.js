import ItemCatalog from '../data/ItemCatalog.js';
import { TierCatalog } from '../data/TierCatalog.js';

export class InventoryModal {
    constructor(scene, inventory, player) {
        this.scene = scene;
        this.inventory = inventory;
        this.player = player;
        this.isOpen = false;
        this.modalElements = [];
        this.selectedSlotIndex = null;
        this.page = 0;

        this.createBagButton();
    }

    createBagButton() {
        const { width } = this.scene.scale;

        this.bagButton = this.scene.add.rectangle(width - 100, 40, 48, 48, 0x1e272e, 0.92)
            .setStrokeStyle(2, 0xf1c40f)
            .setScrollFactor(0)
            .setDepth(1500)
            .setInteractive({ useHandCursor: true });

        this.bagButtonText = this.scene.add.text(width - 100, 40, '🎒', {
            fontSize: '22px'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(1501);

        this.bagButton.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            this.toggleModal();
        });
        this.bagButton.on('pointerover', () => this.bagButton.setFillStyle(0x2f3640, 0.95));
        this.bagButton.on('pointerout', () => this.bagButton.setFillStyle(0x1e272e, 0.92));

        this.handleResize = (gameSize) => {
            if (this.bagButton && this.bagButton.active) {
                this.bagButton.setPosition(gameSize.width - 100, 40);
                this.bagButtonText.setPosition(gameSize.width - 100, 40);
            }
        };
        this.scene.scale.on('resize', this.handleResize);
    }

    renderItemIcon(x, y, itemId, scale = 1.6) {
        const texKey = ItemCatalog.getIconKey(itemId);
        if (texKey && this.scene.textures.exists(texKey)) {
            const img = this.scene.add.image(x, y, texKey)
                .setScale(scale).setScrollFactor(0).setDepth(2003);
            this.modalElements.push(img);
        } else {
            const fallbackColor = itemId === 'leather_armor' ? 0xd35400 : 0x7f8c8d;
            const badge = this.scene.add.rectangle(x, y, 26, 26, fallbackColor)
                .setStrokeStyle(1.5, 0xffffff).setScrollFactor(0).setDepth(2003);
            this.modalElements.push(badge);
        }
    }

    drawPaperDoll(x, y, hasArmor) {
        const s = this.scene;
        const torsoColor = hasArmor ? 0xb9770e : 0x2980b9;
        const armColor = hasArmor ? 0x9c640c : 0x2471a3;

        const parts = [
            s.add.circle(x, y - 36, 12, 0xf5cba7),
            s.add.rectangle(x, y - 44, 22, 7, 0x2c3e50),
            s.add.rectangle(x, y - 4, 26, 36, torsoColor),
            s.add.rectangle(x - 18, y - 6, 8, 28, armColor),
            s.add.rectangle(x + 18, y - 6, 8, 28, armColor),
            s.add.rectangle(x - 7, y + 30, 10, 28, 0x1a252f),
            s.add.rectangle(x + 7, y + 30, 10, 28, 0x1a252f)
        ];
        parts.forEach(p => {
            p.setScrollFactor(0).setDepth(2002);
            this.modalElements.push(p);
        });
    }

    openModal(keepSelected = null) {
        if (this.scene.craftingUI && this.scene.craftingUI.isOpen) {
            this.scene.craftingUI.closeModal();
        }
        if (this.scene.stashModal && this.scene.stashModal.isOpen) {
            this.scene.stashModal.closeModal();
        }
        this.clearModalElements();
        this.isOpen = true;
        if (keepSelected !== null) {
            this.selectedSlotIndex = keepSelected;
        }

        const scene = this.scene;
        const { width, height } = scene.scale;
        const cx = width / 2;
        const cy = height / 2;
        const w = Math.min(760, width * 0.94);
        const h = Math.min(460, height * 0.92);

        const blocker = scene.add.rectangle(cx, cy, width, height, 0x000000, 0.65)
            .setScrollFactor(0).setDepth(1999).setInteractive();
        blocker.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });

        const outerCard = scene.add.rectangle(cx, cy, w, h, 0x11161f, 0.98)
            .setStrokeStyle(2.5, 0xf1c40f).setScrollFactor(0).setDepth(2000).setInteractive();
        outerCard.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });
        outerCard.on('wheel', (pointer, deltaX, deltaY) => {
            if (deltaY === 0) return;
            const nextPage = deltaY > 0 ? 1 : 0;
            if (nextPage === this.page) return;
            this.page = nextPage;
            this.openModal(this.selectedSlotIndex);
        });

        const headerBg = scene.add.rectangle(cx, cy - h / 2 + 22, w - 4, 42, 0x18202c, 1)
            .setScrollFactor(0).setDepth(2001);
        const title = scene.add.text(cx - w / 2 + 20, cy - h / 2 + 22, 'INVENTARIS & EQUIPMENT', {
            fontSize: '20px', fontFamily: 'Arial', fontStyle: 'bold', fill: '#f1c40f'
        }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2002);

        const closeBtn = scene.add.rectangle(cx + w / 2 - 24, cy - h / 2 + 22, 36, 32, 0xc0392b, 0.9)
            .setScrollFactor(0).setDepth(2002).setInteractive({ useHandCursor: true });
        const closeTxt = scene.add.text(cx + w / 2 - 24, cy - h / 2 + 22, '✕', {
            fontSize: '22px', fontStyle: 'bold', fill: '#ffffff'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(2003);
        closeBtn.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            this.closeModal();
        });
        this.modalElements.push(blocker, outerCard, headerBg, title, closeBtn, closeTxt);

        const leftCx = cx - 235;
        const leftPanel = scene.add.rectangle(leftCx, cy + 20, 240, 385, 0x161d29, 0.95)
            .setStrokeStyle(1.5, 0x2c3e50).setScrollFactor(0).setDepth(2001);
        const charLabel = scene.add.text(leftCx, cy - 150, 'KARAKTER', {
            fontSize: '15px', fontStyle: 'bold', fill: '#bdc3c7'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
        this.modalElements.push(leftPanel, charLabel);

        const dollY = cy - 40;
        const armorId = this.player.equippedArmor || null;
        const equippedId = this.player.getEquippedId ? this.player.getEquippedId() : null;
        this.drawPaperDoll(leftCx, dollY, !!armorId);

        const wpnX = leftCx - 76;
        const wpnBg = scene.add.rectangle(wpnX, dollY, 60, 60, 0x1e2736, 1)
            .setStrokeStyle(2, equippedId ? 0x2ecc71 : 0x34495e)
            .setScrollFactor(0).setDepth(2002).setInteractive({ useHandCursor: true });
        const wpnLbl = scene.add.text(wpnX, dollY - 42, 'SENJATA', {
            fontSize: '13px', fontStyle: 'bold', fill: '#bdc3c7'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
        this.modalElements.push(wpnBg, wpnLbl);

        if (equippedId) {
            this.renderItemIcon(wpnX, dollY, equippedId, 1.5);
        } else {
            const emptyWpn = scene.add.text(wpnX, dollY, '-', { fontSize: '22px', fill: '#5d6d7e' })
                .setOrigin(0.5).setScrollFactor(0).setDepth(2003);
            this.modalElements.push(emptyWpn);
        }

        wpnBg.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            if (!equippedId) return;
            const name = equippedId === 'stone_axe' ? 'Stone Axe' : 'Stone Spear';
            const q = this.player.equippedWeaponQuality || 1;
            if (this.inventory.addItem(equippedId, name, 1, q)) {
                this.player.equippedWeaponQuality = 1;
                this.player.unequip();
                if (this.scene.healthBar) {
                    this.scene.healthBar.setGearInfo(this.player.harvestPower, this.player.attackDamage);
                }
                if (this.scene.hud && typeof this.scene.hud.render === 'function') this.scene.hud.render();
                this.openModal(this.selectedSlotIndex);
            } else {
                this.scene.showFloatingText(this.player.x, this.player.y - 25, 'Tas Penuh!', '#e74c3c');
            }
        });

        const armX = leftCx + 76;
        const armBg = scene.add.rectangle(armX, dollY, 60, 60, 0x1e2736, 1)
            .setStrokeStyle(2, armorId ? 0x9b59b6 : 0x34495e)
            .setScrollFactor(0).setDepth(2002).setInteractive({ useHandCursor: true });
        const armLbl = scene.add.text(armX, dollY - 42, 'ARMOR', {
            fontSize: '13px', fontStyle: 'bold', fill: '#bdc3c7'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
        this.modalElements.push(armBg, armLbl);

        if (armorId) {
            this.renderItemIcon(armX, dollY, armorId, 1.5);
        } else {
            const emptyArm = scene.add.text(armX, dollY, '-', { fontSize: '22px', fill: '#5d6d7e' })
                .setOrigin(0.5).setScrollFactor(0).setDepth(2003);
            this.modalElements.push(emptyArm);
        }

        armBg.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            if (!armorId) return;
            const q = this.player.equippedArmorQuality || 1;
            if (this.inventory.addItem(armorId, 'Baju Kulit', 1, q)) {
                this.player.equippedArmor = null;
                this.player.equippedArmorQuality = 1;
                if (this.player.refreshGear) this.player.refreshGear();
                else this.player.defense = 0;
                this.openModal(this.selectedSlotIndex);
            } else {
                this.scene.showFloatingText(this.player.x, this.player.y - 25, 'Tas Penuh!', '#e74c3c');
            }
        });

        const statBox = scene.add.rectangle(leftCx, cy + 115, 222, 122, 0x10151e, 0.9)
            .setStrokeStyle(1, 0x2c3e50).setScrollFactor(0).setDepth(2002);
        const statText = scene.add.text(leftCx, cy + 115,
            `STATISTIK\nSerangan : ${this.player.attackDamage} DMG\nPertahanan : ${this.player.defense || 0} DEF\nPanen : ${this.player.harvestPower}x Cepat`,
            { fontSize: '14px', fontStyle: 'bold', fill: '#ecf0f1', align: 'center', lineSpacing: 6 }
        ).setOrigin(0.5).setScrollFactor(0).setDepth(2003);
        this.modalElements.push(statBox, statText);

        const rightCx = cx + 130;
        const slots = this.inventory.getSlots();

        const prevPageBtn = scene.add.text(rightCx - 60, cy - 138, '◀', {
            fontSize: '22px', fontStyle: 'bold', fill: '#f1c40f'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(2002).setInteractive({ useHandCursor: true });
        const pageTxt = scene.add.text(rightCx, cy - 138, `Halaman ${this.page + 1} / 2`, {
            fontSize: '13px', fontStyle: 'bold', fill: '#f1c40f'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
        const nextPageBtn = scene.add.text(rightCx + 60, cy - 138, '▶', {
            fontSize: '22px', fontStyle: 'bold', fill: '#f1c40f'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(2002).setInteractive({ useHandCursor: true });

        prevPageBtn.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            this.page = 0;
            this.openModal(this.selectedSlotIndex);
        });
        nextPageBtn.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            this.page = 1;
            this.openModal(this.selectedSlotIndex);
        });
        this.modalElements.push(prevPageBtn, pageTxt, nextPageBtn);

        const cols = 5;
        const slotSize = 64;
        const spacingX = 74;
        const spacingY = 74;
        const gridStartX = rightCx - ((cols - 1) * spacingX) / 2;
        const gridStartY = cy - 88;
        const startIndex = this.page * 10;
        const endIndex = startIndex + 10;
        const pageSlots = slots.slice(startIndex, endIndex);

        pageSlots.forEach((item, pageIndex) => {
            const index = startIndex + pageIndex;
            const col = pageIndex % cols;
            const row = Math.floor(pageIndex / cols);
            const sx = gridStartX + col * spacingX;
            const sy = gridStartY + row * spacingY;
            const isSelected = index === this.selectedSlotIndex;

            const slotBg = scene.add.rectangle(sx, sy, slotSize, slotSize, item ? 0x222f3e : 0x161d29, 0.95)
                .setStrokeStyle(isSelected ? 3 : 1.5, isSelected ? 0xf1c40f : 0x3b4d63)
                .setScrollFactor(0).setDepth(2001).setInteractive({ useHandCursor: true });
            this.modalElements.push(slotBg);

            if (item) {
                const tierData = TierCatalog.getTier(item.quality || 1);
                slotBg.setStrokeStyle(isSelected ? 3 : 2, isSelected ? 0xf1c40f : tierData.color);
                this.renderItemIcon(sx, sy, item.id, 1.65);

                if (item.count > 1) {
                    const countTxt = scene.add.text(sx + 26, sy + 26, item.count.toString(), {
                        fontSize: '13px', fill: '#f1c40f', fontStyle: 'bold',
                        stroke: '#000000', strokeThickness: 3
                    }).setOrigin(1, 1).setScrollFactor(0).setDepth(2004);
                    this.modalElements.push(countTxt);
                }
            }

            slotBg.on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                this.selectedSlotIndex = index;
                this.openModal(index);
            });
        });

        const inspY = cy + 115;
        const inspBox = scene.add.rectangle(rightCx, inspY, 446, 160, 0x161d29, 0.95)
            .setStrokeStyle(1.5, 0x2c3e50).setScrollFactor(0).setDepth(2001);
        this.modalElements.push(inspBox);

        const selectedItem = this.selectedSlotIndex !== null ? slots[this.selectedSlotIndex] : null;
        if (!selectedItem) {
            const hint = scene.add.text(rightCx, inspY, 'Ketuk salah satu slot di tas\nuntuk melihat detail dan aksi item.', {
                fontSize: '16px', fill: '#95a5a6', align: 'center', lineSpacing: 8
            }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);
            this.modalElements.push(hint);
        } else {
            const tierData = TierCatalog.getTier(selectedItem.quality || 1);
            const desc = ItemCatalog.getDescription(selectedItem.id);

            const nameTxt = scene.add.text(rightCx - 208, inspY - 54, `${selectedItem.name} (x${selectedItem.count})`, {
                fontSize: '19px', fontStyle: 'bold', fill: '#ffffff'
            }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2002);

            const tierTxt = scene.add.text(rightCx + 208, inspY - 54, tierData.name, {
                fontSize: '15px', fontStyle: 'bold', fill: tierData.hex
            }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(2002);

            const descTxt = scene.add.text(rightCx - 208, inspY - 18, desc, {
                fontSize: '14px', fill: '#cfd8dc', wordWrap: { width: 416 }, lineSpacing: 4
            }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2002);
            this.modalElements.push(nameTxt, tierTxt, descTxt);

            const isUsable = ['meat', 'cooked_meat', 'bandage'].includes(selectedItem.id);
            const isEquipable = ['stone_axe', 'stone_spear', 'leather_armor'].includes(selectedItem.id);
            const btnY = inspY + 44;

            if (isUsable || isEquipable) {
                this.createActionBtn(rightCx - 140, btnY, 128, 34, 0x27ae60, isUsable ? 'GUNAKAN' : 'PASANG', () => {
                    this.handleItemAction(selectedItem);
                });
                this.createActionBtn(rightCx, btnY, 128, 34, 0xd35400, 'BUANG 1', () => {
                    this.handleDropItem(selectedItem, 1);
                });
                this.createActionBtn(rightCx + 140, btnY, 128, 34, 0xc0392b, 'SEMUA', () => {
                    this.handleDropItem(selectedItem, selectedItem.count);
                });
            } else {
                this.createActionBtn(rightCx - 75, btnY, 138, 34, 0xd35400, 'BUANG 1', () => {
                    this.handleDropItem(selectedItem, 1);
                });
                this.createActionBtn(rightCx + 75, btnY, 138, 34, 0xc0392b, 'BUANG SEMUA', () => {
                    this.handleDropItem(selectedItem, selectedItem.count);
                });
            }
        }

        if (this.scene.joystick) {
            this.scene.joystick.setEnabled(false);
        }
    }

    createActionBtn(x, y, w, h, color, label, onClick) {
        const btn = this.scene.add.rectangle(x, y, w, h, color)
            .setStrokeStyle(1, 0xffffff, 0.4)
            .setScrollFactor(0).setDepth(2002).setInteractive({ useHandCursor: true });
        const txt = this.scene.add.text(x, y, label, {
            fontSize: '14px', fontStyle: 'bold', fill: '#ffffff'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(2003);

        btn.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            onClick();
        });
        this.modalElements.push(btn, txt);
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
            if (this.player.hp >= this.player.maxHp) {
                this.scene.showFloatingText(this.player.x, this.player.y - 25, 'HP Penuh!', '#f39c12');
                return;
            }
            if (this.inventory.removeFromSlot(slotIdx, 1)) {
                this.player.heal(30);
                this.scene.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
            }
        } else if (item.id === 'stone_axe' || item.id === 'stone_spear') {
            const currentId = this.player.getEquippedId ? this.player.getEquippedId() : null;
            const curQ = this.player.equippedWeaponQuality || 1;
            const newQuality = item.quality || 1;

            if (currentId === item.id && curQ === newQuality) {
                this.scene.showFloatingText(this.player.x, this.player.y - 25, 'Sudah terpasang!', '#f39c12');
                return;
            }
            if (this.inventory.removeFromSlot(slotIdx, 1)) {
                if (currentId !== null) {
                    const oldName = currentId === 'stone_axe' ? 'Stone Axe' : 'Stone Spear';
                    this.inventory.addItem(currentId, oldName, 1, curQ);
                }
                this.player.equippedWeaponQuality = newQuality;
                this.player.equip(item.id);
                if (this.scene.healthBar) {
                    this.scene.healthBar.setGearInfo(this.player.harvestPower, this.player.attackDamage);
                }
                if (this.scene.hud && typeof this.scene.hud.render === 'function') this.scene.hud.render();
            }
        } else if (item.id === 'leather_armor') {
            const curArmQ = this.player.equippedArmorQuality || 1;
            const newQuality = item.quality || 1;

            if (this.player.equippedArmor === item.id && curArmQ === newQuality) {
                this.scene.showFloatingText(this.player.x, this.player.y - 25, 'Sudah terpasang!', '#f39c12');
                return;
            }
            if (this.inventory.removeFromSlot(slotIdx, 1)) {
                if (this.player.equippedArmor) {
                    this.inventory.addItem(this.player.equippedArmor, 'Baju Kulit', 1, curArmQ);
                }
                this.player.equippedArmorQuality = newQuality;
                this.player.equip(item.id);
            }
        }

        const stillExists = this.inventory.slots[slotIdx];
        this.openModal(stillExists ? slotIdx : null);
    }

    handleDropItem(item, count = 1) {
        const slotIdx = this.selectedSlotIndex;
        if (slotIdx === null) return;

        const quality = item.quality || 1;
        if (this.inventory.removeFromSlot(slotIdx, count)) {
            if (this.scene.stashSystem) {
                this.scene.stashSystem.dropItemToGround(this.player, { id: item.id, name: item.name, quality }, count);
            }
            this.scene.showFloatingText(this.player.x, this.player.y - 25, `-${count} ${item.name}`, '#e74c3c');
        }

        const stillExists = this.inventory.slots[slotIdx];
        this.openModal(stillExists ? slotIdx : null);
    }

    clearModalElements() {
        for (let i = 0; i < this.modalElements.length; i++) {
            const el = this.modalElements[i];
            if (el && el.destroy) el.destroy();
        }
        this.modalElements = [];
    }

    closeModal() {
        this.isOpen = false;
        this.selectedSlotIndex = null;
        this.clearModalElements();

        if (this.scene.joystick) {
            this.scene.joystick.setEnabled(true);
        }
    }

    toggleModal() {
        this.isOpen ? this.closeModal() : this.openModal();
    }

    destroy() {
        if (this.handleResize) {
            this.scene.scale.off('resize', this.handleResize);
        }
        this.closeModal();
        if (this.bagButton) this.bagButton.destroy();
        if (this.bagButtonText) this.bagButtonText.destroy();
    }
}

export default InventoryModal;
