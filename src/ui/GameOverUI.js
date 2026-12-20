export class GameOverUI {
    constructor(scene) {
        this.scene = scene;
        this.elements = [];
        this.isVisible = false;
    }

    show(onRespawnCallback) {
        if (this.isVisible) return;
        this.isVisible = true;

        const { width, height } = this.scene.scale;

        // Full-screen transparent black overlay (input blocker)
        const overlay = this.scene.add.rectangle(
            width / 2, height / 2,
            width, height,
            0x000000, 0.7
        ).setOrigin(0.5).setScrollFactor(0).setDepth(5000).setInteractive();
        this.elements.push(overlay);

        // Title text "ANDA TEWAS" in red
        const titleText = this.scene.add.text(
            width / 2, height / 2 - 60,
            'ANDA TEWAS',
            { fontSize: '48px', fill: '#ff0000', fontStyle: 'bold' }
        ).setOrigin(0.5).setScrollFactor(0).setDepth(5001);
        this.elements.push(titleText);

        // Respawn button - green box
        const buttonBg = this.scene.add.rectangle(
            width / 2, height / 2 + 40,
            200, 60,
            0x2ecc71, 1
        ).setOrigin(0.5).setScrollFactor(0).setDepth(5001).setInteractive({ useHandCursor: true });
        this.elements.push(buttonBg);

        const buttonText = this.scene.add.text(
            width / 2, height / 2 + 40,
            'RESPAWN',
            { fontSize: '28px', fill: '#ffffff', fontStyle: 'bold' }
        ).setOrigin(0.5).setScrollFactor(0).setDepth(5002);
        this.elements.push(buttonText);

        // Button click handler
        buttonBg.on('pointerdown', () => {
            this.hide();
            if (onRespawnCallback) {
                onRespawnCallback();
            }
        });

        // Hover effects
        buttonBg.on('pointerover', () => {
            buttonBg.setFillStyle(0x27ae60, 1);
        });
        buttonBg.on('pointerout', () => {
            buttonBg.setFillStyle(0x2ecc71, 1);
        });
    }

    hide() {
        this.elements.forEach(el => el.destroy());
        this.elements = [];
        this.isVisible = false;
    }

    destroy() {
        this.hide();
    }
}

export default GameOverUI;
