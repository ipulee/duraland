import { Player } from '../entities/Player.js';
import Dinosaur from '../entities/Dinosaur.js';
import { VirtualJoystick } from '../ui/VirtualJoystick.js';
import { ActionButton } from '../ui/ActionButton.js';
import { ResourceNode } from '../entities/ResourceNode.js';
import { Inventory } from '../systems/Inventory.js';
import { InventoryHUD } from '../ui/InventoryHUD.js';
import { HealthBar } from '../ui/HealthBar.js';
import LootItem from '../entities/LootItem.js';
import { CraftingUI } from '../ui/CraftingUI.js';
import { CraftingSystem } from '../systems/CraftingSystem.js';
import { InventoryModal } from '../ui/InventoryModal.js';
import { GameOverUI } from '../ui/GameOverUI.js';
import { RadialMenu } from '../ui/RadialMenu.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { Campfire } from '../entities/Campfire.js';
import { PoolManager } from '../systems/PoolManager.js';
import { TimeCycleSystem } from '../systems/TimeCycleSystem.js';
import { SpawningSystem } from '../systems/SpawningSystem.js';
import { SurvivalTickSystem } from '../systems/SurvivalTickSystem.js';
import { InteractionSystem } from '../systems/InteractionSystem.js';
import { CampfireSystem } from '../systems/CampfireSystem.js';
import { IslandSystem } from '../systems/IslandSystem.js';
import { IslandTravelUI } from '../ui/IslandTravelUI.js';

export class WorldScene extends Phaser.Scene {
    constructor() {
        super({ key: 'WorldScene' });
    }

    init(data) {
        const saved = SaveSystem.load();
        this.currentIslandId = (data && data.islandId) || (saved && saved.currentIslandId) || 'tropical';
        this.fromTravel = !!(data && data.fromTravel);
        this.islandConfig = IslandSystem.getIsland(this.currentIslandId);
    }

    showFatalError(err) {
        const div = document.createElement('div');
        div.style.cssText = 'position:fixed;top:0;left:0;right:0;background:rgba(160,0,0,0.95);color:#fff;padding:12px;z-index:999999;font-family:monospace;font-size:11px;white-space:pre-wrap;max-height:80vh;overflow:auto;';
        div.textContent = 'SCENE CRASH: ' + (err && err.message ? err.message : err) + '\n' + (err && err.stack ? err.stack : '');
        document.body.appendChild(div);
    }

    create() {
        try {
            // 1. Setup map bounds & player
            this.worldWidth = 2000;
            this.worldHeight = 2000;
            this.dangerLevel = this.islandConfig ? this.islandConfig.dangerLevel : 1;
            this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight);
        
            // Native camera background color (zero fillrate overhead)
            this.cameras.main.setBackgroundColor('#161a23');
            
            // ISOMETRIC GROUND BACKGROUND (Viewport-only TileSprite)
            // Generate isometric grass pattern texture if not exists
            if (!this.textures.exists('ground_iso')) {
                const graphics = this.make.graphics({ x: 0, y: 0, add: false });
                // Base dark natural grass
                graphics.fillStyle(0x263222, 1);
                graphics.fillRect(0, 0, 160, 80);
                // Thin isometric diamond grid lines
                graphics.lineStyle(1, 0x33442d, 0.7);
                graphics.beginPath();
                graphics.moveTo(80, 0);
                graphics.lineTo(160, 40);
                graphics.lineTo(80, 80);
                graphics.lineTo(0, 40);
                graphics.closePath();
                graphics.strokePath();
                // Random organic grass/pebble dots
                graphics.fillStyle(0x2e4a2a, 0.6);
                for (let i = 0; i < 30; i++) {
                    const rx = Phaser.Math.Between(0, 159);
                    const ry = Phaser.Math.Between(0, 79);
                    graphics.fillCircle(rx, ry, Phaser.Math.Between(1, 2));
                }
                graphics.generateTexture('ground_iso', 160, 80);
                graphics.destroy();
            }
            
            // Single viewport-sized TileSprite (960x540) fixed to camera dengan tint bioma pulau
            this.groundBg = this.add.tileSprite(480, 270, 960, 540, 'ground_iso')
                .setScrollFactor(0)
                .setDepth(-100)
                .setTint(this.islandConfig ? this.islandConfig.groundTint : 0xffffff);
            
            // Create player (di dekat dermaga jika baru berlayar, atau tengah peta)
            const spawnY = this.fromTravel ? 220 : this.worldHeight / 2;
            this.player = new Player(this, this.worldWidth / 2, spawnY);
            
            // Setup camera
            this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);
            this.cameras.main.startFollow(this.player, false, 0.12, 0.12);
            // Default zoom for proper UI fit
            this.cameras.main.setZoom(1.0);
            
