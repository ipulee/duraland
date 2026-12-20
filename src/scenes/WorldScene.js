import { Player } from '../entities/Player.js';
import Dinosaur from '../entities/Dinosaur.js';
import { VirtualJoystick } from '../ui/VirtualJoystick.js';
import { ActionButton } from '../ui/ActionButton.js';
import { ResourceNode } from '../entities/ResourceNode.js';
import { Inventory } from '../systems/Inventory.js';
import { InventoryHUD } from '../ui/InventoryHUD.js';
import { HealthBar } from '../ui/HealthBar.js';
import { BossBar } from '../ui/BossBar.js';
import LootItem from '../entities/LootItem.js';
import { CraftingUI } from '../ui/CraftingUI.js';
import { CraftingSystem } from '../systems/CraftingSystem.js';
import { InventoryModal } from '../ui/InventoryModal.js';
import { GameOverUI } from '../ui/GameOverUI.js';
import { RadialMenu } from '../ui/RadialMenu.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { PoolManager } from '../systems/PoolManager.js';
import { TimeCycleSystem } from '../systems/TimeCycleSystem.js';
import { SpawningSystem } from '../systems/SpawningSystem.js';
import { SurvivalTickSystem } from '../systems/SurvivalTickSystem.js';
import { InteractionSystem } from '../systems/InteractionSystem.js';
import { PlacementSystem } from '../systems/PlacementSystem.js';
import { StructureSystem } from '../systems/StructureSystem.js';
import { IslandSystem } from '../systems/IslandSystem.js';
import { IslandTravelUI } from '../ui/IslandTravelUI.js';
import { StashSystem } from '../systems/StashSystem.js';
import { StashModal } from '../ui/StashModal.js';
import { ConstructionModal } from '../ui/ConstructionModal.js';
import { RecipeCatalog, STATIONS } from '../data/RecipeCatalog.js';
import { ItemCatalog } from '../data/ItemCatalog.js';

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
            // Reset flag traveling (scene di-restart oleh travelToIsland)
            this.isTraveling = false;

            // 1. Setup map bounds & player
            this.worldWidth = 2000;
            this.worldHeight = 2000;
            this.dangerLevel = this.islandConfig ? this.islandConfig.dangerLevel : 1;
            this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight);
        
            // Tentukan warna latar & tekstur lantai berdasarkan bioma pulau
            let groundTexture = 'ground_tropical';
            let bgColor = '#0b1a14';
            if (this.currentIslandId === 'arid') {
                groundTexture = 'ground_arid';
                bgColor = '#1c140c';
            } else if (this.currentIslandId === 'volcanic') {
                groundTexture = 'ground_volcanic';
                bgColor = '#0f0c16';
            }
            
            // Native camera background color (zero fillrate overhead)
            this.cameras.main.setBackgroundColor(bgColor);
            
            // ISOMETRIC GROUND BACKGROUND (Viewport-only TileSprite)
            // Tekstur sudah di-bake terpusat di BootScene, gunakan langsung
            this.groundBg = this.add.tileSprite(480, 270, 960, 540, groundTexture)
                .setScrollFactor(0)
                .setDepth(-100);
            
            // Create player (di dekat dermaga jika baru berlayar, atau tengah peta)
            const spawnY = this.fromTravel ? 220 : this.worldHeight / 2;
            this.player = new Player(this, this.worldWidth / 2, spawnY);
            
            // Setup camera
            this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);
            this.cameras.main.startFollow(this.player, false, 0.12, 0.12);
            // Default zoom for proper UI fit
            this.cameras.main.setZoom(1.0);
            
            // Structures group (campfires, shelters)

            // Initialize Systems first (spawnInitialWorld dipanggil setelah physics groups siap)
            this.spawningSystem = new SpawningSystem(this);
            this.survivalSystem = new SurvivalTickSystem(this);
            this.interactionSystem = new InteractionSystem(this);
            this.structureSystem = new StructureSystem(this);
            this.stashSystem = new StashSystem(this);
            this.placementSystem = new PlacementSystem(this);
            
            // LOAD SAVE
            // Initialize physics groups in required order
            this.resourceNodes = this.physics.add.staticGroup();
            this.structuresGroup = this.physics.add.staticGroup();
            this.stashGroup = this.physics.add.staticGroup();
            this.blueprintGroup = this.physics.add.staticGroup();
            this.stashModal = new StashModal(this);
            this.constructionModal = new ConstructionModal(this);
            const saved = SaveSystem.load();

            // 2. Initialize inventory system
            this.inventory = new Inventory(20);
            this.poolManager = new PoolManager(this);

            // 3. Initialize HUD
            this.hud = new InventoryHUD(this, this.inventory);
            
            // 4. Initialize Health Bar, Info Pulau, & TimeCycle
            this.healthBar = new HealthBar(this);
            this.bossBar = new BossBar(this);
            this.islandLabel = this.add.text(48, 80,
                `${this.islandConfig.name} (Lv.${this.islandConfig.dangerLevel} - ${this.islandConfig.season})`,
                { fontSize: '11px', fontStyle: 'bold', fill: '#3498db', stroke: '#000000', strokeThickness: 2 }
            ).setScrollFactor(0).setDepth(1000);

            this.timeCycle = new TimeCycleSystem(this, saved?.dayCount, saved?.dayTimerMs);
            if (this.islandConfig && this.islandConfig.dayDuration) {
                this.timeCycle.dayCycleDuration = this.islandConfig.dayDuration;
            }
            // Frost Vignette overlay (di atas nightOverlay 900, di bawah HUD 1000+)
            // Blend SCREEN didukung Canvas modern: kabut es menyatu sinematik
            this.frostOverlay = this.add.image(480, 270, 'frost_vignette')
                .setScrollFactor(0)
                .setDepth(920)
                .setBlendMode(Phaser.BlendModes.SCREEN)
                .setAlpha(0);
            this.frostPhaseAlphas = [0.0, 0.18, 0.45, 0.75];
            if (this.player && this.player.body) {
                this.player.body.setSize(18, 10);
                this.player.body.setOffset(11, 42);
            }
            this.healthBar.setGearInfo(this.player.harvestPower, this.player.attackDamage, this.player.getEquippedId());
            
            // Apply saved data or defaults
            if (saved) {
                // PENTING (urutan): Pulihkan ransel SEBELUM memuat slot tas
                this.player.equippedBackpack = saved.equippedBackpack ?? null;
                this.player.equippedBackpackQuality = saved.equippedBackpackQuality ?? 1;
                
                // Jika ransel terpasang (atau slot tersimpan > 20), perluas kapasitas SEBELUM loadSlots
                if (this.player.equippedBackpack || (saved.slots?.length > 20)) {
                    const bonus = ItemCatalog.getItem(this.player.equippedBackpack)?.baseAttributes?.bonusSlots || 10;
                    this.inventory.setMaxSlots(20 + bonus);
                }
                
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
                
                this.structureSystem.restoreForIsland(saved, this.currentIslandId);
            }
            
            if (this.hud && typeof this.hud.render === 'function') this.hud.render();
            this.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
            
            // Listen for player health/hunger changes
            this._onPlayerHealthChanged = (currentHp, maxHp, hunger, maxHunger) => {
                if (this.healthBar) {
                    this.healthBar.setValue(currentHp, maxHp, hunger ?? this.player.hunger, maxHunger ?? this.player.maxHunger);
                }
            };
            this.events.on('player-health-changed', this._onPlayerHealthChanged);
            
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
            this.physics.add.collider(this.player, this.stashGroup, null, (p, s) => s.stashType === 'chest', this);
            this.physics.add.collider(this.dinoGroup, this.stashGroup, null, (d, s) => s.stashType === 'chest', this);
            this.physics.add.overlap(this.player, this.lootGroup, this.handleLootPickup, null, this);
            this.spawningSystem.spawnInitialWorld();
            
            // 6. Create virtual joystick at bottom-left (last for depth)
            this.joystick = new VirtualJoystick(this, {
                x: 100,
                y: this.scale.height - 100,
                baseRadius: 60,
                knobRadius: 30
            });
            
            // Create action button (Attack) & interaction button (Interact) at bottom-right
            this.actionButton = new ActionButton(this, {
                offsetX: 76,
                offsetY: 76,
                radius: 34,
                emoji: '⚔️',
                onPress: () => this.handleActionPress()
            });

            this.interactButton = new ActionButton(this, {
                offsetX: 66,
                offsetY: 162,
                radius: 28,
                emoji: '✋',
                onPress: () => this.interactionSystem?.handleInteractPress()
            });
            
            // Initialize Crafting UI, Inventory Modal, & Dermaga Travel UI
            this.craftingUI = new CraftingUI(this, this.inventory, this.player);
            this.inventoryModal = new InventoryModal(this, this.inventory, this.player);
            this.islandTravelUI = new IslandTravelUI(this);
            this.dockEntity = this.structureSystem.createDock();
            this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this);
            
            // Initialize Game Over UI
            this.gameOverUI = new GameOverUI(this);
            
            // Initialize Radial Menu
            this.radialMenu = new RadialMenu(this);
            
            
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
            
            // Handle resize to reposition joystick and action button
            // Handler disimpan agar bisa dilepas spesifik di shutdown (tanpa removeAllListeners)
            this._onSceneResize = (gameSize) => {
                const wasEnabled = this.joystick.enabled;
                
                // Reposition joystick graphics instead of destroying/recreating
                this.joystick.x = 100;
                this.joystick.y = gameSize.height - 100;
                this.joystick.base.setPosition(100, gameSize.height - 100);
                this.joystick.knob.setPosition(100, gameSize.height - 100);
                
                // Restore enabled property
                this.joystick.enabled = wasEnabled;
                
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

                // Resize frost vignette agar tetap menutupi seluruh viewport
                if (this.frostOverlay) {
                    this.frostOverlay.setPosition(gameSize.width / 2, gameSize.height / 2);
                    this.frostOverlay.setScale(gameSize.width / 960, gameSize.height / 540);
                }
            };
            this.scale.on('resize', this._onSceneResize);
            
            // Auto-save on inventory change
            this._onInventorySave = () => {
                this.saveGame();
            };
            this.inventory.on('inventory-updated', this._onInventorySave);
        } catch (err) {
            this.showFatalError(err);
        }
    }
    
    saveGame(overrideIslandId = null) {
        const prevSave = SaveSystem.load() || {};
        const structureData = this.structureSystem.collectSaveData(prevSave, this.currentIslandId);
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
            equippedBackpack: this.player.equippedBackpack || null,
            equippedBackpackQuality: this.player.equippedBackpackQuality || 1,
            defense: this.player.defense || 0,
            slots: this.inventory.slots,
            dayCount: timeData.dayCount,
            dayTimerMs: timeData.dayTimerMs,
            currentIslandId: overrideIslandId || this.currentIslandId,
            ...structureData
        });
    }

    getBlueprintCount() {
        return this.structureSystem.getBlueprintCount();
    }

    createBlueprint(id, x, y, opts) {
        return this.structureSystem.createBlueprint(id, x, y, opts);
    }

    onBlueprintClicked(site) {
        this.structureSystem?.onBlueprintClicked(site);
    }

    createWorkbench(x, y) {
        return this.structureSystem?.createWorkbench(x, y);
    }

    onWorkbenchClicked(wb) {
        this.structureSystem?.onWorkbenchClicked(wb);
    }

    createShelter(x, y) {
        return this.structureSystem?.createShelter(x, y);
    }

    createFence(x, y, type = 'fence', opts = {}) {
        return this.structureSystem?.createFence(x, y, type, opts);
    }

    onFenceClicked(fence) {
        this.structureSystem?.onFenceClicked(fence);
    }

    onShelterClicked(sh) {
        this.structureSystem?.onShelterClicked(sh);
    }

    createStash(x, y, type, opts) {
        return this.structureSystem?.createStash(x, y, type, opts);
    }

    onStashClicked(st) {
        this.structureSystem?.onStashClicked(st);
    }

    createCampfire(x, y) {
        return this.structureSystem.createCampfire(x, y);
    }

    spawnCampfireNearPlayer() {
        this.structureSystem.spawnStructureNearPlayer('campfire');
    }

    spawnStructureNearPlayer(id) {
        return this.structureSystem.spawnStructureNearPlayer(id);
    }

    placeStructureAt(id, x, y) {
        return this.structureSystem.placeStructureAt(id, x, y);
    }

    moveStructure(entity, id) {
        this.structureSystem.moveStructure(entity, id);
    }

    travelToIsland(targetIslandId) {
        if (!targetIslandId || targetIslandId === this.currentIslandId) return;
        if (this.isTraveling) return;
        // Hentikan proses update game loop saat traveling
        this.isTraveling = true;
        // Tutup dan bersihkan modal travel
        this.islandTravelUI?.closeModal();
        // Simpan game dengan pulau target sebagai pulau aktif
        this.saveGame(targetIslandId);
        // Hentikan auto-approach player
        if (this.player) this.player.cancelGathering();
        // scene.start() menjalankan siklus shutdown -> init -> create secara bersih dari awal
        this.time.delayedCall(10, () => {
            this.scene.start('WorldScene', { islandId: targetIslandId, fromTravel: true });
        });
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
        if (this.placementSystem && this.placementSystem.isActive) return;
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
            if (this.isTraveling || !this.scene.isActive()) return;
            if (!this.sys || !this.sys.isActive() || !this.player || this.player.isDead) {
                return;
            }

            if (this.player.coldPhase > 0) {
                if (!this._lastColdText || time > this._lastColdText + 5000) {
                    this._lastColdText = time;
                    this.showFloatingText(this.player.x, this.player.y - 25, 'Dingin!', '#3498db');
                }
            }

            // Frost Vignette: alpha mengikuti fase kedinginan (0-3) dengan lerp halus
            if (this.frostOverlay) {
                let targetAlpha = this.frostPhaseAlphas[this.player.coldPhase] ?? 0;
                // Breathing/pulsing halus saat Frostbite (Fase 3): hembusan napas beku
                if (this.player.coldPhase >= 3) {
                    targetAlpha += Math.sin(time * 0.003) * 0.05;
                }
                this.frostOverlay.alpha = Phaser.Math.Linear(this.frostOverlay.alpha, targetAlpha, 0.05);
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
            if (this.interactionSystem?.isCameraFocusedOnNode && (inputVec.x !== 0 || inputVec.y !== 0)) {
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

            const boss = this.spawningSystem && this.spawningSystem.alphaBoss;
            if (boss && boss.active && !boss.isDead) {
                const bossDist = Phaser.Math.Distance.Between(this.player.x, this.player.y, boss.x, boss.y);
                if (bossDist <= 550) {
                    if (!this.bossBar.isVisible) {
                        this.bossBar.show('👑 ' + boss.bossName.toUpperCase(), boss.hp, boss.maxHp);
                    } else {
                        this.bossBar.update(boss.hp, boss.maxHp);
                    }
                } else if (bossDist > 550 && this.bossBar.isVisible) {
                    this.bossBar.hide();
                }
            } else if (this.bossBar && this.bossBar.isVisible) {
                this.bossBar.hide();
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
        const nearestObj = this.interactionSystem?.findNearestInteractable(95);
        
        this.nearestInteractive = nearestDino || (nearestObj ? nearestObj.entity : null);
        
        if (this.actionButton) {
            this.actionButton.setContext(Boolean(nearestDino), nearestDino ? 'SERANG' : '', 0xff4757);
        }
        if (this.interactButton) {
            this.interactButton.setContext(Boolean(nearestObj), nearestObj ? nearestObj.label : '', 0x38bdf8);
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
        const pt = this.structureSystem.getSpawnPoint();
        this.gameOverUI.show(() => {
            this.player.respawn(pt.x, pt.y);
            this.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
            if (this.hud && typeof this.hud.render === 'function') this.hud.render();
            this.saveGame();
        });
    }

    // Ecosystem Respawner
    shutdown() {
        // 1. Matikan input listener global yang dibuat scene ini
        this.input.off('pointerdown');
        if (this._onPlayerHealthChanged) {
            this.events.off('player-health-changed', this._onPlayerHealthChanged);
            this._onPlayerHealthChanged = null;
        }
        if (this._onInventorySave && this.inventory) {
            this.inventory.off('inventory-updated', this._onInventorySave);
            this._onInventorySave = null;
        }
        if (this._onSceneResize) {
            this.scale.off('resize', this._onSceneResize);
            this._onSceneResize = null;
        }

        // 2. Hentikan tween & timer loop yang masih berjalan
        if (this.tweens) this.tweens.killAll();
        if (this.time) this.time.removeAllEvents();

        // 3. Tutup semua modal aktif lebih dulu
        if (this.islandTravelUI && typeof this.islandTravelUI.closeModal === 'function') this.islandTravelUI.closeModal();
        if (this.craftingUI && typeof this.craftingUI.closeModal === 'function') this.craftingUI.closeModal();
        if (this.inventoryModal && typeof this.inventoryModal.closeModal === 'function') this.inventoryModal.closeModal();
        if (this.stashModal && typeof this.stashModal.closeModal === 'function') this.stashModal.closeModal();
        if (this.constructionModal && typeof this.constructionModal.closeModal === 'function') this.constructionModal.closeModal();
        if (this.gameOverUI && typeof this.gameOverUI.hide === 'function') this.gameOverUI.hide();
        if (this.radialMenu && typeof this.radialMenu.hide === 'function') this.radialMenu.hide();

        // 4. Reset referensi interaksi
        this.nearestInteractive = null;

        // 5. Clean up UI components & systems
        const destroyAndNull = (prop) => {
            if (this[prop] && typeof this[prop].destroy === 'function') {
                this[prop].destroy();
            }
            this[prop] = null;
        };

        destroyAndNull('hud');
        destroyAndNull('healthBar');
        destroyAndNull('bossBar');
        destroyAndNull('craftingUI');
        destroyAndNull('inventoryModal');
        destroyAndNull('stashModal');
        destroyAndNull('constructionModal');
        destroyAndNull('islandTravelUI');
        destroyAndNull('gameOverUI');
        destroyAndNull('radialMenu');
        destroyAndNull('joystick');
        destroyAndNull('actionButton');
        destroyAndNull('interactButton');
        destroyAndNull('placementSystem');
        destroyAndNull('poolManager');
        destroyAndNull('spawningSystem');
        destroyAndNull('interactionSystem');
        destroyAndNull('structureSystem');
        destroyAndNull('timeCycle');

        // Visual background & overlays
        if (this.frostOverlay) {
            this.frostOverlay.destroy();
            this.frostOverlay = null;
        }
        if (this.islandLabel) {
            this.islandLabel.destroy();
            this.islandLabel = null;
        }
        if (this.groundBg) {
            this.groundBg.destroy();
            this.groundBg = null;
        }

        // Lepas listener game-level milik scene ini
        if (this._onPreStep) {
            this.game.events.off('prestep', this._onPreStep);
            this._onPreStep = null;
        }
        if (this._onPreRender) {
            this.game.events.off('prerender', this._onPreRender);
            this._onPreRender = null;
        }
        if (this._onPostRender) {
            this.game.events.off('postrender', this._onPostRender);
            this._onPostRender = null;
        }
    }
    
    destroy() {
        if (this.frostOverlay) {
            this.frostOverlay.destroy();
            this.frostOverlay = null;
        }
        if (this.stashModal && typeof this.stashModal.destroy === 'function') {
            this.stashModal.destroy();
        }
        this.constructionModal?.destroy?.();
        if (this.placementSystem && typeof this.placementSystem.destroy === 'function') this.placementSystem.destroy();
        // Clean up systems with destroy methods
        if (this.poolManager && typeof this.poolManager.destroy === 'function') this.poolManager.destroy();
        if (this.spawningSystem && typeof this.spawningSystem.destroy === 'function') this.spawningSystem.destroy();
        if (this.interactionSystem && typeof this.interactionSystem.destroy === 'function') this.interactionSystem.destroy();
        if (this.structureSystem && typeof this.structureSystem.destroy === 'function') this.structureSystem.destroy();
        if (this.timeCycle && typeof this.timeCycle.destroy === 'function') this.timeCycle.destroy();
        if (this.hud && typeof this.hud.destroy === 'function') this.hud.destroy();
        if (this.healthBar && typeof this.healthBar.destroy === 'function') this.healthBar.destroy();
        if (this.bossBar && typeof this.bossBar.destroy === 'function') this.bossBar.destroy();
        if (this.craftingUI && typeof this.craftingUI.destroy === 'function') this.craftingUI.destroy();
        if (this.inventoryModal && typeof this.inventoryModal.destroy === 'function') this.inventoryModal.destroy();
        if (this.gameOverUI && typeof this.gameOverUI.destroy === 'function') this.gameOverUI.destroy();
        if (this.radialMenu && typeof this.radialMenu.destroy === 'function') this.radialMenu.destroy();
        if (this.joystick && typeof this.joystick.destroy === 'function') this.joystick.destroy();
        if (this.actionButton) {
            this.actionButton.destroy();
            this.actionButton = null;
        }
        if (this.interactButton) {
            this.interactButton.destroy();
            this.interactButton = null;
        }

        // Clean up game loop event listeners to prevent leaks
        if (this._onPreStep) this.game.events.off('prestep', this._onPreStep);
        if (this._onPreRender) this.game.events.off('prerender', this._onPreRender);
        if (this._onPostRender) this.game.events.off('postrender', this._onPostRender);
        super.destroy();
    }
}
