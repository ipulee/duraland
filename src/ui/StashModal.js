import { ItemCatalog } from '../data/ItemCatalog.js';

export class StashModal {
    constructor(scene) {
        this.scene = scene;
        this.isOpen = false;
        this.currentStash = null;
        this.modalElements = [];
        this.timerEvent = null;
        this.timerText = null;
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

        this.closeModal();
        this.isOpen = true;
        this.currentStash = stashContainer;

        const width = this.scene.scale.width;
        const height = this.scene.scale.height;

        const blocker = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6)
            .setInteractive()
            .setDepth(3100)
            .setScrollFactor(0);
        blocker.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });
        this.modalElements.push(blocker);

        const cardW = Math.min(760, width * 0.94);
        const cardH = Math.min(450, height * 0.90);
        const cardX = (width - cardW) / 2;
        const cardY = (height - cardH) / 2;

        const bg = this.scene.add.rectangle(cardX + cardW / 2, cardY + cardH / 2, cardW, cardH, 0x1e272c, 0.95)
            .setStrokeStyle(2, 0x485460)
            .setInteractive()
            .setDepth(3101)
            .setScrollFactor(0);
        bg.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });
        this.modalElements.push(bg);

        const titleText = stashContainer.stashType === 'chest' ? 'PETI SIMPANAN' : 'KARUNG JATUH';
        const title = this.scene.add.text(cardX + 24, cardY + 20, titleText, {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#f5f6fa'
        }).setDepth(3102).setScrollFactor(0);
        this.modalElements.push(title);

        if (stashContainer.stashType === 'drop_bag') {
            this.timerText = this.scene.add.text(cardX + 220, cardY + 22, '', {
                fontFamily: 'monospace',
                fontSize: '14px',
                color: '#f1c40f'
            }).setDepth(3102).setScrollFactor(0);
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

        const closeBtn = this.scene.add.text(cardX + cardW - 24, cardY + 20, '✕', {
            fontFamily: 'monospace',
            fontSize: '20px',
            color: '#f5f6fa'
        }).setInteractive({ useHandCursor: true }).setDepth(3102).setScrollFactor(0);
        closeBtn.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); this.closeModal(); });
        this.modalElements.push(closeBtn);

        const renderSlotGrid = (inventory, startX, startY, onSlotTap, titleLabel) => {
            const label = this.scene.add.text(startX, startY - 24, titleLabel, {
                fontFamily: 'monospace',
                fontSize: '14px',
                color: '#dcdde1'
            }).setDepth(3102).setScrollFactor(0);
            this.modalElements.push(label);

            const cols = 5;
            const slotSize = 58;
            const gap = 8;

            for (let i = 0; i < inventory.slots.length; i++) {
                const r = Math.floor(i / cols);
                const c = i % cols;
                const sx = startX + c * (slotSize + gap);
                const sy = startY + r * (slotSize + gap);

                const slotBg = this.scene.add.rectangle(sx + slotSize / 2, sy + slotSize / 2, slotSize, slotSize, 0x2f3640, 1)
                    .setStrokeStyle(1, 0x718093)
                    .setInteractive({ useHandCursor: true })
                    .setDepth(3102)
                    .setScrollFactor(0);
                slotBg.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });
                this.modalElements.push(slotBg);

                const slot = inventory.slots[i];
                if (slot) {
                    const iconKey = ItemCatalog.getIconKey(slot.id);
                    if (this.scene.textures.exists(iconKey)) {
                        const icon = this.scene.add.image(sx + slotSize / 2, sy + slotSize / 2, iconKey)
                            .setDisplaySize(slotSize * 0.65, slotSize * 0.65)
                            .setDepth(3103)
                            .setScrollFactor(0);
                        this.modalElements.push(icon);
                    }

                    if (slot.quality && slot.quality > 1) {
                        const qBadge = this.scene.add.text(sx + 4, sy + 4, `Q${slot.quality}`, {
                            fontFamily: 'monospace',
                            fontSize: '10px',
                            color: '#f1c40f'
                        }).setDepth(3104).setScrollFactor(0);
                        this.modalElements.push(qBadge);
                    }

                    if (slot.count > 1) {
                        const countText = this.scene.add.text(sx + slotSize - 6, sy + slotSize - 6, `${slot.count}`, {
                            fontFamily: 'monospace',
                            fontSize: '11px',
                            fontStyle: 'bold',
                            color: '#ffffff'
                        }).setOrigin(1, 1).setDepth(3104).setScrollFactor(0);
                        this.modalElements.push(countText);
                    }
                }

                const indexCopy = i;
                slotBg.on('pointerdown', () => onSlotTap(indexCopy));
            }
        };

        const gridW = 5 * 58 + 4 * 8;
        const leftX = cardX + 32;
        const rightX = cardX + cardW - gridW - 32;
        const gridY = cardY + 90;

        renderSlotGrid(
            stashContainer.storage,
            leftX,
            gridY,
            (idx) => {
                const res = this.scene.stashSystem.transferSlot(stashContainer.storage, idx, this.scene.inventory);
                if (res && res.moved > 0) {
                    if (stashContainer.destroyIfEmpty()) {
                        this.closeModal();
                    } else {
                        this.openModal(stashContainer);
                    }
                } else {
                    this.showNotification('Tas Penuh!');
                }
            },
            stashContainer.stashType === 'chest' ? 'Isi Peti' : 'Isi Karung'
        );

        const takeAllBtn = this.scene.add.rectangle(leftX + gridW / 2, gridY + 2 * 66 + 10, gridW, 36, 0x27ae60, 1)
            .setInteractive({ useHandCursor: true })
            .setDepth(3102)
            .setScrollFactor(0);
        takeAllBtn.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });
        this.modalElements.push(takeAllBtn);

        const takeAllText = this.scene.add.text(leftX + gridW / 2, gridY + 2 * 66 + 10, 'AMBIL SEMUA', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5).setDepth(3103).setScrollFactor(0);
        this.modalElements.push(takeAllText);

        takeAllBtn.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            const moved = this.scene.stashSystem.transferAll(stashContainer.storage, this.scene.inventory);
            if (moved > 0) {
                if (stashContainer.destroyIfEmpty()) {
                    this.closeModal();
                } else {
                    this.openModal(stashContainer);
                }
            } else {
                this.showNotification('Tas Penuh!');
            }
        });

        renderSlotGrid(
            this.scene.inventory,
            rightX,
            gridY,
            (idx) => {
                const res = this.scene.stashSystem.transferSlot(this.scene.inventory, idx, stashContainer.storage);
                if (res && res.moved > 0) {
                    if (stashContainer.stashType === 'drop_bag') {
                        stashContainer.resetExpiry(60000);
                    }
                    this.openModal(stashContainer);
                } else {
                    const bagName = stashContainer.stashType === 'chest' ? 'Peti Penuh!' : 'Karung Penuh!';
                    this.showNotification(bagName);
                }
            },
            'Inventaris Anda'
        );

        if (this.scene.joystick) {
            this.scene.joystick.setEnabled(false);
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
            fontFamily: 'monospace',
            fontSize: '14px',
            backgroundColor: '#000000',
            color: '#ff4757',
            padding: { x: 10, y: 6 }
        }).setOrigin(0.5).setDepth(3200).setScrollFactor(0);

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
    }

    destroy() {
        this.closeModal();
    }
}

export default StashModal;
