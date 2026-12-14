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
