export class PoolManager {
    constructor(scene) {
        this.scene = scene;
        this.textPool = [];
        this.maxPoolSize = 25;

        // Pre-allocate 25 reusable text objects
        for (let i = 0; i < this.maxPoolSize; i++) {
            const txt = scene.add.text(0, 0, '', {
                fontSize: '13px',
                fontStyle: 'bold',
                stroke: '#000000',
                strokeThickness: 2
            })
                .setOrigin(0.5)
                .setDepth(1500)
                .setActive(false)
                .setVisible(false);
            this.textPool.push(txt);
        }
    }

    spawnFloatingText(x, y, message, color = '#ffffff') {
        let txt = this.textPool.find(t => !t.active);
        if (!txt) {
            // If pool is full, reuse the oldest object
            txt = this.textPool[0];
            if (txt._tween) txt._tween.stop();
        }

        txt.setPosition(x, y - 15)
            .setText(message)
            .setFill(color)
            .setAlpha(1)
            .setActive(true)
            .setVisible(true);

        txt._tween = this.scene.tweens.add({
            targets: txt,
            y: y - 40,
            alpha: { value: 0, ease: 'Expo.easeIn' },
            duration: 1400,
            onComplete: () => {
                txt.setActive(false).setVisible(false);
                txt._tween = null;
            }
        });
    }

    destroy() {
        for (const txt of this.textPool) {
            if (txt._tween) txt._tween.stop();
            txt.destroy();
        }
        this.textPool = [];
    }
}
export default PoolManager;
