export class SurvivalTickSystem {
    constructor(scene) {
        this.scene = scene;
        this.lastHungerTick = 0;
        this.lastCampfireHealTick = 0;
        this.lastAutoSave = 0;
    }

    update(timeOrPlayer, maybeDelta) {
        // Support unit test signature update(player) vs engine signature update(time)
        let time = timeOrPlayer;
        let player;
        if (timeOrPlayer && typeof timeOrPlayer === 'object' && ('x' in timeOrPlayer || 'isCold' in timeOrPlayer)) {
            player = timeOrPlayer;
            time = Date.now();
        } else {
            player = this.scene && this.scene.player;
        }

        if (!player || player.isDead) return;

        // Cold / Night survival check
        const tc = this.scene && (this.scene.timeCycle || this.scene.timeCycleSystem);
        let isNight = false;
        if (tc) {
            if (typeof tc.isNight === 'function') {
                isNight = tc.isNight();
            } else if (typeof tc.dayTimerMs === 'number' && typeof tc.dayCycleDuration === 'number') {
                const p = (tc.dayTimerMs % tc.dayCycleDuration) / tc.dayCycleDuration;
                isNight = p > 0.6 || p < 0.1;
            } else if (typeof tc.isNight === 'boolean') {
                isNight = tc.isNight;
            }
        }
        if (this.scene && typeof this.scene.isNight === 'function') {
            isNight = isNight || this.scene.isNight();
        }

        if (isNight) {
            let hasArmor = Boolean(player.equippedArmor || (player.equipment && player.equipment.armor));
            let nearCampfire = false;
            const campfiresRef = (this.scene && this.scene.campfires) || (this.scene && this.scene.structuresGroup);
            if (Array.isArray(campfiresRef)) {
                for (let i = 0; i < campfiresRef.length; i++) {
                    const cf = campfiresRef[i];
                    if (cf && Math.hypot(player.x - cf.x, player.y - cf.y) <= 100) {
                        nearCampfire = true;
                        break;
                    }
                }
            } else if (campfiresRef && typeof campfiresRef.getChildren === 'function') {
                const campfires = campfiresRef.getChildren();
                for (let i = 0; i < campfires.length; i++) {
                    const cf = campfires[i];
                    if (cf && cf.active && !cf.isDepleted && Math.hypot(player.x - cf.x, player.y - cf.y) <= 100) {
                        nearCampfire = true;
                        break;
                    }
                }
            }
            player.isCold = !hasArmor && !nearCampfire;
        } else {
            player.isCold = false;
        }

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
