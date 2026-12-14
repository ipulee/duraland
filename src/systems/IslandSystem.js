import WorldCatalog from '../data/WorldCatalog.js';
export class IslandSystem {
    static ISLANDS = WorldCatalog.ISLANDS;

    static getIsland(islandId) {
        return WorldCatalog.getIsland(islandId);
    }

    static getAllIslands() {
        return WorldCatalog.getAllIslands();
    }

    static pickDinoSpecies(islandConfig) {
        const pool = (islandConfig && islandConfig.dinoPool && islandConfig.dinoPool.length > 0)
            ? islandConfig.dinoPool
            : ['raptor'];
        return pool[Math.floor(Math.random() * pool.length)];
    }
}

export default IslandSystem;
