import LootItem from './LootItem.js';
import AnimalCatalog from '../data/AnimalCatalog.js';
import TierCatalog from '../data/TierCatalog.js';

export class Dinosaur extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, species = 'raptor') {
        const stats = AnimalCatalog.getAnimal(species);
        // Generate 2.5D Raptor texture if not exists
        const raptorTextureKey = 'dino_25d';
        if (!scene.textures.exists(raptorTextureKey)) {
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
            graphics.generateTexture(raptorTextureKey, 56, 44);
            graphics.destroy();
        }

        // Generate 2.5D Triceratops texture if not exists
        const trikeTextureKey = 'trike_25d';
        if (!scene.textures.exists(trikeTextureKey)) {
            const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
            // Shadow ellipse at feet (wider for trike)
            graphics.fillStyle(0x000000, 0.35);
            graphics.fillEllipse(34, 44, 48, 14);
            // Body (green-grey)
            graphics.fillStyle(0x5d6d7e, 1);
            graphics.beginPath();
            graphics.moveTo(10, 36);
            graphics.lineTo(18, 28);
            graphics.lineTo(50, 24);
            graphics.lineTo(56, 32);
            graphics.lineTo(52, 40);
            graphics.lineTo(14, 44);
            graphics.closePath();
            graphics.fillPath();
            // Head & Frill (large shield)
            graphics.fillStyle(0x4a6b53, 1);
            graphics.beginPath();
            graphics.moveTo(50, 24);
            graphics.lineTo(62, 16);
            graphics.lineTo(68, 22);
            graphics.lineTo(62, 30);
            graphics.closePath();
            graphics.fillPath();
            // Frill extension (back of head)
            graphics.fillStyle(0x4a6b53, 1);
            graphics.beginPath();
            graphics.moveTo(50, 24);
            graphics.lineTo(58, 12);
            graphics.lineTo(64, 18);
            graphics.lineTo(58, 26);
            graphics.closePath();
            graphics.fillPath();
            // Two white horns pointing right
            graphics.fillStyle(0xffffff, 1);
            graphics.fillTriangle(56, 18, 60, 10, 62, 16);
            graphics.fillTriangle(58, 22, 62, 14, 64, 20);
            // Thick legs
            graphics.fillStyle(0x3d5a40, 1);
            graphics.fillRect(18, 36, 10, 14);
            graphics.fillRect(30, 36, 10, 14);
            graphics.fillRect(42, 32, 10, 14);
            graphics.fillRect(52, 32, 10, 14);
            // Yellow eye
            graphics.fillStyle(0xf1c40f, 1);
            graphics.fillCircle(58, 19, 2);
            graphics.generateTexture(trikeTextureKey, 68, 52);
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

        // Pre-bake Linear Dash AoE textures (160x44)
        const dashWidth = 160;
        const dashHeight = 44;
        
        if (!scene.textures.exists('aoe_rect_bg')) {
            const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
            graphics.lineStyle(2, 0xe74c3c, 0.85);
            graphics.fillStyle(0xe74c3c, 0.15);
            graphics.fillRect(0, 0, dashWidth, dashHeight);
            graphics.strokeRect(0, 0, dashWidth, dashHeight);
            graphics.generateTexture('aoe_rect_bg', dashWidth, dashHeight);
            graphics.destroy();
        }
        
        if (!scene.textures.exists('aoe_rect_fill')) {
            const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
            graphics.fillStyle(0xe74c3c, 0.4);
            graphics.fillRect(0, 0, dashWidth, dashHeight);
            graphics.generateTexture('aoe_rect_fill', dashWidth, dashHeight);
            graphics.destroy();
        }

        // super() MUST be first statement that accesses this
        super(scene, x, y, stats.textureKey);
        
        scene.add.existing(this);
        scene.physics.add.existing(this);
        
        this.setCollideWorldBounds(true);
        this.setDrag(100);
        // Origin at feet
        this.setOrigin(0.5, 0.85);
        
        // Species-specific stats from catalog
        this.species = stats.id;
        this.body.setSize(stats.hitbox.width, stats.hitbox.height);
        this.body.setOffset(stats.hitbox.offsetX, stats.hitbox.offsetY);
        
        this.maxHp = stats.maxHp;
        this.hp = stats.maxHp;
        this.wanderSpeed = stats.wanderSpeed;
        this.chaseSpeed = stats.chaseSpeed;
        this.aggroRadius = stats.aggroRadius;
        this.attackRange = stats.attackRange;
        this.attackDamage = stats.attackDamage;
        this.chargeDuration = stats.chargeDuration;
        this.recoveryDuration = stats.recoveryDuration;
        this.attackPattern = stats.attackPattern;
        this.activeAttackPattern = stats.attackPattern;
        this.bossAttackStep = 0;
        this.isBoss = Boolean(stats.isBoss);
        this.dashDuration = stats.dashDuration || (this.isBoss ? 420 : 0);
        this.dashSpeed = stats.dashSpeed || (this.isBoss ? 460 : 0);
        this.meatDropCount = stats.meatDropCount;
        this.drops = stats.drops;
        this.bossName = stats.name || 'Alpha Dino';
        this.baseScale = stats.scale || 1.0;
        this.baseTint = stats.tint || null;
        this.guaranteedTier = stats.guaranteedTier || null;
        this.isEnraged = false;
        this.setScale(this.baseScale);
        if (this.baseTint !== null) {
            this.setTint(this.baseTint);
        }
        
        this.attackCooldown = 1200;
        this.lastAttackTime = -2000;
        
        // Zero-allocation AI properties
        this.nextDecisionTime = 0;
        this.wanderVx = 0;
        this.wanderVy = 0;
        
        // State Machine for Telegraphed AoE Attack
        this.aiState = 'WANDER'; // 'WANDER', 'CHASE', 'CHARGING', 'DASHING', 'RECOVERY'
        this.stateEndTime = 0;
        this.aoeTargetX = 0;
        this.aoeTargetY = 0;
        this.aoeBg = null;
        this.aoeFill = null;
        this.aoeTween = null;
        
        // Store aoeRadius as instance property AFTER super()
        this.aoeRadius = aoeRadius;
        this.dashAngle = 0;
        this.hasHitDuringDash = false;
        this.aggroText = null;
        this.isDead = false;

        this._losLine = new Phaser.Geom.Line();
        this._losRect = new Phaser.Geom.Rectangle();
    }

