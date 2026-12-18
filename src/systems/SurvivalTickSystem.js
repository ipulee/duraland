export class SurvivalTickSystem {
    constructor(scene) {
        this.scene = scene;
        this.lastHungerTick = 0;
        this.lastCampfireHealTick = 0;
        this.lastAutoSave = 0;
        this.coldExposureSec = 0;
        this.lastColdTick = 0;
        this.lastFrostbiteDmgTick = 0;
    }

    update(timeOrPlayer, maybeDelta) {
        // Support unit test signature update(player) vs engine signature update(time)
        let time = timeOrPlayer;
        let player;
        if (timeOrPlayer && typeof timeOrPlayer === 'object' && ('x' in timeOrPlayer || 'isCold' in timeOrPlayer)) {
            player = timeOrPlayer;
            // update(player, time) dari unit test: pakai time eksplisit; update(player): pakai wall clock
            time = typeof maybeDelta === 'number' ? maybeDelta : Date.now();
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

        // Deteksi proteksi: armor, dekat api unggun (<= 100px), atau memegang obor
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
        // Check if player has torch equipped
        const hasTorch = Boolean(player.equippedWeapon === 'torch');

        // Fase kedinginan progresif (throttle perhitungan tiap 1000ms)
        if (this.lastColdTick === 0 || time - this.lastColdTick >= 1000) {
            const dtSec = this.lastColdTick ? Math.min(5, (time - this.lastColdTick) / 1000) : 0;
            this.lastColdTick = time;

            // Heat sources (campfire, torch) prevent accumulation AND cause thawing
            // Armor only doubles tolerance thresholds (does NOT prevent accumulation)
            const hasHeatSource = nearCampfire || hasTorch;
            if (hasHeatSource || !isNight) {
                // Thaw (dekat api / siang hari / memegang obor): setara turun 1 fase (30s paparan) tiap 4 detik
                this.coldExposureSec = Math.max(0, this.coldExposureSec - 7.5 * dtSec);
            } else {
                // Malam tanpa heat source: akumulasi paparan dingin
                this.coldExposureSec += dtSec;
            }

            // leather_armor menggandakan ambang durasi tiap fase (2x)
            const armorRef = player.equippedArmor || (player.equipment && player.equipment.armor) || null;
            const armorId = typeof armorRef === 'string' ? armorRef : (armorRef && armorRef.id);
            const armorMultiplier = armorId === 'leather_armor' ? 2 : 1;
            const exposure = this.coldExposureSec;
            const phase = exposure > 80 * armorMultiplier ? 3
                : exposure >= 50 * armorMultiplier ? 2
                : exposure >= 20 * armorMultiplier ? 1
                : 0;

            if (typeof player.setColdPhase === 'function') {
                player.setColdPhase(phase);
            } else {
                // Fallback untuk mock unit test tanpa setColdPhase
                player.coldPhase = phase;
                player._isCold = phase > 0;
            }
            // Flag kompatibilitas legacy: dingin jika sudah masuk fase atau malam tanpa proteksi
            // Armor prevents isCold flag (UI), campfire/torch are heat sources (mechanical)
            player.isCold = phase > 0 || (isNight && !hasArmor && !nearCampfire && !hasTorch);

            // Frostbite: drain 1 HP per detik
            if (phase === 3 && time - this.lastFrostbiteDmgTick >= 1000) {
                this.lastFrostbiteDmgTick = time;
                if (typeof player.takeDamage === 'function') {
                    player.takeDamage(1);
                }
                if (this.scene && typeof this.scene.showFloatingText === 'function') {
                    this.scene.showFloatingText(player.x, player.y - 30, 'Frostbite! -1 HP', '#38bdf8');
                }
                if (this.scene && this.scene.healthBar) {
                    this.scene.healthBar.setValue(player.hp, player.maxHp, player.hunger, player.maxHunger);
                }
            }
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
