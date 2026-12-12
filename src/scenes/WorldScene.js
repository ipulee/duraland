import { Player } from '../entities/Player.js?v=surv15d';
import Dinosaur from '../entities/Dinosaur.js?v=polish16';
import { VirtualJoystick } from '../ui/VirtualJoystick.js?v=ldoe1';
import { ActionButton } from '../ui/ActionButton.js?v=ldoe1';
import { ResourceNode } from '../entities/ResourceNode.js?v=ldoe1';
import { Inventory } from '../systems/Inventory.js?v=surv14';
import { InventoryHUD } from '../ui/InventoryHUD.js?v=surv14';
import { HealthBar } from '../ui/HealthBar.js?v=surv15b';
import LootItem from '../entities/LootItem.js?v=ldoe1';
import { CraftingUI } from '../ui/CraftingUI.js?v=camp14';
import { CraftingSystem } from '../systems/CraftingSystem.js?v=ldoe1';
import { GameOverUI } from '../ui/GameOverUI.js?v=ldoe1';
import { RadialMenu } from '../ui/RadialMenu.js?v=ldoe1';
import { SaveSystem } from '../systems/SaveSystem.js?v=surv14';
import { Campfire } from '../entities/Campfire.js?v=surv14g';

export class WorldScene extends Phaser.Scene {
    constructor() {
        super({ key: 'WorldScene' });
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
            
            // Single viewport-sized TileSprite (960x540) fixed to camera
            this.groundBg = this.add.tileSprite(480, 270, 960, 540, 'ground_iso')
                .setScrollFactor(0)
                .setDepth(-100);
            
            // Create player at center of map
            this.player = new Player(this, this.worldWidth / 2, this.worldHeight / 2);
            
            // Setup camera
            this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);
            this.cameras.main.startFollow(this.player, false, 0.12, 0.12);
            // Default zoom for proper UI fit
            this.cameras.main.setZoom(1.0);
            
            // Structures group (campfires)

            // LOAD SAVE
            // Initialize physics groups in required order
            this.resourceNodes = this.physics.add.staticGroup();
            this.structuresGroup = this.physics.add.staticGroup();
            const saved = SaveSystem.load();

            // 2. Initialize inventory system
            this.inventory = new Inventory(10);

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
            
            // 4. Initialize Health Bar
            this.healthBar = new HealthBar(this);
            this.dayCount = (saved && saved.dayCount) ? saved.dayCount : 1;
            this.dayTimerMs = (saved && saved.dayTimerMs) ? saved.dayTimerMs : 0;
            this.dayCycleDuration = 60000;
            this.lastDayTickTime = 0;
            this.nightOverlay = this.add.rectangle(480, 270, 960, 540, 0x090e24, 1).setScrollFactor(0).setDepth(900).setAlpha(0);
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
                this.player.harvestPower = saved.harvestPower ?? 1;
                this.player.attackDamage = saved.attackDamage ?? 5;
                
                // Update visual equip
                if (this.player.harvestPower > 1) {
                    this.player.setTint(0x00ffaa); // Axe tint
                } else if (this.player.attackDamage > 5) {
                    this.player.setTint(0xffaa00); // Spear tint
                }
                
