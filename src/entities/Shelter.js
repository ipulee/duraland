export class Shelter extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'shelter_25d');

        // Origin di kaki tenda (sedikit di atas dasar)
        this.setOrigin(0.5, 0.88);

        // Kedalaman Y untuk sorting isometrik
        this.setDepth(10 + y * 0.1);

        // Body physics statis
        scene.physics.add.existing(this, true);

        // Hitbox di dasar tenda
        this.body.setSize(44, 20);
        this.body.setOffset(10, 30);

        // Property identitas
        this.type = 'shelter';
        this.isDepleted = false;

        // Interaktivitas pointer
        this.setInteractive({ useHandCursor: true });
        this.on('pointerdown', (pointer, localX, localY, event) => {
            if (pointer.x < 180 && pointer.y > scene.scale.height - 180) return;
            if (event) event.stopPropagation();
            scene.onShelterClicked?.(this);
        });

        // Tambahkan ke scene
        scene.add.existing(this);
    }
}

export default Shelter;