            // Structures group (campfires)

            // Initialize Systems first (spawnInitialWorld dipanggil setelah physics groups siap)
            this.spawningSystem = new SpawningSystem(this);
            this.survivalSystem = new SurvivalTickSystem(this);
            this.interactionSystem = new InteractionSystem(this);
            this.campfireSystem = new CampfireSystem(this);
            
            // LOAD SAVE
            // Initialize physics groups in required order
            this.resourceNodes = this.physics.add.staticGroup();
            this.structuresGroup = this.physics.add.staticGroup();
            const saved = SaveSystem.load();

            // 2. Initialize inventory system
            this.inventory = new Inventory(10);
            this.poolManager = new PoolManager(this);

            // 3. Initialize HUD
            this.hud = new InventoryHUD(this, this.inventory, (slotItem, index) => {
                if (this.player.isDead) return;
            
                if (slotItem.id === 'meat') {
                    // Consume meat: +25 hunger
                    const removed = this.inventory.removeItem('meat', 1);
                    if (removed) {
                        this.player.eat(25);
                        this.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
                        this.saveGame();
                    }
                } else if (slotItem.id === 'bandage') {
                    // Use bandage: heal 30 HP if not full
                    if (this.player.hp < this.player.maxHp) {
                        const removed = this.inventory.removeItem('bandage', 1);
                        if (removed) {
                            this.player.heal(30);
                            this.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
                            this.saveGame();
                        }
                    } else {
                        this.showFloatingText(this.player.x, this.player.y - 25, 'HP Penuh!', '#f39c12');
                    }
                } else if (slotItem.id === 'cooked_meat') {
                    // Consume cooked meat: +50 hunger, +20 HP
                    const removed = this.inventory.removeItem('cooked_meat', 1);
                    if (removed) {
                        this.player.eat(50);
                        this.player.heal(20);
                        this.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
                        this.saveGame();
                    }
                }
            });
            
            // 4. Initialize Health Bar, Info Pulau, & TimeCycle
            this.healthBar = new HealthBar(this);
            this.islandLabel = this.add.text(48, 80,
                `${this.islandConfig.name} (Lv.${this.islandConfig.dangerLevel} - ${this.islandConfig.season})`,
                { fontSize: '11px', fontStyle: 'bold', fill: '#3498db', stroke: '#000000', strokeThickness: 2 }
            ).setScrollFactor(0).setDepth(1000);

            this.timeCycle = new TimeCycleSystem(this, saved?.dayCount, saved?.dayTimerMs);
            if (this.islandConfig && this.islandConfig.dayDuration) {
                this.timeCycle.dayCycleDuration = this.islandConfig.dayDuration;
            }
            this.dangerOverlay = this.add.rectangle(480, 270, 960, 540, 0xc0392b, 1).setScrollFactor(0).setDepth(950).setAlpha(0);
            if (this.player && this.player.body) {
                this.player.body.setSize(18, 10);
                this.player.body.setOffset(11, 42);
            }
            this.healthBar.setGearInfo(this.player.harvestPower, this.player.attackDamage);
            
