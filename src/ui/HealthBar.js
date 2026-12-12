export class HealthBar {
    constructor(scene) {
        this.scene = scene;
        
        // Fixed left-aligned coordinates
        const barX = 48;
        const barW = 120;
        
        // HP Label
        this.hpLabel = scene.add.text(20, 22, 'HP', {
            fontSize: '10px',
            fontFamily: 'Arial',
            color: '#ffffff',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(1002);
        
        // HP Background
        this.hpBg = scene.add.rectangle(barX, 22, barW, 12, 0x333333)
            .setOrigin(0, 0.5)
            .setStrokeStyle(1, 0xffffff)
            .setScrollFactor(0)
            .setDepth(1000);
        
        // HP Fill
        this.hpFill = scene.add.rectangle(barX, 22, barW, 12, 0x2ecc71)
            .setOrigin(0, 0.5)
            .setScrollFactor(0)
            .setDepth(1001);
        
        // Hunger Label
        this.hungerLabel = scene.add.text(20, 38, 'FD', {
            fontSize: '10px',
            fontFamily: 'Arial',
            color: '#ffffff',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(1002);
        
        // Hunger Background
        this.hungerBg = scene.add.rectangle(barX, 38, barW, 8, 0x333333)
            .setOrigin(0, 0.5)
            .setStrokeStyle(1, 0xffffff)
            .setScrollFactor(0)
            .setDepth(1000);
        
        // Hunger Fill
        this.hungerFill = scene.add.rectangle(barX, 38, barW, 8, 0xe67e22)
            .setOrigin(0, 0.5)
            .setScrollFactor(0)
            .setDepth(1001);
    }
    
    setValue(hp, maxHp, hunger = 100, maxHunger = 100) {
        // HP Bar - use scale instead of width
        const hpRatio = Phaser.Math.Clamp(hp / maxHp, 0, 1);
        this.hpFill.setScale(hpRatio, 1);
        this.hpFill.setFillStyle(hpRatio > 0.3 ? 0x2ecc71 : 0xe74c3c);
        
        // Hunger Bar - use scale instead of width
        const hungerRatio = Phaser.Math.Clamp(hunger / maxHunger, 0, 1);
        this.hungerFill.setScale(hungerRatio, 1);
    }
    
    destroy() {
        this.hpBg.destroy();
        this.hpFill.destroy();
        this.hungerBg.destroy();
        this.hungerFill.destroy();
        this.hpLabel.destroy();
        this.hungerLabel.destroy();
    }
}
