export class PlacementSystem {
    constructor(scene) {
        this.scene = scene;
        this.isActive = false;
        this.structureId = null;
        this.ignoreEntity = null;
        this.onConfirm = null;
        this.onCancel = null;
        this.previewSprite = null;
        this.auraCircle = null;
        this.uiElements = [];
        this.isValid = false;
        this.targetX = 0;
        this.targetY = 0;
        this.isDragging = false;
        this.activePointerId = null;
    }

    snap(val) {
        return Math.round(val / 16) * 16;
    }

    isFenceLike(id) {
        return id === 'fence' || id === 'gate';
    }

    getTextureKey(id) {
        const keys = {
            campfire: 'campfire_25d',
            workbench: 'workbench_25d',
            chest: 'chest_25d',
            shelter: 'shelter_25d',
            fence: 'fence_25d',
            gate: 'gate_closed_25d'
        };
        return keys[id] || 'workbench_25d';
    }

    findAutoSnapPosition(rawX, rawY) {
        const w = this.scene.worldWidth || 2000;
        const h = this.scene.worldHeight || 2000;
        const fences = [];
        const collect = (group) => {
            if (!group) return;
            for (const entity of group.getChildren()) {
                if (entity.active && entity !== this.ignoreEntity && this.isFenceLike(entity.structureId || entity.type)) {
                    fences.push(entity);
                }
            }
        };
        collect(this.scene.structuresGroup);
        collect(this.scene.blueprintGroup);

        let nearest = null;
        let minDist = 78;
        for (const f of fences) {
            const dist = Math.hypot(rawX - f.x, rawY - f.y);
            if (dist <= minDist) {
                minDist = dist;
                nearest = f;
            }
        }

        if (nearest) {
            const candidates = [
                { x: nearest.x + 48, y: nearest.y },
                { x: nearest.x - 48, y: nearest.y },
                { x: nearest.x, y: nearest.y + 24 },
                { x: nearest.x, y: nearest.y - 24 }
            ];
            const validCandidates = candidates.filter(cand => {
                if (cand.x < 60 || cand.x > w - 60 || cand.y < 170 || cand.y > h - 60) return false;
                return this.isValidPosition(cand.x, cand.y);
            });
            if (validCandidates.length > 0) {
                validCandidates.sort((a, b) => Math.hypot(rawX - a.x, rawY - a.y) - Math.hypot(rawX - b.x, rawY - b.y));
                return validCandidates[0];
            }
        }
        return { x: this.snap(rawX), y: this.snap(rawY) };
    }

    isValidPosition(x, y) {
        const w = this.scene.worldWidth || 2000;
        const h = this.scene.worldHeight || 2000;
        if (!(x >= 60 && x <= w - 60 && y >= 170 && y <= h - 60)) return false;
        if (Math.hypot(x - w / 2, y - 120) < 110) return false;
        if (this.scene.player && Math.hypot(x - this.scene.player.x, y - this.scene.player.y) < 34) return false;

        const isCurrentFence = this.isFenceLike(this.structureId);

        if (this.scene.resourceNodes) {
            for (const node of this.scene.resourceNodes.getChildren()) {
                if (node.active && Math.hypot(x - node.x, y - node.y) < 48) return false;
            }
        }
        if (this.scene.structuresGroup) {
            for (const s of this.scene.structuresGroup.getChildren()) {
                if (!s.active || s === this.ignoreEntity) continue;
                const otherFence = this.isFenceLike(s.structureId || s.type);
                if (isCurrentFence && otherFence) {
                    if (Math.abs(x - s.x) < 44 && Math.abs(y - s.y) < 22) return false;
                } else {
                    if (Math.hypot(x - s.x, y - s.y) < 52) return false;
                }
            }
        }
        if (this.scene.blueprintGroup) {
            for (const bp of this.scene.blueprintGroup.getChildren()) {
                if (!bp.active || bp === this.ignoreEntity) continue;
                const otherFence = this.isFenceLike(bp.structureId || bp.type);
                if (isCurrentFence && otherFence) {
                    if (Math.abs(x - bp.x) < 44 && Math.abs(y - bp.y) < 22) return false;
                } else {
                    if (Math.hypot(bp.x - x, bp.y - y) < 48) return false;
                }
            }
        }
        if (this.scene.stashGroup) {
            for (const s of this.scene.stashGroup.getChildren()) {
                if (s.active && s !== this.ignoreEntity && Math.hypot(x - s.x, y - s.y) < 48) return false;
            }
        }
        return true;
    }