            // Apply saved data or defaults
            if (saved) {
                // Restore inventory
                if (saved.slots) {
                    this.inventory.loadSlots(saved.slots);
                }
                // Restore player stats
                this.player.hp = saved.hp ?? this.player.maxHp;
                this.player.maxHp = saved.maxHp ?? this.player.maxHp;
                this.player.hunger = saved.hunger ?? this.player.maxHunger;
                this.player.maxHunger = saved.maxHunger ?? this.player.maxHunger;
                this.player.equippedWeapon = saved.equippedWeapon ?? (saved.attackDamage > 5 ? 'stone_spear' : (saved.harvestPower > 1 ? 'stone_axe' : null));
                this.player.equippedWeaponQuality = saved.equippedWeaponQuality ?? 1;
                this.player.equippedArmor = saved.equippedArmor ?? null;
                this.player.equippedArmorQuality = saved.equippedArmorQuality ?? 1;
                this.player.refreshGear();
                
                // Restore campfires sesuai pulau aktif (dengan migrasi save lama ke tropical)
                const islandFires = (saved.campfiresByIsland && saved.campfiresByIsland[this.currentIslandId])
                    || (this.currentIslandId === 'tropical' && Array.isArray(saved.campfires) ? saved.campfires : []);
                for (const cf of islandFires) {
                    this.createCampfire(cf.x, cf.y);
                }
            }
            
            this.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
            
            // Listen for player health/hunger changes
            this.events.on('player-health-changed', (currentHp, maxHp, hunger, maxHunger) => {
                this.healthBar.setValue(currentHp, maxHp, hunger ?? this.player.hunger, maxHunger ?? this.player.maxHunger);
            });
            
            this.lootGroup = this.physics.add.group({
                classType: LootItem,
                runChildUpdate: true
            });
            
            // Structures group (campfires)
            
            // 5. Create dinosaur group
            this.dinoGroup = this.physics.add.group({
                classType: Dinosaur,
                runChildUpdate: true
            });
            
            // Spawn dinosaurs
            // Dinosaur spawning is now handled by SpawningSystem
            
            // Register colliders and overlap after groups are ready
            this.physics.add.collider(this.player, this.resourceNodes);
            this.physics.add.collider(this.player, this.structuresGroup);
            this.physics.add.collider(this.player, this.dinoGroup);
            this.physics.add.collider(this.dinoGroup, this.resourceNodes);
            this.physics.add.collider(this.dinoGroup, this.structuresGroup);
            this.physics.add.overlap(this.player, this.lootGroup, this.handleLootPickup, null, this);
            this.spawningSystem.spawnInitialWorld();
            
            // Listen for dino death to spawn loot
            this.events.on('dino-died', (x, y, itemData) => {
                this.spawnMeatLoot(x, y, itemData);
            });
            
            // 6. Create virtual joystick at bottom-left (last for depth)
            this.joystick = new VirtualJoystick(this, {
                x: 100,
                y: this.scale.height - 100,
                baseRadius: 60,
                knobRadius: 30
            });
            
            // Add enabled property to joystick for crafting UI
            this.joystick.enabled = true;
            this.joystick.setEnabled = function(enabled) {
                this.enabled = enabled;
            };
            
            // Create action button at bottom-right (last for depth)
            this.actionButton = new ActionButton(this, {
                x: this.scale.width - 80,
                y: this.scale.height - 80,
                radius: 35,
                onPress: () => this.handleActionPress()
            });
            
            // Initialize Crafting UI, Inventory Modal, & Dermaga Travel UI
            this.craftingUI = new CraftingUI(this, this.inventory, this.player);
            this.inventoryModal = new InventoryModal(this, this.inventory, this.player);
            this.islandTravelUI = new IslandTravelUI(this);
            this.createDock();
            this.events.once('shutdown', this.shutdown, this);
            
            // Initialize Game Over UI
            this.gameOverUI = new GameOverUI(this);
            
            // Initialize Radial Menu
            this.radialMenu = new RadialMenu(this);
            
