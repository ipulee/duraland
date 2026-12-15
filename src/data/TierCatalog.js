export const TIERS = Object.freeze({
    1: { tier: 1, id: 'common',   name: 'Biasa',     color: 0xbdc3c7, hex: '#bdc3c7', badge: 'T1' },
    2: { tier: 2, id: 'good',     name: 'Bagus',     color: 0x2ecc71, hex: '#2ecc71', badge: 'T2' },
    3: { tier: 3, id: 'rare',     name: 'Langka',    color: 0x3498db, hex: '#3498db', badge: 'T3' },
    4: { tier: 4, id: 'epic',     name: 'Epik',      color: 0x9b59b6, hex: '#9b59b6', badge: 'T4' },
    5: { tier: 5, id: 'flawless', name: 'Sempurna',  color: 0xf1c40f, hex: '#f1c40f', badge: 'T5' },
});

export class TierCatalog {
    static #clamp(num, min, max) {
        return Math.min(Math.max(num, min), max);
    }

    /** Return tier data object for a given tier number (1‑5). */
    static getTier(tierNum) {
        const t = this.#clamp(tierNum, 1, 5);
        return TIERS[t] ?? TIERS[1];
    }

    /**
     * Roll a harvest tier based on danger level.
     * @param {number} dangerLevel – base danger level (defaults to 1)
     * @param {number} randomRoll – random value in [0,1) (defaults to Math.random())
     * @returns {{tier:number, isJackpot:boolean, tierData:Object}}
     */
    static rollHarvestTier(dangerLevel = 1, randomRoll = Math.random()) {
        const baseTier = Math.min(3, Math.max(1, Math.floor(dangerLevel)));
        const isJackpot = randomRoll < 0.01; // 1 % chance
        const finalTier = isJackpot
            ? Math.min(5, baseTier + 1)
            : baseTier;
        return {
            tier: finalTier,
            isJackpot,
            tierData: this.getTier(finalTier),
        };
    }

    /**
     * Calculate the crafted tier from an array of ingredient tier numbers.
     * @param {number[]} tierNumbers
     * @returns {number} tier (1‑5)
     */
    static calculateCraftedTier(tierNumbers) {
        if (!Array.isArray(tierNumbers) || tierNumbers.length === 0) {
            return 1;
        }
        const total = tierNumbers.reduce((sum, n) => sum + n, 0);
        const avg = total / tierNumbers.length;
        const rounded = Math.round(avg);
        return this.#clamp(rounded, 1, 5);
    }

    /** Return badge string like "T3". */
    static getBadge(tierNum) {
        const t = this.#clamp(tierNum, 1, 5);
        return `T${t}`;
    }

    /** Return numeric color value (e.g., 0x2ecc71). */
    static getColor(tierNum) {
        return this.getTier(tierNum).color;
    }

    /** Return hex colour string (e.g., "#2ecc71"). */
    static getHexColor(tierNum) {
        return this.getTier(tierNum).hex;
    }
}

export default TierCatalog;