                // Restore campfires
                if (saved && Array.isArray(saved.campfires)) {
                    for (const cf of saved.campfires) {
                        this.createCampfire(cf.x, cf.y);
                    }
                }
            }
            
            this.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
            
            // Listen for player health/hunger changes
            this.events.on('player-health-changed', (currentHp, maxHp, hunger, maxHunger) => {
                this.healthBar.setValue(currentHp, maxHp, hunger ?? this.player.hunger, maxHunger ?? this.player.maxHunger);
            });
            
            // 4. Create resource nodes group and loot group
            this.spawnResourceNodes();
            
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
            this.spawnDinosaurs();
            
            // Register colliders and overlap after groups are ready
            this.physics.add.collider(this.player, this.resourceNodes);
            this.physics.add.collider(this.player, this.structuresGroup);
            this.physics.add.collider(this.player, this.dinoGroup);
            this.physics.add.collider(this.dinoGroup, this.resourceNodes);
            this.physics.add.collider(this.dinoGroup, this.structuresGroup);
            this.physics.add.overlap(this.player, this.lootGroup, this.handleLootPickup, null, this);
            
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
            
            // Initialize Crafting UI
            this.craftingUI = new CraftingUI(this, this.inventory, this.player);
            
            // Initialize Game Over UI
            this.gameOverUI = new GameOverUI(this);
            
            // Initialize Radial Menu
            this.radialMenu = new RadialMenu(this);
            
            // Camera focus flag
            this.isCameraFocusedOnNode = false;
            
            
            // Close radial menu when clicking empty space
            this.input.on('pointerdown', (pointer) => {
                if (this.radialMenu) {
                    this.radialMenu.hide();
                }
                this.resetCameraToPlayer();
                // NOTE: Don't cancel gathering here - player can close menu while queue runs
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
                
                // Reposition crafting UI toggle button
                if (this.craftingUI && this.craftingUI.toggleButton) {
                    this.craftingUI.toggleButton.setPosition(gameSize.width - 60, 60);
                }
                
                // Reposition health bar (it's fixed to camera, so no need to reposition)
                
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
    
    saveGame() {
        const now = this.time.now;
        if (now - this.lastAutoSave < 10000) return; // Throttle to 10 seconds
        this.lastAutoSave = now;
        
        SaveSystem.save({
            hp: this.player.hp,
            maxHp: this.player.maxHp,
            hunger: this.player.hunger,
            maxHunger: this.player.maxHunger,
            harvestPower: this.player.harvestPower,
            attackDamage: this.player.attackDamage,
            slots: this.inventory.slots,
            dayCount: this.dayCount,
            dayTimerMs: this.dayTimerMs
        });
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
        const fire = new Campfire(this, x, y);
        this.structuresGroup.add(fire);
        return fire;
    }
    
    spawnCampfireNearPlayer() {
        // Place campfire to the right of player
        let x = this.player.x + 52;
        let y = this.player.y;
        
        // Clamp to world bounds
        x = Phaser.Math.Clamp(x, 40, this.worldWidth - 40);
        y = Phaser.Math.Clamp(y, 40, this.worldHeight - 40);
        
        this.createCampfire(x, y);
        this.saveGame();
        
        // Close crafting UI so player can see the campfire
        if (this.craftingUI && typeof this.craftingUI.closeModal === 'function') {
            this.craftingUI.closeModal();
        }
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
        if (this.player.isDead) return;
        
        // Combat only: find nearest dino in attack range
        const nearestDino = this.findNearestDino();
        
        if (nearestDino) {
            const dinoDistance = Phaser.Math.Distance.Between(
                this.player.x, this.player.y,
                nearestDino.x, nearestDino.y
            );
            
            if (dinoDistance <= this.player.interactionRange) {
                // Attack the dinosaur
                this.player.attack(nearestDino);
                // Floating text for damage dealt to dino
                this.showFloatingText(nearestDino.x, nearestDino.y - 20, `-${this.player.attackDamage}`, '#f1c40f');
                return;
            }
        }
        
        // No dino in range - action button does nothing for resource nodes
        // (Resource nodes are interacted via direct tap)
    }
    
    // Camera focus helper
    resetCameraToPlayer() {
        if (!this.isCameraFocusedOnNode) return;
        this.isCameraFocusedOnNode = false;
        this.cameras.main.stopFollow();
        this.cameras.main.pan(
            this.player.x,
            this.player.y,
            320,
            'Sine.easeInOut',
            true,
            (camera, progress) => {
                if (progress === 1 && !this.isCameraFocusedOnNode) {
                    camera.startFollow(this.player, false, 0.12, 0.12);
                }
            }
        );
    }
    
    onNodeClicked(node) {
        if (this.player.isDead) return;
        
        // Check distance from player to node
        const dist = Phaser.Math.Distance.Between(
            this.player.x, this.player.y,
            node.x, node.y
        );
        
        // Too far to even open menu
        if (dist > 400) {
            this.showFloatingText(this.player.x, this.player.y - 25, 'Terlalu jauh!', '#f39c12');
            return;
        }
        
        // Focus camera on node smoothly
        this.isCameraFocusedOnNode = true;
        this.cameras.main.stopFollow();
        this.cameras.main.pan(node.x, node.y, 350, 'Sine.easeInOut', true);
        
        // Open radial menu with player reference for queue system
        this.radialMenu.show(node, this.player, (targetNode, item) => {
            // Check available stock (excluding queued)
            const available = item.qty - this.player.getQueuedCount(targetNode, item.id);
            if (available <= 0) {
                this.showFloatingText(this.player.x, this.player.y - 25, 'Stok sudah habis diantrikan!', '#e67e22');
                return;
            }
            
            // Campfire special handling
            if (targetNode.type === 'campfire') {
                if (item.id === 'cook_meat') {
                    // Check materials before queueing: need 1 meat + 1 branch
                    const hasMeat = this.inventory.hasItem('meat', 1);
                    const hasBranch = this.inventory.hasItem('branch', 1);
                    if (!hasMeat || !hasBranch) {
                        this.showFloatingText(this.player.x, this.player.y - 25, 'Butuh 1 Daging & 1 Ranting!', '#e74c3c');
                        return;
                    }
                } else if (item.id === 'dismantle') {
                    // dismantle doesn't need pre-check
                    const hasTool = this.inventory.hasItem('tool', 1);
                    if (!hasTool) {
                        this.showFloatingText(this.player.x, this.player.y - 25, 'Butuh 1 Alat!', '#e74c3c');
                        return;
                    }
                }
            }
            
            // Enqueue gather task - player will auto-approach if far, or gather immediately if close
            this.player.enqueueGather(targetNode, item, () => {
                // Check if node is still valid
                if (!targetNode.active) return;
                
                // Campfire special handling on completion
                if (targetNode.type === 'campfire') {
                    if (item.id === 'cook_meat') {
                        // Consume 1 meat and 1 branch
                        this.inventory.removeItem('meat', 1);
                        this.inventory.removeItem('branch', 1);
                        // Add cooked meat
                        const added = this.inventory.addItem('cooked_meat', 'Matang', 1);
                        if (added) {
                            this.showFloatingText(this.player.x, this.player.y - 25, '+1 Matang', '#f1c40f');
                        } else {
                            this.showFloatingText(this.player.x, this.player.y - 25, 'Tas Penuh!', '#e74c3c');
                        }
                        return;
                    } else if (item.id === 'dismantle') {
                        // Return 1 stone and 1 tool
                        this.inventory.addItem('stone', 'Batu', 1);
                        this.inventory.addItem('tool', 'Alat', 1);
                        // Destroy campfire
                        targetNode.isDepleted = true;
                        targetNode.destroy();
                        this.saveGame();
                        this.radialMenu.hide();
                        return;
                    }
                }
                
                // Consume resource from node (for regular nodes)
                targetNode.consumeResource(item.id);
                
                // Add to inventory
                const added = this.inventory.addItem(item.id, item.name, 1);
                
                if (added) {
                    this.showFloatingText(this.player.x, this.player.y - 25, `+1 ${item.name}`, '#2ecc71');
                } else {
                    this.showFloatingText(this.player.x, this.player.y - 25, 'Tas Penuh!', '#e74c3c');
                }
            });
        });
    }
    
    findNearestDino() {
        let nearestDino = null;
        let nearestDistance = Infinity;
        
        this.dinoGroup.getChildren().forEach(dino => {
            if (!dino.active) return;
            
            const distance = Phaser.Math.Distance.Between(
                this.player.x, this.player.y,
                dino.x, dino.y
            );
            
            if (distance < nearestDistance && distance <= this.player.interactionRange) {
                nearestDistance = distance;
                nearestDino = dino;
            }
        });
        
        return nearestDino;
    }
    
    findNearestResourceNode() {
        let nearestNode = null;
        let nearestDistance = Infinity;
        
        this.resourceNodes.getChildren().forEach(node => {
            if (node.isDepleted) return;
            
            const distance = Phaser.Math.Distance.Between(
                this.player.x, this.player.y,
                node.x, node.y
            );
            
            if (distance < nearestDistance && distance <= this.player.interactionRange) {
                nearestDistance = distance;
                nearestNode = node;
            }
        });
        
        return nearestNode;
    }
    
    collectLoot(lootItem) {
        const itemData = lootItem.itemData;
        const success = this.inventory.addItem(itemData.id, itemData.name, 1);
        
        if (success) {
            // Floating combat text for loot pickup
            this.showFloatingText(lootItem.x, lootItem.y, `+1 ${itemData.name}`, '#2ecc71');
            lootItem.destroy();
        }
        // If inventory full, loot stays on ground
    }
    
    handleLootPickup(player, lootItem) {
        this.collectLoot(lootItem);
    }
    
    update(time, delta) {
        try {
            // Skip player movement if dead
            if (this.player.isDead) {
                return;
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
            
            if (this.dinoGroup) {
                const dinos = this.dinoGroup.getChildren();
                for (let i = 0; i < dinos.length; i++) {
                    const dino = dinos[i];
                    if (dino.active) {
                        dino.setDepth(10 + dino.y * 0.1);
                    }
                }
            }
            
            if (this.lootGroup) {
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

            // Day progression
            this.dayTimerMs += (delta || 16.6);
            if (this.dayTimerMs >= this.dayCycleDuration) {
                this.dayTimerMs -= this.dayCycleDuration;
                this.dayCount += 1;
            }
            if (time > this.lastDayTickTime + 400) {
                this.lastDayTickTime = time;
                const p = this.dayTimerMs / this.dayCycleDuration;
                let nf = 0;
                if (p >= 0.50 && p < 0.65) nf = (p - 0.50) / 0.15;
                else if (p >= 0.65 && p < 0.90) nf = 1;
                else if (p >= 0.90) nf = (1.0 - p) / 0.10;
                this.nightOverlay.setAlpha(nf * 0.48);
                this.healthBar.setDayInfo(this.dayCount, p >= 0.58);
                this.healthBar.setGearInfo(this.player.harvestPower, this.player.attackDamage);
                this.structuresGroup.getChildren().forEach(s => { if (s.setNightIntensity) s.setNightIntensity(nf); });
                if (!this.player.isDead && (this.player.hp <= 25 || this.player.hunger === 0)) {
                    const pulse = 0.14 + Math.sin(time * 0.007) * 0.09;
                    this.dangerOverlay.setAlpha(pulse);
                } else {
                    this.dangerOverlay.setAlpha(0);
                }
            }

            // Magnet loot
            if (this.lootGroup && this.lootGroup.getLength() > 0) {
                const px = this.player.x;
                const py = this.player.y;
                const loots = this.lootGroup.getChildren();
                for (let i = 0; i < loots.length; i++) {
                    const loot = loots[i];
                    const dist = Phaser.Math.Distance.Between(loot.x, loot.y, px, py);
                    if (dist < 80) {
                        this.physics.moveTo(loot, px, py, 250);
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
                if (this.dinoGroup) {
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

            // Ecosystem Respawner - check every 10 seconds
            if (time > this.lastRespawnCheck + 10000) {
                this.lastRespawnCheck = time;
                this.checkAndRespawnEntities();
            }

            // HUNGER DRAIN - every 4 seconds
            if (time > this.lastHungerTick + 4000) {
                this.lastHungerTick = time;
                if (!this.player.isDead) {
                    this.player.hunger = Math.max(0, this.player.hunger - 1);
                    
                    if (this.player.hunger === 0) {
                        // Starvation damage
                        this.player.takeDamage(2);
                        this.showFloatingText(this.player.x, this.player.y - 25, 'Lapar!', '#e67e22');
                    }
                    
                    this.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
                }
            }
            
            // CAMPFIRE HEAL AURA - every 2.5 seconds
            if (time > this.lastCampfireHealTick + 2500) {
                this.lastCampfireHealTick = time;
                if (!this.player.isDead && this.player.hp < this.player.maxHp) {
                    // Check for nearby campfires
                    const campfires = this.structuresGroup.getChildren();
                    for (let i = 0; i < campfires.length; i++) {
                        const cf = campfires[i];
                        if (cf.active && !cf.isDepleted) {
                            const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, cf.x, cf.y);
                            if (dist <= 95) {
                                this.player.heal(2);
                                this.healthBar.setValue(this.player.hp, this.player.maxHp, this.player.hunger, this.player.maxHunger);
                                this.showFloatingText(this.player.x, this.player.y - 30, '+2 HP', '#2ecc71');
                                break; // Only heal from one campfire per tick
                            }
                        }
                    }
                }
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
        const txt = this.add.text(x, y - 15, message, {
            fontSize: '13px',
            fill: color,
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(1500);

        this.tweens.add({
            targets: txt,
            y: y - 40,
            alpha: { value: 0, ease: 'Expo.easeIn' },
            duration: 1500,
            onComplete: () => {
                if (txt && txt.active) txt.destroy();
            }
        });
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
        // Clean up game loop event listeners to prevent leaks
        this.game.events.off('prestep', this._onPreStep);
        this.game.events.off('prerender', this._onPreRender);
        this.game.events.off('postrender', this._onPostRender);
    }
    
    destroy() {
        // Clean up game loop event listeners to prevent leaks
        this.game.events.off('prestep', this._onPreStep);
        this.game.events.off('prerender', this._onPreRender);
        this.game.events.off('postrender', this._onPostRender);
        super.destroy();
    }
}