            // Camera focus flag
            this.isCameraFocusedOnNode = false;
            
            
            this.input.on('pointerdown', (pointer) => {
                if (this.radialMenu) {
                    this.radialMenu.hide();
                }
                this.resetCameraToPlayer();
            });
            
            // Throttling for AI and distance calculations
            this.lastTickTime = 0;
            this.nearestInteractive = null;
            this.lastRespawnCheck = 0;
            this.lastAITickTime = 0;
            this.lastHungerTick = 0;
            this.lastAutoSave = 0;
            
            // Handle resize to reposition joystick and action button
            this.scale.on('resize', (gameSize) => {
                const wasEnabled = this.joystick.enabled;
                
                // Reposition joystick graphics instead of destroying/recreating
                this.joystick.x = 100;
                this.joystick.y = gameSize.height - 100;
                this.joystick.base.setPosition(100, gameSize.height - 100);
                this.joystick.knob.setPosition(100, gameSize.height - 100);
                
                // Restore enabled property
                this.joystick.enabled = wasEnabled;
                
                if (this.actionButton) {
                    this.actionButton.destroy();
                }
                this.actionButton = new ActionButton(this, {
                    x: gameSize.width - 80,
                    y: gameSize.height - 80,
                    radius: 35,
                    onPress: () => this.handleActionPress()
                });
                
                // Reposition HUD
                if (this.hud) {
                    this.hud.reposition(gameSize.width, gameSize.height);
                }
                
                // Reposition health bar (fixed to camera)
                
                // Resize ground TileSprite to new viewport
                if (this.groundBg) {
                    this.groundBg.setSize(gameSize.width, gameSize.height);
                    this.groundBg.setPosition(gameSize.width / 2, gameSize.height / 2);
                }
            });
            
            // Auto-save on inventory change
            this.inventory.on('inventory-updated', () => {
                this.saveGame();
            });
            
