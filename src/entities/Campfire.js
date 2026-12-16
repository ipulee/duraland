import { RecipeCatalog } from '../data/RecipeCatalog.js';

export class Campfire extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        // Pre-bake texture if not exists (before super)
        if (!scene.textures.exists('campfire_25d')) {
            const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
            const w = 44, h = 44;
            
            // Dark shadow at base
            graphics.fillStyle(0x0a0a0a, 0.5);
            graphics.fillEllipse(w / 2, h - 4, 30, 8);
            
            // Stone ring - small gray circles around
            graphics.fillStyle(0x7f8c8d, 1);
            const stoneCount = 8;
            const ringRadius = 16;
            for (let i = 0; i < stoneCount; i++) {
                const angle = (i / stoneCount) * Math.PI * 2;
                const sx = w / 2 + Math.cos(angle) * ringRadius;
                const sy = h - 10 + Math.sin(angle) * 4;
                graphics.fillCircle(sx, sy, 4);
            }
            
            // Crossed brown logs
            graphics.fillStyle(0x5d3a1a, 1);
            // Log 1
            graphics.fillRoundedRect(w / 2 - 14, h - 18, 28, 6, 3);
            // Log 2
            graphics.fillRoundedRect(w / 2 - 4, h - 28, 8, 18, 4);
            // Log 3
            graphics.fillRoundedRect(w / 2 + 6, h - 18, 28, 6, 3);
            
            // Fire - orange outer flame
            graphics.fillStyle(0xe67e22, 1);
            graphics.beginPath();
            graphics.moveTo(w / 2, h - 30);
            graphics.lineTo(w / 2 - 8, h - 10);
            graphics.lineTo(w / 2 + 8, h - 10);
            graphics.closePath();
            graphics.fillPath();
            
            // Fire inner - yellow core
            graphics.fillStyle(0xf1c40f, 1);
            graphics.beginPath();
            graphics.moveTo(w / 2, h - 26);
            graphics.lineTo(w / 2 - 4, h - 12);
            graphics.lineTo(w / 2 + 4, h - 12);
            graphics.closePath();
            graphics.fillPath();
            
            graphics.generateTexture('campfire_25d', w, h);
            graphics.destroy();
        }
        
        // Pre-bake glow texture if not exists
        if (!scene.textures.exists('campfire_glow')) {
            const gfx = scene.make.graphics({ x: 0, y: 0, add: false });
            const size = 170;
            // Outer glow circle (softer)
            gfx.fillStyle(0xe67e22, 0.09);
            gfx.fillCircle(size / 2, size / 2, 85);
            // Inner brighter circle (softer)
            gfx.fillStyle(0xf1c40f, 0.13);
            gfx.fillCircle(size / 2, size / 2, 42);
            gfx.generateTexture('campfire_glow', size, size);
            gfx.destroy();
        }
        super(scene, x, y, 'campfire_25d');
        
        scene.add.existing(this);
        scene.physics.add.existing(this, true); // true = StaticBody
        
        this.setOrigin(0.5, 0.85);
        this.setDepth(10 + y * 0.1);
        this.glowSprite = scene.add.image(x, y - 10, 'campfire_glow').setDepth(905).setAlpha(0);
        this.body.setSize(30, 18);
        this.body.setOffset(7, 22);
        
        this.type = 'campfire';
        this.isDepleted = false;
        
        // Resources compatible with RadialMenu
        this.resources = [
            { id: 'cook_meat', name: 'Masak', qty: 99, time: RecipeCatalog.getRecipe('cook_meat')?.duration || 2000, color: 0xe67e22, isRoot: false, hideQty: true },
            { id: 'dismantle', name: 'Bongkar', qty: 1, time: 1000, color: 0x7f8c8d, isRoot: true, hideQty: true },
            { id: 'move', name: 'Pindah', qty: 1, time: 300, color: 0x0284c7, isRoot: false, hideQty: true }
        ];
        
        // Interactive for direct click
        this.setInteractive({ useHandCursor: true });
        this.on('pointerdown', (pointer, localX, localY, event) => {
            if (event) event.stopPropagation();
            // Proteksi area joystick sudut kiri bawah diperluas
            if (pointer.x < 160 && pointer.y > this.scene.scale.height - 160) {
                return;
            }
            this.scene.onNodeClicked(this);
        });
        
        // Pulsing fire animation
        this.flameTween = scene.tweens.add({
            targets: this,
            scaleY: 1.06,
            duration: 450,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }
    
    preDestroy() {
        if (this.flameTween) {
            this.flameTween.stop();
            this.flameTween = null;
        }
        if (this.glowSprite) {
            this.glowSprite.destroy();
            this.glowSprite = null;
        }
        super.preDestroy();
    }

    setNightIntensity(ratio) {
        if (this.glowSprite && this.glowSprite.active) {
            this.glowSprite.setAlpha(ratio * 0.65);
        }
    }
}

export default Campfire;
