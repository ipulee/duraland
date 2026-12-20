import ItemCatalog from '../data/ItemCatalog.js';

export class LootItem extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, itemData) {
        const itemId = typeof itemData === 'string' ? itemData : (itemData && itemData.id);
        const iconKey = itemId ? ItemCatalog.getIconKey(itemId) : '';
        
        let textureKey = (iconKey && scene.textures.exists(iconKey)) ? iconKey : (itemId === 'wood' ? 'loot_wood' : 'loot_stone');

        // Generate textures if they don't exist
        if (!scene.textures.exists('loot_wood')) {
            const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
            graphics.fillStyle(0x8B4513, 1);
            graphics.fillCircle(8, 8, 8);
            graphics.lineStyle(2, 0xffffff, 0.8);
            graphics.strokeCircle(8, 8, 8);
            graphics.generateTexture('loot_wood', 16, 16);
            graphics.destroy();
        }
        
        if (!scene.textures.exists('loot_stone')) {
            const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
            graphics.fillStyle(0x808080, 1);
            graphics.fillCircle(8, 8, 8);
            graphics.lineStyle(2, 0xffffff, 0.8);
            graphics.strokeCircle(8, 8, 8);
            graphics.generateTexture('loot_stone', 16, 16);
            graphics.destroy();
        }
        
        super(scene, x, y, textureKey);
        
        scene.add.existing(this);
        scene.physics.add.existing(this);
        
        this.itemData = typeof itemData === 'string' ? { id: itemData, name: ItemCatalog.getName(itemData) } : itemData;
        this.quality = (this.itemData && this.itemData.quality) || 1;
        this.body.setSize(16, 16);
        this.body.setCircle(8);
        this.setDepth(15);
        this.setScale(1);
        
        // Bobbing animation
        this.bobTween = this.scene.tweens.add({
            targets: this,
            y: this.y - 5,
            duration: 800,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1
        });
        
        // Subtle rotation
        this.scene.tweens.add({
            targets: this,
            angle: 360,
            duration: 3000,
            ease: 'Linear',
            repeat: -1
        });
    }
    
    update() {
        if (this.bobTween && this.body && (Math.abs(this.body.velocity.x) > 1 || Math.abs(this.body.velocity.y) > 1)) {
            this.bobTween.stop();
            this.bobTween = null;
        }
    }

    magnetTo(targetX, targetY, speed = 300) {
        // Jika baru saja dibuang/dibuat, abaikan magnet sejenak
        if (this.spawnTime && this.scene.time.now - this.spawnTime < 600) {
            return;
        }

        const distance = Phaser.Math.Distance.Between(this.x, this.y, targetX, targetY);
        
        if (distance < 80) {
            const angle = Phaser.Math.Angle.Between(this.x, this.y, targetX, targetY);
            this.scene.physics.velocityFromRotation(angle, speed, this.body.velocity);
        } else {
            this.body.setVelocity(0, 0);
        }
    }
    
    destroy(fromScene) {
        if (this.scene && this.scene.tweens) {
            this.scene.tweens.killTweensOf(this);
        }
        this.bobTween = null;
        super.destroy(fromScene);
    }
}

export default LootItem;
