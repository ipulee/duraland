import { ItemCatalog } from '../data/ItemCatalog.js';
import { RecipeCatalog } from '../data/RecipeCatalog.js';
import { CraftingSystem } from './CraftingSystem.js';

export class InteractionSystem {
    constructor(scene) {
        this.scene = scene;
        this.isCameraFocusedOnNode = false;
    }

    resetCameraToPlayer() {
        if (!this.isCameraFocusedOnNode) return;
        this.isCameraFocusedOnNode = false;
        this.scene.cameras.main.stopFollow();
        this.scene.cameras.main.pan(
            this.scene.player.x,
            this.scene.player.y,
            320,
            'Sine.easeInOut',
            true,
            (camera, progress) => {
                if (progress === 1 && !this.isCameraFocusedOnNode) {
                    camera.startFollow(this.scene.player, false, 0.12, 0.12);
                }
            }
        );
    }

    findNearestDino() {
        let nearestDino = null;
        let nearestDistance = Infinity;
        
        this.scene.dinoGroup.getChildren().forEach(dino => {
            if (!dino.active || dino.isDead) return;
            const distance = Phaser.Math.Distance.Between(
                this.scene.player.x, this.scene.player.y,
                dino.x, dino.y
            );
            if (distance < nearestDistance && distance <= this.scene.player.interactionRange) {
                nearestDistance = distance;
                nearestDino = dino;
            }
        });
        return nearestDino;
    }
    
    findNearestResourceNode() {
        let nearestNode = null;
        let nearestDistance = Infinity;
        
        this.scene.resourceNodes.getChildren().forEach(node => {
            if (node.isDepleted) return;
            const distance = Phaser.Math.Distance.Between(
                this.scene.player.x, this.scene.player.y,
                node.x, node.y
            );
            if (distance < nearestDistance && distance <= this.scene.player.interactionRange) {
                nearestDistance = distance;
                nearestNode = node;
            }
        });
        return nearestNode;
    }

    findNearestInteractable(maxDist = 90) {
        const player = this.scene.player;
        if (!player || player.isDead) return null;

        let bestTarget = null;
        let minScore = Infinity;

        const checkCandidate = (entity, kind, label, distLimit, distanceBonus = 0) => {
            if (!entity || !entity.active) return;
            const dist = Phaser.Math.Distance.Between(player.x, player.y, entity.x, entity.y);
            if (dist <= distLimit) {
                const score = dist - distanceBonus;
                if (score < minScore) {
                    minScore = score;
                    bestTarget = { entity, kind, label };
                }
            }
        };

        if (this.scene.blueprintGroup) {
            this.scene.blueprintGroup.getChildren().forEach(bp => {
                checkCandidate(bp, 'blueprint', 'BANGUN', maxDist);
            });
        }

        if (this.scene.structuresGroup) {
            this.scene.structuresGroup.getChildren().forEach(s => {
                const type = s.structureId || s.type;
                if (type === 'gate') {
                    checkCandidate(s, 'gate', s.isOpen ? 'TUTUP' : 'BUKA', maxDist, 20);
                } else if (type === 'workbench') {
                    checkCandidate(s, 'workbench', 'MEJA', maxDist);
                } else if (type === 'shelter') {
                    checkCandidate(s, 'shelter', 'TIDUR', maxDist);
                } else if (type === 'campfire') {
                    checkCandidate(s, 'campfire', 'API', maxDist);
                } else if (type === 'fence') {
                    checkCandidate(s, 'fence', 'PAGAR', maxDist);
                }
            });
        }

        if (this.scene.stashGroup) {
            this.scene.stashGroup.getChildren().forEach(st => {
                checkCandidate(st, 'stash', st.stashType === 'chest' ? 'PETI' : 'KARUNG', maxDist);
            });
        }

        if (this.scene.resourceNodes) {
            this.scene.resourceNodes.getChildren().forEach(n => {
                if (n.isDepleted) return;
                checkCandidate(n, 'node', n.type === 'tree' ? 'POHON' : 'BATU', maxDist);
            });
        }

        if (this.scene.dockEntity && this.scene.dockEntity.active) {
            checkCandidate(this.scene.dockEntity, 'dock', 'KAPAL', 110);
        }

        return bestTarget;
    }

    handleInteractPress() {
        const player = this.scene.player;
        if (!player || player.isDead || this.scene.placementSystem?.isActive) return;

        const target = this.findNearestInteractable(95);
        if (!target) return;

        switch (target.kind) {
            case 'gate':
                target.entity.toggle?.();
                break;
            case 'blueprint':
                this.scene.onBlueprintClicked?.(target.entity);
                break;
            case 'workbench':
                this.scene.onWorkbenchClicked?.(target.entity);
                break;
            case 'shelter':
                this.scene.onShelterClicked?.(target.entity);
                break;
            case 'stash':
                this.scene.onStashClicked?.(target.entity);
                break;
            case 'campfire':
            case 'fence':
            case 'node':
                this.scene.onNodeClicked?.(target.entity);
                break;
            case 'dock':
                this.scene.islandTravelUI?.openModal();
                break;
        }
    }

