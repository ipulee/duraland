export class Workbench extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        if (!scene.textures.exists('workbench_25d')) {
            const graphics = scene.make.graphics({ x: 0, y: 0, add: false });

            graphics.fillStyle(0x0a0a0a, 0.4);
            graphics.fillEllipse(24, 38, 40, 8);

            graphics.fillStyle(0x5d3a1a, 1);
            graphics.fillRect(10, 18, 4, 16);
            graphics.fillRect(34, 18, 4, 16);
            graphics.fillRect(6, 20, 5, 17);
            graphics.fillRect(37, 20, 5, 17);

            graphics.fillStyle(0x8d5524, 1);
            graphics.fillRect(3, 10, 42, 12);
            graphics.fillStyle(0xa67c52, 1);
            graphics.fillRect(3, 10, 42, 3);
            graphics.fillRect(7, 15, 34, 2);

            graphics.fillStyle(0x7f8c8d, 1);
            graphics.fillRect(9, 5, 14, 2);
            graphics.fillRect(19, 3, 3, 7);
            graphics.fillStyle(0x38bdf8, 1);
            graphics.fillRect(28, 4, 12, 7);

            graphics.generateTexture('workbench_25d', 48, 44);
            graphics.destroy();
        }

        super(scene, x, y, 'workbench_25d');
        scene.add.existing(this);
        scene.physics.add.existing(this, true);

        this.setOrigin(0.5, 0.85);
        this.setDepth(10 + y * 0.1);
        this.body.setSize(38, 18);
        this.body.setOffset(5, 24);
        this.type = 'workbench';
        this.isDepleted = false;

        this.setInteractive({ useHandCursor: true });
        this.on('pointerdown', (pointer, localX, localY, event) => {
            if (pointer.x < 180 && pointer.y > this.scene.scale.height - 180) return;
            if (event) event.stopPropagation();
            if (this.scene.onWorkbenchClicked) this.scene.onWorkbenchClicked(this);
        });
    }
}

export default Workbench;
