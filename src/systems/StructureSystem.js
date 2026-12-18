import { Campfire } from '../entities/Campfire.js';
import { Workbench } from '../entities/Workbench.js';
import { Shelter } from '../entities/Shelter.js';
import { StashContainer } from '../entities/StashContainer.js';
import { ConstructionSite } from '../entities/ConstructionSite.js';

export class StructureSystem {
    constructor(scene) {
        this.scene = scene;
    }

    createDock(x = 1000, y = 1200) {
        const scene = this.scene;
        if (!scene.textures.exists('dock_25d')) {
            const gfx = scene.make.graphics({ x: 0, y: 0, add: false });
            gfx.fillStyle(0x5d3a1a, 1);
            gfx.fillRoundedRect(0, 0, 80, 40, 4);
            gfx.fillStyle(0x8d5524, 1);
            gfx.fillRect(4, 4, 72, 32);
            gfx.generateTexture('dock_25d', 80, 40);
            gfx.destroy();
        }

        const dock = scene.add.image(x, y, 'dock_25d').setDepth(5);
        dock.setInteractive({ useHandCursor: true });
        
        scene.add.text(x, y - 25, '⛵ DERMAGA', {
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
                scene.player.moveTo(x, y + 40, 90, () => {
                    scene.islandTravelUI?.openModal();
                });
            } else {
                scene.islandTravelUI?.openModal();
            }
        });

        return dock;
    }

    createCampfire(x, y) {
        const campfire = new Campfire(this.scene, x, y);
        if (this.scene.campfiresGroup) this.scene.campfiresGroup.add(campfire);
        return campfire;
    }

    createWorkbench(x, y) {
        const wb = new Workbench(this.scene, x, y);
        if (this.scene.workbenchesGroup) this.scene.workbenchesGroup.add(wb);
        return wb;
    }

    createShelter(x, y) {
        const shelter = new Shelter(this.scene, x, y);
        if (this.scene.sheltersGroup) this.scene.sheltersGroup.add(shelter);
        return shelter;
    }

    createStash(x, y, stashType = 'drop_bag', options = {}) {
        const stash = new StashContainer(this.scene, x, y, stashType, options);
        if (this.scene.chestsGroup) this.scene.chestsGroup.add(stash);
        return stash;
    }

    createBlueprint(structureId, x, y, options = {}) {
        const site = new ConstructionSite(this.scene, x, y, structureId, options);
        if (this.scene.blueprintsGroup) this.scene.blueprintsGroup.add(site);
        return site;
    }

    getBlueprintCount() {
        return this.scene.blueprintsGroup ? this.scene.blueprintsGroup.getChildren().length : 0;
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
                entity.body.updateFromGameObject();
            }
            if (entity.glowSprite) {
                entity.glowSprite.setPosition(targetX, targetY - 10);
            }
            if (this.scene.saveGame) this.scene.saveGame();
        });
    }

    onBlueprintClicked(site) {
        if (this.scene.player) {
            this.scene.player.moveTo(site.x, site.y, 70, () => {
                this.scene.constructionModal?.openModal(site);
            });
        } else {
            this.scene.constructionModal?.openModal(site);
        }
    }

    onWorkbenchClicked(wb) {
        if (this.scene.player) {
            this.scene.player.moveTo(wb.x, wb.y, 70, () => {
                if (this.scene.openWorkbenchUI) this.scene.openWorkbenchUI(wb);
                else this.scene.workbenchModal?.openModal(wb);
            });
        } else {
            if (this.scene.openWorkbenchUI) this.scene.openWorkbenchUI(wb);
            else this.scene.workbenchModal?.openModal(wb);
        }
    }

    onStashClicked(stash) {
        if (this.scene.player) {
            this.scene.player.moveTo(stash.x, stash.y, 70, () => {
                this.scene.stashModal?.openModal(stash);
            });
        } else {
            this.scene.stashModal?.openModal(stash);
        }
    }

    onShelterClicked(shelter) {
        const scene = this.scene;
        const performSleep = () => {
            if (!scene.dayNightSystem?.isNight?.()) {
                scene.showToast?.('Hanya bisa tidur saat malam hari!');
                return;
            }
            scene.cameras.main.fadeOut(500, 0, 0, 0);
            scene.cameras.main.once('camerafadeoutcomplete', () => {
                scene.dayNightSystem?.skipToMorning?.();
                if (scene.playerStats) {
                    scene.playerStats.heal?.(100);
                    scene.playerStats.hunger = Math.max(0, (scene.playerStats.hunger || 100) - 15);
                }
                if (scene.saveGame) scene.saveGame();
                scene.cameras.main.fadeIn(500, 0, 0, 0);
            });
        };

        if (scene.player) {
            scene.player.moveTo(shelter.x, shelter.y, 80, performSleep);
        } else {
            performSleep();
        }
    }

    getSpawnPoint() {
        const shelters = this.scene.sheltersGroup ? this.scene.sheltersGroup.getChildren() : [];
        if (shelters.length > 0) {
            const activeShelter = shelters[shelters.length - 1];
            return { x: activeShelter.x, y: activeShelter.y + 20 };
        }
        return { x: 1000, y: 1000 };
    }

    restoreForIsland(saved, islandId) {
        const islandData = saved?.islands?.[islandId] || {};

        const campfireList = islandData.campfires || saved?.campfires || [];
        campfireList.forEach(c => this.createCampfire(c.x, c.y));

        const wbList = islandData.workbenches || [];
        wbList.forEach(w => this.createWorkbench(w.x, w.y));

        const chestList = islandData.chests || [];
        chestList.forEach(ch => this.createStash(ch.x, ch.y, ch.stashType || 'chest', { slots: ch.slots }));

        const blueprintList = islandData.blueprints || [];
        blueprintList.forEach(bp => this.createBlueprint(bp.structureId, bp.x, bp.y, { progress: bp.progress }));

        const shelterList = islandData.shelters || [];
        shelterList.forEach(s => this.createShelter(s.x, s.y));
    }

    collectSaveData(prevSave = {}, islandId = 'starter_island') {
        const islands = { ...(prevSave.islands || {}) };
        
        const campfires = (this.scene.campfiresGroup?.getChildren() || []).map(c => ({ x: c.x, y: c.y }));
        const workbenches = (this.scene.workbenchesGroup?.getChildren() || []).map(w => ({ x: w.x, y: w.y }));
        const chests = (this.scene.chestsGroup?.getChildren() || [])
            .filter(c => c.stashType === 'chest')
            .map(c => ({ x: c.x, y: c.y, stashType: c.stashType, slots: c.storage?.slots || [] }));
        const blueprints = (this.scene.blueprintsGroup?.getChildren() || []).map(bp => ({
            structureId: bp.structureId,
            x: bp.x,
            y: bp.y,
            progress: bp.progress
        }));
        const shelters = (this.scene.sheltersGroup?.getChildren() || []).map(s => ({ x: s.x, y: s.y }));

        islands[islandId] = {
            ...(islands[islandId] || {}),
            campfires,
            workbenches,
            chests,
            blueprints,
            shelters
        };

        return islands;
    }
}

export default StructureSystem;
