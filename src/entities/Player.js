export class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        // Generate 2.5D Survivor texture if not exists
        const textureKey = 'player_25d';
        if (!scene.textures.exists(textureKey)) {
            const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
            // Shadow ellipse at feet (alpha 0.35)
            graphics.fillStyle(0x000000, 0.35);
            graphics.fillEllipse(20, 50, 26, 10);
            // Boots & legs (dark)
            graphics.fillStyle(0x1a1a2e, 1);
            graphics.fillRect(12, 38, 8, 14);  // left leg
            graphics.fillRect(20, 38, 8, 14);  // right leg
            graphics.fillRect(10, 36, 20, 4);  // boots base
            // Torso - survival jacket blue (#2980b9)
            graphics.fillStyle(0x2980b9, 1);
            graphics.fillRect(8, 18, 24, 22);  // main torso
            // Small brown backpack on back (right side when facing right)
            graphics.fillStyle(0x5d4037, 1);
            graphics.fillRect(28, 20, 8, 16);
            graphics.fillStyle(0x4e342e, 1);
            graphics.fillRect(29, 22, 6, 4);   // backpack flap
            // Head - skin tone
            graphics.fillStyle(0xf5cba7, 1);
            graphics.fillCircle(20, 14, 10);
            // Hair / cap (dark)
            graphics.fillStyle(0x2c1810, 1);
            graphics.fillEllipse(20, 8, 14, 8); // cap brim
            graphics.fillRect(13, 6, 14, 6);    // cap crown
            graphics.generateTexture(textureKey, 40, 56);
            graphics.destroy();
        }

        // Pre‑bake gear textures if they don't exist yet
        if (!scene.textures.exists('gear_axe')) {
            const g = scene.make.graphics({ x: 0, y: 0, add: false });
            // Brown wooden handle (diagonal)
            g.fillStyle(0x8b4513, 1);
            g.fillRect(4, 12, 12, 4);
            // Gray stone axe head
            g.fillStyle(0x808080, 1);
            g.fillRect(12, 8, 6, 8);
            g.generateTexture('gear_axe', 20, 20);
            g.destroy();
        }
        if (!scene.textures.exists('gear_spear')) {
            const g2 = scene.make.graphics({ x: 0, y: 0, add: false });
            // Brown wooden shaft
            g2.fillStyle(0x8b4513, 1);
            g2.fillRect(0, 4, 32, 2);
            // Light gray spear tip
            g2.fillStyle(0xd3d3d3, 1);
            g2.fillTriangle(30, 0, 32, 5, 30, 10);
            g2.generateTexture('gear_spear', 32, 10);
            g2.destroy();
        }
        // Torch glow texture for light aura
        if (!scene.textures.exists('torch_glow')) {
            const g3 = scene.make.graphics({ x: 0, y: 0, add: false });
            // Radial gradient glow (approximated with circles)
            g3.fillStyle(0xffaa00, 0.6);
            g3.fillCircle(32, 32, 32);
            g3.fillStyle(0xff8800, 0.4);
            g3.fillCircle(32, 32, 24);
            g3.fillStyle(0xffcc44, 0.3);
            g3.fillCircle(32, 32, 16);
            g3.generateTexture('torch_glow', 64, 64);
            g3.destroy();
        }
        // Torch gear texture
        if (!scene.textures.exists('gear_torch')) {
            const g4 = scene.make.graphics({ x: 0, y: 0, add: false });
            // Brown wooden handle
            g4.fillStyle(0x8b4513, 1);
            g4.fillRect(6, 10, 8, 14);
            // Flame
            g4.fillStyle(0xff6600, 1);
            g4.fillTriangle(10, 10, 14, 2, 18, 10);
            g4.fillStyle(0xffaa00, 1);
            g4.fillTriangle(11, 10, 14, 4, 17, 10);
            g4.fillStyle(0xffff00, 1);
            g4.fillTriangle(12, 10, 14, 6, 16, 10);
            g4.generateTexture('gear_torch', 24, 24);
            g4.destroy();
        }

        super(scene, x, y, textureKey);
        
        // Weapon sprite (hidden by default)
        this.weaponSprite = scene.add.image(x, y - 22, 'gear_spear')
            .setDepth(this.depth + 0.5)
            .setVisible(false);
        
        // Torch light aura sprite
        this.torchLight = scene.add.image(x, y - 20, 'torch_glow')
            .setDepth(905)
            .setAlpha(0);
        // Flicker tween for torch flame
        this.torchFlickerTween = scene.tweens.add({
            targets: this.torchLight,
            scale: { from: 0.96, to: 1.04 },
            duration: 300,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        this.torchFlickerTween.pause(); // Start paused, resume when torch equipped at night
        
        this.isSwinging = false;
        
        scene.add.existing(this);
        scene.physics.add.existing(this);
        
        this.setCollideWorldBounds(true);
        // Hitbox only at feet area for 2.5D
        this.body.setSize(22, 14);
        this.body.setOffset(9, 38);
        // Origin at feet (bottom center)
        this.setOrigin(0.5, 0.88);
        
        this.speed = 200;
        this.baseSpeed = 200;
        this.interactionRange = 60;
        
        // Fase kedinginan progresif (0: Normal, 1: Cold, 2: Freezing, 3: Frostbite)
        this.coldPhase = 0;
        
        // Health system
        this.maxHp = 100;
        this.hp = 100;
        this.isDead = false;
        
        // Hunger system
        this.maxHunger = 100;
        this.hunger = 100;
        
        // Equipment system
        this.equippedWeapon = null;
        this.equippedArmor = null;
        this.equippedWeaponQuality = 1;
        this.equippedArmorQuality = 1;
        this.harvestPower = 1;
        this.attackDamage = 5;
        this.defense = 0;
        this.baseTint = 0x0088ff;
        
        // Gathering state (Durango-style)
        this.isGathering = false;
        this.gatherBarBg = null;
        this.gatherBarFill = null;
        this.gatherTween = null;
        
        // Auto-approach state
        this.autoApproachTarget = null;
        this.autoApproachRange = this.interactionRange;
        this.autoApproachCallback = null;
        
        // Multi-Click Gathering Queue
        this.gatherQueue = [];        // Array of { node, resourceItem, onComplete }
        this.activeGather = null;     // Currently executing gather task
        this.queueIcons = [];         // GameObjects for queue icons above player
    }

    move(vector, speed) {
        // Cancel gathering if player moves manually
        if ((this.isGathering || this.autoApproachTarget) && (vector.x !== 0 || vector.y !== 0)) {
            this.cancelGathering();
        }
        
        if (vector.x === 0 && vector.y === 0) {
            // PENTING: Hanya set velocity 0 jika TIDAK sedang auto-approach
            // (agar tidak menimpa kecepatan jalan otomatis)
            if (!this.autoApproachTarget) {
                this.setVelocity(0, 0);
            }
        } else {
            // Fase kedinginan >= 2 (Freezing/Frostbite): gerak melambat 50%
            const effectiveSpeed = this.coldPhase >= 2 ? (speed || this.speed) * 0.5 : speed;
            this.setVelocity(vector.x * effectiveSpeed, vector.y * effectiveSpeed);
            // Flip character horizontally based on movement direction
            if (vector.x < -0.1) {
                this.setFlipX(true);
            } else if (vector.x > 0.1) {
                this.setFlipX(false);
            }
        }
    }
    
    playGatherAnimation() {
        // Quick rotation and position tweak as visual feedback
        this.scene.tweens.add({
            targets: this,
            angle: 30,
            x: this.x + 5,
            duration: 75,
            yoyo: true,
            ease: 'Power2',
            onComplete: () => {
                this.angle = 0;
            }
        });
        
        // Also flash white briefly
        this.scene.tweens.add({
            targets: this,
            tint: 0xffffff,
            duration: 75,
            yoyo: true,
            ease: 'Power2'
        });
    }
    
    takeDamage(amount) {
        if (this.isDead) return;
        
        // Kurangi damage berdasarkan defense
        const finalDamage = Math.max(1, amount - this.defense);
        
        if (this.isGathering) {
            this.cancelGathering();
        }
        
        this.hp = Math.max(0, this.hp - finalDamage);
        
        // Flash alpha for Canvas2D
        this.setAlpha(0.3);
        this.scene.time.delayedCall(120, () => {
            if (this.active) {
                this.setAlpha(1);
            }
        });
        
        // Check death
        if (this.hp <= 0) {
            this.hp = 0;
            this.isDead = true;
            this.setVelocity(0, 0);
            this.cancelGathering();
            if (this.scene.onPlayerDeath) {
                this.scene.onPlayerDeath();
            }
        }
        
        // Emit event for health bar update
        this.scene.events.emit('player-health-changed', this.hp, this.maxHp);
    }
    
    die() {
        this.isDead = true;
        this.setVelocity(0, 0);
        this.setTint(0x333333);
        // Hide torch light on death
        if (this.torchLight) {
            this.torchLight.setAlpha(0);
        }
        if (this.torchFlickerTween) {
            this.torchFlickerTween.pause();
        }
        // Could add death animation here
        this.scene.events.emit('player-died');
    }
    
    attack(targetDino) {
        if (this.isDead) return;
        
        // Weapon swing animation
        if (this.weaponSprite) {
            this.isSwinging = true;
            const dir = this.flipX ? -1 : 1;
            this.weaponSprite.setVisible(true);
            this.weaponSprite.setPosition(this.x + dir * 14, this.y - 22);
            this.weaponSprite.setAngle(0);
            if (this._weaponTween) this._weaponTween.stop();
            this._weaponTween = this.scene.tweens.add({
                targets: this.weaponSprite,
                x: this.x + dir * 32,
                angle: dir * 35,
                scaleX: 1.25,
                scaleY: 1.25,
                duration: 120,
                yoyo: true,
                onComplete: () => {
                    this.isSwinging = false;
                    if (this.weaponSprite && this.weaponSprite.active) {
                        this.weaponSprite.setAngle(0);
                        this.weaponSprite.setScale(1);
                    }
                }
            });
        }

        // Deal damage to dinosaur using current attackDamage
        targetDino.takeDamage(this.attackDamage);
    }
    
    getEquippedId() {
        if (this.attackDamage > 5) return 'stone_spear';
        if (this.harvestPower > 1) return 'stone_axe';
        return null;
    }


    refreshGear() {
        const wq = Math.max(1, Math.min(5, this.equippedWeaponQuality || 1));
        const aq = Math.max(1, Math.min(5, this.equippedArmorQuality || 1));

        // Reset stat dasar & hitung bonus dinamis berdasarkan Tier (1-5)
        this.harvestPower = 1;
        this.attackDamage = 5;
        this.defense = this.equippedArmor ? (2 + aq * 2) : 0; // Tier 1 = 4, Tier 5 = 12

        if (this.equippedWeapon === 'stone_spear') {
            this.attackDamage = 10 + wq * 3; // Tier 1 = 13, Tier 5 = 25
        } else if (this.equippedWeapon === 'stone_axe') {
            this.harvestPower = Number((1.1 + wq * 0.25).toFixed(2)); // Tier 1 = 1.35x, Tier 5 = 2.35x
        } else if (this.equippedWeapon === 'torch') {
            this.attackDamage = 6; // Torch can be used for emergency melee but low damage
        }

        // Terapkan tint ke player dan weaponSprite secara konsisten
        let tintColor = null;
        if (this.equippedWeapon === 'stone_spear') {
            tintColor = 0xffaa00;
        } else if (this.equippedWeapon === 'stone_axe') {
            tintColor = 0x00ffaa;
        } else if (this.equippedWeapon === 'torch') {
            tintColor = 0xffbe76; // Warm torch tint
        } else if (this._isCold) {
            tintColor = 0x88ccff; // Efek kedinginan (biru)
        }

        if (tintColor !== null) {
            this.setTint(tintColor);
            if (this.weaponSprite) this.weaponSprite.setTint(tintColor);
        } else {
            this.clearTint();
            if (this.weaponSprite) this.weaponSprite.clearTint();
        }

        this.updateWeaponVisual();
    }

    setColdEffect(isCold) {
        this._isCold = isCold;
        this.refreshGear();
    }

    setColdPhase(phase) {
        if (this.coldPhase === phase) return;
        this.coldPhase = phase;
        this.isCold = phase > 0;
        this._isCold = phase > 0;
        this.refreshGear();
    }

    equip(gearId) {
        if (gearId === 'stone_spear' || gearId === 'stone_axe') {
            this.equippedWeapon = gearId;
        } else if (gearId === 'leather_armor') {
            this.equippedArmor = 'leather_armor';
        }
        this.refreshGear();
    }

    unequip() {
        this.equippedWeapon = null;
        this.refreshGear();
    }
    
    heal(amount) {
        if (this.isDead) return;
        
        this.hp = Math.min(this.maxHp, this.hp + amount);
        
        // Floating text for heal
        if (this.scene.showFloatingText) {
            this.scene.showFloatingText(this.x, this.y - 44, '+' + amount + ' HP', '#2ecc71');
        }
        
        // Emit event for health bar update
        this.scene.events.emit('player-health-changed', this.hp, this.maxHp);
    }
    
    eat(amount) {
        if (this.isDead) return;
        
        this.hunger = Math.min(this.maxHunger, this.hunger + amount);
        
        // Floating text for hunger
        if (this.scene.showFloatingText) {
            this.scene.showFloatingText(this.x, this.y - 24, '+' + amount + ' Lapar', '#f39c12');
        }
        
        // Emit event for health bar update (includes hunger)
        this.scene.events.emit('player-health-changed', this.hp, this.maxHp, this.hunger, this.maxHunger);
    }

    // Update weapon sprite visibility / texture based on current equipment
    updateWeaponVisual() {
        if (this.isDead) {
            this.weaponSprite.setVisible(false);
            if (this.torchLight) this.torchLight.setAlpha(0);
            return;
        }
        if (this.equippedWeapon === 'torch') {
            this.weaponSprite.setTexture('gear_torch');
            this.weaponSprite.setVisible(!this.isDead);
        } else if (this.attackDamage > 5) {
            this.weaponSprite.setTexture('gear_spear');
            this.weaponSprite.setVisible(true);
        } else if (this.harvestPower > 1) {
            this.weaponSprite.setTexture('gear_axe');
            this.weaponSprite.setVisible(true);
        } else {
            this.weaponSprite.setVisible(false);
        }
        if (this.isSwinging) return;
        this.weaponSprite.setPosition(this.x + (this.flipX ? -14 : 14), this.y - 22);
        this.weaponSprite.setFlipX(this.flipX);
        this.weaponSprite.setDepth(this.depth + 0.5);
        
        // Sync torch light position and visibility
        if (this.torchLight) {
            this.torchLight.setPosition(this.x, this.y - 20);
            const isNight = this.scene.timeCycle?.isNight?.() ?? false;
            const hasTorchEquipped = this.equippedWeapon === 'torch';
            if (hasTorchEquipped && isNight) {
                this.torchLight.setAlpha(0.85);
                if (this.torchFlickerTween && this.torchFlickerTween.paused) {
                    this.torchFlickerTween.resume();
                }
            } else {
                this.torchLight.setAlpha(0);
                if (this.torchFlickerTween && !this.torchFlickerTween.paused) {
                    this.torchFlickerTween.pause();
                }
            }
        }
    }

    preDestroy() {
        // Clean up torch light and tween
        if (this.torchLight) {
            this.torchLight.destroy();
            this.torchLight = null;
        }
        if (this.torchFlickerTween) {
            this.torchFlickerTween.stop();
            this.torchFlickerTween = null;
        }
        // Clean up weapon sprite
        if (this.weaponSprite) {
            this.weaponSprite.destroy();
            this.weaponSprite = null;
        }
        this.cleanupGatherUI();
    }

    respawn(x, y) {
        // Guard: hindari TypeError saat scene dalam transit restart
        if (!this.scene || !this.scene.time) return;
        this.setPosition(x, y);
        this.setVelocity(0, 0);
        this.hp = this.maxHp;
        this.hunger = this.maxHunger;
        this.isDead = false;
        this.coldPhase = 0;
        this.isCold = false;
        this._isCold = false;
        this.isGathering = false;
        this.autoApproachTarget = null;
        this.autoApproachCallback = null;
        this.autoApproachRange = this.interactionRange;
        this.autoApproachStartTime = 0;
        this.lastApproachDist = Infinity;
        this.stuckApproachSince = 0;
        this.gatherQueue = [];
        this.activeGather = null;
        this.cleanupGatherUI();
        this.refreshGear();
        this.setAlpha(1);
    }
    
    // Get count of queued gathers for a specific node and resource
    getQueuedCount(node, resourceId) {
        let count = 0;
        
        // Count in queue
        for (const task of this.gatherQueue) {
            if (task.node === node && task.resourceItem.id === resourceId) {
                count++;
            }
        }
        
        // Count active gather if same node and resource
        if (this.activeGather && 
            this.activeGather.node === node && 
            this.activeGather.resourceItem.id === resourceId) {
            count++;
        }
        
        return count;
    }
    
    approachTarget(target, range = 80, onArrive = null) {
        if (this.isDead || !target) return;

        this.isGathering = false;
        this.gatherQueue = [];
        this.activeGather = null;
        this.cleanupGatherUI();

        this.autoApproachTarget = target;
        this.autoApproachRange = range;
        this.autoApproachCallback = onArrive;
        this.autoApproachStartTime = this.scene.time ? this.scene.time.now : Date.now();
        this.lastApproachDist = Infinity;
        this.stuckApproachSince = 0;
    }

    // Add a gather task to the queue
    enqueueGather(node, resourceItem, onComplete) {
        this.autoApproachRange = this.interactionRange;
        this.autoApproachCallback = null;
        this.gatherQueue.push({ node, resourceItem, onComplete });
        
        // Hitung jarak ke node
        const dist = Phaser.Math.Distance.Between(this.x, this.y, node.x, node.y);
        
        if (dist > this.interactionRange) {
            // Jauh: set auto-approach target, JANGAN panggil processNextGather() dulu
            this.autoApproachTarget = node;
            this.autoApproachStartTime = this.scene.time ? this.scene.time.now : Date.now();
            this.lastApproachDist = Infinity;
            this.stuckApproachSince = 0;
            this.renderQueueIcons(); // ikon antrian langsung muncul saat berjalan
        } else {
            // Dekat: langsung proses
            this.autoApproachTarget = null;
            this.renderQueueIcons();
            if (!this.isGathering) {
                this.processNextGather();
            }
        }
    }
    
    // Process the next gather task in queue
    processNextGather() {
        // BARIS PERTAMA WAJIB: bersihkan bar lama sebelum membuat bar baru atau sebelum selesai
        this.cleanupGatherBar();
        
        if (this.gatherQueue.length === 0) {
            this.isGathering = false;
            this.activeGather = null;
            this.cleanupQueueIcons();
            return;
        }
        
        const nextTask = this.gatherQueue.shift();
        
        // Validate node still exists and not depleted
        if (!nextTask.node || !nextTask.node.active || nextTask.node.isDepleted) {
            this.gatherQueue = [];
            this.cleanupGatherUI();
            return;
        }

        if (nextTask.node.type !== 'campfire' && this.scene.inventory && this.scene.inventory.isFull()) {
            this.isGathering = false;
            this.activeGather = null;
            this.gatherQueue = [];
            this.cleanupGatherUI();
            if (this.scene.showFloatingText) {
                this.scene.showFloatingText(this.x, this.y - 25, 'Tas Penuh!', '#e74c3c');
            }
            return;
        }
        
        // Check specific resource still has stock
        const res = nextTask.node.resources.find(r => r.id === nextTask.resourceItem.id);
        if (!res || res.qty <= 0) {
            // Skip to next in queue
            this.processNextGather();
            return;
        }
        
        this.isGathering = true;
        this.activeGather = nextTask;
        this.setVelocity(0, 0);
        
        // Update queue icons (active + remaining)
        this.renderQueueIcons();
        
        // Durasi panen menyesuaikan harvestPower dinamis dari kualitas kapak
        const duration = this.harvestPower > 1
            ? Math.round(nextTask.resourceItem.time / this.harvestPower)
            : nextTask.resourceItem.time;
        
        // Create progress bar above player head (adjusted for 56px height, origin at feet)
        this.gatherBarBg = this.scene.add.rectangle(this.x, this.y - 62, 48, 8, 0x000000, 0.8)
            .setStrokeStyle(1, 0xffffff)
            .setDepth(1600);
        
        this.gatherBarFill = this.scene.add.rectangle(this.x - 22, this.y - 62, 44, 4, 0x2ecc71, 1)
            .setOrigin(0, 0.5)
            .setScale(0, 1)
            .setDepth(1601);
        
        // Animate progress bar
        this.gatherTween = this.scene.tweens.add({
            targets: this.gatherBarFill,
            scaleX: 1,
            duration: duration,
            ease: 'Linear',
            onComplete: () => {
                if (this.isGathering) {
                    // Execute the completion callback
                    nextTask.onComplete();
                    this.activeGather = null;
                    // Process next in queue automatically
                    this.processNextGather();
                }
            }
        });
    }
    
    // Render queue icons above player head
    renderQueueIcons() {
        // Clean up old icons
        for (const el of this.queueIcons) {
            if (el && el.destroy) el.destroy();
        }
        this.queueIcons = [];
        
        // Build display list: active gather first, then queue
        const displayList = [];
        if (this.activeGather) {
            displayList.push(this.activeGather);
        }
        for (const task of this.gatherQueue) {
            displayList.push(task);
        }
        
        if (displayList.length === 0) return;
        
        // Render horizontal row of small circles (adjusted for 56px height, origin at feet)
        const iconRadius = 9;
        const spacing = 22;
        const startX = this.x - (displayList.length - 1) * spacing / 2;
        const yPos = this.y - 78;
        
        for (let i = 0; i < displayList.length; i++) {
            const task = displayList[i];
            const item = task.resourceItem;
            const iconX = startX + i * spacing;
            
            // Circle background
            const circle = this.scene.add.circle(iconX, yPos, iconRadius, item.color, 1)
                .setStrokeStyle(1.5, 0xffffff)
                .setDepth(1602);
            
            // First letter of item name
            const letter = item.name.charAt(0).toUpperCase();
            const text = this.scene.add.text(iconX, yPos, letter, {
                fontSize: '8px',
                fontStyle: 'bold',
                fill: '#ffffff',
                stroke: '#000000',
                strokeThickness: 2
            }).setOrigin(0.5).setDepth(1603);
            
            this.queueIcons.push(circle, text);
        }
    }
    
    // Auto-approach: jalan otomatis menuju node target
    updateAutoApproach() {
        if (!this.autoApproachTarget) return;
        
        // Validasi target masih ada
        if (this.isDead || !this.autoApproachTarget.active || this.autoApproachTarget.isDepleted) {
            this.cancelGathering();
            return;
        }
        
        const dist = Phaser.Math.Distance.Between(this.x, this.y, this.autoApproachTarget.x, this.autoApproachTarget.y);
        const now = this.scene.time ? this.scene.time.now : Date.now();
        
        // Timeout 5 detik belum sampai: jalur kemungkinan terhalang
        if (now - this.autoApproachStartTime > 5000) {
            this.cancelGathering();
            if (this.scene.showFloatingText) {
                this.scene.showFloatingText(this.x, this.y - 25, 'Jalan terhalang!', '#f39c12');
            }
            return;
        }
        
        // Deteksi macet: jarak tidak berkurang selama 1 detik penuh
        if (this.lastApproachDist !== Infinity && Math.abs(dist - this.lastApproachDist) < 1.5) {
            if (this.stuckApproachSince === 0) this.stuckApproachSince = now;
            if (now - this.stuckApproachSince > 1000) {
                this.cancelGathering();
                if (this.scene.showFloatingText) {
                    this.scene.showFloatingText(this.x, this.y - 25, 'Jalan terhalang!', '#f39c12');
                }
                return;
            }
        } else {
            this.stuckApproachSince = 0;
        }
        this.lastApproachDist = dist;
        
        const targetRange = this.autoApproachRange || this.interactionRange;
        if (dist <= targetRange) {
            // Sudah sampai!
            this.setVelocity(0, 0);
            const arriveCb = this.autoApproachCallback;
            this.autoApproachTarget = null;
            this.autoApproachCallback = null;
            this.autoApproachRange = this.interactionRange;
            if (!this.isGathering && this.gatherQueue.length > 0) {
                this.processNextGather();
            } else if (typeof arriveCb === 'function') {
                arriveCb();
            }
        } else {
            // Gerakkan player mendekati node
            this.scene.physics.moveToObject(this, this.autoApproachTarget, 200);
            if (Math.abs(this.autoApproachTarget.x - this.x) > 4) { this.setFlipX(this.autoApproachTarget.x < this.x); }
            
            // Update posisi ikon-ikon mengikuti player agar tidak tertinggal (adjusted for 56px height)
            const yPos = this.y - 78;
            const totalIcons = this.queueIcons.length / 2;
            const startX = this.x - (totalIcons - 1) * 22 / 2;
            for (let i = 0; i < this.queueIcons.length; i += 2) {
                if (this.queueIcons[i] && this.queueIcons[i].setPosition) {
                    const iconX = startX + (i / 2) * 22;
                    this.queueIcons[i].setPosition(iconX, yPos);
                    if (this.queueIcons[i + 1] && this.queueIcons[i + 1].setPosition) {
                        this.queueIcons[i + 1].setPosition(iconX, yPos);
                    }
                }
            }
        }
    }
    
    cancelGathering() {
        // Guard: hindari TypeError saat scene dalam transit restart
        if (!this.scene || !this.scene.time) return;
        this.autoApproachStartTime = 0;
        this.lastApproachDist = Infinity;
        this.stuckApproachSince = 0;
        this.autoApproachCallback = null;
        this.autoApproachRange = this.interactionRange;
        if (!this.isGathering && this.gatherQueue.length === 0 && !this.autoApproachTarget) return;
        
        this.isGathering = false;
        this.autoApproachTarget = null;
        this.gatherQueue = [];
        this.activeGather = null;
        this.cleanupGatherUI();
        
        // Hide torch light when gathering cancelled
        if (this.torchLight) {
            this.torchLight.setAlpha(0);
        }
        if (this.torchFlickerTween) {
            this.torchFlickerTween.pause();
        }
        
        // Show cancelled text
        if (this.scene.showFloatingText) {
            this.scene.showFloatingText(this.x, this.y - 25, 'Dibatalkan', '#e67e22');
        }
    }
    
    cleanupGatherBar() {
        if (this.gatherTween) {
            this.gatherTween.stop();
            this.gatherTween = null;
        }
        if (this.gatherBarBg) {
            this.gatherBarBg.destroy();
            this.gatherBarBg = null;
        }
        if (this.gatherBarFill) {
            this.gatherBarFill.destroy();
            this.gatherBarFill = null;
        }
    }
    
    cleanupQueueIcons() {
        for (const el of this.queueIcons) {
            if (el && el.destroy) el.destroy();
        }
        this.queueIcons = [];
    }
    
    cleanupGatherUI() {
        this.cleanupGatherBar();
        this.cleanupQueueIcons();
    }
}
