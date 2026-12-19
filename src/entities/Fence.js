export class Fence extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, structureType = 'fence', options = {}) {
        const isOpen = Boolean(options.isOpen);
        let initialTexture = 'fence_25d';
        if (structureType === 'gate') {
            initialTexture = isOpen ? 'gate_open_25d' : 'gate_closed_25d';
        }
        super(scene, x, y, initialTexture);

        this.type = structureType;
        this.isOpen = isOpen;
        this.isDepleted = false;

        scene.add.existing(this);
        scene.physics.add.existing(this, true);

        this.setOrigin(0.5, 0.85);
        this.setDepth(10 + y * 0.1);

        if (this.body) {
            this.body.setSize(48, 18);
            this.body.setOffset(0, 26);
            if (this.type === 'gate' && this.isOpen) {
                this.body.enable = false;
            }
        }

        this.updateResources();

        this.setInteractive();
        this.on('pointerdown', (pointer, localX, localY, event) => {
            if (pointer.x < 180 && pointer.y > scene.scale.height - 180) return;
            if (event) event.stopPropagation();
            scene.onFenceClicked?.(this);
        });
    }

    updateResources() {
        if (this.type === 'gate') {
            this.resources = [
                { id: 'toggle_gate', name: this.isOpen ? 'Tutup' : 'Buka', qty: 1, time: 150, color: 0x27ae60, isRoot: false, hideQty: true },
                { id: 'move', name: 'Pindah', qty: 1, time: 300, color: 0x0284c7, isRoot: false, hideQty: true },
                { id: 'dismantle', name: 'Bongkar', qty: 1, time: 600, color: 0x7f8c8d, isRoot: true, hideQty: true }
            ];
        } else {
            this.resources = [
                { id: 'move', name: 'Pindah', qty: 1, time: 300, color: 0x0284c7, isRoot: false, hideQty: true },
                { id: 'dismantle', name: 'Bongkar', qty: 1, time: 600, color: 0x7f8c8d, isRoot: true, hideQty: true }
            ];
        }
    }

    toggle() {
        if (this.type !== 'gate') return;

        this.isOpen = !this.isOpen;
        this.setTexture(this.isOpen ? 'gate_open_25d' : 'gate_closed_25d');

        if (this.body) {
            this.body.enable = !this.isOpen;
        }

        if (this.resources && this.resources.length > 0) {
            this.resources[0].name = this.isOpen ? 'Tutup' : 'Buka';
        }

        const msg = this.isOpen ? '🔓 Gerbang Dibuka' : '🔒 Gerbang Ditutup';
        this.scene.showFloatingText?.(msg, this.x, this.y - 20, { color: '#38bdf8' });

        this.scene.saveGame?.();
    }
}

export default Fence;