            // Track last heal tick for campfire aura
            this.lastCampfireHealTick = 0;
        } catch (err) {
            this.showFatalError(err);
        }
    }
    
    saveGame(overrideIslandId = null) {
        const campfiresData = [];
        if (this.structuresGroup) {
            this.structuresGroup.getChildren().forEach(s => {
                if (s.active && !s.isDepleted && s.type === 'campfire') {
                    campfiresData.push({ x: s.x, y: s.y });
                }
            });
        }

        const prevSave = SaveSystem.load();
        const campfiresByIsland = (prevSave && prevSave.campfiresByIsland) ? { ...prevSave.campfiresByIsland } : {};
        campfiresByIsland[this.currentIslandId] = campfiresData;

        const timeData = this.timeCycle ? this.timeCycle.getSaveData() : { dayCount: 1, dayTimerMs: 0 };
        SaveSystem.save({
            hp: this.player.hp,
            maxHp: this.player.maxHp,
            hunger: this.player.hunger,
            maxHunger: this.player.maxHunger,
            harvestPower: this.player.harvestPower,
            attackDamage: this.player.attackDamage,
            equippedWeapon: this.player.getEquippedId ? this.player.getEquippedId() : this.player.equippedWeapon,
            equippedWeaponQuality: this.player.equippedWeaponQuality || 1,
            equippedArmor: this.player.equippedArmor || null,
            equippedArmorQuality: this.player.equippedArmorQuality || 1,
            defense: this.player.defense || 0,
            slots: this.inventory.slots,
            dayCount: timeData.dayCount,
            dayTimerMs: timeData.dayTimerMs,
            currentIslandId: overrideIslandId || this.currentIslandId,
            campfiresByIsland
        });
    }

    createDock() {
        if (!this.textures.exists('dock_25d')) {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0x000000, 0.35); g.fillEllipse(55, 56, 96, 16);
            g.fillStyle(0x6e4726, 1); g.fillRoundedRect(10, 14, 90, 38, 4);
            g.lineStyle(2, 0x4a2f18, 1);
            for (let px = 22; px < 96; px += 14) {
                g.beginPath(); g.moveTo(px, 14); g.lineTo(px, 52); g.strokePath();
            }
            g.generateTexture('dock_25d', 110, 64);
            g.destroy();
        }

        const dockX = this.worldWidth / 2;
        const dockY = 120;
        const dock = this.physics.add.staticImage(dockX, dockY, 'dock_25d').setDepth(10 + dockY * 0.1);
        dock.setInteractive({ useHandCursor: true });
        this.physics.add.collider(this.player, dock);

        this.add.text(dockX, dockY - 42, '⛵ DERMAGA', {
            fontSize: '13px', fontStyle: 'bold', fill: '#3498db', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(500);

        dock.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            if (this.player.isDead) return;
            const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, dockX, dockY);
            if (dist > 260) {
                this.showFloatingText(this.player.x, this.player.y - 25, 'Mendekatlah ke Dermaga!', '#3498db');
                return;
            }
            this.islandTravelUI.openModal();
        });
    }

    travelToIsland(targetIslandId) {
        if (!targetIslandId || targetIslandId === this.currentIslandId) return;
        this.saveGame(targetIslandId);
        this.scene.restart({ islandId: targetIslandId, fromTravel: true });
    }
    
    spawnResourceNodes() {
        const nodeCount = Phaser.Math.Between(10, 15);
        const types = ['tree', 'rock'];
        
        for (let i = 0; i < nodeCount; i++) {
            // Random position within world bounds (with margin)
            const margin = 100;
            const x = Phaser.Math.Between(margin, this.worldWidth - margin);
            const y = Phaser.Math.Between(margin, this.worldHeight - margin);
            const type = Phaser.Math.RND.pick(types);
            
            const node = new ResourceNode(this, x, y, type);
            this.resourceNodes.add(node);
        }
    }
    
    spawnDinosaurs() {
        // Spawn 3 raptors and 2 trikes = 5 total
        const raptorCount = 3;
        const trikeCount = 2;
        const playerX = this.player.x;
        const playerY = this.player.y;
        const minDistanceFromPlayer = 300;
        
        const spawnDino = (species) => {
            let x, y;
            let attempts = 0;
            
            do {
                const margin = 100;
                x = Phaser.Math.Between(margin, this.worldWidth - margin);
                y = Phaser.Math.Between(margin, this.worldHeight - margin);
                attempts++;
            } while (
                Phaser.Math.Distance.Between(playerX, playerY, x, y) < minDistanceFromPlayer &&
                attempts < 50
            );
            
            const dino = new Dinosaur(this, x, y, species);
            this.dinoGroup.add(dino);
        };
        
        for (let i = 0; i < raptorCount; i++) {
            spawnDino('raptor');
        }
        for (let i = 0; i < trikeCount; i++) {
            spawnDino('trike');
        }
    }
    
    spawnMeatLoot(x, y, itemData = { id: 'meat', name: 'Daging', type: 'food' }) {
        // Create a loot item for meat
        const loot = this.lootGroup.get(x, y, 'meat');
        if (loot) {
            loot.setActive(true);
            loot.setVisible(true);
            loot.itemData = itemData;
            // Add a small velocity to spread out multiple drops
            loot.setVelocity(
                Phaser.Math.Between(-50, 50),
                Phaser.Math.Between(-50, 50)
            );
        }
    }
    
    createCampfire(x, y) {
        return this.campfireSystem.createCampfire(x, y);
    }
    
    spawnCampfireNearPlayer() {
        this.campfireSystem.spawnCampfireNearPlayer();
    }
    
    handleDinoAttackPlayer(dino) {
        if (this.player.isDead) return;
        
        const currentTime = this.time.now;
        
        if (dino.canAttack()) {
            dino.performAttack();
            this.player.takeDamage(dino.attackDamage);
            this.healthBar.setValue(this.player.hp, this.player.maxHp);
            // Floating combat text for damage taken
            this.showFloatingText(this.player.x, this.player.y, `-${dino.attackDamage}`, '#ff4444');
        }
    }
    
    handleActionPress() {
        if (this.interactionSystem) {
            this.interactionSystem.handleActionPress();
        }
    }
    
    // Camera focus helper
    resetCameraToPlayer() {
        this.interactionSystem.resetCameraToPlayer();
    }
    
    onNodeClicked(node) {
        this.interactionSystem.onNodeClicked(node);
    }
    
    findNearestDino() {
        return this.interactionSystem.findNearestDino();
    }
    
    findNearestResourceNode() {
        return this.interactionSystem.findNearestResourceNode();
    }
    
    collectLoot(lootItem) {
        this.interactionSystem.collectLoot(lootItem);
    }
    
    handleLootPickup(player, lootItem) {
        this.interactionSystem.handleLootPickup(player, lootItem);
    }
    
    update(time, delta) {
        try {
            if (!this.sys || !this.sys.isActive() || !this.player || this.player.isDead) {
                return;
            }

            if (this.player && this.player.isCold) {
                if (typeof this.player.setTint === 'function') {
                    this.player.setTint(0x3498db);
                }
                if (!this._lastColdText || time > this._lastColdText + 5000) {
                    this._lastColdText = time;
                    this.showFloatingText(this.player.x, this.player.y - 25, 'Dingin!', '#3498db');
                }
            } else if (this.player) {
                if (typeof this.player.clearTint === 'function') {
                    this.player.clearTint();
                }
            }

            // ISOMETRIC GROUND SYNC: Move tileSprite with camera for 1:1 parallax
            if (this.groundBg) {
                this.groundBg.tilePositionX = this.cameras.main.scrollX;
                this.groundBg.tilePositionY = this.cameras.main.scrollY;
            }

            // Y-DEPTH SORTING: Dynamic depth based on Y position (scale: 10 + y * 0.1)
            // Ensures entities render behind/above each other correctly (HUD depth >= 1000)
            this.player.setDepth(10 + this.player.y * 0.1);
            // Update weapon sprite position / visibility each frame
            if (this.player.updateWeaponVisual) {
                this.player.updateWeaponVisual();
            }
            
            if (this.dinoGroup && this.dinoGroup.children) {
                const dinos = this.dinoGroup.getChildren();
                for (let i = 0; i < dinos.length; i++) {
                    const dino = dinos[i];
                    if (dino.active) {
                        dino.setDepth(10 + dino.y * 0.1);
                    }
                }
            }
            
            if (this.lootGroup && this.lootGroup.children) {
                const loots = this.lootGroup.getChildren();
                for (let i = 0; i < loots.length; i++) {
                    const loot = loots[i];
                    if (loot.active) {
                        loot.setDepth(10 + loot.y * 0.1);
                    }
                }
            }

            // Logika pergerakan player
            const inputVec = this.joystick ? this.joystick.getVector() : { x: 0, y: 0 };
            if (this.player && this.player.move) {
                this.player.move(inputVec, 200);
            }
            
            // Auto-approach update
            if (!this.player.isDead && this.player.updateAutoApproach) {
                this.player.updateAutoApproach();
            }

            if (this.timeCycle) this.timeCycle.update(delta, time);

            // Magnet loot
            if (this.lootGroup && this.lootGroup.getLength() > 0) {
                const px = this.player.x;
                const py = this.player.y;
                const loots = this.lootGroup.getChildren();
                for (let i = 0; i < loots.length; i++) {
                    const loot = loots[i];
                    if (loot.pickupImmunityUntil && time < loot.pickupImmunityUntil) {
                        continue;
                    }
                    const dist = Phaser.Math.Distance.Between(loot.x, loot.y, px, py);
                    if (dist < 45) {
                        this.physics.moveTo(loot, px, py, 180);
                    } else if (loot.body && (loot.body.velocity.x !== 0 || loot.body.velocity.y !== 0)) {
                        loot.setVelocity(0, 0);
                    }
                }
            }

            // Auto-hide radial menu if player moves too far from node (increased to 420 for camera focus)
            if (this.radialMenu && this.radialMenu.targetNode) {
                const node = this.radialMenu.targetNode;
                const distance = Phaser.Math.Distance.Between(
                    this.player.x, this.player.y,
                    node.x, node.y
                );
                if (distance > 420) {
                    this.radialMenu.hide();
                }
            }

            // Reset camera follow if player moves via joystick while camera is focused on node
            // OR if player is auto-approaching and user manually moves joystick
            if (this.isCameraFocusedOnNode && (inputVec.x !== 0 || inputVec.y !== 0)) {
                this.resetCameraToPlayer();
                if (this.radialMenu) {
                    this.radialMenu.hide();
                }
                // Player movement via joystick will trigger cancelGathering() in Player.move()
            }
            
            // Also cancel auto-approach if user manually moves joystick
            if (this.player.autoApproachTarget && (inputVec.x !== 0 || inputVec.y !== 0)) {
                if (this.radialMenu) {
                    this.radialMenu.hide();
                }
                this.resetCameraToPlayer();
            }

            // AI update every 100ms for responsive attack behavior
            if (time > this.lastAITickTime + 100) {
                this.lastAITickTime = time;
                if (this.dinoGroup && this.dinoGroup.children) {
                    const dinos = this.dinoGroup.getChildren();
                    for (let i = 0; i < dinos.length; i++) {
                        if (dinos[i].active) {
                            dinos[i].updateAI(this.player);
                        }
                    }
                }
            }

            // Target range update every 200ms
            if (time > this.lastTickTime + 200) {
                this.lastTickTime = time;
                if (this.updateNearestTarget) {
                    this.updateNearestTarget();
                }
            }

            // Ecosystem Respawner - delegated to SpawningSystem
            if (this.spawningSystem) {
                this.spawningSystem.update(time);
            }

            // Delegate survival ticks (hunger, campfire heal, autosave)
            if (this.survivalSystem) {
                this.survivalSystem.update(time);
            }
            // Day cycle update every 400 ms
        } catch (err) {
            if (!this._crashed) {
                this._crashed = true;
                this.showFatalError(err);
            }
        }
    }
    
    updateNearestTarget() {
        const nearestDino = this.findNearestDino();
        const nearestNode = this.findNearestResourceNode();
        
        this.nearestInteractive = nearestDino || nearestNode;
        
        if (this.nearestInteractive) {
            this.actionButton.setActiveState(true);
        } else {
            this.actionButton.setActiveState(false);
        }
    }

    // Floating Combat Text Helper
    showFloatingText(x, y, message, color = '#ffffff') {
        if (this.poolManager) {
            this.poolManager.spawnFloatingText(x, y, message, color);
        }
    }

    // Game Over & Respawn
    onPlayerDeath() {
        this.gameOverUI.show(() => {
            // Respawn at center of map (1000, 1000)
            this.player.respawn(1000, 1000);
            this.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
            // Save fresh state after respawn (full HP/hunger)
            this.saveGame();
        });
    }

    // Ecosystem Respawner
    checkAndRespawnEntities() {
        // Respawn resource nodes if less than 15
        if (this.resourceNodes.getLength() < 15) {
            this.spawnResourceNodeAwayFromPlayer();
        }

        // Respawn dinosaurs if less than 5
        if (this.dinoGroup.getLength() < 5) {
            this.spawnDinosaurAwayFromPlayer();
        }
    }

    spawnResourceNodeAwayFromPlayer() {
        const margin = 100;
        const minDistance = 300;
        let x, y;
        let attempts = 0;

        do {
            x = Phaser.Math.Between(margin, this.worldWidth - margin);
            y = Phaser.Math.Between(margin, this.worldHeight - margin);
            attempts++;
        } while (
            Phaser.Math.Distance.Between(this.player.x, this.player.y, x, y) < minDistance &&
            attempts < 50
        );

        const types = ['tree', 'rock'];
        const type = Phaser.Math.RND.pick(types);
        const node = new ResourceNode(this, x, y, type);
        this.resourceNodes.add(node);
    }

    spawnDinosaurAwayFromPlayer() {
        const margin = 100;
        const minDistance = 400;
        let x, y;
        let attempts = 0;

        do {
            x = Phaser.Math.Between(margin, this.worldWidth - margin);
            y = Phaser.Math.Between(margin, this.worldHeight - margin);
            attempts++;
        } while (
            Phaser.Math.Distance.Between(this.player.x, this.player.y, x, y) < minDistance &&
            attempts < 50
        );

        // 40% chance for trike, 60% for raptor
        const species = Math.random() < 0.4 ? 'trike' : 'raptor';
        const dino = new Dinosaur(this, x, y, species);
        this.dinoGroup.add(dino);
    }
    
    shutdown() {
        if (this.lootGroup && this.lootGroup.children) {
            this.lootGroup.clear(true, true);
        }
        // Clean up systems with destroy methods
        if (this.poolManager && typeof this.poolManager.destroy === 'function') this.poolManager.destroy();
        if (this.spawningSystem && typeof this.spawningSystem.destroy === 'function') this.spawningSystem.destroy();
        if (this.interactionSystem && typeof this.interactionSystem.destroy === 'function') this.interactionSystem.destroy();
        if (this.campfireSystem && typeof this.campfireSystem.destroy === 'function') this.campfireSystem.destroy();
        if (this.timeCycle && typeof this.timeCycle.destroy === 'function') this.timeCycle.destroy();
        if (this.hud && typeof this.hud.destroy === 'function') this.hud.destroy();
        if (this.healthBar && typeof this.healthBar.destroy === 'function') this.healthBar.destroy();
        if (this.craftingUI && typeof this.craftingUI.destroy === 'function') this.craftingUI.destroy();
        else if (this.craftingUI && typeof this.craftingUI.closeModal === 'function') this.craftingUI.closeModal();
        if (this.inventoryModal && typeof this.inventoryModal.destroy === 'function') this.inventoryModal.destroy();
        if (this.islandTravelUI && typeof this.islandTravelUI.destroy === 'function') this.islandTravelUI.destroy();
        if (this.gameOverUI && typeof this.gameOverUI.destroy === 'function') this.gameOverUI.destroy();
        if (this.radialMenu && typeof this.radialMenu.destroy === 'function') this.radialMenu.destroy();
        if (this.joystick && typeof this.joystick.destroy === 'function') this.joystick.destroy();
        if (this.actionButton && typeof this.actionButton.destroy === 'function') this.actionButton.destroy();

        // Clean up game loop event listeners to prevent leaks
        if (this._onPreStep) this.game.events.off('prestep', this._onPreStep);
        if (this._onPreRender) this.game.events.off('prerender', this._onPreRender);
        if (this._onPostRender) this.game.events.off('postrender', this._onPostRender);
        this.events.off('player-health-changed');
        this.events.off('dino-died');
        this.scale.removeAllListeners('resize');
    }
    
    destroy() {
        // Clean up systems with destroy methods
        if (this.poolManager && typeof this.poolManager.destroy === 'function') this.poolManager.destroy();
        if (this.spawningSystem && typeof this.spawningSystem.destroy === 'function') this.spawningSystem.destroy();
        if (this.interactionSystem) this.interactionSystem.destroy();
        if (this.campfireSystem) this.campfireSystem.destroy();
        if (this.timeCycle) this.timeCycle.destroy();
        if (this.hud) this.hud.destroy();
        if (this.healthBar) this.healthBar.destroy();
        if (this.craftingUI) this.craftingUI.destroy();
        if (this.inventoryModal) this.inventoryModal.destroy();
        if (this.gameOverUI) this.gameOverUI.destroy();
        if (this.radialMenu) this.radialMenu.destroy();
        if (this.joystick) this.joystick.destroy();
        if (this.actionButton) this.actionButton.destroy();

        // Clean up game loop event listeners to prevent leaks
        this.game.events.off('prestep', this._onPreStep);
        this.game.events.off('prerender', this._onPreRender);
        this.game.events.off('postrender', this._onPostRender);
        super.destroy();
    }
}
