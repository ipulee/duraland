import LootItem from './LootItem.js';

export class ResourceNode extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, type) {
        // Determine 2.5D texture key based on type
        const textureKey = `${type}_25d`;
        
        // Generate 2.5D texture if not exists
        if (!scene.textures.exists(textureKey)) {
            const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
            
            if (type === 'tree') {
                // Tree 2.5D: 64x88
                // Shadow ellipse at base
                graphics.fillStyle(0x000000, 0.35);
                graphics.fillEllipse(32, 80, 38, 14);
                // Tree trunk (brown, vertical)
                graphics.fillStyle(0x6e4726, 1);
                graphics.fillRect(26, 44, 12, 36);
                // Canopy - layered green circles for lush look
                graphics.fillStyle(0x1e8449, 1);
                graphics.fillCircle(32, 36, 24);
                graphics.fillStyle(0x27ae60, 1);
                graphics.fillCircle(24, 28, 18);
                graphics.fillCircle(40, 28, 18);
                graphics.fillCircle(32, 20, 16);
                graphics.fillStyle(0x2ecc71, 1);
                graphics.fillCircle(32, 24, 12);
            } else if (type === 'rock') {
                // Rock 2.5D: 52x44
                // Shadow ellipse at base
                graphics.fillStyle(0x000000, 0.35);
                graphics.fillEllipse(26, 38, 40, 14);
                // Rock body - faceted polygon grays
                graphics.fillStyle(0x5d6d7e, 1);
                graphics.beginPath();
                graphics.moveTo(6, 30);
                graphics.lineTo(2, 18);
                graphics.lineTo(12, 6);
                graphics.lineTo(30, 2);
                graphics.lineTo(48, 10);
                graphics.lineTo(50, 26);
                graphics.lineTo(42, 34);
                graphics.lineTo(26, 36);
                graphics.closePath();
                graphics.fillPath();
                // Highlight facets
                graphics.fillStyle(0x85929e, 1);
                graphics.beginPath();
                graphics.moveTo(12, 6);
                graphics.lineTo(22, 10);
                graphics.lineTo(18, 22);
                graphics.lineTo(8, 18);
                graphics.closePath();
                graphics.fillPath();
                graphics.fillStyle(0x7f8c8d, 1);
                graphics.beginPath();
                graphics.moveTo(22, 10);
                graphics.lineTo(34, 8);
                graphics.lineTo(30, 20);
                graphics.lineTo(18, 22);
                graphics.closePath();
                graphics.fillPath();
            }
            
            const texWidth = type === 'tree' ? 64 : 52;
            const texHeight = type === 'tree' ? 88 : 44;
            graphics.generateTexture(textureKey, texWidth, texHeight);
            graphics.destroy();
        }
        
        super(scene, x, y, textureKey);
        
        scene.add.existing(this);
        scene.physics.add.existing(this, true); // Static body
        
        this.type = type; // 'tree' or 'rock'
        this.isDepleted = false;
        
        // Multi-resource system (Durango-style) with Root Depletion & Regeneration
        if (type === 'tree') {
            this.resources = [
                { id: 'branch', name: 'Ranting', qty: 3, maxQty: 3, time: 1200, color: 0xa67c52, isRoot: false, nextRegenTime: 0 },
                { id: 'leaf', name: 'Daun', qty: 3, maxQty: 3, time: 1000, color: 0x2ecc71, isRoot: false, nextRegenTime: 0 },
                { id: 'log', name: 'Batang', qty: 2, maxQty: 2, time: 2400, color: 0x6e4726, isRoot: true, nextRegenTime: 0 }
            ];
        } else if (type === 'rock') {
            this.resources = [
                { id: 'stone', name: 'Batu', qty: 3, maxQty: 3, time: 1800, color: 0x95a5a6, isRoot: true, nextRegenTime: 0 },
                { id: 'flint', name: 'Flint', qty: 2, maxQty: 2, time: 2200, color: 0x34495e, isRoot: false, nextRegenTime: 0 }
            ];
        }
        
        // Origin at base of trunk/rock (feet level)
        this.setOrigin(0.5, 0.88);
        
        // Physics hitbox ONLY at base bottom (allows walking behind tree canopy!)
        if (type === 'tree') {
            this.body.setSize(24, 16);
            this.body.setOffset(20, 64);
        } else if (type === 'rock') {
            this.body.setSize(34, 18);
            this.body.setOffset(9, 20);
        }
        
