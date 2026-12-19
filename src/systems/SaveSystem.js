export class SaveSystem {
    static STORAGE_KEY = 'jurassic_survival_save_v1';

    static save(data) {
        try {
            const saveData = {
                hp: data.hp,
                maxHp: data.maxHp,
                hunger: data.hunger,
                maxHunger: data.maxHunger,
                harvestPower: data.harvestPower,
                attackDamage: data.attackDamage,
                equippedWeapon: data.equippedWeapon || null,
                equippedWeaponQuality: data.equippedWeaponQuality || 1,
                equippedArmor: data.equippedArmor || null,
                equippedArmorQuality: data.equippedArmorQuality || 1,
                equippedBackpack: data.equippedBackpack || null,
                equippedBackpackQuality: data.equippedBackpackQuality || 1,
                defense: data.defense || 0,
                dayCount: data.dayCount,
                dayTimerMs: data.dayTimerMs,
                currentIslandId: data.currentIslandId || 'tropical',
                slots: data.slots,
                campfiresByIsland: data.campfiresByIsland || {},
                workbenchesByIsland: data.workbenchesByIsland || {},
                chestsByIsland: data.chestsByIsland || {},
                blueprintsByIsland: data.blueprintsByIsland || {},
                sheltersByIsland: data.sheltersByIsland || {},
                fencesByIsland: data.fencesByIsland || {},
                gatesByIsland: data.gatesByIsland || {}
            };
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(saveData));
            return true;
        } catch (e) {
            console.error('SaveSystem: Failed to save', e);
            return false;
        }
    }

    static load() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (!raw) return null;
            return JSON.parse(raw);
        } catch (e) {
            console.error('SaveSystem: Failed to load', e);
            return null;
        }
    }

    static clear() {
        try {
            localStorage.removeItem(this.STORAGE_KEY);
            return true;
        } catch (e) {
            console.error('SaveSystem: Failed to clear', e);
            return false;
        }
    }

    static saveBossCooldown(islandId, timestampMs) {
        try {
            const raw = localStorage.getItem('duraland_boss_cooldown_v1');
            const data = raw ? JSON.parse(raw) : {};
            const updated = { ...data, [islandId]: timestampMs };
            localStorage.setItem('duraland_boss_cooldown_v1', JSON.stringify(updated));
            return true;
        } catch (e) {
            console.error('SaveSystem: Failed to save boss cooldown', e);
            return false;
        }
    }

    static getBossCooldown(islandId) {
        try {
            const raw = localStorage.getItem('duraland_boss_cooldown_v1');
            if (!raw) return 0;
            const data = JSON.parse(raw);
            const ts = data[islandId];
            if (typeof ts !== 'number' || ts <= Date.now()) return 0;
            return ts;
        } catch (e) {
            console.error('SaveSystem: Failed to get boss cooldown', e);
            return 0;
        }
    }
}

export default SaveSystem;