    startPlacement(structureId, onConfirm, onCancel = null, ignoreEntity = null) {
        this.cleanup(false);
        this.scene.constructionModal?.closeModal?.();
        this.scene.radialMenu?.hide();
        this.scene.resetCameraToPlayer?.();
        this.scene.joystick?.setEnabled(false);
        this.scene.actionButton?.setVisible(false);
        this.scene.interactButton?.setVisible(false);
        if (this.scene.inventoryModal?.bagButton) {
            this.scene.inventoryModal.bagButton.setVisible(false);
            this.scene.inventoryModal.bagButtonText?.setVisible(false);
        }
        if (this.scene.craftingUI?.toggleButton) {
            this.scene.craftingUI.toggleButton.setVisible(false);
            this.scene.craftingUI.toggleButtonText?.setVisible(false);
        }

        this.isActive = true;
        this.structureId = structureId;
        this.onConfirm = onConfirm;
        this.onCancel = onCancel;
        this.ignoreEntity = ignoreEntity;
        const rawInitX = Phaser.Math.Clamp(this.scene.player.x + 64, 60, (this.scene.worldWidth || 2000) - 60);
        const rawInitY = Phaser.Math.Clamp(this.scene.player.y, 170, (this.scene.worldHeight || 2000) - 60);
        if (this.isFenceLike(structureId)) {
            const snapped = this.findAutoSnapPosition(rawInitX, rawInitY);
            this.targetX = snapped.x;
            this.targetY = snapped.y;
        } else {
            this.targetX = this.snap(rawInitX);
            this.targetY = this.snap(rawInitY);
        }

        this.previewSprite = this.scene.add.image(this.targetX, this.targetY, this.getTextureKey(structureId))
            .setOrigin(0.5, 0.85)
            .setAlpha(0.7)
            .setDepth(960);
        if (structureId === 'campfire') {
            this.auraCircle = this.scene.add.circle(this.targetX, this.targetY, 100, 0xf39c12, 0.12)
                .setStrokeStyle(1.5, 0xf39c12, 0.65)
                .setDepth(955);
        }
        if (structureId === 'workbench') {
            this.auraCircle = this.scene.add.circle(this.targetX, this.targetY, 220, 0x38bdf8, 0.08)
                .setStrokeStyle(1.5, 0x38bdf8, 0.45)
                .setDepth(955);
        }
        this.updateValidity();

        const width = this.scene.scale.width;
        const height = this.scene.scale.height;
        const bannerBg = this.scene.add.rectangle(width / 2, 36, 340, 34, 0x0f172a)
            .setStrokeStyle(1.5, 0x38bdf8)
            .setScrollFactor(0)
            .setDepth(3500);
        const bannerText = this.scene.add.text(width / 2, 36, '📐 KETUK ATAU GESER UNTUK MEMILIH LOKASI', {
            fontSize: '12px', fontStyle: 'bold', fill: '#e0f2fe'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(3501);
        this.uiElements.push(bannerBg, bannerText);

        this.createButton(width / 2 - 80, height - 54, 0x10b981, '✓ PASANG', () => {
            if (!this.isValid) {
                this.scene.showFloatingText?.(this.targetX, this.targetY - 30, 'Lokasi terhalang!', '#e74c3c');
                return;
            }
            const x = this.targetX;
            const y = this.targetY;
            const cb = this.onConfirm;
            this.cleanup(false);
            if (typeof cb === 'function') cb(x, y);
        });
        this.createButton(width / 2 + 80, height - 54, 0xef4444, '✕ BATAL', () => {
            this.cleanup(true);
        });

        this.scene.input.on('pointerdown', this._onPointerDown, this);
        this.scene.input.on('pointermove', this._onPointerMove, this);
        this.scene.input.on('pointerup', this._onPointerUp, this);
    }

    _updateTargetPosition(worldX, worldY) {
        const w = this.scene.worldWidth || 2000;
        const h = this.scene.worldHeight || 2000;
        const clampedX = Phaser.Math.Clamp(worldX, 60, w - 60);
        const clampedY = Phaser.Math.Clamp(worldY, 170, h - 60);
        if (this.isFenceLike(this.structureId)) {
            const snapped = this.findAutoSnapPosition(clampedX, clampedY);
            this.targetX = snapped.x;
            this.targetY = snapped.y;
        } else {
            this.targetX = this.snap(clampedX);
            this.targetY = this.snap(clampedY);
        }
        this.previewSprite?.setPosition(this.targetX, this.targetY);
        this.auraCircle?.setPosition(this.targetX, this.targetY);
        this.updateValidity();
    }

    _onPointerDown(pointer) {
        if (!this.isActive || !this.previewSprite) return;
        const sh = this.scene.scale.height || 540;
        if (pointer.y < 60 || pointer.y > sh - 90) return;
        this.isDragging = true;
        this.activePointerId = pointer.id;
        this._updateTargetPosition(pointer.worldX, pointer.worldY);
    }

    _onPointerMove(pointer) {
        if (!this.isDragging || pointer.id !== this.activePointerId) return;
        const sh = this.scene.scale.height || 540;
        if (pointer.y > sh - 90) return;
        this._updateTargetPosition(pointer.worldX, pointer.worldY);
    }

    _onPointerUp(pointer) {
        if (pointer.id !== this.activePointerId) return;
        this.isDragging = false;
        this.activePointerId = null;
    }

    createButton(x, y, color, label, onPress) {
        const button = this.scene.add.rectangle(x, y, 140, 44, color)
            .setScrollFactor(0)
            .setDepth(3500)
            .setInteractive({ useHandCursor: true });
        const text = this.scene.add.text(x, y, label, {
            fontSize: '16px', fontStyle: 'bold', fill: '#ffffff'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(3501);
        button.on('pointerdown', (pointer, localX, localY, e) => {
            if (e) e.stopPropagation();
            onPress();
        });
        this.uiElements.push(button, text);
    }

    updateValidity() {
        this.isValid = this.isValidPosition(this.targetX, this.targetY);
        if (this.previewSprite) {
            this.previewSprite.setTint(this.isValid ? 0x2ecc71 : 0xe74c3c);
        }
    }

    cleanup(triggerCancel = false) {
        const cancelCb = triggerCancel ? this.onCancel : null;
        this.scene.input.off('pointerdown', this._onPointerDown, this);
        this.scene.input.off('pointermove', this._onPointerMove, this);
        this.scene.input.off('pointerup', this._onPointerUp, this);
        this.isDragging = false;
        this.activePointerId = null;
        if (this.previewSprite) {
            this.previewSprite.destroy();
            this.previewSprite = null;
        }
        if (this.auraCircle) {
            this.auraCircle.destroy();
            this.auraCircle = null;
        }
        for (const element of this.uiElements) {
            if (element && typeof element.destroy === 'function') element.destroy();
        }
        this.uiElements = [];

        this.isActive = false;
        this.structureId = null;
        this.ignoreEntity = null;
        this.onConfirm = null;
        this.onCancel = null;

        this.scene.joystick?.setEnabled(true);
        this.scene.actionButton?.setVisible(true);
        this.scene.interactButton?.setVisible(true);
        if (this.scene.inventoryModal?.bagButton) {
            this.scene.inventoryModal.bagButton.setVisible(true);
            this.scene.inventoryModal.bagButtonText?.setVisible(true);
        }
        if (this.scene.craftingUI?.toggleButton) {
            this.scene.craftingUI.toggleButton.setVisible(true);
            this.scene.craftingUI.toggleButtonText?.setVisible(true);
        }
        if (typeof cancelCb === 'function') cancelCb();
    }

    destroy() {
        this.cleanup(false);
    }
}

export default PlacementSystem;
