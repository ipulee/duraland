import { ItemCatalog } from '../data/ItemCatalog.js';
import { TierCatalog } from '../data/TierCatalog.js';

export class StashModal {
    constructor(scene) {
        this.scene = scene;
        this.isOpen = false;
        this.currentStash = null;
        this.modalElements = [];
        this.timerEvent = null;
        this.timerText = null;
        this.invPage = 0;
    }

    openModal(stashContainer) {
        if (this.scene.craftingUI && this.scene.craftingUI.isOpen) {
            this.scene.craftingUI.closeModal();
        }
        if (this.scene.inventoryModal && this.scene.inventoryModal.isOpen) {
            this.scene.inventoryModal.closeModal();
        }
        if (this.scene.islandTravelUI && this.scene.islandTravelUI.isOpen) {
            this.scene.islandTravelUI.closeModal();
        }

        // Refresh stash yang sama mempertahankan halaman; stash baru selalu mulai dari halaman 0.
        const nextInvPage = this.isOpen && this.currentStash === stashContainer ? this.invPage : 0;
        this.closeModal();
        this.invPage = nextInvPage;
        this.isOpen = true;
        this.currentStash = stashContainer;

        const width = this.scene.scale.width;
        const height = this.scene.scale.height;

        const blocker = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6)
            .setInteractive()
            .setDepth(3500)
            .setScrollFactor(0);
        blocker.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });
        this.modalElements.push(blocker);

        const cardW = Math.min(760, width * 0.94);
        const cardH = Math.min(450, height * 0.90);
        const cardX = (width - cardW) / 2;
        const cardY = (height - cardH) / 2;

        const bg = this.scene.add.rectangle(cardX + cardW / 2, cardY + cardH / 2, cardW, cardH, 0x0f172a, 0.95)
            .setStrokeStyle(2, 0x334155)
            .setInteractive()
            .setDepth(3501)
            .setScrollFactor(0);
        bg.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });
        this.modalElements.push(bg);

        const titleText = stashContainer.stashType === 'chest' ? 'PETI SIMPANAN' : 'KARUNG JATUH';
        const title = this.scene.add.text(cardX + 24, cardY + 20, titleText, {
            fontFamily: 'system-ui, sans-serif',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#f5f6fa'
        }).setDepth(3502).setScrollFactor(0);
        this.modalElements.push(title);

        const totalPages = Math.max(2, Math.ceil(this.scene.inventory.maxSlots / 10));
        if (this.invPage >= totalPages) this.invPage = 0;

        if (stashContainer.stashType === 'drop_bag') {
            this.timerText = this.scene.add.text(cardX + 220, cardY + 22, '', {
                fontFamily: 'system-ui, sans-serif',
                fontSize: '14px',
                color: '#f1c40f'
            }).setDepth(3502).setScrollFactor(0);
            this.modalElements.push(this.timerText);
            this.updateTimerText();

            this.timerEvent = this.scene.time.addEvent({
                delay: 500,
                loop: true,
                callback: () => {
                    this.updateTimerText();
                    if (!stashContainer.active || stashContainer.getRemainingSeconds() <= 0) {
                        this.closeModal();
                    }
                }
            });
        }

        const createButton = (x, y, w, h, label, color, onTap, fontSize = '13px') => {
            const button = this.scene.add.rectangle(x, y, w, h, color, 1)
                .setScrollFactor(0)
                .setDepth(3502)
                .setInteractive({ useHandCursor: true });
            const text = this.scene.add.text(x, y, label, {
                fontFamily: 'system-ui, sans-serif',
                fontSize,
                fontStyle: 'bold',
                color: '#ffffff'
            }).setOrigin(0.5).setScrollFactor(0).setDepth(3503);
            button.on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                onTap();
            });
            this.modalElements.push(button, text);
        };

        createButton(cardX + cardW - 26, cardY + 24, 36, 32, '✕', 0xc0392b, () => this.closeModal(), '20px');

        if (stashContainer.stashType === 'chest') {
            createButton(cardX + cardW - 190, cardY + 24, 76, 28, 'PINDAH', 0x0284c7, () => {
                const target = stashContainer;
                this.closeModal();
                this.scene.moveStructure?.(target, 'chest');
            }, '12px');
            createButton(cardX + cardW - 102, cardY + 24, 86, 28, 'BONGKAR', 0xd97706, () => {
                if (!stashContainer.isEmpty()) {
                    this.showNotification('Kosongkan peti dulu!');
                    return;
                }
                const inventory = this.scene.inventory;
                const canFit = this.scene.stashSystem.getAvailableCapacity(inventory, 'stone', 1) >= 1
                    && this.scene.stashSystem.getAvailableCapacity(inventory, 'log', 1) >= 1;
                if (!canFit) {
                    this.showNotification('Tas Penuh!');
                    return;
                }
                inventory.addItem('stone', ItemCatalog.getName('stone'), 1, 1);
                inventory.addItem('log', ItemCatalog.getName('log'), 1, 1);
                this.closeModal();
                stashContainer.destroy();
                this.scene.saveGame?.();
            }, '12px');
        }

        const renderSlotGrid = (inventory, startX, startY, onSlotTap, titleLabel, startIdx = 0) => {
            if (titleLabel) {
                const label = this.scene.add.text(startX, startY - 24, titleLabel, {
                    fontFamily: 'system-ui, sans-serif',
                    fontSize: '14px',
                    color: '#dcdde1'
                }).setDepth(3502).setScrollFactor(0);
                this.modalElements.push(label);
            }

            const cols = 5;
            const slotSize = 58;
            const gap = 8;

            for (let i = 0; i < 10; i++) {
                const realIdx = startIdx + i;
                if (realIdx >= inventory.slots.length) break;
                const r = Math.floor(i / cols);
                const c = i % cols;
                const sx = startX + c * (slotSize + gap);
                const sy = startY + r * (slotSize + gap);

                const slotBg = this.scene.add.rectangle(sx + slotSize / 2, sy + slotSize / 2, slotSize, slotSize, 0x1e293b, 1)
                    .setStrokeStyle(1, 0x334155)
                    .setInteractive({ useHandCursor: true })
                    .setDepth(3502)
                    .setScrollFactor(0);
                this.modalElements.push(slotBg);

                const slot = inventory.slots[realIdx];
                if (slot) {
                    slotBg.setStrokeStyle(2, TierCatalog.getColor(slot.quality || 1));
                    const iconKey = ItemCatalog.getIconKey(slot.id);
                    if (this.scene.textures.exists(iconKey)) {
                        const icon = this.scene.add.image(sx + slotSize / 2, sy + slotSize / 2, iconKey)
                            .setDisplaySize(slotSize * 0.65, slotSize * 0.65)
                            .setDepth(3503)
                            .setScrollFactor(0);
                        this.modalElements.push(icon);
                    }

                    if (slot.count > 1) {
                        const countText = this.scene.add.text(sx + slotSize - 6, sy + slotSize - 6, `${slot.count}`, {
                            fontFamily: 'system-ui, sans-serif',
                            fontSize: '11px',
                            fontStyle: 'bold',
                            color: '#ffffff'
                        }).setOrigin(1, 1).setDepth(3504).setScrollFactor(0);
                        this.modalElements.push(countText);
                    }
                }

                slotBg.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); onSlotTap(realIdx); });
            }
        };

        const gridW = 5 * 58 + 4 * 8;
        const leftX = cardX + 32;
        const rightX = cardX + cardW - gridW - 32;
        const gridY = cardY + 95;
        const saveChest = () => {
            if (stashContainer.stashType === 'chest') this.scene.saveGame?.();
        };
        const refreshAfterTransfer = () => {
            if (stashContainer.destroyIfEmpty()) {
                this.closeModal();
            } else {
                this.openModal(stashContainer);
            }
        };

        renderSlotGrid(
            stashContainer.storage,
            leftX,
            gridY,
            (idx) => {
                const res = this.scene.stashSystem.transferSlot(stashContainer.storage, idx, this.scene.inventory);
                if (res && res.moved > 0) {
                    saveChest();
                    refreshAfterTransfer();
                } else {
                    this.showNotification('Tas Penuh!');
                }
            },
            stashContainer.stashType === 'chest' ? 'Isi Peti' : 'Isi Karung'
        );

        const takeAll = () => {
            const moved = this.scene.stashSystem.transferAll(stashContainer.storage, this.scene.inventory);
            if (moved > 0) {
                saveChest();
                refreshAfterTransfer();
            } else {
                this.showNotification('Tas Penuh!');
            }
        };
        const buttonY = gridY + 2 * 66 + 24;

        if (stashContainer.stashType === 'drop_bag') {
            createButton(leftX + gridW / 2, buttonY, gridW, 36, 'AMBIL SEMUA', 0x10b981, takeAll);
        } else if (stashContainer.stashType === 'chest') {
            createButton(leftX + 78, buttonY, 156, 36, 'AMBIL SEMUA', 0x10b981, takeAll);
            createButton(leftX + 244, buttonY, 156, 36, 'SIMPAN CEPAT', 0x0284c7, () => {
                const moved = this.scene.stashSystem.quickStack(this.scene.inventory, stashContainer.storage);
                if (moved > 0) {
                    this.scene.saveGame?.();
                    this.openModal(stashContainer);
                    this.scene.showFloatingText?.(this.scene.player.x, this.scene.player.y - 25, '+' + moved + ' Disimpan', '#38bdf8');
                } else if (moved === 0) {
                    this.showNotification('Tidak ada item sejenis / penuh!');
                }
            });
        }

        const startIdx = this.invPage * 10;
        const tabY = cardY + 66;
        const btnW = totalPages === 3 ? 102 : 148;
        const gap = 8;
        const totalTabsWidth = totalPages * btnW + (totalPages - 1) * gap;
        const startTabX = rightX + gridW / 2 - totalTabsWidth / 2 + btnW / 2;

        for (let p = 0; p < totalPages; p++) {
            const tabX = startTabX + p * (btnW + gap);
            const isActive = this.invPage === p;
            const activeColor = isActive ? 0x0284c7 : 0x1e293b;
            const activeBorder = isActive ? 0x38bdf8 : 0x475569;
            createButton(tabX, tabY, btnW, 28, `KANTONG ${p + 1}`, activeColor, () => {
                this.invPage = p;
                this.openModal(stashContainer);
            }, '12px');
            // Override the button style for active/inactive
            const lastBtn = this.modalElements[this.modalElements.length - 2];
            const lastTxt = this.modalElements[this.modalElements.length - 1];
            if (lastBtn && lastBtn.setStrokeStyle) {
                lastBtn.setStrokeStyle(2, activeBorder);
            }
        }

        renderSlotGrid(
            this.scene.inventory,
            rightX,
            gridY,
            (realIdx) => {
                const res = this.scene.stashSystem.transferSlot(this.scene.inventory, realIdx, stashContainer.storage);
                if (res && res.moved > 0) {
                    if (stashContainer.stashType === 'drop_bag') {
                        stashContainer.resetExpiry(60000);
                    }
                    saveChest();
                    this.openModal(stashContainer);
                } else {
                    const bagName = stashContainer.stashType === 'chest' ? 'Peti Penuh!' : 'Karung Penuh!';
                    this.showNotification(bagName);
                }
            },
            null,
            startIdx
        );

        if (this.scene.joystick) {
            this.scene.joystick.setEnabled(false);
        }
        this.setTopRightHudVisible(false);
    }

    setTopRightHudVisible(visible) {
        const keys = ['bagButton', 'bagButtonText', 'toggleButton', 'toggleButtonText'];
        for (const key of keys) {
            const element = this.scene[key];
            if (element && typeof element.setVisible === 'function') {
                element.setVisible(visible);
            }
        }
    }

    updateTimerText() {
        if (!this.timerText || !this.currentStash || this.currentStash.stashType !== 'drop_bag') return;
        const rem = this.currentStash.getRemainingSeconds();
        if (rem === null) return;
        this.timerText.setText(`⏳ Hilang dalam: ${rem}d`);
        if (rem <= 10) {
            this.timerText.setColor('#e74c3c');
        } else {
            this.timerText.setColor('#f1c40f');
        }
    }

    showNotification(msg) {
        const width = this.scene.scale.width;
        const height = this.scene.scale.height;
        const notif = this.scene.add.text(width / 2, height - 120, msg, {
            fontFamily: 'system-ui, sans-serif',
            fontSize: '14px',
            backgroundColor: '#000000',
            color: '#ff4757',
            padding: { x: 10, y: 6 }
        }).setOrigin(0.5).setDepth(3504).setScrollFactor(0);

        this.scene.tweens.add({
            targets: notif,
            y: notif.y - 30,
            alpha: 0,
            duration: 1200,
            ease: 'Power1',
            onComplete: () => notif.destroy()
        });
    }

    closeModal() {
        this.isOpen = false;
        this.currentStash = null;
        this.invPage = 0;
        if (this.timerEvent) {
            this.timerEvent.remove();
            this.timerEvent = null;
        }
        this.timerText = null;
        this.modalElements.forEach(el => el && el.destroy());
        this.modalElements = [];

        if (this.scene && this.scene.joystick) {
            this.scene.joystick.setEnabled(true);
        }
        this.setTopRightHudVisible(true);
    }

    destroy() {
        this.closeModal();
    }
}

export default StashModal;
