export class TimeCycleSystem {
    constructor(scene, initialDay = 1, initialTimer = 0) {
        this.scene = scene;
        this.dayCount = initialDay || 1;
        this.dayTimerMs = initialTimer || 0;
        this.dayCycleDuration = 60000; // 60 detik per hari
        this.lastTickTime = 0;

        // Layer malam di atas peta namun di bawah HUD
        this.nightOverlay = scene.add.rectangle(480, 270, 960, 540, 0x090e24, 1)
            .setScrollFactor(0)
            .setDepth(900)
            .setAlpha(0);
    }

    update(delta, time) {
        this.dayTimerMs += (delta || 16.6);
        if (this.dayTimerMs >= this.dayCycleDuration) {
            this.dayTimerMs -= this.dayCycleDuration;
            this.dayCount += 1;
        }

        // Throttle kalkulasi visual tiap 400ms
        if (time > this.lastTickTime + 400) {
            this.lastTickTime = time;
            const p = this.dayTimerMs / this.dayCycleDuration;
            let nf = 0;
            if (p >= 0.50 && p < 0.65) nf = (p - 0.50) / 0.15;
            else if (p >= 0.65 && p < 0.90) nf = 1;
            else if (p >= 0.90) nf = (1.0 - p) / 0.10;

            this.nightOverlay.setAlpha(nf * 0.48);

            if (this.scene.healthBar) {
                this.scene.healthBar.setDayInfo(this.dayCount, p >= 0.58);
                this.scene.healthBar.setGearInfo(this.scene.player.harvestPower, this.scene.player.attackDamage, this.scene.player.getEquippedId?.());
            }

            if (this.scene.structuresGroup) {
                this.scene.structuresGroup.getChildren().forEach(s => {
                    if (s.setNightIntensity) s.setNightIntensity(nf);
                });
            }
        }
    }

    getSaveData() {
        return {
            dayCount: this.dayCount,
            dayTimerMs: this.dayTimerMs
        };
    }

    isNight() {
        const p = (this.dayTimerMs % this.dayCycleDuration) / this.dayCycleDuration;
        return p >= 0.58;
    }

    skipToMorning() {
        this.dayCount += 1;
        this.dayTimerMs = 0;
        if (this.nightOverlay) this.nightOverlay.setAlpha(0);
        if (this.scene.healthBar) this.scene.healthBar.setDayInfo(this.dayCount, false);
        if (this.scene.structuresGroup) {
            this.scene.structuresGroup.getChildren().forEach(s => s.setNightIntensity?.(0));
        }
    }

    destroy() {
        if (this.nightOverlay) this.nightOverlay.destroy();
    }
}
export default TimeCycleSystem;
