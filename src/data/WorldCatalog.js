export class WorldCatalog {
    static ISLANDS = {
        tropical: {
            id: 'tropical',
            name: 'Pulau Tropis',
            dangerLevel: 1,
            season: 'Panas',
            qualityLabel: 'Tier T1 (1% T2)',
            groundTint: 0xffffff,
            dinoPool: ['raptor'],
            maxDinos: 4,
            resourceCount: 14,
            dayDuration: 600000,
            desc: 'Pulau aman beriklim panas. Hanya terdapat Raptor.'
        },
        arid: {
            id: 'arid',
            name: 'Pulau Kering',
            dangerLevel: 2,
            season: 'Kemarau',
            qualityLabel: 'Tier T2 (1% T3)',
            groundTint: 0xd4ac0d,
            dinoPool: ['raptor', 'trike'],
            maxDinos: 5,
            resourceCount: 14,
            dayDuration: 540000,
            desc: 'Siang lebih cepat. Mulai muncul Triceratops.'
        },
        volcanic: {
            id: 'volcanic',
            name: 'Pulau Purba',
            dangerLevel: 3,
            season: 'Badai',
            qualityLabel: 'Tier T3–T4 (1% T5)',
            groundTint: 0x8e7cc3,
            dinoPool: ['raptor', 'trike', 'trike'],
            maxDinos: 6,
            resourceCount: 16,
            dayDuration: 480000,
            desc: 'Sangat berbahaya! Sumber material kualitas tertinggi.'
        }
    };

    static RESOURCE_NODES = {
        tree: {
            type: 'tree',
            textureKey: 'tree_25d',
            hitbox: { width: 24, height: 16, offsetX: 20, offsetY: 64 },
            particleColor: 0x228B22,
            regenDelayMs: 12000,
            resources: [
                { id: 'branch', name: 'Ranting', qty: 3, maxQty: 3, time: 1200, color: 0xa67c52, isRoot: false, nextRegenTime: 0 },
                { id: 'leaf', name: 'Daun', qty: 3, maxQty: 3, time: 1000, color: 0x2ecc71, isRoot: false, nextRegenTime: 0 },
                { id: 'log', name: 'Batang', qty: 2, maxQty: 2, time: 2400, color: 0x6e4726, isRoot: true, nextRegenTime: 0 }
            ]
        },
        rock: {
            type: 'rock',
            textureKey: 'rock_25d',
            hitbox: { width: 34, height: 18, offsetX: 9, offsetY: 20 },
            particleColor: 0x808080,
            regenDelayMs: 12000,
            resources: [
                { id: 'stone', name: 'Batu', qty: 3, maxQty: 3, time: 1800, color: 0x95a5a6, isRoot: true, nextRegenTime: 0 },
                { id: 'flint', name: 'Flint', qty: 2, maxQty: 2, time: 2200, color: 0x34495e, isRoot: false, nextRegenTime: 0 }
            ]
        }
    };

    static getIsland(islandId) {
        return this.ISLANDS[islandId] || this.ISLANDS.tropical;
    }

    static getAllIslands() {
        return Object.values(this.ISLANDS);
    }

    static getResourceNode(type) {
        const node = this.RESOURCE_NODES[type] || this.RESOURCE_NODES.tree;
        return {
            ...node,
            hitbox: { ...node.hitbox },
            resources: node.resources.map(r => ({ ...r }))
        };
    }

    static getAllResourceNodes() {
        return Object.values(this.RESOURCE_NODES);
    }
}

export default WorldCatalog;
