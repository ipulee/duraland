export class AnimalCatalog {
    static #animals = {
        raptor: {
            id: 'raptor',
            name: 'Raptor',
            textureKey: 'dino_25d',
            hitbox: { width: 30, height: 16, offsetX: 13, offsetY: 24 },
            maxHp: 20,
            wanderSpeed: 60,
            chaseSpeed: 140,
            aggroRadius: 200,
            attackRange: 68,
            attackDamage: 10,
            chargeDuration: 850,
            recoveryDuration: 700,
            attackPattern: 'CIRCLE_BITE',
            dashDuration: 0,
            dashSpeed: 0,
            meatDropCount: 1,
            drops: [{ id: 'meat', name: 'Daging', count: 1 }]
        },
        trike: {
            id: 'trike',
            name: 'Triceratops',
            textureKey: 'trike_25d',
            hitbox: { width: 42, height: 20, offsetX: 13, offsetY: 28 },
            maxHp: 45,
            wanderSpeed: 45,
            chaseSpeed: 95,
            aggroRadius: 220,
            attackRange: 145,
            attackDamage: 18,
            chargeDuration: 1100,
            recoveryDuration: 1100,
            attackPattern: 'LINE_DASH',
            dashDuration: 380,
            dashSpeed: 420,
            meatDropCount: 2,
            drops: [{ id: 'meat', name: 'Daging', count: 2 }]
        }
    };

    static getAnimal(species) {
        return this.#animals[species] || this.#animals.raptor;
    }

    static getAllSpecies() {
        return Object.values(this.#animals);
    }

    static getDrops(species) {
        const animal = this.getAnimal(species);
        return animal.drops || [];
    }
}

export default AnimalCatalog;