    handleActionPress() {
        const player = this.scene.player;
        if (player.isDead) return;
        
        const nearestDino = this.findNearestDino();
        if (nearestDino) {
            const dinoDistance = Phaser.Math.Distance.Between(
                player.x, player.y,
                nearestDino.x, nearestDino.y
            );
            if (dinoDistance <= player.interactionRange) {
                player.attack(nearestDino);
                this.scene.showFloatingText(nearestDino.x, nearestDino.y - 20, `-${player.attackDamage}`, '#f1c40f');
                return;
            }
        }
    }

    onNodeClicked(node) {
        const player = this.scene.player;
        if (player.isDead) return;
        
        const dist = Phaser.Math.Distance.Between(player.x, player.y, node.x, node.y);
        if (dist > 400) {
            this.scene.showFloatingText(player.x, player.y - 25, 'Terlalu jauh!', '#f39c12');
            return;
        }
        
        this.isCameraFocusedOnNode = true;
        this.scene.cameras.main.stopFollow();
        this.scene.cameras.main.pan(node.x, node.y, 350, 'Sine.easeInOut', true);
        
        this.scene.radialMenu.show(node, player, (targetNode, item) => {
            const available = item.qty - player.getQueuedCount(targetNode, item.id);
            if (available <= 0) {
                this.scene.showFloatingText(player.x, player.y - 25, 'Stok sudah habis diantrikan!', '#e67e22');
                return;
            }
            const isStructureNode = ['campfire', 'fence', 'gate'].includes(targetNode.type);

            if (targetNode.type === 'gate' && item.id === 'toggle_gate') {
                this.scene.radialMenu.hide();
                this.resetCameraToPlayer();
                const distToGate = Phaser.Math.Distance.Between(player.x, player.y, targetNode.x, targetNode.y);
                if (distToGate <= 85) {
                    targetNode.toggle();
                } else {
                    player.approachTarget(targetNode, 85, () => {
                        if (targetNode.active) targetNode.toggle();
                    });
                }
                return;
            }

            if (isStructureNode && item.id === 'move') {
                this.scene.radialMenu.hide();
                this.resetCameraToPlayer();
                this.scene.moveStructure?.(targetNode, targetNode.type);
                return;
            }

            if (!isStructureNode && this.scene.inventory && !this.scene.inventory.canAddItem(item.id, 1)) {
                this.scene.showFloatingText(player.x, player.y - 25, 'Tas Penuh!', '#e74c3c');
                return;
            }
            
            if (targetNode.type === 'campfire' && item.id === 'cook_meat') {
                const cookRecipe = RecipeCatalog.getRecipe('cook_meat');
                const queuedCooks = player.getQueuedCount(targetNode, 'cook_meat');
                const hasEnough = cookRecipe && cookRecipe.cost.every(c => 
                    CraftingSystem.countInventoryForCost(this.scene.inventory, c) >= c.count * (queuedCooks + 1)
                );
                if (!hasEnough) {
                    this.scene.showFloatingText(player.x, player.y - 25, 'Butuh 1 Daging & 1 Bahan Bakar!', '#e74c3c');
                    return;
                }
            }
            
            player.enqueueGather(targetNode, item, () => {
                if (!targetNode.active) return;
                
                if (!isStructureNode && this.scene.inventory && !this.scene.inventory.canAddItem(item.id, 1)) {
                    this.scene.showFloatingText(player.x, player.y - 25, 'Tas Penuh!', '#e74c3c');
                    return;
                }

                if (['fence', 'gate'].includes(targetNode.type) && item.id === 'dismantle') {
                    const inv = this.scene.inventory;
                    if (!inv.canAddItems([{ id: 'log', count: 1, quality: 1 }, { id: 'branch', count: 1, quality: 1 }])) {
                        this.scene.showFloatingText(player.x, player.y - 25, 'Tas Penuh!', '#e74c3c');
                        return;
                    }
                    this.scene.inventory.addItem('log', 'Batang', 1, 1);
                    this.scene.inventory.addItem('branch', 'Ranting', 1, 1);
                    targetNode.isDepleted = true;
                    targetNode.destroy();
                    this.scene.saveGame?.();
                    this.scene.radialMenu.hide();
                    return;
                }
                
                if (targetNode.type === 'campfire') {
                    if (item.id === 'cook_meat') {
                        const cookRecipe = RecipeCatalog.getRecipe('cook_meat');
                        if (!cookRecipe || !cookRecipe.cost || !cookRecipe.cost.every(c => 
                            CraftingSystem.countInventoryForCost(this.scene.inventory, c) >= c.count
                        )) {
                            this.scene.showFloatingText(player.x, player.y - 25, 'Bahan memasak habis!', '#e74c3c');
                            return;
                        }

                        // Consume materials with safe refund tracking
                        const consumed = [];
                        for (const req of cookRecipe.cost) {
                            let remaining = req.count;
                            if (req.tag) {
                                // For tag-based costs (FUEL), prioritize branch/leaf before log
                                const priorityOrder = ['branch', 'leaf', 'log'];
                                for (const priorityId of priorityOrder) {
                                    if (remaining <= 0) break;
                                    if (ItemCatalog.hasTag(priorityId, req.tag)) {
                                        for (let idx = 0; idx < this.scene.inventory.slots.length; idx++) {
                                            if (remaining <= 0) break;
                                            const slot = this.scene.inventory.slots[idx];
                                            if (slot && slot.id === priorityId) {
                                                const take = Math.min(slot.count, remaining);
                                                const itemInfo = {
                                                    id: slot.id,
                                                    name: slot.name || ItemCatalog.getName(slot.id),
                                                    count: take,
                                                    quality: slot.quality || 1
                                                };
                                                if (this.scene.inventory.removeFromSlot(idx, take)) {
                                                    consumed.push(itemInfo);
                                                    remaining -= take;
                                                }
                                            }
                                        }
                                    }
                                }
                            } else if (req.id) {
                                for (let idx = 0; idx < this.scene.inventory.slots.length; idx++) {
                                    if (remaining <= 0) break;
                                    const slot = this.scene.inventory.slots[idx];
                                    if (slot && slot.id === req.id) {
                                        const take = Math.min(slot.count, remaining);
                                        const itemInfo = {
                                            id: slot.id,
                                            name: slot.name || ItemCatalog.getName(slot.id),
                                            count: take,
                                            quality: slot.quality || 1
                                        };
                                        if (this.scene.inventory.removeFromSlot(idx, take)) {
                                            consumed.push(itemInfo);
                                            remaining -= take;
                                        }
                                    }
                                }
                            }
                            if (remaining > 0) {
                                // Not enough materials, refund what was taken
                                for (const c of consumed) {
                                    this.scene.inventory.addItem(c.id, c.name, c.count, c.quality);
                                }
                                this.scene.showFloatingText(player.x, player.y - 25, 'Bahan memasak habis!', '#e74c3c');
                                return;
                            }
                        }

                        const out = cookRecipe?.output || { id: 'cooked_meat', name: 'Matang', count: 1 };
                        const added = this.scene.inventory.addItem(out.id, out.name, out.count);
                        if (added) {
                            this.scene.showFloatingText(player.x, player.y - 25, `+${out.count} ${out.name}`, '#f1c40f');
                        } else {
                            // Refund consumed materials
                            for (const c of consumed) {
                                this.scene.inventory.addItem(c.id, c.name, c.count, c.quality);
                            }
                            this.scene.showFloatingText(player.x, player.y - 25, 'Tas Penuh!', '#e74c3c');
                        }
                        return;
                    } else if (item.id === 'dismantle') {
                        const inv = this.scene.inventory;
                        if (!inv.canAddItems([{ id: 'stone', count: 1, quality: 1 }, { id: 'log', count: 1, quality: 1 }])) {
                            this.scene.showFloatingText(player.x, player.y - 25, 'Tas Penuh!', '#e74c3c');
                            return;
                        }
                        this.scene.inventory.addItem('stone', 'Batu', 1, 1);
                        this.scene.inventory.addItem('log', 'Batang', 1, 1);
                        targetNode.isDepleted = true;
                        targetNode.destroy();
                        this.scene.saveGame();
                        this.scene.radialMenu.hide();
                        return;
                    }
                }
                
                targetNode.consumeResource(item.id);
                const quality = targetNode.lastQuality || 1;
                const added = this.scene.inventory.addItem(item.id, item.name, 1, quality);
                if (added) {
                    this.scene.showFloatingText(player.x, player.y - 25, `+1 ${item.name}`, '#2ecc71');
                } else {
                    this.scene.showFloatingText(player.x, player.y - 25, 'Tas Penuh!', '#e74c3c');
                }
            });
        });
    }

    collectLoot(lootItem) {
        const itemData = lootItem.itemData;
        const quality = lootItem.quality || 1;
        const success = this.scene.inventory.addItem(itemData.id, itemData.name, 1, quality);
        
        if (success) {
            this.scene.showFloatingText(lootItem.x, lootItem.y, `+1 ${itemData.name}`, '#2ecc71');
            lootItem.destroy();
        }
    }
    
    handleLootPickup(player, lootItem) {
        if (lootItem.pickupImmunityUntil && this.scene.time.now < lootItem.pickupImmunityUntil) {
            return;
        }
        this.collectLoot(lootItem);
    }
}

export default InteractionSystem;
