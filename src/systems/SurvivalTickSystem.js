export class SurvivalTickSystem {
    constructor(scene) {
        this.scene = scene;
        this.lastHungerTick = 0;
        this.lastCampfireHealTick = 0;
        this.lastAutoSave = 0;
    }

    update(time) {
        const player = this.scene.player;
        if (!player || player.isDead) return;

        // HUNGER DRAIN - every 4 seconds
        if (time > this.lastHungerTick + 4000) {
            this.lastHungerTick = time;
            player.hunger = Math.max(0, player.hunger - 1);
            
            if (player.hunger === 0) {
                player.takeDamage(2);
                this.scene.showFloatingText(player.x, player.y - 25, 'Lapar!', '#e67e22');
            }
            
            if (this.scene.healthBar) {
                this.scene.healthBar.setValue(player.hp, player.maxHp, player.hunger, player.maxHunger);
            }
        }
        
        // CAMPFIRE HEAL AURA - every 2.5 seconds
        if (time > this.lastCampfireHealTick + 2500) {
            this.lastCampfireHealTick = time;
            if (player.hp < player.maxHp && this.scene.structuresGroup) {
                const campfires = this.scene.structuresGroup.getChildren();
                for (let i = 0; i < campfires.length; i++) {
                    const cf = campfires[i];
                    if (cf.active && !cf.isDepleted) {
                        const dist = Phaser.Math.Distance.Between(player.x, player.y, cf.x, cf.y);
                        if (dist <= 95) {
                            player.heal(2);
                            if (this.scene.healthBar) {
                                this.scene.healthBar.setValue(player.hp, player.maxHp, player.hunger, player.maxHunger);
                            }
                            this.scene.showFloatingText(player.x, player.y - 30, '+2 HP', '#2ecc71');
                            break;
                        }
                    }
                }
            }
        }

        // AUTOSAVE - every 10 seconds
        if (time - this.lastAutoSave >= 10000) {
            this.lastAutoSave = time;
            if (typeof this.scene.saveGame === 'function') {
                this.scene.saveGame();
            }
        }
    }
}

export default SurvivalTickSystem;
