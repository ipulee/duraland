export class Dinosaur extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        // Generate 2.5D Raptor texture if not exists
        const textureKey = 'dino_25d';
        if (!scene.textures.exists(textureKey)) {
            const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
            // Shadow ellipse at feet
            graphics.fillStyle(0x000000, 0.35);
            graphics.fillEllipse(28, 38, 36, 12);
            // Dino silhouette facing RIGHT (will flipX for left)
            // Tail (tapers to left)
            graphics.fillStyle(0xd35400, 1);
            graphics.beginPath();
            graphics.moveTo(4, 30);
            graphics.lineTo(14, 24);
            graphics.lineTo(18, 30);
            graphics.lineTo(14, 36);
            graphics.closePath();
            graphics.fillPath();
            // Body (orange-brown)
            graphics.fillStyle(0xd35400, 1);
            graphics.beginPath();
            graphics.moveTo(14, 24);
            graphics.lineTo(40, 18);
            graphics.lineTo(48, 26);
            graphics.lineTo(44, 34);
            graphics.lineTo(18, 30);
            graphics.closePath();
            graphics.fillPath();
            // Back legs
            graphics.fillStyle(0xb84700, 1);
            graphics.fillRect(20, 30, 8, 10);
            graphics.fillRect(30, 30, 8, 10);
            // Front legs
            graphics.fillStyle(0xb84700, 1);
            graphics.fillRect(38, 26, 6, 10);
            graphics.fillRect(44, 26, 6, 10);
            // Neck & head
            graphics.fillStyle(0xd35400, 1);
            graphics.beginPath();
            graphics.moveTo(40, 18);
            graphics.lineTo(50, 10);
            graphics.lineTo(56, 14);
            graphics.lineTo(50, 20);
            graphics.closePath();
            graphics.fillPath();
            // Dark stripes on back
            graphics.fillStyle(0x8b3a00, 1);
            graphics.fillRect(20, 20, 4, 8);
            graphics.fillRect(30, 18, 4, 10);
            // Yellow eye
            graphics.fillStyle(0xf1c40f, 1);
            graphics.fillCircle(52, 13, 2);
            graphics.generateTexture(textureKey, 56, 44);
            graphics.destroy();
        }

        // Pre-bake AoE indicator textures (using local const, NOT this.*)
        const aoeRadius = 56;
        const aoeDiameter = aoeRadius * 2 + 2; // 114px
        
        if (!scene.textures.exists('aoe_bg')) {
            const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
            graphics.lineStyle(2, 0xe74c3c, 0.8);
            graphics.fillStyle(0xe74c3c, 0.15);
            graphics.fillCircle(aoeRadius + 1, aoeRadius + 1, aoeRadius);
            graphics.strokeCircle(aoeRadius + 1, aoeRadius + 1, aoeRadius);
            graphics.generateTexture('aoe_bg', aoeDiameter, aoeDiameter);
            graphics.destroy();
        }
        
        if (!scene.textures.exists('aoe_fill')) {
            const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
            graphics.fillStyle(0xe74c3c, 0.4);
            graphics.fillCircle(aoeRadius + 1, aoeRadius + 1, aoeRadius);
            graphics.generateTexture('aoe_fill', aoeDiameter, aoeDiameter);
            graphics.destroy();
        }

        // super() MUST be first statement that accesses this
        super(scene, x, y, textureKey);
        
        scene.add.existing(this);
        scene.physics.add.existing(this);
        
        this.setCollideWorldBounds(true);
        this.setDrag(100);
        // Hitbox at feet only for 2.5D
        this.body.setSize(30, 16);
        this.body.setOffset(13, 24);
        // Origin at feet
        this.setOrigin(0.5, 0.85);
        
        // Stats
        this.hp = 20;
        this.maxHp = 20;
        this.wanderSpeed = 60;
        this.chaseSpeed = 135;
        this.aggroRadius = 200;
        this.attackRange = 68;
        this.attackDamage = 10;
        this.attackCooldown = 1200;
        this.lastAttackTime = -2000;
        
        // Zero-allocation AI properties
        this.nextDecisionTime = 0;
        this.wanderVx = 0;
        this.wanderVy = 0;
        
        // State Machine for Telegraphed AoE Attack
        this.aiState = 'WANDER'; // 'WANDER', 'CHASE', 'CHARGING', 'RECOVERY'
        this.chargeDuration = 900; // ms
        this.recoveryDuration = 700; // ms
        this.stateEndTime = 0;
        this.aoeTargetX = 0;
        this.aoeTargetY = 0;
        this.aoeBg = null;
        this.aoeFill = null;
        this.aoeTween = null;
        
        // Store aoeRadius as instance property AFTER super()
        this.aoeRadius = aoeRadius;
    }
    
    updateAI(player) {
        if (!this.active || !this.body) return;
        if (!player || !player.active || player.isDead) {
            this.cleanupAoE();
            this.aiState = 'WANDER';
            this.doWander();
            return;
        }

        const now = this.scene.time.now;

        // STATE: CHARGING - Stay still, show indicator, then execute attack
        if (this.aiState === 'CHARGING') {
            this.setVelocity(0, 0);
            if (now >= this.stateEndTime) {
                this.executeAoEAttack(player);
            }
            return;
        }

        // STATE: RECOVERY - Brief pause after attack
        if (this.aiState === 'RECOVERY') {
            this.setVelocity(0, 0);
            if (now >= this.stateEndTime) {
                this.aiState = 'CHASE';
            }
            return;
        }

        const dist = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);

        // Enter CHARGING state when player in attack range
        if (dist <= this.attackRange) {
            this.startCharge(player);
            return;
        }

        // CHASE state
        if (dist <= this.aggroRadius) {
            this.aiState = 'CHASE';
            this.setScale(1.1);
            this.scene.physics.moveToObject(this, player, this.chaseSpeed);
            // Flip sprite based on velocity direction for 2.5D
            this.setFlipX(this.body.velocity.x < -5);
            return;
        }

        // WANDER state
        this.aiState = 'WANDER';
        this.doWander();
    }

    startCharge(player) {
        this.aiState = 'CHARGING';
        this.setVelocity(0, 0);
        this.stateEndTime = this.scene.time.now + this.chargeDuration;
        
        // Lock target coordinates (don't follow player after this)
        this.aoeTargetX = player.x;
        this.aoeTargetY = player.y;
        
        // Face the target during charge
        this.setFlipX(player.x < this.x);
        
        // Cleanup any existing indicators
        this.cleanupAoE();
        
        // Create background indicator (outline) - depth 5: above ground (-100), below entities (>=10)
        this.aoeBg = this.scene.add.image(this.aoeTargetX, this.aoeTargetY, 'aoe_bg').setDepth(5);
        
        // Create fill indicator (animates from small to full) - depth 6
        this.aoeFill = this.scene.add.image(this.aoeTargetX, this.aoeTargetY, 'aoe_fill').setDepth(6).setScale(0.05);
        
        // Animate fill expanding
        this.aoeTween = this.scene.tweens.add({
            targets: this.aoeFill,
            scaleX: 1,
            scaleY: 1,
            duration: this.chargeDuration - 50,
            ease: 'Linear'
        });
    }

    executeAoEAttack(player) {
        this.cleanupAoE();
        
        // Lunge/flash effect
        this.setScale(1.3);
        this.setAlpha(0.6);
        this.scene.time.delayedCall(120, () => {
            if (this.active) {
                this.setScale(1.0);
                this.setAlpha(1);
            }
        });
        
        // Check if player is still in the AoE zone
        const hitDist = Phaser.Math.Distance.Between(player.x, player.y, this.aoeTargetX, this.aoeTargetY);
        
        if (hitDist <= this.aoeRadius) {
            // Player hit!
            if (typeof player.takeDamage === 'function') {
                player.takeDamage(this.attackDamage);
            }
            if (this.scene.healthBar) {
                this.scene.healthBar.setValue(player.hp, player.maxHp);
            }
            if (this.scene.showFloatingText) {
                this.scene.showFloatingText(player.x, player.y - 15, `-${this.attackDamage}`, '#ff4444');
            }
        } else {
            // Player dodged!
            if (this.scene.showFloatingText) {
                this.scene.showFloatingText(player.x, player.y - 15, 'DODGE!', '#3498db');
            }
        }
        
        // Enter recovery state
        this.aiState = 'RECOVERY';
        this.stateEndTime = this.scene.time.now + this.recoveryDuration;
    }

    cleanupAoE() {
        if (this.aoeTween) {
            this.aoeTween.stop();
            this.aoeTween = null;
        }
        if (this.aoeBg) {
            this.aoeBg.destroy();
            this.aoeBg = null;
        }
        if (this.aoeFill) {
            this.aoeFill.destroy();
            this.aoeFill = null;
        }
    }

    doWander() {
        const now = this.scene.time.now;
        if (now > this.nextDecisionTime) {
            if (Math.random() < 0.5) {
                this.wanderVx = 0;
                this.wanderVy = 0;
            } else {
                this.wanderVx = (Math.random() - 0.5) * this.wanderSpeed;
                this.wanderVy = (Math.random() - 0.5) * this.wanderSpeed;
            }
            this.nextDecisionTime = now + Phaser.Math.Between(2000, 4000);
        }

        this.setVelocity(this.wanderVx, this.wanderVy);

        // Flip sprite based on velocity direction for 2.5D
        if (this.wanderVx !== 0) {
            this.setFlipX(this.wanderVx < -5);
        }
        
        this.setScale(1.0);
    }
    
    takeDamage(damage) {
        this.hp -= damage;
        
        // Flash alpha for Canvas2D
        this.setAlpha(0.3);
        this.scene.time.delayedCall(100, () => {
            if (this.active) {
                this.setAlpha(1);
            }
        });
        
        // Check death
        if (this.hp <= 0) {
            this.die();
        }
    }
    
    preDestroy() {
        // Ensure AoE indicators are cleaned up when dinosaur is destroyed
        this.cleanupAoE();
    }
    
    die() {
        // Cleanup AoE indicators before destroying
        this.cleanupAoE();
        
        // Drop 1-2 meat
        const meatCount = Phaser.Math.Between(1, 2);
        for (let i = 0; i < meatCount; i++) {
            const offsetX = Phaser.Math.Between(-20, 20);
            const offsetY = Phaser.Math.Between(-20, 20);
            // Emit event for loot drop - scene will handle creating LootItem
            this.scene.events.emit('dino-died', this.x + offsetX, this.y + offsetY, { id: 'meat', name: 'Daging', type: 'food' });
        }
        
        this.destroy();
    }
    
    canAttack() {
        return this.scene.time.now - this.lastAttackTime >= this.attackCooldown;
    }
    
    performAttack() {
        this.lastAttackTime = this.scene.time.now;
    }
}

export default Dinosaur;
