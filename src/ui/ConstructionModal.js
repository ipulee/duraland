import { ItemCatalog } from '../data/ItemCatalog.js';

export class ConstructionModal {
    constructor(scene) {
        this.scene = scene;
        this.site = null;
        this.elements = [];
        this.messageText = null;
        this.isOpen = false;
    }

    addElement(element, depth) {
        element.setScrollFactor(0).setDepth(depth);
        this.elements.push(element);
        return element;
    }

    closeOtherModals() {
        const keys = ['craftingUI', 'inventoryModal', 'stashModal', 'islandTravelUI'];
        for (const key of keys) {
            const ui = this.scene[key];
            if (ui && typeof ui.closeModal === 'function') ui.closeModal();
        }
    }

    setHudVisible(visible) {
        this.scene.inventoryModal?.bagButton?.setVisible(visible);
        this.scene.inventoryModal?.bagButtonText?.setVisible(visible);
        this.scene.craftingUI?.toggleButton?.setVisible(visible);
        this.scene.craftingUI?.toggleButtonText?.setVisible(visible);
    }

    getInventoryCount(itemId) {
        return this.scene.inventory.slots.reduce((total, slot) => {
            return total + (slot && slot.id === itemId ? slot.count : 0);
        }, 0);
    }

    showMessage(message, color) {
        if (this.messageText) this.messageText.setText(message).setColor(color);
    }

    createButton(x, y, width, height, label, color, onClick, disabled = false) {
        const scene = this.scene;
        const button = this.addElement(
            scene.add.rectangle(x, y, width, height, color),
            3504
        );
        const text = this.addElement(
            scene.add.text(x, y, label, {
                fontSize: '13px',
                fontStyle: 'bold',
                fill: '#ffffff',
            }).setOrigin(0.5),
            3504
        );

        button.setAlpha(disabled ? 0.35 : 1);
        text.setAlpha(disabled ? 0.5 : 1);
        button.setInteractive({ useHandCursor: !disabled });
        button.on('pointerdown', (_pointer, _localX, _localY, event) => {
            if (event) event.stopPropagation();
            if (!disabled) onClick();
        });

        return button;
    }

