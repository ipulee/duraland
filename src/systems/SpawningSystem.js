import { ResourceNode } from '../entities/ResourceNode.js';
import Dinosaur from '../entities/Dinosaur.js';

export class SpawningSystem {
    constructor(scene) {
        this.scene = scene;
        this.lastEcosystemCheck = 0;
        this.checkInterval = 8000; // Cek populasi tiap 8 detik
    }

    spawnInitialWorld() {
        // Spawn 14 resource nodes acak (pohon & batu)
        for (let i = 0; i < 14; i++) {
            this.spawnRandomResource();
        }

        // Spawn 4 dinosaurus awal (3 raptor, 1 trike)
        for (let i = 0; i < 3; i++) {
            this.spawnDino('raptor');
        }
        this.spawnDino('trike');
    }

    update(time) {
        if (time > this.lastEcosystemCheck + this.checkInterval) {
            this.lastEcosystemCheck = time;
            this.maintainEcosystem();
        }
    }

    maintainEcosystem() {
        // Jaga populasi pohon/batu minimal 14
        if (this.scene.resourceNodes && this.scene.resourceNodes.getLength() < 14) {
            this.spawnRandomResource();
        }

        // Jaga populasi dino minimal 4
        if (this.scene.dinoGroup && this.scene.dinoGroup.getLength() < 4) {
            const species = Math.random() < 0.35 ? 'trike' : 'raptor';
            this.spawnDino(species);
        }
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
