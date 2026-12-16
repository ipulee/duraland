import { Inventory } from '../systems/Inventory.js';

export class StashContainer extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, stashType = 'drop_bag', options = {}) {
        if (!scene.textures.exists('drop_bag_25d')) {
            const gfx = scene.make.graphics({ x: 0, y: 0, add: false });
            const w = 36, h = 36;
            gfx.fillStyle(0x0a0a0a, 0.4);
            gfx.fillEllipse(w / 2, h - 4, 26, 7);
            gfx.fillStyle(0x8d5524, 1);
            gfx.fillRoundedRect(w / 2 - 12, h - 26, 24, 20, 6);
            gfx.fillStyle(0x6b3e17, 1);
            gfx.fillRect(w / 2 - 8, h - 20, 16, 3);
            gfx.fillStyle(0xf1c40f, 1);
            gfx.fillCircle(w / 2, h - 23, 3);
            gfx.generateTexture('drop_bag_25d', w, h);
            gfx.destroy();
        }

        if (!scene.textures.exists('chest_25d')) {
            const gfx = scene.make.graphics({ x: 0, y: 0, add: false });
            const w = 44, h = 40;
            gfx.fillStyle(0x0a0a0a, 0.4);
            gfx.fillEllipse(w / 2, h - 4, 32, 8);
            gfx.fillStyle(0x8e44ad, 1);
            gfx.fillRoundedRect(w / 2 - 18, h - 30, 36, 22, 4);
            gfx.fillStyle(0xd4ac0d, 1);
            gfx.fillRect(w / 2 - 4, h - 20, 8, 6);
            gfx.generateTexture('chest_25d', w, h);
            gfx.destroy();
        }

        const textureKey = stashType === 'chest' ? 'chest_25d' : 'drop_bag_25d';
        super(scene, x, y, textureKey);

        scene.add.existing(this);
        scene.physics.add.existing(this, true);

        this.setOrigin(0.5, 0.85);
        this.setDepth(10 + y * 0.1);
        this.body.setSize(28, 16);
        this.body.setOffset(4, 18);

        this.stashType = stashType;
        this.ttlMs = options.ttlMs || 60000;
        this.storage = new Inventory(options.maxSlots || 10);
        if (Array.isArray(options.slots)) {
            this.storage.loadSlots(options.slots);
        }
        this.expiresAt = null;
        this.expireTimer = null;

        this.setInteractive({ useHandCursor: true });
        this.on('pointerdown', (pointer, localX, localY, event) => {
            if (event) event.stopPropagation();
            if (pointer.x < 180 && pointer.y > this.scene.scale.height - 180) {
                return;
            }
            if (this.scene.onStashClicked) {
                this.scene.onStashClicked(this);
            }
        });

        if (this.stashType === 'drop_bag') {
            this.resetExpiry(this.ttlMs);
        }
    }

    resetExpiry(ttlMs = this.ttlMs) {
        if (this.stashType !== 'drop_bag') return;
        if (this.expireTimer) {
            this.expireTimer.remove();
            this.expireTimer = null;
        }
        this.expiresAt = this.scene.time.now + ttlMs;
        this.expireTimer = this.scene.time.delayedCall(ttlMs, () => this.expire());
    }

    getRemainingSeconds() {
        if (this.stashType !== 'drop_bag' || !this.expiresAt) return null;
        return Math.max(0, Math.ceil((this.expiresAt - this.scene.time.now) / 1000));
    }

    isEmpty() {
        return this.storage.slots.every(s => s === null);
    }

    destroyIfEmpty() {
        if (this.stashType === 'drop_bag' && this.isEmpty()) {
            if (this.scene.stashModal && this.scene.stashModal.isOpen && this.scene.stashModal.currentStash === this) {
                this.scene.stashModal.closeModal();
            }
            this.destroy();
            return true;
        }
        return false;
    }

    expire() {
        if (!this.active) return;
        if (this.scene.stashModal && this.scene.stashModal.isOpen && this.scene.stashModal.currentStash === this) {
            this.scene.stashModal.closeModal();
        }
        this.destroy();
    }

    preDestroy() {
        if (this.expireTimer) {
            this.expireTimer.remove();
            this.expireTimer = null;
        }
        if (this.scene.stashModal && this.scene.stashModal.currentStash === this) {
            this.scene.stashModal.closeModal();
        }
        super.preDestroy();
    }
}

export default StashContainer;
