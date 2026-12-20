import { Campfire } from '../entities/Campfire.js';
import { Workbench } from '../entities/Workbench.js';
import { Shelter } from '../entities/Shelter.js';
import { StashContainer } from '../entities/StashContainer.js';
import { ConstructionSite } from '../entities/ConstructionSite.js';
import { Fence } from '../entities/Fence.js';
import { RecipeCatalog, STATIONS } from '../data/RecipeCatalog.js';

export class StructureSystem {
    constructor(scene) {
        this.scene = scene;
    }

    createDock() {
        const scene = this.scene;
        const dockX = (scene.worldWidth || 2000) / 2;
        const dockY = 120;

        const dock = scene.physics.add.staticImage(dockX, dockY, 'dock_25d').setDepth(10 + dockY * 0.1);
        if (scene.player) scene.physics.add.collider(scene.player, dock);
        dock.setInteractive({ useHandCursor: true });
        
        scene.add.text(dockX, dockY - 42, '⛵ DERMAGA', {
            fontSize: '12px',
            fontStyle: 'bold',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(500);

        dock.on('pointerdown', (pointer, _lx, _ly, event) => {
            if (pointer.x < 180 && pointer.y > scene.scale.height - 180) return;
            if (event) event.stopPropagation();

            if (scene.player) {
                const dist = Phaser.Math.Distance.Between(scene.player.x, scene.player.y, dockX, dockY);
                if (dist > 90) {
                    scene.player.approachTarget(dock, 90, () => {
                        if (!scene.player.isDead) scene.islandTravelUI?.openModal();
                    });
                    return;
                }
                scene.islandTravelUI?.openModal();
            } else {
                scene.islandTravelUI?.openModal();
            }
        });

        return dock;
    }

    createCampfire(x, y) {
        const campfire = new Campfire(this.scene, x, y);
        this.scene.structuresGroup?.add(campfire);
        return campfire;
    }

    createWorkbench(x, y) {
        const wb = new Workbench(this.scene, x, y);
        this.scene.structuresGroup?.add(wb);
        return wb;
    }

    createShelter(x, y) {
        const shelter = new Shelter(this.scene, x, y);
        this.scene.structuresGroup?.add(shelter);
        return shelter;
    }

    createFence(x, y, type = 'fence', options = {}) {
        const fence = new Fence(this.scene, x, y, type, options);
        this.scene.structuresGroup?.add(fence);
        return fence;
    }

    createStash(x, y, stashType = 'drop_bag', options = {}) {
        const stash = new StashContainer(this.scene, x, y, stashType, options);
        this.scene.stashGroup?.add(stash);
        return stash;
    }

    createBlueprint(structureId, x, y, options = {}) {
        const site = new ConstructionSite(this.scene, x, y, structureId, options);
        this.scene.blueprintGroup?.add(site);
        return site;
    }

    getBlueprintCount() {
        return this.scene.blueprintGroup?.getChildren().filter(b => b.active).length || 0;
    }

    placeStructureAt(structureId, x, y) {
        let created = null;
        switch (structureId) {
            case 'campfire':
                created = this.createCampfire(x, y);
                break;
            case 'workbench':
                created = this.createWorkbench(x, y);
                break;
            case 'shelter':
                created = this.createShelter(x, y);
                break;
            case 'chest':
                created = this.createStash(x, y, 'chest');
                break;
            case 'fence':
                created = this.createFence(x, y, 'fence');
                break;
            case 'gate':
                created = this.createFence(x, y, 'gate');
                break;
            default:
                created = this.createBlueprint(structureId, x, y);
                break;
        }
        if (this.scene.saveGame) this.scene.saveGame();
        return created;
    }

    spawnStructureNearPlayer(structureId) {
        const player = this.scene.player;
        const x = player ? player.x + 40 : 1000;
        const y = player ? player.y : 1000;
        return this.placeStructureAt(structureId, x, y);
    }

    moveStructure(entity, structureId) {
        if (!this.scene.placementSystem) return;

        this.scene.placementSystem.startPlacement(structureId, (targetX, targetY) => {
            entity.setPosition(targetX, targetY);
            entity.setDepth(10 + targetY * 0.1);
            if (entity.body) {
                const bw = entity.body.width;
                const bh = entity.body.height;
                const ox = entity.body.offset.x;
                const oy = entity.body.offset.y;
                entity.body.updateFromGameObject();
                entity.body.setSize(bw, bh, false);
                entity.body.setOffset(ox, oy);
            }
            if (entity.glowSprite) {
                entity.glowSprite.setPosition(targetX, targetY - 10);
            }
            this.scene.showFloatingText?.(targetX, targetY - 30, 'Bangunan Dipindah!', '#38bdf8');
            if (this.scene.saveGame) this.scene.saveGame();
        }, null, entity);
    }

    onBlueprintClicked(site) {
        const scene = this.scene;
        if (!site || !site.active) return;
        const openUI = () => scene.constructionModal?.openModal(site);

        if (scene.player) {
            const dist = Phaser.Math.Distance.Between(scene.player.x, scene.player.y, site.x, site.y);
            if (dist > 450) {
                scene.showFloatingText?.(scene.player.x, scene.player.y - 25, 'Terlalu jauh!', '#f39c12');
                return;
            }
            if (dist > 80) {
                scene.player.approachTarget(site, 80, openUI);
                return;
            }
            openUI();
        } else {
            openUI();
        }
    }

    onWorkbenchClicked(wb) {
        const scene = this.scene;
        if (!wb || !wb.active || (scene.player && scene.player.isDead)) return;

        const openUI = () => {
            if (wb.active && (!scene.player || !scene.player.isDead)) {
                scene.craftingUI?.openModal(STATIONS.WORKBENCH, wb);
            }
        };

        if (scene.player) {
            const dist = Phaser.Math.Distance.Between(scene.player.x, scene.player.y, wb.x, wb.y);
            if (dist > 450) {
                scene.showFloatingText?.(scene.player.x, scene.player.y - 25, 'Terlalu jauh!', '#f39c12');
                return;
            }
            if (dist > 80) {
                scene.player.approachTarget(wb, 80, openUI);
                return;
            }
            openUI();
        } else {
            openUI();
        }
    }

    onStashClicked(stash) {
        const scene = this.scene;
        if (!stash || !stash.active) return;
        const openUI = () => scene.stashModal?.openModal(stash);

        if (scene.player) {
            const dist = Phaser.Math.Distance.Between(scene.player.x, scene.player.y, stash.x, stash.y);
            if (dist > 450) {
                scene.showFloatingText?.(scene.player.x, scene.player.y - 25, 'Terlalu jauh!', '#f39c12');
                return;
            }
            if (dist > 80) {
                scene.player.approachTarget(stash, 80, openUI);
                return;
            }
            openUI();
        } else {
            openUI();
        }
    }

    onFenceClicked(fence) {
        if (!fence || !fence.active || this.scene.player?.isDead || this.scene.placementSystem?.isActive) return;
        this.scene.onNodeClicked(fence);
    }

    onShelterClicked(shelter) {
        const scene = this.scene;
        if (!shelter || !shelter.active) return;

        const performSleep = () => {
            if (!scene.timeCycle?.isNight?.()) {
                scene.showFloatingText?.(scene.player.x, scene.player.y - 30, 'Hanya bisa tidur saat malam!', '#f39c12');
                return;
            }
            if (scene.player) scene.player.setVelocity(0, 0);
            scene.cameras.main.fade(500, 0, 0, 0, false, (cam, progress) => {
                if (progress === 1) {
                    scene.timeCycle?.skipToMorning?.();
                    scene.player?.heal(100);
                    if (scene.player) {
                        scene.player.hunger = Math.max(0, scene.player.hunger - 15);
                    }
                    scene.healthBar?.setValue(scene.player.hp, scene.player.maxHp, scene.player.hunger, scene.player.maxHunger);
                    scene.saveGame?.();
                    scene.cameras.main.fadeIn(500, 0, 0, 0);
                    scene.showFloatingText?.(scene.player.x, scene.player.y - 30, '🌅 Selamat Pagi! HP Pulih Penuh', '#2ecc71');
                }
            });
        };

        if (scene.player) {
            const dist = Phaser.Math.Distance.Between(scene.player.x, scene.player.y, shelter.x, shelter.y);
            if (dist > 450) {
                scene.showFloatingText?.(scene.player.x, scene.player.y - 25, 'Terlalu jauh!', '#f39c12');
                return;
            }
            if (dist > 80) {
                scene.player.approachTarget(shelter, 80, performSleep);
                return;
            }
            performSleep();
        } else {
            performSleep();
        }
    }

    getSpawnPoint() {
        const structures = this.scene.structuresGroup ? this.scene.structuresGroup.getChildren() : [];
        const shelter = [...structures].reverse().find(s => s.type === 'shelter' && s.active && !s.isDepleted);
        if (shelter) {
            return { x: shelter.x, y: shelter.y + 20 };
        }
        return { x: 1000, y: 1000 };
    }

    restoreForIsland(saved, islandId) {
        const campfireList = saved?.campfiresByIsland?.[islandId] || (islandId === 'tropical' ? saved?.campfires : null) || [];
        campfireList.forEach(c => this.createCampfire(c.x, c.y));

        const wbList = saved?.workbenchesByIsland?.[islandId] || [];
        wbList.forEach(w => this.createWorkbench(w.x, w.y));

        const chestList = saved?.chestsByIsland?.[islandId] || [];
        chestList.forEach(ch => this.createStash(ch.x, ch.y, ch.stashType || 'chest', { slots: ch.slots }));

        const blueprintList = saved?.blueprintsByIsland?.[islandId] || [];
        blueprintList.forEach(bp => this.createBlueprint(bp.structureId, bp.x, bp.y, { progress: bp.progress }));

        const shelterList = saved?.sheltersByIsland?.[islandId] || [];
        shelterList.forEach(s => this.createShelter(s.x, s.y));

        const fenceList = saved?.fencesByIsland?.[islandId] || [];
        fenceList.forEach(f => this.createFence(f.x, f.y, 'fence'));

        const gateList = saved?.gatesByIsland?.[islandId] || [];
        gateList.forEach(g => this.createFence(g.x, g.y, 'gate', { isOpen: Boolean(g.isOpen) }));
    }

    collectSaveData(prevSave = {}, islandId = 'tropical') {
        const campfiresByIsland = { ...(prevSave.campfiresByIsland || {}) };
        const workbenchesByIsland = { ...(prevSave.workbenchesByIsland || {}) };
        const chestsByIsland = { ...(prevSave.chestsByIsland || {}) };
        const blueprintsByIsland = { ...(prevSave.blueprintsByIsland || {}) };
        const sheltersByIsland = { ...(prevSave.sheltersByIsland || {}) };
        const fencesByIsland = { ...(prevSave.fencesByIsland || {}) };
        const gatesByIsland = { ...(prevSave.gatesByIsland || {}) };

        const activeStructures = (this.scene.structuresGroup?.getChildren() || []).filter(s => s.active && !s.isDepleted);
        const campfires = activeStructures.filter(s => s.type === 'campfire').map(c => ({ x: c.x, y: c.y }));
        const workbenches = activeStructures.filter(s => s.type === 'workbench').map(w => ({ x: w.x, y: w.y }));
        const shelters = activeStructures.filter(s => s.type === 'shelter').map(s => ({ x: s.x, y: s.y }));
        const fences = activeStructures.filter(s => s.type === 'fence').map(f => ({ x: f.x, y: f.y }));
        const gates = activeStructures.filter(s => s.type === 'gate').map(g => ({ x: g.x, y: g.y, isOpen: Boolean(g.isOpen) }));

        const chests = (this.scene.stashGroup?.getChildren() || [])
            .filter(c => c.active && !c.isDepleted && c.stashType === 'chest')
            .map(c => ({ x: c.x, y: c.y, stashType: c.stashType, slots: c.storage?.slots || [] }));

        const blueprints = (this.scene.blueprintGroup?.getChildren() || [])
            .filter(bp => bp.active && !bp.isDepleted)
            .map(bp => ({
                structureId: bp.structureId,
                x: bp.x,
                y: bp.y,
                progress: bp.progress
            }));

        campfiresByIsland[islandId] = campfires;
        workbenchesByIsland[islandId] = workbenches;
        chestsByIsland[islandId] = chests;
        blueprintsByIsland[islandId] = blueprints;
        sheltersByIsland[islandId] = shelters;
        fencesByIsland[islandId] = fences;
        gatesByIsland[islandId] = gates;

        return {
            campfiresByIsland,
            workbenchesByIsland,
            chestsByIsland,
            blueprintsByIsland,
            sheltersByIsland,
            fencesByIsland,
            gatesByIsland
        };
    }
}

export default StructureSystem;
