export class IslandSystem {
    static ISLANDS = {
        tropical: {
            id: 'tropical',
            name: 'Pulau Tropis',
            dangerLevel: 1,
            season: 'Panas',
            qualityLabel: 'Q: 1–30',
            groundTint: 0xffffff,
            dinoPool: ['raptor'],
            maxDinos: 4,
            resourceCount: 14,
            dayDuration: 60000,
            desc: 'Pulau aman beriklim panas. Hanya terdapat Raptor.'
        },
        arid: {
            id: 'arid',
            name: 'Pulau Kering',
            dangerLevel: 2,
            season: 'Kemarau',
            qualityLabel: 'Q: 31–60',
            groundTint: 0xd4ac0d,
            dinoPool: ['raptor', 'trike'],
            maxDinos: 5,
            resourceCount: 14,
            dayDuration: 50000,
            desc: 'Siang lebih cepat. Mulai muncul Triceratops.'
        },
        volcanic: {
            id: 'volcanic',
            name: 'Pulau Purba',
            dangerLevel: 3,
            season: 'Badai',
            qualityLabel: 'Q: 61–100',
            groundTint: 0x8e7cc3,
            dinoPool: ['raptor', 'trike', 'trike'],
            maxDinos: 6,
            resourceCount: 16,
            dayDuration: 45000,
            desc: 'Sangat berbahaya! Sumber material kualitas tertinggi.'
        }
    };

    static getIsland(islandId) {
        return this.ISLANDS[islandId] || this.ISLANDS.tropical;
    }

    static getAllIslands() {
        return Object.values(this.ISLANDS);
    }

    static pickDinoSpecies(islandConfig) {
        const pool = (islandConfig && islandConfig.dinoPool && islandConfig.dinoPool.length > 0)
            ? islandConfig.dinoPool
            : ['raptor'];
        return pool[Math.floor(Math.random() * pool.length)];
    }
}

export default IslandSystem;
