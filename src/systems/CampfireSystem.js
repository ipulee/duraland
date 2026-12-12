import { Campfire } from '../entities/Campfire.js';

export class CampfireSystem {
    constructor(scene) {
        this.scene = scene;
    }

    createCampfire(x, y) {
        const fire = new Campfire(this.scene, x, y);
        if (this.scene.structuresGroup) {
            this.scene.structuresGroup.add(fire);
        }
        return fire;
    }

    spawnCampfireNearPlayer() {
        const player = this.scene.player;
        let x = player.x + 52;
        let y = player.y;
        
        x = Phaser.Math.Clamp(x, 40, this.scene.worldWidth - 40);
        y = Phaser.Math.Clamp(y, 40, this.scene.worldHeight - 40);
        
        this.createCampfire(x, y);
        if (typeof this.scene.saveGame === 'function') {
            this.scene.saveGame();
        }
        
        if (this.scene.craftingUI && typeof this.scene.craftingUI.closeModal === 'function') {
            this.scene.craftingUI.closeModal();
        }
    }
}

export default CampfireSystem;
