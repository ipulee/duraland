import { ResourceNode } from '../entities/ResourceNode.js';
import Dinosaur from '../entities/Dinosaur.js';
import { IslandSystem } from './IslandSystem.js';
import { SaveSystem } from './SaveSystem.js';

export class SpawningSystem {
    constructor(scene) {
        this.scene = scene;
        this.lastEcosystemCheck = 0;
        this.checkInterval = 8000; // Cek populasi tiap 8 detik
        this.alphaBoss = null;
        this.alphaRespawnTime = 0;
    }

    spawnInitialWorld() {
        const cfg = this.scene.islandConfig || IslandSystem.getIsland('tropical');
        const resCount = cfg.resourceCount || 14;
        const dinoCount = cfg.maxDinos || 4;

        for (let i = 0; i < resCount; i++) {
            this.spawnRandomResource();
        }

        for (let i = 0; i < dinoCount; i++) {
            const species = IslandSystem.pickDinoSpecies(cfg);
            this.spawnDino(species);
        }

        if (cfg.id === 'volcanic') {
            const savedCooldown = SaveSystem.getBossCooldown(cfg.id);
            this.alphaRespawnTime = savedCooldown;
            if (Date.now() >= this.alphaRespawnTime) {
                this.spawnAlphaBoss();
            }
        }
    }

    update(time) {
        if (time > this.lastEcosystemCheck + this.checkInterval) {
            this.lastEcosystemCheck = time;
            this.maintainEcosystem();
        }
    }

    maintainEcosystem() {
        const cfg = this.scene.islandConfig || IslandSystem.getIsland('tropical');
        const resCount = cfg.resourceCount || 14;
        const dinoCount = cfg.maxDinos || 4;

        if (this.scene.resourceNodes && this.scene.resourceNodes.getLength() < resCount) {
            this.spawnRandomResource();
        }

        if (this.scene.dinoGroup && this.scene.dinoGroup.getLength() < dinoCount) {
            const species = IslandSystem.pickDinoSpecies(cfg);
            this.spawnDino(species);
        }

        if (cfg.id === 'volcanic') {
            if ((!this.alphaBoss || !this.alphaBoss.active || this.alphaBoss.isDead) && Date.now() >= this.alphaRespawnTime) {
                this.spawnAlphaBoss();
            }
        }
    }

    spawnAlphaBoss() {
        if (!this.scene.dinoGroup) return;
        if (this.alphaBoss && this.alphaBoss.active && !this.alphaBoss.isDead) return;

        const coord = this.getSafeCoord(450);
        const boss = new Dinosaur(this.scene, coord.x, coord.y, 'alpha_rex');
        this.scene.dinoGroup.add(boss);
        this.alphaBoss = boss;
        return boss;
    }

    onBossDefeated() {
        const cfg = this.scene.islandConfig || { id: 'volcanic' };
        const cooldownUntil = Date.now() + 300000;
        this.alphaRespawnTime = cooldownUntil;
        SaveSystem.saveBossCooldown(cfg.id, cooldownUntil);
        this.alphaBoss = null;
    }

    getSafeCoord(minDist) {
        const px = this.scene.player ? this.scene.player.x : 1000;
        const py = this.scene.player ? this.scene.player.y : 1000;
        let x, y, dist;
        let attempts = 0;
        do {
            x = Phaser.Math.Between(100, 1900);
            y = Phaser.Math.Between(100, 1900);
            dist = Phaser.Math.Distance.Between(px, py, x, y);
            attempts++;
        } while (dist < minDist && attempts < 15);
        return { x, y };
    }

    spawnRandomResource() {
        if (!this.scene.resourceNodes) return;
        const coord = this.getSafeCoord(200);
        const type = Math.random() < 0.65 ? 'tree' : 'rock';
        const node = new ResourceNode(this.scene, coord.x, coord.y, type);
        this.scene.resourceNodes.add(node);
    }

    spawnDino(species) {
        if (!this.scene.dinoGroup) return;
        const coord = this.getSafeCoord(350);
        const dino = new Dinosaur(this.scene, coord.x, coord.y, species);
        this.scene.dinoGroup.add(dino);
    }
}
export default SpawningSystem;
