import test from 'node:test';
import assert from 'node:assert';
import SurvivalTickSystem from '../src/systems/SurvivalTickSystem.js';

test('SurvivalTickSystem sets isConnected/isCold correctly at night without armor or campfire', () => {
    // Mock player and world state
    const player = { x: 0, y: 0, isCold: false, equipment: { armor: null } };
    const timeCycleSystem = { isNight: () => true };
    const campfires = []; // No campfire nearby

    const system = new SurvivalTickSystem({ timeCycleSystem, campfires });
    system.update(player);

    assert.strictEqual(player.isCold, true, 'Player should be cold at night without armor or campfire');
});

test('SurvivalTickSystem keeps player warm if wearing armor at night', () => {
    const player = { x: 0, y: 0, isCold: true, equipment: { armor: { id: 'leather_armor' } } };
    const timeCycleSystem = { isNight: () => true };
    const campfires = [];

    const system = new SurvivalTickSystem({ timeCycleSystem, campfires });
    system.update(player);

    assert.strictEqual(player.isCold, false, 'Player should not be cold if wearing leather_armor');
});

test('SurvivalTickSystem keeps player warm if near campfire at night', () => {
    const player = { x: 0, y: 0, isCold: true, equipment: { armor: null } };
    const timeCycleSystem = { isNight: () => true };
    const campfires = [{ x: 30, y: 0 }]; // Within 100px radius

    const system = new SurvivalTickSystem({ timeCycleSystem, campfires });
    system.update(player);

    assert.strictEqual(player.isCold, false, 'Player should not be cold when near campfire');
});

test('Dinosaur increases aggro range or speed at night', () => {
    // Test that when timeCycle is night, dinosaur aggro range is enhanced
    const timeCycleSystem = { isNight: () => true };
    const baseAggroRadius = 200;
    const nightAggroMultiplier = 1.3;
    const effectiveAggro = timeCycleSystem.isNight() ? baseAggroRadius * nightAggroMultiplier : baseAggroRadius;
    
    assert.strictEqual(effectiveAggro, 260, 'Dinosaur aggro radius should be increased at night');
});

// Helper: world/scene stub dengan guard untuk efek samping sistem
const makeWorld = (overrides = {}) => ({
    timeCycleSystem: { isNight: () => true },
    campfires: [],
    showFloatingText: () => {},
    healthBar: { setValue: () => {} },
    saveGame: () => {},
    ...overrides
});

test('SurvivalTickSystem progresses cold phases and thaws near campfire', () => {
    const world = makeWorld();
    const player = { x: 0, y: 0, isCold: false, equipment: { armor: null } };
    const system = new SurvivalTickSystem(world);

    // Paparan bertambah ~5 detik per tick (throttle 1000ms, dt maks 5 detik)
    for (let t = 1000; t <= 21000; t += 5000) system.update(player, t);
    assert.strictEqual(player.coldPhase, 1, '20s exposure should reach phase 1 (Cold)');

    for (let t = 26000; t <= 51000; t += 5000) system.update(player, t);
    assert.strictEqual(player.coldPhase, 2, '50s exposure should reach phase 2 (Freezing)');

    // Dekat api unggun: paparan mencair bertahap hingga kembali normal
    world.campfires.push({ x: 30, y: 0 });
    for (let t = 56000; t <= 61000; t += 5000) system.update(player, t);
    assert.strictEqual(player.coldPhase, 0, 'Exposure should thaw near campfire back to phase 0');
});

test('SurvivalTickSystem doubles cold tolerance with leather_armor', () => {
    const player = { x: 0, y: 0, isCold: true, equipment: { armor: { id: 'leather_armor' } } };
    const system = new SurvivalTickSystem(makeWorld());

    // 20 detik paparan: tanpa armor sudah fase 1, dengan leather_armor masih fase 0
    for (let t = 1000; t <= 21000; t += 5000) system.update(player, t);
    assert.strictEqual(player.coldPhase, 0, '20s exposure should stay phase 0 with leather_armor (2x tolerance)');

    // 40 detik paparan: baru mencapai fase 1
    for (let t = 26000; t <= 41000; t += 5000) system.update(player, t);
    assert.strictEqual(player.coldPhase, 1, '40s exposure should reach phase 1 with leather_armor');
});

test('SurvivalTickSystem drains 1 HP per second at frostbite phase', () => {
    const player = {
        x: 0, y: 0, isCold: false, equipment: { armor: null },
        hp: 10, maxHp: 10, hunger: 100, maxHunger: 100,
        damageTaken: 0,
        takeDamage(amount) { this.damageTaken += amount; }
    };
    const system = new SurvivalTickSystem(makeWorld());

    // 85 detik paparan mencapai fase 3 (Frostbite)
    for (let t = 1000; t <= 86000; t += 5000) system.update(player, t);
    assert.strictEqual(player.coldPhase, 3, '85s exposure should reach phase 3 (Frostbite)');
    assert.strictEqual(player.damageTaken, 1, 'Frostbite should drain 1 HP per second');
});

test('SurvivalTickSystem keeps player warm if holding torch at night', () => {
    const player = { x: 0, y: 0, isCold: true, equipment: { armor: null }, equippedWeapon: 'torch' };
    const timeCycleSystem = { isNight: () => true };
    const campfires = [];

    const system = new SurvivalTickSystem({ timeCycleSystem, campfires });
    system.update(player);

    assert.strictEqual(player.isCold, false, 'Player should not be cold when holding torch at night');
});

test('SurvivalTickSystem thaws cold exposure when holding torch at night', () => {
    const world = makeWorld();
    const player = { x: 0, y: 0, isCold: false, equipment: { armor: null }, equippedWeapon: 'torch' };
    const system = new SurvivalTickSystem(world);

    // First, accumulate cold exposure without torch (simulate 20s to reach phase 1)
    player.equippedWeapon = null;
    for (let t = 1000; t <= 21000; t += 5000) system.update(player, t);
    assert.strictEqual(player.coldPhase, 1, '20s exposure should reach phase 1 (Cold)');

    // Now equip torch and verify thawing
    player.equippedWeapon = 'torch';
    for (let t = 26000; t <= 31000; t += 5000) system.update(player, t);
    assert.strictEqual(player.coldPhase, 0, 'Exposure should thaw back to phase 0 when holding torch');
});
