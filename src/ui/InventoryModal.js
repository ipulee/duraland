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

        this.bagButton = this.scene.add.rectangle(width - 100, 40, 48, 48, 0x0f172a, 0.95)
            .setStrokeStyle(2, 0x334155)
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
        this.bagButton.on('pointerover', () => this.bagButton.setFillStyle(0x1e293b, 0.95));
        this.bagButton.on('pointerout', () => this.bagButton.setFillStyle(0x0f172a, 0.95));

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
                .setScale(scale).setScrollFactor(0).setDepth(3503);
            this.modalElements.push(img);
        } else {
            const fallbackColor = itemId === 'leather_armor' ? 0xd35400 : 0x7f8c8d;
            const badge = this.scene.add.rectangle(x, y, 26, 26, fallbackColor)
                .setStrokeStyle(1.5, 0xffffff).setScrollFactor(0).setDepth(3503);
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
            p.setScrollFactor(0).setDepth(3502);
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
        if (this.scene.constructionModal && this.scene.constructionModal.isOpen) {
            this.scene.constructionModal.closeModal();
        }
        if (this.scene.islandTravelUI && this.scene.islandTravelUI.isOpen) {
            this.scene.islandTravelUI.closeModal();
        }
        if (this.bagButton) this.bagButton.setVisible(false);
        if (this.bagButtonText) this.bagButtonText.setVisible(false);
        if (this.scene.craftingUI?.toggleButton) this.scene.craftingUI.toggleButton.setVisible(false);
        if (this.scene.craftingUI?.toggleButtonText) this.scene.craftingUI.toggleButtonText.setVisible(false);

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

        const totalPages = Math.max(2, Math.ceil(this.inventory.maxSlots / 10));
        if (this.page >= totalPages) this.page = 0;

        const blocker = scene.add.rectangle(cx, cy, width, height, 0x000000, 0.65)
            .setScrollFactor(0).setDepth(3500).setInteractive();
        blocker.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });

        const outerCard = scene.add.rectangle(cx, cy, w, h, 0x0f172a, 0.98)
            .setStrokeStyle(2, 0x334155).setScrollFactor(0).setDepth(3501).setInteractive();
        outerCard.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });
        outerCard.on('wheel', (pointer, deltaX, deltaY) => {
            if (deltaY === 0) return;
            this.page = Phaser.Math.Clamp(this.page + (deltaY > 0 ? 1 : -1), 0, totalPages - 1);
            this.openModal(this.selectedSlotIndex);
        });

        const headerBg = scene.add.rectangle(cx, cy - h / 2 + 22, w - 4, 42, 0x1e293b, 1)
            .setScrollFactor(0).setDepth(3502);
        const title = scene.add.text(cx - w / 2 + 20, cy - h / 2 + 22, '🎒 INVENTARIS & PERLENGKAPAN', {
            fontSize: '20px', fontFamily: 'system-ui, sans-serif', fontStyle: 'bold', fill: '#f8fafc'
        }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(3503);

        const closeBtn = scene.add.rectangle(cx + w / 2 - 24, cy - h / 2 + 22, 36, 32, 0xef4444, 0.95)
            .setStrokeStyle(1, 0xffffff, 0.3).setScrollFactor(0).setDepth(3502).setInteractive({ useHandCursor: true });
        const closeTxt = scene.add.text(cx + w / 2 - 24, cy - h / 2 + 22, '✕', {
            fontSize: '22px', fontStyle: 'bold', fill: '#ffffff'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(3503);
        closeBtn.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            this.closeModal();
        });
        closeBtn.on('pointerover', () => closeBtn.setFillStyle(0xdc2626, 0.95));
        closeBtn.on('pointerout', () => closeBtn.setFillStyle(0xef4444, 0.95));
        this.modalElements.push(blocker, outerCard, headerBg, title, closeBtn, closeTxt);

        const leftCx = cx - 235;
        const leftPanel = scene.add.rectangle(leftCx, cy + 20, 240, 385, 0x1e293b, 0.95)
            .setStrokeStyle(1, 0x334155).setScrollFactor(0).setDepth(3501);
        const charLabel = scene.add.text(leftCx, cy - 150, 'KARAKTER', {
            fontSize: '15px', fontStyle: 'bold', fill: '#94a3b8', fontFamily: 'system-ui, sans-serif'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(3502);
        this.modalElements.push(leftPanel, charLabel);

        const dollY = cy - 52;
        const armorId = this.player.equippedArmor || null;
        const equippedId = this.player.getEquippedId ? this.player.getEquippedId() : null;
        this.drawPaperDoll(leftCx, dollY, !!armorId);

        const wpnX = leftCx - 76;
        const wpnBg = scene.add.rectangle(wpnX, dollY, 60, 60, 0x0f172a, 1)
            .setStrokeStyle(2, equippedId ? 0x10b981 : 0x334155)
            .setScrollFactor(0).setDepth(3502).setInteractive({ useHandCursor: true });
        const wpnLbl = scene.add.text(wpnX, dollY - 42, 'SENJATA', {
            fontSize: '12px', fontStyle: 'bold', fill: '#94a3b8', fontFamily: 'system-ui, sans-serif'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(3503);
        this.modalElements.push(wpnBg, wpnLbl);

        if (equippedId) {
            this.renderItemIcon(wpnX, dollY, equippedId, 1.5);
        } else {
            const emptyWpn = scene.add.text(wpnX, dollY, '-', { fontSize: '22px', fill: '#5d6d7e' })
                .setOrigin(0.5).setScrollFactor(0).setDepth(3503);
            this.modalElements.push(emptyWpn);
        }

        wpnBg.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            if (!equippedId) return;
            const name = ItemCatalog.getName(equippedId);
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
        const armBg = scene.add.rectangle(armX, dollY, 60, 60, 0x0f172a, 1)
            .setStrokeStyle(2, armorId ? 0x9b59b6 : 0x334155)
            .setScrollFactor(0).setDepth(3502).setInteractive({ useHandCursor: true });
        const armLbl = scene.add.text(armX, dollY - 42, 'ARMOR', {
            fontSize: '12px', fontStyle: 'bold', fill: '#94a3b8', fontFamily: 'system-ui, sans-serif'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(3503);
        this.modalElements.push(armBg, armLbl);

        if (armorId) {
            this.renderItemIcon(armX, dollY, armorId, 1.5);
        } else {
            const emptyArm = scene.add.text(armX, dollY, '-', { fontSize: '22px', fill: '#5d6d7e' })
                .setOrigin(0.5).setScrollFactor(0).setDepth(3503);
            this.modalElements.push(emptyArm);
        }

        armBg.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            if (!armorId) return;
            const q = this.player.equippedArmorQuality || 1;
            if (this.inventory.addItem(armorId, ItemCatalog.getName(armorId), 1, q)) {
                this.player.equippedArmor = null;
                this.player.equippedArmorQuality = 1;
                if (this.player.refreshGear) this.player.refreshGear();
                else this.player.defense = 0;
                this.openModal(this.selectedSlotIndex);
            } else {
                this.scene.showFloatingText(this.player.x, this.player.y - 25, 'Tas Penuh!', '#e74c3c');
            }
        });

        // RANSEL slot
        const bpId = this.player.equippedBackpack || null;
        const bpBg = scene.add.rectangle(leftCx + 76, dollY + 70, 54, 54, 0x0f172a, 1)
            .setStrokeStyle(2, bpId ? 0xf1c40f : 0x334155)
            .setScrollFactor(0).setDepth(3502).setInteractive({ useHandCursor: true });
        const bpLbl = scene.add.text(leftCx + 76, dollY + 70 - 36, 'RANSEL', {
            fontSize: '11px', fontStyle: 'bold', fill: '#94a3b8', fontFamily: 'system-ui, sans-serif'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(3503);
        this.modalElements.push(bpBg, bpLbl);

        if (bpId) {
            this.renderItemIcon(leftCx + 76, dollY + 70, bpId, 1.35);
        } else {
            const emptyBp = scene.add.text(leftCx + 76, dollY + 70, '-', { fontSize: '22px', fill: '#5d6d7e' })
                .setOrigin(0.5).setScrollFactor(0).setDepth(3503);
            this.modalElements.push(emptyBp);
        }

        bpBg.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            if (!bpId) return;
            const res = this.player.unequipBackpack(this.inventory);
            if (!res.ok) {
                this.scene.showFloatingText(this.player.x, this.player.y - 25, res.reason || 'Gagal lepas ransel!', '#e74c3c');
            } else {
                if (this.page >= 2) this.page = 0;
                this.scene.saveGame?.();
                this.openModal(this.selectedSlotIndex);
            }
        });

        const statBox = scene.add.rectangle(leftCx, cy + 132, 222, 100, 0x0f172a, 0.95)
            .setStrokeStyle(1, 0x334155).setScrollFactor(0).setDepth(3501);
        const statText = scene.add.text(leftCx, cy + 132,
            `⚔️ Serangan   : ${this.player.attackDamage} DMG\n🛡️ Pertahanan : ${this.player.defense || 0} DEF\n⛏️ Panen      : ${this.player.harvestPower}x Cepat`,
            { fontSize: '14px', fontStyle: 'bold', fill: '#e2e8f0', align: 'center', lineSpacing: 6, fontFamily: 'system-ui, sans-serif' }
        ).setOrigin(0.5).setScrollFactor(0).setDepth(3502);
        this.modalElements.push(statBox, statText);

        const rightCx = cx + 130;
        const slots = this.inventory.getSlots();

        // Tab navigation - dynamic based on totalPages
        const tabY = cy - 142;
        const tabW = totalPages === 3 ? 116 : 148;
        const tabH = 32;
        const gap = 8;
        const totalTabsWidth = totalPages * tabW + (totalPages - 1) * gap;
        const startX = rightCx - totalTabsWidth / 2 + tabW / 2;

        for (let p = 0; p < totalPages; p++) {
            const tabX = startX + p * (tabW + gap);
            const isActive = this.page === p;
            const tabBg = scene.add.rectangle(tabX, tabY, tabW, tabH, isActive ? 0x0284c7 : 0x1e293b, 1)
                .setStrokeStyle(2, isActive ? 0x38bdf8 : 0x475569)
                .setScrollFactor(0).setDepth(3502).setInteractive({ useHandCursor: true });
            const tabTxt = scene.add.text(tabX, tabY, `KANTONG ${p + 1}`, {
                fontSize: '13px', fontStyle: 'bold', fill: '#ffffff', fontFamily: 'system-ui, sans-serif'
            }).setOrigin(0.5).setScrollFactor(0).setDepth(3503);
            tabBg.on('pointerdown', (p2, lx, ly, e) => {
                if (e) e.stopPropagation();
                this.page = p;
                this.openModal(this.selectedSlotIndex);
            });
            tabBg.on('pointerover', () => tabBg.setFillStyle(this.page === p ? 0x0369a1 : 0x334155));
            tabBg.on('pointerout', () => tabBg.setFillStyle(this.page === p ? 0x0284c7 : 0x1e293b));
            this.modalElements.push(tabBg, tabTxt);
        }

        const cols = 5;
        const slotSize = 64;
        const spacingX = 74;
        const spacingY = 74;
        const gridStartX = rightCx - ((cols - 1) * spacingX) / 2;
        const gridStartY = cy - 80;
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

            const slotBg = scene.add.rectangle(sx, sy, slotSize, slotSize, item ? 0x0f172a : 0x1e293b, 0.95)
                .setStrokeStyle(
                    isSelected ? 3 : (item ? 2 : 1.5),
                    isSelected ? 0x38bdf8 : (item ? TierCatalog.getColor(item.quality || 1) : 0x334155)
                )
                .setScrollFactor(0).setDepth(3501).setInteractive({ useHandCursor: true });
            this.modalElements.push(slotBg);

            if (item) {
                this.renderItemIcon(sx, sy, item.id, 1.65);

                if (item.count > 1) {
                    const countTxt = scene.add.text(sx + 26, sy + 26, item.count.toString(), {
                        fontSize: '13px', fill: '#f8fafc', fontStyle: 'bold',
                        stroke: '#000000', strokeThickness: 3
                    }).setOrigin(1, 1).setScrollFactor(0).setDepth(3504);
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
        const inspBox = scene.add.rectangle(rightCx, inspY, 446, 160, 0x1e293b, 0.95)
            .setStrokeStyle(1, 0x334155).setScrollFactor(0).setDepth(3501);
        this.modalElements.push(inspBox);

        const selectedItem = this.selectedSlotIndex !== null ? slots[this.selectedSlotIndex] : null;
        if (!selectedItem) {
            const hint = scene.add.text(rightCx, inspY, 'Ketuk salah satu slot di tas\nuntuk melihat detail dan aksi item.', {
                fontSize: '15px', fill: '#64748b', align: 'center', lineSpacing: 8, fontFamily: 'system-ui, sans-serif'
            }).setOrigin(0.5).setScrollFactor(0).setDepth(3502);
            this.modalElements.push(hint);
        } else {
            const tierData = TierCatalog.getTier(selectedItem.quality || 1);
            const desc = ItemCatalog.getDescription(selectedItem.id);

            const nameTxt = scene.add.text(rightCx - 208, inspY - 54, `${selectedItem.name} (x${selectedItem.count})`, {
                fontSize: '18px', fontStyle: 'bold', fill: '#f8fafc', fontFamily: 'system-ui, sans-serif'
            }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(3502);

            const tierTxt = scene.add.text(rightCx + 208, inspY - 54, tierData.name, {
                fontSize: '14px', fontStyle: 'bold', fill: tierData.hex, fontFamily: 'system-ui, sans-serif'
            }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(3502);

            const descTxt = scene.add.text(rightCx - 208, inspY - 18, desc, {
                fontSize: '13px', fill: '#cbd5e1', wordWrap: { width: 416 }, lineSpacing: 4, fontFamily: 'system-ui, sans-serif'
            }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(3502);
            this.modalElements.push(nameTxt, tierTxt, descTxt);

            const isUsable = ItemCatalog.isConsumable(selectedItem.id);
            const isEquipable = ItemCatalog.isEquipable(selectedItem.id);
            const btnY = inspY + 44;

            if (isUsable || isEquipable) {
                this.createActionBtn(rightCx - 140, btnY, 128, 34, 0x10b981, isUsable ? 'GUNAKAN' : 'PASANG', () => {
                    this.handleItemAction(selectedItem);
                });
                this.createActionBtn(rightCx, btnY, 128, 34, 0xf59e0b, 'BUANG 1', () => {
                    this.handleDropItem(selectedItem, 1);
                });
                this.createActionBtn(rightCx + 140, btnY, 128, 34, 0xef4444, 'SEMUA', () => {
                    this.handleDropItem(selectedItem, selectedItem.count);
                });
            } else {
                this.createActionBtn(rightCx - 75, btnY, 138, 34, 0xf59e0b, 'BUANG 1', () => {
                    this.handleDropItem(selectedItem, 1);
                });
                this.createActionBtn(rightCx + 75, btnY, 138, 34, 0xef4444, 'BUANG SEMUA', () => {
                    this.handleDropItem(selectedItem, selectedItem.count);
                });
            }
        }

        this.scene.joystick?.setEnabled(false);
    }

    createActionBtn(x, y, w, h, color, label, onClick) {
        const btn = this.scene.add.rectangle(x, y, w, h, color)
            .setStrokeStyle(1, 0xffffff, 0.2)
            .setScrollFactor(0).setDepth(3502).setInteractive({ useHandCursor: true });
        const txt = this.scene.add.text(x, y, label, {
            fontSize: '13px', fontStyle: 'bold', fill: '#ffffff', fontFamily: 'system-ui, sans-serif'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(3503);

        btn.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            onClick();
        });
        btn.on('pointerover', () => btn.setFillStyle(Phaser.Display.Color.ValueToColor(color).brighten(20).color));
        btn.on('pointerout', () => btn.setFillStyle(color));
        this.modalElements.push(btn, txt);
    }

    handleItemAction(item) {
        const slotIdx = this.selectedSlotIndex;
        if (slotIdx === null) return;

        const itemDef = ItemCatalog.getItem(item.id);

        if (itemDef?.consumable) {
            if (itemDef.consumable.requireDamaged && this.player.hp >= this.player.maxHp) {
                this.scene.showFloatingText(this.player.x, this.player.y - 25, 'HP Penuh!', '#f39c12');
                return;
            }
            if ((!itemDef.consumable.heal || itemDef.consumable.hunger) &&
                this.player.hunger >= this.player.maxHunger &&
                (!itemDef.consumable.heal || this.player.hp >= this.player.maxHp)) {
                this.scene.showFloatingText(this.player.x, this.player.y - 25, 'Sudah Kenyang!', '#f39c12');
                return;
            }

            if (this.inventory.removeFromSlot(slotIdx, 1)) {
                if (itemDef.consumable.hunger) this.player.eat(itemDef.consumable.hunger);
                if (itemDef.consumable.heal) this.player.heal(itemDef.consumable.heal);
                this.scene.healthBar?.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
            }
        } else if (itemDef?.equipSlot === 'weapon') {
            const currentId = this.player.getEquippedId ? this.player.getEquippedId() : null;
            const curQ = this.player.equippedWeaponQuality || 1;
            const newQuality = item.quality || 1;

            if (currentId === item.id && curQ === newQuality) {
                this.scene.showFloatingText(this.player.x, this.player.y - 25, 'Sudah terpasang!', '#f39c12');
                return;
            }
            if (this.inventory.removeFromSlot(slotIdx, 1)) {
                if (currentId !== null) {
                    const oldName = ItemCatalog.getName(currentId);
                    this.inventory.addItem(currentId, oldName, 1, curQ);
                }
                this.player.equippedWeaponQuality = newQuality;
                this.player.equip(item.id);
                if (this.player.refreshGear) {
                    this.player.refreshGear();
                }
                if (this.scene.healthBar) {
                    this.scene.healthBar.setGearInfo(this.player.harvestPower, this.player.attackDamage);
                }
                if (this.scene.hud && typeof this.scene.hud.render === 'function') this.scene.hud.render();
                if (item.id === 'torch') {
                    this.scene.showFloatingText?.(this.player.x, this.player.y - 25, '+ Pasang Obor', '#2ecc71');
                }
            }
        } else if (itemDef?.equipSlot === 'armor') {
            const curArmQ = this.player.equippedArmorQuality || 1;
            const newQuality = item.quality || 1;

            if (this.player.equippedArmor === item.id && curArmQ === newQuality) {
                this.scene.showFloatingText(this.player.x, this.player.y - 25, 'Sudah terpasang!', '#f39c12');
                return;
            }
            if (this.inventory.removeFromSlot(slotIdx, 1)) {
                if (this.player.equippedArmor) {
                    this.inventory.addItem(this.player.equippedArmor, ItemCatalog.getName(this.player.equippedArmor), 1, curArmQ);
                }
                this.player.equippedArmorQuality = newQuality;
                this.player.equip(item.id);
            }
        } else if (itemDef?.equipSlot === 'backpack') {
            const curBpQ = this.player.equippedBackpackQuality || 1;
            const newQuality = item.quality || 1;

            if (this.player.equippedBackpack === item.id && curBpQ === newQuality) {
                this.scene.showFloatingText(this.player.x, this.player.y - 25, 'Sudah terpasang!', '#f39c12');
                return;
            }
            if (this.inventory.removeFromSlot(slotIdx, 1)) {
                if (this.player.equippedBackpack) {
                    this.inventory.addItem(this.player.equippedBackpack, ItemCatalog.getName(this.player.equippedBackpack), 1, curBpQ);
                }
                this.player.equippedBackpackQuality = newQuality;
                this.player.equip(item.id);
                this.scene.saveGame?.();
                this.scene.showFloatingText?.(this.player.x, this.player.y - 25, '+30 Slot Tas (Kantong 3 Terbuka!)', '#2ecc71');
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

        if (this.bagButton) this.bagButton.setVisible(true);
        if (this.bagButtonText) this.bagButtonText.setVisible(true);
        if (this.scene.craftingUI?.toggleButton) this.scene.craftingUI.toggleButton.setVisible(true);
        if (this.scene.craftingUI?.toggleButtonText) this.scene.craftingUI.toggleButtonText.setVisible(true);

        this.scene.joystick?.setEnabled(true);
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
