import { CraftingSystem } from '../systems/CraftingSystem.js';
import { ItemCatalog } from '../data/ItemCatalog.js';
import { TierCatalog } from '../data/TierCatalog.js';
import { RecipeCatalog, STATIONS } from '../data/RecipeCatalog.js';

export class CraftingUI {
    constructor(scene, inventory, player) {
        this.scene = scene;
        this.inventory = inventory;
        this.player = player;
        this.isOpen = false;
        this.modalElements = [];
        this.selectedRecipeId = CraftingSystem.RECIPES[0].id;
        this.stationMode = STATIONS.HAND;
        this.activeWorkbench = null;
        this.allocations = {};
        this.nearbyChests = [];
        this.recipeScrollIndex = 0;
        this.maxVisibleRecipes = 5;

        this.createToggleButton();
    }

    createToggleButton() {
        const { width } = this.scene.scale;

        // Toggle button at top-right using rectangle
        this.toggleButton = this.scene.add.rectangle(width - 40, 40, 48, 48, 0x333333, 0.9);
        this.toggleButton.setStrokeStyle(2, 0xffffff);
        this.toggleButton.setScrollFactor(0);
        this.toggleButton.setDepth(1500);
        this.toggleButton.setInteractive({ useHandCursor: true });

        // Icon text
        this.toggleButtonText = this.scene.add.text(width - 40, 40, '🔨', {
            fontSize: '22px',
            fontFamily: 'Arial'
        }).setOrigin(0.5);
        this.toggleButtonText.setScrollFactor(0);
        this.toggleButtonText.setDepth(1501);

        this.toggleButton.on('pointerdown', () => this.toggleModal());
        this.toggleButton.on('pointerover', () => this.toggleButton.setFillStyle(0x555555, 0.9));
        this.toggleButton.on('pointerout', () => this.toggleButton.setFillStyle(0x333333, 0.9));

        this.handleResize = (gameSize) => {
            if (this.toggleButton && this.toggleButton.active) {
                this.toggleButton.setPosition(gameSize.width - 40, 40);
                this.toggleButtonText.setPosition(gameSize.width - 40, 40);
            }
        };
        this.scene.scale.on('resize', this.handleResize);
    }

    formatCost(costArray) {
        return costArray.map(c => `${c.count}x ${c.id}`).join(', ');
    }

    getMaterialName(id) {
        return ItemCatalog.getName(id);
    }

    renderIcon(x, y, itemIdOrIconKey, scale = 1.4) {
        const key = this.scene.textures.exists(itemIdOrIconKey) ? itemIdOrIconKey : ItemCatalog.getIconKey(itemIdOrIconKey);
        const isStructure = RecipeCatalog.getRecipe(itemIdOrIconKey)?.type === 'structure';
        if (key && this.scene.textures.exists(key)) {
            const img = this.scene.add.image(x, y, key)
                .setScrollFactor(0).setDepth(3503);
            if (isStructure) {
                img.setDisplaySize(32, 32);
            } else {
                img.setScale(scale);
            }
            this.modalElements.push(img);
        } else {
            const fallback = this.scene.add.rectangle(x, y, 22, 22, 0x7f8c8d)
                .setStrokeStyle(1, 0xffffff).setScrollFactor(0).setDepth(3503);
            this.modalElements.push(fallback);
        }
    }

    getAllocatedCountByCost(cost) {
        let total = 0;
        for (const [key, used] of Object.entries(this.allocations)) {
            if (used <= 0) continue;
            const resolved = CraftingSystem.resolveSlot(key, this.inventory, this.nearbyChests);
            if (resolved.slot && CraftingSystem.matchesCost(resolved.slot.id, cost)) {
                total += used;
            }
        }
        return total;
    }