    openModal(site) {
        this.closeModal();
        const scene = this.scene;
        this.closeOtherModals();
        this.setHudVisible(false);
        scene.joystick?.setEnabled(false);

        this.site = site;
        this.isOpen = true;
        this.elements = [];

        const w = 540;
        const h = 420;
        const cx = scene.scale.width / 2;
        const cy = scene.scale.height / 2;
        const left = cx - w / 2;
        const top = cy - h / 2;
        const stopPropagation = (_pointer, _localX, _localY, event) => {
            if (event) event.stopPropagation();
        };

        // Find nearby chests (radius 220px)
        const nearbyChests = scene.stashSystem ? scene.stashSystem.findNearbyChests(site.x, site.y, 220) : [];

        const blocker = this.addElement(
            scene.add.rectangle(0, 0, scene.scale.width, scene.scale.height, 0x000000, 0.75)
                .setOrigin(0),
            3500
        );
        blocker.setInteractive();
        blocker.on('pointerdown', stopPropagation);

        const card = this.addElement(
            scene.add.rectangle(cx, cy, w, h, 0x0f172a)
                .setStrokeStyle(2, 0x38bdf8),
            3501
        );
        card.setInteractive();
        card.on('pointerdown', stopPropagation);

        this.addElement(scene.add.text(
            left + 22,
            top + 28,
            '📐 KONSTRUKSI: ' + site.recipe.name.toUpperCase(),
            { fontSize: '17px', fontStyle: 'bold', fill: '#38bdf8' }
        ).setOrigin(0, 0.5), 3503);

        this.createButton(
            left + w - 30, top + 28, 36, 32, '✕', 0x334155,
            () => this.closeModal()
        );

        const { deposited, required } = site.getTotals();
        this.addElement(scene.add.text(
            left + 24,
            top + 64,
            'Total Bahan Terkumpul: ' + deposited + ' / ' + required,
            { fontSize: '14px', fill: '#cbd5e1' }
        ).setOrigin(0, 0.5), 3503);

        site.recipe.cost.forEach((c, index) => {
            const rowY = top + 110 + index * 62;
            const itemDeposited = site.progress[c.id] || 0;
            const inBag = this.getInventoryCount(c.id);
            const inChests = scene.stashSystem ? scene.stashSystem.getChestsItemCount(nearbyChests, c.id) : 0;

            this.addElement(
                scene.add.rectangle(cx, rowY, w - 40, 54, 0x1e293b)
                    .setStrokeStyle(1, 0x334155),
                3502
            );

            const icon = this.addElement(
                scene.add.image(left + 42, rowY, ItemCatalog.getIconKey(c.id)),
                3503
            );
            icon.setDisplaySize(30, 30);

            this.addElement(scene.add.text(
                left + 66, rowY - 17, ItemCatalog.getName(c.id),
                { fontSize: '14px', fontStyle: 'bold', fill: '#f1f5f9' }
            ), 3503);
            this.addElement(scene.add.text(
                left + 245, rowY - 17, itemDeposited + ' / ' + c.count,
                { fontSize: '14px', fontStyle: 'bold', fill: '#38bdf8' }
            ), 3503);

            // Format stock label with chest indicator
            const stockLabel = inChests > 0
                ? 'Di tas: ' + inBag + ' (+' + inChests + ' di Peti)'
                : 'Di tas: ' + inBag;
            const stockColor = inChests > 0 ? '#38bdf8' : '#94a3b8';
            this.addElement(scene.add.text(
                left + 66, rowY + 6, stockLabel,
                { fontSize: '12px', fill: stockColor }
            ), 3503);

            // ISI button active if itemDeposited < c.count && (inBag > 0 || inChests > 0)
            const canFill = itemDeposited < c.count && (inBag > 0 || inChests > 0);
            this.createButton(
                left + w - 62, rowY, 82, 34, 'ISI', 0x0284c7,
                () => this.depositAndCheck(c.id),
                !canFill
            );
        });

        this.messageText = this.addElement(scene.add.text(
            cx, top + h - 86, '',
            { fontSize: '14px', fontStyle: 'bold', fill: '#f59e0b' }
        ).setOrigin(0.5), 3504);

        this.createButton(
            cx - 120, top + h - 40, 220, 42,
            'MASUKKAN SEMUA', 0x10b981,
            () => this.depositAndCheck(null)
        );
        this.createButton(
            cx + 120, top + h - 40, 200, 42,
            'BATAL BLUEPRINT', 0xef4444,
            () => {
                const res = site.refundToInventory(scene.inventory);
                if (!res.ok) {
                    this.showMessage('Tas Penuh!', '#ef4444');
                    return;
                }
                const { x, y } = site;
                this.closeModal();
                site.destroy();
                scene.saveGame?.();
                scene.showFloatingText?.(
                    x, y - 35, 'Blueprint Dibatalkan', '#f59e0b'
                );
            }
        );
    }

    depositAndCheck(targetItemId) {
        const site = this.site;
        if (!site) return;

        const scene = this.scene;
        // Get nearby chests around the building site
        const nearbyChests = scene.stashSystem ? scene.stashSystem.findNearbyChests(site.x, site.y, 220) : [];
        const added = site.depositFromInventory(scene.inventory, targetItemId, nearbyChests);
        if (added === 0) {
            this.showMessage('Bahan tidak tersedia!', '#f59e0b');
            return;
        }

        if (site.isComplete()) {
            const { structureId, x, y, recipe } = site;
            this.closeModal();
            site.destroy();
            scene.placeStructureAt?.(structureId, x, y);
            scene.showFloatingText?.(
                x, y - 35, '✨ ' + recipe.name + ' Selesai!', '#2ecc71'
            );
            return;
        }

        scene.saveGame?.();
        this.openModal(site);
    }

    closeModal() {
        for (const element of this.elements) {
            if (element && typeof element.destroy === 'function') element.destroy();
        }

        this.elements = [];
        this.site = null;
        this.messageText = null;
        this.isOpen = false;
        this.scene.joystick?.setEnabled(true);
        this.setHudVisible(true);
    }

    destroy() {
        this.closeModal();
    }
}

export default ConstructionModal;
