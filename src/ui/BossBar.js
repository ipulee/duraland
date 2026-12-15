export class BossBar {
    constructor(scene) {
        this.scene = scene;
        this.isVisible = false;
        this.currentHp = 0;
        this.maxHp = 200;

        const cx = scene.scale.width / 2;
        const y = 26;

        this.nameText = scene.add.text(cx, y - 10, '👑 ALPHA TYRANNO PURBA', {
            fontFamily: 'system-ui, sans-serif',
            fontSize: '13px',
            fontStyle: 'bold',
            fill: '#ff4757',
            stroke: '#000000',
            strokeThickness: 3
        })
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(1200);

        this.barBg = scene.add.rectangle(cx, y + 8, 420, 12, 0x0f172a, 0.9)
            .setOrigin(0.5)
            .setStrokeStyle(2, 0x334155)
            .setScrollFactor(0)
            .setDepth(1200);

        this.barFill = scene.add.rectangle(cx - 208, y + 8, 416, 8, 0x9b59b6, 1)
            .setOrigin(0, 0.5)
            .setScrollFactor(0)
            .setDepth(1200);

        this.hide();
    }

    show(bossName = '👑 ALPHA TYRANNO PURBA', hp = 200, maxHp = 200) {
        this.nameText.setText(bossName);
        this.update(hp, maxHp);

        this.nameText.setVisible(true);
        this.barBg.setVisible(true);
        this.barFill.setVisible(true);
        this.isVisible = true;
    }

    update(hp, maxHp) {
        this.currentHp = Math.max(0, hp);
        this.maxHp = maxHp || 200;

        const ratio = Phaser.Math.Clamp(this.currentHp / this.maxHp, 0, 1);
        this.barFill.setScale(ratio, 1);
        this.barFill.setFillStyle(ratio > 0.4 ? 0x9b59b6 : 0xef4444);
    }

    hide() {
        this.nameText.setVisible(false);
        this.barBg.setVisible(false);
        this.barFill.setVisible(false);
        this.isVisible = false;
    }

    destroy() {
        this.nameText.destroy();
        this.barBg.destroy();
        this.barFill.destroy();
    }
}

export default BossBar;
