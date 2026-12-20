import { IslandSystem } from '../systems/IslandSystem.js';

export class IslandTravelUI {
    constructor(scene) {
        this.scene = scene;
        this.isOpen = false;
        this.modalElements = [];
    }

    openModal() {
        if (this.scene.craftingUI && this.scene.craftingUI.isOpen) {
            this.scene.craftingUI.closeModal();
        }
        if (this.scene.inventoryModal && this.scene.inventoryModal.isOpen) {
            this.scene.inventoryModal.closeModal();
        }
        if (this.scene.stashModal?.isOpen) this.scene.stashModal.closeModal();
        if (this.scene.constructionModal?.isOpen) this.scene.constructionModal.closeModal();
        this.closeModal();
        this.isOpen = true;

        const scene = this.scene;
        scene.inventoryModal?.bagButton?.setVisible(false);
        scene.inventoryModal?.bagButtonText?.setVisible(false);
        scene.craftingUI?.toggleButton?.setVisible(false);
        scene.craftingUI?.toggleButtonText?.setVisible(false);
        const { width, height } = scene.scale;
        const cx = width / 2;
        const cy = height / 2;
        const w = Math.min(720, width * 0.92);
        const h = Math.min(430, height * 0.88);

        const blocker = scene.add.rectangle(cx, cy, width, height, 0x000000, 0.65)
            .setScrollFactor(0).setDepth(1999).setInteractive();
        blocker.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });

        const card = scene.add.rectangle(cx, cy, w, h, 0x11161f, 0.98)
            .setStrokeStyle(2.5, 0x3498db).setScrollFactor(0).setDepth(2000).setInteractive();
        card.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });

        const headerBg = scene.add.rectangle(cx, cy - h / 2 + 24, w - 4, 44, 0x18202c, 1)
            .setScrollFactor(0).setDepth(2001);
        const title = scene.add.text(cx - w / 2 + 20, cy - h / 2 + 24, '⛵ DERMAGA — PILIH PULAU TUJUAN', {
            fontSize: '18px', fontFamily: 'Arial', fontStyle: 'bold', fill: '#3498db'
        }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2002);

        const closeBtn = scene.add.rectangle(cx + w / 2 - 26, cy - h / 2 + 24, 36, 32, 0xc0392b, 0.9)
            .setScrollFactor(0).setDepth(2002).setInteractive({ useHandCursor: true });
        const closeTxt = scene.add.text(cx + w / 2 - 26, cy - h / 2 + 24, '✕', {
            fontSize: '20px', fontStyle: 'bold', fill: '#ffffff'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(2003);
        closeBtn.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            this.closeModal();
        });
        this.modalElements.push(blocker, card, headerBg, title, closeBtn, closeTxt);

        const islands = IslandSystem.getAllIslands();
        const startY = cy - 92;

        islands.forEach((isl, i) => {
            const ry = startY + i * 112;
            const isCurrent = isl.id === scene.currentIslandId;
            const borderClr = isCurrent ? 0x2ecc71 : (isl.dangerLevel === 3 ? 0xe74c3c : 0x3b4d63);

            const rowBg = scene.add.rectangle(cx, ry, w - 40, 96, 0x161d29, 0.96)
                .setStrokeStyle(2, borderClr).setScrollFactor(0).setDepth(2001);
            this.modalElements.push(rowBg);

            const nameTxt = scene.add.text(cx - w / 2 + 38, ry - 26, `${isl.name}  (Bahaya Lv.${isl.dangerLevel})`, {
                fontSize: '17px', fontStyle: 'bold', fill: isl.dangerLevel === 3 ? '#e74c3c' : '#ffffff'
            }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2002);

            const metaTxt = scene.add.text(cx - w / 2 + 38, ry + 2, `Musim: ${isl.season}   |   Material: ${isl.qualityLabel}`, {
                fontSize: '14px', fontStyle: 'bold', fill: '#f1c40f'
            }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2002);

            const descTxt = scene.add.text(cx - w / 2 + 38, ry + 26, isl.desc, {
                fontSize: '13px', fill: '#b0bec5'
            }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(2002);

            this.modalElements.push(nameTxt, metaTxt, descTxt);

            const btnX = cx + w / 2 - 102;
            const btn = scene.add.rectangle(btnX, ry, 140, 44, isCurrent ? 0x2c3e50 : 0x2980b9)
                .setStrokeStyle(1, 0xffffff, 0.35)
                .setScrollFactor(0).setDepth(2002);
            const btnTxt = scene.add.text(btnX, ry, isCurrent ? 'LOKASI INI' : 'BERLAYAR', {
                fontSize: '14px', fontStyle: 'bold', fill: isCurrent ? '#95a5a6' : '#ffffff'
            }).setOrigin(0.5).setScrollFactor(0).setDepth(2003);

            if (!isCurrent) {
                btn.setInteractive({ useHandCursor: true });
                btn.on('pointerdown', (p, lx, ly, e) => {
                    if (e) e.stopPropagation();
                    this.closeModal();
                    scene.travelToIsland(isl.id);
                });
            }
            this.modalElements.push(btn, btnTxt);
        });

        if (scene.joystick) {
            scene.joystick.setEnabled(false);
        }
    }

    closeModal() {
        this.isOpen = false;
        this.modalElements.forEach(el => el && el.destroy());
        this.modalElements = [];

        this.scene.inventoryModal?.bagButton?.setVisible(true);
        this.scene.inventoryModal?.bagButtonText?.setVisible(true);
        this.scene.craftingUI?.toggleButton?.setVisible(true);
        this.scene.craftingUI?.toggleButtonText?.setVisible(true);

        if (this.scene.joystick) {
            this.scene.joystick.setEnabled(true);
        }
    }

    destroy() {
        this.closeModal();
    }
}

export default IslandTravelUI;