    openModal(stationMode = null, workbenchEntity = null) {
        if (stationMode) {
            this.stationMode = stationMode;
            this.activeWorkbench = workbenchEntity;
        }
        this.scene.constructionModal?.closeModal?.();
        if (this.scene.inventoryModal && this.scene.inventoryModal.isOpen) {
            this.scene.inventoryModal.closeModal();
        }
        if (this.scene.stashModal && this.scene.stashModal.isOpen) {
            this.scene.stashModal.closeModal();
        }
        if (this.scene.islandTravelUI && this.scene.islandTravelUI.isOpen) {
            this.scene.islandTravelUI.closeModal();
        }
        if (this.toggleButton) this.toggleButton.setVisible(false);
        if (this.toggleButtonText) this.toggleButtonText.setVisible(false);
        if (this.scene.inventoryModal?.bagButton) this.scene.inventoryModal.bagButton.setVisible(false);
        if (this.scene.inventoryModal?.bagButtonText) this.scene.inventoryModal.bagButtonText.setVisible(false);

        this.modalElements.forEach(el => el && el.destroy());
        this.modalElements = [];
        this.isOpen = true;

        const scene = this.scene;
        const { width, height } = scene.scale;
        const cx = width / 2;
        const cy = height / 2;
        const w = Math.min(780, width * 0.94);
        const h = Math.min(460, height * 0.92);

        // Detect nearby chests around player when in Workbench mode (radius 220px)
        this.nearbyChests = (this.stationMode === STATIONS.WORKBENCH && this.player && scene.stashSystem)
            ? scene.stashSystem.findNearbyChests(this.player.x, this.player.y, 220)
            : [];

        const blocker = scene.add.rectangle(cx, cy, width, height, 0x000000, 0.65)
            .setScrollFactor(0).setDepth(3500).setInteractive();
        blocker.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });

        const card = scene.add.rectangle(cx, cy, w, h, 0x0f172a, 0.98)
            .setStrokeStyle(2, 0x334155).setScrollFactor(0).setDepth(3501).setInteractive();
        card.on('pointerdown', (p, lx, ly, e) => { if (e) e.stopPropagation(); });

        const headerBg = scene.add.rectangle(cx, cy - h / 2 + 22, w - 4, 42, 0x1e293b, 1)
            .setScrollFactor(0).setDepth(3502);
        const title = scene.add.text(cx - w / 2 + 20, cy - h / 2 + 22,
            this.stationMode === STATIONS.WORKBENCH ? '⚒️ MEJA KERJA' : '🔨 KERAJINAN TANGAN', {
            fontSize: '20px', fontFamily: 'system-ui, sans-serif', fontStyle: 'bold', fill: '#f8fafc'
        }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(3503);

        const closeBtn = scene.add.rectangle(cx + w / 2 - 26, cy - h / 2 + 22, 36, 32, 0xef4444, 0.95)
            .setStrokeStyle(1, 0xffffff, 0.3).setScrollFactor(0).setDepth(3502).setInteractive({ useHandCursor: true });
        const closeTxt = scene.add.text(cx + w / 2 - 26, cy - h / 2 + 22, '✕', {
            fontSize: '22px', fontStyle: 'bold', fill: '#ffffff'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(3503);
        closeBtn.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            this.closeModal();
        });
        closeBtn.on('pointerover', () => closeBtn.setFillStyle(0xdc2626, 0.95));
        closeBtn.on('pointerout', () => closeBtn.setFillStyle(0xef4444, 0.95));
        this.modalElements.push(blocker, card, headerBg, title, closeBtn, closeTxt);

        if (this.stationMode === STATIONS.WORKBENCH && this.activeWorkbench && this.activeWorkbench.active) {
            const createHeaderButton = (x, buttonW, label, color, onTap) => {
                const button = scene.add.rectangle(x, cy - h / 2 + 22, buttonW, 28, color, 0.95)
                    .setStrokeStyle(1, 0xffffff, 0.3)
                    .setScrollFactor(0)
                    .setDepth(3502)
                    .setInteractive({ useHandCursor: true });
                const text = scene.add.text(x, cy - h / 2 + 22, label, {
                    fontSize: '12px', fontStyle: 'bold', fill: '#ffffff'
                }).setOrigin(0.5).setScrollFactor(0).setDepth(3503);
                button.on('pointerdown', (p, lx, ly, e) => {
                    if (e) e.stopPropagation();
                    onTap();
                });
                this.modalElements.push(button, text);
            };

            createHeaderButton(cx + w / 2 - 190, 76, 'PINDAH', 0x0284c7, () => {
                const wb = this.activeWorkbench;
                this.closeModal();
                this.scene.moveStructure?.(wb, 'workbench');
            });
            createHeaderButton(cx + w / 2 - 102, 86, 'BONGKAR', 0xd97706, () => {
                const inventory = this.inventory;
                const canStackStone = inventory.slots.some(slot => slot
                    && slot.id === 'stone'
                    && (slot.quality || 1) === 1
                    && slot.count < ItemCatalog.getMaxStack('stone', inventory.maxStack));
                const canStackLog = inventory.slots.some(slot => slot
                    && slot.id === 'log'
                    && (slot.quality || 1) === 1
                    && slot.count < ItemCatalog.getMaxStack('log', inventory.maxStack));
                const neededSlots = (canStackStone ? 0 : 1) + (canStackLog ? 0 : 1);
                if (inventory.getEmptySlotCount() < neededSlots) {
                    this.scene.showFloatingText?.(this.player.x, this.player.y - 25, 'Tas Penuh!', '#e74c3c');
                    return;
                }

                inventory.addItem('stone', 'Batu', 1, 1);
                inventory.addItem('log', 'Batang', 1, 1);
                const wb = this.activeWorkbench;
                this.closeModal();
                wb.isDepleted = true;
                wb.destroy();
                this.scene.saveGame?.();
                this.scene.showFloatingText?.(this.player.x, this.player.y - 25, 'Meja Kerja Dibongkar', '#f59e0b');
            });
        }

        // KOLOM KIRI: Daftar Resep (Scrollable)
        const leftCx = cx - 235;
        const { RECIPES } = CraftingSystem;
        const maxScroll = Math.max(0, RECIPES.length - this.maxVisibleRecipes);
        this.recipeScrollIndex = Phaser.Math.Clamp(this.recipeScrollIndex, 0, maxScroll);

        const canScrollUp = this.recipeScrollIndex > 0;
        const upBtn = scene.add.rectangle(leftCx, cy - 162, 250, 22, 0x334155, canScrollUp ? 0.95 : 0.3)
            .setScrollFactor(0).setDepth(3502);
        const upTxt = scene.add.text(leftCx, cy - 162, '▲', { fontSize: '12px', fill: '#ffffff' })
            .setOrigin(0.5).setScrollFactor(0).setDepth(3503).setAlpha(canScrollUp ? 1 : 0.3);
        if (canScrollUp) {
            upBtn.setInteractive({ useHandCursor: true }).on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                this.recipeScrollIndex--;
                this.openModal();
            });
        }
        this.modalElements.push(upBtn, upTxt);

        const canScrollDown = this.recipeScrollIndex < maxScroll;
        const downBtn = scene.add.rectangle(leftCx, cy + 130, 250, 22, 0x334155, canScrollDown ? 0.95 : 0.3)
            .setScrollFactor(0).setDepth(3502);
        const downTxt = scene.add.text(leftCx, cy + 130, '▼', { fontSize: '12px', fill: '#ffffff' })
            .setOrigin(0.5).setScrollFactor(0).setDepth(3503).setAlpha(canScrollDown ? 1 : 0.3);
        if (canScrollDown) {
            downBtn.setInteractive({ useHandCursor: true }).on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                this.recipeScrollIndex++;
                this.openModal();
            });
        }
        this.modalElements.push(downBtn, downTxt);

        const visibleRecipes = RECIPES.slice(this.recipeScrollIndex, this.recipeScrollIndex + this.maxVisibleRecipes);
        const startY = cy - 128;
        const stepY = 52;

        visibleRecipes.forEach((recipe, i) => {
            const ry = startY + i * stepY;
            const isSelected = recipe.id === this.selectedRecipeId;
            const canAfford = CraftingSystem.canCraft(recipe.id, this.inventory);
            const requiresWorkbench = recipe.station === STATIONS.WORKBENCH && this.stationMode !== STATIONS.WORKBENCH;

            const rowBg = scene.add.rectangle(leftCx, ry, 250, 46, isSelected ? 0x222f3e : 0x161d29, 0.95)
                .setStrokeStyle(isSelected ? 2.5 : 1.5, isSelected ? 0xf1c40f : (canAfford ? 0x2ecc71 : 0x5d6d7e))
                .setScrollFactor(0).setDepth(3502).setInteractive({ useHandCursor: true });
            this.modalElements.push(rowBg);

            this.renderIcon(leftCx - 92, ry, recipe.id, 1.15);

            const rName = scene.add.text(leftCx - 62, ry - 8, recipe.name, {
                fontSize: '15px', fontStyle: 'bold', fill: '#ffffff'
            }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(3503);

            const descText = requiresWorkbench ? '🔒 Butuh Meja Kerja' : recipe.desc;
            const descColor = requiresWorkbench
                ? '#f59e0b'
                : (recipe.type === 'structure' ? '#38bdf8' : (canAfford ? '#2ecc71' : '#95a5a6'));
            const rDesc = scene.add.text(leftCx - 62, ry + 10, descText, {
                fontSize: '12px', fill: descColor
            }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(3503);
            this.modalElements.push(rName, rDesc);

            rowBg.on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();
                if (this.selectedRecipeId !== recipe.id) {
                    this.selectedRecipeId = recipe.id;
                    this.allocations = {};
                    this.openModal();
                }
            });
        });

        if (this.wheelListener) {
            scene.input.off('wheel', this.wheelListener);
        }
        this.wheelListener = (pointer, gameObjects, deltaX, deltaY) => {
            if (!this.isOpen) return;
            if (pointer.x < cx - 100) {
                if (deltaY > 0 && this.recipeScrollIndex < maxScroll) {
                    this.recipeScrollIndex++;
                    this.openModal();
                } else if (deltaY < 0 && this.recipeScrollIndex > 0) {
                    this.recipeScrollIndex--;
                    this.openModal();
                }
            }
        };
        scene.input.on('wheel', this.wheelListener);

        // KOLOM KANAN ATAS: Workbench Resep Terpilih
        const rightCx = cx + 135;
        const activeRecipe = RECIPES.find(r => r.id === this.selectedRecipeId) || RECIPES[0];
        const isStructure = activeRecipe.type === 'structure';

        const topPanel = scene.add.rectangle(rightCx, cy - 72, 460, 192, 0x161d29, 0.95)
            .setStrokeStyle(1.5, 0x2c3e50).setScrollFactor(0).setDepth(3502);
        const rHeader = scene.add.text(rightCx - 210, cy - 144, `${activeRecipe.name} — ${activeRecipe.desc}`, {
            fontSize: '16px', fontStyle: 'bold', fill: '#ffffff'
        }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(3503);
        this.modalElements.push(topPanel, rHeader);

        // Kebutuhan Bahan
        const costLen = activeRecipe.cost.length;
        const reqSpacing = 142;
        const reqStartX = rightCx - ((costLen - 1) * reqSpacing) / 2;

        activeRecipe.cost.forEach((c, idx) => {
            const rx = reqStartX + idx * reqSpacing;
            const ry = cy - 86;
            const alloc = this.getAllocatedCountByCost(c);
            const isFull = alloc >= c.count;

            // Check chest inventory for this material (supports tag-based costs)
            const inChests = (this.nearbyChests && this.nearbyChests.length > 0 && scene.stashSystem)
                ? this.nearbyChests.reduce((sum, chest) => {
                    if (!chest || !chest.storage || !chest.storage.slots) return sum;
                    for (const slot of chest.storage.slots) {
                        if (slot && CraftingSystem.matchesCost(slot.id, c)) {
                            sum += slot.count;
                        }
                    }
                    return sum;
                  }, 0)
                : 0;

            const reqBg = scene.add.rectangle(rx, ry, 130, 62, 0x1e2736, 1)
                .setStrokeStyle(2, isFull ? 0x2ecc71 : 0x3b4d63)
                .setScrollFactor(0).setDepth(3502);
            this.modalElements.push(reqBg);
            const iconRef = c.icon || c.id;
            this.renderIcon(rx - 38, ry, iconRef, 1.3);

            const labelText = c.label || this.getMaterialName(c.id);
            const mName = scene.add.text(rx - 14, ry - 11, labelText, {
                fontSize: '13px', fontStyle: 'bold', fill: '#ecf0f1'
            }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(3503);
            
            // Show allocation count with chest indicator
            let countText = isStructure ? 'Butuh: ' + c.count : `${alloc} / ${c.count}`;
            let countColor = isStructure ? '#38bdf8' : (isFull ? '#2ecc71' : '#f1c40f');
            if (!isStructure && inChests > 0) {
                countText += ` (+${inChests} Peti)`;
                countColor = '#38bdf8';
            }
            const mCount = scene.add.text(rx - 14, ry + 12, countText, {
                fontSize: '15px', fontStyle: 'bold', fill: countColor
            }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(3503);
            this.modalElements.push(mName, mCount);
        });

        // Preview Kualitas & Tombol Aksi
        const isReady = CraftingSystem.validateSelection(activeRecipe.id, this.inventory, this.allocations, this.nearbyChests);
        const needsWorkbench = activeRecipe.station === STATIONS.WORKBENCH && this.stationMode !== STATIONS.WORKBENCH;
        const canCraftAction = isStructure ? !needsWorkbench : (isReady && !needsWorkbench);
        const hasAny = Object.values(this.allocations).some(v => v > 0);
        const previewQ = hasAny ? CraftingSystem.calculatePreviewQuality(this.inventory, this.allocations, this.nearbyChests) : 0;
        const tierData = TierCatalog.getTier(previewQ);
        const qualityText = needsWorkbench
            ? 'Butuh Meja Kerja untuk meracik ini!'
            : (isStructure
                ? 'Siap ditaruh sebagai Blueprint'
                : (hasAny ? `Hasil: ${tierData.name} (${tierData.badge})` : 'Pilih bahan di bawah'));
        const qualityColor = needsWorkbench
            ? '#f59e0b'
            : (isStructure ? '#38bdf8' : (hasAny ? tierData.hex : '#95a5a6'));

        const qText = scene.add.text(rightCx - 210, cy - 12,
            qualityText,
            { fontSize: '14px', fontStyle: 'bold', fill: qualityColor }
        ).setOrigin(0, 0.5).setScrollFactor(0).setDepth(3503);

        const resetBtn = scene.add.rectangle(rightCx + 62, cy - 12, 86, 38, 0x7f8c8d)
            .setScrollFactor(0).setDepth(3503).setInteractive({ useHandCursor: true });
        const resetTxt = scene.add.text(rightCx + 62, cy - 12, 'RESET', {
            fontSize: '13px', fontStyle: 'bold', fill: '#ffffff'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(3503);
        resetBtn.on('pointerdown', (p, lx, ly, e) => {
            if (e) e.stopPropagation();
            this.allocations = {};
            this.openModal();
        });
        if (isStructure) {
            resetBtn.setVisible(false);
            resetTxt.setVisible(false);
            resetBtn.disableInteractive();
        }

        const craftBtn = scene.add.rectangle(rightCx + 156, cy - 12, 132, 38, canCraftAction ? 0x27ae60 : 0x3b4d63)
            .setScrollFactor(0).setDepth(3503);
        const craftTxt = scene.add.text(rightCx + 156, cy - 12, isStructure ? 'TARUH BLUEPRINT' : 'CRAFT', {
            fontSize: '13px', fontStyle: 'bold', fill: canCraftAction ? '#ffffff' : '#95a5a6'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(3503);

        if (canCraftAction) {
            craftBtn.setInteractive({ useHandCursor: true });
            craftBtn.on('pointerdown', (p, lx, ly, e) => {
                if (e) e.stopPropagation();

                if (isStructure) {
                    if (this.scene.getBlueprintCount && this.scene.getBlueprintCount() >= 5) {
                        this.scene.showFloatingText(this.player.x, this.player.y - 25, 'Maksimal 5 blueprint aktif!', '#f59e0b');
                        return;
                    }

                    const recipeId = activeRecipe.id;
                    const recipeName = activeRecipe.name;
                    this.closeModal();
                    this.scene.placementSystem.startPlacement(recipeId, (px, py) => {
                        this.scene.createBlueprint?.(recipeId, px, py);
                        this.scene.saveGame?.();
                        this.scene.showFloatingText?.(px, py - 35, '📐 Blueprint ' + recipeName, '#38bdf8');
                    });
                    return;
                }

                const res = CraftingSystem.craftWithSelection(activeRecipe.id, this.inventory, this.player, this.allocations, { nearbyChests: this.nearbyChests });
                if (res.success) {
                    this.allocations = {};
                    this.scene.showFloatingText?.(this.player.x, this.player.y - 25, `+1 ${activeRecipe.name}`, '#2ecc71');
                    this.scene.saveGame?.();
                    this.openModal();
                } else {
                    this.scene.showFloatingText?.(this.player.x, this.player.y - 25, res.reason || 'Gagal meracik', '#e74c3c');
                }
            });
        }
        this.modalElements.push(qText, resetBtn, resetTxt, craftBtn, craftTxt);

        // KOLOM KANAN BAWAH: Picker Slot Tas yang Cocok
        const botPanel = scene.add.rectangle(rightCx, cy + 122, 460, 174, 0x161d29, 0.95)
            .setStrokeStyle(1.5, 0x2c3e50).setScrollFactor(0).setDepth(3502);
        const pickLbl = scene.add.text(rightCx - 210, cy + 52, 'BAHAN DI TAS (Ketuk untuk +1):', {
            fontSize: '13px', fontStyle: 'bold', fill: '#bdc3c7'
        }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(3503);
        this.modalElements.push(botPanel, pickLbl);
        pickLbl.setVisible(!isStructure);

        const matchingSlots = [];
        if (!isStructure) {
            // Add inventory slots
            this.inventory.slots.forEach((slot, idx) => {
                if (slot && activeRecipe.cost.some(c => CraftingSystem.matchesCost(slot.id, c))) {
                    matchingSlots.push({ slot, idx, source: 'inventory' });
                }
            });
            // Add chest slots from nearby chests
            if (this.nearbyChests && this.nearbyChests.length > 0) {
                this.nearbyChests.forEach((chest, chestIdx) => {
                    if (chest && chest.storage && chest.storage.slots) {
                        chest.storage.slots.forEach((slot, slotIdx) => {
                            if (slot && activeRecipe.cost.some(c => CraftingSystem.matchesCost(slot.id, c))) {
                                matchingSlots.push({ 
                                    slot, 
                                    idx: slotIdx, 
                                    source: 'chest', 
                                    chest,
                                    chestIdx 
                                });
                            }
                        });
                    }
                });
            }
        }

        if (isStructure) {
            const structureHint = scene.add.text(rightCx, cy + 122, 'Taruh blueprint di lokasi yang kamu mau, lalu setor bahannya langsung di tapak bangunan!', {
                fontSize: '14px', fill: '#94a3b8', wordWrap: { width: 410 }, align: 'center'
            }).setOrigin(0.5).setScrollFactor(0).setDepth(3503);
            this.modalElements.push(structureHint);
        } else if (matchingSlots.length === 0) {
            const emptyHint = scene.add.text(rightCx, cy + 132, 'Tidak ada bahan yang cocok di tas atau peti terdekat.', {
                fontSize: '14px', fill: '#7f8c8d'
            }).setOrigin(0.5).setScrollFactor(0).setDepth(3503);
            this.modalElements.push(emptyHint);
        } else {
            const pCols = 6;
            const pSize = 62;
            const pSpace = 72;
            const pStartX = rightCx - ((Math.min(matchingSlots.length, pCols) - 1) * pSpace) / 2;
            const pStartY = cy + 104;

            matchingSlots.slice(0, 12).forEach((entry, i) => {
                const col = i % pCols;
                const row = Math.floor(i / pCols);
                const sx = pStartX + col * pSpace;
                const sy = pStartY + row * pSpace;

                const isChestSlot = entry.source === 'chest';
                const allocKey = isChestSlot ? `chest:${entry.chestIdx}:${entry.idx}` : String(entry.idx);
                const used = this.allocations[allocKey] || 0;
                const rem = entry.slot.count - used;
                const tierInfo = TierCatalog.getTier(entry.slot.quality || 1);

                // Visual distinction for chest slots: different border color and badge
                const bgColor = rem > 0 ? 0x222f3e : 0x1a1f29;
                const bgAlpha = rem > 0 ? 0.95 : 0.45;
                const borderColor = isChestSlot ? 0x38bdf8 : (used > 0 ? 0xf1c40f : 0x3b4d63);
                const borderWidth = isChestSlot ? 2.5 : 1.5;

                const sBg = scene.add.rectangle(sx, sy, pSize, pSize, bgColor, bgAlpha)
                    .setStrokeStyle(borderWidth, borderColor)
                    .setScrollFactor(0).setDepth(3502).setInteractive({ useHandCursor: rem > 0 });
                this.modalElements.push(sBg);

                this.renderIcon(sx, sy, entry.slot.id, 1.4);

                const qBadge = scene.add.text(sx - 27, sy - 27, tierInfo.badge, {
                    fontSize: '11px', fontStyle: 'bold', fill: tierInfo.hex, stroke: '#000', strokeThickness: 2
                }).setOrigin(0, 0).setScrollFactor(0).setDepth(3504);

                // Add chest indicator badge for chest slots
                if (isChestSlot) {
                    const chestBadge = scene.add.text(sx + 27, sy - 27, '📦', {
                        fontSize: '14px'
                    }).setOrigin(1, 0).setScrollFactor(0).setDepth(3504);
                    this.modalElements.push(chestBadge);
                }

                const cBadge = scene.add.text(sx + 27, sy + 27, `${rem}`, {
                    fontSize: '14px', fontStyle: 'bold', fill: rem > 0 ? '#f1c40f' : '#e74c3c', stroke: '#000', strokeThickness: 3
                }).setOrigin(1, 1).setScrollFactor(0).setDepth(3504);
                this.modalElements.push(qBadge, cBadge);

                sBg.on('pointerdown', (p, lx, ly, e) => {
                    if (e) e.stopPropagation();
                    const req = activeRecipe.cost.find(c => CraftingSystem.matchesCost(entry.slot.id, c));
                    const curAlloc = req ? this.getAllocatedCountByCost(req) : 0;
                    if (rem > 0 && req && curAlloc < req.count) {
                        const key = isChestSlot ? `chest:${entry.chestIdx}:${entry.idx}` : String(entry.idx);
                        this.allocations[key] = (this.allocations[key] || 0) + 1;
                        this.openModal();
                    }
                });
            });
        }

        if (this.scene.joystick) {
            this.scene.joystick.setEnabled(false);
        }
    }

    closeModal() {
        this.isOpen = false;
        this.stationMode = STATIONS.HAND;
        this.activeWorkbench = null;
        this.allocations = {};
        this.nearbyChests = [];
        if (this.wheelListener) {
            this.scene.input.off('wheel', this.wheelListener);
            this.wheelListener = null;
        }
        this.modalElements.forEach(el => el && el.destroy());
        this.modalElements = [];
        if (this.toggleButton) this.toggleButton.setVisible(true);
        if (this.toggleButtonText) this.toggleButtonText.setVisible(true);
        if (this.scene.inventoryModal?.bagButton) this.scene.inventoryModal.bagButton.setVisible(true);
        if (this.scene.inventoryModal?.bagButtonText) this.scene.inventoryModal.bagButtonText.setVisible(true);

        if (this.scene.joystick) {
            this.scene.joystick.setEnabled(true);
        }
    }

    toggleModal() {
        if (!this.isOpen) {
            this.openModal(STATIONS.HAND);
        } else {
            this.closeModal();
        }
    }

    destroy() {
        if (this.handleResize) {
            this.scene.scale.off('resize', this.handleResize);
        }
        this.closeModal();
        if (this.toggleButton) this.toggleButton.destroy();
        if (this.toggleButtonText) this.toggleButtonText.destroy();
    }
}

export default CraftingUI;
