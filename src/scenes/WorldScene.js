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
import { Campfire } from '../entities/Campfire.js';
import { PoolManager } from '../systems/PoolManager.js';
import { TimeCycleSystem } from '../systems/TimeCycleSystem.js';
import { SpawningSystem } from '../systems/SpawningSystem.js';
import { SurvivalTickSystem } from '../systems/SurvivalTickSystem.js';
import { InteractionSystem } from '../systems/InteractionSystem.js';
import { CampfireSystem } from '../systems/CampfireSystem.js';
import { PlacementSystem } from '../systems/PlacementSystem.js';
import { IslandSystem } from '../systems/IslandSystem.js';
import { IslandTravelUI } from '../ui/IslandTravelUI.js';
import { StashContainer } from '../entities/StashContainer.js';
import { StashSystem } from '../systems/StashSystem.js';
import { StashModal } from '../ui/StashModal.js';
import { Workbench } from '../entities/Workbench.js';
import { ConstructionSite } from '../entities/ConstructionSite.js';
import { ConstructionModal } from '../ui/ConstructionModal.js';
import { Shelter } from '../entities/Shelter.js';
import { STATIONS } from '../data/RecipeCatalog.js';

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
            this.campfireSystem = new CampfireSystem(this);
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
            this.dangerOverlay = this.add.rectangle(480, 270, 960, 540, 0xc0392b, 1).setScrollFactor(0).setDepth(950).setAlpha(0);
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

                const islandWorkbenches = (saved.workbenchesByIsland && saved.workbenchesByIsland[this.currentIslandId]) || [];
                for (const wb of islandWorkbenches) {
                    this.createWorkbench(wb.x, wb.y);
                }

                const islandChests = (saved.chestsByIsland && saved.chestsByIsland[this.currentIslandId]) || [];
                for (const ch of islandChests) {
                    this.createStash(ch.x, ch.y, 'chest', { slots: ch.slots });
                }

                const islandBlueprints = (saved.blueprintsByIsland && saved.blueprintsByIsland[this.currentIslandId]) || [];
                for (const bp of islandBlueprints) {
                    this.createBlueprint(bp.structureId, bp.x, bp.y, { progress: bp.progress });
                }

                const islandShelters = (saved.sheltersByIsland && saved.sheltersByIsland[this.currentIslandId]) || [];
                for (const sh of islandShelters) {
                    this.createShelter(sh.x, sh.y);
                }
            }
            
            if (this.hud && typeof this.hud.render === 'function') this.hud.render();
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
            this.physics.add.collider(this.player, this.stashGroup, null, (p, s) => s.stashType === 'chest', this);
            this.physics.add.collider(this.dinoGroup, this.stashGroup, null, (d, s) => s.stashType === 'chest', this);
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
            this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this);
            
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

                // Resize frost vignette agar tetap menutupi seluruh viewport
                if (this.frostOverlay) {
                    this.frostOverlay.setPosition(gameSize.width / 2, gameSize.height / 2);
                    this.frostOverlay.setScale(gameSize.width / 960, gameSize.height / 540);
                }
            };
            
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
        const workbenchesData = [];
        const chestsData = [];
        const blueprintsData = [];
        if (this.structuresGroup) {
            this.structuresGroup.getChildren().forEach(s => {
                if (s.active && !s.isDepleted && s.type === 'campfire') {
                    campfiresData.push({ x: s.x, y: s.y });
                }
                if (s.active && !s.isDepleted && s.type === 'workbench') {
                    workbenchesData.push({ x: s.x, y: s.y });
                }
            });
        }
        if (this.stashGroup) {
            this.stashGroup.getChildren().forEach(s => {
                if (s.active && s.stashType === 'chest') {
                    chestsData.push({ x: s.x, y: s.y, slots: s.storage ? s.storage.slots : [] });
                }
            });
        }

        if (this.blueprintGroup) {
            this.blueprintGroup.getChildren().forEach(bp => {
                if (bp.active && bp.type === 'blueprint') {
                    blueprintsData.push({ x: bp.x, y: bp.y, structureId: bp.structureId, progress: bp.progress || {} });
                }
            });
        }

        const sheltersData = [];
        if (this.structuresGroup) {
            this.structuresGroup.getChildren().forEach(s => {
                if (s.active && !s.isDepleted && s.type === 'shelter') {
                    sheltersData.push({ x: s.x, y: s.y });
                }
            });
        }

        const prevSave = SaveSystem.load();
        const campfiresByIsland = (prevSave && prevSave.campfiresByIsland) ? { ...prevSave.campfiresByIsland } : {};
        campfiresByIsland[this.currentIslandId] = campfiresData;
        const workbenchesByIsland = (prevSave && prevSave.workbenchesByIsland) ? { ...prevSave.workbenchesByIsland } : {};
        workbenchesByIsland[this.currentIslandId] = workbenchesData;
        const chestsByIsland = (prevSave && prevSave.chestsByIsland) ? { ...prevSave.chestsByIsland } : {};
        chestsByIsland[this.currentIslandId] = chestsData;
        const blueprintsByIsland = (prevSave && prevSave.blueprintsByIsland) ? { ...prevSave.blueprintsByIsland } : {};
        blueprintsByIsland[this.currentIslandId] = blueprintsData;

        const sheltersByIsland = (prevSave && prevSave.sheltersByIsland) ? { ...prevSave.sheltersByIsland } : {};
        sheltersByIsland[this.currentIslandId] = sheltersData;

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
            campfiresByIsland,
            workbenchesByIsland,
            chestsByIsland,
            blueprintsByIsland,
            sheltersByIsland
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
            if (p.x < 180 && p.y > this.scale.height - 180) return;
            if (e) e.stopPropagation();
            if (this.player.isDead) return;
            if (this.placementSystem && this.placementSystem.isActive) return;
            const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, dockX, dockY);
            if (dist > 450) {
                this.showFloatingText(this.player.x, this.player.y - 25, 'Terlalu jauh!', '#f39c12');
                return;
            }
            if (dist > 90) {
                this.player.approachTarget(dock, 90, () => {
                    if (!this.player.isDead) this.islandTravelUI.openModal();
                });
                return;
            }
            this.islandTravelUI.openModal();
        });
    }

    getBlueprintCount() {
        return this.blueprintGroup ? this.blueprintGroup.getChildren().filter(b => b.active).length : 0;
    }

    createBlueprint(structureId, x, y, options = {}) {
        const site = new ConstructionSite(this, x, y, structureId, options);
        if (this.blueprintGroup) {
            this.blueprintGroup.add(site);
        }
        return site;
    }

    onBlueprintClicked(site) {
        if (!site || !site.active || (this.player && this.player.isDead)) return;
        if (this.placementSystem && this.placementSystem.isActive) return;
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, site.x, site.y);
        if (dist > 450) {
            this.showFloatingText(this.player.x, this.player.y - 25, 'Terlalu jauh!', '#f39c12');
            return;
        }
        this.radialMenu?.hide();
        if (dist > 80) {
            this.player.approachTarget(site, 80, () => {
                if (site.active && !this.player.isDead && this.constructionModal) this.constructionModal.openModal(site);
            });
            return;
        }
        this.constructionModal?.openModal(site);
    }

    createWorkbench(x, y) {
        const workbench = new Workbench(this, x, y);
        if (this.structuresGroup) {
            this.structuresGroup.add(workbench);
        }
        return workbench;
    }

    onWorkbenchClicked(wb) {
        if (!wb || !wb.active || (this.player && this.player.isDead)) return;
        if (this.placementSystem && this.placementSystem.isActive) return;
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, wb.x, wb.y);
        if (dist > 450) {
            this.showFloatingText(this.player.x, this.player.y - 25, 'Terlalu jauh!', '#f39c12');
            return;
        }
        this.radialMenu?.hide();
        if (dist > 80) {
            this.player.approachTarget(wb, 80, () => {
                if (wb.active && !this.player.isDead && this.craftingUI) this.craftingUI.openModal(STATIONS.WORKBENCH, wb);
            });
            return;
        }
        this.craftingUI?.openModal(STATIONS.WORKBENCH, wb);
    }

    spawnStructureNearPlayer(structureId) {
        if (structureId === 'campfire') {
            this.spawnCampfireNearPlayer();
            return;
        }

        const x = Phaser.Math.Clamp(this.player.x + 56, 40, this.worldWidth - 40);
        const y = Phaser.Math.Clamp(this.player.y, 40, this.worldHeight - 40);

        if (structureId === 'workbench') {
            this.createWorkbench(x, y);
        }
        if (structureId === 'chest') {
            this.createStash(x, y, 'chest');
        }

        this.saveGame();
        this.craftingUI?.closeModal();
    }

    placeStructureAt(structureId, x, y) {
        if (structureId === 'campfire') {
            this.createCampfire(x, y);
        }
        if (structureId === 'workbench') {
            this.createWorkbench(x, y);
        }
        if (structureId === 'chest') {
            this.createStash(x, y, 'chest');
        }
        if (structureId === 'shelter') {
            this.createShelter(x, y);
        }
        this.saveGame();
    }

    moveStructure(entity, structureId) {
        if (!entity || !entity.active || !this.placementSystem) return;
        this.placementSystem.startPlacement(structureId, (px, py) => {
            if (!entity.active) return;
            entity.setPosition(px, py);
            entity.setDepth(10 + py * 0.1);
            if (entity.body && typeof entity.body.updateFromGameObject === 'function') {
                entity.body.updateFromGameObject();
            }
            if (entity.glowSprite && entity.glowSprite.active) {
                entity.glowSprite.setPosition(px, py - 10);
            }
            this.saveGame();
            this.showFloatingText(px, py - 30, 'Bangunan Dipindah!', '#38bdf8');
        }, null, entity);
    }

    createShelter(x, y) {
        const shelter = new Shelter(this, x, y);
        if (this.structuresGroup) {
            this.structuresGroup.add(shelter);
        }
        return shelter;
    }

    createStash(x, y, stashType = 'drop_bag', options = {}) {
        const stash = new StashContainer(this, x, y, stashType, options);
        if (this.stashGroup) {
            this.stashGroup.add(stash);
        }
        return stash;
    }

    onShelterClicked(shelter) {
        if (!shelter || !shelter.active || (this.player && this.player.isDead)) return;
        if (this.placementSystem && this.placementSystem.isActive) return;
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, shelter.x, shelter.y);
        if (dist > 80) {
            this.player.approachTarget(shelter, 80, () => this.onShelterClicked(shelter));
            return;
        }
        if (!this.timeCycle.isNight()) {
            this.showFloatingText(this.player.x, this.player.y - 30, 'Hanya bisa tidur saat malam!', '#f39c12');
            return;
        }
        this.player.setVelocity(0, 0);
        this.cameras.main.fade(500, 0, 0, 0, false, (cam, progress) => {
            if (progress === 1) {
                this.timeCycle.skipToMorning();
                this.player.heal(100);
                this.player.hunger = Math.max(0, this.player.hunger - 15);
                this.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
                this.saveGame();
                this.cameras.main.fadeIn(500, 0, 0, 0);
                this.showFloatingText(this.player.x, this.player.y - 30, '🌅 Selamat Pagi! HP Pulih Penuh', '#2ecc71');
            }
        });
    }

    onStashClicked(stash) {
        if (!stash || !stash.active || (this.player && this.player.isDead)) return;
        if (this.placementSystem && this.placementSystem.isActive) return;
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, stash.x, stash.y);
        if (dist > 450) {
            this.showFloatingText(this.player.x, this.player.y - 25, 'Terlalu jauh!', '#f39c12');
            return;
        }
        this.radialMenu?.hide();
        if (dist > 80) {
            this.player.approachTarget(stash, 80, () => {
                if (stash.active && !this.player.isDead && this.stashModal) this.stashModal.openModal(stash);
            });
            return;
        }
        this.stashModal?.openModal(stash);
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

            const isColdNow = Boolean(this.player && this.player.isCold);
            if (isColdNow) {
                if (!this._lastColdText || time > this._lastColdText + 5000) {
                    this._lastColdText = time;
                    this.showFloatingText(this.player.x, this.player.y - 25, 'Dingin!', '#3498db');
                }
            }
            if (this.player && typeof this.player.setColdEffect === 'function' && this.player._isCold !== isColdNow) {
                this.player.setColdEffect(isColdNow);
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
        let spawnX = 1000;
        let spawnY = 1000;
        if (this.structuresGroup) {
            const shelter = this.structuresGroup.getChildren().find(s => s.type === 'shelter' && s.active && !s.isDepleted);
            if (shelter) {
                spawnX = shelter.x;
                spawnY = shelter.y + 20;
            }
        }
        this.gameOverUI.show(() => {
            this.player.respawn(spawnX, spawnY);
            this.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
            if (this.hud && typeof this.hud.render === 'function') this.hud.render();
            this.saveGame();
        });
    }

    // Ecosystem Respawner
    shutdown() {
        // 1. Matikan input listener global yang dibuat scene ini
        this.input.off('pointerdown');

        // 2. Hentikan tween & timer loop yang masih berjalan
        if (this.tweens) this.tweens.killAll();
        if (this.time) this.time.removeAllEvents();

        // 3. Tutup modal aktif (JANGAN destroy manual; scene graph Phaser yang menghancurkan)
        if (this.islandTravelUI && typeof this.islandTravelUI.closeModal === 'function') this.islandTravelUI.closeModal();
        if (this.craftingUI && typeof this.craftingUI.closeModal === 'function') this.craftingUI.closeModal();
        if (this.inventoryModal && typeof this.inventoryModal.closeModal === 'function') this.inventoryModal.closeModal();
        if (this.stashModal && typeof this.stashModal.closeModal === 'function') this.stashModal.closeModal();
        if (this.constructionModal && typeof this.constructionModal.closeModal === 'function') this.constructionModal.closeModal();

        // 4. Reset referensi interaksi
        this.nearestInteractive = null;

        if (this.placementSystem && typeof this.placementSystem.destroy === 'function') this.placementSystem.destroy();
        // Clean up systems with destroy methods
        if (this.poolManager && typeof this.poolManager.destroy === 'function') this.poolManager.destroy();
        if (this.spawningSystem && typeof this.spawningSystem.destroy === 'function') this.spawningSystem.destroy();
        if (this.interactionSystem && typeof this.interactionSystem.destroy === 'function') this.interactionSystem.destroy();
        if (this.campfireSystem && typeof this.campfireSystem.destroy === 'function') this.campfireSystem.destroy();
        if (this.timeCycle && typeof this.timeCycle.destroy === 'function') this.timeCycle.destroy();

        // Lepas listener game-level & resize milik scene ini (tidak dibersihkan otomatis oleh scene graph)
        if (this._onPreStep) this.game.events.off('prestep', this._onPreStep);
        if (this._onPreRender) this.game.events.off('prerender', this._onPreRender);
        if (this._onPostRender) this.game.events.off('postrender', this._onPostRender);
        if (this._onSceneResize) this.scale.off('resize', this._onSceneResize);
    }
    
    destroy() {
        if (this.frostOverlay) {
            this.frostOverlay.destroy();
            this.frostOverlay = null;
        }
        if (this.stashModal && typeof this.stashModal.destroy === 'function') {
            this.stashModal.destroy();
        }
        this.constructionModal?.destroy();
        if (this.placementSystem && typeof this.placementSystem.destroy === 'function') this.placementSystem.destroy();
        // Clean up systems with destroy methods
        if (this.poolManager && typeof this.poolManager.destroy === 'function') this.poolManager.destroy();
        if (this.spawningSystem && typeof this.spawningSystem.destroy === 'function') this.spawningSystem.destroy();
        if (this.interactionSystem) this.interactionSystem.destroy();
        if (this.campfireSystem) this.campfireSystem.destroy();
        if (this.timeCycle) this.timeCycle.destroy();
        if (this.hud) this.hud.destroy();
        if (this.healthBar) this.healthBar.destroy();
        if (this.bossBar && typeof this.bossBar.destroy === 'function') this.bossBar.destroy();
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