    isBlockedByFence(x1, y1, x2, y2) {
        const structures = this.scene?.structuresGroup?.getChildren?.();
        if (!structures || structures.length === 0) return false;

        this._losLine.setTo(x1, y1, x2, y2);
        for (let i = 0; i < structures.length; i++) {
            const s = structures[i];
            if (!s || !s.active || s.isDepleted) continue;
            if (s.type === 'fence' || (s.type === 'gate' && !s.isOpen)) {
                this._losRect.setTo(s.x - 24, s.y - 24, 48, 26);
                if (Phaser.Geom.Intersects.LineToRectangle(this._losLine, this._losRect)) {
                    return true;
                }
            }
        }
        return false;
    }
    
    updateAI(player) {
        if (!this.active || !this.body || this.isDead) return;
        if (!player || !player.active || player.isDead) {
            this.cleanupAoE();
            this.aiState = 'WANDER';
            this.doWander();
            return;
        }

        const now = this.scene.time.now;

        if (this.aggroText) {
            this.aggroText.setPosition(this.x, this.y - 65);
        }

        // STATE: CHARGING - Stay still, show indicator, then execute attack
        if (this.aiState === 'CHARGING') {
            this.setVelocity(0, 0);
            if (now >= this.stateEndTime) {
                this.executeAoEAttack(player);
            }
            return;
        }

        // STATE: DASHING - Linear dash attack (Triceratops)
        if (this.aiState === 'DASHING') {
            // Check collision with player during dash
            if (!this.hasHitDuringDash) {
                const hitDist = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
                if (hitDist <= 42 && !this.isBlockedByFence(this.x, this.y, player.x, player.y)) {
                    this.hasHitDuringDash = true;
                    if (typeof player.takeDamage === 'function') {
                        player.takeDamage(this.attackDamage);
                        if (this.scene.cameras && this.scene.cameras.main) {
                            this.scene.cameras.main.shake(120, 0.005);
                        }
                    }
                    if (this.scene.healthBar) {
                        this.scene.healthBar.setValue(player.hp, player.maxHp, player.hunger, player.maxHunger);
                    }
                    if (this.scene.showFloatingText) {
                        this.scene.showFloatingText(player.x, player.y - 15, `-${this.attackDamage}`, '#ff4444');
                    }
                }
            }
            
            if (now >= this.stateEndTime) {
                this.setVelocity(0, 0);
                if (!this.hasHitDuringDash && this.scene.showFloatingText) {
                    this.scene.showFloatingText(player.x, player.y - 15, 'DODGE!', '#3498db');
                }
                this.aiState = 'RECOVERY';
                this.stateEndTime = this.scene.time.now + this.recoveryDuration;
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

        // STATE: ALERT - Warning delay with exclamation mark before chasing
        if (this.aiState === 'ALERT') {
            this.setVelocity(0, 0);
            if (now >= this.stateEndTime) {
                const tcAlert = this.scene && (this.scene.timeCycle || this.scene.timeCycleSystem);
                let isNightAlert = false;
                if (tcAlert) {
                    if (typeof tcAlert.isNight === 'function') {
                        isNightAlert = tcAlert.isNight();
                    } else if (typeof tcAlert.dayTimerMs === 'number' && typeof tcAlert.dayCycleDuration === 'number') {
                        const p = (tcAlert.dayTimerMs % tcAlert.dayCycleDuration) / tcAlert.dayCycleDuration;
                        isNightAlert = p >= 0.6 || p < 0.1;
                    }
                }
                const currentAggro = isNightAlert ? this.aggroRadius * 1.3 : this.aggroRadius;
                const currentDist = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
                if (currentDist <= currentAggro) {
                    this.aiState = 'CHASE';
                } else {
                    this.aiState = 'WANDER';
                }
            }
            return;
        }

        const dist = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);

        const currentAttackRange = this.isBoss && this.bossAttackStep === 1 ? 165 : this.attackRange;

        // Enter CHARGING state when player in attack range
        if (dist <= currentAttackRange && !this.isBlockedByFence(this.x, this.y, player.x, player.y)) {
            this.startCharge(player);
            return;
        }

        // CHASE state (enhanced aggressiveness at night)
        const tc = this.scene && (this.scene.timeCycle || this.scene.timeCycleSystem);
        let isNight = false;
        if (tc) {
            if (typeof tc.isNight === 'function') {
                isNight = tc.isNight();
            } else if (typeof tc.dayTimerMs === 'number' && typeof tc.dayCycleDuration === 'number') {
                const p = (tc.dayTimerMs % tc.dayCycleDuration) / tc.dayCycleDuration;
                isNight = p >= 0.6 || p < 0.1;
            }
        }
        const effectiveAggro = isNight ? this.aggroRadius * 1.3 : this.aggroRadius;
        const effectiveChaseSpeed = isNight ? this.chaseSpeed * 1.2 : this.chaseSpeed;

        if (dist <= effectiveAggro) {
            if (this.isBlockedByFence(this.x, this.y, player.x, player.y)) {
                this.aiState = 'WANDER';
                this.doWander();
                return;
            }
            if (this.aiState === 'WANDER') {
                this.aiState = 'ALERT';
                this.stateEndTime = now + 700; // 700ms warning delay
                this.showAggroIndicator();
                this.setVelocity(0, 0);
                return;
            }
            this.aiState = 'CHASE';
            this.setScale(this.baseScale * 1.08);
            this.scene.physics.moveToObject(this, player, effectiveChaseSpeed);
            // Flip sprite based on velocity direction for 2.5D
            this.setFlipX(this.body.velocity.x < -5);
            return;
        } else {
            if (this.aiState === 'CHASE') {
                this.aiState = 'WANDER';
            }
        }

        // WANDER state
        this.aiState = 'WANDER';
        this.doWander();
    }

    startCharge(player) {
        this.aiState = 'CHARGING';
        this.setVelocity(0, 0);
        this.stateEndTime = this.scene.time.now + this.chargeDuration;

        if (this.isBoss) {
            const bossPatterns = ['CIRCLE_BITE', 'LINE_DASH', 'BOSS_ROAR'];
            this.activeAttackPattern = bossPatterns[this.bossAttackStep];
            this.bossAttackStep = (this.bossAttackStep + 1) % 3;
        } else {
            this.activeAttackPattern = this.attackPattern;
        }
        
        // Cleanup any existing indicators
        this.cleanupAoE();
        
        if (this.activeAttackPattern === 'CIRCLE_BITE') {
            // Raptor: Circle AoE at player position
            this.aoeTargetX = player.x;
            this.aoeTargetY = player.y;
            
            // Face the target during charge
            this.setFlipX(player.x < this.x);
            
            // Create background indicator (outline) - depth 5
            this.aoeBg = this.scene.add.image(this.aoeTargetX, this.aoeTargetY, 'aoe_bg').setDepth(5);
            if (this.isBoss) {
                this.aoeBg.setScale(1.35);
            }
            
            // Create fill indicator (animates from small to full) - depth 6
            this.aoeFill = this.scene.add.image(this.aoeTargetX, this.aoeTargetY, 'aoe_fill').setDepth(6).setScale(0.05);
            
            // Animate fill expanding
            this.aoeTween = this.scene.tweens.add({
                targets: this.aoeFill,
                scaleX: this.isBoss ? 1.35 : 1,
                scaleY: this.isBoss ? 1.35 : 1,
                duration: this.chargeDuration - 50,
                ease: 'Linear'
            });
        } else if (this.activeAttackPattern === 'LINE_DASH') {
            // Triceratops: Linear dash from dino position toward player
            this.dashAngle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
            
            // Face the dash direction
            this.setFlipX(Math.cos(this.dashAngle) < 0);
            
            // Create linear indicator from dino position
            this.aoeBg = this.scene.add.image(this.x, this.y, 'aoe_rect_bg')
                .setOrigin(0, 0.5)
                .setRotation(this.dashAngle)
                .setDepth(5);
            if (this.isBoss) {
                this.aoeBg.setScale(1.25, 1);
            }
            
            this.aoeFill = this.scene.add.image(this.x, this.y, 'aoe_rect_fill')
                .setOrigin(0, 0.5)
                .setRotation(this.dashAngle)
                .setScale(0.02, 1)
                .setDepth(6);
            
            // Animate fill expanding along X axis
            this.aoeTween = this.scene.tweens.add({
                targets: this.aoeFill,
                scaleX: this.isBoss ? 1.25 : 1,
                duration: this.chargeDuration - 50,
                ease: 'Linear'
            });
        } else if (this.activeAttackPattern === 'BOSS_ROAR') {
            this.aoeBg = this.scene.add.image(this.x, this.y, 'aoe_bg').setDepth(5);
            this.aoeBg.setScale(1.85);
            this.aoeFill = this.scene.add.image(this.x, this.y, 'aoe_fill').setDepth(6).setScale(0.05);
            this.aoeTween = this.scene.tweens.add({
                targets: this.aoeFill,
                scaleX: 1.85,
                scaleY: 1.85,
                duration: this.chargeDuration - 50,
                ease: 'Linear'
            });
            this.scene.showFloatingText?.(this.x, this.y - 45, '🗣️ AUMAN PURBA!', '#f1c40f');
        }
    }

    executeAoEAttack(player) {
        this.cleanupAoE();
        
        if (this.activeAttackPattern === 'CIRCLE_BITE') {
            // Raptor: Circle AoE bite
            // Lunge/flash effect
            this.setScale(this.baseScale * 1.2);
            this.setAlpha(0.6);
            this.scene.time.delayedCall(120, () => {
                if (this.active) {
                    this.setScale(this.baseScale);
                    this.setAlpha(1);
                }
            });
            
            // Check if player is still in the AoE zone
            const hitDist = Phaser.Math.Distance.Between(player.x, player.y, this.aoeTargetX, this.aoeTargetY);
            
            const hitRadius = this.isBoss ? this.aoeRadius * 1.35 : this.aoeRadius;
            const blockedByFence = this.isBlockedByFence(this.x, this.y, player.x, player.y);
            if (hitDist <= hitRadius && !blockedByFence) {
                // Player hit!
                if (typeof player.takeDamage === 'function') {
                    player.takeDamage(this.attackDamage);
                    if (this.scene.cameras && this.scene.cameras.main) {
                        this.scene.cameras.main.shake(this.isBoss ? 200 : 120, this.isBoss ? 0.009 : 0.005);
                    }
                }
                if (this.scene.healthBar) {
                    this.scene.healthBar.setValue(player.hp, player.maxHp, player.hunger, player.maxHunger);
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
        } else if (this.activeAttackPattern === 'LINE_DASH') {
            // Triceratops: Linear dash charge
            this.aiState = 'DASHING';
            this.hasHitDuringDash = false;
            this.stateEndTime = this.scene.time.now + this.dashDuration;
            const dashSpeed = this.isEnraged ? Math.round(this.dashSpeed * 1.15) : this.dashSpeed;
            this.scene.physics.velocityFromRotation(this.dashAngle, dashSpeed, this.body.velocity);
        } else if (this.activeAttackPattern === 'BOSS_ROAR') {
            const roarRadius = this.aoeRadius * 1.85;
            const roarDist = Phaser.Math.Distance.Between(player.x, player.y, this.x, this.y);
            const blockedByFence = this.isBlockedByFence(this.x, this.y, player.x, player.y);

            if (roarDist <= roarRadius && !blockedByFence) {
                const roarDmg = Math.max(1, Math.round(this.attackDamage * 0.5));
                if (typeof player.takeDamage === 'function') {
                    player.takeDamage(roarDmg);
                }
                if (this.scene.healthBar) {
                    this.scene.healthBar.setValue(player.hp, player.maxHp, player.hunger, player.maxHunger);
                }
                if (this.scene.cameras && this.scene.cameras.main) {
                    this.scene.cameras.main.shake(240, 0.012);
                }

                const knockbackAngle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
                const worldBounds = this.scene.physics?.world?.bounds;
                const worldWidth = worldBounds?.width || 2000;
                const worldHeight = worldBounds?.height || 2000;

                const stepDistances = [15, 30, 45, 60, 65];
                let safeX = player.x;
                let safeY = player.y;

                for (const d of stepDistances) {
                    const candX = Phaser.Math.Clamp(player.x + Math.cos(knockbackAngle) * d, 40, worldWidth - 40);
                    const candY = Phaser.Math.Clamp(player.y + Math.sin(knockbackAngle) * d, 40, worldHeight - 40);

                    if (this.isBlockedByFence(player.x, player.y, candX, candY)) {
                        break;
                    }

                    let blocked = false;
                    const checkGroups = [
                        this.scene.resourceNodes,
                        this.scene.structuresGroup,
                        this.scene.stashGroup
                    ];

                    for (const group of checkGroups) {
                        if (!group || !group.getChildren) continue;
                        for (const obj of group.getChildren()) {
                            if (!obj || !obj.active) continue;
                            if (obj.type === 'gate' && obj.isOpen) continue;
                            if (group === this.scene.stashGroup && obj.stashType !== 'chest') continue;

                            if (Math.hypot(candX - obj.x, candY - obj.y) < 36) {
                                blocked = true;
                                break;
                            }
                        }
                        if (blocked) break;
                    }

                    if (blocked) break;
                    safeX = candX;
                    safeY = candY;
                }

                player.setPosition(safeX, safeY);
                player.cancelGathering?.();
                this.scene.showFloatingText?.(player.x, player.y - 15, '-' + roarDmg + ' TERPENTAL!', '#ff4444');
            } else {
                this.scene.showFloatingText?.(player.x, player.y - 15, 'DODGE!', '#3498db');
            }

            this.aiState = 'RECOVERY';
            this.stateEndTime = this.scene.time.now + this.recoveryDuration;
        }
    }

    showAggroIndicator() {
        if (this.aggroText || !this.scene || !this.scene.add) return;
        this.aggroText = this.scene.add.text(this.x, this.y - 55, '!', {
            fontSize: '22px',
            fontStyle: 'bold',
            fill: '#ffff33',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5, 0.5).setDepth(20);

        this.scene.tweens.add({
            targets: this.aggroText,
            y: this.y - 72,
            alpha: { from: 1, to: 0.2 },
            duration: 700,
            onComplete: () => {
                if (this.aggroText) {
                    this.aggroText.destroy();
                    this.aggroText = null;
                }
            }
        });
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
        if (this.aggroText) {
            this.aggroText.destroy();
            this.aggroText = null;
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
        
        this.setScale(this.baseScale);
    }
    
    takeDamage(damage) {
        if (this.isDead) return;
        this.hp -= damage;

        if (this.isBoss && !this.isEnraged && this.hp > 0 && this.hp <= this.maxHp * 0.5) {
            this.isEnraged = true;
            this.chaseSpeed = Math.round(this.chaseSpeed * 1.25);
            this.chargeDuration = Math.round(this.chargeDuration * 0.78);
            this.setTint(0xff1111);
            this.scene.cameras?.main?.shake(200, 0.008);
            this.scene.showFloatingText?.(this.x, this.y - 45, '🔥 ALPHA MURKA!', '#ff4757');
        }
        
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
        if (this.isDead) return;
        this.isDead = true;
        this.cleanupAoE();
        this.setVelocity(0, 0);
        if (this.body) this.body.enable = false; // Matikan fisik agar tidak menabrak player saat sekarat

        const currentScene = this.scene;
        const deathX = this.x;
        const deathY = this.y;
        const dropsToSpawn = this.drops || [{ id: 'meat', name: 'Daging', count: this.meatDropCount || 1 }];

        if (!currentScene) {
            this.destroy();
            return;
        }

        if (this.isBoss && currentScene.bossBar) currentScene.bossBar.hide();
        if (this.isBoss && currentScene.spawningSystem && typeof currentScene.spawningSystem.onBossDefeated === 'function') {
            currentScene.spawningSystem.onBossDefeated();
        }

        currentScene.tweens.add({
            targets: this,
            scaleY: 0.15,
            scaleX: 1.25,
            alpha: 0,
            duration: 320,
            ease: 'Power2',
            onComplete: () => {
                if (currentScene && currentScene.lootGroup) {
                    dropsToSpawn.forEach(dropInfo => {
                        const count = dropInfo.count || 1;
                        let quality;
                        if (this.isBoss && this.guaranteedTier) {
                            const isJackpot = Math.random() < 0.01;
                            quality = isJackpot ? 5 : this.guaranteedTier;
                            if (currentScene.showFloatingText) {
                                const text = isJackpot ? '✨ FLAWLESS! T5' : '👑 BOSS KALAH!';
                                const color = isJackpot ? '#f1c40f' : '#9b59b6';
                                currentScene.showFloatingText(deathX, deathY - 30, text, color);
                            }
                        } else {
                            const level = currentScene.dangerLevel || 1;
                            const dropRoll = TierCatalog.rollHarvestTier(level);
                            quality = dropRoll.tier;
                            if (dropRoll.isJackpot && currentScene.showFloatingText) {
                                currentScene.showFloatingText(deathX, deathY - 30, '✨ FLAWLESS! ' + dropRoll.tierData.badge, '#f1c40f');
                            }
                        }
                        for (let i = 0; i < count; i++) {
                            const ox = (Math.random() - 0.5) * 20;
                            const oy = (Math.random() - 0.5) * 20;
                            const loot = new LootItem(
                                currentScene,
                                deathX + ox,
                                deathY + oy,
                                { id: dropInfo.id, name: dropInfo.name, quality }
                            );
                            currentScene.lootGroup.add(loot);
                        }
                    });
                }
                this.destroy();
            }
        });
    }
    
    canAttack() {
        return this.scene.time.now - this.lastAttackTime >= this.attackCooldown;
    }
    
    performAttack() {
        this.lastAttackTime = this.scene.time.now;
    }
}

export default Dinosaur;