        // Static depth based on Y position (will be refreshed after positioning)
        this.setDepth(10 + y * 0.1);
        
        // Enable direct touch interaction on node with joystick area deadzone protection
        this.setInteractive({ useHandCursor: true });
        this.on('pointerdown', (pointer, localX, localY, event) => {
            // Cek area joystick SEBELUM menghentikan propagasi event!
            if (pointer.x < 180 && pointer.y > this.scene.scale.height - 180) {
                return;
            }
            if (event) event.stopPropagation();
            if (this.scene.onNodeClicked) this.scene.onNodeClicked(this);
        });
        
        // Add type label for debugging
        this.setData('resourceType', type);
    }
    
    consumeResource(resourceId) {
        for (const resource of this.resources) {
            if (resource.id === resourceId) {
                const res = resource;
                res.qty = Math.max(0, res.qty - 1);

                // Generate Quality based on island danger level (1-3)
                const level = this.scene.dangerLevel || 1;
                const minQ = (level - 1) * 30 + 1;
                const maxQ = (level * 30) + (level === 3 ? 10 : 0);
                const quality = Phaser.Math.Between(minQ, Math.min(100, maxQ));

                // Store temporary quality on node for InteractionSystem to pick up
                this.lastQuality = quality;

                this.scene.tweens.add({
                    targets: this,
                    scaleX: 0.9,
                    scaleY: 0.9,
                    duration: 60,
                    yoyo: true,
                    ease: 'Power2'
                });

                // ROOT DEPLETION RULE
                if (res.isRoot === true && res.qty <= 0) {
                    // Root depleted! Destroy entire node
                    this.isDepleted = true;
                    this.deplete();
                    return;
                }

                // NON-ROOT REGENERATION RULE
                if (res.isRoot === false && res.qty < res.maxQty) {
                    this.scheduleRegen(res);
                }
                break;
            }
        }
    }
    
    scheduleRegen(res) {
        // Prevent duplicate timers for the same resource
        if (res._regenPending) return;
        res._regenPending = true;
        
        // Store target regeneration timestamp
        res.nextRegenTime = this.scene.time.now + 12000;
        
        // Regenerate after 12 seconds
        this.scene.time.delayedCall(12000, () => {
            res._regenPending = false;
            
            // Node might have been destroyed
            if (!this.active || this.isDepleted) return;
            
            if (res.qty < res.maxQty) {
                res.qty += 1;
            }
            
            // Reset nextRegenTime since resource was regenerated
            res.nextRegenTime = 0;
            
            // Schedule next regen if still not at max
            if (res.qty < res.maxQty) {
                this.scheduleRegen(res);
            }
        });
    }
    
    deplete() {
        // Disable physics body
        this.body.enable = false;
        
        // Fade out and destroy
        this.scene.tweens.add({
            targets: this,
            alpha: 0,
            scaleX: 0.5,
            scaleY: 0.5,
            duration: 300,
            ease: 'Power2',
            onComplete: () => {
                this.destroy();
            }
        });
        
        // Emit particles for visual effect
        this.createDepleteParticles();
    }
    
    createDepleteParticles() {
        const particleColor = this.type === 'tree' ? 0x228B22 : 0x808080;
        const particles = this.scene.add.particles(0, 0, 'resource_particle', {
            x: this.x,
            y: this.y,
            lifespan: 500,
            speed: { min: 50, max: 150 },
            angle: { min: 0, max: 360 },
            scale: { start: 0.5, end: 0 },
            alpha: { start: 1, end: 0 },
            tint: particleColor,
            quantity: 8,
            emitting: false
        });
        
        // Generate particle texture if needed
        if (!this.scene.textures.exists('resource_particle')) {
            const graphics = this.scene.make.graphics({ x: 0, y: 0, add: false });
            graphics.fillStyle(0xffffff, 1);
            graphics.fillCircle(4, 4, 4);
            graphics.generateTexture('resource_particle', 8, 8);
            graphics.destroy();
        }
        
        particles.explode(8, this.x, this.y);
        
        // Clean up particle emitter
        this.scene.time.delayedCall(600, () => {
            particles.destroy();
        });
    }
}
